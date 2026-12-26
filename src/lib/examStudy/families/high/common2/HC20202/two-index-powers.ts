/**
 * HC20202 M1 — 두 지수 m, n 으로 만든 집합 {f(iᵐ, iⁿ)} 의 원소의 개수(심화중 단답형 · 묶음 D «같은 값은 한 원소» ·
 * 공통수학1 HC10204 통합).
 *
 * iᵐ, iⁿ 은 네 번마다 되풀이되므로 지수의 범위가 정하는 값(자연수 전체면 넷, «K 이하»면 K 개)의 짝마다 식의 값을 구하고,
 * 같은 값은 한 원소로 센다. 식의 꼴 일곱(iᵐ+iⁿ · iᵐ−iⁿ · iᵐ+2iⁿ · i²ᵐ+iⁿ · (iᵐ+iⁿ)² · iᵐiⁿ+iᵐ · i²ᵐ+i²ⁿ) × 범위 셋.
 * 묶음 D 의 판단(같은 값은 한 원소)을 빼면 짝의 수가 답이 된다(`drop`) — 고른 조건마다 짝의 수보다 원소가 적다.
 * HC20201 의 i 거듭제곱 유형은 «원소의 합»을 묻고 지수가 하나다.
 */
import { parse } from "../../../reasoning/high/equivalence";
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { g, gAdd, gMul, gTex, iPow, type Gauss } from "../sets/core";
import { I_POWERS } from "./pre";

type Form = {
  tex: string;
  f: (u: Gauss, v: Gauss) => Gauss;
  show: (u: string, v: string) => string;
};
const two = g(2);
const sq = (x: Gauss) => gMul(x, x);
const neg = (x: Gauss) => g(-x.re, -x.im);
const p = (t: string) =>
  t.startsWith("-") || t.includes("+") || /\d.*i|i.*\d/.test(t) ? `(${t})` : t;
const FORMS: readonly Form[] = [
  { tex: "i^m+i^n", f: (u, v) => gAdd(u, v), show: (u, v) => `${u}+${p(v)}` },
  {
    tex: "i^m-i^n",
    f: (u, v) => gAdd(u, neg(v)),
    show: (u, v) => `${u}-${p(v)}`,
  },
  {
    tex: "i^m+2i^n",
    f: (u, v) => gAdd(u, gMul(two, v)),
    show: (u, v) => `${u}+2\\times ${p(v)}`,
  },
  {
    tex: "i^{2m}+i^n",
    f: (u, v) => gAdd(sq(u), v),
    show: (u, v) => `${p(u)}^2+${p(v)}`,
  },
  {
    tex: "(i^m+i^n)^2",
    f: (u, v) => sq(gAdd(u, v)),
    show: (u, v) => `(${u}+${p(v)})^2`,
  },
  {
    tex: "i^mi^n+i^m",
    f: (u, v) => gAdd(gMul(u, v), u),
    show: (u, v) => `${p(u)}\\times ${p(v)}+${p(u)}`,
  },
  {
    tex: "i^{2m}+i^{2n}",
    f: (u, v) => gAdd(sq(u), sq(v)),
    show: (u, v) => `${p(u)}^2+${p(v)}^2`,
  },
];
/** 범위: 0 자연수 전체, K 는 «K 이하의 자연수» */
type A = [number, number];
const kOf = (range: number) => (range === 0 ? 4 : range);
const key = (x: Gauss) => `${x.re},${x.im}`;
export function valuesM1(fi: number, range: number) {
  const F = FORMS[fi]!;
  const K = kOf(range);
  const us = Array.from({ length: K }, (_, j) => iPow(j + 1));
  const rows = us.map((u) => ({ u, vals: us.map((v) => F.f(u, v)) }));
  const seen = new Map<string, Gauss>();
  for (const r of rows)
    for (const x of r.vals) if (!seen.has(key(x))) seen.set(key(x), x);
  return { F, K, us, rows, distinct: [...seen.values()], pairs: K * K };
}

