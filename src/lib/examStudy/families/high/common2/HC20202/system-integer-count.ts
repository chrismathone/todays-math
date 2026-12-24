/**
 * HC20202 T2 — A = {x ∣ x² − (α+β)x + αβ ≤ 0, (x − m)(x − a) < 0, x 는 정수} 의 원소가 c 개가 되도록 하는 정수 a(|a| ≤ N)의
 * 개수(심화상 단답형 · 공통수학1 HC10230 «연립이차부등식의 정수인 해» 통합).
 *
 * 첫 부등식은 α ≤ x ≤ β, 둘째는 m 과 a 사이(a = m 이면 공집합). α < m < β 이므로 a > m 이면 A = {m+1, …, min(a−1, β)},
 * a < m 이면 A = {max(a+1, α), …, m−1}. 한쪽 끝에 닿으면(c = β − m 또는 c = m − α) 그 너머의 a 가 모두 같은 개수를 준다 —
 * 그 쪽은 a 의 범위 |a| ≤ N 까지 세야 한다. 고른 조건마다 한쪽 이상이 끝에 닿는다(N 이 답을 정한다).
 */
import { parse } from "../../../reasoning/high/equivalence";
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { SYSTEM_QUAD } from "./pre";

/** [α, β, m, c, N] */
type A = [number, number, number, number, number];
function quad(s: number, p: number) {
  const b =
    s === 0
      ? ""
      : s === 1
        ? "-x"
        : s === -1
          ? "+x"
          : s > 0
            ? `-${s}x`
            : `+${-s}x`;
  const c = p === 0 ? "" : p > 0 ? `+${p}` : `${p}`;
  return `x^2${b}${c}`;
}
const param = (m: number) => (m === 1 ? "x^2-(a+1)x+a" : `x^2-(a+${m})x+${m}a`);
export function partsT2(
  al: number,
  be: number,
  m: number,
  c: number,
  N: number,
) {
  const L = m - al;
  const R = be - m;
  // 오른쪽(a > m): n = min(a − 1 − m, R)
  const right: number[] = [];
  const left: number[] = [];
  for (let a = -N; a <= N; a += 1) {
    if (a > m && Math.min(a - 1 - m, R) === c) right.push(a);
    if (a < m && Math.min(m - 1 - a, L) === c) left.push(a);
  }
  return {
    L,
    R,
    right,
    left,
    answer: right.length + left.length,
    capR: c === R,
    capL: c === L,
  };
}

