// @vitest-environment node
/**
 * 지문 과제 — 표와 서비스(보강 계획 단계 0). 마이그레이션 SQL 을 PGlite 에 그대로 적용해 돈다.
 * 완료 조건: «세트를 배정하고 고쳐도 얼린 묶음이 그대로다. 학생 응답에 정답 · 해설 · 근거가 없다».
 */
import { beforeEach, describe, expect, it } from "vitest";

import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";
import {
  englishReadingStudentTaskSchema,
  englishReadingStudentViewSchema,
} from "@/contracts/englishReadingStudent.contract";
import type { ReadingSourceSet } from "@/lib/english/reading/freeze";
import {
  createReadingService,
  type ReadingTeacherAccess,
} from "@/lib/english/reading/service";
import { ReadingError } from "@/lib/english/reading/store";

import {
  attemptAt,
  READING_PASSAGE,
  READING_SECRETS,
  readingPglite,
  readingSourceSet,
  startAt,
  uuid,
} from "../helpers/englishReadingFixture";

const TEACHER = uuid(1);
const OTHER_TEACHER = uuid(2);
const CLASS = uuid(10);
const [KIM, LEE, PARK] = [uuid(21), uuid(22), uuid(23)];
const NAMES: Record<string, string> = {
  [KIM]: "김하나",
  [LEE]: "이둘",
  [PARK]: "박셋",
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

async function world(options: { tables?: boolean } = {}) {
  const { pg, db } = await readingPglite(
    {
      users: [TEACHER, OTHER_TEACHER],
      classes: [CLASS],
      students: [KIM, LEE, PARK],
    },
    options,
  );
  let clock = new Date("2026-12-23T01:00:00.000Z"); // 학원 날짜 2026-12-23
  let seq = 1000;
  const sets = new Map<string, ReadingSourceSet>([
    [readingSourceSet(1).id, readingSourceSet(1)],
  ]);
  let random = () => 0;
  const service = createReadingService({
    db,
    now: () => clock,
    newId: () => uuid(seq++),
    random: () => random(),
  });
  const access = (id = TEACHER): ReadingTeacherAccess => ({
    viewer: { id, branchId: null },
    sets: async (ids) =>
      id === TEACHER
        ? ids.flatMap((setId) => {
            const set = sets.get(setId);
            return set ? [structuredClone(set)] : [];
          })
        : [],
    units: async () => [],
    setOptions: async () => [],
    classStudentIds: async (classId) =>
      id === TEACHER && classId === CLASS ? [KIM, LEE] : null,
    students: async (ids) =>
      id === TEACHER
        ? ids
            .filter((x) => [KIM, LEE, PARK].includes(x))
            .map((x) => ({ id: x, name: NAMES[x]! }))
        : [],
    branches: async () => [null],
    classes: async () =>
      id === TEACHER
        ? [
            {
              id: CLASS,
              name: "중2 A",
              students: [KIM, LEE].map((x) => ({ id: x, name: NAMES[x]! })),
            },
          ]
        : [],
  });
  const input = (patch: Record<string, unknown> = {}) => ({
    requestId: uuid(900),
    title: "개구리 과제",
    setIds: [readingSourceSet(1).id],
    classIds: [CLASS],
    startDate: "2026-12-23",
    endDate: "2026-12-30",
    ...patch,
  });
  return {
    pg,
    service,
    sets,
    access,
    input,
    at(iso: string) {
      clock = new Date(iso);
    },
    /** 섞는 난수를 바꾼다 */
    draw(next: () => number) {
      random = next;
    },
  };
}

type World = Awaited<ReturnType<typeof world>>;
let w: World;
beforeEach(async () => {
  w = await world();
});

const kim = { studentId: KIM };
const lee = { studentId: LEE };
const park = { studentId: PARK };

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

/** 푸는 중인 차수의 번호와 판 번호 */
async function openedAt(taskId: string, session = kim) {
  return attemptAt(await w.service.studentView(session, taskId));
}

/** 첫 걸음(어법)을 넘기고 둘째 걸음의 답과 함께 제출한다 */
async function solve(
  taskId: string,
  answers: { q1?: string; q2?: string; q3?: string; q4?: string },
  session = kim,
) {
  const started = await start(session, taskId);
  const ids = started.sets[0]!.bundles[0]!.questions.map((x) => x.id);
  if (ids.includes("s1q1")) {
    const moved = await w.service.save(session, taskId, {
      ...attemptAt(started),
      answers: answers.q1 ? { s1q1: answers.q1 } : {},
      advance: true,
    });
    expect(moved.attempt!.step).toBe(1);
  }
  const rest: Record<string, string> = {};
  const open = (await w.service.studentView(session, taskId)).sets
    .flatMap((set) => set.bundles)
    .find((bundle) => bundle.state === "open")!;
  for (const q of open.questions) {
    const value = answers[q.id.slice(2) as "q2" | "q3" | "q4"];
    if (value) rest[q.id] = value;
  }
  return w.service.submit(session, taskId, {
    ...(await openedAt(taskId, session)),
    answers: rest,
  });
}

describe("지문 과제 — 만들기", () => {
  it("세트를 얼려 과제를 만들고, 반 학생에게 건다", async () => {
    const { task, created } = await w.service.createTask(w.access(), w.input());
    expect(created).toBe(true);
    expect(task.title).toBe("개구리 과제");
    expect(task.rules).toEqual(ENGLISH_READING_DEFAULT_RULES);
    expect(task.targets.map((t) => t.studentId).sort()).toEqual([KIM, LEE]);
    expect(task.targets.every((t) => t.classId === CLASS)).toBe(true);
    expect(task.snapshot.sets[0]!.questions.map((x) => x.id)).toEqual([
      "s1q1",
      "s1q2",
      "s1q3",
      "s1q4",
    ]);
  });

  it("과제를 낸 뒤 세트를 고쳐도 얼린 묶음과 학생 화면은 그대로다", async () => {
    const { task } = await w.service.createTask(w.access(), w.input());
    const before = JSON.stringify(
      (await w.service.task(w.access(), task.id)).snapshot,
    );
    const source = w.sets.get(readingSourceSet(1).id)!;
    source.passage = "완전히 다른 지문";
    source.questions[1]!.answer = "5";
    source.questions.pop();
    w.sets.delete(source.id); // 세트를 지워도
    expect(
      JSON.stringify((await w.service.task(w.access(), task.id)).snapshot),
    ).toBe(before);
    const result = await solve(task.id, { q1: "4", q2: "2", q3: "discover" });
    expect(result.attempt).toMatchObject({ correct: 3, total: 4 });
    expect(JSON.stringify(result)).toContain(READING_PASSAGE);
  });

  it("같은 열쇠 · 같은 내용은 처음 과제를 돌려주고, 다른 내용이면 409 다", async () => {
    const first = await w.service.createTask(w.access(), w.input());
    const again = await w.service.createTask(w.access(), w.input());
    expect(again.created).toBe(false);
    expect(again.task.id).toBe(first.task.id);
    const { rows } = await w.pg.query(
      "SELECT count(*)::int AS n FROM english_reading_task",
    );
    expect(rows).toEqual([{ n: 1 }]);
    await rejects(
      w.service.createTask(w.access(), w.input({ title: "다른 제목" })),
      409,
      "IDEMPOTENCY_CONFLICT",
    );
  });

  it("반과 따로 고른 학생을 겹침 없이 건다 — 따로 고른 학생은 반이 없다", async () => {
    const { task } = await w.service.createTask(
      w.access(),
      w.input({ studentIds: [KIM, PARK] }),
    );
    expect(
      task.targets
        .map((t) => [t.studentId, t.classId])
        .sort((a, b) => (a[0]! < b[0]! ? -1 : 1)),
    ).toEqual([
      [KIM, CLASS],
      [LEE, CLASS],
      [PARK, null],
    ]);
  });

  it("과제 한 벌에는 받는 학생의 이름 · 반 이름이 실린다 — 지금 읽을 수 없는 학생은 이름이 없다", async () => {
    const { task } = await w.service.createTask(
      w.access(),
      w.input({ studentIds: [PARK] }),
    );
    const named = (detail: typeof task) =>
      detail.targets
        .map((t) => [t.name, t.className])
        .sort((a, b) => (a[0]! < b[0]! ? -1 : 1));
    const all = [
      ["김하나", "중2 A"],
      ["박셋", null],
      ["이둘", "중2 A"],
    ];
    expect(named(task)).toEqual(all);
    expect(named(await w.service.task(w.access(), task.id))).toEqual(all);

    // 학생이 이 교사의 범위에서 빠졌다(반을 떠남 등) — 기록은 남고 이름만 못 읽는다
    const narrowed: ReadingTeacherAccess = {
      ...w.access(),
      students: async (ids) =>
        ids.filter((x) => x === KIM).map((x) => ({ id: x, name: "김하나" })),
      classes: async () => [],
    };
    expect(
      (await w.service.task(narrowed, task.id)).targets
        .map((t) => [t.studentId, t.name, t.className])
        .sort((a, b) => (a[0]! < b[0]! ? -1 : 1)),
    ).toEqual(
      [
        [KIM, "김하나", null],
        [LEE, null, null],
        [PARK, null, null],
      ].sort((a, b) => (a[0]! < b[0]! ? -1 : 1)),
    );
  });

  it("과제를 걸 수 있는 반과 그 학생을 준다", async () => {
    expect(await w.service.classes(w.access())).toEqual([
      {
        id: CLASS,
        name: "중2 A",
        students: [
          { id: KIM, name: "김하나" },
          { id: LEE, name: "이둘" },
        ],
      },
    ]);
    expect(await w.service.classes(w.access(OTHER_TEACHER))).toEqual([]);
  });

  it("마감이 없는 과제는 정답을 «마감 뒤»에 열 수 없다 — 영영 열리지 않기 때문이다", async () => {
    const rules = {
      ...ENGLISH_READING_DEFAULT_RULES,
      retryWrongOnly: false,
      reviewBeforeRetry: false,
      release: "afterDue" as const,
    };
    await rejects(
      w.service.createTask(w.access(), w.input({ endDate: null, rules })),
      400,
      "VALIDATION_ERROR",
    );
    // 마감이 있으면 된다
    const { created } = await w.service.createTask(
      w.access(),
      w.input({ rules }),
    );
    expect(created).toBe(true);
  });

  it("쓸 수 없는 세트 · 걸 수 없는 반 · 꼴이 틀린 요청을 거절한다", async () => {
    await rejects(
      w.service.createTask(w.access(), w.input({ setIds: [uuid(777)] })),
      404,
      "SET_NOT_FOUND",
    );
    await rejects(
      w.service.createTask(w.access(), w.input({ classIds: [uuid(11)] })),
      403,
      "FORBIDDEN",
    );
    await rejects(
      w.service.createTask(w.access(OTHER_TEACHER), w.input()),
      404,
      "SET_NOT_FOUND",
    );
    await rejects(
      w.service.createTask(w.access(), w.input({ classIds: [] })),
      400,
      "VALIDATION_ERROR",
    );
    await rejects(
      w.service.createTask(w.access(), w.input({ endDate: "2026-12-01" })),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("얼릴 수 없는 세트는 자리를 알리고 거절한다", async () => {
    const broken = readingSourceSet(2);
    broken.questions[1]!.answer = "9";
    w.sets.set(broken.id, broken);
    const error = await rejects(
      w.service.createTask(w.access(), w.input({ setIds: [broken.id] })),
      400,
      "SET_INVALID",
    );
    expect(error.detail).toMatchObject({
      issues: [{ set: 0, question: 1 }],
    });
  });

  it("다른 교사는 과제를 읽지 못한다", async () => {
    const { task } = await w.service.createTask(w.access(), w.input());
    await rejects(
      w.service.task(w.access(OTHER_TEACHER), task.id),
      404,
      "NOT_FOUND",
    );
  });
});

describe("지문 과제 — 학생이 받는 것", () => {
  let taskId: string;
  beforeEach(async () => {
    taskId = (await w.service.createTask(w.access(), w.input())).task.id;
  });

  it("받은 학생의 목록에만 뜨고, 시작 날 전에는 뜨지 않는다", async () => {
    const list = await w.service.studentTasks(kim);
    expect(list).toHaveLength(1);
    expect(englishReadingStudentTaskSchema.safeParse(list[0]).success).toBe(
      true,
    );
    expect(list[0]).toMatchObject({
      taskId,
      title: "개구리 과제",
      total: 4,
      status: "new",
      attempts: 0,
      score: null,
      submittedOn: null,
      closed: false,
    });
    expect(await w.service.studentTasks(park)).toEqual([]);
    await rejects(w.service.studentView(park, taskId), 404, "NOT_FOUND");
    w.at("2026-12-22T01:00:00.000Z");
    expect(await w.service.studentTasks(kim)).toEqual([]);
    await rejects(w.service.studentView(kim, taskId), 404, "NOT_FOUND");
  });

  it("낸 날은 서울의 날이다 — 자정을 넘겨 다시 내면 그날로", async () => {
    w.at("2026-12-23T14:50:00.000Z"); // 서울 12-23 23:50
    await solve(taskId, { q1: "4", q2: "1", q3: "x", q4: "x" });
    expect((await w.service.studentTasks(kim))[0]).toMatchObject({
      submittedOn: "2026-12-23",
    });
    w.at("2026-12-23T15:10:00.000Z"); // 서울 12-24 00:10
    expect((await w.service.studentTasks(kim))[0]).toMatchObject({
      submittedOn: "2026-12-23",
    });
    const other = (
      await w.service.createTask(w.access(), w.input({ requestId: uuid(7001) }))
    ).task.id;
    await solve(other, { q1: "4", q2: "1", q3: "x", q4: "x" });
    expect(
      (await w.service.studentTasks(kim)).find((t) => t.taskId === other),
    ).toMatchObject({ submittedOn: "2026-12-24" });
  });

  it("시작하면 첫 묶음만 오고, 어느 응답에도 정답 · 해설 · 근거가 없다", async () => {
    const before = await w.service.studentView(kim, taskId);
    expect(before.sets).toEqual([]);
    const started = await start(kim, taskId);
    expect(englishReadingStudentViewSchema.safeParse(started).success).toBe(
      true,
    );
    expect(started.attempt).toMatchObject({
      ordinal: 1,
      status: "open",
      step: 0,
      steps: 2,
    });
    const bundles = started.sets.flatMap((set) => set.bundles);
    expect(bundles).toHaveLength(1);
    expect(bundles[0]!.questions.map((x) => x.id)).toEqual(["s1q1"]);
    const moved = await w.service.save(kim, taskId, {
      ...attemptAt(started),
      answers: { s1q1: "4" },
      advance: true,
    });
    const list = await w.service.studentTasks(kim);
    for (const response of [before, started, moved, list]) {
      const text = JSON.stringify(response);
      for (const secret of READING_SECRETS) expect(text).not.toContain(secret);
    }
    // 원 지문은 독해 묶음에 닿은 뒤에만
    expect(JSON.stringify(started)).not.toContain("smaller than a coin");
    expect(JSON.stringify(moved)).toContain("smaller than a coin");
  });

  it("시작을 두 번 눌러도 차수는 하나다", async () => {
    const [a, b] = await Promise.all([start(kim, taskId), start(kim, taskId)]);
    expect(a.attempt!.ordinal).toBe(1);
    expect(b.attempt!.ordinal).toBe(1);
    const { rows } = await w.pg.query(
      "SELECT count(*)::int AS n FROM english_reading_attempt",
    );
    expect(rows).toEqual([{ n: 1 }]);
  });

  it("지금 묶음의 답만 받고, 넘어가면 앞 묶음은 잠긴다", async () => {
    const started = await start(kim, taskId);
    let at = attemptAt(started);
    // 뒤 묶음의 문항에는 아직 답할 수 없다
    await rejects(
      w.service.save(kim, taskId, { ...at, answers: { s1q2: "2" } }),
      400,
      "VALIDATION_ERROR",
    );
    // 번호 문항에 번호가 아닌 답 · 보기 밖 번호
    await rejects(
      w.service.save(kim, taskId, { ...at, answers: { s1q1: "seems" } }),
      400,
      "VALIDATION_ERROR",
    );
    await rejects(
      w.service.save(kim, taskId, { ...at, answers: { s1q1: "6" } }),
      400,
      "VALIDATION_ERROR",
    );
    const saved = await w.service.save(kim, taskId, {
      ...at,
      answers: { s1q1: "3" },
    });
    expect(saved.sets[0]!.bundles[0]!.questions[0]!.answer).toBe("3");
    // 낡은 판 번호
    await rejects(
      w.service.save(kim, taskId, { ...at, answers: { s1q1: "4" } }),
      409,
      "CONFLICT",
    );
    at = attemptAt(saved);
    const moved = await w.service.save(kim, taskId, {
      ...at,
      answers: { s1q1: "4" },
      advance: true,
    });
    expect(moved.sets[0]!.bundles.map((bundle) => bundle.state)).toEqual([
      "locked",
      "open",
    ]);
    await rejects(
      w.service.save(kim, taskId, {
        ...attemptAt(moved),
        answers: { s1q1: "1" },
      }),
      400,
      "VALIDATION_ERROR",
    );
    // 빈 답은 지운다
    const cleared = await w.service.save(kim, taskId, {
      ...attemptAt(moved),
      answers: { s1q2: "2", s1q3: "" },
    });
    const open = cleared.sets[0]!.bundles[1]!.questions;
    expect(open.find((x) => x.id === "s1q2")!.answer).toBe("2");
    expect(open.find((x) => x.id === "s1q3")!.answer).toBeNull();
  });

  it("마지막 묶음이 아니면 제출할 수 없다", async () => {
    const started = await start(kim, taskId);
    await rejects(
      w.service.submit(kim, taskId, {
        ...attemptAt(started),
        answers: { s1q1: "4" },
      }),
      409,
      "NOT_LAST",
    );
  });

  it("제출하면 기계가 가리고, 서술형은 판정 대기로 남는다", async () => {
    const result = await solve(taskId, {
      q1: "4",
      q2: "1",
      q3: "Discover.",
      q4: "They want to keep it safe.",
    });
    expect(englishReadingStudentViewSchema.safeParse(result).success).toBe(
      true,
    );
    expect(result.attempt).toMatchObject({
      status: "submitted",
      correct: 2,
      total: 4,
      score: 50,
      provisional: true,
    });
    const questions = result.sets.flatMap((set) =>
      set.bundles.flatMap((bundle) => bundle.questions),
    );
    expect(questions.map((x) => [x.id, x.result])).toEqual([
      ["s1q1", "correct"],
      ["s1q2", "wrong"],
      ["s1q3", "correct"],
      ["s1q4", "pending"],
    ]);
    // 제출 직후에 정답을 여는 과제 — 정답과 해설이 온다. 근거와 채점 칸은 그때도 없다
    expect(questions[1]!.review).toEqual({
      answer: "2",
      explanation: "해설-주제-비밀",
    });
    const text = JSON.stringify(result);
    for (const secret of ["evidence", "accepted", '"key"', '"grading"'])
      expect(text).not.toContain(secret);
    expect((await w.service.studentTasks(kim))[0]).toMatchObject({
      status: "submitted",
      attempts: 1,
      score: 50,
      best: 50,
    });
    // 제출한 차수에는 더 쓸 수 없다
    await rejects(
      w.service.save(kim, taskId, {
        ...attemptAt(result),
        answers: { s1q2: "2" },
      }),
      409,
      "NOT_OPEN",
    );
  });

  it("해설을 본 뒤에 틀린 문항만 다시 풀고, 맞힌 문항의 판정은 잇는다", async () => {
    const first = await solve(taskId, { q1: "4", q2: "1", q3: "discover" });
    expect(first.next).toEqual({ allowed: false, reason: "review" });
    await rejects(start(kim, taskId), 409, "BLOCKED");
    const reviewed = await review(kim, taskId);
    expect(reviewed.next).toEqual({ allowed: true, reason: null });
    const second = await start(kim, taskId);
    expect(second.attempt).toMatchObject({ ordinal: 2, status: "open" });
    // 틀린 문항(q2 · q4)은 둘 다 독해 묶음이라 한 걸음이다
    expect(second.attempt!.steps).toBe(1);
    expect(
      second.sets.flatMap((set) =>
        set.bundles.flatMap((bundle) => bundle.questions.map((x) => x.id)),
      ),
    ).toEqual(["s1q2", "s1q4"]);
    const done = await w.service.submit(kim, taskId, {
      ...attemptAt(second),
      answers: { s1q2: "2", s1q4: "They want to protect it." },
    });
    expect(done.attempt).toMatchObject({
      ordinal: 2,
      correct: 3,
      total: 4,
      score: 75,
    });
    expect(done.history).toEqual([
      { ordinal: 1, score: 50, provisional: false },
      { ordinal: 2, score: 75, provisional: true },
    ]);
    expect(done.next).toEqual({ allowed: false, reason: "passed" });
    expect((await w.service.studentTasks(kim))[0]).toMatchObject({
      attempts: 2,
      score: 75,
      best: 75,
    });
    // 이 학생의 기록은 다른 학생에게 섞이지 않는다
    expect((await w.service.studentTasks(lee))[0]).toMatchObject({
      status: "new",
      attempts: 0,
    });
  });

  it("횟수를 다 쓰면 막히고, 교사가 더 열면 다시 풀 수 있다", async () => {
    const one = (
      await w.service.createTask(
        w.access(),
        w.input({
          requestId: uuid(901),
          rules: { ...ENGLISH_READING_DEFAULT_RULES, maxAttempts: 1 },
        }),
      )
    ).task.id;
    await solve(one, { q1: "1" });
    await review(kim, one);
    expect((await w.service.studentView(kim, one)).next).toEqual({
      allowed: false,
      reason: "exhausted",
    });
    await rejects(start(kim, one), 409, "BLOCKED");
    await rejects(
      w.service.grantAttempts(w.access(OTHER_TEACHER), one, KIM, {
        from: 0,
        count: 1,
      }),
      404,
      "NOT_FOUND",
    );
    await w.service.grantAttempts(w.access(), one, KIM, { from: 0, count: 1 });
    expect((await start(kim, one)).attempt!.ordinal).toBe(2);
    // 다른 학생의 횟수는 그대로다
    const detail = await w.service.task(w.access(), one);
    expect(
      detail.targets.map((t) => [t.studentId, t.extraAttempts]).sort(),
    ).toEqual([
      [KIM, 1],
      [LEE, 0],
    ]);
  });

  it("교사가 여는 과제는 열기 전까지 정답 · 해설이 없다 — 열어도 제출한 학생에게만 간다", async () => {
    const manual = (
      await w.service.createTask(
        w.access(),
        w.input({
          requestId: uuid(902),
          rules: {
            ...ENGLISH_READING_DEFAULT_RULES,
            release: "manual",
            retryWrongOnly: false,
            reviewBeforeRetry: false,
          },
        }),
      )
    ).task.id;
    const result = await solve(manual, { q1: "4", q2: "1" });
    const text = JSON.stringify(result);
    for (const secret of READING_SECRETS) expect(text).not.toContain(secret);
    await rejects(review(kim, manual), 409, "NOT_RELEASED");
    await rejects(
      w.service.releaseAnswers(w.access(OTHER_TEACHER), manual),
      404,
      "NOT_FOUND",
    );
    await w.service.releaseAnswers(w.access(), manual);
    const opened = await w.service.studentView(kim, manual);
    const q2 = opened.sets[0]!.bundles.flatMap(
      (bundle) => bundle.questions,
    ).find((x) => x.id === "s1q2")!;
    expect(q2.review).toEqual({ answer: "2", explanation: "해설-주제-비밀" });
    // 제출하지 않은 학생에게는 열어도 가지 않는다
    await start(lee, manual);
    const text2 = JSON.stringify(await w.service.studentView(lee, manual));
    for (const secret of READING_SECRETS) expect(text2).not.toContain(secret);
  });

  it("제한 시간이 지나면 저장은 막히고, 어느 걸음에서든 제출된다", async () => {
    const timed = (
      await w.service.createTask(
        w.access(),
        w.input({
          requestId: uuid(903),
          rules: { ...ENGLISH_READING_DEFAULT_RULES, timeLimitMinutes: 10 },
        }),
      )
    ).task.id;
    const started = await start(kim, timed);
    expect(started.attempt!.endsAt).toBe("2026-12-23T01:10:00.000Z");
    const saved = await w.service.save(kim, timed, {
      ...attemptAt(started),
      answers: { s1q1: "4" },
    });
    w.at("2026-12-23T01:11:00.000Z");
    await rejects(
      w.service.save(kim, timed, {
        ...attemptAt(saved),
        answers: { s1q1: "1" },
      }),
      409,
      "TIME_OVER",
    );
    // 시간이 지난 뒤에 보낸 답은 받지 않고, 저장돼 있던 답으로 채점한다
    const result = await w.service.submit(kim, timed, {
      ...attemptAt(saved),
      answers: { s1q1: "1" },
    });
    expect(result.attempt).toMatchObject({ status: "submitted", correct: 1 });
  });

  it("마감 뒤 7일까지 받고, 그 뒤에는 새로 풀 수 없다", async () => {
    w.at("2027-01-06T01:00:00.000Z"); // 마감 12-30 + 7일
    expect((await start(kim, taskId)).attempt!.ordinal).toBe(1);
    w.at("2027-01-07T01:00:00.000Z");
    expect((await w.service.studentTasks(lee))[0]).toMatchObject({
      closed: true,
    });
    await rejects(start(lee, taskId), 409, "CLOSED");
    // 푸는 중이던 차수도 닫힌다 — 저장은 막히고 제출은 받는다
    await rejects(
      w.service.save(kim, taskId, {
        ...(await openedAt(taskId)),
        answers: { s1q1: "4" },
      }),
      409,
      "CLOSED",
    );
  });

  it("취소한 과제 · 대상에서 뺀 학생에게는 보이지 않는다", async () => {
    await rejects(
      w.service.cancelTask(w.access(OTHER_TEACHER), taskId),
      404,
      "NOT_FOUND",
    );
    await w.service.revokeTarget(w.access(), taskId, LEE);
    expect(await w.service.studentTasks(lee)).toEqual([]);
    await rejects(start(lee, taskId), 404, "NOT_FOUND");
    expect(await w.service.studentTasks(kim)).toHaveLength(1);
    await w.service.cancelTask(w.access(), taskId);
    expect(await w.service.studentTasks(kim)).toEqual([]);
    await rejects(w.service.studentView(kim, taskId), 404, "NOT_FOUND");
  });
});

describe("지문 과제 — 교사가 보는 것과 판정", () => {
  let taskId: string;
  beforeEach(async () => {
    taskId = (await w.service.createTask(w.access(), w.input())).task.id;
  });

  it("낸 과제 목록에 받은 학생 · 제출한 학생 · 판정 대기 수가 선다", async () => {
    expect(await w.service.listTasks(w.access())).toEqual([
      expect.objectContaining({
        id: taskId,
        title: "개구리 과제",
        total: 4,
        targets: 2,
        submitted: 0,
        pending: 0,
      }),
    ]);
    await solve(taskId, { q1: "4", q4: "They want to keep it safe." });
    await w.service.revokeTarget(w.access(), taskId, LEE);
    expect(await w.service.listTasks(w.access())).toEqual([
      expect.objectContaining({ targets: 1, submitted: 1, pending: 1 }),
    ]);
    // 목록에는 문항이 실리지 않는다
    expect(JSON.stringify(await w.service.listTasks(w.access()))).not.toContain(
      "snapshot",
    );
    expect(await w.service.listTasks(w.access(OTHER_TEACHER))).toEqual([]);
  });

  it("한 학생의 답과 판정을 읽는다", async () => {
    await solve(taskId, {
      q1: "4",
      q2: "1",
      q3: "discover",
      q4: "They want to keep it safe.",
    });
    const record = await w.service.studentRecord(w.access(), taskId, KIM);
    expect(record.attempts).toEqual([
      expect.objectContaining({ ordinal: 1, score: 50, pending: 1 }),
    ]);
    expect(
      record.questions.map((x) => [x.id, x.answer, x.verdict, x.by]),
    ).toEqual([
      ["s1q1", "4", "correct", "machine"],
      ["s1q2", "1", "wrong", "machine"],
      ["s1q3", "discover", "correct", "machine"],
      ["s1q4", "They want to keep it safe.", "pending", "machine"],
    ]);
    // 아직 안 푼 학생 — 답도 판정도 없다
    const empty = await w.service.studentRecord(w.access(), taskId, LEE);
    expect(empty.revision).toBeNull();
    expect(empty.questions.every((x) => x.answer === null && !x.verdict)).toBe(
      true,
    );
    await rejects(
      w.service.studentRecord(w.access(OTHER_TEACHER), taskId, KIM),
      404,
      "NOT_FOUND",
    );
    await rejects(
      w.service.studentRecord(w.access(), taskId, PARK),
      404,
      "NOT_FOUND",
    );
  });

  it("교사가 판정 대기를 가리면 점수가 다시 서고, 학생 화면에도 반영된다", async () => {
    await solve(taskId, {
      q1: "4",
      q2: "2",
      q4: "They want to keep it safe.",
    });
    const before = await w.service.studentRecord(w.access(), taskId, KIM);
    expect(before.attempts[0]).toMatchObject({ score: 50, pending: 1 });
    // 모르는 문항 · 낡은 판 번호 · 다른 교사
    await rejects(
      w.service.judge(w.access(), taskId, KIM, {
        attempt: before.attempt,
        revision: before.revision,
        verdicts: { s1q9: "correct" },
      }),
      400,
      "VALIDATION_ERROR",
    );
    await rejects(
      w.service.judge(w.access(), taskId, KIM, {
        attempt: before.attempt,
        revision: before.revision! + 5,
        verdicts: { s1q4: "correct" },
      }),
      409,
      "CONFLICT",
    );
    await rejects(
      w.service.judge(w.access(OTHER_TEACHER), taskId, KIM, {
        attempt: before.attempt,
        revision: before.revision,
        verdicts: { s1q4: "correct" },
      }),
      404,
      "NOT_FOUND",
    );
    // 서술형을 맞음으로, 기계가 틀렸다고 한 영영풀이(빈 답)는 그대로
    const after = await w.service.judge(w.access(), taskId, KIM, {
      attempt: before.attempt,
      revision: before.revision,
      verdicts: { s1q4: "correct" },
    });
    expect(after.attempts[0]).toMatchObject({
      score: 75,
      correct: 3,
      pending: 0,
    });
    expect(after.questions.find((x) => x.id === "s1q4")).toMatchObject({
      verdict: "correct",
      by: "teacher",
    });
    const view = await w.service.studentView(kim, taskId);
    expect(view.attempt).toMatchObject({ score: 75, provisional: false });
    expect(view.next).toEqual({ allowed: false, reason: "passed" });
  });

  it("학생이 다시 푸는 동안에도 교사에게 보이는 답은 판정이 가리키는 제출한 답이다", async () => {
    await solve(taskId, { q1: "4", q2: "1", q3: "discover", q4: "첫 답" });
    await review(kim, taskId);
    const second = await start(kim, taskId);
    // 2차에서 틀린 q2 에 새 답을 저장만 하고 제출하지 않았다
    await w.service.save(kim, taskId, {
      ...attemptAt(second),
      answers: { s1q2: "2" },
      advance: false,
    });
    const record = await w.service.studentRecord(w.access(), taskId, KIM);
    const q2 = record.questions.find((x) => x.id === "s1q2")!;
    // 답 · 판정 · 낸 차수는 모두 제출한 1차의 것 — 저장만 한 2차의 답("2")이 섞이지 않는다
    expect(q2).toMatchObject({
      answer: "1",
      verdict: "wrong",
      askedIn: 1,
      solvingIn: 2,
    });
    // 2차에 내지 않은 문항은 푸는 중이 아니다
    expect(record.questions.find((x) => x.id === "s1q1")).toMatchObject({
      answer: "4",
      askedIn: 1,
      solvingIn: null,
    });
  });

  it("처음 푸는 중인 학생의 기록에는 답이 없다 — 제출 전의 답은 교사에게 가지 않는다", async () => {
    const first = await start(kim, taskId);
    await w.service.save(kim, taskId, {
      ...attemptAt(first),
      answers: { s1q1: "4" },
      advance: false,
    });
    const record = await w.service.studentRecord(w.access(), taskId, KIM);
    expect(record.revision).toBeNull();
    expect(record.questions.find((x) => x.id === "s1q1")).toMatchObject({
      answer: null,
      verdict: null,
      askedIn: null,
      solvingIn: 1,
    });
  });

  it("앞 차수의 판정 대기를 교사가 가리면 다음 차수가 그 판정을 잇는다", async () => {
    await solve(taskId, {
      q1: "4",
      q2: "1",
      q3: "discover",
      q4: "They want to keep it safe.",
    });
    await review(kim, taskId);
    const second = await start(kim, taskId);
    // 판정 대기(q4)는 다시 내지 않는다 — 틀린 q2 만
    expect(
      second.sets.flatMap((set) =>
        set.bundles.flatMap((bundle) => bundle.questions.map((x) => x.id)),
      ),
    ).toEqual(["s1q2"]);
    const record = await w.service.studentRecord(w.access(), taskId, KIM);
    await w.service.judge(w.access(), taskId, KIM, {
      attempt: record.attempt,
      revision: record.revision,
      verdicts: { s1q4: "correct" },
    });
    const done = await w.service.submit(kim, taskId, {
      ...(await openedAt(taskId)),
      answers: { s1q2: "2" },
    });
    expect(done.attempt).toMatchObject({
      ordinal: 2,
      score: 100,
      correct: 4,
      provisional: false,
    });
    const final = await w.service.studentRecord(w.access(), taskId, KIM);
    expect(final.questions.map((x) => [x.id, x.answer, x.by])).toEqual([
      ["s1q1", "4", "machine"],
      ["s1q2", "2", "machine"],
      ["s1q3", "discover", "machine"],
      ["s1q4", "They want to keep it safe.", "teacher"],
    ]);
  });
});

describe("지문 과제 — 문항 순서 섞기", () => {
  const shuffled = { ...ENGLISH_READING_DEFAULT_RULES, shuffle: true };
  /** 푸는 중인 묶음의 문항 */
  const opened = (view: Awaited<ReturnType<World["service"]["start"]>>) =>
    view.sets
      .flatMap((set) => set.bundles)
      .find((bundle) => bundle.state === "open")!
      .questions.map((x) => x.id);

  it("차례는 차수를 열 때 한 번 정해진다 — 다시 읽기 · 저장 · 다시 시작에도 같다", async () => {
    const { task } = await w.service.createTask(
      w.access(),
      w.input({ rules: shuffled }),
    );
    expect(task.rules.shuffle).toBe(true);
    const first = await start(kim, task.id);
    expect(opened(first)).toEqual(["s1q1"]);
    // 이 뒤로는 난수를 부르면 안 된다
    w.draw(() => {
      throw new Error("다시 섞었다");
    });
    const moved = await w.service.save(kim, task.id, {
      ...attemptAt(first),
      answers: { s1q1: "4" },
      advance: true,
    });
    const order = ["s1q3", "s1q4", "s1q2"];
    expect(opened(moved)).toEqual(order);
    expect(opened(await w.service.studentView(kim, task.id))).toEqual(order);
    expect(opened(await start(kim, task.id))).toEqual(order);
    const saved = await w.service.save(kim, task.id, {
      ...attemptAt(moved),
      answers: { s1q3: "discover", s1q2: "1" },
    });
    expect(opened(saved)).toEqual(order);

    // 제출해도 학생의 결과는 푼 차례다. 교사의 기록은 세트 차례이고, 학생 화면의 번호를 같이 싣는다
    const done = await w.service.submit(kim, task.id, {
      ...attemptAt(saved),
      answers: {},
    });
    expect(
      done.sets.flatMap((set) =>
        set.bundles.flatMap((bundle) => bundle.questions.map((x) => x.id)),
      ),
    ).toEqual(["s1q1", ...order]);
    const record = await w.service.studentRecord(w.access(), task.id, KIM);
    expect(
      record.questions.map((x) => [x.id, x.number, x.shownAs, x.answer]),
    ).toEqual([
      ["s1q1", 1, 1, "4"],
      ["s1q2", 2, 4, "1"],
      ["s1q3", 3, 2, "discover"],
      ["s1q4", 4, 3, null],
    ]);
  });

  it("도중에 나간 기록 — 판 번호를 올리지 않고 적히고, 교사의 학생 기록에만 실린다", async () => {
    const { task } = await w.service.createTask(w.access(), w.input());
    const first = await start(kim, task.id);
    // 시작하지 않은 학생의 신호는 적을 데가 없다
    await w.service.presence(lee, task.id, { attempt: 1, event: "away" });
    await w.service.presence(kim, task.id, { attempt: 1, event: "exit" });
    w.at("2026-12-23T01:03:00.000Z");
    await w.service.presence(kim, task.id, { attempt: 1, event: "back" });
    expect(await openedAt(task.id)).toEqual(attemptAt(first));
    const moved = await w.service.save(kim, task.id, {
      ...attemptAt(first),
      answers: { s1q1: "4" },
      advance: true,
    });
    expect(JSON.stringify(moved)).not.toContain("leaves");
    const record = await w.service.studentRecord(w.access(), task.id, KIM);
    expect(record.attempts[0]!.leaves).toEqual([
      {
        at: "2026-12-23T01:00:00.000Z",
        back: "2026-12-23T01:03:00.000Z",
        via: "exit",
      },
    ]);
    // 받지 않은 과제 · 꼴이 틀린 신호
    await rejects(
      w.service.presence(park, task.id, { attempt: 1, event: "away" }),
      404,
      "NOT_FOUND",
    );
    await rejects(
      w.service.presence(kim, task.id, { attempt: 1, event: "sleep" }),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("답만 넣는 과제와 같이 켠 요청은 400 이다", async () => {
    const error = await rejects(
      w.service.createTask(
        w.access(),
        w.input({ rules: { ...shuffled, answerOnly: true } }),
      ),
      400,
      "VALIDATION_ERROR",
    );
    expect(error.message).toContain("문항 순서를 섞을 수 없습니다");
  });

  it("칸이 없던 때 저장된 규칙도 읽히고, 종이 차례로 낸다", async () => {
    const { task } = await w.service.createTask(w.access(), w.input());
    await w.pg.query(
      "UPDATE english_reading_task SET rules = rules - 'shuffle' WHERE id = $1",
      [task.id],
    );
    expect((await w.service.task(w.access(), task.id)).rules).toEqual(
      ENGLISH_READING_DEFAULT_RULES,
    );
    const first = await start(kim, task.id);
    const moved = await w.service.save(kim, task.id, {
      ...attemptAt(first),
      answers: {},
      advance: true,
    });
    expect(opened(moved)).toEqual(["s1q2", "s1q3", "s1q4"]);
  });
});

describe("지문 과제 — 표", () => {
  it("표가 없으면 503 이다 — DB 먼저 · 코드 나중을 어긴 배포가 500 이 되지 않게", async () => {
    const bare = await world({ tables: false });
    await rejects(
      bare.service.createTask(bare.access(), bare.input()),
      503,
      "UNAVAILABLE",
    );
    await rejects(bare.service.studentTasks(kim), 503, "UNAVAILABLE");
  });

  it("푸는 중인 차수는 학생 · 과제마다 하나만 들어간다", async () => {
    const { task } = await w.service.createTask(w.access(), w.input());
    await start(kim, task.id);
    await expect(
      w.pg.query(
        `INSERT INTO english_reading_attempt (id, task_id, student_id, ordinal, state, started_at)
         VALUES ($1, $2, $3, 2, '{}'::jsonb, now())`,
        [uuid(9999), task.id, KIM],
      ),
    ).rejects.toThrow(/english_reading_attempt_open_key/);
  });

  it("받지 않은 학생의 차수는 들어가지 않는다", async () => {
    const { task } = await w.service.createTask(w.access(), w.input());
    await expect(
      w.pg.query(
        `INSERT INTO english_reading_attempt (id, task_id, student_id, ordinal, state, started_at)
         VALUES ($1, $2, $3, 1, '{}'::jsonb, now())`,
        [uuid(9998), task.id, PARK],
      ),
    ).rejects.toThrow(/foreign key/);
  });
});
