/**
 * Declared Observation Surface (DOS) monitor.
 *
 * Operators register surfaces (source_system_id + expected event types +
 * silence threshold). The monitor runs every DOS_MONITOR_INTERVAL_SECONDS and:
 *   1. Detects silence beyond threshold → emits cvs.coverage_gap_detected
 *      Evidence Object (once per gap period, not on every tick).
 *      The gap is only recorded as active AFTER the Evidence Object is
 *      successfully written — a transient DB failure never silently drops
 *      a gap period.
 *   2. Reconstructs unresolved gaps from the evidence chain after restarts and
 *      emits one idempotent cvs.coverage_gap_resolved marker at the first
 *      matching recovery event.
 *   3. Periodically emits cvs.coverage_attestation with coverage percentage.
 *   4. Retries any pending DOS manifest records whose Evidence Object was
 *      not yet created.
 *
 * Surface mutation (upsertSurface / deactivateSurface) is always a two-phase
 * operation executed in a single DB transaction:
 *   Phase 1 (inside tx): mutate dos_surfaces + insert dos_manifests outbox
 *     row (anchoredEvidenceId = null, manifestContent = snapshot).
 *   Phase 2 (outside tx): create the Evidence Object and link it back.
 * If phase 2 fails the outbox row survives and the monitor retries it each
 * cycle. This guarantees every declared surface change is eventually attested.
 */

import { randomUUID } from "node:crypto";
import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import {
  db,
  evidenceObjectsTable,
  dosSurfacesTable,
  dosManifestsTable,
  type DosSurfaceRow,
} from "@workspace/db";
import {
  witnessSystem,
  WitnessPreconditionFailedError,
  type EventDescriptor,
} from "./chain";
import { canonicalSerialize, sha256Hex } from "./canonical";
import { logger } from "../logger";

export const DOS_MONITOR_INTERVAL_SECONDS = Number(
  process.env["CVS_DOS_MONITOR_INTERVAL_SECONDS"] ?? "60",
);
export const DOS_ATTESTATION_INTERVAL_SECONDS = Number(
  process.env["CVS_DOS_ATTESTATION_INTERVAL_SECONDS"] ?? "300",
);

// Advisory lock key for DOS surface mutations. Held for the duration of each
// surface-mutating transaction so concurrent registrations/deactivations are
// serialized and every manifest snapshot reflects the full committed state.
const DOS_MUTATION_LOCK_KEY = 512_515;

// Maximum number of simultaneously active surfaces (configurable via env).
export const MAX_ACTIVE_SURFACES = Number(
  process.env["CVS_MAX_SURFACES"] ?? "500",
);

const LATEST_EVENT_LOOKUP_BATCH_SIZE = 500;

export interface ObservedEvent {
  timestamp: Date;
  sequence: number;
  evidenceObjectId: string;
}
interface ActiveGap {
  // Stable lifecycle identity committed into detected and resolved evidence.
  gapId: string;
  // A coverage gap starts when the silence threshold is crossed, not when the
  // monitor happens to run. This makes its duration independently computable.
  gapStart: Date;
  // The event timestamp at detection lets us verify a later event actually
  // resumed the surface before emitting a resolution marker.
  lastEventAt: Date | null;
  lastEventSequence: number | null;
  lastEventEvidenceId: string | null;
  // Surface updates replace the declaration rather than resolve its old gap.
  surfaceUpdatedAt: Date;
  // Once a recovery event is seen, retain its timestamp until the resolution
  // marker is written successfully, even if it becomes silent again meanwhile.
  pendingResolution: ObservedEvent | null;
}
const activeGaps = new Map<string, ActiveGap>();
let lastAttestationAt: Date | null = null;
let monitorTimer: NodeJS.Timeout | null = null;
let monitorRunning = false;

// ---------------------------------------------------------------------------
// Surface mutation (route helpers)
// ---------------------------------------------------------------------------

/** Shape of the canonical manifest content stored for auditor verification. */
export interface ManifestContent {
  surfaces: {
    surface_id: string;
    source_system_id: string;
    expected_event_types: string[];
    silence_threshold_seconds: number;
  }[];
}

function buildManifestContent(surfaces: DosSurfaceRow[]): ManifestContent {
  return {
    surfaces: surfaces
      .slice()
      .sort((a, b) => a.surfaceId.localeCompare(b.surfaceId))
      .map((s) => ({
        surface_id: s.surfaceId,
        source_system_id: s.sourceSystemId,
        expected_event_types: [...s.expectedEventTypes].sort(),
        silence_threshold_seconds: s.silenceThresholdSeconds,
      })),
  };
}

/**
 * Register or update a surface and atomically create the manifest outbox
 * record, then witness the manifest Evidence Object outside the transaction.
 *
 * Serialization: a transaction-scoped advisory lock (DOS_MUTATION_LOCK_KEY)
 * is held for the entire transaction so concurrent registrations/deactivations
 * cannot interleave. This guarantees every manifest snapshot reflects all
 * committed mutations in order, and the surface-count cap is race-free.
 *
 * Throws an error (caller returns 429) if the active surface cap is reached
 * and this is a new surface (not an update to an existing one).
 */
