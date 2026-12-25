/**
 * 경우의 수 확장 판(HC10301 · HC10302)의 공통 도구. 공개한 차시 파일과 `kit.ts` · `check.ts`의 글은 바꾸지 않는다.
 *
 * - `answerTwin`: 같은 유형(공개한 판 포함)에서 정답이 같은 조건을 한 문항으로 보게 하는 열쇠
 * - `rowFault`: 채점 줄의 «흔한 오류»대로 계산한 값이 정답이나 다른 채점 줄의 맞는 값과 같은 조건을 찾는다
 * - `josaFault`: 깨진 조사와 어미(«방향를», «두 점이다이므로», «없다로 답했다»)를 찾는다
 */
import { matches, pieceOf } from "../../check";
import { inspectSpec } from "../../family";
import type { HighCase, HighExpansion, HighSpec, More } from "../../spec";
import { ROW_VALUES, type At } from "./kit";

/** 발문의 수 하나를 1 늘리거나 식의 부호 하나를 바꾼 글(공통 시험 `scripts/qa/high-items/mutations.ts`의 `changed`와 같은 규칙) */
const bumped = (slot: string): string[] => [
  ...[...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index + m[0].length),
  ),
  ...[...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index + 1),
  ),
];
const textsOf = (v: unknown): string[] =>
  typeof v === "string"
    ? [v]
    : Array.isArray(v)
      ? v.flatMap(textsOf)
      : v && typeof v === "object"
        ? Object.values(v).flatMap(textsOf)
        : [];
/**
 * 발문의 수 하나를 바꾸어도 검산의 답과 중간값이 그대로인 조건이면 그 까닭(공통 시험의 변조 시험이 걸리는 조건).
 * 예: «1부터 110까지 7의 배수» — 111로 바꾸어도 답이 같다. 저작이 `idle`로 밝힌 자리는 보지 않는다.
 * 중간값은 풀이의 모든 글(오답 설명 포함)에서 찾으므로 공통 시험보다 조금 덜 거른다 — 마지막 판정은 공통 시험이다.
 */
export const tamperKept =
  (s: HighSpec) =>
  (...args: unknown[]): string | false => {
    let item: HighCase;
    try {
      item = s.make(...args);
    } catch {
      return false;
    }
    const slots = item.slots.map(String);
    const text = textsOf(item.steps).join("\n");
    for (let i = 0; i < slots.length; i++) {
      if (s.idle?.slots.includes(i)) continue;
      for (const next of bumped(slots[i])) {
        const swapped = slots.map((v, j) => (i === j ? next : v));
        try {
          // 경우의 수 차시는 그림이 없고, 객관식도 검산은 발문만 읽는다.
          const r = inspectSpec(s, swapped, item.form ?? 0, [], undefined);
          if (
            matches(item.answer, r.answer) &&
            r.facts.flat().every((x) => pieceOf(text, x))
          )
            return `변조 ${slots[i]} → ${next}에도 답과 중간값이 같음`;
        } catch {
          // 검산이 던지면 변조가 걸러진 것이다.
        }
      }
    }
    return false;
  };
type Pins = Readonly<Record<string, readonly (readonly unknown[])[]>>;
const pinOne = (
  m: unknown,
  list: readonly (readonly unknown[])[],
): More<never> =>
  ({
    ...(m as object),
    each: () => list.map((a) => [...a]),
    count: list.length,
    pinned: list,
  }) as unknown as More<never>;
/** 새 구조를 고정표로 묶는다(표에 있는 유형만 — 2026-12-24 결정). */
export const pinned =
  (pins: Pins) =>
  (s: HighSpec): HighSpec =>
    s.more && pins[s.key] ? { ...s, more: pinOne(s.more, pins[s.key]) } : s;
