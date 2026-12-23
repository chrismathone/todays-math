// @vitest-environment node
/**
 * 듣기평가 연습 — 검토(`feature-review.md`)가 «시험 없이 산다»고 짚은 가드마다, **그 줄만 막는 입력**의 시험
 * (교훈 2026-10-06 «가드의 예는 그 가드만 막는 입력으로»). 서비스 시험과 같은 바탕(초안 SQL · PGlite · Prisma 6 형).
 *
 *  - 1-1 연습 판으로 정답 얻기 — 열린 실전(EXAM_OPEN) · 그날 숙제(HOMEWORK_FIRST)
 *  - 1-2 실전 늦은 답 — MOVED_ON 과 새 상태
 *  - 1-4 M05 · M06 · M08 · M09 · M16 · M29
 *  - §2-3 학원 날짜 경계(UTC 14:59 / 15:00) · §2-6 숙제 멱등 열쇠 · 실전 시작 경주
 */
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  practicePglite,
  rejects,
  SET,
  SET_ITEMS,
  studentSession as session,
  uuid,
  type QueryHook,
} from "../helpers/listeningPracticeFixture";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  createPracticeService,
  homeworkRequestDigest,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import type { ScopeViewer } from "@/lib/ownerScope";

const TEACHER = uuid(1);
const OTHER = uuid(2);
const BRANCH = uuid(3);
const CLASS = uuid(4);
const S1 = uuid(11);
const S2 = uuid(12);
const STRANGER = uuid(13);
const S3 = uuid(14);
const S4 = uuid(15);
// M29 — 지점 둘 · 교사 셋 · 관리자 둘 · 최고 관리자
const BA = uuid(31);
const BB = uuid(32);
const TA1 = uuid(41);
const TA2 = uuid(42);
const TB1 = uuid(43);
const AA = uuid(44);
const AB = uuid(45);
const SUPER = uuid(46);

const VISIBLE: Record<string, string> = {
  [S1]: "학생1",
  [S2]: "학생2",
  [S3]: "학생3",
  [S4]: "학생4",
};
const viewers = new Map<string, ScopeViewer>([
  [TEACHER, { id: TEACHER, branchId: BRANCH }],
  [OTHER, { id: OTHER, branchId: BRANCH }],
  [TA1, { id: TA1, branchId: BA }],
  [TA2, { id: TA2, branchId: BA }],
  [TB1, { id: TB1, branchId: BB }],
  [AA, { id: AA, branchId: BA, isAdmin: true }],
  [AB, { id: AB, branchId: BB, isAdmin: true }],
  [SUPER, { id: SUPER, branchId: null, isAdmin: true, isSuperAdmin: true }],
]);
// 이 파일의 주제는 권한이 아니다(운영 권한은 listeningPracticeRuntimeAccess) — 학생 넷은 누구에게나 보인다
const access: PracticeAccess = {
  teacher: async (userId) => {
    const viewer = viewers.get(userId);
    if (!viewer) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer,
      branchName: async () => null,
      classStudentIds: async (classId) => (classId === CLASS ? [S1, S2] : null),
      students: async (wanted) =>
        wanted
          .filter((id) => id in VISIBLE)
          .map((id) => ({ id, name: VISIBLE[id]! })),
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
let setHook: (hook: QueryHook | null) => void;
let clock = 0;
let ids = 5000;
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
  catalog: memoryPracticeCatalog([SET]),
  now: () => new Date(clock),
  newId: () => uuid(ids++),
  // 옛 흐름(다시 듣기 · 다시 풀기)의 판 — 운영의 새 학생 판은 수정안이다(원장님 2026-12-22 · `listeningPracticeStudentRevised.test.ts`)
  flow: "original",
  // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
  selfPractice: true,
});

const settings = (over: Record<string, unknown> = {}) => ({
  start: {
    mode: "round" as const,
    grade: "middle2" as const,
    year: 2026 as const,
    round: 2 as const,
  },
  kind: "original" as const,
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  itemsPerDay: 1,
  startDate: "2026-12-01",
  endDate: "2027-01-31",
  dictationScope: "none" as const,
  dictationForm: "basic" as const,
  passMark: 70,
  retryBelowPass: false,
  afterRounds: "nextLevel" as const,
  ...over,
});
let requests = 800;
const homework = (
  userId: string,
  studentIds: string[],
  over: Record<string, unknown> = {},
) =>
  service.createHomework(userId, {
    requestId: uuid(requests++),
    classIds: [],
    studentIds,
    settings: settings(over),
  });

