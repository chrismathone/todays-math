// @vitest-environment node
/**
 * «실전처럼» 낸 과제(원장님 2026-12-22) — 하루 몫을 시험처럼 이어 듣고 끝에 한꺼번에 채점한다. 실제 API 경로와 운영과 같은 서비스(PGlite 표).
 *
 *  ⑴ 하루 판은 학생 · 과제 · 날마다 하나 — 다시 시작해도, 끝난 뒤에도 그 판이다. 음원은 걸음마다 한 번.
 *  ⑵ 🔴 끝나기 전에는 정답 · 대본 · 해석이 어느 응답에도 없다. 남의 판 · 거둔 과제 · 한 문항씩 낸 과제는 404.
 *  ⑶ 하루 몫이 회차 여럿에 걸쳐도 문항마다 제 세트와 판으로 연다. 한 담화 두 물음은 이웃할 때 한 걸음.
 *  ⑷ 완료 = 끝까지 침. 틀린 문항 연습은 단계대로 돌고 완료 · 점수 · 첫 답을 바꾸지 않는다.
 *  ⑸ 방식은 `mode` 칸에만 — `settings` · `steps` 에는 새 열쇠가 없다(이 칸을 모르는 판이 읽는다).
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  practiceItem,
  SET,
  SET_ITEMS,
  uuid,
} from "../helpers/listeningPracticeFixture";
import {
  C1,
  practiceServer,
  S1,
  S2,
  T1,
  T2,
} from "../helpers/listeningPracticeServer";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { practiceHomeworkCreateSchema } from "@/contracts/listeningPracticeHomework.contract";
import { listeningPracticeHomeworkSettingsSchema } from "@/contracts/listeningPracticeHttp.contract";

/** 중3 변형 상 — 문항 셋(정답 4 · 5 · 2). 뒤의 둘은 한 담화를 같이 쓴다 */
const { audio, sentences } = practiceItem(12, "gist", 5);
const OTHER = {
  ...SET,
  setId: uuid(60),
  grade: "middle3",
  year: 2025,
  round: 1,
  kind: "high",
  items: [
    practiceItem(11, "detail", 4),
    practiceItem(12, "gist", 5),
    { ...practiceItem(13, "detail", 2), audio, sentences },
  ].map((item, k) => ({ ...item, number: k + 1 })),
} as ListeningPracticeSet;
const OTHER_ITEMS = OTHER.items.map((i) => i.itemId);

const STEPS = {
  v: 1,
  listen: "together",
  blocks: [
    { id: "a", kind: "explain", who: "wrong" },
    { id: "b", kind: "retry", who: "wrong", until: "once" },
  ],
};
const SETTINGS = {
  start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
  kind: "original",
  weekdays: [1, 2, 3, 4, 5],
  itemsPerDay: 2,
  startDate: "2026-12-14",
  endDate: "2026-12-18",
  dictationScope: "wrongOnly",
  passMark: 70,
};
const pick = (setId: string, itemId: string) => ({
  store: "practice_set" as const,
  setId,
  version: 1,
  itemId,
});
const DAY = 86_400;

let s: Awaited<ReturnType<typeof practiceServer>>;
let base = 100_000;
let request = 900;
beforeEach(async () => {
  s = await practiceServer(base, [SET, OTHER]);
  base += 1_000;
});
afterEach(() => s.pg.close());

const give = async (extra: object = {}): Promise<string> => {
  const made = await s.call(T1, "POST", "homeworks", {
    requestId: uuid(request++),
    classIds: [C1],
    studentIds: [],
    settings: SETTINGS,
    steps: STEPS,
    mode: "exam",
    ...extra,
  });
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  return made.body.homeworkId;
};
type Body = Awaited<ReturnType<typeof s.call>>["body"];
const start = (who: string, homeworkId: string, homeworkDate?: string) =>
  s.call(who, "POST", "exams", {
    homeworkId,
    ...(homeworkDate ? { homeworkDate } : {}),
  });
const send = (who: string, exam: Body, event: object) =>
  s.call(who, "POST", `exams/${exam.examId}/events`, {
    revision: exam.revision,
    event: { index: exam.current, ...event },
  });
