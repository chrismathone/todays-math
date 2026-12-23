/**
 * 고등 문항의 자격을 코드 목록으로 볼 때와 승인 표로 볼 때를 PGlite 로 견준다. 운영 DB 는 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/engine-approval/scale.ts [자격 행 수=3699,5000,10000,30000] [문항 행 수=60000]
 *
 * 저장소의 마이그레이션을 모두 올린 DB 다. 문항 표의 크기는 그대로 두고 자격 있는 행의 수만 바꾼다. 자격 행을
 * 뺀 나머지도 같은 단원에 있는 엔진 근거 행이라, 두 방식 모두 골라내는 일을 한다. 절대 시간은 이 기계의 값이다.
 * 인자가 Prisma 의 한도를 넘으면 부르지 않는다(불러 보면 엔진이 멈춘다). 은행 전체 세기는 원시 SQL 의 값이다.
 */
import { Prisma, PrismaClient } from "@prisma/client";
import { pglitePrisma } from "../../../src/__tests__/helpers/pglitePrisma";
import { openTextbookDb } from "../../../src/__tests__/helpers/textbookPglite";
import {
  engineProvenanceFromApprovals,
  engineProvenanceWith,
  type HighEngineEntry,
} from "../../../src/lib/problem/engineProvenance";
import { questionPredicateSql } from "../../../src/lib/problem/questionCountSql";
import { approvalInsertSql } from "./rows";

const SIZES = (process.argv[2] ?? "3699,5000,10000,30000")
  .split(",")
  .map(Number);
const TOTAL = Number(process.argv[3] ?? 60_000);
const UNITS = 200;
/** 지금 두 명부의 밀도에 가까운 묶음 크기 */
const PER_GROUP = 5;
const SHA = "a".repeat(64);
const PRISMA_BIND_LIMIT = 32_767;

type Row = HighEngineEntry & { problemId: string };

async function main() {
  const pg = await openTextbookDb();
  await pg.exec(`INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
    SELECT gen_random_uuid(), '공통수학1', '단원', '차시 ' || i, i, 'J2' || (1000 + i)
    FROM generate_series(0, ${UNITS - 1}) i;
    INSERT INTO problem (id, unit_id, source, difficulty, problem_type, question_type, content, answer, solution,
      family_key, external_id, review_status, actual_format, actual_format_version, actual_format_digest, updated_at)
    SELECT gen_random_uuid(), u.id, 'manual', '기본', '활용', '단답형', '본문 ' || i, '1', '풀이',
      'high:scale|차시 이름 ' || (i / ${PER_GROUP}) % ${UNITS} || '|S-' || i / ${PER_GROUP},
      'engine-high:high-scale-20261223|차시 이름|S-' || i / ${PER_GROUP} || '|v' || lpad(i::text, 8, '0'),
      'approved', 'short_answer', 'v1', repeat('a', 64), now()
    FROM generate_series(0, ${TOTAL - 1}) i
      JOIN unit u ON u.section = '차시 ' || (i / ${PER_GROUP}) % ${UNITS};
    INSERT INTO problem_metadata (problem_id, provenance, details) SELECT id, 'engine', '{}' FROM problem;
    ANALYZE;`);
  const { rows } = await pg.query<Row>(
    `SELECT id::text AS "problemId", external_id AS "externalId", family_key AS "familyKey",
       unit_id::text AS "unitId", difficulty::text AS difficulty, question_type AS "questionType"
     FROM problem ORDER BY right(external_id, 8) LIMIT ${Math.max(...SIZES)}`,
  );
  const { client } = pglitePrisma(pg, "engine-approval-scale");
  const unitId = rows[0]!.unitId;

  const time = async (text: string, runs = 3) => {
    const took: number[] = [];
    let n = 0;
    for (let i = 0; i < runs; i++) {
      const at = performance.now();
      n = (await pg.query<{ n: number }>(text)).rows[0]!.n;
      took.push(performance.now() - at);
      if (took[0]! > 5_000) break;
    }
    took.sort((a, b) => a - b);
    return { ms: Math.round(took[Math.floor(took.length / 2)]!), n };
  };
  const prismaTime = async (prisma: PrismaClient, where: object) => {
    const took: number[] = [];
    let n = 0;
    for (let i = 0; i < 3; i++) {
      const at = performance.now();
      n = await prisma.problem.count({ where: { AND: [where, { unitId }] } });
      took.push(performance.now() - at);
    }
    return { ms: Math.round(took.sort((a, b) => a - b)[1]!), n };
  };

  let done = 0;
  for (const size of SIZES) {
    const at = performance.now();
    for (let i = done; i < size; i += 500) {
      const sql = approvalInsertSql(
        rows
          .slice(i, Math.min(i + 500, size))
          .map((r) => ({ ...r, manifestSha: SHA, rowDigest: SHA })),
      );
      await pg.query(sql.text, sql.values as unknown[]);
    }
    const insertMs = Math.round(performance.now() - at);
    const inserted = size - done;
    done = size;
    await pg.exec("ANALYZE problem_engine_approval");
    for (const [way, { sql, where }] of [
      ["목록", engineProvenanceWith(rows.slice(0, size))],
      ["승인 표", engineProvenanceFromApprovals([SHA])],
    ] as const) {
      const count = `SELECT count(*)::int AS n FROM problem p WHERE ${sql}`;
      const compiled = questionPredicateSql(where as Prisma.ProblemWhereInput);
      console.log(
        JSON.stringify({
          size,
          way,
          sqlKB: Math.round(Buffer.byteLength(sql) / 1024),
          binds: compiled.values.length,
          oneUnit: await time(`${count} AND p.unit_id = '${unitId}'`),
          prismaOneUnit:
            compiled.values.length > PRISMA_BIND_LIMIT
              ? "인자 한도 넘음"
              : await prismaTime(client, where),
          wholeBank: await time(count),
          ...(way === "승인 표" ? { inserted, insertMs } : {}),
        }),
      );
    }
  }
  await client.$disconnect();
  await pg.close();
}
void main();
