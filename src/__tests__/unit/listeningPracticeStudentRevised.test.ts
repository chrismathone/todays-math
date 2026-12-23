// @vitest-environment node
/**
 * 듣기평가 연습 — 실제 학생의 판은 수정안이다(원장님 2026-12-22 «수정안으로 바꾸기»).
 *
 * 서버가 정한다 — 학생 화면이 무엇을 보내든 새로 여는 학생의 판(혼자 연습 · 숙제 · 실전의 틀린 문항 연습)은 모두
 * `ItemFlowPolicy.revised`(듣는 동안 문제 · 맞히면 끝 · 틀리면 곧장 받아쓰기 · 해석을 처음부터 · 기본형만)로 연다.
 * 이미 적힌 판은 적힌 정책 그대로다(옮기지 않는다). 옛 흐름 코드는 남고 `flow: "original"` 로만 판을 연다.
 */
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  practicePglite,
  SET,
  SET_ITEMS,
  studentSession as session,
  uuid,
} from "../helpers/listeningPracticeFixture";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";

const TEACHER = uuid(1);
const BRANCH = uuid(3);
const CLASS = uuid(4);
const S1 = uuid(11);
const S2 = uuid(12);
const S3 = uuid(13);
const S4 = uuid(14);

let pg: PGlite;
let db: PracticeDatabase;
let clock = Date.parse("2026-12-14T01:00:00.000Z"); // 학원 날짜 2026-12-14(월)
let ids = 3000;
const access: PracticeAccess = {
  teacher: async (userId) => {
    if (userId !== TEACHER) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer: { id: userId, branchId: BRANCH },
      branchName: async () => null,
      classStudentIds: async (classId) =>
        classId === CLASS ? [S1, S2, S3] : null,
      students: async (wanted) =>
        wanted
          .filter((id) => [S1, S2, S3, S4].includes(id))
          .map((id) => ({ id, name: "학생" })),
    };
  },
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: TEACHER,
    branchId: BRANCH,
  }),
};
/** PGlite 는 `beforeAll` 에서 선다 — 부를 때 읽는다 */
const lazyDb: PracticeDatabase = {
  query: (sql, values) => db.query(sql, values),
  transaction: (run) => db.transaction(run),
};
const deps = () => ({
  db: lazyDb,
  access,
  catalog: memoryPracticeCatalog([SET]),
  now: () => new Date(clock),
  newId: () => uuid(ids++),
});
/**
 * 운영과 같은 흐름 — 흐름을 따로 주지 않는다. 혼자 연습 · 실전의 판도 수정안인지 보려고 숙제 밖의 판을 연다(운영의 학생은
 * 배정된 숙제만 — `listeningPracticeHomeworkOnly.test.ts`)
 */
const service = createPracticeService({ ...deps(), selfPractice: true });
/** 옛 흐름으로 판을 연다 — 이미 적힌 옛 판을 짓는 데만 */
const original = createPracticeService({
  ...deps(),
  flow: "original",
  selfPractice: true,
});
const tick = (seconds: number) => {
  clock += seconds * 1000;
};

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [TEACHER],
    branches: [BRANCH],
    classes: [CLASS],
    students: [S1, S2, S3, S4],
  }));
});
afterAll(() => pg.close());

describe("혼자 연습 — 학생의 새 판은 수정안", () => {
  it("심화형을 골라 와도 기본형 수정안 판 · 듣는 동안 문제와 보기 · 정답 · 대본은 없다", async () => {
    const v = await service.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      dictationForm: "advanced",
    });
    expect(v.revised).toBe(true);
    expect(v.phase).toBe("listen");
    expect(v.dictationForm).toBe("basic");
    expect(v.question?.stemKo).toBe("1번 발문");
    expect(v.question?.choices).toHaveLength(5);
    const text = JSON.stringify(v);
    expect(text).not.toContain("apples");
    expect(text).not.toContain("사과");
    expect(text).not.toMatch(/correctAnswer|"answer"/);
    // 받아쓰기 답(빈칸 차례의 답)은 답을 낸 뒤 받아쓰기 단계에서만
    expect(v.dictation).toBeNull();
    expect(text).not.toMatch(/"answers":\["/);
  });

  it("듣는 도중 틀리면 곧장 받아쓰기(해석이 처음부터) · 다시 듣기는 없다 · 받아쓰기 뒤 끝", async () => {
    let v = await service.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[1]!,
      dictationForm: "basic",
    });
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 1 },
    });
    expect(v.phase).toBe("dictation");
    expect(v.practice).toBeNull();
    expect(v.wrongCount).toBe(1);
    expect(v.dictation?.form).toBe("basic");
    expect(v.dictation?.sheet.map((s) => s.ko)).toEqual([
      "사과 좋아해?",
      "어제 새 가방을 샀어.",
      "응, 그래.",
    ]);
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: {
        type: "dictation",
        form: "basic",
        sentences: v.dictation!.sheet.map((s) => ({
          index: s.index,
          answers: s.answers,
        })),
      },
    });
    expect(v.phase).toBe("done");
    expect(v.result?.record).toMatchObject({
      firstTryCorrect: false,
      wrongCount: 1,
      sentencePlays: 0,
      dictationForm: "basic",
      dictationScore: 100,
    });
  });

  it("맞히면 받아쓰기 없이 끝", async () => {
    let v = await service.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[2]!,
      dictationForm: "basic",
    });
    tick(3);
    v = await service.runCommand(session(S1), v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 1 },
    });
    expect(v.phase).toBe("done");
    expect(v.result?.record).toMatchObject({
      firstTryCorrect: true,
      dictationAttempts: 0,
    });
  });
});