/** 걸음마다 `choose` 가 준 답을 고르고 끝까지 간다(null 이면 안 고른다) */
const finish = async (
  who: string,
  exam: Body,
  choose: (itemId: string) => number | null,
): Promise<Body> => {
  let now = exam;
  while (!now.finished) {
    if (!now.step.played) now = (await send(who, now, { type: "played" })).body;
    // 음성 끝 + 10초의 1초 전부터는 안 고른 «다음»도 받는다 · 시간 끝(+2초)은 아직
    s.tick(40);
    for (const { itemId } of now.step.items) {
      const choice = choose(itemId);
      if (choice)
        now = (await send(who, now, { type: "answer", itemId, choice })).body;
    }
    const moved = await send(who, now, { type: "next" });
    expect(moved.status, JSON.stringify(moved.body)).toBe(200);
    now = moved.body;
  }
  return now;
};
const ANSWERS = new Map(
  [...SET.items, ...OTHER.items].map((i) => [i.itemId, i.answer]),
);
const right = (itemId: string) => ANSWERS.get(itemId)!;
const wrong = (itemId: string) => (right(itemId) % 5) + 1;
const today = async (who: string, homeworkId: string) =>
  (await s.call(who, "GET", "today")).body.homeworks.find(
    (h: { homeworkId: string }) => h.homeworkId === homeworkId,
  );
/** 정답 · 대본 · 해석이 든 열쇠와 글 */
const leaks = (body: unknown) => {
  const text = JSON.stringify(body);
  return [
    '"answer"',
    '"answers"',
    '"correct":true',
    '"correct":false',
    '"firstTryCorrect":true',
    '"firstTryCorrect":false',
    '"sentences"',
    ...[...SET.items, ...OTHER.items].flatMap((i) =>
      i.sentences.flatMap((x) => [x.en, x.ko]),
    ),
  ].filter((x) => text.includes(x));
};

