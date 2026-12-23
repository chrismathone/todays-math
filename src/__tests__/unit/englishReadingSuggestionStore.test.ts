// @vitest-environment node
/**
 * 지문 과제 — 판정 제안의 저장(보강 계획 단계 4). 마이그레이션 SQL 둘(과제 표 셋 → 제안 표 둘)을 PGlite 에 그대로 적용해 돈다.
 * 설계: docs/planning/tracks/reports/english-reading-suggestion-storage-20261223.md
 *
 * PGlite 는 연결이 하나라 진짜로 겹친 두 요청은 못 만든다. 겹침은 «첫 문장이 잠금»과 표의 유일 색인, 그리고 잠금 문장이 돌아온 직후에
 * 다른 요청의 변경을 끼워 넣는 것(`whileWaiting`)으로 본다.
 */
import { readFileSync } from "node:fs";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingGrade,
} from "@/contracts/englishReading.contract";
import type { EnglishReadingSuggestion } from "@/contracts/englishReadingSuggestion.contract";
import { freezeReadingTask } from "@/lib/english/reading/freeze";
import {
  judgeReadingAttempts,
  tallyReadingGrade,
} from "@/lib/english/reading/grade";
import { prefilterReadingAnswer } from "@/lib/english/reading/judge/prefilter";
import {
  buildReadingJudgeRequest,
  JUDGE_PROMPT_VERSION,
} from "@/lib/english/reading/judge/prompt";
import {
  ReadingUnavailableError,
  updateAttempt,
  type ReadingDatabase,
  type ReadingSql,
} from "@/lib/english/reading/store";
import {
  expireSuggestionCalls,
  readingSuggestionAskKey,
  reserveSuggestionCall,
  settleSuggestionCall,
  suggestionUsage,
  SUGGESTION_LEASE_MS,
  SUGGESTION_PAID_FAILURES_MAX,
  SUGGESTION_SEND_TIMEOUT_MS,
} from "@/lib/english/reading/suggestions/calls";
import {
  decideSuggestions,
  liveSuggestions,
  recordSuggestion,
  SUGGESTION_REASON_MAX,
  tallySuggestions,
} from "@/lib/english/reading/suggestions/store";

import {
  readingPglite,
  readingSourceSet,
  uuid,
} from "../helpers/englishReadingFixture";

const DRAFT =
  "prisma/migrations/20261224033100_english_reading_suggestion/migration.sql";
const TEACHER = uuid(1);
const TASK = uuid(100);
const [KIM, LEE] = [uuid(21), uuid(22)];
const VERSION = JUDGE_PROMPT_VERSION;
const MODEL = "claude-sonnet-5-5";
const NOW = new Date("2026-12-23T01:00:00.000Z");
const later = (ms: number) => new Date(NOW.getTime() + ms);

const same: EnglishReadingSuggestion = {
  verdict: "correct",
  category: "sameMeaning",
  note: "표현만 다르고 뜻이 같습니다.",
};
const differs: EnglishReadingSuggestion = {
  verdict: "wrong",
  category: "meaningDiffers",
  note: "주어와 목적어가 뒤바뀌었습니다.",
};
const unsure: EnglishReadingSuggestion = {
  verdict: "hold",
  category: "lowConfidence",
  note: "시제를 어떻게 볼지 갈립니다.",
};
const unread: EnglishReadingSuggestion = {
  verdict: "hold",
  category: "badResponse",
  note: "판정 응답을 읽지 못했습니다.",
};
/** 사전 거름이 부르지 않고 정하는 제안 — 답이 인정 답과 같을 때 */
const matched: EnglishReadingSuggestion = {
  verdict: "correct",
  category: "matched",
  note: "인정 답과 같습니다.",
};

/** 얼린 문항 — s1q1 ~ s1q5 서술형 · s1q6 · s1q7 해석. 발문이 저마다 달라 같은 답이어도 다른 물음이다 */
const ESSAY_KEY = "They want to protect its home.";
const READING_KEY = "그 개구리는 낮에 잔다.";
const essay = (n: number): EnglishQuestion => ({
  type: "서술형",
  prompt: `사람들이 바라는 것을 영어 한 문장으로 쓰시오. (${n})`,
  options: [],
  answer: ESSAY_KEY,
  explanation: "해설",
  evidence: "Many people want to protect its home.",
});
const frozen = freezeReadingTask(
  [
    readingSourceSet(1, [
      ...[1, 2, 3, 4, 5].map(essay),
      ...[6, 7].map((n) => ({
        ...essay(n),
        type: "해석" as const,
        prompt: `다음 문장을 우리말로 옮기시오. (${n})\nThe frog sleeps during the day.`,
        answer: READING_KEY,
      })),
    ]),
  ],
  ENGLISH_READING_DEFAULT_RULES,
);
if (!frozen.ok) throw new Error(frozen.message);
const { snapshot } = frozen;

let pg: Awaited<ReturnType<typeof readingPglite>>["pg"];
let db: ReadingDatabase;
let seq: number;

beforeAll(async () => {
  ({ pg, db } = await readingPglite({
    users: [TEACHER],
    students: [KIM, LEE],
  }));
  await pg.exec(readFileSync(DRAFT, "utf8"));
});
afterAll(() => pg.close());

beforeEach(async () => {
  await pg.exec(`
    TRUNCATE english_reading_task, english_reading_suggestion_call CASCADE;
    INSERT INTO english_reading_task
      (id, owner_id, request_id, request_digest, title, snapshot, rules, start_date)
    VALUES ('${TASK}', '${TEACHER}', '${uuid(900)}', '${"a".repeat(64)}', '개구리 과제',
      '${JSON.stringify(snapshot).replaceAll("'", "''")}', '{}', '2026-12-23');
    INSERT INTO english_reading_target (task_id, student_id) VALUES ('${TASK}', '${KIM}'), ('${TASK}', '${LEE}');
  `);
  seq = 1000;
});

// ── 바탕 ────────────────────────────────────────────────────────────────

type Verdicts = Record<string, "correct" | "wrong" | "pending">;
const gradeOf = (verdicts: Verdicts): EnglishReadingGrade =>
  tallyReadingGrade(
    Object.fromEntries(
      Object.entries(verdicts).map(([id, verdict]) => [
        id,
        { verdict, by: "machine" as const },
      ]),
    ),
  );

