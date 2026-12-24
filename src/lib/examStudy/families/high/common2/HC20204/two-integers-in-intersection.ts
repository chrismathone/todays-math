/**
 * HC20204 T4 — A={x | (x−a)(x−k)≤0}(꼴 0) 또는 <0(꼴 1), B={x | (x−s)(x−t)≤0} 에서 A∩B 에 속하는 정수가 꼭
 * n 개(2 ~ 4)가 되도록 하는 실수 a 의 값의 범위(심화상 단답형 · 묶음 I).
 *
 * 판단 둘이 얽힌다: ① a 와 k 의 크기로 A 의 모양이 갈린다(a<k · a=k · a>k) ② A 와 B 의 끝이 닫혔는지 열렸는지가
 * 들어오는 정수와 a 의 범위의 끝을 정한다. 꼴 0 은 A 가 닫히고 꼴 1 은 열린다 — 꼴이 갈래다. B 는 늘 닫혀 있다
 * (열린 B 를 닫힌 것으로 잘못 읽으면 정수가 늘기만 해 답이 그대로인 문항이 대부분이라, 끝의 판단이 답을 바꾸도록).
 * 고르는 문항은 a<k 쪽과 a>k 쪽 모두 범위가 있고, B 의 한 끝 이상이 «들어오면 안 되는 정수»가 되어(B 를 열린
 * 것으로 읽으면 범위가 끝없이 열린다) A 의 끝이나 B 의 끝을 반대로 읽으면 답이 달라진다.
 * 설계표는 «정수가 꼭 둘»이다. 평행이동 · 뒤집기를 지우면 둘인 문항은 넷뿐이라, 개수 n 을 2 ~ 4 로 넓혔다.
 * 같은 문항의 열쇠는 꼴 · n · B 의 끝이 걸리는 모양(한쪽 · 양쪽)이다 — 걸리지 않는 B 의 끝은 어디에 있든 답이 같다.
 * 검산은 A 를 구간으로 바꾸지 않고, 반 눈금마다의 a 에 대해 −40 ~ 40 의 정수 x 를 두 이차식에 넣어 센다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, signed, span } from "./sets";

const KEY = "two-integers-in-intersection";
/** [꼴, n, k, s, t] */
type Args = [form: number, n: number, k: number, s: number, t: number];

/** 정수 끝을 가진 a 의 범위 조각 */
type Piece = { lo: number; hi: number; loC: boolean; hiC: boolean };
const piece = (p: Piece) => `$${p.lo}${p.loC ? "\\le " : "<"}a${p.hiC ? "\\le " : "<"}${p.hi}$`;
const say = (ps: readonly (Piece | null)[]) =>
  ps
    .filter((p): p is Piece => p !== null)
    .sort((x, y) => x.lo - y.lo)
    .map(piece)
    .join(" 또는 ") || "없음";

/**
 * 저작 쪽의 길: 끝이 닫혔는지로 A, B 에 드는 정수의 끝을 정하고 a 의 범위를 바로 쓴다.
 * aClosed · bClosed 를 뒤집으면 흔한 오류(끝을 반대로 읽음)가 된다.
 */
function sides(n: number, k: number, s: number, t: number, aClosed: boolean, bClosed: boolean) {
  const bLo = bClosed ? s : s + 1;
  const bHi = bClosed ? t : t - 1;
  // a<k: A 의 오른쪽 끝 k. 가장 큰 n 개 top−n+1 … top 이 들고 top−n 은 들지 않아야 한다.
  // top−n 이 B 에 없으면 a 를 아무리 작게 해도 정수가 n 개라 범위가 끝없이 열린다 — 그런 쪽은 쓰지 않는다.
  const top = Math.min(aClosed ? k : k - 1, bHi);
  const left: Piece | null =
    top - n >= bLo
      ? { lo: top - n, hi: top - n + 1, loC: !aClosed, hiC: aClosed }
      : null;
  // a>k: A 의 왼쪽 끝 k. 가장 작은 n 개 bottom … bottom+n−1 이 들고 bottom+n 은 들지 않아야 한다.
  const bottom = Math.max(aClosed ? k : k + 1, bLo);
  const right: Piece | null =
    bottom + n <= bHi
      ? { lo: bottom + n - 1, hi: bottom + n, loC: aClosed, hiC: !aClosed }
      : null;
  return { left, right, top, bottom, bLo, bHi };
}
const answerOf = (form: number, n: number, k: number, s: number, t: number) => {
  const { left, right } = sides(n, k, s, t, form === 0, true);
  return say([left, right]);
};
export function errorsT4(form: number, n: number, k: number, s: number, t: number) {
  const { left, right } = sides(n, k, s, t, form === 0, true);
  const flipA = sides(n, k, s, t, form !== 0, true);
  const flipB = sides(n, k, s, t, form === 0, false);
  return {
    noLeft: say([right]),
    noRight: say([left]),
    flipA: say([flipA.left, flipA.right]),
    flipB: say([flipB.left, flipB.right]),
  };
}
/** B 의 끝이 «들어오면 안 되는 정수»로 걸리는 쪽의 수(0 ~ 2) */
function binds(n: number, k: number, s: number, t: number, aClosed: boolean) {
  const { top, bottom } = sides(n, k, s, t, aClosed, true);
  return Number(top - n === s) + Number(bottom + n === t);
}

