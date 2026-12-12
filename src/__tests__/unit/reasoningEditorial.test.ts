import { expect, describe, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import {
  proofreadReasoningCase,
  checkSolutionProse,
  reviewReasoningText,
} from "@/lib/examStudy/families/reasoning/proofread";

describe("서술형 출구 · 생성과 후보정 실제 지면을 모두 확인", () => {
  it("기존 문항의 숫자, 단위, 각도와 조사를 고치고 원문은 그대로 둔다", () => {
    const f = reasoningAuthors.find(
      (r) => r.id === "reasoning-m3-tower-sightlines",
    )!;
    const s = "길이가 13 m이다. 30°이면 $x=7$를 쓴다.";
    const corrected = reviewReasoningText(f, s);
    expect(corrected.issues).toEqual([]);
    expect(corrected.text).toBe(
      "길이가 $13\\,\\mathrm{m}$이다. $30^{\\circ}$이면 $x=7$을 쓴다.",
    );
    expect(corrected.edits.map((e) => e.role)).toEqual(["number", "particle"]);
    expect(reviewReasoningText(f, corrected.text).edits).toEqual([]);
  });
  it.each([
    [
      "$3$와의 차와 $4$과의 차를 비교한다.",
      "$3$과의 차와 $4$와의 차를 비교한다.",
    ],
    [
      "$(1,4)$을 거쳐 $(-3, 0, -6)$로 간다.",
      "$(1,4)$를 거쳐 $(-3, 0, -6)$으로 간다.",
    ],
    ["$n$가 $1$일 때 $x$을 구한다.", "$n$이 $1$일 때 $x$를 구한다."],
    [
      "$\\angle\\mathrm{BCD}$을 $30^\\circ$로 본다.",
      "$\\angle\\mathrm{BCD}$를 $30^\\circ$로 본다.",
    ],
    [
      "$\\overline{\\mathrm{AM}}$를 $\\mathrm{L}$으로부터 잰다.",
      "$\\overline{\\mathrm{AM}}$을 $\\mathrm{L}$로부터 잰다.",
    ],
    [
      "$1$에서 $2$를 빼고 $3$로만 나눈다.",
      "$1$에서 $2$를 빼고 $3$으로만 나눈다.",
    ],
    [
      "$4$와의 차는 $3$이고 $2$이므로 두 값이다.",
      "$4$와의 차는 $3$이고 $2$이므로 두 값이다.",
    ],
    ["$3$이거나 $2$일 때 $4$가량 크다.", "$3$이거나 $2$일 때 $4$가량 크다."],
  ])(
    "순서쌍과 도형 이름, 붙여 쓴 조사를 한 번만 고친다 · %s",
    (source, expected) => {
      const f = reasoningAuthors.find(
        (v) => v.id === "reasoning-g5-axis-edit-count",
      )!;
      expect(reviewReasoningText(f, source).text).toBe(expected);
      expect(reviewReasoningText(f, expected).edits).toEqual([]);
    },
  );
  it("새 유형에서 누락한 수식 기호와 문법 오류는 추측하여 출제하지 않는다", () => {
    const f = reasoningAuthors.find(
      (r) => r.id === "reasoning-g5-axis-edit-count",
    )!;
    for (const line of [
      "24개를 모은다.",
      "$2개를 모은다.",
      "$$2$$개를 모은다.",
      "$3$ 이상여야 한다.",
      "$2$ 미만여야 한다.",
    ]) {
      const q = f.cases[0];
      expect(
        () => proofreadReasoningCase(f, { ...q, steps: [line, ...q.steps] }),
        line,
      ).toThrow();
    }
  });
  it.each([
    "어떻게 풀어 볼까요.",
    "둘을 더해 봅시다.",
    "식을 세우자. 단계를 보자.",
    "**1.** 관찰",
    "단계 3 조건 적용",
    "첫째 단계로 돌아간다.",
  ])("대화와 순서 표지 차단 · %s", (s) =>
    expect(() => checkSolutionProse([s])).toThrow(),
  );
  it("삽화가 없는 문항에서 지면의 그림을 가리키는 발문을 생성과 후보정 모두에서 차단한다", () => {
    const source = reasoningAuthors.find(
      (f) => f.id === "reasoning-g5-bridge-panels",
    )!;
    const cases = source.cases.map((c) => ({
      ...c,
      content: "왼쪽 그림과 같이 " + c.content,
    }));
    const family = createReasoningFamily({ ...source, cases });
    expect(() => family.generate(0, 0)).toThrow("없는 그림");
    expect(() => proofreadReasoningCase(source, cases[0])).toThrow("없는 그림");
  });
  it("잘못된 수식을 화면 생성과 후보정 양쪽에서 거절하고 다른 필드의 정상 식으로 가리지 않는다", () => {
    const source = reasoningAuthors.find(
      (f) => f.id === "reasoning-m3-midpoint-arrival",
    )!;
    const first = source.cases[0];
    const corrupt = "해당하는 값은 $\\notAValidCommand{2}$이다.";
    for (const extra of [
      { content: first.content + " " + corrupt },
      { answer: corrupt },
      { steps: [...first.steps, "$오른쪽$에서 출발한다."] },
      { steps: [...first.steps, "$   $에서 출발한다."] },
      { steps: [...first.steps, "$xy=\\frac{25}{n-9}$을 대입한다."] },
      ...(["full", "partial", "error", "alternative"] as const).map((key) => ({
        methods: [
          { ...first.methods[0], [key]: corrupt },
          first.methods[1],
        ] as const,
      })),
    ]) {
      const bad = { ...first, ...extra };
      const author = { ...source, cases: [bad] };
      expect(() => proofreadReasoningCase(source, bad)).toThrow(/수식|조사/);
      const generator = createReasoningFamily(author);
      expect(() => generator.generate(0, 0)).toThrow(/수식|조사/);
      expect(() => generator.generate(1, 0)).toThrow(/수식|조사/);
    }
    const badInsight = { ...source, insight: corrupt };
    expect(() => proofreadReasoningCase(badInsight, first)).toThrow(
      /난도 근거/,
    );
    expect(() => createReasoningFamily(badInsight).generate(0, 0)).toThrow(
      /난도 근거/,
    );
  });
  for (const f of reasoningAuthors)
    it(`${f.id} 조판 후 재검사`, () => {
      for (const c of f.cases) {
        const { corrected: q, insight } = proofreadReasoningCase(f, c);
        const text = [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
          insight,
        ].join("\n");
        expect(bareNumbers(text), f.id).toEqual([]);
        expect(josaFaults(text), f.id).toEqual([]);
        expect(q.steps.join("\n")).not.toMatch(
          /봅시다|[?？]|(?:하자|보자|놓자|합니다까|할까요|볼까요)\./,
        );
        const twice = proofreadReasoningCase({ ...f, insight }, q);
        expect(twice.changes).toEqual([]);
        expect(twice.corrected).toEqual(q);
        expect(q.content.match(/\d+/g)).toEqual(c.content.match(/\d+/g));
        expect(q.answer.match(/\d+/g)).toEqual(c.answer.match(/\d+/g));
      }
    });
});
