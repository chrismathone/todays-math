/**
 * 2026-12-18 서술형 교정의 운영 반영 manifest · 스냅숏 증거 (읽기 전용).
 *
 *   node --env-file=.env --conditions=react-server --import tsx \
 *     scripts/qa/reasoning-repair-20261218/manifest.ts manifest > manifest.json
 *   node --env-file=.env --conditions=react-server --import tsx \
 *     scripts/qa/reasoning-repair-20261218/manifest.ts snapshots > before.json
 *   (반영 뒤 같은 명령으로 after.json 을 받아 `diff before.json after.json` — 같아야 한다)
 *
 * DB 에는 아무것도 쓰지 않는다. 모든 조회는 `SET TRANSACTION READ ONLY` 안에서 돈다.
 *
 * manifest 는 교정한 유형의 운영 행마다
 *   - 지금 저장된 본문 · 정답 · 해설의 sha256 (반영 조건 — 이 값과 다르면 손대지 않는다)
 *   - 같은 매개변수로 지금 코드가 만드는 본문 · 정답 · 해설이 같은가
 *   - 다르면 «잠금 제안»(direct_use_allowed=false) SQL — 실행하지 않는다
 *   - 같은 유형에서 아직 은행에 없는 교정판(새 externalId) 목록 — 새로 들일 후보
 * 를 적는다. 기존 행의 content/answer/solution 은 고치지 않는다(스냅숏 · 기록 보존).
 */
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { sha256 } from "@/lib/examStudy/identity";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";

export const REPAIRED_FAMILY_IDS = [
  "reasoning-m1-j10203-formula-dcc82df16af9",
  "reasoning-m1-j10307-formula-6dd32a6b7c09",
  "reasoning-j10402-formula-0a2394098722",
  "reasoning-m1-j10204-formula-22b6ba8a7889",
  "reasoning-m2-j20409-formula-cab55f0e73ec",
  "reasoning-m2-j20703-formula-9cd75a0f46e8",
  "reasoning-m2-j20705-formula-6246f614e36e",
  "reasoning-m1-j10702-formula-6c828cb551d1",
  "reasoning-m1-j10302-formula-225d1afcc087",
  "reasoning-m2-j20402-formula-8249bdabc69a",
  "reasoning-m2-j20702-formula-9daaa2e09587",
  "reasoning-m1-j10505-formula-b2656db30fc1",
  "reasoning-m2-j20104-formula-bcf12e7c19e5",
  "reasoning-m2-j20206-formula-538d02ca62d2",
  "reasoning-m2-j20308-formula-8f10d9cdcbea",
  "reasoning-m1-j10203-formula-e94e285b4747",
  "reasoning-m1-j10703-formula-22656f707ed9",
  // 갈래 이름만 나눴다 — 본문 · 정답 · 해설은 그대로여야 한다.
  "reasoning-m1-phase2-inverse-graph-coordinate-change",
  "reasoning-m1-phase2-shared-quadrant-sign",
] as const;

const hex = (text: string | null) =>
  text === null ? null : createHash("sha256").update(text, "utf8").digest("hex");

type Fresh = {
  externalId: string;
  parameters: unknown;
  content: string;
  answer: string;
  solution: string;
};

function freshEditions(familyId: string): Fresh[] {
  const family = REASONING_STUDY_FAMILIES.find((f) => f.id === familyId);
  if (!family) throw new Error(`${familyId} 이 등록되어 있지 않다`);
  const out: Fresh[] = [];
  const seen = new Set<string>();
  if (family.paramDomain.kind !== "finite")
    throw new Error(`${familyId} 은 유한 판이 아니다`);
  for (let seed = 0; seed < family.paramDomain.size; seed++) {
    const item = family.generate(seed, 0);
    const parameters = family.canonicalParams(item);
    if (!item.rubric) throw new Error(`${familyId} 채점 기준이 없다`);
    const externalId = `reasoning:${sha256([family.id, parameters])}`;
    if (seen.has(externalId)) continue;
    seen.add(externalId);
    out.push({
      externalId,
      parameters,
      content: item.content,
      answer: item.answer,
      solution: serializeNativeSolution(item.solution, item.rubric),
    });
  }
  return out;
}

async function readOnly<T>(fn: (tx: typeof db) => Promise<T>): Promise<T> {
  return db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    return fn(tx as unknown as typeof db);
  });
}