/** 숙제 판 하나를 한 번에 맞혀 끝낸다(받아쓰기 없음) */
async function finishHomeworkItem(
  studentId: string,
  homeworkId: string,
  itemIndex: number,
) {
  let v = await service.startRun(session(studentId), {
    setId: SET.setId,
    itemId: SET_ITEMS[itemIndex]!,
    homeworkId,
  });
  tick(30);
  v = await service.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: { type: "listened" },
  });
  v = await service.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: { type: "answer", choice: SET.items[itemIndex]!.answer },
  });
  expect(v.phase).toBe("done");
  return v;
}

beforeAll(async () => {
  ({ pg, db, setHook } = await practicePglite({
    users: [TEACHER, OTHER, TA1, TA2, TB1, AA, AB, SUPER],
    branches: [BRANCH, BA, BB],
    classes: [CLASS],
    students: [S1, S2, STRANGER, S3, S4],
  }));
});
afterAll(() => pg.close());

describe("1-1 연습 판으로 정답 얻기를 닫는다", () => {
  it("열린 실전 중에는 그 회차 문항의 판 시작 · 읽기 · 사건이 EXAM_OPEN — 실전이 끝나면 다시 열린다", async () => {
    at("2026-12-21T01:00:00.000Z");
    // 실전 전에 열어 둔 혼자 연습 판
    const before = await service.startRun(session(S2), {
      setId: SET.setId,
      itemId: SET_ITEMS[2]!,
      dictationForm: "basic",
    });
    const exam = await service.startExam(session(S2), SET.setId);
    expect(exam.finished).toBe(false);
    await rejects(
      service.startRun(session(S2), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        dictationForm: "basic",
      }),
      409,
      "EXAM_OPEN",
    );
    tick(30);
    await rejects(
      service.runCommand(session(S2), before.runId, {
        revision: before.revision,
        event: { type: "listened" },
      }),
      409,
      "EXAM_OPEN",
    );
    await rejects(service.getRun(session(S2), before.runId), 409, "EXAM_OPEN");
    // 시각으로 끝난 실전은 잠그지 않는다(저장 전이어도)
    tick(600);
    expect((await service.getRun(session(S2), before.runId)).runId).toBe(
      before.runId,
    );
    expect(
      (
        await service.startRun(session(S2), {
          setId: SET.setId,
          itemId: SET_ITEMS[0]!,
          dictationForm: "basic",
        })
      ).phase,
    ).toBe("listen");
  });

  it("그날 숙제에 든 문항은 숙제에서 끝내기 전까지 혼자 연습이 HOMEWORK_FIRST — 숙제 판은 실전 중 EXAM_OPEN", async () => {
    at("2026-12-22T01:00:00.000Z");
    // 숙제가 서기 전에 열어 둔 혼자 연습 판(1번)
    const self = await service.startRun(session(S1), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      dictationForm: "basic",
    });
    const hw = await homework(TEACHER, [S1], { startDate: "2026-12-22" });
    // 12-22 의 몫은 1번
    for (const attempt of [
      () =>
        service.startRun(session(S1), {
          setId: SET.setId,
          itemId: SET_ITEMS[0]!,
          dictationForm: "basic",
        }),
      () => service.getRun(session(S1), self.runId),
      () =>
        service.runCommand(session(S1), self.runId, {
          revision: self.revision,
          event: { type: "listened" },
        }),
    ])
      await rejects(attempt(), 409, "HOMEWORK_FIRST");
    // 오늘 몫이 아닌 문항은 그대로 열린다
    expect(
      (
        await service.startRun(session(S1), {
          setId: SET.setId,
          itemId: SET_ITEMS[1]!,
          dictationForm: "basic",
        })
      ).phase,
    ).toBe("listen");
    // 숙제 판을 끝내면 혼자 연습이 다시 열린다
    await finishHomeworkItem(S1, hw.homeworkId, 0);
    expect((await service.getRun(session(S1), self.runId)).runId).toBe(
      self.runId,
    );

    // 실전 중이면 숙제 판도 닫는다 — 숙제 몫이 남은 회차는 실전을 시작하지 못하니(검토 B2), 오늘 몫을 끝낸 밤
    // (2번은 내일 몫이라 잠그지 않는다)에 시작한 실전이 학원 날짜를 넘겨 열려 있는 때
    at("2026-12-22T14:58:30.000Z"); // 학원 12-22 23:58:30
    await service.startExam(session(S1), SET.setId);
    at("2026-12-22T15:00:10.000Z"); // 학원 12-23 00:00:10 — 2번이 오늘 몫 · 실전은 아직 3번
    await rejects(
      service.startRun(session(S1), {
        setId: SET.setId,
        itemId: SET_ITEMS[1]!,
        homeworkId: hw.homeworkId,
      }),
      409,
      "EXAM_OPEN",
    );
    tick(600);
    expect(
      (
        await service.startRun(session(S1), {
          setId: SET.setId,
          itemId: SET_ITEMS[1]!,
          homeworkId: hw.homeworkId,
        })
      ).phase,
    ).toBe("listen");
  });
});

