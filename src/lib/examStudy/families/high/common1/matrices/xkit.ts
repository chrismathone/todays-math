/**
 * 행렬 차시 확장 판(HC10401 · HC10402)의 공용 도구. 난수를 쓰지 않는다.
 *
 * 겹침 열쇠: 행렬 차시에서는 성분을 맞바꾸거나 행과 열을 맞바꾼 것, 실수배 · 부호만 다른 것을 같은 문항으로 본다
 * (총괄 기준). 그래서 수의 «모임»만 남긴 열쇠(`bag`)를 쓴다 — 자리와 부호와 공약수를 지운다.
 */
import { E, int, matches } from "../../check";
import { sha256 } from "../../../../identity";
import { fitJosa, template, type HighSpec } from "../../spec";
import type { Graph } from "../../graph";

/** 그림이 없는 유형의 검산에 넘기는 빈 그림(`family.ts`의 것과 같다) */
const NO_GRAPH: Graph = { x: [], y: [], marks: [], hollow: [], names: [], sides: [], bars: 0, points: [] };

/** 발문의 한 칸에서 수 하나를 1 키우거나 부호 하나를 바꾼 글들(`scripts/qa/high-items/mutations.ts`와 같은 규칙) */
const changed = (slot: string): string[] => [
  ...[...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) => slot.slice(0, m.index) + String(Number(m[0]) + 1) + slot.slice(m.index! + m[0].length),
  ),
  ...[...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) => slot.slice(0, m.index) + (m[0] === "+" ? "-" : "+") + slot.slice(m.index! + 1),
  ),
];
/**
 * 발문의 수 하나나 부호 하나를 바꾸어도 검산의 답이 그대로인 조건을 찾는다(변조 시험을 고르는 단계에서 미리 본다).
 * 그런 조건이면 까닭을, 아니면 false. 유형이 `idle`로 밝힌 자리는 보지 않는다. 그림이 있는 유형에는 쓰지 않는다.
 */
export function steady(s: HighSpec) {
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map((p) => template(p));
  const memo = new Map<string, string | false>();
  return (...args: readonly unknown[]): string | false => {
    let item;
    try {
      item = s.make(...(args as never[]));
    } catch {
      return false;
    }
    const form = item.form ?? 0;
    const key = `${form}|${JSON.stringify(item.slots)}`;
    if (memo.has(key)) return memo.get(key)!;
    const answer = fitJosa(item.answer);
    const f = forms[form];
    const read = f.read(f.print(item.slots));
    let out: string | false = false;
    if (read)
      outer: for (const [i, slot] of read.entries()) {
        if (s.idle?.slots.includes(i)) continue;
        for (const next of changed(slot)) {
          let again: string[] | undefined;
          try {
            again = f.read(f.print(read.map((v, j) => (i === j ? next : v))));
          } catch {
            continue;
          }
          if (!again) continue;
          try {
            const r = s.check(again, form, [], NO_GRAPH);
            if (matches(answer, r.answer)) {
              out = `변조 ${slot} → ${next}에도 답이 같다`;
              break outer;
            }
          } catch {
            /* 읽을 수 없는 발문은 거절된 것이다. */
          }
        }
      }
    memo.set(key, out);
    return out;
  };
}

/**
 * 객관식의 오답에 정답의 부호를 바꾼 값이 들면 그 조건을 고르지 않는다(공용 시험 «부호만 다른 보기의 짝이 정답과
 * 그 부호를 바꾼 값 하나뿐이지 않다»). 보기가 어느 넷으로 골리든 걸리지 않도록 오답 목록 전체를 본다.
 */
