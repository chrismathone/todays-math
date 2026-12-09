/**
 * 영어 «문제 추출» ④ — 수학 미리보기(`WorksheetPrint`)의 영어 규칙(2026-12-08).
 *  ⑴ 한 쪽(단)에 안 들어가 줄어든 **글 모드** 영어 문항은 출력을 멈춘다 — 오늘 영어 지면 규칙(긴 지문을 읽기 어려운 글자로
 *     조용히 줄이지 않는다 · `EnglishBankPrint`). 그림 모드 문항은 수학처럼 줄여 싣는다(원본 한 장이다).
 *     이 멈춤은 «문제 이어 싣기»를 **끈** 지면의 규칙이다 — 켜면 글줄 경계에서 잘라 이어 싣는다(⑶).
 *  ⑵ 해설을 만든 추출 문항이 하나도 없으면 «정답 · 해설» 을 켜도 정답 쪽을 만들지 않는다. 하나라도 있으면 수학 정답지 그대로
 *     정답 쪽을 만들고 글만 영어 렌더러가 그린다(2026-12-08 «영어도 전체 해설 생성»).
 *  ⑶ «문제 이어 싣기» — 잘려 이어지는 조각은 같은 문항을 두 번 그려 이 단의 몫만 보이게 자른다(`PieceClip`).
 */
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { englishExtractSheetProblems } from "@/components/english/englishExtractSheet";
import { ENGLISH_PRINT_RENDERER } from "@/components/english/print/englishPrintRenderer";
import { EnglishPrintRendererProvider } from "@/components/unified/print/EnglishPrintRenderer";
import { WorksheetPrint } from "@/components/unified/print/WorksheetPrint";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
} from "@/components/unified/print/types";
import type { StudioProblem } from "@/components/unified/types";
import {
  englishExtractSample,
  withEnglishExtractSolutions,
} from "../fixtures/englishExtractSheet";

const layout = vi.hoisted(() => ({
  scales: [1, 1, 1, 1] as number[],
  answerCalls: [] as number[],
  metas: [] as { title?: string; subject?: string }[],
  /** 있으면 문제 쪽을 이 쪽 나누기로 돌려준다(이어 싣기 조각 시험). */
  pages: undefined as
    | {
        indices: number[];
        splitIndex: number;
        scales: number[];
        pieces: ({ from: number; to: number; scale: number } | undefined)[];
      }[]
    | undefined,
}));
vi.mock("@/components/unified/print/useMeasuredPages", () => ({
  useMeasuredPages: (
    _template: unknown,
    problems: unknown[],
    _options: unknown,
    meta: { title?: string; subject?: string },
    answers?: boolean,
  ) => {
    if (answers) layout.answerCalls.push(problems.length);
    else layout.metas.push(meta);
    return {
      pages:
        layout.pages && !answers
          ? layout.pages
          : problems.length
            ? [
                {
                  indices: problems.map((_, index) => index),
                  scales: layout.scales.slice(0, problems.length),
                },
              ]
            : [],
      ready: true,
      layoutError: false,
      fontError: false,
      fontStyle: {},
      measureNode: null,
    };
  },
}));
const mathAnswers = vi.hoisted(() => ({ calls: [] as number[] }));
vi.mock("@/components/unified/print/useMeasuredAnswerPages", () => ({
  useMeasuredAnswerPages: (problems: unknown[]) => {
    mathAnswers.calls.push(problems.length);
    return {
      pages: problems.length ? [{ indices: [0], scales: [1] }] : [],
      ready: true,
      layoutError: false,
      fontError: false,
      fontStyle: {},
      measureNode: null,
    };
  },
}));

