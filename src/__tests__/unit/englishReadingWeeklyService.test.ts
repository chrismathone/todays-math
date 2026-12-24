// @vitest-environment node
/**
 * 지문 과제 — «주간 오답 다시 풀기»의 표 · 서비스 · 주소(보강 계획 단계 6). 마이그레이션 SQL 을 PGlite 에 그대로 적용해 돈다.
 * 설계: docs/planning/tracks/reports/english-reading-weekly-wrong-20261223.md
 *
 * 무엇이 어느 주에 드는지는 순수 함수의 시험(`englishReadingWeekly.test.ts`)이 본다. 여기는 읽는 범위 · 멱등 · 409 · 누출 · 주소다.
 * PGlite 는 연결이 하나라 진짜로 겹친 두 요청은 못 만든다. 겹침은 잠금 문장이 돌아온 직후에 다른 요청의 변경을 끼워 넣어 본다(`waiting`).
 */
import { readFileSync } from "node:fs";

import { beforeEach, describe, expect, it } from "vitest";

import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import {
  englishReadingWeeklyResultSchema,
  englishReadingWeeklyViewSchema,
  type EnglishReadingWeeklyView,
} from "@/contracts/englishReadingWeekly.contract";
import { englishReadingAnalysisSchema } from "@/contracts/englishReadingAnalysis.contract";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import type { ReadingSourceSet } from "@/lib/english/reading/freeze";
import { handleReadingHttp } from "@/lib/english/reading/http";
import {
  createReadingService,
  type ReadingTeacherAccess,
} from "@/lib/english/reading/service";
import {
  branchLatestResults,
  ReadingError,
  type ReadingDatabase,
  type ReadingSql,
} from "@/lib/english/reading/store";
import type { WeeklyWrongWeek } from "@/lib/english/reading/weekly/weeklyWrong";
import { studentGateFor } from "@/lib/studentRouteAccess";

import {
  attemptAt,
  READING_SECRETS,
  readingPglite,
  readingSourceSet,
  startAt,
  uuid,
} from "../helpers/englishReadingFixture";

const DRAFT =
  "prisma/migrations/20261224033200_english_reading_weekly/migration.sql";
const [TEACHER, OTHER_TEACHER] = [uuid(1), uuid(2)];
const BRANCH = uuid(5);
const [KIM, LEE] = [uuid(21), uuid(22)];
const NAMES: Record<string, string> = { [KIM]: "김하나", [LEE]: "이둘" };
const kim = { studentId: KIM };
const lee = { studentId: LEE };

/** 2026-12-23 수요일 낮(학원 시각) — 이번 주는 12-21(월), 가장 오래된 주는 11-30(월)이다 */
const NOW = "2026-12-23T12:00:00+09:00";
/** 과제를 제출한 때 — 다시 푸는 것(`NOW`)보다 앞이다 */
const TODAY_AT = "2026-12-23T11:00:00+09:00";
const [THIS_WEEK, LAST_WEEK] = ["2026-12-21", "2026-12-14"];
/** 주제(2번)와 영영풀이(3번)를 틀린 답 — 서술형은 판정 대기다 */
const TWO_WRONG = { s1q1: "4", s1q2: "1", s1q3: "find", s1q4: "They do." };

async function rejects(
  promise: Promise<unknown>,
  status: number,
  code: string,
) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ReadingError);
  expect(error).toMatchObject({ status, code });
  return error as ReadingError;
}

/** 과제 줄을 기다려 잠그는 문장 */
const isTaskLock = (sql: string) =>
  /FROM english_reading_task t\b/.test(sql) && /FOR SHARE/.test(sql);