describe("1-2 실전 늦은 답 — 넘긴 상태는 저장하고 409 MOVED_ON 과 새 상태", () => {
  it("마감 + 여유를 넘긴 답은 다음 문항에 안 적힌다 · 409 본문에 새 상태 · 판 번호가 오른다", async () => {
    at("2026-12-24T01:00:00.000Z");
    let e = await service.startExam(session(S4), SET.setId);
    e = await service.examCommand(session(S4), e.examId, {
      revision: e.revision,
      event: { type: "played", index: 0 },
    });
    tick(30);
    e = await service.examCommand(session(S4), e.examId, {
      revision: e.revision,
      event: { type: "audioEnded", index: 0 },
    });
    // 음성 끝 + 13초(마감 10초 + 여유 2초를 넘김) — 화면은 아직 1번을 보인다
    tick(13);
    const error = await rejects(
      service.examCommand(session(S4), e.examId, {
        revision: e.revision,
        event: { type: "answer", index: 0, itemId: SET_ITEMS[0]!, choice: 4 },
      }),
      409,
      "MOVED_ON",
    );
    const moved = error.detail?.exam as typeof e;
    expect(moved).toMatchObject({
      examId: e.examId,
      current: 1,
      revision: e.revision + 1,
      finished: false,
    });
    expect(moved.step?.items).toMatchObject([{ number: 2, choice: null }]);
    // 저장됐다 — 다시 읽어도 2번이고 비어 있다
    const read = await service.getExam(session(S4), e.examId);
    expect(read).toMatchObject({ current: 1, revision: e.revision + 1 });
    expect(read.step?.items[0]?.choice).toBeNull();
    // 새 상태로 보내면 받는다
    const next = await service.examCommand(session(S4), e.examId, {
      revision: moved.revision,
      event: { type: "answer", index: 1, itemId: SET_ITEMS[1]!, choice: 4 },
    });
    expect(next.step?.items[0]?.choice).toBe(4);
  });
});

