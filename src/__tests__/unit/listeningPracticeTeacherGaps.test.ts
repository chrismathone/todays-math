// @vitest-environment node
/**
 * 듣기평가 연습(D-166) 7차 — 교사 화면 갈래가 넘긴 «서버 빈 자리»(teacher-ui.md §6)와 학생 화면 갈래의 둘.
 *  - 6.1 그날 기록 `GET homeworks/{id}/students/{id}/days/{date}` — 꼴은 교사 화면 `source.ts` 의 `DayRecord`
 *  - 6.2 선생님 한마디 `PUT students/{id}/report-note` · A4 의 `note`
 *  - 6.3 A4 `homeworks[]` 의 요일 · 하루 문항 · 시작 · 난이도 · 네 회차 뒤
 *  - 6.4 숙제마다 실제로 쓰는 세트 id(`setIds`)
 *  - 학생: 이어 할 번호(`resumeNumber`) · 서버 지금 시각(`serverNow`)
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
import {
  practiceReportNoteSchema,
  practiceStudentReportQuerySchema,
  type ListeningPracticeHomeworkSettings,
} from "@/contracts/listeningPracticeHttp.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import type { ItemRecord } from "@/lib/english/listening/practice/flow";
import {
  DICTATION_DAY_PASS_RULE,
  dictationDayPass,
  homeworkDayRecord,
  homeworkDays,
  homeworkSetIds,
  resumeNumber,
  summarizeDays,
  type FirstTryOf,
} from "@/lib/english/listening/practice/report";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";
import type { ScopeViewer } from "@/lib/ownerScope";

const ITEMS = SET.items.map((i) => i.itemId);
const ANSWER = SET.items.map((i) => i.answer);
const TEACHER = uuid(1);
const OTHER = uuid(2);
const BRANCH = uuid(3);
/** 같은 지점 · 같은 학생을 읽을 수 있지만 숙제 주인은 아닌 교사(반을 같이 보는 교사 — 5차 검토 F14) */
const CO = uuid(5);
const [S1, S2, S3, S4, S5, S6, S7, S8] = Array.from({ length: 8 }, (_, i) =>
  uuid(61 + i),
);
const STUDENTS = [S1, S2, S3, S4, S5, S6, S7, S8] as string[];
/** S3 은 이 교사가 볼 수만 있다(쓰기 — test:write — 없음) */
const READ_ONLY = new Set([S3]);
/** 이 교사가 잠시 못 보는 학생(반이 바뀐 것처럼) — 시험이 넣고 뺀다 */
const HIDDEN = new Set<string>();
const viewers: Record<string, ScopeViewer> = {
  [TEACHER]: { id: TEACHER, branchId: BRANCH },
  [OTHER]: { id: OTHER, branchId: uuid(4) },
  [CO]: { id: CO, branchId: BRANCH },
};
/** 지점 이름(A4 머리 — 교사 화면 2차 검토 S1) — 보는 교사의 지점 */
const BRANCH_NAMES: Record<string, string> = { [BRANCH]: "푸른숲 영어" };
const access: PracticeAccess = {
  teacher: async (userId) => {
    const viewer = viewers[userId];
    if (!viewer) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer,
      branchName: async () =>
        (viewer.branchId && BRANCH_NAMES[viewer.branchId]) || null,
      classStudentIds: async () => null,
      students: async (wanted, write) =>
        userId === TEACHER || (userId === CO && !write)
          ? wanted
              .filter((id) => STUDENTS.includes(id))
              .filter((id) => !HIDDEN.has(id))
              .filter((id) => !write || !READ_ONLY.has(id))
              .map((id) => ({ id, name: `학생${STUDENTS.indexOf(id) + 1}` }))
          : [],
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
let ids = 9000;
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

type RunView = Awaited<ReturnType<typeof service.startRun>>;
const run = (studentId: string, v: RunView, event: object) =>
  service.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: event as never,
  });
/** 고른 차례대로 답한다 — 틀리면 다시 듣기(문장 셋)를 다 듣고 다음 답 */
async function answer(studentId: string, v: RunView, choices: number[]) {
  if (v.phase === "listen") {
    tick(30);
    v = await run(studentId, v, { type: "listened" });
  }
  for (const choice of choices) {
    if (v.phase === "practice") {
      for (const sentence of [0, 1, 2]) {
        tick(3);
        v = await run(studentId, v, { type: "heard", sentence });
      }
      v = await run(studentId, v, { type: "retry" });
    }
    v = await run(studentId, v, { type: "answer", choice });
  }
  // 혼자 연습은 늘 받아쓰기가 있다 — 지면의 답 그대로 내어 끝낸다
  if (v.phase === "dictation")
    v = await run(studentId, v, {
      type: "dictation",
      form: v.dictation!.form,
      sentences: v.dictation!.sheet.map((x) => ({
        index: x.index,
        answers: x.answers,
      })),
    });
  return v;
}
const homeworkRun = (
  studentId: string,
  homeworkId: string,
  index: number,
  date: string,
) =>
  service.startRun(session(studentId), {
    setId: SET.setId,
    itemId: ITEMS[index]!,
    homeworkId,
    homeworkDate: date,
  });
const selfRun = (studentId: string, index: number) =>
  service.startRun(session(studentId), {
    setId: SET.setId,
    itemId: ITEMS[index]!,
    dictationForm: "basic",
  });

let homeworkId = "";
const SETTINGS: ListeningPracticeHomeworkSettings = {
  start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
  kind: "original",
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  itemsPerDay: 2,
  startDate: "2027-01-04",
  endDate: "2027-01-31",
  dictationScope: "none",
  dictationForm: "basic",
  passMark: 70,
  retryBelowPass: false,
  afterRounds: "stop",
};