function check(slots: readonly string[], form: number) {
  const [k1, k2, p, q, n] = slots.map(int) as [number, number, number, number, number];
  // 다른 길: a 마다 −40 ~ 40 의 정수 x 를 두 부등식에 넣어 A∩B 의 정수를 센다.
  const inA = (x: number, a: number) => {
    const v = x * x - (a + k1) * x + k2 * a;
    return form === 0 ? v <= 1e-9 : v < -1e-9;
  };
  const inB = (x: number) => x * x + p * x + q <= 0;
  const xs = span(-40, 40).filter(inB);
  need(xs.length > 0 && xs.length < 40, "B 가 구간이 아닙니다.");
  // B 의 양 끝(근의 공식) — 정수가 아니면 이 꼴의 문항이 아니다.
  const D = p * p - 4 * q;
  need(D > 0, "B 가 구간이 아닙니다.");
  const ends0 = [(-p - Math.sqrt(D)) / 2, (-p + Math.sqrt(D)) / 2];
  need(ends0.every((e) => Math.abs(e - Math.round(e)) < 1e-9), "B 의 끝이 정수가 아닙니다.");
  const [s, t] = ends0.map(Math.round) as [number, number];
  // A 의 끝은 a 와 k 라 정수 x 의 드나듦은 a 가 정수를 지날 때만 바뀐다 — 정수와 그 사이 한 점으로 본다.
  const grid = span(-60, 60).map((j) => j / 2);
  const good = grid.map((a) => xs.filter((x) => inA(x, a)).length === n);
  need(!good[0] && !good.at(-1));
  const ps: Piece[] = [];
  for (let i = 0; i < grid.length; i++) {
    if (!good[i] || (i > 0 && good[i - 1])) continue;
    let j = i;
    while (good[j + 1]) j++;
    // grid[i]..grid[j] 가 한 조각. 끝이 정수이면 닫힌 끝, 반 눈금이면 그 바깥 정수가 열린 끝이다.
    const lo = Number.isInteger(grid[i]!) ? grid[i]! : grid[i]! - 0.5;
    const hi = Number.isInteger(grid[j]!) ? grid[j]! : grid[j]! + 0.5;
    ps.push({ lo, hi, loC: Number.isInteger(grid[i]!), hiC: Number.isInteger(grid[j]!) });
    i = j;
  }
  need(ps.length > 0);
  return res(say(ps), ...ps.flatMap((x) => [x.lo, x.hi]), s, t, k1);
}

