// @vitest-environment node
/**
 * 듣기평가 연습 — 원장님이 Wire 를 추천안대로 고르신 결정(2026-12-11 · 학생 B · 교사 A + D 의 A4)을 속이 지키는지.
 * 서비스 시험과 같은 바탕(초안 SQL · PGlite · Prisma 6 형). 문항마다 대본이 달라야 «다른 문항의 글»을 잴 수 있어
 * 세 문항의 대본을 서로 다르게 한 세트를 쓴다.
 *
 *  1 받아쓰기는 서일처럼 글자마다 — 답을 낸 뒤(받아쓰기 단계)에만 그 문항의 문장 글 · 끝낸 것은 서버가 전체 글로 다시
 *  2 받아쓰기 꼴 · 범위 — 숙제는 교사가 · 혼자 연습은 학생이 회차를 시작할 때 한 번(범위는 모든 문항)
 *  3 70 미만 — 숙제는 설정(다시 / 넘김) · 혼자 연습은 «미달» 기록만
 *  5 늦은 숙제 — 기한 뒤 7일까지 받고 따로 표시 · 그동안 혼자 연습은 닫힌 그대로
 *  6 검사표 — 기본 기간은 달력 한 달 · 오늘은 셈에서 뺀다 · 받아쓰기 없음이면 합격률 없음
 *  7 실전처럼 — 문항마다 한 번 듣기 · 결과는 몇 번이든 · 틀린 문항을 연습으로 · 점수에 등급 이름 없음
 *  8 학생 리포트(A4) — 검사표와 같은 원천의 읽기 API
 */
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  practicePglite,
  rejects,
  SET,
  studentSession as session,
  uuid,
} from "../helpers/listeningPracticeFixture";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import type { ScopeViewer } from "@/lib/ownerScope";

const SCRIPTS = [
  ["Do you like apples?", "I bought a new backpack yesterday.", "Yes, it is."],
  ["Where is the station?", "Turn left at the bakery.", "Thank you."],
  ["The concert starts at seven.", "We should leave early tonight.", "Okay."],
];
const WIRE: ListeningPracticeSet = {
  ...SET,
  setId: uuid(60),
  items: SET.items.map((item, i) => ({
    ...item,
    itemId: uuid(160 + i),
    sentences: item.sentences.map((x) => ({
      ...x,
      en: SCRIPTS[i]![x.index]!,
      ko: `${i + 1}번 ${x.index + 1}문장 해석`,
    })),
  })),
};
const ITEMS = WIRE.items.map((i) => i.itemId);
/** 문항마다 그 문항에만 있는 낱말 */
const OWN_WORDS = [
  ["apples", "backpack", "yesterday"],
  ["station", "bakery", "Thank"],
  ["concert", "seven", "tonight"],
];
const othersOf = (i: number) => OWN_WORDS.filter((_, k) => k !== i).flat();
/** 받아쓰기 답(글자 목록) · 1번 대본 낱말 — 학생이 고른 답 칸 `answers`(번호 목록)와 가른다 */
const DICTATION_LEAK = /apples|yesterday|"answers":\["/;

const TEACHER = uuid(1);
const OTHER = uuid(2);
const BRANCH = uuid(3);
const S1 = uuid(11);
const S2 = uuid(12);
const S3 = uuid(13);
const S4 = uuid(14);
const STRANGER = uuid(15);
const NAMES: Record<string, string> = {
  [S1]: "학생1",
  [S2]: "학생2",
  [S3]: "학생3",
  [S4]: "학생4",
};
const viewers = new Map<string, ScopeViewer>([
  [TEACHER, { id: TEACHER, branchId: BRANCH }],
  [OTHER, { id: OTHER, branchId: BRANCH }],
]);
const access: PracticeAccess = {
  teacher: async (userId) => {
    const viewer = viewers.get(userId);
    if (!viewer) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer,
      branchName: async () => null,
      classStudentIds: async () => null,
      students: async (wanted) =>
        wanted
          .filter((id) => id in NAMES)
          .map((id) => ({ id, name: NAMES[id]! })),
    };
  },
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: TEACHER,
    branchId: BRANCH,
  }),
};

