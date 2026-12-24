/**
 * HC20205 A6 — A={x | x²+bx+c ≤ 0}=[α, β], B={x | |x−a| ≤ L}(또는 < L) 에서 A−B≠A 가 되는 정수 a 의 개수(응용 단답형 ·
 * 묶음 ID). A−B=A 는 A∩B=∅(서로소)와 같으므로 A−B≠A 는 A∩B≠∅ — α−L ≤ a ≤ β+L(열린 B 이면 등호가 빠진다).
 *
 * 같은 문항: 부등호 · β−α · L 이 같은 것(옮김). 흔한 잘못: A−B=A 를 A⊂B 로 바꿈 · 끝의 등호 — 모두 유한하고 정답과 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { ABS_INEQ, QUAD_INEQ } from "./pre";
import { signed } from "./sets";

/** [부등호(0 ≤ · 1 <), α, β, L] */
type A = [number, number, number, number];
const REL = ["\\le", "<"];
const EPS = 1e-9;
/** 발문의 세 수 [b, c, L] 과 부등호에서 정의대로 센 정수 a 의 개수(A∩B≠∅ 인 a) */
export function countA6(form: number, b: number, c: number, L: number) {
  const D = b * b - 4 * c;
  if (D < 0 || L <= 0) return 0;
  const [lo, hi] = [(-b - Math.sqrt(D)) / 2, (-b + Math.sqrt(D)) / 2];
  let n = 0;
  for (let a = Math.floor(lo - L) - 2; a <= Math.ceil(hi + L) + 2; a += 1) {
    const meet = form
      ? a - L < hi - EPS && a + L > lo + EPS
      : a - L <= hi + EPS && a + L >= lo - EPS;
    if (meet) n += 1;
  }
  return n;
}
export function partsA6(form: number, al: number, be: number, L: number) {
  const [b, c] = [-(al + be), al * be];
  const value = countA6(form, b, c, L);
  // A−B=A 를 A⊂B 로 바꿈: a−L ≤ α 이고 a+L ≥ β(열린 B 이면 등호 없음)
  let sub = 0;
  for (let a = be - L - 2; a <= al + L + 2; a += 1)
    if (form ? a - L < al && a + L > be : a - L <= al && a + L >= be) sub += 1;
  // 끝의 등호를 거꾸로: 닫힌 B 를 열린 것처럼(−2) · 열린 B 를 닫힌 것처럼(+2)
  const edge = value + (form ? 2 : -2);
  return { b, c, value, sub, edge };
}

export const differenceEqualsAInterval = spec<A>({
  key: "difference-equals-a-interval",
  format: "단답형",
  difficulty: "응용",
  title: "차집합이 자기 자신이 아닐 조건과 구간의 끝",
  ability: "reasoning",
  plan: "A−B=A 를 A∩B=∅ 로 바꾸고, 그 부정인 A∩B≠∅ 가 되는 a 의 범위를 두 구간의 끝을 견주어 구한다.",
  why: "A−B=A 는 A 의 원소가 B 에 하나도 없다는 뜻이다 — A⊂B 가 아니라 서로소이고, 끝이 닿는지는 등호로 가린다.",
  concepts: [3, 7, 9],
  pre: [QUAD_INEQ, ABS_INEQ],
  bundle: "ID",
  signed: true,
  prompt: REL.map(
    (r) =>
      `두 집합 $A=\\{x\\mid x^2+@x+@\\le 0\\}$, $B=\\{x\\mid |x-a|${r} @\\}$에 대하여 $A-B\\ne A$가 되도록 하는 정수 $a$의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain: "두 근 α < β 는 −4 ~ 8 의 0 이 아닌 정수, L 은 1 ~ 5",
    when: "b, c 가 0 이 아님 · 흔한 잘못이 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "≤ / <",
    load: "a 의 개수 스물 이하",
    each: () => {
      const out: A[] = [];
      for (const s of [0, 1])
        for (let al = -4; al <= 8; al += 1)
          for (let be = al + 1; be <= 8; be += 1)
            for (let L = 1; L <= 5; L += 1) out.push([s, al, be, L]);
      const key = ([s, a, b, l]: A) =>
        (s * 3 + a * 7 + b * 5 + l * 11 + 50) % 19;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (s, al, be, L) => {
      if (!al || !be || al + be === 0) return "계수가 0";
      const t = partsA6(s, al, be, L);
      if (t.value > 20 || t.value < 3) return "개수";
      if (t.sub === t.value || t.edge === t.value) return "잘못해도 같음";
      // fix205a 7: B 의 폭을 보지 않고 a∈A 인 정수만 세어도 같으면(열린 B 의 반지름 1) 거른다.
      if (be - al + 1 === t.value) return "B 의 폭을 안 보아도 같음";
      const up = (v: number) => (v < 0 ? v - 1 : v + 1);
      const three = [t.b, t.c, L];
      if (
        three.some(
          (_, i) =>
            countA6(
              s,
              ...(three.map((x, j) => (i === j ? up(x) : x)) as [
                number,
                number,
                number,
              ]),
            ) === t.value,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (s, al, be, L) => `${s}:${be - al}:${L}`,
    same: (s, al, be, L) => [`A6:${s}:${be - al}:${L}`],
    // 묶음 ID 의 바탕(구간 견주기)만 하고 A−B=A 를 A⊂B 로 바꾼 답
    drop: (s, al, be, L) => partsA6(s, al, be, L).sub,
  },
  make(s, al, be, L) {
    const t = partsA6(s, al, be, L);
    const r = REL[s];
    const [lo, hi] = [al - L, be + L];
    return {
      branch: s ? "<" : "≤",
      form: s,
      slots: [t.b, t.c, L],
      answer: `$${t.value}$`,
      steps: [
        `$x^2${signed(t.b)}x${signed(t.c)}\\le 0$에서 $(x${signed(-al)})(x${signed(-be)})\\le 0$이므로 $A=\\{x\\mid ${al}\\le x\\le ${be}\\}$이다. $|x-a|${r} ${L}$에서 $a-${L}${r} x${r} a+${L}$이다.`,
        "$A-B=A$이면 $A$의 원소가 하나도 $B$에 속하지 않으므로 $A\\cap B=\\varnothing$이고, 거꾸로 $A\\cap B=\\varnothing$이면 $A-B=A$이다. 따라서 $A-B\\ne A$인 것은 $A$와 $B$가 만나는 것, 곧 $A\\cap B\\ne\\varnothing$인 것과 같다.",
        s
          ? `$A\\cap B\\ne\\varnothing$이려면 $a-${L}<${be}$이고 $a+${L}>${al}$이어야 한다. $B$의 끝은 $B$에 속하지 않으므로 끝이 $A$의 끝과 같으면 만나지 않는다.`
          : `$A\\cap B\\ne\\varnothing$이려면 $a-${L}\\le ${be}$이고 $a+${L}\\ge ${al}$이어야 한다. 끝이 같아도 그 수가 두 집합에 함께 속하므로 만난다.`,
        s ? `곧 $${lo}<a<${hi}$이다.` : `곧 $${lo}\\le a\\le ${hi}$이다.`,
        `따라서 정수 $a$의 개수는 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [b, c, L] = slots.map(int);
    need(L >= 1 && L <= 50);
    return res(countA6(form, b, c, L));
  },
});