describe("하루 판", () => {
  it("시작 → 걸음마다 한 번 재생 → 끝나면 채점 · 다시 시작해도 그 판 하나", async () => {
    const homeworkId = await give();
    expect(await today(S1, homeworkId)).toMatchObject({
      mode: "exam",
      exam: null,
      items: [{ status: "todo" }, { status: "todo" }],
    });

    const made = await start(S1, homeworkId);
    expect(made.status).toBe(201);
    let exam = made.body;
    expect(exam).toMatchObject({
      finished: false,
      total: 2,
      grade: null,
      wrong: null,
      homework: { homeworkId, date: "2026-12-14", passMark: 70 },
      step: { items: [{ itemId: SET_ITEMS[0], number: 1, setVersion: 1 }] },
    });
    // 화면을 닫았다가 다시 눌러도 하던 판
    expect((await start(S1, homeworkId)).body.examId).toBe(exam.examId);

    exam = (await send(S1, exam, { type: "played" })).body;
    const again = await send(S1, exam, { type: "played" });
    expect(again).toMatchObject({
      status: 409,
      body: { error: { code: "ALREADY_PLAYED" } },
    });
    expect((await today(S1, homeworkId)).exam).toEqual({
      examId: exam.examId,
      date: "2026-12-14",
      finished: false,
      score: null,
      correct: null,
      total: 2,
      passed: null,
    });

    exam = await finish(S1, exam, (id) =>
      id === SET_ITEMS[0] ? right(id) : wrong(id),
    );
    expect(exam).toMatchObject({
      finished: true,
      grade: { score: 50, correct: 1 },
      wrong: [{ itemId: SET_ITEMS[1], setId: SET.setId, number: 2 }],
    });
    expect(await today(S1, homeworkId)).toMatchObject({
      exam: { finished: true, score: 50, correct: 1, passed: false },
      items: [{ status: "done" }, { status: "done" }],
    });
    // 미달이어도 다시 치지 않는다 — 끝난 그 판
    const reopened = await start(S1, homeworkId);
    expect(reopened.body).toMatchObject({
      examId: exam.examId,
      finished: true,
    });
    const rows = await s.pg.query(
      "SELECT id FROM english_listening_practice_homework_exam",
    );
    expect(rows.rows).toHaveLength(1);
  });

  it("시작 둘이 함께 와도 판은 하나", async () => {
    const homeworkId = await give();
    const [a, b] = await Promise.all([
      start(S1, homeworkId),
      start(S1, homeworkId),
    ]);
    expect(a.body.examId).toBe(b.body.examId);
    expect((await start(S2, homeworkId)).body.examId).not.toBe(a.body.examId);
  });

  it("먼저 선 판을 못 보고 적으려 해도 유일 색인이 막고, 그 판을 돌려준다", async () => {
    const homeworkId = await give();
    const first = (await start(S1, homeworkId)).body;
    // 두 거래가 정말 겹친 때 — 둘째는 제 줄을 적으려는 순간까지 첫 판을 못 본다(PGlite 는 거래를 줄 세워 저절로는 안 겹친다)
    let writing = false;
    s.setHook((sql, values, next) => {
      if (/INSERT INTO english_listening_practice_homework_exam/.test(sql))
        writing = true;
      return !writing &&
        /^\s*SELECT[\s\S]*FROM english_listening_practice_homework_exam/.test(
          sql,
        )
        ? Promise.resolve([])
        : next(sql, values);
    });
    const second = await start(S1, homeworkId);
    s.setHook(null);
    expect(writing).toBe(true);
    expect(second.status, JSON.stringify(second.body)).toBe(201);
    expect(second.body.examId).toBe(first.examId);
  });

  it("나가 있는 동안 서버의 시각으로 넘어가고, 다 지나면 끝난 판이다", async () => {
    const homeworkId = await give();
    const exam = (await start(S1, homeworkId)).body;
    s.tick(45); // 음원 30초 + 10초 + 여유
    const back = (await s.call(S1, "GET", `exams/${exam.examId}`)).body;
    expect(back).toMatchObject({ finished: false, current: 1 });
    s.tick(600);
    expect(
      (await s.call(S1, "GET", `exams/${exam.examId}`)).body,
    ).toMatchObject({ finished: true, timeUp: true, grade: { score: 0 } });
    expect((await today(S1, homeworkId)).exam).toMatchObject({
      finished: true,
      score: 0,
    });
  });

  it("🔴 끝나기 전에는 정답 · 대본 · 해석이 어느 응답에도 없다", async () => {
    const homeworkId = await give();
    let exam = (await start(S1, homeworkId)).body;
    const seen = [exam];
    for (const event of [
      { type: "played" },
      { type: "answer", itemId: SET_ITEMS[0], choice: 1 },
      { type: "next" },
    ]) {
      s.tick(10);
      exam = (await send(S1, exam, event)).body;
      seen.push(exam);
    }
    expect(exam.current).toBe(1);
    seen.push((await s.call(S1, "GET", `exams/${exam.examId}`)).body);
    seen.push((await s.call(S1, "GET", "today")).body);
    seen.push((await s.call(S1, "GET", "records")).body);
    expect(seen.map(leaks)).toEqual(seen.map(() => []));
    // 끝난 뒤에는 결과가 정답을 보인다 — 위의 찾기가 헛돌지 않는다
    exam = await finish(S1, exam, () => 1);
    expect(leaks(exam)).toContain('"answers"');
    expect(leaks((await s.call(S1, "GET", "records")).body)).toContain(
      '"firstTryCorrect":false',
    );
  });

  it("🔴 남의 판 · 받지 않은 과제 · 한 문항씩 낸 과제 · 거둔 과제는 404", async () => {
    const homeworkId = await give({ classIds: [], studentIds: [S1] });
    const exam = (await start(S1, homeworkId)).body;
    expect((await start(S2, homeworkId)).status).toBe(404);
    expect((await s.call(S2, "GET", `exams/${exam.examId}`)).status).toBe(404);
    expect((await send(S2, exam, { type: "played" })).status).toBe(404);

    const plain = await give({
      mode: undefined,
      pickedItems: [pick(OTHER.setId, OTHER_ITEMS[0]!)],
    });
    expect((await start(S1, plain)).status).toBe(404);

    const { revision } = (await s.call(T1, "GET", `homeworks/${homeworkId}`))
      .body;
    expect(
      (await s.call(T1, "POST", `homeworks/${homeworkId}/cancel`, { revision }))
        .status,
    ).toBe(200);
    expect((await start(S1, homeworkId)).status).toBe(404);
    expect((await s.call(S1, "GET", `exams/${exam.examId}`)).status).toBe(404);
    expect((await send(S1, exam, { type: "played" })).status).toBe(404);
  });

  it("늦은 과제는 7일까지 · 앞날 몫은 못 연다", async () => {
    const homeworkId = await give();
    expect((await start(S1, homeworkId, "2026-12-15")).body.error.code).toBe(
      "NOT_TODAY",
    );
    s.tick(7 * DAY);
    const late = (await today(S1, homeworkId)).late;
    // 문항 셋을 하루 둘씩 — 이틀이면 끝난다
    expect(late.map((d: { date: string }) => d.date)).toEqual([
      "2026-12-14",
      "2026-12-15",
    ]);
    const exam = (await start(S1, homeworkId, "2026-12-14")).body;
    await finish(S1, exam, right);
    expect(
      (
        await s.call(
          T1,
          "GET",
          `homeworks/${homeworkId}/students/${S1}/days/2026-12-14`,
        )
      ).body,
    ).toMatchObject({
      mark: "done",
      lateOn: "2026-12-21",
      exam: { score: 100, passed: true },
    });
    s.tick(DAY);
    expect((await start(S2, homeworkId, "2026-12-14")).body.error.code).toBe(
      "LATE_CLOSED",
    );
  });
});

