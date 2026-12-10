/**
 * 하루 30분 흐름 — 원장님 2026-12-02 결정(Wire A 구간 다섯 + C 의 오름 + E 의 혼자 풀기).
 *   몸풀기 0–5분 · 핵심 5–13 · 섞어 오르기 13–21 · 혼자 풀기 21–27 · 다시 27–30.
 * 시간이 되면 **지금 문항을 마치고** 다음 구간으로 간다(문항 도중에 끊지 않는다).
 * 혼자 풀기는 시간이 아니라 넷을 다 풀어야 끝난다 — 느린 학생도 날마다 혼자 풀기를 만난다.
 * 핵심 · 섞어 오르기 안에서는 확인된 만큼 단이 오른다(괄호 없는 식 → 괄호 → 음수 → 양변에 x).
 * 활용은 하루 둘: 섞어 오르기에 하나, 혼자 풀기에 하나 — 유형 넷은 날마다 돌아간다.
 * 시안: docs/design/mockups/stepwise-flow30-{wire-20261130,hifi-20261202}.html
 */
import { KST_OFFSET_MS } from "@/lib/kstDate";
import {
  buildAnswerItem,
  buildFindErrorItem,
  buildGuidedItem,
  buildWhyItem,
  type Tier,
} from "./generate";
import {
  buildDistributeValueItem,
  buildMoveMeaningItem,
  buildSubstituteItem,
} from "./concept";
import {
  buildRecheckFor,
  masteredKinds,
  type QuestionRecord,
  type RoundItem,
  type RoundRole,
} from "./round";
import {
  WORD_KINDS,
  buildWordItem,
  type WordItem,
  type WordKind,
} from "./word";

export type Segment = "warmup" | "core" | "mixed" | "solo" | "review";

export const SEGMENTS: readonly {
  id: Segment;
  label: string;
  endMin: number;
}[] = [
  { id: "warmup", label: "몸풀기", endMin: 5 },
  { id: "core", label: "핵심", endMin: 13 },
  { id: "mixed", label: "섞어 오르기", endMin: 21 },
  { id: "solo", label: "혼자 풀기", endMin: 27 },
  { id: "review", label: "다시", endMin: 30 },
];

export const SEGMENT_LABEL = Object.fromEntries(
  SEGMENTS.map((x) => [x.id, x.label]),
) as Record<Segment, string>;

/** 혼자 풀기 문항 수(원장님 2026-12-02 — 찍어서 다 맞힐 확률 1/256). */
export const SOLO_COUNT = 4;
export const DAY_MINUTES = 30;

const ORDER: readonly Segment[] = SEGMENTS.map((x) => x.id);
const later = (a: Segment, b: Segment) =>
  ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b;

/** 시간만 보면 지금 있어야 할 구간 — 21분부터는 혼자 풀기(다시는 혼자 풀기를 마친 뒤에만). */
export function segmentAt(minutes: number): Segment {
  if (minutes < 5) return "warmup";
  if (minutes < 13) return "core";
  if (minutes < 21) return "mixed";
  return "solo";
}

/** 한 문항을 마친 뒤 갈 구간. `extra` 는 끝 화면에서 «더 풀기»를 누른 뒤. */
export function nextSegment(
  cur: Segment,
  minutes: number,
  soloDone: number,
  extra = false,
): Segment | "end" {
  if (extra) return "mixed";
  if (cur === "solo")
    return soloDone < SOLO_COUNT
      ? "solo"
      : minutes >= DAY_MINUTES
        ? "end"
        : "review";
  if (cur === "review") return minutes >= DAY_MINUTES ? "end" : "review";
  return later(cur, segmentAt(minutes));
}

export interface Ladder {
  level: Tier;
  /** 지금 단에서 한 번에 다 맞힌 안내 풀이가 연달아 몇 개. */
  streak: number;
}

/** 단이 오르는 데 필요한 연달음 — 지금 개념 판정(연달아 2번)과 같은 기준. */
export const CLIMB_STREAK = 2;

/** 안내 풀이 하나를 마친 뒤 — 물은 단계를 다 첫 선택으로 맞혔으면(clean) 연달음이 는다. */
export function climb(st: Ladder, clean: boolean): Ladder {
  if (!clean) return { level: st.level, streak: 0 };
  const streak = st.streak + 1;
  if (streak < CLIMB_STREAK) return { level: st.level, streak };
  return { level: Math.min(4, st.level + 1) as Tier, streak: 0 };
}

