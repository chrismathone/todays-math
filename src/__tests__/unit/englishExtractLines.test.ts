// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ② — 쪽 그림에서 단 · 글줄을 찾는다(`lines.ts` — 시험대 `lines.mts`).
 * 합성 회색 그림으로 잰다: 흐린 가운데 줄(회색 180)의 두 단 · 끊긴 가운데 줄(홈으로 가른다) · 상자 테두리가 있는 문단 ·
 * 한 단 쪽 · 빈 쪽.
 */
import { describe, expect, it } from "vitest";

import {
  detectColumns,
  pageInk,
  pageLayout,
  verticalRules,
} from "@/lib/english/extract/lines";

import {
  TWO_COLUMN as T,
  blankPage,
  frame,
  range,
  textLine,
  twoColumnPage,
  verticalLine,
} from "../helpers/englishExtractPage";

const rowSpan = (k: number) => ({
  y0: T.top + k * T.pitch,
  y1: T.top + k * T.pitch + T.height,
});

describe("두 단 — 흐린 가운데 줄(회색 180)", () => {
  const page = twoColumnPage();
  const layout = pageLayout(page.grey, page.W, page.H);

  it("흐린 가운데 줄을 선으로 잡아 그 양쪽으로 단을 가른다", () => {
    const rules = verticalRules(pageInk(page.grey, page.W, page.H));
    expect(rules.some((r) => r.a <= T.rule && r.b > T.rule)).toBe(true);
    expect(layout.columns).toHaveLength(2);
    const [left, right] = layout.columns;
    expect(left.x0).toBe(T.left[0]);
    expect(left.x1).toBeLessThanOrEqual(T.rule);
    expect(left.x1).toBeGreaterThan(T.left[1]);
    expect(right.x0).toBeGreaterThan(T.rule);
    expect(right.x0).toBeLessThan(T.right[0]);
    expect(right.x1).toBe(T.right[1]);
  });

  it("단마다 글줄을 위에서 아래로 L1… / R1… 로 — 흐린 줄은 글자 잉크가 아니다", () => {
    expect(layout.lines.map((l) => l.id)).toEqual([
      ...range(20, 1).map((k) => `L${k}`),
      ...range(20, 1).map((k) => `R${k}`),
    ]);
    layout.lines.forEach((line, i) => {
      expect(line.col).toBe(i < 20 ? 0 : 1);
      expect({ y0: line.y0, y1: line.y1 }).toEqual(rowSpan(i % 20));
      expect({ x0: line.x0, x1: line.x1 }).toEqual(layout.columns[line.col]);
    });
  });

  it("가운데 줄이 끊겨 선이 아니면 글자 잉크가 가장 적은 홈으로 가른다", () => {
    const broken = blankPage(T.W, T.H);
    for (const k of range(20)) {
      textLine(broken, T.left[0], T.left[1], T.top + k * T.pitch, 18, k * 13);
      textLine(broken, T.right[0], T.right[1], T.top + k * T.pitch, 18, k * 13);
    }
    verticalLine(broken, T.rule, 40, 240, 180); // 쪽 높이의 20% 만 — 선이 아니다
    const ink = pageInk(broken.grey, broken.W, broken.H);
    expect(verticalRules(ink)).toEqual([]);
    const columns = detectColumns(ink);
    expect(columns).toHaveLength(2);
    expect(columns[0].x1).toBeGreaterThanOrEqual(T.left[1]);
    expect(columns[0].x1).toBeLessThanOrEqual(T.right[0]);
    expect(columns[1].x0).toBe(columns[0].x1);
  });
});

describe("상자 테두리가 있는 문단", () => {
  it("테두리의 위 · 아래 줄은 글줄이 아니고, 상자 속 글줄은 그대로 잡힌다", () => {
    const page = twoColumnPage();
    // 왼쪽 단 5~9째 글줄을 두르는 상자(옆선 높이 178 — 선 픽셀, 위 · 아래 줄은 단 폭을 거의 채운다)
    const top = rowSpan(4).y0 - 8,
      bottom = rowSpan(8).y1 + 8;
    frame(page, 52, top, 388, bottom);
    const layout = pageLayout(page.grey, page.W, page.H);
    const left = layout.lines.filter((l) => l.col === 0);
    expect(left).toHaveLength(20);
    left.forEach((line, k) =>
      expect({ y0: line.y0, y1: line.y1 }).toEqual(rowSpan(k)),
    );
    expect(layout.lines.filter((l) => l.col === 1)).toHaveLength(20);
  });
});

