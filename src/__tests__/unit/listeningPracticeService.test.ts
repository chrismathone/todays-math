// @vitest-environment node
/**
 * 듣기평가 연습 서비스 — 미적용 초안 SQL 을 PGlite 에 그대로 적용하고, Prisma 6 의 매개변수 형을 흉내 내어 돈다
 * (교훈 2026-11-25). 권한은 가짜, 세트는 계약을 지나는 합성 세트(D-166 승인 기록 포함)다.
 */
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  practiceDatabaseError,
  PracticeError,
  PracticeUnavailableError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const TEACHER = uuid(1);
const OTHER_TEACHER = uuid(2);
const BRANCH = uuid(3);
const CLASS = uuid(4);
const S1 = uuid(11);
const S2 = uuid(12);
const STRANGER = uuid(13);
const ASSET = uuid(20);

function item(n: number, type: string, answer: number) {
  const base = n * 60_000;
  return {
    itemId: uuid(100 + n),
    number: n,
    type,
    stemKo: `${n}번 발문`,
    choices: ["one", "two", "three", "four", "five"].map((text) => ({
      kind: "text" as const,
      text: `${text} choice`,
    })),
    answer,
    audio: { assetId: ASSET, startMs: base, endMs: base + 30_000 },
    sentences: [
      {
        index: 0,
        speaker: "M",
        en: "Do you like apples?",
        ko: "사과 좋아해?",
        startMs: base + 1_000,
        endMs: base + 3_000,
      },
      {
        index: 1,
        speaker: "W",
        en: "I bought a new backpack yesterday.",
        ko: "어제 새 가방을 샀어.",
        startMs: base + 3_000,
        endMs: base + 6_000,
      },
      {
        index: 2,
        speaker: "M",
        en: "Yes, it is.",
        ko: "응, 그래.",
        startMs: base + 6_000,
        endMs: base + 8_000,
      },
    ],
  };
}
const SET: ListeningPracticeSet = {
  setId: uuid(50),
  grade: "middle2",
  year: 2026,
  round: 2,
  kind: "original",
  approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
  items: [
    item(1, "reply", 2),
    item(2, "number", 3),
    item(3, "gist", 1),
  ] as ListeningPracticeSet["items"],
};
const SET_ITEMS = SET.items.map((i) => i.itemId);

const pg = new PGlite();
let clock = Date.parse("2026-12-14T01:00:00.000Z"); // 학원 날짜 2026-12-14(월) 10시
let ids = 1000;
const db: PracticeDatabase = {
  query: <T extends object>(sql: string, values?: readonly unknown[]) =>
    bindPrismaPglite(pg).query<T>(sql, values).catch(practiceDatabaseError),
  transaction: (run) =>
    pg
      .transaction((tx) => run(bindPrismaPglite(tx)))
      .catch(practiceDatabaseError),
};
const access: PracticeAccess = {
  teacher: async (userId) => {
    if (userId !== TEACHER && userId !== OTHER_TEACHER)
      throw new PracticeError(404, "NOT_FOUND", "없음");
    const mine = userId === TEACHER;
    return {
      viewer: { id: userId, branchId: BRANCH },
      classStudentIds: async (classId) =>
        mine && classId === CLASS ? [S1, S2] : null,
      students: async (wanted) =>
        mine
          ? wanted
              .filter((id) => id === S1 || id === S2)
              .map((id) => ({ id, name: id === S1 ? "학생1" : "학생2" }))
          : [],
    };
  },
  student: async (session) => ({
    studentId: session.studentId,
    ownerId: TEACHER,
    branchId: BRANCH,
  }),
};
const service = createPracticeService({
  db,
  access,
  catalog: memoryPracticeCatalog([SET]),
  now: () => new Date(clock),
  newId: () => uuid(ids++),
});
const session = (studentId: string) => ({
  studentId,
  accountId: uuid(900),
  name: "학생",
  mustChangePassword: false,
});
const tick = (seconds: number) => {
  clock += seconds * 1000;
};

