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
 *
 * 재검토 HC20204a(결정 11 · 붙임 2 의 1): 열 문항 모두 «A 에 속하는 정수가 n 개»로만 풀어도 정답이 나와 B 가 답에 쓰이지
 * 않았다. 붙임의 표대로 B 의 한쪽 끝을 당겨, 한쪽의 범위는 B 의 끝이 막아 «a≤…» 처럼 끝없이 열린다(그 쪽은 B 에 속하는 정수가
 * 그 끝에서 그치므로 a 를 더 옮겨도 정수가 늘지 않는다). B 를 빼고 센 범위가 정답과 같은 조건은 거른다. 같은 문항의 열쇠는
 * 평행이동 · 뒤집기를 지운 꼴 · n · (k−s, t−k) 로 바꾸었다 — 그래서 서로 뒤집은 꼴인 270 · 275 · 276 을 뺐다(268 · 273 · 274 를
 * 남김). B 의 상수항이 0 이거나 x 의 계수가 ±1 인 식도 바르게 쓴다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { loose, signed, span } from "./sets";

const KEY = "two-integers-in-intersection";
/** [꼴, n, k, s, t] */
type Args = [form: number, n: number, k: number, s: number, t: number];

/** 정수 끝을 가진 a 의 범위 조각 */
type Piece = {
  lo: number | null;
  hi: number | null;
  loC: boolean;
  hiC: boolean;
};
const piece = (p: Piece) =>
  p.lo === null
    ? `$a${p.hiC ? "\\le " : "<"}${p.hi}$`
    : p.hi === null
      ? `$a${p.loC ? "\\ge " : ">"}${p.lo}$`
      : `$${p.lo}${p.loC ? "\\le " : "<"}a${p.hiC ? "\\le " : "<"}${p.hi}$`;
const say = (ps: readonly (Piece | null)[]) =>
  ps
    .filter((p): p is Piece => p !== null)
    .sort((x, y) => (x.lo ?? -Infinity) - (y.lo ?? -Infinity))
    .map(piece)
    .join(" 또는 ") || "없음";

/**
 * 저작 쪽의 길: 끝이 닫혔는지로 A, B 에 드는 정수의 끝을 정하고 a 의 범위를 바로 쓴다.
 * aClosed · bClosed 를 뒤집으면 흔한 오류(끝을 반대로 읽음)가 된다.
 */
