/**
 * 확장 판 HC10209 ~ HC10211이 함께 쓰는 도구. 공용 틀(`more.ts`)은 고치지 않고 여기에 더한다.
 *
 * - «같은 수» 열쇠: 이 차시들의 문항이 실제로 다루는 것은 이차방정식 하나(두 근)이다. 두 근을 같은 배로 늘이거나
 *   x를 -x로 바꾼 방정식은 같은 열쇠가 된다(`same.ts`의 `pair`를 허근까지 넓힘).
 * - 분수 보기의 정답 자리(`aimQ`): `more.ts`의 `aim`은 정수 보기만 읽는다.
 * - 오답 설명의 검산(`mismatch`): 설명마다 두 근을 실제로 구해 그 잘못대로 다시 계산한 값과 보기를 견준다.
 */
import { seat, vague } from "../../more";
import type { HighCase, HighSpec, More, Wrong } from "../../spec";
import { frac, pair } from "../same";
import { gcd } from "./kit";

/** 정수 계수 ax²+bx+c의 두 근의 열쇠. 두 근을 같은 배로 늘인 것 · x를 -x로 바꾼 것을 같다고 본다. */
export function rootsKey(a: number, b: number, c: number): string {
  const d = b * b - 4 * a * c;
  if (d >= 0) return pair(b * b, d);
  // 두 허근: (α+β)²과 (α-β)²의 비(음수)가 같으면 같은 배로 늘인 두 근이다.
  return `2i:${frac(b * b, d)}`;
}
/** 이차항의 계수가 1인 x²-Sx+T의 열쇠 */
export const keyST = (S: number, T: number) => rootsKey(1, -S, T);
/**
 * 매개변수를 두 근의 합 s로 바꾸어 정리한 식의 열쇠(재검토 HC10209q 1). `roots`는 그 식의 근(s의 값들)이다.
 * x를 -x로 바꾸면 s가 -s가 되므로 부호를 모두 바꾼 것과 같다고 본다. `tag`는 유형의 판단(어떤 식인가)이다.
 */
export function sumEqKey(tag: string, ...roots: readonly number[]): string {
  const a = [...roots].sort((x, y) => x - y).join(",");
  const b = roots
    .map((v) => -v)
    .sort((x, y) => x - y)
    .join(",");
  return `s:${tag}:${a < b ? a : b}`;
}

/* ── 복소수 ── */
export type C = readonly [re: number, im: number];
export const cadd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
export const csub = (a: C, b: C): C => [a[0] - b[0], a[1] - b[1]];
export const cmul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
export const cdiv = (a: C, b: C): C => {
  const s = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / s, (a[1] * b[0] - a[0] * b[1]) / s];
};
export const cr = (v: number): C => [v, 0];
export const cpow = (a: C, k: number): C => {
  let out: C = [1, 0];
  for (let i = 0; i < k; i++) out = cmul(out, a);
  return out;
};
/** ax²+bx+c=0의 두 근(수치) */
export function rootsOf(a: number, b: number, c: number): [C, C] {
  const d = b * b - 4 * a * c;
  const h = -b / (2 * a);
  const r = Math.sqrt(Math.abs(d)) / (2 * a);
  return d >= 0
    ? [
        [h + r, 0],
        [h - r, 0],
      ]
    : [
        [h, r],
        [h, -r],
      ];
}
/** 허수부가 거의 0인 실수 값. 아니면 NaN */
export const real = (z: C) => (Math.abs(z[1]) < 1e-7 ? z[0] : NaN);