let pg: PGlite;
let db: PracticeDatabase;
let clock = 0;
let ids = 3000;
const at = (iso: string) => {
  clock = Date.parse(iso);
};
const tick = (seconds: number) => {
  clock += seconds * 1000;
};
const service = createPracticeService({
  db: {
    query: (sql, values) => db.query(sql, values),
    transaction: (run) => db.transaction(run),
  },
  access,
  catalog: memoryPracticeCatalog([WIRE]),
  now: () => new Date(clock),
  newId: () => uuid(ids++),
  // 옛 흐름(다시 듣기 · 다시 풀기)의 판 — 운영의 새 학생 판은 수정안이다(원장님 2026-12-22 · `listeningPracticeStudentRevised.test.ts`)
  flow: "original",
  // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
  selfPractice: true,
});
let requests = 600;
const homework = (studentIds: string[], over: Record<string, unknown> = {}) =>
  service.createHomework(TEACHER, {
    requestId: uuid(requests++),
    classIds: [],
    studentIds,
    settings: {
      start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
      kind: "original",
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      itemsPerDay: 1,
      startDate: "2027-02-01",
      endDate: "2027-02-28",
      dictationScope: "none",
      dictationForm: "basic",
      passMark: 70,
      retryBelowPass: false,
      afterRounds: "nextLevel",
      ...over,
    } as never,
  });

type RunView = Awaited<ReturnType<typeof service.startRun>>;
/** 듣고 고른다 — 틀린 답이면(또는 다시 듣기 중이면) 문장을 다 듣고 문제로 돌아간다 */
async function answer(studentId: string, v: RunView, choices: number[]) {
  const s = session(studentId);
  if (v.phase === "listen") {
    tick(30);
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "listened" },
    });
  }
  for (const choice of choices) {
    if (v.phase === "practice") v = await hearAll(studentId, v);
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "answer", choice },
    });
  }
  return v;
}
async function hearAll(studentId: string, v: RunView) {
  const s = session(studentId);
  {
    for (const sentence of [0, 1, 2]) {
      tick(3);
      v = await service.runCommand(s, v.runId, {
        revision: v.revision,
        event: { type: "heard", sentence },
      });
    }
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "retry" },
    });
  }
  return v;
}

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [TEACHER, OTHER],
    branches: [BRANCH],
    classes: [],
    students: [S1, S2, S3, S4, STRANGER],
  }));
});
afterAll(() => pg.close());

