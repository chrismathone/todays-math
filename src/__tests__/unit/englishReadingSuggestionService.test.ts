// @vitest-environment node
/**
 * 지문 과제 — 판정 제안의 배선(보강 계획 단계 4): 한 바퀴 · 교사의 기록 · 확정 · 주소.
 * 설계: docs/planning/tracks/reports/english-reading-suggestion-storage-20261223.md §4
 *
 * 초안 SQL 둘을 PGlite 에 그대로 적용하고 실제 서비스와 라우터를 돈다. 🔴 전송은 언제나 대역이다.
 */
import { readFileSync } from "node:fs";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { EnglishQuestion } from "@/contracts/english.contract";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";
import { buildReadingJudgeRequest } from "@/lib/english/reading/judge/prompt";
import {
  ReadingUnavailableError,
  type ReadingDatabase,
  type ReadingSql,
} from "@/lib/english/reading/store";
import {
  expireSuggestionCalls,
  reserveSuggestionCall,
  SUGGESTION_LEASE_MS,
  SUGGESTION_SEND_TIMEOUT_MS,
} from "@/lib/english/reading/suggestions/calls";
import type { SuggestionSettings } from "@/lib/english/reading/suggestions/settings";
import type {
  SuggestionReply,
  SuggestionSend,
} from "@/lib/english/reading/suggestions/transport.server";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";
import {
  KIM,
  LEE,
  PARK,
  readingTeacherWorld,
  TEACHER,
} from "../helpers/readingTeacherWorld";

const KEY = "They want to protect its home.";
const essay = (n: number): EnglishQuestion => ({
  type: "서술형",
  prompt: `사람들이 바라는 것을 영어 한 문장으로 쓰시오. (${n})`,
  options: [],
  answer: KEY,
  explanation: "해설-비밀",
  evidence: "Many people want to protect its home.",
});
/** q1 ~ q4 는 물어야 하는 답 · q5 는 인정 답 그대로라 거름이 정한다 */
const SET = readingSourceSet(1, [1, 2, 3, 4, 5].map(essay));
const ANSWERS = {
  1: "They hope to save its home.",
  2: "People wish to protect the home of the frog.",
  3: "The frog wants to protect people.",
  4: "They wants to protect its home.",
  5: KEY,
};
const q = (n: number) => `s1q${n}`;

const NOTE = "표현만 다르고 뜻이 같습니다.";
const reply = (patch: Record<string, string> = {}): SuggestionReply => ({
  text: JSON.stringify({
    note: NOTE,
    category: "sameMeaning",
    verdict: "correct",
    confidence: "high",
    ...patch,
  }),
  tokens: { input: 900, output: 120 },
});
const WRONG = {
  verdict: "wrong",
  category: "meaningDiffers",
  note: "주어와 목적어가 뒤바뀌었습니다.",
};

const START = Date.parse("2026-12-23T01:00:00.000Z");
let at: number;
let settings: SuggestionSettings | null;
const send = vi.fn<SuggestionSend>();
beforeEach(() => {
  at = START;
  settings = {
    model: "claude-sonnet-5-5",
    effort: "low",
    maxOutputTokens: 4_000,
    tokenNanoUsd: { input: 3_000, output: 15_000 },
    capNanoUsd: 30_000_000_000,
    maxConcurrent: 4,
  };
  send.mockReset();
  send.mockImplementation(async () => reply());
});

const world = async (
  options: Parameters<typeof readingTeacherWorld>[0] = {},
) => {
  const w = await readingTeacherWorld({
    sets: [SET],
    now: () => new Date(at),
    suggestion: { settings: () => settings, send },
    ...options,
  });
  const give = async (rules = {}) =>
    (
      await w.give({
        setIds: [SET.id],
        rules: { ...ENGLISH_READING_DEFAULT_RULES, ...rules },
      })
    ).id;
  const record = (task: string, student = KIM) =>
    w.service.studentRecord(w.access, task, student);
  /** 한 바퀴를 돌고 기록을 다시 읽는다 — 화면이 하는 차례와 같다 */
  const suggest = async (task: string, student = KIM) => ({
    ...(await w.service.suggest(w.access, task, student)),
    record: await record(task, student),
  });
  /** 지금 보이는 판에 판정을 적는다 */
  const judge = async (
    task: string,
    verdicts: Record<string, string>,
    suggestions?: Record<string, unknown>,
  ) => {
    const { attempt, revision } = await record(task);
    return w.service.judge(w.access, task, KIM, {
      attempt,
      revision,
      verdicts,
      ...(suggestions ? { suggestions } : {}),
    });
  };
  const rows = async <T extends object>(sql: string) =>
    (await w.pg.query<T>(sql)).rows;
  const calls = () =>
    rows<{
      cost: number | null;
      reserved: number;
      running: boolean;
      model: string;
    }>(
      `SELECT cost_nano_usd AS cost, reserved_nano_usd AS reserved, settled_at IS NULL AS running, model
       FROM english_reading_suggestion_call ORDER BY id`,
    );
  /** KIM 이 다섯 문항을 낸 과제 */
  const solved = async (rules = {}) => {
    const task = await give(rules);
    await w.solve(task, KIM, ANSWERS);
    return task;
  };
  return { ...w, give, solved, suggest, record, judge, rows, calls };
};

