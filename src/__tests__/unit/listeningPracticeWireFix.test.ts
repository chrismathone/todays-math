// @vitest-environment node
/**
 * 듣기평가 연습 — Wire 결정 반영(`c9042aba0`)의 다른 에이전트 검토(`feature-wire-review.md`)와 원장님 답(2026-12-11)을
 * 속이 지키는지. 서비스 시험과 같은 바탕(초안 SQL · PGlite · Prisma 6 형). 학생마다 따로 써서 시각이 서로 얽히지 않게.
 *
 *  B1 «틀린 문항 연습»은 다시 듣기부터(학생 Hi-fi 최종 17) · B2 실전 시작에도 숙제 잠금 · B3 A4 기본 기간은 지난달
 *  B4 걸린 시간이 25일을 넘어도 · F2 시간으로 끝난 실전도 리포트에(읽기는 저장하지 않는다) · F3 «다음»의 10초를 서버도
 *  F4 경계(7일째 KST 23:30 · KST 0시 넘어 늦음 · 합격선 69/70) · F5 학생 회차 기록 · S2 · S4 · S6 · S7 · S8
 *  F1 · F6 «한 번에 맞힘»은 그 문항을 처음 푼 때로(원장님 2026-12-11) — 혼자 연습 · 실전 · 숙제 어느 판이든 그 학생 ·
 *  그 문항의 첫 답 하나. 검사표 · 옆 창 · A4 · 회차 리포트 · 학생 숫자가 모두 이 셈을 쓴다.
 *  판 번호(listen-store store.md §8 ②) — 판 · 실전은 연 때의 세트 판을 적고 그 판의 문장 · 문항으로 읽는다(맨 끝 — 판을 올린다).
 */
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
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
  advanceItem,
  startItem,
  type ItemFlowEvent,
  type ItemFlowState,
} from "@/lib/english/listening/practice/flow";
import {
  createPracticeService,
  SELF_PRACTICE_POLICY,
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
/** 1번 reply(정답 2) · 2번 number(3) · 3번 gist(1) — 음원 30초 · 문장 2 ~ 3초 */
const WIRE: ListeningPracticeSet = {
  ...SET,
  setId: uuid(70),
  items: SET.items.map((item, i) => ({
    ...item,
    itemId: uuid(170 + i),
    sentences: item.sentences.map((x) => ({
      ...x,
      en: SCRIPTS[i]![x.index]!,
      ko: `${i + 1}번 ${x.index + 1}문장 해석`,
    })),
  })),
};
const ITEMS = WIRE.items.map((i) => i.itemId);
const ANSWER = WIRE.items.map((i) => i.answer);
/** 아무도 안 푼 둘째 회차 — 중3 이라 중2 숙제 차례에 들지 않는다(학생 회차 기록의 «회차 하나만»을 잰다) */
const UNTOUCHED: ListeningPracticeSet = {
  ...SET,
  setId: uuid(71),
  grade: "middle3",
  items: SET.items.map((item, i) => ({ ...item, itemId: uuid(180 + i) })),
};

const TEACHER = uuid(1);
const BRANCH = uuid(3);
const [SA, SB, SC, SD, SE, SF, SG, SH, SI, SJ, SK, SL] = Array.from(
  { length: 12 },
  (_, i) => uuid(21 + i),
);
const STUDENTS = [SA, SB, SC, SD, SE, SF, SG, SH, SI, SJ, SK, SL] as string[];
const viewer: ScopeViewer = { id: TEACHER, branchId: BRANCH };
const access: PracticeAccess = {
  teacher: async (userId) => {
    if (userId !== TEACHER) throw new PracticeError(404, "NOT_FOUND", "없음");
    return {
      viewer,
      branchName: async () => null,
      classStudentIds: async () => null,
      students: async (wanted) =>
        wanted
          .filter((id) => STUDENTS.includes(id))
          .map((id) => ({ id, name: `학생${STUDENTS.indexOf(id) + 1}` })),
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
let ids = 5000;
const at = (iso: string) => {
  clock = Date.parse(iso);
};
const tick = (seconds: number) => {
  clock += seconds * 1000;
};
const catalog = memoryPracticeCatalog([WIRE, UNTOUCHED]);
const service = createPracticeService({
  db: {
    query: (sql, values) => db.query(sql, values),
    transaction: (run) => db.transaction(run),
  },
  access,
  catalog,
  now: () => new Date(clock),
  newId: () => uuid(ids++),
  // 옛 흐름(다시 듣기 · 다시 풀기)의 판 — 운영의 새 학생 판은 수정안이다(원장님 2026-12-22 · `listeningPracticeStudentRevised.test.ts`)
  flow: "original",
  // 혼자 연습 · 실전을 연 판 — 운영의 학생은 배정된 숙제만(원장님 2026-12-22)
  selfPractice: true,
});
let requests = 700;
const homework = (studentIds: string[], startDate: string, over = {}) =>
  service.createHomework(TEACHER, {
    requestId: uuid(requests++),
    classIds: [],
    studentIds,
    settings: {
      start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
      kind: "original",
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      itemsPerDay: 1,
      startDate,
      endDate: "2027-03-31",
      dictationScope: "none",
      dictationForm: "basic",
      passMark: 70,
      retryBelowPass: false,
      afterRounds: "nextLevel",
      ...over,
    },
  });

type RunView = Awaited<ReturnType<typeof service.startRun>>;
type ExamView = Awaited<ReturnType<typeof service.startExam>>;
const run = (studentId: string, v: RunView, event: never | object) =>
  service.runCommand(session(studentId), v.runId, {
    revision: v.revision,
    event: event as never,
  });
const exam = (studentId: string, e: ExamView, event: object) =>
  service.examCommand(session(studentId), e.examId, {
    revision: e.revision,
    event: event as never,
  });
/** 다시 듣기의 문장을 다 듣고 문제로 */
async function hearAll(studentId: string, v: RunView) {
  for (const sentence of [0, 1, 2]) {
    tick(3);
    v = await run(studentId, v, { type: "heard", sentence });
  }
  return run(studentId, v, { type: "retry" });
}
/** 듣고(듣기 단계면) 차례로 고른다 — 틀리면 다 듣고 다시 */
async function answer(studentId: string, v: RunView, choices: number[]) {
  if (v.phase === "listen") {
    tick(30);
    v = await run(studentId, v, { type: "listened" });
  }
  for (const choice of choices) {
    if (v.phase === "practice") v = await hearAll(studentId, v);
    v = await run(studentId, v, { type: "answer", choice });
  }
  return v;
}
/** 실전을 문항마다 재생 → (고르면) 답 → 다음. null 이면 안 고르고 시간을 보낸다 */
async function sitExam(studentId: string, choices: (number | null)[]) {
  let e = await service.startExam(session(studentId), WIRE.setId);
  for (const [index, choice] of choices.entries()) {
    e = await exam(studentId, e, { type: "played", index });
    if (choice === null) {
      tick(30 + 10 + 3);
      e = await service.getExam(session(studentId), e.examId);
      continue;
    }
    tick(2);
    e = await exam(studentId, e, {
      type: "answer",
      index,
      itemId: ITEMS[index]!,
      choice,
    });
    e = await exam(studentId, e, { type: "next", index });
  }
  return e;
}
const examRow = async (examId: string) =>
  (
    await pg.query<{ revision: number; finished: boolean }>(
      `SELECT revision, finished_at IS NOT NULL AS finished FROM english_listening_practice_exam WHERE id = $1`,
      [examId],
    )
  ).rows[0]!;

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [TEACHER],
    branches: [BRANCH],
    classes: [],
    students: STUDENTS,
  }));
});
afterAll(() => pg.close());

