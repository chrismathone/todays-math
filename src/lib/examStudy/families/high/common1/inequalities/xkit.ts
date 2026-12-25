/**
 * 부등식 차시 확장 판(HC10223 · HC10224 · HC10228)의 겹침 열쇠. 문항이 실제로 다루는 해 · 범위를 구해
 * 배수 · 부호(x를 -x로) · 평행이동(x를 x+t로, 정수 t) · 맞바꿈을 지운다. 열쇠가 같으면 «상수만 다른 같은 문항»,
 * «묻는 값만 다른 문항», «조건과 답을 맞바꾼 문항»이다.
 */
import { matches, pieceOf } from "../../check";
import { inspectSpec } from "../../family";
import {
  template,
  type HighCase,
  type HighLessonSpecs,
  type HighSpec,
  type Marked,
  type More,
} from "../../spec";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 약분한 분수의 글(분모는 양수) */
export const q = (n: number, d = 1): string => {
  if (!d) throw Error("분모가 0입니다.");
  const g = gcd(n, d) || 1;
  const [a, b] = d < 0 ? [-n / g, -d / g] : [n / g, d / g];
  return b === 1 ? `${a}` : `${a}/${b}`;
};
type R = { n: number; d: number };
const fl = (f: R) => Math.floor(f.n / f.d);
const sub = (f: R, k: number): R => ({ n: f.n - k * f.d, d: f.d });
const neg = (f: R): R => ({ n: -f.n, d: f.d });
const t = (f: R) => q(f.n, f.d);

/** 부등호를 «등호가 있는가»와 «x가 큰 쪽인가»로 */
export type Rel = "<" | ">" | "\\le" | "\\ge";
const closed = (r: Rel) => r === "\\le" || r === "\\ge";
const big = (r: Rel) => r === ">" || r === "\\ge";

/**
 * 정리한 일차부등식 Ax (rel) C의 해(반직선)의 열쇠. 양변에 같은 수를 곱한 것, x를 -x로 바꾼 것을 지운다.
 * A가 0이면 해가 모든 실수이거나 없다.
 */
export function rayKey(A: number, rel: Rel, C: number): string {
  if (!A) return `ray:0:${rel}:${Math.sign(C)}`;
  const up = A > 0 ? big(rel) : !big(rel);
  const e = q(C, A);
  const one = `${closed(rel) ? "c" : "o"}${up ? "+" : "-"}${e}`;
  const two = `${closed(rel) ? "c" : "o"}${up ? "-" : "+"}${q(-C, A)}`;
  return `ray:${[one, two].sort()[0]}`;
}
/**
 * 양 끝이 있는 구간의 열쇠. 정수만큼 옮긴 것과 x를 -x로 바꾼 것을 지운다(정수인 해의 개수 · 끝의 판단이 같다).
 * 끝은 분수 {n, d}, 들어가는지는 참 · 거짓.
 */
export function spanKey(lo: R, loIn: boolean, hi: R, hiIn: boolean): string {
  const one = (a: R, ai: boolean, b: R, bi: boolean) => {
    const k = fl(a);
    return `${t(sub(a, k))}${ai ? "[" : "("}${t(sub(b, k))}${bi ? "]" : ")"}`;
  };
  return `span:${[one(lo, loIn, hi, hiIn), one(neg(hi), hiIn, neg(lo), loIn)].sort()[0]}`;
}
/** 정수 끝의 구간 */
export const spanOf = (lo: number, loIn: boolean, hi: number, hiIn: boolean) =>
  spanKey({ n: lo, d: 1 }, loIn, { n: hi, d: 1 }, hiIn);
/**
 * 두 변수의 범위(상자)의 열쇠. 한 변수의 부호를 바꾸거나(계수의 부호도 함께) 두 변수를 맞바꾼 것을 지운다.
 * 옮기는 것(x+t)은 식의 값을 바꾸므로 지우지 않는다. 계수 k는 그 변수에 곱하는 수.
 */
