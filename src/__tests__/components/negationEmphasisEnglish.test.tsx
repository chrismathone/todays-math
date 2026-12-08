/**
 * 영어 발문의 부정어는 굵은 밑줄(원장님 2026-12-08 — ③ 카드의 «다음 도표의 내용과 일치하지 <u>않는</u> 것은? [2.7점]» 이
 * 밑줄만 있고 굵지 않았다). 규칙은 수학과 같은 `lib/promptNegation.ts` 하나다.
 *  - 읽기가 이미 `<u>` 로 감싼 부정어는 굵게도 — 밑줄을 두 겹으로 그리지 않는다.
 *  - `<u>` 가 없어도 발문의 부정어는 굵은 밑줄.
 *  - `<u>` 안의 다른 밑줄(지문의 밑줄 친 낱말 · «다른»)은 굵게 하지 않는다.
 *  - 발문만 — 지문 · 주어진 문장 · 보기 · 각주에는 켜지 않는다.
 *  - ③ 검수 카드와 ④ 지면이 같은 부품(`EnglishUnderlineText` 의 `emphasizeNegation`)을 탄다.
 */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import EnglishPromptText, {
  EnglishUnderlineText,
} from "@/components/english/EnglishPromptText";
import {
  EnglishExtractHeads,
  EnglishExtractQuestion,
} from "@/components/english/print/EnglishExtractQuestion";
import StudioEnglishReviewCard from "@/components/unified/StudioEnglishReviewCard";
import type { StudioCrop } from "@/components/unified/studioHelpers";
import type { StudioEnglishExtract } from "@/components/unified/types";
import type { EnglishExtractQuestionFields } from "@/contracts/englishExtract.contract";

afterEach(cleanup);

/** 굵은 밑줄 낱말 — `<u>` 안의 `<strong>` */
const bold = (root: ParentNode) =>
  [...root.querySelectorAll("u strong")].map((node) => node.textContent);
const underlined = (root: ParentNode) =>
  [...root.querySelectorAll("u")].map((node) => node.textContent);

describe("`EnglishUnderlineText` 의 발문 굵은 밑줄", () => {
  it("읽기가 감싼 `<u>않는</u>` 은 굵게도 — 밑줄은 한 겹", () => {
    const { container } = render(
      <EnglishUnderlineText
        text="다음 도표의 내용과 일치하지 <u>않는</u> 것은?"
        emphasizeNegation
      />,
    );
    expect(bold(container)).toEqual(["않는"]);
    expect(underlined(container)).toEqual(["않는"]);
    expect(container.textContent).toBe(
      "다음 도표의 내용과 일치하지 않는 것은?",
    );
  });

  it("`<u>` 가 없어도 발문의 부정어는 굵은 밑줄", () => {
    const { container } = render(
      <EnglishUnderlineText
        text="다음 도표의 내용과 일치하지 않는 것은?"
        emphasizeNegation
      />,
    );
    expect(bold(container)).toEqual(["않는"]);
    expect(underlined(container)).toEqual(["않는"]);
  });

  it("읽기가 «일치하지 않는» 을 한 밑줄로 감쌌으면 그 밑줄 전체를 굵게", () => {
    const { container } = render(
      <EnglishUnderlineText
        text="다음 글의 내용과 <u>일치하지 않는</u> 것은?"
        emphasizeNegation
      />,
    );
    expect(bold(container)).toEqual(["일치하지 않는"]);
  });

  it("다른 밑줄은 밑줄만 — 지문 낱말 · «다른»(원장님께 여쭐 것)", () => {
    const { container } = render(
      <EnglishUnderlineText
        text="밑줄 친 <u>this</u>가 가리키는 대상이 나머지 넷과 <u>다른</u> 것은?"
        emphasizeNegation
      />,
    );
    expect(bold(container)).toEqual([]);
    expect(underlined(container)).toEqual(["this", "다른"]);
  });

  it("발문이 아닌 글(지문 · 보기 · 각주)에는 안 켠다 — 기본은 끔, 마크업은 오늘 그대로", () => {
    const { container } = render(
      <EnglishUnderlineText text="다음 도표의 내용과 일치하지 <u>않는</u> 것은?" />,
    );
    expect(bold(container)).toEqual([]);
    expect(underlined(container)).toEqual(["않는"]);
  });

  it("오늘의 영어 발문(`EnglishPromptText`)은 늘 켜짐 — 밑줄 유형이 아니어도", () => {
    const { container } = render(
      <EnglishPromptText
        question={{
          type: "내용 일치",
          prompt: "다음 글의 내용과 일치하지 않는 것은?",
        }}
      />,
    );
    expect(bold(container)).toEqual(["않는"]);
    const grammar = render(
      <EnglishPromptText
        question={{
          type: "어법",
          prompt:
            "다음 글의 밑줄 친 부분 중, 어법상 적절하지 <u>않은</u> 것은?\nThey ①<u>would</u> not come.",
        }}
      />,
    );
    expect(bold(grammar.container)).toEqual(["않은"]);
    expect(underlined(grammar.container)).toEqual(["않은", "would"]);
    // «어법상 틀린 것은?»의 «틀린»은 부정어가 아니다(원장님 2026-12-08) — 읽기가 감싼 밑줄만 그대로
    const wrong = render(
      <EnglishPromptText
        question={{
          type: "어법",
          prompt: "다음 글의 밑줄 친 부분 중, 어법상 <u>틀린</u> 것은?",
        }}
      />,
    );
    expect(bold(wrong.container)).toEqual([]);
    expect(underlined(wrong.container)).toEqual(["틀린"]);
  });
});