describe("B1 · F2 · F3 «틀린 문항 연습»은 다시 듣기부터 · 시간으로 끝난 실전 · «다음»의 10초", () => {
  let examId = "";
  it("실전 — 안 고른 «다음»은 409 NOT_YET · 시간으로 끝난 실전을 읽어도 저장하지 않는다(한 길: 읽기는 쓰지 않는다)", async () => {
    at("2027-03-02T01:00:00.000Z");
    let e = await service.startExam(session(SA), WIRE.setId);
    examId = e.examId;
    e = await exam(SA, e, { type: "played", index: 0 });
    tick(2);
    e = await exam(SA, e, {
      type: "answer",
      index: 0,
      itemId: ITEMS[0]!,
      choice: 1,
    });
    e = await exam(SA, e, { type: "next", index: 0 });
    e = await exam(SA, e, { type: "played", index: 1 });
    tick(2);
    e = await exam(SA, e, {
      type: "answer",
      index: 1,
      itemId: ITEMS[1]!,
      choice: ANSWER[1],
    });
    e = await exam(SA, e, { type: "next", index: 1 });
    e = await exam(SA, e, { type: "played", index: 2 });
    // 안 고른 채 «다음» — 음성 끝 + 10초 전에는 서버도 받지 않는다(Hi-fi «고르기 전에는 단추가 잠겨 10초»)
    await rejects(exam(SA, e, { type: "next", index: 2 }), 409, "NOT_YET");
    tick(35);
    await rejects(exam(SA, e, { type: "next", index: 2 }), 409, "NOT_YET");
    const before = await examRow(examId);
    // 창을 닫고 떠났다 — 한 시간 뒤 읽기
    tick(3600);
    const read = [
      await service.getExam(session(SA), examId),
      await service.getExam(session(SA), examId),
    ];
    for (const r of read)
      expect(r).toMatchObject({
        finished: true,
        revision: before.revision,
        grade: { correct: 1, total: 3, unanswered: 1 },
      });
    expect(read[0]!.wrong?.map((w) => w.itemId)).toEqual([ITEMS[0], ITEMS[2]]);
    // 읽기는 저장하지 않는다 — 같은 때의 학생 요청과 부딪혀 GET 이 409 를 내던 길이 없어졌다
    expect(await examRow(examId)).toEqual(before);
    expect(before.finished).toBe(false);
    // 쓰는 요청이 오면 그때 시각으로 닫아 적는다(끝났으니 FINISHED 와 새 상태)
    const error = await rejects(
      exam(SA, read[0]!, {
        type: "answer",
        index: 2,
        itemId: ITEMS[2]!,
        choice: 1,
      }),
      409,
      "FINISHED",
    );
    expect(error.detail).toMatchObject({ exam: { finished: true } });
    expect(await examRow(examId)).toMatchObject({ finished: true });
  });

  it("B1 — 이어받은 판의 첫 화면은 다시 듣기 1라운드(학생 Hi-fi 최종 17 «4번 · 다시 듣기 · 1 / 8»)", async () => {
    tick(60);
    let v = await service.startRun(session(SA), {
      setId: WIRE.setId,
      itemId: ITEMS[0]!,
      dictationForm: "basic",
      fromExamId: examId,
    });
    expect(v).toMatchObject({
      phase: "practice",
      wrongCount: 1,
      question: { number: 1 },
      practice: {
        round: 1,
        heard: [],
        translationOn: false,
        translationAllowed: false,
        sentences: [
          { index: 0, speaker: "M", en: "Do you like apples?" },
          { index: 1 },
          { index: 2 },
        ],
      },
    });
    expect(v.practice?.sentences[0]).not.toHaveProperty("ko");
    // 듣기 단계는 없다 · 해석은 잠김 · 다 들어야 문제로
    await rejects(run(SA, v, { type: "listened" }), 409, "OUT_OF_ORDER");
    await rejects(
      run(SA, v, { type: "translation", on: true }),
      409,
      "TRANSLATION_LOCKED",
    );
    await rejects(run(SA, v, { type: "retry" }), 409, "NOT_ALL_HEARD");
    v = await hearAll(SA, v);
    expect(v.phase).toBe("question");
    // 연습에서 또 틀리면 해석이 열린다
    v = await run(SA, v, { type: "answer", choice: 5 });
    expect(v.practice).toMatchObject({ round: 2, translationAllowed: true });
    v = await run(SA, v, { type: "translation", on: true });
    expect(v.practice?.sentences[0]?.ko).toBe("1번 1문장 해석");
  });

  it("F6 — 실전에서 안 고른 문항을 연습에서 맞혀도 «한 번에»가 아니다 · 실전에서 맞힌 문항은 «한 번에»(학생 숫자 · 회차 리포트 같은 셈)", async () => {
    let v = await service.startRun(session(SA), {
      setId: WIRE.setId,
      itemId: ITEMS[2]!,
      dictationForm: "basic",
      fromExamId: examId,
    });
    expect(v.phase).toBe("practice");
    v = await answer(SA, v, [ANSWER[2]!]);
    expect(v.phase).toBe("dictation");
    v = await run(SA, v, {
      type: "dictation",
      form: "basic",
      sentences: [
        { index: 0, answers: ["seven"] },
        { index: 1, answers: ["tonight"] },
      ],
    });
    expect(v.phase).toBe("done");
    const mine = await service.studentRecords(session(SA), {});
    const round = await service.studentRoundReport(TEACHER, SA, WIRE.setId);
    expect(round.report.items.map((i) => [i.number, i.firstTry])).toEqual([
      [1, false],
      [2, true],
      [3, false],
    ]);
    expect(mine.rounds).toEqual([
      expect.objectContaining({
        setId: WIRE.setId,
        total: 3,
        firstTryCorrect: 1,
      }),
    ]);
    expect(mine.rounds[0]!.firstTryCorrect).toBe(round.report.firstTryCorrect);
    // F2 — 시간으로 끝난 실전도 교사 리포트에 «시간 끝»으로 든다(저장 전이어도)
    expect(round.exams).toEqual([
      expect.objectContaining({ examId, score: 33, timeUp: true }),
    ]);
  });
});