describe("1 받아쓰기 — 서일처럼 글자마다(틀린 글자는 화면이 안 받는다)", () => {
  it("답을 내기 전에는 빈칸 답이 없고, 받아쓰기 단계에는 그 문항의 것만 — 다른 문항의 글은 어느 단계에도 없다", async () => {
    at("2027-02-16T01:00:00.000Z");
    const s = session(S3);
    let v = await service.startRun(s, {
      setId: WIRE.setId,
      itemId: ITEMS[0]!,
      dictationForm: "basic",
    });
    const seen: unknown[] = [v];
    expect(v.dictation).toBeNull();
    expect(JSON.stringify(v)).not.toMatch(DICTATION_LEAK);
    tick(30);
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "listened" },
    });
    seen.push(v);
    expect(JSON.stringify(v)).not.toMatch(DICTATION_LEAK);
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 1 },
    });
    seen.push(v);
    // 다시 듣기 — 영문은 보이되 받아쓰기 답(빈칸 차례의 답)은 아직
    expect(v.phase).toBe("practice");
    expect(v.dictation).toBeNull();
    expect(JSON.stringify(v)).not.toMatch(/"answers":\["/);
    v = await answer(S3, v, [2]);
    seen.push(v);
    expect(v.phase).toBe("dictation");
    expect(v.dictation?.form).toBe("basic");
    expect(v.dictation?.sheet?.map((x) => x.answers)).toEqual([
      ["apples"],
      ["yesterday"],
      [],
    ]);
    expect(v.dictation?.sheet?.[0]?.parts).toEqual([
      { kind: "text", text: "Do you like " },
      { kind: "blank", slot: 0, letters: 6 },
      { kind: "text", text: "?" },
    ]);
    // 다시 읽어도 같다
    seen.push(await service.getRun(s, v.runId));
    for (const view of seen) {
      const json = JSON.stringify(view);
      for (const word of othersOf(0)) expect(json).not.toContain(word);
    }
  });

  it("실전 중에는 그 회차의 받아쓰기 판도 못 읽는다(EXAM_OPEN) · 실전 화면에는 대본 글이 없다 · 끝낸 받아쓰기는 서버가 전체 글로 다시 견준다", async () => {
    at("2027-02-17T01:00:00.000Z");
    const s = session(S3);
    // 앞 시험에서 받아쓰기 단계에 둔 판 — 같은 문항을 다시 열면 그 판이 온다
    let v = await service.startRun(s, {
      setId: WIRE.setId,
      itemId: ITEMS[0]!,
      dictationForm: "basic",
    });
    expect(v.phase).toBe("dictation");
    let exam = await service.startExam(s, WIRE.setId);
    const views: unknown[] = [exam];
    const error = await rejects(service.getRun(s, v.runId), 409, "EXAM_OPEN");
    expect(error.detail).toBeUndefined();
    expect(error.message).not.toContain("apples");
    await rejects(
      service.runCommand(s, v.runId, {
        revision: v.revision,
        event: {
          type: "dictation",
          form: "basic",
          sentences: [{ index: 0, answers: ["apples"] }],
        },
      }),
      409,
      "EXAM_OPEN",
    );
    exam = await service.examCommand(s, exam.examId, {
      revision: exam.revision,
      event: { type: "played", index: 0 },
    });
    views.push(exam);
    tick(600);
    views.push(await service.getExam(s, exam.examId));
    for (const view of views) {
      const json = JSON.stringify(view);
      for (const word of OWN_WORDS.flat()) expect(json).not.toContain(word);
    }
    // 실전이 끝나면 다시 열린다 — 화면이 보낸 글이 틀렸으면(«applez») 그 문장은 0
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: {
        type: "dictation",
        form: "basic",
        sentences: [
          { index: 0, answers: ["applez"] },
          { index: 1, answers: ["yesterday"] },
        ],
      },
    });
    expect(v.result?.dictation).toMatchObject({
      score: 50,
      sentences: [
        { index: 0, correct: false, slots: [false] },
        { index: 1, correct: true },
        { index: 2, scored: false },
      ],
    });
    // 혼자 연습은 미달이어도 다시 없이 끝 — 기록에 «미달»
    expect(v.phase).toBe("done");
    expect(v.result?.record).toMatchObject({
      dictationScore: 50,
      dictationPassed: false,
    });
  });
});

describe("2 받아쓰기 꼴 · 범위", () => {
  it("혼자 연습은 회차를 시작할 때 고른 형 — 고르지 않으면 400 · 범위는 모든 문항(한 번에 맞혀도 받아쓰기)", async () => {
    at("2027-02-18T01:00:00.000Z");
    const s = session(S2);
    await rejects(
      service.startRun(s, { setId: WIRE.setId, itemId: ITEMS[1]! }),
      400,
      "VALIDATION_ERROR",
    );
    const v = await answer(
      S2,
      await service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[1]!,
        dictationForm: "advanced",
      }),
      [3],
    );
    expect(v.wrongCount).toBe(0);
    expect(v.phase).toBe("dictation");
    expect(v.dictation).toMatchObject({ form: "advanced" });
    expect(v.dictation).not.toHaveProperty("formChoosable");
    expect(v.dictation?.sheet?.[0]?.answers).toEqual([
      "Where",
      "is",
      "the",
      "station",
    ]);
  });

  it("숙제는 교사가 정한 형 — 학생이 보낸 형은 쓰지 않는다", async () => {
    at("2027-02-01T01:00:00.000Z");
    const hw = await homework([S2], {
      dictationScope: "all",
      dictationForm: "advanced",
    });
    const v = await answer(
      S2,
      await service.startRun(session(S2), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId: hw.homeworkId,
        dictationForm: "basic",
      }),
      [2],
    );
    expect(v.dictation?.form).toBe("advanced");
  });
});

