// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { openHighCommon1World } from "../helpers/highCommon1World";

/** 승인 표의 마이그레이션(공유 DB 미적용)이 실제 스키마 위에서 서고, 승인이 본문을 따라 없어지는지 본다. */
const rollback = readFileSync(
  "prisma/drafts/engine-approval-20261223/rollback.sql",
  "utf8",
);
const SHA = "a".repeat(64);
let world: Awaited<ReturnType<typeof openHighCommon1World>>;
let ids: string[];

const query = async <T = Record<string, unknown>>(
  sql: string,
  values: unknown[] = [],
) => (await world.pg.query<T>(sql, values)).rows;
const approve = (id: string, changed: Record<string, string> = {}) =>
  query(
    `INSERT INTO problem_engine_approval
       (problem_id, manifest_sha, row_digest, external_id, family_key, unit_id, difficulty, question_type)
     SELECT id, $2, $2, coalesce($3, external_id), family_key, unit_id,
       coalesce($4, difficulty::text), question_type
     FROM problem WHERE id = $1::uuid`,
    [id, SHA, changed.externalId ?? null, changed.difficulty ?? null],
  );
const approved = async (id: string) =>
  (
    await query(
      "SELECT 1 FROM problem_engine_approval WHERE problem_id = $1::uuid",
      [id],
    )
  ).length === 1;
/** 고친 것을 되돌린다. 승인도 돌아온다. */
const undone = async (work: () => Promise<void>) => {
  await world.pg.exec("BEGIN");
  try {
    await work();
  } finally {
    await world.pg.exec("ROLLBACK");
  }
};

beforeAll(async () => {
  world = await openHighCommon1World();
  ids = (
    await query<{ id: string }>(
      `SELECT id::text FROM problem
       WHERE external_id IS NOT NULL AND actual_format = CASE question_type
         WHEN '객관식' THEN 'multiple_choice' WHEN '단답형' THEN 'short_answer'
         WHEN '서술형' THEN 'descriptive' END
       ORDER BY external_id LIMIT 3`,
    )
  ).map((r) => r.id);
  expect(ids).toHaveLength(3);
}, 120_000);
afterAll(() => world?.pg.close());

it("명부의 칸이 문항과 같을 때만 승인하고, 승인은 고치지 못한다", async () => {
  const id = ids[0]!;
  await expect(approve(id, { externalId: "다른 키" })).rejects.toThrow(
    "명부와 다릅니다",
  );
  const [row] = await query<{ difficulty: string }>(
    "SELECT difficulty::text FROM problem WHERE id = $1::uuid",
    [id],
  );
  await expect(
    approve(id, { difficulty: row!.difficulty === "기본" ? "응용" : "기본" }),
  ).rejects.toThrow("명부와 다릅니다");
  await approve(id);
  expect(await approved(id)).toBe(true);
  await expect(
    query("UPDATE problem_engine_approval SET manifest_sha = $1", [
      "b".repeat(64),
    ]),
  ).rejects.toThrow("고칠 수 없습니다");
});

it("실제 형식이 비었거나 엔진 근거가 없는 문항은 승인하지 않는다", async () => {
  await undone(async () => {
    await query(
      `UPDATE problem SET actual_format = NULL, actual_format_version = NULL,
         actual_format_digest = NULL WHERE id = $1`,
      [ids[1]],
    );
    await expect(approve(ids[1]!)).rejects.toThrow("명부와 다릅니다");
  });
  await undone(async () => {
    await query("DELETE FROM problem_metadata WHERE problem_id = $1", [ids[1]]);
    await expect(approve(ids[1]!)).rejects.toThrow("엔진 근거가 없습니다");
  });
});

it.each([
  ["content", "content || ' '"],
  ["answer", "answer || ' '"],
  ["solution", "solution || ' '"],
  ["figure_svg", "'<svg/>'"],
  ["figure_urls", "ARRAY['/figures/x.png']"],
  ["figure_dims", "ARRAY[10, 10]"],
  ["figure_source_mm", "ARRAY[10.5]"],
  ["figure_source", "coalesce(figure_source, '') || 'x'"],
  ["choice_figure_index", "ARRAY[1]"],
  ["family_key", "family_key || 'x'"],
  ["external_id", "external_id || 'x'"],
  ["problem_type", "problem_type || 'x'"],
  ["source_file", "'x'"],
  [
    "difficulty",
    "CASE WHEN difficulty::text = '기본' THEN '응용' ELSE '기본' END::difficulty",
  ],
  [
    "unit_id",
    "(SELECT u.id FROM unit u WHERE u.id <> problem.unit_id ORDER BY u.id LIMIT 1)",
  ],
])("%s 칸이 바뀌면 승인이 없어진다", async (column, value) => {
  await undone(async () => {
    await query(`UPDATE problem SET ${column} = ${value} WHERE id = $1`, [
      ids[0],
    ]);
    expect(await approved(ids[0]!)).toBe(false);
  });
  expect(await approved(ids[0]!)).toBe(true);
});

