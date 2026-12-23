import { COMBO_SHOWN_FROM } from "@/lib/math-srs/combo";
import type {
  ArcadeConcept,
  ArcadeMark,
  ArcadeSummary,
  ArcadeWrongItem,
} from "./types";

/**
 * «답을 써서 내는» 두 게임(유형 계산 · 예·반례 쓰기)의 한 판 — 묻기 → 풀이 → 다음 … → 끝.
 * 시간에 쫓기지 않는다: 종이에 풀어도 되는 문항이라 연속 정답도 시간을 보지 않는다.
 * 순수 함수다. 판정은 문항이 들고 온 `judge` 가 한다.
 */

/** `form` — 값은 맞지만 쓰는 꼴이 다르거나(약분) 아직 읽을 수 없는 답. 틀림으로 세지 않고 다시 쓰게 한다. */
export type EntryVerdict =
  { kind: "right" | "wrong" } | { kind: "form"; message: string };

export type EntryField = { label: string; unit?: string };

export type EntryItem = {
  id: string;
  /** 약한 유형을 세는 열쇠 — 유형 계산은 연산대장 유형 id. */
  kind: string;
  /** 유형 · 소단원 이름. */
  label: string;
  /** 문장 · 식. `formula` 는 크게 그린다. */
  lines: { text: string; formula?: boolean }[];
  svg?: string;
  /** 쓰는 칸 — 보기로 답하는 문항은 빈 목록. */
  fields: EntryField[];
  choices?: string[];
  judge: (given: readonly string[]) => EntryVerdict;
  /** 정답(또는 답이 되는 보기 하나). */
  correct: string;
  why: string;
  /** 이 문항이 묻는 개념 — 틀렸을 때 뜻 문장을 함께 보인다. */
  concept?: ArcadeConcept;
};

export type EntryAnswer = {
  item: EntryItem;
  given: string[] | null;
  mark: ArcadeMark;
  elapsedMs: number;
};

export type EntryState = {
  items: EntryItem[];
  index: number;
  answers: EntryAnswer[];
  streak: number;
  bestStreak: number;
  grew: boolean;
  phase: "asking" | "feedback" | "done";
  /** 다시 쓰게 하는 말 — 답을 고치면 화면이 지운다. */
  notice: string | null;
  retryOnly: boolean;
};

export const ENTRY_ROUND_SIZE = 10;

export function entryStart(
  items: readonly EntryItem[],
  opts?: { retryOnly?: boolean },
): EntryState {
  return {
    items: [...items],
    index: 0,
    answers: [],
    streak: 0,
    bestStreak: 0,
    grew: false,
    phase: items.length ? "asking" : "done",
    notice: null,
    retryOnly: opts?.retryOnly ?? false,
  };
}

/** `given` 이 null 이면 «아직 모르겠어요». 빈 칸이 있으면 받지 않는다. */
export function entryAnswer(
  state: EntryState,
  given: readonly string[] | null,
  elapsedMs: number,
): EntryState {
  const item = state.items[state.index];
  if (state.phase !== "asking" || !item) return state;
  if (given && (!given.length || given.some((each) => !each.trim())))
    return state;
  const verdict = given ? item.judge(given) : null;
  if (verdict?.kind === "form") return { ...state, notice: verdict.message };
  const mark: ArcadeMark = verdict ? verdict.kind : "pass";
  const streak =
    mark === "right" ? state.streak + 1 : mark === "wrong" ? 0 : state.streak;
  return {
    ...state,
    answers: [
      ...state.answers,
      {
        item,
        given: given ? given.map((each) => each.trim()) : null,
        mark,
        elapsedMs: Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0,
      },
    ],
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    grew: mark === "right" && streak >= COMBO_SHOWN_FROM,
    phase: "feedback",
    notice: null,
  };
}

/** 틀린 유형을 몇 문항 뒤에 다시 묻는가. 바로 다음은 방금 본 풀이를 베끼는 것에 가깝다. */
export const REASK_AFTER = 2;

