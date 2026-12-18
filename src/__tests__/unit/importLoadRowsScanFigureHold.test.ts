// @vitest-environment node
/**
 * 일반 적재(`toLoadRows`)도 스캔(래스터) 그림 행을 **잠근 채** 싣는다 — 리드 결정 2026-12-17(재작도 3).
 *
 * DB CHECK `problem_raster_figure_locked` 가 걸린 뒤 래스터 그림 행을 열린 채 넣으면 그 적재가 거절된다.
 * 거절이 아니라 `direct_use_allowed = false` 로 싣고, 까닭은 교과서 적재기와 같은 글(`SCAN_FIGURE_HOLD`)이다.
 * 풀리는 길은 엔진으로 다시 그려 SVG 로 바꾸는 것뿐(`scripts/qa/scan-redraw/apply.ts`).
 *
 * 변이: `toLoadRows` 의 스캔 그림 잠금을 빼면 ① ④ 가 빨개진다.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { SCAN_FIGURE_HOLD } from "@/lib/import/schoolTextbook/scanFigureHold";
import { toLoadRows } from "@/lib/import/toLoadRows";
import type { ImportDraft } from "@/lib/import/types";
import { RASTER_FIGURE_CONSTRAINT } from "@/lib/problem/rasterFigure";

import { bindPrismaPglite } from "../helpers/prismaPglite";
import { openTextbookDb, seedWorld, type Db } from "../helpers/textbookPglite";

const draft = (externalId: string, over: Partial<ImportDraft> = {}) =>
  ({
    externalId,
    unitId: "11111111-1111-4111-8111-111111111111",
    source: "past_exam",
    sourceFile: "2024 ○○중 2-1 기말(완료).hwp",
    difficulty: "기본",
    problemType: "계산",
    content: "그림을 보고 답하시오.",
    answer: "1",
    solution: null,
    directUseAllowed: true,
    ...over,
  }) as ImportDraft & { unitId: string };

const USER = "22222222-2222-4222-8222-222222222222";
const PNG = "/figures/2024-x/q3.png";
const SVG = "/figures-svg/scan-redraw/J20107-B17-001/f0-0123456789ab.svg";
const DATA_SVG = "data:image/svg+xml;base64,PHN2Zy8+";

describe("toLoadRows — 스캔 그림 잠금", () => {
  it("① 래스터 그림 행은 잠근 채 싣고 까닭을 알린다(검수 상태는 그대로)", () => {
    const { rows, skipped, scanHeld } = toLoadRows(
      [
        draft("png", { figureUrls: [PNG] }),
        draft("mixed", { figureUrls: [SVG, "/figures/2024-x/q4.JPG"] }),
      ],
      USER,
    );
    expect(skipped).toEqual([]);
    expect(rows.map((row) => [row.externalId, row.directUseAllowed])).toEqual([
      ["png", false],
      ["mixed", false],
    ]);
    expect(rows.every((row) => row.reviewStatus === "approved")).toBe(true);
    expect(scanHeld).toEqual([
      { externalId: "png", reason: SCAN_FIGURE_HOLD },
      { externalId: "mixed", reason: SCAN_FIGURE_HOLD },
    ]);
  });

  it("② SVG 그림 · 작업실 data:image/svg+xml · 그림 없는 행은 열림 그대로", () => {
    const { rows, scanHeld } = toLoadRows(
      [
        draft("svg", { figureUrls: [SVG] }),
        draft("data-svg", { figureUrls: [DATA_SVG] }),
        draft("none", { figureUrls: [] }),
        draft("no-field"),
      ],
      USER,
    );
    expect(rows.map((row) => row.directUseAllowed)).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(scanHeld).toEqual([]);
  });

  it("③ 이미 잠근 행은 잠긴 채 · 까닭은 같이 적는다", () => {
    const { rows, scanHeld } = toLoadRows(
      [draft("locked", { figureUrls: [PNG], directUseAllowed: false })],
      USER,
    );
    expect(rows[0]!.directUseAllowed).toBe(false);
    expect(scanHeld).toEqual([
      { externalId: "locked", reason: SCAN_FIGURE_HOLD },
    ]);
  });
});

describe("toLoadRows — CHECK 가 걸린 표에 거절 없이 들어간다", () => {
  let db: Db;
  let unitId: string;

  beforeAll(async () => {
    db = await openTextbookDb(); // 마이그레이션 사슬 전부 — CHECK 포함
    unitId = (await seedWorld(db)).unitId;
  }, 60_000);
  afterAll(async () => {
    await db?.close();
  });

  const insert = (figureUrls: string[], open: boolean) =>
    bindPrismaPglite(db).query(
      `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, content, answer,
         direct_use_allowed, figure_urls, updated_at)
       VALUES (gen_random_uuid(), $1::uuid, 'past_exam', '기본', '계산', '그림 문항', '1', $2, $3, now())
       RETURNING id`,
      [unitId, open, figureUrls],
    );

  it("④ 적재 행의 (그림, 열림) 그대로 넣으면 통과 · 잠금을 빼면 CHECK 가 거절", async () => {
    const { rows } = toLoadRows([draft("png", { figureUrls: [PNG] })], USER);
    const row = rows[0]!;
    await expect(
      insert(row.figureUrls, row.directUseAllowed),
    ).resolves.toHaveLength(1);
    await expect(insert(row.figureUrls, true)).rejects.toMatchObject({
      code: "23514",
      constraint: RASTER_FIGURE_CONSTRAINT,
    });
  });
});