beforeAll(async () => {
  const made = await practicePglite({
    users: [TEACHER, OTHER, CO],
    branches: [BRANCH, uuid(4)],
    classes: [],
    students: STUDENTS,
  });
  pg = made.pg;
  db = made.db;
  // 01-03(일): 숙제 전날 — S1 이 2번을 혼자 연습에서 먼저 틀린다(첫 답이 숙제보다 앞선 판)
  at("2027-01-03T01:00:00.000Z");
  homeworkId = (
    await service.createHomework(TEACHER, {
      requestId: uuid(800),
      classIds: [],
      studentIds: [S1],
      settings: SETTINGS,
    })
  ).homeworkId;
  await answer(S1, await selfRun(S1, 1), [1, ANSWER[1]!]);
  // 01-04: 1번 — 4(틀림) → 다시 듣기 → 2(맞음)
  at("2027-01-04T01:00:00.000Z");
  await answer(S1, await homeworkRun(S1, homeworkId, 0, "2027-01-04"), [
    4,
    ANSWER[0]!,
  ]);
  // 01-06: 01-04 몫의 2번을 늦게 — 처음에 맞힘
  at("2027-01-06T01:00:00.000Z");
  await answer(S1, await homeworkRun(S1, homeworkId, 1, "2027-01-04"), [
    ANSWER[1]!,
  ]);
  at("2027-01-07T01:00:00.000Z");
});
afterAll(async () => {
  await pg.close();
});

describe("6.1 그날 기록 — GET homeworks/{id}/students/{id}/days/{date}", () => {
  it("DayRecord 꼴 — 문항마다 회차 · 이 숙제 판에서 처음 고른 보기와 그 뒤 · 첫 답 판정(A4 와 같은 값) · 정답 · 다시 들은 수 · 앞선 판", async () => {
    const day = await service.homeworkDay(
      TEACHER,
      homeworkId,
      S1,
      "2027-01-04",
    );
    expect(day).toEqual({
      homeworkId,
      studentId: S1,
      date: "2027-01-04",
      mark: "done",
      lateOn: "2027-01-06",
      setId: SET.setId,
      items: [
        {
          itemId: ITEMS[0],
          setId: SET.setId,
          number: 1,
          type: "reply",
          done: true,
          firstChoice: 4,
          laterChoices: [ANSWER[0]],
          correct: false,
          answer: ANSWER[0],
          replays: 3,
          earlier: null,
        },
        {
          itemId: ITEMS[1],
          setId: SET.setId,
          number: 2,
          type: "number",
          done: true,
          firstChoice: ANSWER[1],
          laterChoices: [],
          correct: false,
          answer: ANSWER[1],
          replays: 0,
          earlier: {
            correct: false,
            kind: "self",
            date: "2027-01-03",
            earlier: true,
          },
        },
      ],
      dictation: null,
    });
    // A4 의 그날과 «맞음»이 같다(한 원천)
    const a4 = await service.studentReport(TEACHER, S1, {
      from: "2027-01-04",
      to: "2027-01-04",
      homeworkId,
    });
    expect(a4.days[0]!.items.map((i) => i.firstTry?.correct ?? null)).toEqual(
      day.items.map((i) => i.correct),
    );
    // 늦게 한 날은 A4 의 날에도 낸 날이 있다(교사 화면 검토 F1 — 늦게 한 날이 그냥 ○ 로 보이지 않게)
    expect(a4.days[0]!.lateOn).toBe("2027-01-06");
  });

  it("안 한 날 — 문항은 계획 차례 그대로 · 고른 것 없음 · 정답은 지금 판", async () => {
    const day = await service.homeworkDay(
      TEACHER,
      homeworkId,
      S1,
      "2027-01-05",
    );
    expect(day.mark).toBe("missed");
    expect(day.lateOn).toBeNull();
    expect(day.items).toEqual([
      {
        itemId: ITEMS[2],
        setId: SET.setId,
        number: 3,
        type: "gist",
        done: false,
        firstChoice: null,
        laterChoices: [],
        correct: null,
        answer: ANSWER[2],
        replays: null,
        earlier: null,
      },
    ]);
  });

  it("주인 범위 밖 숙제 · 숙제를 받지 않은 학생 · 숙제 날이 아닌 날은 404", async () => {
    await rejects(
      service.homeworkDay(OTHER, homeworkId, S1, "2027-01-04"),
      404,
      "NOT_FOUND",
    );
    await rejects(
      service.homeworkDay(TEACHER, homeworkId, S2, "2027-01-04"),
      404,
      "NOT_FOUND",
    );
    for (const date of ["2027-01-03", "2027-01-06"])
      await rejects(
        service.homeworkDay(TEACHER, homeworkId, S1, date),
        404,
        "NOT_FOUND",
      );
    // 학생은 읽지만 숙제 주인이 아닌 교사도 404 — 학생 검사가 대신 막지 않는 자리(5차 검토 F14)
    await rejects(
      service.homeworkDay(CO, homeworkId, S1, "2027-01-04"),
      404,
      "NOT_FOUND",
    );
    // 숙제는 범위 안이어도 이 교사가 볼 수 없는 학생은 404
    HIDDEN.add(S1);
    try {
      await rejects(
        service.homeworkDay(TEACHER, homeworkId, S1, "2027-01-04"),
        404,
        "NOT_FOUND",
      );
    } finally {
      HIDDEN.delete(S1);
    }
    // 취소한 날부터는 숙제 날이 아니다(검사표 · A4 와 같다)
    const cancelled = await service.createHomework(TEACHER, {
      requestId: uuid(801),
      classIds: [],
      studentIds: [S2],
      settings: { ...SETTINGS, startDate: "2027-01-07" },
    });
    expect(
      (
        await service.homeworkDay(
          TEACHER,
          cancelled.homeworkId,
          S2,
          "2027-01-07",
        )
      ).mark,
    ).toBe("open");
    await service.cancelHomework(TEACHER, cancelled.homeworkId, 1);
    await rejects(
      service.homeworkDay(TEACHER, cancelled.homeworkId, S2, "2027-01-07"),
      404,
      "NOT_FOUND",
    );
  });
});

