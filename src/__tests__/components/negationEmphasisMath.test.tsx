/**
 * 수학 발문의 부정어는 굵은 밑줄(원장님 2026-12-08 «수학이든, 영어든, 어떤 문제라도 부정적인, «않는» 같은 경우 볼드 밑줄»).
 *
 * 전에는 자체 엔진 문항(`NativeProblem`)만 켜져 있었다 — 문제은행 · 시험지 지면 · 작업실 검수 카드 · 학생 연습은 같은 문항이
 * 밑줄 없이 나갔다(«화면에는 나오는데 종이에만 없었다»와 같은 자리). 규칙은 `lib/promptNegation.ts` 하나, 켜는 자리는
 * 발문 렌더러(`ProblemContent` · `NativeProblem` · 검수 카드의 읽기 보기)다. 정답 · 해설 · 보기 · 상자는 끈 채다.
 */
import { cleanup, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { MathText, SolutionText } from "@/components/math/MathText";
import { MarkdownRenderer } from "@/components/math/MarkdownRenderer";
import { ProblemContent } from "@/components/math/ProblemContent";
import { SourceEditorDisplay } from "@/components/math/editor/SourceEditorDisplay";
import { PaperProblemView } from "@/components/print/PaperProblemView";

afterEach(cleanup);

const emphasized = (root: ParentNode) =>
  [...root.querySelectorAll("strong.underline")].map(
    (node) => node.textContent,
  );

/** 보기 ④ 는 «…아닌 것은» 꼴이다 — 보기를 발문과 한 문단으로 받는 렌더러(검수 카드 · `MathText`)가 줄 첫머리 ①~⑤ 로 가르는지 */
const QUESTION = [
  "다음 중 옳지 않은 것은?",
  "① $0$은 자연수가 아닌 것이다.",
  "② $1$은 소수가 아닌 것이다.",
  "③ $2$는 짝수이다.",
  "④ 두 수 $0$, $1$ 중 $0$이 아닌 것은 하나뿐이다.",
  "⑤ $4$는 합성수이다.",
].join("\n");

/** 〈보기〉 상자 안의 서술은 발문이 아니다 — 상자 밖 발문만 굵은 밑줄 */
const BOXED = [
  "다음 〈보기〉 중 옳지 않은 것을 모두 고른 것은?",
  "",
  "> <보기>",
  ">",
  "> ㄱ. 넓이가 같지 않은 것은 둘이다.",
  ">",
  "> ㄴ. 둘레가 같은 것은 없다.",
].join("\n");

describe("수학 발문 — 문제 본문 렌더러(`ProblemContent`)", () => {
  it("발문의 부정어만 굵은 밑줄 — 보기 칸은 그대로", () => {
    const { container } = render(<ProblemContent content={QUESTION} />);
    expect(emphasized(container)).toEqual(["않은"]);
  });

  it("〈보기〉 상자 안의 «…않은 것»은 굵게 하지 않는다", () => {
    const { container } = render(<ProblemContent content={BOXED} />);
    expect(emphasized(container)).toEqual(["않은"]);
    expect(container.textContent).toContain("넓이가 같지 않은 것은 둘이다.");
  });

  it("식 바로 뒤의 발문도 — «$x$의 값이 될 수 없는 것은?»", () => {
    const { container } = render(
      <ProblemContent content="다음 중 $x$의 값이 될 수 없는 것은?" />,
    );
    expect(emphasized(container)).toEqual(["없는"]);
    expect(container.querySelector(".katex")).not.toBeNull();
  });

  it("조건 · 서술 꼴은 그대로 — «…않는 것으로 한다»", () => {
    const { container } = render(
      <ProblemContent content="1부터 5까지의 숫자를 한 번씩 써서 세 자리 수를 만든다. (단, 같은 숫자를 두 번 이상 사용하지 않는 것으로 한다.)" />,
    );
    expect(emphasized(container)).toEqual([]);
  });

  it("학생 연습 꼴(`practiceLayout`)도 같은 규칙", () => {
    const { container } = render(
      <ProblemContent
        content={
          "다음 중 등식이 아닌 것의 개수를 구하시오.\n$-3x-7$, $-2x-9=-4$, $6x+2y-6$, $-6x-1=1$, $-5x+6y+2$"
        }
        practiceLayout
      />,
    );
    expect(
      container.querySelector("[data-practice-problem-text]"),
    ).not.toBeNull();
    expect(emphasized(container)).toEqual(["아닌"]);
  });

  it("끄면(정답 칸처럼 본문 렌더러를 빌려 쓰는 자리) 그대로", () => {
    const { container } = render(
      <ProblemContent content={QUESTION} emphasizeNegation={false} />,
    );
    expect(emphasized(container)).toEqual([]);
  });

  it("시험지 지면(`PaperProblemView` — 인쇄 · PDF · HWPX 가 읽는 DOM)도 같다", () => {
    const html = renderToStaticMarkup(<PaperProblemView content={QUESTION} />);
    const host = document.createElement("div");
    host.innerHTML = html;
    expect(emphasized(host)).toEqual(["않은"]);
  });
});

describe("정답 · 해설 · 단문 렌더러는 켜지 않는다", () => {
  it("`MathText`(정답 · 보기 따로 그리기) · `SolutionText`(해설) · 기본 `MarkdownRenderer`", () => {
    const { container } = render(
      <>
        <MathText text="옳지 않은 것은 ③이다." />
        <SolutionText
          text={"③ 은 옳지 않은 것이다.\n따라서 옳지 않은 것은 ③"}
        />
        <MarkdownRenderer content="옳지 않은 것은?" />
      </>,
    );
    expect(emphasized(container)).toEqual([]);
  });

  it("문항 본문을 `MathText` 로 그리는 자리(AI 변형 후보)는 켜서 쓴다 — 보기 줄은 한 문단이든 따로든 그대로", () => {
    const { container } = render(
      <>
        <MathText as="div" emphasizeNegation text={QUESTION} />
        <MathText
          as="div"
          emphasizeNegation
          text={QUESTION.replace(/\n/g, "\n\n")}
        />
      </>,
    );
    expect(emphasized(container)).toEqual(["않은", "않은"]);
  });
});

describe("작업실 «문제 추출» 검수 카드의 읽기 보기(`SourceEditorDisplay`)", () => {
  it("켜면 발문만 — 보기 줄 · 〈보기〉 상자는 그대로, 보기 격자는 그대로 선다", () => {
    const { container } = render(
      <SourceEditorDisplay value={QUESTION} emphasizeNegation />,
    );
    expect(emphasized(container)).toEqual(["않은"]);
    expect(container.querySelectorAll(".choice-row .choice")).toHaveLength(5);
    const boxed = render(
      <SourceEditorDisplay value={BOXED} emphasizeNegation />,
    );
    expect(emphasized(boxed.container)).toEqual(["않은"]);
  });

  it("안 켜면 그대로 — 고치는 칸(편집기)이 이 렌더러의 DOM 으로 문서를 세우므로 기본은 끈다", () => {
    const { container } = render(<SourceEditorDisplay value={QUESTION} />);
    expect(emphasized(container)).toEqual([]);
  });
});
