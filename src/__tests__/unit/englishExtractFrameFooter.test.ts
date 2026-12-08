// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ② — 본문 테두리 아래 꼬리말(`frameBottom` · `lines.ts`)과 크롭 아래 끝(`segment.ts` · `snap.ts`).
 *
 * 원장님 2026-12-08 «하단 시험 정보까지 크롭되지 않게 · 문항번호 마지막 5번이 끝이기 때문에 거기서 크롭을 스마트하게».
 * 신고된 시험지는 본문을 테두리로 두르고, 그 아래에 학년도 · 고사 · 과목(왼쪽, 단 폭의 90%) · 쪽 번호(가운데) · 학교 이름(오른쪽)을
 * 한 줄로 찍었다. 스캔의 아래 여백이 넓어 그 줄이 쪽 높이 73% 에 섰다 — 짧은 조각 · 쪽 아래 띠(`footerSpans`)로는 못 잡아
 * 번호표 L41 · R44 가 붙었고 크롭이 그 줄까지 이어졌다. 합성 그림으로 그 꼴을 잰다.
 */
import { describe, expect, it } from "vitest";

import type { EnglishExtractRegion } from "@/contracts/englishExtract.contract";
import { pageLayout } from "@/lib/english/extract/lines";
import { segmentEnglishPage } from "@/lib/english/extract/segment";

import {
  blankPage,
  fillRect,
  frame,
  range,
  textLine,
  verticalLine,
  type SyntheticPage,
} from "../helpers/englishExtractPage";

const W = 800,
  H = 1100;
const TOP = 100,
  PITCH = 36,
  LINE = 18;
const rowTop = (k: number) => TOP + k * PITCH;
const LEFT = [60, 380] as const,
  RIGHT = [420, 740] as const;

/** 테두리(40~760 × 60~bottom) · 가운데 줄 · 단마다 글줄 `rows` 개 · 테두리 위 제목 한 줄 */
function framedPage({
  rows = 18,
  bottom = 762,
  mid = bottom,
}: { rows?: number; bottom?: number; mid?: number } = {}): SyntheticPage {
  const page = blankPage(W, H);
  textLine(page, 300, 500, 25, 20); // 테두리 위 제목
  frame(page, 40, 60, 760, bottom);
  verticalLine(page, 400, 60, mid);
  for (const k of range(rows)) {
    textLine(page, LEFT[0], LEFT[1], rowTop(k), LINE, k * 13);
    textLine(page, RIGHT[0], RIGHT[1], rowTop(k), LINE, k * 13);
  }
  return page;
}
/** 신고된 꼴의 꼬리말 — 왼쪽은 단 폭의 85%, 가운데 쪽 번호, 오른쪽 학교 이름 */
function wideFooter(page: SyntheticPage, y: number) {
  textLine(page, 60, 335, y, 16);
  textLine(page, 388, 414, y, 16);
  textLine(page, 640, 740, y, 16);
}
const layoutOf = (page: SyntheticPage) => pageLayout(page.grey, W, H);
const ids = (page: SyntheticPage) => layoutOf(page).lines.map((l) => l.id);
const body = (n: number) => [
  ...range(n, 1).map((k) => `L${k}`),
  ...range(n, 1).map((k) => `R${k}`),
];