/** 그날의 활용 두 유형 — 섞어 오르기 · 혼자 풀기. 나흘에 넷을 다 돈다. */
export function dayWordKinds(day: number): { mixed: WordKind; solo: WordKind } {
  const n = WORD_KINDS.length;
  const d = ((day % n) + n) % n;
  return { mixed: WORD_KINDS[d]!, solo: WORD_KINDS[(d + 2) % n]! };
}

/** 한국 날짜로 센 날 번호. */
export const dayNumber = (now: number) =>
  Math.floor((now + KST_OFFSET_MS) / 86_400_000);

export interface FlowPos {
  segment: Segment;
  /** 이 구간에서 몇 번째 문항(0부터). */
  segIndex: number;
  level: Tier;
  /** 오늘 섞어 오르기에서 활용을 몇 번 풀었나. */
  wordDone: number;
  extra: boolean;
}

const WORD_ROLE: Record<WordKind, RoundRole> = {
  consecutive: "wordConsecutive",
  age: "wordAge",
  price: "wordPrice",
  speed: "wordSpeed",
};

/**
 * 혼자 풀기의 활용 — 문제 글과 «묻는 답» 하나만. 안내 단계가 없으니 «x = …이므로»를 떼어 값을 흘리지 않는다.
 */
export function buildSoloWordItem(kind: WordKind, seed: number): WordItem {
  const w = buildWordItem(kind, seed, new Set());
  const ans = w.stages[w.stages.length - 1]!;
  if (ans.stage !== "answer") throw new Error("활용 문제의 끝은 묻는 답");
  return {
    ...w,
    stages: [
      { ...ans, prompt: ans.prompt.replace(/^\$x\s*=[^$]*\$이므로,\s*/, "") },
    ],
  };
}

const up = (t: Tier, by = 1) => Math.min(4, t + by) as Tier;

const MIXED: readonly RoundRole[] = [
  "full",
  "findError",
  "wordAge", // 자리표 — 그날의 유형으로 바뀐다(하루 한 번)
  "why",
  "answer",
  "focused",
];

export function buildFlowItem(
  pos: FlowPos,
  seed: number,
  records: readonly QuestionRecord[],
  day: number,
): { item: RoundItem; role: RoundRole } {
  const { level, segIndex: i } = pos;
  const mastered = () => masteredKinds(records);
  const words = dayWordKinds(day);
  switch (pos.segment) {
    case "warmup": {
      if (i % 2 === 1)
        return { role: "full", item: buildGuidedItem(level, seed, mastered()) };
      const k = Math.floor(i / 2) % 3;
      if (k === 0)
        return {
          role: "conceptSolution",
          item: buildSubstituteItem(level, seed),
        };
      if (k === 1)
        return {
          role: "conceptEquality",
          item: buildMoveMeaningItem(level, seed),
        };
      return {
        role: "conceptDistribute",
        item: buildDistributeValueItem(seed, level > 1),
      };
    }
    case "core":
      return {
        role: i % 2 === 0 ? "full" : "focused",
        item: buildGuidedItem(level, seed, mastered()),
      };
    case "mixed": {
      let role = MIXED[i % MIXED.length]!;
      if (role === "wordAge")
        role =
          pos.wordDone < 1 && !pos.extra ? WORD_ROLE[words.mixed] : "focused";
      if (role.startsWith("word"))
        return { role, item: buildWordItem(words.mixed, seed, mastered()) };
      if (role === "findError")
        return { role, item: buildFindErrorItem(level, seed) };
      if (role === "why") return { role, item: buildWhyItem(level, seed) };
      if (role === "answer")
        return { role, item: buildAnswerItem(level, seed) };
      return { role, item: buildGuidedItem(level, seed, mastered()) };
    }
    case "solo": {
      if (i % SOLO_COUNT === 2)
        return {
          role: WORD_ROLE[words.solo],
          item: buildSoloWordItem(words.solo, seed),
        };
      const tier = i % SOLO_COUNT === 0 ? level : up(level);
      return { role: "answer", item: buildAnswerItem(tier, seed) };
    }
    case "review":
      return { role: "recheck", item: buildRecheckFor(records, seed) };
  }
}