describe("숙제 주인 범위 — 학생은 읽지만 숙제 주인이 아닌 교사(5차 검토 F14 — 세 검사가 겹친 교사 경로)", () => {
  it("그날 기록 · 숙제 하나 · 계획 · 검사표는 404 · A4 에는 그 교사 범위의 숙제만(숙제를 고르면 404)", async () => {
    // 학생은 보인다 — 학생 검사가 대신 404 를 내지 않는다
    expect(
      (
        await service.studentReport(CO, S1, {
          from: "2027-01-01",
          to: "2027-01-31",
        })
      ).homeworks,
    ).toEqual([]);
    for (const call of [
      () => service.homeworkDay(CO, homeworkId, S1, "2027-01-04"),
      () => service.getHomework(CO, homeworkId),
      () => service.homeworkPlan(CO, homeworkId, "2027-01-04"),
      () => service.homeworkCheck(CO, homeworkId, "2027-01"),
      () => service.studentReport(CO, S1, { homeworkId }),
      () =>
        service.studentReport(CO, S1, {
          from: "2027-01-01",
          to: "2027-01-31",
          homeworkId,
        }),
    ])
      await rejects(call(), 404, "NOT_FOUND");
    // 쓰기(숙제를 걸 수 있는 학생)가 아니니 한마디도 404
    await rejects(
      service.putReportNote(CO, S1, {
        from: "2027-01-01",
        to: "2027-01-31",
        note: "x",
        revision: 0,
      }),
      404,
      "NOT_FOUND",
    );
  });
});

describe("6.2 선생님 한마디 — PUT students/{id}/report-note · A4 의 note", () => {
  const PERIOD = { from: "2027-01-01", to: "2027-01-31" };
  it("앞뒤 공백 · 줄바꿈을 걷은 글을 저장하고 응답 · A4 에 그 글을 싣는다(9차 검토 F17 — 화면이 그 글로 칸을 맞춘다)", async () => {
    const input = practiceReportNoteSchema.parse({
      from: "2026-10-01",
      to: "2026-10-31",
      note: "\n  가\n나\n\n라 \n",
      revision: 0,
    });
    expect(input.note).toBe("가\n나\n\n라");
    const saved = await service.putReportNote(TEACHER, S1, input);
    expect(saved.note).toBe("가\n나\n\n라");
    expect(
      (
        await service.studentReport(TEACHER, S1, {
          from: "2026-10-01",
          to: "2026-10-31",
        })
      ).note?.text,
    ).toBe("가\n나\n\n라");
  });

  it("표의 CHECK 도 500자 · 줄바꿈 3 까지 — 계약이 받는 가장 긴 글이 DB 에서 막히지 않는다", async () => {
    const long = await service.putReportNote(TEACHER, S1, {
      from: "2026-11-01",
      to: "2026-11-30",
      note: `${"가".repeat(497)}\n\n\n`,
      revision: 0,
    });
    expect(long.note).toHaveLength(500);
    await expect(
      pg.query(
        `UPDATE english_listening_practice_report_note SET note = $1 WHERE period_from = '2026-11-01'`,
        ["가".repeat(501)],
      ),
    ).rejects.toThrow(/check/i);
    await expect(
      pg.query(
        `UPDATE english_listening_practice_report_note SET note = $1 WHERE period_from = '2026-11-01'`,
        ["가\n나\n다\n라\n마"],
      ),
    ).rejects.toThrow(/check/i);
  });
  it("판 번호 0 으로 새로 쓰고, 그 판 번호로만 고친다 — 어긋나면 409 · A4 는 그 기간의 글을 싣는다", async () => {
    const first = await service.putReportNote(TEACHER, S1, {
      ...PERIOD,
      note: "받아쓰기가 좋아졌습니다.",
      revision: 0,
    });
    expect(first).toEqual({
      note: "받아쓰기가 좋아졌습니다.",
      revision: 1,
      updatedAt: "2027-01-07T01:00:00.000Z",
    });
    await rejects(
      service.putReportNote(TEACHER, S1, { ...PERIOD, note: "x", revision: 0 }),
      409,
      "CONFLICT",
    );
    tick(60);
    const second = await service.putReportNote(TEACHER, S1, {
      ...PERIOD,
      note: "다시 듣기를 줄여 봅시다.",
      revision: 1,
    });
    expect(second.revision).toBe(2);
    await rejects(
      service.putReportNote(TEACHER, S1, { ...PERIOD, note: "x", revision: 1 }),
      409,
      "CONFLICT",
    );
    const a4 = await service.studentReport(TEACHER, S1, PERIOD);
    expect(a4.note).toEqual({
      text: "다시 듣기를 줄여 봅시다.",
      revision: 2,
      updatedAt: "2027-01-07T01:01:00.000Z",
    });
    // 기간이 다르면 다른 글(없으면 null)
    const other = await service.studentReport(TEACHER, S1, {
      from: "2027-01-01",
      to: "2027-01-15",
    });
    expect(other.note).toBeNull();
  });

  it("쓰기는 숙제를 걸 수 있는 학생만(볼 수만 있으면 404) · 다른 교사의 학생은 404", async () => {
    await rejects(
      service.putReportNote(TEACHER, S3, { ...PERIOD, note: "x", revision: 0 }),
      404,
      "NOT_FOUND",
    );
    await rejects(
      service.putReportNote(OTHER, S1, { ...PERIOD, note: "x", revision: 0 }),
      404,
      "NOT_FOUND",
    );
  });

  it("계약 — 글은 500자 · 줄바꿈 3 까지(넷째 줄까지 — 네 줄 폭은 화면이 막는다) · 기간은 시작 ≤ 끝 · 1년 안 · 판 번호는 0 이상", () => {
    const ok = { ...PERIOD, note: "가".repeat(500), revision: 0 };
    expect(practiceReportNoteSchema.safeParse(ok).success).toBe(true);
    // 줄바꿈 셋(넷째 줄까지)은 받는다 — \r\n 은 한 번으로 센다
    // 앞뒤 줄바꿈은 걷은 뒤 센다 — 빈 줄뿐이면 빈 글(지운 것 · 9차 검토 F17)
    for (const four of [
      "가\n나\n다\n라",
      "가\r\n나\r\n다\r\n라",
      "가\n\n\n",
      "\n\n\n\n\n",
    ])
      expect(
        practiceReportNoteSchema.safeParse({ ...ok, note: four }).success,
      ).toBe(true);
    for (const bad of [
      { ...ok, note: "가".repeat(501) },
      { ...ok, note: "가\n나\n다\n라\n마" },
      { ...ok, note: "가\r\n나\r다\n라\r\n마" },
      { ...ok, note: "a\n\n\n\nb" },
      { ...ok, from: "2027-02-01" },
      { ...ok, from: "2025-01-01" },
      { ...ok, revision: -1 },
      { ...ok, extra: 1 },
    ])
      expect(practiceReportNoteSchema.safeParse(bad).success).toBe(false);
    // 기간 검사는 A4 기간과 한 벌 — 리포트 기간도 그대로 운다
    const query = (q: object) =>
      practiceStudentReportQuerySchema.safeParse(q).success;
    expect(query(PERIOD)).toBe(true);
    // 366일까지(2026 은 평년 — 01-30 ~ 이듬해 01-31 이 366일)
    expect(query({ from: "2026-01-30", to: "2027-01-31" })).toBe(true);
    expect(query({ from: "2026-01-29", to: "2027-01-31" })).toBe(false);
    expect(query({ from: "2027-02-01", to: "2027-01-31" })).toBe(false);
    expect(query({ from: "2027-01-01" })).toBe(false);
  });

  it("한마디 표가 없으면 쓰기 · A4 둘 다 503(연습 표와 같은 꼴 — DB 먼저)", async () => {
    const bare = await practicePglite({
      users: [TEACHER],
      branches: [BRANCH],
      classes: [],
      students: STUDENTS,
    });
    await bare.pg.exec("DROP TABLE english_listening_practice_report_note");
    const without = createPracticeService({
      db: bare.db,
      access,
      catalog: memoryPracticeCatalog([SET]),
      now: () => new Date(clock),
      newId: () => uuid(ids++),
      // 옛 흐름(다시 듣기 · 다시 풀기)의 판 — 운영의 새 학생 판은 수정안이다(원장님 2026-12-22 · `listeningPracticeStudentRevised.test.ts`)
      flow: "original",
      // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
      selfPractice: true,
    });
    await rejects(
      without.putReportNote(TEACHER, S1, { ...PERIOD, note: "x", revision: 0 }),
      503,
      "UNAVAILABLE",
    );
    await rejects(
      without.studentReport(TEACHER, S1, PERIOD),
      503,
      "UNAVAILABLE",
    );
    await bare.pg.close();
  });
});

