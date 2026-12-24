// @vitest-environment node
/**
 * 지문 과제 API — 경로 나누기 · 관문과의 짝 · 스위치 · 오류 꼴(보강 계획 단계 1 의 서버 쪽).
 *
 * 경로 표는 한 곳(`src/lib/readingTaskRoutes.ts`)이고 라우터와 두 관문이 그것을 읽는다. 여기서는 그 표의 줄 하나하나를
 * **실제 관문 함수**에 묻고(교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»), 라우트 파일을 파일 시스템에서 세어
 * 표의 뿌리 아래에 다른 라우트 파일이 없는지 본다.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import {
  handleReadingHttp,
  type ReadingHttpDeps,
} from "@/lib/english/reading/http";
import { createReadingService } from "@/lib/english/reading/service";
import {
  studentOptionalMenuAllowed,
  studentOptionalMenuForPath,
} from "@/lib/learn/studentLearningMenuPolicy";
import {
  READING_STUDENT_BASE,
  READING_STUDENT_PAGE,
  READING_STUDENT_ROUTES,
  READING_TEACHER_BASE,
  READING_TEACHER_ROUTES,
} from "@/lib/readingTaskRoutes";
import { studentGateFor } from "@/lib/studentRouteAccess";

import {
  attemptAt,
  READING_SECRETS,
  readingPglite,
  readingSourceSet,
  uuid,
} from "../helpers/englishReadingFixture";

const TEACHER = uuid(1);
const BRANCH = uuid(5);
const CLASS = uuid(10);
const KIM = uuid(21);
const AHN = uuid(20);
const ID = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
const fill = (route: string) => route.replaceAll("{id}", ID);
const SET_OPTION = {
  id: readingSourceSet(1).id,
  title: readingSourceSet(1).title,
  examId: uuid(400),
  exam: "침산중학교 · 중2 · 2학기 기말고사",
  status: "검토 완료" as const,
  questions: 4,
};

/** `branch` 는 교사 · 반 · 학생의 지점이다 */
async function world(enabled = true, branch: string | null = BRANCH) {
  const { db } = await readingPglite({
    users: [TEACHER],
    branches: [BRANCH],
    classes: [{ id: CLASS, branch }],
    students: [KIM, AHN].map((id) => ({ id, branch })),
  });
  let seq = 1000;
  /** «가져가라» 신호를 부른 학생 · 취소를 알린 지점 */
  const graded: string[] = [];
  const cancelled: string[] = [];
  const deps: ReadingHttpDeps = {
    graded: (studentId) => void graded.push(studentId),
    cancelled: (branchId) => void cancelled.push(branchId),
    switched: async () => {},
    service: createReadingService({
      db,
      now: () => new Date("2026-12-23T01:00:00.000Z"),
      newId: () => uuid(seq++),
    }),
    enabled: () => enabled,
    sameOrigin: (request) => request.headers.get("origin") !== "https://evil",
    teacher: async (userId) => ({
      viewer: { id: userId, branchId: branch },
      sets: async (ids) =>
        ids.includes(readingSourceSet(1).id) ? [readingSourceSet(1)] : [],
      units: async () => [],
      setOptions: async () => [SET_OPTION],
      classStudentIds: async (classId) => (classId === CLASS ? [KIM] : null),
      students: async (ids) => ids.map((id) => ({ id, name: "학생" })),
      branches: async () => [branch],
      classes: async () => [
        { id: CLASS, name: "중2 A", students: [{ id: KIM, name: "김하나" }] },
      ],
    }),
    student: async (session) => ({ studentId: session.studentId }),
  };
  const call = (
    who: "teacher" | "student",
    method: string,
    route: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) =>
    handleReadingHttp(
      new Request(
        `https://app.test${who === "teacher" ? READING_TEACHER_BASE : READING_STUDENT_BASE}/${route}`,
        {
          method,
          headers: { "content-type": "application/json", ...headers },
          // 글자를 주면 그대로 보낸다(깨진 본문 흉내)
          ...(body === undefined
            ? {}
            : { body: typeof body === "string" ? body : JSON.stringify(body) }),
        },
      ),
      route.split("/").filter(Boolean),
      who === "teacher"
        ? { kind: "teacher", userId: TEACHER }
        : {
            kind: "student",
            session: {
              studentId: KIM,
              accountId: uuid(900),
              name: "학생",
              mustChangePassword: false,
            },
          },
      deps,
    );
  return { call, graded, cancelled };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  w = await world();
});

const createBody = {
  requestId: uuid(900),
  title: "개구리 과제",
  setIds: [readingSourceSet(1).id],
  classIds: [CLASS],
  startDate: "2026-12-23",
  endDate: "2026-12-30",
};

