// @vitest-environment node
/** HC10208 이차방정식의 판별식의 확장 판(`common1/roots/x08.ts`) — 차시에서 따로 지킬 것. */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import { mutations, tally } from "../../../scripts/qa/high-items/mutations";
import { lessonChecks } from "./highExpansionLesson";

lessonChecks(
  "HC10208",
  {
    "기본 객관식": 10,
    "기본 단답형": 13,
    "기본 서술형": 10,
    "응용 객관식": 10,
    "응용 단답형": 26,
    "응용 서술형": 10,
    "심화하 객관식": 10,
    "심화하 단답형": 23,
    "심화하 서술형": 10,
    "심화중 객관식": 10,
    "심화중 단답형": 14,
    "심화중 서술형": 10,
    "심화상 객관식": 10,
    "심화상 단답형": 10,
    "심화상 서술형": 10,
  },
  { name: "근과 계수의 관계 · 이차부등식", pattern: /근과 계수|이차부등식/ },
  0,
);

describe("HC10208 확장 판 — 발문 변조", () => {
  // 판별식은 b²으로만 b를 보므로 b의 부호를 바꾼 발문이 같은 답을 내는 것은 판별식의 성질이다(총괄 결정
  // 2026-12-24). 문항마다 답이나 중간값이 바뀌는 변조가 적어도 하나 있어야 하고, 부호만 바꾼 짝은 유형마다
  // `twin`이 둘 다 싣지 못하게 막는다.
  it("문항마다 발문의 수나 부호를 바꾸어 답이나 중간값이 바뀌는 변조가 적어도 하나 있다", () => {
    type Fam = ReturnType<typeof highExpansionFamilies>[number];
    const size = (f: Fam) =>
      f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
    const own = highExpansionFamilies().filter(
      (f) => f.high.lesson === "HC10208",
    );
    expect(own.length).toBeGreaterThan(0);
    const none: string[] = [];
    for (const f of own)
      for (let v = 0; v < size(f); v++) {
        const before = tally.rejected;
        mutations(f, [f.generate(0, v)]);
        if (tally.rejected === before) none.push(`${f.id} #${v}`);
      }
    expect(none).toEqual([]);
  });
});