describe("B2 실전 시작에도 숙제 잠금 — 아직 받는 숙제 몫(오늘 · 늦은 7일)에 든 문항이 있는 회차", () => {
  it("오늘 몫이 남으면 409 HOMEWORK_FIRST — 숙제를 끝내면 열린다(내일 몫은 잠그지 않는다)", async () => {
    at("2027-03-03T01:00:00.000Z");
    const hw = await homework([SB], "2027-03-03");
    await rejects(
      service.startExam(session(SB), WIRE.setId),
      409,
      "HOMEWORK_FIRST",
    );
    const done = await answer(
      SB,
      await service.startRun(session(SB), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId: hw.homeworkId,
      }),
      [ANSWER[0]!],
    );
    expect(done.phase).toBe("done");
    expect((await service.startExam(session(SB), WIRE.setId)).finished).toBe(
      false,
    );
  });

  it("늦은 몫(기한 뒤 7일 안)이 남아도 잠긴다 — 8일째부터 열린다", async () => {
    at("2027-03-03T01:30:00.000Z");
    await homework([SC], "2027-03-03");
    // 03-03 1번 · 03-04 2번 · 03-05 3번 — 하나도 안 했다
    at("2027-03-06T01:00:00.000Z");
    await rejects(
      service.startExam(session(SC), WIRE.setId),
      409,
      "HOMEWORK_FIRST",
    );
    at("2027-03-12T01:00:00.000Z");
    await rejects(
      service.startExam(session(SC), WIRE.setId),
      409,
      "HOMEWORK_FIRST",
    );
    at("2027-03-13T01:00:00.000Z");
    expect((await service.startExam(session(SC), WIRE.setId)).finished).toBe(
      false,
    );
  });
});

describe("B3 · S6 학생 리포트(A4) 기본 기간은 지난달 — 학원 날짜", () => {
  it("KST 1일 00:30(UTC 로는 전달 말일)에도 지난달 · 1월이면 전해 12월 · 검사표 기본은 이번 달 그대로", async () => {
    at("2027-02-28T15:30:00.000Z"); // 학원 2027-03-01 00:30
    expect((await service.studentReport(TEACHER, SB, {})).period).toEqual({
      from: "2027-02-01",
      to: "2027-02-28",
    });
    at("2027-01-15T01:00:00.000Z");
    expect((await service.studentReport(TEACHER, SB, {})).period).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    });
    at("2027-03-06T01:00:00.000Z");
    const [hw] = await service.listHomeworks(TEACHER);
    expect((await service.homeworkCheck(TEACHER, hw!.homeworkId)).month).toBe(
      "2027-03",
    );
  });

  it("S6 — 기간은 둘 다 주거나 둘 다 뺀다(한쪽만은 400)", async () => {
    for (const query of [{ from: "2027-02-01" }, { to: "2027-02-28" }])
      await rejects(
        service.studentReport(TEACHER, SB, query),
        400,
        "VALIDATION_ERROR",
      );
  });
});

