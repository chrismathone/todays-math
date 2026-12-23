import {
  ENTRY_ROUND_SIZE,
  isReduced,
  readNumber,
  sameNumber,
  type EntryItem,
  type EntryVerdict,
} from "./entry";
import { arcadeRng } from "./rng";
import { weakKindList, type WeakKinds } from "./weak";

/** 유형 계산(G) — 서버가 뽑은 문항(`drillStandard.ts`)을 한 판으로 고르고 판정한다. */

/** 수 하나는 [분자, 양의 분모] — 정확한 값이라 글로 나른다. */
export type DrillAnswer = { labels?: string[]; values: [string, string][] };

/** 서버에서 화면으로 가는 꼴 — 함수가 없다. */
export type DrillItem = {
  id: string;
  kind: string;
  label: string;
  lines: { text: string; formula?: boolean }[];
  svg?: string;
  answer?: DrillAnswer;
  choices?: string[];
  answerIndex?: number;
  unit: string;
  correct: string;
  why: string;
};

export const UNREADABLE = "수로 써요. 분수는 3/4처럼 써요.";
export const NOT_REDUCED = "값은 맞아요. 기약분수로 써요.";

/** 학생이 덧붙인 «x=» · 단위는 떼고 읽는다. */
function bare(raw: string, unit: string) {
  const text = raw
    .normalize("NFKC")
    .trim()
    .replace(/^[a-z]\s*=\s*/i, "");
  const tail = unit.normalize("NFKC");
  return tail && text.endsWith(tail) ? text.slice(0, -tail.length) : text;
}

export function judgeDrill(
  item: DrillItem,
  given: readonly string[],
): EntryVerdict {
  if (!item.answer)
    return { kind: Number(given[0]) === item.answerIndex ? "right" : "wrong" };
  const numbers = given.map((each) => readNumber(bare(each, item.unit)));
  if (numbers.some((number) => number === null))
    return { kind: "form", message: UNREADABLE };
  const right = item.answer.values.every(([n, d], i) =>
    sameNumber(numbers[i]!, { n: BigInt(n), d: BigInt(d) }),
  );
  if (!right) return { kind: "wrong" };
  return numbers.some((number) => number!.slash && !isReduced(number!))
    ? { kind: "form", message: NOT_REDUCED }
    : { kind: "right" };
}

export function drillEntry(item: DrillItem): EntryItem {
  const { answer, unit, ...rest } = item;
  return {
    id: rest.id,
    kind: rest.kind,
    label: rest.label,
    lines: rest.lines,
    ...(rest.svg ? { svg: rest.svg } : {}),
    ...(rest.choices
      ? { choices: rest.choices.map((choice) => `$${choice}$`) }
      : {}),
    fields: answer
      ? answer.values.map((_, i) => ({
          label: answer.labels?.[i] ?? "답",
          ...(unit ? { unit } : {}),
        }))
      : [],
    judge: (given) => judgeDrill(item, given),
    correct: rest.correct,
    why: rest.why,
  };
}

/** 한 판에서 약한 유형이 차지하는 끝 — 다 채우면 새 유형을 만날 자리가 없다. */
export const WEAK_PER_ROUND = 5;

/**
 * 한 판 — 다시 볼 유형부터 다섯까지, 나머지는 유형마다 하나씩 고르게. 유형이 열보다 적으면 한 바퀴 더 돈다.
 * 다시 볼 유형은 앞에 몰지 않고 섞는다(약한 것만 이어지면 첫머리에서 지친다).
 */
export function pickDrillRound(
  pool: readonly EntryItem[],
  weak: WeakKinds,
  seed: number,
  size = ENTRY_ROUND_SIZE,
): EntryItem[] {
  const rng = arcadeRng(seed);
  const byKind = new Map<string, EntryItem[]>();
  for (const item of rng.shuffle(pool))
    byKind.set(item.kind, [...(byKind.get(item.kind) ?? []), item]);
  const first = weakKindList(weak)
    .filter((kind) => byKind.has(kind))
    .slice(0, WEAK_PER_ROUND);
  const kinds = [
    ...first,
    ...rng.shuffle([...byKind.keys()].filter((kind) => !first.includes(kind))),
  ];
  const picked: EntryItem[] = [];
  for (let turn = 0; picked.length < size; turn++) {
    const layer = kinds.flatMap((kind) => byKind.get(kind)![turn] ?? []);
    if (!layer.length) break;
    picked.push(...layer.slice(0, size - picked.length));
  }
  return rng.shuffle(picked);
}