beforeEach(() => {
  layout.scales = [1, 1, 1, 1];
  layout.pages = undefined;
  layout.answerCalls = [];
  layout.metas = [];
  mathAnswers.calls = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollTo = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

function preview(
  options = DEFAULT_PRINT_OPTIONS,
  title = "영어",
  printMeta = DEFAULT_PRINT_META,
  problems: StudioProblem[] = englishExtractSample(),
) {
  const ready = vi.fn();
  const view = render(
    <WorksheetPrint
      selected={englishExtractSheetProblems(problems)}
      title={title}
      options={options}
      printMeta={printMeta}
      onReady={ready}
    />,
    {
      wrapper: ({ children }) => (
        <EnglishPrintRendererProvider value={ENGLISH_PRINT_RENDERER}>
          {children}
        </EnglishPrintRendererProvider>
      ),
    },
  );
  return { ready, ...view };
}

/** «문제 이어 싣기» 를 끈 지면 — 지금까지의 동작 */
const FLOW_OFF = { ...DEFAULT_PRINT_OPTIONS, englishFlow: false };

describe("줄어든 영어 글은 출력을 멈춘다(문제 이어 싣기를 끈 지면)", () => {
  it("글 모드 문항이 줄면 멈추고 1단 · 그림 출력을 안내한다", async () => {
    layout.scales = [1, 0.8, 1, 1];
    const { ready } = preview(FLOW_OFF);
    expect(
      screen.getByText(
        /한 쪽에 들어가지 않는 영어 지문이 있어 출력을 멈췄습니다/,
      ),
    ).toHaveTextContent("그 문항을 원본 이미지로");
    expect(ready).toHaveBeenLastCalledWith(false);
  });

  it("그림 모드 문항(19번)만 줄면 수학처럼 줄여 싣는다", async () => {
    layout.scales = [1, 1, 1, 0.7];
    const { ready } = preview(FLOW_OFF);
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(true));
    expect(screen.queryByText(/출력을 멈췄습니다/)).toBeNull();
    expect(screen.getByText(/해당 문제만 축소했습니다/)).toBeInTheDocument();
  });
});

describe("문제 이어 싣기 — 잘려 이어지는 조각", () => {
  const two = { ...DEFAULT_PRINT_OPTIONS, columns: 2 as const };
  // 2번 문항이 왼쪽 단 끝에서 210px 에서 잘려 오른쪽 단 위로 이어진다
  const pieces = (scale = 1) => [
    {
      indices: [0, 1, 1, 2, 3],
      splitIndex: 2,
      scales: [1, 1, scale, 1, 1],
      pieces: [
        undefined,
        { from: 0, to: 210, scale: 1 },
        { from: 210, to: 330, scale },
        undefined,
        undefined,
      ],
    },
  ];
  const clips = (container: HTMLElement) =>
    Array.from(
      container.querySelectorAll<HTMLElement>(
        "[data-mathgen-document] [data-flow-piece]",
      ),
    );

  it("이어 실려도 «출력을 멈췄습니다» 가 나오지 않고 출력할 수 있다", async () => {
    layout.pages = pieces();
    const { ready } = preview(two);
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(true));
    expect(screen.queryByText(/출력을 멈췄습니다/)).toBeNull();
    expect(screen.queryByText(/해당 문제만 축소했습니다/)).toBeNull();
  });

  it("앞 조각은 위 210px 만, 뒷 조각은 210px 끌어올려 아래 120px 만 보인다 — 같은 쪽에 두 번 그려도 키가 겹치지 않는다", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    layout.pages = pieces();
    const { ready, container } = preview(two);
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(true));
    const [front, back] = clips(container);
    expect(clips(container)).toHaveLength(2);
    const frontWindow = front.firstElementChild as HTMLElement;
    const backWindow = back.firstElementChild as HTMLElement;
    expect(frontWindow.style.height).toBe("210px");
    expect(frontWindow.style.overflow).toBe("hidden");
    expect((frontWindow.firstElementChild as HTMLElement).style.marginTop).toBe(
      "0px",
    );
    expect(backWindow.style.height).toBe("120px");
    expect((backWindow.firstElementChild as HTMLElement).style.marginTop).toBe(
      "-210px",
    );
    // 같은 문항(2번)의 같은 글이 두 조각에 그려지고, 화면 읽기 도구에는 첫 조각만 읽힌다
    for (const clip of [front, back])
      expect(
        clip.querySelectorAll("[data-english-extract-question]"),
      ).toHaveLength(1);
    expect(front).not.toHaveAttribute("aria-hidden");
    expect(back).toHaveAttribute("aria-hidden", "true");
    // 통째로 실리는 문항은 감싸지 않는다 — 글 모드 셋 + 잘린 문항의 두 번째 그림(그림 모드 19번은 <img> 라 글 상자가 없다)
    expect(
      container.querySelectorAll(
        "[data-mathgen-document] [data-english-extract-question]",
      ),
    ).toHaveLength(4);
    expect(
      errors.mock.calls.some((call) => String(call[0]).includes("same key")),
    ).toBe(false);
    errors.mockRestore();
  });

  it("조각 안의 문항은 따로 줄이지 않는다 — 축소는 조각 감싸개가 맡는다", async () => {
    layout.pages = pieces(0.8);
    const { container } = preview(two);
    const [, back] = clips(container);
    expect(back.style.zoom).toBe("0.8");
    const item = back.querySelector<HTMLElement>("[data-measure-idx]")!;
    expect(item.style.zoom).toBe("");
  });

  it("끄면 조각 감싸개가 없다(지금과 같다)", async () => {
    const { container } = preview(FLOW_OFF);
    expect(clips(container)).toHaveLength(0);
  });
});

describe("정답 쪽 — 해설을 만든 문항이 있을 때만", () => {
  it("«정답 · 해설» 이 켜져 있어도 해설을 만든 영어 추출 문항이 없으면 정답 쪽을 만들지 않는다", async () => {
    const { ready } = preview({ ...DEFAULT_PRINT_OPTIONS, showAnswers: true });
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(true));
    expect(mathAnswers.calls.every((count) => count === 0)).toBe(true);
    expect(layout.answerCalls.every((count) => count === 0)).toBe(true);
    expect(screen.queryByText(/정답$/)).toBeNull();
    expect(screen.getByText(/A4 · 1단 · 4문항 · 1쪽/)).toBeInTheDocument();
  });

  it("해설을 만든 문항이 있으면 수학 정답지 그대로 정답 쪽을 만든다 — 글은 영어 렌더러(KaTeX 0)", async () => {
    const { ready, container } = preview(
      { ...DEFAULT_PRINT_OPTIONS, showAnswers: true },
      "영어",
      DEFAULT_PRINT_META,
      withEnglishExtractSolutions(englishExtractSample()),
    );
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(true));
    expect(mathAnswers.calls.some((count) => count === 4)).toBe(true);
    const page = container.querySelector("[data-answer-page]")!;
    expect(page).not.toBeNull();
    expect(page.textContent).toContain("[1~2] 공통 지문");
    expect(page.textContent).toContain("[해설]");
    expect(page.textContent).toContain("($15)");
    expect(page.querySelector(".katex")).toBeNull();
  });
});

describe("영어 지면의 빈 제목 · 과목", () => {
  it("제목 · 과목을 비우면 수학 기본값이 아니라 «영어 시험지» · «영어»가 찍힌다", () => {
    preview(DEFAULT_PRINT_OPTIONS, "", { ...DEFAULT_PRINT_META, subject: "" });
    const meta = layout.metas.at(-1);
    expect(meta?.title).toBe("영어 시험지");
    expect(meta?.subject).toBe("영어");
  });
});
