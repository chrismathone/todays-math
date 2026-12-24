// @vitest-environment node
/**
 * 지문 과제 — 독립 검토가 짚은 흠을 잠근다(2026-12-23). 앞서는 전부 뚫리던 길이다.
 *
 *  ① 정답을 열기 전에 문항별 정오가 나가던 것 · 정오를 드러내는 «틀린 문항만 다시»
 *  ② 판 번호만 보고 다른 차수에 판정 · 저장 · 제출이 적히던 것
 *  ③ 이어받은 차수에 판정 대기가 영영 남던 것
 *  ④ 과제의 지점이 만든 사람의 지점이던 것
 *  ⑤ 같은 지문의 세트 둘 — 앞 세트의 지문이 뒤 세트의 답을 보여 주던 것
 *  ⑥ 기간 367일이 SQL CHECK 에서 500 이던 것
 *  ⑦ 취소 · 판정이 끝나기를 기다린 뒤 옛 값으로 적던 것
 *
 * 두 번째 검산이 짚은 것(같은 날):
 *  ⑧ 정답을 열기 전 제출에 안 열어 본 묶음의 발문 · 원 지문까지 실리던 것
 *  ⑨ 늦게 도착한 «해설 봄» · «시작»이 다음 차수에 적히던 것
 *  ⑩ 다시 보낸 «더 열기»가 두 번 더해지고, 뜻이 없는 과제에도 «정답 열기»가 찍히던 것
 *  ⑪ 지점을 읽은 뒤 옮겨 간 학생 · 반이 앞 지점의 과제에 붙던 것 · 재요청이 지금 범위를 안 보던 것
 *  ⑫ 한 문장만 고친 같은 원문의 세트가 지나가던 것
 *  ⑬ 받는 기간이 지난 것을 저장이 거절된 뒤에야 알던 것
 *
 * 세 번째 검산이 짚은 것(같은 날) — ⑩ 에 상한을 넘는 «더 열기», 그리고
 *  ⑭ 권한과 지점을 트랜잭션 밖에서 따로 읽어, 명단이 통째로 옮겨 가면 옛 지점의 관리자가 새 지점 학생에게 과제를 내던 것
 */
import { readFileSync } from "node:fs";

import { beforeEach, describe, expect, it } from "vitest";

import { createLocalReadingTaskSource } from "@/app/dev/english-reading-teacher/localSource";
import {
  ENGLISH_READING_DEFAULT_RULES,
  ENGLISH_READING_EXTRA_ATTEMPTS_MAX,
  ENGLISH_READING_GRANT_MAX,
  ENGLISH_READING_PERIOD_DAYS_MAX,
  englishReadingRulesSchema,
  englishReadingTaskCreateSchema,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import type { EnglishReadingStudentView } from "@/contracts/englishReadingStudent.contract";
import type { ReadingSourceSet } from "@/lib/english/reading/freeze";
import {
  createReadingService,
  type ReadingTeacherAccess,
} from "@/lib/english/reading/service";
import {
  ReadingError,
  type ReadingDatabase,
  type ReadingSql,
} from "@/lib/english/reading/store";

import {
  attemptAt,
  READING_TABLES_DRAFT,
  readingPglite,
  readingSourceSet,
  startAt,
  uuid,
} from "../helpers/englishReadingFixture";

const TEACHER = uuid(1);
const [BRANCH, OTHER_BRANCH] = [uuid(5), uuid(6)];
const [CLASS, OTHER_CLASS, LOOSE_CLASS] = [uuid(10), uuid(11), uuid(12)];
const [KIM, LEE, FAR, LOOSE] = [uuid(21), uuid(22), uuid(23), uuid(24)];
const CLASSES: Record<string, { branch: string | null; students: string[] }> = {
  [CLASS]: { branch: BRANCH, students: [KIM, LEE] },
  [OTHER_CLASS]: { branch: OTHER_BRANCH, students: [FAR] },
  [LOOSE_CLASS]: { branch: null, students: [LOOSE] },
};
const BRANCH_OF: Record<string, string | null> = {
  [KIM]: BRANCH,
  [LEE]: BRANCH,
  [FAR]: OTHER_BRANCH,
  [LOOSE]: null,
};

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

/** 과제 행을 기다려 잠그는 문장(학생의 쓰기) */
const isTaskLock = (sql: string) =>
  /FROM english_reading_task t\b/.test(sql) && /FOR SHARE/.test(sql);

async function world() {
  const { pg, db } = await readingPglite({
    users: [TEACHER],
    branches: [BRANCH, OTHER_BRANCH],
    classes: Object.entries(CLASSES).map(([id, { branch }]) => ({
      id,
      branch,
    })),
    students: Object.entries(CLASSES).flatMap(([cls, { students }]) =>
      students.map((id) => ({ id, branch: BRANCH_OF[id]!, cls })),
    ),
  });
  /** 트랜잭션 안에서 부른 문장 */
  const statements: string[] = [];
  /** 과제 행의 잠금을 얻은 바로 뒤에 한 번 — «기다리는 동안 다른 요청이 끝났다»의 흉내 */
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
  let clock = new Date("2026-12-23T01:00:00.000Z");
  let seq = 1000;
  const sets = new Map<string, ReadingSourceSet>();
  const service = createReadingService({
    db: watched,
    now: () => clock,
    newId: () => uuid(seq++),
  });
  const access = (
    viewer: ReadingTeacherAccess["viewer"] = { id: TEACHER, branchId: BRANCH },
  ): ReadingTeacherAccess => ({
    viewer,
    sets: async (ids) => ids.flatMap((id) => sets.get(id) ?? []),
    units: async () => [],
    setOptions: async () => [],
    classStudentIds: async (id) => CLASSES[id]?.students ?? null,
    students: async (ids) => ids.map((id) => ({ id, name: "학생" })),
    branches: async ({ classIds, studentIds }) => [
      ...classIds.map((id) => CLASSES[id]!.branch),
      ...studentIds.map((id) => BRANCH_OF[id]!),
    ],
    classes: async () => [],
  });
  const put = (set: ReadingSourceSet) => {
    sets.set(set.id, set);
    return set.id;
  };
  put(readingSourceSet(1));
  const rules = (patch: Partial<EnglishReadingRules>) => ({
    ...ENGLISH_READING_DEFAULT_RULES,
    ...patch,
  });
  return {
    pg,
    service,
    access,
    put,
    rules,
    statements,
    at(iso: string) {
      clock = new Date(iso);
    },
    waiting(run: (tx: ReadingSql) => Promise<unknown>) {
      whileWaiting = run;
    },
    create: (patch: Record<string, unknown> = {}, viewer = access()) =>
      service.createTask(viewer, {
        requestId: uuid(seq++),
        title: "개구리 과제",
        setIds: [readingSourceSet(1).id],
        classIds: [CLASS],
        startDate: "2026-12-23",
        endDate: "2026-12-30",
        ...patch,
      }),
  };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  w = await world();
});

