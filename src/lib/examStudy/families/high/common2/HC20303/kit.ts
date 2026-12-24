/**
 * HC20303 «여러 가지 함수(2)»의 순수 함수 — 함수를 모두 늘어놓아 세는 검산, 자연수 집합의 글, 순열 · 조합의 표기.
 * 검산(`check`)은 인쇄된 발문의 칸만 읽고 함수를 하나씩 모두 만들어 센다 — 저작 쪽의 공식이나 조건값을 받지 않는다.
 */
import { E, int, need, put } from "../../check";
import { C } from "../../common1/counting/kit";

export {
  C,
  P,
  fact,
  cT,
  pT,
  cEq,
  pEq,
  prodT,
  sumT,
  factEq,
} from "../../common1/counting/kit";

/** 발문의 «n 이하의 자연수»의 n. 자연수가 아니면 던진다. */
export function natural(text: string | number): number {
  const t = String(text).trim();
  need(/^\d+$/.test(t) && Number(t) >= 1, `자연수가 아니다: ${t}`);
  return Number(t);
}
/** 1부터 n까지 */
export const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/**
 * 정의역 xs 에서 공역 ys 로의 함수를 모두 늘어놓는다. 함수는 xs 의 차례대로의 함숫값 배열이다.
 * 함수의 수가 limit 을 넘으면 던진다(검산이 너무 무거운 조건을 막는다).
 */
export function* functions(
  xs: readonly number[],
  ys: readonly number[],
  limit = 400_000,
): Generator<number[]> {
  need(ys.length ** xs.length <= limit, "함수가 너무 많다");
  const f = xs.map(() => ys[0]);
  const at = xs.map(() => 0);
  if (!ys.length) return;
  for (;;) {
    yield [...f];
    let i = xs.length - 1;
    while (i >= 0 && at[i] === ys.length - 1) {
      at[i] = 0;
      f[i] = ys[0];
      i--;
    }
    if (i < 0) return;
    at[i]++;
    f[i] = ys[at[i]];
  }
}
/** 조건을 만족하는 함수의 개수 */
export function countFunctions(
  xs: readonly number[],
  ys: readonly number[],
  ok: (f: readonly number[]) => boolean,
): number {
  let n = 0;
  for (const f of functions(xs, ys)) if (ok(f)) n++;
  return n;
}
/** 함숫값이 모두 다른가(일대일) */
export const oneToOne = (f: readonly number[]) => new Set(f).size === f.length;

/**
 * 발문의 칸을 공용 변조 시험과 같이 바꾸어(수에 1을 더함 · 식 안의 부호를 바꿈) 답이 그대로인 변조가 있는가.
 * `solve`는 칸에서 답의 열쇠를 다시 구한다(던지면 그 변조는 거절된 것으로 본다).
 */
export function steady(
  slots: readonly string[],
  solve: (s: string[]) => string,
): boolean {
  const base = solve([...slots]);
  return slots.some((slot, i) =>
    variants(slot).some((next) => {
      try {
        return solve(slots.map((v, j) => (i === j ? next : v))) === base;
      } catch {
        return false;
      }
    }),
  );
}
function variants(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index! + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index! + 1),
  );
  return [...numbers, ...signs];
}
/** 고른 값이 차례대로 커지는가(줄어드는가) */
export const rising = (f: readonly number[]) =>
  f.every((v, i) => i === 0 || f[i - 1] < v);
export const falling = (f: readonly number[]) =>
  f.every((v, i) => i === 0 || f[i - 1] > v);

/**
 * x 에 대한 식의 함숫값. 다항식과 `|…|`(안은 다항식, 겹치지 않음)만 읽는다 — 절댓값은 안을 먼저 계산한다.
 * 정수가 아니면 던진다.
 */
export function valueAt(text: string, x: number): number {
  const flat = String(text)
    .replace(/\\left\||\\right\|/g, "|")
    .replace(/\|([^|]+)\|/g, (_, inner: string) => {
      const v = int(put(E(inner), "x", x));
      return `(${Math.abs(v)})`;
    });
  need(!flat.includes("|"), `절댓값을 읽지 못했다: ${text}`);
  return int(put(E(flat), "x", x));
}
/** «-2, 0, 3» → [-2, 0, 3]. 정수가 아니거나 같은 원소가 두 번 있으면 던진다. */
export function readList(text: string): number[] {
  const xs = String(text)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      need(/^-?\d+$/.test(t), `집합의 원소가 정수가 아니다: ${t}`);
      return Number(t);
    });
  need(new Set(xs).size === xs.length, "같은 원소가 두 번 있다");
  return xs;
}
/** 원소를 작은 것부터 «-1, 0, 2»로 */
export const listText = (xs: readonly number[]) =>
  [...xs].sort((a, b) => a - b).join(", ");

