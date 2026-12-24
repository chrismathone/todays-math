/**
 * HC20201 T1 — A={x ∣ (x²+px+a)(x−a)=0, x 는 실수} 의 원소의 합이 S 가 되는 모든 실수 a(심화상 객관식 · 묶음 Q ·
 * 공통수학1 판별식 HC10208 통합).
 * x=a 는 늘 원소다. x²+px+a=0 의 판별식 D=p²−4a 로 나눈다: D<0 이면 A={a}, D=0 이면 중근 −p/2 하나(a 와 같으면 원소
 * 하나), D>0 이면 두 근(합 −p)인데 a 가 그 근이면(a(a+p+1)=0) 원소가 둘이다. 세 경우가 모두 답을 내는 (p, S) 만 둔다.
 * 오답은 저마다 흔한 잘못(중근을 두 원소로 · D<0 에서 x=a 까지 뺌 · 판별식을 안 봄 · 공통근을 따로 셈 · 중근의 경우를
 * 빠뜨림)을 끝까지 따라간 합이다(`audit`).
 */
import { need, q, rat, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DISCRIMINANT } from "./pre";

/** [p, S] */
type A = [number, number];
/** 분수 — 분자 · 분모(분모 4 이하라 수치로 다룬다) */
const fr = (v: number) => {
  for (const d of [1, 2, 4])
    if (Number.isInteger(Math.round(v * d * 1e9) / 1e9))
      return [Math.round(v * d), d] as const;
  throw Error("분모가 4 보다 크다");
};
const tex = (v: number) => {
  const [n, d] = fr(v);
  return d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`;
};
/** 규칙(바른 규칙 · 잘못)마다 a 에 대한 원소의 합. undefined 는 원소가 없음 */
type Rule =
  | "right"
  | "doubleTwo"
  | "emptyBelow"
  | "noDisc"
  | "commonApart"
  | "noDouble"
  | "vietaSign";
function sumFor(rule: Rule, p: number, a: number): number | undefined {
  const d = p * p - 4 * a;
  if (rule === "noDisc") return a - p;
  if (Math.abs(d) < 1e-12) {
    if (rule === "noDouble") return undefined;
    const r = -p / 2;
    if (rule === "doubleTwo") return a + 2 * r;
    return Math.abs(r - a) < 1e-12 ? a : a + r;
  }
  if (d < 0) return rule === "emptyBelow" ? undefined : a;
  const common = Math.abs(a * (a + p + 1)) < 1e-12;
  // 두 근의 합 −p 를 p 로 잘못 쓴 잘못
  const two = rule === "vietaSign" ? p : -p;
  return common && rule !== "commonApart" ? two : a + two;
}
/** 바른 규칙(또는 잘못)으로 합이 S 가 되는 a — 합은 a 에 대해 구간마다 일차라 후보는 다섯뿐이다 */
export function solveT1(rule: Rule, p: number, s: number): number[] {
  const cand = [s, (p * p) / 4, s + p, 0, -p - 1, s - p];
  const ok = [...new Set(cand)].filter((a) => {
    const v = sumFor(rule, p, a);
    return v !== undefined && Math.abs(v - s) < 1e-12;
  });
  return ok.sort((x, y) => x - y);
}
/** 경우마다의 답(D<0 · D=0 · D>0) */
const caseOf = (p: number, a: number) => {
  const d = p * p - 4 * a;
  return Math.abs(d) < 1e-12 ? 1 : d < 0 ? 0 : 2;
};
/** 오답 설명 — 발문에 없는 문자 p 를 쓰지 않고 실제 수로 적는다 */
const whyT1 = (p: number): Record<Exclude<Rule, "right">, string> => ({
  doubleTwo: "$D=0$일 때 중근을 서로 다른 두 원소로 세었다.",
  emptyBelow: "$D<0$일 때 $x=a$까지 빼서 $A$를 공집합으로 보았다.",
  noDisc: `판별식을 보지 않고 늘 원소가 셋이라 보아 원소의 합을 $a+${-p}$로 놓았다.`,
  commonApart: `$a$가 $x^2${p}x+a=0$의 근일 때도 원소를 셋으로 세었다.`,
  noDouble: "$D=0$인 경우를 빠뜨렸다.",
  vietaSign: `$D>0$일 때 두 근의 합을 $${-p}$가 아니라 $${p}$로 놓았다.`,
});
const sumOf = (xs: readonly number[]) => xs.reduce((u, v) => u + v, 0);
export function valuesT1(p: number, s: number) {
  const right = solveT1("right", p, s);
  const why = whyT1(p);
  const wrongs = (Object.keys(why) as Exclude<Rule, "right">[]).map(
    (r) => [sumOf(solveT1(r, p, s)), why[r]] as [number, string],
  );
  const total = sumOf(right);
  // 더 큰 쪽의 잘못 둘: 공통근이 되는 a 를 합을 따지지 않고 넣음 · 두 근의 합을 p 로 놓고 범위를 안 봄
  const over: [number, string][] = [
    [
      total - p - 1,
      `$a$가 $x^2${p}x+a=0$의 근이 되는 $a=0$, $a=${-p - 1}$도 원소의 합을 따지지 않고 답에 넣었다.`,
    ],
    [
      total - 2 * p,
      `$D>0$일 때 두 근의 합을 $${p}$로 놓고 $a+(${p})=${tex(s)}$의 해 $a=${tex(s - p)}$가 $D>0$의 범위에 드는지 보지 않았다.`,
    ],
  ];
  const seen = new Set([total]);
  const fresh = (xs: [number, string][]) =>
    xs.filter(([v]) => !seen.has(v) && !!seen.add(v));
  const under = fresh(wrongs);
  const big = fresh(over);
  // 큰 쪽을 몇 개 넣을지는 p 로 돌려 정답의 자리를 고루 둔다
  const k = -p % 3;
  return {
    right,
    total,
    wrongs: [...big.slice(0, k), ...under].slice(0, 4),
    all: [...under, ...big],
  };
}

export const elementSumTwoQuadratics = spec<A>({
  key: "element-sum-two-quadratics",
  format: "객관식",
  difficulty: "심화상",
  title: "두 방정식의 근을 모은 집합의 원소의 합 — 판별식 · 중근 · 공통근",
  ability: "reasoning",
  plan: "x=a 는 늘 원소이고, 이차방정식의 판별식으로 경우를 나누되 중근은 한 원소, a 와 같은 근은 겹친 원소로 본다.",
  why: "판별식의 부호로 세 경우를 나누고, 중근과 공통근에서 원소가 줄어드는 것을 판단해 경우마다 a 를 구해야 한다.",
  concepts: [3, 2],
  pre: [DISCRIMINANT],
  bundle: "Q",
  signed: true,
  prompt:
    "실수 $a$에 대하여 집합 $A=\\{x\\mid (x^2@+a)(x-a)=0,\\ x\\text{는 실수}\\}$의 모든 원소의 합이 $@$가 되도록 하는 모든 $a$의 값의 합은?",
  args: [],
  more: {
    domain:
      "p 는 −10 ~ −3, S 는 세 경우(D<0 · D=0 · D>0)에서 모두 답이 나오는 값 p(p−2)/4 하나",
    when: "세 경우가 모두 답을 내고, 잘못 넷이 서로 다르고 정답과 다르다. D>0 의 답이 공통근(a=0 · −p−1)이 아닌지 따져야 한다.",
    branch: "중근이 정수 / 중근이 분수",
    load: "경우 셋 · 후보 다섯",
    // S 가 D=0 의 합 p²/4−p/2 가 아니면 D=0 에서 답이 없어 세 경우가 다 서지 않는다(p ≤ −3 이면 D<0 의 a=S 도 선다)
    each: () =>
      Array.from({ length: 8 }, (_, i): A => [
        -3 - i,
        ((-3 - i) * (-5 - i)) / 4,
      ]),
    test: (p, s) => {
      const r = solveT1("right", p, s);
      const cases = new Set(r.map((a) => caseOf(p, a)));
      return (
        (cases.size < 3 && "세 경우가 모두 답을 내지 않음") ||
        (valuesT1(p, s).wrongs.length < 4 && "잘못이 넷보다 적음") ||
        (r.some((a) => !Number.isInteger(a * 4)) && "분모가 큼")
      );
    },
    audit: (p, s) => {
      const { total, wrongs } = valuesT1(p, s);
      return (
        (wrongs.length < 4 && "잘못이 넷보다 적음") ||
        (wrongs.some(([v]) => v === total) && "잘못이 정답과 같음")
      );
    },
    count: 10,
    twin: (p, s) => `${p},${s}`,
    same: (p, s) => [`twoquad:${p}|${s}`],
    // 묶음 Q 에 더하는 판단은 «중근은 한 원소» — 빼면 중근을 두 원소로 센다
    drop: (p, s) => `$${tex(sumOf(solveT1("doubleTwo", p, s)))}$`,
  },
  make(p, s) {
    const { right, total, wrongs } = valuesT1(p, s);
    const px = p < 0 ? `${p}x` : `+${p}x`;
    const pp = p * p;
    const r = -p / 2;
    const dbl = right.find((a) => caseOf(p, a) === 1);
    const above = right.filter((a) => caseOf(p, a) === 2);
    const commonAs = [0, -p - 1].filter((a) => pp - 4 * a > 0);
    const dblSum = Math.abs(r - pp / 4) < 1e-12 ? pp / 4 : pp / 4 + r;
    return {
      branch: Number.isInteger(r) ? "중근이 정수" : "중근이 분수",
      slots: [px, tex(s)],
      answer: `$${tex(total)}$`,
      steps: [
        `$x=a$는 늘 $A$의 원소이다. $x^2${px}+a=0$의 판별식을 $D$라 하면 $D=${pp}-4a$이다.`,
        `$D<0$, 곧 $a>${tex(pp / 4)}$이면 $A=\\{a\\}$이므로 원소의 합은 $a$이고, $a=${tex(s)}$는 이 범위에 있어 알맞다.`,
        `$D=0$, 곧 $a=${tex(pp / 4)}$이면 중근 $x=${tex(r)}$ 하나만 원소가 되므로 원소의 합은 $${tex(pp / 4)}+${r < 0 ? `(${tex(r)})` : tex(r)}=${tex(dblSum)}$이다.${
          dbl !== undefined
            ? ` 이 값이 $${tex(s)}$이므로 $a=${tex(dbl)}$도 알맞다.`
            : ` 이 값은 $${tex(s)}$가 아니다.`
        }`,
        `$D>0$, 곧 $a<${tex(pp / 4)}$이면 두 근의 합은 $${-p}$이다. $a$가 이 방정식의 근이면 $a^2${p < 0 ? p : `+${p}`}a+a=0$, 곧 $a(a${p + 1 < 0 ? p + 1 : `+${p + 1}`})=0$에서 $a=${commonAs.map(tex).join("$ 또는 $a=")}$이고, 이때 원소는 둘이라 합은 $${-p}$이다. 그 밖에는 원소가 셋이라 합은 $a+${-p}$이다. ${above
          .map(
            (a) =>
              `$a+${-p}=${tex(s)}$에서 $a=${tex(a)}$이고, 이 값은 $${tex(pp / 4)}$보다 작고 $${commonAs.map(tex).join("$, $")}$가 아니므로 알맞다`,
          )
          .join(". ")}.`,
        `따라서 가능한 $a$는 $${right.map(tex).join("$, $")}$이고, 그 합은 $${tex(total)}$이다.`,
      ],
      wrong: wrongs.slice(0, 4).map(([v, why]): Wrong => [`$${tex(v)}$`, why]),
    };
  },
  check(slots, _form, choices) {
    const m = String(slots[0])
      .replace(/\s/g, "")
      .match(/^([+-]\d+)x$/);
    need(!!m, "일차항을 읽지 못했다");
    const p = Number(m![1]);
    const t = String(slots[1]).replace(/\s/g, "");
    const f = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
    const s = f ? (f[1] ? -1 : 1) * (Number(f[2]) / Number(f[3])) : Number(t);
    need(Number.isFinite(s), "합을 읽지 못했다");
    // a 의 후보마다 집합 A 를 직접 만든다: 이차방정식의 실근과 a 를 모아 같은 값은 한 번
    const setOf = (a: number) => {
      const d = p * p - 4 * a;
      const roots =
        d < 0 ? [] : [(-p - Math.sqrt(d)) / 2, (-p + Math.sqrt(d)) / 2];
      return [...new Set([...roots, a].map((v) => Math.round(v * 1e9) / 1e9))];
    };
    const cands = [s, (p * p) / 4, s + p, 0, -p - 1];
    const ok = [...new Set(cands)].filter(
      (a) => Math.abs(setOf(a).reduce((u, v) => u + v, 0) - s) < 1e-9,
    );
    need(ok.length >= 3);
    const total = ok.reduce((u, v) => u + v, 0);
    const want = (() => {
      for (const d of [1, 2, 4]) {
        const n = Math.round(total * d);
        if (Math.abs(n - total * d) < 1e-9)
          return d === 1
            ? `$${n}$`
            : `$${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}$`;
      }
      return "";
    })();
    const hit = choices.filter(
      (c) => c.replace(/\s/g, "") === want.replace(/\s/g, ""),
    );
    need(hit.length === 1, "정답인 보기가 하나가 아니다");
    const asQ = (v: number) => rat(q(Math.round(v * 4), 4));
    return res(hit[0]!, [asQ((p * p) / 4)], ok.map(asQ));
  },
});
