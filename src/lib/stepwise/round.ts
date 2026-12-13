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
  | "wordSpeed"
  | "why";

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
  why: "무엇을 했나",
};

export type WritingHint = 0 | 1 | 2 | 3;

export interface WrittenAnswer {
  equation?: string;
  hint: WritingHint;
  attempts: readonly string[];
  shown: boolean;
  twin?: boolean;
  outcome?: "solved" | "stopped";
}

/** 한 물음의 기록 — 보기 선택이나 학생이 직접 쓴 줄을 남긴다. */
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
  written?: WrittenAnswer;
  /** 풀이를 열었거나 힌트의 «그 줄»을 본 것. */
  revealed: boolean;
  /** 자동으로 채운 단계 — 성공으로 세지 않는다. */
  autoFilled: boolean;
  /** 고를 것이 없어(보기 하나 — 괄호 앞이 1 뿐인 괄호 풀기) 채운 줄. 익혀서 넘긴 줄과 다르다 — 익힘 · 다시 묻기 셈에 넣지 않는다. */
  forced?: boolean;
  /** 보기를 고르기까지 걸린 시간(ms) — 판정에 쓰지 않는다. */
  firstMs?: number;
}

export const firstTry = (r: QuestionRecord) =>
  !r.revealed &&
  !r.autoFilled &&
  (r.written
    ? Boolean(r.written.equation) &&
      !r.written.shown &&
      r.written.hint === 0 &&
      r.written.attempts.length === 0
    : r.picks[0] >= 0 && r.picks[0] === r.answerIndex);
const missed = (r: QuestionRecord) =>
  !r.autoFilled &&
  (r.revealed ||
    (r.written
      ? r.written.attempts.length > 0
      : r.picks.length > 0 && r.picks[0] !== r.answerIndex));
const GUIDED_ROLES: ReadonlySet<RoundRole> = new Set([
  "full",
  "focused",
  "recheck",
  ...WORD_ROLES,
]);

/** 익혔다고 보려면 최근 몇 번을 연달아 처음에 맞혀야 하나 — 넷 중 찍어서 셋 연달아는 1/64. */
export const MASTERY_STREAK = 3;
/** 익힌 종류도 이만큼 자동으로 채웠으면 한 번 다시 묻는다 — 익힘이 우연이었는지 · 잊었는지 본다. */
export const MASTERY_RECHECK_AFTER = 3;

/**
 * 안내 단계에서 **최근 세 번** 모두 처음에 맞힌 종류 — 다음 문제에서 자동으로 채운다.
 * 두 번이면 찍는 학생도 여섯 바퀴에 평균 한 종류 이상을 «익혔다»로 건너뛰었다(검토 2026-11-26).
 * 자동으로 채운 것이 {@link MASTERY_RECHECK_AFTER}번 쌓이면 한 번 다시 묻고, 틀리면 익힘에서 내린다.
 */
export function masteredKinds(
  records: readonly QuestionRecord[],
): Set<StepKind> {
  const asked = new Map<StepKind, QuestionRecord[]>();
  const autoSince = new Map<StepKind, number>();
  for (const r of records) {
    if (!r.kind || !GUIDED_ROLES.has(r.role) || r.forced || r.written?.twin)
      continue;
    if (r.autoFilled) {
      autoSince.set(r.kind, (autoSince.get(r.kind) ?? 0) + 1);
      continue;
    }
    // 까닭 고르기는 늘 같은 말이라 익힘의 증거가 아니다 — 다음 줄을 고른 기록으로만 익힘을 센다
    if (r.form === REASON_FORM) continue;
    asked.set(r.kind, [...(asked.get(r.kind) ?? []), r]);
    autoSince.set(r.kind, 0);
  }
  return new Set(
    [...asked]
      .filter(
        ([k, rs]) =>
          rs.length >= MASTERY_STREAK &&
          rs.slice(-MASTERY_STREAK).every(firstTry) &&
          (autoSince.get(k) ?? 0) < MASTERY_RECHECK_AFTER,
      )
      .map(([k]) => k),
  );
}

const KIND_CONCEPT: Partial<Record<StepKind, Concept>> = {
  distribute: "distribute",
  moveConst: "equality",
  moveX: "equality",
  divide: "equality",
};

/** 괄호 단계의 «까닭 고르기» — 기록은 남기되 개념 확인 · 자동 채움에는 쓰지 않는다. */
export const REASON_FORM = "reason";

/** 근거를 묻는 꼴 — 나머지(step · findError · answer)는 적용하는 꼴. «까닭 고르기»(reason)는 어느 쪽에도 넣지 않는다. */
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
    return {
      form:
        stage?.stage === "solve" && stage.step.ask === "why"
          ? REASON_FORM
          : "step",
      concept: kind ? KIND_CONCEPT[kind] : undefined,
    };
  }
  if (item.type === "answer") return { form: "answer", concept: "solution" };
  if (item.type === "guided") {
    // 괄호 풀기의 «까닭 고르기»는 따로 센다(검토 2026-11-26 · 27): 적용으로 세고 있었고, 바른 까닭은 늘 같은
    // 말(«… 모든 항에 곱하면»)이라 외워서도 맞힌다 — 개념 확인 · 자동 채움의 증거로 쓰지 않는다.
    const step = stageIndex !== undefined ? item.steps[stageIndex] : undefined;
    return {
      form: step?.ask === "why" ? REASON_FORM : "step",
      concept: kind ? KIND_CONCEPT[kind] : undefined,
    };
  }
  return { form: item.type, concept: kind ? KIND_CONCEPT[kind] : undefined };
}