/** R(원소 r 개) 위로 가는 X(원소 n 개)의 함수의 수 — 포함배제 */
export const onto = (n: number, r: number) => {
  let s = 0;
  for (let j = 0; j <= r; j++) s += (-1) ** j * C(r, j) * (r - j) ** n;
  return s;
};
/** f(1)이 R 의 한 원소로 정해졌을 때 나머지 n−1 개가 R 의 다른 r−1 개를 모두 채우는 수 */
export const ontoFixed = (n: number, r: number) => {
  let s = 0;
  for (let j = 0; j <= r - 1; j++)
    s += (-1) ** j * C(r - 1, j) * (r - j) ** (n - 1);
  return s;
};
/**
 * 포함배제의 식: «2^{4}-2», «3^{4}-3\times 2^{4}+3». fixed 면 f(1)이 정해진 꼴(지수 n−1, 빠질 수 있는 원소 r−1 개).
 * cut 이면 마지막 항을 뺀 식(«더해 줄 것을 빠뜨린» 오해).
 */
export function ieText(n: number, r: number, fixed: boolean, cut = false) {
  const e = fixed ? n - 1 : n;
  const k = fixed ? r - 1 : r;
  const terms: string[] = [];
  const last = Math.min(k, r - 1);
  for (let j = 0; j <= (cut ? last - 1 : last); j++) {
    const base = r - j;
    const coef = C(k, j);
    const pow = base === 1 ? "1" : `${base}^{${e}}`;
    const body =
      coef === 1 ? pow : base === 1 ? `${coef}` : `${coef}\\times ${pow}`;
    terms.push(j === 0 ? body : `${j % 2 ? "-" : "+"}${body}`);
  }
  return terms.join("");
}
/** 마지막 항을 뺀 포함배제의 값 */
export const ieCut = (n: number, r: number, fixed = false) => {
  const e = fixed ? n - 1 : n;
  const k = fixed ? r - 1 : r;
  const last = Math.min(k, r - 1);
  let s = 0;
  for (let j = 0; j <= last - 1; j++) s += (-1) ** j * C(k, j) * (r - j) ** e;
  return s;
};

/** 음수를 괄호로 싼 수 */
export const wrap = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 수를 «1, 2, 3»으로 */
export const listOf = (vs: readonly (number | string)[]) => vs.join(", ");
/** 수마다 수식으로 감싸 «$1$, $2$, $3$»으로 */
export const mathList = (vs: readonly (number | string)[]) =>
  vs.map((v) => `$${v}$`).join(", ");
/** 차례쌍 «(1, 4), (2, 3)» */
export const pairText = (ps: readonly (readonly number[])[]) =>
  ps.map((p) => `(${p.join(", ")})`).join(", ");

/** 1 ~ n 의 순열(X 에서 X 로의 일대일대응)을 모두 늘어놓는다. 검산이 쓰므로 n 은 8 이하. */
export function* perms(n: number): Generator<number[]> {
  need(n >= 1 && n <= 8, "순열이 너무 크다");
  const a = upTo(n);
  const go = function* (i: number): Generator<number[]> {
    if (i === n) {
      yield [...a];
      return;
    }
    for (let j = i; j < n; j++) {
      [a[i], a[j]] = [a[j], a[i]];
      yield* go(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
  };
  yield* go(0);
}
/** 원소 m 개에서 겹치지 않는 짝을 j 개 고르는 방법의 수(짝의 순서는 세지 않는다) */
export function pairings(m: number, j: number): number {
  let v = 1;
  for (let i = 0; i < j; i++) v *= C(m - 2 * i, 2);
  for (let i = 2; i <= j; i++) v /= i;
  return v;
}
/** 원소 m 개에서 짝을 고르는 방법 전체(짝이 없는 것 포함) */
export const pairingsAll = (m: number) => {
  let v = 0;
  for (let j = 0; 2 * j <= m; j++) v += pairings(m, j);
  return v;
};
/** 원소 m 개의 일대일대응 가운데 f(x)=x 인 x 가 없는 것의 수(0, 1, 2, 9, 44, …) */
export const moved = (m: number): number =>
  m === 0 ? 1 : m === 1 ? 0 : (m - 1) * (moved(m - 1) + moved(m - 2));