describe("B4 걸린 시간이 25일을 넘어도(정수 칸 넘침)", () => {
  it("혼자 연습 판을 26일 뒤에 끝낸다 — 500 이 아니라 끝 · 표에 그대로", async () => {
    at("2027-03-02T01:00:00.000Z");
    let v = await answer(
      SD,
      await service.startRun(session(SD), {
        setId: WIRE.setId,
        itemId: ITEMS[1]!,
        dictationForm: "basic",
      }),
      [ANSWER[1]!],
    );
    expect(v.phase).toBe("dictation");
    tick(26 * 86_400);
    v = await run(SD, v, {
      type: "dictation",
      form: "basic",
      sentences: [{ index: 0, answers: ["station"] }],
    });
    expect(v.phase).toBe("done");
    const elapsed = v.result!.record.elapsedMs!;
    expect(elapsed).toBeGreaterThan(2 ** 31);
    expect(typeof elapsed).toBe("number");
    const [row] = (
      await pg.query<{ elapsed_ms: unknown }>(
        `SELECT elapsed_ms FROM english_listening_practice_run WHERE id = $1`,
        [v.runId],
      )
    ).rows;
    expect(Number(row!.elapsed_ms)).toBe(elapsed);
  });
});

describe("F4 경계", () => {
  it("기한 + 7일째 KST 23:30 — 사건 · 혼자 연습 잠금 · 오늘 목록의 늦은 몫이 아직 산다 · 8일째 0시에 닫힌다", async () => {
    at("2027-03-02T01:00:00.000Z");
    const hw = await homework([SE], "2027-03-02");
    let v = await service.startRun(session(SE), {
      setId: WIRE.setId,
      itemId: ITEMS[0]!,
      homeworkId: hw.homeworkId,
    });
    at("2027-03-09T14:30:00.000Z"); // 학원 03-09 23:30 = 03-02 + 7일
    const today = await service.today(session(SE));
    expect(today.homeworks[0]?.late.map((d) => d.date)).toContain("2027-03-02");
    await rejects(
      service.startRun(session(SE), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        dictationForm: "basic",
      }),
      409,
      "HOMEWORK_FIRST",
    );
    v = await run(SE, v, { type: "listened" });
    expect(v.phase).toBe("question");
    at("2027-03-09T15:00:00.000Z"); // 학원 03-10 00:00 = 8일째
    await rejects(
      run(SE, v, { type: "answer", choice: ANSWER[0] }),
      409,
      "LATE_CLOSED",
    );
    expect(
      (
        await service.startRun(session(SE), {
          setId: WIRE.setId,
          itemId: ITEMS[0]!,
          dictationForm: "basic",
        })
      ).phase,
    ).toBe("listen");
  });

  it("KST 0시 넘어(UTC 로는 아직 기한 날) 끝낸 숙제는 늦음", async () => {
    at("2027-03-02T01:00:00.000Z");
    const hw = await homework([SF], "2027-03-02");
    at("2027-03-02T15:30:00.000Z"); // 학원 03-03 00:30
    const v = await answer(
      SF,
      await service.startRun(session(SF), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId: hw.homeworkId,
        homeworkDate: "2027-03-02",
      }),
      [ANSWER[0]!],
    );
    expect(v.phase).toBe("done");
    at("2027-03-04T01:00:00.000Z");
    const row = (await service.homeworkCheck(TEACHER, hw.homeworkId)).rows[0]!;
    expect(row.marks["2027-03-02"]).toBe("done");
    expect(row.late["2027-03-02"]).toBe(true);
    expect(row.lateDays).toBe(1);
  });

  it("혼자 연습의 합격선 70 — 69 는 미달 · 70 은 합격(다시 없이 끝)", () => {
    const T0 = "2027-03-02T01:00:00.000Z";
    const t = (s: number) => new Date(Date.parse(T0) + s * 1000).toISOString();
    const shape = {
      sentenceCount: 3,
      choiceCount: 5,
      answer: 2,
      audioMs: 20_000,
      sentenceMs: [1_000, 1_000, 1_000],
    };
    const finish = (score: number) => {
      let s: ItemFlowState = startItem(
        shape,
        { ...SELF_PRACTICE_POLICY, dictationForm: "basic" },
        T0,
      );
      for (const [event, sec] of [
        [{ type: "listened" }, 30],
        [{ type: "answer", choice: 2 }, 40],
        [{ type: "dictated", form: "basic", score }, 60],
      ] as [ItemFlowEvent, number][]) {
        const r = advanceItem(s, event, t(sec));
        if (!r.ok) throw new Error(r.code);
        s = r.state;
      }
      return s;
    };
    expect(finish(69)).toMatchObject({
      phase: "done",
      dictation: { attempts: [{ score: 69, passed: false }] },
    });
    expect(finish(70)).toMatchObject({
      phase: "done",
      dictation: { attempts: [{ score: 70, passed: true }] },
    });
  });
});