describe("지문 과제 API — 관문과의 짝", () => {
  it("교사 경로는 문제 보관함 메뉴가 있을 때만 열린다", () => {
    for (const route of READING_TEACHER_ROUTES) {
      const url = `${READING_TEACHER_BASE}/${fill(route.path)}`;
      const what = `${route.method} ${url}`;
      expect(
        englishRouteAllowed(["english-library"], route.method, url),
        what,
      ).toBe(true);
      expect(
        englishRouteAllowed(
          ["english-school", "english-maker", "english-listening"],
          route.method,
          url,
        ),
        what,
      ).toBe(false);
      // 학생 세션은 교사 경로를 못 연다
      expect(studentGateFor(false, route.method, url).kind, what).toBe(
        "forbidden",
      );
    }
    // 표에 없는 경로 · 방법은 닫힌다
    expect(
      englishRouteAllowed(
        ["english-library"],
        "DELETE",
        `${READING_TEACHER_BASE}/tasks/${ID}`,
      ),
    ).toBe(false);
    expect(
      englishRouteAllowed(
        ["english-library"],
        "GET",
        `${READING_TEACHER_BASE}/tasks/${ID}/snapshot`,
      ),
    ).toBe(false);
  });

  it("학생 경로는 학생 관문에 적혀 있고, 영어 메뉴가 꺼진 학생에게는 닫힌다", () => {
    for (const route of READING_STUDENT_ROUTES) {
      const url = `${READING_STUDENT_BASE}/${fill(route.path)}`;
      const what = `${route.method} ${url}`;
      expect(studentGateFor(false, route.method, url).kind, what).toBe("allow");
      expect(studentGateFor(true, route.method, url).kind, what).toBe(
        "forbidden",
      );
      expect(studentOptionalMenuForPath(url), what).toBe("english-listening");
      expect(studentOptionalMenuAllowed([], url), what).toBe(false);
    }
    for (const page of [
      READING_STUDENT_PAGE,
      `${READING_STUDENT_PAGE}/${ID}`,
    ]) {
      expect(studentGateFor(false, "GET", page).kind, page).toBe("allow");
      expect(studentOptionalMenuForPath(page), page).toBe("english-listening");
    }
    expect(
      studentGateFor(false, "DELETE", `${READING_STUDENT_BASE}/tasks/${ID}`)
        .kind,
    ).toBe("forbidden");
    expect(
      studentGateFor(false, "POST", `${READING_STUDENT_BASE}/tasks`).kind,
    ).toBe("forbidden");
  });

  it("뿌리 아래의 라우트 파일은 라우터 하나씩이고, 표가 쓰는 방법을 다 내보낸다", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        return statSync(full).isDirectory() ? walk(full) : [full];
      });
    for (const [base, routes, kind] of [
      [READING_TEACHER_BASE, READING_TEACHER_ROUTES, "teacher"],
      [READING_STUDENT_BASE, READING_STUDENT_ROUTES, "student"],
    ] as const) {
      const folder = path.join(process.cwd(), "src", "app", ...base.split("/"));
      const files = walk(folder).filter((file) => /route\.ts$/.test(file));
      expect(files.map((file) => path.relative(folder, file))).toEqual([
        path.join("[[...path]]", "route.ts"),
      ]);
      const text = readFileSync(files[0]!, "utf8");
      expect(text).toContain("handleReadingHttp");
      expect(text).toMatch(new RegExp(`kind:\\s*"${kind}"`));
      expect(text).toContain("readingTaskEnabled");
      const exported = [
        ...text.matchAll(
          /export\s+const\s+(GET|HEAD|POST|PUT|PATCH|DELETE)\b/g,
        ),
      ].map((m) => m[1]);
      expect(exported.sort()).toEqual(
        [...new Set(routes.map((route) => route.method as string))].sort(),
      );
    }
  });
});