const fields = (
  patch: Partial<EnglishExtractQuestionFields>,
): EnglishExtractQuestionFields => ({
  prompt: "",
  points: null,
  given: "",
  passage: "",
  notes: [],
  options: [],
  optionHeader: null,
  figure: null,
  warnings: [],
  ...patch,
});

/** 발문에만 부정어가 굵게 서는지 — 지문 · 주어진 문장 · 보기 · 각주에도 같은 꼴을 일부러 넣는다 */
const QUESTION = fields({
  prompt: "다음 도표의 내용과 일치하지 <u>않는</u> 것은?",
  points: 2.7,
  given: "주어진 문장: 옳지 않은 것을 고른다.",
  passage: "The graph <u>shows</u> reading time. (해석: 일치하지 않는 것)",
  notes: ["*torch 횃불 — 옳지 않은 것"],
  options: ["Reading time rose.", "일치하지 않는 것", "Reading time fell."],
});

describe("④ 지면(`EnglishExtractQuestion` — 인쇄 · PDF · HWPX 가 읽는 DOM)", () => {
  it("발문만 굵은 밑줄 — 지문 · 주어진 문장 · 보기 · 각주는 그대로", () => {
    const content: StudioEnglishExtract = {
      mode: "text",
      label: "25",
      heads: [],
      question: QUESTION,
    };
    const { container } = render(<EnglishExtractQuestion content={content} />);
    const prompt = container.querySelector("[data-english-extract-prompt]")!;
    expect(bold(prompt)).toEqual(["않는"]);
    expect(bold(container)).toEqual(["않는"]);
    // 지문의 밑줄 낱말은 밑줄만
    expect(underlined(container)).toEqual(["않는", "shows"]);
  });

  it("같이 쓰는 머리의 발문 줄도 발문 — 공통 지문은 그대로", () => {
    const { container } = render(
      <EnglishExtractHeads
        heads={[
          {
            key: "head",
            fields: {
              instruction: "[1~2] 다음 글을 읽고, 일치하지 않는 것을 고르시오.",
              passage: "공통 지문 — 옳지 않은 것",
              notes: [],
              warnings: [],
            },
          },
        ]}
      />,
    );
    expect(bold(container)).toEqual(["않는"]);
  });
});

describe("③ 검수 카드(`StudioEnglishReviewCard`)", () => {
  it("발문 칸만 굵은 밑줄 — 지면과 같은 부품, 지문 · 주어진 문장 · 보기 · 각주는 그대로", () => {
    const crop: StudioCrop = {
      id: "crop-25",
      sourceId: "sample",
      sourceLabel: "견본 시험지.pdf",
      page: 1,
      rect: { x: 0, y: 0, width: 0.5, height: 0.3 },
      image: "",
      content: "",
      answer: "",
      solution: "",
      level: "secondary",
      grade: "고1",
      mode: "text",
      english: {
        label: "25",
        groupKeys: [],
        parts: [],
        read: { fields: QUESTION, parts: "" },
      },
    };
    const noop = vi.fn();
    const { container } = render(
      <StudioEnglishReviewCard
        crop={crop}
        activeId="crop-25"
        jobs={[]}
        available
        english={{
          headLabel: () => "",
          headUsers: () => [],
          onSaveHead: noop,
        }}
        onSelect={noop}
        onUpdate={noop}
        onRun={noop}
        onCancel={noop}
        onRetry={noop}
      />,
    );
    expect(container.textContent).toContain("[2.7점]");
    expect(bold(container)).toEqual(["않는"]);
    expect(underlined(container)).toEqual(["않는", "shows"]);
  });
});