/** 공개한 유형을 늘린 판(`HighExpansion.more`)을 고정표로 묶는다. 표의 열쇠는 늘린 판의 유형 이름(«~2»)이다. */
export const pinnedMore = (
  record: HighExpansion["more"],
  pins: Pins,
): HighExpansion["more"] =>
  Object.fromEntries(
    Object.entries(record).map(([k, m]) => [
      k,
      pins[`${k}~2`] && m.count > 0 ? pinOne(m, pins[`${k}~2`]) : m,
    ]),
  );
type Test = (...a: unknown[]) => string | false | undefined | null;
const guardMore = (s: HighSpec, m: unknown): More<never> => {
  const own = (m as { test?: Test }).test;
  const test: Test = (...a) => own?.(...a) || tamperKept(s)(...a);
  return { ...(m as object), test } as unknown as More<never>;
};
/** 새 구조의 `more.test`에 변조 거름(`tamperKept`)을 더한다. */
export const guarded = (s: HighSpec): HighSpec =>
  s.more ? { ...s, more: guardMore(s, s.more) } : s;
/** 공개한 유형을 늘린 판(`HighExpansion.more`)의 `test`마다 변조 거름을 더한다. */
export const guardedMore = (
  specOf: (key: string) => HighSpec,
  record: HighExpansion["more"],
): HighExpansion["more"] =>
  Object.fromEntries(
    Object.entries(record).map(([k, m]) => [k, guardMore(specOf(k), m)]),
  );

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
export const withAt = <T extends readonly unknown[]>(
  list: readonly T[],
): [...T, At][] => list.flatMap((t) => AT.map((at): [...T, At] => [...t, at]));
/** `withAt`과 같되 조건마다 정답 번호의 차례를 하나씩 돌린다(뒤 후보가 앞 후보와 같은 번호부터 줄 서지 않게). */
export const withAtTurn = <T extends readonly unknown[]>(
  list: readonly T[],
): [...T, At][] =>
  list.flatMap((t, i) =>
    AT.map((_, j): [...T, At] => [...t, AT[(i + j) % AT.length]]),
  );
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
    if (right.has(v.error))
      return `흔한 오류의 값 ${v.error}이 맞는 값과 같습니다.`;
  return false;
}

/**
 * 공개한 유형을 늘린 판의 «흔한 오류를 끝까지 따라 푼 답». 공개한 채점 줄은 글을 바꿀 수 없어 `row`에 값을 적지 못하므로,
 * 늘린 판이 유형마다 조건에서 따로 계산해 둔다(채점 줄의 차례대로). 고르는 단계(`finalFault`)와 시험이 함께 쓴다.
 */
export const FINALS = new Map<
  string,
  (...args: never[]) => readonly (number | string)[]
>();
/** 공개한 유형 `key`의 끝까지 따라 푼 답을 적어 두고, 그 유형의 `audit`으로 쓸 검사를 돌려준다. */
export const finals = <A extends unknown[]>(
  key: string,
  of: (...args: A) => readonly (number | string)[],
) => {
  FINALS.set(
    key,
    of as unknown as (...args: never[]) => readonly (number | string)[],
  );
  return (item: HighCase | null, ...args: A) => finalFault(item, of(...args));
};
/**
 * 채점 줄마다 흔한 오류를 저지른 채 끝까지 풀었을 때의 답이 있고, 그 답이 정답과 다른가. 줄에 적힌 값(`row`의 `final`)이
 * 없으면 `given`(늘린 판이 따로 계산한 값, 줄의 차례대로)을 쓴다. 흠이면 까닭을 돌려준다.
 */
export function finalFault(
  item: HighCase | null,
  given?: readonly (number | string)[],
): string | false {
  if (!item) return false;
  const lines = item.steps
    .filter((l): l is Exclude<typeof l, string> => typeof l !== "string")
    .map((l) => ROW_VALUES.get(l))
    .filter((v) => v !== undefined);
  const answer = item.answer.replace(/\$/g, "").replace(/\s/g, "");
  for (const [i, v] of lines.entries()) {
    const end =
      v.final ??
      (given?.[i] === undefined ? undefined : `${given[i]}`.replace(/\s/g, ""));
    if (end === undefined)
      return `${i + 1}번째 채점 줄의 흔한 오류를 끝까지 따라 푼 답이 없습니다.`;
    if (end === answer)
      return `${i + 1}번째 채점 줄의 흔한 오류를 끝까지 따라 풀어도 정답 ${answer}이 나옵니다.`;
  }
  return false;
}

