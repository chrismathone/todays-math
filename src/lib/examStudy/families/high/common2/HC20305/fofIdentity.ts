/**
 * 심화중 · 단답형 — 이차함수 f(x)=x²+px+q 에 대하여 방정식 f(f(x))=x 의 서로 다른 모든 실근의 제곱의 합(설계 유형 14).
 * 결정적인 판단: ① f(x)=x 의 근은 f(f(x))=x 의 근이므로 f(f(x))−x 는 f(x)−x 로 나누어떨어진다 —
 * f(f(x))−x=(x²+(p−1)x+q)(x²+(p+1)x+q+p+1). ② 남은 이차식의 판별식(첫 식의 판별식보다 4 작다)으로 실근을 가리고,
 * 중근이면 그 근이 첫 식의 근과 같은지(공통근) 확인해 한 번만 센다.
 * 묶음 «f(f(x)) 의 실근»에 더하는 판단: f(x)=t 로 나누지 않고 f(x)−x 를 인수로 묶는다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): f(x)=x 의 근만 셈 · 남은 식에 실근이 없는데도 근과 계수의 관계로 더함 ·
 * 공통근을 두 번 셈 · 남은 식을 x²+(p+1)x+q+p−1 로 잘못 나눔 · 제곱의 합을 합의 제곱으로 셈.
 * 설계는 «개수»였으나 개수 · 합은 q 를 바꾸어도 같은 일이 많고, 곱은 실근이 없는 갈래에서 답이 q 라 발문에 보여 제곱의 합을 묻는다.
 * 검산은 f(f(x))−x 를 사차식으로 펼쳐 네 근을 뒤랑-케르너로 구하고, 실근만 겹침 없이 제곱해 더한다(인수분해를 쓰지 않는다).
 */
import {
  coef,
  E,
  int,
  n as num,
  need,
  put,
  plus,
  times,
  res,
} from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, steady, wrap } from "./kit";
import { quarticRoots } from "./fofSelf";

const DISCRIMINANT = "h1-02-08-c1";
type A = [p: number, q: number];

export function partsFI(...[p, q]: A) {
  const D1 = (p - 1) ** 2 - 4 * q;
  const D2 = D1 - 4;
  const second = q + p + 1;
  // 두 근의 제곱의 합 (α+β)²−2αβ
  const S1 = (p - 1) ** 2 - 2 * q;
  const S2 = (p + 1) ** 2 - 2 * second;
  const c = -(p + 1) / 2;
  // 남은 식이 두 실근이면 그 제곱의 합을 더하고, 중근이면 그 근은 첫 식의 근과 같아 더하지 않는다
  const value = D2 > 0 ? S1 + S2 : S1;
  return {
    D1,
    D2,
    second,
    S1,
    S2,
    value,
    errors: {
      // 남은 식에 실근이 있을 때만 «f(x)=x 의 근만»이, 없거나 중근일 때만 «모두 더함»이 틀린 답이다
      fixedOnly: D2 > 0 ? S1 : NaN,
      allVieta: D2 <= 0 ? S1 + S2 : NaN,
      commonTwice: D2 === 0 ? S1 + c * c : NaN,
      wrongFactor: D1 - 4 > 0 ? S1 + (p + 1) ** 2 - 2 * (q + p - 1) : NaN,
      squareOfSum: D2 > 0 ? (1 - p) ** 2 + (p + 1) ** 2 : (1 - p) ** 2,
    },
  };
}
const fOf = (p: number, q: number) => C([1, p, q]);
/** n/2 를 정수 또는 분수로 */
/** n/d 를 정수 또는 기약분수로 */
function frac(n: number, d: number) {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : Math.abs(a));
  const k = g(n, d) * Math.sign(d);
  const [a, b] = [n / k, d / k];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}
const half = (n: number) => frac(n, 2);
/** 두 근의 합 s · 곱 m 으로 (s)²−2m 을 펼쳐 쓴다 */
const sq = (s: number, m: number) =>
  `${wrap(s)}^2-2\\times${wrap(m)}=${s * s - 2 * m}`;

/** 인쇄된 f 로 f(f(x))−x 를 펼쳐 실근을 겹침 없이 제곱해 더한다 */
function solveSlots(slots: readonly string[]) {
  const f = E(slots[0]);
  need(int(coef(f, "x", 2)) === 1, "이차항");
  const g = plus(put(f, "x", f), times(E("x"), num(-1)));
  const cs = [4, 3, 2, 1, 0].map((d) => int(coef(g, "x", d)));
  const zs = quarticRoots(cs);
  const real = zs.filter((z) => Math.abs(z[1]) < 1e-4).map((z) => z[0]);
  const distinct: number[] = [];
  for (const x of real)
    if (!distinct.some((y) => Math.abs(y - x) < 1e-3)) distinct.push(x);
  need(distinct.length >= 1, "실근이 없다");
  const s = distinct.reduce((a, b) => a + b * b, 0);
  const r = Math.round(s);
  need(Math.abs(s - r) < 1e-3, "제곱의 합이 정수가 아님");
  return { v: r, n: distinct.length };
}

