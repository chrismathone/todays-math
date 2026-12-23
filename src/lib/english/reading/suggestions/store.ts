/**
 * 지문 과제 — 판정 **제안**의 저장: 답 하나에 붙은 제안을 적고, 아직 쓸 수 있는 것만 꺼내고, 교사의 처분을 적는다.
 * 표는 미적용 초안 `prisma/drafts/english-reading-suggestion-tables.sql` 의 `english_reading_suggestion` 이다.
 * 설계: docs/planning/tracks/reports/english-reading-suggestion-storage-20261223.md
 *
 * 🔴 제안은 점수를 바꾸지 않는다. `decideSuggestions` 가 돌려준 판정을 부른 쪽이 **같은 트랜잭션**에서 채점에 적어야 점수가 된다.
 * 🔴 권한은 여기서 보지 않는다 — 부르는 쪽이 과제를 교사의 범위로 먼저 찾는다(`reading/store.ts` 의 `findTask`).
 * 🔴 교사에게만 간다. 학생 화면 · 학생 응답은 이 모듈을 부르지 않는다.
 */
import { z } from "zod";

import type { EnglishReadingVerdict } from "@/contracts/englishReading.contract";
import {
  ENGLISH_READING_SUGGESTION_TYPES,
  englishReadingSuggestionSchema,
  type EnglishReadingSuggestion,
  type EnglishReadingSuggestionType,
} from "@/contracts/englishReadingSuggestion.contract";

import { readingConflict, readingInvalid, type ReadingSql } from "../store";
import { isSuggestionFailure } from "./calls";

/** 교사가 적는 까닭의 상한(글자) */
export const SUGGESTION_REASON_MAX = 200;

const typeSchema = z.enum(ENGLISH_READING_SUGGESTION_TYPES);
const PENDING: EnglishReadingVerdict = "pending";

/**
 * 이 답이 아직 «판정할 답»인가 — 차수 `a` 의 문항 `question` 이 판정 대기이고, 그 문항을 다시 내어 제출한 뒤 차수가 없다.
 * 낡은 제안을 막는 규칙은 이것 하나이고 적을 때 · 꺼낼 때 · 처분할 때 같이 쓴다. 교사의 판정은 답을 낸 차수에도 적히므로
 * (`judgeReadingAttempts`) 그 차수의 채점만 보면 된다. 판 번호로 견주지 않는 까닭: 판 번호는 다른 문항을 판정하거나 학생이
 * 해설을 봐도 오른다 — 멀쩡한 제안을 버리게 된다.
 */
const awaitingJudge = (question: string) =>
  `a.grade->'verdicts'->${question}->>'verdict' = '${PENDING}'
   AND NOT EXISTS (
     SELECT 1 FROM english_reading_attempt later
     WHERE later.task_id = a.task_id AND later.student_id = a.student_id AND later.ordinal > a.ordinal
       AND later.submitted_at IS NOT NULL AND later.state->'questionIds' @> to_jsonb(${question}))`;

/**
 * 제안을 적는다. 도착하기 전에 낡았으면(학생이 다시 냄 · 교사가 먼저 판정함), 보낸 답이 저장된 답과 다르면, 그 호출의 결과가
 * 아니면, 이미 제안이 있으면 적지 않고 false. 실패한 제안도 false — 그 답은 판정 대기로 남는다.
 */
export async function recordSuggestion(
  sql: ReadingSql,
  input: {
    /** 그 답을 낸 차수 */
    attemptId: string;
    questionId: string;
    questionType: EnglishReadingSuggestionType;
    /** 판정을 물은 답 — 저장된 글자 그대로(안 쓴 답은 빈 글자). 여럿을 한꺼번에 돌리다 짝이 밀린 것을 여기서 잡는다 */
    answer: string;
    suggestion: EnglishReadingSuggestion;
    promptVersion: string;
    /** 이 제안을 만든(또는 다시 쓴) 호출 — 부르지 않고 규칙으로 정했으면 null */
    callId: string | null;
    now: Date;
  },
): Promise<boolean> {
  const { verdict, category, note } = englishReadingSuggestionSchema.parse(
    input.suggestion,
  );
  const type = typeSchema.parse(input.questionType);
  if (isSuggestionFailure(input.suggestion)) return false;
  const rows = await sql.query<{ question_id: string }>(
    `INSERT INTO english_reading_suggestion
       (attempt_id, question_id, question_type, verdict, category, note, prompt_version, call_id, created_at)
     SELECT a.id, $2::text, $3::text, $5::text, $6::text, $7::text, $8::text, $9::uuid, $10::timestamptz
     FROM english_reading_attempt a
     WHERE a.id = $1::uuid
       AND a.state->'questionIds' @> to_jsonb($2::text)
       AND COALESCE(a.state->'answers'->>$2::text, '') = $4::text
       AND ${awaitingJudge("$2::text")}
       AND ($9::uuid IS NULL OR EXISTS (
         SELECT 1 FROM english_reading_suggestion_call c
         WHERE c.id = $9::uuid AND c.prompt_version = $8::text
           AND c.verdict = $5::text AND c.category = $6::text AND c.note = $7::text))
     ON CONFLICT (attempt_id, question_id) DO NOTHING
     RETURNING question_id`,
    [
      input.attemptId,
      input.questionId,
      type,
      input.answer,
      verdict,
      category,
      note,
      input.promptVersion,
      input.callId,
      input.now.toISOString(),
    ],
  );
  return rows.length > 0;
}