describe("F1 · F6 «한 번에 맞힘»은 그 문항을 처음 푼 때로(원장님 2026-12-11)", () => {
  let hwId = "";
  it("혼자 연습에서 먼저 틀림 → 다음 날 숙제 맞힘 = «한 번에» 아님 · 실전에서 먼저 맞힘 → 숙제 맞힘 = «한 번에» · 다른 학생의 판은 섞이지 않는다", async () => {
    // 학생 H — 03-02 혼자 연습 1번을 틀린다(다시 듣기에 둔 채)
    at("2027-03-02T01:00:00.000Z");
    const self = await answer(
      SH,
      await service.startRun(session(SH), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        dictationForm: "basic",
      }),
      [1],
    );
    expect(self.phase).toBe("practice");
    // 학생 I — 03-02 실전에서 1번을 맞히고 나머지는 시간으로
    await sitExam(SI, [ANSWER[0]!, null, null]);
    // 03-03 부터 둘에게 같은 숙제(1번이 03-03 몫) — 둘 다 숙제에서는 한 번에 맞힌다
    at("2027-03-03T01:00:00.000Z");
    hwId = (await homework([SH, SI], "2027-03-03")).homeworkId;
    for (const student of [SH, SI]) {
      const v = await answer(
        student,
        await service.startRun(session(student), {
          setId: WIRE.setId,
          itemId: ITEMS[0]!,
          homeworkId: hwId,
        }),
        [ANSWER[0]!],
      );
      // 판 하나의 기록은 그 판의 것 그대로(처음 고른 답이 맞음)
      expect(v.result?.record.firstTryCorrect).toBe(true);
    }
    at("2027-03-04T01:00:00.000Z");
    const sheet = await service.homeworkCheck(TEACHER, hwId);
    const rows = new Map(sheet.rows.map((r) => [r.studentId, r]));
    expect(rows.get(SH)).toMatchObject({
      itemsDone: 1,
      firstTryCorrect: 0,
      firstTryRate: 0,
    });
    expect(rows.get(SI)).toMatchObject({
      itemsDone: 1,
      firstTryCorrect: 1,
      firstTryRate: 100,
    });
    // 옆 창(그날 기록) — 그 문항의 첫 답이 어디서 났는지
    const h = await service.studentReport(TEACHER, SH, {
      from: "2027-03-01",
      to: "2027-03-31",
      homeworkId: hwId,
    });
    expect(h.homework.firstTryCorrect).toBe(0);
    expect(h.days[0]).toMatchObject({
      date: "2027-03-03",
      firstTryCorrect: 0,
      items: [
        {
          itemId: ITEMS[0],
          number: 1,
          done: true,
          firstTry: {
            correct: false,
            kind: "self",
            date: "2027-03-02",
            earlier: true,
          },
        },
      ],
    });
    const i = await service.studentReport(TEACHER, SI, {
      from: "2027-03-01",
      to: "2027-03-31",
      homeworkId: hwId,
    });
    expect(i.homework.firstTryCorrect).toBe(1);
    expect(i.days[0]?.items[0]?.firstTry).toEqual({
      correct: true,
      kind: "exam",
      date: "2027-03-02",
      earlier: true,
    });
    expect(i.byType).toMatchObject({ reply: { done: 1, firstTryCorrect: 1 } });
  });

  it("숙제가 첫 판이면 지금과 같다 — 표지는 «이 숙제» · 앞선 판 없음", async () => {
    at("2027-03-03T02:00:00.000Z");
    const hw = await homework([SJ], "2027-03-03");
    await answer(
      SJ,
      await service.startRun(session(SJ), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        homeworkId: hw.homeworkId,
      }),
      [1, ANSWER[0]!],
    );
    at("2027-03-04T01:00:00.000Z");
    const report = await service.studentReport(TEACHER, SJ, {
      from: "2027-03-01",
      to: "2027-03-31",
      homeworkId: hw.homeworkId,
    });
    expect(report.days[0]?.items[0]?.firstTry).toEqual({
      correct: false,
      kind: "homework",
      date: "2027-03-03",
      earlier: false,
    });
    expect(
      (await service.homeworkCheck(TEACHER, hw.homeworkId)).rows[0],
    ).toMatchObject({ itemsDone: 1, firstTryCorrect: 0 });
  });
});

