/**
 * 중학 보강 4차 2차부터의 공용 — 고정 목록 · 이름 붙은 실수 · 보기 다섯.
 *
 * `midG.ts`(M3-122 ~ M3-127)는 검토를 지나 운영에 실리는 중이라 손대지 않는다 — 같은 뜻의 함수를 여기에
 * 따로 두고, 그 뒤 묶음(`midH.ts` …)이 이 파일을 쓴다(fix-mid2a 의 뒤 묶음 규칙).
 *
 * 🔴 오답은 **이름 붙은 실수**를 끝까지 계산한 값만 쓴다. 넷이 안 되면 빈 목록 — 적재기의 객관식 파생이
 *    거절해 단답형만 남는다(`undefined` 는 «오답을 안 냈다»로 읽혀 숫자 보기가 채워진다).
 * 🔴 핵심 실수(`core`)는 정답과 달라야 한다 — 같으면 목록이 서지 않는다.
 */
import { type Candidate, catalogPicker } from "../../engine/gapCatalog";
import { term } from "../../high/poly";
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import type { MidGapBody } from "./shared";

/** 음수는 괄호에 — 곱이나 거듭제곱 안에 쓴다. */
export const pn = (n: number) => (n < 0 ? `(${n})` : `${n}`);

/** 0 이 아닌 항만 — 첫 항은 `+` 없이. 몸통이 빈 문자열이면 상수항. */
export function lin(ts: readonly (readonly [number, string])[]): string {
  const out: string[] = [];
  for (const [c, b] of ts) {
    if (c === 0) continue;
    out.push(term(c, b, out.length === 0));
  }
  return out.length ? out.join("") : "0";
}

/** 값에서 결정적으로 0..n-1 — 보기 자리처럼 «답과 무관한 겉모양»에 쓴다. */
export function hashOf(nums: readonly number[], n: number): number {
  let h = 0x811c9dc5;
  for (const v of nums) {
    h ^= Math.round(v * 1000) | 0;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % n;
}

export const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** 이름 붙은 실수와 그 실수를 끝까지 계산한 값 */
export type Named = { readonly name: string; readonly v: number };

/**
 * 값이 서로 다른 오답 넷 — 앞에 둔 실수부터 쓴다. 정수만 쓴다. 음수도 쓴다.
 * 정답보다 뚜렷이 큰 값(정답의 다섯 배와 60 가운데 큰 것을 넘는 값)은 쓰지 않는다.
 * 넷을 못 채우면 빈 목록 — 그 문항은 단답형만 나간다.
 */
export function wrongs4(ans: number, list: readonly Named[]): string[] {
  const seen = [ans];
  const out: string[] = [];
  const cap = Math.max(60, 5 * Math.abs(ans));
  for (const x of list) {
    if (!Number.isInteger(x.v) || Math.abs(x.v) > cap) continue;
    if (seen.some((s) => near(s, x.v))) continue;
    seen.push(x.v);
    out.push(M(x.v));
    if (out.length === 4) return out;
  }
  return [];
}

/** 한 줄로 지은 문항 — 실수의 값과 핵심 실수의 이름을 함께 둔다(시험이 읽는다). */
export type Built = Candidate<MidGapBody> & {
  /** 정답의 값(보기를 고르는 꼴은 아래 `choose5` 의 약속을 따른다) */
  answer: number;
  /** 이름 붙은 실수 — 오답은 이 가운데서만 나온다 */
  named: readonly Named[];
  /** 핵심 실수 — 정답과 달라야 한다 */
  core: readonly string[];
};

/** 고정 목록 — 한 줄이라도 서지 않거나, 열쇠가 겹치거나, 핵심 실수가 정답과 같으면 던진다. */
export function fixedCatalog<R>(rows: readonly R[], from: (row: R) => Built) {
  const built = () => {
    const seen = new Set<string>();
    return rows.map((row) => {
      const b = from(row);
      for (const key of [b.key, ...(b.distinct ?? [])]) {
        if (seen.has(key)) throw new Error(`같은 문항: ${key}`);
        seen.add(key);
      }
      for (const c of b.core) {
        const hit = b.named.find((x) => x.name === c);
        if (!hit) throw new Error(`핵심 실수가 없다: ${c} ${b.key}`);
        if (near(hit.v, b.answer))
          throw new Error(`핵심 실수로도 맞는다: ${c} ${b.key}`);
      }
      return b;
    });
  };
  let memo: Built[] | null = null;
  const all = () => (memo ??= built());
  const picker = catalogPicker(() => ({ items: all(), short: {} }));
  return { ...picker, built: all };
}

/** 보기 하나 — 지면에 쓸 글(수식 안)과 그 값, 실수라면 그 이름 */
export type Opt = { readonly tex: string; readonly v: number };
export type WrongOpt = Opt & { readonly name: string };

/**
 * 정답 하나와 이름 붙은 실수의 보기로 다섯 — 값이 같은 실수는 하나만 쓴다.
 * 넷을 못 채우면 `null` (그 문항은 보기를 내지 않는다). 정답 자리는 `seed` 로 정한다.
 */
export function choose5(
  right: Opt,
  wrong: readonly WrongOpt[],
  seed: readonly number[],
): { lines: string[]; at: number; five: Opt[] } | null {
  const picked: Opt[] = [];
  for (const w of wrong) {
    if (near(w.v, right.v)) continue;
    if (picked.some((p) => near(p.v, w.v) || p.tex === w.tex)) continue;
    picked.push(w);
    if (picked.length === 4) break;
  }
  if (picked.length < 4) return null;
  const at = hashOf(seed, 5);
  const five = [...picked];
  five.splice(at, 0, right);
  return {
    lines: five.map((o, i) => `${CHOICE_MARKS[i]} $${o.tex}$`),
    at,
    five,
  };
}
