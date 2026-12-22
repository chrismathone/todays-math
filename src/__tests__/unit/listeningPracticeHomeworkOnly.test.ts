// @vitest-environment node
/**
 * 듣기평가 연습 — 학생은 선생님이 배정한 숙제만 한다(원장님 2026-12-22 «배정된 숙제가 없으면 아무것도 할 수 없도록»).
 *
 * 서버가 막는다 — 숙제 번호 없는 판 열기(`POST runs`)와 실전 시작(`POST exams`)은 403 `HOMEWORK_ONLY`. 이미 열린 판 ·
 * 실전은 이어서 끝낼 수 있다(같은 문항의 판을 다시 열면 그 판 · 열린 실전을 다시 시작하면 그 실전). 정책은 상수 하나
 * (`PRACTICE_SELF_PRACTICE_OPEN`)와 서비스 칸 `selfPractice` 로 되돌린다 — 교사의 «학생 화면» · 시연은 메모리 원천이라 이 길을
 * 타지 않는다.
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
  PRACTICE_SELF_PRACTICE_OPEN,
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
let ids = 5000;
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
/** 운영과 같은 서비스 — 정책을 따로 주지 않는다 */
const service = createPracticeService(deps());
/** 혼자 연습 · 실전을 연 서비스 — 정책을 되돌린 판 · 이미 열린 판을 짓는 데만 */
const open = createPracticeService({ ...deps(), selfPractice: true });

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [TEACHER],
    branches: [BRANCH],
    classes: [CLASS],
    students: [S1, S2, S3, S4],
  }));
});
afterAll(() => pg.close());

const HOMEWORK_ONLY = { status: 403, code: "HOMEWORK_ONLY" };

describe("학생은 배정된 숙제만", () => {
  it("운영 기본은 닫힘(상수)", () => {
    expect(PRACTICE_SELF_PRACTICE_OPEN).toBe(false);
  });

  it("숙제 번호 없는 판 열기는 403 HOMEWORK_ONLY · 적히는 판은 없다", async () => {
    await expect(
      service.startRun(session(S1), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        dictationForm: "basic",
      }),
    ).rejects.toMatchObject(HOMEWORK_ONLY);
    const rows = await db.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM english_listening_practice_run WHERE student_id = $1::uuid",
      [S1],
    );
    expect(rows[0]?.n).toBe(0);
  });

  it("실전 시작은 403 HOMEWORK_ONLY", async () => {
    await expect(
      service.startExam(session(S1), SET.setId),
    ).rejects.toMatchObject(HOMEWORK_ONLY);
  });

  it("배정된 숙제의 문항은 연다 — 오늘 몫", async () => {
    const created = await service.createHomework(TEACHER, {
      requestId: uuid(900),
      classIds: [],
      studentIds: [S2],
      settings: {
        start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
        kind: "original",
        weekdays: [1, 2, 3, 4, 5],
        itemsPerDay: 2,
        startDate: "2026-12-14",
        endDate: "2026-12-31",
        dictationScope: "wrongOnly",
        dictationForm: "basic",
        passMark: 70,
        retryBelowPass: true,
        afterRounds: "stop",
        relistenAdvance: "manual",
      },
    });
    const v = await service.startRun(session(S2), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      homeworkId: created.homeworkId,
    });
    expect(v.phase).toBe("listen");
    // 그 숙제를 받지 않은 학생은 못 연다(숙제가 있어도 남의 것)
    await expect(
      service.startRun(session(S1), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        homeworkId: created.homeworkId,
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("이미 열린 판은 이어서 끝낸다 — 같은 문항을 다시 열면 그 판 · 사건도 받는다", async () => {
    const old = await open.startRun(session(S3), {
      setId: SET.setId,
      itemId: SET_ITEMS[1]!,
      dictationForm: "basic",
    });
    const again = await service.startRun(session(S3), {
      setId: SET.setId,
      itemId: SET_ITEMS[1]!,
      dictationForm: "basic",
    });
    expect(again.runId).toBe(old.runId);
    const next = await service.runCommand(session(S3), old.runId, {
      revision: again.revision,
      event: { type: "answer", choice: SET.items[1]!.answer },
    });
    expect(next.phase).toBe("done");
    // 다른 문항의 새 판은 여전히 닫힘
    await expect(
      service.startRun(session(S3), {
        setId: SET.setId,
        itemId: SET_ITEMS[2]!,
        dictationForm: "basic",
      }),
    ).rejects.toMatchObject(HOMEWORK_ONLY);
  });

  it("열린 실전은 다시 시작하면 그 실전 · 끝낸 뒤 새 실전은 닫힘 · 틀린 문항 연습도 닫힘", async () => {
    clock = Date.parse("2026-12-21T01:00:00.000Z");
    let e = await open.startExam(session(S4), SET.setId);
    const again = await service.startExam(session(S4), SET.setId);
    expect(again.examId).toBe(e.examId);
    e = await service.examCommand(session(S4), e.examId, {
      revision: again.revision,
      event: { type: "played", index: 0 },
    });
    e = await service.examCommand(session(S4), e.examId, {
      revision: e.revision,
      event: { type: "answer", index: 0, itemId: SET_ITEMS[0]!, choice: 4 },
    });
    clock += 1_200_000;
    e = await service.getExam(session(S4), e.examId);
    expect(e.finished).toBe(true);
    await expect(
      service.startExam(session(S4), SET.setId),
    ).rejects.toMatchObject(HOMEWORK_ONLY);
    await expect(
      service.startRun(session(S4), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        dictationForm: "basic",
        fromExamId: e.examId,
      }),
    ).rejects.toMatchObject(HOMEWORK_ONLY);
  });

  it("정책을 되돌리면(selfPractice) 혼자 연습 · 실전이 다시 열린다", async () => {
    clock = Date.parse("2026-12-22T01:00:00.000Z");
    const v = await open.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[2]!,
      dictationForm: "basic",
    });
    expect(v.phase).toBe("listen");
  });
});