async function world(options: { weeklyTable?: boolean } = {}) {
  const { pg, db } = await readingPglite({
    users: [TEACHER, OTHER_TEACHER],
    branches: [BRANCH],
    students: [KIM, LEE].map((id) => ({ id, branch: BRANCH })),
  });
  if (options.weeklyTable !== false) await pg.exec(readFileSync(DRAFT, "utf8"));

  const statements: string[] = [];
  let whileWaiting: ((tx: ReadingSql) => Promise<unknown>) | null = null;
  const watched: ReadingDatabase = {
    query: db.query,
    transaction: (run) =>
      db.transaction((tx) =>
        run({
          async query<T extends object>(
            sql: string,
            values?: readonly unknown[],
          ) {
            statements.push(sql);
            const rows = await tx.query<T>(sql, values);
            if (whileWaiting && isTaskLock(sql)) {
              const done = whileWaiting;
              whileWaiting = null;
              await done(tx);
            }
            return rows;
          },
        }),
      ),
  };

  let clock = new Date(NOW);
  let seq = 1000;
  const sets = new Map<string, ReadingSourceSet>(
    [1, 2, 3].map((n) => [readingSourceSet(n).id, readingSourceSet(n)]),
  );
  const service = createReadingService({
    db: watched,
    now: () => clock,
    newId: () => uuid(seq++),
  });
  /** 다른 교사도 김하나를 가르친다 — 이둘은 첫 교사만 본다 */
  const access = (id = TEACHER): ReadingTeacherAccess => ({
    viewer: { id, branchId: BRANCH },
    sets: async (ids) => ids.flatMap((setId) => sets.get(setId) ?? []),
    units: async () => [],
    setOptions: async () => [],
    classStudentIds: async () => null,
    students: async (ids) =>
      ids
        .filter((x) => (id === TEACHER ? [KIM, LEE] : [KIM]).includes(x))
        .map((x) => ({ id: x, name: NAMES[x]! })),
    branches: async () => [BRANCH],
    classes: async () => [],
  });

  async function give(
    options: {
      by?: string;
      set?: number;
      students?: string[];
      rules?: Partial<EnglishReadingRules>;
      endDate?: string | null;
    } = {},
  ) {
    const { task } = await service.createTask(access(options.by), {
      requestId: uuid(seq++),
      title: `과제 ${options.set ?? 1}`,
      setIds: [readingSourceSet(options.set ?? 1).id],
      studentIds: options.students ?? [KIM],
      startDate: "2026-11-01",
      endDate: options.endDate ?? null,
      rules: { ...ENGLISH_READING_DEFAULT_RULES, ...options.rules },
    });
    return task.id;
  }

  /** 한 차수를 풀어 제출한다 — 답은 문항 id 로 */
  async function solve(
    taskId: string,
    answers: Record<string, string>,
    session = kim,
  ) {
    let view = await service.start(
      session,
      taskId,
      startAt(await service.studentView(session, taskId)),
    );
    const here = () =>
      Object.fromEntries(
        view.sets
          .flatMap((set) => set.bundles)
          .find((bundle) => bundle.state === "open")!
          .questions.flatMap((q) =>
            answers[q.id] ? [[q.id, answers[q.id]!]] : [],
          ),
      );
    while (view.attempt!.step < view.attempt!.steps - 1)
      view = await service.save(session, taskId, {
        ...attemptAt(view),
        answers: here(),
        advance: true,
      });
    return service.submit(session, taskId, {
      ...attemptAt(view),
      answers: here(),
    });
  }

  return {
    pg,
    db,
    service,
    access,
    statements,
    give,
    solve,
    at(iso: string) {
      clock = new Date(iso);
    },
    waiting(run: (tx: ReadingSql) => Promise<unknown>) {
      whileWaiting = run;
    },
    /** 틀린 답 둘을 낸 과제 하나를 그때에 세운다 */
    async wrong(at = TODAY_AT, options: Parameters<typeof give>[0] = {}) {
      clock = new Date(at);
      const taskId = await give(options);
      await solve(taskId, TWO_WRONG);
      clock = new Date(NOW);
      return taskId;
    },
    /** 교사가 한 문항의 판정을 고친다 */
    async judge(taskId: string, verdicts: Record<string, string>) {
      const record = await service.studentRecord(access(), taskId, KIM);
      return service.judge(access(), taskId, KIM, {
        attempt: record.attempt,
        revision: record.revision,
        verdicts,
      });
    },
    /** 다시 푼 답을 보낸다 */
    answer: (
      answers: Record<string, string>,
      patch: Record<string, unknown> = {},
      session = kim,
    ) =>
      service.answerWeekly(session, {
        requestId: uuid(seq++),
        week: THIS_WEEK,
        answers,
        ...patch,
      }),
    async rows() {
      const { rows } = await pg.query<Record<string, unknown>>(
        `SELECT student_id, question_id, week_from::text AS week_from, answer, verdict, by
         FROM english_reading_review_answer ORDER BY answered_at, question_id`,
      );
      return rows;
    },
  };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  w = await world();
});

/** 주(월요일) → [문항, 다시 맞혔나] — 빈 주는 뺀다. 학생의 꼴과 교사의 꼴을 같이 읽는다 */
const byWeek = (weeks: EnglishReadingWeeklyView["weeks"] | WeeklyWrongWeek[]) =>
  Object.fromEntries(
    weeks
      .filter((week) => week.count > 0)
      .map((week) => [
        week.from,
        week.steps
          .flatMap((step): { id: string; solvedLater: boolean }[] =>
            "items" in step ? step.items : step.questions,
          )
          .map((item) => [item.id, item.solvedLater])
          .sort(),
      ]),
  );