export const twoIntegersInIntersection = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화상",
  title: "교집합에 속하는 정수의 개수로 정하는 범위",
  ability: "reasoning",
  plan: "a 와 k 의 크기로 A 를 나누고, 경우마다 A∩B 에 드는 정수를 끝이 닫혔는지 보고 정한 뒤 그 정수만 들도록 a 의 범위를 구한다.",
  why: "A 의 모양이 a 와 k 의 크기에 따라 바뀌고, A 와 B 의 끝이 닫혔는지에 따라 들어오는 정수와 a 의 범위의 끝이 함께 바뀐다.",
  concepts: [2, 7],
  pre: ["h1-02-26-c1"],
  bundle: "I",
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid x^2-(a+@)x+@a\\le 0\\}$, $B=\\{x\\mid x^2+@x+@\\le 0\\}$에 대하여 $A\\cap B$에 속하는 정수가 $@$개일 때, 실수 $a$의 값의 범위를 구하시오.",
    "두 집합 $A=\\{x\\mid x^2-(a+@)x+@a<0\\}$, $B=\\{x\\mid x^2+@x+@\\le 0\\}$에 대하여 $A\\cap B$에 속하는 정수가 $@$개일 때, 실수 $a$의 값의 범위를 구하시오.",
  ],
  args: [],
  more: {
    domain: "n 은 2 ~ 4, k 는 −4 ~ 5 에서 |k|≥2, s<t 는 −9 ~ 12 의 정수로 |s+t|≥2, st≠0",
    when: "a<k 쪽과 a>k 쪽 모두 범위가 있고, B 의 끝이 한쪽 이상 걸리며, 한쪽을 빠뜨리거나 A 의 끝이나 B 의 끝을 반대로 읽은 범위가 정답과 다르다.",
    branch: "A 가 닫힘 / A 가 열림",
    load: "경우 셋(a<k · a=k · a>k), 끝 넷",
    each: () => {
      const out: Args[] = [];
      for (const form of [0, 1])
        for (const n of [2, 3, 4])
          for (const k of span(-4, 5).filter((y) => Math.abs(y) >= 2))
            for (const s of span(-9, 12))
              for (const t of span(s + 3, 12)) if (Math.abs(s + t) >= 2 && s * t !== 0) out.push([form, n, k, s, t]);
      return spread(out, KEY).slice(0, 6000);
    },
    test: (form, n, k, s, t) => {
      const { left, right } = sides(n, k, s, t, form === 0, true);
      if (!left || !right) return "한쪽의 범위가 없다";
      if (!binds(n, k, s, t, form === 0)) return "B 의 끝이 걸리지 않는다";
      if (Math.abs(s * t) > 60) return "B 의 상수항이 크다";
      const right_ = answerOf(form, n, k, s, t);
      for (const [name, v] of Object.entries(errorsT4(form, n, k, s, t)))
        if (v === right_) return `오류 «${name}»의 범위가 정답과 같다`;
      return loose(build(form, n, k, s, t), (x, f) => check(x, f));
    },
    count: 10,
    twin: (...x) => canon(...x),
    same: (...x) => [`Itwo:${canon(...x)}`],
    // 묶음 I 에 더하는 판단 «a 와 k 의 크기로 나눔» — 빼면 a<k 쪽만 남는다
    drop: (...x) => errorsT4(...x).noRight,
    audit: (...x) => {
      const c = build(...x);
      if (check(c.slots!.map(String), c.form!).answer !== answerOf(...x)) return "정수를 넣어 센 범위가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

/** 평행이동 · 뒤집기를 지운 열쇠 — 꼴, n, B 의 끝이 걸리는 쪽의 수(뒤집으면 왼쪽 · 오른쪽이 바뀐다) */
function canon(form: number, n: number, k: number, s: number, t: number): string {
  return `${form}|${n}|${binds(n, k, s, t, form === 0)}`;
}
const factor = (r: number) => (r < 0 ? `(x+${-r})` : `(x-${r})`);
const ints = (lo: number, hi: number) =>
  hi - lo <= 3 ? span(lo, hi).map((x) => `$${x}$`).join(", ") : `$${lo}$, $${lo + 1}$, $\\ldots$, $${hi}$`;

function build(form: number, n: number, k: number, s: number, t: number): HighCase {
  const aClosed = form === 0;
  const { left, right, top, bottom, bLo, bHi } = sides(n, k, s, t, aClosed, true);
  const le = aClosed ? "\\le" : "<";
  const answer = answerOf(form, n, k, s, t);
  return {
    branch: aClosed ? "A 가 닫힘" : "A 가 열림",
    form,
    slots: [k, k, -(s + t), s * t, n],
    answer,
    steps: [
      `$x^2-(a${signed(k)})x${signed(k)}a${le} 0$에서 $(x-a)${factor(k)}${le} 0$이다. $x^2${signed(-(s + t))}x${signed(s * t)}\\le 0$에서 $${factor(s)}${factor(t)}\\le 0$이므로 $B$는 $${s}\\le x\\le ${t}$인 실수 전체의 집합이고, $B$에 속하는 정수는 ${ints(bLo, bHi)}이다.`,
      `(i) $a<${k}$이면 $A=\\{x\\mid a${le} x${le} ${k}\\}$이다. $A\\cap B$에 속하는 정수가 $${n}$개이려면 ${ints(top - n + 1, top)}은 속하고 $${top - n}$은 속하지 않아야 하므로 ${piece(left!)}이다.`,
      `(ii) $a=${k}$이면 ${aClosed ? `$A$의 원소는 $${k}$ 하나뿐이므로` : "$A=\\varnothing$이므로"} $A\\cap B$에 속하는 정수가 $${n}$개가 될 수 없다.`,
      `(iii) $a>${k}$이면 $A=\\{x\\mid ${k}${le} x${le} a\\}$이다. $A\\cap B$에 속하는 정수가 $${n}$개이려면 ${ints(bottom, bottom + n - 1)}은 속하고 $${bottom + n}$은 속하지 않아야 하므로 ${piece(right!)}이다.`,
      `따라서 구하는 범위는 ${answer}이다.`,
    ],
  };
}
