/**
 * 지문 과제 — 판정 제안의 **호출 기록**: 값의 예약 · 정산, 같은 물음의 결과 다시 쓰기, 죽은 예약 정리.
 * 표는 `prisma/migrations/20261224033100_english_reading_suggestion/migration.sql` 의 `english_reading_suggestion_call` 이다.
 * 설계: docs/planning/tracks/reports/english-reading-suggestion-storage-20261223.md
 *
 * 한 번 부르는 차례: `reserveSuggestionCall` → (`reserved` 일 때만) 모델 → `settleSuggestionCall` → `recordSuggestion`(`store.ts`).
 * 관례는 개념 백지 사진 채점의 선예약(`concept-blank/scan/usageDatabase.ts`)을 따른다: 부르기 전에 최대 값을 잡고, 값을 모르면
 * 예약액 전부를 쓴 것으로 센다. 다른 점은 둘 — 달 합계 표와 대기열이 없다(합계는 줄에서 세고, 못 부른 것은 판정 대기로 남는다).
 *
 * 🔴 여기에는 누구의 답인지가 없다. 학생 · 과제 · 차수를 받지도 적지도 않는다.
 * 🔴 SQL 매개변수마다 형을 적는다(`reading/store.ts` 머리말). bigint 는 글자로 꺼낸다 — 운영은 int8 을 BigInt 로 준다.
 */
import { createHash } from "node:crypto";

import {
  englishReadingSuggestionSchema,
  type EnglishReadingSuggestion,
  type EnglishReadingSuggestionCategory,
} from "@/contracts/englishReadingSuggestion.contract";

import type { ReadingJudgeRequest } from "../judge/prompt";
import type { ReadingDatabase, ReadingSql } from "../store";

/** 예약 하나의 수명 — 경로 상한 300초보다 길다. 이때까지 정산이 없으면 죽은 예약으로 본다 */
export const SUGGESTION_LEASE_MS = 360_000;
/** 보내는 쪽이 호출 하나에 거는 시간 한도 — 수명보다 짧아야, 죽은 것으로 치고 자리를 돌려준 호출이 아직 돌고 있지 않다 */
export const SUGGESTION_SEND_TIMEOUT_MS = 240_000;
/** 보낸 글 밖에서 붙는 입력(말머리 · 제어 토큰)의 몫 — 사진 채점(`concept-blank/scan/reservation.ts`)과 같은 수 */
const FRAMING_TOKENS = 1_024;
/** 같은 물음에 돈이 들고도 결과를 못 받은 횟수의 상한 — 닿으면 그 물음은 더 부르지 않고 교사에게 맡긴다 */
export const SUGGESTION_PAID_FAILURES_MAX = 3;

/** 판정을 받지 못한 «제안» — 적지도 다시 쓰지도 않는다. 그 답은 판정 대기로 남는다 */
const FAILURES: readonly EnglishReadingSuggestionCategory[] = [
  "badResponse",
  "callFailed",
];
export const isSuggestionFailure = (suggestion: EnglishReadingSuggestion) =>
  FAILURES.includes(suggestion.category);

/**
 * 물음의 지문 — 모델에 보내는 것 전부다. 이것이 같으면 모델이 보는 글이 글자까지 같으므로, 다른 학생 · 다른 지점의 답이어도
 * 받아 둔 판정을 다시 쓴다. 판 번호를 올리지 않고 요청문만 고쳐도 다른 물음이 된다.
 */
export function readingSuggestionAskKey(
  model: string,
  request: ReadingJudgeRequest,
): string {
  return createHash("sha256")
    .update(
      JSON.stringify([model, request.version, request.system, request.prompt]),
    )
    .digest("hex");
}

export interface SuggestionReservation {
  id: string;
  /** 모델에 보낼 글 그대로 — 물음의 지문 · 요청문 판 · 예약액을 여기서 셈한다. 부르는 쪽이 액수를 적는 칸은 없다 */
  request: ReadingJudgeRequest;
  /** 생각 강도처럼 답을 바꾸는 설정이 있으면 이름에 같이 적는다(지문에도 이 값이 든다) */
  model: string;
  /** 공급자에 건 출력 한도(생각 토큰 포함) — 보낼 때 건 수와 같아야 예약액이 상계다 */
  maxOutputTokens: number;
  /** 그 모델의 토큰 하나 값(나노달러 — 백만 토큰에 1달러면 1,000) */
  tokenNanoUsd: { input: number; output: number };
  capNanoUsd: number;
  /** 서비스 전체에서 동시에 부르는 수 */
  maxConcurrent: number;
  now: Date;
}

