/**
 * HC20201 A3 — 이차부등식의 해에서 정수인 원소를 나열하여 합을 구한다(응용 단답형 · 공통수학1 HC10226 통합).
 * 끝을 포함하는가(≤, <) · 최고차항이 음수라 부등호가 바뀌는가 · 한 근이 분수인가가 갈래다.
 */
import { coef, degree, E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { span, sum } from "../sets/core";
import { polyTex, ratTex, sumTex } from "../sets/fmt";
import { QUAD_INEQ } from "./pre";

/** [꼴, p, q, u]: 0 (x−p)(x−q) ≤ 0 · 1 (x−p)(x−q) < 0 · 2 (2x−u)(x−q) ≤ 0 (u 는 홀수) · 3 −(x−p)(x−q) ≥ 0 */
type A = [number, number, number, number];
export function rosterA3(
  form: number,
  p: number,
  q: number,
  u: number,
): number[] {
  if (form === 1) return span(p + 1, q - 1);
  if (form === 2) return span(Math.ceil(u / 2), q);
  return span(p, q);
}
/** 다항식의 계수(높은 차수부터) */
function coefsA3(form: number, p: number, q: number, u: number): number[] {
  if (form === 2) return [2, -(u + 2 * q), u * q];
  const s = form === 3 ? -1 : 1;
  return [s, -s * (p + q), s * p * q];
}
const fac = (r: number) => `(${polyTex([1, -r])})`;
const SIGN = ["\\le", "<", "\\le", "\\ge"];

export const integerSolutionsRoster = spec<A>({
  key: "integer-solutions-roster",
  format: "단답형",
  difficulty: "응용",
  title: "이차부등식의 정수해로 만든 집합",
  ability: "understanding",
  plan: "이차부등식을 인수분해하여 풀고, 해 가운데 정수를 빠짐없이 나열한 뒤 더한다.",
  why: "부등식의 해의 끝을 포함하는지와 최고차항의 부호를 함께 판단해야 원소가 정해진다.",
  concepts: [7, 4],
  pre: [QUAD_INEQ],
  prompt: [
    "집합 $A=\\{x\\mid @\\le 0,\\ x\\text{는 정수}\\}$의 모든 원소의 합을 구하시오.",
    "집합 $A=\\{x\\mid @<0,\\ x\\text{는 정수}\\}$의 모든 원소의 합을 구하시오.",
    "집합 $A=\\{x\\mid @\\le 0,\\ x\\text{는 정수}\\}$의 모든 원소의 합을 구하시오.",
    "집합 $A=\\{x\\mid @\\ge 0,\\ x\\text{는 정수}\\}$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "정수인 두 근 p<q 는 구간의 길이 3 ~ 8, 분수인 근 u/2 는 u 가 홀수",
    when: "두 근의 합과 곱이 0 이 아니다(합이 0 이면 원소의 합이 0 이라 끝의 판단이 답을 안 가른다). 음수인 원소가 하나 이상이다(자연수만 센 합이 다르다).",
    branch: "끝을 포함(≤) / 끝을 뺌(<) / 한 근이 분수 / 최고차항이 음수",
    load: "원소 아홉 개 이하",
    each: () => {
      const out: A[] = [];
      for (const [p, q] of [
        [-1, 2],
        [-1, 3],
        [-2, 3],
        [-1, 5],
        [-2, 5],
        [1, 9],
        [-3, 4],
        [2, 7],
        [-3, 2],
        [-4, 3],
        [-2, 4],
        [-3, 5],
        [-4, 2],
      ])
        for (const form of [0, 1, 3])
          if (p + q !== 0 && p * q !== 0) out.push([form, p, q, 0]);
      // u=1 이면 분수인 끝 1/2 아래의 정수가 0 이라, 그 정수를 넣는 오해의 합이 정답과 같다 — 쓰지 않는다.
      for (const [u, q] of [
        [-1, 3],
        [3, 7],
        [-5, 2],
        [3, 5],
        [-3, 4],
        [5, 6],
        [-5, 4],
        [-3, 2],
        [-7, 5],
      ])
        out.push([2, 0, q, u]);
      return out;
    },
    test: (...a) => {
      const xs = rosterA3(...a);
      return (
        (xs.length < 3 && "원소가 셋보다 적음") ||
        (xs.length > 9 && "원소가 많음") ||
        (sum(xs) === 0 && "합이 0") ||
        // 정수와 자연수를 가르는 판단이 답에 드러나게 — 자연수만 센 합이 정답과 같으면 쓰지 않는다(검토 79 · 82).
        (sum(xs.filter((x) => x > 0)) === sum(xs) && "자연수만 세어도 같음")
      );
    },
    count: 10,
    // 평행이동은 같은 문항 — 구간의 길이와 끝의 꼴이 열쇠
    twin: (form, p, q, u) =>
      form === 2 ? `2,${2 * q - u}` : `${form},${q - p}`,
    same: (...a) => [`roster:${rosterA3(...a).join(",")}`],
  },
  make(form, p, q, u) {
    const xs = rosterA3(form, p, q, u);
    const total = sum(xs);
    const P = polyTex(coefsA3(form, p, q, u));
    const solve =
      form === 2
        ? `$${P}=(${polyTex([2, -u])})${fac(q)}$이므로 $(${polyTex([2, -u])})${fac(q)}\\le 0$에서 $${ratTex(u, 2)}\\le x\\le ${q}$이다.`
        : form === 3
          ? `양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $${polyTex([1, -(p + q), p * q])}\\le 0$이고, $${fac(p)}${fac(q)}\\le 0$에서 $${p}\\le x\\le ${q}$이다.`
          : `$${P}=${fac(p)}${fac(q)}$이므로 $${fac(p)}${fac(q)}${SIGN[form]} 0$에서 $${p}${SIGN[form]} x${SIGN[form]} ${q}$이다.`;
    const ends =
      form === 1
        ? `두 끝 $${p}$, $${q}$는 포함하지 않으므로 이 범위의 정수는 $${xs.join(", ")}$이다.`
        : form === 2
          ? `$${ratTex(u, 2)}$는 정수가 아니므로 이 범위의 정수는 $${xs.join(", ")}$이다.`
          : `두 끝을 포함하므로 이 범위의 정수는 $${xs.join(", ")}$이다.`;
    return {
      branch: ["끝을 포함(≤)", "끝을 뺌(<)", "한 근이 분수", "최고차항이 음수"][
        form
      ],
      form,
      slots: [P],
      answer: `$${total}$`,
      steps: [
        solve,
        ends,
        `따라서 $A=\\{${xs.join(", ")}\\}$이고, 모든 원소의 합은 $${sumTex(xs)}=${total}$이다.`,
      ],
    };
  },
  check([P], form) {
    const f = E(P);
    const [c, b, a] = [0, 1, 2].map((k) => int(coef(f, "x", k)));
    need(a !== 0 && degree(f) === 2);
    const d = b * b - 4 * a * c;
    const r = Math.round(Math.sqrt(d));
    need(d > 0 && r * r === d, "두 근이 유리수가 아니다");
    const [x1, x2] = [(-b - r) / (2 * a), (-b + r) / (2 * a)].sort(
      (s, t) => s - t,
    );
    // 부등식을 정수마다 직접 따진다.
    const ok = (x: number) => {
      const v = a * x * x + b * x + c;
      return form === 1 ? v < 0 : form === 3 ? v >= 0 : v <= 0;
    };
    const xs = span(Math.floor(x1) - 1, Math.ceil(x2) + 1).filter(ok);
    need(xs.length >= 3 && xs.length < 20);
    const total = sum(xs);
    return res(total, [...xs, total]);
  },
});