describe("6.3 · 6.4 A4 의 숙제 줄 · 숙제가 쓰는 세트", () => {
  it("A4 homeworks[] 에 요일 · 하루 문항 · 시작 · 난이도 · 네 회차 뒤 · 쓰는 세트 — 숙제 설정 계약의 칸 그대로", async () => {
    const a4 = await service.studentReport(TEACHER, S1, {
      from: "2027-01-01",
      to: "2027-01-31",
    });
    expect(a4.homeworks).toEqual([
      expect.objectContaining({
        homeworkId,
        weekdays: SETTINGS.weekdays,
        itemsPerDay: 2,
        start: SETTINGS.start,
        kind: "original",
        afterRounds: "stop",
        setIds: [SET.setId],
      }),
    ]);
  });

  it("숙제 목록 · 숙제 하나에도 쓰는 세트(setIds)", async () => {
    const list = await service.listHomeworks(TEACHER);
    expect(list.find((h) => h.homeworkId === homeworkId)!.setIds).toEqual([
      SET.setId,
    ]);
    expect((await service.getHomework(TEACHER, homeworkId)).setIds).toEqual([
      SET.setId,
    ]);
    // 첫날 취소한 숙제는 쓰는 세트가 없다 — 목록 · 숙제 하나가 같은 셈(5차 검토 S18 · V25)
    const cancelled = await service.createHomework(TEACHER, {
      requestId: uuid(803),
      classIds: [],
      studentIds: [S2],
      settings: { ...SETTINGS, startDate: "2027-01-07" },
    });
    await service.cancelHomework(TEACHER, cancelled.homeworkId, 1);
    const after = await service.listHomeworks(TEACHER);
    expect(
      after.find((h) => h.homeworkId === cancelled.homeworkId)!.setIds,
    ).toEqual([]);
    expect(
      (await service.getHomework(TEACHER, cancelled.homeworkId)).setIds,
    ).toEqual([]);
  });

  it("쓰는 세트는 실제 숙제 날의 계획에서 센다 — 기간이 차례보다 짧으면 앞쪽만 · 취소한 날부터는 안 센다", () => {
    const sequence = [
      { setId: "a", itemId: "a1" },
      { setId: "a", itemId: "a2" },
      { setId: "b", itemId: "b1" },
      { setId: "c", itemId: "c1" },
    ];
    const settings = {
      ...SETTINGS,
      itemsPerDay: 1,
      startDate: "2027-01-04",
      endDate: "2027-01-06",
    };
    expect(homeworkSetIds(settings, sequence, null)).toEqual(["a", "b"]);
    // 취소한 날(01-06 — 그날 몫이 b)부터는 안 센다
    expect(homeworkSetIds(settings, sequence, "2027-01-06")).toEqual(["a"]);
    expect(
      homeworkSetIds({ ...settings, endDate: "2027-01-31" }, sequence, null),
    ).toEqual(["a", "b", "c"]);
  });
});

