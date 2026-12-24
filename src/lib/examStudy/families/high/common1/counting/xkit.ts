/**
 * 경우의 수 확장 판(HC10301 · HC10302)의 공통 도구. 공개한 차시 파일과 `kit.ts` · `check.ts`의 글은 바꾸지 않는다.
 *
 * - `answerTwin`: 같은 유형(공개한 판 포함)에서 정답이 같은 조건을 한 문항으로 보게 하는 열쇠
 * - `rowFault`: 채점 줄의 «흔한 오류»대로 계산한 값이 정답이나 다른 채점 줄의 맞는 값과 같은 조건을 찾는다
 * - `josaFault`: 깨진 조사와 어미(«방향를», «두 점이다이므로», «없다로 답했다»)를 찾는다
 */
import type { HighCase, HighSpec } from "../../spec";
import { ROW_VALUES, type At } from "./kit";

/** 정답의 열쇠. 만들 수 없는 조건이면 빈 목록. */
export const answerTwin =
  (s: HighSpec) =>
  (...args: unknown[]): string[] => {
    try {
      return [`a:${s.make(...args).answer.replace(/\s/g, "")}`];
    } catch {
      return [];
    }
  };
/** 공개한 차시 목록에서 키로 유형을 찾는다. */
export const specOf = (list: readonly HighSpec[], key: string): HighSpec => {
  const s = list.find((x) => x.key === key);
  if (!s) throw Error(`없는 유형 ${key}`);
  return s;
};
/** 정답의 자리를 가장 안쪽 축으로 두어 같은 수의 후보가 다섯 자리를 모두 가지게 한다. */
export const AT: readonly At[] = [1, 2, 3, 4, 5];
/** 조건마다 정답의 자리 다섯을 붙인다(자리가 가장 안쪽). */
export const withAt = <T extends readonly unknown[]>(list: readonly T[]): [...T, At][] =>
  list.flatMap((t) => AT.map((at): [...T, At] => [...t, at]));
/** 소인수분해(작은 소수부터 [소수, 지수]) */
export const factorize = (v: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= v; p++) {
    let e = 0;
    while (v % p === 0) {
      v /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (v > 1) out.push([v, 1]);
  return out;
};
/** `2^{3}\times 3^{2}\times 5` */
export const powT = (f: readonly (readonly [number, number])[]) =>
  f.map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`)).join("\\times ");
/** 지수의 묶음(크기 차례) — 약수의 개수처럼 지수로만 정해지는 값의 열쇠 */
export const shapeOf = (v: number) =>
  factorize(v)
    .map(([, e]) => e)
    .sort((a, b) => a - b)
    .join(",");

/**
 * 채점 줄의 흔한 오류의 값이 정답 또는 어느 채점 줄의 맞는 값(중간값)과 같으면 그 까닭을 돌려준다. 그런 오류는
 * 잘못 푼 답안이 맞은 값을 적은 것처럼 보인다.
 */
export function rowFault(item: HighCase | null): string | false {
  // 만들 수 없는 조건은 고르는 단계가 따로 버린다.
  if (!item) return false;
  const lines = item.steps
    .filter((l): l is Exclude<typeof l, string> => typeof l !== "string")
    .map((l) => ROW_VALUES.get(l))
    .filter((v) => v !== undefined);
  const answer = item.answer.replace(/\$/g, "").replace(/\s/g, "");
  const right = new Set([answer, ...lines.map((v) => v.right)]);
  for (const v of lines)
    if (right.has(v.error)) return `흔한 오류의 값 ${v.error}이 맞는 값과 같습니다.`;
  return false;
}

/** 받침이 있는 글자인가(ㄹ 받침이면 8) */
const tail = (ch: string): number => {
  const c = ch.charCodeAt(0) - 0xac00;
  if (c < 0 || c > 11171) return -1;
  return c % 28;
};
/**
 * 깨진 조사와 어미. 수식 밖의 한글 낱말 바로 뒤의 을/를 · 와/과 · 으로/로 를 받침으로 맞춰 보고, 어미가 겹친
 * 꼴(«…이다이므로», «…다로 답했다»)을 찾는다. 걸린 조각을 돌려준다.
 */
export function josaFault(text: string): string[] {
  const out: string[] = [];
  const plain = text.replace(/\$[^$]*\$/g, " ");
  for (const m of plain.matchAll(/([가-힣])(을|를|와|과|으로|로)(?=[\s,.)]|$)/g)) {
    const [whole, ch, p] = m;
    const t = tail(ch);
    if (t < 0) continue;
    // 낱말의 일부인 것(결과, 효과, 그래프로 …)은 앞 글자까지 보아 거른다.
    const before = plain.slice(Math.max(0, (m.index ?? 0) - 2), (m.index ?? 0) + 1);
    if (/결과|효과|사과|교과|이로|그러므로|하므로|이므로|으므로|따라서로|마을|가을|겨울|하늘/.test(before + p)) continue;
    const bad =
      (p === "를" && t !== 0) ||
      (p === "을" && t === 0) ||
      (p === "와" && t !== 0) ||
      (p === "과" && t === 0) ||
      (p === "로" && t !== 0 && t !== 8) ||
      (p === "으로" && (t === 0 || t === 8));
    if (bad) out.push(whole);
  }
  for (const m of plain.matchAll(/[가-힣]*(?:다이므로|이다이|다로 (?:답|구|보|셌|세)|다을 )/g)) out.push(m[0]);
  return out;
}
