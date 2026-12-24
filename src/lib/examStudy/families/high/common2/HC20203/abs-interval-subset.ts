/**
 * HC20203 M4 — A={x ∣ |mx−a| ≤ k (또는 < k)}, B={x ∣ x²+bx+c < 0 (또는 ≤ 0)} 일 때 A⊂B 인 정수 a 의 개수(심화중
 * 단답형 · 묶음 I). 절댓값 부등식을 계수 m 으로 나누어 구간으로 바꾸고, 이차부등식을 구간으로 바꾼 뒤, 두 구간의
 * 끝이 같을 수 있는지를 등호로 가린다 — 판단 셋이 이어진다.
 *
 * A3 · H1 과 가른다: 거기서는 A 가 이차부등식이고 끝이 a 와 상수다. 여기서는 A 의 끝이 (a±k)/m 이라 a 의 범위가
 * B 의 끝의 m 배에서 k 만큼 들어온 곳이 된다.
 * 같은 문항: m · k · B 의 길이 · 두 등호가 같은 것(B 를 옮긴 것은 x 와 a 를 함께 옮긴 것이라 같다).
 */
import { E, int, res } from "../../check";
import { spec } from "../../spec";
import { ABS_INEQ, QUAD_INEQ } from "./pre";
import { signed, span } from "./sets";

/** [m, k, α, β, A 가 닫힘(1)/열림(0), B 가 닫힘(1)/열림(0)] */
type A = [number, number, number, number, number, number];
/** A 의 끝이 B 에 없어야 하는가 — A 가 닫혀 있고 B 가 열려 있을 때만 */
const strict = (ca: number, cb: number) => ca === 1 && cb === 0;
export function partsM4(m: number, k: number, al: number, be: number, ca: number, cb: number) {
  const lo = m * al + k;
  const hi = m * be - k;
  const s = strict(ca, cb);
  const ok = span(lo - 2, hi + 2).filter((a) => (s ? a > lo && a < hi : a >= lo && a <= hi));
  return { lo, hi, s, ok };
}
/** m 으로 나누지 않은 풀이: |mx−a| ≤ k 를 a−k ≤ x ≤ a+k 로 읽어 α+k < a < β−k (등호는 같게) */
function noDivM4(_m: number, k: number, al: number, be: number, ca: number, cb: number) {
  const s = strict(ca, cb);
  return span(al + k - 2, be - k + 2).filter((a) => (s ? a > al + k && a < be - k : a >= al + k && a <= be - k)).length;
}
const REL_A =["<", "\\le "];
const REL_B = ["<", "\\le "];
const BRANCH = ["A 열림 · B 열림", "A 열림 · B 닫힘", "A 닫힘 · B 열림", "A 닫힘 · B 닫힘"];