const weeksOf = async (session = kim) =>
  byWeek((await w.service.weekly(session)).weeks);

const revoke = (taskId: string) =>
  w.service.revokeTarget(w.access(), taskId, KIM);
const cancel = (taskId: string) => w.service.cancelTask(w.access(), taskId);

describe("주간 오답 — 학생이 읽는 것", () => {
  it("제출한 오답이 그 주에 서고, 정답 · 해설 · 전에 낸 답은 없다", async () => {
    const task = await w.wrong();
    const view = await w.service.weekly(kim);
    expect(englishReadingWeeklyViewSchema.parse(view)).toEqual(view);
    expect(byWeek(view.weeks)).toEqual({
      [THIS_WEEK]: [
        [`${task}:s1q2`, false],
        [`${task}:s1q3`, false],
      ],
    });
    const text = JSON.stringify(view);
    for (const secret of [...READING_SECRETS, '"find"'])
      expect(text).not.toContain(secret);
  });

  it("남의 오답은 없다 — 같은 과제를 받은 다른 학생의 것도", async () => {
    const task = await w.give({ students: [KIM, LEE] });
    await w.solve(task, TWO_WRONG, lee);
    expect(await weeksOf(kim)).toEqual({});
    expect(Object.keys(await weeksOf(lee))).toEqual([THIS_WEEK]);
  });

  it("네 주의 첫 월요일 0시(학원 시각)에 낸 것부터 읽는다", async () => {
    const [before, first] = [
      await w.wrong("2026-11-29T23:59:59+09:00"),
      await w.wrong("2026-11-30T00:00:00+09:00", { set: 2 }),
    ];
    expect(before).not.toBe(first);
    expect(await weeksOf()).toEqual({
      "2026-11-30": [
        [`${first}:s1q2`, false],
        [`${first}:s1q3`, false],
      ],
    });
  });

  it("취소한 과제 · 대상에서 뺀 과제 · 정답을 열지 않은 과제의 오답은 없다", async () => {
    await cancel(await w.wrong());
    await revoke(await w.wrong(TODAY_AT, { set: 2 }));
    await w.wrong(TODAY_AT, {
      set: 3,
      rules: {
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
      },
    });
    expect(await weeksOf()).toEqual({});
  });
});

