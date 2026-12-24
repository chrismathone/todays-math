/**
 * HC20201 A4 — i 의 거듭제곱으로 만든 집합의 원소를 모두 찾아 합을 구한다(응용 단답형 · 공통수학1 HC10204 통합).
 * iⁿ 은 네 번마다 되풀이되므로 n=1, 2, 3, 4 만 보면 되고, 같은 값은 한 원소다.
 */
import { E, eq, need, res } from "../../check";
import { spec } from "../../spec";
import {
  g,
  gAdd,
  gTex,
  iPow,
  keyOf,
  setOf,
  span,
  type Gauss,
} from "../sets/core";
import { I_POWERS } from "./pre";

/** 식 ±iᵃⁿ ± iᵇⁿ (± iᶜⁿ) — 항마다 부호 × 지수의 배수(1 ~ 4), 0 은 항이 없음. 첫 항은 늘 +. */
type A = [number, number, number];
const valueAt = (terms: readonly number[], n: number): Gauss =>
  terms
    .filter((t) => t !== 0)
    .map((t) => {
      const z = iPow(Math.abs(t) * n);
      return t > 0 ? z : g(-z.re, -z.im);
    })
    .reduce(gAdd, g(0));
/** n=1 ~ 4 의 값(겹침 포함) */
export const valuesA4 = (...terms: readonly number[]) =>
  span(1, 4).map((n) => valueAt(terms, n));
export const setA4 = (...terms: readonly number[]) =>
  setOf(valuesA4(...terms)).set as Gauss[];
const asG = (e: unknown): Gauss =>
  typeof e === "number" ? g(e) : (e as Gauss);
const total = (...terms: readonly number[]) =>
  setA4(...terms)
    .map(asG)
    .reduce(gAdd, g(0));
const termTex = (t: number, first: boolean) =>
  `${t < 0 ? "-" : first ? "" : "+"}i^{${Math.abs(t) === 1 ? "" : Math.abs(t)}n}`;
export const exprA4 = (...terms: readonly number[]) =>
  terms
    .filter((t) => t !== 0)
    .map((t, k) => termTex(t, k === 0))
    .join("");
const elTex = (e: unknown) => gTex(asG(e));
/** 원소를 더하는 식 — 실수부와 허수부가 함께 있는 원소는 괄호로 묶고, 음수인 홑원소는 «-»로 잇는다 */
const sumOf = (xs: readonly string[]) =>
  xs
    .map((x, k) => {
      const compound = /.[+-]/.test(x);
      if (k === 0) return x;
      if (compound) return `+(${x})`;
      return x.startsWith("-") ? x : `+${x}`;
    })
    .join("");
/** n 에 수를 넣은 식 — i^{1} 은 i 로 적는다. 검산도 이 꼴로 해설의 «식=값»을 찾는다. */
export const atN = (terms: readonly number[], n: number) =>
  terms
    .filter((t) => t !== 0)
    .map((t, k) => {
      const e = Math.abs(t) * n;
      return `${t < 0 ? "-" : k === 0 ? "" : "+"}${e === 1 ? "i" : `i^{${e}}`}`;
    })
    .join("");