const kim = { studentId: KIM };
/** 화면처럼 — 보고 있는 차수에서 «시작»(다음 차수 · 푸는 중이면 그 차수) · «해설 보기»를 누른다 */
const start = async (session: { studentId: string }, taskId: string) =>
  w.service.start(
    session,
    taskId,
    startAt(await w.service.studentView(session, taskId)),
  );
const review = async (session: { studentId: string }, taskId: string) =>
  w.service.review(session, taskId, {
    attempt: (await w.service.studentView(session, taskId)).attempt!.ordinal,
  });
const questionsOf = (view: EnglishReadingStudentView) =>
  view.sets.flatMap((set) => set.bundles.flatMap((bundle) => bundle.questions));

/** 남은 묶음을 차례로 넘기고 제출한다 — 답은 문항 id 로 */
async function finish(
  view: EnglishReadingStudentView,
  taskId: string,
  answers: Record<string, string>,
) {
  const here = (now: EnglishReadingStudentView) => {
    const open = now.sets
      .flatMap((set) => set.bundles)
      .find((bundle) => bundle.state === "open")!;
    return Object.fromEntries(
      open.questions.flatMap((q) =>
        answers[q.id] ? [[q.id, answers[q.id]!]] : [],
      ),
    );
  };
  let now = view;
  while (now.attempt!.step < now.attempt!.steps - 1)
    now = await w.service.save(kim, taskId, {
      ...attemptAt(now),
      answers: here(now),
      advance: true,
    });
  return w.service.submit(kim, taskId, {
    ...attemptAt(now),
    answers: here(now),
  });
}
const solve = async (taskId: string, answers: Record<string, string>) =>
  finish(await start(kim, taskId), taskId, answers);

/** 어법 정답 · 주제 오답 · 영영풀이 정답 · 서술형 판정 대기 → 50점 */
const HALF = { s1q1: "4", s1q2: "1", s1q3: "discover", s1q4: "They do." };

describe("① 정답을 열기 전에는 문항별 정오가 없다", () => {
  const LATER = { retryWrongOnly: false, reviewBeforeRetry: false } as const;

  it("선생님이 여는 과제 — 점수 · 맞은 수 · 기록만 가고, 열면 정오가 선다", async () => {
    const { task } = await w.create({
      rules: w.rules({ ...LATER, release: "manual" }),
    });
    const done = await solve(task.id, HALF);
    expect(questionsOf(done).map((q) => q.result)).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect(done.attempt).toMatchObject({
      status: "submitted",
      released: false,
      score: 50,
      correct: 2,
      total: 4,
      provisional: true,
    });
    expect(done.history).toEqual([
      { ordinal: 1, score: 50, provisional: true },
    ]);
    // 정오의 낱말이 응답 어디에도 없다
    expect(JSON.stringify(done)).not.toMatch(/"(correct|wrong|pending)"[,}\]]/);

    await w.service.releaseAnswers(w.access(), task.id);
    const opened = await w.service.studentView(kim, task.id);
    expect(opened.attempt!.released).toBe(true);
    expect(questionsOf(opened).map((q) => q.result)).toEqual([
      "correct",
      "wrong",
      "correct",
      "pending",
    ]);
  });

  it("마감 뒤에 여는 과제 — 마감 날까지는 가려지고 다음 날 선다", async () => {
    const { task } = await w.create({
      rules: w.rules({ ...LATER, release: "afterDue" }),
    });
    await solve(task.id, HALF);
    w.at("2026-12-30T01:00:00.000Z");
    const due = await w.service.studentView(kim, task.id);
    expect(questionsOf(due).every((q) => q.result === null)).toBe(true);
    expect(due.attempt!.released).toBe(false);
    w.at("2026-12-31T01:00:00.000Z");
    const after = await w.service.studentView(kim, task.id);
    expect(questionsOf(after).every((q) => q.result !== null)).toBe(true);
    expect(after.attempt!.released).toBe(true);
  });

  it("푸는 중인 차수는 어느 공개에서든 열린 것이 아니다", async () => {
    const { task } = await w.create();
    const started = await start(kim, task.id);
    expect(started.attempt!.released).toBe(false);
    const done = await finish(started, task.id, HALF);
    expect(done.attempt!.released).toBe(true);
  });

  it("«틀린 문항만 다시»는 제출 직후 공개에서만 — 다시 낼 문항이 곧 정오다", async () => {
    for (const release of ["afterDue", "manual"] as const) {
      const result = englishReadingRulesSchema.safeParse(
        w.rules({ release, reviewBeforeRetry: false }),
      );
      expect(result.error?.issues, release).toEqual([
        expect.objectContaining({
          path: ["retryWrongOnly"],
          message:
            "틀린 문항만 다시 내면 어느 문항이 틀렸는지 드러납니다. 정답을 제출 직후에 열 때만 쓸 수 있습니다.",
        }),
      ]);
      expect(
        englishReadingRulesSchema.safeParse(w.rules({ ...LATER, release }))
          .success,
      ).toBe(true);
    }
    expect(
      englishReadingRulesSchema.safeParse(ENGLISH_READING_DEFAULT_RULES)
        .success,
    ).toBe(true);
  });
});