describe("주간 오답 — 다시 푼 답을 채점하고 쌓는다", () => {
  let task: string;
  const id = (question: string) => `${task}:${question}`;
  beforeEach(async () => {
    task = await w.wrong();
  });

  it("이번에 푼 문항의 채점 · 정답 · 해설 · 전에 낸 답만 돌려주고, 맞힌 문항은 «다시 맞힘»이 된다", async () => {
    const result = await w.answer({ [id("s1q2")]: " 2 " });
    expect(englishReadingWeeklyResultSchema.parse(result)).toEqual(result);
    expect(result.results).toEqual([
      {
        id: id("s1q2"),
        answer: "2",
        result: "correct",
        review: { answer: "2", explanation: "해설-주제-비밀" },
        previous: "1",
      },
    ]);
    expect(result.view.weeks[0]).toMatchObject({ count: 2, solvedLater: 1 });
    expect(result.view).toEqual(await w.service.weekly(kim));
    // 안 푼 문항의 정답 · 해설 · 전에 낸 답은 응답 어디에도 없다
    const text = JSON.stringify(result);
    for (const secret of [
      "해설-영영풀이",
      "해설-어법",
      "discovered / discover",
      '"find"',
      '"evidence"',
      '"accepted"',
      '"grading"',
      '"by"',
    ])
      expect(text).not.toContain(secret);
    expect(await w.rows()).toEqual([
      {
        student_id: KIM,
        question_id: "s1q2",
        week_from: THIS_WEEK,
        answer: "2",
        verdict: "correct",
        by: "machine",
      },
    ]);
  });

  it("틀린 답과 빈 답은 오답으로 쌓이고 다시 풀 문항으로 남는다 — 안 쓴 앞 답은 null", async () => {
    const blank = await w.give({ set: 2 });
    await w.solve(blank, { s1q1: "4", s1q3: "discover", s1q4: "They do." });
    const { results, view } = await w.answer({
      [id("s1q3")]: "finds",
      [`${blank}:s1q2`]: "  ",
    });
    expect(
      results.map((entry) => [entry.result, entry.answer, entry.previous]),
    ).toEqual([
      ["wrong", "finds", "find"],
      ["wrong", "", null],
    ]);
    expect(view.weeks[0]).toMatchObject({ count: 3, solvedLater: 0 });
  });

  it("복습에서 또 틀려도 틀린 주에 그대로 있다 — 과제에서 또 틀리면 그 주로 옮기고 «다시 맞힘»이 풀린다", async () => {
    const last = await w.wrong("2026-12-16T12:00:00+09:00", { set: 2 });
    const item = `${last}:s1q2`;
    await w.answer({ [item]: "5" }, { week: LAST_WEEK });
    expect((await weeksOf())[LAST_WEEK]).toContainEqual([item, false]);
    await w.answer({ [item]: "2" }, { week: LAST_WEEK });
    expect((await weeksOf())[LAST_WEEK]).toContainEqual([item, true]);

    w.at("2026-12-23T13:00:00+09:00");
    await w.service.review(kim, last, { attempt: 1 });
    await w.solve(last, { s1q2: "3", s1q3: "discover" });
    const weeks = await weeksOf();
    expect(weeks[THIS_WEEK]).toContainEqual([item, false]);
    expect(weeks[LAST_WEEK]).toEqual([[`${last}:s1q3`, true]]);
  });

  it("그 주 묶음에 지금 없는 문항이 하나라도 섞이면 409 이고 아무것도 적지 않는다", async () => {
    const last = await w.wrong("2026-12-16T12:00:00+09:00", { set: 2 });
    const cancelled = await w.wrong(TODAY_AT, { set: 3 });
    await cancel(cancelled);
    const good = { [id("s1q2")]: "2" };
    const strangers = {
      "다른 주의 문항": `${last}:s1q2`,
      "맞힌 문항": id("s1q1"),
      "판정 대기인 문항": id("s1q4"),
      "취소한 과제의 문항": `${cancelled}:s1q2`,
      "없는 과제": `${uuid(777)}:s1q2`,
      "번호 꼴이 아닌 과제": `${"-".repeat(36)}:s1q2`,
    };
    for (const [name, stranger] of Object.entries(strangers)) {
      await rejects(w.answer({ ...good, [stranger]: "2" }), 409, "CONFLICT");
      expect(await w.rows(), name).toEqual([]);
    }
    // 남의 묶음에 있는 문항도 — 이둘은 이 과제를 받지 않았다
    await rejects(w.answer(good, {}, lee), 409, "CONFLICT");
    // 네 주 밖의 주 · 월요일이 아닌 날 · 다른 주
    for (const week of ["2026-11-23", "2026-12-22", "2026-12-28", LAST_WEEK])
      await rejects(w.answer(good, { week }), 409, "CONFLICT");
    expect(await w.rows()).toEqual([]);
  });

  it("교사가 판정을 고쳐 묶음에서 빠졌거나, 다음 차수를 푸는 중이면 409 다", async () => {
    await w.judge(task, { s1q2: "correct" });
    await rejects(w.answer({ [id("s1q2")]: "2" }), 409, "CONFLICT");
    await w.service.review(kim, task, { attempt: 1 });
    await w.service.start(kim, task, { attempt: 2 });
    await rejects(w.answer({ [id("s1q3")]: "discover" }), 409, "CONFLICT");
    expect(await w.rows()).toEqual([]);
  });

  it("꼴이 틀린 요청 · 보기 번호가 아닌 답은 400 이고 아무것도 적지 않는다", async () => {
    const good = { [id("s1q2")]: "2" };
    for (const [answers, patch] of [
      [{}, {}],
      [good, { requestId: "x" }],
      [good, { week: "12-21" }],
      [good, { extra: 1 }],
      [{ s1q2: "2" }, {}],
      [{ [id("s1q2")]: "6" }, {}],
      [{ ...good, [id("s1q2")]: "둘" }, {}],
    ] as const)
      await rejects(w.answer(answers, patch), 400, "VALIDATION_ERROR");
    expect(await w.rows()).toEqual([]);
  });

  it("DB 가 못 받는 글자가 섞인 답도 500 이 아니라 채점된다", async () => {
    const { results } = await w.answer({ [id("s1q3")]: "dis\u0000cover" });
    expect(results[0]).toMatchObject({ answer: "discover", result: "correct" });
  });
});

