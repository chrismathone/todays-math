import { describe, expect, it } from "vitest";
import {
  answerFit,
  answerSpan,
  MIN_ANSWER_SCALE,
  packAnswerRows,
  paginateAnswerPages,
  solutionGap,
  type AnswerMetrics,
} from "@/components/unified/print/answerKeyLayout";
import { solutionCuts } from "@/components/unified/print/solutionFlow";

function metrics(single: boolean, fitting: number, height = 48): AnswerMetrics {
  return {
    naturalHeight: 22,
    lineHeight: 22,
    candidates: ([1, 2, 3, 5] as const).map((span) => ({
      span,
      height,
      answerHeight: span >= fitting ? 22 : 66,
      overflow: span === 1 ? !single : false,
    })),
  };
}
const config = {
  available: 100,
  headingHeight: 20,
  gap: 10,
  columns: 1 as const,
};

describe("H2 measured answers", () => {
  it("uses one cell for a short answer, including a naturally tall fraction", () => {
    expect(answerSpan(metrics(true, 1))).toBe(1);
    const fraction = metrics(true, 1);
    fraction.naturalHeight = 40;
    fraction.candidates.forEach((candidate) => {
      candidate.answerHeight = 40;
    });
    expect(answerSpan(fraction)).toBe(1);
  });
  it("gives long answers at least two cells, then tries three and five", () => {
    expect(answerSpan(metrics(false, 2))).toBe(2);
    expect(answerSpan(metrics(false, 3))).toBe(3);
    expect(answerSpan(metrics(false, 5))).toBe(5);
    const wraps = metrics(true, 1);
    wraps.candidates[0].answerHeight = 44;
    expect(answerSpan(wraps)).toBe(2);
  });
  it("does not silently print an unbreakable formula wider than the whole grid", () => {
    const tooWide = metrics(false, 5);
    tooWide.candidates.forEach((candidate) => {
      candidate.overflow = true;
    });
    expect(() => answerSpan(tooWide)).toThrow();
  });
  it("shrinks a five-cell answer down to 80% and refuses below that (consensus 2026-10-20 Q1)", () => {
    expect(MIN_ANSWER_SCALE).toBe(0.8);
    const wide = metrics(false, 5);
    wide.candidates.forEach((candidate) => {
      candidate.overflow = true;
    });
    wide.candidates[3].fit = 0.85;
    expect(answerFit(wide)).toEqual({ span: 5, scale: 0.84 });
    wide.candidates[3].fit = 0.8;
    expect(answerFit(wide)).toEqual({ span: 5, scale: 0.8 });
    wide.candidates[3].fit = 0.79;
    expect(() => answerFit(wide)).toThrow(
      /채점표 폭보다 넓습니다.*정답지 포함을 끄면 문제지만 출력할 수 있습니다/,
    );
    // An answer that fits keeps its full size.
    expect(answerFit(metrics(false, 3))).toEqual({ span: 3, scale: 1 });
  });
  it("carries a shrink into the key cell only when the answer needs it", () => {
    const wide = metrics(false, 5);
    wide.candidates.forEach((candidate) => {
      candidate.overflow = true;
    });
    wide.candidates[3].fit = 0.9;
    expect(
      packAnswerRows([metrics(true, 1), wide]).map((row) => row.cells),
    ).toEqual([[{ index: 0, span: 1 }], [{ index: 1, span: 5, scale: 0.9 }]]);
  });
  it("names the printed number of the answer it refuses, so the director can find it", () => {
    const tooWide = metrics(false, 5);
    tooWide.candidates.forEach((candidate) => {
      candidate.overflow = true;
    });
    expect(() =>
      packAnswerRows([metrics(true, 1), metrics(true, 1), tooWide], 10),
    ).toThrow(/^13번 /);
    expect(() =>
      packAnswerRows([metrics(true, 1), tooWide], 0, (index) => index + 101),
    ).toThrow(/^102번 /);
    expect(() =>
      paginateAnswerPages(packAnswerRows([metrics(true, 1, 120)], 4), [], {
        ...config,
        numberOf: (index) => index + 31,
      }),
    ).toThrow(/^35번 /);
  });
  it("preserves order and moves a merged answer to the next row when needed", () => {
    const rows = packAnswerRows([
      metrics(true, 1),
      metrics(true, 1),
      metrics(true, 1),
      metrics(true, 1),
      metrics(false, 2),
      metrics(false, 3),
      metrics(false, 5),
      metrics(true, 1),
    ]);
    expect(
      rows.map((row) => row.cells.map((cell) => [cell.index, cell.span])),
    ).toEqual([
      [
        [0, 1],
        [1, 1],
        [2, 1],
        [3, 1],
      ],
      [
        [4, 2],
        [5, 3],
      ],
      [[6, 5]],
      [[7, 1]],
    ]);
    expect(
      rows.every(
        (row) => row.cells.reduce((sum, cell) => sum + cell.span, 0) <= 5,
      ),
    ).toBe(true);
  });
  it("uses the tallest selected cell as the row height", () => {
    expect(
      packAnswerRows([metrics(true, 1, 48), metrics(false, 2, 72)])[0].height,
    ).toBe(72);
  });
});