describe("1-4 가드 — 그 줄만 막는 입력", () => {
  it("M05 취소된 숙제의 문항으로는 판을 못 연다 — 같은 조건의 살아 있는 숙제는 열린다", async () => {
    at("2026-12-28T01:00:00.000Z");
    const live = await homework(TEACHER, [S3], { startDate: "2026-12-28" });
    const gone = await homework(TEACHER, [S3], { startDate: "2026-12-28" });
    await service.cancelHomework(TEACHER, gone.homeworkId, gone.revision);
    await rejects(
      service.startRun(session(S3), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        homeworkId: gone.homeworkId,
      }),
      404,
      "NOT_FOUND",
    );
    expect(
      (
        await service.startRun(session(S3), {
          setId: SET.setId,
          itemId: SET_ITEMS[0]!,
          homeworkId: live.homeworkId,
        })
      ).phase,
    ).toBe("listen");
  });

  it("M06 · M09 남의 실전에 사건을 못 보내고 · 낡은 판 번호의 사건은 CONFLICT", async () => {
    // S3 는 M05 숙제 몫이 남아 이 회차의 실전을 시작하지 못한다(검토 B2) — 숙제가 없는 S4 로
    at("2026-12-29T01:00:00.000Z");
    const mine = await service.startExam(session(S4), SET.setId);
    // M06 — 판 번호 · 문항 번호가 다 맞아도 남의 것이면 404, 그 실전은 그대로
    await rejects(
      service.examCommand(session(S2), mine.examId, {
        revision: mine.revision,
        event: { type: "answer", index: 0, itemId: SET_ITEMS[0]!, choice: 5 },
      }),
      404,
      "NOT_FOUND",
    );
    expect(
      (await service.getExam(session(S4), mine.examId)).step?.items[0]?.choice,
    ).toBeNull();
    // M09 — 한 번 받은 판 번호로 또 보내면 CONFLICT, 먼저 것이 남는다
    const first = await service.examCommand(session(S4), mine.examId, {
      revision: mine.revision,
      event: { type: "answer", index: 0, itemId: SET_ITEMS[0]!, choice: 2 },
    });
    expect(first.step?.items[0]?.choice).toBe(2);
    await rejects(
      service.examCommand(session(S4), mine.examId, {
        revision: mine.revision,
        event: { type: "answer", index: 0, itemId: SET_ITEMS[0]!, choice: 3 },
      }),
      409,
      "CONFLICT",
    );
    expect(
      (await service.getExam(session(S4), mine.examId)).step?.items[0]?.choice,
    ).toBe(2);
    tick(600);
  });

  it("M16 끝나기 전의 실전에는 정답표가 없다 — «answers» 도, 문항 번호에 붙은 정답도", async () => {
    at("2026-12-30T01:00:00.000Z");
    let e = await service.startExam(session(S2), SET.setId);
    e = await service.examCommand(session(S2), e.examId, {
      revision: e.revision,
      event: { type: "played", index: 0 },
    });
    tick(30);
    e = await service.examCommand(session(S2), e.examId, {
      revision: e.revision,
      event: { type: "audioEnded", index: 0 },
    });
    tick(13);
    // 늦은 «다음»은 이제 받는다(검토 2차 F7) — 늦은 답으로 MOVED_ON 의 새 상태를 받는다
    const moved = (
      await rejects(
        service.examCommand(session(S2), e.examId, {
          revision: e.revision,
          event: {
            type: "answer",
            index: 0,
            itemId: SET_ITEMS[0]!,
            choice: 1,
          },
        }),
        409,
        "MOVED_ON",
      )
    ).detail?.exam;
    for (const view of [
      e,
      await service.getExam(session(S2), e.examId),
      moved,
    ]) {
      const json = JSON.stringify(view);
      expect((view as typeof e).grade).toBeNull();
      expect(json).not.toContain('"answers"');
      expect(json).not.toContain('"answer"');
      for (const item of SET.items)
        expect(json).not.toContain(`"${item.itemId}":${item.answer}`);
    }
    tick(600);
    const done = await service.getExam(session(S2), e.examId);
    expect(done.grade?.answers).toEqual(
      Object.fromEntries(SET.items.map((i) => [i.itemId, i.answer])),
    );
  });

  it("M36 문제 단계에는 대본이 없다 — 처음 답하기 전에도 · 다시 듣기에서 돌아온 뒤에도", async () => {
    // S3 의 M05 숙제(12-28 ~ 12-30 몫)를 안 했으니 기한 뒤 7일까지는 그 문항의 혼자 연습이 잠긴다 — 그 뒤로
    at("2027-01-07T05:00:00.000Z");
    const script = SET.items[2]!.sentences.flatMap((x) => [x.en, x.ko]);
    const noScript = (v: unknown) => {
      expect((v as { practice: unknown }).practice).toBeNull();
      const json = JSON.stringify(v);
      for (const line of script) expect(json).not.toContain(line);
    };
    let v = await service.startRun(session(S3), {
      setId: SET.setId,
      itemId: SET_ITEMS[2]!,
      dictationForm: "basic",
    });
    tick(30);
    v = await service.runCommand(session(S3), v.runId, {
      revision: v.revision,
      event: { type: "listened" },
    });
    expect(v.phase).toBe("question");
    noScript(v);
    v = await service.runCommand(session(S3), v.runId, {
      revision: v.revision,
      event: { type: "answer", choice: 5 },
    });
    // 다시 듣기에서는 영문이 보인다(해석은 아직)
    expect(JSON.stringify(v)).toContain(SET.items[2]!.sentences[0]!.en);
    for (const sentence of [0, 1, 2]) {
      tick(3);
      v = await service.runCommand(session(S3), v.runId, {
        revision: v.revision,
        event: { type: "heard", sentence },
      });
    }
    v = await service.runCommand(session(S3), v.runId, {
      revision: v.revision,
      event: { type: "retry" },
    });
    expect(v.phase).toBe("question");
    noScript(v);
    noScript(await service.getRun(session(S3), v.runId));
  });

  it("M08 볼 수 없는 학생을 섞어 보내면 숙제 전체가 404 — 보이는 학생에게만 조용히 걸리지 않는다", async () => {
    at("2026-12-28T02:00:00.000Z");
    const requestId = uuid(890);
    await rejects(
      service.createHomework(TEACHER, {
        requestId,
        classIds: [],
        studentIds: [S1, STRANGER],
        settings: settings({ startDate: "2026-12-28" }),
      }),
      404,
      "NOT_FOUND",
    );
    const rows = await pg.query(
      `SELECT 1 FROM english_listening_practice_homework WHERE request_id = $1`,
      [requestId],
    );
    expect(rows.rows).toEqual([]);
  });

  it("M29 숙제 목록 — 교사는 자기 것(자기 지점) · 지점 관리자는 그 지점 · 최고 관리자는 전부", async () => {
    at("2026-12-28T03:00:00.000Z");
    const made: Record<string, string> = {};
    for (const userId of [TA1, TA2, TB1, AA, AB])
      made[userId] = (
        await homework(userId, [S1], { startDate: "2026-12-28" })
      ).homeworkId;
    const list = async (userId: string) =>
      (await service.listHomeworks(userId)).map((h) => h.homeworkId).sort();
    const of = (...users: string[]) => users.map((u) => made[u]!).sort();
    expect(await list(TA1)).toEqual(of(TA1));
    expect(await list(TA2)).toEqual(of(TA2));
    expect(await list(TB1)).toEqual(of(TB1));
    expect(await list(AA)).toEqual(of(TA1, TA2, AA));
    expect(await list(AB)).toEqual(of(TB1, AB));
    expect(await list(SUPER)).toEqual(
      expect.arrayContaining(of(TA1, TA2, TB1, AA, AB)),
    );
    // 지점을 옮긴 교사는 옛 지점의 숙제를 목록에서 못 본다(그 지점 관리자는 본다)
    viewers.set(TA1, { id: TA1, branchId: BB });
    try {
      expect(await list(TA1)).toEqual([]);
      expect(await list(AA)).toEqual(of(TA1, TA2, AA));
    } finally {
      viewers.set(TA1, { id: TA1, branchId: BA });
    }
  });
});