describe("주간 오답 — 같은 요청을 다시 보내면", () => {
  const requestId = uuid(900);
  let task: string;
  let body: { requestId: string; week: string; answers: object };
  beforeEach(async () => {
    task = await w.wrong();
    body = {
      requestId,
      week: THIS_WEEK,
      answers: { [`${task}:s1q3`]: "finds", [`${task}:s1q2`]: "2" },
    };
  });
  const send = (patch: object = {}, session = kim) =>
    w.service.answerWeekly(session, { ...body, ...patch });

  it("다시 적지 않고 처음 채점을 돌려준다 — 거의 같이 온 둘도", async () => {
    const [first, twin] = await Promise.all([send(), send()]);
    expect(first.results.map((entry) => entry.result)).toEqual([
      "wrong",
      "correct",
    ]);
    expect(twin).toEqual(first);
    w.at("2026-12-23T12:10:00+09:00");
    expect(await send()).toEqual(first);
    expect(await w.rows()).toHaveLength(2);
  });

  it("그사이 교사가 판정을 고쳐 묶음에서 빠졌거나 그 주가 네 주 밖으로 나갔어도 처음 채점이다", async () => {
    const { results } = await send();
    await w.judge(task, { s1q3: "correct" });
    const again = await send();
    // 앞 답은 이제 틀린 답이 아니다 — 채점과 정답 · 해설은 그대로다
    expect(again.results).toEqual([
      { ...results[0], previous: null },
      results[1],
    ]);
    expect(again.view.weeks[0]).toMatchObject({ count: 1, solvedLater: 1 });
    w.at("2027-01-18T00:00:00+09:00");
    expect((await send()).results).toEqual(again.results);
    expect(await w.rows()).toHaveLength(2);
  });

  it("네 주가 지나 다시 보내도 같이 오는 묶음은 그때 읽는 것과 같다 — 옛 과제의 기록이 섞이지 않는다", async () => {
    // 같은 문항을 낸 두 과제: 앞의 것은 네 주 밖으로 나가고, 뒤의 것은 그 뒤에야 정답을 연다
    const old = await w.wrong("2026-12-27T12:00:00+09:00");
    const recent = await w.wrong("2026-12-28T12:00:00+09:00", {
      rules: {
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
      },
    });
    const late = { week: THIS_WEEK, answers: { [`${old}:s1q2`]: "2" } };
    w.at("2026-12-29T12:00:00+09:00");
    await send(late);
    w.at("2027-01-18T00:00:00+09:00");
    await w.service.releaseAnswers(w.access(), recent);
    const { view } = await send(late);
    expect(view).toEqual(await w.service.weekly(kim));
    expect(view.weeks.some((week) => week.count > 0)).toBe(true);
  });

  it.each([
    ["취소됐으면", () => cancel(task)],
    ["대상에서 빠졌으면", () => revoke(task)],
    [
      "다음 차수를 푸는 중이면",
      async () => {
        await w.service.review(kim, task, { attempt: 1 });
        await w.service.start(kim, task, { attempt: 2 });
      },
    ],
  ])("그사이 과제가 %s 정답을 다시 내주지 않는다", async (_, change) => {
    await send();
    await change();
    await rejects(send(), 409, "CONFLICT");
    expect(await w.rows()).toHaveLength(2);
  });

  it("같은 열쇠 · 다른 내용이면 409 — 답 · 문항 수 · 주가 하나라도 다르면", async () => {
    await send();
    const [q3, q2] = Object.keys(body.answers) as [string, string];
    for (const patch of [
      { answers: { [q3]: "finds", [q2]: "3" } },
      { answers: { [q2]: "2" } },
      { answers: { ...body.answers, [`${task}:s1q1`]: "4" } },
      { week: LAST_WEEK },
    ])
      await rejects(send(patch), 409, "IDEMPOTENCY_CONFLICT");
    expect(await w.rows()).toHaveLength(2);
  });

  it("열쇠와 다시 푼 답은 학생마다 따로다 — 같은 과제를 받은 둘이 같은 열쇠를 써도 저마다 채점되고 쌓인다", async () => {
    const shared = await w.give({ set: 2, students: [KIM, LEE] });
    w.at(TODAY_AT);
    await w.solve(shared, TWO_WRONG);
    await w.solve(shared, TWO_WRONG, lee);
    w.at(NOW);
    const answers = { [`${shared}:s1q2`]: "2" };
    await send({ answers });
    // 김하나가 맞힌 것은 이둘의 «다시 맞힘»이 아니다
    expect((await weeksOf(lee))[THIS_WEEK]).toContainEqual([
      `${shared}:s1q2`,
      false,
    ]);
    const { results } = await send({ answers }, lee);
    expect(results[0]).toMatchObject({ result: "correct", previous: "1" });
    expect((await w.rows()).map((row) => row.student_id).sort()).toEqual([
      KIM,
      LEE,
    ]);
    expect((await weeksOf(lee))[THIS_WEEK]).toContainEqual([
      `${shared}:s1q2`,
      true,
    ]);
  });
});

