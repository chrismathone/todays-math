import { describe, expect, it } from "vitest";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import type {
  ReasoningFamily,
  ReasoningGrade,
} from "@/lib/examStudy/families/reasoning/types";

function source(grade: ReasoningGrade): ReasoningFamily {
  return reasoningAuthors.find(
    (f) => f.grade === grade && !f.cases[0].figureSpec,
  )!;
}
const outOfScope = [
  ["초3", "공약수 중 가장 큰 수를 찾는다."],
  ["초4", "대칭축에 수직인 선을 긋는다."],
  ["초5", "전체에서 차지하는 백분율을 구한다."],
  ["초6", "일차방정식을 세운다."],
  ["중1", "두 식으로 연립방정식을 세운다."],
  ["중2", "이차방정식의 근의 공식을 이용한다."],
  ["중2", "두 수 중 하나는 $\\sqrt{2}$이다."],
  ["중3", "판별식의 부호를 이용한다."],
] as const;
describe("학년 내 서술형 추론 · 생성과 후보정의 공통 경계", () => {
  it.each(outOfScope)(
    "%s에서 뒤 학년의 명시적인 풀이를 거절한다 · %s",
    (grade, s) => {
      const a = source(grade);
      const row = a.cases[0];
      const changed = { ...row, steps: [...row.steps, s] };
      expect(() => proofreadReasoningCase(a, changed)).toThrow("학년 범위");
      expect(() =>
        createReasoningFamily({ ...a, cases: [changed, ...a.cases.slice(1)] }),
      ).toThrow("학년 범위");
    },
  );
  it("문제와 다른 풀이를 합쳐서도 좌표기하를 막는다", () => {
    const a = source("중2");
    const row = a.cases[0];
    const geometry = {
      ...row,
      content: row.content + " 좌표평면에 나타내시오.",
    };
    const changed = structuredClone(geometry);
    changed.methods[0].alternative = "삼각형의 넓이를 구해도 된다.";
    expect(() => proofreadReasoningCase(a, changed)).toThrow(
      "좌표평면에서 도형",
    );
    expect(() =>
      createReasoningFamily({ ...a, cases: [changed, ...a.cases.slice(1)] }),
    ).toThrow("좌표평면에서 도형");
    const graph = reasoningAuthors.find(
      (f) => f.id === "reasoning-m2-marker-distances",
    )!;
    expect(() =>
      proofreadReasoningCase(graph, {
        ...graph.cases[0],
        steps: [...graph.cases[0].steps, "밑변과 높이를 곱해 넓이를 비교한다."],
      }),
    ).toThrow("좌표평면에서 도형");
  });
  it.each([
    "reasoning-m2-marker-distances",
    "reasoning-m3-parabola",
    "reasoning-m3-midpoint-arrival",
    "reasoning-m1-remainder-gaps",
    "reasoning-m1-congruence-order",
  ])("수직선과 그래프 읽기·소인수분해·합동의 표기는 유지한다 · %s", (id) => {
    const f = reasoningAuthors.find((r) => r.id === id)!;
    expect(() => proofreadReasoningCase(f, f.cases[0])).not.toThrow();
  });
});