describe("② 판정 · 저장 · 제출은 어느 차수인지를 같이 본다", () => {
  it("1차를 보고 고른 판정은 판 번호가 같은 2차에 적히지 않는다", async () => {
    const { task } = await w.create({
      rules: w.rules({ reviewBeforeRetry: false }),
    });
    await solve(task.id, HALF);
    const seen = await w.service.studentRecord(w.access(), task.id, KIM);
    expect(seen).toMatchObject({ attempt: 1, revision: 3 });
    // 그사이 학생이 2차를 풀어 제출했다 — 한 번 저장해 판 번호까지 같다
    const second = await start(kim, task.id);
    const saved = await w.service.save(kim, task.id, {
      ...attemptAt(second),
      answers: { s1q2: "2" },
    });
    await w.service.submit(kim, task.id, {
      ...attemptAt(saved),
      answers: {},
    });
    const now = await w.service.studentRecord(w.access(), task.id, KIM);
    expect(now).toMatchObject({ attempt: 2, revision: 3 });

    await rejects(
      w.service.judge(w.access(), task.id, KIM, {
        attempt: seen.attempt,
        revision: seen.revision,
        verdicts: { s1q2: "wrong" },
      }),
      409,
      "CONFLICT",
    );
    expect(await w.service.studentRecord(w.access(), task.id, KIM)).toEqual(
      now,
    );
    // 차수는 맞고 판 번호가 다르면 그것도 409
    await rejects(
      w.service.judge(w.access(), task.id, KIM, {
        attempt: 2,
        revision: 2,
        verdicts: { s1q2: "wrong" },
      }),
      409,
      "CONFLICT",
    );
    // 차수를 빠뜨린 요청은 꼴이 틀렸다
    await rejects(
      w.service.judge(w.access(), task.id, KIM, {
        revision: 3,
        verdicts: { s1q2: "wrong" },
      }),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("늦게 도착한 1차의 저장 · 제출은 판 번호가 같은 2차에 적히지 않는다", async () => {
    const { task } = await w.create({
      rules: w.rules({ retryWrongOnly: false, reviewBeforeRetry: false }),
    });
    const first = await start(kim, task.id);
    await finish(first, task.id, HALF);
    const second = await start(kim, task.id);
    expect(second.attempt).toMatchObject({ ordinal: 2, revision: 1 });
    const late = { ...attemptAt(first), answers: { s1q1: "1" } };
    expect(late).toMatchObject({ attempt: 1, revision: 1 });
    await rejects(w.service.save(kim, task.id, late), 409, "CONFLICT");

    // 마지막 묶음에 선 2차(판 번호 2) — 1차의 제출(판 번호 2)이 늦게 왔다
    const last = await w.service.save(kim, task.id, {
      ...attemptAt(second),
      answers: {},
      advance: true,
    });
    expect(last.attempt!.revision).toBe(2);
    await rejects(
      w.service.submit(kim, task.id, { attempt: 1, revision: 2, answers: {} }),
      409,
      "CONFLICT",
    );
    const view = await w.service.studentView(kim, task.id);
    expect(view.attempt).toMatchObject({ status: "open", revision: 2 });
    expect(questionsOf(view).every((q) => q.answer === null)).toBe(true);
  });

  it("교사 시연 원천도 차수가 어긋난 판정을 거절한다", async () => {
    const source = createLocalReadingTaskSource("2026-12-23");
    const [task] = await source.tasks();
    const detail = await source.task(task!.id);
    const student = detail.targets.find((t) => t.attempts[0]?.submittedAt)!;
    const record = await source.record(task!.id, student.studentId);
    const input = {
      revision: record.revision!,
      verdicts: { s1q5: "correct" as const },
    };
    await expect(
      source.judge(task!.id, student.studentId, {
        ...input,
        attempt: record.attempt! + 1,
      }),
    ).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
    const after = await source.judge(task!.id, student.studentId, {
      ...input,
      attempt: record.attempt!,
    });
    expect(after.questions.find((q) => q.id === "s1q5")).toMatchObject({
      verdict: "correct",
      by: "teacher",
    });
  });
});

describe("③ 판정은 그 답이 사는 모든 차수에 적힌다", () => {
  const scores = async (taskId: string) =>
    (await w.service.studentRecord(w.access(), taskId, KIM)).attempts.map(
      (a) => [a.ordinal, a.score, a.pending],
    );
  const judge = async (
    taskId: string,
    verdicts: Record<string, "correct" | "wrong">,
  ) => {
    const now = await w.service.studentRecord(w.access(), taskId, KIM);
    return w.service.judge(w.access(), taskId, KIM, {
      attempt: now.attempt,
      revision: now.revision,
      verdicts,
    });
  };

  it("1차의 판정 대기를 2차가 이어받은 뒤 가리면 두 차수의 점수가 다 선다", async () => {
    const { task } = await w.create({
      rules: w.rules({ passMark: null, reviewBeforeRetry: false }),
    });
    await solve(task.id, HALF);
    await solve(task.id, { s1q2: "2" });
    expect(await scores(task.id)).toEqual([
      [1, 50, 1],
      [2, 75, 1],
    ]);
    const after = await judge(task.id, { s1q4: "correct" });
    expect(after.attempts.map((a) => [a.ordinal, a.score, a.pending])).toEqual([
      [1, 75, 0],
      [2, 100, 0],
    ]);
    const view = await w.service.studentView(kim, task.id);
    expect(view.history).toEqual([
      { ordinal: 1, score: 75, provisional: false },
      { ordinal: 2, score: 100, provisional: false },
    ]);
  });

  it("다른 답을 냈던 앞 차수는 건드리지 않는다", async () => {
    const { task } = await w.create({
      rules: w.rules({
        passMark: null,
        reviewBeforeRetry: false,
        maxAttempts: 5,
      }),
    });
    // 1차 · 2차에서 q3 을 틀리게 쓰고, 3차는 q2 만 남아 q3 은 2차의 답을 잇는다
    await solve(task.id, { ...HALF, s1q3: "found" });
    await solve(task.id, { s1q2: "1", s1q3: "finds" });
    expect(await scores(task.id)).toEqual([
      [1, 25, 1],
      [2, 25, 1],
    ]);
    // 2차의 답을 맞음으로 — 1차의 «found»는 그대로 오답이다
    await judge(task.id, { s1q3: "correct" });
    expect(await scores(task.id)).toEqual([
      [1, 25, 1],
      [2, 50, 1],
    ]);
    await solve(task.id, { s1q2: "2" });
    expect(await scores(task.id)).toEqual([
      [1, 25, 1],
      [2, 50, 1],
      [3, 75, 1],
    ]);
    // 물리면 그 답이 사는 2차 · 3차가 같이 내려간다
    await judge(task.id, { s1q3: "wrong" });
    expect(await scores(task.id)).toEqual([
      [1, 25, 1],
      [2, 25, 1],
      [3, 50, 1],
    ]);
  });
});

describe("④ 과제의 지점은 받는 반 · 학생의 지점이다", () => {
  const root = (branchId: string | null) => ({
    id: TEACHER,
    isSuperAdmin: true,
    branchId,
  });
  const branchOf = async (taskId: string) =>
    (
      await w.pg.query<{ branch_id: string | null }>(
        "SELECT branch_id::text AS branch_id FROM english_reading_task WHERE id = $1",
        [taskId],
      )
    ).rows[0]!.branch_id;

  it("서비스 관리자가 다른 지점의 반에 내면 그 반의 지점이 된다 — 만든 사람의 지점은 못 본다", async () => {
    const { task } = await w.create(
      { classIds: [OTHER_CLASS] },
      w.access(root(BRANCH)),
    );
    expect(await branchOf(task.id)).toBe(OTHER_BRANCH);
    const admin = (branchId: string) =>
      w.access({ id: uuid(77), isAdmin: true, branchId });
    await rejects(
      w.service.studentRecord(admin(BRANCH), task.id, FAR),
      404,
      "NOT_FOUND",
    );
    expect(await w.service.listTasks(admin(BRANCH))).toEqual([]);
    expect((await w.service.task(admin(OTHER_BRANCH), task.id)).id).toBe(
      task.id,
    );
  });

  it("지점이 섞이면 400 이다 — 반끼리 · 반과 따로 고른 학생 · 지점 없는 학생", async () => {
    for (const patch of [
      { classIds: [CLASS, OTHER_CLASS] },
      { classIds: [CLASS], studentIds: [FAR] },
      { classIds: [CLASS], studentIds: [LOOSE] },
    ]) {
      const error = await rejects(
        w.create(patch, w.access(root(BRANCH))),
        400,
        "VALIDATION_ERROR",
      );
      expect(error.message).toBe(
        "한 과제는 한 지점의 반 · 학생에게만 낼 수 있습니다.",
      );
    }
  });

  it("반으로 받은 학생의 지점이 반과 달라도 섞인 것이다", async () => {
    const access = w.access(root(BRANCH));
    const error = await rejects(
      w.create({}, { ...access, classStudentIds: async () => [KIM, FAR] }),
      400,
      "VALIDATION_ERROR",
    );
    expect(error.message).toContain("한 지점");
  });

  it("반 · 학생에 지점이 없으면 과제도 지점이 없다", async () => {
    const { task } = await w.create(
      { classIds: [LOOSE_CLASS] },
      w.access(root(BRANCH)),
    );
    expect(await branchOf(task.id)).toBeNull();
    const { task: mine } = await w.create();
    expect(await branchOf(mine.id)).toBe(BRANCH);
  });
});

describe("⑤ 같은 지문의 세트를 한 과제에 담지 않는다", () => {
  const MESSAGE =
    "같은 지문의 세트를 한 과제에 담으면 앞 세트의 지문이 뒤 세트의 답을 보여 줍니다. 과제를 따로 내 주세요.";
  /** 세트 1 과 같은 지문(줄바꿈 · 띄어쓰기만 다르다) */
  const twin = (pick: (n: number) => boolean = () => true) => {
    const base = readingSourceSet(1);
    return w.put({
      ...base,
      id: uuid(520),
      title: "같은 지문 다른 문항",
      passage: ` ${base.passage.replaceAll(". ", ".\n\n")} `,
      questions: base.questions.filter((_, i) => pick(i)),
    });
  };
  const ONE = readingSourceSet(1).id;

  it("뒤 세트에 변형 묶음이 있으면 400 — 어느 세트끼리인지 알린다", async () => {
    const other = w.put(readingSourceSet(2));
    const error = await rejects(
      w.create({ setIds: [other, ONE, twin()] }),
      400,
      "SET_INVALID",
    );
    expect(error.message).toBe(MESSAGE);
    expect(error.detail).toEqual({
      issues: [
        {
          set: 2,
          question: null,
          message: "2번째 세트 «개구리 지문 1»과 지문이 같습니다.",
        },
      ],
    });
  });

  it("종이로 풀고 답만 넣는 과제 · 뒤 세트에 변형 문항이 없는 과제 · 앞 세트가 지문을 안 보이는 과제는 낸다", async () => {
    const answerOnly = await w.create({
      setIds: [ONE, twin()],
      rules: w.rules({ answerOnly: true }),
    });
    expect(answerOnly.created).toBe(true);
    // 독해 문항만 든 세트(q2 ~ q4)는 뒤에 와도 된다
    const reading = twin((i) => i > 0);
    expect((await w.create({ setIds: [ONE, reading] })).created).toBe(true);
    // 그 차례를 뒤집으면 지문을 먼저 보이게 된다
    await rejects(w.create({ setIds: [reading, ONE] }), 400, "SET_INVALID");
    // 변형 문항만 든 세트(q1)는 지문을 보이지 않는다
    const variant = twin((i) => i === 0);
    expect((await w.create({ setIds: [variant, ONE] })).created).toBe(true);
  });

  it("교사 시연 원천도 어긋난 요청을 서버처럼 400 과 까닭으로 거절한다", async () => {
    // 겹친 지문은 서버와 같은 함수(`freezeReadingTask`)가 본다 — 시연 세트에는 그런 짝이 없다(셋째 세트는 정답부터 걸린다)
    const source = createLocalReadingTaskSource("2026-12-23");
    const [frog] = await source.sets();
    const [cls] = await source.classes();
    const input = {
      requestId: uuid(990),
      title: "어긋난 규칙",
      classIds: [cls!.id],
      startDate: "2026-12-23",
      endDate: "2026-12-30",
    };
    await expect(
      source.create({
        ...input,
        setIds: [frog!.id],
        rules: w.rules({ release: "manual", reviewBeforeRetry: false }),
      }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });
  });
});

describe("⑥ 기간의 상한은 표와 같다", () => {
  it("366일은 내고, 367일은 DB 오류가 아니라 400 이다", async () => {
    // 표의 CHECK 와 같은 수인지 초안 SQL 에서 읽어 견준다
    expect(readFileSync(READING_TABLES_DRAFT, "utf8")).toContain(
      `end_date - start_date <= ${ENGLISH_READING_PERIOD_DAYS_MAX})`,
    );
    const { created } = await w.create({ endDate: "2027-12-24" });
    expect(created).toBe(true);
    const error = await rejects(
      w.create({ endDate: "2027-12-25" }),
      400,
      "VALIDATION_ERROR",
    );
    expect(error.message).toBe("시작부터 마감까지는 366일을 넘을 수 없습니다.");
    expect(error.detail).toMatchObject({ fields: [{ path: "endDate" }] });
  });

  it("마감이 앞선 요청에는 기간의 까닭을 덧붙이지 않는다", () => {
    const result = englishReadingTaskCreateSchema.safeParse({
      requestId: uuid(900),
      title: "과제",
      setIds: [uuid(501)],
      classIds: [CLASS],
      startDate: "2026-12-23",
      endDate: "2024-01-01",
    });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      "마감이 시작보다 앞섭니다.",
    ]);
  });
});

describe("⑦ 학생의 쓰기는 과제 행을 잠근 뒤에 읽는다", () => {
  const cancelNow = (taskId: string) => (tx: ReadingSql) =>
    tx.query(
      "UPDATE english_reading_task SET cancelled_at = now() WHERE id = $1::uuid",
      [taskId],
    );

  it("잠금을 기다리는 동안 과제가 취소됐으면 시작 · 저장 · 제출 · 해설 확인이 다 404 다", async () => {
    const answers = {};
    const cases = {
      start: (id: string) => start(kim, id),
      save: (id: string, at: object) =>
        w.service.save(kim, id, { ...at, answers }),
      submit: (id: string, at: object) =>
        w.service.submit(kim, id, { ...at, answers }),
      review: (id: string) => review(kim, id),
    };
    for (const [name, call] of Object.entries(cases)) {
      const { task } = await w.create();
      let at: object = {};
      if (name === "save") at = attemptAt(await start(kim, task.id));
      if (name === "submit")
        at = attemptAt(
          await w.service.save(kim, task.id, {
            ...attemptAt(await start(kim, task.id)),
            answers,
            advance: true,
          }),
        );
      if (name === "review") await solve(task.id, HALF);
      const before = await w.service.task(w.access(), task.id);
      w.waiting(cancelNow(task.id));
      const error = await call(task.id, at).then(
        () => null,
        (e: unknown) => e,
      );
      expect(error, name).toMatchObject({ status: 404, code: "NOT_FOUND" });
      // 취소까지 되돌려졌으므로(같은 트랜잭션의 흉내) 차수가 그대로인지만 본다
      expect((await w.service.task(w.access(), task.id)).targets, name).toEqual(
        before.targets,
      );
    }
  });

  it("과제 행 잠금이 첫 문장이고, 대상 · 차수는 그 뒤에 읽는다 — 교사의 쓰기와 같은 차례로 잠근다", async () => {
    const { task } = await w.create();
    const first = async (run: () => Promise<unknown>) => {
      w.statements.length = 0;
      await run();
      return w.statements.map((sql) =>
        isTaskLock(sql)
          ? "과제 잠금"
          : /FOR UPDATE OF g/.test(sql)
            ? "대상 잠금"
            : /^\s*SELECT[\s\S]*FROM english_reading_attempt a/.test(sql)
              ? "차수 읽기"
              : "쓰기",
      );
    };
    const order = ["과제 잠금", "대상 잠금", "차수 읽기"];
    let view!: EnglishReadingStudentView;
    const steps = [
      async () => void (view = await start(kim, task.id)),
      async () =>
        void (view = await w.service.save(kim, task.id, {
          ...attemptAt(view),
          answers: {},
          advance: true,
        })),
      async () =>
        void (view = await w.service.submit(kim, task.id, {
          ...attemptAt(view),
          answers: {},
        })),
      async () => void (view = await review(kim, task.id)),
    ];
    for (const step of steps)
      expect((await first(step)).slice(0, 3)).toEqual(order);
    // 교사의 쓰기는 과제 행을 고칠 잠금으로 잡는다 — 학생의 잠금과 서로 기다린다
    w.statements.length = 0;
    await w.service.cancelTask(w.access(), task.id);
    expect(w.statements[0]).toMatch(
      /FROM english_reading_task t[\s\S]*FOR UPDATE/,
    );
  });
});

describe("⑧ 정답을 열지 않은 제출은 그 차수에서 열어 본 묶음까지만 보인다", () => {
  it("첫 묶음에서 시간이 끝나 제출됐으면 둘째 묶음의 문항 · 원 지문이 없다 — 정답을 열면 전부 선다", async () => {
    const { task } = await w.create({
      rules: w.rules({
        release: "manual",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
        timeLimitMinutes: 10,
      }),
    });
    const first = await start(kim, task.id);
    w.at("2026-12-23T01:10:05.000Z");
    const done = await w.service.submit(kim, task.id, {
      ...attemptAt(first),
      answers: { s1q1: "4" },
    });
    expect(done.next).toEqual({ allowed: true, reason: null });
    for (const view of [done, await w.service.studentView(kim, task.id)]) {
      expect(questionsOf(view).map((q) => q.id)).toEqual(["s1q1"]);
      expect(JSON.stringify(view)).not.toContain("smaller than a coin");
      // 점수의 분모와 묶음 수는 과제 전체 그대로다
      expect(view.attempt).toMatchObject({
        status: "submitted",
        released: false,
        step: 0,
        steps: 2,
        score: 25,
        total: 4,
      });
      expect(view.sets[0]!.bundles.map((b) => b.state)).toEqual(["locked"]);
    }
    await w.service.releaseAnswers(w.access(), task.id);
    const opened = await w.service.studentView(kim, task.id);
    expect(questionsOf(opened)).toHaveLength(4);
    expect(JSON.stringify(opened)).toContain("smaller than a coin");
  });
});

describe("⑨ 해설 확인 · 시작도 어느 차수인지를 같이 본다", () => {
  it("늦게 도착한 1차의 «해설 봄»은 2차의 재응시 조건을 채우지 않는다", async () => {
    const { task } = await w.create();
    await solve(task.id, HALF);
    const late = { attempt: 1 };
    await w.service.review(kim, task.id, late);
    const second = await start(kim, task.id);
    // 2차를 푸는 중에 와도, 제출한 뒤에 와도 받지 않는다
    await rejects(w.service.review(kim, task.id, late), 409, "CONFLICT");
    await finish(second, task.id, { s1q2: "1" });
    await rejects(w.service.review(kim, task.id, late), 409, "CONFLICT");
    expect((await w.service.studentView(kim, task.id)).next).toEqual({
      allowed: false,
      reason: "review",
    });
    const seen = await w.service.review(kim, task.id, { attempt: 2 });
    expect(seen.next).toEqual({ allowed: true, reason: null });
  });

  it("다시 도착한 «1차 시작»은 푸는 중이면 그 차수이고, 제출한 뒤에는 2차를 열지 않는다", async () => {
    const { task } = await w.create({
      rules: w.rules({ reviewBeforeRetry: false }),
    });
    const one = { attempt: 1 };
    // 아직 열 차례가 아닌 번호
    await rejects(
      w.service.start(kim, task.id, { attempt: 2 }),
      409,
      "CONFLICT",
    );
    const first = await w.service.start(kim, task.id, one);
    expect((await w.service.start(kim, task.id, one)).attempt).toEqual(
      first.attempt,
    );
    await rejects(
      w.service.start(kim, task.id, { attempt: 2 }),
      409,
      "CONFLICT",
    );
    const done = await finish(first, task.id, HALF);
    expect(done.next.allowed).toBe(true);
    await rejects(w.service.start(kim, task.id, one), 409, "CONFLICT");
    expect((await w.service.studentView(kim, task.id)).attempt).toEqual(
      done.attempt,
    );
    const second = await w.service.start(kim, task.id, { attempt: 2 });
    expect(second.attempt).toMatchObject({ ordinal: 2, status: "open" });
  });

  it("차수를 빠뜨린 요청은 400 이다", async () => {
    const { task } = await w.create();
    await rejects(w.service.start(kim, task.id, {}), 400, "VALIDATION_ERROR");
    await solve(task.id, HALF);
    await rejects(w.service.review(kim, task.id, {}), 400, "VALIDATION_ERROR");
  });
});

describe("⑩ 교사의 «더 열기» · «정답 열기»", () => {
  const extraOf = async (taskId: string, studentId = KIM) =>
    (await w.service.studentRecord(w.access(), taskId, studentId))
      .extraAttempts;
  const grant = (taskId: string, input: unknown, studentId = KIM) =>
    w.service.grantAttempts(w.access(), taskId, studentId, input);

  it("보고 있던 횟수일 때만 더한다 — 응답을 잃고 다시 보내도 한 번이다", async () => {
    const { task } = await w.create();
    await grant(task.id, { from: 0, count: 2 });
    await rejects(grant(task.id, { from: 0, count: 2 }), 409, "CONFLICT");
    expect(await extraOf(task.id)).toBe(2);
    await grant(task.id, { from: 2, count: 1 });
    expect(await extraOf(task.id)).toBe(3);
    expect(await extraOf(task.id, LEE)).toBe(0);
  });

  it("모두 20번을 넘기면 깎아서 열지 않고 400 이다 — 낡은 화면의 409 가 먼저다", async () => {
    const { task } = await w.create();
    for (const from of [0, 5, 10])
      await grant(task.id, { from, count: ENGLISH_READING_GRANT_MAX });
    await grant(task.id, { from: 15, count: 4 });
    // 19 에서 5 를 열면 1 만 늘리지 않는다
    const error = await rejects(
      grant(task.id, { from: 19, count: 5 }),
      400,
      "VALIDATION_ERROR",
    );
    expect(error.message).toBe(
      "한 학생에게 더 열 수 있는 횟수는 모두 20번까지입니다.",
    );
    expect(await extraOf(task.id)).toBe(19);
    await rejects(grant(task.id, { from: 18, count: 5 }), 409, "CONFLICT");
    await grant(task.id, { from: 19, count: 1 });
    expect(await extraOf(task.id)).toBe(ENGLISH_READING_EXTRA_ATTEMPTS_MAX);
    await rejects(
      grant(task.id, { from: 20, count: 1 }),
      400,
      "VALIDATION_ERROR",
    );
    // 표의 CHECK 와 같은 수다
    expect(readFileSync(READING_TABLES_DRAFT, "utf8")).toContain(
      `extra_attempts BETWEEN 0 AND ${ENGLISH_READING_EXTRA_ATTEMPTS_MAX}`,
    );
  });

  it("꼴이 틀린 요청은 400 · 대상이 아닌 학생은 404 다", async () => {
    const { task } = await w.create();
    for (const input of [
      { count: 1 },
      { from: 0 },
      { from: 0, count: 0 },
      { from: 0, count: 6 },
      { from: -1, count: 1 },
    ])
      await rejects(grant(task.id, input), 400, "VALIDATION_ERROR");
    await rejects(grant(task.id, { from: 0, count: 1 }, FAR), 404, "NOT_FOUND");
  });

  it("대상에서 뺀 학생 · 취소한 과제에는 더하지 않는다", async () => {
    const { task } = await w.create();
    await w.service.revokeTarget(w.access(), task.id, KIM);
    await rejects(grant(task.id, { from: 0, count: 1 }), 409, "REVOKED");
    await w.service.cancelTask(w.access(), task.id);
    await rejects(grant(task.id, { from: 0, count: 1 }, LEE), 409, "CANCELLED");
    expect([await extraOf(task.id), await extraOf(task.id, LEE)]).toEqual([
      0, 0,
    ]);
  });

  const manual = () =>
    w.rules({
      release: "manual",
      retryWrongOnly: false,
      reviewBeforeRetry: false,
    });

  it("정답 열기는 «선생님이 여는» 과제에만, 취소하지 않은 동안만 찍힌다", async () => {
    const releasedAt = async (taskId: string) =>
      (await w.service.task(w.access(), taskId)).releasedAt;
    for (const release of ["afterSubmit", "afterDue"] as const) {
      const { task } = await w.create({ rules: { ...manual(), release } });
      await rejects(
        w.service.releaseAnswers(w.access(), task.id),
        409,
        "NOT_MANUAL",
      );
      expect(await releasedAt(task.id), release).toBeNull();
    }
    const { task: cancelled } = await w.create({ rules: manual() });
    await w.service.cancelTask(w.access(), cancelled.id);
    await rejects(
      w.service.releaseAnswers(w.access(), cancelled.id),
      409,
      "CANCELLED",
    );
    expect(await releasedAt(cancelled.id)).toBeNull();
    // 이미 연 과제에 다시 보내면 처음 연 때 그대로다
    const { task } = await w.create({ rules: manual() });
    await w.service.releaseAnswers(w.access(), task.id);
    const at = await releasedAt(task.id);
    expect(at).not.toBeNull();
    w.at("2026-12-24T01:00:00.000Z");
    await w.service.releaseAnswers(w.access(), task.id);
    expect(await releasedAt(task.id)).toBe(at);
  });

  it("교사 시연 원천도 같은 까닭으로 거절한다", async () => {
    const source = createLocalReadingTaskSource("2026-12-23");
    const [auto, manualTask, cancelled] = await source.tasks();
    const detail = await source.task(auto!.id);
    const live = detail.targets.find((t) => !t.revokedAt)!.studentId;
    const gone = detail.targets.find((t) => t.revokedAt)!.studentId;
    const input = { from: 0, count: 2 };
    expect((await source.grant(auto!.id, live, input)).extraAttempts).toBe(2);
    await expect(source.grant(auto!.id, live, input)).rejects.toMatchObject({
      status: 409,
      code: "CONFLICT",
    });
    await expect(source.grant(auto!.id, gone, input)).rejects.toMatchObject({
      status: 409,
      code: "REVOKED",
    });
    const other = (await source.task(cancelled!.id)).targets[0]!.studentId;
    await expect(
      source.grant(cancelled!.id, other, input),
    ).rejects.toMatchObject({ status: 409, code: "CANCELLED" });
    await expect(source.release(auto!.id)).rejects.toMatchObject({
      status: 409,
      code: "NOT_MANUAL",
    });
    expect((await source.release(manualTask!.id)).releasedAt).not.toBeNull();
    await source.cancel(manualTask!.id);
    await expect(source.release(manualTask!.id)).rejects.toMatchObject({
      status: 409,
      code: "CANCELLED",
    });
  });
});

describe("⑪ 과제를 넣는 트랜잭션이 받는 쪽의 지점을 다시 본다", () => {
  const move = (table: "class" | "student", id: string, to: string | null) =>
    w.pg.query(`UPDATE ${table} SET branch_id = $1 WHERE id = $2`, [to, id]);
  const count = async () =>
    (
      await w.pg.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM english_reading_task",
      )
    ).rows[0]!.n;

  it("지점을 읽은 바로 뒤에 학생이나 반이 옮겨 갔으면 409 이고 아무것도 들어가지 않는다", async () => {
    const MESSAGE = "반 · 학생의 소속이 바뀌었습니다. 다시 시도해 주세요.";
    for (const [table, id, to] of [
      ["student", LEE, OTHER_BRANCH],
      ["student", LEE, null],
      ["class", CLASS, OTHER_BRANCH],
    ] as const) {
      const access = w.access();
      const error = await rejects(
        w.create(
          {},
          {
            ...access,
            branches: async (of) => {
              const found = await access.branches(of);
              await move(table, id, to);
              return found;
            },
          },
        ),
        409,
        "BRANCH_CHANGED",
      );
      expect(error.message, table).toBe(MESSAGE);
      expect(await count(), table).toBe(0);
      await move(table, id, BRANCH);
    }
    // 사라진 줄을 «지점 없음»으로 읽지 않는다
    const access = w.access();
    await rejects(
      w.create(
        { classIds: [LOOSE_CLASS] },
        {
          ...access,
          branches: async () => {
            await w.pg.query("DELETE FROM student WHERE id = $1", [LOOSE]);
            return [null];
          },
        },
      ),
      409,
      "BRANCH_CHANGED",
    );
    expect(await count()).toBe(0);
    expect((await w.create()).created).toBe(true);
  });

  it("같은 요청을 다시 보내면 지금 범위 안의 과제만 돌려준다 — 낸 뒤에 옮긴 학생은 따지지 않는다", async () => {
    const input = { requestId: uuid(950) };
    const { task } = await w.create(input);
    await move("student", LEE, OTHER_BRANCH);
    const again = await w.create(input);
    expect(again).toMatchObject({ created: false, task: { id: task.id } });
    // 그사이 다른 지점으로 옮긴 교사 — 과제 번호로 물을 때와 같은 404
    const moved = w.access({ id: TEACHER, branchId: OTHER_BRANCH });
    await rejects(w.service.task(moved, task.id), 404, "NOT_FOUND");
    await rejects(w.create(input, moved), 404, "NOT_FOUND");
    // 범위 밖이면 내용이 다르다는 것도 알리지 않는다
    await rejects(
      w.create({ ...input, title: "다른 제목" }, moved),
      404,
      "NOT_FOUND",
    );
  });
});

