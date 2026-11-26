/**
 * 한 바퀴(8문항) — 원장님 · Codex 합의의 압축 시연판(2026-11-25, 개념 문항은 11-26).
 *   1 해의 뜻 → 2 모든 단계 고르기 → 3 이항의 뜻 → 4 핵심만(자동 채움) → 5 틀린 줄 찾기
 *   → 6 분배법칙의 뜻 → 7 안내 없이 답 고르기 → 8 다시 확인(약한 단계 · 아직 한쪽만 확인한 개념 · 없으면 «무엇을 했나»).
 * «이해했다»는 한 개념을 근거를 묻는 꼴과 적용하는 꼴, 서로 다른 두 꼴에서 첫 선택으로 맞혔을 때(`conceptStatus`).
 * 바퀴가 끝나면 씨앗을 바꿔 새 바퀴 — 문제가 끊기지 않는다(하루 30분 목표).
 */
import {
  buildAnswerItem,
  buildFindErrorItem,
  buildGuidedItem,
  buildRecheckItem,
  buildWhyItem,
  type AnswerItem,
  type FindErrorItem,
  type GuidedItem,
  type StepKind,
  type Tier,
  type WhyItem,
} from "./generate";
import {
  buildDistributeValueItem,
  buildMoveMeaningItem,
  buildSubstituteItem,
  type Concept,
  type ConceptItem,
} from "./concept";

import { buildWordItem, type WordItem, type WordKind } from "./word";

export type RoundItem =
  GuidedItem | FindErrorItem | AnswerItem | WhyItem | ConceptItem | WordItem;

/** 시안의 두 갈래 — 식만(8문항 바퀴) · 활용 문제(유형 넷 바퀴). */
export type RoundMode = "eq" | "word";

export type RoundRole =
  | "conceptSolution"
  | "full"
  | "conceptEquality"
  | "focused"
  | "findError"
  | "conceptDistribute"
  | "answer"
  | "recheck"
  | "wordConsecutive"
  | "wordAge"
  | "wordPrice"
  | "wordSpeed";

export const ROUND_ROLES: readonly RoundRole[] = [
  "conceptSolution",
  "full",
  "conceptEquality",
  "focused",
  "findError",
  "conceptDistribute",
  "answer",
  "recheck",
];

/** 활용 문제 바퀴 — 유형 넷을 차례로(원장님 2026-11-26 «전부»). */
export const WORD_ROLES: readonly RoundRole[] = [
  "wordConsecutive",
  "wordAge",
  "wordPrice",
  "wordSpeed",
];

const WORD_ROLE_KIND: Partial<Record<RoundRole, WordKind>> = {
  wordConsecutive: "consecutive",
  wordAge: "age",
  wordPrice: "price",
  wordSpeed: "speed",
};

export const rolesFor = (mode: RoundMode): readonly RoundRole[] =>
  mode === "word" ? WORD_ROLES : ROUND_ROLES;

export const ROLE_LABEL: Record<RoundRole, string> = {
  wordConsecutive: "활용 · 연속하는 수",
  wordAge: "활용 · 나이",
  wordPrice: "활용 · 개수와 금액",
  wordSpeed: "활용 · 거리 · 속력 · 시간",
  conceptSolution: "해의 뜻",
  conceptEquality: "이항의 뜻",
  conceptDistribute: "분배법칙의 뜻",
  full: "풀이 따라가기",
  focused: "핵심 단계만",
  findError: "틀린 줄 찾기",
  answer: "답 고르기",
  recheck: "다시 확인",
};

/** 한 물음의 기록 — 첫 선택과 다시 고른 것을 가른다. */
export interface QuestionRecord {
  round: number;
  itemIndex: number;
  role: RoundRole;
  /** 단계 물음 · 틀린 줄 · 무엇을 했나의 단계 종류. 답 고르기는 없다. */
  kind?: StepKind;
  /** 문항의 꼴 — 근거를 묻나(substitute · moveMeaning · distributeValue · why) 적용하나(step · findError · answer). */
  form?: string;
  /** 이 물음이 보여 주는 개념(동류항 정리 단계는 없음). */
  concept?: Concept;
  stepIndex?: number;
  /** 고른 보기 번호(0부터) — 차례대로. */
  picks: number[];
  answerIndex: number;
  /** «아직 모르겠어요» 또는 두 번 틀려 풀이를 연 것. */
  revealed: boolean;
  /** 자동으로 채운 단계 — 성공으로 세지 않는다. */
  autoFilled: boolean;
  /** 보기를 고르기까지 걸린 시간(ms) — 판정에 쓰지 않는다. */
  firstMs?: number;
}

export const firstTry = (r: QuestionRecord) =>
  !r.revealed && !r.autoFilled && r.picks[0] === r.answerIndex;
const missed = (r: QuestionRecord) =>
  !r.autoFilled &&
  (r.revealed || (r.picks.length > 0 && r.picks[0] !== r.answerIndex));
const GUIDED_ROLES: ReadonlySet<RoundRole> = new Set([
  "full",
  "focused",
  "recheck",
  ...WORD_ROLES,
]);

/**
 * 안내 단계에서 **최근 두 번** 모두 처음에 맞힌 종류 — 다음 문제에서 자동으로 채운다.
 * 한 번이면 우연 · 패턴 인식으로도 건너뛰게 된다(Codex 2026-11-26).
 */