beforeAll(async () => {
  await pg.exec(`
    CREATE TABLE "user"(id uuid PRIMARY KEY);
    CREATE TABLE branch(id uuid PRIMARY KEY);
    CREATE TABLE class(id uuid PRIMARY KEY);
    CREATE TABLE student(id uuid PRIMARY KEY);
    INSERT INTO "user" VALUES ('${TEACHER}'), ('${OTHER_TEACHER}');
    INSERT INTO branch VALUES ('${BRANCH}');
    INSERT INTO class VALUES ('${CLASS}');
    INSERT INTO student VALUES ('${S1}'), ('${S2}'), ('${STRANGER}');
  `);
  await pg.exec(
    readFileSync("prisma/drafts/listening-practice-tables.sql", "utf8"),
  );
});
afterAll(() => pg.close());

async function rejects(
  promise: Promise<unknown>,
  status: number,
  code: string,
) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(PracticeError);
  expect(error).toMatchObject({ status, code });
}

describe("혼자 연습 — 한 문항의 흐름이 저장 · 투영된다", () => {
  it("차례마다 보이는 것만 보인다 · 기록 칸이 상태와 같다", async () => {
    const s = session(S1);
    let v = await service.startRun(s, {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
    });
    expect(v.phase).toBe("listen");
    expect(v.question).toBeNull();
    expect(JSON.stringify(v)).not.toContain("apples");
    // 같은 문항을 다시 열면 열린 판을 돌려준다
    expect(
      (await service.startRun(s, { setId: SET.setId, itemId: SET_ITEMS[0]! }))
        .runId,
    ).toBe(v.runId);

    await rejects(
      service.runCommand(s, v.runId, {
        revision: v.revision,
        event: { type: "answer", choice: 2 },
      }),
      409,
      "OUT_OF_ORDER",
    );
    tick(30);
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "listened" },
    });
    expect(v.question?.stemKo).toBe("1번 발문");
    expect(JSON.stringify(v)).not.toMatch(/correctAnswer|"answer"/);
    await rejects(
      service.runCommand(s, v.runId, {
        revision: v.revision - 1,
        event: { type: "answer", choice: 1 },
      }),
      409,
      "CONFLICT",
    );
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 1 },
    });
    expect(v.practice?.sentences[0]).toEqual({
      index: 0,
      speaker: "M",
      en: "Do you like apples?",
    });
    await rejects(
      service.runCommand(s, v.runId, {
        revision: v.revision,
        event: { type: "translation", on: true },
      }),
      409,
      "TRANSLATION_LOCKED",
    );
    for (const sentence of [0, 1])
      v = await service.runCommand(s, v.runId, {
        revision: v.revision,
        event: { type: "heard", sentence },
      });
    await rejects(
      service.runCommand(s, v.runId, {
        revision: v.revision,
        event: { type: "retry" },
      }),
      409,
      "NOT_ALL_HEARD",
    );
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "heard", sentence: 2 },
    });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "retry" },
    });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 4 },
    });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "translation", on: true },
    });
    expect(v.practice?.sentences[0]?.ko).toBe("사과 좋아해?");
    for (const sentence of [0, 1, 2])
      v = await service.runCommand(s, v.runId, {
        revision: v.revision,
        event: { type: "heard", sentence },
      });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "retry" },
    });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 2 },
    });
    expect(v.phase).toBe("dictation");
    expect(v.dictation).toMatchObject({
      form: null,
      formChoosable: true,
      sheet: null,
    });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "chooseDictation", form: "basic" },
    });
    expect(v.dictation?.sheet?.[0]?.parts).toEqual([
      { kind: "text", text: "Do you like " },
      { kind: "blank", slot: 0, letters: 6 },
      { kind: "text", text: "?" },
    ]);
    expect(JSON.stringify(v.dictation)).not.toContain("apples");
    tick(60);
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: {
        type: "dictation",
        form: "basic",
        sentences: [
          { index: 0, answers: ["Apples"] },
          // 후보 넷(bought · new · backpack · yesterday) → 빈칸 하나, 가장 긴 낱말
          { index: 1, answers: ["Yesterday"] },
        ],
      },
    });
    expect(v.phase).toBe("done");
    expect(v.result).toMatchObject({
      correctAnswer: 2,
      record: {
        firstTryCorrect: false,
        wrongCount: 2,
        sentencePlays: 6,
        translationUsed: true,
        dictationForm: "basic",
        dictationScore: 100,
        dictationPassed: true,
        elapsedMs: 90_000,
      },
    });
    expect(v.result?.dictation?.sentences[1]?.answers).toEqual(["yesterday"]);
    expect(v.result?.script[2]).toMatchObject({
      en: "Yes, it is.",
      ko: "응, 그래.",
    });

    const [row] = await pg
      .query<Record<string, unknown>>(
        `SELECT phase, first_try_correct, wrong_count, sentence_plays, translation_used,
              dictation_form, dictation_score, dictation_passed, elapsed_ms, finished_at IS NOT NULL AS finished
       FROM english_listening_practice_run WHERE id = $1`,
        [v.runId],
      )
      .then((r) => r.rows);
    expect(row).toEqual({
      phase: "done",
      first_try_correct: false,
      wrong_count: 2,
      sentence_plays: 6,
      translation_used: true,
      dictation_form: "basic",
      dictation_score: 100,
      dictation_passed: true,
      elapsed_ms: 90_000,
      finished: true,
    });
    // 끝난 뒤 같은 문항은 새 판
    expect(
      (await service.startRun(s, { setId: SET.setId, itemId: SET_ITEMS[0]! }))
        .runId,
    ).not.toBe(v.runId);
  });

  it("남의 판 · 없는 문항은 404", async () => {
    const v = await service.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[1]!,
    });
    await rejects(service.getRun(session(S2), v.runId), 404, "NOT_FOUND");
    await rejects(
      service.startRun(session(S1), { setId: SET.setId, itemId: uuid(999) }),
      404,
      "NOT_FOUND",
    );
  });
});