describe("본문 테두리 아래 꼬리말 — 쪽 폭 전체 한 줄", () => {
  it("테두리 아래의 넓은 꼬리말은 쪽 높이 71% 에 있어도 번호표를 안 받는다", () => {
    const page = framedPage();
    wideFooter(page, 780); // 쪽 높이의 71% — 쪽 아래 띠(85%) 밖
    // 제목은 두 단 머리에 한 줄씩(L1 · R1) — 본문은 그 뒤 18줄
    expect(ids(page)).toEqual(body(19));
    const layout = layoutOf(page);
    expect(layout.floors).toHaveLength(2);
    for (const floor of layout.floors) {
      expect(floor).not.toBeNull();
      expect(floor!).toBeGreaterThanOrEqual(758);
      expect(floor!).toBeLessThanOrEqual(762);
    }
  });

  it("테두리 아랫면이 기울어져도(쪽 폭에 10px) 같은 선으로 잡는다", () => {
    const page = blankPage(W, H);
    textLine(page, 300, 500, 25, 20);
    // 위 · 옆선은 곧게, 아랫면은 계단으로
    fillRect(page, 40, 60, 760, 62);
    verticalLine(page, 40, 60, 762);
    verticalLine(page, 758, 60, 772);
    verticalLine(page, 400, 60, 766);
    for (let x = 40; x < 760; x++) {
      const y = 760 + Math.floor((x - 40) / 72);
      fillRect(page, x, y, x + 1, y + 2);
    }
    for (const k of range(18)) {
      textLine(page, LEFT[0], LEFT[1], rowTop(k), LINE, k * 13);
      textLine(page, RIGHT[0], RIGHT[1], rowTop(k), LINE, k * 13);
    }
    wideFooter(page, 795);
    expect(ids(page)).toEqual(body(19));
  });

  it("쪽 폭 상자의 윗면 · 아랫면은 테두리 아랫면이 아니다 — 옆선이 아래로 이어진다", () => {
    // 본문 테두리 60~1040, 가운데 줄은 800 까지, 그 아래 쪽 폭 상자(810~890) 속 글줄 둘, 테두리 아래 꼬리말
    const page = framedPage({ rows: 18, bottom: 1040, mid: 800 });
    frame(page, 50, 810, 750, 890);
    textLine(page, LEFT[0], LEFT[1], 830, LINE);
    textLine(page, RIGHT[0], RIGHT[1], 830, LINE);
    textLine(page, LEFT[0], LEFT[1], 860, LINE, 7);
    textLine(page, RIGHT[0], RIGHT[1], 860, LINE, 7);
    wideFooter(page, 1060);
    // 상자 속 두 줄은 남고, 꼬리말만 빠진다
    expect(ids(page)).toEqual(body(21));
    const floors = layoutOf(page).floors;
    expect(floors.every((f) => f !== null && f >= 1036 && f <= 1040)).toBe(
      true,
    );
  });

  it("아래에 글줄이 넷 이상이면 꼬리말이 아니다", () => {
    const page = framedPage();
    for (const y of [775, 805, 835, 865]) textLine(page, 60, 740, y, 16);
    const out = ids(page);
    expect(out.length).toBeGreaterThan(body(19).length);
    expect(layoutOf(page).floors).toEqual([null, null]);
  });

  it("옆선 없는 한 단 지면의 넓은 상자 아랫면은 테두리로 읽지 않는다 — 그 아래 보기 줄을 지키는 쪽", () => {
    const page = blankPage(W, H);
    for (const k of range(18)) textLine(page, 60, 740, rowTop(k), LINE, k * 13);
    frame(page, 50, rowTop(14) - 8, 750, rowTop(17) + 26); // 마지막 넉 줄을 두른 상자
    textLine(page, 60, 300, 780, LINE); // 상자 아래 보기 줄 둘
    textLine(page, 60, 300, 815, LINE);
    const layout = layoutOf(page);
    expect(layout.columns).toHaveLength(1);
    expect(layout.lines.map((l) => l.id)).toEqual(
      range(20, 1).map((k) => `L${k}`),
    );
    expect(layout.floors).toEqual([null]);
  });
});

describe("크롭 아래 끝 — 테두리 아랫면을 넘지 않는다", () => {
  // 마지막 글줄(712~730) 바로 아래 8px 에 테두리 아랫면(736~738), 그 아래 꼬리말
  const page = framedPage({ bottom: 738 });
  wideFooter(page, 760);
  const layout = { ...layoutOf(page), pad: 90 };
  const PW = W + 180;
  const bbox = (x0: number, y0: number, x1: number, y1: number) => ({
    left: ((x0 + 90) * 1000) / PW,
    top: (y0 * 1000) / H,
    width: ((x1 - x0) * 1000) / PW,
    height: ((y1 - y0) * 1000) / H,
  });
  const bottomOf = (box: EnglishExtractRegion["box"]) =>
    ((box.top + box.height) * H) / 1000;
  const raw = (lines: unknown) => ({
    problems: [
      {
        label: "2",
        number: 2,
        continues: false,
        lines,
        bbox: bbox(LEFT[0], rowTop(10), LEFT[1], 760),
      },
    ],
  });

  it("번호표 길 — 마지막 보기 줄 아래 틈의 반(테두리까지)에서 끊는다", () => {
    expect(layout.lines.map((l) => l.id)).toEqual(body(19));
    const out = segmentEnglishPage(raw(["L12", "L19"]), layout);
    expect(out.regions).toHaveLength(1);
    // 글줄 아래 끝 730 + 테두리까지 틈 6 의 반 3 — 테두리(736)는 안 담는다
    expect(bottomOf(out.regions[0].box)).toBeCloseTo(733, 6);
  });

  it("대략 상자 길(번호표 없음)도 같은 자리에서 끊는다 — 꼬리말까지 늘어난 상자를 줄인다", () => {
    const out = segmentEnglishPage(raw(null), layout);
    expect(out.regions).toHaveLength(1);
    expect(out.regions[0].lines).toBeNull();
    expect(bottomOf(out.regions[0].box)).toBeCloseTo(733, 6);
  });
});