/* ── 보기의 값 ── */
/** 보기의 글을 수로 읽는다(`-\dfrac{3}{4}`, `5`). 읽지 못하면 NaN */
export function readValue(v: Wrong[0] | string): number {
  const t = String(v).replace(/\$/g, "").trim();
  const m = /^(-?)(?:(\d+)|\\dfrac\{(\d+)\}\{(\d+)\})$/.exec(t);
  if (!m) return NaN;
  return (m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : Number(m[3]) / Number(m[4]));
}
/** 유리수 n/d의 보기 글(정수이면 정수) */
export function q(n: number, d: number): string {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0)
    throw Error(`분수가 아닙니다: ${n}/${d}`);
  const g = gcd(n, d) || 1;
  const [a, b] = d < 0 ? [-n / g, -d / g] : [n / g, d / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${b}}`;
}
/** 같은 값 · 정답과 같은 값 · 값이 없는(분모 0) 오답을 뺀다. 오류의 값이 정답과 같으면 그 오답은 쓰지 않는다. */
export function distinctQ(
  answer: string,
  list: readonly (Wrong | null)[],
): Wrong[] {
  const seen = new Set([readValue(answer)]);
  const out: Wrong[] = [];
  for (const w of list) {
    if (!w) continue;
    const v = readValue(w[0]);
    if (!Number.isFinite(v) || [...seen].some((s) => Math.abs(s - v) < 1e-9))
      continue;
    seen.add(v);
    out.push(w);
  }
  return out;
}
/** 오답 하나: 분모가 0이거나 정수비가 아니면 null */
export function wq(n: number, d: number, why: string): Wrong | null {
  if (!d || !Number.isInteger(n) || !Number.isInteger(d)) return null;
  return [q(n, d), why];
}
/**
 * 수 보기(분수 포함)의 정답 자리를 `seat(args)`로 정한다. 보기는 작은 수부터 놓이므로 정답보다 작은 오답의 수가
 * 정답의 자리다. 그렇게 놓을 수 없으면 null(조건을 고르지 않는다). 부호만 다른 짝이 «정답과 그 부호를 바꾼 값»
 * 하나뿐이면 그 오답을 걷는다(HC10104 재검토 5).
 */
export function aimQ(
  item: HighCase,
  args: readonly unknown[],
): HighCase | null {
  const right = readValue(item.answer);
  if (!Number.isFinite(right)) return null;
  let list = (item.wrong ?? []).filter(
    (w) => Number.isFinite(readValue(w[0])) && !vague(w[1]),
  );
  const want = seat(args);
  // 해시가 정한 자리에 놓을 수 없으면 가장 가까운 자리에 놓는다(고르는 단계가 유형 안에서 덜 쓰인 번호를 먼저 고른다).
  const place = (ws: readonly Wrong[]) => {
    const lo = ws.filter((w) => readValue(w[0]) < right);
    const hi = ws.filter((w) => readValue(w[0]) > right);
    const ok = [0, 1, 2, 3, 4].filter(
      (at) => at <= lo.length && 4 - at <= hi.length,
    );
    if (!ok.length) return null;
    const at = ok.reduce((x, y) =>
      Math.abs(y - want) < Math.abs(x - want) ? y : x,
    );
    return [...lo.slice(0, at), ...hi.slice(0, 4 - at)];
  };
  let head = place(list);
  if (!head) return null;
  const vals = [right, ...head.map((w) => readValue(w[0]))];
  const pairs = vals.filter(
    (v) => v > 0 && vals.some((u) => Math.abs(u + v) < 1e-9),
  ).length;
  if (
    right !== 0 &&
    vals.some((v) => Math.abs(v + right) < 1e-9) &&
    pairs < 2
  ) {
    list = list.filter((w) => Math.abs(readValue(w[0]) + right) > 1e-9);
    head = place(list);
    if (!head) return null;
  }
  return { ...item, wrong: head };
}
/** `aimQ`가 놓을 수 있으면 그 문항, 아니면 던진다(고르는 단계가 버린다). */
export function aimed(item: HighCase, args: readonly unknown[]): HighCase {
  const out = aimQ(item, args);
  if (!out) throw Error("정답 자리에 놓을 수 없습니다.");
  return out;
}

/**
 * 오답 설명의 검산. `expect`는 설명 → 그 잘못대로 다시 계산한 값(두 근을 수치로 구해 계산한다). 보기로 쓰이는
 * 오답마다 값이 같은지 본다. 다르면 그 까닭.
 */
export function mismatch(
  item: HighCase,
  expect: Readonly<Record<string, number>>,
): string | false {
  const ws = item.wrong ?? [];
  if (ws.length < 4) return "서로 다른 오답이 넷이 아님";
  for (const [v, why] of ws) {
    if (!(why in expect)) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const want = expect[why];
    if (!Number.isFinite(want) || Math.abs(readValue(v) - want) > 1e-6)
      return `«${why}»대로 하면 ${want}인데 보기는 ${v}`;
    if (Math.abs(want - readValue(item.answer)) < 1e-9)
      return `«${why}»의 값이 정답과 같음`;
  }
  return false;
}

/**
 * 서술형 채점 «오류»의 검산(HC10209~10211 검토 — 오류대로 끝까지 하면 정답과 다른 답이 나와야 한다). `ends`는 오류의
 * 글 → 그 오류대로 끝까지 한 답(값 하나, 값의 묶음, 답이 나오지 않으면 `null`). 채점 줄의 오류가 모두 `ends`에 있어야
 * 하고, 답이 나오지 않거나(모순 · 실수가 아님 · 끝없이 많음) 정답과 같으면 그 까닭을 돌려준다.
 */
export function slips(
  item: HighCase,
  answer: number | readonly number[],
  ends: Readonly<Record<string, number | readonly number[] | null>>,
): string | false {
  const norm = (v: number | readonly number[]) =>
    (typeof v === "number" ? [v] : [...v]).sort((a, b) => a - b);
  const want = norm(answer);
  for (const line of item.steps) {
    if (typeof line === "string") continue;
    const why = line[3];
    if (!(why in ends)) return `계산으로 확인하지 못한 오류: ${why}`;
    const end = ends[why];
    if (end === null) return `«${why}»대로 하면 답이 나오지 않음`;
    const got = norm(end);
    if (!got.length || got.some((v) => !Number.isFinite(v)))
      return `«${why}»대로 하면 답이 나오지 않음`;
    if (
      got.length === want.length &&
      got.every((v, i) => Math.abs(v - want[i]) < 1e-9)
    )
      return `«${why}»대로 해도 정답`;
  }
  return false;
}

/**
 * 늘린 객관식의 손질(`patch`)이 보기를 놓지 못하면(`aimed`가 던짐) 그 조건을 고르지 않는다. 고르는 단계는 공개한
 * 조건으로도 문항을 만들어 갈래와 답을 세므로, 손질은 공개한 조건에서 던지지 않고 그대로 둔다. 새 조건은 `test`가
 * 손질을 미리 해 보아 거른다.
 */
export function settle(
  specs: readonly HighSpec[],
  mores: Readonly<Record<string, More<never>>>,
): Record<string, More<never>> {
  const out: Record<string, More<never>> = {};
  for (const [key, m] of Object.entries(mores)) {
    const s = specs.find((v) => v.key === key);
    if (!s) throw Error(`공개한 유형에 없는 키: ${key}`);
    if (!m.patch || s.format !== "객관식") {
      out[key] = m;
      continue;
    }
    const patch = m.patch as unknown as (
      item: HighCase,
      ...a: unknown[]
    ) => HighCase;
    const test = m.test as unknown as
      ((...a: unknown[]) => unknown) | undefined;
    const make = s.make as (...a: unknown[]) => HighCase;
    out[key] = {
      ...m,
      patch: ((item: HighCase, ...a: unknown[]) => {
        try {
          return patch(item, ...a);
        } catch {
          return item;
        }
      }) as never,
      test: ((...a: unknown[]) => {
        const t = test?.(...a);
        if (t) return t;
        try {
          patch(make(...a), ...a);
          return false;
        } catch {
          return "보기를 놓을 수 없음";
        }
      }) as never,
    };
  }
  return out;
}

/* ── 조건 후보 ── */
export const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const nonzero = (k: number) => span(-k, k).filter((v) => v !== 0);
/** 세 정수의 최대공약수가 1인가(같은 배로 늘인 식을 피한다) */
export const primitive = (...v: readonly number[]) =>
  v.reduce((g, x) => gcd(g, x), 0) === 1;
/** 정수의 제곱근(정수가 아니면 NaN) */
export const isqrt = (v: number) => {
  if (v < 0) return NaN;
  const r = Math.round(Math.sqrt(v));
  return r * r === v ? r : NaN;
};
