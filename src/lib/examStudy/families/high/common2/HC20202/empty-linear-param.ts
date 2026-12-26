/**
 * HC20202 H2 — 문자 a 가 든 일차방정식 C(a)·x = R(a) 의 실수인 해의 집합 A 에 대한 <보기> 셋의 참 거짓(응용 객관식).
 *
 * C(a) = 0 이 되는 a 가 둘(I, E): a = I 이면 우변도 0 이라 0·x = 0 — 모든 실수가 해(무한집합), a = E 이면 0·x = (0 이 아닌
 * 수) — 해가 없다(공집합). 그 밖의 a 는 해가 하나다. <보기>는
 *   ㄱ. a = v₁ 이면 A 는 무한집합 · ㄴ. a = v₂ 이면 A = ∅ · ㄷ. a = v₃ 이면 n(A) = 1
 * 이고 v₁, v₂ 는 I · E 가운데, v₃ 은 I 또는 계수가 0 이 아닌 수다. 흔한 오류: «계수가 0 이면 해가 없다»(I 를 공집합으로) ·
 * «계수가 0 이면 모든 수가 해»(E 를 무한으로) · 양변을 공통인 일차식으로 나누어 a = I 일 때도 해가 하나라고 봄.
 * 오답은 저마다 뒤집은 판단을 모두 적고, 그 판단만 뒤집으면 그 보기가 된다(`audit`).
 *
 * 재검토 HC20202a(막는 흠 1 · 겹침 1 · 결정 2 · 3 · 19): 세 줄의 a 를 모두 다르게 두어(I · E · 계수가 0 이 아닌 수) 적힌
 * 실수 하나가 그 실수를 하는 줄 모두에 걸리게 하고, 서로 반대인 두 규칙(«계수가 0 이면 해가 없다» · «모든 실수가 해»)을
 * 함께 쓴 오답은 만들지 않는다. 같은 식 (a²−4)x=a−2 를 되풀이하던 일곱을 빼고 129 · 132 · 133 만 남겨, 꼴이 다른 식
 * 셋을 더했다. 주어진 a 를 넣어 보기만 하면 되어 난도는 응용이다. 세 줄의 a 가 모두 다르면서 줄마다 오답이 서는 값의
 * 차례는 (I, E, 그 밖) · (E, I, 그 밖)이 바탕이고, 한 줄의 계산 실수(계수를 0 으로 잘못 계산)로 뒤집히는 «그 밖의 값»을
 * ㄱ · ㄴ 에도 두어 (I, 그 밖, 그 밖) · (그 밖, E, I)를 더했다 — 정답은 넷(ㄱ, ㄴ, ㄷ · ㄷ · ㄱ, ㄷ · ㄴ)이다.
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { chooseFour, joinReasons, L, PICKS, pickText, type Cand } from "./pick";
import { LINEAR_AXB } from "./pre";

/** a 의 다항식 [a² 의 계수, a 의 계수, 상수] */
type Poly = readonly [number, number, number];
const at = (p: Poly, a: number) => p[0] * a * a + p[1] * a + p[2];
const signed = (c: number, t: string) =>
  c === 0
    ? ""
    : c > 0
      ? `+${c === 1 && t ? "" : c}${t}`
      : `-${c === -1 && t ? "" : -c}${t}`;