export type Box = readonly [
  lo: number,
  loIn: boolean,
  hi: number,
  hiIn: boolean,
];
const boxT = ([lo, a, hi, b]: Box) =>
  `${a ? "[" : "("}${lo},${hi}${b ? "]" : ")"}`;
const flipBox = ([lo, a, hi, b]: Box): Box => [-hi, b, -lo, a];
export function boxKey(x: Box, kx: number, y: Box, ky: number): string {
  const each = (b: Box, k: number) => {
    const one = `${boxT(b)}*${k}`;
    const two = `${boxT(flipBox(b))}*${-k}`;
    return [one, two].sort()[0];
  };
  return `box:${[each(x, kx), each(y, ky)].sort().join("&")}`;
}
/** 곱 · 몫처럼 계수 없이 두 범위만 쓰는 문항의 열쇠. 두 범위의 부호를 함께 바꾼 것과 맞바꾼 것을 지운다. */
export function boxesKey(x: Box, y: Box, swap = true): string {
  const one = `${boxT(x)}&${boxT(y)}`;
  const two = `${boxT(flipBox(x))}&${boxT(flipBox(y))}`;
  const list = [one, two];
  if (swap)
    list.push(
      `${boxT(y)}&${boxT(x)}`,
      `${boxT(flipBox(y))}&${boxT(flipBox(x))}`,
    );
  return `boxes:${list.sort()[0]}`;
}
/** 같은 값을 뺀 목록 */
export const once = <T>(list: readonly T[]): T[] => [...new Set(list)];

/**
 * 축이 많아 모두 짝지으면 너무 많은 후보를 정해진 차례로 `count`개 뽑는다. 난수를 쓰지 않는다 — i번째 후보는
 * 언제나 같다(곱셈 합동으로 축마다의 자리를 정한다).
 */
export function sample<const T extends readonly (readonly unknown[])[]>(
  count: number,
  salt: number,
  ...axes: T
): { -readonly [K in keyof T]: T[K][number] }[] {
  const out: unknown[][] = [];
  const seen = new Set<string>();
  let h = (salt * 2654435761) >>> 0;
  for (let i = 0; out.length < count && i < count * 6; i++) {
    const row = axes.map((axis) => {
      h = (Math.imul(h ^ (h >>> 15), 2246822519) + 3266489917 + i) >>> 0;
      return axis[h % axis.length];
    });
    const k = JSON.stringify(row);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(row);
  }
  return out as { -readonly [K in keyof T]: T[K][number] }[];
}
export const range = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const nz = (a: number, b: number) => range(a, b).filter((v) => v !== 0);
export const RELS: readonly Rel[] = ["<", ">", "\\le", "\\ge"];
export const gcdOf = (...v: number[]) => v.reduce((a, b) => gcd(a, b), 0);

/**
 * 변조 시험(`scripts/qa/high-items/mutations.ts`)과 같은 바꾸기: 발문 칸의 수 하나에 1을 더하거나 부호 하나를
 * 뒤집는다.
 */
function bumped(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index + 1),
  );
  return [...numbers, ...signs];
}
const said = (x: string | Marked) => (typeof x === "string" ? x : x[0]);
/**
 * 고르기 전에 변조 시험을 미리 돌린다. 발문의 수 하나를 바꾸어도 검산이 같은 답과 같은 중간값을 내면 «그 수가 답과
 * 해설에 닿지 않는» 문항이므로 그 까닭을 돌려준다(`More.audit`). 공개한 유형의 `make` · `check`를 그대로 쓴다.
 */