export function masteredKinds(
  records: readonly QuestionRecord[],
): Set<StepKind> {
  const byKind = new Map<StepKind, QuestionRecord[]>();
  for (const r of records)
    if (r.kind && GUIDED_ROLES.has(r.role) && !r.autoFilled)
      byKind.set(r.kind, [...(byKind.get(r.kind) ?? []), r]);
  return new Set(
    [...byKind]
      .filter(([, rs]) => rs.length >= 2 && rs.slice(-2).every(firstTry))
      .map(([k]) => k),
  );
}

const KIND_CONCEPT: Partial<Record<StepKind, Concept>> = {
  distribute: "distribute",
  moveConst: "equality",
  moveX: "equality",
  divide: "equality",
};

/** 근거를 묻는 꼴 — 나머지(step · findError · answer)는 적용하는 꼴. */
export const GROUND_FORMS: ReadonlySet<string> = new Set([
  "substitute",
  "moveMeaning",
  "distributeValue",
  "why",
]);

/** 물음의 꼴과 개념 — 기록을 남길 때 붙인다. */
export function recordTags(
  item: RoundItem,
  kind?: StepKind,
  stageIndex?: number,
): { form: string; concept?: Concept } {
  if (item.type === "concept")
    return { form: item.form, concept: item.concept };
  if (item.type === "word") {
    const stage =
      stageIndex !== undefined ? item.stages[stageIndex] : undefined;
    if (stage && stage.stage !== "solve")
      return { form: `word-${stage.stage}` };
    return { form: "step", concept: kind ? KIND_CONCEPT[kind] : undefined };
  }
  if (item.type === "answer") return { form: "answer", concept: "solution" };
  const form = item.type === "guided" ? "step" : item.type;
  return { form, concept: kind ? KIND_CONCEPT[kind] : undefined };
}

export interface ConceptState {
  /** 근거를 묻는 꼴을 처음 선택으로 맞혔다. */
  ground: boolean;
  /** 적용하는 꼴을 처음 선택으로 맞혔다. */
  apply: boolean;
}

/** 개념마다 근거 · 적용을 처음 선택으로 맞혔나 — 둘 다면 «다른 문제에서도 확인했어요». */
export function conceptStatus(
  records: readonly QuestionRecord[],
): Record<Concept, ConceptState> {
  const out: Record<Concept, ConceptState> = {
    solution: { ground: false, apply: false },
    equality: { ground: false, apply: false },
    distribute: { ground: false, apply: false },
  };
  for (const r of records) {
    if (!r.concept || !r.form || !firstTry(r)) continue;
    if (GROUND_FORMS.has(r.form)) out[r.concept].ground = true;
    else out[r.concept].apply = true;
  }
  return out;
}

/** 틀렸거나 풀이를 연 종류 가운데, 그 뒤에 처음에 맞히지 못한 것 — 최근 것이 뒤에 온다. */
export function weakKinds(records: readonly QuestionRecord[]): Set<StepKind> {
  const weak = new Set<StepKind>();
  for (const r of records) {
    if (!r.kind || r.autoFilled || r.role === "answer") continue;
    if (firstTry(r)) weak.delete(r.kind);
    else if (missed(r)) {
      weak.delete(r.kind);
      weak.add(r.kind);
    }
  }
  return weak;
}

export function roundSeed(seed: number, round: number, index: number) {
  return seed * 1009 + round * 101 + index * 17;
}

export function buildRoundItem(
  round: number,
  index: number,
  seed: number,
  records: readonly QuestionRecord[],
  mode: RoundMode = "eq",
): RoundItem {
  const s = roundSeed(seed, round, index);
  const role = rolesFor(mode)[index]!;
  const wordKind = WORD_ROLE_KIND[role];
  if (wordKind) return buildWordItem(wordKind, s, masteredKinds(records));
  const cycle = <T>(xs: T[]) => xs[round % xs.length]!;
  switch (role) {
    case "wordConsecutive":
    case "wordAge":
    case "wordPrice":
    case "wordSpeed":
      throw new Error("활용 문제는 위에서 만든다");
    case "conceptSolution":
      return buildSubstituteItem(round === 0 ? 1 : cycle<Tier>([2, 4, 3]), s);
    case "conceptEquality":
      return buildMoveMeaningItem(round === 0 ? 1 : cycle<Tier>([3, 4, 2]), s);
    case "conceptDistribute":
      return buildDistributeValueItem(s, round > 0);
    case "full":
      return round === 0
        ? buildGuidedItem(2, s, new Set())
        : buildGuidedItem(cycle<Tier>([2, 3, 4]), s, masteredKinds(records));
    case "focused":
      return buildGuidedItem(
        round === 0 ? 3 : cycle<Tier>([4, 2, 3]),
        s,
        masteredKinds(records),
      );
    case "findError":
      return buildFindErrorItem(4, s);
    case "answer":
      return buildAnswerItem(cycle<Tier>([3, 4]), s);
    case "recheck": {
      const weak = [...weakKinds(records)];
      const kind = weak[weak.length - 1];
      if (kind) return buildRecheckItem(kind, s);
      // 한쪽 꼴로만 확인한 개념 — 다른 꼴로 다시 묻는다
      const st = conceptStatus(records);
      if (st.distribute.ground && !st.distribute.apply)
        return buildRecheckItem("distribute", s);
      if (st.distribute.apply && !st.distribute.ground)
        return buildDistributeValueItem(s, true);
      if (st.equality.ground && !st.equality.apply)
        return buildRecheckItem("moveConst", s);
      if (st.equality.apply && !st.equality.ground)
        return buildMoveMeaningItem(4, s);
      if (st.solution.ground && !st.solution.apply)
        return buildAnswerItem(4, s);
      if (st.solution.apply && !st.solution.ground)
        return buildSubstituteItem(4, s);
      return buildWhyItem(4, s);
    }
  }
}
