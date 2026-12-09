import { describe, expect, it } from "vitest";
import { buildDevAiPrompt, parseDevAiResult } from "@/lib/dev-ai/tasks";
import {
  blocksToMarkdown,
  boxParagraphsToMarkdown,
} from "@/lib/mathgen/blocksToMarkdown";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

/**
 * 원장님 2026-12-04 «문제 13번 추출 버그» — 화원고 수2 기말 2쪽 13번.
 * 문항 인식이 구조(`items`) 대신 옛 봉투(`{"content": …}`)로 답했다. 그 글에는 블록 값의
 * 상자 표기(`<조건> (가) … • (나) …`)가 한 줄로 들어 있었고, 상자로 바꾸는 일은 블록 길
 * (`blocksToMarkdown`)에만 있어 카드에 그 줄이 날것으로 찍혔다. 유형도 옛 봉투에는 없어 «유형 미확인».
 */
const legacy13 = [
  "13. 다항함수 $f(x)$와 그 도함수 $f'(x)$가 다음 조건을 모두 만족시킨다.",
  "<조건> (가) $\\frac{d}{dx}\\{f(x)+xf'(x)\\}=3x^2-2x+1$ • (나) $f(0)=2$",
  "$f(2)$의 값이 $\\frac{b}{a}$일 때, $b-a$의 값은? (단, $a$, $b$는 서로소인 자연수이다.) [3.4점]",
  "① 2\n② 4\n③ 6\n④ 8\n⑤ 10",
].join("\n\n");

describe("옛 봉투 문항 인식의 상자 줄", () => {
  it("상자 줄을 블록 길과 같은 인용 상자로 바꾸고 항목마다 줄을 나눈다", () => {
    const result = parseDevAiResult(
      JSON.stringify({
        content: legacy13,
        answer: "",
        solution: "",
        warnings: [],
      }),
      "ocr",
    );
    expect(result.content).not.toMatch(/^<조건>/m);
    expect(result.content).toContain(
      "> (가) $\\frac{d}{dx}\\{f(x)+xf'(x)\\}=3x^2-2x+1$\n>\n> (나) $f(0)=2$",
    );
    // 상자 앞뒤 문단은 그대로 — 발문이 상자에 끌려 들어가지 않는다.
    expect(result.content).toContain(
      "\n\n$f(2)$의 값이 $\\frac{b}{a}$일 때",
    );
    expect(result.content).toMatch(/① 2\n② 4\n③ 6\n④ 8\n⑤ 10$/);
  });

  it("보기 다섯이 끝에 있고 다른 유형 표기가 없으면 객관식으로 둔다", () => {
    const result = parseDevAiResult(
      JSON.stringify({ content: legacy13, warnings: [] }),
      "ocr",
    );
    expect(result.questionType).toBe("multiple-choice");
  });

  it("보기가 다섯이 아니거나 서술형 표기가 있으면 유형을 짐작하지 않는다", () => {
    const four = parseDevAiResult(
      JSON.stringify({ content: "값은?\n\n① 1 ② 2 ③ 3 ④ 4", warnings: [] }),
      "ocr",
    );
    expect(four.questionType).toBeUndefined();
    const essay = parseDevAiResult(
      JSON.stringify({
        content: "[서술형 1] 값을 구하시오.\n\n① 1 ② 2 ③ 3 ④ 4 ⑤ 5",
        warnings: [],
      }),
      "ocr",
    );
    expect(essay.questionType).toBeUndefined();
  });

  it("모델이 밝힌 유형이 있으면 그것을 따른다", () => {
    const result = parseDevAiResult(
      JSON.stringify({
        content: legacy13,
        questionType: "short-answer",
        warnings: [],
      }),
      "ocr",
    );
    expect(result.questionType).toBe("short-answer");
  });
});

describe("boxParagraphsToMarkdown", () => {
  it("라벨 없는 상자는 머리 없이 항목마다 줄을 나눈다", () => {
    expect(
      boxParagraphsToMarkdown("앞 문장\n\n<상자> (가) $a$ • (나) $b$\n\n뒤 문장"),
    ).toBe("앞 문장\n\n> (가) $a$\n>\n> (나) $b$\n\n뒤 문장");
  });

  it("상자 줄 뒤에 홑 줄바꿈으로 붙은 발문은 상자 밖으로 뺀다", () => {
    expect(
      boxParagraphsToMarkdown("<상자> (가) $a$ • (나) $b$\n값을 구하시오."),
    ).toBe("> (가) $a$\n>\n> (나) $b$\n\n값을 구하시오.");
  });

  it("이미 인용 상자이거나 상자 줄이 없으면 그대로 둔다", () => {
    const quoted = "> <조건>\n>\n> (가) $a$";
    expect(boxParagraphsToMarkdown(quoted)).toBe(quoted);
    const plain = "<조건>을 만족시키는 값은?\n\n① 1";
    // 발문 안의 참조(`<조건>을`)는 상자 머리가 아니다.
    expect(boxParagraphsToMarkdown(plain)).toBe(plain);
  });
});

