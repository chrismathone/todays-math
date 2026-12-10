// @vitest-environment node
/**
 * 듣기평가 연습(D-166)의 경로가 **실제 관문**에 적혀 있는가 — 라우트 시험만으로는 관문의 빠진 줄을 못 본다
 * (교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»). 학생 · 교사 · 메뉴 세 관문을 같이 잰다.
 *
 * 🔴 손 목록이 아니다(학생 — 검토 3차 F9 · 교사 — 그 뒤). 모집단을 스스로 뽑는다 — `src/app/**` 의 `route.ts` 가운데
 * 연습 라우터에 학생 · 교사를 싣는 파일을 **파일 시스템에서 전부** 세고, 묶음 경로(`[[...path]]`)는 라우터가 실제로 나누는 표
 * (`PRACTICE_STUDENT_ROUTES` · `PRACTICE_TEACHER_ROUTES`)로 편다. 그 하나하나를 관문에 묻고(빠진 줄이면 운다), 거꾸로 관문이
 * 연 연습 경로(학생 `STUDENT_CAPABILITIES` · 교사 `LISTENING_PRACTICE_TEACHER_RULES`)가 라우터 표에 다 있는지(남는 줄이면
 * 운다) 본다. 표에 줄을 더하거나 이름을 바꾸고 관문을 잊으면 여기서 빨개진다.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALL_WORKSPACE_MENUS,
  type AccountAccess,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import {
  accountRouteAllowed,
  englishRouteAllowed,
  LISTENING_PRACTICE_TEACHER_BASE,
  LISTENING_PRACTICE_TEACHER_RULES,
} from "@/lib/accountRouteAccess";
import {
  handlePracticeHttp,
  PRACTICE_STUDENT_ROUTES,
  PRACTICE_TEACHER_ROUTES,
} from "@/lib/english/listening/practice/http";
import type { PracticeService } from "@/lib/english/listening/practice/service";
import { STUDENT_CAPABILITIES, studentGateFor } from "@/lib/studentRouteAccess";
import {
  studentOptionalMenuAllowed,
  studentOptionalMenuForPath,
} from "@/lib/learn/studentLearningMenuPolicy";

const ID = "eb4a3b82-1de6-4e2c-96a1-3d8830226ef9";
const APP = path.join(process.cwd(), "src", "app");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
/** 연습 라우터(`handlePracticeHttp`)에 그 사람(학생 · 교사)을 싣는 라우트 파일 — 그 주소의 뿌리 · 내보낸 방법 · 묶음 경로인가 */
function routeFiles(kind: "student" | "teacher") {
  const actor = new RegExp(`kind:\\s*"${kind}"`);
  return walk(APP)
    .filter((file) => /[\\/]route\.ts$/.test(file))
    .map((file) => ({ file, text: readFileSync(file, "utf8") }))
    .filter(
      ({ text }) => text.includes("handlePracticeHttp") && actor.test(text),
    )
    .map(({ file, text }) => {
      const segments = path
        .relative(APP, path.dirname(file))
        .split(path.sep)
        .filter((s) => s !== "" && !/^\(.*\)$/.test(s));
      const catchAll = /^\[\[?\.\.\./.test(segments.at(-1) ?? "");
      return {
        file: path.relative(process.cwd(), file),
        base: `/${(catchAll ? segments.slice(0, -1) : segments).join("/")}`,
        catchAll,
        methods: [
          ...text.matchAll(
            /export\s+(?:const|async\s+function|function)\s+(GET|HEAD|POST|PUT|PATCH|DELETE)\b/g,
          ),
        ].map((m) => m[1]!),
      };
    });
}
type RouteFile = ReturnType<typeof routeFiles>[number];
/** 부를 수 있는 연습 요청 전부 — 파일마다 라우터 표를 편다(`{id}` 는 uuid 하나로) */
function requestsOf(
  files: RouteFile[],
  table: readonly { method: string; path: string }[],
) {
  return files.flatMap((route) =>
    route.catchAll
      ? table.map((r) => ({
          route,
          method: r.method,
          pattern: `${route.base}/${r.path}`,
          url: `${route.base}/${r.path.replaceAll("{id}", ID)}`,
        }))
      : route.methods.map((method) => ({
          route,
          method,
          pattern: route.base,
          url: route.base.replace(/\[[^\]]+\]/g, ID),
        })),
  );
}
const STUDENT_ROUTE_FILES = routeFiles("student");
const STUDENT_REQUESTS = requestsOf(
  STUDENT_ROUTE_FILES,
  PRACTICE_STUDENT_ROUTES,
);
const TEACHER_ROUTE_FILES = routeFiles("teacher");
const TEACHER_REQUESTS = requestsOf(
  TEACHER_ROUTE_FILES,
  PRACTICE_TEACHER_ROUTES,
);
const practiceFile = (...dirs: string[]) =>
  path.join(
    "src",
    "app",
    "api",
    "english",
    ...dirs,
    "listening",
    "practice",
    "[[...path]]",
    "route.ts",
  );
/** 표의 줄 하나하나를 라우터에 실제로 보낸다(서비스는 무엇이든 받는 대역) — 404 가 아니어야 하고, 한 조각 더 붙이면 404 */
async function expectRouted(
  table: readonly { method: string; path: string }[],
  actor: Parameters<typeof handlePracticeHttp>[2],
) {
  const service = new Proxy(
    {},
    { get: () => async () => ({ ok: true }) },
  ) as unknown as PracticeService;
  const deps = { service, enabled: () => true, sameOrigin: () => true };
  const send = (method: string, segments: string[]) =>
    handlePracticeHttp(
      new Request(`https://app.test/x/${segments.join("/")}`, {
        method,
        ...(method === "POST" ? { body: "{}" } : {}),
      }),
      segments,
      actor,
      deps,
    );
  for (const r of table) {
    const segments = r.path.replaceAll("{id}", ID).split("/");
    expect((await send(r.method, segments)).status, r.path).not.toBe(404);
    expect(
      (await send(r.method, [...segments, "x"])).status,
      `${r.path}/x`,
    ).toBe(404);
  }
}
const ENGLISH_MENUS = ALL_WORKSPACE_MENUS.filter((m) =>
  m.startsWith("english-"),
);
const teacher = (menus: WorkspaceMenu[]): AccountAccess => ({
  id: "u1",
  name: "교사",
  email: "teacher@example.test",
  isAdmin: false,
  role: "director",
  approvalStatus: "approved",
  menus,
});

describe("듣기평가 연습의 관문", () => {
  it("학생 라우트 파일을 파일 시스템에서 센다 — 비어 있지 않게 · 라우터 표의 방법은 그 파일이 내보낸다", () => {
    expect(STUDENT_ROUTE_FILES.map((r) => r.file)).toContain(
      practiceFile("learn"),
    );
    // 학생 연습 경로가 하나도 없게 되면 아래 전수는 헛돈다 — 지금 표의 줄 수를 손으로 박지는 않는다
    expect(STUDENT_REQUESTS.length).toBeGreaterThanOrEqual(
      STUDENT_ROUTE_FILES.length,
    );
    expect(PRACTICE_STUDENT_ROUTES.length).toBeGreaterThan(0);
    for (const { route, method, pattern } of STUDENT_REQUESTS)
      expect(route.methods, `${method} ${pattern} — ${route.file}`).toContain(
        method,
      );
  });

  it("학생 — 라우터가 받는 연습 요청 하나하나를 관문이 연다(첫 비밀번호를 바꾼 학생) · 영어듣기 메뉴를 따른다", () => {
    for (const { method, url, pattern } of STUDENT_REQUESTS) {
      const what = `${method} ${pattern}`;
      expect(studentGateFor(false, method, url).kind, what).toBe("allow");
      expect(studentGateFor(true, method, url).kind, what).toBe("forbidden");
      expect(studentOptionalMenuForPath(url), what).toBe("english-listening");
      expect(studentOptionalMenuAllowed([], url), what).toBe(false);
    }
    // 적지 않은 방법은 닫힌다
    expect(
      studentGateFor(
        false,
        "DELETE",
        `/api/english/learn/listening/practice/runs/${ID}`,
      ).kind,
    ).toBe("forbidden");
  });

  it("학생 — 관문이 연 연습 경로는 라우터 표에 다 있다(남는 줄 없음)", () => {
    const routed = new Set(
      STUDENT_REQUESTS.map(({ method, pattern }) => `${method} ${pattern}`),
    );
    const bases = STUDENT_ROUTE_FILES.map((r) => r.base);
    const opened = STUDENT_CAPABILITIES.flatMap((line) => {
      const [methods, pattern] = line.split(" ") as [string, string];
      return bases.some(
        (base) => pattern === base || pattern.startsWith(`${base}/`),
      )
        ? methods.split("|").map((method) => `${method} ${pattern}`)
        : [];
    });
    expect(opened.length).toBeGreaterThan(0);
    for (const line of opened) expect(routed, line).toContain(line);
  });

  it("학생 — 라우터 표의 줄은 실제로 라우터를 지난다(404 가 아니다) · 표 밖 경로는 404", async () => {
    await expectRouted(PRACTICE_STUDENT_ROUTES, {
      kind: "student",
      session: {
        accountId: ID,
        studentId: ID,
        name: "학생",
        mustChangePassword: false,
      },
    });
  });

  it("교사 라우트 파일을 파일 시스템에서 센다 — 비어 있지 않게 · 라우터 표의 방법은 그 파일이 내보낸다", () => {
    expect(TEACHER_ROUTE_FILES.map((r) => r.file)).toContain(practiceFile());
    expect(TEACHER_ROUTE_FILES.map((r) => r.base)).toContain(
      LISTENING_PRACTICE_TEACHER_BASE,
    );
    expect(TEACHER_REQUESTS.length).toBeGreaterThanOrEqual(
      TEACHER_ROUTE_FILES.length,
    );
    expect(PRACTICE_TEACHER_ROUTES.length).toBeGreaterThan(0);
    for (const { route, method, pattern } of TEACHER_REQUESTS)
      expect(route.methods, `${method} ${pattern} — ${route.file}`).toContain(
        method,
      );
  });

  it("교사 — 라우터가 받는 연습 요청 하나하나를 관문이 영어듣기 메뉴에만 연다 · 학생에게는 닫힘", () => {
    const others = ENGLISH_MENUS.filter((m) => m !== "english-listening");
    expect(others.length).toBeGreaterThan(0);
    for (const { method, url, pattern } of TEACHER_REQUESTS) {
      const what = `${method} ${pattern}`;
      expect(
        englishRouteAllowed(["english-listening"], method, url),
        what,
      ).toBe(true);
      expect(englishRouteAllowed(others, method, url), what).toBe(false);
      // 프록시가 실제로 부르는 입구로도 — 승인된 교사 계정
      expect(
        accountRouteAllowed(teacher(["english-listening"]), method, url),
        what,
      ).toBe(true);
      expect(accountRouteAllowed(teacher(others), method, url), what).toBe(
        false,
      );
      expect(studentGateFor(false, method, url).kind, what).toBe("forbidden");
    }
  });

  it("교사 — 관문이 연 연습 경로는 라우터 표에 다 있다(남는 줄 없음) · 그 뿌리 아래 표 밖 경로는 닫힘", () => {
    const routed = new Set(
      TEACHER_REQUESTS.map(({ method, pattern }) => `${method} ${pattern}`),
    );
    expect(LISTENING_PRACTICE_TEACHER_RULES.length).toBeGreaterThan(0);
    for (const rule of LISTENING_PRACTICE_TEACHER_RULES) {
      const line = `${rule.method} ${LISTENING_PRACTICE_TEACHER_BASE}/${rule.path}`;
      expect(routed, line).toContain(line);
    }
    // 뿌리 아래는 표만 본다 — 표의 줄에 한 조각 더(그것이 표의 다른 줄이 아니면) · 다른 방법 · 모르는 이름은 메뉴가 다 켜져 있어도 닫힘
    const all = [...ENGLISH_MENUS];
    for (const { method, url, pattern } of TEACHER_REQUESTS) {
      if (!routed.has(`${method} ${pattern}/{id}`))
        expect(englishRouteAllowed(all, method, `${url}/x`), `${url}/x`).toBe(
          false,
        );
      // `{id}` 자리가 빈 조각이면 닫힘(`homeworks//plan`)
      if (pattern.includes("{id}"))
        expect(
          englishRouteAllowed(all, method, url.replaceAll(ID, "")),
          `${method} ${url.replaceAll(ID, "")}`,
        ).toBe(false);
      // HEAD 도 — 라우터가 HEAD 를 404 로 돌리므로 관문도 열지 않는다
      for (const other of ["HEAD", "PUT", "PATCH", "DELETE"])
        expect(englishRouteAllowed(all, other, url), `${other} ${url}`).toBe(
          false,
        );
    }
    for (const url of [
      LISTENING_PRACTICE_TEACHER_BASE,
      `${LISTENING_PRACTICE_TEACHER_BASE}/admin`,
    ])
      for (const method of ["GET", "POST"])
        expect(englishRouteAllowed(all, method, url), `${method} ${url}`).toBe(
          false,
        );
  });

  it("교사 — 라우터 표의 줄은 실제로 라우터를 지난다(404 가 아니다) · 표 밖 경로는 404", async () => {
    await expectRouted(PRACTICE_TEACHER_ROUTES, {
      kind: "teacher",
      userId: ID,
    });
  });
});