/** 차수 하나 — `verdicts` 를 주면 제출한 차수(과제의 모든 문항의 판정), 없으면 푸는 중이다. `answers` 의 문항이 그 차수에 낸 문항이다 */
async function attempt(
  ordinal: number,
  answers: Record<string, string>,
  verdicts?: Verdicts,
  studentId = KIM,
  sql: ReadingSql = db,
) {
  const id = uuid(seq++);
  const grade = verdicts ? gradeOf(verdicts) : null;
  await sql.query(
    `INSERT INTO english_reading_attempt
       (id, task_id, student_id, ordinal, state, grade, score, correct, pending, total, started_at, submitted_at)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::int, $5::jsonb, $6::jsonb, $7::int, $8::int, $9::int, $10::int,
       $11::timestamptz, $12::timestamptz)
     RETURNING id::text AS id`,
    [
      id,
      TASK,
      studentId,
      ordinal,
      JSON.stringify({
        questionIds: Object.keys(answers),
        answers,
        step: 0,
        reviewed: false,
      }),
      grade && JSON.stringify(grade),
      grade?.score ?? null,
      grade?.correct ?? null,
      grade?.pending ?? null,
      grade?.total ?? null,
      NOW.toISOString(),
      grade && NOW.toISOString(),
    ],
  );
  return id;
}

/** 교사의 판정을 그 차수의 채점에 적는다 — 서비스의 `judge` 가 하는 두 걸음(`judgeReadingAttempts` → `updateAttempt`) */
async function judge(
  sql: ReadingSql,
  attemptId: string,
  picked: Record<string, "correct" | "wrong">,
) {
  const [row] = await sql.query<{
    revision: number;
    state: { questionIds: string[] } & Record<string, unknown>;
    grade: EnglishReadingGrade;
  }>(
    `SELECT revision, state, grade FROM english_reading_attempt WHERE id = $1::uuid`,
    [attemptId],
  );
  const judged = judgeReadingAttempts(
    [{ questionIds: row!.state.questionIds, grade: row!.grade }],
    picked,
  );
  if ("unknown" in judged) throw new Error("없는 문항");
  const saved = await updateAttempt(sql, {
    id: attemptId,
    revision: row!.revision,
    state: row!.state as never,
    grade: judged.grades[0]!,
    now: NOW.toISOString(),
  });
  expect(saved).toBe(true);
}

const asking = (prompt: string, version: string = VERSION) => ({
  version,
  system: "규칙",
  prompt,
});
const askKey = (prompt: string, model = MODEL, version: string = VERSION) =>
  readingSuggestionAskKey(model, asking(prompt, version));

type Reservation = Parameters<typeof reserveSuggestionCall>[1];
/**
 * 월 상한 10만 · 예약 4만 · 동시 둘 — 셋째 예약이 돈이든 자리든 걸리는 작은 수다. 토큰 하나를 1나노달러로 두고 출력 한도를 골라 예약액을
 * `amount` 로 맞춘다.
 */
const reservation = (
  prompt: string,
  {
    amount = 40_000,
    ...patch
  }: Partial<Reservation> & { amount?: number } = {},
): Reservation => {
  const request = patch.request ?? asking(prompt);
  return {
    id: uuid(seq++),
    request,
    model: MODEL,
    maxOutputTokens:
      amount - 1_024 - Buffer.byteLength(request.system + request.prompt),
    tokenNanoUsd: { input: 1, output: 1 },
    capNanoUsd: 100_000,
    maxConcurrent: 2,
    now: NOW,
    ...patch,
  };
};
const reserve = (...args: Parameters<typeof reservation>) =>
  reserveSuggestionCall(db, reservation(...args));
async function reserved(...args: Parameters<typeof reserve>) {
  const result = await reserve(...args);
  if (result.kind !== "reserved") throw new Error(`예약 못 함: ${result.kind}`);
  return result.callId;
}
const settle = (
  callId: string,
  patch: Partial<Parameters<typeof settleSuggestionCall>[1]> = {},
) =>
  settleSuggestionCall(db, {
    callId,
    costNanoUsd: 10,
    tokens: { input: 5, output: 1 },
    suggestion: same,
    now: NOW,
    ...patch,
  });

/** 그 문항 · 그 답에 실제로 보내는 요청문 */
function requestFor(questionId: string, answer: string) {
  const question = snapshot.sets[0]!.questions.find((q) => q.id === questionId);
  const step = prefilterReadingAnswer(question!, answer);
  if (step.kind !== "ask") throw new Error("부르지 않는 답");
  return buildReadingJudgeRequest(step.material);
}
/** 그 문항 · 그 답을 물어 받은 호출 — 같은 물음이면 받아 둔 것을 다시 쓴다 */
async function called(
  questionId: string,
  answer: string,
  suggestion = same,
  model = MODEL,
) {
  const result = await reserve("", {
    request: requestFor(questionId, answer),
    model,
    capNanoUsd: 1_000_000,
  });
  if (result.kind === "reused") return result.callId;
  if (result.kind !== "reserved") throw new Error(`못 부름: ${result.kind}`);
  await settle(result.callId, { suggestion });
  return result.callId;
}

type Recorded = Parameters<typeof recordSuggestion>[1];
/** `callId` 를 안 주면 그 문항 · 그 답을 물은 호출을 지어 매단다 */
async function record(
  attemptId: string,
  patch: Partial<Recorded> = {},
  database: ReadingDatabase = db,
) {
  const input = {
    attemptId,
    questionId: "s1q4",
    questionType: "서술형" as const,
    answer: "답 가",
    suggestion: same,
    promptVersion: VERSION,
    now: NOW,
    ...patch,
  };
  const callId =
    patch.callId === undefined
      ? await called(input.questionId, input.answer, input.suggestion)
      : patch.callId;
  return recordSuggestion(database, { ...input, callId });
}
/** 부르지 않고 규칙으로 정한 제안 */
const byRule = { answer: ESSAY_KEY, suggestion: matched, callId: null };