describe("문항 인식 지시문의 상자 라벨", () => {
  it("인쇄된 라벨이 없는 상자에는 라벨을 지어내지 않고 <상자>를 쓰게 한다", () => {
    const prompt = buildDevAiPrompt({
      provider: "codex",
      action: "ocr",
      grade: "고2",
      imageDataUrl: "data:image/png;base64,YWJj",
    });
    expect(prompt).toContain("인쇄된 라벨이 없는 상자");
    expect(prompt).toContain("<상자>");
  });

  it("옛 봉투 출력 형식을 먼저 보여 주지 않는다", () => {
    const prompt = buildDevAiPrompt({
      provider: "codex",
      action: "ocr",
      grade: "고2",
      imageDataUrl: "data:image/png;base64,YWJj",
    });
    expect(prompt).not.toContain('출력 형식: {"content":"문제와 보기"');
  });
});

describe("구조 길(블록)의 (가)·(나) 상자", () => {
  const t = (value: string) => ({ type: "text" as const, value, rows: [] });
  const e = (value: string) => ({ type: "equation" as const, value, rows: [] });
  const choices = [2, 4, 6, 8, 10].map((n, i) => ({
    number: i + 1,
    contents: [e(String(n))],
  }));

  it("항목이 다 든 상자 블록 뒤의 발문을 상자에 넣지 않고, 항목 앞 구분점은 지운다", () => {
    const markdown = blocksToMarkdown(
      [
        t("다항함수 "),
        e("f(x)"),
        t("가 다음 조건을 모두 만족시킨다."),
        t(
          "<상자> (가) $\\frac{d}{dx}\\{f(x)+xf'(x)\\}=3x^2-2x+1$ • (나) $f(0)=2$",
        ),
        e("f(2)"),
        t("의 값이 "),
        e("\\frac{b}{a}"),
        t("일 때, "),
        e("b-a"),
        t("의 값은? (단, "),
        e("a"),
        t(", "),
        e("b"),
        t("는 서로소인 자연수이다.)"),
      ],
      choices,
    );
    expect(markdown).toContain(
      "> (가) $\\frac{d}{dx}\\{f(x)+xf'(x)\\}=3x^2-2x+1$\n>\n> (나) $f(0)=2$\n\n$f(2)$의 값이",
    );
  });

  it("줄마다 항목을 적은 상자도 발문 앞에서 끝난다", () => {
    const markdown = blocksToMarkdown(
      [
        t("다음 조건을 만족시킨다."),
        t("<상자>\n(가) $f(x)=1$\n(나) $f(0)=2$"),
        e("f(2)"),
        t("의 값은?"),
      ],
      choices,
    );
    expect(markdown).toContain("> (나) $f(0)=2$\n\n$f(2)$의 값은?");
  });

  it("셋째 항목이 뒤 블록에 있으면 상자를 앞에서 자르지 않는다", () => {
    const markdown = blocksToMarkdown([
      t("<조건> (가) $a$ • (나) "),
      e("b"),
      t(" • (다) $c$이다."),
      t("값을 구하시오."),
    ]);
    expect(markdown).toContain("(다) $c$이다.");
    expect(markdown).not.toMatch(/\n\n\$b\$/);
  });

  it("문장부호 없이 끝난 상자 뒤 문단을 상자로 끌어들이지 않는다", () => {
    const parsed = parseProblemContent(
      "다음 조건을 만족시킨다.\n\n> (가) $f(x)=1$\n>\n> (나) $f(0)=2$\n\n$f(2)$의 값은?\n\n① 2 ② 4 ③ 6 ④ 8 ⑤ 10",
    );
    expect(parsed.question).toBe(
      "다음 조건을 만족시킨다.\n\n> (가) $f(x)=1$\n>\n> (나) $f(0)=2$\n\n$f(2)$의 값은?",
    );
  });
});