describe("answer row and solution pagination", () => {
  it("never splits a grid row and repeats the key on continuation pages", () => {
    const rows = packAnswerRows(
      Array.from({ length: 25 }, () => metrics(true, 1, 45)),
    );
    const pages = paginateAnswerPages(rows, [], config);
    expect(pages.map((page) => page.keyRows.length)).toEqual([2, 2, 1]);
    expect(
      pages.flatMap((page) =>
        page.keyRows.flatMap((row) => row.cells.map((cell) => cell.index)),
      ),
    ).toEqual(Array.from({ length: 25 }, (_, i) => i));
  });
  it("puts all answers first, then uses the last key page's remaining space for solutions", () => {
    const rows = packAnswerRows(
      Array.from({ length: 5 }, () => metrics(true, 1, 40)),
    );
    const pages = paginateAnswerPages(
      rows,
      [
        { index: 0, height: 30 },
        { index: 1, height: 60 },
      ],
      config,
    );
    expect(
      pages.map((page) => [page.keyRows.length, page.solutionIndices]),
    ).toEqual([
      [1, [0]],
      [0, [1]],
    ]);
  });
  it("moves a whole solution rather than shrinking it into a key page's remainder", () => {
    const rows = packAnswerRows([metrics(true, 1, 80)]);
    const pages = paginateAnswerPages(rows, [{ index: 0, height: 60 }], config);
    expect(pages.map((page) => page.solutionIndices)).toEqual([[], [0]]);
    expect(pages[1].scales).toEqual([1]);
  });
  it("packs solutions down the left column before the right", () => {
    const pages = paginateAnswerPages(
      [],
      Array.from({ length: 5 }, (_, index) => ({ index, height: 40 })),
      { ...config, columns: 2 },
    );
    expect(
      pages.map((page) => [page.solutionIndices, page.splitIndex]),
    ).toEqual([
      [[0, 1, 2, 3], 2],
      [[4], 1],
    ]);
  });
  it("also moves a tall solution encountered at the second column off the key remainder", () => {
    const pages = paginateAnswerPages(
      packAnswerRows([metrics(true, 1, 40)]),
      [
        { index: 0, height: 30 },
        { index: 1, height: 70 },
      ],
      { ...config, columns: 2 },
    );
    expect(pages.map((page) => page.solutionIndices)).toEqual([[0], [1]]);
    expect(pages.flatMap((page) => page.scales)).toEqual([1, 1]);
  });
  it("bounds a single oversized solution exactly as the existing answer flow does", () => {
    const [page] = paginateAnswerPages([], [{ index: 0, height: 200 }], config);
    expect(page.scales).toEqual([0.5]);
  });
  it("한 단보다 긴 해설은 줄이지 않고 문장 사이에서 나눠 다음 단으로 잇는다 (원장님 2026-12-22)", () => {
    // 10px 글줄 25개가 한 문장씩 — 조각마다 8px 를 더 셈한다
    const flow = solutionCuts(
      Array.from({ length: 25 }, (_, i) => [
        { top: i * 10, bottom: i * 10 + 10 },
      ]),
    );
    const pages = paginateAnswerPages(
      [],
      [
        { index: 0, height: 50 },
        { index: 1, height: 250, flow },
        { index: 2, height: 40 },
      ],
      { ...config, columns: 2 },
    );
    expect(pages.flatMap((page) => page.scales).every((s) => s === 1)).toBe(
      true,
    );
    expect(
      pages.map((page) => [page.solutionIndices, page.splitIndex, page.pieces]),
    ).toEqual([
      [[0, 1, 1], 2, [undefined, { from: 0, to: 3 }, { from: 3, to: 12 }]],
      [
        [1, 1, 2],
        1,
        [{ from: 12, to: 21 }, { from: 21, to: undefined }, undefined],
      ],
    ]);
  });
  it("빈 단에 들어가는 해설은 자를 자리가 있어도 통째로 옮긴다", () => {
    const flow = { lines: 9, cuts: [{ y: 40, lines: 4 }] };
    const pages = paginateAnswerPages(
      [],
      [
        { index: 0, height: 50 },
        { index: 1, height: 90, flow },
      ],
      config,
    );
    expect(pages.map((page) => page.solutionIndices)).toEqual([[0], [1]]);
    expect(pages[1].pieces).toEqual([undefined]);
  });
  describe("영어 해설 — 글줄 사이 어디서나 이어 싣는다 (원장님 2026-12-26 «정답지 이어 싣기로 줄이고»)", () => {
    // 10px 글줄 n 개 — 자를 자리는 화소(y)뿐이고 문장 수(step)가 없다
    const lines = (n: number) => ({
      lines: n,
      cuts: Array.from({ length: n - 1 }, (_, i) => ({
        y: (i + 1) * 10,
        lines: i + 1,
      })),
    });
    const english = (index: number, n: number) => ({
      index,
      height: n * 10,
      flow: lines(n),
      anywhere: true,
    });

    it("한 단에 들어가는 해설도 남은 자리만큼 싣고 나머지를 다음 쪽으로 잇는다", () => {
      const pages = paginateAnswerPages(
        [],
        [english(0, 5), english(1, 9), english(2, 3)],
        config,
      );
      expect(pages.map((page) => [page.solutionIndices, page.pieces])).toEqual([
        [
          [0, 1],
          [undefined, { from: 0, to: 40, px: true }],
        ],
        [
          [1, 2],
          [{ from: 40, to: 90, px: true }, undefined],
        ],
      ]);
      expect(pages.flatMap((page) => page.scales).every((s) => s === 1)).toBe(
        true,
      );
    });
    it("한 줄만 남기거나 한 줄만 넘기지 않는다", () => {
      // 남은 자리 10px — 한 줄뿐이라 통째로 다음 쪽
      expect(
        paginateAnswerPages([], [english(0, 8), english(1, 5)], config).map(
          (page) => page.solutionIndices,
        ),
      ).toEqual([[0], [1]]);
      // 남은 자리 40px 에 5줄 — 네 줄을 실으면 한 줄만 넘어가므로 세 줄에서 자른다
      expect(
        paginateAnswerPages([], [english(0, 5), english(1, 5)], config)[0]
          .pieces,
      ).toEqual([undefined, { from: 0, to: 30, px: true }]);
    });
    it("채점표 아래 남은 자리와 2단의 오른쪽 단도 채운다", () => {
      const pages = paginateAnswerPages(
        packAnswerRows([metrics(true, 1, 40)]),
        [english(0, 13)],
        { ...config, columns: 2 },
      );
      // 채점표 40 + 제목 20 → 단마다 40px
      expect(
        pages.map((page) => [
          page.solutionIndices,
          page.splitIndex,
          page.pieces,
        ]),
      ).toEqual([
        [
          [0, 0],
          1,
          [
            { from: 0, to: 40, px: true },
            { from: 40, to: 80, px: true },
          ],
        ],
        [[0], 1, [{ from: 80, to: 130, px: true }]],
      ]);
    });
    it("모든 글줄이 빠짐없이 한 번씩 실린다", () => {
      const solutions = [7, 23, 4, 11, 2, 30, 9].map((n, i) => english(i, n));
      for (const columns of [1, 2] as const) {
        const drawn = new Map<number, [number, number][]>();
        for (const page of paginateAnswerPages([], solutions, {
          ...config,
          columns,
        }))
          page.solutionIndices.forEach((index, offset) => {
            const piece = page.pieces![offset];
            const { height } = solutions[index];
            drawn.set(index, [
              ...(drawn.get(index) ?? []),
              [piece?.from ?? 0, piece?.to ?? height],
            ]);
          });
        for (const { index, height } of solutions) {
          const spans = drawn.get(index)!;
          expect(spans[0][0]).toBe(0);
          expect(spans.at(-1)![1]).toBe(height);
          spans.slice(1).forEach(([from], i) => expect(from).toBe(spans[i][1]));
        }
      }
    });
  });
  it("해설 사이는 문제 여백을 좁게 골라도 28px 이상", () => {
    expect(solutionGap(0)).toBe(28);
    expect(solutionGap(60)).toBe(60);
  });
  it("returns no phantom page for empty answers and refuses a row taller than paper", () => {
    expect(paginateAnswerPages([], [], config)).toEqual([]);
    expect(() =>
      paginateAnswerPages(packAnswerRows([metrics(true, 1, 120)]), [], config),
    ).toThrow();
  });
});