describe("회차 여럿에 걸친 하루 몫", () => {
  it("문항마다 제 세트와 판 — 번호는 판 안의 차례, 한 담화 두 물음은 한 걸음", async () => {
    const homeworkId = await give({
      settings: { ...SETTINGS, itemsPerDay: 4 },
      pickedItems: [
        pick(SET.setId, SET_ITEMS[2]!),
        pick(OTHER.setId, OTHER_ITEMS[1]!),
        pick(OTHER.setId, OTHER_ITEMS[2]!),
        pick(OTHER.setId, OTHER_ITEMS[0]!),
      ],
    });
    // 담은 뒤에 정답이 바뀐 새 판이 나왔다 — 담은 판으로 채점한다
    s.catalog.publish({
      ...OTHER,
      items: OTHER.items.map((i) => ({ ...i, answer: 1 as const })),
    });
    let exam = (await start(S1, homeworkId)).body;
    expect(exam).toMatchObject({ total: 4, steps: 3 });
    const shown: object[] = [];
    while (!exam.finished) {
      shown.push(
        exam.step.items.map(
          (i: { setId: string; setVersion: number; number: number }) => [
            i.setId,
            i.setVersion,
            i.number,
          ],
        ),
      );
      exam = (await send(S1, exam, { type: "played" })).body;
      s.tick(35);
      for (const { itemId } of exam.step.items)
        exam = (
          await send(S1, exam, {
            type: "answer",
            itemId,
            choice: right(itemId),
          })
        ).body;
      exam = (await send(S1, exam, { type: "next" })).body;
    }
    expect(shown).toEqual([
      [[SET.setId, 1, 1]],
      [
        [OTHER.setId, 1, 2],
        [OTHER.setId, 1, 3],
      ],
      [[OTHER.setId, 1, 4]],
    ]);
    expect(exam.grade).toMatchObject({ score: 100, correct: 4 });
  });

  it("사이에 다른 문항이 끼면 두 걸음이다", async () => {
    const homeworkId = await give({
      settings: { ...SETTINGS, itemsPerDay: 3 },
      pickedItems: [
        pick(OTHER.setId, OTHER_ITEMS[1]!),
        pick(SET.setId, SET_ITEMS[0]!),
        pick(OTHER.setId, OTHER_ITEMS[2]!),
      ],
    });
    expect((await start(S1, homeworkId)).body).toMatchObject({
      total: 3,
      steps: 3,
    });
  });
});

describe("다른 과제와의 잠금", () => {
  it("같은 문항이 «한 문항씩» 과제에 남아 있으면 먼저 그것을 끝낸다", async () => {
    const steps = await give({
      mode: "steps",
      steps: { v: 1, listen: "together", blocks: [] },
    });
    const homeworkId = await give();
    expect((await start(S1, homeworkId)).body.error.code).toBe(
      "HOMEWORK_FIRST",
    );
    for (const itemId of SET_ITEMS.slice(0, 2)) {
      const run = (
        await s.call(S1, "POST", "runs", {
          setId: SET.setId,
          itemId,
          homeworkId: steps,
        })
      ).body;
      const done = await s.call(S1, "POST", `runs/${run.runId}/events`, {
        revision: run.revision,
        event: { type: "answer", choice: right(itemId) },
      });
      expect(done.body.phase).toBe("done");
    }
    expect((await start(S1, homeworkId)).status).toBe(201);
  });

  it("판이 열려 있는 동안 그 문항의 다른 연습은 닫힌다 · 실전은 한 번에 하나", async () => {
    const homeworkId = await give();
    await start(S1, homeworkId);
    const steps = await give({ mode: "steps" });
    const open = () =>
      s.call(S1, "POST", "runs", {
        setId: SET.setId,
        itemId: SET_ITEMS[0],
        homeworkId: steps,
      });
    expect((await open()).body.error.code).toBe("EXAM_OPEN");
    const second = await give({
      pickedItems: [pick(OTHER.setId, OTHER_ITEMS[0]!)],
    });
    expect((await start(S1, second)).body.error.code).toBe("EXAM_RUNNING");
    s.tick(600);
    expect((await open()).status).toBe(201);
    expect((await start(S1, second)).status).toBe(201);
  });
});