describe("3 70 미만 — 숙제는 설정대로", () => {
  it("«미달이면 다시» — 받아쓰기 단계에 남고, 합격하면 끝 · 처음 점수는 따로 남아 검사표가 «다시 해서 합격»으로 센다", async () => {
    at("2027-02-01T02:00:00.000Z");
    const hw = await homework([S4], {
      dictationScope: "all",
      retryBelowPass: true,
    });
    const s = session(S4);
    let v = await answer(
      S4,
      await service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId: hw.homeworkId,
      }),
      [2],
    );
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: {
        type: "dictation",
        form: "basic",
        sentences: [
          { index: 0, skipped: true },
          { index: 1, skipped: true },
        ],
      },
    });
    expect(v.phase).toBe("dictation");
    expect(v.dictation).toMatchObject({ attempts: 1, lastScore: 0 });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: {
        type: "dictation",
        form: "basic",
        sentences: [
          { index: 0, answers: ["apples"] },
          { index: 1, answers: ["yesterday"] },
        ],
      },
    });
    expect(v.phase).toBe("done");
    expect(v.result?.record).toMatchObject({
      dictationScore: 100,
      dictationPassed: true,
      dictationFirstScore: 0,
      dictationFirstPassed: false,
      dictationAttempts: 2,
    });
    at("2027-02-02T01:00:00.000Z");
    const sheet = await service.homeworkCheck(TEACHER, hw.homeworkId);
    expect(sheet.rows[0]).toMatchObject({
      dueDays: 1,
      doneDays: 1,
      passFirstDays: 0,
      passRetryDays: 1,
      passRate: 0,
      averageScore: 0,
    });
  });
});