export const twoIndexPowers = spec<A>({
  key: "two-index-powers",
  format: "단답형",
  difficulty: "심화중",
  title: "두 지수로 만든 i 의 거듭제곱의 집합의 원소의 개수",
  ability: "problem_solving",
  plan: "iᵐ, iⁿ 이 가질 수 있는 값을 먼저 정하고, 값의 짝마다 식의 값을 구해 같은 값을 한 번만 센다.",
  why: "지수의 범위로 iᵐ, iⁿ 의 값을 정하고, 짝마다 계산한 값 가운데 같은 것을 묶어 세는 판단이 겹친다.",
  concepts: [3],
  pre: [I_POWERS],
  bundle: "D",
  prompt: [
    "집합 $A=\\{@\\mid m, n\\text{은 자연수}\\}$에 대하여 $n(A)$의 값을 구하시오. (단, $i=\\sqrt{-1}$)",
    "집합 $A=\\{@\\mid m, n\\text{은 }@\\text{ 이하의 자연수}\\}$에 대하여 $n(A)$의 값을 구하시오. (단, $i=\\sqrt{-1}$)",
  ],
  args: [],
  more: {
    domain: "식의 꼴 일곱 × 범위(자연수 전체 · 3 이하 · 2 이하)",
    when: "같은 값이 있어 원소가 짝의 수보다 적다.",
    branch: "지수가 자연수 전체 / 범위가 있다",
    load: "짝 열여섯 이하",
    // 재검토 HC20202a(결정 14 · 19 · 붙임 2 의 17 · 18): 216(= 220, 지수가 자연수 전체면 iᵐiⁿ 이 iᵐ 과 상관없이 네 값) ·
    // 217(= 224, «3 이하»가 쓸모없음)을 빼고, 218(i²ᵐ+i²ⁿ)은 응용으로 옮겨 아래 `twoIndexEvenPowers` 가 낸다.
    each: () => [
      [3, 3],
      [0, 0],
      [5, 3],
      [0, 3],
      [3, 0],
      [1, 3],
      [4, 0],
    ],
    test: (f, range) => {
      const v = valuesM1(f, range);
      return (
        // 지수가 자연수 전체면 n 을 n+2 로 바꿔 −iⁿ = iⁿ⁺² — i^m−i^n 은 i^m+i^n 과 같은 집합
        (f === 1 && range === 0 && "i^m+i^n 과 같은 집합") ||
        (v.distinct.length === v.pairs && "같은 값이 없음") ||
        (v.distinct.length < 3 && "원소가 적음") ||
        ((f === 2 && v.distinct.length === 2) ||
        (range > 0 && v.distinct.length === range)
          ? "답이 발문에 있음"
          : false)
      );
    },
    count: 10,
    twin: (f, range) => `${f},${range}`,
    drop: (f, range) => `$${valuesM1(f, range).pairs}$`,
  },
  make(f, range) {
    const v = valuesM1(f, range);
    const uTex = v.us.map(gTex);
    const lines = v.rows.map(
      (r) =>
        `$i^m=${gTex(r.u)}$일 때 ${r.vals.map((x, j) => `$${v.F.show(gTex(r.u), uTex[j]!)}=${gTex(x)}$`).join(", ")}`,
    );
    return {
      branch: range === 0 ? "지수가 자연수 전체" : "범위가 있다",
      form: range === 0 ? 0 : 1,
      slots: range === 0 ? [v.F.tex] : [v.F.tex, range],
      answer: `$${v.distinct.length}$`,
      steps: [
        range === 0
          ? `$i^n$은 $i, -1, -i, 1$이 차례로 되풀이되므로 $i^m$, $i^n$이 가질 수 있는 값은 각각 $${uTex.join(", ")}$이다.`
          : `$m$, $n$이 $${range}$ 이하의 자연수이므로 $i^m$, $i^n$이 가질 수 있는 값은 각각 $${uTex.join(", ")}$이다.`,
        `값의 짝마다 $${v.F.tex}$의 값을 구하면 다음과 같다.`,
        ...lines.map((l, j) => `${l}${j === lines.length - 1 ? "이다." : ","}`),
        `짝은 $${v.pairs}$개이지만 같은 값은 한 원소이므로 서로 다른 값은 $${v.distinct.map(gTex).join(", ")}$의 $${v.distinct.length}$개이다.`,
        `따라서 $n(A)=${v.distinct.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const fi = FORMS.findIndex((F) => F.tex === String(slots[0]));
    need(fi >= 0, "식의 꼴을 읽을 수 없다");
    const K = form === 0 ? 4 : int(slots[1]!);
    need(K >= 1 && K <= 4);
    // 이 검사는 지수 m, n 을 1 ~ 12 까지 직접 대어 센다(범위가 있으면 K 까지)
    const top = form === 0 ? 12 : K;
    const seen = new Set<string>();
    for (let m = 1; m <= top; m += 1)
      for (let n = 1; n <= top; n += 1)
        seen.add(key(FORMS[fi]!.f(iPow(m), iPow(n))));
    // 첫 짝(iᵐ = iⁿ = i)의 식과 값이 해설에 «식=값»으로 있어야 한다 — 식의 꼴이 바뀌면 이 줄이 달라진다
    const F = FORMS[fi]!;
    const firstPair = eq(F.show("i", "i"), parse(gTex(F.f(iPow(1), iPow(1)))));
    return res(seen.size, [firstPair, seen.size], [K * K]);
  },
});

/** i²ᵐ+i²ⁿ — i²ᵐ = (−1)ᵐ 이라 값이 ±1 뿐이어서 바로 나온다(재검토 HC20202a 붙임 2 «난도»: 응용). */
const EVEN = FORMS.length - 1;
// 숫자를 걷은 발문의 꼴이 i^m+i^n(220)과 같아지지 않게 (iᵐ)²+(iⁿ)² 로 쓴다
const EVEN_TEX = "(i^m)^2+(i^n)^2";
export const twoIndexEvenPowers = spec<A>({
  key: "two-index-even-powers",
  format: "단답형",
  difficulty: "응용",
  title: "짝수 지수로 만든 i 의 거듭제곱의 집합의 원소의 개수",
  ability: "problem_solving",
  plan: "(iᵐ)² = (−1)ᵐ 이므로 (iᵐ)², (iⁿ)² 이 가질 수 있는 값은 1 또는 −1 이다. 값의 짝마다 더해 같은 값을 한 번만 센다.",
  why: "지수가 짝수이면 값이 둘뿐임을 알고, 짝마다 더한 값 가운데 같은 것을 묶어 센다.",
  concepts: [3],
  pre: [I_POWERS],
  bundle: "D",
  prompt:
    "집합 $A=\\{@\\mid m, n\\text{은 자연수}\\}$에 대하여 $n(A)$의 값을 구하시오. (단, $i=\\sqrt{-1}$)",
  args: [],
  more: {
    domain: "(iᵐ)²+(iⁿ)² 하나(지수는 자연수 전체)",
    when: "같은 값이 있어 원소가 짝의 수보다 적다.",
    branch: "지수가 자연수 전체",
    load: "값의 짝 넷",
    each: () => [[EVEN, 0]],
    test: () => false,
    // 공용 고르기의 갈래 상한은 count 의 절반이라 count 1 이면 0 이 되어 아무것도 못 고른다 — 2 로 두면 한 문항을 낸다
    count: 2,
    twin: (f, range) => `${f},${range}`,
    // 묶음 D 의 판단(같은 값은 한 원소)을 빼면 값의 짝 넷을 센다
    drop: () => "$4$",
  },
  make(f) {
    const v = valuesM1(f, 0);
    const F = v.F;
    return {
      branch: "지수가 자연수 전체",
      form: 0,
      slots: [EVEN_TEX],
      answer: `$${v.distinct.length}$`,
      steps: [
        "$i^2=-1$이므로 $(i^m)^2=(i^2)^m=(-1)^m$이다. 따라서 $(i^m)^2$, $(i^n)^2$이 가질 수 있는 값은 각각 $1$ 또는 $-1$이다.",
        `$m=n=1$이면 $${F.show("i", "i")}=${gTex(F.f(iPow(1), iPow(1)))}$이고, 값의 짝마다 더하면 $1+1=2$, $1+(-1)=0$, $(-1)+1=0$, $(-1)+(-1)=-2$이다.`,
        `같은 값은 한 원소이므로 서로 다른 값은 $${v.distinct
          .map(gTex)
          .sort((a, b) => Number(a) - Number(b))
          .join(", ")}$의 $${v.distinct.length}$개이다.`,
        `따라서 $n(A)=${v.distinct.length}$이다.`,
      ],
    };
  },
  check(slots) {
    need(String(slots[0]) === EVEN_TEX, "식의 꼴을 읽을 수 없다");
    const fi = EVEN;
    // 지수 m, n 을 1 ~ 12 까지 직접 대어 센다
    const seen = new Set<string>();
    for (let m = 1; m <= 12; m += 1)
      for (let n = 1; n <= 12; n += 1)
        seen.add(key(FORMS[fi]!.f(iPow(m), iPow(n))));
    const F = FORMS[fi]!;
    const firstPair = eq(F.show("i", "i"), parse(gTex(F.f(iPow(1), iPow(1)))));
    return res(seen.size, [firstPair, seen.size]);
  },
});