export type SuggestionReserveResult =
  /** 불러도 된다 — 끝나면 반드시 `settleSuggestionCall` */
  | { kind: "reserved"; callId: string }
  /** 받아 둔 결과가 있다 — 부르지 않는다 */
  | { kind: "reused"; callId: string; suggestion: EnglishReadingSuggestion }
  /** 부르지 않는다(판정 대기로 남는다): 같은 물음이 도는 중 · 동시 수가 참 · 월 상한 · 이 물음은 더 묻지 않음 */
  | { kind: "inFlight" | "busy" | "capped" | "givenUp" };

const isAmount = (value: number) => Number.isSafeInteger(value) && value >= 0;
const isPositive = (value: number) => isAmount(value) && value > 0;
const monthOf = (now: Date) => now.toISOString().slice(0, 7);

/** 이 호출이 쓸 수 있는 **최대** 값 — 토큰 하나는 적어도 한 바이트이므로 보낼 글의 바이트 수가 입력 토큰의 상계다 */
const maxNanoUsd = ({
  request,
  maxOutputTokens,
  tokenNanoUsd,
}: SuggestionReservation) =>
  (Buffer.byteLength(request.system + request.prompt, "utf8") +
    FRAMING_TOKENS) *
    tokenNanoUsd.input +
  maxOutputTokens * tokenNanoUsd.output;

/** 쓴 값(끝난 줄은 실제 값, 도는 줄은 예약액)과 지금 도는 수 — 달은 예약한 때의 UTC 달, 도는 수는 달을 가리지 않는다 */
export async function suggestionUsage(
  sql: ReadingSql,
  now: Date,
): Promise<{ usedNanoUsd: number; running: number }> {
  const [row] = await sql.query<{ used: string; running: number }>(
    `SELECT
       (SELECT COALESCE(sum(COALESCE(c.cost_nano_usd, c.reserved_nano_usd)), 0)::text
          FROM english_reading_suggestion_call c WHERE c.month = $1::text) AS used,
       (SELECT count(*)::int FROM english_reading_suggestion_call c WHERE c.settled_at IS NULL) AS running`,
    [monthOf(now)],
  );
  return { usedNanoUsd: Number(row!.used), running: row!.running };
}

/**
 * 부르기 전에 자리를 잡는다. 겹친 예약은 잠금 하나로 줄을 세워 저마다 앞 예약이 든 합계를 읽는다 — 잠금은 이 짧은 트랜잭션
 * 동안만이고 모델을 부르는 동안에는 없다.
 */
