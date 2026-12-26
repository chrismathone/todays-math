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

const LETTERS = ["ㄱ", "ㄴ", "ㄷ"];
/**
 * <보기> 고르기에서 잘못 아는 학생 하나 — 그 잘못을 세 진술에 똑같이 적용해 판단한다.
 * `because(i, took)` 는 i 째 진술을 잘못 넣은(took) · 잘못 뺀 까닭이고, 진술의 이름 자리는 «@» 로 둔다
 * (까닭이 같은 진술은 «ㄱ, ㄷ» 으로 묶어 한 문장으로 쓴다).
 */
export type Student = {
  sees: (i: number) => boolean;
  because: (i: number, took: boolean) => string;
};
/**
 * <보기> 고르기의 정답과 오답. 오답은 학생마다 «그 잘못을 세 진술에 모두 적용한 결과» 이고, 설명은 정답과 다른 진술
 * 하나하나를 왜 넣었는지 · 왜 뺐는지 빠짐없이 적는다 — 그래서 적힌 실수를 모두 넣어 판단하면 그 보기가 나온다.
 * 앞의 학생이 먼저이고, 같은 보기 · 빈 보기는 건너뛴다.
 */
export function explained(
  ok: readonly boolean[],
  students: readonly Student[],
  seed?: number,
) {
  const answer = LETTERS.filter((_, i) => ok[i]).join(", ");
  if (!answer) throw Error("옳은 것이 없습니다.");
  const seen = new Set([answer]);
  const wrong: [string, string][] = [];
  for (const s of students) {
    const picked = [0, 1, 2].filter((i) => s.sees(i));
    const text = picked.map((i) => LETTERS[i]).join(", ");
    if (!picked.length || seen.has(text)) continue;
    seen.add(text);
    const groups = new Map<string, number[]>();
    for (const i of [0, 1, 2].filter((j) => s.sees(j) !== ok[j])) {
      const why = s.because(i, s.sees(i));
      groups.set(why, [...(groups.get(why) ?? []), i]);
    }
    const why = [...groups]
      .map(([w, is]) => w.replace("@", is.map((i) => LETTERS[i]).join(", ")))
      .join(" ");
    wrong.push([text, why]);
  }
  return {
    answer,
    wrong: seed === undefined ? wrong : placeAnswer(answer, wrong, seed),
  };
}
/**
 * 지면에 나갈 오답 넷을 고른다 — <보기> 고르기의 보기는 «글자 수 → 글자 차례» 로 놓이므로(`family.ts` 의 arrange),
 * 정답보다 앞에 설 오답의 수를 문항마다(seed) 정해 정답 번호가 한쪽에 몰리지 않게 한다. 고른 넷을 앞에, 나머지를 뒤에 둔다.
 */
export function placeAnswer<W extends readonly [string, string]>(
  answer: string,
  wrong: readonly W[],
  seed: number,
): W[] {
  const before = (w: string) =>
    w.length < answer.length || (w.length === answer.length && w < answer);
  const ahead = wrong.filter(([w]) => before(w));
  const behind = wrong.filter(([w]) => !before(w));
  const want = ((seed % 5) + 5) % 5;
  const take = Math.min(Math.max(want, 4 - behind.length), ahead.length, 4);
  const chosen = [...ahead.slice(0, take), ...behind.slice(0, 4 - take)];
  return [...chosen, ...wrong.filter((w) => !chosen.includes(w))];
}
/**
 * 검토를 지난 문항을 글자까지 그대로 두는 후보 목록. 객관식 정답 번호는 차시 전체에서 등록한 차례대로 세어 고르므로,
 * 앞 유형의 문항 하나가 바뀌면 뒤 유형이 고르는 문항도 바뀐다(3b13bc954 재검토 뒤 고침에서 판별 · 이음매 묶음의 지나간
 * 문항이 그렇게 바뀌었다). 검토를 지난 조건과 일부러 새로 넣는 조건(`keep`)만 후보로 두면 고르는 차례와 상관없이 그
 * 문항이 그대로 나온다. 조건은 `key`(없으면 `JSON.stringify`)의 글로 적는다. 생성기의 후보에 없는 조건을 적으면 던진다 —
 * 정의역 · test · audit 는 그대로 지나야 한다.
 */
export function pinned<T>(
  all: Iterable<T>,
  keep: readonly string[],
  key: (a: T) => string = (a) => JSON.stringify(a),
): T[] {
  const byKey = new Map<string, T>();
  for (const a of all) if (!byKey.has(key(a))) byKey.set(key(a), a);
  return keep.map((k) => {
    const a = byKey.get(k);
    if (a === undefined) throw Error(`고정한 조건이 후보에 없다: ${k}`);
    return a;
  });
}
/** 글의 씨앗(정답 번호를 돌리는 데 쓴다) */
export const seedOf = (text: string) =>
  [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 100003, 7);
/**
 * 오답 설명의 검사 —보기와 정답의 차이에 든 ㄱ, ㄴ, ㄷ 이 설명에 모두 나오는가, 설명에 «넣었다» · «뺐다» 가 차이와 맞는가.
 * 처음 넷(지면에 나가는 것)만 본다.
 */
export function explainedFault(
  answer: string,
  wrong: readonly (readonly [string, string])[],
) {
  if (wrong.length < 4) return "설명할 수 있는 오답이 넷 미만";
  const has = (t: string) => new Set(t.split(", "));
  const right = has(answer);
  for (const [w, why] of wrong.slice(0, 4)) {
    const mine = has(w);
    for (const l of LETTERS) {
      if (mine.has(l) === right.has(l)) continue;
      if (!why.includes(l)) return `${w} 의 설명에 ${l} 이 없음`;
    }
    if ([...mine].some((l) => !right.has(l)) && !why.includes("넣었다"))
      return `${w} 의 설명에 넣은 까닭이 없음`;
    if ([...right].some((l) => !mine.has(l)) && !why.includes("뺐다"))
      return `${w} 의 설명에 뺀 까닭이 없음`;
  }
  return false;
}
