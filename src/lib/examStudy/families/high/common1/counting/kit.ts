/**
 * 경우의 수 차시(HC10301~HC10304)의 저작 도구. 검산은 `check.ts`에 따로 두고 이 파일을 가져오지 않는다.
 *
 * 저작은 교과서의 풀이(합의 법칙, 곱의 법칙, 순열과 조합의 수)로 답을 내고, 오답 · 다른 풀이 · 흔한 오류의
 * 값도 그 잘못된 풀이를 코드로 실제로 계산해서 만든다. 손으로 적은 수는 없다.
 */
import { plot, type Pt } from "../../plot";
import type { Marked, Wrong } from "../../spec";

export const fact = (n: number): number => {
  if (!Number.isInteger(n) || n < 0) throw Error(`계승을 셀 수 없습니다. ${n}`);
  return n <= 1 ? 1 : n * fact(n - 1);
};
export const P = (n: number, r: number): number => {
  if (r < 0 || r > n) throw Error(`순열의 수가 아닙니다. ${n}, ${r}`);
  let out = 1;
  for (let i = 0; i < r; i++) out *= n - i;
  return out;
};
export const C = (n: number, r: number): number => {
  if (r < 0 || r > n) throw Error(`조합의 수가 아닙니다. ${n}, ${r}`);
  return P(n, r) / fact(r);
};
/** `{}_{5}\mathrm{P}_{2}` */
export const pT = (n: number | string, r: number | string) =>
  `{}_{${n}}\\mathrm{P}_{${r}}`;
/** `{}_{5}\mathrm{C}_{2}` */
export const cT = (n: number | string, r: number | string) =>
  `{}_{${n}}\\mathrm{C}_{${r}}`;
/** `5\times 4\times 3` */
export const timesT = (xs: readonly (number | string)[]) => xs.join("\\times ");
/** 곱의 식과 값. 하나뿐이면 그 수만 쓴다. `3\times 4=12` */
export const prodT = (xs: readonly number[]) =>
  xs.length === 1
    ? `${xs[0]}`
    : `${timesT(xs)}=${xs.reduce((s, v) => s * v, 1)}`;
/** 합의 식과 값. `0` 은 더하지 않고, 남은 것이 하나뿐이면 그 수만 쓴다. `3+4=7` */
export const sumT = (all: readonly number[]) => {
  const xs = all.some((v) => v !== 0) ? all.filter((v) => v !== 0) : [0];
  return xs.length === 1
    ? `${xs[0]}`
    : `${xs.join("+")}=${xs.reduce((s, v) => s + v, 0)}`;
};
/** n부터 하나씩 줄여 r개를 곱한 식. `5\times 4\times 3` */
export const fallT = (n: number, r: number) =>
  timesT(Array.from({ length: r }, (_, i) => n - i));
/** `{}_{5}\mathrm{P}_{2}=5\times 4=20` */
export const pEq = (n: number, r: number) =>
  r === 0
    ? `${pT(n, 0)}=1`
    : r === 1
      ? `${pT(n, 1)}=${n}`
      : `${pT(n, r)}=${fallT(n, r)}=${P(n, r)}`;
/** `{}_{5}\mathrm{C}_{2}=\dfrac{5\times 4}{2\times 1}=10` */
export const cEq = (n: number, r: number) => {
  const k = Math.min(r, n - r);
  if (k === 0) return `${cT(n, r)}=1`;
  if (k === 1) return `${cT(n, r)}=${n}`;
  const head = k === r ? "" : `=${cT(n, k)}`;
  return `${cT(n, r)}${head}=\\dfrac{${fallT(n, k)}}{${fallT(k, k)}}=${C(n, k)}`;
};
/** `4!=4\times 3\times 2\times 1=24` */
export const factEq = (n: number) =>
  n <= 1 ? `${n}!=1` : `${n}!=${fallT(n, n)}=${fact(n)}`;

/* ── 채점 줄과 오답 ──────────────────────────────────────────────────── */

type V = number | string;
const keyOf = (v: V) => (typeof v === "number" ? `${v}` : v.replace(/\s/g, ""));
/** 실제로 해 본 채점 줄. 시험이 모든 채점 줄이 여기를 지났는지 본다. */
export const ROWS = new WeakSet<object>();
/**
 * 채점 줄마다 계산해 본 값(확장 판 HC10301 · HC10302 에서 더함 — 글은 바꾸지 않는다). 확장 판의 시험이
 * «흔한 오류의 값이 정답이나 다른 채점 줄의 맞는 값과 같지 않다»를 본다.
 */
export const ROW_VALUES = new WeakMap<
  object,
  { right: string; alt: string; error: string; start: boolean; final?: string }