describe("오늘 날 기록(교사 화면 검토 B2)", () => {
  it("A4 의 days 는 오늘(학원 날짜)까지 — 오늘은 셈에서 뺀다(counted: false) · 그날 기록도 오늘", async () => {
    const hw = await service.createHomework(TEACHER, {
      requestId: uuid(802),
      classIds: [],
      studentIds: [S7],
      settings: { ...SETTINGS, startDate: "2027-01-07" },
    });
    await answer(S7, await homeworkRun(S7, hw.homeworkId, 0, "2027-01-07"), [
      ANSWER[0]!,
    ]);
    const a4 = await service.studentReport(TEACHER, S7, {
      from: "2027-01-01",
      to: "2027-01-31",
    });
    expect(
      a4.days.map((d) => [d.date, d.mark, d.counted, d.done, d.lateOn]),
    ).toEqual([["2027-01-07", "partial", false, 1, null]]);
    // 수치는 오늘을 빼고 센다(오늘 다 해도 내일부터 든다 — 3차 결정 그대로)
    expect(a4.homework).toMatchObject({ dueDays: 0, itemsDone: 0 });
    const day = await service.homeworkDay(
      TEACHER,
      hw.homeworkId,
      S7,
      "2027-01-07",
    );
    expect([day.mark, day.items.map((i) => i.done)]).toEqual([
      "partial",
      [true, false],
    ]);
    // 오늘은 학원 날짜(KST) — UTC 15:30 은 이미 이튿날이라 그날은 «열림»(UTC 로 셈하면 앞날 · null — 5차 검토 S18 · V10)
    const saved = clock;
    try {
      at("2027-01-07T15:30:00.000Z");
      expect(
        (await service.homeworkDay(TEACHER, hw.homeworkId, S7, "2027-01-08"))
          .mark,
      ).toBe("open");
      at("2027-01-07T14:59:59.999Z");
      expect(
        (await service.homeworkDay(TEACHER, hw.homeworkId, S7, "2027-01-08"))
          .mark,
      ).toBeNull();
    } finally {
      clock = saved;
    }
  });
});

describe("A4 머리의 지점 이름(교사 화면 2차 검토 S1)", () => {
  it("A4 응답의 branchName — 접근 배선이 준 이름 그대로 · 이름을 모르면 null(화면은 «오늘의 영어») · 학생의 지점을 고르는 운영 배선은 RuntimeAccess 시험(7차 검토 S25)", async () => {
    at("2027-01-08T01:00:00.000Z");
    const period = { from: "2027-01-01", to: "2027-01-31" };
    expect((await service.studentReport(TEACHER, S1, period)).branchName).toBe(
      "푸른숲 영어",
    );
    const saved = BRANCH_NAMES[BRANCH]!;
    delete BRANCH_NAMES[BRANCH];
    try {
      expect(
        (await service.studentReport(TEACHER, S1, period)).branchName,
      ).toBeNull();
    } finally {
      BRANCH_NAMES[BRANCH] = saved;
    }
  });
});

