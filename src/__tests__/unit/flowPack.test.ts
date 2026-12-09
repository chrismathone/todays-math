/**
 * 영어 «문제 이어 싣기» — 쪽 나누기 계획(`flowPack.ts`)은 순수 함수다.
 * 입력은 문항 높이 · 자를 자리 목록 · 단 높이, 출력은 쪽 · 단 · 조각(문항 안 시작 · 끝 y)이다.
 */
import { describe, expect, it } from "vitest";

import {
  flowInfoFromSegments,
  type FlowInfo,
  type FlowSegment,
} from "@/components/unified/print/flowCuts";
import { packFlowing } from "@/components/unified/print/flowPack";
import { packMeasured } from "@/components/unified/print/pack";
import type { PrintOptions } from "@/components/unified/print/types";

const PITCH = 20;
const HEAD = 40;

/** 번호 머리 · 발문(본문 0줄) 한 칸 + 글줄 n 개 — 글줄 상자 16px · 피치 20px. */
function item(n: number, head = HEAD) {
  const segments: FlowSegment[] = [
    { top: 0, bottom: head, lines: 0 },
    ...Array.from({ length: n }, (_, k) => ({
      top: head + 4 + k * PITCH,
      bottom: head + 4 + k * PITCH + 16,
      lines: 1,
    })),
  ];
  const height = head + 4 + (n - 1) * PITCH + 16;
  return { height, flow: flowInfoFromSegments(segments, height) };
}

/** 그림 한 장짜리 — 자를 자리가 없다. */
function atomic(height: number): { height: number; flow: FlowInfo } {
  return { height, flow: { cuts: [], lines: 0 } };
}

const COLUMN = 400; // 단 높이(avail 412 - 12)
const AVAIL = { first: COLUMN + 12, cont: COLUMN + 12 };
const options2 = { columns: 2 as const, spacing: 16, smartSpacing: false };
const options1 = { columns: 1 as const, spacing: 16, smartSpacing: false };

function plan(
  entries: { height: number; flow?: FlowInfo }[],
  options: Pick<
    PrintOptions,
    "columns" | "spacing" | "smartSpacing"
  > = options2,
  avail = AVAIL,
) {
  return packFlowing(
    entries.map((e) => e.height),
    entries.map((e) => e.flow),
    avail,
    options,
  );
}

/** 문항마다 조각이 `[0, height]` 를 빈틈 · 겹침 없이 차례대로 덮는가. */
function coverage(
  pages: ReturnType<typeof plan>,
  heights: number[],
): Record<number, [number, number][]> {
  const byItem: Record<number, [number, number][]> = {};
  for (const page of pages)
    page.indices.forEach((index, offset) => {
      const piece = page.pieces?.[offset];
      (byItem[index] ??= []).push(
        piece ? [piece.from, piece.to] : [0, heights[index]],
      );
    });
  return byItem;
}

