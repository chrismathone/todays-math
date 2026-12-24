// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  handlePracticeHttp,
  type PracticeActor,
  type PracticeHttpDeps,
} from "@/lib/english/listening/practice/http";
import type { PracticeService } from "@/lib/english/listening/practice/service";
import { PracticeError } from "@/lib/english/listening/practice/store";

const ID = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
const BASE = "https://app.test/api/english";
const student: PracticeActor = {
  kind: "student",
  session: {
    accountId: ID,
    studentId: ID,
    name: "학생",
    mustChangePassword: false,
  },
};
const teacher: PracticeActor = { kind: "teacher", userId: ID };

function deps(over: Partial<PracticeHttpDeps> = {}) {
  const service = new Proxy(
    {},
    {
      get: (target: Record<string, unknown>, key: string) =>
        (target[key] ??= vi.fn(async () => ({ called: key }))),
    },
  ) as unknown as PracticeService & Record<string, ReturnType<typeof vi.fn>>;
  return { service, enabled: () => true, sameOrigin: () => true, ...over };
}
const req = (method: string, url: string, body?: unknown) =>
  new Request(url, {
    method,
    ...(body === undefined
      ? {}
      : {
          body: JSON.stringify(body),
          headers: { "content-type": "application/json" },
        }),
  });

