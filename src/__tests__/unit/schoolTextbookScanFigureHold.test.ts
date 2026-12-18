// @vitest-environment node
/**
 * 교과서 적재기가 **스캔 그림 문항을 잠근 채** 싣는다(보고서 scan-figure-redraw-pilot §6.1 새는 곳 1 · 원장님 2026-12-17).
 *
 * 잠금은 «그림 까닭»(`figureNotes`) → 잠금 까닭(`hold`) → `directUseAllowed = hold 가 비었나` 로 흐른다.
 * 그래서 까닭 한 줄로 새 적재(`--apply`)도 갱신 계획(`--refresh`)도 «잠금»을 말한다.
 * 변이: 적재기의 그 줄(`figureNotes.push(scanNote)`)을 지우면 ② 가 운다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  fingerprintOf,
  planRefresh,
  type RefreshColumns,
  type SavedRow,
  type WantedRow,
} from "@/lib/import/schoolTextbook/refreshPlan";
import {
  SCAN_FIGURE_HOLD,
  scanFigureHoldNote,
} from "@/lib/import/schoolTextbook/scanFigureHold";

const LOADER = readFileSync(
  path.join(process.cwd(), "scripts/import/textbook/load-school-textbook.ts"),
  "utf8",
);

describe("① 까닭 한 줄", () => {
  it("래스터 그림이 한 장이라도 있으면 잠근다", () => {
    expect(scanFigureHoldNote(["/figures/tb/a/tb-a-0-1-1.png"])).toBe(
      SCAN_FIGURE_HOLD,
    );
    expect(
      scanFigureHoldNote([
        "/figures-svg/scan-redraw/X/f0-aaaaaaaaaaaa.svg",
        "/figures/tb/a/q2.jpg",
      ]),
    ).toBe(SCAN_FIGURE_HOLD);
  });

  it("엔진 SVG 만 있거나 그림이 없으면 까닭이 없다", () => {
    expect(scanFigureHoldNote([])).toBeNull();
    expect(
      scanFigureHoldNote(["/figures-svg/scan-redraw/X/f0-aaaaaaaaaaaa.svg"]),
    ).toBeNull();
  });

  it("까닭의 글 — 리드 지시서 그대로", () => {
    expect(SCAN_FIGURE_HOLD).toBe("스캔 그림 — 엔진으로 다시 그리기 전");
  });
});

describe("② 적재기가 그 까닭을 잠금으로 흘린다(원천 대조)", () => {
  it("그림 경로로 까닭을 묻고 figureNotes 에 넣는다", () => {
    expect(LOADER).toMatch(
      /const scanNote = scanFigureHoldNote\(\s*figures\.map\(\(figure\) => figure\.url\),?\s*\);\s*if \(scanNote\) figureNotes\.push\(scanNote\);/,
    );
  });

  it("figureNotes 는 hold 로 · hold 는 잠금으로 간다", () => {
    expect(LOADER).toMatch(/for \(const note of \[\s*\.\.\.figureNotes,/);
    expect(LOADER).toMatch(/directUseAllowed: row\.hold\.length === 0,/);
  });
});

describe("③ --refresh 계획도 «잠금»을 말한다", () => {
  const base: RefreshColumns = {
    content: "다음 그림에서 $x$ 의 값을 구하시오.\n[그림]",
    answer: "$40^\\circ$",
    solution: "맞꼭지각이므로 …",
    solutionSource: "ai",
    directUseAllowed: false,
    figureUrls: ["/figures/tb/a/tb-a-0-1-1.png"],
    figureDims: [400, 200],
    figureSourceMm: [41.9],
    choiceFigureIndex: [],
    figureSource: "source",
  };
  /** 적재기가 계획의 한 줄을 짓는 꼴 — 잠금은 hold 가 비었나(`columnsOfRow`). */
  const wanted = (hold: string[]): WantedRow => ({
    ...base,
    directUseAllowed: hold.length === 0,
    hold,
  });
  const saved = (over: Partial<RefreshColumns>): SavedRow => ({
    ...base,
    ...over,
    id: "11111111-1111-4111-8111-111111111111",
    externalId: "tb:a:1",
  });

  it("리드가 잠근 행 · 계획도 잠금 → 같음(고칠 것도 남의 것도 없다)", () => {
    const db = saved({ directUseAllowed: false });
    const openedEarlier = fingerprintOf({ ...base, directUseAllowed: true });
    const result = planRefresh(
      [db],
      new Map([["tb:a:1", wanted([SCAN_FIGURE_HOLD])]]),
      new Map([["tb:a:1", openedEarlier]]),
    );
    expect(result).toEqual({ changes: [], foreign: [] });
  });

  it("까닭이 없던 옛 계획이면 «남이 고친 행»으로 지나갔을 뿐이다(우연히 안전)", () => {
    const db = saved({ directUseAllowed: false });
    const openedEarlier = fingerprintOf({ ...base, directUseAllowed: true });
    const result = planRefresh(
      [db],
      new Map([["tb:a:1", wanted([])]]),
      new Map([["tb:a:1", openedEarlier]]),
    );
    expect(result.foreign).toEqual(["tb:a:1"]);
  });

  it("아직 열린 스캔 그림 행(적재기가 쓴 그대로)은 잠그는 줄이 된다", () => {
    const db = saved({ directUseAllowed: true });
    const result = planRefresh(
      [db],
      new Map([["tb:a:1", wanted([SCAN_FIGURE_HOLD])]]),
      new Map([["tb:a:1", fingerprintOf(db)]]),
    );
    expect(result.changes).toHaveLength(1);
    expect(result.changes[0]!.before.directUseAllowed).toBe(true);
    expect(result.changes[0]!.after.directUseAllowed).toBe(false);
    expect(result.changes[0]!.hold).toEqual([SCAN_FIGURE_HOLD]);
  });

  it("엔진으로 다시 그려 연 행은 건드리지 않는다(되돌리지 않는다)", () => {
    const redrawn = saved({
      directUseAllowed: true,
      figureUrls: ["/figures-svg/scan-redraw/X/f0-aaaaaaaaaaaa.svg"],
      figureDims: [274, 185],
      figureSourceMm: [50.4],
    });
    const result = planRefresh(
      [redrawn],
      new Map([["tb:a:1", wanted([SCAN_FIGURE_HOLD])]]),
      new Map([
        ["tb:a:1", fingerprintOf({ ...base, directUseAllowed: false })],
      ]),
    );
    expect(result.changes).toEqual([]);
    expect(result.foreign).toEqual(["tb:a:1"]);
  });
});