function polyTex(p: Poly) {
  const s = `${p[0] ? signed(p[0], "a^2") : ""}${signed(p[1], "a")}${signed(p[2], "")}`;
  return s.startsWith("+") ? s.slice(1) : s || "0";
}
const paren = (n: number) => (n < 0 ? `(${n})` : `${n}`);
function substTex(p: Poly, a: number) {
  const parts: string[] = [];
  if (p[0])
    parts.push(`${p[0] === 1 ? "" : p[0] === -1 ? "-" : p[0]}${paren(a)}^2`);
  if (p[1])
    parts.push(
      `${p[1] === 1 ? "" : p[1] === -1 ? "-" : p[1]}${p[1] === 1 || p[1] === -1 ? paren(a) : `\\times ${paren(a)}`}`,
    );
  if (p[2]) parts.push(`${p[2]}`);
  return parts
    .map((t, i) => (i === 0 || t.startsWith("-") ? t : `+${t}`))
    .join("");
}
/** 식의 꼴: 계수 C, 우변 R, 무한이 되는 I, 공집합이 되는 E, 계수가 0 이 아닌 R0, 나누는 일차식의 뿌리 */
type Form = {
  C: Poly;
  R: Poly;
  I: number;
  E: number;
  other: number;
  common: Poly;
};
/** [꼴, 수, v₁(1 I · 0 E · 2 그 밖), v₂(1 E · 0 I · 3 둘째 그 밖), v₃(1 I · 0 그 밖)] */
type A = [number, number, number, number, number];
function formOf(f: number, k: number): Form {
  switch (f) {
    // (a² − k²) x = a − k
    case 0:
      return {
        C: [1, 0, -k * k],
        R: [0, 1, -k],
        I: k,
        E: -k,
        other: 0,
        common: [0, 1, -k],
      };
    // (a − p)(a − q) x = a − p, p = k, q = k + 2
    case 1: {
      const p = k;
      const q = k + 2;
      return {
        C: [1, -(p + q), p * q],
        R: [0, 1, -p],
        I: p,
        E: q,
        other: -q,
        common: [0, 1, -p],
      };
    }
    // a(a − k) x = a − k
    case 2:
      return {
        C: [1, -k, 0],
        R: [0, 1, -k],
        I: k,
        E: 0,
        other: -k,
        common: [0, 1, -k],
      };
    // (a² − k²) x = a² + k a — 공통인 일차식은 a + k
    case 3:
      return {
        C: [1, 0, -k * k],
        R: [1, k, 0],
        I: -k,
        E: k,
        other: 0,
        common: [0, 1, k],
      };
    // a(a − k) x = a — 공통인 일차식은 a(I = 0)
    case 4:
      return {
        C: [1, -k, 0],
        R: [0, 1, 0],
        I: 0,
        E: k,
        other: -k,
        common: [0, 1, 0],
      };
    // (a² − k²) x = a + k — 공통인 일차식은 a + k
    default:
      return {
        C: [1, 0, -k * k],
        R: [0, 1, k],
        I: -k,
        E: k,
        other: k + 1,
        common: [0, 1, k],
      };
  }
}
const KS: readonly (readonly number[])[] = [
  [2, 3, 1, 4],
  [1, -1, 2, -3],
  [3, 2, 4, 5],
  [2, 1, 3, 4],
  [2],
  [1],
];
/** 계수와 우변이 모두 0 이 아닌 둘째 «그 밖의 값» */
function other2(f: Form) {
  return [1, 2, -1, -2, 3, -3, 4].find(
    (v) =>
      ![f.I, f.E, f.other].includes(v) && at(f.C, v) !== 0 && at(f.R, v) !== 0,
  )!;
}
function values(f: Form, a1: number, a2: number, a3: number) {
  return [
    a1 === 2 ? f.other : a1 ? f.I : f.E,
    a2 === 3 ? other2(f) : a2 ? f.E : f.I,
    a3 ? f.I : f.other,
  ] as const;
}
/** 값 a 에서 해의 꼴: 0 하나 · 1 공집합 · 2 무한 */
function kindAt(C: Poly, R: Poly, a: number) {
  if (at(C, a) !== 0) return 0;
  return at(R, a) === 0 ? 2 : 1;
}
const truths = (C: Poly, R: Poly, vs: readonly number[]) => [
  kindAt(C, R, vs[0]!) === 2,
  kindAt(C, R, vs[1]!) === 1,
  kindAt(C, R, vs[2]!) === 0,
];
function misText(f: Form, j: number, v: number, l: string) {
  const t = kindAt(f.C, f.R, v);
  // 계수가 0 이 아닌 값: 그 줄의 계수를 0 으로 잘못 계산한 실수(ㄱ 은 우변이 0 일 때 무한 · ㄴ 은 우변이 0 이 아닐 때 공집합)
  if (t === 0 && j < 2)
    return `$a=${v}$일 때 계수 $${at(f.C, v)}$를 $0$으로 잘못 계산하여 ${l}을 옳다고 보았다`;
  if (j === 0)
    return t === 2
      ? `계수가 $0$이면 해가 없다고 보아 ${l}을 틀렸다고 보았다`
      : `계수가 $0$이면 모든 실수가 해라고 보아 우변이 $${at(f.R, v)}$임을 보지 않고 ${l}을 옳다고 보았다`;
  if (j === 1)
    return t === 1
      ? `계수가 $0$이면 모든 실수가 해라고 보아 ${l}을 틀렸다고 보았다`
      : `계수가 $0$이면 해가 없다고 보아 우변도 $0$임을 보지 않고 ${l}을 옳다고 보았다`;
  return t === 0
    ? `$a=${v}$일 때 계수 $${at(f.C, v)}$를 $0$으로 잘못 계산하여 ${l}을 틀렸다고 보았다`
    : `양변을 $${polyTex(f.common)}$로 나누어 $a=${v}$일 때도 해가 하나라고 보아 ${l}을 옳다고 보았다`;
}
/** 그 줄을 뒤집는 실수의 규칙: «해가 없다»(I 를 공집합으로) · «모든 실수가 해»(E 를 무한으로) · 그 밖(한 줄의 계산) */
function ruleOf(f: Form, j: number, v: number) {
  const t = kindAt(f.C, f.R, v);
  if (j < 2 && t !== 0) return t === 2 ? "none" : "all";
  return "line";
}
function choose(f: Form, vs: readonly number[], target: number) {
  const tr = truths(f.C, f.R, vs);
  const want = [0, 1, 2].filter((i) => tr[i]);
  const answer = pickText(want);
  const answerAt = PICKS.findIndex((p) => pickText(p) === answer);
  const cands: Cand[] = [];
  PICKS.forEach((p, k) => {
    if (k === answerAt) return;
    const bad = [0, 1, 2].filter((i) => p.includes(i) !== tr[i]);
    // 서로 반대인 두 규칙을 한 오답에 함께 쓰지 않는다
    const rules = new Set(bad.map((i) => ruleOf(f, i, vs[i]!)));
    if (rules.has("none") && rules.has("all")) return;
    cands.push({
      at: k,
      bad: bad.length,
      text: joinReasons(bad.map((i) => misText(f, i, vs[i]!, L[i]!))),
    });
  });
  return {
    answer,
    tr,
    wrong: chooseFour(answerAt, cands, target).map((x): Wrong => [
      pickText(PICKS[x.at]!),
      x.text,
    ]),
  };
}
function solveText(f: Form, v: number) {
  const c = at(f.C, v);
  const r = at(f.R, v);
  // a=0 이면 대입한 식(0 의 제곱 · 0 을 곱함)을 적지 않고 상수항을 바로 쓴다
  // 우변이 a 하나뿐이면(a(a−k)x=a) 넣은 식을 적지 않는다
  const rightIsA = f.R[0] === 0 && f.R[1] === 1 && f.R[2] === 0;
  const head =
    v === 0
      ? `$a=0$이면 $x$의 계수는 $${c}$, 우변은 $${r}$`
      : `$a=${v}$이면 $x$의 계수는 $${substTex(f.C, v)}=${c}$, 우변은 $${rightIsA ? r : `${substTex(f.R, v)}=${r}`}$`;
  if (c !== 0) {
    const g = (x: number, y: number): number => (y ? g(y, x % y) : Math.abs(x));
    const d = g(r, c) || 1;
    const [nu, de] = [r / d, c / d].map((x, i, arr) =>
      arr[1]! < 0 ? -x : x,
    ) as [number, number];
    const sol =
      de === 1
        ? `${nu}`
        : `${nu < 0 ? "-" : ""}\\dfrac{${Math.abs(nu)}}{${de}}`;
    return `${head}이므로 해는 $x=${sol}$ 하나뿐이다`;
  }
  return r === 0
    ? `${head}이므로 $0\\times x=0$이 되어 모든 실수 $x$가 해이다`
    : `${head}이므로 $0\\times x=${r}$을 만족시키는 $x$가 없다`;
}