describe("듣기평가 연습 API", () => {
  it("학생 경로 — 서비스의 알맞은 자리로", async () => {
    const d = deps();
    const cases: [string, string[], unknown, string][] = [
      ["GET", ["sets"], undefined, "sets"],
      ["GET", ["sets", ID], undefined, "setOutline"],
      ["GET", ["me"], undefined, "me"],
      ["GET", ["today"], undefined, "today"],
      ["GET", ["records"], undefined, "studentRecords"],
      [
        "POST",
        ["runs"],
        { setId: ID, itemId: ID, dictationForm: "basic" },
        "startRun",
      ],
      ["GET", ["runs", ID], undefined, "getRun"],
      [
        "POST",
        ["runs", ID, "events"],
        { revision: 1, event: { type: "listened" } },
        "runCommand",
      ],
      ["POST", ["exams"], { setId: ID }, "startExam"],
      ["GET", ["exams", ID], undefined, "getExam"],
      [
        "POST",
        ["exams", ID, "events"],
        { revision: 2, event: { type: "next", index: 0 } },
        "examCommand",
      ],
    ];
    for (const [method, path, body, called] of cases) {
      const res = await handlePracticeHttp(
        req(method, `${BASE}/learn/listening/practice/${path.join("/")}`, body),
        path,
        student,
        d,
      );
      expect(await res.json(), path.join("/")).toEqual({ called });
    }
    expect(d.service.runCommand).toHaveBeenCalledWith(student.session, ID, {
      revision: 1,
      event: { type: "listened" },
    });
    expect(d.service.setOutline).toHaveBeenCalledWith(student.session, ID);
    // 회차 차례 — 엉뚱한 id · 더 깊은 경로는 404 · 쓰기는 없다
    for (const [method, path] of [
      ["GET", ["sets", "q19"]],
      ["GET", ["sets", ID, "items"]],
      ["POST", ["sets", ID]],
      ["GET", ["me", ID]],
    ] as const) {
      const res = await handlePracticeHttp(
        req(method, `${BASE}/learn/listening/practice/${path.join("/")}`),
        [...path],
        student,
        d,
      );
      expect(res.status, `${method} ${path.join("/")}`).toBe(404);
    }
    expect(d.service.setOutline).toHaveBeenCalledTimes(1);
  });

  it("학생 달력 — 달(YYYY-MM)이 있어야 · 모르는 쿼리는 400 · 교사에게는 없다", async () => {
    const d = deps();
    const get = (query: string, actor: PracticeActor = student) =>
      handlePracticeHttp(
        req("GET", `${BASE}/learn/listening/practice/calendar${query}`),
        ["calendar"],
        actor,
        d,
      );
    const ok = await get("?month=2026-12");
    expect(await ok.json()).toEqual({ called: "studentCalendar" });
    expect(d.service.studentCalendar).toHaveBeenCalledWith(student.session, {
      month: "2026-12",
    });
    for (const query of ["", "?month=2026-13", "?month=2026-12&x=1"])
      expect((await get(query)).status, query).toBe(400);
    expect((await get("?month=2026-12", teacher)).status).toBe(404);
    expect(d.service.studentCalendar).toHaveBeenCalledTimes(1);
  });

  it("학생 회차 기록 — 회차 하나만 고를 수 있다 · 모르는 쿼리 · 엉뚱한 id 는 400 · 교사에게는 없다", async () => {
    const d = deps();
    const get = (query: string, actor: PracticeActor = student) =>
      handlePracticeHttp(
        req("GET", `${BASE}/learn/listening/practice/records${query}`),
        ["records"],
        actor,
        d,
      );
    expect((await get(`?setId=${ID}`)).status).toBe(200);
    expect(d.service.studentRecords).toHaveBeenLastCalledWith(student.session, {
      setId: ID,
    });
    expect((await get("")).status).toBe(200);
    expect(d.service.studentRecords).toHaveBeenLastCalledWith(
      student.session,
      {},
    );
    for (const bad of ["?setId=x", "?studentId=" + ID])
      expect((await get(bad)).status, bad).toBe(400);
    expect(d.service.studentRecords).toHaveBeenCalledTimes(2);
    expect((await get("", teacher)).status).toBe(404);
  });

  it("id 는 대문자로 와도 소문자 한 꼴로 서비스에 넘긴다 — 경로 · 쿼리 · 본문(세트 저장소 2차 2S1)", async () => {
    const d = deps();
    const UP = ID.toUpperCase();
    const call = (method: string, path: string[], body?: unknown) =>
      handlePracticeHttp(
        req(method, `${BASE}/learn/listening/practice/${path.join("/")}`, body),
        path,
        student,
        d,
      );
    expect((await call("GET", ["sets", UP])).status).toBe(200);
    expect(d.service.setOutline).toHaveBeenLastCalledWith(student.session, ID);
    expect((await call("GET", ["runs", UP])).status).toBe(200);
    expect(d.service.getRun).toHaveBeenLastCalledWith(student.session, ID);
    expect(
      (
        await handlePracticeHttp(
          req("GET", `${BASE}/learn/listening/practice/records?setId=${UP}`),
          ["records"],
          student,
          d,
        )
      ).status,
    ).toBe(200);
    expect(d.service.studentRecords).toHaveBeenLastCalledWith(student.session, {
      setId: ID,
    });
    expect(
      (
        await call("POST", ["runs"], {
          setId: UP,
          itemId: UP,
          homeworkId: UP,
        })
      ).status,
    ).toBe(201);
    expect(d.service.startRun).toHaveBeenLastCalledWith(
      student.session,
      expect.objectContaining({ setId: ID, itemId: ID, homeworkId: ID }),
    );
    expect((await call("POST", ["exams"], { setId: UP })).status).toBe(201);
    expect(d.service.startExam).toHaveBeenLastCalledWith(student.session, ID);
  });

  it("교사 경로 — 쿼리 값을 계약으로 거른다", async () => {
    const d = deps();
    const check = await handlePracticeHttp(
      req(
        "GET",
        `${BASE}/listening/practice/homeworks/${ID}/check?month=2026-12`,
      ),
      ["homeworks", ID, "check"],
      teacher,
      d,
    );
    expect(check.status).toBe(200);
    expect(d.service.homeworkCheck).toHaveBeenCalledWith(ID, ID, "2026-12");
    // 달을 안 주면 서비스가 이번 달(학원 날짜)로
    await handlePracticeHttp(
      req("GET", `${BASE}/listening/practice/homeworks/${ID}/check`),
      ["homeworks", ID, "check"],
      teacher,
      d,
    );
    expect(d.service.homeworkCheck).toHaveBeenLastCalledWith(ID, ID, undefined);
    const bad = await handlePracticeHttp(
      req(
        "GET",
        `${BASE}/listening/practice/homeworks/${ID}/plan?date=2026-02-30`,
      ),
      ["homeworks", ID, "plan"],
      teacher,
      d,
    );
    expect(bad.status).toBe(400);
    const report = await handlePracticeHttp(
      req("GET", `${BASE}/listening/practice/students/${ID}/sets/${ID}/report`),
      ["students", ID, "sets", ID, "report"],
      teacher,
      d,
    );
    expect(await report.json()).toEqual({ called: "studentRoundReport" });
  });

  it("학생 리포트(A4) — 기간 · 숙제를 계약으로 거른다", async () => {
    const d = deps();
    const get = (query: string) =>
      handlePracticeHttp(
        req("GET", `${BASE}/listening/practice/students/${ID}/report${query}`),
        ["students", ID, "report"],
        teacher,
        d,
      );
    const ok = await get(`?from=2026-12-01&to=2026-12-31&homeworkId=${ID}`);
    expect(await ok.json()).toEqual({ called: "studentReport" });
    expect(d.service.studentReport).toHaveBeenLastCalledWith(ID, ID, {
      from: "2026-12-01",
      to: "2026-12-31",
      homeworkId: ID,
    });
    // 기간을 빼면 서비스가 지난달(학원 날짜)로
    expect((await get("")).status).toBe(200);
    expect(d.service.studentReport).toHaveBeenLastCalledWith(ID, ID, {});
    for (const bad of [
      "?from=2026-12-31&to=2026-12-01",
      "?from=2025-01-01&to=2026-12-31",
      "?from=2026-02-30",
      // 한쪽만은 400(검토 S6 — «끝날만 주면 이번 달 1일부터»로 읽혀 400 이 나던 것을 계약이 먼저 막는다)
      "?from=2026-12-01",
      "?to=2026-12-31",
      "?homeworkId=x",
      "?month=2026-12",
    ])
      expect((await get(bad)).status, bad).toBe(400);
    expect(d.service.studentReport).toHaveBeenCalledTimes(2);
    // 학생은 못 쓴다
    expect(
      (
        await handlePracticeHttp(
          req("GET", `${BASE}/x`),
          ["students", ID, "report"],
          student,
          d,
        )
      ).status,
    ).toBe(404);
  });

  it("판 시작 — 혼자 연습은 받아쓰기 형이 있어야 · 숙제 날짜는 숙제와 같이 · 실전 잇기는 «실전처럼» 낸 과제의 판도", async () => {
    const d = deps();
    const start = (body: unknown) =>
      handlePracticeHttp(req("POST", `${BASE}/x`, body), ["runs"], student, d);
    expect((await start({ setId: ID, itemId: ID })).status).toBe(400);
    expect(
      (await start({ setId: ID, itemId: ID, dictationForm: null })).status,
    ).toBe(400);
    expect(
      (
        await start({
          setId: ID,
          itemId: ID,
          dictationForm: "basic",
          homeworkDate: "2026-12-01",
        })
      ).status,
    ).toBe(400);
    expect(d.service.startRun).not.toHaveBeenCalled();
    for (const body of [
      { setId: ID, itemId: ID, homeworkId: ID },
      { setId: ID, itemId: ID, homeworkId: ID, homeworkDate: "2026-12-01" },
      { setId: ID, itemId: ID, dictationForm: "advanced", fromExamId: ID },
      { setId: ID, itemId: ID, homeworkId: ID, fromExamId: ID },
    ])
      expect((await start(body)).status, JSON.stringify(body)).toBe(201);
  });

  it("학생은 교사 경로를, 교사는 학생 경로를 못 쓴다 · 모르는 경로는 404", async () => {
    const d = deps();
    for (const [actor, path] of [
      [student, ["homeworks"]],
      [teacher, ["today"]],
      [student, ["runs", "not-a-uuid"]],
      [student, ["runs", ID, "events", "x"]],
    ] as const) {
      const res = await handlePracticeHttp(
        req("GET", `${BASE}/x`),
        path,
        actor,
        d,
      );
      expect(res.status, path.join("/")).toBe(404);
    }
  });

  it("건너뛰는 사건 · 모르는 칸은 계약이 막는다(400, 한국어 안내)", async () => {
    const d = deps();
    for (const body of [
      { revision: 1, event: { type: "skip" } },
      // 형은 판을 열 때 정한다 — 받아쓰기 단계에서 고르는 사건은 없어졌다
      { revision: 1, event: { type: "chooseDictation", form: "basic" } },
      { revision: 1, event: { type: "answer", choice: 9 } },
      { revision: 1, event: { type: "listened" }, studentId: ID },
    ]) {
      const res = await handlePracticeHttp(
        req("POST", `${BASE}/x`, body),
        ["runs", ID, "events"],
        student,
        d,
      );
      expect(res.status).toBe(400);
      expect((await res.json()).error.message).toBe("요청 값을 확인해 주세요.");
    }
    expect(d.service.runCommand).not.toHaveBeenCalled();
  });

  it("실전 사건은 화면이 보던 걸음 번호를 싣고, 답은 어느 물음인지(itemId)를 싣는다 — 없으면 400", async () => {
    const d = deps();
    for (const event of [
      { type: "answer", choice: 2 },
      // 걸음에 물음이 둘일 수 있다(19 · 20) — 답에는 그 문항 id 가 있어야 한다
      { type: "answer", index: 0, choice: 2 },
      { type: "answer", index: 0, itemId: "q19", choice: 2 },
      { type: "played" },
      { type: "audioEnded" },
      { type: "next" },
      { type: "next", index: -1 },
    ]) {
      const res = await handlePracticeHttp(
        req("POST", `${BASE}/x`, { revision: 1, event }),
        ["exams", ID, "events"],
        student,
        d,
      );
      expect(res.status, JSON.stringify(event)).toBe(400);
    }
    expect(d.service.examCommand).not.toHaveBeenCalled();
  });

  it("넘어간 실전 · 끝난 실전의 409 는 새 상태를 같이 준다", async () => {
    const d = deps();
    const exam = { examId: ID, revision: 3, current: 1, finished: false };
    d.service.examCommand = vi.fn(async () => {
      throw new PracticeError(
        409,
        "MOVED_ON",
        "시간이 지나 다음 문제로 넘어갔습니다.",
        { exam },
      );
    });
    const res = await handlePracticeHttp(
      req("POST", `${BASE}/x`, {
        revision: 2,
        event: { type: "answer", index: 0, itemId: ID, choice: 2 },
      }),
      ["exams", ID, "events"],
      student,
      d,
    );
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: {
        code: "MOVED_ON",
        message: "시간이 지나 다음 문제로 넘어갔습니다.",
      },
      exam,
    });
  });

  it("숙제 설정 — 합격선 50~100 · 하루 1~20문항 · 기간 1년 안", async () => {
    const d = deps();
    const settings = {
      start: { mode: "round", grade: "middle1", year: 2025, round: 1 },
      kind: "original",
      weekdays: [1, 3, 5],
      itemsPerDay: 5,
      startDate: "2026-12-07",
      endDate: "2026-12-31",
      dictationScope: "all",
    };
    const REQUEST = "4b1f2c0e-8a7d-4c3b-9e2f-1a2b3c4d5e6f";
    const send = (s: unknown, requestId: unknown = REQUEST) =>
      handlePracticeHttp(
        req("POST", `${BASE}/x`, {
          ...(requestId === "omit" ? {} : { requestId }),
          classIds: [ID],
          settings: s,
        }),
        ["homeworks"],
        teacher,
        d,
      );
    expect((await send(settings)).status).toBe(201);
    expect(d.service.createHomework).toHaveBeenLastCalledWith(ID, {
      requestId: REQUEST,
      classIds: [ID],
      studentIds: [],
      // 기본값 — 형은 기본형 · 합격선 70 · 미달이면 다시(Wire A) · 네 회차 뒤 같은 학년 한 단계 위
      settings: {
        ...settings,
        dictationForm: "basic",
        passMark: 70,
        retryBelowPass: true,
        afterRounds: "nextLevel",
      },
    });
    // 다시 듣기 넘어가기 — 시험을 만들 때 고르는 옵션(원장님 2026-12-11). 안 주면 계약은 채우지 않는다(서버가 종류 기본값을 적는다)
    expect((await send({ ...settings, relistenAdvance: "auto" })).status).toBe(
      201,
    );
    expect(d.service.createHomework).toHaveBeenLastCalledWith(
      ID,
      expect.objectContaining({
        settings: expect.objectContaining({ relistenAdvance: "auto" }),
      }),
    );
    for (const bad of [
      { ...settings, relistenAdvance: "fast" },
      { ...settings, relistenAdvance: null },
      { ...settings, dictationForm: null },
      { ...settings, afterRounds: "forever" },
      { ...settings, passMark: 40 },
      { ...settings, itemsPerDay: 21 },
      { ...settings, endDate: "2028-01-01" },
      { ...settings, weekdays: [1, 1] },
    ])
      expect((await send(bad)).status).toBe(400);
    // 두 번 눌러도 한 벌 — 멱등 열쇠가 없으면 받지 않는다
    expect((await send(settings, "omit")).status).toBe(400);
    expect((await send(settings, "again")).status).toBe(400);
  });

  it("한마디는 앞뒤 공백 · 줄바꿈을 걷은 글로 줄을 세고 그 글을 넘긴다 — 화면 noteFit 과 같은 셈(9차 검토 F17)", async () => {
    const put = async (note: string) => {
      const d = deps();
      const seen: string[] = [];
      d.service.putReportNote = vi.fn(
        async (_u: string, _s: string, input: { note: string }) => {
          seen.push(input.note);
          return {
            note: input.note,
            revision: 1,
            updatedAt: "2027-01-07T01:00:00.000Z",
          };
        },
      ) as typeof d.service.putReportNote;
      const res = await handlePracticeHttp(
        req("PUT", `${BASE}/x`, {
          from: "2027-01-01",
          to: "2027-01-31",
          note,
          revision: 0,
        }),
        ["students", ID, "report-note"],
        teacher,
        d,
      );
      return { status: res.status, seen };
    };
    const FOUR = "가\n나\n다\n라";
    // 넷째 줄 끝에서 Enter · 앞 빈 줄 · 앞뒤 공백 — 화면엔 네 줄이다
    for (const note of [`${FOUR}\n`, `\n${FOUR}`, `  \r\n${FOUR}\n\n  `])
      expect(await put(note)).toEqual({ status: 200, seen: [FOUR] });
    // 가운데 빈 줄은 그대로 센다 — 다섯 줄이면 400
    expect((await put("가\n\n나\n다\n라")).status).toBe(400);
    // 글자 수도 걷은 글로 — 앞뒤 공백을 빼면 500자
    expect(await put(`   ${"가".repeat(500)}\n`)).toEqual({
      status: 200,
      seen: ["가".repeat(500)],
    });
  });

  it("서비스 스위치가 꺼지면 404 · 다른 사이트의 쓰기는 403 · 서비스 오류는 그 꼴 그대로", async () => {
    const off = await handlePracticeHttp(
      req("GET", `${BASE}/x`),
      ["today"],
      student,
      deps({ enabled: () => false }),
    );
    expect(off.status).toBe(404);
    const cross = await handlePracticeHttp(
      req("POST", `${BASE}/x`, { setId: ID }),
      ["exams"],
      student,
      deps({ sameOrigin: () => false }),
    );
    expect(cross.status).toBe(403);
    // 쓰기는 방법마다 — 교사의 PUT(선생님 한마디)도 같은 사이트만(5차 검토 S18 · V28)
    const crossPut = await handlePracticeHttp(
      req("PUT", `${BASE}/x`, {
        from: "2027-01-01",
        to: "2027-01-31",
        note: "x",
        revision: 0,
      }),
      ["students", ID, "report-note"],
      teacher,
      deps({ sameOrigin: () => false }),
    );
    expect(crossPut.status).toBe(403);
    const d = deps();
    d.service.today = vi.fn(async () => {
      throw new PracticeError(503, "UNAVAILABLE", "준비 중");
    });
    const res = await handlePracticeHttp(
      req("GET", `${BASE}/x`),
      ["today"],
      student,
      d,
    );
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: { code: "UNAVAILABLE", message: "준비 중" },
    });
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });
});