describe("§2-3 학원 날짜 경계 — UTC 14:59 는 그날, 15:00 은 다음 날", () => {
  it("오늘 몫 · 숙제 판 · 검사표의 «오늘»이 학원 날짜로 바뀐다", async () => {
    // 2027-01-04 는 월요일 — 숙제는 월요일만
    at("2026-12-31T01:00:00.000Z");
    const hw = await homework(TEACHER, [S4], {
      weekdays: [1],
      startDate: "2027-01-01",
      endDate: "2027-01-31",
    });
    at("2027-01-03T14:59:59.999Z"); // 학원 2027-01-03(일) 23:59:59.999
    expect(await service.today(session(S4))).toEqual({
      date: "2027-01-03",
      homeworks: [],
    });
    await rejects(
      service.startRun(session(S4), {
        setId: SET.setId,
        itemId: SET_ITEMS[0]!,
        homeworkId: hw.homeworkId,
      }),
      409,
      "NOT_TODAY",
    );
    let sheet = await service.homeworkCheck(TEACHER, hw.homeworkId, "2027-01");
    expect(sheet.rows[0]?.marks["2027-01-04"]).toBeNull();

    at("2027-01-03T15:00:00.000Z"); // 학원 2027-01-04(월) 00:00
    const today = await service.today(session(S4));
    expect(today.date).toBe("2027-01-04");
    expect(today.homeworks[0]?.items.map((i) => i.itemId)).toEqual([
      SET_ITEMS[0],
    ]);
    await service.startRun(session(S4), {
      setId: SET.setId,
      itemId: SET_ITEMS[0]!,
      homeworkId: hw.homeworkId,
    });
    const [row] = (
      await pg.query<{ day: string }>(
        `SELECT to_char(homework_date, 'YYYY-MM-DD') AS day FROM english_listening_practice_run
         WHERE homework_id = $1 AND student_id = $2`,
        [hw.homeworkId, S4],
      )
    ).rows;
    expect(row?.day).toBe("2027-01-04");
    sheet = await service.homeworkCheck(TEACHER, hw.homeworkId, "2027-01");
    expect(sheet.rows[0]?.marks["2027-01-04"]).toBe("open");
  });
});