/**
 * 늘린 판의 글 손질(`More.patch`)은 채점 줄을 새 배열로 만들어 `row`가 적어 둔 값을 잃는다. 손질 앞의 줄의 값을
 * 같은 자리의 새 줄로 옮긴다(글만 바꾸고 값은 그대로인 손질에만 쓴다).
 */
export const carry = (from: HighCase, to: HighCase): HighCase => {
  from.steps.forEach((l, i) => {
    const n = to.steps[i];
    if (
      typeof l === "string" ||
      typeof n === "string" ||
      n === undefined ||
      n === l
    )
      return;
    const v = ROW_VALUES.get(l);
    if (v) ROW_VALUES.set(n, v);
  });
  return to;
};
/**
 * 채점 줄 `at`의 한 칸(0 만점 · 1 부분 · 2 대안 · 3 오류)을 바꾸고 값은 잇는다. `to`가 함수이면 옛 글을 받는다.
 * 흔한 오류를 바꾸면 그 값(`error`)도 함께 준다 — 그 값이 맞는 값과 같으면 멈춘다.
 */
export const mend = (
  item: HighCase,
  at: number,
  part: 0 | 1 | 2 | 3,
  to: string | ((old: string) => string),
  error?: number | string,
): HighCase => {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  const next = [...line] as unknown as string[];
  next[part] = typeof to === "string" ? to : to(line[part] as string);
  const out = carry(item, {
    ...item,
    steps: item.steps.map((l, i) =>
      i === at ? (next as unknown as typeof l) : l,
    ),
  });
  if (error !== undefined) {
    const v = ROW_VALUES.get(line);
    const e = `${error}`.replace(/\s/g, "");
    if (!v) throw Error(`${at}번 채점 줄의 값이 없습니다.`);
    if (e === v.right)
      throw Error(`바꾼 흔한 오류의 값 ${e}이 맞는 값과 같습니다.`);
    ROW_VALUES.set(out.steps[at] as object, { ...v, error: e });
  }
  return out;
};

/** 새 구조의 채점 줄 검사: 흔한 오류의 값(`rowFault`)과 끝까지 따라 푼 답(`finalFault`) */
export const rubricFault = (item: HighCase | null): string | false =>
  rowFault(item) || finalFault(item);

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
  for (const m of plain.matchAll(
    /([가-힣])(을|를|와|과|으로|로)(?=[\s,.)]|$)/g,
  )) {
    const [whole, ch, p] = m;
    const t = tail(ch);
    if (t < 0) continue;
    // 낱말의 일부인 것(결과, 효과, 그래프로 …)은 앞 글자까지 보아 거른다.
    const before = plain.slice(
      Math.max(0, (m.index ?? 0) - 2),
      (m.index ?? 0) + 1,
    );
    if (
      /결과|효과|사과|교과|이로|그러므로|하므로|이므로|으므로|따라서로|마을|가을|겨울|하늘/.test(
        before + p,
      )
    )
      continue;
    const bad =
      (p === "를" && t !== 0) ||
      (p === "을" && t === 0) ||
      (p === "와" && t !== 0) ||
      (p === "과" && t === 0) ||
      (p === "로" && t !== 0 && t !== 8) ||
      (p === "으로" && (t === 0 || t === 8));
    if (bad) out.push(whole);
  }
  for (const m of plain.matchAll(
    /[가-힣]*(?:다이므로|이다이|다로 (?:답|구|보|셌|세)|다을 )/g,
  ))
    out.push(m[0]);
  return out;
}
