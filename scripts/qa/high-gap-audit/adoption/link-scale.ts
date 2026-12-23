/**
 * 정확 목록을 코드에 두는 방식이 어디까지 버티는지 PGlite 로 잰다. 운영 DB 는 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/adoption/link-scale.ts
 *
 * 문항 표는 늘 10만 행이고, 그 가운데 목록에 든 행의 수만 바꾼다. 절대 시간은 이 기계의 값이다. 늘어나는 꼴만 읽는다.
 */
import { PGlite } from "@electric-sql/pglite";
import {
  engineProvenanceWith,
  type HighEngineEntry,
} from "../../../../src/lib/problem/engineProvenance";
import { questionPredicateSql } from "../../../../src/lib/problem/questionCountSql";

const TOTAL = 100_000;
/** 지금 명부의 밀도(849행 / 131묶음)와 같은 묶음 크기 */
const PER_GROUP = 6;
const PRISMA_BIND_LIMIT = 32_767;
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const entry = (i: number): HighEngineEntry => {
  const group = Math.floor(i / PER_GROUP);
  const familyKey = `high:scale|차시 이름 ${group % 200}|S-${group}`;
  return {
    externalId: `engine-high:${familyKey}|s20261222|v${i}|단답형`,
    familyKey,
    unitId: uuid(group % 200),
    difficulty: "기본",
    questionType: "단답형",
  };
};

async function main() {
  const pg = new PGlite();
  await pg.exec(`CREATE TABLE problem (id uuid PRIMARY KEY, source text, source_material_id uuid,
      family_key text, external_id text UNIQUE, question_type text, origin_problem_id uuid,
      source_file text, exam_id text, unit_id uuid, difficulty text, actual_format text);
    CREATE TABLE problem_metadata (problem_id uuid PRIMARY KEY, provenance text);`);
  for (let at = 0; at < TOTAL; at += 20_000) {
    const rows = Array.from({ length: 20_000 }, (_, k) => ({
      id: uuid(at + k + 1),
      ...entry(at + k),
    }));
    await pg.query(
      `INSERT INTO problem SELECT id, 'manual', NULL, "familyKey", "externalId", "questionType",
         NULL, NULL, NULL, "unitId", difficulty, 'short_answer'
       FROM jsonb_to_recordset($1::jsonb) AS r(id uuid, "familyKey" text, "externalId" text,
         "questionType" text, "unitId" uuid, difficulty text)`,
      [JSON.stringify(rows)],
    );
  }
  await pg.exec(`INSERT INTO problem_metadata SELECT id, 'engine' FROM problem;
    CREATE INDEX ON problem (unit_id); ANALYZE;`);
  const time = async (sql: string) => {
    const start = performance.now();
    const { rows } = await pg.query<{ n: number }>(sql);
    return { ms: Math.round(performance.now() - start), n: rows[0]!.n };
  };
  // 849 = 회복 명부, 2,799 = 다항식 원작 1,950문항을 더한 뒤
  for (const size of [849, 2_799, 5_000, 20_000]) {
    const { sql, where } = engineProvenanceWith(
      Array.from({ length: size }, (_, i) => entry(i)),
    );
    const binds = questionPredicateSql(where).values.length;
    const count = `SELECT count(*)::int AS n FROM problem p WHERE ${sql}`;
    console.log(
      JSON.stringify({
        listed: size,
        sqlKB: Math.round(Buffer.byteLength(sql) / 1024),
        binds,
        overPrismaLimit: binds > PRISMA_BIND_LIMIT,
        oneUnit: await time(`${count} AND p.unit_id = '${uuid(7)}'`),
        wholeBank: size <= 5_000 ? await time(count) : "재지 않음",
      }),
    );
  }
  // 견줌: 같은 뜻을 DB 표 하나로 옮겼을 때
  await pg.exec(`CREATE TABLE accepted (problem_id uuid PRIMARY KEY);
    INSERT INTO accepted SELECT id FROM problem; ANALYZE accepted;`);
  const joined = `SELECT count(*)::int AS n FROM problem p
    WHERE EXISTS (SELECT 1 FROM accepted a WHERE a.problem_id = p.id)`;
  console.log(
    JSON.stringify({
      table: TOTAL,
      oneUnit: await time(`${joined} AND p.unit_id = '${uuid(7)}'`),
      wholeBank: await time(joined),
    }),
  );
  await pg.close();
}
void main();