describe("packFlowing — 단 끝에서 글줄 경계로 잘라 다음 단으로 잇는다", () => {
  it("남은 자리에 안 들어가는 문항은 잘려서 같은 쪽 오른쪽 단 위로 이어진다", () => {
    const a = item(5); // 높이 140
    const b = item(12); // 높이 280
    const pages = plan([a, b]);
    expect(pages).toHaveLength(1);
    const [page] = pages;
    // 왼쪽 단: a 통째 + b 앞 조각 · 오른쪽 단: b 뒷 조각
    expect(page.indices).toEqual([0, 1, 1]);
    expect(page.splitIndex).toBe(2);
    expect(page.pieces?.[0]).toBeUndefined();
    const front = page.pieces![1]!;
    const back = page.pieces![2]!;
    expect(front.from).toBe(0);
    expect(back.from).toBe(front.to);
    expect(back.to).toBe(b.height);
    // 앞 조각이 왼쪽 단을 줄 하나 안쪽까지 채운다(자리를 낭비하지 않는다)
    const used = a.height + 16 + (front.to - front.from);
    expect(used).toBeLessThanOrEqual(COLUMN);
    expect(COLUMN - used).toBeLessThan(PITCH + 4);
    // 선은 글줄 사이다 — 후보로 준 y 중 하나
    expect(b.flow.cuts.map((c) => c.y)).toContain(front.to);
  });

  it("한 쪽보다 긴 문항은 쪽을 넘어 이어진다", () => {
    const long = item(60); // 높이 1240 > 단 400
    const pages = plan([long], options1);
    expect(pages.length).toBeGreaterThanOrEqual(4);
    const covered = coverage(pages, [long.height])[0];
    expect(covered[0][0]).toBe(0);
    expect(covered.at(-1)![1]).toBe(long.height);
    for (let k = 1; k < covered.length; k++)
      expect(covered[k][0]).toBe(covered[k - 1][1]);
    for (const [from, to] of covered)
      expect(to - from).toBeLessThanOrEqual(COLUMN);
    // 조각은 모두 자르지 않은 배율 1
    expect(pages.every((p) => p.scales.every((s) => s === 1))).toBe(true);
  });

  it("두 단 모두 채우고 다음 쪽 첫 단으로 넘어간다", () => {
    const long = item(60);
    const pages = plan([long]);
    expect(pages.length).toBeGreaterThanOrEqual(2);
    expect(pages[0].indices).toEqual([0, 0]);
    expect(pages[0].splitIndex).toBe(1);
    expect(pages[1].indices[0]).toBe(0);
  });

  it("뒷 조각에 본문 글줄이 최소 2줄 남는다(1줄만 덜렁 남기지 않는다)", () => {
    // 첫 단 높이 458 — 머리만 있는 a(60) + 간격 16 뒤 b 에 382px 가 남는다.
    // 글줄 17줄 위에서 자르면(y=382) 한 줄만 남으므로 그 선은 쓰지 않고 한 줄 위(y=362)에서 자른다.
    const a = item(0, 60);
    const b = item(18); // 높이 400
    expect(b.height).toBe(400);
    const pages = plan([a, b], options1, { first: 470, cont: AVAIL.cont });
    const covered = coverage(pages, [a.height, b.height])[1];
    expect(covered).toEqual([
      [0, 362],
      [362, 400],
    ]);
    const linesAfter =
      b.flow.lines - b.flow.cuts.find((c) => c.y === 362)!.lines;
    expect(linesAfter).toBe(2);
    // 한 줄만 남기는 선(382)은 후보로는 있었다
    expect(b.flow.cuts.map((c) => c.y)).toContain(382);
  });

  it("앞 조각에는 번호 머리 + 발문 뒤 본문 글줄이 2줄 이상 들어간다", () => {
    // a 아래 64px — 머리 + 글줄 1줄(y=62)까지는 들어가지만 «글줄 1줄뿐인 앞 조각»은 쓰지 않는다
    const a = item(14); // 높이 320
    const b = item(8);
    const room = COLUMN - a.height - 16;
    expect(room).toBe(64);
    expect(b.flow.cuts.some((c) => c.lines === 1 && c.y <= room)).toBe(true);
    const firstAllowed = b.flow.cuts.find((c) => c.lines >= 2)!;
    expect(room).toBeLessThan(firstAllowed.y);
    const pages = plan([a, b]);
    expect(pages[0].indices).toEqual([0, 1]); // b 는 오른쪽 단에 통째
    expect(pages[0].splitIndex).toBe(1);
    expect(pages[0].pieces?.[1]).toBeUndefined();
  });

  it("자를 자리가 없는 문항(그림 모드 · 큰 그림)은 지금처럼 통째로 넘긴다", () => {
    const text = item(5);
    const figure = atomic(300);
    const pages = plan([text, figure]);
    expect(pages[0].indices).toEqual([0, 1]);
    expect(pages[0].splitIndex).toBe(1); // 그림은 오른쪽 단으로
    expect(pages[0].pieces?.every((p) => p === undefined)).toBe(true);
  });

  it("단보다 큰데 자를 자리도 없으면 지금처럼 줄여 싣는다(배율 < 1)", () => {
    const pages = plan([atomic(900)]);
    expect(pages).toHaveLength(1);
    expect(pages[0].scales[0]).toBeLessThan(1);
    expect(pages[0].pieces?.[0]).toBeUndefined();
  });

  it("flows 가 undefined 인 문항은 자르지 않는다", () => {
    const pages = plan([{ height: 250 }, { height: 250 }]);
    expect(pages[0].indices).toEqual([0, 1]);
    expect(pages[0].splitIndex).toBe(1);
  });

  it("차례를 지킨다 — 문항 번호는 줄지도 섞이지도 않는다", () => {
    const entries = [item(9), item(14), atomic(120), item(30), item(3)];
    const pages = plan(entries);
    const order = pages.flatMap((p) => p.indices);
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(new Set(order)).toEqual(new Set([0, 1, 2, 3, 4]));
    const covered = coverage(
      pages,
      entries.map((e) => e.height),
    );
    for (const [index, spans] of Object.entries(covered)) {
      expect(spans[0][0]).toBe(0);
      expect(spans.at(-1)![1]).toBe(entries[Number(index)].height);
    }
  });

  it("각 단의 합(조각 높이 + 사이 간격)은 단 높이를 넘지 않는다", () => {
    const entries = [
      item(9),
      item(14),
      atomic(120),
      item(30),
      item(3),
      item(11),
    ];
    const pages = plan(entries);
    for (const page of pages) {
      const cols = [
        [0, page.splitIndex],
        [page.splitIndex, page.indices.length],
      ];
      for (const [from, to] of cols) {
        if (from === to) continue;
        let used = 0;
        for (let k = from; k < to; k++) {
          const piece = page.pieces?.[k];
          const index = page.indices[k];
          const full = entries[index].height;
          const h = piece ? piece.to - piece.from : full * page.scales[k];
          used += h + (k < to - 1 ? 16 : 0);
        }
        expect(used).toBeLessThanOrEqual(COLUMN + 0.001);
      }
    }
  });

  it("이어지는 조각(단 끝)에는 아래 여백이 없고, 그 앞 문항 사이는 간격 16", () => {
    const a = item(5);
    const b = item(12);
    const [page] = plan([a, b]);
    // 왼쪽 단: [a 통째, b 앞 조각]
    expect(page.whitespace?.[0]).toBe(16);
    expect(page.whitespace?.[1]).toBe(0);
  });

  it("이어 싣기가 아닌 packMeasured 는 조각 칸을 만들지 않는다(옵션이 꺼지면 지금과 같다)", () => {
    const pages = packMeasured([140, 300], AVAIL, {
      template: "jeongtong",
      columns: 2,
      layoutMode: "spacing",
      problemsPerColumn: 3,
      spacing: 16,
      smartSpacing: false,
    });
    expect(pages.every((p) => p.pieces === undefined)).toBe(true);
  });
});
