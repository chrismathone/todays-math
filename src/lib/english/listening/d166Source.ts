/**
 * D-166(원장님 2026-12-10)으로 다시 들이는 전국 영어듣기능력평가의 출처 · 문항 메타를 만든다.
 * 등록 화면(`ListeningAssessmentImport`)과 수동 도구가 같은 값을 쓰게 한 곳에 둔다 — 클라이언트에서도 불린다.
 * 범위 밖(다른 해 · 학년 · 회차 · 회차와 안 맞는 달)이면 만들지 않고 던진다. 판정 자체는 `externalSourcePolicy.ts`.
 */
import { ENGLISH_GRADES } from "@/contracts/english.contract";
import type { ListeningQuestionMetadata } from "@/contracts/englishListeningMetadata.contract";
import {
  LISTENING_D166_PROVIDER,
  LISTENING_D166_ROUND_MONTHS,
  LISTENING_D166_YEARS,
  LISTENING_SOURCE_APPROVAL_D166,
  type ListeningAssessmentSource,
} from "@/contracts/englishListeningSource.contract";

export interface D166Round {
  /** `ENGLISH_GRADES` — 중1 ~ 고3. */
  level: string;
  year: number;
  round: number;
  /** 시행월(문제지 머리의 시행일). 모르면 null. */
  month: number | null;
}

export function isD166Round(level: string, year: number, round: number) {
  return (
    ENGLISH_GRADES.some((grade) => grade === level) &&
    LISTENING_D166_YEARS.some((value) => value === year) &&
    (round === 1 || round === 2)
  );
}

function assertRound({ level, year, round, month }: D166Round) {
  const months: readonly number[] | undefined =
    round === 1 || round === 2 ? LISTENING_D166_ROUND_MONTHS[round] : undefined;
  if (
    !isD166Round(level, year, round) ||
    (month !== null && !months?.includes(month))
  )
    throw new Error(
      `D-166 범위(2025 · 2026 중1 ~ 고3 전국 영어듣기능력평가 1 · 2회) 밖입니다: ${level} ${year} ${round}회 ${month ?? "-"}월`,
    );
}

export function d166SourceRecordId(level: string, year: number, round: number) {
  assertRound({ level, year, round, month: null });
  return `d166-${year}-${level.startsWith("중") ? "middle" : "high"}${level.slice(1)}-${round}`;
}

export function d166NationalSource(
  input: D166Round & { originalFilename: string },
): ListeningAssessmentSource {
  assertRound(input);
  return {
    kind: "national_listening",
    provider: LISTENING_D166_PROVIDER,
    year: input.year,
    round: input.round,
    month: input.month,
    originalFilename: input.originalFilename,
    approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
  };
}

/** 문항마다 붙이는 메타 — 묶은 시험지로 옮겨 가도 출처와 승인 기록이 따라간다. */
export function d166QuestionMetadata(
  input: D166Round & { sourceNumber: number },
): ListeningQuestionMetadata {
  assertRound(input);
  return {
    schemaVersion: 1,
    origin: "official_original",
    sourceRecordId: d166SourceRecordId(input.level, input.year, input.round),
    assessmentKind: "national_listening",
    provider: LISTENING_D166_PROVIDER,
    year: input.year,
    round: input.round,
    month: input.month,
    level: input.level,
    sourceNumber: input.sourceNumber,
    sourceAudioSha256: null,
    sourceQuestionSha256: null,
    questionType: "unknown",
    topics: [],
    keywords: [],
    classification: { method: "unclassified", model: null, confidence: null },
    approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
    reconstruction: null,
  };
}