export async function reserveSuggestionCall(
  db: ReadingDatabase,
  input: SuggestionReservation,
): Promise<SuggestionReserveResult> {
  const { request, capNanoUsd, maxConcurrent, now } = input;
  const reservedNanoUsd = maxNanoUsd(input);
  // 환경 변수를 잘못 읽은 NaN 은 아래의 견줌을 전부 거짓으로 만들어 상한을 없앤다
  if (
    !isAmount(capNanoUsd) ||
    ![
      maxConcurrent,
      input.maxOutputTokens,
      input.tokenNanoUsd.input,
      input.tokenNanoUsd.output,
      reservedNanoUsd,
    ].every(isPositive)
  )
    throw new RangeError(
      "월 상한 · 동시 수 · 출력 한도 · 단가가 올바르지 않습니다.",
    );
  const askKey = readingSuggestionAskKey(input.model, request);

  return db.transaction(async (tx) => {
    // 결과 열이 void 면 Prisma 가 거절한다(교훈 2026-11-25) — 상수를 꺼낸다
    await tx.query(
      `SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended('english-reading-suggestion-call', 0))`,
    );
    await expireSuggestionCalls(tx, now);

    const asked = await tx.query<{
      id: string;
      running: boolean;
      paid: boolean;
      verdict: string | null;
      category: string | null;
      note: string | null;
    }>(
      `SELECT c.id::text AS id, c.settled_at IS NULL AS running, COALESCE(c.cost_nano_usd > 0, false) AS paid,
         c.verdict, c.category, c.note
       FROM english_reading_suggestion_call c WHERE c.ask_key = $1::text`,
      [askKey],
    );
    const result = asked.find((row) => row.verdict !== null);
    if (result) {
      const { verdict, category, note } = result;
      const suggestion = englishReadingSuggestionSchema.safeParse({
        verdict,
        category,
        note,
      });
      // 지금 계약으로 못 읽는 결과(뒤 판이 쓴 값)는 짐작하지 않고, 같은 물음을 또 사지도 않는다
      return suggestion.success
        ? { kind: "reused", callId: result.id, suggestion: suggestion.data }
        : { kind: "givenUp" };
    }
    if (asked.some((row) => row.running)) return { kind: "inFlight" };
    if (asked.filter((row) => row.paid).length >= SUGGESTION_PAID_FAILURES_MAX)
      return { kind: "givenUp" };

    const usage = await suggestionUsage(tx, now);
    if (usage.running >= maxConcurrent) return { kind: "busy" };
    if (usage.usedNanoUsd + reservedNanoUsd > capNanoUsd)
      return { kind: "capped" };

    await tx.query(
      `INSERT INTO english_reading_suggestion_call
         (id, month, ask_key, model, prompt_version, reserved_nano_usd, started_at, expires_at)
       VALUES ($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::bigint, $7::timestamptz, $8::timestamptz)
       RETURNING id::text AS id`,
      [
        input.id,
        monthOf(now),
        askKey,
        input.model,
        request.version,
        reservedNanoUsd,
        now.toISOString(),
        new Date(now.getTime() + SUGGESTION_LEASE_MS).toISOString(),
      ],
    );
    return { kind: "reserved", callId: input.id };
  });
}

/**
 * 끝난 호출을 정산한다. 값을 모르면(`null`) 예약액 전부를 쓴 것으로 센다. 실패한 제안(또는 `null`)은 결과로 두지 않는다.
 * 이미 끝났거나 죽은 예약으로 정리된 호출이면 아무것도 바꾸지 않고 false — 그때는 제안도 적지 않는다.
 */
export async function settleSuggestionCall(
  sql: ReadingSql,
  input: {
    callId: string;
    costNanoUsd: number | null;
    tokens: { input: number; output: number } | null;
    suggestion: EnglishReadingSuggestion | null;
    now: Date;
  },
): Promise<boolean> {
  const { costNanoUsd, tokens } = input;
  if (costNanoUsd !== null && !isAmount(costNanoUsd))
    throw new RangeError("실제 값이 올바르지 않습니다.");
  const result =
    input.suggestion && !isSuggestionFailure(input.suggestion)
      ? englishReadingSuggestionSchema.parse(input.suggestion)
      : null;
  const rows = await sql.query<{ id: string }>(
    `UPDATE english_reading_suggestion_call
     SET settled_at = $2::timestamptz, cost_nano_usd = COALESCE($3::bigint, reserved_nano_usd),
         input_tokens = $4::int, output_tokens = $5::int,
         verdict = $6::text, category = $7::text, note = $8::text
     WHERE id = $1::uuid AND settled_at IS NULL
     RETURNING id::text AS id`,
    [
      input.callId,
      input.now.toISOString(),
      costNanoUsd,
      tokens?.input ?? null,
      tokens?.output ?? null,
      result?.verdict ?? null,
      result?.category ?? null,
      result?.note ?? null,
    ],
  );
  return rows.length > 0;
}

/**
 * 죽은 예약을 정리한다 — 응답 없이 수명을 넘긴 호출이다. 자리(동시 수 · 같은 물음)는 돌려주고, 값은 나갔는지 모르므로 예약액 전부를
 * 쓴 것으로 센다. 예약할 때마다 먼저 부르므로 따로 도는 일감이 없어도 자리가 막히지 않는다.
 */
export async function expireSuggestionCalls(
  sql: ReadingSql,
  now: Date,
): Promise<number> {
  const rows = await sql.query<{ id: string }>(
    `UPDATE english_reading_suggestion_call
     SET settled_at = $1::timestamptz, cost_nano_usd = reserved_nano_usd, expired = true
     WHERE settled_at IS NULL AND expires_at <= $1::timestamptz
     RETURNING id::text AS id`,
    [now.toISOString()],
  );
  return rows.length;
}