export interface LiveSuggestion {
  studentId: string;
  /** 그 답을 낸 차수 — 처분할 때 그대로 돌려보낸다 */
  attempt: number;
  questionId: string;
  questionType: EnglishReadingSuggestionType;
  suggestion: EnglishReadingSuggestion;
  /** 규칙으로 정한 제안이면 null */
  model: string | null;
  promptVersion: string;
}

/**
 * 교사가 처분할 수 있는 제안 — 처분 전이고 그 답이 아직 판정할 답인 것만. 학생을 안 주면 과제의 모든 학생.
 * 지금 계약으로 못 읽는 줄(뒤 판이 쓴 값)은 없는 것으로 본다 — 그 답은 판정 대기로 보인다.
 */
export async function liveSuggestions(
  sql: ReadingSql,
  input: { taskId: string; studentId?: string },
): Promise<LiveSuggestion[]> {
  const rows = await sql.query<{
    student_id: string;
    ordinal: number;
    question_id: string;
    question_type: string;
    verdict: string;
    category: string;
    note: string;
    model: string | null;
    prompt_version: string;
  }>(
    `SELECT a.student_id::text AS student_id, a.ordinal, s.question_id, s.question_type,
       s.verdict, s.category, s.note, c.model, s.prompt_version
     FROM english_reading_suggestion s
     JOIN english_reading_attempt a ON a.id = s.attempt_id
     LEFT JOIN english_reading_suggestion_call c ON c.id = s.call_id
     WHERE a.task_id = $1::uuid AND ($2::uuid IS NULL OR a.student_id = $2::uuid)
       AND s.decided_at IS NULL AND ${awaitingJudge("s.question_id")}
     ORDER BY a.student_id, s.question_id`,
    [input.taskId, input.studentId ?? null],
  );
  return rows.flatMap((row): LiveSuggestion[] => {
    const type = typeSchema.safeParse(row.question_type);
    const suggestion = englishReadingSuggestionSchema.safeParse({
      verdict: row.verdict,
      category: row.category,
      note: row.note,
    });
    if (!type.success || !suggestion.success) return [];
    return [
      {
        studentId: row.student_id,
        attempt: row.ordinal,
        questionId: row.question_id,
        questionType: type.data,
        suggestion: suggestion.data,
        model: row.model,
        promptVersion: row.prompt_version,
      },
    ];
  });
}

export interface SuggestionDecision {
  questionId: string;
  /** 교사가 본 제안의 차수(`LiveSuggestion.attempt`) */
  attempt: number;
  /** 교사의 판정 — 제안과 같으면 받아들임, 다르면 고침. null 이면 버림(그 답은 판정 대기로 남는다) */
  verdict: Exclude<EnglishReadingVerdict, "pending"> | null;
  /** 고친 까닭 */
  reason?: string;
}

/**
 * 교사의 처분을 적고, 채점에 넣을 판정(버린 것은 뺀다)을 돌려준다. 하나라도 처분할 수 없으면 409 — 이미 처분했거나, 그 답이 더는
 * 판정할 답이 아니거나, 교사가 본 차수의 제안이 아니다.
 *
 * 🔴 트랜잭션 안에서 부르고, 돌려받은 판정을 **그 트랜잭션에서** 채점에 적는다: `judgeReadingAttempts` → `updateAttempt`.
 *    채점을 먼저 적으면 그 답이 더는 판정 대기가 아니라 409 가 난다.
 */