/** 트랜잭션의 문장을 하나씩 지켜본다 — 트랜잭션 밖의 질의는 던진다 */
const watching = (
  after: (sql: string, tx: ReadingSql) => unknown,
): ReadingDatabase => ({
  query: () => {
    throw new Error("트랜잭션 밖의 질의");
  },
  transaction: (run) =>
    db.transaction((tx) =>
      run({
        query: async <T extends object>(
          sql: string,
          values?: readonly unknown[],
        ) => {
          const rows = await tx.query<T>(sql, values);
          await after(sql, tx);
          return rows;
        },
      }),
    ),
});
/** `table` 의 줄을 잠그려고 기다리는 동안 다른 요청이 커밋한 것처럼 — 잠금 문장이 돌아온 직후에 끼워 넣는다 */
const whileWaiting = (
  table: string,
  change: (tx: ReadingSql) => Promise<unknown>,
) =>
  watching((sql, tx) =>
    new RegExp(`FROM ${table} [\\s\\S]*FOR SHARE`).test(sql)
      ? change(tx)
      : undefined,
  );
const live = (studentId?: string) =>
  liveSuggestions(db, { taskId: TASK, studentId });
const decide = (
  decisions: Parameters<typeof decideSuggestions>[1]["decisions"],
  sql: ReadingSql = db,
) =>
  decideSuggestions(sql, {
    taskId: TASK,
    studentId: KIM,
    decidedBy: TEACHER,
    now: NOW,
    decisions,
  });
const conflict = { status: 409, code: "CONFLICT" };
const count = async (table: string) =>
  (await pg.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`))
    .rows[0]!.n;

// ── 표 ──────────────────────────────────────────────────────────────────

describe("초안 표", () => {
  it("두 표 다 RLS 가 켜져 있다", async () => {
    const { rows } = await pg.query(
      `SELECT relname, relrowsecurity FROM pg_class WHERE relkind = 'r' AND relname LIKE 'english_reading_suggestion%' ORDER BY relname`,
    );
    expect(rows).toEqual([
      { relname: "english_reading_suggestion", relrowsecurity: true },
      { relname: "english_reading_suggestion_call", relrowsecurity: true },
    ]);
  });

  it("부른 기록에는 누구의 답인지 가리키는 칸이 없다 — 학생 · 과제 · 차수 · 지점 · 교사", async () => {
    const { rows } = await pg.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns WHERE table_name = 'english_reading_suggestion_call'`,
    );
    const names = rows.map((row) => row.column_name);
    expect(names).toContain("ask_key");
    expect(names.join(" ")).not.toMatch(
      /student|task|attempt|branch|owner|teacher|user|answer/,
    );
    const links = await pg.query(
      `SELECT 1 FROM information_schema.table_constraints WHERE table_name = 'english_reading_suggestion_call' AND constraint_type = 'FOREIGN KEY'`,
    );
    expect(links.rows).toEqual([]);
  });

  // 표본은 **그 절만** 어긴다 — 나머지가 맞지 않으면 다른 절이 대신 거절해 죽은 절을 못 본다(교훈 2026-10-02)
  const call = {
    id: `'${uuid(700)}'`,
    month: "'2026-12'",
    ask_key: `'${"b".repeat(64)}'`,
    model: "'m'",
    prompt_version: "'v'",
    reserved_nano_usd: "40",
    started_at: "'2026-12-23T00:00:00Z'",
    expires_at: "'2026-12-23T00:06:00Z'",
  };
  const settled = {
    ...call,
    settled_at: "'2026-12-23T00:01:00Z'",
    cost_nano_usd: "40",
  };
  const insert = (table: string, row: Record<string, string>) =>
    pg.query(
      `INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.values(row).join(", ")})`,
    );

  it("부른 기록 — 맞는 줄은 받고, 한 군데만 틀린 줄은 거절한다", async () => {
    const good: Record<string, string>[] = [
      call,
      settled,
      { ...settled, input_tokens: "1", output_tokens: "1" },
      { ...settled, verdict: "'x'", category: "'x'", note: "'x'" },
      { ...settled, expired: "true" },
    ];
    for (const row of good) {
      await insert("english_reading_suggestion_call", row);
      await pg.query(`DELETE FROM english_reading_suggestion_call`);
    }
    const bad: Record<string, string>[] = [
      { ...call, month: "'2026-13'" },
      { ...call, ask_key: "'짧다'" },
      { ...call, reserved_nano_usd: "0" },
      { ...call, expires_at: call.started_at },
      { ...call, settled_at: settled.settled_at },
      { ...call, cost_nano_usd: "1" },
      { ...call, verdict: "'x'", category: "'x'", note: "'x'" },
      { ...call, input_tokens: "1", output_tokens: "1" },
      { ...call, expired: "true" },
      { ...settled, cost_nano_usd: "-1" },
      { ...settled, input_tokens: "1" },
      { ...settled, verdict: "'x'", category: "'x'" },
      { ...settled, verdict: "'x'", note: "'x'" },
      { ...settled, verdict: "' '", category: "'x'", note: "'x'" },
      { ...settled, expired: "true", cost_nano_usd: "39" },
      {
        ...settled,
        expired: "true",
        verdict: "'x'",
        category: "'x'",
        note: "'x'",
      },
      { ...settled, expired: "true", input_tokens: "1", output_tokens: "1" },
    ];
    for (const row of bad)
      await expect(
        insert("english_reading_suggestion_call", row),
        JSON.stringify(row),
      ).rejects.toMatchObject({ code: "23514" });
  });

  it("같은 물음은 부르는 중인 줄도, 쓸 수 있는 결과도 하나뿐이다", async () => {
    const other = { id: `'${uuid(701)}'` };
    await insert("english_reading_suggestion_call", call);
    await expect(
      insert("english_reading_suggestion_call", { ...call, ...other }),
    ).rejects.toMatchObject({ code: "23505" });
    await pg.query(`DELETE FROM english_reading_suggestion_call`);
    const result = { verdict: "'x'", category: "'x'", note: "'x'" };
    await insert("english_reading_suggestion_call", { ...settled, ...result });
    await expect(
      insert("english_reading_suggestion_call", {
        ...settled,
        ...result,
        ...other,
      }),
    ).rejects.toMatchObject({ code: "23505" });
    // 결과 없이 끝난 줄은 몇이든 남는다
    await insert("english_reading_suggestion_call", { ...settled, ...other });
  });

  it("제안 — 처분의 네 칸은 짝이 맞아야 한다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    const row = {
      attempt_id: `'${a1}'`,
      question_id: "'s1q4'",
      question_type: "'서술형'",
      verdict: "'x'",
      category: "'x'",
      note: "'x'",
      prompt_version: "'v'",
      created_at: "now()",
    };
    const by = { decided_at: "now()", decided_by: `'${TEACHER}'` };
    const wrong: Record<string, string>[] = [
      { decided_at: "now()" },
      { decided_by: `'${TEACHER}'` },
      { decided_verdict: "'correct'" },
      { decided_reason: "'까닭'" },
      { ...by, decided_reason: "' '" },
    ];
    for (const bad of wrong)
      await expect(
        insert("english_reading_suggestion", { ...row, ...bad }),
        JSON.stringify(bad),
      ).rejects.toMatchObject({ code: "23514" });
    await insert("english_reading_suggestion", { ...row, ...by });
    await expect(
      insert("english_reading_suggestion", row),
    ).rejects.toMatchObject({ code: "23505" });
  });
});