describe("학생 — 이어 할 번호 · 서버 지금 시각", () => {
  it("이어 할 번호 — 혼자 연습에서 이번 회독에 아직 안 끝낸 가장 앞 번호(records 줄 · sets/{id} 같은 값)", async () => {
    at("2027-01-08T01:00:00.000Z");
    const resume = async (studentId: string) => {
      const records = await service.studentRecords(session(studentId), {
        setId: SET.setId,
      });
      const outline = await service.setOutline(session(studentId), SET.setId);
      // 판을 하나도 안 연 회차는 records 에 줄이 없다(화면은 sets/{id} 의 값을 쓴다)
      if (records.rounds.length)
        expect(records.rounds[0]!.resumeNumber).toBe(outline.resumeNumber);
      return outline.resumeNumber;
    };
    // 안 한 회차 — 이어 할 것이 없다(학생 화면 2차 검토 §2-3 — «1번부터»와 «안 함»을 겸하지 않는다)
    expect(await resume(S4)).toBeNull();
    const first = await selfRun(S4, 0);
    // 연 판만 있고 끝낸 문항이 없어도 null — 그 번호(1번)로 열면 그 판이 이어진다
    expect(await resume(S4)).toBeNull();
    await answer(S4, first, [ANSWER[0]!]);
    // 연 채로 둔 판은 끝낸 것이 아니다 — 그 번호로 열면 그 판이 이어진다
    const open = await selfRun(S4, 1);
    expect(await resume(S4)).toBe(2);
    expect((await selfRun(S4, 1)).runId).toBe(open.runId);
    await answer(S4, open, [ANSWER[1]!]);
    expect(await resume(S4)).toBe(3);
    await answer(S4, await selfRun(S4, 2), [ANSWER[2]!]);
    // 다 끝냈으면 null — 다음 회독을 시작하면 그 회독에서 다시 센다
    expect(await resume(S4)).toBeNull();
    await answer(S4, await selfRun(S4, 0), [ANSWER[0]!]);
    expect(await resume(S4)).toBe(2);
    // 문항 칸(학생 화면 F8) — 마지막으로 끝낸 판의 받아쓰기 처음 점수 · 합격
    const [round] = (
      await service.studentRecords(session(S4), { setId: SET.setId })
    ).rounds;
    expect(
      round!.items.map((i) => [
        i.number,
        i.done,
        i.firstTryCorrect,
        i.dictationFirstScore,
        i.dictationFirstPassed,
      ]),
    ).toEqual([
      [1, true, true, 100, true],
      [2, true, true, 100, true],
      [3, true, true, 100, true],
    ]);
  });

  it("records 회차 줄의 문항 칸 — 번호 차례 · 끝냈나 · 한 번에 맞힘(첫 답) · 받아쓰기 처음 점수 · 다시 들은 수 · 걸린 시간", async () => {
    const [round] = (
      await service.studentRecords(session(S1), { setId: SET.setId })
    ).rounds;
    // 걸린 시간은 아래에서 따로 본다
    expect(round!.items).toEqual([
      expect.objectContaining({
        itemId: ITEMS[0],
        number: 1,
        type: "reply",
        done: true,
        firstTryCorrect: false,
        dictationFirstScore: null,
        dictationFirstPassed: null,
        sentencePlays: 3,
      }),
      expect.objectContaining({
        // 첫 답은 01-03 혼자 연습(틀림) · 기록은 마지막으로 끝낸 숙제 판(받아쓰기 없음)
        itemId: ITEMS[1],
        number: 2,
        type: "number",
        done: true,
        firstTryCorrect: false,
        dictationFirstScore: null,
        dictationFirstPassed: null,
        sentencePlays: 0,
      }),
      expect.objectContaining({
        itemId: ITEMS[2],
        number: 3,
        type: "gist",
        done: false,
        firstTryCorrect: null,
        dictationFirstScore: null,
        dictationFirstPassed: null,
        sentencePlays: 0,
      }),
    ]);
    expect(typeof round!.items[0]!.elapsedMs).toBe("number");
    expect(round!.items[2]!.elapsedMs).toBeNull();
    // 회차 줄의 수와 문항 칸이 같은 원천
    expect(round!.done).toBe(round!.items.filter((i) => i.done).length);
    expect(round!.firstTryCorrect).toBe(
      round!.items.filter((i) => i.firstTryCorrect).length,
    );
  });

  it("records 문항 칸의 받아쓰기 처음 점수 · 합격은 그 판의 처음 받아쓰기 — 다시 받아써서 합격한 문항(5차 검토 S18 · V27)", async () => {
    at("2027-01-10T01:00:00.000Z");
    const hw = await service.createHomework(TEACHER, {
      requestId: uuid(804),
      classIds: [],
      studentIds: [S8],
      settings: {
        ...SETTINGS,
        startDate: "2027-01-10",
        dictationScope: "all",
        retryBelowPass: true,
      },
    });
    let v = await homeworkRun(S8, hw.homeworkId, 0, "2027-01-10");
    tick(30);
    v = await run(S8, v, { type: "listened" });
    v = await run(S8, v, { type: "answer", choice: ANSWER[0]! });
    expect(v.phase).toBe("dictation");
    const sheet = (right: boolean) =>
      v.dictation!.sheet.map((x) => ({
        index: x.index,
        answers: right ? x.answers : x.answers.map(() => "zzz"),
      }));
    // 처음은 다 틀려 미달 → 다시(합격선 미달이면 다시) → 다 맞혀 합격
    v = await run(S8, v, {
      type: "dictation",
      form: v.dictation!.form,
      sentences: sheet(false),
    });
    expect(v.phase).toBe("dictation");
    v = await run(S8, v, {
      type: "dictation",
      form: v.dictation!.form,
      sentences: sheet(true),
    });
    const [round] = (
      await service.studentRecords(session(S8), { setId: SET.setId })
    ).rounds;
    expect(round!.items[0]).toMatchObject({
      done: true,
      dictationFirstScore: 0,
      dictationFirstPassed: false,
    });
    // 그날 기록 — 다시 받아써서 합격한 날은 «처음에 합격»이 아니다 · A4 그날의 «다시 해서 합격»과 같은 날(6차 검토 S19)
    const day = await service.homeworkDay(
      TEACHER,
      hw.homeworkId,
      S8,
      "2027-01-10",
    );
    expect(day!.dictation).toMatchObject({ firstScore: 0, firstPassed: false });
    expect(day!.dictation!.lastScore).toBeGreaterThanOrEqual(70);
    const a4 = await service.studentReport(TEACHER, S8, {
      homeworkId: hw.homeworkId,
    });
    expect(a4.days.find((d) => d.date === "2027-01-10")).toMatchObject({
      dictationScore: 0,
      pass: "retry",
    });
  });

  it("숙제 판 · 실전은 이어 하기에 세지 않는다", async () => {
    // S1 은 숙제로 1 · 2번, 혼자 연습으로 2번을 끝냈다 — 혼자 연습만 세면 1번이 아직
    expect(
      (await service.setOutline(session(S1), SET.setId)).resumeNumber,
    ).toBe(1);
    // S5 는 실전만 쳤다
    let e = await service.startExam(session(S5), SET.setId);
    for (const index of [0, 1, 2]) {
      e = await service.examCommand(session(S5), e.examId, {
        revision: e.revision,
        event: { type: "played", index },
      });
      tick(2);
      e = await service.examCommand(session(S5), e.examId, {
        revision: e.revision,
        event: { type: "answer", index, itemId: ITEMS[index]!, choice: 1 },
      });
      e = await service.examCommand(session(S5), e.examId, {
        revision: e.revision,
        event: { type: "next", index },
      });
    }
    expect(e.finished).toBe(true);
    // 실전만 친 회차는 혼자 연습으로는 안 한 회차 — 이어 할 것이 없다
    const records = await service.studentRecords(session(S5), {});
    expect(records.rounds.map((r) => r.resumeNumber)).toEqual([null]);
  });

  it("서버 지금 시각 — 판 · 실전 응답에 serverNow(ISO)", async () => {
    at("2027-01-09T02:03:04.005Z");
    const v = await selfRun(S6, 0);
    expect(v.serverNow).toBe("2027-01-09T02:03:04.005Z");
    tick(30);
    expect((await run(S6, v, { type: "listened" })).serverNow).toBe(
      "2027-01-09T02:03:34.005Z",
    );
    expect((await service.getRun(session(S6), v.runId)).serverNow).toBe(
      "2027-01-09T02:03:34.005Z",
    );
    const e = await service.startExam(session(S2), SET.setId);
    expect(e.serverNow).toBe("2027-01-09T02:03:34.005Z");
    tick(1);
    expect((await service.getExam(session(S2), e.examId)).serverNow).toBe(
      "2027-01-09T02:03:35.005Z",
    );
    // 이른 «다음»의 거절(NOT_YET)에 실리는 상태에도
    const error = await rejects(
      service.examCommand(session(S2), e.examId, {
        revision: e.revision,
        event: { type: "next", index: 0 },
      }),
      409,
      "NOT_YET",
    );
    expect(
      (error as PracticeError & { detail?: { exam?: { serverNow?: string } } })
        .detail?.exam?.serverNow,
    ).toBe("2027-01-09T02:03:35.005Z");
  });
});