describe("5 · 6 늦은 숙제와 검사표", () => {
  let homeworkId = "";
  it("기한 뒤 7일까지 받는다 — 오늘 목록에 늦은 몫 · 앞날은 NOT_TODAY · 8일째는 LATE_CLOSED · 그동안 혼자 연습은 닫힌 그대로", async () => {
    at("2027-02-01T00:30:00.000Z");
    homeworkId = (await homework([S1])).homeworkId;
    // 02-01 → 1번 · 02-02 → 2번 · 02-03 → 3번
    at("2027-02-03T01:00:00.000Z");
    const s = session(S1);
    let today = await service.today(s);
    expect(today.homeworks[0]?.items.map((i) => i.itemId)).toEqual([ITEMS[2]]);
    expect(
      today.homeworks[0]?.late.map((d) => [
        d.date,
        d.items.map((i) => [i.itemId, i.status]),
      ]),
    ).toEqual([
      ["2027-02-01", [[ITEMS[0], "todo"]]],
      ["2027-02-02", [[ITEMS[1], "todo"]]],
    ]);
    // 늦은 몫도 숙제다 — 끝내기 전에는 혼자 연습이 닫혀 있다
    await rejects(
      service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[1]!,
        dictationForm: "basic",
      }),
      409,
      "HOMEWORK_FIRST",
    );
    await rejects(
      service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId,
        homeworkDate: "2027-02-04",
      }),
      409,
      "NOT_TODAY",
    );
    // 앞날 몫은 그날 계획에 든 문항이어도 미리 못 연다(위의 02-04 는 계획이 비어 이 줄을 못 잰다)
    // (받아쓰기 «전부» — 8 의 리포트 시험이 고르는 «받아쓰기 없음» 숙제와 갈라 둔다)
    const ahead = await homework([S2], {
      startDate: "2027-02-05",
      endDate: "2027-02-05",
      dictationScope: "all",
    });
    expect(
      (await service.homeworkPlan(TEACHER, ahead.homeworkId, "2027-02-05"))
        .items[0],
    ).toMatchObject({ itemId: ITEMS[0] });
    await rejects(
      service.startRun(session(S2), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId: ahead.homeworkId,
        homeworkDate: "2027-02-05",
      }),
      409,
      "NOT_TODAY",
    );
    await rejects(
      service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[1]!,
        homeworkId,
        homeworkDate: "2027-02-01",
      }),
      409,
      "NOT_TODAY",
    );
    // 02-01 몫을 이틀 늦게 · 오늘 몫은 한 번 틀리고
    const late = await answer(
      S1,
      await service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId,
        homeworkDate: "2027-02-01",
      }),
      [2],
    );
    expect(late).toMatchObject({ phase: "done", homeworkDate: "2027-02-01" });
    await answer(
      S1,
      await service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[2]!,
        homeworkId,
      }),
      [4, 1],
    );
    today = await service.today(s);
    expect(today.homeworks[0]?.items.map((i) => i.status)).toEqual(["done"]);
    expect(today.homeworks[0]?.late.map((d) => d.date)).toEqual(["2027-02-02"]);

    // 02-09 = 02-02 의 7일 뒤 — 아직 받는다. 02-01 은 8일째라 닫혔다
    at("2027-02-09T01:00:00.000Z");
    await rejects(
      service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId,
        homeworkDate: "2027-02-01",
      }),
      409,
      "LATE_CLOSED",
    );
    const open = await service.startRun(s, {
      setId: WIRE.setId,
      itemId: ITEMS[1]!,
      homeworkId,
      homeworkDate: "2027-02-02",
    });
    expect(open.phase).toBe("listen");
    // 02-10 — 시작한 판도 기한 뒤 8일째에는 받지 않는다 · 이제 혼자 연습은 열린다
    at("2027-02-10T01:00:00.000Z");
    await rejects(
      service.runCommand(s, open.runId, {
        revision: open.revision,
        event: { type: "listened" },
      }),
      409,
      "LATE_CLOSED",
    );
    expect(
      (
        await service.startRun(s, {
          setId: WIRE.setId,
          itemId: ITEMS[1]!,
          dictationForm: "basic",
        })
      ).phase,
    ).toBe("listen");
  });

  it("검사표 — 기본은 이번 달 · 늦음 표시 · 오늘은 셈에서 뺀다 · 받아쓰기 없음이면 합격률 대신 한 번에 맞힘", async () => {
    at("2027-02-10T02:00:00.000Z");
    const sheet = await service.homeworkCheck(TEACHER, homeworkId);
    expect(sheet).toMatchObject({
      month: "2027-02",
      dictationScope: "none",
      passMark: 70,
      dates: ["2027-02-01", "2027-02-02", "2027-02-03"],
    });
    expect(sheet.rows[0]).toMatchObject({
      name: "학생1",
      marks: {
        "2027-02-01": "done",
        "2027-02-02": "missed",
        "2027-02-03": "done",
      },
      late: {
        "2027-02-01": true,
        "2027-02-02": false,
        "2027-02-03": false,
      },
      dueDays: 3,
      doneDays: 2,
      lateDays: 1,
      performanceRate: 67,
      itemsDone: 2,
      firstTryCorrect: 1,
      firstTryRate: 50,
      passRate: null,
    });
    expect(
      (await service.homeworkCheck(TEACHER, homeworkId, "2027-02")).rows,
    ).toEqual(sheet.rows);
  });
});