describe("지문 과제 API — 라우터", () => {
  it("스위치가 꺼져 있으면 전부 404 다", async () => {
    const off = await world(false);
    for (const route of READING_TEACHER_ROUTES)
      expect(
        (await off.call("teacher", route.method, fill(route.path))).status,
      ).toBe(404);
    for (const route of READING_STUDENT_ROUTES)
      expect(
        (await off.call("student", route.method, fill(route.path))).status,
      ).toBe(404);
  });

  it("표에 없는 경로 · uuid 가 아닌 번호 · 남의 표의 경로는 404 다", async () => {
    expect((await w.call("teacher", "GET", "nothing")).status).toBe(404);
    expect((await w.call("teacher", "GET", "tasks/abc")).status).toBe(404);
    expect((await w.call("teacher", "DELETE", `tasks/${ID}`)).status).toBe(404);
    // 학생은 교사의 줄을 못 탄다(같은 뿌리로 들어와도)
    expect(
      (await w.call("student", "POST", `tasks/${ID}/release`, {})).status,
    ).toBe(404);
    expect((await w.call("student", "POST", "tasks", createBody)).status).toBe(
      404,
    );
  });

  it("쓰기는 같은 사이트 요청만 받는다", async () => {
    const response = await w.call("teacher", "POST", "tasks", createBody, {
      origin: "https://evil",
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
  });

  it("과제를 내고, 학생이 풀어 제출하는 길이 주소로 이어진다", async () => {
    const created = await w.call("teacher", "POST", "tasks", createBody);
    expect(created.status).toBe(201);
    expect(created.headers.get("cache-control")).toBe("private, no-store");
    const { data: task } = (await created.json()) as { data: { id: string } };
    // 같은 요청을 다시 보내면 처음 과제 — 200
    const again = await w.call("teacher", "POST", "tasks", createBody);
    expect(again.status).toBe(200);
    expect(((await again.json()) as { data: { id: string } }).data.id).toBe(
      task.id,
    );

    // 과제 내기 창이 읽는 반 목록 — 교사 주소에만 있다(학생 표에는 없다)
    const classes = await w.call("teacher", "GET", "classes");
    expect(classes.status).toBe(200);
    expect(await classes.json()).toEqual({
      data: [
        { id: CLASS, name: "중2 A", students: [{ id: KIM, name: "김하나" }] },
      ],
    });
    expect((await w.call("student", "GET", "classes")).status).toBe(404);
    // 고를 세트의 목록도 교사 주소에만 — 범위와 차례는 `englishReadingSetOptions.test.ts` 가 본다
    const sets = await w.call("teacher", "GET", "sets");
    expect(sets.status).toBe(200);
    expect(await sets.json()).toEqual({ data: [SET_OPTION] });
    expect((await w.call("student", "GET", "sets")).status).toBe(404);

    type View = {
      data: { attempt: { ordinal: number; revision: number; step: number } };
    };
    /** 200 인지 보고 본문을 한 번 읽는다 */
    const read = async (response: Response) => {
      expect(response.status).toBe(200);
      return (await response.json()) as View;
    };
    const list = await read(await w.call("student", "GET", "tasks"));
    const started = await read(
      await w.call("student", "POST", `tasks/${task.id}/start`, { attempt: 1 }),
    );
    const saved = await read(
      await w.call("student", "POST", `tasks/${task.id}/answers`, {
        ...attemptAt(started.data),
        answers: { s1q1: "4" },
        advance: true,
      }),
    );
    expect(saved.data.attempt.step).toBe(1);
    // 정답을 열기 전 응답(목록 · 시작 · 저장)에는 정답 · 해설 · 근거가 없다
    for (const payload of [list, started, saved]) {
      const text = JSON.stringify(payload);
      for (const secret of READING_SECRETS) expect(text).not.toContain(secret);
    }
    // 판 번호가 어긋난 제출은 거절된다 — 에이와에 «가져가라» 신호도 없다(내기 · 시작 · 답 저장에도 없다)
    const stale = await w.call("student", "POST", `tasks/${task.id}/submit`, {
      ...attemptAt(saved.data),
      revision: saved.data.attempt.revision + 5,
      answers: {},
    });
    expect(stale.status).toBe(409);
    expect(w.graded).toEqual([]);
    await read(
      await w.call("student", "POST", `tasks/${task.id}/submit`, {
        ...attemptAt(saved.data),
        answers: { s1q2: "2" },
      }),
    );
    expect(w.graded).toEqual([KIM]);
    await read(await w.call("student", "GET", `tasks/${task.id}`));

    const record = await w.call(
      "teacher",
      "GET",
      `tasks/${task.id}/students/${KIM}`,
    );
    expect(record.status).toBe(200);
    const { data: kept } = (await record.json()) as {
      data: { attempts: unknown[]; attempt: number; revision: number };
    };
    expect(kept.attempts).toHaveLength(1);
    expect(w.graded).toHaveLength(1);

    // 교사가 판정을 저장하면 그 학생으로 신호를 한 번 더 — 거절된 저장에는 없다
    const judge = (revision: number) =>
      w.call("teacher", "POST", `tasks/${task.id}/students/${KIM}/verdicts`, {
        attempt: kept.attempt,
        revision,
        verdicts: { s1q4: "correct" },
      });
    expect((await judge(kept.revision + 5)).status).toBe(409);
    expect(w.graded).toHaveLength(1);
    expect((await judge(kept.revision)).status).toBe(200);
    expect(w.graded).toEqual([KIM, KIM]);

    // 해설 확인 · 더 열기의 본문도 서비스까지 간다 — 낡은 차수 · 낡은 횟수는 409
    const review = (attempt: number) =>
      w.call("student", "POST", `tasks/${task.id}/review`, { attempt });
    expect((await review(2)).status).toBe(409);
    await read(await review(1));
    const grant = (body: unknown) =>
      w.call(
        "teacher",
        "POST",
        `tasks/${task.id}/students/${KIM}/attempts`,
        body,
      );
    const granted = await grant({ from: 0, count: 2 });
    expect(granted.status).toBe(200);
    expect(await granted.json()).toMatchObject({ data: { extraAttempts: 2 } });
    expect((await grant({ from: 0, count: 2 })).status).toBe(409);
    const tooMany = await grant({ from: 2, count: 6 });
    expect(tooMany.status).toBe(400);
    expect(await tooMany.json()).toMatchObject({
      error: { message: "더 열 횟수는 1 ~ 5 입니다." },
    });
  });

  it("서비스의 거절은 상태 · 까닭 코드 · 덧붙임 그대로 나간다", async () => {
    const missing = await w.call("teacher", "POST", "tasks", {
      ...createBody,
      setIds: [uuid(777)],
    });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      error: { code: "SET_NOT_FOUND" },
    });
    const invalid = await w.call("teacher", "POST", "tasks", {
      ...createBody,
      classIds: [],
    });
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
      fields: [{ path: "classIds" }],
    });
    // 깨진 JSON 은 400 — 500 이 아니다
    const broken = await w.call("teacher", "POST", "tasks", "{not json");
    expect(broken.status).toBe(400);
    expect(await broken.json()).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
    // 본문이 없는 요청은 빈 객체로 읽는다 — 차수가 빠진 시작이라 400
    const empty = await w.call("student", "POST", `tasks/${ID}/start`);
    expect(empty.status).toBe(400);
    expect(await empty.json()).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("학생을 빼면 그 학생으로, 과제를 취소하면 과제의 지점으로 신호를 한 번 보낸다", async () => {
    const issue = async (from: typeof w, n: number) => {
      const response = await from.call("teacher", "POST", "tasks", {
        ...createBody,
        requestId: uuid(n),
        classIds: [],
        studentIds: [KIM, AHN],
      });
      expect(response.status).toBe(201);
      return ((await response.json()) as { data: { id: string } }).data.id;
    };
    const cancel = (from: typeof w, id: string) =>
      from.call("teacher", "POST", `tasks/${id}/cancel`, {});

    const task = await issue(w, 910);
    const out = await w.call(
      "teacher",
      "POST",
      `tasks/${task}/students/${KIM}/revoke`,
      {},
    );
    expect(out.status).toBe(200);
    expect([w.graded, w.cancelled]).toEqual([[KIM], []]);

    // 취소는 학생을 고르지 않는다 — 대상이 에이와에 없는 학생뿐이어도 지점의 연결로 간다
    expect((await cancel(w, task)).status).toBe(200);
    expect([w.graded, w.cancelled]).toEqual([[KIM], [BRANCH]]);
    // 없는 과제의 취소 · 지점이 없는 과제의 취소에는 신호가 없다
    expect((await cancel(w, ID)).status).toBe(404);
    expect(w.cancelled).toEqual([BRANCH]);
    const none = await world(true, null);
    expect((await cancel(none, await issue(none, 911))).status).toBe(200);
    expect([none.graded, none.cancelled]).toEqual([[], []]);
  });

  it("답을 가득 채운 요청도 본문 상한에 걸리지 않는다", async () => {
    const created = await w.call("teacher", "POST", "tasks", createBody);
    const { data: task } = (await created.json()) as { data: { id: string } };
    const started = await w.call("student", "POST", `tasks/${task.id}/start`, {
      attempt: 1,
    });
    const { data } = (await started.json()) as {
      data: { attempt: { ordinal: number; revision: number } };
    };
    // 한 번에 보낼 수 있는 답 30개 × 3,000자(한글 — 글자마다 3바이트)
    const answers = Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`s1q${i + 1}`, "가".repeat(3_000)]),
    );
    const response = await w.call(
      "student",
      "POST",
      `tasks/${task.id}/answers`,
      {
        ...attemptAt(data),
        answers,
      },
    );
    // 상한(413)이 아니라 «지금 묶음의 문항이 아니다»(400)로 떨어져야 한다
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });
});