describe("주간 오답 — 잠금", () => {
  it("학생의 앞 요청 → 과제 줄을 잡은 뒤에 읽고, 기다리는 동안 취소 · 대상에서 빠졌으면 적지 않는다", async () => {
    const task = await w.wrong();
    const answers = { [`${task}:s1q2`]: "2" };
    for (const change of [
      "UPDATE english_reading_task SET cancelled_at = now() WHERE id = $1::uuid",
      "UPDATE english_reading_target SET revoked_at = now() WHERE task_id = $1::uuid",
    ]) {
      w.waiting((tx) => tx.query(change, [task]));
      await rejects(w.answer(answers), 409, "CONFLICT");
      expect(await w.rows()).toEqual([]);
    }
    w.statements.length = 0;
    await w.answer(answers);
    expect(w.statements[0]).toContain("pg_advisory_xact_lock");
    expect(isTaskLock(w.statements[1]!)).toBe(true);
    expect(w.statements.at(-1)).toContain(
      "INSERT INTO english_reading_review_answer",
    );
  });
});

describe("주간 오답 — 과제의 수는 바뀌지 않는다", () => {
  it("다시 푼 답(판정 대기 포함)은 과제 목록 · 학생 기록 · 에이와 결과에 들지 않는다", async () => {
    const task = await w.wrong();
    await w.judge(task, { s1q4: "wrong" });
    const counts = async () => ({
      list: await w.service.listTasks(w.access()),
      record: await w.service.studentRecord(w.access(), task, KIM),
      mine: await w.service.studentTasks(kim),
      view: (await w.service.studentView(kim, task)).attempt,
      eywa: await branchLatestResults(w.db, {
        branchId: BRANCH,
        from: "2026-12-01T00:00:00.000Z",
        before: "2027-01-01T00:00:00.000Z",
      }),
    });
    const before = await counts();
    expect(before.list[0]).toMatchObject({ pending: 0, submitted: 1 });
    expect(before.eywa).toHaveLength(1);
    const { results, view } = await w.answer({
      [`${task}:s1q4`]: "They want to help the frog.",
      [`${task}:s1q2`]: "2",
    });
    expect(results.map((entry) => entry.result)).toEqual([
      "pending",
      "correct",
    ]);
    // 판정 대기는 «다시 맞힘»이 아니다
    expect(view.weeks[0]).toMatchObject({ count: 3, solvedLater: 1 });
    expect(await counts()).toEqual(before);
  });
});

describe("주간 오답 — 교사가 읽는 것", () => {
  it("제 과제의 오답만 정답 · 틀린 답과 함께 — 다시 푼 답도 제 과제의 것만 반영된다", async () => {
    const mine = await w.wrong();
    const others = await w.wrong(TODAY_AT, { by: OTHER_TEACHER, set: 2 });
    await w.answer({ [`${mine}:s1q2`]: "2", [`${others}:s1q3`]: "discover" });

    const record = await w.service.studentWeekly(w.access(), KIM);
    expect(record).toMatchObject({ studentId: KIM, name: "김하나" });
    expect(Object.keys(record).sort()).toEqual(["name", "studentId", "weeks"]);
    expect(record.weeks).toHaveLength(4);
    expect(byWeek(record.weeks)).toEqual({
      [THIS_WEEK]: [
        [`${mine}:s1q2`, true],
        [`${mine}:s1q3`, false],
      ],
    });
    const [item] = record.weeks[0]!.steps[0]!.items;
    expect(item).toMatchObject({
      answer: "1",
      question: { key: { kind: "choice", choice: 2 } },
    });
    const other = await w.service.studentWeekly(w.access(OTHER_TEACHER), KIM);
    expect(byWeek(other.weeks)).toEqual({
      [THIS_WEEK]: [
        [`${others}:s1q2`, false],
        [`${others}:s1q3`, true],
      ],
    });
  });

  it("볼 수 없는 학생은 404 다 — 그 학생이 제 과제를 받은 적이 있어도", async () => {
    const task = await w.give({ students: [LEE] });
    await w.solve(task, TWO_WRONG, lee);
    expect(
      (await w.service.studentWeekly(w.access(), LEE)).weeks[0]!.count,
    ).toBe(2);
    const narrowed = { ...w.access(), students: async () => [] };
    await rejects(w.service.studentWeekly(narrowed, LEE), 404, "NOT_FOUND");
    await rejects(
      w.service.studentWeekly(w.access(OTHER_TEACHER), LEE),
      404,
      "NOT_FOUND",
    );
    await rejects(
      w.service.studentWeekly(w.access(), uuid(777)),
      404,
      "NOT_FOUND",
    );
  });
});

