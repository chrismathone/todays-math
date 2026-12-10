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
      ["GET", ["today"], undefined, "today"],
      ["POST", ["runs"], { setId: ID, itemId: ID }, "startRun"],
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

  it("실전 사건은 화면이 보던 문항 번호를 싣는다 — 없으면 400", async () => {
    const d = deps();
    for (const event of [
      { type: "answer", choice: 2 },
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
        event: { type: "answer", index: 0, choice: 2 },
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
      dictationForm: null,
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
      settings: { ...settings, passMark: 70, retryBelowPass: false },
    });
    for (const bad of [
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
