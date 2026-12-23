/**
 * 승인 표의 트리거가 대량 쓰기에 더하는 시간을 PGlite 로 잰다. 운영 DB 는 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/engine-approval/trigger-cost.ts [승인 행 수=4000] [문항 행 수=8000]
 *
 * 저장소의 마이그레이션을 모두 올린 DB 에서 같은 쓰기를 세 가지로 견준다: 거두는 트리거 없음,
 * 마이그레이션의 행마다 도는 트리거, 한 문장에 한 번 도는 트리거. 잴 때마다 되돌리므로 셋이 같은 행에서
 * 시작한다. 절대 시간은 이 기계의 값이다.
 */
import { openTextbookDb } from "../../../src/__tests__/helpers/textbookPglite";
import { approvalInsertSql } from "./rows";

const APPROVED = Number(process.argv[2] ?? 4_000);
const TOTAL = Number(process.argv[3] ?? 8_000);
const COLUMNS =
  `unit_id difficulty content answer solution family_key external_id question_type
  problem_type figure_svg figure_urls figure_dims figure_source_mm figure_source choice_figure_index
  origin_problem_id source_material_id source source_file exam_id`.split(/\s+/);
const row = (side: string) =>
  `ROW(${COLUMNS.map((c) => `${side}.${c}`).join(", ")})`;
const DROP =
  "DROP TRIGGER IF EXISTS revoke_problem_engine_approval ON problem;";
const KINDS = {
  없음: DROP,
  "행마다(지금)": "",
  문장마다: `${DROP}
    CREATE FUNCTION statement_revoke() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      DELETE FROM public.problem_engine_approval a USING old_rows o, new_rows n
      WHERE a.problem_id = o.id AND n.id = o.id AND ${row("o")} IS DISTINCT FROM ${row("n")};
      RETURN NULL;
    END; $$;
    CREATE TRIGGER revoke_problem_engine_approval AFTER UPDATE ON problem
      REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT
      EXECUTE FUNCTION statement_revoke();`,
};
/** 앞의 APPROVED 행이 승인된 행이다. */
const range = (n: number) => `external_id <= 'S${String(n).padStart(8, "0")}'`;
const ONE = `UPDATE problem SET solution = 'x' WHERE external_id = 'S${String(TOTAL).padStart(8, "0")}'`;
/** 한 행을 고치며 세운 실행 계획이 연결에 남아 뒤의 대량 수정에 다시 쓰이는지 본다. */
const FIRST: Record<string, string> = {
  "한 행을 여섯 번 고친 연결에서 승인 행 전부의 해설": `${ONE};`.repeat(6),
};
const WRITES: Record<string, string> = {
  "한 행을 여섯 번 고친 연결에서 승인 행 전부의 해설": `UPDATE problem SET solution = solution || ' ' WHERE ${range(APPROVED)}`,
  "승인 행 전부의 검수 상태": `UPDATE problem SET review_status = 'pending' WHERE ${range(APPROVED)}`,
  "승인 행 전부의 해설": `UPDATE problem SET solution = solution || ' ' WHERE ${range(APPROVED)}`,
  "문항 전부의 형식 판": "UPDATE problem SET actual_format_version = 'v2'",
  "승인 안 한 한 행의 해설": ONE,
};

async function main() {
  const pg = await openTextbookDb();
  await pg.exec(`INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
    SELECT gen_random_uuid(), '공통수학1', '단원', '차시 ' || i, i, 'J2' || (1000 + i) FROM generate_series(1, 60) i;
    INSERT INTO problem (id, unit_id, source, difficulty, problem_type, question_type, content, answer, solution,
      family_key, external_id, review_status, actual_format, actual_format_version, actual_format_digest, updated_at)
    SELECT gen_random_uuid(), u.id, 'manual', '기본', '활용', '단답형', repeat('본문 $x^2$ ', 40) || i, '1',
      repeat('풀이 $x+1$ ', 120), 'high:scale-' || i / 6, 'S' || lpad(i::text, 8, '0'), 'approved',
      'short_answer', 'v1', repeat('a', 64), now()
    FROM generate_series(1, ${TOTAL}) i JOIN unit u ON u.section = '차시 ' || (i % 60 + 1);
    INSERT INTO problem_metadata (problem_id, provenance, details) SELECT id, 'engine', '{}' FROM problem;`);
  const { rows } = await pg.query<
    Parameters<typeof approvalInsertSql>[0][number]
  >(
    `SELECT id::text AS "problemId", repeat('a', 64) AS "manifestSha", repeat('b', 64) AS "rowDigest",
       external_id AS "externalId", family_key AS "familyKey", unit_id::text AS "unitId",
       difficulty::text AS difficulty, question_type AS "questionType"
     FROM problem WHERE ${range(APPROVED)}`,
  );
  const started = performance.now();
  const sql = approvalInsertSql(rows);
  await pg.query(sql.text, sql.values as unknown[]);
  console.log(
    JSON.stringify({
      total: TOTAL,
      approvals: rows.length,
      insertMs: Math.round(performance.now() - started),
    }),
  );
  await pg.exec("ANALYZE");
  for (const [write, text] of Object.entries(WRITES)) {
    const line: Record<string, unknown> = { write };
    for (const [kind, ddl] of Object.entries(KINDS)) {
      const took: number[] = [];
      for (let i = 0; i < 3; i++) {
        await pg.exec(`BEGIN; ${ddl}`);
        await pg.exec(FIRST[write] ?? "");
        const before = await pg.query<{ n: number }>(
          "SELECT count(*)::int AS n FROM problem_engine_approval",
        );
        const at = performance.now();
        await pg.exec(text);
        took.push(Math.round((performance.now() - at) * 10) / 10);
        const after = await pg.query<{ n: number; dirty: number }>(
          `SELECT count(*)::int AS n,
             (SELECT count(*)::int FROM bank_scope_dirty_unit) AS dirty FROM problem_engine_approval`,
        );
        line[`${kind} 거둠`] = before.rows[0]!.n - after.rows[0]!.n;
        line[`${kind} 표지`] = after.rows[0]!.dirty;
        await pg.exec("ROLLBACK");
      }
      line[`${kind} ms`] = took.sort((a, b) => a - b)[1];
    }
    console.log(JSON.stringify(line));
  }
  await pg.close();
}
void main();