>();
const STARTS = new WeakSet<object>();
/**
 * 다른 방법의 첫 단계(그 문항의 수로 쓴다). 이 방법은 이 채점 줄의 값과 다른 중간값을 거치므로
 * 값 비교를 건너뛰고, 나머지 단계는 다음 채점 줄의 다른 풀이가 그 중간값을 이어 받아 답에 닿는다.
 * 다음 줄의 다른 풀이 혼자 완결된 풀이가 되면 앞 기준의 점수를 잃으므로 이렇게 짝을 맞춘다.
 */
export const startOf = (text: string, value: V): readonly [string, V] => {
  const t = [text, value] as const;
  STARTS.add(t);
  return t;
};
/**
 * 채점 줄. 다른 풀이로 실제 계산한 값은 이 줄이 구하는 값과 같아야 하고, 흔한 오류대로 계산한 값은
 * 달라야 한다. 맞지 않으면 생성이 멈춘다. 다른 방법의 첫 단계(`startOf`)만 값이 달라도 된다.
 * `final`(확장 판에서 더함 — 없어도 동작은 그대로)은 흔한 오류를 저지른 채 끝까지 풀었을 때의 답이다. 확장 판의
 * 시험이 이 값이 정답과 다른지 본다.
 */
export function row(
  full: string,
  partial: string,
  alt: readonly [string, V],
  [error, byError]: readonly [string, V],
  right: V,
  final?: V,
): Marked {
  const [alternative, byAlternative] = alt;
  if (!STARTS.has(alt) && keyOf(byAlternative) !== keyOf(right))
    throw Error(`다른 풀이의 값 ${byAlternative}이 ${right}와 다릅니다.`);
  if (keyOf(byError) === keyOf(right))
    throw Error(`흔한 오류대로 해도 ${right}가 나옵니다. ${error}`);
  if (partial === full) throw Error("부분 점수가 만점과 같습니다.");
  if (alternative === error) throw Error("다른 풀이와 흔한 오류가 같습니다.");
  const out: Marked = [full, partial, alternative, error];
  ROWS.add(out);
  ROW_VALUES.set(out, {
    right: keyOf(right),
    alt: keyOf(byAlternative),
    error: keyOf(byError),
    start: STARTS.has(alt),
    ...(final === undefined ? {} : { final: keyOf(final) }),
  });
  return out;
}
/** 한 문항의 채점 줄에서 같은 흔한 오류를 두 번 적지 않는다. */
export function rows(...list: readonly Marked[]): Marked[] {
  const errors = list.map((r) => r[3]);
  if (new Set(errors).size !== errors.length)
    throw Error("같은 흔한 오류를 두 채점 줄에 적었습니다.");
  return [...list];
}

/** 객관식 정답의 자리(①~⑤). 보기는 작은 수부터 놓이므로 정답보다 작은 오답이 at-1개이다. */
export type At = 1 | 2 | 3 | 4 | 5;
/**
 * 실제로 잘못 계산한 값의 오답 넷. 정답보다 작은 것 at-1개와 큰 것 5-at개를 차례대로 고른다.
 * 정답과 같거나, 음이 아닌 정수가 아니거나, 발문만으로 지울 수 있는 값(전체의 수 max보다 큰 것)은 쓰지 않고,
 * 모자라면 던진다.
 */
export function placed(
  v: number,
  slips: readonly (readonly [number, string])[],
  at: At,
  max = Infinity,
): Wrong[] {
  const seen = new Set<number>([v]);
  const once: (readonly [number, string])[] = [];
  for (const s of slips) {
    if (!Number.isInteger(s[0]) || s[0] < 0 || s[0] > max || seen.has(s[0]))
      continue;
    seen.add(s[0]);
    once.push(s);
  }
  const small = once.filter(([w]) => w < v);
  const large = once.filter(([w]) => w > v);
  if (small.length < at - 1 || large.length < 5 - at)
    throw Error(
      `정답 ${v}를 ${at}번에 놓을 수 없습니다. 작은 것 ${small.map(([w]) => w).join()} 큰 것 ${large.map(([w]) => w).join()}`,
    );
  return [...small.slice(0, at - 1), ...large.slice(0, 5 - at)].map(
    ([w, b]): Wrong => [w, b],
  );
}

/**
 * <보기> 셋 가운데 옳은 것을 고르는 문항의 답과 오답. 오답은 잘못 판단한 것이 적은 묶음부터 고르고,
 * 정답은 at번째에 놓인다(보기는 짧은 묶음부터 놓인다). 오답의 까닭에는 그 묶음에서 잘못 판단한 보기의
 * 까닭을 모두 적는다.
 */
