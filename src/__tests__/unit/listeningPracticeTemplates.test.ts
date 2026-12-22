// @vitest-environment node
/**
 * 과제 틀 · 문제풀이 단계 — 서버 끝에서 끝까지(원장님 2026-12-22). 실제 API 경로와 운영과 같은 서비스(PGlite 표)로 본다.
 *
 *  ⑴ 틀을 저장 · 고치기 · 지우기 — 다른 선생님 · 다른 지점에 안 보인다.
 *  ⑵ 단계를 얹어 과제를 내면 학생의 판이 그 차례로 간다 · 틀을 고쳐도 낸 과제는 그대로 · 검사표는 첫 받아쓰기 칸으로 센다.
 *  ⑶ 표 · 칸이 아직 없는 서버 — 틀만 503 이고 지금 과제는 전과 같다.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SET, SET_ITEMS, uuid } from "../helpers/listeningPracticeFixture";
import {
  A1,
  C1,
  practiceServer as server,
  S1,
  S2,
  T1,
  T2,
  T3,
} from "../helpers/listeningPracticeServer";
import type { PracticeFlowSteps } from "@/contracts/listeningPracticeSteps.contract";
import { homeworkRequestDigest } from "@/lib/english/listening/practice/service";

/** 틀림 안내 → 다시 듣기(영문) → 다시 풀기 → 기본형 받아쓰기(합격선까지) → 심화형 → 해설 */
const STEPS: PracticeFlowSteps = {
  v: 1,
  listen: "after",
  blocks: [
    { id: "a", kind: "notice", who: "wrong" },
    { id: "b", kind: "relisten", who: "wrong", text: "en", advance: "auto" },
    { id: "c", kind: "retry", who: "wrong", until: "once" },
    {
      id: "d",
      kind: "dictation",
      who: "wrong",
      form: "basic",
      until: "pass",
      ko: true,
    },
    {
      id: "e",
      kind: "dictation",
      who: "all",
      form: "advanced",
      until: "once",
      ko: false,
    },
    { id: "f", kind: "explain", who: "wrong" },
  ],
};
const TEMPLATE = {
  name: "중2 기본",
  settings: {
    start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
    kind: "original",
    itemsPerDay: 2,
    weekdays: [],
    afterRounds: "nextLevel",
    passMark: 70,
  },
  steps: STEPS,
};
const SETTINGS = {
  start: TEMPLATE.settings.start,
  kind: "original",
  weekdays: [1, 2, 3, 4, 5],
  itemsPerDay: 2,
  startDate: "2026-12-14",
  endDate: "2026-12-18",
  // 단계와 어긋난 값을 보내도 서버가 단계에서 다시 뽑는다
  dictationScope: "none",
  passMark: 70,
};

