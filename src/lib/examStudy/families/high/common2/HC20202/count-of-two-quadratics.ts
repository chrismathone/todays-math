/**
 * HC20202 T1 — A = {x ∣ (x² + ax + c)(x² + cx + a) = 0, x 는 실수} 에서 n(A) = k 가 되도록 하는 모든 정수 a 의 합
 * (심화상 서술형 · 묶음 Q · 공통수학1 HC10208 · HC10209 통합).
 *
 * 두 식을 빼면 (a − c)(x − 1) = 0 이므로 공통근은 a = c(두 식이 같다) 또는 x = 1(a = −1 − c)일 때뿐이다.
 * 중근도 공통근도 없으면 실근의 개수는 0 · 2 · 4 뿐이므로 n(A) 가 홀수이려면 중근이 있거나 공통근이 있어야 한다 —
 * 후보는 D₁ = 0 · D₂ = 0 · a = c · a = −1 − c 로 유한하다.
 * 채점 줄 셋의 흔한 오류: 공통근 x = 1 을 따로 셈 · 중근을 두 개로 셈 · a = c 에서 두 식을 따로 셈 — 끝까지 이으면 모두 다른 합이다.
 *
 * 재검토 HC20202a(붙임 2 의 8 · 9): D₁ = 0 이 정수 a 로 안 되는 경우(c > 0 이고 4c 가 제곱수가 아님)와 D₁ > 0 이 늘 성립하는
 * 경우(c < 0)를 해설에 적는다. «두 실근, 중근이고» 처럼 이어 붙인 말을 «첫째 방정식은 …, 둘째 방정식은 …을 가지므로»로 쓰고,
 * 생기지 않는 «0» 은 «2 또는 4» 에서 뺀다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMMON_ROOT, DISCRIMINANT } from "./pre";

/** [c, k] */
type A = [number, number];
const roots = (D: number, double = 1) => (D > 0 ? 2 : D === 0 ? double : 0);
/** 규칙대로 n(A) — 오류마다 규칙 하나를 바꾼다 */
type Rule = "right" | "commonTwice" | "doubleTwo" | "commonSign";
function nOf(a: number, c: number, rule: Rule) {
  const d = rule === "doubleTwo" ? 2 : 1;
  const r1 = roots(a * a - 4 * c, d);
  const r2 = roots(c * c - 4 * a, d);
  if (a === c) return r1;
  // commonSign: 1 + a + c = 0 을 a = 1 + c 로 잘못 풀어 그 a 에서 하나를 뺀다
  const at = rule === "commonSign" ? 1 + c : -1 - c;
  const common = a === at && rule !== "commonTwice" ? 1 : 0;
  return r1 + r2 - common;
}
const SPAN = 400;
export function partsT1(c: number, k: number) {
  const pick = (rule: Rule) => {
    const out: number[] = [];
    for (let a = -SPAN; a <= SPAN; a += 1)
      if (nOf(a, c, rule) === k) out.push(a);
    return out;
  };
  const right = pick("right");
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  // 후보: 중근(D₁ = 0 · D₂ = 0)과 공통근(a = c · a = −1 − c)
  const s = Math.round(Math.sqrt(c));
  const d1 = c > 0 && s * s === c ? [-2 * s, 2 * s] : [];
  const d2 = c % 2 === 0 ? [(c * c) / 4] : [];
  return {
    right,
    answer: sum(right),
    d1,
    d2,
    commonA: -1 - c,
    errors: {
      commonTwice: sum(pick("commonTwice")),
      doubleTwo: sum(pick("doubleTwo")),
      commonSign: sum(pick("commonSign")),
    },
    finite: right.every((a) => Math.abs(a) < SPAN - 5),
  };
}
const facts = (a: number, c: number) => {
  const D1 = a * a - 4 * c;
  const D2 = c * c - 4 * a;
  return { D1, D2, n: nOf(a, c, "right") };
};

