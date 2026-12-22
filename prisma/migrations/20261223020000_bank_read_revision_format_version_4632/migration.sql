-- Classifier fingerprint transition for the bank revision counter, third step. DB first, ONE transaction.
-- 20261207170000 moved the singleton to format-v1:0abe…; since then provenance.ts (cd2960ab6, 040dc40e5,
-- db4e877fa), the reviewed formula targets it imports, and math/segments.ts and displayWidth.ts changed —
-- all are classifier inputs — so ACTUAL_FORMAT_VERSION moved again. A read-only scan on 2026-12-23 re-classified
-- all 222,118 shared rows stamped 0abe with the new classifier: no stored format and no input digest
-- changed, and no row carried any other version.
-- The 4,820 shared rows without a stored format stay NULL: they are counted before and after, never stamped.
-- The operator tool scripts/db/apply-bank-format-version-migration.ts sets lock_timeout 3s,
-- takes the advisory lock, and after the LOCK below re-classifies every shared row stamped with
-- the previous version using the new classifier IN THIS SAME TRANSACTION. It refuses unless every
-- stored format and input digest agrees, so restamping the version string changes no fact.
-- Any RAISE below aborts the whole transaction: no row, counter or history changes survive.
-- statement
LOCK TABLE public.problem, public.unit, public.source_material, public.source_book
  IN SHARE ROW EXCLUSIVE MODE;
-- statement
DO $$
DECLARE
  from_version constant text := 'format-v1:0abe8076483d35cba8e968e00583a69c71080705b3cc4f52fcf74afb5ec8aaa9';
  to_version constant text := 'format-v1:4632f77465ca858a791672c825a804480e00b4a52a045445fb2dfa2dcea3defa';
  stored_version text;
  stored_invalid bigint;
  recount_old bigint;
  recount_new bigint;
BEGIN
  SELECT format_version, invalid_format_count INTO STRICT stored_version, stored_invalid
    FROM public.bank_read_revision WHERE id = 1 FOR UPDATE;
  IF stored_version IS DISTINCT FROM from_version THEN
    RAISE EXCEPTION 'BANK_FORMAT_TRANSITION_FROM_MISMATCH';
  END IF;
  SELECT count(*) INTO recount_old FROM public.problem
    WHERE pool = 'shared' AND (actual_format IS NULL OR actual_format_version IS DISTINCT FROM from_version);
  IF recount_old <> stored_invalid THEN
    RAISE EXCEPTION 'BANK_FORMAT_TRANSITION_COUNTER_DRIFT';
  END IF;
  UPDATE public.problem SET actual_format_version = to_version
    WHERE pool = 'shared' AND actual_format IS NOT NULL AND actual_format_version = from_version;
  SELECT count(*) INTO recount_new FROM public.problem
    WHERE pool = 'shared' AND (actual_format IS NULL OR actual_format_version IS DISTINCT FROM to_version);
  IF recount_new <> recount_old THEN
    RAISE EXCEPTION 'BANK_FORMAT_TRANSITION_RECOUNT_MISMATCH';
  END IF;
  UPDATE public.bank_read_revision
    SET format_version = to_version, invalid_format_count = recount_new, revision = revision + 1
    WHERE id = 1;
END;
$$;