describe("7 실전처럼", () => {
  it("문항마다 한 번 듣기 · 결과는 몇 번이든 · 틀린 문항을 연습으로 잇는다 · 점수에 등급 이름이 없다", async () => {
    at("2027-02-15T01:00:00.000Z");
    const s = session(S2);
    let e = await service.startExam(s, WIRE.setId);
    await rejects(
      service.examCommand(s, e.examId, {
        revision: e.revision,
        event: { type: "audioEnded", index: 0 },
      }),
      409,
      "NOT_PLAYED",
    );
    e = await service.examCommand(s, e.examId, {
      revision: e.revision,
      event: { type: "played", index: 0 },
    });
    expect(e.step).toMatchObject({ played: true, audioEnded: false });
    await rejects(
      service.examCommand(s, e.examId, {
        revision: e.revision,
        event: { type: "played", index: 0 },
      }),
      409,
      "ALREADY_PLAYED",
    );
    for (const [index, choice] of [
      [0, 5],
      [1, 3],
    ] as const) {
      if (index)
        e = await service.examCommand(s, e.examId, {
          revision: e.revision,
          event: { type: "played", index },
        });
      e = await service.examCommand(s, e.examId, {
        revision: e.revision,
        event: { type: "answer", index, itemId: ITEMS[index]!, choice },
      });
      tick(30);
      e = await service.examCommand(s, e.examId, {
        revision: e.revision,
        event: { type: "audioEnded", index },
      });
      e = await service.examCommand(s, e.examId, {
        revision: e.revision,
        event: { type: "next", index },
      });
    }
    expect(e.wrong).toBeNull();
    tick(600);
    const results = [];
    for (let k = 0; k < 3; k++)
      results.push(await service.getExam(s, e.examId));
    for (const r of results) {
      expect(r).toMatchObject({
        finished: true,
        revision: results[0]!.revision,
      });
      expect(r.grade).toMatchObject({ score: 33, correct: 1, total: 3 });
      expect(JSON.stringify(r)).not.toMatch(/band|중2|middle2/);
    }
    expect(results[0]!.wrong).toEqual([
      { itemId: ITEMS[0], setId: WIRE.setId, number: 1, type: "reply" },
      { itemId: ITEMS[2], setId: WIRE.setId, number: 3, type: "gist" },
    ]);
    // «틀린 문항 연습하기» — 실전의 틀림(안 고른 3번도)을 «첫 번째 틀림»으로 이어받는다(원장님 2026-12-11 Hi-fi 세부)
    const runs: RunView[] = [];
    for (const w of results[0]!.wrong!) {
      const v = await service.startRun(s, {
        setId: WIRE.setId,
        itemId: w.itemId,
        dictationForm: "basic",
        fromExamId: e.examId,
      });
      // 다시 듣기부터(학생 Hi-fi 최종 17 · 검토 B1)
      expect(v).toMatchObject({
        phase: "practice",
        wrongCount: 1,
        practice: { round: 1, heard: [], translationAllowed: false },
      });
      runs.push(v);
    }
    // 문장을 다 듣고 문제로 — 연습에서 한 번 더 틀리면 해석을 켤 수 있다
    let v = runs[0]!;
    for (const sentence of [0, 1, 2]) {
      tick(3);
      v = await service.runCommand(s, v.runId, {
        revision: v.revision,
        event: { type: "heard", sentence },
      });
    }
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "retry" },
    });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 1 },
    });
    expect(v.practice).toMatchObject({ round: 2, translationAllowed: true });
    v = await service.runCommand(s, v.runId, {
      revision: v.revision,
      event: { type: "translation", on: true },
    });
    expect(v.practice?.sentences[0]?.ko).toBe("1번 1문장 해석");
    // 맞힌 문항 · 남의 실전으로는 잇지 못한다
    await rejects(
      service.startRun(s, {
        setId: WIRE.setId,
        itemId: ITEMS[1]!,
        dictationForm: "basic",
        fromExamId: e.examId,
      }),
      409,
      "NOT_WRONG",
    );
    // 남의 실전 — 판도 실전도 없는 학생으로(S3 는 1절의 실전이 읽기만 받아 «열린» 채로 남아 있고, 이 시험의 시계가 그보다 이르다)
    await rejects(
      service.startRun(session(STRANGER), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        dictationForm: "basic",
        fromExamId: e.examId,
      }),
      404,
      "NOT_FOUND",
    );
  });
});