export const powersOfIRoster = spec<A>({
  key: "powers-of-i-roster",
  format: "단답형",
  difficulty: "응용",
  title: "i의 거듭제곱으로 만든 집합",
  ability: "understanding",
  plan: "i의 거듭제곱이 네 번마다 되풀이됨을 이용하여 n=1, 2, 3, 4일 때의 값을 구하고, 같은 값은 한 원소로 본다.",
  why: "되풀이되는 값을 빠짐없이 찾고 겹치는 값을 한 번만 세어야 한다.",
  concepts: [6, 3],
  pre: [I_POWERS],
  prompt: [
    "집합 $A=\\{@\\mid n\\text{은 자연수}\\}$의 모든 원소의 합을 구하시오. (단, $i=\\sqrt{-1}$)",
  ],
  args: [],
  more: {
    domain: "항 둘 · 셋, 지수는 n 의 1 ~ 4 배, 첫 항 밖의 항은 부호가 + 또는 −",
    when: "원소가 셋 이상이고 n=1 ~ 4 의 값 가운데 겹치는 것이 있어(같은 값은 한 원소) 겹친 값을 다시 더한 합이 정답과 다르다. 합이 0 이 아니다.",
    branch: "항 둘 / 항 셋 × 덧셈만 / 뺄셈이 있음",
    load: "항 셋 이하",
    each: () => {
      const out: A[] = [];
      const signed = [1, 2, 3, 4].flatMap((e) => [e, -e]);
      for (const a of [1, 2, 3])
        for (const b of signed)
          for (const c of [0, ...signed])
            if (Math.abs(b) > a && (c === 0 || Math.abs(c) > Math.abs(b)))
              out.push([a, b, c]);
      return out;
    },
    test: (a, b, c) => {
      const set = setA4(a, b, c);
      const all = valuesA4(a, b, c).reduce(gAdd, g(0));
      const t = total(a, b, c);
      return (
        (set.length < 2 && "원소가 둘보다 적음") ||
        (set.length === 4 && "겹치는 값이 없음") ||
        (keyOf(all) === keyOf(t) && "겹친 값을 다시 더해도 같음") ||
        (keyOf(t) === "0" && "합이 0") ||
        // 주기를 끝까지 보았는지가 답에 드러나게 — n=3 까지만 보아도 같은 집합이면 쓰지 않는다(검토 89).
        (setOf(valuesA4(a, b, c).slice(0, 3)).set.length === set.length &&
          "n=3 까지만 보아도 같음") ||
        // 0 이 원소이면 0 을 빠뜨려도 합이 같다(검토 5).
        (set.map(asG).some((v) => v.re === 0 && v.im === 0) && "0 이 원소")
      );
    },
    count: 8,
    // 같은 집합(또는 부호만 다른 집합)을 내는 식은 같은 문항
    twin: (a, b, c) => {
      const set = setA4(a, b, c);
      const neg = set.map(asG).map((v) => g(-v.re, -v.im));
      return [keyOf(setOf(set)), keyOf(setOf(neg))].sort()[0];
    },
    same: (a, b, c) => [`ipow:${keyOf(setOf(setA4(a, b, c)))}`],
  },
  make(a, b, c) {
    const ex = exprA4(a, b, c);
    const vs = valuesA4(a, b, c);
    const set = setA4(a, b, c);
    const t = total(a, b, c);
    return {
      branch: `항 ${c ? "셋" : "둘"} · ${b < 0 || c < 0 ? "뺄셈이 있음" : "덧셈만"}`,
      slots: [ex],
      answer: `$${gTex(t)}$`,
      steps: [
        `$i$의 거듭제곱은 $i$, $-1$, $-i$, $1$이 차례로 되풀이되므로 $n=1$, $2$, $3$, $4$일 때의 값만 구하면 된다.`,
        `차례로 넣으면 ${vs.map((v, k) => `$n=${k + 1}$일 때 $${atN([a, b, c], k + 1)}=${gTex(v)}$`).join(", ")}이다.`,
        `같은 값은 한 번만 원소로 쓰므로 $A=\\{${set.map(elTex).join(", ")}\\}$이다.`,
        `따라서 $A$의 모든 원소의 합은 $${sumOf(set.map(elTex))}=${gTex(t)}$이다.`,
      ],
    };
  },
  check([ex]) {
    const terms = [...ex.matchAll(/([+-]?)i\^\{(\d*)n\}/g)].map(
      (m) => (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1),
    );
    need(terms.length >= 2 && ex.replace(/([+-]?)i\^\{(\d*)n\}/g, "") === "");
    const vs = span(1, 4).map((n) => valueAt(terms, n));
    const set = setOf(vs).set.map(asG);
    need(set.length >= 2 && set.length < 4);
    const t = set.reduce(gAdd, g(0));
    // n 마다 «식=값»을 해설에서 식의 글로 찾는다(다른 식이 같은 값의 모임을 낼 수 있다).
    const per = vs.map((v, k) => eq(atN(terms, k + 1), E(gTex(v))));
    return res(E(gTex(t)), [...per, E(gTex(t))]);
  },
});