describe("⑭ 권한과 명단은 과제를 넣는 트랜잭션 안에서, 줄을 잠근 뒤에 다시 본다", () => {
  const rows = async (table: "task" | "target") =>
    (
      await w.pg.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM english_reading_${table}`,
      )
    ).rows[0]!.n;
  const nothingLeft = async (what: string) =>
    expect([await rows("task"), await rows("target")], what).toEqual([0, 0]);
  const targetsOf = (task: { targets: { studentId: string }[] }) =>
    task.targets.map((target) => target.studentId).sort();

  it("명단이 통째로 다른 지점으로 옮겨 가 반 · 학생 · 과제의 지점이 서로 맞아도, 지금 권한이 없으면 403 이다", async () => {
    // 지점을 읽기 바로 앞에 옮겨 갔다 — 지점만 견주는 것으로는 걸리지 않는다
    const access = w.access();
    /** 이 교사(옛 지점)의 권한 — 지금 이 지점의 반 · 학생만 */
    const inBranch = async (table: string, tx: ReadingSql, ids: string[]) =>
      (
        await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM ${table} WHERE id = ANY($1::text[]::uuid[]) AND branch_id = $2::uuid`,
          [ids, BRANCH],
        )
      ).map((row) => row.id);
    for (const pick of [
      { classIds: [CLASS] },
      { classIds: [], studentIds: [KIM, LEE] },
    ]) {
      const error = await rejects(
        w.create(pick, {
          ...access,
          classStudentIds: async (id, tx) =>
            tx && !(await inBranch("class", tx, [id])).length
              ? null
              : CLASSES[id]!.students,
          students: async (ids, tx) =>
            (tx ? await inBranch("student", tx, [...ids]) : ids).map((id) => ({
              id,
              name: "학생",
            })),
          branches: async () => {
            await w.pg.query(`UPDATE class SET branch_id = $1 WHERE id = $2`, [
              OTHER_BRANCH,
              CLASS,
            ]);
            await w.pg.query(
              `UPDATE student SET branch_id = $1 WHERE class_id = $2`,
              [OTHER_BRANCH, CLASS],
            );
            return [OTHER_BRANCH];
          },
        }),
        403,
        "FORBIDDEN",
      );
      expect(error.message).toMatch(/^과제를 낼 수 없는 (반입니다|학생이)/);
      await nothingLeft(JSON.stringify(pick));
      await w.pg.query(`UPDATE class SET branch_id = $1 WHERE id = $2`, [
        BRANCH,
        CLASS,
      ]);
      await w.pg.query(
        `UPDATE student SET branch_id = $1 WHERE class_id = $2`,
        [BRANCH, CLASS],
      );
    }
  });

  it("같은 지점 안에서 담당 · 수강만 거둬져도 403 이고 아무것도 들어가지 않는다", async () => {
    const access = w.access();
    const taken: ReadingTeacherAccess = {
      ...access,
      classStudentIds: async (id, tx) =>
        tx ? null : access.classStudentIds(id),
      // 둘을 골랐는데 하나만 남았다
      students: async (ids, tx) => access.students(tx ? ids.slice(1) : ids),
    };
    for (const pick of [
      { classIds: [CLASS] },
      { classIds: [], studentIds: [KIM, LEE] },
    ]) {
      await rejects(w.create(pick, taken), 403, "FORBIDDEN");
      await nothingLeft(JSON.stringify(pick));
    }
  });

  it("그사이 명단이 바뀌었으면 지금 명단으로 넣는다 — 들어온 학생의 지점이 다르면 409, 아무도 없으면 400", async () => {
    const access = w.access();
    const publish = (before: string[], now: string[]) =>
      w.create(
        {},
        {
          ...access,
          classStudentIds: async (_id, tx) => (tx ? now : before),
        },
      );
    expect(targetsOf((await publish([KIM], [KIM, LEE])).task)).toEqual([
      KIM,
      LEE,
    ]);
    expect(targetsOf((await publish([KIM, LEE], [LEE])).task)).toEqual([LEE]);
    const count = await rows("task");
    await rejects(publish([KIM], [KIM, FAR]), 409, "BRANCH_CHANGED");
    await rejects(publish([KIM], []), 400, "VALIDATION_ERROR");
    expect(await rows("task")).toBe(count);
  });

  /** 트랜잭션 안의 문장과 재확인을 부른 차례 */
  const stepsOf = async (run: (access: ReadingTeacherAccess) => unknown) => {
    const access = w.access();
    w.statements.length = 0;
    await run({
      ...access,
      classStudentIds: async (id, tx) => {
        if (tx) w.statements.push("재확인");
        return access.classStudentIds(id, tx);
      },
      students: async (ids, tx) => {
        if (tx) w.statements.push("재확인");
        return access.students(ids, tx);
      },
    });
    return w.statements.map((sql) =>
      sql === "재확인"
        ? sql
        : /INSERT INTO english_reading_task\b/.test(sql)
          ? "과제 넣기"
          : /INSERT INTO english_reading_target\b/.test(sql)
            ? "대상 넣기"
            : /FROM class x[\s\S]*FOR KEY SHARE/.test(sql)
              ? "반 잠금"
              : /FROM student x[\s\S]*FOR KEY SHARE/.test(sql)
                ? "학생 잠금"
                : "읽기",
    );
  };

  it("과제 → 반 → 학생 → 재확인 → 대상 차례다 — 대상 줄의 외래 열쇠 검사가 반보다 학생을 먼저 잡지 않게", async () => {
    expect(
      (await stepsOf((access) => w.create({}, access))).slice(0, 5),
    ).toEqual(["과제 넣기", "반 잠금", "학생 잠금", "재확인", "대상 넣기"]);
    // 따로 고른 학생만 있어도 그 학생들의 반부터 잡는다 — 명단 이동이 반마다 그 반의 학생을 잡기 때문이다
    expect(
      (
        await stepsOf((access) =>
          w.create({ classIds: [], studentIds: [KIM] }, access),
        )
      ).slice(0, 5),
    ).toEqual(["과제 넣기", "반 잠금", "학생 잠금", "재확인", "대상 넣기"]);
    expect(w.statements[1]).toMatch(/SELECT s\.class_id FROM student s/);
  });

  it("다시 보낸 같은 요청은 잠그지도 재확인하지도 않는다", async () => {
    const input = { requestId: uuid(951) };
    const { task } = await w.create(input);
    const steps = await stepsOf(async (access) =>
      expect(await w.create(input, access)).toMatchObject({
        created: false,
        task: { id: task.id },
      }),
    );
    expect(new Set(steps)).toEqual(new Set(["과제 넣기", "읽기"]));
  });
});

