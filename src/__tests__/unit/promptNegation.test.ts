// @vitest-environment node
/**
 * 발문의 부정어 — 굵은 밑줄 자리 한 규칙(원장님 2026-12-08 «수학이든, 영어든, 어떤 문제라도 부정적인, «않는» 같은 경우
 * 볼드 밑줄을 같이 적용»). 수학(`remarkNegationEmphasis`) · 영어(`EnglishUnderlineText` 의 발문)가 이 함수 하나로 가른다.
 *
 * 넣은 것마다 «이것은 굵게»와 «이것은 아니다»를 짝으로 둔다 — 규칙을 넓힐 때 오탐이 같이 들어오지 않게.
 */
import { describe, expect, it } from "vitest";

import { NEGATION_WORDS, negationSpans } from "@/lib/promptNegation";

const words = (text: string) =>
  negationSpans(text).map(({ start, end }) => text.slice(start, end));

describe("negationSpans — 발문의 부정어(«… 것» 앞)", () => {
  it.each([
    ["다음 중 옳지 않은 것은?", ["않은"]],
    ["다음 글의 내용과 일치하지 않는 것은? [2.7점]", ["않는"]],
    ["밑줄 친 부분의 쓰임이 적절하지 않은 것은?", ["않은"]],
    ["다음 중 일차부등식이 아닌 것은?", ["아닌"]],
    ["옳지 않은 것을 모두 고르면? (정답 2개)", ["않은"]],
    ["다음 중 유리수가 아닌 것의 개수는?", ["아닌"]],
    ["옳지 않은것은?", ["않은"]],
    ["다음 중 유리수가 아닌 것으로만 짝지은 것은?", ["아닌"]],
    ["(1) 옳지 않은 것을 고르고, (2) 그 까닭을 쓰시오.", ["않은"]],
  ])("굵게 — %s", (text, expected) => {
    expect(words(text)).toEqual(expected);
  });

  it.each([
    // «것» 앞이 아니면 조건 · 서술이다
    "단, $a$는 0이 아닌 실수이다.",
    "중복을 허락하지 않고 일렬로 세우는 경우의 수를 구하시오.",
    // «것» 앞이어도 발문이 아닌 꼴 — 조건(«…것으로 한다») · 서술(«…것이다»)
    "(단, 같은 숫자를 두 번 이상 사용하지 않는 것으로 한다.)",
    "상자는 서로 구별하지 않는 것으로 본다.",
    "따라서 $f(x)$는 $x=1$에서 연속이 아닌 것이다.",
    "이 식은 항등식이 아닌 것입니다.",
    // 부정어가 아닌 낱말
    "다음 중 옳은 것은?",
    "다음 중 가장 큰 것은?",
    "많은 것 가운데 하나를 고르시오.",
    "괜찮은 것을 고르시오.",
    // 원장님께 여쭐 것 — 지금은 넣지 않는다(보고서 표)
    "밑줄 친 (a)~(e) 중에서 가리키는 대상이 나머지 넷과 다른 것은?",
    "다음 글에서 전체 흐름과 관계 없는 문장은?",
    "다음 글의 주제로 가장 거리가 먼 것은?",
    "다음 중 옳지 못한 것은?",
    "다음 중 계산을 잘못한 것은?",
    "Which is NOT true according to the passage?",
    // 원장님 2026-12-08 «옳지 않은 이런 것만 · 아닌 것은의 아닌» — «틀린» · «없는»은 뺐다
    "다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?",
    "다음 중 유한소수로 나타낼 수 없는 것은?",
    "글의 내용으로 알 수 없는 것은?",
    // 영어 글 — 한국어 규칙은 영어 글을 건드리지 않는다
    "Lions kept away because they would not come near a moving torch.",
  ])("그대로 — %s", (text) => {
    expect(words(text)).toEqual([]);
  });

  it("자리는 UTF-16 [start, end) — 한 글에 둘이면 둘 다", () => {
    const text = "옳지 않은 것과 정수가 아닌 것은?";
    expect(negationSpans(text)).toEqual([
      { start: 3, end: 5 },
      { start: 13, end: 15 },
    ]);
    expect(text.slice(13, 15)).toBe("아닌");
  });

  it("넣은 낱말은 셋 — 않은 · 않는 · 아닌(원장님 2026-12-08)", () => {
    expect([...NEGATION_WORDS]).toEqual(["않은", "않는", "아닌"]);
  });
});