describe("F5 학생 회차 기록 — 한 번에 맞힘 / 문항 수 · 받아쓰기 평균(학생 Hi-fi 대표 숫자)", () => {
  it("회차마다 · 회차 하나만 · 없는 회차 404 · 남의 판은 안 섞임 · 교사 회차 리포트와 같은 셈", async () => {
    at("2027-03-05T01:00:00.000Z");
    let v = await answer(
      SG,
      await service.startRun(session(SG), {
        setId: WIRE.setId,
        itemId: ITEMS[0]!,
        dictationForm: "basic",
      }),
      [ANSWER[0]!],
    );
    const first = await run(SG, v, {
      type: "dictation",
      form: "basic",
      sentences: [
        { index: 0, answers: ["apples"] },
        { index: 1, answers: ["yesterday"] },
      ],
    });
    v = await answer(
      SG,
      await service.startRun(session(SG), {
        setId: WIRE.setId,
        itemId: ITEMS[1]!,
        dictationForm: "basic",
      }),
      [1, ANSWER[1]!],
    );
    const second = await run(SG, v, {
      type: "dictation",
      form: "basic",
      sentences: [
        { index: 0, answers: ["station"] },
        { index: 1, skipped: true },
      ],
    });
    const scores = [first, second].map((x) => x.result!.dictation!.score);
    expect(scores[0]).toBe(100);
    expect(scores[1]).toBeLessThan(100);
    const all = await service.studentRecords(session(SG), {});
    expect(all.rounds).toEqual([
      {
        setId: WIRE.setId,
        grade: "middle2",
        year: 2026,
        round: 2,
        kind: "original",
        total: 3,
        done: 2,
        firstTryCorrect: 1,
        dictationAverage: Math.round((scores[0]! + scores[1]!) / 2),
        sentencePlays: 3,
        // 1 · 2번을 혼자 연습으로 끝냈다 — 이어 할 번호는 3
        resumeNumber: 3,
        // 문항 칸(학생 화면 F8) — 회차 줄의 수와 같은 원천
        items: [
          expect.objectContaining({
            itemId: ITEMS[0],
            number: 1,
            done: true,
            firstTryCorrect: true,
            dictationFirstScore: scores[0],
          }),
          expect.objectContaining({
            itemId: ITEMS[1],
            number: 2,
            done: true,
            firstTryCorrect: false,
            dictationFirstScore: scores[1],
            dictationFirstPassed: scores[1]! >= 70,
          }),
          expect.objectContaining({
            itemId: ITEMS[2],
            number: 3,
            done: false,
            firstTryCorrect: null,
            dictationFirstScore: null,
          }),
        ],
        byType: {
          reply: { total: 1, done: 1, firstTryCorrect: 1 },
          number: { total: 1, done: 1, firstTryCorrect: 0 },
          gist: { total: 1, done: 0, firstTryCorrect: 0 },
        },
      },
    ]);
    expect(
      await service.studentRecords(session(SG), { setId: WIRE.setId }),
    ).toEqual(all);
    // 있는 회차라도 안 푼 회차는 빈 목록 — 목록에 안 푼 회차가 끼지 않는다
    expect(
      await service.studentRecords(session(SG), { setId: UNTOUCHED.setId }),
    ).toEqual({ rounds: [] });
    await rejects(
      service.studentRecords(session(SG), { setId: uuid(999) }),
      404,
      "NOT_FOUND",
    );
    // 판이 없는 학생은 빈 목록(남의 판이 섞이지 않는다)
    expect((await service.studentRecords(session(SJ), {})).rounds).toEqual([
      expect.objectContaining({ firstTryCorrect: 0, done: 1 }),
    ]);
    const teacher = await service.studentRoundReport(TEACHER, SG, WIRE.setId);
    expect(teacher.report).toMatchObject({
      firstTryCorrect: 1,
      done: 2,
      averageScore: all.rounds[0]!.dictationAverage,
    });
  });
});

describe("S2 · S4 · S7 · S8", () => {
  it("S2 — 판 투영에 받아쓰기 형이 늘 있다 · 열린 판을 다른 형으로 다시 열면 열린 판의 형이 온다", async () => {
    at("2027-03-06T01:00:00.000Z");
    const v = await service.startRun(session(SG), {
      setId: WIRE.setId,
      itemId: ITEMS[2]!,
      dictationForm: "advanced",
    });
    expect(v).toMatchObject({ phase: "listen", dictationForm: "advanced" });
    const again = await service.startRun(session(SG), {
      setId: WIRE.setId,
      itemId: ITEMS[2]!,
      dictationForm: "basic",
    });
    expect(again).toMatchObject({
      runId: v.runId,
      dictationForm: "advanced",
    });
  });

  it("S4 — A4 의 실전 줄에 학년이 없다", async () => {
    at("2027-03-20T01:00:00.000Z");
    const report = await service.studentReport(TEACHER, SI, {
      from: "2027-03-01",
      to: "2027-03-31",
    });
    expect(report.exams).toEqual([
      expect.objectContaining({ year: 2026, round: 2, kind: "original" }),
    ]);
    expect(report.exams[0]).not.toHaveProperty("grade");
    expect(JSON.stringify(report.exams)).not.toMatch(/middle2|중2/);
  });

  it("S7 — 저장된 숙제 설정을 읽을 때 지금 계약의 기본값을 채운다", async () => {
    at("2027-03-06T02:00:00.000Z");
    const hw = await homework([SJ], "2027-03-06");
    await pg.query(
      `UPDATE english_listening_practice_homework
       SET settings = settings - 'afterRounds' - 'retryBelowPass' - 'dictationForm' WHERE id = $1`,
      [hw.homeworkId],
    );
    expect(
      (await service.getHomework(TEACHER, hw.homeworkId)).settings,
    ).toMatchObject({
      afterRounds: "nextLevel",
      retryBelowPass: true,
      dictationForm: "basic",
    });
  });

  it("S8 — 숙제 시작일은 오늘(학원 날짜)부터 — 지난날은 400", async () => {
    at("2027-03-06T15:30:00.000Z"); // 학원 03-07 00:30
    await rejects(homework([SJ], "2027-03-06"), 400, "VALIDATION_ERROR");
    expect((await homework([SJ], "2027-03-07")).homeworkId).toBeTruthy();
  });
});