describe("⑫ 같은 원문에서 나온 세트는 글이 조금 달라도 같은 지문이다", () => {
  const ORIGIN = uuid(601);
  /** 세트 1 의 원문을 한 문장 고친 세트 */
  const edited = (n: number, passageId: string | null) => {
    const base = readingSourceSet(1);
    return w.put({
      ...base,
      id: uuid(530 + n),
      title: `한 문장 고친 세트 ${n}`,
      passage: base.passage.replace("Many people", "A lot of people"),
      passageId,
    });
  };
  const first = (passageId: string | null) =>
    w.put({ ...readingSourceSet(1), id: uuid(529), passageId });

  it("지문은행의 같은 원문에 이어져 있으면 400 — 어느 세트끼리인지 알린다", async () => {
    const error = await rejects(
      w.create({ setIds: [first(ORIGIN), edited(1, ORIGIN)] }),
      400,
      "SET_INVALID",
    );
    expect(error.detail).toEqual({
      issues: [
        {
          set: 1,
          question: null,
          message: "1번째 세트 «개구리 지문 1»과 원문이 같습니다.",
        },
      ],
    });
  });

  it("원문이 다르거나 연결이 없으면 글로만 본다", async () => {
    for (const [a, b] of [
      [ORIGIN, uuid(602)],
      [ORIGIN, null],
      [null, null],
    ] as const)
      expect(
        (await w.create({ setIds: [first(a), edited(2, b)] })).created,
      ).toBe(true);
    // 원문 번호는 얼린 묶음에 남지 않는다
    const { task } = await w.create({ setIds: [first(ORIGIN)] });
    expect(JSON.stringify(task.snapshot)).not.toContain(ORIGIN);
  });
});

