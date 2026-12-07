/**
 * 영어 «문제 추출» ④ — 수학 미리보기(`WorksheetPrint`)의 두 가지 영어 규칙(2026-12-08).
 *  ⑴ 한 쪽(단)에 안 들어가 줄어든 **글 모드** 영어 문항은 출력을 멈춘다 — 오늘 영어 지면 규칙(긴 지문을 읽기 어려운 글자로
 *     조용히 줄이지 않는다 · `EnglishBankPrint`). 그림 모드 문항은 수학처럼 줄여 싣는다(원본 한 장이다).
 *  ⑵ 추출 문항에는 정답이 없다 — 영어 추출 문항만 있는 지면은 «정답 · 해설» 을 켜도 정답 쪽을 만들지 않는다.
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
import { englishExtractSample } from "../fixtures/englishExtractSheet";

const layout = vi.hoisted(() => ({
  scales: [1, 1, 1, 1] as number[],
  answerCalls: [] as number[],
  metas: [] as { title?: string; subject?: string }[],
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
      pages: problems.length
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
) {
  const ready = vi.fn();
  const view = render(
    <WorksheetPrint
      selected={englishExtractSheetProblems(englishExtractSample())}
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

describe("줄어든 영어 글은 출력을 멈춘다", () => {
  it("글 모드 문항이 줄면 멈추고 1단 · 그림 출력을 안내한다", async () => {
    layout.scales = [1, 0.8, 1, 1];
    const { ready } = preview();
    expect(
      screen.getByText(
        /한 쪽에 들어가지 않는 영어 지문이 있어 출력을 멈췄습니다/,
      ),
    ).toHaveTextContent("그 문항을 원본 이미지로");
    expect(ready).toHaveBeenLastCalledWith(false);
  });

  it("그림 모드 문항(19번)만 줄면 수학처럼 줄여 싣는다", async () => {
    layout.scales = [1, 1, 1, 0.7];
    const { ready } = preview();
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(true));
    expect(screen.queryByText(/출력을 멈췄습니다/)).toBeNull();
    expect(screen.getByText(/해당 문제만 축소했습니다/)).toBeInTheDocument();
  });
});

describe("정답 쪽이 없다", () => {
  it("«정답 · 해설» 이 켜져 있어도 영어 추출 문항만이면 정답 쪽을 만들지 않는다", async () => {
    const { ready } = preview({ ...DEFAULT_PRINT_OPTIONS, showAnswers: true });
    await waitFor(() => expect(ready).toHaveBeenLastCalledWith(true));
    expect(mathAnswers.calls.every((count) => count === 0)).toBe(true);
    expect(layout.answerCalls.every((count) => count === 0)).toBe(true);
    expect(screen.queryByText(/정답$/)).toBeNull();
    expect(screen.getByText(/A4 · 1단 · 4문항 · 1쪽/)).toBeInTheDocument();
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