export const fofIdentity = spec<A>({
  key: "fof-equals-x-real-roots",
  format: "단답형",
  difficulty: "심화중",
  title: "f(f(x))=x 의 실근",
  ability: "reasoning",
  plan: "f(f(x))−x 가 f(x)−x 로 나누어떨어짐을 써서 두 이차식의 곱으로 나타내고, 식마다 판별식으로 실근을 가린 뒤 공통근을 한 번만 세어 제곱의 합을 구한다.",
  why: "f(x)=x 의 근은 f(f(x))=x 의 근이다 — 남은 이차식의 근은 판별식이 4 작아 없을 수 있고, 중근이면 첫 식의 근과 겹친다.",
  concepts: [4],
  pre: [DISCRIMINANT],
  bundle: "f(f(x)) 의 실근",
  prompt:
    "이차함수 $f(x)=@$에 대하여 방정식 $f(f(x))=x$의 서로 다른 모든 실근의 제곱의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "f(x)=x²+px+q 의 p 는 −6 ~ 6, q 는 −12 ~ 12 — f(x)=x 가 서로 다른 두 실근을 가진다",
    when: "f(x)=x 의 근만 센 값 · 남은 식까지 근과 계수의 관계로 더한 값 · 공통근을 두 번 센 값 · 잘못 나눈 값 · 합의 제곱이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    // fix305a 9: 갈래 둘에 많아야 절반씩 — f(x)=x 의 근만 구해도 맞는 문항(남은 식이 실근 없음 · 중근)과 판별식을 보지 않아도
    // 맞는 문항(남은 식이 두 실근)이 저마다 절반을 넘지 않는다
    branch: "남은 식이 두 실근 / 남은 식이 중근이거나 실근 없음",
    load: "답의 절댓값 200 이하",
    each: () => {
      const out: A[] = [];
      for (const [p, q] of grid(
        [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6],
        [
          -12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6,
          7, 8, 9, 10, 11, 12,
        ],
      ))
        out.push([p, q]);
      return spread(out, "h2-0305-fof-identity");
    },
    test: (p, q) => {
      const t = partsFI(p, q);
      if (t.D1 <= 0) return "f(x)=x 가 서로 다른 두 실근이 아님";
      if (Math.abs(t.value) > 200) return "답이 큼";
      if (t.value === 0) return "답이 0";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = [fOf(p, q).tex];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots).v !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (x) => String(solveSlots(x).v)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // f 마다 하나 — 그리고 고정점의 부호만 바꾼 짝(두 판별식 · 제곱의 합이 같다)은 같은 문항이다.
    same: (p, q) => {
      const t = partsFI(p, q);
      return [
        `h2f5:fid:${p}|${q}`,
        `h2f5:fidS:${t.D1}|${t.S1}|${t.D2 > 0 ? t.S2 : "-"}`,
        // fix305a 9: ax²+bx+c 의 ac+b/2−b²/4(여기서는 4 배 한 4q+2p−p²)가 같으면 직선 y=x 방향의 평행이동 · 배수로 같은 문항이다.
        // 이 열쇠는 f(f(x))=x 에서만 쓴다 — f(f(x))=0 은 0 이 옮겨지면 다른 문항이다.
        `h2f5:fidT:${4 * q + 2 * p - p * p}`,
      ];
    },
    // fix305a 9: 위 열쇠 4q+2p−p² 는 1−D₁ 이라 «남은 식이 중근이거나 실근 없음»(D₁ 은 1 · 4)은 둘뿐이다 —
    // 갈래마다 절반을 넘지 않게 둘씩, 넷에서 멈춘다(여덟이 안 된다)
    count: 4,
    // 묶음에 더하는 판단: f(x)−x 로 묶는다. 빼면 f(x)=x 의 근만 센다.
    drop: (p, q) => `$${partsFI(p, q).errors.fixedOnly}$`,
  },
  make(p, q) {
    const t = partsFI(p, q);
    const first = C([1, p - 1, q]).tex;
    const rest = C([1, p + 1, t.second]).tex;
    const c = -(p + 1) / 2;
    const restLine =
      t.D2 > 0
        ? `$${rest}=0$의 판별식은 $${t.D2}$이고, 양수이므로 서로 다른 두 실근을 가지며 두 근의 제곱의 합은 $${sq(-(p + 1), t.second)}$이다. 두 식의 공통근은 두 식을 뺀 $2x${p + 1 === 0 ? "" : p + 1 > 0 ? `+${p + 1}` : p + 1}=0$의 근 $x=${half(-(p + 1))}$뿐인데, 이 값을 $${first}$에 넣으면 $${frac(4 - t.D1, 4)}$이고 $0$이 아니므로 공통근은 없다.`
        : t.D2 === 0
          ? `$${rest}=0$의 판별식은 $0$이므로 중근 $x=${c}$를 가진다. $x=${c}$를 $${first}$에 넣으면 $0$이므로 이 근은 첫 식의 근과 같다.`
          : `$${rest}=0$의 판별식은 $${t.D2}$이고, 음수이므로 실근이 없다.`;
    return {
      branch: t.D2 > 0 ? "남은 식이 두 실근" : "남은 식이 중근이거나 실근 없음",
      slots: [fOf(p, q).tex],
      answer: `$${t.value}$`,
      steps: [
        `$f(x)=x$의 근은 $f(f(x))=x$의 근이므로 $f(f(x))-x$는 $f(x)-x$로 나누어떨어지고, $f(f(x))-x=(${first})(${rest})$이다.`,
        `$${first}=0$의 판별식은 $${t.D1}$이고, 양수이므로 서로 다른 두 실근을 가지며 두 근의 제곱의 합은 $${sq(1 - p, q)}$이다.`,
        restLine,
        t.D2 > 0
          ? `따라서 서로 다른 모든 실근의 제곱의 합은 $${t.S1}+${wrap(t.S2)}=${t.value}$이다.`
          : `따라서 서로 다른 모든 실근의 제곱의 합은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 f 로 f(f(x))−x 를 사차식으로 펼쳐 네 근을 구하고, 실근만 겹침 없이 제곱해 더한다.
    return res(num(solveSlots(slots.map(String)).v));
  },
});