export async function upsertSurface(values: {
  surfaceId: string;
  displayName: string;
  sourceSystemId: string;
  expectedEventTypes: string[];
  silenceThresholdSeconds: number;
}): Promise<DosSurfaceRow> {
  const { row, manifestVersion, manifestHash, surfaceCount } =
    await db.transaction(async (tx) => {
      // Serialize all DOS mutations — prevents concurrent snapshot races.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(${DOS_MUTATION_LOCK_KEY})`,
      );

      // Surface-count cap: check under the lock so two concurrent new
      // registrations cannot both pass the guard and overshoot the limit.
      const existing = await tx
        .select({ surfaceId: dosSurfacesTable.surfaceId })
        .from(dosSurfacesTable)
        .where(eq(dosSurfacesTable.isActive, true));
      const isNew = !existing.some((r) => r.surfaceId === values.surfaceId);
      if (isNew && existing.length >= MAX_ACTIVE_SURFACES) {
        throw Object.assign(
          new Error(`Active surface limit reached (max ${MAX_ACTIVE_SURFACES}).`),
          { statusCode: 429 },
        );
      }

      // True upsert — never violates the unique index on surface_id.
      const [row] = await tx
        .insert(dosSurfacesTable)
        .values({ ...values, isActive: true })
        .onConflictDoUpdate({
          target: dosSurfacesTable.surfaceId,
          set: {
            displayName: values.displayName,
            sourceSystemId: values.sourceSystemId,
            expectedEventTypes: values.expectedEventTypes,
            silenceThresholdSeconds: values.silenceThresholdSeconds,
            isActive: true,
            updatedAt: new Date(),
          },
        })
        .returning();

      const outbox = await insertManifestOutbox(tx);
      return { row: row!, ...outbox };
    });

  // Phase 2: create Evidence Object (monitor retries if this fails).
  await tryWitnessManifest(manifestVersion, manifestHash, surfaceCount);
  return row;
}

/**
 * Deactivate a surface and atomically create the manifest outbox record.
 * Returns null when the surface_id is not found.
 */
export async function deactivateSurface(
  surfaceId: string,
): Promise<DosSurfaceRow | null> {
  const result = await db.transaction(async (tx) => {
    // Hold the same serialization lock as upsertSurface.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(${DOS_MUTATION_LOCK_KEY})`,
    );

    const existing = await tx
      .select()
      .from(dosSurfacesTable)
      .where(eq(dosSurfacesTable.surfaceId, surfaceId))
      .limit(1);
    if (!existing[0]) return null;

    const [row] = await tx
      .update(dosSurfacesTable)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(dosSurfacesTable.surfaceId, surfaceId))
      .returning();

    const outbox = await insertManifestOutbox(tx);
    return { row: row!, ...outbox };
  });

  if (!result) return null;

  await tryWitnessManifest(
    result.manifestVersion,
    result.manifestHash,
    result.surfaceCount,
  );
  return result.row;
}

/**
 * Insert a dos_manifests outbox row (anchoredEvidenceId = null) inside the
 * caller's transaction. Reads currently-active surfaces from within the
 * same tx snapshot so the content matches the mutation being committed.
 */
async function insertManifestOutbox(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
): Promise<{
  manifestVersion: string;
  manifestHash: string;
  surfaceCount: number;
  content: ManifestContent;
}> {
  const activeSurfaces = await tx
    .select()
    .from(dosSurfacesTable)
    .where(eq(dosSurfacesTable.isActive, true));

  const content = buildManifestContent(activeSurfaces);
  const manifestHash = `sha256:${sha256Hex(canonicalSerialize(content))}`;
  const manifestVersion = randomUUID();

  await tx.insert(dosManifestsTable).values({
    manifestVersion,
    manifestHash,
    manifestContent: content,
    surfaceCount: activeSurfaces.length,
    anchoredEvidenceId: null,
  });

  return {
    manifestVersion,
    manifestHash,
    surfaceCount: activeSurfaces.length,
    content,
  };
}

/** Attempt to witness a manifest; log a warning on failure (monitor will retry). */
async function tryWitnessManifest(
  manifestVersion: string,
  manifestHash: string,
  surfaceCount: number,
): Promise<void> {
  try {
    await witnessAndLinkManifest(manifestVersion, manifestHash, surfaceCount);
  } catch (err) {
    logger.warn(
      { err, manifestVersion },
      "DOS manifest Evidence Object creation failed — monitor will retry",
    );
  }
}

// ---------------------------------------------------------------------------
// Manifest Evidence Object creation
// ---------------------------------------------------------------------------

/**
 * Create the Evidence Object for a manifest version and store its id.
 * Called both from tryWitnessManifest() and from the retry loop.
 */
async function witnessAndLinkManifest(
  manifestVersion: string,
  manifestHash: string,
  surfaceCount: number,
): Promise<void> {
  const row = await witnessSystem({
    eventType: "cvs.dos_manifest_published",
    evidenceHash: manifestHash,
    correlationId: `manifest_${manifestVersion}`,
    metadata: {
      manifest_version: manifestVersion,
      surface_count: String(surfaceCount),
    },
  });

  await db
    .update(dosManifestsTable)
    .set({ anchoredEvidenceId: row.evidenceObjectId })
    .where(eq(dosManifestsTable.manifestVersion, manifestVersion));

  logger.info(
    {
      manifestVersion,
      manifestHash,
      surfaceCount,
      evidenceObjectId: row.evidenceObjectId,
    },
    "DOS manifest Evidence Object anchored",
  );
}

/**
 * Retry any dos_manifests rows that are still pending (anchoredEvidenceId IS
 * NULL). Called at the start of every monitor cycle.
 */
