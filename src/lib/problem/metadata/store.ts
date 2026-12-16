import "server-only";

import { Prisma } from "@prisma/client";
import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";

export async function storeProblemMetadata(
  tx: Pick<Prisma.TransactionClient, "$executeRaw">,
  records: readonly { problemId: string; metadata: ProblemMetadata }[],
) {
  if (!records.length) return;
  const rows = records.map(({ problemId, metadata }) => ({
    problemId,
    ...metadata,
  }));
  await tx.$executeRaw(Prisma.sql`
    INSERT INTO public.problem_metadata
      (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details)
    SELECT "problemId", "schemaVersion", "contentDomain", "abilityDomain", "typeKey", provenance, details
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
    AS record("problemId" uuid, "schemaVersion" integer, "contentDomain" text,
      "abilityDomain" text, "typeKey" text, provenance text, details jsonb)
    ORDER BY "problemId"
    ON CONFLICT (problem_id) DO UPDATE SET
      schema_version = EXCLUDED.schema_version,
      content_domain = EXCLUDED.content_domain,
      ability_domain = EXCLUDED.ability_domain,
      type_key = EXCLUDED.type_key,
      provenance = EXCLUDED.provenance,
      details = EXCLUDED.details,
      updated_at = now()
    WHERE problem_metadata.provenance = 'existing_bank'
       AND EXCLUDED.provenance IN ('engine', 'ai', 'reviewed')
  `);
}
