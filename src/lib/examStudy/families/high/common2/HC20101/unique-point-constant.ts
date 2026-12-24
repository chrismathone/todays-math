/**
 * 1-36 ★ 두 거리 조건을 만족하는 점이 하나뿐일 상수 (심화상 · 단답형 · 그림 없음). 설계 §1 #36.
 *
 * 판단 셋: ① PA²=r², PB²=k² 를 빼서 이차항을 지운 일차식(밑변이 축에 나란해 x(또는 y)가 k² 의 식으로 정해진다)을 얻는다.
 * ② 그 값을 한 식에 넣으면 (남은 좌표 − c)² = r² − (…)² 이고, 점이 하나뿐이려면 이 값이 0 이어야 한다 — 이차방정식의 중근
 * (판별식 0)과 같은 판단 → 두 경우 ±r. ③ k 가 양수이므로 k²=0 인 경우를 버린다.
 * 묻는 것은 모든 양수 k 의 곱이다(합은 2·max(AB, r) 로 한 경우를 빠뜨려도 드러나지 않는 수가 있다).
 * 갈래: r < AB / r > AB. r = AB 는 걷었다(재검토 6 — 한 경우가 k=0 이라 버려져 다른 한 경우만 풀어도 정답).
 * 원 · 두 원의 위치 관계(뒤 차시)를 쓰지 않는다.
 *
 * 같은 수: 평행이동 · 90° 회전 · 대칭 · 배수는 쌍둥이 → 열쇠는 약분한 (AB, r).
 */