describe("틀린 문항 연습하기", () => {
  it("과제의 단계대로 돌고 완료 · 점수 · 첫 답은 그대로", async () => {
    const homeworkId = await give();
    const run = (itemId: string, extra: object = {}) =>
      s.call(S1, "POST", "runs", {
        setId: SET.setId,
        itemId,
        homeworkId,
        ...extra,
      });
    // 실전 전에는 한 문항씩 열 수 없다 — 열리면 정답을 먼저 본다
    expect((await run(SET_ITEMS[1]!)).body.error.code).toBe("EXAM_HOMEWORK");
    let exam = (await start(S1, homeworkId)).body;
    const fromExamId = exam.examId;
    expect((await run(SET_ITEMS[1]!, { fromExamId })).body.error.code).toBe(
      "EXAM_OPEN",
    );
    exam = await finish(S1, exam, (id) =>
      id === SET_ITEMS[0] ? right(id) : wrong(id),
    );
    expect((await run(SET_ITEMS[1]!)).body.error.code).toBe("EXAM_HOMEWORK");
    expect((await run(SET_ITEMS[0]!, { fromExamId })).body.error.code).toBe(
      "NOT_WRONG",
    );
    // 이 판에 없는 문항 · 남의 판
    expect((await run(SET_ITEMS[2]!, { fromExamId })).status).not.toBe(201);
    expect(
      (await run(SET_ITEMS[1]!, { fromExamId: uuid(99_999) })).status,
    ).toBe(404);

    const opened = await run(SET_ITEMS[1]!, { fromExamId });
    expect(opened.status, JSON.stringify(opened.body)).toBe(201);
    let practice = opened.body;
    // 실전의 틀림을 이어받아 단계의 첫 칸(정답 해설)부터
    expect(practice.steps.block.kind).toBe("explain");
    for (const event of [
      { type: "next" },
      { type: "answer", choice: right(SET_ITEMS[1]!) },
    ]) {
      s.tick(5);
      practice = (
        await s.call(S1, "POST", `runs/${practice.runId}/events`, {
          revision: practice.revision,
          event,
        })
      ).body;
    }
    expect(practice.phase).toBe("done");

    expect((await s.call(S1, "GET", `exams/${fromExamId}`)).body).toMatchObject(
      {
        grade: { score: 50 },
        wrong: [{ itemId: SET_ITEMS[1], practiced: true }],
      },
    );
    expect((await today(S1, homeworkId)).exam).toMatchObject({ score: 50 });
    const day = (
      await s.call(
        T1,
        "GET",
        `homeworks/${homeworkId}/students/${S1}/days/2026-12-14`,
      )
    ).body;
    expect(day).toMatchObject({
      mark: "done",
      exam: { score: 50, correct: 1, total: 2, passed: false },
      dictation: null,
    });
    expect(day.items).toMatchObject([
      { done: true, correct: true, earlier: null },
      { done: true, correct: false, firstChoice: wrong(SET_ITEMS[1]!) },
    ]);
    // 다시 해 본 답은 그날 기록의 답이 아니다
    expect(day.items[1].laterChoices).toEqual([]);
  });

  it("한 문항씩 낸 과제는 실전을 잇지 않는다", async () => {
    const homeworkId = await give();
    const exam = await finish(S1, (await start(S1, homeworkId)).body, wrong);
    const steps = await give({ mode: "steps" });
    expect(
      (
        await s.call(S1, "POST", "runs", {
          setId: SET.setId,
          itemId: SET_ITEMS[0],
          homeworkId: steps,
          fromExamId: exam.examId,
        })
      ).status,
    ).toBe(400);
  });
});