describe("⑬ 받는 기간이 지난 미완료 차수는 뷰가 먼저 알린다", () => {
  it("`closed` 는 저장이 기간 때문에 거절되는 바로 그때 참이고, 저장된 답으로 제출하면 거짓이 된다", async () => {
    const { task } = await w.create();
    let view = await start(kim, task.id);
    expect(view.attempt!.closed).toBe(false);
    // 마감 12-30 + 7일의 앞뒤 — 학원 날짜의 자정(UTC 15시)이 경계다
    for (const [at, closed] of [
      ["2027-01-06T14:59:59.000Z", false],
      ["2027-01-06T15:00:00.000Z", true],
    ] as const) {
      w.at(at);
      view = await w.service.studentView(kim, task.id);
      expect(view.attempt, at).toMatchObject({ status: "open", closed });
      const save = w.service.save(kim, task.id, {
        ...attemptAt(view),
        answers: { s1q1: "4" },
      });
      if (closed) await rejects(save, 409, "CLOSED");
      else view = await save;
    }
    const done = await w.service.submit(kim, task.id, {
      ...attemptAt(await w.service.studentView(kim, task.id)),
      answers: { s1q1: "1" },
    });
    // 기간 안에 저장한 답(④)으로 채점됐다
    expect(done.attempt).toMatchObject({
      status: "submitted",
      closed: false,
      correct: 1,
    });
    // 다시 풀 수 없는 까닭은 «해설을 아직 안 봄»이 아니라 기간이다
    expect(done.next).toEqual({ allowed: false, reason: "closed" });
  });

  it("새 차수를 열 수 없는 까닭으로도 적는다 — 시작 전인 과제도, 다만 목표를 채운 학생에게는 그대로 «목표 달성»이다", async () => {
    const { task } = await w.create({ rules: w.rules({ passMark: 50 }) });
    const lee = { studentId: LEE };
    const fresh = () => w.service.studentView(lee, task.id);
    expect((await fresh()).next).toEqual({ allowed: true, reason: null });
    expect((await solve(task.id, HALF)).next.reason).toBe("passed");

    w.at("2027-01-06T15:00:00.000Z");
    expect((await fresh()).next).toEqual({ allowed: false, reason: "closed" });
    await rejects(w.service.start(lee, task.id, { attempt: 1 }), 409, "CLOSED");
    expect((await w.service.studentView(kim, task.id)).next.reason).toBe(
      "passed",
    );
  });
});