import { int, need, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { P, gcd, pick } from "./kit";

const KEY = "unique-point-constant";
/** A(a, c) · B 는 A 에서 축을 따라 d 만큼(form 0: x 방향, 1: y 방향) · r = PA */
type Args = [form: number, a: number, c: number, d: number, r: number];
/** PA 와 AB 가 같은 갈래는 걷었다(재검토 6 — 한 경우만 풀어도 정답) */
const BRANCH = ["PA 가 AB 보다 짧다", "PA 가 AB 보다 길다"];

function partsOf(...x: Args) {
  const [, , , d, r] = x;
  const m = r * r + d * d;
  const k2 = [m - 2 * d * r, m + 2 * d * r]; // (d−r)², (d+r)²
  const ks = k2.filter((v) => v > 0).map((v) => Math.sqrt(v));
  const product = ks.reduce((s, v) => s * v, 1);
  return { m, k2, ks, product };
}
const branchOf = (...x: Args) => (x[4] < x[3] ? 0 : x[4] > x[3] ? 1 : 2);
/** 같은 수(재검토 5): 평행이동 · 뒤집기 · x↔y 에 배수까지 지운 AB : PA */
const keyOf = (...x: Args) => {
  const g = gcd(x[3], x[4]) || 1;
  return `uk:${x[3] / g}:${x[4] / g}`;
};

export const uniquePointConstant = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화상",
  title: "두 거리 조건을 만족하는 점이 하나뿐일 상수",
  ability: "reasoning",
  plan: "PA²=r², PB²=k² 를 빼서 한 좌표를 k² 의 식으로 나타내고, 다른 식에 넣어 남은 좌표의 제곱이 0 이 되는 조건(값이 하나뿐일 조건)으로 k² 의 두 값을 구한 뒤 양수 k 만 남긴다.",
  why: "두 이차식을 빼서 일차식을 얻는 판단, 점이 하나뿐일 조건을 «남은 좌표의 값이 하나 — 중근»으로 옮기는 판단, 양수 조건으로 한 값을 버리는 판단이 이어진다.",
  concepts: [2],
  pre: ["HC10219", "HC10208"],
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 $\\overline{${P("PA")}}=@$, $\\overline{${P("PB")}}=k$를 만족하는 점 $${P("P")}$가 오직 하나뿐이도록 하는 모든 양수 $k$의 값의 곱을 구하시오.`,
  args: [],
  more: {
    domain: "A 의 좌표는 -5 ~ 5 의 정수, AB 는 2 ~ 7, PA 는 1 ~ 7",
    when: "밑변 AB 가 축에 나란하다. 세 갈래(PA 가 AB 보다 짧음 · 긺 · 같음)를 고루.",
    branch: BRANCH.join(" / "),
    load: "k 의 값은 정수 14 이하",
    each: () => {
      const out: Args[] = [];
      for (const form of [0, 1])
        for (let a = -5; a <= 5; a++)
          for (let c = -5; c <= 5; c++) for (let d = 2; d <= 7; d++) for (let r = 1; r <= 7; r++) out.push([form, a, c, d, r]);
      return pick(out, KEY, 9000);
    },
    test: (...x) => {
      const [, a, c, d, r] = x;
      return (
        // 재검토 6: AB=PA 이면 k=0 이 버려져 한 경우만 풀어도 정답이다(발문은 «모든 양수 k 의 곱»)
        (d === r && "PA 와 AB 가 같아 한 경우만 남는다") ||
        ((a === 0 || c === 0 || a + d === 0) && "식에 0 의 제곱이나 0 에서 뺌이 나온다") ||
        (Math.abs(a + d) > 7 && "B 가 멀다") ||
        false
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 판단 ③ 을 빼면(k=0 을 버리지 않음) 곱이 0, 판단 ② 의 한 경우를 빠뜨리면 d+r
    drop: (...x) => `$${x[3] + x[4]}$`,
    audit: (...x) => {
      // 다른 길: k 를 1 ~ 20 의 정수로 넣어 격자 위가 아닌 실수 점의 개수를 판별식으로 센다
      const [, , , d, r] = x;
      const hits: number[] = [];
      for (let k = 1; k <= 20; k++) {
        const u = (r * r - k * k + d * d) / (2 * d); // A 에서 축을 따라 잰 P 의 좌표
        const rest = r * r - u * u; // 남은 좌표의 제곱
        if (rest === 0) hits.push(k);
      }
      const s = partsOf(...x);
      const prod = hits.reduce((p, v) => p * v, 1);
      if (prod !== s.product || hits.length !== s.ks.length) return "다른 길로 센 k 가 다르다";
      // 흔한 오류: 한 경우만(d+r) · k=0 을 버리지 않음(0) — 정답과 달라야 한다
      if (d + r === s.product && s.ks.length > 1) return "한 경우만 쓴 곱이 정답과 같다";
      return false;
    },
  },
  make(...x) {
    const [form, a, c, d, r] = x;
    const s = partsOf(...x);
    const [u, v] = form === 0 ? ["x", "y"] : ["y", "x"];
    const b = a + d;
    const A = form === 0 ? [a, c] : [c, a];
    const B = form === 0 ? [b, c] : [c, b];
    const sq = (t: string, p: number) => `(${t}${sgn(-p)})^2`;
    // 축을 따르는 좌표 u 와 남은 좌표 v
    const eqA = form === 0 ? `${sq("x", a)}+${sq("y", c)}=${r * r}` : `${sq("x", c)}+${sq("y", a)}=${r * r}`;
    const eqB = form === 0 ? `${sq("x", b)}+${sq("y", c)}=k^2` : `${sq("x", c)}+${sq("y", b)}=k^2`;
    const frac = `\\dfrac{${s.m}-k^2}{${2 * d}}`;
    const [k2a, k2b] = s.k2 as [number, number];
    const kept = s.ks.map((k) => `k=${k}`).join("$ 또는 $");
    const steps = [
      `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $\\overline{${P("PA")}}^2=${r * r}$, $\\overline{${P("PB")}}^2=k^2$이므로 $${eqA}$, $${eqB}$이다.`,
      `두 식을 빼면 $${sq(u, a)}-${sq(u, b)}=${r * r}-k^2$이고, 좌변을 정리하면 $${2 * d}(${u}${sgn(-a)})-${d * d}=${r * r}-k^2$이므로 $${u}${sgn(-a)}=${frac}$이다.`,
      `이것을 첫 식에 넣으면 $${sq(v, c)}=${r * r}-\\left(${frac}\\right)^2$이다. 점 $${P("P")}$가 오직 하나뿐이려면 $${v}$의 값이 하나뿐이어야 하므로 $${sq(v, c)}=0$, 곧 $\\left(${frac}\\right)^2=${r * r}$이다.`,
      `따라서 $${frac}=${r}$ 또는 $${frac}=-${r}$이고, $k^2=${k2a}$ 또는 $k^2=${k2b}$이다.`,
      k2a === 0
        ? `$k$는 양수이므로 $k^2=0$은 버리고 $k=${s.ks[0]}$이다. 따라서 모든 양수 $k$의 값의 곱은 $${s.product}$이다.`
        : `$k$는 양수이므로 $${kept}$이고, 모든 양수 $k$의 값의 곱은 $${s.ks[0]}\\times ${s.ks[1]}=${s.product}$이다.`,
    ];
    return {
      branch: BRANCH[branchOf(...x)]!,
      slots: [A[0]!, A[1]!, B[0]!, B[1]!, r],
      answer: `$${s.product}$`,
      steps,
    };
  },
  check(slots) {
    const [ax, ay, bx, by, r] = slots.map(int);
    need((ax === bx) !== (ay === by), "밑변이 축에 나란하지 않습니다.");
    const d = Math.abs(bx! - ax!) + Math.abs(by! - ay!);
    // 다른 길: k 를 차례로 넣어 남은 좌표의 제곱이 0 인 k 를 센다
    const ks: number[] = [];
    for (let k = 1; k <= 30; k++) {
      const u = (r! * r! - k * k + d * d) / (2 * d);
      if (r! * r! - u * u === 0) ks.push(k);
    }
    need(ks.length > 0, "그런 k 가 없습니다.");
    const k2 = [(d - r!) ** 2, (d + r!) ** 2];
    return res(
      ks.reduce((p, v) => p * v, 1),
      k2,
    );
  },
});
