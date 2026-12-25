/**
 * 오늘 영어 «문제 추출» ④ 정답지(2026-12-08 «영어도 전체 해설 생성»).
 *  - 셸은 수학 정답지 그대로(`AnswerPage` — 빠른 채점표 · «정답과 해설»), 글만 영어 렌더러(`ExtractAnswer`)가 그린다.
 *  - 영어 글은 KaTeX 를 타지 않는다(`$15` 가 수식이 아니다) · `<u>` 는 글자 밑줄.
 *  - 장문 묶음은 첫 문항 해설 앞에 «[n~m] 공통 지문» [해석] · [어휘] 한 번, 문항마다 [해석] → [해설] → [오답 풀이] → [어휘].
 *  - 유형명 · 근거 인용 · 경고는 지면에 내지 않는다. 해설이 없는 문항은 «정답 미입력».
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { englishExtractSheetProblems } from "@/components/english/englishExtractSheet";
import { ENGLISH_PRINT_RENDERER } from "@/components/english/print/englishPrintRenderer";
import { AnswerPage } from "@/components/unified/print/AnswerPage";
import type { AnswerPageLayout } from "@/components/unified/print/answerKeyLayout";
import {
  ANSWER_FLOW_LABELS,
  ANSWER_FLOW_TEXT,
} from "@/components/unified/print/flowMeasure";
import { EnglishPrintRendererProvider } from "@/components/unified/print/EnglishPrintRenderer";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintOptions,
} from "@/components/unified/print/types";
import type { StudioProblem } from "@/components/unified/types";
import {
  englishExtractFigureSample,
  englishExtractSample,
  withEnglishExtractSolutions,
} from "../fixtures/englishExtractSheet";

function answerPage(
  problems: StudioProblem[],
  options: Partial<PrintOptions> = {},
  layout?: AnswerPageLayout,
) {
  const sheet = englishExtractSheetProblems(problems);
  return render(
    <EnglishPrintRendererProvider value={ENGLISH_PRINT_RENDERER}>
      <AnswerPage
        page={2}
        totalPages={2}
        columns={1}
        startingNumber={1}
        meta={{ ...DEFAULT_PRINT_META, subject: "영어", title: "English" }}
        options={{
          ...DEFAULT_PRINT_OPTIONS,
          showAnswers: true,
          columns: 1,
          ...options,
        }}
        problems={sheet.map((problem) => ({
          id: problem.id,
          variant: { ...problem, topic: problem.section || problem.chapter },
        }))}
        layout={layout}
      />
    </EnglishPrintRendererProvider>,
  );
}

const solved = () =>
  withEnglishExtractSolutions([
    ...englishExtractSample(),
    ...englishExtractFigureSample(),
  ]);
const count = (text: string, part: string) => text.split(part).length - 1;

describe("영어 추출 정답지 — 수학 정답지 셸 · 영어 렌더러의 글", () => {
  it("빠른 채점표에 정답 다섯 칸 — 번호와 함께, KaTeX 0", () => {
    const { container } = answerPage(solved());
    const cells = [
      ...container.querySelectorAll<HTMLElement>("[data-answer-number]"),
    ].map((cell) => [
      cell.dataset.answerNumber,
      cell.querySelector("[data-answer-value]")?.textContent,
    ]);
    expect(cells).toEqual([
      ["1", "②"],
      ["2", "②"],
      ["3", "①"],
      ["4", "③"],
      ["5", "⑤"],
    ]);
    expect(container.querySelector(".katex")).toBeNull();
    expect(screen.getByRole("heading", { name: "정답과 해설" })).toBeVisible();
  });

  it("공통 지문 해석 · 어휘는 묶음 첫 문항 해설 앞에 한 번 — 범위는 지면 번호", () => {
    const { container } = answerPage(solved());
    const text = container.textContent ?? "";
    expect(count(text, "[1~2] 공통 지문")).toBe(1);
    expect(text).not.toContain("[3~4]");
    expect(count(text, "사자들은 (a) 움직이는 횃불")).toBe(1);
    const first = container.querySelector('[data-answer-solution="1"]')!;
    const second = container.querySelector('[data-answer-solution="2"]')!;
    expect(first.querySelector("[data-english-extract-answer-head]")).not.toBe(
      null,
    );
    expect(second.querySelector("[data-english-extract-answer-head]")).toBe(
      null,
    );
    // 머리는 번호 줄보다 위 — 시중 해설지의 장문 꼴
    const head = first.querySelector("[data-english-extract-answer-head]")!;
    const number = first.querySelector("strong")!;
    expect(
      head.compareDocumentPosition(number) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // 각주(torch)는 어휘에 없다 — 머리 어휘는 blinking · fence · at last
    const vocabulary = head.querySelector(
      "[data-english-extract-answer-vocabulary]",
    )!;
    expect(vocabulary.textContent).toContain("blinking 깜빡이는");
    expect(vocabulary.textContent).not.toContain("torch");
  });

  it("문항마다 [해석] → [해설] → [오답 풀이] → [어휘] 차례 · 오답 풀이는 보기마다 한 줄", () => {
    const { container } = answerPage(solved());
    const second = container.querySelector('[data-answer-solution="2"]')!;
    const labels = [...second.querySelectorAll("strong")]
      .map((node) => node.textContent)
      .filter((label) => label?.startsWith("["));
    expect(labels).toEqual(["[해석]", "[해설]", "[오답 풀이]", "[어휘]"]);
    const distractors = second.querySelector(
      "[data-english-extract-answer-distractors]",
    )!;
    expect(distractors.querySelectorAll(":scope > div")).toHaveLength(4);
    expect(distractors.textContent).toContain(
      "① rise(오르다)는 사자들이 물러난 내용과 맞지 않는다.",
    );
  });

  it("`$15` 는 글자 그대로 · `<u>` 는 글자 밑줄 · 유형명 · 근거 · 경고는 없다", () => {
    const { container } = answerPage(solved());
    const first = container.querySelector('[data-answer-solution="1"]')!;
    const text = first.textContent ?? "";
    expect(text).toContain("불빛 하나의 값($15)은 글에 나오지 않는다.");
    expect(text).not.toContain("<u>");
    expect(first.querySelector("u")?.textContent).toBe("NOT");
    expect(container.querySelector(".katex")).toBeNull();
    const all = container.textContent ?? "";
    expect(all).not.toContain("내용 일치");
    expect(all).not.toContain("요약문 완성");
    expect(all).not.toContain("A boy set up blinking lights along the fence");
  });

  it("해설이 없는 문항은 «정답 미입력» — 해설 칸이 비어 있다", () => {
    const bare = englishExtractSample()[0]!;
    const { container } = answerPage([bare, solved()[1]!]);
    const cell = container.querySelector('[data-answer-number="1"]')!;
    expect(cell.textContent).toContain("정답 미입력");
    const block = container.querySelector('[data-answer-solution="1"]')!;
    expect(block.querySelector("[data-english-extract-answer]")).toBeNull();
  });

  it("이어 싣는 해설은 이 단의 몫만 보인다 — 뒷 조각은 화면 읽기에서 빼고 글자 크기는 그대로", () => {
    const layout: AnswerPageLayout = {
      keyRows: [],
      solutionIndices: [0, 0, 1],
      indices: [0, 1],
      scales: [1, 1, 1],
      pieces: [
        { from: 0, to: 120, px: true },
        { from: 120, to: 300, px: true },
        undefined,
      ],
      splitIndex: 3,
      groupStart: 0,
    };
    const { container } = answerPage(solved(), {}, layout);
    const pieces = [
      ...container.querySelectorAll<HTMLElement>("[data-flow-piece]"),
    ];
    expect(pieces).toHaveLength(2);
    expect(
      pieces.map((piece) => [
        piece.getAttribute("aria-hidden"),
        (piece.firstElementChild as HTMLElement).style.height,
        (piece.firstElementChild!.firstElementChild as HTMLElement).style
          .marginTop,
        piece.querySelectorAll('[data-answer-solution="1"]').length,
      ]),
    ).toEqual([
      [null, "120px", "0px", 1],
      ["true", "180px", "-120px", 1],
    ]);
    // 통째로 싣는 해설은 감싸지 않는다
    expect(
      container
        .querySelector('[data-answer-solution="2"]')!
        .closest("[data-flow-piece]"),
    ).toBeNull();
  });

  it("해설의 글은 모두 자를 자리를 읽는 쪽이 아는 칸에 있다", () => {
    const { container } = answerPage(solved());
    for (const selector of [...ANSWER_FLOW_TEXT, ...ANSWER_FLOW_LABELS])
      expect(container.querySelector(selector), selector).not.toBeNull();
    const known = [...ANSWER_FLOW_TEXT, ...ANSWER_FLOW_LABELS].join(",");
    for (const solution of container.querySelectorAll(
      "[data-answer-solution]",
    )) {
      const walker = document.createTreeWalker(solution, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        if (node.textContent?.trim())
          expect(
            node.parentElement!.closest(known),
            node.textContent.slice(0, 40),
          ).not.toBeNull();
    }
  });

  it("«빠른 정답만»이면 채점표만 남는다", () => {
    const { container } = answerPage(solved(), { quickAnswerOnly: true });
    expect(container.querySelectorAll("[data-answer-number]")).toHaveLength(5);
    expect(container.querySelector("[data-answer-solution]")).toBeNull();
    expect(container.textContent).not.toContain("[해설]");
  });
});