/**
 * 다음으로. 못 맞힌 유형이면 두 문항 뒤의 자리를 같은 유형의 다른 문항으로 바꾼다(`spare` 에서) —
 * 판의 문항 수는 그대로다. 한 유형은 한 판에 한 번만 다시 묻는다.
 */
export function entryNext(
  state: EntryState,
  spare: readonly EntryItem[] = [],
): EntryState {
  if (state.phase !== "feedback") return state;
  const index = state.index + 1;
  let { items } = state;
  const last = state.answers.at(-1);
  const at = index + REASK_AFTER - 1;
  if (!state.retryOnly && last && last.mark !== "right" && at < items.length) {
    const kind = last.item.kind;
    const used = new Set(items.map((item) => item.id));
    const sibling = spare.find(
      (item) => item.kind === kind && !used.has(item.id),
    );
    const again = items.filter((item) => item.kind === kind).length > 1;
    if (sibling && !again)
      items = items.map((item, i) => (i === at ? sibling : item));
  }
  return {
    ...state,
    items,
    index,
    grew: false,
    phase: index < items.length ? "asking" : "done",
  };
}

/** 틀린 것 한 줄에 적을 «내 답» — 칸이 둘이면 이름을 붙인다. */
export function entryGivenText(item: EntryItem, given: readonly string[]) {
  if (item.choices) return item.choices[Number(given[0])] ?? "";
  return given
    .map((each, i) =>
      item.fields.length > 1 ? `${item.fields[i]?.label} = ${each}` : each,
    )
    .join(", ");
}

export function entrySummary(
  game: "drill" | "example",
  state: EntryState,
): ArcadeSummary {
  const missed = state.answers.filter((answer) => answer.mark !== "right");
  return {
    game,
    score: state.answers.length - missed.length,
    total: state.items.length,
    bestStreak: state.bestStreak,
    elapsedMs: state.answers.reduce((sum, each) => sum + each.elapsedMs, 0),
    marks: state.answers.map((answer) => answer.mark),
    wrong: missed.map(({ item, given }): ArcadeWrongItem => ({
      id: item.id,
      label: item.label,
      prompt: item.lines.map((line) => line.text).join(" "),
      ...(item.svg ? { svg: item.svg } : {}),
      mine: given ? entryGivenText(item, given) : "모르겠어요",
      correct: item.correct,
      why: item.why,
    })),
    extras: [],
    retryOnly: state.retryOnly,
    results: state.answers.map(({ item, mark }) => ({
      kind: item.kind,
      label: item.label,
      right: mark === "right",
    })),
  };
}

/* ── 수 읽기 ─────────────────────────────────────────────── */

export type Fraction = { n: bigint; d: bigint };

/** 자판으로 친 정수 · 소수 · 분수. 전각 · 여러 가지 빼기 부호 · 띄어쓰기를 받는다. */
export function readNumber(
  raw: string,
): (Fraction & { slash: boolean }) | null {
  const text = raw
    .normalize("NFKC")
    .replace(/[−–—]/g, "-")
    .replace(/[\s,]/g, "")
    .replace(/^\+/, "");
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:\/(-?)(\d+))?$/.exec(text);
  if (!match) return null;
  const [, sign, whole, decimals = "", underSign, under] = match;
  if (decimals && under) return null;
  const n = BigInt(whole! + decimals);
  const d = under ? BigInt(under) : BigInt(10) ** BigInt(decimals.length);
  if (d === BigInt(0)) return null;
  const negative = (sign === "-") !== (underSign === "-");
  return { n: negative ? -n : n, d, slash: Boolean(under) };
}

const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a);
export const isReduced = ({ n, d }: Fraction) =>
  gcd(n < BigInt(0) ? -n : n, d) === BigInt(1);
export const sameNumber = (a: Fraction, b: Fraction) => a.n * b.d === b.n * a.d;