export function signPair(s: HighSpec) {
  const read = (v: unknown) => {
    const m = /^\$?(-?\d+)\$?$/.exec(String(v).trim());
    return m ? Number(m[1]) : NaN;
  };
  return (...args: readonly unknown[]): string | false => {
    let item;
    try {
      item = s.make(...(args as never[]));
    } catch {
      return false;
    }
    const a = read(item.answer);
    if (!a) return false;
    const ws = (item.wrong ?? []).map(([v]) => read(v));
    if (!ws.includes(-a)) return false;
    // 오답이 꼭 넷이면 보기가 정해지므로, 부호만 다른 짝이 둘 이상이면 둔다.
    const vals = [a, ...ws];
    const pairs = vals.filter((v) => v > 0 && vals.includes(-v)).length;
    return (ws.length !== 4 || pairs < 2) && "오답에 정답의 부호를 바꾼 값이 있음";
  };
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const gcdAll = (vs: readonly number[]) => vs.reduce((g, v) => gcd(g, Math.abs(v)), 0) || 1;
/** 자리 · 부호 · 공약수를 지운 수의 모임 */
export const bag = (vs: readonly number[]) => {
  const g = gcdAll(vs);
  return vs
    .map((v) => Math.abs(v) / g)
    .sort((a, b) => a - b)
    .join(",");
};
/**
 * 행렬의 꼴 열쇠(검토 결정 2026-12-24): 성분의 자리(전치 · 행이나 열의 맞바꿈), 부호, 모든 성분에 같은 수를 더한 것
 * (평행이동), 같은 배로 늘린 것을 모두 지운다. 성분의 모임에서 가장 작은 값을 빼고(또는 가장 큰 값에서 빼고) 공약수로
 * 나눈 두 줄 가운데 작은 글.
 */
export const shape = (vs: readonly number[]) => {
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const norm = (ws: number[]) => {
    const g = gcdAll(ws);
    return ws
      .map((w) => w / g)
      .sort((a, b) => a - b)
      .join(",");
  };
  const up = norm(vs.map((v) => v - lo));
  const down = norm(vs.map((v) => hi - v));
  return up < down ? up : down;
};
/** 차시 전체에서 견주는 행렬의 «같은 수» 열쇠(`More.same`). 성분이 정해진 행렬을 다루는 유형이 함께 쓴다. */
export const matKey = (vs: readonly number[]) => [`mat:${shape(vs)}`];
/** m×n 행렬의 성분(행의 차례로) */
export const entriesOf = (m: number, n: number, f: (i: number, j: number) => number) =>
  Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => f(i + 1, j + 1))).flat();
/** 부호를 모두 바꾼 것과 공약수를 지운 차례 있는 수의 줄. 둘 가운데 작은 글. */
export const signed = (vs: readonly number[]) => {
  const g = gcdAll(vs);
  const a = vs.map((v) => v / g + 0).join(",");
  const b = vs.map((v) => -v / g + 0).join(",");
  return a < b ? a : b;
};
/** 정해진 차례의 수 n개(0 이상 k 미만). 같은 salt · t는 언제나 같은 수를 낸다. */
export function digits(salt: string, t: number, n: number, k: number): number[] {
  const h = sha256([salt, t]);
  return Array.from({ length: n }, (_, i) => parseInt(h.slice(4 * i, 4 * i + 4), 16) % k);
}
/** 절댓값이 1 이상 k 이하인 정수 하나(`digits`의 값을 옮긴 것) */
export const nz = (d: number, k: number) => (d < k ? d - k : d - k + 1);
/** 성분의 식 글에 번호를 넣어 정수로 읽는다(검산과 같은 읽기). */
export const ev = (text: string, i: number, j: number) =>
  int(E(text.replace(/i/g, `(${i})`).replace(/j/g, `(${j})`)));
/** 성분의 식 글로 만든 함수 */
export const fn = (text: string) => (i: number, j: number) => ev(text, i, j);
/** 앞에서부터 한 조건마다 객관식 정답 자리 다섯을 이어 낸다(`pickMore`가 덜 쓰인 자리를 고른다). */
export function* seats<A extends readonly unknown[]>(list: Iterable<A>): Generator<[...A, number]> {
  for (const a of list) for (let u = 0; u < 5; u++) yield [...a, u];
}
/** 정해진 차례로 섞는다. */
export const mix = <T>(list: readonly T[], salt: string): T[] =>
  [...list]
    .map((v, i) => [sha256([salt, i, JSON.stringify(v)]), v] as const)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([, v]) => v);
/** 부호를 붙인 계수와 문자. 계수 1은 쓰지 않는다. 첫 항이면 + 를 쓰지 않는다. */
export const termT = (c: number, s: string, head: boolean) => {
  const body = c === 1 || c === -1 ? s : `${Math.abs(c)}${s}`;
  return c < 0 ? `-${body}` : head ? body : `+${body}`;
};
/** 여러 항의 합의 글. 0인 항은 빼고, 모두 0이면 "0" */
export const sumTerms = (list: readonly (readonly [number, string])[]) => {
  const t = list.filter(([c]) => c !== 0);
  if (!t.length) return "0";
  return t.map(([c, s], k) => (s === "" ? (c < 0 ? `${c}` : k ? `+${c}` : `${c}`) : termT(c, s, k === 0))).join("");
};
