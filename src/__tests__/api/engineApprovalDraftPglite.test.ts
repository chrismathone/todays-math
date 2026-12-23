// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { openHighCommon1World } from "../helpers/highCommon1World";

/** 10만 문항용 승인 표의 초안(미적용)이 실제 스키마 위에서 서고, 승인이 본문을 따라 없어지는지 본다. */
const draft = (name: string) =>
  readFileSync(`prisma/drafts/engine-approval-20261223/${name}.sql`, "utf8");
const SHA = "a".repeat(64);
let world: Awaited<ReturnType<typeof openHighCommon1World>>;
let ids: string[];

const approve = (id: string, changed: Record<string, string> = {}) =>
  world.pg.query(
    `INSERT INTO problem_engine_approval
       (problem_id, manifest_sha, row_digest, external_id, family_key, unit_id, difficulty, question_type)
     SELECT id, $2, $2, coalesce($3, external_id), family_key, unit_id,
       coalesce($4, difficulty::text), question_type
     FROM problem WHERE id = $1::uuid`,
    [id, SHA, changed.externalId ?? null, changed.difficulty ?? null],
  );
const approved = async (id: string) =>
  (
    await world.pg.query(
      "SELECT 1 FROM problem_engine_approval WHERE problem_id = $1::uuid",
      [id],
    )
  ).rows.length === 1;

beforeAll(async () => {
  world = await openHighCommon1World();
  await world.pg.exec(draft("draft"));
  ids = (
    await world.pg.query<{ id: string }>(
      `SELECT id::text FROM problem
       WHERE external_id IS NOT NULL AND actual_format = CASE question_type
         WHEN '객관식' THEN 'multiple_choice' WHEN '단답형' THEN 'short_answer'
         WHEN '서술형' THEN 'descriptive' END
       ORDER BY external_id LIMIT 3`,
    )
  ).rows.map((r) => r.id);
  expect(ids).toHaveLength(3);
}, 120_000);
afterAll(() => world?.pg.close());

it("명부의 칸이 문항과 같을 때만 승인하고, 승인은 고치지 못한다", async () => {
  await expect(approve(ids[0], { externalId: "다른 키" })).rejects.toThrow(
    "명부와 다릅니다",
  );
  const { rows } = await world.pg.query<{ difficulty: string }>(
    "SELECT difficulty::text FROM problem WHERE id = $1::uuid",
    [ids[0]],
  );
  await expect(
    approve(ids[0], {
      difficulty: rows[0].difficulty === "기본" ? "응용" : "기본",
    }),
  ).rejects.toThrow("명부와 다릅니다");
  await approve(ids[0]);
  expect(await approved(ids[0])).toBe(true);
  await expect(
    world.pg.query("UPDATE problem_engine_approval SET manifest_sha = $1", [
      "b".repeat(64),
    ]),
  ).rejects.toThrow("고칠 수 없습니다");
});

it("해설을 고치면 승인이 없어지고, 검수 상태만 바꾸면 남는다", async () => {
  await approve(ids[1]);
  await world.pg.query(
    "UPDATE problem SET review_status = 'pending' WHERE id = $1::uuid",
    [ids[1]],
  );
  expect(await approved(ids[1])).toBe(true);
  await world.pg.query(
    "UPDATE problem SET solution = solution || ' ' WHERE id = $1::uuid",
    [ids[1]],
  );
  expect(await approved(ids[1])).toBe(false);
  expect(await approved(ids[0])).toBe(true);
});

it("승인 기록이 남아 있으면 되돌리지 않고, 비우면 흔적 없이 걷힌다", async () => {
  await expect(world.pg.exec(draft("rollback"))).rejects.toThrow(
    "승인 기록이 남아 있습니다",
  );
  await world.pg.exec("DELETE FROM problem_engine_approval");
  await world.pg.exec(draft("rollback"));
  const { rows } = await world.pg.query(
    `SELECT 1 FROM pg_proc WHERE proname LIKE '%problem_engine_approval'
     UNION ALL SELECT 1 FROM pg_class WHERE relname LIKE 'problem_engine_approval%'`,
  );
  expect(rows).toHaveLength(0);
});
