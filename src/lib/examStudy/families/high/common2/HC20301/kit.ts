/**
 * HC20301 «함수»의 순수 함수 — 집합의 글, 절댓값이 든 식의 함숫값, 합의 글. 공용 틀을 부르지 않는다(`check`만).
 * 검산도 이 함수로 인쇄된 글을 다시 읽는다 — 저작 쪽의 조건값을 받지 않는다.
 */
import { E, int, put } from "../../check";
import { P } from "../../mp";

/** 원소를 작은 것부터 «-1, 0, 2»로. 발문은 `\{@\}`로 감싼다. */
export const listText = (xs: readonly number[]) =>
  [...xs].sort((a, b) => a - b).join(", ");
/** «-1, 0, 2» → [-1, 0, 2]. 정수가 아니면 던진다. */
export function readList(text: string): number[] {
  const xs = String(text)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      if (!/^-?\d+$/.test(t)) throw Error(`집합의 원소가 정수가 아니다: ${t}`);
      return Number(t);
    });
  if (new Set(xs).size !== xs.length) throw Error("같은 원소가 두 번 있다");
  return xs;
}

/**
 * x에 대한 식의 함숫값. 다항식과 `|…|`(안은 다항식, 겹치지 않음)만 읽는다. 절댓값은 안을 먼저 계산해 수로 바꾼 뒤
 * 남은 다항식에 x를 넣는다.
 */
export function valueAt(text: string, x: number): number {
  const flat = String(text)
    .replace(/\\left\||\\right\|/g, "|")
    .replace(/\|([^|]+)\|/g, (_, inner: string) => {
      const v = int(put(E(inner), "x", x));
      return `(${Math.abs(v)})`;
    });
  if (flat.includes("|")) throw Error(`절댓값을 읽지 못했다: ${text}`);
  return int(put(E(flat), "x", x));
}

/** 높은 차수부터의 계수로 쓴 x의 다항식 */
export const polyText = (cs: readonly number[], letter = "x") =>
  P.coef(cs, letter).tex;
/** |x-p|+q 꼴(계수 k)의 글 */
export function absText(k: number, p: number, q: number) {
  const inner = p ? `x${p > 0 ? "-" : "+"}${Math.abs(p)}` : "x";
  const head = k === 1 ? "" : k === -1 ? "-" : `${k}`;
  return `${head}|${inner}|${q ? (q > 0 ? `+${q}` : `${q}`) : ""}`;
}

/** 합의 글 «a+b+(−c)=s». 0은 더하지 않는다. 더할 것이 하나면 «s»만. */
export function sumText(vs: readonly number[]) {
  const s = vs.reduce((a, v) => a + v, 0);
  const shown = vs.filter((v) => v);
  if (shown.length <= 1) return `${s}`;
  return `${shown.map((v, i) => (i && v < 0 ? `(${v})` : `${v}`)).join("+")}=${s}`;
}
/** 서로 다른 값만, 작은 것부터 */
export const distinct = (vs: readonly number[]) =>
  [...new Set(vs)].sort((a, b) => a - b);
/** 음수를 괄호로 싼 수(식 안에 넣을 때) */
export const wrap = (v: number) => (v < 0 ? `(${v})` : `${v}`);
