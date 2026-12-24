/**
 * HC20201 M1 — 집합 A={x ∣ x²−2(a+t)x+pa+q=0, x 는 실수} 의 모든 원소의 합이 m 이 되는 a(심화중 단답 · 묶음 Q).
 * 원소의 합은 근의 합과 다르다: 서로 다른 두 실근이면 2(a+t), 중근이면 원소가 하나(x=a+t)라 a+t, 실근이 없으면
 * 원소가 없다. 판별식 D/4 = (a−r₁)(a−r₂) 로 경우를 나누어, 두 실근의 경우(a=m/2−t)와 중근의 경우(a=m−t)를 모두 본다.
 * 흔한 잘못: 근과 계수의 관계만 씀 · 중근도 원소 둘로 셈 · 두 실근의 경우에 판별식을 보지 않음(그 값을 버려야 할 때).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { sum } from "../sets/core";
import { DISCRIMINANT, VIETA } from "./pre";

/** [r₁, r₂, m, t] (r₁ < r₂): D/4 = (a−r₁)(a−r₂), 원소의 합 m, 중근 x=a+t */
type A = [number, number, number, number];
const two = (r1: number, r2: number, a: number) => (a - r1) * (a - r2) > 0;
/** 두 실근의 경우의 후보(a=m/2−t)와 중근의 경우의 후보(a=m−t), 남는 것 */
export function casesM1(r1: number, r2: number, m: number, t: number) {
  const half = m / 2 - t;
  const halfOk = two(r1, r2, half);
  const at = m - t;
  const dbl = at === r1 || at === r2;
  const valid = [...(halfOk ? [half] : []), ...(dbl ? [at] : [])];
  return { half, halfOk, at, dbl, valid, total: sum(valid) };
}
/** 흔한 잘못마다의 답(그 잘못이 생기지 않는 갈래는 NaN) */
export function errorsM1(r1: number, r2: number, m: number, t: number) {
  const { half, halfOk, at, dbl } = casesM1(r1, r2, m, t);
  return {
    /** 근과 계수의 관계만 씀 */
    vieta: half,
    /** 중근도 원소 둘로 보아 중근의 경우를 버림 */
    twice: halfOk ? half : NaN,
    /** 두 실근의 경우에 판별식을 보지 않고 a=m/2−t 를 남김 */
    noDisc: halfOk ? NaN : half + (dbl ? at : 0),
  };
}
/** pa+q 를 «+pa+q» 꼴로 */
export const linM1 = (p: number, q: number) =>
  `${p === -1 ? "-" : p === 1 ? "+" : p < 0 ? p : `+${p}`}a${q < 0 ? q : q > 0 ? `+${q}` : ""}`;
const factor = (r: number) => (r < 0 ? `(a+${-r})` : `(a-${r})`);
const paren = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** t 와 r₁, r₂ 로 정해지는 상수항의 일차식 pa+q */
export const coefM1 = (r1: number, r2: number, t: number) =>
  [2 * t + r1 + r2, t * t - r1 * r2] as const;