describe("숙제 — 교사의 형 · 다시 듣기 설정과 상관없이 수정안", () => {
  let homeworkId = "";
  it("심화형 · 전부 · 저절로 넘어가기 숙제도 판은 기본형 수정안 · 오늘 몫의 설정 줄은 학생이 실제로 하는 것", async () => {
    clock = Date.parse("2026-12-13T01:00:00.000Z");
    const created = await service.createHomework(TEACHER, {
      requestId: uuid(800),
      classIds: [],
      studentIds: [S2],
      settings: {
        start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
        kind: "original",
        weekdays: [1, 2, 3, 4, 5],
        itemsPerDay: 2,
        startDate: "2026-12-14",
        endDate: "2026-12-31",
        dictationScope: "all",
        dictationForm: "advanced",
        passMark: 80,
        retryBelowPass: true,
        afterRounds: "stop",
        relistenAdvance: "auto",
      },
    });
    homeworkId = created.homeworkId;
    clock = Date.parse("2026-12-14T01:00:00.000Z");
    const today = await service.today(session(S2));
    // 수정안 받아쓰기는 맞힐 때까지 되풀이해 늘 100점이다 — «80 미만 다시»는 학생에게 일어나지 않으니 줄에 싣지 않는다
    expect(today.homeworks[0]?.policy).toMatchObject({
      dictationScope: "wrongOnly",
      dictationForm: "basic",
      passMark: 80,
      retryBelowPass: false,
    });
    let v = await service.startRun(session(S2), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      homeworkId,
    });
    expect(v.revised).toBe(true);
    expect(v.dictationForm).toBe("basic");
    expect(v.question).not.toBeNull();
    v = await service.runCommand(session(S2), v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 5 },
    });
    expect(v.phase).toBe("dictation");
    expect(v.dictation).toMatchObject({ form: "basic", passMark: 80 });
  });
});

describe("실전의 틀린 문항 연습 — 곧장 받아쓰기부터", () => {
  it("실전에서 틀린 문항을 이은 판은 틀린 횟수 1 · 받아쓰기부터 · 기본형", async () => {
    clock = Date.parse("2026-12-20T01:00:00.000Z");
    let e = await service.startExam(session(S3), SET.setId);
    e = await service.examCommand(session(S3), e.examId, {
      revision: e.revision,
      event: { type: "played", index: 0 },
    });
    e = await service.examCommand(session(S3), e.examId, {
      revision: e.revision,
      event: { type: "answer", index: 0, itemId: SET_ITEMS[0]!, choice: 4 },
    });
    tick(1_200);
    e = await service.getExam(session(S3), e.examId);
    expect(e.finished).toBe(true);
    expect(e.wrong?.map((w) => w.itemId)).toContain(SET_ITEMS[0]);
    const v = await service.startRun(session(S3), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      dictationForm: "advanced",
      fromExamId: e.examId,
    });
    expect(v.revised).toBe(true);
    expect(v.phase).toBe("dictation");
    expect(v.wrongCount).toBe(1);
    expect(v.dictationForm).toBe("basic");
    expect(v.practice).toBeNull();
  });
});

describe("이미 적힌 옛 판 — 적힌 정책 그대로", () => {
  it("옛 흐름으로 연 판은 다시 읽어도 · 다시 열어도 옛 흐름(수정안 칸 없음 · 듣기에 문제 없음 · 심화형 그대로)", async () => {
    clock = Date.parse("2026-12-21T01:00:00.000Z");
    const old = await original.startRun(session(S4), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      dictationForm: "advanced",
    });
    expect(old.revised).toBeUndefined();
    const read = await service.getRun(session(S4), old.runId);
    expect(read.revised).toBeUndefined();
    expect(read.question).toBeNull();
    expect(read.dictationForm).toBe("advanced");
    const again = await service.startRun(session(S4), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      dictationForm: "basic",
    });
    expect(again.runId).toBe(old.runId);
    expect(again.revised).toBeUndefined();
    // 옛 판은 옛 차례 — 듣기 끝 전의 답은 거절
    await expect(
      service.runCommand(session(S4), old.runId, {
        revision: old.revision,
        event: { type: "answer", choice: 2 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "OUT_OF_ORDER" });
  });
});