describe("선생님 화면의 셈", () => {
  it("검사표 · 학생 리포트 · 그날 기록이 같은 점수 — 진행 중 · 안 함도 가른다", async () => {
    const homeworkId = await give();
    await finish(S1, (await start(S1, homeworkId)).body, right);
    // S2 는 시작만 했다
    await start(S2, homeworkId);
    const check = async () =>
      (await s.call(T1, "GET", `homeworks/${homeworkId}/check?month=2026-12`))
        .body;
    const row = (body: Body, id: string) =>
      body.rows.find((r: { studentId: string }) => r.studentId === id);
    let sheet = await check();
    expect(sheet).toMatchObject({ mode: "exam", dictationScope: "none" });
    expect(row(sheet, S1).marks["2026-12-14"]).toBe("done");
    expect(row(sheet, S1).exam.days).toMatchObject([
      { date: "2026-12-14", finished: true, score: 100, passed: true },
    ]);
    expect(row(sheet, S2).exam.days).toMatchObject([
      { date: "2026-12-14", finished: false, score: null },
    ]);

    // 이튿날 — S1 은 15일 몫(문항 하나 · 다음 회차가 없어 되풀이하지 않는다)을 안 했다
    s.tick(DAY);
    sheet = await check();
    expect(row(sheet, S1).exam).toMatchObject({
      average: 100,
      finished: 1,
      passed: 1,
    });
    // 진행 중이던 S2 의 판은 시각으로 끝났다 — 0점
    expect(row(sheet, S2).exam).toMatchObject({
      average: 0,
      finished: 1,
      passed: 0,
    });
    expect(row(sheet, S1).firstTryRate).not.toBe(row(sheet, S2).firstTryRate);

    const report = (
      await s.call(
        T1,
        "GET",
        `students/${S1}/report?homeworkId=${homeworkId}&from=2026-12-01&to=2026-12-31`,
      )
    ).body;
    expect(report.homeworks[0]).toMatchObject({
      mode: "exam",
      dictationScope: "none",
      exam: row(sheet, S1).exam,
    });
    expect(report.homework).toMatchObject({ dictationDays: 0 });
    // 다른 선생님은 못 본다
    expect(
      (await s.call(T2, "GET", `homeworks/${homeworkId}/check`)).status,
    ).toBe(404);
  });
});

describe("저장", () => {
  it("방식은 `mode` 칸에만 — settings · steps 는 이 칸을 모르는 판이 그대로 읽는다", async () => {
    const homeworkId = await give();
    const { rows } = await s.pg.query<{
      mode: string;
      settings: object;
      steps: object;
    }>(
      "SELECT mode, settings, steps FROM english_listening_practice_homework WHERE id = $1",
      [homeworkId],
    );
    expect(rows[0]!.mode).toBe("exam");
    expect(
      listeningPracticeHomeworkSettingsSchema.safeParse(rows[0]!.settings)
        .success,
    ).toBe(true);
    expect(JSON.stringify(rows[0]!.settings)).not.toContain("exam");
    expect(rows[0]!.steps).toEqual(STEPS);
    expect((await s.call(T1, "GET", `homeworks/${homeworkId}`)).body.mode).toBe(
      "exam",
    );
    // 옛 화면이 보내는 요청(칸 없음)은 한 문항씩
    const old = await give({ mode: undefined, steps: undefined });
    expect((await s.call(T1, "GET", `homeworks/${old}`)).body.mode).toBe(
      "steps",
    );
    expect(
      practiceHomeworkCreateSchema.safeParse({
        requestId: uuid(1),
        classIds: [C1],
        studentIds: [],
        settings: SETTINGS,
        mode: "test",
      }).success,
    ).toBe(false);
  });

  it("방식만 달라도 다른 요청이다", async () => {
    const requestId = uuid(890);
    await give({ requestId });
    const turned = await s.call(T1, "POST", "homeworks", {
      requestId,
      classIds: [C1],
      studentIds: [],
      settings: SETTINGS,
      steps: STEPS,
    });
    expect(turned.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("틀 — 만들 때 고른 방식 · 방식을 안 보내는 고치기는 그대로 둔다", async () => {
    const template = {
      name: "실전",
      settings: {
        start: null,
        kind: "original",
        itemsPerDay: 5,
        weekdays: [],
        afterRounds: "nextLevel",
        passMark: 70,
      },
      steps: STEPS,
    };
    const made = (
      await s.call(T1, "POST", "templates", {
        requestId: uuid(891),
        ...template,
        mode: "exam",
      })
    ).body;
    expect(made.mode).toBe("exam");
    const put = async (revision: number, extra: object) =>
      (
        await s.call(T1, "PUT", `templates/${made.templateId}`, {
          revision,
          ...template,
          ...extra,
        })
      ).body;
    expect((await put(1, {})).mode).toBe("exam");
    expect((await put(2, { mode: "steps" })).mode).toBe("steps");
    expect((await s.call(T1, "GET", "templates")).body.templates[0].mode).toBe(
      "steps",
    );
  });
});