// ── 물음의 지문 ─────────────────────────────────────────────────────────

describe("물음의 지문", () => {
  it("모델 · 판 · 보낸 글 가운데 하나라도 다르면 다른 물음이다", () => {
    const keys = [
      askKey("답 가"),
      askKey("답 나"),
      askKey("답 가", "claude-opus-5-5"),
      askKey("답 가", MODEL, "v9"),
      // 판을 올리지 않고 규칙만 고친 경우도 다른 물음이 된다
      readingSuggestionAskKey(MODEL, {
        version: VERSION,
        system: "규칙 (고침)",
        prompt: "답 가",
      }),
      // 이어 붙이면 같아지는 두 물음
      readingSuggestionAskKey(MODEL, {
        version: VERSION,
        system: "규칙답",
        prompt: " 가",
      }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
    expect(askKey("답 가")).toBe(keys[0]);
    expect(keys[0]).toMatch(/^[0-9a-f]{64}$/);
  });
});

// ── 예약 · 정산 ─────────────────────────────────────────────────────────

describe("예약과 정산", () => {
  it("부르기 전에 예약하고, 끝나면 실제 값으로 맞춘다", async () => {
    const callId = await reserved("답 가");
    expect(await suggestionUsage(db, NOW)).toEqual({
      usedNanoUsd: 40_000,
      running: 1,
    });
    expect(await settle(callId, { costNanoUsd: 10 })).toBe(true);
    expect(await suggestionUsage(db, NOW)).toEqual({
      usedNanoUsd: 10,
      running: 0,
    });
  });

  it("예약액은 모듈이 셈한다 — (보낼 글의 바이트 + 1,024) × 입력 단가 + 출력 한도 × 출력 단가", async () => {
    await reserved("답 가", {
      maxOutputTokens: 4_000,
      tokenNanoUsd: { input: 2_000, output: 10_000 },
      capNanoUsd: 1_000_000_000,
    });
    // «규칙» 6바이트 + «답 가» 7바이트
    expect((await suggestionUsage(db, NOW)).usedNanoUsd).toBe(
      (6 + 7 + 1_024) * 2_000 + 4_000 * 10_000,
    );
  });

  it("물음의 지문과 요청문 판은 보낼 글에서 나온다 — 부르는 쪽이 따로 적지 않는다", async () => {
    await reserved("답 가", { model: "m", request: asking("답 가", "v9") });
    const { rows } = await pg.query(
      `SELECT ask_key, model, prompt_version FROM english_reading_suggestion_call`,
    );
    expect(rows).toEqual([
      { ask_key: askKey("답 가", "m", "v9"), model: "m", prompt_version: "v9" },
    ]);
  });

  it("같은 물음이 돌고 있으면 또 부르지 않고, 끝났으면 그 결과를 다시 쓴다", async () => {
    const callId = await reserved("답 가");
    expect(await reserve("답 가")).toEqual({ kind: "inFlight" });
    await settle(callId);
    expect(await reserve("답 가")).toEqual({
      kind: "reused",
      callId,
      suggestion: same,
    });
    expect(await count("english_reading_suggestion_call")).toBe(1);
    // 상한이 다 찼어도 이미 받아 둔 것은 쓴다
    expect(await reserve("답 가", { capNanoUsd: 0 })).toMatchObject({
      kind: "reused",
    });
  });

  it("확신이 낮아 보류한 것도 받은 판정이다 — 다시 부르지 않는다", async () => {
    await settle(await reserved("답 가"), { suggestion: unsure });
    expect(await reserve("답 가")).toMatchObject({
      kind: "reused",
      suggestion: unsure,
    });
  });

  it("월 상한 — 쓴 값과 잡아 둔 값에 이번 예약을 더해 상한까지만", async () => {
    const first = await reserved("답 가", { maxConcurrent: 9 });
    await reserved("답 나", { maxConcurrent: 9 });
    // 4만 + 4만 + 4만 > 10만
    expect(await reserve("답 다", { maxConcurrent: 9 })).toEqual({
      kind: "capped",
    });
    // 4만 + 4만 + 2만 = 10만은 된다
    await reserved("답 라", { amount: 20_000, maxConcurrent: 9 });
    expect(await reserve("답 다", { amount: 2_000, maxConcurrent: 9 })).toEqual(
      { kind: "capped" },
    );
    // 실제 값이 예약보다 적으면 남은 만큼 다시 열린다
    await settle(first, { costNanoUsd: 0 });
    await reserved("답 다", { maxConcurrent: 9 });
    expect((await suggestionUsage(db, NOW)).usedNanoUsd).toBe(100_000);
  });

  it("받아 둔 결과를 지금 계약으로 못 읽으면 쓰지도, 또 부르지도 않는다", async () => {
    await settle(await reserved("답 가"));
    await pg.query(
      `UPDATE english_reading_suggestion_call SET category = 'newKind'`,
    );
    expect(await reserve("답 가")).toEqual({ kind: "givenUp" });
  });

  it("상한이 0 이면 부르지 않는다", async () => {
    expect(await reserve("답 가", { capNanoUsd: 0 })).toEqual({
      kind: "capped",
    });
  });

  it("달은 예약한 때(UTC)로 센다 — 다음 달에 끝나도 앞 달에 든다", async () => {
    const eve = new Date("2026-12-31T23:59:00.000Z");
    const callId = await reserved("답 가", { now: eve, amount: 100_000 });
    const next = new Date("2027-01-01T00:01:00.000Z");
    expect((await suggestionUsage(db, next)).usedNanoUsd).toBe(0);
    await settle(callId, { costNanoUsd: 70, now: next });
    expect((await suggestionUsage(db, eve)).usedNanoUsd).toBe(70);
    expect((await suggestionUsage(db, next)).usedNanoUsd).toBe(0);
    await reserved("답 나", { now: next, amount: 100_000 });
  });

  it("값을 모르면 예약액 전부를 쓴 것으로 센다 — 결과는 쓴다", async () => {
    await settle(await reserved("답 가"), { costNanoUsd: null, tokens: null });
    expect((await suggestionUsage(db, NOW)).usedNanoUsd).toBe(40_000);
    expect(await reserve("답 가")).toMatchObject({ kind: "reused" });
  });

  it("실제 값이 예약을 넘어도 그대로 적는다 — 그만큼 다음 예약이 줄어든다", async () => {
    await settle(await reserved("답 가"), { costNanoUsd: 90_000 });
    expect((await suggestionUsage(db, NOW)).usedNanoUsd).toBe(90_000);
    expect(await reserve("답 나")).toEqual({ kind: "capped" });
  });

  it("동시 수를 넘으면 부르지 않는다", async () => {
    const amount = 2_000;
    const first = await reserved("답 가", { amount });
    await reserved("답 나", { amount });
    expect(await reserve("답 다", { amount })).toEqual({ kind: "busy" });
    await settle(first, { costNanoUsd: 1 });
    await reserved("답 다", { amount });
  });

  it("보내는 시간 한도는 경로 상한(300초)과 예약의 수명보다 짧다 — 죽은 예약으로 친 호출이 아직 돌면 동시 수를 넘긴다", () => {
    expect(SUGGESTION_SEND_TIMEOUT_MS).toBeLessThan(300_000);
    expect(SUGGESTION_LEASE_MS).toBeGreaterThan(300_000);
  });

  it("상한 · 동시 수 · 출력 한도 · 단가가 올바른 수가 아니면 막는다 — 환경 변수를 잘못 읽으면 견줌이 전부 거짓이라 무제한이 된다", async () => {
    const token = { input: 1, output: 1 };
    for (const patch of [
      { capNanoUsd: Number.NaN },
      { capNanoUsd: Number.POSITIVE_INFINITY },
      { maxConcurrent: Number.NaN },
      { maxConcurrent: 0 },
      { maxOutputTokens: Number.NaN },
      { maxOutputTokens: 0 },
      { tokenNanoUsd: { ...token, input: 0 } },
      { tokenNanoUsd: { ...token, output: 0 } },
      { tokenNanoUsd: { ...token, output: Number.NaN } },
      // 셈이 안전한 정수를 넘는다
      { tokenNanoUsd: { ...token, output: Number.MAX_SAFE_INTEGER } },
    ])
      await expect(
        reserve("답 가", patch),
        JSON.stringify(patch),
      ).rejects.toBeInstanceOf(RangeError);
    const callId = await reserved("답 가");
    await expect(
      settle(callId, { costNanoUsd: Number.NaN }),
    ).rejects.toBeInstanceOf(RangeError);
    expect(await count("english_reading_suggestion_call")).toBe(1);
  });

  it("예약은 한 트랜잭션이고 첫 문장이 잠금이다 — 겹친 두 요청이 같은 합계를 읽지 않는다", async () => {
    const seen: string[] = [];
    await reserveSuggestionCall(
      watching((sql) => seen.push(sql)),
      reservation("답 가"),
    );
    expect(seen[0]).toContain("pg_advisory_xact_lock");
    expect(seen.length).toBeGreaterThan(1);
  });
});

describe("실패와 죽은 예약", () => {
  it("못 읽은 응답은 결과로 두지 않는다 — 다시 부를 수 있되, 돈이 든 실패가 상한에 닿으면 그만둔다", async () => {
    for (let n = 0; n < SUGGESTION_PAID_FAILURES_MAX; n += 1)
      await settle(await reserved("답 가"), {
        costNanoUsd: 1,
        suggestion: unread,
      });
    expect(await reserve("답 가")).toEqual({ kind: "givenUp" });
    // 다른 물음과 다음 요청문 판은 막지 않는다
    await reserved("답 나");
    await reserved("답 가", { request: asking("답 가", "v9") });
  });

  it("값이 들지 않은 실패(부르기 전에 거절당함)는 세지 않는다", async () => {
    for (let n = 0; n <= SUGGESTION_PAID_FAILURES_MAX; n += 1)
      await settle(await reserved("답 가"), {
        costNanoUsd: 0,
        suggestion: null,
      });
    await reserved("답 가");
  });

  it("응답 없이 끝난 예약은 다음 예약이 정리한다 — 자리는 돌려주고, 값은 예약액 전부를 쓴 것으로 센다", async () => {
    await reserved("답 가", { maxConcurrent: 1 });
    const before = later(SUGGESTION_LEASE_MS - 1);
    expect(await reserve("답 나", { now: before, maxConcurrent: 1 })).toEqual({
      kind: "busy",
    });
    const after = later(SUGGESTION_LEASE_MS);
    await reserved("답 나", { now: after, maxConcurrent: 1 });
    expect(await suggestionUsage(db, after)).toEqual({
      usedNanoUsd: 80_000,
      running: 1,
    });
    // 죽은 예약의 값도 상한에 든다
    expect(await reserve("답 다", { now: after })).toEqual({ kind: "capped" });
  });

  it("정리한 뒤 늦게 온 응답은 받지 않는다 — 값도 결과도 바뀌지 않는다", async () => {
    const callId = await reserved("답 가");
    const after = later(SUGGESTION_LEASE_MS);
    expect(await expireSuggestionCalls(db, later(1))).toBe(0);
    expect(await expireSuggestionCalls(db, after)).toBe(1);
    expect(await expireSuggestionCalls(db, after)).toBe(0);
    expect(await settle(callId, { costNanoUsd: 1, now: after })).toBe(false);
    expect((await suggestionUsage(db, NOW)).usedNanoUsd).toBe(40_000);
    expect(await reserve("답 가", { now: after })).toMatchObject({
      kind: "reserved",
    });
  });

  it("한 번 끝난 호출은 다시 정산하지 않는다", async () => {
    const callId = await reserved("답 가");
    await settle(callId, { costNanoUsd: 10 });
    expect(await settle(callId, { costNanoUsd: 0, suggestion: differs })).toBe(
      false,
    );
    expect((await suggestionUsage(db, NOW)).usedNanoUsd).toBe(10);
    expect(await reserve("답 가")).toMatchObject({ suggestion: same });
  });
});

// ── 제안 적기 · 읽기 ────────────────────────────────────────────────────

describe("제안 적기와 읽기", () => {
  it("판정 대기인 답에 적고, 어느 차수의 어떤 문항에 무엇으로 만든 것인지 꺼낸다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    expect(await record(a1)).toBe(true);
    expect(await live()).toEqual([
      {
        studentId: KIM,
        attempt: 1,
        questionId: "s1q4",
        questionType: "서술형",
        suggestion: same,
        model: MODEL,
        promptVersion: VERSION,
      },
    ]);
    expect(await live(KIM)).toHaveLength(1);
    expect(await live(LEE)).toEqual([]);
  });

  it("부르지 않고 규칙으로 정한 제안은 모델이 없다", async () => {
    const a1 = await attempt(1, { s1q4: ESSAY_KEY }, { s1q4: "pending" });
    expect(await record(a1, byRule)).toBe(true);
    expect(await live()).toMatchObject([{ model: null, suggestion: matched }]);
  });

  it("부르지 않았다는 제안은 규칙이 그 답에 정한 그대로일 때만 적는다", async () => {
    const a1 = await attempt(
      1,
      { s1q4: ESSAY_KEY, s1q5: "답 가" },
      { s1q4: "pending", s1q5: "pending" },
    );
    // 다른 답의 규칙 제안이 밀려 왔다
    expect(await record(a1, { ...byRule, suggestion: same })).toBe(false);
    // 규칙이 정하지 못해 물어야 하는 답인데 부르지 않았다고 한다
    expect(await record(a1, { questionId: "s1q5", callId: null })).toBe(false);
    // 규칙이 정한 제안에 다른 문항의 호출을 매단다
    const callId = await called("s1q5", "답 가");
    expect(await record(a1, { ...byRule, callId })).toBe(false);
    expect(await record(a1, byRule)).toBe(true);
  });

  it("한 결과를 다른 학생의 같은 답에 다시 쓴다 — 제안은 학생마다 한 줄", async () => {
    const mine = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    const theirs = await attempt(
      1,
      { s1q4: "답 가" },
      { s1q4: "pending" },
      LEE,
    );
    const callId = await called("s1q4", "답 가");
    expect(await record(mine, { callId })).toBe(true);
    expect(await record(theirs, { callId })).toBe(true);
    expect((await live()).map((row) => row.studentId).sort()).toEqual([
      KIM,
      LEE,
    ]);
    expect(await count("english_reading_suggestion_call")).toBe(1);
  });

  it("도착하기 전에 교사가 먼저 판정했으면 적지 않는다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    await judge(db, a1, { s1q4: "wrong" });
    expect(await record(a1)).toBe(false);
    expect(await count("english_reading_suggestion")).toBe(0);
  });

  it("도착하기 전에 학생이 그 문항을 다시 내어 제출했으면 적지 않는다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    const a2 = await attempt(2, { s1q4: "답 나" }, { s1q4: "pending" });
    expect(await record(a1)).toBe(false);
    expect(await record(a2, { answer: "답 나" })).toBe(true);
  });

  it("다음 차수가 푸는 중이거나 그 문항을 안 냈으면 앞 차수의 답이 여전히 판정할 답이다", async () => {
    const all: Verdicts = { s1q3: "wrong", s1q4: "pending" };
    const a1 = await attempt(1, { s1q3: "x", s1q4: "답 가" }, all);
    await attempt(2, { s1q3: "y" }, { ...all, s1q3: "correct" });
    await attempt(3, { s1q4: "답 다" });
    expect(await record(a1)).toBe(true);
    expect(await live()).toMatchObject([{ attempt: 1 }]);
  });

  it("보낸 답과 저장된 답이 다르면 적지 않는다 — 여럿을 한꺼번에 돌리다 짝이 밀린 것", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    expect(await record(a1, { answer: "답 나" })).toBe(false);
    // 과제에 없는 문항
    const callId = await called("s1q4", "답 가");
    expect(await record(a1, { questionId: "s1q9", callId })).toBe(false);
  });

  it("다른 문항 · 다른 답을 물은 호출의 결과면 적지 않는다", async () => {
    const a1 = await attempt(
      1,
      { s1q4: "답 가", s1q5: "답 가" },
      { s1q4: "pending", s1q5: "pending" },
    );
    // 답 · 판정 · 까닭 · 요청문 판이 모두 같고 문항만 다르다
    const callId = await called("s1q4", "답 가");
    expect(await record(a1, { questionId: "s1q5", callId })).toBe(false);
    const other = await called("s1q4", "답 나");
    expect(await record(a1, { callId: other })).toBe(false);
    expect(await count("english_reading_suggestion")).toBe(0);
    expect(await record(a1, { callId })).toBe(true);
  });

  it("유형이 얼린 문항의 것과 다르면 적지 않는다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    expect(await record(a1, { questionType: "해석" })).toBe(false);
  });

  it("과제 → 대상 차례로 잠근 뒤 따로 된 문장으로 넣는다 — 학생끼리 · 제안끼리는 과제 줄에서 서로 막지 않는다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    const seen: string[] = [];
    await record(
      a1,
      {},
      watching((sql) => seen.push(sql)),
    );
    expect(seen).toHaveLength(3);
    expect(seen[0]).toMatch(/FROM english_reading_task t[\s\S]*FOR SHARE OF t/);
    expect(seen[1]).toMatch(/FROM english_reading_target g[\s\S]*FOR SHARE/);
    expect(seen[2]).toMatch(/INSERT INTO english_reading_suggestion/);
  });

  it("잠금을 기다리는 동안 교사가 판정했거나 학생이 다시 냈으면 적지 않는다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    const callId = await called("s1q4", "답 가");
    // 교사의 판정은 과제 줄을, 학생의 제출은 대상 줄을 잡고 있다
    const judged = whileWaiting("english_reading_task", (tx) =>
      judge(tx, a1, { s1q4: "wrong" }),
    );
    expect(await record(a1, { callId }, judged)).toBe(false);

    const b1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" }, LEE);
    const again = whileWaiting("english_reading_target", (tx) =>
      attempt(2, { s1q4: "답 나" }, { s1q4: "pending" }, LEE, tx),
    );
    expect(await record(b1, { callId }, again)).toBe(false);
    expect(await count("english_reading_suggestion")).toBe(0);
  });

  it("얼린 묶음을 지금 계약으로 못 읽으면(뒤 판이 쓴 꼴) 적지 않는다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    await pg.query(
      `UPDATE english_reading_task SET snapshot = jsonb_set(snapshot, '{version}', '99')`,
    );
    expect(await record(a1)).toBe(false);
  });

  it("푸는 중인 차수에는 적지 않는다", async () => {
    expect(await record(await attempt(1, { s1q4: "답 가" }))).toBe(false);
  });

  it("그 호출의 결과가 아니면 적지 않는다 — 끝나지 않은 호출 · 다른 판정 · 다른 판", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    const callId = await reserved("", { request: requestFor("s1q4", "답 가") });
    expect(await record(a1, { callId })).toBe(false);
    await settle(callId);
    expect(await record(a1, { callId, suggestion: differs })).toBe(false);
    expect(await record(a1, { callId, promptVersion: "v9" })).toBe(false);
    expect(await record(a1, { callId })).toBe(true);
  });

  it("실패는 제안이 아니다 — 판정 대기로 남는다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    expect(await record(a1, { suggestion: unread })).toBe(false);
    expect(
      await record(a1, {
        suggestion: {
          verdict: "hold",
          category: "callFailed",
          note: "판정을 받지 못했습니다.",
        },
      }),
    ).toBe(false);
  });

  it("답 하나에 제안 하나 — 두 번째는 버리고 처음 것을 그대로 둔다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    expect(await record(a1)).toBe(true);
    // 같은 물음을 다른 모델로 물어 다른 판정을 받았다
    const other = await called("s1q4", "답 가", differs, "claude-opus-5-5");
    expect(await record(a1, { suggestion: differs, callId: other })).toBe(
      false,
    );
    expect(await live()).toMatchObject([{ suggestion: same }]);
  });

  it("계약을 어긴 제안은 적지 않고 던진다 — 짝이 안 맞는 범주 · 목록 밖의 유형", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    const callId = await called("s1q4", "답 가");
    await expect(
      record(a1, { callId, suggestion: { ...differs, verdict: "correct" } }),
    ).rejects.toThrow();
    await expect(
      record(a1, { callId, questionType: "주제" as never }),
    ).rejects.toThrow();
    expect(await count("english_reading_suggestion")).toBe(0);
  });

  it("적은 뒤에 낡은 제안도 꺼내지 않는다 — 교사의 판정 · 새 차수", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    await record(a1);
    const b1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" }, LEE);
    await record(b1);
    expect(await live()).toHaveLength(2);
    await judge(db, a1, { s1q4: "correct" });
    expect(await live(KIM)).toEqual([]);
    await attempt(2, { s1q4: "답 나" }, { s1q4: "pending" }, LEE);
    expect(await live(LEE)).toEqual([]);
  });

  it("모르는 값이 든 줄(뒤 판이 쓴 것)은 없는 것으로 본다", async () => {
    const a1 = await attempt(1, { s1q4: "답 가" }, { s1q4: "pending" });
    await record(a1);
    await pg.query(
      `UPDATE english_reading_suggestion SET category = 'newKind'`,
    );
    expect(await live()).toEqual([]);
  });
});