describe("틀 — 선생님마다 저장", () => {
  let s: Awaited<ReturnType<typeof server>>;
  beforeAll(async () => {
    s = await server(true, 40_000);
  });
  afterAll(() => s.pg.close());

  it("저장 · 같은 열쇠의 재시도는 하나 · 고치기 · 지우기", async () => {
    expect((await s.call(T1, "GET", "templates")).body).toEqual({
      templates: [],
    });
    const requestId = uuid(700);
    const made = await s.call(T1, "POST", "templates", {
      requestId,
      ...TEMPLATE,
      name: "  중2 기본 ",
    });
    expect(made.status).toBe(201);
    expect(made.body).toMatchObject({
      name: "중2 기본",
      revision: 1,
      mine: true,
      settings: TEMPLATE.settings,
      steps: STEPS,
    });
    const again = await s.call(T1, "POST", "templates", {
      requestId,
      ...TEMPLATE,
    });
    expect(again.body.templateId).toBe(made.body.templateId);
    expect((await s.call(T1, "GET", "templates")).body.templates).toHaveLength(
      1,
    );

    const id = made.body.templateId;
    s.tick(60);
    const edited = await s.call(T1, "PUT", `templates/${id}`, {
      revision: 1,
      ...TEMPLATE,
      name: "중2 받아쓰기",
      steps: { ...STEPS, blocks: STEPS.blocks.slice(3, 5) },
    });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ name: "중2 받아쓰기", revision: 2 });
    expect(edited.body.steps.blocks).toHaveLength(2);
    // 남이 먼저 고친 판 번호 — 409
    const stale = await s.call(T1, "PUT", `templates/${id}`, {
      revision: 1,
      ...TEMPLATE,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe("CONFLICT");

    expect(
      (await s.call(T1, "POST", `templates/${id}/delete`, { revision: 2 }))
        .status,
    ).toBe(200);
    expect((await s.call(T1, "GET", "templates")).body.templates).toEqual([]);
    expect(
      (await s.call(T1, "PUT", `templates/${id}`, { revision: 3, ...TEMPLATE }))
        .status,
    ).toBe(404);
  });

  it("다른 선생님 · 다른 지점에는 안 보이고 못 고친다 · 지점 관리자는 지점의 것을 본다", async () => {
    const made = await s.call(T1, "POST", "templates", {
      requestId: uuid(701),
      ...TEMPLATE,
    });
    const id = made.body.templateId;
    for (const other of [T2, T3]) {
      expect((await s.call(other, "GET", "templates")).body.templates).toEqual(
        [],
      );
      expect(
        (
          await s.call(other, "PUT", `templates/${id}`, {
            revision: 1,
            ...TEMPLATE,
          })
        ).status,
      ).toBe(404);
      expect(
        (await s.call(other, "POST", `templates/${id}/delete`, { revision: 1 }))
          .status,
      ).toBe(404);
    }
    expect((await s.call(A1, "GET", "templates")).body.templates).toMatchObject(
      [{ templateId: id, mine: false }],
    );
  });

  it("범위를 비운 틀도 저장한다 — 단계와 하루 문항 수만", async () => {
    const made = await s.call(T3, "POST", "templates", {
      requestId: uuid(704),
      ...TEMPLATE,
      settings: { ...TEMPLATE.settings, start: null },
    });
    expect(made).toMatchObject({
      status: 201,
      body: { settings: { start: null, itemsPerDay: 2 } },
    });
  });

  it("말이 안 되는 구성 · 빈 이름은 까닭과 함께 400", async () => {
    const bad = await s.call(T1, "POST", "templates", {
      requestId: uuid(702),
      ...TEMPLATE,
      steps: {
        v: 1,
        listen: "together",
        blocks: [{ id: "a", kind: "retry", who: "wrong", until: "correct" }],
      },
    });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details[0].message).toContain("다시 볼 것 없이");
    expect(
      (
        await s.call(T1, "POST", "templates", {
          requestId: uuid(703),
          ...TEMPLATE,
          name: "   ",
        })
      ).status,
    ).toBe(400);
  });
});