export const rootSumWithDouble = spec<A>({
  key: "root-sum-with-double",
  format: "단답형",
  difficulty: "심화중",
  title: "원소의 합이 주어진 이차방정식의 해의 집합",
  ability: "reasoning",
  plan: "판별식으로 실근의 개수를 나누고, 서로 다른 두 실근이면 두 근의 합, 중근이면 그 근 하나가 원소의 합이 됨을 세운 뒤, 각 경우의 a 가 그 경우의 조건을 만족하는지 본다.",
  why: "원소의 합은 근의 합과 달리 중근일 때 원소가 하나뿐이라 판별식으로 경우를 나누어야 하고, 두 실근의 경우에서 구한 a 가 판별식의 조건을 만족하는지 다시 보아야 한다.",
  concepts: [7, 1],
  pre: [DISCRIMINANT, VIETA],
  bundle: "Q",
  signed: true,
  prompt:
    "집합 $A=\\{x\\mid x^2-2(a+@)x@=0,\\ x\\text{는 실수}\\}$의 모든 원소의 합이 $@$가 되도록 하는 모든 실수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "r₁ < r₂ 는 −8 ~ 8 의 정수, t 는 ±1 ~ ±3, m 은 m−t 가 r₁ 또는 r₂ 인 짝수",
    when: "중근의 경우(a=m−t)가 늘 서고, 두 실근의 경우(a=m/2−t)는 서거나 판별식에 걸려 버린다. 흔한 잘못의 답이 모두 정답과 다르다.",
    branch: "두 경우가 다 선다 / 중근의 경우만 선다",
    load: "경우 셋(D>0 · D=0 · D<0)",
    each: () => {
      const out: A[] = [];
      for (const r2 of [3, -2, 5, 7, -4, 1, 6, -1, 4, 2, 8, -3])
        for (const t of [1, -2, 3, -1, 2, -3])
          for (let r1 = -8; r1 < r2; r1 += 1)
            for (const r of [r1, r2]) {
              const m = r + t;
              if (m % 2 === 0) out.push([r1, r2, m, t]);
            }
      return out;
    },
    test: (r1, r2, m, t) => {
      const [p, q] = coefM1(r1, r2, t);
      const { total, valid } = casesM1(r1, r2, m, t);
      const e = errorsM1(r1, r2, m, t);
      return (
        (r1 * r2 === 0 && "판별식의 근이 0") ||
        (m === 0 && "합이 0") ||
        (p === 0 && "a 의 계수가 0") ||
        (q === 0 && "상수항이 0") ||
        (valid.includes(0) && "0 이 답에 있음") ||
        (total === 0 && "답의 합이 0") ||
        (Object.values(e).includes(total) && "잘못의 답이 정답과 같음") ||
        (Math.abs(q) > 40 && "상수항이 큼") ||
        (Math.abs(p) > 12 && "a 의 계수가 큼")
      );
    },
    count: 10,
    // 판단이 같으면 같은 문항: t · m 과 남는 a 가 같으면 판별식의 다른 근(경계)만 다른 것이다. x→−x, a→−a 로 부호를
    // 바꾼 것(t · m · a 가 모두 부호를 바꾼다)도 같다.
    // 또 u=a+t 로 옮기면 방정식은 x²−2ux+(u 의 일차식)=0 이라 t 는 평행이동일 뿐이다 — u 로 본 판별식의 근과 m 이
    // 같으면(부호를 바꾼 것까지) 같은 문항이다(심화 검토 9 — 186 · 188).
    twin: (r1, r2, m, t) => {
      const v = casesM1(r1, r2, m, t).valid;
      const k = (s: number, u: number, w: number[]) =>
        `${s},${u}|${[...w].sort((x, y) => x - y).join(",")}`;
      const byU = (s: number) =>
        `u${s * m}|${[r1 + t, r2 + t]
          .map((x) => s * x)
          .sort((x, y) => x - y)
          .join(",")}`;
      return [
        [
          k(t, m, v),
          k(
            -t,
            -m,
            v.map((x) => -x),
          ),
        ].sort()[0]!,
        [byU(1), byU(-1)].sort()[0]!,
      ];
    },
    same: (r1, r2, m, t) => [`rootsum:${[r1, r2, m, t].join(",")}`],
    // 묶음 Q 에 더하는 판단은 «중근이면 원소가 하나» — 빼면 근과 계수의 관계만 쓴 답
    drop: (r1, r2, m, t) => `$${casesM1(r1, r2, m, t).half}$`,
  },
  make(r1, r2, m, t) {
    const [p, q] = coefM1(r1, r2, t);
    const { half, halfOk, at, total } = casesM1(r1, r2, m, t);
    const other = at === r1 ? r2 : r1;
    const shift = (v: number) => `${v}${t < 0 ? t : `+${t}`}`;
    return {
      branch: halfOk ? "두 경우가 다 선다" : "중근의 경우만 선다",
      slots: [t, linM1(p, q), m],
      answer: `$${total}$`,
      steps: [
        `판별식을 $D$라 하면 $\\dfrac{D}{4}=(a${t < 0 ? t : `+${t}`})^2-(${linM1(p, q).replace(/^\+/, "")})=${factor(r1)}${factor(r2)}$이다.`,
        `$D>0$, 곧 $a<${r1}$ 또는 $a>${r2}$이면 서로 다른 두 실근이 원소이고 그 합은 $2(a${t < 0 ? t : `+${t}`})$이다. $2(a${t < 0 ? t : `+${t}`})=${m}$에서 $a=${half}$이고, ${halfOk ? `이 값은 $a<${r1}$ 또는 $a>${r2}$를 만족하므로 알맞다` : `이 값은 $${r1}\\le a\\le ${r2}$에 있어 서로 다른 두 실근이 되지 않으므로 버린다`}.`,
        `$D=0$, 곧 $a=${r1}$ 또는 $a=${r2}$이면 중근 $x=a${t < 0 ? t : `+${t}`}$ 하나만 원소이므로 원소의 합은 $a${t < 0 ? t : `+${t}`}$이다. $a=${at}$이면 합이 $${shift(at)}=${m}$이 되어 알맞고, $a=${other}$이면 합이 $${shift(other)}=${other + t}$이다.`,
        `$D<0$, 곧 $${r1}<a<${r2}$이면 실근이 없어 $A$는 원소가 없다.`,
        `따라서 가능한 $a$는 ${halfOk ? `$${half}$, $${at}$이고, 그 합은 $${half}+${paren(at)}=${total}$` : `$${at}$뿐이고, 그 합은 $${at}$`}이다.`,
      ],
    };
  },
  check([T, L, M]) {
    const t = int(T);
    // 발문의 일차식 «pa+q»를 다시 읽는다
    const mm = String(L).match(/^([+-]?\d*)a([+-]\d+)?$/);
    need(!!mm, "일차식을 읽을 수 없다");
    const pc =
      mm![1] === "" || mm![1] === "+" ? 1 : mm![1] === "-" ? -1 : int(mm![1]);
    const qc = mm![2] ? int(mm![2]) : 0;
    const m = int(M);
    // D/4 = (a+t)² − pc·a − qc = a² + (2t − pc)a + t² − qc = (a−r₁)(a−r₂)
    const [b, c] = [2 * t - pc, t * t - qc];
    const disc = b * b - 4 * c;
    const s = Math.round(Math.sqrt(Math.max(disc, 0)));
    need(disc > 0 && s * s === disc, "판별식이 정수 근으로 나뉘지 않는다");
    const [r1, r2] = [(-b - s) / 2, (-b + s) / 2];
    need(Number.isInteger(r1) && Number.isInteger(r2));
    const { valid } = casesM1(r1, r2, m, t);
    need(valid.length > 0);
    return res(sum(valid), [r1, r2], [sum(valid)]);
  },
});