describe("초안 SQL 의 RLS — 기존 듣기 표와 같이(store.md §8 ③)", () => {
  it("초안이 만드는 표 전부(손 목록이 아니라 CREATE TABLE 에서 — 5차 검토 F15)에 RLS 가 켜져 있고 PUBLIC 에 권한이 없다", async () => {
    // 연습 표 초안 전부 — 세트 저장소를 합치면 `listening-practice-set-tables.sql` 도 든다. 읽은 초안을 **이 시험의 새 DB 에
    // 다 깐다**(6차 검토 F16 — 공용 바탕 `practicePglite` 는 초안 하나만 깔아, 세트 표 초안이 들어오면 RLS 가 맞아도
    // «읽은 표 8 · DB 의 표 5»로 빨갛던 것). 읽은 것 = 깐 것이 짜임으로 맞아 합칠 때 바꿀 것이 없다. 차례는 **참조 차례** —
    // 다른 초안의 표를 REFERENCES 로 가리키는 초안은 그 초안 뒤(이름 차례만 두면 신호 표 초안 `…-signal-table.sql` 이 판 · 실전 표
    // 초안 `…-tables.sql` 보다 먼저 깔려 «relation does not exist» — 통합 때 고침). 같은 차례 안에서는 이름 차례
    const unordered = readdirSync("prisma/drafts")
      .filter((name) => /^listening-practice.*\.sql$/.test(name))
      .sort()
      .map((name) => {
        const sql = readFileSync(`prisma/drafts/${name}`, "utf8");
        const code = sql.replace(/--[^\n]*/g, "");
        const names = (re: RegExp) =>
          new Set([...code.matchAll(re)].map((m) => m[1]!.toLowerCase()));
        return {
          name,
          sql,
          creates: names(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)/gi),
          refers: names(/REFERENCES\s+"?(\w+)"?/gi),
        };
      });
    const drafts: string[] = [];
    const laid = new Set<string>();
    while (laid.size < unordered.length) {
      const next = unordered.find(
        (d) =>
          !laid.has(d.name) &&
          unordered.every(
            (o) =>
              o === d ||
              laid.has(o.name) ||
              ![...d.refers].some((t) => o.creates.has(t) && !d.creates.has(t)),
          ),
      );
      // 서로 가리키는 초안이 생기면 여기서 멈춘다(차례를 지을 수 없다)
      expect(next, "초안끼리 서로 가리킨다").toBeDefined();
      laid.add(next!.name);
      drafts.push(next!.sql);
    }
    const tables = [
      ...drafts
        .join("\n")
        .matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)/gi),
    ].map((m) => m[1]!.toLowerCase());
    // 모집단이 빈 것으로 초록이 되지 않게 — 연습 표 다섯(한마디 표 포함) + 세트 저장소 표 셋(세트 · 판 · 그림)
    expect(tables).toContain("english_listening_practice_report_note");
    expect(tables).toContain("english_listening_practice_image");
    expect(tables.length).toBeGreaterThanOrEqual(8);
    const own = new PGlite();
    // 단정이 빨가도 PGlite 를 닫는다(7차 검토 메모)
    let rows: {
      relname: string;
      rls: boolean;
      select: boolean;
      write: boolean;
    }[];
    try {
      // 초안이 기대는 바탕 표(공용 바탕 `practicePglite` 와 같은 넷)
      await own.exec(`
        CREATE TABLE "user"(id uuid PRIMARY KEY);
        CREATE TABLE branch(id uuid PRIMARY KEY);
        CREATE TABLE class(id uuid PRIMARY KEY);
        CREATE TABLE student(id uuid PRIMARY KEY);
      `);
      for (const draft of drafts) await own.exec(draft);
      rows = (
        await own.query<{
          relname: string;
          rls: boolean;
          select: boolean;
          write: boolean;
        }>(
          `SELECT c.relname, c.relrowsecurity AS rls,
             has_table_privilege('public', c.oid, 'SELECT') AS select,
             has_table_privilege('public', c.oid, 'INSERT')
               OR has_table_privilege('public', c.oid, 'UPDATE')
               OR has_table_privilege('public', c.oid, 'DELETE') AS write
           FROM pg_class c
           WHERE c.relkind = 'r' AND c.relname LIKE 'english\\_listening\\_practice\\_%'
           ORDER BY c.relname`,
        )
      ).rows;
    } finally {
      await own.close();
    }
    // 만든 표 = 연습 표 전부 = RLS 를 켠 표 = PUBLIC 권한 없음
    expect(rows).toEqual(
      [...tables].sort().map((relname) => ({
        relname,
        rls: true,
        select: false,
        write: false,
      })),
    );
  });
});

