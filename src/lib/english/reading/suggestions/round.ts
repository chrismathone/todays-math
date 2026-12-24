/**
 * 지문 과제 — 판정 제안의 **한 바퀴**: 한 학생의 판정 대기 답을 모아 거름 → 예약 → 전송 → 정산 → 적기까지 돈다.
 * 설계: docs/planning/tracks/reports/english-reading-suggestion-storage-20261223.md §4
 *
 * 🔴 트랜잭션 안에서 부르지 않는다 — 예약과 적기가 저마다 짧은 트랜잭션을 열고, 모델을 부르는 동안에는 아무 줄도 잡지 않는다.
 * 🔴 못 한 것은 판정 대기로 남는다. 까닭마다 몇 개인지 돌려준다(`SuggestionLeft`).
 */
import type {
  EnglishReadingQuestion,
  EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import {
  ENGLISH_READING_SUGGESTION_TYPES,
  type EnglishReadingSuggestion,
  type EnglishReadingSuggestionType,
} from "@/contracts/englishReadingSuggestion.contract";

import { prefilterReadingAnswer } from "../judge/prefilter";
import {
  buildReadingJudgeRequest,
  JUDGE_PROMPT_VERSION,
  type ReadingJudgeRequest,
} from "../judge/prompt";
import { readReadingSuggestion } from "../judge/suggest";
import type { ReadingStudentRecord } from "../service";
import type { AttemptRow, ReadingDatabase, ReadingSql } from "../store";
import {
  isSuggestionFailure,
  reserveSuggestionCall,
  settleSuggestionCall,
  SUGGESTION_SEND_TIMEOUT_MS,
} from "./calls";
import { suggestionModelName, type SuggestionSettings } from "./settings";
import { liveSuggestions, recordSuggestion } from "./store";
import type { SuggestionSend } from "./transport.server";

/** 한 바퀴의 시간 — 경로 상한 300초 안에서 기록을 다시 읽어 돌려줄 몫을 남긴다 */
const ROUND_MS = 280_000;
/** 남은 시간이 이보다 짧으면 새로 부르지 않는다 — 끊길 호출에 값만 든다 */
const MIN_CALL_MS = 60_000;

/** 판정 대기로 남은 답의 수, 까닭마다 */
export interface SuggestionLeft {
  /** 이번 달 상한 */
  capped: number;
  /** 다른 화면의 호출이 자리를 쓰는 중이거나 같은 물음이 도는 중 */
  busy: number;
  /** 한 바퀴의 시간이 모자람 */
  timeout: number;
  /** 판정을 받지 못함 */
  failed: number;
  /** 여러 번 받지 못해 더 묻지 않음 */
  givenUp: number;
  /** 부르는 사이 학생이 다시 냈거나 교사가 먼저 가림 */
  changed: number;
}
export interface SuggestionRoundResult {
  /** 이번에 적은 제안의 수 */
  added: number;
  left: SuggestionLeft;
}

/** 교사의 기록에 싣는 제안 — `attempt` 는 그 답을 낸 차수이고, 확정할 때 그대로 돌려보낸다 */
export type ReadingRecordSuggestion = EnglishReadingSuggestion & {
  attempt: number;
};

/**
 * 문항마다 살아 있는 제안. 표가 없으면 null — 켜져 있는데 표가 없는 DB 에서도 교사의 기록과 판정은 돌아야 한다. 없는 표를 읽으면
 * 판정하던 트랜잭션까지 죽으므로 먼저 묻는다. 🔴 꺼져 있을 때는 부르는 쪽이 이 함수를 부르지 않는다.
 */
export async function recordSuggestions(
  sql: ReadingSql,
  taskId: string,
  studentId: string,
): Promise<Record<string, ReadingRecordSuggestion> | null> {
  const [table] = await sql.query<{ ready: boolean }>(
    `SELECT to_regclass('english_reading_suggestion') IS NOT NULL AS ready`,
  );
  if (!table?.ready) return null;
  return Object.fromEntries(
    (await liveSuggestions(sql, { taskId, studentId })).map((live) => [
      live.questionId,
      { attempt: live.attempt, ...live.suggestion },
    ]),
  );
}

export interface SuggestionItem {
  /** 그 답을 낸 차수 */
  attemptId: string;
  question: EnglishReadingQuestion & { type: EnglishReadingSuggestionType };
  answer: string;
}

const isSuggested = (
  question: EnglishReadingQuestion,
): question is SuggestionItem["question"] =>
  (ENGLISH_READING_SUGGESTION_TYPES as readonly string[]).includes(
    question.type,
  );

/** 제안을 받을 답 — 판정 대기이고 살아 있는 제안이 아직 없는 것 */
export function suggestionItems(
  record: ReadingStudentRecord,
  snapshot: EnglishReadingSnapshot,
  attempts: readonly AttemptRow[],
): SuggestionItem[] {
  const questions = snapshot.sets.flatMap((set) => set.questions);
  return record.questions.flatMap(({ id, verdict, askedIn, answer }) => {
    const question = questions.find((entry) => entry.id === id);
    const attempt = attempts.find((entry) => entry.ordinal === askedIn);
    return verdict === "pending" &&
      !record.suggestions?.[id] &&
      question &&
      isSuggested(question) &&
      attempt
      ? [{ attemptId: attempt.id, question, answer: answer ?? "" }]
      : [];
  });
}

export async function runSuggestionRound(
  {
    db,
    now,
    newId,
    settings,
    send,
  }: {
    db: ReadingDatabase;
    now(): Date;
    newId(): string;
    settings: SuggestionSettings;
    send: SuggestionSend;
  },
  items: readonly SuggestionItem[],
): Promise<SuggestionRoundResult> {
  const deadline = now().getTime() + ROUND_MS;
  let added = 0;
  const left: SuggestionLeft = {
    capped: 0,
    busy: 0,
    timeout: 0,
    failed: 0,
    givenUp: 0,
    changed: 0,
  };
  async function record(
    { attemptId, question, answer }: SuggestionItem,
    suggestion: EnglishReadingSuggestion,
    promptVersion: string,
    callId: string | null,
  ) {
    const saved = await recordSuggestion(db, {
      attemptId,
      questionId: question.id,
      questionType: question.type,
      answer,
      suggestion,
      promptVersion,
      callId,
      now: now(),
    });
    if (saved) added += 1;
    else left.changed += 1;
  }

  const queue: { item: SuggestionItem; request: ReadingJudgeRequest }[] = [];
  for (const item of items) {
    const step = prefilterReadingAnswer(item.question, item.answer);
    if (step.kind === "ask")
      queue.push({ item, request: buildReadingJudgeRequest(step.material) });
    else await record(item, step.suggestion, JUDGE_PROMPT_VERSION, null);
  }

  /** 물음 하나 — 적는 데까지 갔으면 null, 아니면 남은 까닭. `noSlot` 은 동시 수가 차서 예약하지 못한 것이다 */
  async function ask({
    item,
    request,
  }: (typeof queue)[number]): Promise<keyof SuggestionLeft | "noSlot" | null> {
    const startedAt = now();
    const timeoutMs = Math.min(
      SUGGESTION_SEND_TIMEOUT_MS,
      deadline - startedAt.getTime(),
    );
    if (timeoutMs < MIN_CALL_MS) return "timeout";
    const slot = await reserveSuggestionCall(db, {
      id: newId(),
      request,
      model: suggestionModelName(settings),
      maxOutputTokens: settings.maxOutputTokens,
      tokenNanoUsd: settings.tokenNanoUsd,
      capNanoUsd: settings.capNanoUsd,
      maxConcurrent: settings.maxConcurrent,
      now: startedAt,
    });
    if (slot.kind !== "reserved" && slot.kind !== "reused")
      return slot.kind === "busy"
        ? "noSlot"
        : slot.kind === "inFlight"
          ? "busy"
          : slot.kind;
    let suggestion: EnglishReadingSuggestion;
    if (slot.kind === "reused") suggestion = slot.suggestion;
    else {
      const { text, tokens } = await send({ request, settings, timeoutMs });
      const read =
        text === null ? null : readReadingSuggestion(item.question.type, text);
      const settled = await settleSuggestionCall(db, {
        callId: slot.callId,
        costNanoUsd:
          tokens &&
          tokens.input * settings.tokenNanoUsd.input +
            tokens.output * settings.tokenNanoUsd.output,
        tokens,
        suggestion: read,
        now: now(),
      });
      // 정산되지 않은(이미 죽은 예약으로 정리된) 호출의 판정은 쓰지 않는다
      if (!settled || !read || isSuggestionFailure(read)) return "failed";
      suggestion = read;
    }
    await record(item, suggestion, request.version, slot.callId);
    return null;
  }

  let broken = false;
  async function work() {
    while (!broken && queue.length) {
      const next = queue.shift()!;
      const why = await ask(next).catch((error: unknown) => {
        // DB 가 끊겼으면 다른 일꾼도 새로 부르지 않는다 — 부르던 것은 끝까지 간다
        broken = true;
        throw error;
      });
      if (why === "noSlot") {
        // 자리를 쥔 일꾼이 끝나면 이어 받는다. 아무도 없으면 남는다
        queue.unshift(next);
        return;
      }
      if (why) left[why] += 1;
    }
  }
  const done = await Promise.allSettled(
    Array.from(
      { length: Math.min(settings.maxConcurrent, queue.length) },
      work,
    ),
  );
  for (const result of done)
    if (result.status === "rejected") throw result.reason;
  left.busy += queue.length;
  return { added, left };
}