export function boxed(
  claims: readonly (readonly [
    text: string,
    ok: boolean,
    right: string,
    slip: string,
  ])[],
  at: At,
): { answer: string; wrong: Wrong[] } {
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const text = (s: readonly number[]) => s.map((i) => "ㄱㄴㄷ"[i]).join(", ");
  const missed = (s: readonly number[]) =>
    [0, 1, 2].filter((i) => s.includes(i) !== claims[i][1]);
  const right = sets.findIndex((s) => !missed(s).length);
  if (right < 0) throw Error("옳은 것이 없습니다.");
  const nearest = (list: readonly number[][], count: number) => {
    if (list.length < count) throw Error("정답을 놓을 수 없는 자리입니다.");
    return [...list]
      .sort((a, b) => missed(a).length - missed(b).length)
      .slice(0, count);
  };
  return {
    answer: text(sets[right]),
    wrong: [
      ...nearest(sets.slice(0, right), at - 1),
      ...nearest(sets.slice(right + 1), 5 - at),
    ].map((s): Wrong => [
      text(s),
      missed(s)
        .map((i) => claims[i][3])
        .join(" "),
    ]),
  };
}

/* ── 그림 ─────────────────────────────────────────────────────────────── */

export type Town = readonly [name: string, x: number, y: number];
/** 마을(점)과 그 사이의 길(선분). 길은 두 마을을 곧게 잇고, 이름은 점 옆에 놓인다. */
export function townFigure(
  towns: readonly Town[],
  roads: readonly (readonly [string, string])[],
) {
  const at = (name: string) => {
    const t = towns.find((u) => u[0] === name);
    if (!t) throw Error(`없는 마을 ${name}`);
    return [t[1], t[2]] as const;
  };
  return plot({
    axes: false,
    dots: towns.map(([name, x, y]) => ({ at: [x, y] as const, name })),
    lines: roads.map(([a, b]) => [at(a), at(b)] as const),
  });
}
/**
 * 가로 w칸, 세로 h칸의 바둑판 모양의 길. 빠진 길(missing)은 그리지 않는다. 길은 한 칸씩 따로 긋는다.
 * marks는 이름을 붙이는 교차로이다.
 */
export function gridFigure(
  w: number,
  h: number,
  missing: readonly (readonly [Pt, Pt])[],
  marks: readonly (readonly [name: string, x: number, y: number])[],
) {
  const gone = (a: Pt, b: Pt) =>
    missing.some(
      ([p, q]) =>
        (p[0] === a[0] && p[1] === a[1] && q[0] === b[0] && q[1] === b[1]) ||
        (p[0] === b[0] && p[1] === b[1] && q[0] === a[0] && q[1] === a[1]),
    );
  const lines: (readonly [Pt, Pt])[] = [];
  for (let y = 0; y <= h; y++)
    for (let x = 0; x <= w; x++) {
      if (x < w && !gone([x, y], [x + 1, y]))
        lines.push([
          [x, y],
          [x + 1, y],
        ]);
      if (y < h && !gone([x, y], [x, y + 1]))
        lines.push([
          [x, y],
          [x, y + 1],
        ]);
    }
  return plot({
    axes: false,
    dots: marks.map(([name, x, y]) => ({ at: [x, y] as const, name })),
    lines,
  });
}

/** 대진표의 모양: 팀이 들어갈 자리 하나, 또는 승자끼리 맞붙는 두 쪽 */
export type Draw = "팀" | readonly [Draw, Draw];
/**
 * 토너먼트 대진표 그림. 팀의 자리는 맨 아래에 두 칸 간격으로 놓고, 경기마다 두 쪽에서 올라온 선을
 * 가로선으로 이은 뒤 그 가운데에서 위로 올린다. 맨 위의 선 하나가 우승이다.
 */
export function bracketFigure(tree: Draw) {
  const lines: (readonly [Pt, Pt])[] = [];
  let next = 0;
  const go = (t: Draw): [number, number] => {
    if (t === "팀") {
      next += 2;
      return [next - 2, 0];
    }
    const [x1, h1] = go(t[0]);
    const [x2, h2] = go(t[1]);
    const h = Math.max(h1, h2) + 2;
    lines.push(
      [
        [x1, h1],
        [x1, h],
      ],
      [
        [x2, h2],
        [x2, h],
      ],
      [
        [x1, h],
        [x2, h],
      ],
    );
    return [Math.round((x1 + x2) / 2), h];
  };
  const [x, h] = go(tree);
  lines.push([
    [x, h],
    [x, h + 1],
  ]);
  return plot({ axes: false, dots: [], lines });
}

/** 문자나 수의 목록을 수식으로. `$1$, $2$, $3$` */
export const listT = (xs: readonly (number | string)[]) =>
  xs.map((x) => `$${x}$`).join(", ");
/** 같은 수가 되풀이되지 않는지 */
export const distinct = (xs: readonly number[]) =>
  new Set(xs).size === xs.length;
export const need = (ok: boolean, why = "조건에 맞지 않습니다.") => {
  if (!ok) throw Error(why);
};