describe("판 번호 — 판 · 실전은 연 때의 세트 판으로 읽는다(store.md §8 ② · 맨 끝: 판을 올린다)", () => {
  /** 세트를 고친 새 판 — 2번 문항의 첫 문장 글과 정답 · 1번 문항의 발문이 바뀐다 */
  const edited = (stem: string) => ({
    ...WIRE,
    items: WIRE.items.map((item, i) =>
      i === 1
        ? {
            ...item,
            answer: 4,
            sentences: item.sentences.map((x) =>
              x.index === 0 ? { ...x, en: "Where is the museum?" } : x,
            ),
          }
        : i === 0
          ? { ...item, stemKo: stem }
          : item,
    ),
  });
  const versionOf = async (table: "run" | "exam", id: string) =>
    (
      await pg.query<{ v: number }>(
        `SELECT set_version AS v FROM english_listening_practice_${table} WHERE id = $1`,
        [id],
      )
    ).rows[0]!.v;

  it("열린 판은 옛 판의 문장 · 정답 · 받아쓰기로 끝까지 — 새로 연 판은 새 판 · 열린 실전은 연 판의 문항을 보인다", async () => {
    at("2027-04-01T01:00:00.000Z");
    let v = await answer(
      SK,
      await service.startRun(session(SK), {
        setId: WIRE.setId,
        itemId: ITEMS[1]!,
        dictationForm: "basic",
      }),
      [1],
    );
    expect(await versionOf("run", v.runId)).toBe(1);
    expect(catalog.publish(edited("1번 발문 2판"))).toBe(2);
    // 다시 읽어도 · 다시 열어도 1판의 문장 · 판 응답의 판 번호도 1(그림 주소의 판 — 세트 저장소 2차 2B1)
    v = await service.getRun(session(SK), v.runId);
    expect(v.practice?.sentences[0]?.en).toBe("Where is the station?");
    expect(v.setVersion).toBe(1);
    const reopened = await service.startRun(session(SK), {
      setId: WIRE.setId,
      itemId: ITEMS[1]!,
      dictationForm: "basic",
    });
    expect(reopened.runId).toBe(v.runId);
    expect(reopened.practice?.sentences[0]?.en).toBe("Where is the station?");
    // 정답은 연 때의 것(3) · 받아쓰기 지면과 채점도 1판의 글
    v = await answer(SK, v, [ANSWER[1]!]);
    expect(v.phase).toBe("dictation");
    expect(JSON.stringify(v.dictation)).not.toContain("museum");
    v = await run(SK, v, {
      type: "dictation",
      form: "basic",
      sentences: [{ index: 0, answers: v.dictation!.sheet[0]!.answers }],
    });
    expect(v.result?.correctAnswer).toBe(ANSWER[1]);
    expect(v.result?.dictation?.sentences[0]).toMatchObject({
      index: 0,
      correct: true,
      answers: ["station"],
    });
    expect(v.result?.script[0]?.en).toBe("Where is the station?");
    // 끝낸 뒤 새로 연 판은 2판 — 새 정답(4) · 새 문장
    const fresh = await service.startRun(session(SK), {
      setId: WIRE.setId,
      itemId: ITEMS[1]!,
      dictationForm: "basic",
    });
    expect(await versionOf("run", fresh.runId)).toBe(2);
    expect(fresh.setVersion).toBe(2);
    const done = await answer(SK, fresh, [4]);
    expect(done.phase).toBe("dictation");
    expect(JSON.stringify(done.dictation)).toContain("museum");

    // 실전 — 2판으로 시작 · 중간에 3판이 올라도 화면은 2판의 발문
    tick(60);
    let e = await service.startExam(session(SK), WIRE.setId);
    expect(await versionOf("exam", e.examId)).toBe(2);
    expect(e.step?.items[0]?.stemKo).toBe("1번 발문 2판");
    expect(catalog.publish(edited("1번 발문 3판"))).toBe(3);
    e = await service.getExam(session(SK), e.examId);
    expect(e.step?.items[0]?.stemKo).toBe("1번 발문 2판");
    e = await exam(SK, e, { type: "played", index: 0 });
    expect(e.step?.items[0]?.stemKo).toBe("1번 발문 2판");
    expect(e.setVersion).toBe(2);
    // 열린 실전을 다시 시작해도 그 실전의 판(2판)으로 보인다(세트 저장소 2차 2S3 — R19)
    const again = await service.startExam(session(SK), WIRE.setId);
    expect([
      again.examId,
      again.setVersion,
      again.step?.items[0]?.stemKo,
    ]).toEqual([e.examId, 2, "1번 발문 2판"]);
    // 새 실전은 지금 판(3)
    tick(600);
    const next = await service.startExam(session(SK), WIRE.setId);
    expect(next.examId).not.toBe(e.examId);
    expect(await versionOf("exam", next.examId)).toBe(3);
    expect(next.step?.items[0]?.stemKo).toBe("1번 발문 3판");
  });

  it("A4 의 «다시 들은 문장» 글은 그 판이 연 판의 것 · 숙제 줄의 판 번호(세트 저장소 2차 2S3 — R20 · 2B1)", async () => {
    at("2027-05-03T01:00:00.000Z");
    const hw = await homework([SL], "2027-05-03", { endDate: "2027-05-31" });
    const todayItem = async () =>
      (await service.today(session(SL))).homeworks[0]!.items[0]!;
    expect(await todayItem()).toMatchObject({
      itemId: ITEMS[0],
      setVersion: null,
    });
    // 지금 판(3)으로 연 숙제 판 — 한 번 틀리고 문장을 다 듣고 맞힌다(받아쓰기 없음이라 끝)
    let v = await service.startRun(session(SL), {
      setId: WIRE.setId,
      itemId: ITEMS[0]!,
      homeworkId: hw.homeworkId,
    });
    expect(v.setVersion).toBe(3);
    v = await answer(SL, v, [1, ANSWER[0]!]);
    expect(v.phase).toBe("done");
    expect(await todayItem()).toMatchObject({ status: "done", setVersion: 3 });
    // 4판 — 1번 첫 문장의 글이 바뀐다
    expect(
      catalog.publish({
        ...edited("1번 발문 3판"),
        items: edited("1번 발문 3판").items.map((item, i) =>
          i === 0
            ? {
                ...item,
                sentences: item.sentences.map((x) =>
                  x.index === 0 ? { ...x, en: "Do you like pears?" } : x,
                ),
              }
            : item,
        ),
      }),
    ).toBe(4);
    // A4 는 오늘 전 숙제 날을 센다 — 다음 날 읽는다
    at("2027-05-04T01:00:00.000Z");
    const report = await service.studentReport(TEACHER, SL, {
      homeworkId: hw.homeworkId,
    });
    expect(report.replayed[0]).toMatchObject({
      itemId: ITEMS[0],
      sentence: 0,
      plays: 1,
      en: "Do you like apples?",
    });
  });
});
