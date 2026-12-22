// @vitest-environment node
/**
 * 듣기평가 연습 — 선생님의 배정과 학생 화면의 연동, 끝에서 끝까지(원장님 2026-12-22 «선생님의 배정화면과 학생의 듣기 화면을
 * 완전하게 연동» · «배정된 숙제가 없으면 아무것도 할 수 없도록»).
 *
 * 실제 API 경로(`handlePracticeHttp`)와 운영과 같은 서비스(PGlite 표)로 — 선생님이 반에 숙제를 건다 → 그 반 학생에게만 보인다
 * (다른 반 · 다른 지점 학생은 안 보인다 · 다른 지점의 반에는 못 건다) → 푼다 → 검사표에 뜬다 → 취소 → 학생 화면에서 사라진다.
 * 숙제 밖의 판 · 실전은 처음부터 끝까지 403 `HOMEWORK_ONLY`.
 */
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  practicePglite,
  SET,
  studentSession,
  uuid,
} from "../helpers/listeningPracticeFixture";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  handlePracticeHttp,
  type PracticeActor,
} from "@/lib/english/listening/practice/http";
import {
  createPracticeService,
  type PracticeAccess,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";

const T1 = uuid(1);
const T2 = uuid(2);
const B1 = uuid(3);
const B2 = uuid(5);
const C1 = uuid(4);
const C2 = uuid(6);
const C3 = uuid(7);
/** S1 · S2 = T1 의 C1 · S3 = T1 의 다른 반 C2 · S4 = 다른 지점(T2 의 C3) */
const S1 = uuid(11);
const S2 = uuid(12);
const S3 = uuid(13);
const S4 = uuid(14);
const CLASS_STUDENTS: Record<string, Record<string, string[]>> = {
  [T1]: { [C1]: [S1, S2], [C2]: [S3] },
  [T2]: { [C3]: [S4] },
};
const BRANCH_OF: Record<string, string> = { [T1]: B1, [T2]: B2 };
const OWNER_OF: Record<string, string> = {
  [S1]: T1,
  [S2]: T1,
  [S3]: T1,
  [S4]: T2,
};

let pg: PGlite;
let db: PracticeDatabase;
let clock = Date.parse("2026-12-14T01:00:00.000Z"); // 학원 날짜 2026-12-14(월)
let ids = 7000;
const access: PracticeAccess = {
  teacher: async (userId) => {
    const own = CLASS_STUDENTS[userId];
    if (!own) throw new PracticeError(404, "NOT_FOUND", "없음");
    const mine = Object.values(own).flat();
    return {
      viewer: { id: userId, branchId: BRANCH_OF[userId]! },
      branchName: async () => null,
      classStudentIds: async (classId) => own[classId] ?? null,
      students: async (wanted) =>
        wanted
          .filter((id) => mine.includes(id))
          .map((id) => ({ id, name: id })),
    };
  },
  student: async (s) => ({
    studentId: s.studentId,
    ownerId: OWNER_OF[s.studentId]!,
    branchId: BRANCH_OF[OWNER_OF[s.studentId]!]!,
  }),
};
/** 운영과 같은 서비스 — 흐름 · 정책을 따로 주지 않는다 */
const service = createPracticeService({
  db: {
    query: (sql, values) => db.query(sql, values),
    transaction: (run) => db.transaction(run),
  },
  access,
  catalog: memoryPracticeCatalog([SET]),
  now: () => new Date(clock),
  newId: () => uuid(ids++),
});

const ORIGIN = "https://app.test";
async function call(
  actor: PracticeActor,
  method: string,
  path: string,
  body?: unknown,
) {
  const root =
    actor.kind === "student"
      ? "/api/english/learn/listening/practice/"
      : "/api/english/listening/practice/";
  const url = new URL(root + path, ORIGIN);
  const response = await handlePracticeHttp(
    new Request(url, {
      method,
      ...(body === undefined
        ? {}
        : {
            body: JSON.stringify(body),
            headers: { "content-type": "application/json" },
          }),
    }),
    url.pathname.slice(root.length).split("/"),
    actor,
    { service, enabled: () => true, sameOrigin: () => true },
  );
  return { status: response.status, body: await response.json() };
}
const teacher = (userId: string): PracticeActor => ({
  kind: "teacher",
  userId,
});
const student = (studentId: string): PracticeActor => ({
  kind: "student",
  session: studentSession(studentId),
});

const settings = {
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
};

beforeAll(async () => {
  ({ pg, db } = await practicePglite({
    users: [T1, T2],
    branches: [B1, B2],
    classes: [C1, C2, C3],
    students: [S1, S2, S3, S4],
  }));
});
afterAll(() => pg.close());

describe("선생님이 건 숙제 → 학생 화면 → 검사표 → 취소", () => {
  let homeworkId = "";

  it("숙제를 걸기 전에는 학생이 아무것도 할 수 없다", async () => {
    expect((await call(student(S1), "GET", "today")).body.homeworks).toEqual(
      [],
    );
    const run = await call(student(S1), "POST", "runs", {
      setId: SET.setId,
      itemId: SET.items[0]!.itemId,
      dictationForm: "basic",
    });
    expect(run.status).toBe(403);
    expect(run.body.error.code).toBe("HOMEWORK_ONLY");
    const exam = await call(student(S1), "POST", "exams", {
      setId: SET.setId,
    });
    expect(exam.status).toBe(403);
    expect(exam.body.error.code).toBe("HOMEWORK_ONLY");
  });

  it("다른 지점의 반에는 걸 수 없다", async () => {
    const res = await call(teacher(T1), "POST", "homeworks", {
      requestId: uuid(950),
      classIds: [C3],
      studentIds: [],
      settings,
    });
    expect(res.status).toBe(404);
  });

  it("반에 건 숙제는 그 반 학생에게만 보인다", async () => {
    const res = await call(teacher(T1), "POST", "homeworks", {
      requestId: uuid(951),
      classIds: [C1],
      studentIds: [],
      settings,
    });
    expect(res.status).toBe(201);
    homeworkId = res.body.homeworkId;
    for (const s of [S1, S2]) {
      const today = (await call(student(s), "GET", "today")).body;
      expect(
        today.homeworks.map((h: { homeworkId: string }) => h.homeworkId),
      ).toEqual([homeworkId]);
      expect(today.homeworks[0].items).toHaveLength(2);
    }
    for (const s of [S3, S4])
      expect((await call(student(s), "GET", "today")).body.homeworks).toEqual(
        [],
      );
    // 다른 지점 교사는 그 숙제를 못 본다
    expect(
      (await call(teacher(T2), "GET", `homeworks/${homeworkId}`)).status,
    ).toBe(404);
  });

  it("학생이 오늘 몫을 풀면 검사표에 뜬다 — 푼 학생은 ○, 안 푼 학생은 아직", async () => {
    const today = (await call(student(S1), "GET", "today")).body;
    for (const item of today.homeworks[0].items as {
      setId: string;
      itemId: string;
    }[]) {
      const answer = SET.items.find((i) => i.itemId === item.itemId)!.answer;
      let run = await call(student(S1), "POST", "runs", {
        setId: item.setId,
        itemId: item.itemId,
        homeworkId,
        homeworkDate: today.date,
      });
      expect(run.status).toBe(201);
      expect(run.body.revised).toBe(true);
      run = await call(student(S1), "POST", `runs/${run.body.runId}/events`, {
        revision: run.body.revision,
        event: { type: "answer", choice: answer },
      });
      expect(run.body.phase).toBe("done");
    }
    const after = (await call(student(S1), "GET", "today")).body;
    expect(
      after.homeworks[0].items.map((i: { status: string }) => i.status),
    ).toEqual(["done", "done"]);
    const check = await call(
      teacher(T1),
      "GET",
      `homeworks/${homeworkId}/check`,
    );
    expect(check.status).toBe(200);
    const row = (id: string) =>
      check.body.rows.find((r: { studentId: string }) => r.studentId === id);
    expect(row(S1).marks["2026-12-14"]).toBe("done");
    expect(row(S2).marks["2026-12-14"]).toBe("open");
    expect(row(S3)).toBeUndefined();
  });

  it("다음 날 취소하면 학생 화면에서 사라지고(늦은 몫까지) 더는 못 연다 · 검사표의 지난 칸은 남는다", async () => {
    // 취소한 날부터의 칸은 검사표에서 빠진다(기존 규칙 `report.ts` — 취소 전날까지만 센다)
    clock = Date.parse("2026-12-15T01:00:00.000Z");
    const list = (await call(teacher(T1), "GET", "homeworks")).body;
    const mine = list.find(
      (h: { homeworkId: string }) => h.homeworkId === homeworkId,
    );
    // 다른 지점 교사는 취소할 수 없다
    expect(
      (
        await call(teacher(T2), "POST", `homeworks/${homeworkId}/cancel`, {
          revision: mine.revision,
        })
      ).status,
    ).toBe(404);
    const cancelled = await call(
      teacher(T1),
      "POST",
      `homeworks/${homeworkId}/cancel`,
      { revision: mine.revision },
    );
    expect(cancelled.status).toBe(200);
    for (const s of [S1, S2])
      expect((await call(student(s), "GET", "today")).body.homeworks).toEqual(
        [],
      );
    const run = await call(student(S2), "POST", "runs", {
      setId: SET.setId,
      itemId: SET.items[0]!.itemId,
      homeworkId,
      homeworkDate: "2026-12-14",
    });
    expect(run.status).toBe(404);
    const check = await call(
      teacher(T1),
      "GET",
      `homeworks/${homeworkId}/check`,
    );
    expect(
      check.body.rows.find((r: { studentId: string }) => r.studentId === S1)
        .marks["2026-12-14"],
    ).toBe("done");
  });
});