export const systemIntegerCount = spec<A>({
  key: "system-integer-count",
  format: "단답형",
  difficulty: "심화상",
  title:
    "연립이차부등식의 정수인 해의 집합의 원소의 개수가 주어질 때 매개변수의 개수",
  ability: "problem_solving",
  plan: "두 부등식의 해를 수직선에 놓고, a 가 m 보다 큰 경우와 작은 경우로 나누어 정수인 해의 개수를 a 의 식으로 쓴다.",
  why: "a 와 m 의 대소로 경우를 나누고, 각 경우 해의 끝이 a 로 정해지는지 고정된 끝으로 정해지는지 다시 나누어야 한다.",
  concepts: [1, 3],
  pre: [SYSTEM_QUAD],
  prompt:
    "$|a|\\le @$인 정수 $a$에 대하여 두 부등식 $@\\le 0$, $@<0$을 모두 만족시키는 정수 $x$의 집합을 $A$라 하자. $n(A)=@$이 되도록 하는 $a$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "α −2 ~ 2, β − α 4 ~ 7, α < m < β, c 1 ~ 3, N β + 2 ~ β + 6",
    when: "한쪽 이상이 끝에 닿아 N 이 답을 정한다.",
    branch: "두 쪽이 다 끝에 닿음 / 한쪽만",
    load: "경우 넷",
    each: () => {
      const out: A[] = [];
      for (let al = -2; al <= 2; al += 1)
        for (let w = 4; w <= 7; w += 1)
          for (let m = Math.max(al + 1, 1); m < al + w; m += 1)
            for (let c = 1; c <= 3; c += 1)
              out.push([al, al + w, m, c, al + w + 2 + ((al + w + m + c) % 5)]);
      return out;
    },
    test: (al, be, m, c, N) => {
      const t = partsT2(al, be, m, c, N);
      return (
        (!t.capR && !t.capL && "끝에 닿지 않음") ||
        (t.answer < 3 && "개수가 적음") ||
        (t.left.length === 0 || t.right.length === 0 ? "한쪽만 답" : false) ||
        ([N, c, m, Math.abs(al + be), Math.abs(al * be)].includes(t.answer) &&
          "답이 발문에 있음") ||
        (al * be === 0 && "상수항 0")
      );
    },
    count: 10,
    twin: (al, be, m, c, N) => `${m - al},${be - m},${c},${N - be}`,
  },
  make(al, be, m, c, N) {
    const t = partsT2(al, be, m, c, N);
    const fixed = quad(al + be, al * be);
    const side = (xs: number[], capped: boolean, isRight: boolean) => {
      if (xs.length === 1) return `$a=${xs[0]}$의 $1$개`;
      return capped
        ? isRight
          ? `$${xs[0]}\\le a\\le ${N}$의 $${xs.length}$개`
          : `$${-N}\\le a\\le ${xs[xs.length - 1]}$의 $${xs.length}$개`
        : `$${xs.length}$개`;
    };
    return {
      branch: t.capR && t.capL ? "두 쪽이 다 끝에 닿음" : "한쪽만 끝에 닿음",
      slots: [N, fixed, param(m), c],
      answer: `$${t.answer}$`,
      steps: [
        `$${fixed}\\le 0$에서 $${al}\\le x\\le ${be}$이고, $${param(m)}<0$은 $(x-${m})(x-a)<0$이다. $a=${m}$이면 $A$는 공집합이다.`,
        `$a>${m}$이면 $${m}<x<a$이므로 $A$의 원소는 $${m + 1}$부터 $${be}$와 $a-1$ 가운데 작은 수까지이고, $n(A)=${c}$인 경우는 ${
          t.capR ? `$a-1\\ge ${be}$일 때 곧 ` : ""
        }${side(t.right, t.capR, true)}이다.`,
        `$a<${m}$이면 $a<x<${m}$이므로 $A$의 원소는 $${al}$와 $a+1$ 가운데 큰 수부터 $${m - 1}$까지이고, $n(A)=${c}$인 경우는 ${
          t.capL ? `$a+1\\le ${al}$일 때 곧 ` : ""
        }${side(t.left, t.capL, false)}이다.`,
        `따라서 구하는 개수는 $${t.right.length}+${t.left.length}=${t.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    const N = int(slots[0]!);
    const f = /^x\^2(?:([+-]\d*)x)?([+-]\d+)?$/.exec(String(slots[1]));
    need(f !== null, "첫 식을 읽을 수 없다");
    const coef = (s: string | undefined) =>
      s === undefined ? 0 : s === "+" ? 1 : s === "-" ? -1 : Number(s);
    const b1 = coef(f![1]);
    const c1 = coef(f![2]);
    const g = /^x\^2-\(a\+(\d+)\)x\+(\d*)a$/.exec(String(slots[2]));
    need(g !== null, "둘째 식을 읽을 수 없다");
    const m = Number(g![1]);
    const k = g![2] === "" ? 1 : Number(g![2]);
    const c = int(slots[3]!);
    // 이 검사는 a 마다 정수 x 를 하나씩 대어 두 부등식을 함께 만족시키는 수를 센다
    let n = 0;
    let left = 0;
    let right = 0;
    for (let a = -N; a <= N; a += 1) {
      let cnt = 0;
      for (let x = -60; x <= 60; x += 1)
        if (x * x + b1 * x + c1 <= 0 && x * x - (a + m) * x + k * a < 0)
          cnt += 1;
      if (cnt === c) {
        n += 1;
        if (a > m) right += 1;
        else left += 1;
      }
    }
    // 정수인 해만 보면 상수를 조금 바꾸어도 개수가 같을 수 있다 — 두 식과 n(A) 의 값이 해설에 그대로 있어야 한다
    return res(n, [
      parse(String(slots[1])),
      parse(String(slots[2])),
      eq("n(A)", c),
      right,
      left,
    ]);
  },
});