describe("주간 오답 — 표를 적용하기 전", () => {
  it("주간 오답만 503 이고 과제 풀이 · 교사 화면은 그대로 돈다", async () => {
    w = await world({ weeklyTable: false });
    const task = await w.wrong();
    await w.service.review(kim, task, { attempt: 1 });
    await w.judge(task, { s1q4: "correct" });
    expect(await w.service.listTasks(w.access())).toHaveLength(1);
    expect(await w.service.studentTasks(kim)).toHaveLength(1);
    await w.service.task(w.access(), task);
    await rejects(w.service.weekly(kim), 503, "UNAVAILABLE");
    await rejects(w.answer({ [`${task}:s1q2`]: "2" }), 503, "UNAVAILABLE");
    await rejects(w.service.studentWeekly(w.access(), KIM), 503, "UNAVAILABLE");
    // 과제가 없는 학생도 빈 묶음이 아니라 503 — 적용하지 않은 배포를 첫 학생에게서 안다
    await rejects(w.service.weekly(lee), 503, "UNAVAILABLE");
  });

  it("초안은 두 번 적용해도 되고, 표는 꼴이 어긋난 줄과 받지 않은 과제의 줄을 거절한다", async () => {
    const task = await w.wrong();
    await w.answer({ [`${task}:s1q2`]: "2" });
    await w.pg.exec(readFileSync(DRAFT, "utf8"));
    expect(await w.rows()).toHaveLength(1);
    const { rows } = await w.pg.query(
      "SELECT relrowsecurity AS rls FROM pg_class WHERE relname = 'english_reading_review_answer'",
    );
    expect(rows).toEqual([{ rls: true }]);
    const insert = (patch: Record<string, string> = {}) => {
      const row = {
        student: KIM,
        question: "s1q3",
        week: THIS_WEEK,
        answer: "x",
        verdict: "wrong",
        ...patch,
      };
      return w.pg.exec(
        `INSERT INTO english_reading_review_answer
           (student_id, request_id, task_id, question_id, week_from, answer, verdict, by, answered_at)
         VALUES ('${row.student}', '${uuid(950)}', '${task}', '${row.question}', '${row.week}', '${row.answer}',
           '${row.verdict}', 'machine', now())`,
      );
    };
    const broken: Record<string, string>[] = [
      { student: LEE },
      { question: " " },
      { week: "2026-12-22" },
      { answer: "", verdict: "correct" },
      { answer: "가".repeat(3_001) },
      { verdict: "" },
    ];
    for (const patch of broken)
      await expect(insert(patch), JSON.stringify(patch)).rejects.toThrow();
    await insert();
    // 같은 학생 · 열쇠 · 과제 · 문항은 한 줄뿐이다
    await expect(insert()).rejects.toThrow();
  });
});

