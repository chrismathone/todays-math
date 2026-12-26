/** 엔진 적재기의 짝 증명 경로. 2026-10-18 승인 바이트를 보존하려고
 * 승인 도구의 비공개 권한 검사·잠금·한 행 CAS만 이곳에 둔다. */
import { Prisma } from "@prisma/client";
import {
  parseQuestionExternalId,
  proveQuestionPair,
} from "../../src/lib/problem/questionPairProof";
import { fillMissingActualFormats } from "../../src/lib/problem/writeActualFormat";
import {
  questionPayloadDigest,
  rawQuestionPairRow,
  type RawQuestionRow,
  type QuestionOperatorClient,
  type QuestionTransactionHost,
} from "./question-group-backfill";

async function quarantineOverlap(
  client: QuestionOperatorClient,
  ids: readonly string[],
): Promise<number> {
  let count = 0;
  for (let i = 0; i < ids.length; i += 5000) {
    const rows = await client.$queryRaw<{ n: bigint }[]>(
      Prisma.sql`SELECT count(*)::bigint AS n FROM public.problem_outer_wall_quarantine WHERE problem_id IN (${Prisma.join(ids.slice(i, i + 5000).map((id) => Prisma.sql`${id}::uuid`))})`,
    );
    count += Number(rows[0].n);
  }
  return count;
}

async function assertQuestionDdlReady(client: QuestionOperatorClient) {
  const rows = await client.$queryRaw<
    {
      prosecdef: boolean;
      proconfig: string[];
      public_execute: boolean;
      anon_execute: boolean;
      authenticated_execute: boolean;
    }[]
  >`
    SELECT p.prosecdef,p.proconfig,
      EXISTS(SELECT 1 FROM aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE') AS public_execute,
      has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
      has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    JOIN pg_trigger t ON t.tgfoid=p.oid AND t.tgrelid='public.problem'::regclass AND t.tgname='problem_question_group_invalidate' AND t.tgenabled IN ('O','A')
    WHERE n.nspname='public' AND p.proname='invalidate_problem_question_group_key'`;
  if (
    rows.length !== 1 ||
    rows[0].prosecdef ||
    !rows[0].proconfig.includes("search_path=pg_catalog, public") ||
    rows[0].public_execute ||
    rows[0].anon_execute ||
    rows[0].authenticated_execute
  )
    throw new Error("Question invalidation DDL/permissions are not ready");
  const access = await client.$queryRaw<
    { rolname: string; can_insert: boolean; can_update: boolean }[]
  >`
    SELECT rolname,has_column_privilege(oid,'public.problem','question_group_key','INSERT') AS can_insert,
      has_column_privilege(oid,'public.problem','question_group_key','UPDATE') AS can_update
    FROM pg_roles WHERE rolname IN ('anon','authenticated') ORDER BY rolname`;
  if (
    access.length !== 2 ||
    access.some((role) => role.can_insert || role.can_update)
  )
    throw new Error("Unprivileged proof-key writes are not blocked");
}
function keyOf(row: RawQuestionRow): string | null {
  return (row.payload.question_group_key as string | null) ?? null;
}
async function casKey(
  tx: QuestionOperatorClient,
  row: RawQuestionRow,
  key: string | null,
) {
  const payload = { ...row.payload };
  delete payload.question_group_key;
  const n = await tx.$executeRaw(
    Prisma.sql`UPDATE public.problem AS p SET question_group_key=${key} WHERE p.id=${row.id}::uuid AND p.question_group_key IS NOT DISTINCT FROM ${keyOf(row)} AND (to_jsonb(p)-'question_group_key')=${JSON.stringify(payload)}::jsonb`,
  );
  if (n !== 1) throw new Error(`Row CAS failed: ${row.id}`);
}

/** 쓰기 전 CAS는 형식 열을 포함한 전 행을 검사한다. 묶음 키 변경 트리거가
 * 무효화하는 세 열은 쓴 뒤 업무 값의 동일성을 확인할 때만 비교에서 뺀다. */
function loaderDigest(row: RawQuestionRow) {
  const payload = { ...row.payload };
  delete payload.actual_format;
  delete payload.actual_format_version;
  delete payload.actual_format_digest;
  return questionPayloadDigest(payload);
}

/** Loader path: only persisted, rendered actual pairs may acquire a key.
 * Unsupported/native-singleton groups stay NULL. This is called only after the
 * loader's existing import authorization and provenance readback have passed.
 */
export async function assignProvenEngineQuestionGroups(
  client: QuestionTransactionHost,
  externalIds: readonly string[],
) {
  const groups = new Map<string, string[]>();
  for (const externalId of externalIds) {
    const parsed = parseQuestionExternalId(externalId);
    if (!parsed) continue;
    const pair = ["단답형", "객관식"].map((format) =>
      externalId.replace(/\|(단답형|객관식)(?=\|s-?\d+$|$)/, `|${format}`),
    );
    groups.set(JSON.stringify(parsed.tuple), pair);
  }
  if (!groups.size) return { proved: 0, unproved: 0, unchanged: 0 };
  await assertQuestionDdlReady(client);
  let proved = 0,
    unproved = 0,
    unchanged = 0;
  for (const external of [...groups.values()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    const ids: string[] = [];
    const outcome = await client.$transaction(
      async (tx) => {
        await tx.$executeRaw`SET LOCAL lock_timeout='3s'`;
        const rows = await tx.$queryRaw<RawQuestionRow[]>(
          Prisma.sql`SELECT p.id::text,to_jsonb(p) AS payload FROM public.problem p WHERE p.external_id IN (${Prisma.join(external)}) ORDER BY p.id FOR UPDATE`,
        );
        if (rows.length !== 2) return "unproved";
        if (
          (await quarantineOverlap(
            tx,
            rows.map((r) => r.id),
          )) !== 0
        )
          throw new Error("Loader pair intersects outer-wall quarantine");
        const proof = proveQuestionPair(rows.map(rawQuestionPairRow));
        if (!proof.ok) {
          if (proof.reason === "existingKeyConflict")
            throw new Error("Loader cannot replace an existing key");
          return "unproved";
        }
        ids.push(...rows.map((r) => r.id));
        if (rows.every((r) => keyOf(r) === proof.key)) return "unchanged";
        const expected = new Map(rows.map((r) => [r.id, loaderDigest(r)]));
        for (const row of rows)
          if (keyOf(row) !== proof.key) await casKey(tx, row, proof.key);
        const after = await tx.$queryRaw<RawQuestionRow[]>(
          Prisma.sql`SELECT p.id::text,to_jsonb(p) AS payload FROM public.problem p WHERE p.external_id IN (${Prisma.join(external)}) ORDER BY p.id`,
        );
        if (
          after.length !== 2 ||
          after.some(
            (r) =>
              loaderDigest(r) !== expected.get(r.id) || keyOf(r) !== proof.key,
          )
        )
          throw new Error("Loader key readback changed payload or eligibility");
        return "proved";
      },
      { timeout: 15000 },
    );
    // 키 거래가 확정된 뒤 두 행 모두 다시 본다. 재시도 때도 지난번에 빈 칸만 채운다.
    if (ids.length) await fillMissingActualFormats(client, ids);
    if (outcome === "proved") proved++;
    else if (outcome === "unchanged") unchanged++;
    else unproved++;
  }
  return { proved, unproved, unchanged };
}
