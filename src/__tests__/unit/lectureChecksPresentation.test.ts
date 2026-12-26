// @vitest-environment node
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import {
  bankColumns,
  projectQuestion,
  sourceSchema,
} from "../../../scripts/import/lectureChecks/projection";
import type { LectureBatch } from "../../../scripts/import/lectureChecks/source";
import { syncLecturePresentation } from "../../../scripts/import/lectureChecks/syncPresentation";
import { openTextbookDb, type Db } from "../helpers/textbookPglite";
import {
  insertBankProblem,
  pgliteTextbookDb,
} from "../helpers/textbookServerWorld";

/** ① 번호를 붙인 강의 · 〈보기〉 상자를 붙인 강의 · 그림 보기 상자를 붙인 강의. */
const IDS = ["m1-7-1-polyhedron", "m2-5-4-incenter", "m1-4-3-graph"];
const files = IDS.map((id) =>
  sourceSchema.parse(
    JSON.parse(readFileSync(`scripts/lecture-pilot/checks/${id}.json`, "utf8")),
  ),
);
const unitIds = files.map(() => randomUUID());
const rowsOf = (legacy: boolean) =>
  files.flatMap((file, i) =>
    file.problems.map((q) => ({
      ...projectQuestion(file, q, legacy).row,
      unit_id: unitIds[i],
    })),
  );
const presented = files.flatMap((f) =>
  f.problems.filter((q) => q.presentation).map((q) => q.externalId),
);
const batch = {
  lectures: files.map((file) => ({
    ...file.lecture,
    editionRevision: file.editionRevision,
    approved: true,
    presentation: true,
    rows: file.problems.map((q) => projectQuestion(file, q).row),
  })),
} as unknown as LectureBatch;

let pg: Db;
const run = (apply = false) =>
  syncLecturePresentation(pgliteTextbookDb(pg), batch, { apply });
const bank = async () =>
  (
    await pg.query<Record<string, unknown> & { id: string }>(
      "SELECT * FROM problem WHERE external_id LIKE 'lecture:%' ORDER BY external_id",
    )
  ).rows;

beforeAll(async () => {
  vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  for (const [i, { lecture }] of files.entries())
    await pg.query(
      "INSERT INTO unit(id,grade,chapter,section,order_index,problem_code_prefix) VALUES ($1,$2,$3,$4,$5,$6)",
      [
        unitIds[i],
        lecture.grade,
        lecture.chapter,
        lecture.section,
        i + 1,
        lecture.unitCode,
      ],
    );
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await pg?.close();
});
beforeEach(async () => {
  await pg.exec("DELETE FROM problem; DELETE FROM problem_family;");
  const names = bankColumns
    .filter((name) => name !== "question_group_key")
    .join(", ");
  await pg.query(
    `INSERT INTO problem (id, ${names}, updated_at)
     SELECT gen_random_uuid(), ${names}, '2026-12-13' FROM jsonb_populate_recordset(NULL::problem, $1::jsonb)`,
    [JSON.stringify(rowsOf(true))],
  );
});

it("드라이런은 세기만 하고, 적용하면 표기를 붙인 문항의 글 세 칸만 원천과 같아진다", async () => {
  const before = await bank();
  const n = presented.length;
  expect(n).toBe(4);
  expect(await run()).toEqual({ listed: n, rows: n, updated: 0 });
  expect(await bank()).toEqual(before);

  expect(await run(true)).toEqual({ listed: n, rows: n, updated: n });
  const target = new Map(rowsOf(false).map((r) => [r.external_id, r]));
  const text = new Set([
    "content",
    "answer",
    "solution",
    "updated_at",
    "actual_format",
    "actual_format_version",
    "actual_format_digest",
  ]);
  for (const [i, row] of (await bank()).entries()) {
    const key = row.external_id as string;
    expect(row).toMatchObject(target.get(key)!);
    if (!presented.includes(key)) expect(row).toEqual(before[i]);
    else expect(row.actual_format_digest).toMatch(/^[a-f0-9]{64}$/);
    for (const name of Object.keys(row))
      if (!text.has(name)) expect(row[name], name).toEqual(before[i][name]);
  }
  expect(await run(true)).toEqual({ listed: n, rows: 0, updated: 0 });
});

it("옛 글과도 새 글과도 다르거나 빠진 문항이 있으면 한 행도 고치지 않는다", async () => {
  const [first] = presented;
  for (const [sql, reason] of [
    [
      `UPDATE problem SET solution = '손으로 고친 풀이' WHERE external_id = '${first}'`,
      /solution 칸이 옛 글과도 새 글과도/,
    ],
    [`DELETE FROM problem WHERE external_id = '${first}'`, /원천 4 · 은행 3/],
  ] as const) {
    await pg.exec(sql);
    const before = await bank();
    await expect(run(true), sql).rejects.toThrow(reason);
    expect(await bank()).toEqual(before);
  }
});

it("다른 표가 가리키는 문항이 있으면 고치지 않는다", async () => {
  const row = (await bank()).find((r) => r.external_id === presented[0])!;
  const child = await insertBankProblem(pg, unitIds[0], {
    content: "변형",
    answer: "1",
  });
  await pg.query("UPDATE problem SET origin_problem_id = $1 WHERE id = $2", [
    row.id,
    child.id,
  ]);
  const before = await bank();
  await expect(run(true)).rejects.toThrow(/problem\.origin_problem_id 1/);
  expect(await bank()).toEqual(before);
});

it("허용값이 없으면 적용하지 않는다", async () => {
  vi.stubEnv("ALLOW_SHARED_IMPORT", "");
  try {
    await expect(run(true)).rejects.toThrow(/ALLOW_SHARED_IMPORT/);
  } finally {
    vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
  }
});