describe("숙제 — 교사가 걸고 학생이 오늘 몫을 하고 검사표에 찍힌다", () => {
  let homeworkId = "";
  const settings = {
    start: {
      mode: "round" as const,
      grade: "middle1" as const,
      year: 2025 as const,
      round: 1 as const,
    },
    kind: "original" as const,
    weekdays: [1, 3, 5],
    itemsPerDay: 2,
    startDate: "2026-12-07",
    endDate: "2026-12-31",
    dictationScope: "wrongOnly" as const,
    dictationForm: "basic" as const,
    passMark: 70,
    retryBelowPass: false,
  };

  it("반으로 건다 — 남의 반 · 맞는 문항이 없는 조건은 거절", async () => {
    await rejects(
      service.createHomework(OTHER_TEACHER, {
        classIds: [CLASS],
        studentIds: [],
        settings,
      }),
      404,
      "NOT_FOUND",
    );
    await rejects(
      service.createHomework(TEACHER, {
        classIds: [CLASS],
        studentIds: [],
        settings: { ...settings, kind: "high" },
      }),
      400,
      "VALIDATION_ERROR",
    );
    const created = await service.createHomework(TEACHER, {
      classIds: [CLASS],
      studentIds: [S1],
      settings,
    });
    expect(created).toMatchObject({ students: 2, sequenceLength: 3 });
    homeworkId = created.homeworkId;
    // 12-07(월) i1,i2 · 12-09(수) i3 · 12-14(월) 은 차례가 끝나 빈 날
    expect(
      (await service.homeworkPlan(TEACHER, homeworkId, "2026-12-09")).items,
    ).toMatchObject([{ itemId: SET_ITEMS[2], number: 3, type: "gist" }]);
    await rejects(
      service.getHomework(OTHER_TEACHER, homeworkId),
      404,
      "NOT_FOUND",
    );
    expect((await service.getHomework(TEACHER, homeworkId)).students).toEqual([
      { studentId: S1, name: "학생1", classId: CLASS },
      { studentId: S2, name: "학생2", classId: CLASS },
    ]);
  });

  it("오늘 몫만 열린다 — 받아쓰기는 «틀린 것만», 형은 숙제가 정한 기본형", async () => {
    clock = Date.parse("2026-12-07T01:00:00.000Z");
    const today = await service.today(session(S1));
    expect(today.date).toBe("2026-12-07");
    expect(today.homeworks[0]?.items.map((i) => [i.itemId, i.status])).toEqual([
      [SET_ITEMS[0], "todo"],
      [SET_ITEMS[1], "todo"],
    ]);
    await rejects(
      service.startRun(session(S1), {
        setId: SET.setId,
        itemId: SET_ITEMS[2]!,
        homeworkId,
      }),
      409,
      "NOT_TODAY",
    );
    await rejects(
      service.startRun(session(STRANGER), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        homeworkId,
      }),
      404,
      "NOT_FOUND",
    );
    // 1번: 한 번에 맞힘 → 받아쓰기 없이 끝
    let v = await service.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      homeworkId,
    });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "listened" },
    });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 2 },
    });
    expect(v.phase).toBe("done");
    // 2번: 한 번 틀림 → 기본형 받아쓰기(이미 정해져 고르지 않는다)
    v = await service.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[1]!,
      homeworkId,
    });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "listened" },
    });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 1 },
    });
    for (const sentence of [0, 1, 2])
      v = await service.runCommand(session(S1), v.runId, {
        revision: v.revision,
        event: { type: "heard", sentence },
      });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "retry" },
    });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 3 },
    });
    expect(v.dictation).toMatchObject({ form: "basic", formChoosable: false });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: {
        type: "dictation",
        form: "basic",
        sentences: [
          { index: 0, answers: ["apples"] },
          { index: 1, skipped: true },
        ],
      },
    });
    expect(v.result?.record).toMatchObject({
      dictationScore: 50,
      dictationPassed: false,
    });
    // S2 는 1번만
    let w = await service.startRun(session(S2), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      homeworkId,
    });
    w = await service.runCommand(session(S2), w.runId, {
      revision: w.revision,
      event: { type: "listened" },
    });
    await service.runCommand(session(S2), w.runId, {
      revision: w.revision,
      event: { type: "answer", choice: 2 },
    });
    expect(
      (await service.today(session(S2))).homeworks[0]?.items.map(
        (i) => i.status,
      ),
    ).toEqual(["done", "todo"]);
  });

  it("검사표 — 달력 ○△X · 수행률 · 합격률 · 지난 숙제 안 한 학생", async () => {
    clock = Date.parse("2026-12-10T01:00:00.000Z");
    const sheet = await service.homeworkCheck(TEACHER, homeworkId, "2026-12");
    expect(sheet.dates).toEqual(["2026-12-07", "2026-12-09"]);
    const [s1, s2] = sheet.rows;
    expect(s1).toMatchObject({
      name: "학생1",
      marks: { "2026-12-07": "done", "2026-12-09": "missed" },
      performanceRate: 50,
      firstTryCorrect: 1,
      dictated: 1,
      passed: 0,
      passRate: 0,
      averageScore: 50,
    });
    expect(s2?.marks).toEqual({
      "2026-12-07": "partial",
      "2026-12-09": "missed",
    });
    expect(sheet.lastDue).toEqual({
      date: "2026-12-09",
      missedStudentIds: [S1, S2],
    });
    await rejects(
      service.homeworkCheck(OTHER_TEACHER, homeworkId, "2026-12"),
      404,
      "NOT_FOUND",
    );
  });

  it("취소 — 판 번호가 맞아야 · 취소된 숙제는 오늘 목록에서 빠진다", async () => {
    const hw = await service.getHomework(TEACHER, homeworkId);
    await rejects(
      service.cancelHomework(TEACHER, homeworkId, hw.revision + 1),
      409,
      "CONFLICT",
    );
    await service.cancelHomework(TEACHER, homeworkId, hw.revision);
    clock = Date.parse("2026-12-09T01:00:00.000Z");
    expect((await service.today(session(S1))).homeworks).toEqual([]);
  });
});