describe("8 학생 리포트(A4) — 화면과 같은 원천", () => {
  it("숙제 칸은 검사표의 그 학생 줄과 같다 · 날마다 · 회차 · 유형 · 다시 들은 문장 글 · 실전 점수", async () => {
    // 학생1 — 5 · 6 의 숙제(02-01 늦게 · 02-03 한 번 틀림) + 실전 한 판
    at("2027-02-20T01:00:00.000Z");
    const e = await service.startExam(session(S1), WIRE.setId);
    tick(600);
    await service.getExam(session(S1), e.examId);
    at("2027-02-21T01:00:00.000Z");
    const [hw] = await service
      .listHomeworks(TEACHER)
      .then((list) => list.filter((h) => h.settings.dictationScope === "none"));
    const report = await service.studentReport(TEACHER, S1, {
      from: "2027-02-01",
      to: "2027-02-28",
      homeworkId: hw!.homeworkId,
    });
    const row = (await service.homeworkCheck(TEACHER, hw!.homeworkId)).rows[0]!;
    // 검사표 줄에서 학생 칸 · 달력을 뺀 나머지가 리포트의 숙제 칸
    const summary = Object.fromEntries(
      Object.entries(row).filter(
        ([k]) => !["studentId", "name", "marks", "late"].includes(k),
      ),
    );
    expect(report.homework).toEqual(summary);
    expect(report).toMatchObject({
      student: { id: S1, name: "학생1" },
      period: { from: "2027-02-01", to: "2027-02-28" },
    });
    expect(report.days.map((d) => [d.date, d.mark, d.late])).toEqual([
      ["2027-02-01", "done", true],
      ["2027-02-02", "missed", false],
      ["2027-02-03", "done", false],
    ]);
    expect(report.rounds).toEqual([
      {
        setId: WIRE.setId,
        grade: "middle2",
        year: 2026,
        round: 2,
        kind: "original",
        done: 2,
        firstTryCorrect: 1,
        sentencePlays: 3,
        averageScore: null,
      },
    ]);
    expect(report.byType).toEqual({
      reply: { done: 1, firstTryCorrect: 1 },
      gist: { done: 1, firstTryCorrect: 0 },
    });
    expect(report.replayed[0]).toMatchObject({
      itemId: ITEMS[2],
      number: 3,
      type: "gist",
      sentence: 0,
      plays: 1,
      speaker: "M",
      en: "The concert starts at seven.",
    });
    // 창을 닫고 떠난 실전 — 읽기가 저장하지 않아도 «시간 끝»으로 든다(검토 F2) · 학년은 싣지 않는다(검토 S4)
    expect(report.exams).toEqual([
      expect.objectContaining({
        examId: e.examId,
        setId: WIRE.setId,
        score: 0,
        correct: 0,
        total: 3,
        timeUp: true,
      }),
    ]);
    expect(report.exams[0]).not.toHaveProperty("grade");
    expect(JSON.stringify(report.exams)).not.toMatch(/band|middle2/);
    // 기간을 안 주면 지난달(학원 날짜 — 검토 B3 · 월 1회 인쇄)
    expect((await service.studentReport(TEACHER, S1, {})).period).toEqual({
      from: "2027-01-01",
      to: "2027-01-31",
    });
  });

  it("볼 수 없는 학생 · 범위 밖 숙제는 404 — 범위 밖 숙제는 숙제 칸에 들지 않는다", async () => {
    at("2027-02-21T02:00:00.000Z");
    await rejects(
      service.studentReport(TEACHER, STRANGER, {}),
      404,
      "NOT_FOUND",
    );
    const [hw] = await service.listHomeworks(TEACHER);
    await rejects(
      service.studentReport(OTHER, S1, { homeworkId: hw!.homeworkId }),
      404,
      "NOT_FOUND",
    );
    const theirs = await service.studentReport(OTHER, S1, {});
    expect(theirs.homeworks).toEqual([]);
    expect(theirs.homework.dueDays).toBe(0);
    await rejects(
      service.studentReport(TEACHER, S1, {
        from: "2027-03-01",
        to: "2027-02-01",
      }),
      400,
      "VALIDATION_ERROR",
    );
  });
});