describe("§2-6 같은 요청 두 번", () => {
  it("숙제 만들기 — 같은 교사 · 같은 멱등 열쇠면 한 벌, 다른 교사의 같은 열쇠는 따로", async () => {
    at("2027-01-05T01:00:00.000Z");
    const requestId = uuid(891);
    const input = {
      requestId,
      classIds: [],
      studentIds: [S1, S2],
      settings: settings({ startDate: "2027-01-05" }),
    };
    const first = await service.createHomework(TEACHER, input);
    const again = await service.createHomework(TEACHER, input);
    expect(again).toEqual(first);
    expect(first.students).toBe(2);
    const other = await service.createHomework(OTHER, input);
    expect(other.homeworkId).not.toBe(first.homeworkId);
    const rows = await pg.query<{ owner: string; targets: number }>(
      `SELECT owner_id::text AS owner,
         (SELECT count(*)::int FROM english_listening_practice_homework_target t
          WHERE t.homework_id = h.id AND t.class_id IS NULL) AS targets
       FROM english_listening_practice_homework h WHERE request_id = $1 ORDER BY owner_id`,
      [requestId],
    );
    // 학생으로만 건 대상(반 없음)이 한 번에 들어갔다 — null 만 든 배열을 int4 로 보내는 Prisma 6 함정을 피했다
    expect(rows.rows).toEqual([
      { owner: TEACHER, targets: 2 },
      { owner: OTHER, targets: 2 },
    ]);
  });

  it("같은 열쇠 · 다른 내용이면 409 IDEMPOTENCY_CONFLICT — 숙제가 말없이 둘이 되지 않는다(교사 화면 2차 검토 2S1)", async () => {
    at("2027-01-05T01:00:00.000Z");
    const requestId = uuid(892);
    const input = {
      requestId,
      classIds: [],
      studentIds: [S1, S2],
      settings: settings({ startDate: "2027-01-05" }),
    };
    const first = await service.createHomework(TEACHER, input);
    // 같은 내용 — 학생 차례 · 겹침 · 기본값을 적었나는 내용이 아니다(처음 것)
    for (const same of [
      { ...input, studentIds: [S2, S1, S2] },
      {
        ...input,
        settings: { ...input.settings, relistenAdvance: "manual" as const },
      },
      // 요일은 집합이다 — 누른 차례가 달라도 같은 숙제(7차 검토 S23)
      {
        ...input,
        settings: { ...input.settings, weekdays: [7, 6, 5, 4, 3, 2, 1] },
      },
    ])
      expect(await service.createHomework(TEACHER, same)).toEqual(first);
    // 다른 내용 — 설정 한 칸 · 학생 · 반으로 걸기
    for (const changed of [
      { ...input, settings: { ...input.settings, passMark: 80 } },
      { ...input, settings: { ...input.settings, endDate: "2027-01-30" } },
      { ...input, studentIds: [S1] },
      { ...input, classIds: [CLASS], studentIds: [] },
      // 학생은 그대로 · 반만 더함 — 반 칸 하나로만 갈린다(7차 검토 S24)
      { ...input, classIds: [CLASS] },
    ])
      await rejects(
        service.createHomework(TEACHER, changed),
        409,
        "IDEMPOTENCY_CONFLICT",
      );
    // 이튿날(시작일이 지난날이 된 뒤)의 다시 보내기도 같다 — 같은 내용이면 처음 것 · 다르면 409
    at("2027-01-06T01:00:00.000Z");
    expect(await service.createHomework(TEACHER, input)).toEqual(first);
    await rejects(
      service.createHomework(TEACHER, {
        ...input,
        settings: { ...input.settings, passMark: 80 },
      }),
      409,
      "IDEMPOTENCY_CONFLICT",
    );
    // 다른 교사의 같은 열쇠는 그 교사의 것 — 내용이 달라도 409 가 아니다
    expect(
      (
        await service.createHomework(OTHER, {
          ...input,
          settings: {
            ...input.settings,
            startDate: "2027-01-06",
            passMark: 80,
          },
        })
      ).homeworkId,
    ).not.toBe(first.homeworkId);
    const rows = await pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM english_listening_practice_homework WHERE request_id = $1 AND owner_id = $2`,
      [requestId, TEACHER],
    );
    expect(rows.rows).toEqual([{ n: 1 }]);
  });

  it("내용 지문은 집합 칸의 차례 · uuid 대소문자를 내용으로 세지 않는다 — 반 칸만 달라도 갈린다(7차 검토 S23 · S24)", () => {
    // 시험 uuid 는 숫자뿐이라 대소문자가 안 갈린다 — 글자 든 id 둘
    const HEX_CLASS = "0000000a-0000-4000-8000-00000000abcd";
    const HEX_STUDENT = "0000000b-0000-4000-8000-00000000cdef";
    const base = {
      classIds: [HEX_CLASS],
      studentIds: [S1, HEX_STUDENT],
      settings: {
        ...settings(),
        weekdays: [1, 3, 5],
        start: {
          mode: "type" as const,
          type: "purpose" as const,
          grades: ["middle3" as const, "high1" as const],
        },
      },
    };
    const digest = homeworkRequestDigest(
      base as Parameters<typeof homeworkRequestDigest>[0],
    );
    for (const same of [
      { ...base, settings: { ...base.settings, weekdays: [5, 3, 1] } },
      {
        ...base,
        settings: {
          ...base.settings,
          start: { ...base.settings.start, grades: ["high1", "middle3"] },
        },
      },
      {
        ...base,
        classIds: [HEX_CLASS.toUpperCase()],
        studentIds: [HEX_STUDENT.toUpperCase(), S1],
      },
    ])
      expect(
        homeworkRequestDigest(
          same as Parameters<typeof homeworkRequestDigest>[0],
        ),
      ).toBe(digest);
    for (const changed of [
      { ...base, classIds: [] },
      { ...base, studentIds: [S1] },
      { ...base, settings: { ...base.settings, weekdays: [1, 3] } },
      {
        ...base,
        settings: {
          ...base.settings,
          start: { ...base.settings.start, grades: ["middle3"] },
        },
      },
    ])
      expect(
        homeworkRequestDigest(
          changed as Parameters<typeof homeworkRequestDigest>[0],
        ),
      ).not.toBe(digest);
  });

  it("실전 시작 둘이 함께 오면 둘째는 유일 색인에 걸린다 — 409 가 아니라 먼저 선 판을 돌려준다", async () => {
    at("2027-01-05T02:00:00.000Z");
    const first = await service.startExam(session(STRANGER), SET.setId);
    // 둘째 요청이 «열린 판 없음»을 본 뒤에 첫째가 커밋된 것처럼 — 열린 판 찾기를 한 번 비운다
    let hidden = 0;
    setHook(async (sql, values, next) => {
      if (
        hidden === 0 &&
        /english_listening_practice_exam e\s+WHERE e\.student_id = \$1::uuid AND e\.finished_at IS NULL/.test(
          sql,
        )
      ) {
        hidden++;
        return [];
      }
      return next(sql, values);
    });
    try {
      const second = await service.startExam(session(STRANGER), SET.setId);
      expect(hidden).toBe(1);
      expect(second.examId).toBe(first.examId);
    } finally {
      setHook(null);
    }
  });
});