describe("단계를 얹은 과제 — 학생의 판이 그 차례로 간다", () => {
  let s: Awaited<ReturnType<typeof server>>;
  let homeworkId = "";
  beforeAll(async () => {
    s = await server(true, 50_000);
  });
  afterAll(() => s.pg.close());

  it("낸 때의 구성을 과제에 얼린다 · 받아쓰기 칸은 구성에서 뽑는다", async () => {
    const template = await s.call(T1, "POST", "templates", {
      requestId: uuid(710),
      ...TEMPLATE,
    });
    const payload = { classIds: [C1], studentIds: [], settings: SETTINGS };
    const made = await s.call(T1, "POST", "homeworks", {
      requestId: uuid(711),
      ...payload,
      steps: STEPS,
    });
    expect(made.status).toBe(201);
    homeworkId = made.body.homeworkId;
    // 틀을 고치고 지워도 낸 과제는 그대로
    await s.call(T1, "PUT", `templates/${template.body.templateId}`, {
      revision: 1,
      ...TEMPLATE,
      steps: { v: 1, listen: "together", blocks: [] },
    });
    await s.call(T1, "POST", `templates/${template.body.templateId}/delete`, {
      revision: 2,
    });
    const own = await s.call(T1, "GET", `homeworks/${homeworkId}`);
    expect(own.body.steps).toEqual(STEPS);
    expect(own.body.settings).toMatchObject({
      dictationScope: "all",
      dictationForm: "basic",
      retryBelowPass: true,
      relistenAdvance: "auto",
      passMark: 70,
    });
    // `settings` 에는 새 칸이 없다 — 이 칸을 모르는 판이 그대로 읽는다
    expect(own.body.settings).not.toHaveProperty("steps");
    const list = await s.call(T1, "GET", "homeworks");
    expect(list.body[0].steps).toEqual(STEPS);
    // 같은 열쇠 · 같은 내용은 처음 것 · 구성만 달라도 다른 내용
    const same = await s.call(T1, "POST", "homeworks", {
      requestId: uuid(711),
      ...payload,
      steps: STEPS,
    });
    expect(same.body.homeworkId).toBe(homeworkId);
    const differs = await s.call(T1, "POST", "homeworks", {
      requestId: uuid(711),
      ...payload,
      steps: { ...STEPS, listen: "together" },
    });
    expect(differs.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("틀린 문항 — 안내 → 다시 듣기 → 다시 풀기 → 기본형(미달이면 다시) → 심화형 → 해설 → 끝", async () => {
    const today = await s.call(S1, "GET", "today");
    expect(today.body.homeworks[0].policy.steps).toEqual(STEPS);
    let run = (
      await s.call(S1, "POST", "runs", {
        setId: SET.setId,
        itemId: SET_ITEMS[0],
        homeworkId,
      })
    ).body;
    expect(run.revised).toBeUndefined();
    expect(run.question).toBeNull();
    const send = async (event: unknown, seconds = 40) => {
      s.tick(seconds);
      const r = await s.call(S1, "POST", `runs/${run.runId}/events`, {
        revision: run.revision,
        event,
      });
      if (r.status === 200) run = r.body;
      return r;
    };
    expect((await send({ type: "next" })).body.error.code).toBe("OUT_OF_ORDER");
    await send({ type: "listened" });
    await send({ type: "answer", choice: 1 });
    expect(run.steps.block.kind).toBe("notice");
    await send({ type: "next" });
    expect(run.steps.block.kind).toBe("relisten");
    expect(run.relistenAdvance).toBe("auto");
    for (const sentence of [0, 1, 2]) await send({ type: "heard", sentence });
    await send({ type: "next" });
    expect(run.phase).toBe("question");
    await send({ type: "answer", choice: 2 });
    expect(run.dictation).toMatchObject({ form: "basic", attempts: 0 });
    const skip = (form: string) => ({
      type: "dictation",
      form,
      sentences: [0, 1, 2].map((index) => ({ index, skipped: true })),
    });
    const fill = (form: string) => ({
      type: "dictation",
      form,
      sentences: run.dictation.sheet.map(
        (x: { index: number; answers: string[] }) => ({
          index: x.index,
          answers: x.answers,
        }),
      ),
    });
    await send(skip("basic"));
    expect(run.dictation).toMatchObject({ attempts: 1, lastScore: 0 });
    await send(fill("basic"));
    expect(run.dictation).toMatchObject({ form: "advanced", attempts: 0 });
    await send(skip("advanced"));
    expect(run.steps.explain.correctAnswer).toBe(2);
    await send({ type: "next" });
    expect(run.phase).toBe("done");
    // 첫 받아쓰기 칸의 것 — 처음 0 · 다시 100. 심화형의 0 은 세지 않는다
    expect(run.result.record).toMatchObject({
      dictationForm: "basic",
      dictationFirstScore: 0,
      dictationScore: 100,
      dictationAttempts: 2,
      sentencePlays: 3,
    });
  });

  it("맞힌 문항은 «모든 문항» 칸만 — 심화형 뒤 끝 · 검사표와 그날 기록이 그 첫 점수로", async () => {
    let run = (
      await s.call(S1, "POST", "runs", {
        setId: SET.setId,
        itemId: SET_ITEMS[1],
        homeworkId,
      })
    ).body;
    for (const event of [{ type: "listened" }, { type: "answer", choice: 3 }]) {
      s.tick(40);
      run = (
        await s.call(S1, "POST", `runs/${run.runId}/events`, {
          revision: run.revision,
          event,
        })
      ).body;
    }
    expect(run.dictation.form).toBe("advanced");
    run = (
      await s.call(S1, "POST", `runs/${run.runId}/events`, {
        revision: run.revision,
        event: {
          type: "dictation",
          form: "advanced",
          sentences: run.dictation.sheet.map(
            (x: { index: number; answers: string[] }) => ({
              index: x.index,
              answers: x.answers,
            }),
          ),
        },
      })
    ).body;
    expect(run.phase).toBe("done");
    const day = await s.call(
      T1,
      "GET",
      `homeworks/${homeworkId}/students/${S1}/days/2026-12-14`,
    );
    expect(day.body.mark).toBe("done");
    // 두 문항의 첫 점수 0 · 100 의 평균
    expect(day.body.dictation).toMatchObject({
      firstScore: 50,
      lastScore: 100,
    });
    const check = await s.call(T1, "GET", `homeworks/${homeworkId}/check`);
    expect(check.body.dictationScope).toBe("all");
    const report = await s.call(
      T1,
      "GET",
      `students/${S1}/report?from=2026-12-01&to=2026-12-31`,
    );
    expect(report.body.homeworks[0].relisten).toBe(true);
  });

  it("받아쓰기도 다시 듣기도 없는 과제 — 검사표 · 리포트의 그 칸은 0 이 아니라 없음", async () => {
    const made = await s.call(T1, "POST", "homeworks", {
      requestId: uuid(712),
      classIds: [],
      studentIds: [S2],
      settings: { ...SETTINGS, dictationScope: "all" },
      steps: {
        v: 1,
        listen: "together",
        blocks: [{ id: "x", kind: "explain", who: "all" }],
      },
    });
    const id = made.body.homeworkId;
    for (const itemId of SET_ITEMS.slice(0, 2)) {
      let run = (
        await s.call(S2, "POST", "runs", {
          setId: SET.setId,
          itemId,
          homeworkId: id,
        })
      ).body;
      for (const event of [{ type: "answer", choice: 1 }, { type: "next" }])
        run = (
          await s.call(S2, "POST", `runs/${run.runId}/events`, {
            revision: run.revision,
            event,
          })
        ).body;
      expect(run.phase).toBe("done");
    }
    const check = (await s.call(T1, "GET", `homeworks/${id}/check`)).body;
    expect(check.dictationScope).toBe("none");
    expect(check.rows[0].passRate).toBeNull();
    const report = (
      await s.call(
        T1,
        "GET",
        `students/${S2}/report?homeworkId=${id}&from=2026-12-01&to=2026-12-31`,
      )
    ).body;
    expect(report.homeworks[0]).toMatchObject({
      dictationScope: "none",
      relisten: false,
    });
    expect(report.homework).toMatchObject({
      dictationDays: 0,
      passRate: null,
      averageScore: null,
    });
    const day = (
      await s.call(T1, "GET", `homeworks/${id}/students/${S2}/days/2026-12-14`)
    ).body;
    expect(day.dictation).toBeNull();
  });
});

describe("틀 표 · 단계 칸이 아직 없는 서버", () => {
  let s: Awaited<ReturnType<typeof server>>;
  beforeAll(async () => {
    s = await server(false, 60_000);
  });
  afterAll(() => s.pg.close());

  it("틀은 503 · 단계 없는 과제는 전과 같이 나가고 전과 같이 푼다", async () => {
    expect((await s.call(T1, "GET", "templates")).status).toBe(503);
    expect(
      (
        await s.call(T1, "POST", "templates", {
          requestId: uuid(720),
          ...TEMPLATE,
        })
      ).status,
    ).toBe(503);
    const made = await s.call(T1, "POST", "homeworks", {
      requestId: uuid(721),
      classIds: [C1],
      studentIds: [],
      settings: { ...SETTINGS, dictationScope: "wrongOnly" },
    });
    expect(made.status).toBe(201);
    const own = await s.call(T1, "GET", `homeworks/${made.body.homeworkId}`);
    expect(own.body.steps).toBeNull();
    const run = await s.call(S1, "POST", "runs", {
      setId: SET.setId,
      itemId: SET_ITEMS[0],
      homeworkId: made.body.homeworkId,
    });
    expect(run.body.revised).toBe(true);
    expect(run.body.steps).toBeUndefined();
    expect((await s.call(S1, "GET", "today")).body.homeworks[0].policy).toEqual(
      {
        dictationScope: "wrongOnly",
        dictationForm: "basic",
        passMark: 70,
        retryBelowPass: false,
        relistenAdvance: "manual",
        revised: true,
      },
    );
  });

  it("단계를 얹은 과제는 503 — 단계를 말없이 버리고 내지 않는다", async () => {
    const made = await s.call(T1, "POST", "homeworks", {
      requestId: uuid(722),
      classIds: [C1],
      studentIds: [],
      settings: SETTINGS,
      steps: STEPS,
    });
    expect(made.status).toBe(503);
    expect(
      (await s.call(T1, "GET", "homeworks")).body.filter(
        (h: { steps: unknown }) => h.steps !== null,
      ),
    ).toEqual([]);
  });
});

describe("멱등 지문 — 단계가 없는 요청은 전과 같다", () => {
  it("고치기 전 코드로 낸 지문과 글자 그대로", () => {
    expect(
      homeworkRequestDigest({
        classIds: [C1],
        studentIds: [],
        settings: {
          start: { mode: "round", grade: "middle2", year: 2026, round: 2 },
          kind: "original",
          weekdays: [5, 1],
          itemsPerDay: 5,
          startDate: "2026-12-14",
          endDate: "2026-12-18",
          dictationScope: "wrongOnly",
          dictationForm: "basic",
          passMark: 70,
          retryBelowPass: true,
          afterRounds: "nextLevel",
          relistenAdvance: "manual",
        },
      }),
    ).toBe("578c7654b180b6fb0ee59519e55169307c283ad55ff8a09f63cd11f2fefb1e1b");
  });
});
