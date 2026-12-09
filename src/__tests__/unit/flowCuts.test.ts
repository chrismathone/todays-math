/**
 * 영어 «문제 이어 싣기» — 자를 자리 후보(`flowCuts.ts`). DOM 이 없는 순수 함수다.
 * 글줄 가운데 · 그림 가운데 · 보기 한 개의 줄 가운데는 후보가 될 수 없다(조각의 안쪽).
 */
import { describe, expect, it } from "vitest";

import {
  clusterLineRects,
  flowCutY,
  flowInfoFromSegments,
  type FlowSegment,
} from "@/components/unified/print/flowCuts";

describe("clusterLineRects — 글 조각 상자를 글줄로 묶는다", () => {
  it("한 줄의 조각들(위끝 · 아래끝이 조금씩 다른 밑줄 칸)은 한 줄이고, 다음 줄은 따로다", () => {
    const lines = clusterLineRects([
      { top: 0, bottom: 16 },
      { top: 1, bottom: 18 }, // 같은 줄 — 밑줄 칸이 조금 더 크다
      { top: 20, bottom: 36 },
      { top: 40, bottom: 56 },
      { top: 41, bottom: 55 },
    ]);
    expect(lines).toEqual([
      { top: 0, bottom: 18 },
      { top: 20, bottom: 36 },
      { top: 40, bottom: 56 },
    ]);
  });

  it("차례가 뒤섞여 들어와도 위에서 아래로 정렬하고, 높이 0 상자는 버린다", () => {
    const lines = clusterLineRects([
      { top: 20, bottom: 36 },
      { top: 5, bottom: 5 },
      { top: 0, bottom: 16 },
    ]);
    expect(lines).toEqual([
      { top: 0, bottom: 16 },
      { top: 20, bottom: 36 },
    ]);
  });
});

describe("flowCutY — 줄 사이 어디에 선을 긋나", () => {
  it("사이가 넉넉하면 한가운데", () => {
    expect(flowCutY(100, 110)).toBe(105);
  });
  it("사이가 좁으면 위 줄의 밑줄이 잘리지 않게 위 줄 아래로 2px", () => {
    expect(flowCutY(100, 102)).toBe(102);
    expect(flowCutY(100, 103)).toBe(102);
  });
  it("사이가 없으면(맞닿음) 아래 줄 안으로 1px 넘게 들어가지 않는다", () => {
    expect(flowCutY(100, 100)).toBe(101);
  });
});

/** 번호 머리 · 발문 한 칸(본문 0줄) 다음에 글줄 n 개. 줄 상자 16px · 피치 20px. */
function paragraph(n: number, head = 40): FlowSegment[] {
  return [
    { top: 0, bottom: head, lines: 0 },
    ...Array.from({ length: n }, (_, k) => ({
      top: head + 4 + k * 20,
      bottom: head + 20 + k * 20,
      lines: 1,
    })),
  ];
}

describe("flowInfoFromSegments — 이웃한 조각 사이만 후보", () => {
  it("글줄 n 개면 후보는 조각 사이 n 곳이고, 각 후보에 «그 위의 본문 글줄 수»가 붙는다", () => {
    const info = flowInfoFromSegments(paragraph(5), 40 + 4 + 5 * 20 - 4);
    // 머리 | 1 | 2 | 3 | 4 | 5 줄 → 사이 5곳
    expect(info.cuts.map((c) => c.lines)).toEqual([0, 1, 2, 3, 4]);
    expect(info.lines).toBe(5);
    // 후보는 위에서 아래로 늘어난다
    expect(info.cuts.map((c) => c.y)).toEqual(
      [...info.cuts.map((c) => c.y)].sort((a, b) => a - b),
    );
  });

  it("후보는 글줄과 글줄 사이(줄 아래 + 2px)에 있고 글줄 안쪽은 없다", () => {
    const info = flowInfoFromSegments(paragraph(4), 124);
    for (const cut of info.cuts.slice(1)) {
      const k = cut.lines - 1; // 위쪽 줄 번호
      const lineBottom = 40 + 20 + k * 20;
      expect(cut.y).toBe(lineBottom + 2);
    }
  });

  it("그림(쪼갤 수 없는 큰 조각)의 안쪽에는 후보가 없다", () => {
    const segments: FlowSegment[] = [
      { top: 0, bottom: 40, lines: 0 },
      { top: 44, bottom: 244, lines: 0 }, // 그림
      { top: 250, bottom: 266, lines: 1 },
      { top: 270, bottom: 286, lines: 1 },
    ];
    const info = flowInfoFromSegments(segments, 290);
    expect(info.cuts.some((c) => c.y > 44 && c.y < 244)).toBe(false);
    expect(info.cuts.map((c) => c.lines)).toEqual([0, 0, 1]);
  });

  it("세로로 겹친 이웃(옆으로 나란한 칸)은 사이를 후보로 두지 않는다", () => {
    const info = flowInfoFromSegments(
      [
        { top: 0, bottom: 40, lines: 0 },
        { top: 10, bottom: 50, lines: 1 },
        { top: 60, bottom: 76, lines: 1 },
      ],
      80,
    );
    expect(info.cuts).toHaveLength(1);
    expect(info.cuts[0].lines).toBe(1);
  });

  it("글 상자가 절반 이하로 겹치는 글줄(줄 간격이 좁은 글꼴)은 그래도 후보다", () => {
    const info = flowInfoFromSegments(
      [
        { top: 0, bottom: 18, lines: 1 },
        { top: 16, bottom: 34, lines: 1 },
        { top: 32, bottom: 50, lines: 1 },
      ],
      50,
    );
    expect(info.cuts).toHaveLength(2);
  });

  it("조각이 하나뿐이거나 없으면 후보가 없다", () => {
    expect(flowInfoFromSegments([], 10).cuts).toEqual([]);
    expect(
      flowInfoFromSegments([{ top: 0, bottom: 30, lines: 2 }], 30),
    ).toEqual({ cuts: [], lines: 2 });
  });

  it("문항 맨 위 · 맨 아래 끝에 걸치는 선은 후보가 아니다", () => {
    const info = flowInfoFromSegments(
      [
        { top: 0, bottom: 16, lines: 1 },
        { top: 16, bottom: 32, lines: 1 },
      ],
      32,
    );
    expect(info.cuts.every((c) => c.y > 1 && c.y < 31)).toBe(true);
  });
});