describe("한 단 쪽", () => {
  it("가운데에 홈이 없으면 한 단 — 번호표는 L 만", () => {
    const page = blankPage(T.W, T.H);
    for (const k of range(20))
      textLine(page, 60, 740, T.top + k * T.pitch, 18, k * 13);
    const layout = pageLayout(page.grey, page.W, page.H);
    expect(layout.columns).toEqual([{ x0: 60, x1: 740 }]);
    expect(layout.lines.map((l) => l.id)).toEqual(
      range(20, 1).map((k) => `L${k}`),
    );
    expect(layout.lines.every((l) => l.col === 0)).toBe(true);
  });
});

describe("빈 쪽", () => {
  it("글줄이 없고 죽지 않는다", () => {
    const page = blankPage(T.W, T.H);
    const layout = pageLayout(page.grey, page.W, page.H);
    expect(layout.lines).toEqual([]);
    expect(layout.columns.length).toBeGreaterThanOrEqual(1);
    expect(layout.columns.length).toBeLessThanOrEqual(2);
  });
});

/**
 * 쪽 아래 꼬리말(«1학년 영어 8-3» · 학교 · 시험 정보)은 단의 글이 아니다 — 번호표를 안 찍는다(원장님 2026-12-08 «시험지 하단의
 * 학교나 시험 정보도 크롭으로 이어지던데»). 영진고 8쪽 전부에서 꼬리말은 쪽 높이 93~94%, 두 단의 마지막 글줄이고,
 * 쪽 가운데 홈을 가로질러 왼쪽 단의 짧은 조각(홈에 닿음) · 오른쪽 단의 짧은 조각(홈에서 시작)으로 잡혔다.
 */
describe("쪽 아래 꼬리말", () => {
  const FOOT = 1028; // 쪽 높이 1100 의 93.5%
  const footer = (page: ReturnType<typeof twoColumnPage>, y = FOOT) =>
    textLine(page, 370, 432, y, 15);
  const ids = (page: { grey: Uint8Array; W: number; H: number }) =>
    pageLayout(page.grey, page.W, page.H).lines.map((l) => l.id);
  const body = [
    ...range(20, 1).map((k) => `L${k}`),
    ...range(20, 1).map((k) => `R${k}`),
  ];

  it("두 단 — 가운데 홈을 가로지르는 짧은 마지막 글줄은 글줄에서 뺀다(본문 번호표는 그대로)", () => {
    const page = twoColumnPage();
    footer(page);
    expect(ids(page)).toEqual(body);
  });

  it("쪽 아래가 아닌 자리의 같은 꼴은 그대로 둔다", () => {
    const page = twoColumnPage();
    footer(page, 850); // 쪽 높이의 77%
    expect(ids(page)).toEqual([
      ...range(21, 1).map((k) => `L${k}`),
      ...range(21, 1).map((k) => `R${k}`),
    ]);
  });

  it("한쪽 단에만 있는 짧은 조각은 꼬리말이 아니다", () => {
    const page = twoColumnPage();
    textLine(page, 340, 398, FOOT, 15); // 왼쪽 단 끝에 닿지만 오른쪽 단 짝이 없다
    expect(ids(page)).toEqual([
      ...range(21, 1).map((k) => `L${k}`),
      ...range(20, 1).map((k) => `R${k}`),
    ]);
  });

  it("그 아래 글줄이 더 있으면 꼬리말이 아니다", () => {
    const page = twoColumnPage();
    footer(page, 960);
    textLine(page, T.left[0], T.left[1], 1040, 18);
    expect(ids(page)).toEqual([
      ...range(22, 1).map((k) => `L${k}`),
      ...range(21, 1).map((k) => `R${k}`),
    ]);
  });

  it("한 단 — 쪽 가운데의 짧은 마지막 글줄은 빼고, 왼쪽에 붙은 짧은 마지막 글줄은 둔다", () => {
    const centered = blankPage(T.W, T.H);
    const leftShort = blankPage(T.W, T.H);
    for (const page of [centered, leftShort])
      for (const k of range(20))
        textLine(page, 60, 740, T.top + k * T.pitch, 18, k * 13);
    textLine(centered, 370, 432, FOOT, 15);
    textLine(leftShort, 60, 122, FOOT, 15);
    expect(ids(centered)).toEqual(range(20, 1).map((k) => `L${k}`));
    expect(ids(leftShort)).toEqual(range(21, 1).map((k) => `L${k}`));
  });
});