it("검수 상태, 잠금, 묶음 열쇠만 바꾸거나 같은 값을 다시 쓰면 승인이 남는다", async () => {
  await approve(ids[1]!);
  await undone(async () => {
    await query(
      `UPDATE problem SET review_status = 'pending', direct_use_allowed = false,
         content = content, updated_at = now() WHERE id = $1`,
      [ids[1]],
    );
    await query("UPDATE problem SET question_group_key = NULL WHERE id = $1", [
      ids[1],
    ]);
    expect(await approved(ids[1]!)).toBe(true);
  });
});

it("승인과 해제는 그 단원의 미리 센 수에 표지를 남기고, 문항을 지우면 승인도 없어진다", async () => {
  await undone(async () => {
    const dirty = () =>
      query<{ unit: string }>(
        "SELECT DISTINCT unit_id::text AS unit FROM bank_scope_dirty_unit",
      );
    const [unit] = await query<{ unit: string }>(
      "SELECT unit_id::text AS unit FROM problem WHERE id = $1",
      [ids[2]],
    );
    await query("DELETE FROM bank_scope_dirty_unit");
    await approve(ids[2]!);
    expect(await dirty()).toEqual([unit]);
    await query("DELETE FROM bank_scope_dirty_unit");
    await query("DELETE FROM problem_engine_approval WHERE problem_id = $1", [
      ids[2],
    ]);
    expect(await dirty()).toEqual([unit]);
    await query(
      "INSERT INTO bank_scope_count_state (scope_key, predicate_version) VALUES ('engine', 'v1')",
    );
    await world.pg.exec("TRUNCATE problem_engine_approval");
    expect(await query("SELECT 1 FROM bank_scope_count_state")).toEqual([]);
  });
  await undone(async () => {
    await query("DELETE FROM problem WHERE id = $1", [ids[0]]);
    expect(await approved(ids[0]!)).toBe(false);
  });
});

it("표와 함수는 anon · authenticated 에게 닫혀 있고, 문항만 고칠 수 있는 역할이 고쳐도 승인이 없어진다", async () => {
  const [open] = await query(
    `SELECT c.relrowsecurity AS rls,
       has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE') AS anon,
       has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE') AS authed
     FROM pg_class c WHERE c.relname = 'problem_engine_approval'`,
  );
  expect(open).toEqual({ rls: true, anon: false, authed: false });
  const functions = await query(
    `SELECT proname AS name, prosecdef AS definer, proconfig AS config,
       has_function_privilege('authenticated', oid, 'EXECUTE') AS authed
     FROM pg_proc WHERE proname LIKE '%problem_engine_approval' ORDER BY 1`,
  );
  const config = ['search_path=""'];
  expect(functions).toEqual([
    {
      name: "guard_problem_engine_approval",
      definer: false,
      config,
      authed: false,
    },
    {
      name: "note_problem_engine_approval",
      definer: true,
      config,
      authed: false,
    },
    {
      name: "revoke_problem_engine_approval",
      definer: true,
      config,
      authed: false,
    },
  ]);
  await undone(async () => {
    await world.pg.exec(`CREATE ROLE problem_editor NOLOGIN BYPASSRLS;
      GRANT USAGE ON SCHEMA public TO problem_editor;
      GRANT SELECT, UPDATE ON problem TO problem_editor;
      -- 문항에 이미 있던 트리거가 보는 표다. 승인 표의 권한은 주지 않는다.
      GRANT SELECT ON problem_outer_wall_quarantine TO problem_editor;
      GRANT SELECT, DELETE ON problem_metadata TO problem_editor;
      SET LOCAL ROLE problem_editor;`);
    await query("UPDATE problem SET answer = answer || ' ' WHERE id = $1", [
      ids[0],
    ]);
    await world.pg.exec("RESET ROLE");
    expect(await approved(ids[0]!)).toBe(false);
  });
});

it("승인 기록이 남아 있으면 되돌리지 않고, 비우면 흔적 없이 걷힌다", async () => {
  const run = () =>
    world.pg.transaction(async (tx) => {
      await tx.exec(rollback);
    });
  await expect(run()).rejects.toThrow("승인 기록이 남아 있습니다");
  expect(await approved(ids[0]!)).toBe(true);
  await query("DELETE FROM problem_engine_approval");
  await run();
  expect(
    await query(
      `SELECT 1 FROM pg_proc WHERE proname LIKE '%problem_engine_approval'
       UNION ALL SELECT 1 FROM pg_class WHERE relname LIKE 'problem_engine_approval%'
       UNION ALL SELECT 1 FROM pg_trigger WHERE tgname LIKE '%problem_engine_approval%'`,
    ),
  ).toEqual([]);
  // 걷은 뒤에도 문항은 고쳐진다.
  await query("UPDATE problem SET answer = answer || ' ' WHERE id = $1", [
    ids[0],
  ]);
});