export async function decideSuggestions(
  tx: ReadingSql,
  input: {
    taskId: string;
    studentId: string;
    decidedBy: string;
    decisions: readonly SuggestionDecision[];
    now: Date;
  },
): Promise<Record<string, Exclude<EnglishReadingVerdict, "pending">>> {
  const decisions = input.decisions.map((entry) => ({
    ...entry,
    reason: entry.reason?.trim() ?? "",
  }));
  if (!decisions.length) return {};
  if (decisions.some((entry) => entry.reason.length > SUGGESTION_REASON_MAX))
    throw readingInvalid(
      `고친 까닭은 ${SUGGESTION_REASON_MAX}자를 넘을 수 없습니다.`,
    );
  // 과제 줄부터 잠근다(교사의 판정 · 학생의 제출과 같은 차례). 🔴 따로 된 문장이어야 기다린 뒤의 새 값을 읽는다
  await tx.query(
    `SELECT t.id::text AS id FROM english_reading_task t WHERE t.id = $1::uuid FOR UPDATE`,
    [input.taskId],
  );
  // 🔴 배열은 글자 배열로만 보낸다 — Prisma 6 은 null 이 섞인 배열의 형을 못 정한다. 없음 = 빈 글자
  const rows = await tx.query<{ question_id: string }>(
    `UPDATE english_reading_suggestion s
     SET decided_at = $3::timestamptz, decided_by = $4::uuid,
         decided_verdict = NULLIF(x.verdict, ''), decided_reason = NULLIF(x.reason, '')
     FROM english_reading_attempt a,
       unnest($5::text[], $6::text[], $7::text[], $8::text[]) AS x(question_id, ordinal, verdict, reason)
     WHERE a.id = s.attempt_id AND a.task_id = $1::uuid AND a.student_id = $2::uuid
       AND s.question_id = x.question_id AND a.ordinal = x.ordinal::int
       AND s.decided_at IS NULL AND ${awaitingJudge("s.question_id")}
     RETURNING s.question_id`,
    [
      input.taskId,
      input.studentId,
      input.now.toISOString(),
      input.decidedBy,
      decisions.map((entry) => entry.questionId),
      decisions.map((entry) => String(entry.attempt)),
      decisions.map((entry) => entry.verdict ?? ""),
      decisions.map((entry) => entry.reason),
    ],
  );
  if (rows.length !== decisions.length) throw readingConflict();
  return Object.fromEntries(
    decisions.flatMap(({ questionId, verdict }) =>
      verdict ? [[questionId, verdict]] : [],
    ),
  );
}

export interface SuggestionTallyRow {
  questionType: string;
  promptVersion: string;
  model: string | null;
  suggested: string;
  category: string;
  /** 지금 그 답에 적힌 교사의 판정 — 교사가 아직 안 가렸으면 null */
  confirmed: string | null;
  handled: "accepted" | "corrected" | "dismissed" | "untouched";
  answers: number;
}

/**
 * 유형마다 제안과 교사의 판정을 맞댄 수 — 과대 채점은 제안 correct · 교사 wrong, 과소 채점은 그 반대다. `from` 부터 `before` 앞까지
 * 만든 제안을 센다. 🔴 교사의 판정은 처분 칸이 아니라 **채점**에서 읽는다 — 나중에 뒤집은 판정과, 제안을 안 보고 한 판정도 들어온다.
 * 권한을 보지 않는 전체 셈이다(지점을 가리지 않는다).
 */
export function tallySuggestions(
  sql: ReadingSql,
  range: { from: Date; before: Date },
): Promise<SuggestionTallyRow[]> {
  return sql.query<SuggestionTallyRow>(
    `SELECT s.question_type AS "questionType", s.prompt_version AS "promptVersion", c.model,
       s.verdict AS suggested, s.category,
       CASE WHEN g.entry->>'by' = 'teacher' THEN g.entry->>'verdict' END AS confirmed,
       CASE WHEN s.decided_at IS NULL THEN 'untouched'
            WHEN s.decided_verdict IS NULL THEN 'dismissed'
            WHEN s.decided_verdict = s.verdict THEN 'accepted'
            ELSE 'corrected' END AS handled,
       count(*)::int AS answers
     FROM english_reading_suggestion s
     JOIN english_reading_attempt a ON a.id = s.attempt_id
     LEFT JOIN english_reading_suggestion_call c ON c.id = s.call_id
     CROSS JOIN LATERAL (SELECT a.grade->'verdicts'->s.question_id AS entry) g
     WHERE s.created_at >= $1::timestamptz AND s.created_at < $2::timestamptz
     GROUP BY 1, 2, 3, 4, 5, 6, 7
     ORDER BY 1, 2, 3, 4, 5, 6, 7`,
    [range.from.toISOString(), range.before.toISOString()],
  );
}
