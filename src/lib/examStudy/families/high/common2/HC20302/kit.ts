/**
 * HC20302 «여러 가지 함수(1)»의 순수 함수 — 구간의 글, 일차식 · 이차식의 글, 단조와 일대일대응의 판정.
 * HC20301 의 글 함수(`../HC20301/kit`)를 그대로 쓴다. 검산도 이 함수로 인쇄된 글을 다시 읽는다.
 */
import { E, int, put } from "../../check";
import { valueAt } from "../HC20301/kit";

export {
  absText,
  distinct,
  exprPool,
  fracText,
  gcd,
  plug,
  lineShape,
  listText,
  polyText,
  readList,
  steady,
  sumText,
  tableKey,
  valueAt,
} from "../HC20301/kit";

/** 닫힌 구간의 집합 «\{x\mid p\le x\le q\}» */
export const closed = (p: number, q: number, v = "x") =>
  `\\{${v}\\mid ${p}\\le ${v}\\le ${q}\\}`;
/** «p\le x\le q» 에서 [p, q] — 발문의 칸(`@\\le x\\le @`)이 아닌 글을 읽을 때 */
export function readClosed(text: string): [number, number] {
  const m = /(-?\d+)\\le\s*[a-z]\\le\s*(-?\d+)/.exec(String(text));
  if (!m) throw Error(`구간을 읽지 못했다: ${text}`);
  return [Number(m[1]), Number(m[2])];
}
/** 정수 칸을 읽는다(아니면 던진다). */
export function num(text: string): number {
  const t = String(text).trim();
  if (!/^-?\d+$/.test(t)) throw Error(`정수가 아니다: ${text}`);
  return Number(t);
}
/** 괄호로 감싼 음수 «(-3)» */
export const wrap = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 일차식 ax+b 의 글 */
export function linText(a: number, b: number, v = "x") {
  const head = a === 1 ? v : a === -1 ? `-${v}` : `${a}${v}`;
  return a ? `${head}${b ? (b > 0 ? `+${b}` : `${b}`) : ""}` : `${b}`;
}
/** 식의 글 e 를 정수 x 에서 계산(절댓값 포함 — `valueAt`), 분수가 나오면 던진다. */
export const at = (e: string, x: number) => valueAt(e, x);
/** 식의 글에 x 를 넣은 유리수 값(분수 허용) — 절댓값은 읽지 않는다. */
export function ratAt(e: string, x: number): number {
  return int(put(E(e), "x", x));
}
/**
 * 정수 점 lo ~ hi 에서 값이 엄격히 증가(1) · 감소(−1) · 그 밖(0). 한 번 꺾이는 일차식 조각과 이차식만 쓰므로
 * 꺾이는 점 · 축이 정수이면 정수 점의 단조가 구간 전체의 단조와 같다.
 */
export function monotone(f: (x: number) => number, lo: number, hi: number) {
  let up = true,
    down = true;
  for (let x = lo; x < hi; x++) {
    const [u, v] = [f(x), f(x + 1)];
    if (!(v > u)) up = false;
    if (!(v < u)) down = false;
  }
  return up ? 1 : down ? -1 : 0;
}
/** 정수 범위 lo ~ hi 의 정수 */
export const ints = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
