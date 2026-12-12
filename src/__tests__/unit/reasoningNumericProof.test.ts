import { describe, it, expect } from "vitest";
import { checkNumericProof } from "@/lib/examStudy/families/reasoning/numericProof";
import {
  assertPrintableReasoning,
  proofreadReasoningCase,
} from "@/lib/examStudy/families/reasoning/proofread";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1BridgeFamilies } from "@/lib/examStudy/families/reasoning/m1Bridge";

const offset = m1BridgeFamilies.find(
  (f) => f.id === "reasoning-m1-bridge-offset",
)!;
const caseWithThird = offset.cases.find((q) => q.content.includes("$3,6,7$"))!;

describe("해설에 인쇄하는 수의 관계", () => {
  it.each([
    ["-7\\div3=-14\\div 6=-\\frac{7}{3}", 2],
    ["9-3\\times2=3\\leq3<4\\ne5", 4],
    ["(3^{2}-1)\\div2=4\\ge3", 2],
    ["1.2-0.3=0.9=\\frac9{10}", 2],
    ["2\\dfrac{1}{3}+1\\frac13=3\\frac{2}{3}", 1],
    ["3\\times 2=6\\,\\mathrm{cm}^2", 1],
    ["90^\\circ+90^{\\circ}=180^{\\circ}", 1],
    ["\\sqrt{81}+\\sqrt{\\frac{1}{4}}=9.5", 1],
    ["\\left|-3\\right|=-(-4)-1=3", 2],
    ["-2^2<(-2)^2=4", 2],
    ["(3+4)(5-2)=21", 1],
    ["x=3\\times4=12=12x", 1],
    ["1000000000000000000-999999999999999999=1", 1],
  ] as const)("실제로 계산한 두 변만 센다 · %s", (s, n) => {
    expect(checkNumericProof(s)).toBe(n);
  });
  it.each([
    "10\\div3=3.3333333333333335",
    "x=3+2=4",
    "\\frac{1}{3}+\\frac14=\\frac{2}{7}",
    "2\\frac12=1",
    "3\\times4=13\\,\\mathrm{m}",
    "1.2\\times0.3=3.6",
    "3<3",
    "3\\ne3",
    "3\\geq4",
    "7\\div(3-3)=0",
    "1000000000000000000=1000000000000000001",
  ])("부정확한 부분 등식과 경계를 거부한다 · %s", (s) => {
    expect(() => checkNumericProof(s)).toThrow(/수식/);
  });
  it.each([
    "\\sqrt2=1.414\\ldots",
    "1\\,\\mathrm{m}=100\\,\\mathrm{cm}",
    "x+y=7",
    "\\angle\\mathrm{ABC}=45^\\circ",
    "6=3\\times2x",
    "3.14\\approx\\pi",
    "1,000=1000",
    "6^{100000}=4",
    "1\\div3=0.\\dot3",
  ])(
    "미지원 기호를 지운 뒤 등식 검사를 통과한 것으로 세지 않는다 · %s",
    (s) => {
      expect(checkNumericProof(s)).toBe(0);
    },
  );
  it("정비례와 반비례를 판정할 때 순환소수 근삿값을 등호로 잇지 않는다", () => {
    const proof = proofreadReasoningCase(offset, caseWithThird);
    expect(proof.numericLinks).toBeGreaterThan(5);
    expect(proof.corrected.steps.join("")).toContain(
      "-7\\div 3=-14\\div 6=-\\frac{7}{3}",
    );
  });
  it("정답이 맞아도 풀이만 틀린 문항은 생성과 후보정에서 모두 차단한다", () => {
    const bad = {
      ...caseWithThird,
      steps: [
        ...caseWithThird.steps,
        "그러므로 $-7\\div 3=-2.3333333333333335$이다.",
      ],
    };
    expect(offset.solve(bad.content)).toBe(bad.answer);
    expect(() => proofreadReasoningCase(offset, bad)).toThrow(/수식 불일치/);
    const family = createReasoningFamily({ ...offset, cases: [bad] });
    expect(() => family.generate(0, 0)).toThrow(/수식 불일치/);
  });
  it("오답 예시의 오류를 풀이 또는 부분점수에 다시 쓰면 검사에서 걸린다", () => {
    const example = "학생은 $3+2=6$이라고 썼다.";
    const q = structuredClone(caseWithThird);
    q.content = example;
    q.methods[0].error = example;
    expect(() => assertPrintableReasoning(q, offset.insight)).not.toThrow();
    q.methods[0].partial = example;
    expect(() => assertPrintableReasoning(q, offset.insight)).toThrow(
      /수식 불일치/,
    );
    q.steps = [...q.steps, example];
    q.methods[0].partial = caseWithThird.methods[0].partial;
    expect(() => assertPrintableReasoning(q, offset.insight)).toThrow(
      /수식 불일치/,
    );
  });
});