// ── 교사의 처분 ─────────────────────────────────────────────────────────

describe("교사의 처분", () => {
  const all: Verdicts = { s1q3: "pending", s1q4: "pending", s1q5: "pending" };
  const answers = { s1q3: "답 가", s1q4: "답 가", s1q5: "답 가" };
  let a1: string;
  beforeEach(async () => {
    a1 = await attempt(1, answers, all);
    await record(a1, { questionId: "s1q3" });
    await record(a1, { questionId: "s1q4" });
    await record(a1, { questionId: "s1q5", suggestion: unsure });
  });
  const stored = async () =>
    (
      await pg.query(
        `SELECT question_id, decided_verdict, decided_reason, decided_by, decided_at IS NOT NULL AS decided
         FROM english_reading_suggestion ORDER BY question_id`,
      )
    ).rows;

  it("받아들임 · 고침(까닭) · 버림을 누가 했는지와 함께 적고, 채점에 넣을 판정만 돌려준다", async () => {
    expect(
      await decide([
        { questionId: "s1q3", attempt: 1, verdict: "correct" },
        {
          questionId: "s1q4",
          attempt: 1,
          verdict: "wrong",
          reason: "  시제가 다름 ",
        },
        { questionId: "s1q5", attempt: 1, verdict: null },
      ]),
    ).toEqual({ s1q3: "correct", s1q4: "wrong" });
    const by = { decided_by: TEACHER, decided: true };
    expect(await stored()).toEqual([
      {
        question_id: "s1q3",
        decided_verdict: "correct",
        decided_reason: null,
        ...by,
      },
      {
        question_id: "s1q4",
        decided_verdict: "wrong",
        decided_reason: "시제가 다름",
        ...by,
      },
      {
        question_id: "s1q5",
        decided_verdict: null,
        decided_reason: null,
        ...by,
      },
    ]);
    // 채점은 아직 그대로다 — 적는 것은 부른 쪽이 같은 트랜잭션에서 한다. 처분한 제안은 다시 보이지 않는다
    expect(await live()).toEqual([]);
  });

  it("채점과 한 트랜잭션이다 — 채점이 실패하면 처분도 남지 않는다", async () => {
    await expect(
      db.transaction(async (tx) => {
        await decide(
          [{ questionId: "s1q4", attempt: 1, verdict: "correct" }],
          tx,
        );
        throw new Error("채점 실패");
      }),
    ).rejects.toThrow("채점 실패");
    expect(await live()).toHaveLength(3);

    await db.transaction(async (tx) => {
      const verdicts = await decide(
        [{ questionId: "s1q4", attempt: 1, verdict: "correct" }],
        tx,
      );
      await judge(tx, a1, verdicts);
    });
    const { rows } = await pg.query(
      `SELECT grade->'verdicts'->'s1q4' AS entry, correct, pending FROM english_reading_attempt`,
    );
    expect(rows).toEqual([
      { entry: { verdict: "correct", by: "teacher" }, correct: 1, pending: 2 },
    ]);
    expect(await live()).toHaveLength(2);
  });

  it("먼저 과제 줄을 잠근다 — 다른 화면의 판정 · 학생의 제출과 줄을 세운다", async () => {
    const seen: string[] = [];
    await decide([{ questionId: "s1q4", attempt: 1, verdict: null }], {
      query: (sql, values) => {
        seen.push(sql);
        return db.query(sql, values);
      },
    });
    expect(seen[0]).toMatch(/english_reading_task[\s\S]*FOR UPDATE/);
  });

  it("둘 가운데 하나라도 이미 처분했거나 교사가 먼저 판정했으면 409 이고 하나도 적지 않는다", async () => {
    const both = [
      { questionId: "s1q3", attempt: 1, verdict: "correct" as const },
      { questionId: "s1q4", attempt: 1, verdict: "correct" as const },
    ];
    const tryBoth = () =>
      expect(db.transaction((tx) => decide(both, tx))).rejects.toMatchObject(
        conflict,
      );
    const untouched = async () =>
      expect((await stored())[0]).toMatchObject({ decided: false });

    await decide([{ questionId: "s1q4", attempt: 1, verdict: null }]);
    await tryBoth();
    await untouched();
    await pg.query(
      `UPDATE english_reading_suggestion SET decided_at = NULL, decided_by = NULL`,
    );

    await judge(db, a1, { s1q4: "wrong" });
    await tryBoth();
    await untouched();
  });

  it("보던 차수가 아니면 409 — 새 차수의 제안을 보지 않고 받아들이지 않는다", async () => {
    const a2 = await attempt(2, { s1q4: "답 나" }, all);
    await record(a2, { answer: "답 나", suggestion: differs });
    const at = (n: number) => [
      { questionId: "s1q4", attempt: n, verdict: "correct" as const },
    ];
    await expect(decide(at(1))).rejects.toMatchObject(conflict);
    expect(await decide(at(2))).toEqual({ s1q4: "correct" });
  });

  it("제안이 없는 문항 · 다른 학생의 제안은 409", async () => {
    await expect(
      decide([{ questionId: "s1q9", attempt: 1, verdict: "wrong" }]),
    ).rejects.toMatchObject(conflict);
    await expect(
      decideSuggestions(db, {
        taskId: TASK,
        studentId: LEE,
        decidedBy: TEACHER,
        now: NOW,
        decisions: [{ questionId: "s1q4", attempt: 1, verdict: "wrong" }],
      }),
    ).rejects.toMatchObject(conflict);
  });

  it("까닭이 너무 길면 400", async () => {
    await expect(
      decide([
        {
          questionId: "s1q4",
          attempt: 1,
          verdict: "wrong",
          reason: "가".repeat(SUGGESTION_REASON_MAX + 1),
        },
      ]),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("처분할 것이 없으면 아무것도 하지 않는다", async () => {
    expect(await decide([])).toEqual({});
  });
});

// ── 세기 ────────────────────────────────────────────────────────────────

describe("과대 · 과소 채점 세기", () => {
  it("유형마다 제안과 교사의 판정을 맞댄다 — 나중에 뒤집은 판정과 제안을 안 보고 한 판정도 센다", async () => {
    const pending: Verdicts = {
      s1q1: "pending",
      s1q2: "pending",
      s1q5: "pending",
      s1q6: "pending",
      s1q7: "pending",
    };
    const a1 = await attempt(
      1,
      {
        s1q1: "답 가",
        s1q2: "답 가",
        s1q5: "답 가",
        s1q6: "답 가",
        s1q7: READING_KEY,
      },
      pending,
    );
    await record(a1, { questionId: "s1q1" }); // ○ → 받아들였다가 나중에 × 로 뒤집음
    await record(a1, { questionId: "s1q2", suggestion: differs }); // × → ○ 로 고침
    await record(a1, {
      questionId: "s1q6",
      questionType: "해석",
      suggestion: differs,
    }); // 제안을 처분하지 않고 바로 판정
    await record(a1, {
      ...byRule,
      questionId: "s1q7",
      questionType: "해석",
      answer: READING_KEY,
    }); // 버리고 아직 판정 전
    await record(a1, { questionId: "s1q5", suggestion: unsure }); // 아직 안 봄

    const verdicts = await decide([
      { questionId: "s1q1", attempt: 1, verdict: "correct" },
      { questionId: "s1q2", attempt: 1, verdict: "correct" },
      { questionId: "s1q7", attempt: 1, verdict: null },
    ]);
    await judge(db, a1, { ...verdicts, s1q6: "wrong" });
    await judge(db, a1, { s1q1: "wrong" });

    const range = { from: NOW, before: later(1) };
    const base = { promptVersion: VERSION, model: MODEL, answers: 1 };
    const rows = await tallySuggestions(db, range);
    expect(rows).toHaveLength(5);
    expect(rows).toEqual(
      expect.arrayContaining([
        // 과대 채점 — 제안 ○ · 교사 ×
        {
          ...base,
          questionType: "서술형",
          suggested: "correct",
          category: "sameMeaning",
          confirmed: "wrong",
          handled: "accepted",
        },
        // 과소 채점 — 제안 × · 교사 ○
        {
          ...base,
          questionType: "서술형",
          suggested: "wrong",
          category: "meaningDiffers",
          confirmed: "correct",
          handled: "corrected",
        },
        {
          ...base,
          questionType: "해석",
          suggested: "wrong",
          category: "meaningDiffers",
          confirmed: "wrong",
          handled: "untouched",
        },
        // 규칙으로 정한 제안 — 모델이 없다
        {
          ...base,
          questionType: "해석",
          model: null,
          suggested: "correct",
          category: "matched",
          confirmed: null,
          handled: "dismissed",
        },
        {
          ...base,
          questionType: "서술형",
          suggested: "hold",
          category: "lowConfidence",
          confirmed: null,
          handled: "untouched",
        },
      ]),
    );
    expect(
      await tallySuggestions(db, { from: later(1), before: later(2) }),
    ).toEqual([]);
  });
});

// ── 표가 없을 때 ────────────────────────────────────────────────────────

it("표를 적용하지 않은 DB 에서는 503 이다", async () => {
  const bare = await readingPglite({ users: [TEACHER], students: [KIM] });
  await expect(
    liveSuggestions(bare.db, { taskId: TASK }),
  ).rejects.toBeInstanceOf(ReadingUnavailableError);
});