async function manifest() {
  return readOnly(async (tx) => {
    const families = [];
    for (const familyId of REPAIRED_FAMILY_IDS) {
      const fresh = freshEditions(familyId);
      const byExternal = new Map(fresh.map((f) => [f.externalId, f]));
      const rows = await tx.problem.findMany({
        where: { familyKey: `reasoning:${familyId}` },
        select: {
          id: true,
          problemCode: true,
          externalId: true,
          content: true,
          answer: true,
          solution: true,
          reviewStatus: true,
          directUseAllowed: true,
        },
        orderBy: { problemCode: "asc" },
      });
      const stored = rows.map((row) => {
        const now = row.externalId ? byExternal.get(row.externalId) : undefined;
        const same =
          !!now &&
          now.content === row.content &&
          now.answer === row.answer &&
          now.solution === row.solution;
        const guard = {
          id: row.id,
          externalId: row.externalId,
          contentSha256: hex(row.content),
          answerSha256: hex(row.answer),
          solutionSha256: hex(row.solution),
        };
        return {
          problemCode: row.problemCode,
          reviewStatus: row.reviewStatus,
          directUseAllowed: row.directUseAllowed,
          ...guard,
          editionInCode: !!now,
          sameAsCode: same,
          changed: now
            ? {
                content: now.content !== row.content,
                answer: now.answer !== row.answer,
                solution: now.solution !== row.solution,
              }
            : null,
          proposal: same
            ? "유지"
            : "잠금(direct_use_allowed=false) — 본문·해설은 그대로 둔다",
          proposedSql: same
            ? null
            : `UPDATE problem SET direct_use_allowed = false, updated_at = now() WHERE id = '${row.id}' AND external_id = '${row.externalId}' AND direct_use_allowed = true AND encode(sha256(convert_to(content, 'UTF8')), 'hex') = '${guard.contentSha256}' AND encode(sha256(convert_to(coalesce(solution, ''), 'UTF8')), 'hex') = '${hex(row.solution ?? "")}';`,
        };
      });
      const inBank = new Set(rows.map((r) => r.externalId));
      families.push({
        familyId,
        familyKey: `reasoning:${familyId}`,
        storedRows: stored,
        newEditionsNotInBank: fresh
          .filter((f) => !inBank.has(f.externalId))
          .map((f) => ({
            externalId: f.externalId,
            parameters: f.parameters,
            contentSha256: hex(f.content),
            solutionSha256: hex(f.solution),
          })),
      });
    }
    return { generatedAt: new Date().toISOString(), families };
  });
}

/** 교정한 유형의 운영 행을 가리키는 모든 확정본 · 시험지 · 기록 — 반영 전후로 같아야 한다. */
async function snapshots() {
  return readOnly(async (tx) => {
    const keys = REPAIRED_FAMILY_IDS.map((id) => `reasoning:${id}`);
    const problems = await tx.problem.findMany({
      where: { familyKey: { in: keys } },
      select: { id: true, problemCode: true, content: true, answer: true, solution: true },
      orderBy: { problemCode: "asc" },
    });
    const ids = problems.map((p) => p.id);
    if (!ids.length) return { problems: [], references: {} };
    const q = (sql: string) => tx.$queryRawUnsafe<Record<string, unknown>[]>(sql, ids);
    const references = {
      textbook_problem_snapshot: await q(
        `SELECT id::text, problem_id::text, content_hash, snapshot_hash, md5(payload::text) AS payload_md5 FROM textbook_problem_snapshot WHERE problem_id = ANY($1::uuid[]) ORDER BY id`,
      ),
      textbook_item: await q(
        `SELECT ti.id::text, ti.snapshot_id::text FROM textbook_item ti JOIN textbook_problem_snapshot s ON s.id = ti.snapshot_id WHERE s.problem_id = ANY($1::uuid[]) ORDER BY ti.id`,
      ),
      test_problem: await q(
        `SELECT id::text, test_id::text, problem_id::text, snapshot_id::text FROM test_problem WHERE problem_id = ANY($1::uuid[]) ORDER BY id`,
      ),
      exam_question: await q(
        `SELECT id::text, problem_id::text FROM exam_question WHERE problem_id = ANY($1::uuid[]) ORDER BY id`,
      ),
      basket_item: await q(
        `SELECT id::text, problem_id::text FROM basket_item WHERE problem_id = ANY($1::uuid[]) ORDER BY id`,
      ),
      problem_report: await q(
        `SELECT id::text, problem_id::text FROM problem_report WHERE problem_id = ANY($1::uuid[]) ORDER BY id`,
      ),
      problem_review_log: await q(
        `SELECT count(*)::int AS n FROM problem_review_log WHERE problem_id = ANY($1::uuid[])`,
      ),
    };
    return {
      problems: problems.map((p) => ({
        id: p.id,
        problemCode: p.problemCode,
        contentSha256: hex(p.content),
        answerSha256: hex(p.answer),
        solutionSha256: hex(p.solution),
      })),
      references,
    };
  });
}

async function main() {
  const mode = process.argv[2];
  const result =
    mode === "manifest" ? await manifest() : mode === "snapshots" ? await snapshots() : null;
  if (!result) throw new Error("사용법: manifest.ts manifest | snapshots");
  process.stdout.write(`${JSON.stringify(result, null, 1)}\n`);
}

if (process.argv[1]?.endsWith("manifest.ts"))
  main()
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
