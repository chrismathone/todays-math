// @vitest-environment node
/**
 * 보기마다 그림인 객관식(본보기 — 시험용 · 유형 목록 밖)이 생성 → 채택 준비 → 검수 대기 → 승인 → 출제 자격을 지나는지 메모리
 * PostgreSQL(PGlite)에서 본다. 운영 DB 는 쓰지 않는다. 표는 바꾸지 않는다 — 은행의 보기 그림 칸(`figure_urls` ·
 * `choice_figure_index`, D-156)에 엔진이 그린 SVG 를 data URL 로 싣는다.
 */
import type { Prisma } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import { insertTeacher } from "../helpers/textbookServerWorld";

const local = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: { $transaction: local.transaction } }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));

import { readFileSync } from "node:fs";
import { highItemAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import {
  CHOICE_FIGURES_MAX_BYTES,
  prepareHighAdoption,
} from "@/lib/examStudy/adoptHigh";
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import { plot, type GraphSpec } from "@/lib/examStudy/families/high/plot";
import { generate } from "@/lib/examStudy/serve";
import {
  PendingAdoptionConflict,
  storePendingAdoption,
} from "@/lib/examStudy/storePendingAdoption";
import { engineProvenanceWith } from "@/lib/problem/engineProvenance";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import {
  choiceFigureSample,
  SAMPLE_FIGURES,
  SAMPLE_LESSON,
} from "../helpers/highChoiceFigureSample";

let pg: Db;
let teacherId: string;

beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  teacherId = (await insertTeacher(pg)).id;
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
    SELECT gen_random_uuid(), grade, chapter, section, "orderIndex", prefix
    FROM jsonb_to_recordset($1::jsonb) AS u(grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [
      JSON.stringify(
        buildUnitCodePrefixes(CURRICULUM_UNITS).filter(
          (u) => u.grade === "공통수학2",
        ),
      ),
    ],
  );
  local.transaction.mockImplementation(
    (run: (tx: unknown) => Promise<unknown>) =>
      pg.transaction((tx) =>
        run({
          $queryRaw: (sql: Prisma.Sql) =>
            bindPrismaPglite(tx).query(sql.text, sql.values),
          $executeRaw: async (sql: Prisma.Sql) => {
            await bindPrismaPglite(tx).query(sql.text, sql.values);
          },
        }),
      ),
  );
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

async function prepare(figures: readonly GraphSpec[] = SAMPLE_FIGURES) {
  const family = createHighItemFamily(
    SAMPLE_LESSON,
    choiceFigureSample(figures),
  );
  const current = await generate(
    new Request("http://localhost/high"),
    {
      course: "공통수학2",
      familyIds: [family.id],
      seed: 0,
      count: 1,
      format: "객관식",
      maxPerFamily: 1,
    },
    [family],
  );
  const input = highItemAdoptionRequestSchema.parse({
    recipe: current.recipe,
    expectedDigest: current.digest,
    itemIds: current.questions.map((q) => q.id),
  });
  return prepareHighAdoption([family], input, current);
}
const stored = async () =>
  (
    await pg.query<Record<string, unknown>>(
      `SELECT p.*, u.grade FROM problem p JOIN unit u ON u.id = p.unit_id ORDER BY p.external_id`,
    )
  ).rows;
const camel = (row: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
      v,
    ]),
  ) as Parameters<typeof problemIneligibleCode>[0];

it("보기 그림 다섯이 data URL 로 실리고, 크기는 한도 안이며, 다시 넣어도 그대로다", async () => {
  const [row] = await prepare();
  expect(row!.figureSvg).toBeNull();
  expect(row!.figureUrls).toHaveLength(5);
  expect(row!.choiceFigureIndex).toEqual([1, 2, 3, 4, 5]);
  const bytes = row!.figureUrls!.reduce(
    (n, u) => n + Buffer.byteLength(u, "utf8"),
    0,
  );
  expect(bytes).toBeLessThan(CHOICE_FIGURES_MAX_BYTES);

  await storePendingAdoption(teacherId, [row!]);
  await storePendingAdoption(teacherId, [row!]);
  const rows = await stored();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    external_id: row!.externalId,
    question_type: "객관식",
    review_status: "pending",
    content: row!.content,
    answer: row!.answer,
    figure_svg: null,
    figure_source: "engine",
    figure_urls: row!.figureUrls,
    choice_figure_index: [1, 2, 3, 4, 5],
  });
  for (const url of rows[0]!.figure_urls as string[])
    expect(url.startsWith("data:image/svg+xml")).toBe(true);
});

it("같은 문항의 보기 그림이 달라졌으면 막고, 그림만 다른 새 문항은 따로 들어간다", async () => {
  const [row] = await prepare();
  const swapped = [...row!.figureUrls!];
  [swapped[0], swapped[1]] = [swapped[1]!, swapped[0]!];
  await expect(
    storePendingAdoption(teacherId, [{ ...row!, figureUrls: swapped }]),
  ).rejects.toBeInstanceOf(PendingAdoptionConflict);
  await expect(
    storePendingAdoption(teacherId, [{ ...row!, choiceFigureIndex: [] }]),
  ).rejects.toBeInstanceOf(PendingAdoptionConflict);

  // 정답 포물선만 다른 그림(꼭짓점이 다르다) — 발문 · 보기 글이 같아도 다른 문항이다.
  const other = [
    plot({
      equal: true,
      reach: [
        [-3, -3],
        [3, 3],
      ],
      curves: [{ c: [1, 0, -1], on: [-2, 2] }],
    }),
    ...SAMPLE_FIGURES.slice(1),
  ];
  const [next] = await prepare(other);
  expect(next!.externalId).not.toBe(row!.externalId);
  expect(next!.content).toBe(row!.content);
  await storePendingAdoption(teacherId, [next!]);
  expect(await stored()).toHaveLength(2);
});

it("승인한 행만 출제 자격을 얻는다", async () => {
  const rows = await stored();
  expect(new Set(rows.map((r) => problemIneligibleCode(camel(r))))).toEqual(
    new Set(["notApproved"]),
  );
  await pg.exec("UPDATE problem SET review_status = 'approved'");
  const approved = await stored();
  expect(new Set(approved.map((r) => problemIneligibleCode(camel(r))))).toEqual(
    new Set([null]),
  );
  const { sql } = engineProvenanceWith(
    approved.map((r) => ({
      externalId: r.external_id as string,
      familyKey: r.family_key as string,
      unitId: r.unit_id as string,
      difficulty: r.difficulty as never,
      questionType: r.question_type as never,
    })),
  );
  const { rows: listed } = await pg.query<{ external_id: string }>(
    `SELECT p.external_id FROM problem p WHERE ${sql} ORDER BY p.external_id`,
  );
  expect(listed.map((r) => r.external_id)).toEqual(
    approved.map((r) => r.external_id),
  );
});