// ── 순수 함수 ──────────────────────────────────────────────────────────

const record = (over: Partial<ItemRecord> = {}): ItemRecord => ({
  done: true,
  firstTryCorrect: true,
  wrongCount: 0,
  sentencePlays: 0,
  heardCounts: [],
  translationUsed: false,
  dictationForm: null,
  dictationScore: null,
  dictationPassed: null,
  dictationFirstScore: null,
  dictationFirstPassed: null,
  dictationAttempts: 0,
  elapsedMs: null,
  ...over,
});

describe("그날 기록의 받아쓰기 칸(순수)", () => {
  const sequence = [
    { setId: "s1", itemId: "i1" },
    { setId: "s1", itemId: "i2" },
    { setId: "s2", itemId: "i3" },
  ];
  const base = {
    studentId: "st",
    date: "2027-01-04",
    today: "2027-01-07",
    settings: {
      ...SETTINGS,
      itemsPerDay: 3,
      dictationScope: "wrongOnly" as const,
    },
    sequence,
    cancelledDate: null,
    items: new Map([
      ["i1", { number: 1, type: "reply" }],
      ["i2", { number: 2, type: "gist" }],
      ["i3", { number: 1, type: "detail" }],
    ]),
    answerOf: () => 2,
  };
  const dictated = (score: number, first: number, passed: boolean) =>
    record({
      firstTryCorrect: false,
      dictationForm: "advanced",
      dictationAttempts: first === score ? 1 : 2,
      dictationFirstScore: first,
      dictationFirstPassed: first >= 70,
      dictationScore: score,
      dictationPassed: passed,
    });
  const homework = (
    itemId: string,
    r: ItemRecord,
    finishedOn = "2027-01-04",
  ) => ({
    studentId: "st",
    date: "2027-01-04",
    itemId,
    record: r,
    late: finishedOn > "2027-01-04",
    runId: `run-${itemId}`,
    setVersion: 1,
    choices: [1],
    finishedOn,
  });

  it("틀린 문항 수 · 형 · 처음 점수 평균 · 처음에 합격했나 · 마지막 점수 평균 — 문항마다 회차가 다르다", () => {
    const day = homeworkDayRecord({
      ...base,
      records: [
        homework("i1", dictated(80, 60, true)),
        homework("i2", record()),
        homework("i3", dictated(90, 90, true), "2027-01-05"),
      ],
    })!;
    expect(day.items.map((i) => i.setId)).toEqual(["s1", "s1", "s2"]);
    expect(day.setId).toBe("s1");
    expect(day.lateOn).toBe("2027-01-05");
    // 늦은 문항이 둘이고 낸 날이 다르면 가장 늦게 낸 날(기록 차례와 무관 — 5차 검토 S18 · V09)
    expect(
      homeworkDayRecord({
        ...base,
        records: [
          homework("i1", record(), "2027-01-06"),
          homework("i3", record(), "2027-01-05"),
        ],
      })!.lateOn,
    ).toBe("2027-01-06");
    expect(
      homeworkDayRecord({
        ...base,
        records: [
          homework("i1", record(), "2027-01-05"),
          homework("i3", record(), "2027-01-06"),
        ],
      })!.lateOn,
    ).toBe("2027-01-06");
    expect(day.dictation).toEqual({
      wrong: 2,
      form: "advanced",
      firstScore: 75,
      // 날 합격은 날 점수(처음 점수 평균 75) ≥ 합격선 70 — 문항마다가 아니다(원장님 규칙 · 리드 결정)
      firstPassed: true,
      lastScore: 85,
    });
  });

  it("받아쓰기 없는 숙제 · 받아쓰기를 한 문항이 없는 날은 null · 숙제 날이 아니면 null", () => {
    const firstTry: FirstTryOf = () => null;
    expect(
      homeworkDayRecord({
        ...base,
        settings: { ...base.settings, dictationScope: "none" },
        records: [homework("i1", dictated(80, 60, true))],
        firstTry,
      })!.dictation,
    ).toBeNull();
    const onTime = homeworkDayRecord({
      ...base,
      records: [homework("i2", record())],
    })!;
    expect(onTime.dictation).toBeNull();
    // 늦은 판이 없으면 lateOn 은 null(제때 끝낸 날짜는 싣지 않는다)
    expect(onTime.lateOn).toBeNull();
    expect(
      homeworkDayRecord({ ...base, date: "2027-01-03", records: [] }),
    ).toBeNull();
    // 취소한 날부터는 null
    expect(
      homeworkDayRecord({ ...base, cancelledDate: "2027-01-04", records: [] }),
    ).toBeNull();
  });
});

describe("이어 할 번호(순수)", () => {
  const items = [
    { itemId: "a", number: 1 },
    { itemId: "b", number: 2 },
    { itemId: "c", number: 3 },
  ];
  const self = (itemId: string, done = true) => ({
    itemId,
    done,
    homework: false,
  });
  it("이번 회독에 아직 안 끝낸 가장 앞 번호 · 다 끝냈으면 null · 숙제 판과 끝나지 않은 판은 세지 않는다", () => {
    expect(resumeNumber(items, [self("a"), self("b", false)])).toBe(2);
    expect(resumeNumber(items, [self("a"), self("c")])).toBe(2);
    expect(resumeNumber(items, [self("a"), self("b"), self("c")])).toBeNull();
    // 둘째 회독에 2번을 끝냈다(예: 실전의 «틀린 문항 연습하기») — 이어 할 것이 있고, 이번 회독은 1번부터
    expect(
      resumeNumber(items, [self("a"), self("b"), self("c"), self("b")]),
    ).toBe(1);
  });
  it("이어 할 것이 없으면 null — 안 한 회차 · 연 판만 있음 · 숙제 판만 있음 · 첫 번호가 1 이 아닌 회차(학생 화면 2차 검토 §2-3)", () => {
    expect(resumeNumber(items, [])).toBeNull();
    // 연 채로 둔 판은 끝낸 것이 아니다 — 이번 회독에 끝낸 문항이 0
    expect(resumeNumber(items, [self("a", false)])).toBeNull();
    expect(
      resumeNumber(items, [{ itemId: "a", done: true, homework: true }]),
    ).toBeNull();
    const later = [
      { itemId: "p", number: 16 },
      { itemId: "q", number: 17 },
    ];
    expect(resumeNumber(later, [])).toBeNull();
    expect(resumeNumber(later, [self("p")])).toBe(17);
    expect(resumeNumber(later, [self("q")])).toBe(16);
    expect(resumeNumber([], [self("a")])).toBeNull();
    // 문항이 번호 차례로 오지 않아도 번호로 센다
    expect(resumeNumber([...items].reverse(), [self("a")])).toBe(2);
  });
});