export const absIntervalSubset = spec<A>({
  key: "abs-interval-subset",
  format: "단답형",
  difficulty: "심화중",
  title: "절댓값 부등식의 해집합이 이차부등식의 해집합에 포함될 조건",
  ability: "reasoning",
  plan: "|mx−a| ≤ k 를 (a−k)/m ≤ x ≤ (a+k)/m 로, 이차부등식을 두 근 사이로 바꾸고, 두 끝의 등호를 가려 a 의 범위를 구한다.",
  why: "절댓값을 계수로 나누어 구간으로 바꾸는 판단, 이차부등식의 해, 끝이 같아도 되는지의 등호 판단이 이어진다.",
  concepts: [1, 5, 8],
  pre: [ABS_INEQ, QUAD_INEQ],
  bundle: "I",
  signed: true,
  prompt: [0, 1].flatMap((ca) =>
    [0, 1].map(
      (cb) =>
        `두 집합 $A=\\{x\\mid |@x-a|${REL_A[ca]}@\\}$, $B=\\{x\\mid x^2+@x+@${REL_B[cb]}0\\}$에 대하여 $A\\subset B$가 되도록 하는 정수 $a$의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain: "m 은 2 · 3, k 는 1 ~ 5, α<β 는 −5 ~ 6",
    when: "개수가 2 ~ 12. m 으로 나누지 않은 풀이 · 등호를 거꾸로 본 풀이가 다른 개수. B 의 끝이 0 이 아니다.",
    branch: "A 열림 · B 열림 / A 열림 · B 닫힘 / A 닫힘 · B 열림 / A 닫힘 · B 닫힘",
    load: "정수 a 스무 개 남짓",
    each: () => {
      const out: A[] = [];
      for (const m of [2, 3])
        for (let k = 1; k <= 5; k += 1)
          for (let al = -5; al <= 6; al += 1)
            for (let be = al + 1; be <= 6; be += 1)
              for (const ca of [0, 1]) for (const cb of [0, 1]) out.push([m, k, al, be, ca, cb]);
      return out;
    },
    test: (m, k, al, be, ca, cb) => {
      if (al === 0 || be === 0 || al + be === 0) return "B 의 계수가 0";
      if (k % m === 0) return "k 가 m 의 배수";
      const p = partsM4(m, k, al, be, ca, cb);
      const n = p.ok.length;
      if (n < 2 || n > 12) return "개수";
      // m 으로 나누지 않은 풀이: al+k < a < be−k (등호는 같게)
      if (noDivM4(m, k, al, be, ca, cb) === n) return "m 으로 나누지 않아도 같음";
      return false;
    },
    count: 10,
    // A 가 열린 구간(ca=0)이면 A 의 끝이 A 에 들지 않아 B 의 부등호가 < 이든 ≤ 이든 판단 · 답이 같다 — 같은 문항
    // x 를 t, a 를 mt 만큼 옮기면 B 의 두 끝이 함께 t 만큼 옮겨진다 — 열쇠는 B 의 길이와 두 등호(재검토 2)
    twin: (m, k, al, be, ca, cb) => `${m}:${k}:${be - al}:${ca}:${ca ? cb : "*"}`,
    same: (m, k, al, be, ca, cb) => [`I:abs:${m}:${k}:${be - al}:${ca}:${ca ? cb : "*"}`],
    // 바탕 판단(A 의 끝이 B 에 든다)에서 계수 m 으로 나누는 판단을 뺀 수
    drop: (m, k, al, be, ca, cb) => noDivM4(m, k, al, be, ca, cb),
  },
  make(m, k, al, be, ca, cb) {
    const p = partsM4(m, k, al, be, ca, cb);
    const ra = REL_A[ca];
    const rb = REL_B[cb];
    const rel = p.s ? "<" : "\\le ";
    return {
      branch: BRANCH[ca * 2 + cb],
      form: ca * 2 + cb,
      slots: [m, k, -(al + be), al * be],
      answer: `$${p.ok.length}$`,
      steps: [
        `$|${m}x-a|${ra}${k}$에서 $-${k}${ra}${m}x-a${ra}${k}$이므로 $A=\\{x\\mid \\frac{a-${k}}{${m}}${ra}x${ra}\\frac{a+${k}}{${m}}\\}$이다.`,
        `$x^2${signed(-(al + be))}x${signed(al * be)}${rb}0$에서 $(x${signed(-al)})(x${signed(-be)})${rb}0$이므로 $B=\\{x\\mid ${al}${rb}x${rb}${be}\\}$이다.`,
        p.s
          ? `$A$의 두 끝은 $A$에 들고 $B$의 두 끝은 $B$에 들지 않으므로, $A\\subset B$이려면 $${al}<\\frac{a-${k}}{${m}}$이고 $\\frac{a+${k}}{${m}}<${be}$이어야 한다.`
          : `$A$의 끝과 $B$의 끝이 같아도 ${ca ? "그 점이 $B$에 들므로" : "그 점은 $A$에 들지 않으므로"} $A\\subset B$이다. 따라서 $${al}\\le\\frac{a-${k}}{${m}}$이고 $\\frac{a+${k}}{${m}}\\le ${be}$이어야 한다.`,
        `정리하면 $${p.lo}${rel}a${rel}${p.hi}$이다.`,
        `따라서 정수 $a$는 $${p.ok.join(", ")}$의 $${p.ok.length}$개이다.`,
      ],
    };
  },
  check(slots, form) {
    const [m, k, b, c] = slots.map(int);
    const ca = form >= 2 ? 1 : 0;
    const cb = form % 2;
    const s = ca === 1 && cb === 0;
    // A 의 두 끝 t/m 에서 f(t/m)·m² = t² + bmt + cm² 의 부호를 본다 — B 는 볼록한 이차식의 아래쪽이라 두 끝이 B 의
    // 닫힘(또는 열린 B 안)에 들면 A 전체가 든다
    const g = (t: number) => t * t + b * m * t + c * m * m;
    const fit = (a: number) => {
      const e1 = g(a - k);
      const e2 = g(a + k);
      return s ? e1 < 0 && e2 < 0 : e1 <= 0 && e2 <= 0;
    };
    const ok = span(-80, 80).filter(fit);
    const disc = b * b - 4 * c;
    const r = Math.round(Math.sqrt(Math.max(disc, 0)));
    const roots = r * r === disc ? [(-b - r) / 2, (-b + r) / 2] : [E(`\\sqrt{${disc}}`)];
    return res(ok.length, roots, ok.length ? [ok[0], ok[ok.length - 1]] : [0], [ok.length]);
  },
});
