/**
 * 오늘 영어 «문제 추출» 서술형 — 〈보기〉·〈조건〉 상자와 답 줄(2026-12-08 경명여고 1-1 기말 실물).
 * 원장님: «보기가 제대로 구현 안됨. 수학의 보기 구현 참고» · «조건도 구현 안됨» · «You 뒤에 굉장히 밑줄이 길어야 하는데 짧게 끝남.
 * 시험지와 비슷한 길이로».
 *  - 상자는 수학 〈보기〉 상자와 같은 부품(`StaticBoxQuoteCard`) · 같은 꼴(`boxCardStyle.ts`) — 위 가운데 «〈보기〉» · 칸마다 한 줄.
 *  - 답 줄의 빈칸은 남은 폭을 채운다(flex 1) — 줄 끝까지 긋는다. 빈칸 없는 줄(물음)은 글 그대로.
 *  - 지면 차례: … 지문 → 각주 → 상자 → 보기 ①~⑤ → 답 줄.
 */
import { cleanup, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BOX_CARD_CLASS } from "@/components/math/boxCardStyle";
import { EnglishExtractQuestion } from "@/components/english/print/EnglishExtractQuestion";
import type { StudioEnglishExtract } from "@/components/unified/types";
import {
  englishExtractAnswerLineParts,
  englishExtractBoxItems,
} from "@/lib/english/extract/sheet";

afterEach(cleanup);

const content = (
  patch: Partial<NonNullable<StudioEnglishExtract["question"]>>,
): StudioEnglishExtract => ({
  mode: "text",
  label: "서술형 3",
  heads: [],
  question: {
    prompt: "다음 글을 읽고, <보기>에 주어진 어휘를 모두 활용하여 쓰시오.",
    points: 6,
    given: "",
    passage: "You should consider making a video.",
    notes: [],
    options: [],
    optionHeader: null,
    figure: null,
    warnings: [],
    ...patch,
  },
});

describe("〈보기〉·〈조건〉 상자 — 수학 〈보기〉 상자와 같은 부품 · 같은 꼴", () => {
  it("상자마다 위 가운데 «〈이름〉» · 칸은 줄마다 하나 · 글 속 <u> 는 밑줄", () => {
    const { container } = render(
      <EnglishExtractQuestion
        content={content({
          boxes: [
            { label: "보기", text: "need / express / important" },
            {
              label: "조건",
              text: "1. 'recommend that 주어+동사' 구조를 사용할 것\n2. <u>완전한</u> 문장으로 쓸 것",
            },
          ],
        })}
      />,
    );
    const boxes = container.querySelectorAll("[data-english-extract-box]");
    expect(boxes).toHaveLength(2);
    const [bogi, condition] = [...boxes].map(
      (box) => box.querySelector("[data-box-card]") as HTMLElement,
    );
    // 수학 상자와 같은 꼴(테두리 · 안쪽 여백 클래스 그대로)
    expect(bogi.className).toBe(BOX_CARD_CLASS);
    expect(bogi.querySelector("[data-box-header]")?.textContent).toBe(
      "〈보기〉",
    );
    expect(
      [...bogi.querySelectorAll("[data-box-item]")].map((x) => x.textContent),
    ).toEqual(["need / express / important"]);
    expect(condition.querySelector("[data-box-header]")?.textContent).toBe(
      "〈조건〉",
    );
    const items = condition.querySelectorAll("[data-box-item]");
    expect(items).toHaveLength(2);
    expect(within(items[1] as HTMLElement).getByText("완전한").tagName).toBe(
      "U",
    );
  });

  it("이름 없는 상자는 머리 없이 · 글이 빈 상자 · 칸이 없던 읽기는 그리지 않는다", () => {
    const { container, rerender } = render(
      <EnglishExtractQuestion
        content={content({
          boxes: [
            { label: "", text: "a / b" },
            { label: "보기", text: "  " },
          ],
        })}
      />,
    );
    expect(container.querySelectorAll("[data-box-card]")).toHaveLength(1);
    expect(container.querySelector("[data-box-header]")).toBeNull();
    rerender(<EnglishExtractQuestion content={content({})} />);
    expect(container.querySelector("[data-english-extract-box]")).toBeNull();
    expect(
      container.querySelector("[data-english-extract-answer-lines]"),
    ).toBeNull();
  });
});

describe("답 줄 — 빈칸은 줄 끝까지", () => {
  it("«➡ You _____.» — 글 · 늘어나는 빈칸 · 마침표", () => {
    expect(englishExtractAnswerLineParts("➡ You _____.")).toEqual([
      { text: "➡ You", blank: false },
      { text: "", blank: true },
      { text: ".", blank: false },
    ]);
    expect(englishExtractAnswerLineParts("_____.")).toEqual([
      { text: "", blank: true },
      { text: ".", blank: false },
    ]);
    expect(englishExtractAnswerLineParts("(A) ___ (B) ________")).toEqual([
      { text: "(A)", blank: false },
      { text: "", blank: true },
      { text: "(B)", blank: false },
      { text: "", blank: true },
    ]);
    expect(englishExtractAnswerLineParts("Q: Why?")).toEqual([
      { text: "Q: Why?", blank: false },
    ]);
    // 밑줄 하나 · 둘은 빈칸이 아니다(낱말 속 밑줄)
    expect(englishExtractAnswerLineParts("snake_case")).toEqual([
      { text: "snake_case", blank: false },
    ]);
  });

  it("빈칸이 있는 줄은 빈칸이 남은 폭을 채우고(flex 1), 물음 줄은 글 그대로 — 차례는 상자 · 보기 뒤", () => {
    const { container } = render(
      <EnglishExtractQuestion
        content={content({
          boxes: [{ label: "보기", text: "need / express / important" }],
          answerLines: [
            "1) What do the writer's grandparents do every weekend?",
            "➡ _____",
            "➡ In response, the staff _____",
            "_____.",
          ],
        })}
      />,
    );
    const lines = [
      ...container.querySelectorAll<HTMLElement>(
        "[data-english-extract-answer-lines] > div",
      ),
    ];
    expect(lines.map((line) => line.dataset.englishExtractAnswerLine)).toEqual([
      "text",
      "blank",
      "blank",
      "blank",
    ]);
    expect(lines[0].textContent).toBe(
      "1) What do the writer's grandparents do every weekend?",
    );
    expect(
      lines[0].querySelector("[data-english-extract-answer-blank]"),
    ).toBeNull();
    for (const line of lines.slice(1)) {
      expect(line.style.display).toBe("flex");
      const blank = line.querySelector<HTMLElement>(
        "[data-english-extract-answer-blank]",
      )!;
      expect(blank.style.flexGrow).toBe("1");
      expect(blank.style.borderBottom).toContain("1px solid");
    }
    expect(lines[2].textContent).toBe("➡ In response, the staff");
    expect(lines[3].textContent).toBe(".");
    // 지면 차례 — 지문 → 상자 → 답 줄
    const marks = [
      ...container.querySelectorAll(
        "[aria-label='지문'], [data-english-extract-box], [data-english-extract-answer-lines]",
      ),
    ].map((x) =>
      x.hasAttribute("data-english-extract-box")
        ? "상자"
        : x.hasAttribute("data-english-extract-answer-lines")
          ? "답 줄"
          : "지문",
    );
    expect(marks).toEqual(["지문", "상자", "답 줄"]);
  });

  it("상자 속 글은 줄마다 한 칸 — 빈 줄은 버린다", () => {
    expect(englishExtractBoxItems("1. a\n\n  2. b  \n")).toEqual([
      "1. a",
      "2. b",
    ]);
  });
});
