// @vitest-environment node
/**
 * 듣기 과제의 결과가 바뀐 뒤 에이와에 보내는 «가져가라» 신호(2026-12-24) — 어디서 부르고 어디서 안 부르나.
 * 실제 API 경로(`handlePracticeHttp`) · 실제 서비스 · PGlite 표로 돈다. 신호가 실제로 나가는 것은 `resultsWake.test.ts` 가 본다.
 * 🔴 신호는 덤이다 — 훅이 없거나 던져도 학생 · 교사가 받는 답은 글자 하나 달라지지 않는다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PracticeHttpDeps } from "@/lib/english/listening/practice/http";
import { practiceHttpDeps } from "@/lib/english/listening/practice/runtime.server";
import type { PracticeService } from "@/lib/english/listening/practice/service";
import {
  wakeEywaStudentResults,
  wakeEywaStudentsResults,
} from "@/lib/eywa/resultsWake";

import { SET, uuid } from "../helpers/listeningPracticeFixture";
import {
  C1,
  practiceCaller,
  practiceServer,
  S1,
  S2,
  T1,
} from "../helpers/listeningPracticeServer";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db: { $queryRawUnsafe: query } }));
vi.mock("@/lib/auth", () => ({ auth: () => Promise.resolve(null) }));
vi.mock("@/lib/eywa/resultsWake", () => ({
  wakeEywaStudentResults: vi.fn(),
  wakeEywaStudentsResults: vi.fn(),
}));

const TODAY = "2026-12-14";
const ANSWER = new Map(SET.items.map((i) => [i.itemId, i.answer]));
const [FIRST, SECOND] = SET.items.map((i) => i.itemId) as [string, string];

const graded = vi.fn();
const cancelled = vi.fn();
let s: Awaited<ReturnType<typeof practiceServer>>;
let base = 90_000;
const start = async (
  hooks: Pick<PracticeHttpDeps, "graded" | "cancelled"> = { graded, cancelled },
) => {
  base += 1000;
  s = await practiceServer(base, [SET], hooks);
};
beforeEach(() => {
  graded.mockReset();
  cancelled.mockReset();
});
afterEach(() => s.pg.close());

async function issue(mode: "steps" | "exam") {
  const { status, body } = await s.call(T1, "POST", "homeworks", {
    requestId: uuid(base + (mode === "exam" ? 900 : 901)),
    classIds: [C1],
    studentIds: [],
    settings: {
      start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
      kind: "original",
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      itemsPerDay: 2,
      startDate: TODAY,
      endDate: "2026-12-20",
      dictationScope: "wrongOnly",
      dictationForm: "basic",
      passMark: 70,
      retryBelowPass: true,
      afterRounds: "stop",
    },
    ...(mode === "exam" ? { mode } : {}),
  });
  expect(status).toBe(201);
  return body.homeworkId as string;
}
const openRun = async (homeworkId: string, itemId: string) =>
  (
    await s.call(S1, "POST", "runs", {
      setId: SET.setId,
      itemId,
      homeworkId,
      homeworkDate: TODAY,
    })
  ).body;
const event = (
  kind: "runs" | "exams",
  id: string,
  revision: number,
  value: object,
) => s.call(S1, "POST", `${kind}/${id}/events`, { revision, event: value });
/** 문항 하나를 답한다 — 맞히면 그 자리에서 끝난다 */
const answer = async (homeworkId: string, itemId: string, right = true) => {
  const run = await openRun(homeworkId, itemId);
  return event("runs", run.runId, run.revision, {
    type: "answer",
    choice: right ? ANSWER.get(itemId)! : (ANSWER.get(itemId)! % 5) + 1,
  });
};
const openExam = async (homeworkId: string) =>
  (await s.call(S1, "POST", "exams", { homeworkId, homeworkDate: TODAY })).body;

