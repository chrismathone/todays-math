/**
 * HC10219 연립이차방정식(1) 확장 판(확장 o). 칸마다의 수는 보고서
 * `docs/planning/tracks/reports/high-common1-expand-o-20261224.md` 의 표와 같다.
 */
import { describe, expect, it } from "vitest";
import { commonSolutionSlips } from "@/lib/examStudy/families/high/common1/systems/x19";
import { KEEP } from "@/lib/examStudy/families/high/common1/systems/x19keep";
import { systemsLessonChecks } from "./highExpansionSystemsLesson";

/** `-\dfrac{19}{7}` · `4` 꼴의 글을 수로 */
const num = (t: string) => {
  const m = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t.trim());
  return m ? (m[1] ? -1 : 1) * (Number(m[2]) / Number(m[3])) : Number(t);
};

// 재검토(109 · 111 ~ 113): 흔한 오류를 그대로 따라가면 모순이나 x² < 0 이 나왔다. 오류마다 실수인 값이 나오고 정답과 달라야 한다.
describe("HC10219 constants-from-common-solution — 흔한 오류가 실수인 다른 답에 이른다", () => {
  const rows = KEEP["constants-from-common-solution~2"] as readonly (readonly number[])[];
  it.each(rows.map((r) => [JSON.stringify(r), r] as const))("%s", (_, r) => {
    const [x0, y0, a, b, m] = r;
    const slips = commonSolutionSlips(x0, y0, a, b, m);
    expect(slips).not.toBeNull();
    const { two, three } = slips!;
    // 기준 2: 정해진 a, b 가 나오고, 첫째 식(바르게 세운 것)을 만족시키며, 정답과 다르다.
    const ab = /\$a=([^$]+)\$, \$b=([^$]+)\$를 얻었다/.exec(two);
    expect(ab).not.toBeNull();
    const [p, q] = [num(ab![1]), num(ab![2])];
    expect(Number.isFinite(p) && Number.isFinite(q)).toBe(true);
    expect(Math.abs(x0 * x0 * p + y0 * y0 * q - (a * x0 * x0 + b * y0 * y0))).toBeLessThan(1e-9);
    expect(Math.abs(p - a) + Math.abs(q - b)).toBeGreaterThan(1e-9);
    // 기준 3: x² = 양수, 또는 실수인 두 근이 나오고, 공통인 해 x₀ 를 근으로 갖는 바른 식과 근이 다르다.
    const sq = /\$x\^2=([^$]+)\$을 얻었다/.exec(three);
    const two_ = /\$x=([^$]+)\$ 또는 \$x=([^$]+)\$을 얻었다/.exec(three);
    expect(sq || two_).not.toBeNull();
    const xs = sq ? [Math.sqrt(num(sq[1])), -Math.sqrt(num(sq[1]))] : [num(two_![1]), num(two_![2])];
    expect(xs.every(Number.isFinite)).toBe(true);
    if (sq) expect(num(sq[1])).toBeGreaterThan(0);
    expect(xs.some((x) => Math.abs(x - x0) < 1e-9)).toBe(false);
  });
});

systemsLessonChecks(
  "HC10219",
  {
    // 검토 12-24 의 반영: 겹치는 조건을 빼고 고정표(`systems/x19keep.ts`)로 묶었다(319 → 289).
    "기본 객관식": 20,
    "기본 단답형": 22,
    "기본 서술형": 20,
    "응용 객관식": 22,
    "응용 단답형": 22,
    "응용 서술형": 17,
    "심화하 객관식": 16,
    "심화하 단답형": 20,
    "심화하 서술형": 18,
    "심화중 객관식": 19,
    "심화중 단답형": 22,
    "심화중 서술형": 22,
    "심화상 객관식": 15,
    "심화상 단답형": 16,
    "심화상 서술형": 18,
  },
  {
    // 두 문자의 일차식 둘로 인수분해하여 나누는 풀이는 HC10220 의 몫이다.
    name: "도형의 방정식 · 이차부등식 · 두 문자의 식을 인수분해로 나누는 풀이",
    pattern: /직선|원의|원과|두 점 사이|부등식|\((?=[^)]*x)(?=[^)]*y)[^()]*\)\((?=[^)]*x)(?=[^)]*y)[^()]*\)=0/,
  },
);