describe("받아쓰기 합격률 — 원장님 규칙(교사 화면 검토 B3 · F2)", () => {
  const dictated = (score: number, first: number) =>
    record({
      firstTryCorrect: false,
      dictationForm: "basic",
      dictationAttempts: first === score ? 1 : 2,
      dictationFirstScore: first,
      dictationFirstPassed: first >= 70,
      dictationScore: score,
      dictationPassed: score >= 70,
    });
  it("받아쓰기 한 날만 분모 · 날 점수 = 그날 받아쓴 문항의 처음 점수 평균 · 합격 = 날 점수 ≥ 합격선 · 평균은 날 점수의 평균", () => {
    const sequence = Array.from({ length: 10 }, (_, i) => ({
      setId: "s",
      itemId: `i${i + 1}`,
    }));
    const settings = {
      ...SETTINGS,
      itemsPerDay: 2,
      startDate: "2027-02-01",
      endDate: "2027-02-28",
      dictationScope: "wrongOnly" as const,
      passMark: 70,
    };
    const on = (date: string, itemId: string, r: ItemRecord) => ({
      studentId: "st",
      date,
      itemId,
      record: r,
      late: false,
    });
    const days = homeworkDays({
      settings,
      sequence,
      records: [
        // 02-01 처음에 다 맞힘 — 받아쓰기가 없는 날
        on("2027-02-01", "i1", record()),
        on("2027-02-01", "i2", record()),
        // 02-02 하나 틀림 — 처음 60(미달) · 다시 해서 80
        on("2027-02-02", "i3", dictated(80, 60)),
        on("2027-02-02", "i4", record()),
        // 02-03 둘 틀림 — 처음 90 · 60 → 날 점수 75 ≥ 70(문항 하나가 미달이어도 날은 합격)
        on("2027-02-03", "i5", dictated(90, 90)),
        on("2027-02-03", "i6", dictated(60, 60)),
        // 02-04 안 함 — 받아쓰기가 없는 날
        // 02-05 하나만 함 — 틀림 · 처음 80
        on("2027-02-05", "i9", dictated(80, 80)),
      ],
      from: "2027-02-01",
      to: "2027-02-28",
      today: "2027-02-06",
      studentId: "st",
    });
    expect(days.map((d) => [d.date, d.mark, d.dictationScore, d.pass])).toEqual(
      [
        ["2027-02-01", "done", null, null],
        ["2027-02-02", "done", 60, "retry"],
        ["2027-02-03", "done", 75, "first"],
        ["2027-02-04", "missed", null, null],
        ["2027-02-05", "partial", 80, "first"],
      ],
    );
    expect(summarizeDays(days)).toMatchObject({
      dictated: 4,
      dictationDays: 3,
      passFirstDays: 2,
      passRetryDays: 1,
      passRate: 67,
      // 날 점수(60 · 75 · 80)의 평균 — 문항 평균(60 · 90 · 60 · 80 → 73)이 아니다
      averageScore: 72,
    });
    // 받아쓰기 한 날이 없으면 합격률 · 평균은 null
    expect(summarizeDays(days.slice(0, 1))).toMatchObject({
      dictationDays: 0,
      passRate: null,
      averageScore: null,
    });
  });

  it("날 합격은 한 함수 · 한 상수 — 날 평균(5차 검토 S16 · 원장님 확인 2026-12-11) · «문항마다 다»는 바꿀 자리로 남김", () => {
    // 원장님 확인 2026-12-11 — 날 평균
    expect(DICTATION_DAY_PASS_RULE).toBe("dayAverage");
    const day = (...pairs: [number, number][]) =>
      pairs.map(([first, last]) => ({ first, last }));
    // 처음 90 · 60 → 날 점수 75: 날 평균이면 합격 · 문항마다면 하나가 미달(마지막도 60 이라 다시 해서도 아님)
    expect(dictationDayPass(day([90, 90], [60, 60]), 70)).toBe("first");
    expect(
      dictationDayPass(day([90, 90], [60, 60]), 70, "everyItem"),
    ).toBeNull();
    // 미달 문항을 다시 받아써 80 → 문항마다면 «다시 해서 합격»
    expect(dictationDayPass(day([90, 90], [60, 80]), 70, "everyItem")).toBe(
      "retry",
    );
    expect(dictationDayPass(day([90, 90], [80, 80]), 70, "everyItem")).toBe(
      "first",
    );
    // 다시 해서 합격의 경계 — 마지막 점수 평균이 합격선과 같으면 합격(5차 검토 S18 · V13)
    expect(dictationDayPass(day([60, 70]), 70)).toBe("retry");
    expect(dictationDayPass(day([60, 69]), 70)).toBeNull();
    expect(dictationDayPass(day([60, 70]), 70, "everyItem")).toBe("retry");
    // 날 점수는 반올림한 뒤 견준다(69.5 → 70 — A4 점 그래프의 점과 같은 값)
    expect(dictationDayPass(day([70, 70], [69, 69]), 70)).toBe("first");
    // 받아쓴 문항이 없으면 null
    expect(dictationDayPass([], 70)).toBeNull();
    expect(dictationDayPass([], 70, "everyItem")).toBeNull();
  });
});