describe("듣기 과제의 «가져가라» 신호 — 언제 부르나", () => {
  beforeEach(() => start());

  it("한 문항씩 — 문항이 끝난 때만 그 학생으로 부른다. 듣는 중 · 받아쓰기 중에는 부르지 않는다", async () => {
    const homework = await issue("steps");
    const opened = await openRun(homework, FIRST);
    await event("runs", opened.runId, opened.revision, { type: "listened" });
    expect(graded).not.toHaveBeenCalled();
    const right = await answer(homework, FIRST);
    expect(right.body).toMatchObject({ phase: "done", homeworkId: homework });
    expect(graded.mock.calls).toEqual([[S1]]);

    const missed = await answer(homework, SECOND, false);
    expect(missed.body.phase).toBe("dictation");
    expect(graded).toHaveBeenCalledTimes(1);
    const { runId, revision, dictation } = missed.body;
    const written = await event("runs", runId, revision, {
      type: "dictation",
      form: dictation.form,
      sentences: dictation.sheet.map(
        ({ index, answers }: { index: number; answers: string[] }) => ({
          index,
          answers,
        }),
      ),
    });
    expect(written.body.phase).toBe("done");
    expect(graded.mock.calls).toEqual([[S1], [S1]]);
    expect(cancelled).not.toHaveBeenCalled();
  });

  it("실전처럼 — 판이 끝난 때 한 번만 부른다", async () => {
    const homework = await issue("exam");
    let exam = await openExam(homework);
    while (!exam.finished) {
      expect(graded).not.toHaveBeenCalled();
      const index = exam.current;
      for (const value of [
        { type: "played" },
        {
          type: "answer",
          itemId: exam.step.items[0].itemId,
          choice: 1,
        },
        { type: "next" },
      ]) {
        const { status, body } = await event(
          "exams",
          exam.examId,
          exam.revision,
          { index, ...value },
        );
        expect(status).toBe(200);
        exam = body;
      }
    }
    expect(graded.mock.calls).toEqual([[S1]]);
  });

  it.each([
    ["거절(409)", { type: "played" }, 409],
    ["통과(200)", { type: "next" }, 200],
  ])(
    "실전을 시각이 끝냈으면 학생이 돌아와 적힌 때 부른다 — 늦은 사건이 %s 여도",
    async (_how, value, status) => {
      const homework = await issue("exam");
      const exam = await openExam(homework);
      s.tick(3600);
      const late = await event("exams", exam.examId, exam.revision, {
        index: 0,
        ...value,
      });
      expect(late.status).toBe(status);
      expect(late.body.exam ?? late.body).toMatchObject({ finished: true });
      expect(graded.mock.calls).toEqual([[S1]]);
    },
  );

  it("시각으로 다음 문항에 넘어갔을 뿐이면(끝나지 않은 판의 거절) 부르지 않는다", async () => {
    const homework = await issue("exam");
    const exam = await openExam(homework);
    // 첫 걸음의 마감만 지나게 — 한 걸음씩 시계를 밀어 넘어간 순간을 잡는다
    for (let i = 0; i < 60; i += 1) {
      s.tick(5);
      const { body } = await s.call(S1, "GET", `exams/${exam.examId}`);
      if (body.current > 0) break;
    }
    const late = await event("exams", exam.examId, exam.revision, {
      type: "played",
      index: 0,
    });
    expect(late.status).toBe(409);
    expect(late.body).toMatchObject({
      error: { code: "MOVED_ON" },
      exam: { finished: false },
    });
    expect(graded).not.toHaveBeenCalled();
  });

  it("과제 밖에서 끝낸 문항 · 실전은 부르지 않는다 — 에이와로 나가는 것은 과제의 결과뿐이다", async () => {
    const view = { phase: "done", finished: true, homeworkId: null };
    const call = practiceCaller(
      {
        runCommand: async () => view,
        examCommand: async () => view,
      } as unknown as PracticeService,
      () => true,
      { graded },
    );
    for (const [path, value] of [
      ["runs", { type: "listened" }],
      ["exams", { type: "next", index: 0 }],
    ] as const)
      expect(
        await call(S1, "POST", `${path}/${uuid(1)}/events`, {
          revision: 1,
          event: value,
        }),
      ).toEqual({ status: 200, body: view });
    expect(graded).not.toHaveBeenCalled();
  });

  it("과제를 취소하면 그 과제로 부른다 — 취소하지 못했으면 부르지 않는다", async () => {
    const homework = await issue("steps");
    const { body } = await s.call(T1, "GET", `homeworks/${homework}`);
    const cancel = (revision: number) =>
      s.call(T1, "POST", `homeworks/${homework}/cancel`, { revision });
    expect((await cancel(body.revision + 1)).status).toBe(409);
    expect(cancelled).not.toHaveBeenCalled();
    expect((await cancel(body.revision)).status).toBe(200);
    expect(cancelled.mock.calls).toEqual([[homework]]);
    expect(graded).not.toHaveBeenCalled();
  });
});

describe("듣기 과제의 «가져가라» 신호 — 실패해도 제출은 그대로다", () => {
  /** 답 · 늦은 실전 · 취소가 돌려준 것 전부 */
  async function journey(hooks: Parameters<typeof start>[0]) {
    base = 95_000;
    await start(hooks);
    const steps = await issue("steps");
    const done = await answer(steps, FIRST);
    const { body } = await s.call(T1, "GET", `homeworks/${steps}`);
    const cancel = await s.call(T1, "POST", `homeworks/${steps}/cancel`, {
      revision: body.revision,
    });
    const exam = await openExam(await issue("exam"));
    s.tick(3600);
    const late = await event("exams", exam.examId, exam.revision, {
      type: "played",
      index: 0,
    });
    return { done, cancel, late };
  }

  it("훅이 던져도 · 훅이 없어도 답이 똑같다", async () => {
    const boom = vi.fn(() => {
      throw new Error("신호 실패");
    });
    const broken = await journey({ graded: boom, cancelled: boom });
    await s.pg.close();
    expect(boom).toHaveBeenCalledTimes(3);
    const none = await journey({});
    expect([none.done, none.cancel, none.late].map((r) => r.status)).toEqual([
      200, 200, 409,
    ]);
    expect(broken).toEqual(none);
  });
});

describe("듣기 과제의 «가져가라» 신호 — 운영 연결", () => {
  beforeEach(() => start());

  it("학생의 결과는 그 학생의 연결로, 취소는 과제를 받은 학생들의 연결로 보낸다", async () => {
    expect(practiceHttpDeps.graded).toBe(wakeEywaStudentResults);
    practiceHttpDeps.cancelled!("homework");
    const [[find]] = vi.mocked(wakeEywaStudentsResults).mock.calls as [
      [() => Promise<readonly string[]>],
    ];
    // 대상은 응답이 나간 뒤(신호가 부를 때)에 읽는다
    expect(query).not.toHaveBeenCalled();
    query.mockResolvedValueOnce([
      { student_id: S1, class_id: C1 },
      { student_id: S2, class_id: null },
    ]);
    expect(await find()).toEqual([S1, S2]);
    expect(query).toHaveBeenCalledWith(expect.any(String), "homework");
  });
});