export const countOfTwoQuadratics = spec<A>({
  key: "count-of-two-quadratics",
  format: "서술형",
  difficulty: "심화상",
  title: "두 이차방정식의 실근의 집합의 원소의 개수 — 판별식 둘과 공통근",
  ability: "reasoning",
  plan: "두 식을 빼어 공통근이 생기는 a 를 찾고, n(A) 가 홀수가 되는 후보(중근 · 공통근)를 하나씩 되넣어 n(A) 를 센다.",
  why: "판별식 둘의 부호와 공통근의 유무를 함께 보아야 하고, 두 식이 같아지는 경우와 공통근이 하나인 경우를 따로 판단해야 한다.",
  concepts: [1, 3],
  pre: [DISCRIMINANT, COMMON_ROOT],
  bundle: "Q",
  prompt: [
    "정수 $a$와 집합 $A=\\{x\\mid (x^2+ax+@)(x^2+@x+a)=0,\\ x\\text{는 실수}\\}$에 대하여 $n(A)=@$이 되도록 하는 모든 $a$의 값의 합을 구하고, 그 과정을 서술하시오.",
    "정수 $a$와 집합 $A=\\{x\\mid (x^2+ax-@)(x^2-@x+a)=0,\\ x\\text{는 실수}\\}$에 대하여 $n(A)=@$이 되도록 하는 모든 $a$의 값의 합을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain: "c −16 ~ 16(0 은 뺌), k 는 1 · 3",
    when: "답이 되는 a 가 둘 이상이고, 흔한 오류 셋의 합이 서로 다르고 정답과도 다르다.",
    branch: "c 가 양수 / 음수",
    load: "후보 넷 이하",
    each: () => {
      const out: A[] = [];
      for (let c = -16; c <= 16; c += 1)
        if (c !== 0) for (const k of [1, 3]) out.push([c, k]);
      return out;
    },
    test: (c, k) => {
      const t = partsT1(c, k);
      const errs = Object.values(t.errors);
      return (
        (!t.finite && "a 가 끝없이 많음") ||
        (t.right.length < 2 && "답이 되는 a 가 적음") ||
        (new Set([...errs, t.answer]).size < 4 && "오류의 합이 겹침") ||
        ([c, k].includes(Math.abs(t.answer)) && "답이 발문에 있음")
      );
    },
    count: 10,
    twin: (c, k) => `${c},${k}`,
    drop: (c, k) => `$${partsT1(c, k).errors.commonTwice}$`,
    audit: (c, k) => {
      const t = partsT1(c, k);
      // 이 감사는 a 마다 두 식의 근을 실수로 구해(근의 공식) 서로 다른 값을 센다
      let s = 0;
      for (let a = -100; a <= 100; a += 1) {
        const xs: number[] = [];
        for (const [p, q] of [
          [a, c],
          [c, a],
        ] as const) {
          const D = p * p - 4 * q;
          if (D < 0) continue;
          xs.push((-p + Math.sqrt(D)) / 2, (-p - Math.sqrt(D)) / 2);
        }
        const distinct = xs.filter(
          (x, i) => xs.findIndex((y) => Math.abs(y - x) < 1e-9) === i,
        );
        if (distinct.length === k) s += a;
      }
      return s !== t.answer && "근을 따로 구한 합과 다르다";
    },
  },
  make(c, k) {
    const t = partsT1(c, k);
    const noun = (D: number) => (D > 0 ? "서로 다른 두 실근" : "중근");
    // 두 방정식의 근의 모양 — «…을 가지므로» 까지
    const desc = (D1: number, D2: number) => {
      if (D1 > 0 && D2 > 0)
        return "두 방정식이 모두 서로 다른 두 실근을 가지므로";
      if (D1 < 0 && D2 < 0) return "두 방정식 모두 실근을 갖지 않으므로";
      if (D1 < 0)
        return `첫째 방정식은 실근을 갖지 않고 둘째 방정식은 ${noun(D2)}을 가지므로`;
      if (D2 < 0)
        return `첫째 방정식은 ${noun(D1)}을 갖고 둘째 방정식은 실근을 갖지 않으므로`;
      return `첫째 방정식은 ${noun(D1)}, 둘째 방정식은 ${noun(D2)}을 가지므로`;
    };
    const body = (a: number) => {
      const f = facts(a, c);
      return `$D_1=${f.D1}$, $D_2=${f.D2}$이어서 ${desc(f.D1, f.D2)} $n(A)=${f.n}$`;
    };
    const dCands = [...new Set([...t.d1, ...t.d2])]
      .filter((a) => a !== c && a !== t.commonA)
      .sort((x, y) => x - y);
    const fSame = facts(c, c);
    const fCom = facts(t.commonA, c);
    // 부호를 붙인 수: +4 · −4
    const sg = (n: number) => (n < 0 ? `-${-n}` : `+${n}`);
    // 중근도 공통근도 없을 때 n(A) 가 0 이 되는 정수 a 가 있는가(두 판별식이 함께 음수)
    let zero = false;
    for (let a = -SPAN; a <= SPAN; a += 1)
      if (a * a - 4 * c < 0 && c * c - 4 * a < 0) zero = true;
    const d1Text =
      c < 0
        ? "$D_1>0$이므로 첫째 방정식은 늘 서로 다른 두 실근을 갖는다."
        : t.d1.length
          ? ""
          : `$a^2=${4 * c}$인 정수 $a$는 없으므로 $D_1=0$인 경우는 없다.`;
    const d2Text = t.d2.length
      ? ""
      : `$${c * c}=4a$인 정수 $a$는 없으므로 $D_2=0$인 경우는 없다.`;
    const candText = dCands
      .map(
        (a) =>
          `${t.d2.includes(a) ? "$D_2=0$" : "$D_1=0$"}이면 $a=${a}$이고, ${body(a)}이다.`,
      )
      .join(" ");
    const same =
      fSame.D1 > 0
        ? "서로 다른 두 실근을 가지므로"
        : fSame.D1 === 0
          ? "중근을 가지므로"
          : "실근이 없으므로";
    const comText =
      fCom.D1 > 0 && fCom.D2 > 0
        ? `$a=${t.commonA}$이면 $D_1=${fCom.D1}$, $D_2=${fCom.D2}$이어서 두 방정식이 모두 서로 다른 두 실근을 갖고, 공통근 $x=1$은 한 번만 세므로 $n(A)=${fCom.n}$이고`
        : `$a=${t.commonA}$이면 ${body(t.commonA)}(공통근 $x=1$은 한 번만 센다)이고`;
    return {
      branch: c > 0 ? "c 가 양수" : "c 가 음수",
      form: c > 0 ? 0 : 1,
      slots: [Math.abs(c), Math.abs(c), k],
      answer: `$${t.answer}$`,
      steps: [
        `$x^2+ax${sg(c)}=0$, $x^2${sg(c)}x+a=0$의 판별식을 각각 $D_1$, $D_2$라 하면 $D_1=a^2${sg(-4 * c)}$, $D_2=${c * c}-4a$이다.`,
        [
          `두 식을 빼면 $(a${sg(-c)})(x-1)=0$이므로 공통근은 $a=${c}$(두 식이 같음)이거나 $x=1$일 때뿐이고, $x=1$이 근이면 $1+a${sg(c)}=0$에서 $a=${t.commonA}$이다.`,
          `공통근이 생기는 경우를 찾았으나 하나를 빠뜨렸다.`,
          `$x=1$을 두 식에 넣어 같은 조건 $a=${t.commonA}$를 얻어도 된다.`,
          `$1+a${sg(c)}=0$을 $a=${1 + c}$로 잘못 풀었다(답 $${t.errors.commonSign}$).`,
        ],
        [
          [
            `중근도 공통근도 없으면 $n(A)$는 ${zero ? "$0, 2, 4$ 가운데 하나" : "$2$ 또는 $4$"}이다.`,
            d1Text,
            d2Text,
            candText ||
              `중근이 생기는 정수 $a$는 ${t.d1.length + t.d2.length ? "공통근이 생기는 $a$ 가운데에만 있다" : "없다"}.`,
          ]
            .filter(Boolean)
            .join(" "),
          `중근이 생기는 $a$는 찾았으나 그때의 $n(A)$를 잘못 셌다.`,
          `$D_1=0$, $D_2=0$인 $a$를 먼저 모두 적고 하나씩 되넣어도 된다.`,
          `중근을 두 개의 원소로 세었다(답 $${t.errors.doubleTwo}$).`,
        ],
        [
          `${comText}, $a=${c}$이면 두 식이 $x^2${sg(c)}x${sg(c)}=0$으로 같아 ${same} $n(A)=${fSame.n}$이다.`,
          `공통근이 있는 경우의 $n(A)$를 하나 잘못 셌다.`,
          `$a=${t.commonA}$일 때 두 식을 인수분해하여 근을 직접 적어도 된다.`,
          `공통근 $x=1$을 두 식에서 따로 세었다(답 $${t.errors.commonTwice}$).`,
        ],
        `그 밖의 정수 $a$에서는 $n(A)$가 짝수이다. 따라서 $n(A)=${k}$인 $a$는 $${t.right.join(", ")}$이고 그 합은 $${t.right.join("+").replace(/\+-/g, "-")}=${t.answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const sign = form === 1 ? -1 : 1;
    const c1 = sign * int(slots[0]!);
    const c2 = sign * int(slots[1]!);
    const k = int(slots[2]!);
    need(c1 !== 0 && c2 !== 0 && k > 0);
    // 이 검사는 a 마다 두 식의 실근을 정확히 세고, 공통근은 두 식을 뺀 일차식의 근을 되넣어 정한다
    const nAt = (a: number) => {
      const r1 = roots(a * a - 4 * c1);
      const r2 = roots(c2 * c2 - 4 * a);
      let common = 0;
      if (a === c2 && c1 === a) common = r1;
      else if (a !== c2) {
        // x0 = (a − c1)/(a − c2) 를 x² + ax + c1 에 넣은 값 × (a − c2)²
        const u = a - c1;
        const v = a - c2;
        if (u * u + a * u * v + c1 * v * v === 0 && r1 > 0 && r2 > 0)
          common = 1;
      }
      return r1 + r2 - common;
    };
    const right: number[] = [];
    const doubles: number[] = [];
    for (let a = -SPAN; a <= SPAN; a += 1) {
      if (nAt(a) === k) right.push(a);
      const isDouble = a * a - 4 * c1 === 0 || c2 * c2 - 4 * a === 0;
      if (isDouble && a !== c2 && a !== -1 - c2) doubles.push(a);
    }
    need(right.length > 0 && right.length < 50);
    // 채점 줄마다 그 줄에 있어야 하는 값: 공통근의 a · 중근이 생기는 a(없으면 «0, 2, 4») · 공통근의 a 와 그때의 n(A)
    return res(
      right.reduce((s, x) => s + x, 0),
      [-1 - c2],
      doubles.length ? doubles : [4],
      [-1 - c1, nAt(-1 - c1)],
    );
  },
});