async function retryPendingManifests(): Promise<void> {
  const pending = await db
    .select()
    .from(dosManifestsTable)
    .where(isNull(dosManifestsTable.anchoredEvidenceId))
    .orderBy(desc(dosManifestsTable.id))
    .limit(5);

  for (const manifest of pending) {
    try {
      await witnessAndLinkManifest(
        manifest.manifestVersion,
        manifest.manifestHash,
        manifest.surfaceCount,
      );
      logger.info(
        { manifestVersion: manifest.manifestVersion },
        "Retried pending DOS manifest — now anchored",
      );
    } catch (err) {
      logger.warn(
        { err, manifestVersion: manifest.manifestVersion },
        "Retry of pending DOS manifest failed — will retry next cycle",
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Monitor lifecycle
// ---------------------------------------------------------------------------

export function startDosMonitor(): void {
  if (monitorTimer) return;
  monitorTimer = setInterval(() => {
    void runDosMonitorCycle();
  }, DOS_MONITOR_INTERVAL_SECONDS * 1000);
  monitorTimer.unref();
  logger.info(
    {
      intervalSeconds: DOS_MONITOR_INTERVAL_SECONDS,
      attestationIntervalSeconds: DOS_ATTESTATION_INTERVAL_SECONDS,
    },
    "DOS monitor started",
  );
}

/**
 * Preload unresolved lifecycle state after a restart. Routine cycles also
 * reconstruct on demand, so a failed preload remains fail-open.
 */
export async function restoreActiveGapsFromEvidence(): Promise<void> {
  try {
    const surfaces = await db
      .select()
      .from(dosSurfacesTable)
      .where(eq(dosSurfacesTable.isActive, true));
    const restoredGaps = await getUnresolvedGapsFromEvidence(surfaces);
    let restoredCount = 0;

    for (const surface of surfaces) {
      const gap = restoredGaps.get(surface.surfaceId) ?? null;
      if (!gap) continue;
      activeGaps.set(surface.surfaceId, gap);
      restoredCount++;
    }

    if (restoredCount > 0) {
      logger.info(
        { restoredCount },
        "Restored active DOS gaps from Evidence Objects",
      );
    }
  } catch (err) {
    logger.error(
      { err },
      "Failed to restore active DOS gaps on startup (fail-open)",
    );
  }
}

export async function runDosMonitorCycle(): Promise<void> {
  if (monitorRunning) return;
  monitorRunning = true;
  try {
    await retryPendingManifests();
    await checkSilenceAndAttestation();
  } catch (err) {
    logger.error({ err }, "DOS monitor cycle error (fail-open)");
  } finally {
    monitorRunning = false;
  }
}

/**
 * Serialize a marker append with surface mutations and re-check the declaration
 * revision while holding the same advisory lock used by upsert/deactivate.
 */
async function withCurrentSurfaceDeclaration<T>(
  surface: DosSurfaceRow,
  action: () => Promise<T>,
): Promise<T | null> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(${DOS_MUTATION_LOCK_KEY})`,
    );
    const current = await tx
      .select({
        updatedAt: dosSurfacesTable.updatedAt,
        isActive: dosSurfacesTable.isActive,
      })
      .from(dosSurfacesTable)
      .where(eq(dosSurfacesTable.surfaceId, surface.surfaceId))
      .limit(1);
    if (
      !current[0]?.isActive ||
      current[0].updatedAt.getTime() !== surface.updatedAt.getTime()
    ) {
      return null;
    }
    return action();
  });
}
async function checkSilenceAndAttestation(): Promise<void> {
  const surfaces = await db
    .select()
    .from(dosSurfacesTable)
    .where(eq(dosSurfacesTable.isActive, true));

  if (surfaces.length === 0) return;

  const now = new Date();
  const [lastEvents, persistedGaps] = await Promise.all([
    getLastEvents(surfaces),
    getUnresolvedGapsFromEvidence(
      surfaces.filter((surface) => !activeGaps.has(surface.surfaceId)),
    ),
  ]);
  const cycleGaps = new Map<string, ActiveGap | null>();
  const recoveryCandidates: RecoveryCandidate[] = [];

  for (const surface of surfaces) {
    let gap =
      activeGaps.get(surface.surfaceId) ??
      persistedGaps.get(surface.surfaceId) ??
      null;
    if (
      gap &&
      gap.surfaceUpdatedAt.getTime() !== surface.updatedAt.getTime()
    ) {
      // Re-declaration replaces the prior observation contract. Events newly
      // selected by that declaration must not be mistaken for a resumption.
      activeGaps.delete(surface.surfaceId);
      gap = null;
    } else if (gap) {
      activeGaps.set(surface.surfaceId, gap);
      if (!gap.pendingResolution) {
        recoveryCandidates.push({ surface, gap });
      }
    }
    cycleGaps.set(surface.surfaceId, gap);
  }

  const recoveryEvents = await getFirstEventsAfter(recoveryCandidates);
  let coveredCount = 0;

  for (const surface of surfaces) {
    const lastEvent = lastEvents.get(surface.surfaceId) ?? null;
    const lastEventTs = lastEvent?.timestamp ?? null;
    // Use surface.updatedAt as the silence baseline when no matching events
    // have been observed yet. This gives newly registered (or recently
    // re-declared) surfaces a full silence_threshold_seconds grace period
    // before a gap is flagged — avoiding false positives on registration.
    const lastSeenTs = lastEventTs ?? surface.updatedAt;
    const silentSeconds = (now.getTime() - lastSeenTs.getTime()) / 1000;

    const isInGap = silentSeconds > surface.silenceThresholdSeconds;
    let activeGap = cycleGaps.get(surface.surfaceId) ?? null;

    if (activeGap) {
      activeGap.pendingResolution ??=
        recoveryEvents.get(surface.surfaceId) ?? null;
    }

    if (activeGap?.pendingResolution) {
      const emitted = await withCurrentSurfaceDeclaration(
        surface,
        () =>
          emitCoverageGapResolved(
            surface,
            activeGap!,
            activeGap!.pendingResolution!,
          ),
      );
      if (emitted === null) {
        activeGaps.delete(surface.surfaceId);
        continue;
      }
      if (!emitted) {
        // The first recovery timestamp remains pending for the next cycle,
        // regardless of whether the surface has since become silent again.
        if (!isInGap) coveredCount++;
        continue;
      }
      activeGaps.delete(surface.surfaceId);
      activeGap = null;
    }

    if (isInGap) {
      if (!activeGap) {
        // Attempt gap Evidence Object. Only mark as active if it succeeds —
        // a transient failure must not permanently suppress gap detection.
        const gapStart = new Date(
          lastSeenTs.getTime() + surface.silenceThresholdSeconds * 1000,
        );
        const detected = await withCurrentSurfaceDeclaration(
          surface,
          () =>
            emitCoverageGapDetected(
              surface,
              lastEvent,
              silentSeconds,
              gapStart,
            ),
        );
        if (detected) {
          activeGaps.set(surface.surfaceId, detected);
        }
      }
      // Gap already active and Evidence Object emitted — skip until resumption.
    } else {
      coveredCount++;
    }
  }

  // Periodic attestation.
  const shouldAttest =
    !lastAttestationAt ||
    (now.getTime() - lastAttestationAt.getTime()) / 1000 >=
      DOS_ATTESTATION_INTERVAL_SECONDS;
  if (shouldAttest) {
    lastAttestationAt = now;
    await emitCoverageAttestation(surfaces, coveredCount, now);
  }
}

type LatestEventSurface = Pick<
  DosSurfaceRow,
  "surfaceId" | "sourceSystemId" | "expectedEventTypes"
>;

interface LatestEventRow extends Record<string, unknown> {
  surface_id: string;
  observation_timestamp: Date | string | null;
  sequence: number | string | null;
  evidence_object_id: string | null;
}

interface RecoveryCandidate {
  surface: DosSurfaceRow;
  gap: ActiveGap;
}

function mergeLatestEventRows(
  events: Map<string, ObservedEvent | null>,
  rows: LatestEventRow[],
): void {
  for (const row of rows) {
    if (
      row.observation_timestamp === null ||
      row.sequence === null ||
      row.evidence_object_id === null
    ) {
      events.set(row.surface_id, null);
      continue;
    }
    events.set(row.surface_id, {
      timestamp:
        row.observation_timestamp instanceof Date
          ? row.observation_timestamp
          : new Date(row.observation_timestamp),
      sequence: Number(row.sequence),
      evidenceObjectId: row.evidence_object_id,
    });
  }
}

async function getLatestUnfilteredEvents(
  surfaces: readonly LatestEventSurface[],
): Promise<LatestEventRow[]> {
  if (surfaces.length === 0) return [];
  const requestedSurfaces = sql.join(
    surfaces.map(
      (surface) =>
        sql`(${surface.surfaceId}::text, ${surface.sourceSystemId}::text)`,
    ),
    sql`, `,
  );
  const result = await db.execute<LatestEventRow>(sql`
    WITH requested_surfaces (surface_id, source_system_id) AS (
      VALUES ${requestedSurfaces}
    )
    SELECT
      requested.surface_id,
      latest.observation_timestamp,
      latest.sequence,
      latest.evidence_object_id
    FROM requested_surfaces AS requested
    LEFT JOIN LATERAL (
      SELECT
        evidence.observation_timestamp,
        evidence.sequence,
        evidence.evidence_object_id
      FROM evidence_objects AS evidence
      WHERE evidence.source_system_id = requested.source_system_id
        AND evidence.event_type NOT LIKE 'cvs.%'
      ORDER BY evidence.observation_timestamp DESC, evidence.sequence DESC
      LIMIT 1
    ) AS latest ON true
  `);
  return result.rows;
}

async function getLatestFilteredEvents(
  surfaces: readonly LatestEventSurface[],
): Promise<LatestEventRow[]> {
  if (surfaces.length === 0) return [];
  const requestedSurfaces = sql.join(
    surfaces.map(
      (surface) =>
        sql`(
          ${surface.surfaceId}::text,
          ${surface.sourceSystemId}::text,
          ${JSON.stringify(surface.expectedEventTypes)}::jsonb
        )`,
    ),
    sql`, `,
  );
  const result = await db.execute<LatestEventRow>(sql`
    WITH requested_surfaces (
      surface_id,
      source_system_id,
      expected_event_types
    ) AS (
      VALUES ${requestedSurfaces}
    )
    SELECT
      requested.surface_id,
      latest.observation_timestamp,
      latest.sequence,
      latest.evidence_object_id
    FROM requested_surfaces AS requested
    LEFT JOIN LATERAL (
      SELECT
        candidate.observation_timestamp,
        candidate.sequence,
        candidate.evidence_object_id
      FROM (
        SELECT DISTINCT
          jsonb_array_elements_text(
            requested.expected_event_types
          ) AS event_type
      ) AS expected
      CROSS JOIN LATERAL (
        SELECT
          evidence.observation_timestamp,
          evidence.sequence,
          evidence.evidence_object_id
        FROM evidence_objects AS evidence
        WHERE evidence.source_system_id = requested.source_system_id
          AND evidence.event_type = expected.event_type
          AND evidence.event_type NOT LIKE 'cvs.%'
        ORDER BY evidence.observation_timestamp DESC, evidence.sequence DESC
        LIMIT 1
      ) AS candidate
      ORDER BY candidate.observation_timestamp DESC, candidate.sequence DESC
      LIMIT 1
    ) AS latest ON true
  `);
  return result.rows;
}

/**
 * Return the most recent qualifying observation for each supplied surface.
 *
 * Filtered and unfiltered surfaces use separate index shapes so rare expected
 * event types remain bounded while the monitor replaces per-surface round
 * trips with at most two queries per 500 surfaces. CVS system events remain
 * excluded from both paths.
 */
export async function getLastEvents(
  surfaces: readonly LatestEventSurface[],
): Promise<ReadonlyMap<string, ObservedEvent | null>> {
  const events = new Map<string, ObservedEvent | null>();
  for (const surface of surfaces) {
    events.set(surface.surfaceId, null);
  }

  for (
    let offset = 0;
    offset < surfaces.length;
    offset += LATEST_EVENT_LOOKUP_BATCH_SIZE
  ) {
    const batch = surfaces.slice(
      offset,
      offset + LATEST_EVENT_LOOKUP_BATCH_SIZE,
    );
    const [unfilteredRows, filteredRows] = await Promise.all([
      getLatestUnfilteredEvents(
        batch.filter((surface) => surface.expectedEventTypes.length === 0),
      ),
      getLatestFilteredEvents(
        batch.filter((surface) => surface.expectedEventTypes.length > 0),
      ),
    ]);
    mergeLatestEventRows(events, unfilteredRows);
    mergeLatestEventRows(events, filteredRows);
  }

  return events;
}

export async function getLastEventTimestamps(
  surfaces: readonly LatestEventSurface[],
): Promise<ReadonlyMap<string, Date | null>> {
  const events = await getLastEvents(surfaces);
  return new Map(
    Array.from(events, ([surfaceId, event]) => [
      surfaceId,
      event?.timestamp ?? null,
    ]),
  );
}

async function getLastEvent(
  surface: DosSurfaceRow,
): Promise<ObservedEvent | null> {
  const events = await getLastEvents([surface]);
  return events.get(surface.surfaceId) ?? null;
}

async function getFirstUnfilteredRecoveryEvents(
  candidates: readonly RecoveryCandidate[],
  baseline: "sequence" | "timestamp",
): Promise<LatestEventRow[]> {
  if (candidates.length === 0) return [];
  const requestedGaps = sql.join(
    candidates.map(
      ({ surface, gap }) =>
        sql`(
          ${surface.surfaceId}::text,
          ${surface.sourceSystemId}::text,
          ${gap.lastEventSequence}::bigint,
          ${gap.surfaceUpdatedAt}::timestamptz
        )`,
    ),
    sql`, `,
  );
  const result = await db.execute<LatestEventRow>(sql`
    WITH requested_gaps (
      surface_id,
      source_system_id,
      last_event_sequence,
      surface_updated_at
    ) AS (
      VALUES ${requestedGaps}
    )
    SELECT
      requested.surface_id,
      recovery.observation_timestamp,
      recovery.sequence,
      recovery.evidence_object_id
    FROM requested_gaps AS requested
    LEFT JOIN LATERAL (
      SELECT
        evidence.observation_timestamp,
        evidence.sequence,
        evidence.evidence_object_id
      FROM evidence_objects AS evidence
      WHERE evidence.source_system_id = requested.source_system_id
        AND evidence.event_type NOT LIKE 'cvs.%'
        AND ${
          baseline === "sequence"
            ? sql`evidence.sequence > requested.last_event_sequence`
            : sql`evidence.observation_timestamp > requested.surface_updated_at`
        }
      ORDER BY evidence.sequence ASC
      LIMIT 1
    ) AS recovery ON true
  `);
  return result.rows;
}

async function getFirstFilteredRecoveryEvents(
  candidates: readonly RecoveryCandidate[],
  baseline: "sequence" | "timestamp",
): Promise<LatestEventRow[]> {
  if (candidates.length === 0) return [];
  const requestedGaps = sql.join(
    candidates.map(
      ({ surface, gap }) =>
        sql`(
          ${surface.surfaceId}::text,
          ${surface.sourceSystemId}::text,
          ${JSON.stringify(surface.expectedEventTypes)}::jsonb,
          ${gap.lastEventSequence}::bigint,
          ${gap.surfaceUpdatedAt}::timestamptz
        )`,
    ),
    sql`, `,
  );
  const result = await db.execute<LatestEventRow>(sql`
    WITH requested_gaps (
      surface_id,
      source_system_id,
      expected_event_types,
      last_event_sequence,
      surface_updated_at
    ) AS (
      VALUES ${requestedGaps}
    )
    SELECT
      requested.surface_id,
      recovery.observation_timestamp,
      recovery.sequence,
      recovery.evidence_object_id
    FROM requested_gaps AS requested
    LEFT JOIN LATERAL (
      SELECT
        candidate.observation_timestamp,
        candidate.sequence,
        candidate.evidence_object_id
      FROM (
        SELECT DISTINCT
          jsonb_array_elements_text(
            requested.expected_event_types
          ) AS event_type
      ) AS expected
      CROSS JOIN LATERAL (
        SELECT
          evidence.observation_timestamp,
          evidence.sequence,
          evidence.evidence_object_id
        FROM evidence_objects AS evidence
        WHERE evidence.source_system_id = requested.source_system_id
          AND evidence.event_type = expected.event_type
          AND evidence.event_type NOT LIKE 'cvs.%'
          AND ${
            baseline === "sequence"
              ? sql`evidence.sequence > requested.last_event_sequence`
              : sql`evidence.observation_timestamp
                  > requested.surface_updated_at`
          }
        ORDER BY evidence.sequence ASC
        LIMIT 1
      ) AS candidate
      ORDER BY candidate.sequence ASC
      LIMIT 1
    ) AS recovery ON true
  `);
  return result.rows;
}

async function getFirstEventsAfter(
  candidates: readonly RecoveryCandidate[],
): Promise<ReadonlyMap<string, ObservedEvent | null>> {
  const events = new Map<string, ObservedEvent | null>();
  for (const { surface } of candidates) {
    events.set(surface.surfaceId, null);
  }

  for (
    let offset = 0;
    offset < candidates.length;
    offset += LATEST_EVENT_LOOKUP_BATCH_SIZE
  ) {
    const batch = candidates.slice(
      offset,
      offset + LATEST_EVENT_LOOKUP_BATCH_SIZE,
    );
    const [
      unfilteredSequenceRows,
      unfilteredTimestampRows,
      filteredSequenceRows,
      filteredTimestampRows,
    ] = await Promise.all([
      getFirstUnfilteredRecoveryEvents(
        batch.filter(
          ({ surface, gap }) =>
            surface.expectedEventTypes.length === 0 &&
            gap.lastEventSequence !== null,
        ),
        "sequence",
      ),
      getFirstUnfilteredRecoveryEvents(
        batch.filter(
          ({ surface, gap }) =>
            surface.expectedEventTypes.length === 0 &&
            gap.lastEventSequence === null,
        ),
        "timestamp",
      ),
      getFirstFilteredRecoveryEvents(
        batch.filter(
          ({ surface, gap }) =>
            surface.expectedEventTypes.length > 0 &&
            gap.lastEventSequence !== null,
        ),
        "sequence",
      ),
      getFirstFilteredRecoveryEvents(
        batch.filter(
          ({ surface, gap }) =>
            surface.expectedEventTypes.length > 0 &&
            gap.lastEventSequence === null,
        ),
        "timestamp",
      ),
    ]);
    mergeLatestEventRows(events, unfilteredSequenceRows);
    mergeLatestEventRows(events, unfilteredTimestampRows);
    mergeLatestEventRows(events, filteredSequenceRows);
    mergeLatestEventRows(events, filteredTimestampRows);
  }

  return events;
}
/**
 * Emit a coverage_gap_detected Evidence Object.
 * Returns durable active state only after a confirmed or idempotently reused
 * chain write.
 */
async function emitCoverageGapDetected(
  surface: DosSurfaceRow,
  lastEvent: ObservedEvent | null,
  silentSeconds: number | null,
  gapStart: Date,
): Promise<ActiveGap | null> {
  try {
    const gapId = sha256Hex(
      canonicalSerialize({
        surface_id: surface.surfaceId,
        gap_start: gapStart.toISOString(),
        surface_updated_at: surface.updatedAt.toISOString(),
      }),
    );
    const payload = {
      gap_id: gapId,
      surface_id: surface.surfaceId,
      source_system_id: surface.sourceSystemId,
      expected_event_types: surface.expectedEventTypes,
      silence_threshold_seconds: surface.silenceThresholdSeconds,
      last_event_at: lastEvent?.timestamp.toISOString() ?? null,
      last_event_sequence: lastEvent?.sequence ?? null,
      last_event_evidence_id: lastEvent?.evidenceObjectId ?? null,
      silent_for_seconds: silentSeconds,
      gap_start: gapStart.toISOString(),
      surface_updated_at: surface.updatedAt.toISOString(),
    };
    await witnessSystem({
      eventType: "cvs.coverage_gap_detected",
      evidenceHash: `sha256:${sha256Hex(canonicalSerialize(payload))}`,
      correlationId: `gap_${surface.surfaceId}_${gapId}`,
      idempotent: true,
      latestEventGuard: {
        sourceSystemId: surface.sourceSystemId,
        expectedEventTypes: surface.expectedEventTypes,
        evidenceObjectId: lastEvent?.evidenceObjectId ?? null,
      },
      metadata: {
        gap_id: gapId,
        surface_id: surface.surfaceId,
        source_system_id: surface.sourceSystemId,
        silence_threshold_seconds: String(surface.silenceThresholdSeconds),
        last_event_at: lastEvent?.timestamp.toISOString() ?? "never",
        last_event_sequence: String(lastEvent?.sequence ?? "none"),
        last_event_evidence_id: lastEvent?.evidenceObjectId ?? "none",
        gap_start: payload.gap_start,
        surface_updated_at: payload.surface_updated_at,
      },
    });
    logger.warn(
      {
        surfaceId: surface.surfaceId,
        sourceSystemId: surface.sourceSystemId,
        lastEventAt: lastEvent?.timestamp.toISOString() ?? "never",
        silentSeconds,
        thresholdSeconds: surface.silenceThresholdSeconds,
      },
      "Coverage gap detected — Evidence Object emitted",
    );
    return {
      gapId,
      gapStart,
      lastEventAt: lastEvent?.timestamp ?? null,
      lastEventSequence: lastEvent?.sequence ?? null,
      lastEventEvidenceId: lastEvent?.evidenceObjectId ?? null,
      surfaceUpdatedAt: surface.updatedAt,
      pendingResolution: null,
    };
  } catch (err) {
    if (err instanceof WitnessPreconditionFailedError) {
      logger.info(
        { surfaceId: surface.surfaceId },
        "Skipped coverage gap detection because a matching event arrived",
      );
      return null;
    }
    logger.error(
      { err, surfaceId: surface.surfaceId },
      "Failed to emit coverage_gap_detected — will retry next cycle",
    );
    return null;
  }
}

/**
 * Emit a durable marker when a previously silent surface receives a new event.
 *
 * The full payload is committed by evidence_hash. Its timing fields are also
 * included in the signed event metadata because CVS deliberately discards
 * arbitrary payloads; this lets auditors measure downtime from the chain alone.
 */
async function emitCoverageGapResolved(
  surface: DosSurfaceRow,
  gap: ActiveGap,
  recoveryEvent: ObservedEvent,
): Promise<boolean> {
  try {
    if (recoveryEvent.timestamp.getTime() < gap.gapStart.getTime()) {
      logger.error(
        {
          surfaceId: surface.surfaceId,
          gapStart: gap.gapStart.toISOString(),
          recoveryAt: recoveryEvent.timestamp.toISOString(),
        },
        "Refused invalid gap resolution whose recovery predates gap start",
      );
      return false;
    }
    const gapDurationSeconds =
      (recoveryEvent.timestamp.getTime() - gap.gapStart.getTime()) / 1000;
    const payload = {
      resolution_id: gap.gapId,
      gap_id: gap.gapId,
      surface_id: surface.surfaceId,
      source_system_id: surface.sourceSystemId,
      gap_start: gap.gapStart.toISOString(),
      gap_end: recoveryEvent.timestamp.toISOString(),
      gap_duration_seconds: gapDurationSeconds,
      recovery_evidence_id: recoveryEvent.evidenceObjectId,
      recovery_sequence: recoveryEvent.sequence,
    };
    await witnessSystem({
      eventType: "cvs.coverage_gap_resolved",
      evidenceHash: `sha256:${sha256Hex(canonicalSerialize(payload))}`,
      correlationId: `gap_resolved_${surface.surfaceId}_${gap.gapId}`,
      idempotent: true,
      metadata: {
        gap_id: gap.gapId,
        surface_id: surface.surfaceId,
        source_system_id: surface.sourceSystemId,
        gap_start: payload.gap_start,
        gap_end: payload.gap_end,
        gap_duration_seconds: String(gapDurationSeconds),
        recovery_evidence_id: recoveryEvent.evidenceObjectId,
        recovery_sequence: String(recoveryEvent.sequence),
      },
    });
    logger.info(
      {
        surfaceId: surface.surfaceId,
        sourceSystemId: surface.sourceSystemId,
        gapStart: payload.gap_start,
        gapEnd: payload.gap_end,
        gapDurationSeconds,
      },
      "Coverage gap resolved — Evidence Object emitted",
    );
    return true;
  } catch (err) {
    logger.error(
      { err, surfaceId: surface.surfaceId },
      "Failed to emit coverage_gap_resolved — will retry next cycle",
    );
    return false;
  }
}
async function emitCoverageAttestation(
  surfaces: DosSurfaceRow[],
  coveredCount: number,
  now: Date,
): Promise<void> {
  try {
    const totalSurfaces = surfaces.length;
    const silentSurfaces = totalSurfaces - coveredCount;
    const coveragePercent =
      totalSurfaces > 0
        ? Math.round((coveredCount / totalSurfaces) * 10000) / 100
        : 100;
    const attestId = randomUUID();
    const payload = {
      attestation_id: attestId,
      attested_at: now.toISOString(),
      total_surfaces: totalSurfaces,
      covered_surfaces: coveredCount,
      silent_surfaces: silentSurfaces,
      coverage_percent: coveragePercent,
      surface_ids: surfaces.map((s) => s.surfaceId),
    };
    await witnessSystem({
      eventType: "cvs.coverage_attestation",
      evidenceHash: `sha256:${sha256Hex(canonicalSerialize(payload))}`,
      correlationId: `attestation_${attestId}`,
      metadata: {
        total_surfaces: String(totalSurfaces),
        covered_surfaces: String(coveredCount),
        silent_surfaces: String(silentSurfaces),
        coverage_percent: String(coveragePercent),
      },
    });
    logger.info(
      { totalSurfaces, coveredSurfaces: coveredCount, silentSurfaces, coveragePercent },
      "Coverage attestation emitted",
    );
  } catch (err) {
    logger.error({ err }, "Failed to emit coverage_attestation");
  }
}

// ---------------------------------------------------------------------------
// Read helpers for route handlers
// ---------------------------------------------------------------------------

/**
 * Compute real-time gap status for a single active surface.
 */
export async function surfaceStatus(
  surface: DosSurfaceRow,
  now: Date = new Date(),
): Promise<{
  lastEventAt: Date | null;
  lastGapResolvedAt: Date | null;
  silentForSeconds: number;
  gapActive: boolean;
}> {
  const lastEventTs = (await getLastEvent(surface))?.timestamp ?? null;
  // Same baseline logic as the monitor: use updatedAt when no events observed.
  const lastSeenTs = lastEventTs ?? surface.updatedAt;
  const silentForSeconds = (now.getTime() - lastSeenTs.getTime()) / 1000;
  const gapActive = silentForSeconds > surface.silenceThresholdSeconds;
  const lastGapResolvedAt = await getLastGapResolvedAt(surface.surfaceId);
  return { lastEventAt: lastEventTs, lastGapResolvedAt, silentForSeconds, gapActive };
}

/** Find the signed recovery event timestamp from the latest resolution. */
async function getLastGapResolvedAt(surfaceId: string): Promise<Date | null> {
  const rows = await db
    .select({
      gapEnd: sql<string>`${evidenceObjectsTable.eventDescriptor}->'metadata'->>'gap_end'`,
    })
    .from(evidenceObjectsTable)
    .where(
      and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_resolved"),
        sql`${evidenceObjectsTable.eventDescriptor}->'metadata'->>'cvs_provenance' = 'internal'`,
        sql`${evidenceObjectsTable.eventDescriptor}->'metadata'->>'surface_id' = ${surfaceId}`,
      ),
    )
    .orderBy(desc(evidenceObjectsTable.sequence))
    .limit(1);
  return parseMetadataDate(rows[0]?.gapEnd);
}
/**
 * Clear in-memory gap state. For use in tests only — allows a test to
 * reset the monitor's memory of active gaps between assertions.
 */
export function _clearGapStateForTesting(): void {
  activeGaps.clear();
}

/** Reset monitor memory and attestation timing for integration tests only. */
export function _resetDosMonitorStateForTesting(): void {
  activeGaps.clear();
  lastAttestationAt = null;
  monitorRunning = false;
}
/**
 * Return the latest DOS manifest record (including stored content snapshot)
 * plus all currently active surfaces.
 */
export async function getCurrentManifest() {
  const [latestManifest] = await db
    .select()
    .from(dosManifestsTable)
    .orderBy(desc(dosManifestsTable.id))
    .limit(1);

  const surfaces = await db
    .select()
    .from(dosSurfacesTable)
    .where(eq(dosSurfacesTable.isActive, true));

  return { latestManifest: latestManifest ?? null, surfaces };
}

function parseMetadataDate(value: string | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

interface GapLifecycleRow extends Record<string, unknown> {
  surface_id: string;
  event_type: string | null;
  event_descriptor: unknown | null;
}

function parseUnresolvedGap(
  surface: DosSurfaceRow,
  latest: GapLifecycleRow | undefined,
): ActiveGap | null {
  if (
    !latest?.event_type ||
    !latest.event_descriptor ||
    latest.event_type === "cvs.coverage_gap_resolved"
  ) {
    return null;
  }

  const metadata =
    (latest.event_descriptor as EventDescriptor).metadata ?? {};
  const surfaceUpdatedAt = parseMetadataDate(metadata["surface_updated_at"]);
  const gapStart = parseMetadataDate(metadata["gap_start"]);
  const gapId = metadata["gap_id"];
  // Legacy detections did not sign a declaration revision or formal gap start,
  // so their ownership cannot be proven after a re-declaration. Do not resolve
  // them; a still-silent current declaration will emit a new durable marker.
  if (!surfaceUpdatedAt || !gapStart || !gapId) {
    return null;
  }
  if (surfaceUpdatedAt.getTime() !== surface.updatedAt.getTime()) {
    return null;
  }

  const lastEventAt =
    metadata["last_event_at"] === "never"
      ? null
      : parseMetadataDate(metadata["last_event_at"]);
  const lastEventSequence =
    metadata["last_event_sequence"] === "none"
      ? null
      : parseMetadataInteger(metadata["last_event_sequence"]);
  const lastEventEvidenceId =
    metadata["last_event_evidence_id"] === "none"
      ? null
      : (metadata["last_event_evidence_id"] ?? null);
  if (
    lastEventAt &&
    (lastEventSequence === null || lastEventEvidenceId === null)
  ) {
    return null;
  }

  return {
    gapId,
    gapStart,
    lastEventAt,
    lastEventSequence,
    lastEventEvidenceId,
    surfaceUpdatedAt,
    pendingResolution: null,
  };
}

/**
 * Reconstruct the latest unresolved lifecycle for every supplied surface in
 * bounded batches. A latest resolution closes the lifecycle; a latest
 * detection restores enough signed state to emit the eventual resolution.
 */
async function getUnresolvedGapsFromEvidence(
  surfaces: readonly DosSurfaceRow[],
): Promise<ReadonlyMap<string, ActiveGap | null>> {
  const gaps = new Map<string, ActiveGap | null>();
  const surfacesById = new Map(
    surfaces.map((surface) => [surface.surfaceId, surface]),
  );
  for (const surface of surfaces) {
    gaps.set(surface.surfaceId, null);
  }

  for (
    let offset = 0;
    offset < surfaces.length;
    offset += LATEST_EVENT_LOOKUP_BATCH_SIZE
  ) {
    const batch = surfaces.slice(
      offset,
      offset + LATEST_EVENT_LOOKUP_BATCH_SIZE,
    );
    const requestedSurfaces = sql.join(
      batch.map((surface) => sql`(${surface.surfaceId}::text)`),
      sql`, `,
    );
    const result = await db.execute<GapLifecycleRow>(sql`
      WITH requested_surfaces (surface_id) AS (
        VALUES ${requestedSurfaces}
      )
      SELECT
        requested.surface_id,
        latest.event_type,
        latest.event_descriptor
      FROM requested_surfaces AS requested
      LEFT JOIN LATERAL (
        SELECT
          evidence.event_type,
          evidence.event_descriptor
        FROM evidence_objects AS evidence
        WHERE evidence.source_system_id = 'cvs.system'
          AND evidence.event_type IN (
            'cvs.coverage_gap_detected',
            'cvs.coverage_gap_resolved'
          )
          AND evidence.event_descriptor->'metadata'->>'cvs_provenance'
            = 'internal'
          AND evidence.event_descriptor->'metadata'->>'surface_id'
            = requested.surface_id
        ORDER BY evidence.sequence DESC
        LIMIT 1
      ) AS latest ON true
    `);

    for (const row of result.rows) {
      const surface = surfacesById.get(row.surface_id);
      if (!surface) continue;
      gaps.set(surface.surfaceId, parseUnresolvedGap(surface, row));
    }
  }

  return gaps;
}

function parseMetadataInteger(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}
