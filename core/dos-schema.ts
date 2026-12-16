import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "../logger";

/**
 * Ensure existing databases receive the indexes required by DOS monitoring.
 * Drizzle schema declarations describe fresh databases, but this service also
 * upgrades an already-running evidence store at startup.
 *
 * CONCURRENTLY avoids blocking evidence inserts from an older instance while
 * a deployment builds the index over a large append-only history.
 */
export async function ensureDosMonitorIndexes(): Promise<void> {
  await db.execute(sql`
    CREATE INDEX CONCURRENTLY IF NOT EXISTS evidence_latest_non_cvs_source_ts_idx
      ON evidence_objects (
        source_system_id,
        observation_timestamp DESC,
        sequence DESC
      )
      WHERE event_type NOT LIKE 'cvs.%'
  `);
  await db.execute(sql`
    CREATE INDEX CONCURRENTLY IF NOT EXISTS evidence_latest_non_cvs_source_type_ts_idx
      ON evidence_objects (
        source_system_id,
        event_type,
        observation_timestamp DESC,
        sequence DESC
      )
      WHERE event_type NOT LIKE 'cvs.%'
  `);
  await db.execute(sql`
    CREATE INDEX CONCURRENTLY IF NOT EXISTS evidence_recovery_non_cvs_source_sequence_idx
      ON evidence_objects (
        source_system_id,
        sequence
      )
      WHERE event_type NOT LIKE 'cvs.%'
  `);
  await db.execute(sql`
    CREATE INDEX CONCURRENTLY IF NOT EXISTS evidence_recovery_non_cvs_source_type_sequence_idx
      ON evidence_objects (
        source_system_id,
        event_type,
        sequence
      )
      WHERE event_type NOT LIKE 'cvs.%'
  `);
  await db.execute(sql`
    CREATE INDEX CONCURRENTLY IF NOT EXISTS evidence_gap_surface_recovery_idx
      ON evidence_objects (
        (event_descriptor->'metadata'->>'surface_id'),
        observation_timestamp DESC
      )
      WHERE source_system_id = 'cvs.system'
        AND event_type = 'cvs.coverage_gap_detected'
  `);
  await db.execute(sql`
    CREATE INDEX CONCURRENTLY IF NOT EXISTS evidence_dos_gap_lifecycle_surface_sequence_idx
      ON evidence_objects (
        (event_descriptor->'metadata'->>'surface_id'),
        sequence DESC
      )
      WHERE source_system_id = 'cvs.system'
        AND event_type IN (
          'cvs.coverage_gap_detected',
          'cvs.coverage_gap_resolved'
        )
        AND event_descriptor->'metadata'->>'cvs_provenance' = 'internal'
  `);
  logger.info("DOS monitor indexes ensured");
}