export const emptyLinearParam = spec<A>({
  key: "empty-linear-param",
  format: "객관식",
  difficulty: "응용",
  title: "문자가 든 일차방정식의 해의 집합 — 계수가 0 일 때",
  ability: "reasoning",
  plan: "x 의 계수가 0 이 되는 a 를 찾고, 그때 우변이 0 인지(모든 실수 — 무한집합) 아닌지(해 없음 — 공집합)로 가른다.",
  why: "보기마다 a 를 넣어 계수와 우변을 함께 보고, 계수가 0 인 두 값에서 무한집합과 공집합을 가르며, 계수가 0 이 아니면 해가 하나임을 판단해야 한다.",
  concepts: [1, 3],
  pre: [LINEAR_AXB],
  prompt:
    "집합 $A=\\{x\\mid (@)x=@,\\ x\\text{는 실수}\\}$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $a=@$이면 $A$는 무한집합이다.\nㄴ. $a=@$이면 $A=\\varnothing$이다.\nㄷ. $a=@$이면 $n(A)=1$이다.",
  args: [],
  more: {
    domain:
      "꼴 여섯((a²−k²)x=a−k · (a−p)(a−q)x=a−p · a(a−k)x=a−k · (a²−k²)x=a²+ka · a(a−k)x=a · (a²−k²)x=a+k) — 한 식에 한 문항",
    when: "옳은 보기가 하나 이상이고, 세 줄의 a 가 모두 다르다.",
    branch: "옳은 보기가 하나 / 둘 이상",
    load: "보기 셋",
    // 옛 129 · 132 · 133 을 그대로 두고, 꼴이 다른 식 셋을 더한다
    each: (): A[] => [
      [1, 0, 1, 1, 0],
      [2, 0, 0, 0, 0],
      [0, 0, 1, 1, 0],
      [4, 0, 0, 0, 0],
      [5, 0, 1, 3, 0],
      [3, 0, 2, 1, 1],
    ],
    test: (fi, i, a1, a2, a3) => {
      const f = formOf(fi, KS[fi]![i]!);
      const vs = values(f, a1, a2, a3);
      const tr = truths(f.C, f.R, vs);
      return (
        (!tr.some(Boolean) && "옳은 보기가 없음") ||
        (f.I === f.E && "두 값이 같음") ||
        (new Set(vs).size < 3 && "세 줄의 a 가 같은 것이 있음") ||
        // 계수를 0 으로 잘못 계산한 실수가 그 줄을 뒤집으려면 ㄱ 은 우변이 0, ㄴ 은 우변이 0 이 아니어야 한다
        (kindAt(f.C, f.R, vs[0]) === 0 &&
          at(f.R, vs[0]) !== 0 &&
          "ㄱ 의 계산 실수가 보기를 안 뒤집음") ||
        (kindAt(f.C, f.R, vs[1]) === 0 &&
          at(f.R, vs[1]) === 0 &&
          "ㄴ 의 계산 실수가 보기를 안 뒤집음") ||
        (kindAt(f.C, f.R, f.other) !== 0 && "셋째 값의 계수가 0")
      );
    },
    count: 6,
    // 수(k)는 판단을 바꾸지 않는다 — 꼴과 보기의 값이 열쇠
    twin: (f, _i, a1, a2, a3) => `${f}|${a1}${a2}${a3}`,
    audit: (fi, i, a1, a2, a3) => {
      const f = formOf(fi, KS[fi]![i]!);
      const vs = values(f, a1, a2, a3);
      const { wrong, tr } = choose(f, vs, (fi + i + a1 + 2 * a2 + a3) % 5);
      if (wrong.length !== 4) return "오답이 넷이 아니다";
      for (const [w, why] of wrong) {
        const flipped = L.map((l) =>
          new RegExp(`${l}을 (옳다|틀렸다)`).test(String(why)),
        );
        const got = pickText([0, 1, 2].filter((k) => tr[k] !== flipped[k]));
        if (got !== w) return `오답 ${w}의 설명대로 고치면 ${got}이다`;
        // 적힌 규칙을 모든 줄에 적용한다: 같은 규칙으로 뒤집히는 줄은 모두 뒤집혀 있어야 하고, 반대인 규칙은 함께 쓰지 않는다
        const rules = new Set(
          [0, 1, 2].filter((k) => flipped[k]).map((k) => ruleOf(f, k, vs[k]!)),
        );
        if (rules.has("none") && rules.has("all"))
          return `오답 ${w}가 서로 반대인 두 규칙을 함께 쓴다`;
        for (const k of [0, 1, 2])
          if (
            !flipped[k] &&
            ruleOf(f, k, vs[k]!) !== "line" &&
            rules.has(ruleOf(f, k, vs[k]!))
          )
            return `오답 ${w}의 규칙을 ${L[k]}에도 적용하면 보기가 달라진다`;
      }
      return false;
    },
  },
  make(fi, i, a1, a2, a3) {
    const f = formOf(fi, KS[fi]![i]!);
    const vs = values(f, a1, a2, a3);
    const { answer, wrong, tr } = choose(
      f,
      vs,
      (fi + i + a1 + 2 * a2 + a3) % 5,
    );
    const judge = (j: number) => (tr[j] ? "옳다" : "옳지 않다");
    const tell = (v: number) =>
      kindAt(f.C, f.R, v) === 0
        ? "원소가 하나이다"
        : kindAt(f.C, f.R, v) === 2
          ? "무한집합이다"
          : "공집합이다";
    const say = [tell, tell, tell];
    return {
      branch:
        tr.filter(Boolean).length === 1
          ? "옳은 보기가 하나"
          : "옳은 보기가 둘 이상",
      slots: [polyTex(f.C), polyTex(f.R), ...vs],
      answer,
      steps: [
        `$x$의 계수 $${polyTex(f.C)}$가 $0$인지, 그때 우변이 $0$인지를 보기의 값마다 따진다.`,
        ...vs.map((v, j) =>
          j > 0 && vs.indexOf(v) < j
            ? `${L[j]}. ${L[vs.indexOf(v)]}에서 본 것처럼 $a=${v}$이면 $A$는 ${say[j]!(v)}. ${L[j]}은 ${judge(j)}.`
            : `${L[j]}. ${solveText(f, v)}. 따라서 $A$는 ${say[j]!(v)}. ${L[j]}은 ${judge(j)}.`,
        ),
        `따라서 옳은 것은 ${answer}이다.`,
      ],
      wrong,
    };
  },
  check(slots) {
    need(slots.length === 5);
    const read = (t: string): Poly => {
      need(
        /^[+-]?\d*(?:a\^2|a)?(?:[+-]\d*(?:a\^2|a)?)*$/.test(t),
        "식을 읽을 수 없다",
      );
      const co = [0, 0, 0];
      for (const m of String(t).matchAll(/([+-]?)(\d*)(a\^2|a)?/g)) {
        if (!m[0]) continue;
        const deg = m[3] === "a^2" ? 0 : m[3] === "a" ? 1 : 2;
        need(deg < 2 || m[2] !== "");
        co[deg]! += (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1);
      }
      return co as unknown as Poly;
    };
    const C = read(String(slots[0]));
    const R = read(String(slots[1]));
    const vs = slots.slice(2).map(int);
    need(C[0] !== 0);
    const tr = truths(C, R, vs);
    const answer = pickText([0, 1, 2].filter((k) => tr[k]));
    need(answer.length > 0);
    // 보기마다 그 값에서의 계수와 우변
    return res(answer, ...vs.flatMap((v) => [v, at(C, v), at(R, v)]));
  },
});
