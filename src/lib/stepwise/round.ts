/**
 * 한 바퀴(5문항) — 2026-11-25 원장님 · Codex 합의의 압축 시연판.
 *   1 모든 단계 고르기 → 2 처음에 맞힌 종류는 자동 채움 · 핵심만 → 3 틀린 줄 찾기
 *   → 4 안내 없이 답 고르기 → 5 앞에서 틀린 판단을 새 식으로 다시 확인(없으면 «무엇을 했나»).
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

export type RoundItem = GuidedItem | FindErrorItem | AnswerItem | WhyItem;

export type RoundRole = "full" | "focused" | "findError" | "answer" | "recheck";

export const ROUND_ROLES: readonly RoundRole[] = ["full", "focused", "findError", "answer", "recheck"];

export const ROLE_LABEL: Record<RoundRole, string> = {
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

export const firstTry = (r: QuestionRecord) => !r.revealed && !r.autoFilled && r.picks[0] === r.answerIndex;
const missed = (r: QuestionRecord) => !r.autoFilled && (r.revealed || (r.picks.length > 0 && r.picks[0] !== r.answerIndex));
const GUIDED_ROLES: ReadonlySet<RoundRole> = new Set(["full", "focused", "recheck"]);

/** 가장 최근의 안내 단계 기록이 «처음에 맞힘»인 종류 — 다음 문제에서 자동으로 채운다. */
export function masteredKinds(records: readonly QuestionRecord[]): Set<StepKind> {
  const latest = new Map<StepKind, QuestionRecord>();
  for (const r of records) if (r.kind && GUIDED_ROLES.has(r.role) && !r.autoFilled) latest.set(r.kind, r);
  return new Set([...latest].filter(([, r]) => firstTry(r)).map(([k]) => k));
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
): RoundItem {
  const s = roundSeed(seed, round, index);
  const role = ROUND_ROLES[index]!;
  const cycle = <T>(xs: T[]) => xs[round % xs.length]!;
  switch (role) {
    case "full":
      return round === 0
        ? buildGuidedItem(2, s, new Set())
        : buildGuidedItem(cycle<Tier>([2, 3, 4]), s, masteredKinds(records));
    case "focused":
      return buildGuidedItem(round === 0 ? 3 : cycle<Tier>([4, 2, 3]), s, masteredKinds(records));
    case "findError":
      return buildFindErrorItem(4, s);
    case "answer":
      return buildAnswerItem(cycle<Tier>([3, 4]), s);
    case "recheck": {
      const weak = [...weakKinds(records)];
      const kind = weak[weak.length - 1];
      return kind ? buildRecheckItem(kind, s) : buildWhyItem(4, s);
    }
  }
}