describe("실전 — 한 번에 · 취소 없음 · 시각으로 닫힘 · 채점이 기록된다", () => {
  it("시작 → 답 → 창을 닫아도 끝까지 → 채점 · 교사 리포트", async () => {
    clock = Date.parse("2026-12-15T01:00:00.000Z");
    let e = await service.startExam(session(S2), SET.setId);
    expect(e).toMatchObject({ finished: false, total: 3, current: 0 });
    expect(JSON.stringify(e)).not.toContain('"answer"');
    // 끝나지 않은 판이 있으면 새로 시작하지 않는다
    expect((await service.startExam(session(S2), SET.setId)).examId).toBe(
      e.examId,
    );
    await rejects(
      service.examCommand(session(S2), e.examId, {
        revision: e.revision,
        event: { type: "audioEnded" },
      }),
      409,
      "TOO_EARLY",
    );
    e = await service.examCommand(session(S2), e.examId, {
      revision: e.revision,
      event: { type: "answer", choice: 2 },
    });
    tick(30);
    e = await service.examCommand(session(S2), e.examId, {
      revision: e.revision,
      event: { type: "audioEnded" },
    });
    e = await service.examCommand(session(S2), e.examId, {
      revision: e.revision,
      event: { type: "next" },
    });
    expect(e.current).toBe(1);
    tick(600);
    e = await service.getExam(session(S2), e.examId);
    expect(e.finished).toBe(true);
    expect(e.grade).toMatchObject({
      total: 3,
      correct: 1,
      unanswered: 2,
      score: 33,
    });
    expect(e.grade?.answers[SET_ITEMS[0]!]).toBe(2);
    await rejects(
      service.examCommand(session(S2), e.examId, {
        revision: e.revision,
        event: { type: "answer", choice: 1 },
      }),
      409,
      "FINISHED",
    );
    await rejects(service.getExam(session(S1), e.examId), 404, "NOT_FOUND");

    const report = await service.studentRoundReport(TEACHER, S2, SET.setId);
    expect(report.exams).toMatchObject([{ score: 33, correct: 1, total: 3 }]);
    expect(report.report.items[0]).toMatchObject({
      runs: 1,
      record: { firstTryCorrect: true },
    });
    await rejects(
      service.studentRoundReport(TEACHER, STRANGER, SET.setId),
      404,
      "NOT_FOUND",
    );
  });
});