/** 서비스가 보내는 SQL 을 적어 둔다 — `fail` 에 걸리는 문장은 한 번 던진다 */
function watchSql(db: ReadingDatabase, fail?: RegExp) {
  const seen: string[] = [];
  let broken = false;
  const wrap = (sql: ReadingSql): ReadingSql => {
    const query = sql.query.bind(sql);
    return {
      query: async <T extends object>(
        text: string,
        params?: readonly unknown[],
      ) => {
        seen.push(text);
        if (fail?.test(text) && !broken) {
          broken = true;
          throw new Error("연결이 끊겼습니다.");
        }
        return query<T>(text, params);
      },
    };
  };
  const transaction = db.transaction.bind(db);
  Object.assign(db, {
    ...wrap(db),
    transaction: (run: (tx: ReadingSql) => Promise<unknown>) =>
      transaction((tx) => run(wrap(tx))),
  });
  return seen;
}

const NONE_LEFT = {
  capped: 0,
  busy: 0,
  timeout: 0,
  failed: 0,
  givenUp: 0,
  changed: 0,
};

describe("판정 제안 — 한 바퀴", () => {
  it("거름이 정하는 답은 부르지 않고 적고, 물을 답만 보낸다. 점수와 판정 대기는 그대로다", async () => {
    const w = await world();
    const task = await w.solved();
    const { record, added, left } = await w.suggest(task);

    expect({ added, left }).toEqual({ added: 5, left: NONE_LEFT });
    expect(send).toHaveBeenCalledTimes(4);
    expect(record.suggestions).toEqual({
      ...Object.fromEntries(
        [1, 2, 3, 4].map((n) => [
          q(n),
          {
            attempt: 1,
            verdict: "correct",
            category: "sameMeaning",
            note: NOTE,
          },
        ]),
      ),
      [q(5)]: {
        attempt: 1,
        verdict: "correct",
        category: "matched",
        note: "인정 답과 같습니다.",
      },
    });
    // 제안은 채점이 아니다
    expect(record.attempts).toMatchObject([
      { score: 0, correct: 0, pending: 5 },
    ]);
    expect(record.questions.map((question) => question.verdict)).toEqual(
      Array(5).fill("pending"),
    );
    expect(await w.calls()).toEqual(
      Array(4).fill({
        cost: 900 * 3_000 + 120 * 15_000,
        reserved: expect.any(Number),
        running: false,
        model: "claude-sonnet-5-5:low",
      }),
    );
  });

  it("보내는 것은 요청문이 지은 글 · 설정 · 시간 한도뿐이다 — 이름과 번호가 없다", async () => {
    const w = await world();
    const task = await w.solved();
    await w.suggest(task);
    const [input] = send.mock.calls.find(([{ request }]) =>
      request.prompt.includes(ANSWERS[1]),
    )!;
    expect(input).toEqual({
      request: buildReadingJudgeRequest({
        type: "서술형",
        question: essay(1).prompt,
        accepted: [KEY],
        studentAnswer: ANSWERS[1],
      }),
      settings,
      timeoutMs: SUGGESTION_SEND_TIMEOUT_MS,
    });
    const sent = JSON.stringify(send.mock.calls);
    for (const secret of [KIM, task, TEACHER, "김하나", q(1), "해설-비밀"])
      expect(sent).not.toContain(secret);
  });

  it("이미 제안이 있는 답은 다시 묻지 않고, 같은 답을 낸 다른 학생에게는 받아 둔 판정을 다시 쓴다", async () => {
    const w = await world();
    const task = await w.solved();
    await w.solve(task, LEE, ANSWERS);
    await w.suggest(task);
    send.mockClear();
    expect(await w.suggest(task)).toMatchObject({ added: 0, left: NONE_LEFT });
    const lee = await w.suggest(task, LEE);
    expect(Object.keys(lee.record.suggestions!)).toHaveLength(5);
    expect(send).not.toHaveBeenCalled();
    expect(await w.calls()).toHaveLength(4);
  });

  it("오답만 다시 푼 차수가 있어도 답을 낸 차수에 제안을 붙인다", async () => {
    const w = await world();
    const task = await w.give({ reviewBeforeRetry: false });
    // 1번은 비워 오답 — 2차에는 1번만 나온다
    await w.solve(task, KIM, { 2: ANSWERS[2], 5: KEY });
    await w.solve(task, KIM, { 1: ANSWERS[1] });
    const { record } = await w.suggest(task);
    expect(record.attempt).toBe(2);
    expect(record.suggestions).toMatchObject({
      [q(1)]: { attempt: 2 },
      [q(2)]: { attempt: 1 },
      [q(5)]: { attempt: 1 },
    });
    // 답을 낸 차수로 처분하고, 판정은 이어받은 차수까지 적힌다
    const after = await w.judge(
      task,
      { [q(2)]: "correct" },
      { [q(2)]: { attempt: 1 } },
    );
    expect(after.questions[1]).toMatchObject({
      verdict: "correct",
      by: "teacher",
    });
  });

  it("월 상한 — 예약할 수 없으면 부르지 않고 남긴다. 거름이 정하는 것은 그래도 적는다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, capNanoUsd: 0 };
    const { record, left } = await w.suggest(task);
    expect(send).not.toHaveBeenCalled();
    expect(left).toEqual({ ...NONE_LEFT, capped: 4 });
    expect(Object.keys(record.suggestions!)).toEqual([q(5)]);
    expect(await w.calls()).toEqual([]);
  });

  it("월 상한 — 겹쳐 부르는 것까지 예약액으로 세어 상한을 넘지 않는다", async () => {
    const w = await world();
    const task = await w.solved();
    // 예약 하나는 6천만 나노달러(출력 한도) + 입력 — 하나는 들어가고 둘은 안 들어가는 상한
    settings = { ...settings!, capNanoUsd: 100_000_000 };
    const { left } = await w.suggest(task);
    expect(send).toHaveBeenCalledTimes(1);
    expect(left).toEqual({ ...NONE_LEFT, capped: 3 });
  });

  it("동시 수를 넘지 않는다 — 넘는 것은 기다렸다가 이어 부른다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, maxConcurrent: 2 };
    let running = 0;
    let most = 0;
    send.mockImplementation(async () => {
      most = Math.max(most, (running += 1));
      await new Promise((resolve) => setTimeout(resolve, 5));
      running -= 1;
      return reply();
    });
    expect((await w.suggest(task)).left).toEqual(NONE_LEFT);
    expect(send).toHaveBeenCalledTimes(4);
    expect(most).toBe(2);
  });

  it("다른 화면의 호출이 자리를 다 썼으면 부르지 않고 남긴다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, maxConcurrent: 1 };
    await reserveSuggestionCall(w.db, {
      ...settings,
      id: uuid(9_000),
      request: { version: "v", system: "다른", prompt: "물음" },
      now: new Date(at),
    });
    const { left } = await w.suggest(task);
    expect(send).not.toHaveBeenCalled();
    expect(left).toEqual({ ...NONE_LEFT, busy: 4 });
  });

  it("시간 — 280초 안에 끝날 호출만 시작하고, 못 부른 것은 남긴다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, maxConcurrent: 1 };
    send.mockImplementation(async ({ timeoutMs }) => {
      expect(at + timeoutMs).toBeLessThanOrEqual(START + 280_000);
      at += 90_000;
      return reply();
    });
    const { left } = await w.suggest(task);
    expect(send.mock.calls.map(([{ timeoutMs }]) => timeoutMs)).toEqual([
      240_000, 190_000, 100_000,
    ]);
    expect(left).toEqual({ ...NONE_LEFT, timeout: 1 });
  });

  it("받지 못한 판정은 판정 대기로 남고 값은 센다 — 다음에 다시 청할 수 있다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, maxConcurrent: 1 };
    send
      // 끊김 — 돈이 들었는지 모른다
      .mockResolvedValueOnce({ text: null, tokens: null })
      // 공급자가 거절
      .mockResolvedValueOnce({ text: null, tokens: { input: 0, output: 0 } })
      // 읽지 못할 응답
      .mockResolvedValueOnce({ ...reply(), text: "모르겠습니다" })
      .mockResolvedValueOnce(reply({ confidence: "low" }));
    const { record, left } = await w.suggest(task);
    expect(left).toEqual({ ...NONE_LEFT, failed: 3 });
    expect(record.suggestions).toMatchObject({
      [q(4)]: { verdict: "hold", category: "lowConfidence", note: NOTE },
    });
    const calls = await w.calls();
    expect(calls[0]!.cost).toBe(calls[0]!.reserved);
    expect(calls.map((call) => call.cost).slice(1)).toEqual([
      0, 4_500_000, 4_500_000,
    ]);
    expect((await w.suggest(task)).left).toEqual(NONE_LEFT);
    expect(send).toHaveBeenCalledTimes(7);
  });

  it("부르는 사이 학생이 다시 냈으면 옛 답의 판정을 적지 않는다", async () => {
    const w = await world();
    const task = await w.give({
      retryWrongOnly: false,
      reviewBeforeRetry: false,
    });
    // 5번을 비워 오답 — 오답이 있어야 다시 풀 수 있다
    await w.solve(task, KIM, { ...ANSWERS, 5: "" });
    settings = { ...settings!, maxConcurrent: 1 };
    send.mockImplementationOnce(async () => {
      // 과제 줄을 잡은 트랜잭션 안에서 불렀다면 여기서 멈춘다
      await w.solve(task, KIM, { ...ANSWERS, 1: "They protect frogs." });
      return reply();
    });
    const { record, left } = await w.suggest(task);
    expect(left).toEqual({ ...NONE_LEFT, changed: 4 });
    expect(record.attempt).toBe(2);
    expect(record.suggestions).toEqual({});
    // 새 답으로 다시 청하면 글이 같은 셋은 받아 둔 판정을 쓴다
    send.mockClear();
    expect(
      Object.keys((await w.suggest(task)).record.suggestions!),
    ).toHaveLength(5);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("부르는 사이 교사가 먼저 판정했으면 그 판정이 남고 제안은 적지 않는다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, maxConcurrent: 1 };
    send.mockImplementationOnce(async () => {
      await w.judge(task, { [q(1)]: "wrong" });
      return reply();
    });
    const { record, left } = await w.suggest(task);
    expect(left).toEqual({ ...NONE_LEFT, changed: 1 });
    expect(record.questions[0]).toMatchObject({
      verdict: "wrong",
      by: "teacher",
    });
    expect(record.suggestions).not.toHaveProperty(q(1));
  });

  it("정산이 끝나지 않은 판정은 적지 않는다 — 죽은 예약으로 정리된 뒤에 온 응답", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, maxConcurrent: 1 };
    send.mockImplementationOnce(async () => {
      at += SUGGESTION_LEASE_MS;
      await expireSuggestionCalls(w.db, new Date(at));
      return reply();
    });
    const { record, left } = await w.suggest(task);
    expect(record.suggestions).not.toHaveProperty(q(1));
    expect(left).toMatchObject({ failed: 1, timeout: 3 });
  });

  it("정산에서 DB 가 끊기면 오류로 끝난다 — 그 제안은 없고 예약액이 남는다. 부르던 것은 끝까지 적고 새로 부르지 않는다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, maxConcurrent: 2 };
    send
      .mockImplementationOnce(async () => reply())
      .mockImplementationOnce(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return reply();
      });
    // 첫 정산만 끊긴다 — 그때 둘째 호출이 돌고 있다
    watchSql(w.db, /SET settled_at = \$2::timestamptz/);
    await expect(w.suggest(task)).rejects.toThrow("연결이 끊겼습니다.");
    expect(send).toHaveBeenCalledTimes(2);
    expect(await w.calls()).toMatchObject([
      { cost: null, running: true },
      { cost: 4_500_000, running: false },
    ]);
    expect(Object.keys((await w.record(task)).suggestions!).sort()).toEqual([
      q(2),
      q(5),
    ]);
  });

  it("범위 — 남의 과제 · 대상이 아닌 학생은 404, 낸 답이 없으면 할 일이 없다", async () => {
    const w = await world();
    const task = await w.solved();
    await expect(
      w.service.suggest(
        { ...w.access, viewer: { id: uuid(2), branchId: null } },
        task,
        KIM,
      ),
    ).rejects.toMatchObject({ status: 404 });
    await expect(w.suggest(task, PARK)).rejects.toMatchObject({ status: 404 });
    const lee = await w.suggest(task, LEE);
    expect(lee).toMatchObject({ record: { suggestions: {} }, left: NONE_LEFT });
    expect(send).not.toHaveBeenCalled();
  });

  it("뺀 학생 · 취소한 과제에는 부르지 않는다 — 아무 데도 안 쓰이는 점수에 값을 쓰고 답을 내보내지 않게", async () => {
    const w = await world();
    const task = await w.solved();
    await w.service.revokeTarget(w.access, task, KIM);
    await expect(w.suggest(task)).rejects.toMatchObject({
      status: 409,
      code: "REVOKED",
    });
    const other = await w.solved();
    await w.service.cancelTask(w.access, other);
    await expect(w.suggest(other)).rejects.toMatchObject({
      status: 409,
      code: "CANCELLED",
    });
    expect(send).not.toHaveBeenCalled();
    expect(await w.calls()).toEqual([]);
    expect(await w.rows(`SELECT 1 FROM english_reading_suggestion`)).toEqual(
      [],
    );
  });
});