function sides(
  n: number,
  k: number,
  s: number,
  t: number,
  aClosed: boolean,
  bClosed: boolean,
) {
  const bLo = bClosed ? s : s + 1;
  const bHi = bClosed ? t : t - 1;
  // a<k: A 의 오른쪽 끝 k. 가장 큰 n 개 top−n+1 … top 이 들고 top−n 은 들지 않아야 한다.
  // top−n 이 B 에 없으면 a 를 아무리 작게 해도 정수가 n 개라 범위가 끝없이 열린다 — 그런 쪽은 쓰지 않는다.
  // top−n+1 이 B 에 드는 가장 작은 정수이면 top−n 은 a 와 관계없이 B 밖이라 아래로 끝없이 열린다(B 의 끝이 막는 쪽).
  const top = Math.min(aClosed ? k : k - 1, bHi);
  const left: Piece | null =
    top - n >= bLo
      ? { lo: top - n, hi: top - n + 1, loC: !aClosed, hiC: aClosed }
      : top - n + 1 === bLo
        ? { lo: null, hi: top - n + 1, loC: false, hiC: aClosed }
        : null;
  // a>k: A 의 왼쪽 끝 k. 가장 작은 n 개 bottom … bottom+n−1 이 들고 bottom+n 은 들지 않아야 한다.
  const bottom = Math.max(aClosed ? k : k + 1, bLo);
  const right: Piece | null =
    bottom + n <= bHi
      ? { lo: bottom + n - 1, hi: bottom + n, loC: aClosed, hiC: !aClosed }
      : bottom + n - 1 === bHi
        ? { lo: bottom + n - 1, hi: null, loC: aClosed, hiC: false }
        : null;
  return { left, right, top, bottom, bLo, bHi };
}
const answerOf = (form: number, n: number, k: number, s: number, t: number) => {
  const { left, right } = sides(n, k, s, t, form === 0, true);
  return say([left, right]);
};
export function errorsT4(
  form: number,
  n: number,
  k: number,
  s: number,
  t: number,
) {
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
/** B 를 보지 않고 «A 에 속하는 정수가 n 개»로만 센 범위 */
const withoutB = (form: number, n: number, k: number) => {
  const { left, right } = sides(n, k, -1000, 1000, form % 2 === 0, true);
  return say([left, right]);
};

function check(slots: readonly string[], form: number) {
  const v = slots.map(int);
  const [k1, k2, p] = v as [number, number, number];
  const [q, n] = form >= 2 ? [0, v[3]!] : [v[3]!, v[4]!];
  // 다른 길: a 마다 −40 ~ 40 의 정수 x 를 두 부등식에 넣어 A∩B 의 정수를 센다.
  const inA = (x: number, a: number) => {
    const w = x * x - (a + k1) * x + k2 * a;
    return form % 2 === 0 ? w <= 1e-9 : w < -1e-9;
  };
  const inB = (x: number) => x * x + p * x + q <= 0;
  const xs = span(-40, 40).filter(inB);
  need(xs.length > 0 && xs.length < 40, "B 가 구간이 아닙니다.");
  // B 의 양 끝(근의 공식) — 정수가 아니면 이 꼴의 문항이 아니다.
  const D = p * p - 4 * q;
  need(D > 0, "B 가 구간이 아닙니다.");
  const ends0 = [(-p - Math.sqrt(D)) / 2, (-p + Math.sqrt(D)) / 2];
  need(
    ends0.every((e) => Math.abs(e - Math.round(e)) < 1e-9),
    "B 의 끝이 정수가 아닙니다.",
  );
  const [s, t] = ends0.map(Math.round) as [number, number];
  // A 의 끝은 a 와 k 라 정수 x 의 드나듦은 a 가 정수를 지날 때만 바뀐다 — 정수와 그 사이 한 점으로 본다.
  const grid = span(-60, 60).map((j) => j / 2);
  const good = grid.map((a) => xs.filter((x) => inA(x, a)).length === n);
  const ps: Piece[] = [];
  for (let i = 0; i < grid.length; i++) {
    if (!good[i] || (i > 0 && good[i - 1])) continue;
    let j = i;
    while (good[j + 1]) j++;
    // grid[i]..grid[j] 가 한 조각. 끝이 정수이면 닫힌 끝, 반 눈금이면 그 바깥 정수가 열린 끝이다. 눈금의 끝까지 이어지면
    // 그쪽은 끝이 없다.
    const lo =
      i === 0 ? null : Number.isInteger(grid[i]!) ? grid[i]! : grid[i]! - 0.5;
    const hi =
      j === grid.length - 1
        ? null
        : Number.isInteger(grid[j]!)
          ? grid[j]!
          : grid[j]! + 0.5;
    ps.push({
      lo,
      hi,
      loC: Number.isInteger(grid[i]!),
      hiC: Number.isInteger(grid[j]!),
    });
    i = j;
  }
  need(ps.length > 0 && ps.some((x) => x.lo !== null || x.hi !== null));
  const ends = ps
    .flatMap((x) => [x.lo, x.hi])
    .filter((e): e is number => e !== null);
  return res(say(ps), ...ends, s, t, k1);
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
    "두 집합 $A=\\{x\\mid x^2-(a+@)x+@a\\le 0\\}$, $B=\\{x\\mid x^2+@x\\le 0\\}$에 대하여 $A\\cap B$에 속하는 정수가 $@$개일 때, 실수 $a$의 값의 범위를 구하시오.",
    "두 집합 $A=\\{x\\mid x^2-(a+@)x+@a<0\\}$, $B=\\{x\\mid x^2+@x\\le 0\\}$에 대하여 $A\\cap B$에 속하는 정수가 $@$개일 때, 실수 $a$의 값의 범위를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "n 은 2 ~ 4, k 는 −4 ~ 5 에서 |k|≥2, s<t 는 −9 ~ 12 의 정수로 |s+t|≥2, st≠0",
    when: "a<k 쪽과 a>k 쪽 모두 범위가 있고, B 의 끝이 한쪽 이상 걸리며, 한쪽을 빠뜨리거나 A 의 끝이나 B 의 끝을 반대로 읽은 범위가 정답과 다르다.",
    branch: "A 가 닫힘 / A 가 열림",
    load: "경우 셋(a<k · a=k · a>k), 끝 넷",
    // 붙임의 표대로 B 를 바꾼 일곱(267 ~ 269 · 271 ~ 274). 270 · 275 · 276 은 268 · 273 · 274 를 뒤집은 꼴이라 뺐다.
    each: (): Args[] => [
      [1, 2, 4, 1, 6],
      [0, 4, 2, -1, 6],
      [1, 3, -3, -6, 5],
      [1, 2, -2, -6, 0],
      [0, 3, 2, 0, 9],
      [1, 4, 4, 0, 9],
      [0, 2, -4, -5, -2],
    ],
    test: (form, n, k, s, t) => {
      const { left, right } = sides(n, k, s, t, form === 0, true);
      if (!left || !right) return "한쪽의 범위가 없다";
      if (Math.abs(s * t) > 60) return "B 의 상수항이 크다";
      const right_ = answerOf(form, n, k, s, t);
      if (withoutB(form, n, k) === right_)
        return "B 를 보지 않고 세어도 정답이 나온다";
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
      if (check(c.slots!.map(String), c.form!).answer !== answerOf(...x))
        return "정수를 넣어 센 범위가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

/** 평행이동 · 뒤집기를 지운 열쇠 — 꼴, n, k 에서 B 의 두 끝까지의 거리(뒤집으면 두 거리가 바뀐다) */
function canon(
  form: number,
  n: number,
  k: number,
  s: number,
  t: number,
): string {
  return `${form}|${n}|${[k - s, t - k].sort((x, y) => x - y).join(",")}`;
}
const factor = (r: number) =>
  r === 0 ? "x" : r < 0 ? `(x+${-r})` : `(x-${r})`;
/** x²+bx+c — 0 인 항은 쓰지 않고 1 · −1 인 계수는 x 만 */
const quad = (b: number, c: number) =>
  `x^2${b === 0 ? "" : b === 1 ? "+x" : b === -1 ? "-x" : `${signed(b)}x`}${c === 0 ? "" : signed(c)}`;
const ints = (lo: number, hi: number) =>
  hi - lo <= 3
    ? span(lo, hi)
        .map((x) => `$${x}$`)
        .join(", ")
    : `$${lo}$, $${lo + 1}$, $\\ldots$, $${hi}$`;

function build(
  form: number,
  n: number,
  k: number,
  s: number,
  t: number,
): HighCase {
  const aClosed = form === 0;
  const { left, right, top, bottom, bLo, bHi } = sides(
    n,
    k,
    s,
    t,
    aClosed,
    true,
  );
  const le = aClosed ? "\\le" : "<";
  const answer = answerOf(form, n, k, s, t);
  return {
    branch: aClosed ? "A 가 닫힘" : "A 가 열림",
    form: form + (s * t === 0 ? 2 : 0),
    slots: s * t === 0 ? [k, k, -(s + t), n] : [k, k, -(s + t), s * t, n],
    answer,
    steps: [
      `$x^2-(a${signed(k)})x${signed(k)}a${le} 0$에서 $(x-a)${factor(k)}${le} 0$이다. $${quad(-(s + t), s * t)}\\le 0$에서 $${factor(s)}${factor(t)}\\le 0$이므로 $B$는 $${s}\\le x\\le ${t}$인 실수 전체의 집합이고, $B$에 속하는 정수는 ${ints(bLo, bHi)}이다.`,
      left!.lo === null
        ? `(i) $a<${k}$이면 $A=\\{x\\mid a${le} x${le} ${k}\\}$이다. $A\\cap B$에 속하는 정수가 $${n}$개이려면 ${ints(top - n + 1, top)}이 속해야 한다. $B$에 속하는 정수는 $${bLo}$ 이상이므로 $a$를 더 작게 해도 정수가 늘지 않는다. 따라서 ${piece(left!)}이다.`
        : `(i) $a<${k}$이면 $A=\\{x\\mid a${le} x${le} ${k}\\}$이다. $A\\cap B$에 속하는 정수가 $${n}$개이려면 ${ints(top - n + 1, top)}은 속하고 $${top - n}$은 속하지 않아야 하므로 ${piece(left!)}이다.`,
      `(ii) $a=${k}$이면 ${aClosed ? `$A$의 원소는 $${k}$ 하나뿐이므로` : "$A=\\varnothing$이므로"} $A\\cap B$에 속하는 정수가 $${n}$개가 될 수 없다.`,
      right!.hi === null
        ? `(iii) $a>${k}$이면 $A=\\{x\\mid ${k}${le} x${le} a\\}$이다. $A\\cap B$에 속하는 정수가 $${n}$개이려면 ${ints(bottom, bottom + n - 1)}이 속해야 한다. $B$에 속하는 정수는 $${bHi}$ 이하이므로 $a$를 더 크게 해도 정수가 늘지 않는다. 따라서 ${piece(right!)}이다.`
        : `(iii) $a>${k}$이면 $A=\\{x\\mid ${k}${le} x${le} a\\}$이다. $A\\cap B$에 속하는 정수가 $${n}$개이려면 ${ints(bottom, bottom + n - 1)}은 속하고 $${bottom + n}$은 속하지 않아야 하므로 ${piece(right!)}이다.`,
      `따라서 구하는 범위는 ${answer}이다.`,
    ],
  };
}