describe("저장소", () => {
  it("표가 없으면 503 — 다른 실패는 그대로", async () => {
    const empty = new PGlite();
    const bare: PracticeDatabase = {
      query: <T extends object>(sql: string, values?: readonly unknown[]) =>
        bindPrismaPglite(empty)
          .query<T>(sql, values)
          .catch(practiceDatabaseError),
      transaction: (run) =>
        empty
          .transaction((tx) => run(bindPrismaPglite(tx)))
          .catch(practiceDatabaseError),
    };
    const s = createPracticeService({
      db: bare,
      access,
      catalog: memoryPracticeCatalog([SET]),
    });
    await expect(s.today(session(S1))).rejects.toBeInstanceOf(
      PracticeUnavailableError,
    );
    await expect(bare.query("SELECT 1/0")).rejects.not.toBeInstanceOf(
      PracticeUnavailableError,
    );
    await empty.close();
  });

  it("연습 코드의 SQL 매개변수는 모두 형을 적는다", () => {
    const root = "src/lib/english/listening/practice";
    const BARE = /\$(?:\d+|\$\{[^}]+\})(?!\d|::)/g;
    // 자가 눈멀지 않았는지 먼저 — 형 없는 자리는 잡고, 형 있는 자리는 놓는다
    expect("id = $1 AND x = $${first} AND y = $12".match(BARE)).toEqual([
      "$1",
      "$${first}",
      "$12",
    ]);
    expect(
      "id = $1::uuid AND x = $${first + 1}::uuid AND y = $12::int".match(BARE),
    ).toBeNull();
    const missing: string[] = [];
    for (const file of readdirSync(root).filter((f) => f.endsWith(".ts")))
      for (const match of readFileSync(`${root}/${file}`, "utf8").matchAll(
        BARE,
      ))
        missing.push(`${file}: ${match[0]}`);
    expect(missing).toEqual([]);
  });
});