export function loose(s: HighSpec, args: readonly unknown[]): string | false {
  let c: HighCase;
  try {
    c = s.make(...(args as never[]));
  } catch {
    // 만들 수 없는 후보는 고르기에서도 버려진다. 넉넉함의 셈에 넣지 않도록 여기서 버린다.
    return "만들 수 없음";
  }
  // 틀 번호를 `signed` 로 넘기지 않는다(3a9733be6 의 `template` 은 인자가 하나였다 — 동작은 그대로).
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    (p) => template(p),
  );
  const form = c.form ?? 0;
  const f = forms[form];
  if (!f) return "발문 틀이 없음";
  let slots: string[] | undefined;
  try {
    slots = f.read(f.print(c.slots));
  } catch {
    return "발문을 읽을 수 없음";
  }
  if (!slots) return "발문을 읽을 수 없음";
  const read0 = slots;
  const text = c.steps.map(said).join("\n");
  const choices =
    s.format === "객관식"
      ? [
          c.answer,
          ...(c.wrong ?? []).map(([v]) =>
            typeof v === "string" ? v : `$${v}$`,
          ),
        ]
      : [];
  for (const [i, slot] of read0.entries()) {
    if (s.idle?.slots.includes(i)) continue;
    for (const next of bumped(slot)) {
      let read: string[] | undefined;
      try {
        read = f.read(f.print(read0.map((v, j) => (i === j ? next : v))));
      } catch {
        continue;
      }
      if (!read) continue;
      try {
        const r = inspectSpec(s, read, form, choices, c.figure);
        if (
          matches(c.answer, r.answer) &&
          r.facts.flat().every((x) => pieceOf(text, x))
        )
          return `변조를 통과시킴 ${slot} → ${next}`;
      } catch {
        // 검산이 거절하면 그 변조는 잡힌다.
      }
    }
  }
  return false;
}
/**
 * 늘린 유형마다 `loose`를 `audit`에 잇는다. 원래 `audit`이 있으면 그것을 먼저 본다.
 * 변조 검산은 무거워, 후보 차례의 앞에서 `PLENTY`개가 지나면 그 뒤 후보는 보지 않는다(고르는 수는 다섯 이하).
 * 판정을 후보의 글로 기억하므로 같은 과정에서 다시 골라도 같은 후보가 지난다.
 */
const PLENTY = 150;
type Audit = (...a: unknown[]) => string | false | null | undefined;
export function sturdy<T extends Record<string, More<never>>>(
  lesson: HighLessonSpecs,
  table: T,
): T {
  for (const [key, m] of Object.entries(table)) {
    const s = lesson.specs.find((x) => x.key === key);
    if (s) audited(s, m);
  }
  return table;
}
/** 새 구조의 유형에도 같은 미리 보기를 단다 */
export function sturdyAll<T extends readonly HighSpec[]>(
  list: T,
  /**
   * 쌍 열쇠(`More.twin`)마다 지나게 할 후보의 수. 적으면 한 쌍이 `PLENTY`를 다 채우지 않아 드문 갈래의 후보까지
   * 미리 보기에 든다. 고르기는 쌍마다 하나만 쓰므로 더 지나도 쓰이지 않는다. 없으면 쌍을 세지 않는다.
   */
  perTwin?: number,
): T {
  for (const s of list) if (s.more) audited(s, s.more as More<never>, perTwin);
  return list;
}
function audited(s: HighSpec, m: More<never>, perTwin?: number) {
  const own = m.audit as Audit | undefined;
  const seen = new Map<string, string | false>();
  const twins = new Map<string, number>();
  let passed = 0;
  (m as { audit?: Audit }).audit = (...a: unknown[]) => {
    const first = own?.(...a);
    if (first) return first;
    const k = JSON.stringify(a);
    const known = seen.get(k);
    if (known !== undefined) return known;
    if (passed >= PLENTY) return "후보가 넉넉함";
    const twin =
      perTwin && m.twin
        ? String((m.twin as (...x: unknown[]) => unknown)(...a))
        : undefined;
    if (twin !== undefined && (twins.get(twin) ?? 0) >= perTwin!)
      return "같은 쌍이 넉넉함";
    const v = loose(s, a);
    seen.set(k, v);
    if (!v) passed++;
    if (!v && twin !== undefined) twins.set(twin, (twins.get(twin) ?? 0) + 1);
    return v;
  };
}
