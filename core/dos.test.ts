/**
 * Integration tests for DOS monitor: manifest verifiability + gap timing.
 *
 * Run with: pnpm --filter @workspace/api-server run test:dos
 * Requires DATABASE_URL to be set.
 */

import { createHash, randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { and, desc, eq, gt, like, sql } from "drizzle-orm";
import { db, dosSurfacesTable, dosManifestsTable, evidenceObjectsTable } from "@workspace/db";
import app from "../../app";
import {
  recomputeEvidenceObjectId,
  witness,
  type EventDescriptor,
} from "./chain";
import { attest, initKeys } from "./keys";
import { enforceWorm } from "./worm";
import { ensureDosMonitorIndexes } from "./dos-schema";
import {
  upsertSurface,
  deactivateSurface,
  getCurrentManifest,
  getLastEventTimestamps,
  runDosMonitorCycle,
  restoreActiveGapsFromEvidence,
  _clearGapStateForTesting,
  _resetDosMonitorStateForTesting,
  surfaceStatus,
  MAX_ACTIVE_SURFACES,
} from "./dos";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function canonicalSerialize(value: unknown): string {
  return JSON.stringify(sortValue(value));
}
function sortValue(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) return value.map((v) => sortValue(v) ?? null);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = sortValue((value as Record<string, unknown>)[key]);
      if (v !== undefined) out[key] = v;
    }
    return out;
  }
  return value;
}
function sha256Hex(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
let passed = 0;
let failed = 0;

async function test(label: string, fn: () => Promise<void>) {
  try {
    await fn();
    console.log(`  ✓ ${label}`);
    passed++;
  } catch (err: unknown) {
    console.error(`  ✗ ${label}: ${(err as Error).message}`);
    failed++;
  }
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

async function deleteSurface(id: string) {
  await db.delete(dosSurfacesTable).where(eq(dosSurfacesTable.surfaceId, id)).catch(() => {});
}

async function latestCoverageAttestation(afterSequence: number) {
  const rows = await db.select()
    .from(evidenceObjectsTable)
    .where(and(
      eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
      eq(evidenceObjectsTable.eventType, "cvs.coverage_attestation"),
      gt(evidenceObjectsTable.sequence, afterSequence),
    ))
    .orderBy(desc(evidenceObjectsTable.sequence))
    .limit(1);
  return rows[0];
}

const BENCHMARK_SURFACE_COUNT = 500;
const BENCHMARK_EVENTS_PER_SURFACE = 100;
const BENCHMARK_SOURCE_SYSTEM_ID = "sys-dos-cycle-benchmark-v2";
const BENCHMARK_TOTAL_EVENTS =
  BENCHMARK_SURFACE_COUNT * BENCHMARK_EVENTS_PER_SURFACE;
const CHAIN_LOCK_KEY = 512_512;

/**
 * Append a reusable, valid 50,000-event benchmark history. Evidence rows
 * cannot be removed under WORM semantics, so later test runs reuse the fixed
 * namespace and only fill missing rows instead of growing the fixture again.
 */
async function ensureRoutineCycleBenchmarkHistory(): Promise<void> {
  await db.transaction(async (tx) => {
    // Serialize both fixture inspection and insertion with witness() so
    // concurrent test processes cannot each append duplicate fixture rows.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${CHAIN_LOCK_KEY})`);
    const [{ eventCount }] = await tx
      .select({ eventCount: sql<number>`count(*)::int` })
      .from(evidenceObjectsTable)
      .where(
        eq(
          evidenceObjectsTable.sourceSystemId,
          BENCHMARK_SOURCE_SYSTEM_ID,
        ),
      );
    const firstMissingEvent = Number(eventCount);
    if (firstMissingEvent >= BENCHMARK_TOTAL_EVENTS) return;

    const [head] = await tx
      .select({ evidenceObjectId: evidenceObjectsTable.evidenceObjectId })
      .from(evidenceObjectsTable)
      .orderBy(desc(evidenceObjectsTable.sequence))
      .limit(1);
    let chainReference = head?.evidenceObjectId ?? null;
    const historyEndsAt = Date.now() - 1_000;
    let pending: (typeof evidenceObjectsTable.$inferInsert)[] = [];

    const flush = async () => {
      if (pending.length === 0) return;
      const rows = pending;
      pending = [];
      await tx.insert(evidenceObjectsTable).values(rows);
    };

    for (
      let eventIndex = firstMissingEvent;
      eventIndex < BENCHMARK_TOTAL_EVENTS;
      eventIndex++
    ) {
      const surfaceIndex = Math.floor(
        eventIndex / BENCHMARK_EVENTS_PER_SURFACE,
      );
      const observationTimestamp = new Date(
        historyEndsAt -
          (BENCHMARK_TOTAL_EVENTS - 1 - eventIndex) * 1_000,
      );
      const eventType = `benchmark.surface.${surfaceIndex}`;
      const correlationId = `dos-cycle-benchmark-v2-${eventIndex}`;
      const descriptor: EventDescriptor = {
        descriptor_version: "1.0",
        source_system_id: BENCHMARK_SOURCE_SYSTEM_ID,
        event_type: eventType,
        observed_timestamp: observationTimestamp.toISOString(),
        origin_timestamp: null,
        stream_id: null,
        correlation_id: correlationId,
        metadata: {},
      };
      const evidenceHash =
        `sha256:${sha256Hex(`dos-cycle-benchmark-v2-${eventIndex}`)}`;
      const evidenceObjectId = recomputeEvidenceObjectId(
        descriptor.observed_timestamp,
        descriptor,
        evidenceHash,
        chainReference,
      );

      pending.push({
        evidenceObjectId,
        observationTimestamp,
        eventDescriptor: descriptor,
        sourceSystemId: BENCHMARK_SOURCE_SYSTEM_ID,
        eventType,
        correlationId,
        evidenceHash,
        chainReference,
        witnessAttestation: attest(evidenceObjectId),
      });
      chainReference = evidenceObjectId;

      if (pending.length === 500) {
        await flush();
      }
    }
    await flush();
  });
}

async function run() {
  console.log("DOS integration tests");
  console.log("---------------------");
  console.log("Initializing CVS keys…");
  await initKeys();
  await enforceWorm();
  await ensureDosMonitorIndexes();
  console.log("Keys ready.\n");

  // Unique suffix so parallel/sequential runs don't collide.
  const run = Date.now().toString(36);
  const surfaceA = `test-dos-alpha-${run}`;
  const surfaceB = `test-dos-beta-${run}`;
  const surfaceGap = `test-dos-gap-${run}`;
  const sourceGap = `sys-gap-test-${run}`;
  const surfaceCovered = `test-dos-covered-${run}`;
  const surfaceSilent = `test-dos-silent-${run}`;

  // ── 0. Trusted system namespace ──────────────────────────────────────────
  console.log("0. Trusted system namespace");

  await test("public capture cannot forge CVS lifecycle evidence", async () => {
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    try {
      const { port } = server.address() as AddressInfo;
      const attempts = [
        {
          source_system_id: "cvs.system",
          event_type: "external.recovery",
        },
        {
          source_system_id: `untrusted-${run}`,
          event_type: "cvs.coverage_gap_resolved",
        },
      ];
      for (const [index, attempt] of attempts.entries()) {
        const correlationId = `forged-gap-${run}-${index}`;
        const response = await fetch(`http://127.0.0.1:${port}/api/cvs/events`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...attempt,
            correlation_id: correlationId,
            payload: { forged: true },
            metadata: {
              cvs_provenance: "internal",
              surface_id: surfaceGap,
              gap_end: new Date().toISOString(),
            },
          }),
        });
        assert(response.status === 403,
          `expected reserved namespace rejection, got HTTP ${response.status}`);
        const forgedRows = await db.select()
          .from(evidenceObjectsTable)
          .where(eq(evidenceObjectsTable.correlationId, correlationId));
        assert(forgedRows.length === 0,
          "reserved namespace request must not append evidence");
      }
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => err ? reject(err) : resolve());
      });
    }
  });

  // ── 1. Manifest hash verifiability ────────────────────────────────────────
  console.log("1. Manifest content verifiability");

  await deleteSurface(surfaceA);
  await deleteSurface(surfaceB);

  await test("manifest_hash recomputable after initial registration", async () => {
    await upsertSurface({ surfaceId: surfaceA, displayName: "Alpha", sourceSystemId: "sys-alpha", expectedEventTypes: ["alpha.created"], silenceThresholdSeconds: 300 });
    await upsertSurface({ surfaceId: surfaceB, displayName: "Beta", sourceSystemId: "sys-beta", expectedEventTypes: [], silenceThresholdSeconds: 600 });
    const { latestManifest: m } = await getCurrentManifest();
    assert(m !== null, "manifest record must exist");
    const content = m!.manifestContent as { surfaces: unknown[] };
    const recomputed = `sha256:${sha256Hex(canonicalSerialize(content))}`;
    assert(recomputed === m!.manifestHash, `hash mismatch: stored=${m!.manifestHash} recomputed=${recomputed}`);
  });

  await test("manifest Evidence Object is linked (anchoredEvidenceId set)", async () => {
    const { latestManifest: m } = await getCurrentManifest();
    assert(m !== null, "manifest record must exist");
    assert(m!.anchoredEvidenceId !== null && m!.anchoredEvidenceId !== undefined,
      `anchoredEvidenceId should be set, got: ${m!.anchoredEvidenceId}`);
    // Verify the Evidence Object row actually exists in the chain.
    const rows = await db.select({ id: evidenceObjectsTable.evidenceObjectId })
      .from(evidenceObjectsTable)
      .where(eq(evidenceObjectsTable.evidenceObjectId, m!.anchoredEvidenceId!));
    assert(rows.length === 1, "manifest Evidence Object row must exist in evidence_objects");
  });

  await test("manifest_hash verifiable after surface update", async () => {
    await upsertSurface({ surfaceId: surfaceA, displayName: "Alpha v2", sourceSystemId: "sys-alpha", expectedEventTypes: ["alpha.created", "alpha.deleted"], silenceThresholdSeconds: 120 });
    const { latestManifest: m } = await getCurrentManifest();
    const content = m!.manifestContent as { surfaces: { surface_id: string; silence_threshold_seconds: number }[] };
    const recomputed = `sha256:${sha256Hex(canonicalSerialize(content))}`;
    assert(recomputed === m!.manifestHash, `hash mismatch after update`);
    const alphaDef = content.surfaces.find((s) => s.surface_id === surfaceA);
    assert(alphaDef?.silence_threshold_seconds === 120, "updated threshold not in manifest content");
  });

  await test("manifest_hash verifiable after deactivation; deactivated surface absent", async () => {
    await deactivateSurface(surfaceB);
    const { latestManifest: m } = await getCurrentManifest();
    const content = m!.manifestContent as { surfaces: { surface_id: string }[] };
    const recomputed = `sha256:${sha256Hex(canonicalSerialize(content))}`;
    assert(recomputed === m!.manifestHash, `hash mismatch after deactivation`);
    assert(!content.surfaces.some((s) => s.surface_id === surfaceB), "deactivated surface must not appear in manifest content");
  });

  await test("each surface change produces a distinct manifest version", async () => {
    const manifests = await db.select({ v: dosManifestsTable.manifestVersion })
      .from(dosManifestsTable)
      .orderBy(dosManifestsTable.id);
    const versions = manifests.map((r) => r.v);
    const unique = new Set(versions);
    assert(unique.size === versions.length, "duplicate manifest versions found");
  });

  // ── 2. Gap timing ─────────────────────────────────────────────────────────
  console.log("\n2. Gap detection timing");

  _clearGapStateForTesting();
  await deleteSurface(surfaceGap);

  await test("no gap emitted within grace period (threshold=2s, checked immediately)", async () => {
    await upsertSurface({ surfaceId: surfaceGap, displayName: "Gap test", sourceSystemId: sourceGap, expectedEventTypes: [], silenceThresholdSeconds: 2 });
    _clearGapStateForTesting();
    await runDosMonitorCycle();
    // Should NOT have emitted a gap — surface was just registered
    const gaps = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_detected"),
        like(evidenceObjectsTable.correlationId, `gap_${surfaceGap}_%`),
      ));
    assert(gaps.length === 0, `gap emitted too early: expected 0, got ${gaps.length}`);
  });

  await test("gap emitted once after silence exceeds threshold", async () => {
    // Wait long enough for the 2-second threshold to expire.
    await sleep(2200);
    _clearGapStateForTesting();
    await runDosMonitorCycle();
    const gaps = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_detected"),
        like(evidenceObjectsTable.correlationId, `gap_${surfaceGap}_%`),
      ));
    assert(gaps.length === 1, `expected exactly 1 gap Evidence Object, got ${gaps.length}`);
  });

  await test("second monitor cycle does NOT emit a duplicate gap (idempotency)", async () => {
    // activeGaps is still populated from the previous cycle — no clear.
    await runDosMonitorCycle();
    const gaps = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_detected"),
        like(evidenceObjectsTable.correlationId, `gap_${surfaceGap}_%`),
      ));
    assert(gaps.length === 1, `expected 1 gap Evidence Object after second cycle, got ${gaps.length}`);
  });

  await test("restart reconstructs the active gap without duplicating detection", async () => {
    _clearGapStateForTesting();
    await runDosMonitorCycle();
    const gaps = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_detected"),
        like(evidenceObjectsTable.correlationId, `gap_${surfaceGap}_%`),
      ));
    assert(gaps.length === 1, `expected one durable gap after restart, got ${gaps.length}`);
  });

  await test("long-running silence remains one gap across another restart", async () => {
    await sleep(2200);
    _clearGapStateForTesting();
    await runDosMonitorCycle();
    const gaps = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_detected"),
        like(evidenceObjectsTable.correlationId, `gap_${surfaceGap}_%`),
      ));
    assert(gaps.length === 1,
      `expected one gap throughout a long-running silence, got ${gaps.length}`);
  });

  await test("restart followed by a new event resolves the durable gap", async () => {
    _clearGapStateForTesting();
    const resumedEvent = await witness({
      sourceSystemId: sourceGap,
      eventType: "gap-test.resumed",
      evidenceHash: `sha256:${"a".repeat(64)}`,
      correlationId: `gap-resumed-${run}`,
    });
    // Simulate monitor polling delay: the API must still report the event time,
    // not the later resolution-marker write time.
    await sleep(50);
    await runDosMonitorCycle();

    const resolutions = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_resolved"),
        like(evidenceObjectsTable.correlationId, `gap_resolved_${surfaceGap}_%`),
      ));
    assert(resolutions.length === 1, `expected one resolution Evidence Object, got ${resolutions.length}`);

    const metadata = (resolutions[0]!.eventDescriptor as {
      metadata: Record<string, string>;
    }).metadata;
    assert(metadata["surface_id"] === surfaceGap, "resolution metadata must name the surface");
    assert(metadata["gap_end"] === resumedEvent.observationTimestamp.toISOString(),
      "gap_end must equal the new event timestamp");
    assert(metadata["gap_start"] !== undefined, "resolution metadata must contain gap_start");
    assert(Number(metadata["gap_duration_seconds"]) > 0,
      "resolution metadata must contain a positive gap duration");
    assert(metadata["recovery_evidence_id"] === resumedEvent.evidenceObjectId,
      "resolution must identify the exact recovery Evidence Object");
    assert(Number(metadata["recovery_sequence"]) === resumedEvent.sequence,
      "resolution must identify the exact recovery sequence");
    const recomputedDuration =
      (new Date(metadata["gap_end"]!).getTime() -
        new Date(metadata["gap_start"]!).getTime()) /
      1000;
    assert(Number(metadata["gap_duration_seconds"]) === recomputedDuration,
      "gap duration must recompute exactly from signed metadata");

    const [surface] = await db.select()
      .from(dosSurfacesTable)
      .where(eq(dosSurfacesTable.surfaceId, surfaceGap));
    const status = await surfaceStatus(surface!);
    assert(status.lastGapResolvedAt?.toISOString() === resumedEvent.observationTimestamp.toISOString(),
      "surface status must expose the signed recovery event timestamp");
    assert(resolutions[0]!.observationTimestamp.getTime() > status.lastGapResolvedAt!.getTime(),
      "recovery status must not drift to the later monitor-write timestamp");
  });

  await test("resolved gaps do NOT emit duplicate resolution markers", async () => {
    _clearGapStateForTesting();
    await runDosMonitorCycle();
    const resolutions = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_resolved"),
        like(evidenceObjectsTable.correlationId, `gap_resolved_${surfaceGap}_%`),
      ));
    assert(resolutions.length === 1, `expected one resolution marker after another cycle, got ${resolutions.length}`);
  });

  await test("a later silence after recovery emits exactly one new gap", async () => {
    await sleep(2200);
    _clearGapStateForTesting();
    await runDosMonitorCycle();
    const gaps = await db.select()
      .from(evidenceObjectsTable)
      .where(and(
        eq(evidenceObjectsTable.sourceSystemId, "cvs.system"),
        eq(evidenceObjectsTable.eventType, "cvs.coverage_gap_detected"),
        like(evidenceObjectsTable.correlationId, `gap_${surfaceGap}_%`),
      ));
    assert(gaps.length === 2,
      `expected one new gap after recovery, got ${gaps.length} total`);
  });

  await deleteSurface(surfaceA);
  await deleteSurface(surfaceGap);

  // ── 3. Coverage attestation ───────────────────────────────────────────────
  console.log("\n3. Coverage attestation");

  await deleteSurface(surfaceCovered);
  await deleteSurface(surfaceSilent);

  await test("attestation reports the correct covered and silent counts", async () => {
    const covered = await upsertSurface({
      surfaceId: surfaceCovered,
      displayName: "Covered attestation test surface",
      sourceSystemId: `sys-covered-${run}`,
      expectedEventTypes: ["attestation-test.observed"],
      silenceThresholdSeconds: 60,
    });
    await upsertSurface({
      surfaceId: surfaceSilent,
      displayName: "Silent attestation test surface",
      sourceSystemId: `sys-silent-${run}`,
      expectedEventTypes: ["attestation-test.observed"],
      silenceThresholdSeconds: 1,
    });
    await witness({
      sourceSystemId: covered.sourceSystemId,
      eventType: "attestation-test.observed",
      evidenceHash: `sha256:${sha256Hex(`covered-${surfaceCovered}`)}`,
      correlationId: `covered_${surfaceCovered}`,
    });
    await db.update(dosSurfacesTable)
      .set({ updatedAt: new Date(Date.now() - 5_000) })
      .where(eq(dosSurfacesTable.surfaceId, surfaceSilent));

    const [{ maxSequence }] = await db.select({
      maxSequence: sql<number>`coalesce(max(${evidenceObjectsTable.sequence}), 0)`,
    }).from(evidenceObjectsTable);
    _resetDosMonitorStateForTesting();
    await runDosMonitorCycle();

    const attestation = await latestCoverageAttestation(Number(maxSequence));
    assert(attestation !== undefined, "coverage attestation must be emitted");
    const metadata = (attestation!.eventDescriptor as {
      metadata?: Record<string, string>;
    }).metadata;
    assert(metadata !== undefined,
      "attestation descriptor must contain signed metadata");
    assert(metadata!.total_surfaces === "2",
      `expected total_surfaces=2, got ${metadata!.total_surfaces}`);
    assert(metadata!.covered_surfaces === "1",
      `expected covered_surfaces=1, got ${metadata!.covered_surfaces}`);
    assert(metadata!.silent_surfaces === "1",
      `expected silent_surfaces=1, got ${metadata!.silent_surfaces}`);
    assert(metadata!.coverage_percent === "50",
      `expected coverage_percent=50, got ${metadata!.coverage_percent}`);

    const coveredStatus = await surfaceStatus(
      covered,
      attestation!.observationTimestamp,
    );
    const [silent] = await db.select()
      .from(dosSurfacesTable)
      .where(eq(dosSurfacesTable.surfaceId, surfaceSilent))
      .limit(1);
    const silentStatus = await surfaceStatus(
      silent!,
      attestation!.observationTimestamp,
    );
    assert(!coveredStatus.gapActive,
      "covered test surface must be counted as covered");
    assert(silentStatus.gapActive,
      "silent test surface must be counted as silent");
  });

  await deleteSurface(surfaceCovered);
  await deleteSurface(surfaceSilent);

  // ── 4. Latest-event matching rules ────────────────────────────────────────
  console.log("\n4. Latest-event matching rules");

  await test("batched lookup preserves source and event-type filters and excludes CVS system events", async () => {
    const sourceSystemId = `sys-dos-lookup-rules-${run}`;
    const otherSourceSystemId = `sys-dos-lookup-other-${run}`;
    const expected = await witness({
      sourceSystemId,
      eventType: "lookup.expected",
      evidenceHash: `sha256:${sha256Hex(`expected-${run}`)}`,
      correlationId: `lookup-expected-${run}`,
    });
    const ignored = await witness({
      sourceSystemId,
      eventType: "lookup.ignored",
      evidenceHash: `sha256:${sha256Hex(`ignored-${run}`)}`,
      correlationId: `lookup-ignored-${run}`,
    });
    await witness({
      sourceSystemId: otherSourceSystemId,
      eventType: "lookup.expected",
      evidenceHash: `sha256:${sha256Hex(`other-source-${run}`)}`,
      correlationId: `lookup-other-source-${run}`,
    });
    const filteredSurfaceId = `test-dos-lookup-filtered-${run}`;
    const anyEventSurfaceId = `test-dos-lookup-any-${run}`;
    const systemSurfaceId = `test-dos-lookup-system-${run}`;
    const timestamps = await getLastEventTimestamps([
      {
        surfaceId: filteredSurfaceId,
        sourceSystemId,
        expectedEventTypes: ["lookup.expected"],
      },
      {
        surfaceId: anyEventSurfaceId,
        sourceSystemId,
        expectedEventTypes: [],
      },
      {
        surfaceId: systemSurfaceId,
        sourceSystemId: "cvs.system",
        expectedEventTypes: [],
      },
    ]);

    assert(
      timestamps.get(filteredSurfaceId)?.getTime() ===
        expected.observationTimestamp.getTime(),
      "filtered surface must use the latest expected event from its source",
    );
    assert(
      timestamps.get(anyEventSurfaceId)?.getTime() ===
        ignored.observationTimestamp.getTime(),
      "unfiltered surface must use the latest non-CVS event from its source",
    );
    assert(
      timestamps.get(systemSurfaceId) === null,
      "surface with only CVS system events must remain unobserved",
    );
  });

  // ── 5. Concurrent registration ────────────────────────────────────────────
  console.log("\n5. Concurrent registration (serialization)");

  const surfaceC = `test-dos-concurrent-c-${run}`;
  const surfaceD = `test-dos-concurrent-d-${run}`;
  await deleteSurface(surfaceC);
  await deleteSurface(surfaceD);

  await test("concurrent registrations both appear in the final manifest", async () => {
    // Fire both upserts in parallel. The advisory lock serializes them so
    // the later-committed manifest snapshot always includes both surfaces.
    await Promise.all([
      upsertSurface({ surfaceId: surfaceC, displayName: "Concurrent C", sourceSystemId: "sys-c", expectedEventTypes: [], silenceThresholdSeconds: 300 }),
      upsertSurface({ surfaceId: surfaceD, displayName: "Concurrent D", sourceSystemId: "sys-d", expectedEventTypes: [], silenceThresholdSeconds: 300 }),
    ]);

    const { latestManifest: m } = await getCurrentManifest();
    assert(m !== null, "manifest must exist after concurrent registration");

    const content = m!.manifestContent as { surfaces: { surface_id: string }[] };

    // The latest manifest must include both surfaces.
    const hasC = content.surfaces.some((s) => s.surface_id === surfaceC);
    const hasD = content.surfaces.some((s) => s.surface_id === surfaceD);
    assert(hasC && hasD, `latest manifest missing surfaces: hasC=${hasC} hasD=${hasD}`);

    // The manifest hash must be independently recomputable.
    const recomputed = `sha256:${sha256Hex(canonicalSerialize(content))}`;
    assert(recomputed === m!.manifestHash, `hash mismatch after concurrent registration`);
  });

  await deleteSurface(surfaceC);
  await deleteSurface(surfaceD);

  // ── 6. Routine cycle at the configured surface limit ──────────────────────
  console.log("\n6. Routine monitor-cycle performance");

  await test("checks 500 surfaces against 50,000 historical events within the cycle budget", async () => {
    assert(
      MAX_ACTIVE_SURFACES === BENCHMARK_SURFACE_COUNT,
      `performance fixture requires CVS_MAX_SURFACES=${BENCHMARK_SURFACE_COUNT}, got ${MAX_ACTIVE_SURFACES}`,
    );

    await ensureRoutineCycleBenchmarkHistory();
    const performanceRun = randomUUID();
    const fixtureSurfaces = Array.from(
      { length: BENCHMARK_SURFACE_COUNT },
      (_, index) => ({
        surfaceId: `test-dos-cycle-performance-${performanceRun}-${index}`,
        displayName: `Cycle performance surface ${index}`,
        sourceSystemId: BENCHMARK_SOURCE_SYSTEM_ID,
        expectedEventTypes: [`benchmark.surface.${index}`],
        silenceThresholdSeconds: 315_360_000,
        // Without a matching event this baseline is already beyond the
        // ten-year threshold, so attestation also proves every type was found.
        updatedAt: new Date(
          Date.now() - 11 * 365 * 24 * 60 * 60 * 1_000,
        ),
      }),
    );

    try {
      await db.insert(dosSurfacesTable).values(fixtureSurfaces);
      const [{ maxSequence }] = await db
        .select({
          maxSequence: sql<number>`coalesce(max(${evidenceObjectsTable.sequence}), 0)`,
        })
        .from(evidenceObjectsTable);

      _resetDosMonitorStateForTesting();
      const startedAt = performance.now();
      await runDosMonitorCycle();
      const monitorCycleMs = performance.now() - startedAt;
      const monitorCycleBudgetMs = Number(
        process.env["CVS_DOS_MONITOR_CYCLE_MAX_MS"] ?? "2000",
      );
      console.log(
        `  routine cycle for ${BENCHMARK_SURFACE_COUNT} filtered surfaces over one ${BENCHMARK_TOTAL_EVENTS}-event source: ${monitorCycleMs.toFixed(1)}ms`,
      );
      assert(
        monitorCycleMs < monitorCycleBudgetMs,
        `routine monitor cycle took ${monitorCycleMs.toFixed(1)}ms (budget ${monitorCycleBudgetMs}ms)`,
      );

      const attestation = await latestCoverageAttestation(
        Number(maxSequence),
      );
      assert(attestation !== undefined, "benchmark attestation must be emitted");
      const metadata = (
        attestation!.eventDescriptor as {
          metadata?: Record<string, string>;
        }
      ).metadata;
      assert(
        metadata?.total_surfaces === String(BENCHMARK_SURFACE_COUNT),
        `expected ${BENCHMARK_SURFACE_COUNT} benchmark surfaces, got ${metadata?.total_surfaces}`,
      );
      assert(
        metadata?.covered_surfaces === String(BENCHMARK_SURFACE_COUNT),
        `all benchmark surfaces must have a qualifying event, got ${metadata?.covered_surfaces} covered`,
      );
    } finally {
      await db
        .delete(dosSurfacesTable)
        .where(
          like(
            dosSurfacesTable.surfaceId,
            `test-dos-cycle-performance-${performanceRun}-%`,
          ),
        );
      _resetDosMonitorStateForTesting();
    }
  });

  await test("checks 500 active gaps against deep history without per-gap queries", async () => {
    const performanceRun = randomUUID();
    const fixtureSurfaces = Array.from(
      { length: BENCHMARK_SURFACE_COUNT },
      (_, index) => ({
        surfaceId: `test-dos-cycle-recovery-${performanceRun}-${index}`,
        displayName: `Cycle recovery surface ${index}`,
        sourceSystemId: BENCHMARK_SOURCE_SYSTEM_ID,
        expectedEventTypes: [`benchmark.surface.${index}`],
        silenceThresholdSeconds: 1,
        updatedAt: new Date(Date.now() - 60_000),
      }),
    );
    const correlationPrefix =
      `gap_test-dos-cycle-recovery-${performanceRun}-`;

    try {
      await db.insert(dosSurfacesTable).values(fixtureSurfaces);
      _resetDosMonitorStateForTesting();

      // Establish one active gap per surface. This setup is intentionally not
      // timed because it appends 500 durable gap Evidence Objects.
      await runDosMonitorCycle();
      const [{ gapCountBefore }] = await db
        .select({ gapCountBefore: sql<number>`count(*)` })
        .from(evidenceObjectsTable)
        .where(like(evidenceObjectsTable.correlationId, `${correlationPrefix}%`));
      assert(
        Number(gapCountBefore) === BENCHMARK_SURFACE_COUNT,
        `expected ${BENCHMARK_SURFACE_COUNT} active gaps, got ${gapCountBefore}`,
      );

      const startedAt = performance.now();
      await runDosMonitorCycle();
      const monitorCycleMs = performance.now() - startedAt;
      const monitorCycleBudgetMs = Number(
        process.env["CVS_DOS_MONITOR_CYCLE_MAX_MS"] ?? "2000",
      );
      console.log(
        `  routine cycle for ${BENCHMARK_SURFACE_COUNT} active gaps over one ${BENCHMARK_TOTAL_EVENTS}-event source: ${monitorCycleMs.toFixed(1)}ms`,
      );
      assert(
        monitorCycleMs < monitorCycleBudgetMs,
        `active-gap monitor cycle took ${monitorCycleMs.toFixed(1)}ms (budget ${monitorCycleBudgetMs}ms)`,
      );

      const [{ gapCountAfter }] = await db
        .select({ gapCountAfter: sql<number>`count(*)` })
        .from(evidenceObjectsTable)
        .where(like(evidenceObjectsTable.correlationId, `${correlationPrefix}%`));
      assert(
        Number(gapCountAfter) === BENCHMARK_SURFACE_COUNT,
        `active-gap cycle emitted duplicates: expected ${BENCHMARK_SURFACE_COUNT}, got ${gapCountAfter}`,
      );
    } finally {
      await db
        .delete(dosSurfacesTable)
        .where(
          like(
            dosSurfacesTable.surfaceId,
            `test-dos-cycle-recovery-${performanceRun}-%`,
          ),
        );
      _resetDosMonitorStateForTesting();
    }
  });

  // ── 7. Restart recovery at the configured surface limit ───────────────────
  console.log("\n7. Startup recovery performance");

  await test("reconstructs 500 persisted gaps within the startup-cycle budget without duplicates", async () => {
    assert(
      MAX_ACTIVE_SURFACES === 500,
      `performance fixture requires CVS_MAX_SURFACES=500, got ${MAX_ACTIVE_SURFACES}`,
    );

    const performanceRun = randomUUID();
    const fixtureSurfaces = Array.from({ length: MAX_ACTIVE_SURFACES }, (_, index) => ({
      surfaceId: `test-dos-performance-${performanceRun}-${index}`,
      displayName: `Performance surface ${index}`,
      sourceSystemId: `sys-dos-performance-${performanceRun}-${index}`,
      expectedEventTypes: [],
      silenceThresholdSeconds: 1,
      updatedAt: new Date(Date.now() - 5_000),
    }));
    const correlationPrefix = `gap_test-dos-performance-${performanceRun}-`;

    try {
      // Insert the full configured surface limit in one statement. The first
      // cycle writes one gap for every silent surface, supplying durable state
      // for the restart simulation below.
      await db.insert(dosSurfacesTable).values(fixtureSurfaces);
      _resetDosMonitorStateForTesting();
      await runDosMonitorCycle();

      const [{ gapCountBeforeRestart }] = await db
        .select({ gapCountBeforeRestart: sql<number>`count(*)` })
        .from(evidenceObjectsTable)
        .where(like(evidenceObjectsTable.correlationId, `${correlationPrefix}%`));
      assert(
        Number(gapCountBeforeRestart) === MAX_ACTIVE_SURFACES,
        `expected ${MAX_ACTIVE_SURFACES} initial gap records, got ${gapCountBeforeRestart}`,
      );

      // Simulate a process restart: only the durable Evidence Objects remain.
      // Time the same hydration path invoked by startDosMonitor().
      _resetDosMonitorStateForTesting();
      const startedAt = performance.now();
      await restoreActiveGapsFromEvidence();
      const startupCycleMs = performance.now() - startedAt;
      const startupCycleBudgetMs = Number(
        process.env["CVS_DOS_STARTUP_CYCLE_MAX_MS"] ?? "5000",
      );
      console.log(
        `  startup recovery for ${MAX_ACTIVE_SURFACES} active surfaces: ${startupCycleMs.toFixed(1)}ms`,
      );
      assert(
        startupCycleMs < startupCycleBudgetMs,
        `startup recovery took ${startupCycleMs.toFixed(1)}ms (budget ${startupCycleBudgetMs}ms)`,
      );

      // The first post-startup cycle must respect the hydrated in-memory state.
      await runDosMonitorCycle();
      const [{ gapCountAfterRestart }] = await db
        .select({ gapCountAfterRestart: sql<number>`count(*)` })
        .from(evidenceObjectsTable)
        .where(like(evidenceObjectsTable.correlationId, `${correlationPrefix}%`));
      assert(
        Number(gapCountAfterRestart) === MAX_ACTIVE_SURFACES,
        `restart emitted duplicate gaps: expected ${MAX_ACTIVE_SURFACES}, got ${gapCountAfterRestart}`,
      );
    } finally {
      await db
        .delete(dosSurfacesTable)
        .where(like(dosSurfacesTable.surfaceId, `test-dos-performance-${performanceRun}-%`));
      _resetDosMonitorStateForTesting();
    }
  });

  // Cleanup
  await deleteSurface(surfaceA);
  await deleteSurface(surfaceGap);

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("FAILED:", err);
  process.exit(1);
});