describe("주간 오답 — 주소와 관문", () => {
  const call = (
    who: "teacher" | "student",
    method: string,
    route: string,
    body?: unknown,
  ) =>
    handleReadingHttp(
      new Request(`https://app.test/${route}`, {
        method,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      route.split("/"),
      who === "teacher"
        ? { kind: "teacher", userId: TEACHER }
        : {
            kind: "student",
            session: {
              studentId: KIM,
              accountId: uuid(900),
              name: "김하나",
              mustChangePassword: false,
            },
          },
      {
        service: w.service,
        enabled: () => true,
        sameOrigin: () => true,
        teacher: async () => w.access(),
        student: async ({ studentId }) => ({ studentId }),
        // 다시 푼 답은 과제의 결과가 아니다 — 에이와에 «가져가라»고 알리면 안 된다
        graded: () => {
          throw new Error("신호를 보내면 안 됩니다.");
        },
        cancelled: () => {
          throw new Error("신호를 보내면 안 됩니다.");
        },
        switched: async () => {},
      },
    );

  it("학생 관문은 두 주소를, 교사 관문은 한 주소를 연다 — 서로의 주소는 닫혀 있다", () => {
    const student = "/api/english/learn/reading/weekly";
    const teacher = `/api/english/reading/students/${KIM}/weekly`;
    const gate = (method: string, url: string) =>
      studentGateFor(false, method, url).kind;
    expect(gate("GET", student)).toBe("allow");
    expect(gate("POST", `${student}/answers`)).toBe("allow");
    expect(gate("POST", student)).toBe("forbidden");
    expect(gate("GET", `${student}/answers`)).toBe("forbidden");
    expect(gate("GET", teacher)).toBe("forbidden");
    expect(englishRouteAllowed(["english-library"], "GET", teacher)).toBe(true);
    expect(englishRouteAllowed(["english-school"], "GET", teacher)).toBe(false);
    expect(englishRouteAllowed(["english-library"], "POST", teacher)).toBe(
      false,
    );
  });

  it("읽기 · 다시 풀기 · 교사 보기가 주소로 이어진다", async () => {
    const task = await w.wrong();
    const read = async (response: Response) => {
      expect(response.status).toBe(200);
      return ((await response.json()) as { data: Record<string, unknown> })
        .data;
    };
    englishReadingWeeklyViewSchema.parse(
      await read(await call("student", "GET", "weekly")),
    );
    const body = {
      requestId: uuid(901),
      week: THIS_WEEK,
      answers: { [`${task}:s1q2`]: "2" },
    };
    englishReadingWeeklyResultSchema.parse(
      await read(await call("student", "POST", "weekly/answers", body)),
    );
    const conflict = await call("student", "POST", "weekly/answers", {
      ...body,
      answers: { [`${task}:s1q2`]: "3" },
    });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({
      error: { code: "IDEMPOTENCY_CONFLICT" },
    });
    const record = await read(
      await call("teacher", "GET", `students/${KIM}/weekly`),
    );
    expect(record).toMatchObject({
      studentId: KIM,
      name: "김하나",
      weeks: [{ count: 2, solvedLater: 1 }, {}, {}, {}],
    });
    expect(
      (await call("teacher", "GET", `students/${uuid(777)}/weekly`)).status,
    ).toBe(404);
    expect(
      (await call("student", "GET", `students/${KIM}/weekly`)).status,
    ).toBe(404);
  });

  it("답 서른 개를 가득 채운 요청도 본문 상한에 걸리지 않는다", async () => {
    const answers = Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [
        `${uuid(777)}:s1q${i + 1}`,
        "가".repeat(3_000),
      ]),
    );
    const response = await call("student", "POST", "weekly/answers", {
      requestId: uuid(902),
      week: THIS_WEEK,
      answers,
    });
    // 상한(413)이 아니라 «지금 묶음에 없는 문항»(409)으로 떨어져야 한다
    expect(response.status).toBe(409);
  });
});

// 학생 «내 학습»의 지문 풀이 쪽(원장님 2026-12-24) — 세는 규칙은 `englishReadingAnalysis.test.ts`, 여기는 읽는 범위와 누출이다
describe("내 학습 — 지문 풀이", () => {
  it("제출한 과제를 유형마다 센다 — 다시 푼 차수는 점수에만 들고, 정답 · 해설은 없다", async () => {
    const task = await w.wrong();
    await w.service.review(kim, task, { attempt: 1 });
    await w.solve(task, { s1q2: "2", s1q3: "discover" });
    const view = await w.service.studentAnalysis(kim);
    expect(englishReadingAnalysisSchema.parse(view)).toEqual(view);
    expect(view).toMatchObject({ tasks: 1, done: 3, firstTry: 1, pending: 1 });
    expect(view.best).toBeGreaterThan(25);
    expect(view.groups[0]!.rows.map((row) => [row.label, row.rate])).toEqual([
      ["어법", 100],
      ["영영풀이", 0],
      ["주제", 0],
    ]);
    const text = JSON.stringify(view);
    for (const secret of [...READING_SECRETS, "s1q"])
      expect(text).not.toContain(secret);
  });

  it("푸는 중인 과제 · 취소한 과제 · 대상에서 뺀 과제 · 남의 과제는 세지 않는다", async () => {
    const none = { tasks: 0, best: null, done: 0, groups: [] };
    const task = await w.give({ students: [KIM, LEE] });
    await w.service.start(kim, task, { attempt: 1 });
    await w.solve(task, TWO_WRONG, lee);
    expect(await w.service.studentAnalysis(kim)).toMatchObject(none);
    expect(await w.service.studentAnalysis(lee)).toMatchObject({ tasks: 1 });

    const cancelled = await w.wrong(TODAY_AT, { set: 2 });
    const revoked = await w.wrong(TODAY_AT, { set: 3 });
    expect(await w.service.studentAnalysis(kim)).toMatchObject({ tasks: 2 });
    await cancel(cancelled);
    await revoke(revoked);
    expect(await w.service.studentAnalysis(kim)).toMatchObject(none);
  });
});