describe("판정 제안 — 꺼짐과 없는 표", () => {
  it("꺼져 있으면 제안 표를 읽지 않고, 기록에 제안 칸이 없고, 청하면 404 다", async () => {
    settings = null;
    // 표도 없는 DB — 지금의 운영과 같다
    const w = await world({ suggestionTables: false });
    const task = await w.solved();
    const seen = watchSql(w.db);
    expect(await w.record(task)).not.toHaveProperty("suggestions");
    await expect(w.suggest(task)).rejects.toMatchObject({ status: 404 });
    // 켜져 있을 때 읽은 화면이 처분을 보내도 판정은 저장된다
    const after = await w.judge(
      task,
      { [q(1)]: "correct" },
      { [q(1)]: { attempt: 1 } },
    );
    expect(after).not.toHaveProperty("suggestions");
    expect(after.questions[0]).toMatchObject({
      verdict: "correct",
      by: "teacher",
    });
    expect(seen.length).toBeGreaterThan(5);
    expect(seen.join("\n")).not.toContain("english_reading_suggestion");
    expect(send).not.toHaveBeenCalled();
  });

  it("제안을 넣지 않은 서비스는 꺼진 것과 같다", async () => {
    const w = await world({ suggestion: undefined });
    const task = await w.solved();
    expect(await w.record(task)).not.toHaveProperty("suggestions");
    await expect(w.suggest(task)).rejects.toMatchObject({ status: 404 });
  });

  it("켰는데 표가 없으면 기록과 판정은 그대로 돌고, 청하면 503 이다", async () => {
    const w = await world({ suggestionTables: false });
    const task = await w.solved();
    expect(await w.record(task)).not.toHaveProperty("suggestions");
    const after = await w.judge(task, { [q(1)]: "correct" });
    expect(after.questions[0]).toMatchObject({ verdict: "correct" });
    await expect(w.suggest(task)).rejects.toThrow(ReadingUnavailableError);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("판정 제안 — 교사의 확정", () => {
  const decided = (w: Awaited<ReturnType<typeof world>>) =>
    w.rows(
      `SELECT question_id AS id, verdict, decided_verdict AS decided, decided_by AS by, decided_reason AS reason
       FROM english_reading_suggestion WHERE decided_at IS NOT NULL ORDER BY question_id`,
    );

  it("제안과 같으면 받아들임, 다르면 고침으로 남고, 점수에는 교사의 판정이 들어간다", async () => {
    const w = await world();
    const task = await w.solved();
    send.mockImplementation(async ({ request }) =>
      request.prompt.includes(ANSWERS[3]) ? reply(WRONG) : reply(),
    );
    await w.suggest(task);
    const after = await w.judge(
      task,
      {
        [q(1)]: "correct",
        [q(3)]: "wrong",
        [q(4)]: "wrong",
        [q(5)]: "correct",
      },
      {
        [q(1)]: { attempt: 1 },
        [q(3)]: { attempt: 1 },
        [q(4)]: { attempt: 1, reason: " wants 는 want 여야 합니다. " },
      },
    );
    expect(await decided(w)).toEqual([
      {
        id: q(1),
        verdict: "correct",
        decided: "correct",
        by: TEACHER,
        reason: null,
      },
      {
        id: q(3),
        verdict: "wrong",
        decided: "wrong",
        by: TEACHER,
        reason: null,
      },
      {
        id: q(4),
        verdict: "correct",
        decided: "wrong",
        by: TEACHER,
        reason: "wants 는 want 여야 합니다.",
      },
    ]);
    expect(after.attempts).toMatchObject([
      { score: 40, correct: 2, pending: 1 },
    ]);
    // 처분한 것과 판정한 것은 걷히고, 아직 가리지 않은 것만 남는다
    expect(Object.keys(after.suggestions!)).toEqual([q(2)]);
  });

  it("제안이 있는데 판정만 보낸 옛 요청도 받는다 — 제안은 처분 없이 걷힌다", async () => {
    const w = await world();
    const task = await w.solved();
    await w.suggest(task);
    const after = await w.judge(task, { [q(1)]: "wrong" });
    expect(after.questions[0]).toMatchObject({
      verdict: "wrong",
      by: "teacher",
    });
    expect(after.suggestions).not.toHaveProperty(q(1));
    expect(await decided(w)).toEqual([]);
  });

  it("교사가 본 제안이 아니면 409 이고 판정도 적히지 않는다", async () => {
    const w = await world();
    const task = await w.solved();
    settings = { ...settings!, capNanoUsd: 0 };
    await w.suggest(task);
    const before = await w.record(task);
    for (const suggestions of [
      // 다른 차수
      { [q(5)]: { attempt: 2 } },
      // 제안이 없는 문항
      { [q(5)]: { attempt: 1 }, [q(1)]: { attempt: 1 } },
    ])
      await expect(
        w.judge(task, { [q(5)]: "correct", [q(1)]: "wrong" }, suggestions),
      ).rejects.toMatchObject({ status: 409 });
    expect(await w.record(task)).toEqual(before);
    expect(await decided(w)).toEqual([]);
  });

  it("처분 칸은 판정한 문항만, 까닭은 200자까지 받는다", async () => {
    const w = await world();
    const task = await w.solved();
    await w.suggest(task);
    for (const suggestions of [
      { [q(2)]: { attempt: 1 } },
      { [q(1)]: { attempt: 1, reason: "가".repeat(201) } },
      { [q(1)]: { attempt: 0 } },
      { [q(1)]: { attempt: 1, verdict: "correct" } },
    ])
      await expect(
        w.judge(task, { [q(1)]: "correct" }, suggestions),
      ).rejects.toMatchObject({ status: 400 });
  });
});

describe("판정 제안 — 주소와 학생", () => {
  const post = (task: string, student: string) =>
    fetch(
      `/api/english/reading/tasks/${task}/students/${student}/suggestions`,
      {
        method: "POST",
      },
    );

  it("교사의 주소로 청하면 받은 수와 남은 수가 온다 — 꺼져 있으면 404", async () => {
    const w = await world();
    const task = await w.solved();
    const response = await post(task, KIM);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { added: 5, left: NONE_LEFT },
    });
    expect((await post(uuid(77), KIM)).status).toBe(404);
    settings = null;
    expect((await post(task, KIM)).status).toBe(404);
  });

  it("라우트의 시간 상한이 한 바퀴(280초)보다 길다 — 플랫폼 기본값이면 도는 중에 끊긴다", () => {
    expect(
      readFileSync("src/app/api/english/reading/[[...path]]/route.ts", "utf8"),
    ).toMatch(/^export const maxDuration = 300;$/m);
  });

  it("학생이 받는 응답 어디에도 제안이 없다 — 확정하기 전에도 뒤에도", async () => {
    const w = await world();
    const task = await w.solved();
    const session = { studentId: KIM };
    const seen = async () =>
      JSON.stringify([
        await w.service.studentView(session, task),
        await w.service.studentTasks(session),
      ]);
    const before = await seen();
    await w.suggest(task);
    expect(await seen()).toBe(before);
    const after = await w.judge(
      task,
      { [q(1)]: "wrong" },
      { [q(1)]: { attempt: 1, reason: "고친 까닭" } },
    );
    expect(after.suggestions).toHaveProperty(q(2));
    for (const secret of [
      NOTE,
      "sameMeaning",
      "matched",
      "suggest",
      "제안",
      "고친 까닭",
    ])
      expect(await seen()).not.toContain(secret);
  });
});
