import { render, waitFor } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMeasuredPages } from "@/components/unified/print/useMeasuredPages";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintTemplateProps,
} from "@/components/unified/print/types";

vi.mock("@/components/unified/print/loadFonts", () => ({
  loadPrintFonts: vi.fn(async () => {}),
}));
// jsdom 은 글줄 상자를 못 잰다 — 자를 자리를 재는 부분(`flowMeasure`)만 대역으로 바꾼다.
const measureFlowInfo = vi.hoisted(() => vi.fn());
vi.mock("@/components/unified/print/flowMeasure", () => ({ measureFlowInfo }));

function Template({ measure }: PrintTemplateProps) {
  return measure ? (
    <div data-measure-items>
      <div data-measure-idx="0" />
    </div>
  ) : (
    <div className="measure-body" style={{ paddingBottom: 16 }} />
  );
}
afterEach(() => vi.restoreAllMocks());

describe("stable measured preview", () => {
  it("retains mounted pages during metadata remeasurement, then uses the changed header height", async () => {
    let available = 800;
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        return {
          height: this.matches(".measure-body") ? available : 400,
        } as DOMRect;
      },
    );
    const problems = [
      {
        id: "synthetic",
        variant: {
          id: "synthetic",
          content: "Synthetic",
          answer: "1",
          solution: "",
          topic: "",
          grade: "",
          chapter: "",
          section: "",
          difficulty: "",
          problemCode: "",
          figureUrls: [],
          figureSvg: null,
          figureDims: [],
          figureSourceMm: [],
        },
      },
    ];
    const options = {
      ...DEFAULT_PRINT_OPTIONS,
      spacing: 0,
      smartSpacing: false,
    };
    let current: ReturnType<typeof useMeasuredPages>;
    function Harness({
      title,
      replace = false,
    }: {
      title: string;
      replace?: boolean;
    }) {
      const currentProblems = replace
        ? problems.map((problem) => ({ ...problem, id: "replacement" }))
        : problems;
      const measured = useMeasuredPages(Template, currentProblems, options, {
        ...DEFAULT_PRINT_META,
        title,
      });
      useLayoutEffect(() => {
        current = measured;
      });
      return measured.measureNode;
    }
    const { rerender } = render(<Harness title="Before" />);
    await waitFor(() => expect(current.ready).toBe(true));
    expect(current!.pages).toHaveLength(1);
    available = 300;
    rerender(<Harness title="Changed header" />);
    expect(current!.ready).toBe(false);
    expect(current!.pages).toHaveLength(1);
    await waitFor(() => expect(current.ready).toBe(true));
    expect(current!.pages[0].scales[0]).toBeCloseTo((300 - 16 - 12) / 400);
    rerender(<Harness title="Another document" replace />);
    expect(current!.ready).toBe(false);
    expect(current!.pages).toEqual([]);
    await waitFor(() => expect(current.ready).toBe(true));
  });
});

/** 영어 «문제 이어 싣기» — 글 모드 문항을 재서 단 · 쪽 끝에서 잇는다(원장님 2026-12-08). 옵션을 끄면 지금과 같다. */
describe("영어 문제 이어 싣기", () => {
  const english = {
    id: "text-1",
    variant: {
      id: "text-1",
      content: "",
      answer: "",
      solution: "",
      topic: "",
      grade: "",
      chapter: "",
      section: "",
      difficulty: "",
      problemCode: "",
      figureUrls: [],
      figureSvg: null,
      figureDims: [],
      figureSourceMm: [],
      englishExtract: { mode: "text", label: "1" },
    },
  } as unknown as Parameters<typeof useMeasuredPages>[1][number];
  // 높이 400 짜리 문항 — 100 · 180 · 260 에서 자를 수 있고 본문 글줄은 모두 7줄
  const info = {
    cuts: [
      { y: 100, lines: 2 },
      { y: 180, lines: 3 },
      { y: 260, lines: 4 },
    ],
    lines: 7,
  };

  function run(options: Partial<typeof DEFAULT_PRINT_OPTIONS>) {
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        return { height: this.matches(".measure-body") ? 300 : 400 } as DOMRect;
      },
    );
    const merged = {
      ...DEFAULT_PRINT_OPTIONS,
      spacing: 16,
      smartSpacing: false,
      ...options,
    };
    const problems = [english];
    let current: ReturnType<typeof useMeasuredPages>;
    function Harness() {
      const measured = useMeasuredPages(
        Template,
        problems,
        merged,
        DEFAULT_PRINT_META,
      );
      useLayoutEffect(() => {
        current = measured;
      });
      return measured.measureNode;
    }
    render(<Harness />);
    return () => current!;
  }

  it("켜져 있으면 단 끝에서 글줄 사이를 골라 자르고 나머지를 다음 쪽으로 잇는다", async () => {
    measureFlowInfo.mockReturnValue(info);
    const get = run({});
    await waitFor(() => expect(get().ready).toBe(true));
    expect(measureFlowInfo).toHaveBeenCalledTimes(1);
    const pages = get().pages;
    expect(pages).toHaveLength(2);
    expect(pages.map((page) => page.indices)).toEqual([[0], [0]]);
    // 쪽 높이 284 - 12 = 272 안의 가장 아래 자리 260
    expect(pages[0].pieces).toEqual([{ from: 0, to: 260, scale: 1 }]);
    expect(pages[1].pieces).toEqual([{ from: 260, to: 400, scale: 1 }]);
    expect(pages.flatMap((page) => page.scales)).toEqual([1, 1]);
  });

  it("끄면(englishFlow=false) 재지도 않고 지금처럼 통째로 줄여 싣는다", async () => {
    measureFlowInfo.mockClear();
    const get = run({ englishFlow: false });
    await waitFor(() => expect(get().ready).toBe(true));
    expect(measureFlowInfo).not.toHaveBeenCalled();
    const pages = get().pages;
    expect(pages).toHaveLength(1);
    expect(pages[0].pieces).toBeUndefined();
    expect(pages[0].scales[0]).toBeLessThan(1);
  });

  it("문항 수 지정 배치에서는 켜져 있어도 이어 싣지 않는다", async () => {
    measureFlowInfo.mockClear();
    const get = run({ layoutMode: "count" });
    await waitFor(() => expect(get().ready).toBe(true));
    expect(measureFlowInfo).not.toHaveBeenCalled();
    expect(get().pages[0].pieces).toBeUndefined();
  });

  it("칸이 없는 옛 저장 값(englishFlow 없음)은 켜짐이다", async () => {
    measureFlowInfo.mockReturnValue(info);
    const get = run({ englishFlow: undefined });
    await waitFor(() => expect(get().ready).toBe(true));
    expect(get().pages).toHaveLength(2);
  });

  it("자를 자리를 못 잰 문항(재기 실패)은 지금처럼 통째로 다룬다", async () => {
    measureFlowInfo.mockReturnValue(undefined);
    const get = run({});
    await waitFor(() => expect(get().ready).toBe(true));
    expect(get().pages[0].pieces).toBeUndefined();
    expect(get().pages[0].scales[0]).toBeLessThan(1);
  });
});