export interface ConceptState {
  /** 근거를 묻는 꼴을 처음 선택으로 맞혔다. */
  ground: boolean;
  /** 적용하는 꼴을 처음 선택으로 맞혔다. */
  apply: boolean;
}

/** 한 꼴을 «확인했다»고 보려면 그 꼴의 최근 몇 번을 연달아 처음에 맞혀야 하나. */
export const CONCEPT_STREAK = 2;

/**
 * 개념마다 근거 · 적용 꼴을 **최근 {@link CONCEPT_STREAK}번 연달아** 처음 선택으로 맞혔나 — 둘 다면
 * «다른 문제에서도 확인했어요». 그 뒤에 틀리면 내려간다(검토 2026-11-26: 한 번 맞으면 영원히 확인이라
 * 찍는 학생도 여섯 바퀴에 43% 가 세 개념을 다 «확인»받았다).
 */
export function conceptStatus(
  records: readonly QuestionRecord[],
): Record<Concept, ConceptState> {
  const hist: Record<Concept, { ground: boolean[]; apply: boolean[] }> = {
    solution: { ground: [], apply: [] },
    equality: { ground: [], apply: [] },
    distribute: { ground: [], apply: [] },
  };
  for (const r of records) {
    if (
      !r.concept ||
      !r.form ||
      r.autoFilled ||
      r.form === REASON_FORM ||
      r.written?.twin
    )
      continue;
    const side = GROUND_FORMS.has(r.form) ? "ground" : "apply";
    hist[r.concept][side].push(firstTry(r));
  }
  const ok = (xs: boolean[]) =>
    xs.length >= CONCEPT_STREAK && xs.slice(-CONCEPT_STREAK).every(Boolean);
  const out = {} as Record<Concept, ConceptState>;
  for (const c of Object.keys(hist) as Concept[])
    out[c] = { ground: ok(hist[c].ground), apply: ok(hist[c].apply) };
  return out;
}

/** 틀렸거나 풀이를 연 종류 가운데, 그 뒤에 처음에 맞히지 못한 것 — 최근 것이 뒤에 온다. */
export function weakKinds(records: readonly QuestionRecord[]): Set<StepKind> {
  // 까닭 고르기와 계산(다음 줄 · 틀린 줄)은 따로 — 까닭을 맞혔다고 계산에서 놓친 것이 지워지지 않는다(Codex 2차 2026-11-27)
  const weak = new Map<string, StepKind>();
  for (const r of records) {
    if (!r.kind || r.autoFilled || r.role === "answer" || r.written?.twin)
      continue;
    const key = `${r.kind}|${r.form === REASON_FORM ? "reason" : "apply"}`;
    if (firstTry(r)) weak.delete(key);
    else if (missed(r)) {
      weak.delete(key);
      weak.set(key, r.kind);
    }
  }
  const out = new Set<StepKind>();
  for (const k of weak.values()) {
    out.delete(k);
    out.add(k);
  }
  return out;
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
    case "recheck":
      return buildRecheckFor(records, s);
    case "why":
      return buildWhyItem(4, s);
  }
}

/** «다시 확인» — 약한 단계, 아니면 한쪽 꼴로만 확인한 개념, 둘 다 없으면 «무엇을 했나». */
export function buildRecheckFor(
  records: readonly QuestionRecord[],
  s: number,
): RoundItem {
  const weak = [...weakKinds(records)];
  const kind = weak[weak.length - 1];
  if (kind) {
    // 괄호 풀기는 놓친 꼴로 다시 — 까닭을 놓쳤으면 까닭, 다음 줄을 놓쳤으면 다음 줄
    const last = [...records]
      .reverse()
      .find((r) => r.kind === kind && !r.autoFilled && !r.written?.twin);
    return buildRecheckItem(kind, s, {
      distributeAsk: last?.form === REASON_FORM ? "why" : "next",
    });
  }
  // 한쪽 꼴로만 확인한 개념 — 다른 꼴로 다시 묻는다
  const st = conceptStatus(records);
  if (st.distribute.ground && !st.distribute.apply)
    return buildRecheckItem("distribute", s, { distributeAsk: "next" });
  if (st.distribute.apply && !st.distribute.ground)
    return buildDistributeValueItem(s, true);
  if (st.equality.ground && !st.equality.apply)
    return buildRecheckItem("moveConst", s);
  if (st.equality.apply && !st.equality.ground)
    return buildMoveMeaningItem(4, s);
  if (st.solution.ground && !st.solution.apply) return buildAnswerItem(4, s);
  if (st.solution.apply && !st.solution.ground)
    return buildSubstituteItem(4, s);
  return buildWhyItem(4, s);
}
