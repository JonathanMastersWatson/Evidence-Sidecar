import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "../logger";

/**
 * Installs DB-level WORM enforcement on the evidence store. Idempotent; runs
 * at every startup so any environment (dev, production) is guarded.
 *
 * The only permitted mutation is a one-time `batch_id` assignment, which sits
 * outside the signed/hashed content. Everything else is rejected by the
 * database itself, not just by application discipline.
 */
export async function enforceWorm(): Promise<void> {
  await db.execute(sql`
    CREATE OR REPLACE FUNCTION cvs_worm_guard() RETURNS trigger AS $$
    BEGIN
      IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'WORM violation: evidence objects cannot be deleted';
      END IF;
      IF NEW.sequence IS DISTINCT FROM OLD.sequence
         OR NEW.evidence_object_id IS DISTINCT FROM OLD.evidence_object_id
         OR NEW.observation_timestamp IS DISTINCT FROM OLD.observation_timestamp
         OR NEW.event_descriptor IS DISTINCT FROM OLD.event_descriptor
         OR NEW.source_system_id IS DISTINCT FROM OLD.source_system_id
         OR NEW.event_type IS DISTINCT FROM OLD.event_type
         OR NEW.correlation_id IS DISTINCT FROM OLD.correlation_id
         OR NEW.evidence_hash IS DISTINCT FROM OLD.evidence_hash
         OR NEW.chain_reference IS DISTINCT FROM OLD.chain_reference
         OR NEW.witness_attestation IS DISTINCT FROM OLD.witness_attestation THEN
        RAISE EXCEPTION 'WORM violation: evidence object content is immutable';
      END IF;
      IF OLD.batch_id IS NOT NULL AND NEW.batch_id IS DISTINCT FROM OLD.batch_id THEN
        RAISE EXCEPTION 'WORM violation: batch_id can only be assigned once';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'cvs_worm_guard_update') THEN
        CREATE TRIGGER cvs_worm_guard_update BEFORE UPDATE ON evidence_objects
          FOR EACH ROW EXECUTE FUNCTION cvs_worm_guard();
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'cvs_worm_guard_delete') THEN
        CREATE TRIGGER cvs_worm_guard_delete BEFORE DELETE ON evidence_objects
          FOR EACH ROW EXECUTE FUNCTION cvs_worm_guard();
      END IF;
    END $$;
  `);
  logger.info("WORM guard triggers enforced on evidence store");
}
