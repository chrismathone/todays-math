// @vitest-environment node
/**
 * 듣기평가 연습 전용 스위치 `ENGLISH_LISTENING_PRACTICE`(D-166 · 통합 — 리드 2026-12-11).
 *
 * 표 적용이 원장님 승인 대기라, 표보다 코드가 먼저 나가도 아무것도 안 보이게 한다.
 *  - 값이 없으면 **꺼짐**, `on` 이면 켜짐, 그 밖(오타 · 대문자 · 앞뒤 공백 · `true`)은 꺼짐.
 *  - 꺼져 있으면 연습 API 전부(연습 · 신호 · 한마디 · 매체 · 미리 듣기)가 **로그인 · DB 에 닿기 전에** 404 이고,
 *    `error_log` 에 줄을 남기지 않는다(표가 없는 동안 쌓이던 503 줄을 없애려는 스위치다).
 *  - 서비스 전체 스위치 `ENGLISH_LISTENING_ENABLED=false` 는 그대로 위에서 막는다.
 *
 * 라우트는 손 목록이 아니라 `src/app/api/**\/route.ts` 가운데 연습 모듈(`@/lib/english/listening/practice/…`)을
 * 부르는 파일 전부다 — 새 연습 라우트가 스위치를 빠뜨리면 이 시험이 운다.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const recordErrorLog = vi.fn(async () => undefined);
vi.mock("@/lib/errorLog/record", () => ({
  recordErrorLog: (...args: unknown[]) =>
    (recordErrorLog as (...a: unknown[]) => Promise<undefined>)(...args),
}));

// 로그인 · 학생 관문 — 꺼짐에서는 불리면 안 된다(켜짐에서는 «로그인 안 함»으로 401)
const auth = vi.fn(async () => null);
vi.mock("@/lib/auth", () => ({ auth: () => auth() }));
const requireStudent = vi.fn(async () => ({
  student: null,
  response: Response.json(
    { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
    { status: 401 },
  ),
}));
vi.mock("@/lib/learn/studentRequest", () => ({
  requireStudent: () => requireStudent(),
}));

// DB · 저장소로 가는 연습 모듈 — 꺼짐에서는 불러지지도 않아야 한다
const { touched, guard } = vi.hoisted(() => {
  const touched: string[] = [];
  const guard = (name: string) => () => {
    touched.push(name);
    throw new Error(`${name} 에 닿았다`);
  };
  return { touched, guard };
});
vi.mock("@/lib/english/listening/practice/runtime.server", guard("runtime"));
vi.mock("@/lib/english/listening/practice/media.server", guard("media"));
vi.mock("@/lib/english/listening/practice/http", guard("http"));
vi.mock("@/lib/english/listening/practice/mediaHttp", guard("mediaHttp"));

import { settleErrorLogWrites } from "@/lib/errorLog/withErrorLog";
import {
  LISTENING_PRACTICE_ENV,
  listeningPracticeEnabled,
} from "@/lib/listeningPilot";

const API_ROOT = path.join(process.cwd(), "src", "app", "api");
const PRACTICE_MODULE = "@/lib/english/listening/practice/";
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"] as const;

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return routeFiles(full);
    return name === "route.ts" ? [full] : [];
  });
}

/**
 * 듣기평가 연습 라우트 전부(손 목록이 아니다) — 두 조건의 합집합(통합 검토 S2):
 *  ① 연습 모듈(`@/lib/english/listening/practice/…`)을 글자 그대로 부르는 파일
 *  ② 경로에 `listening` 과 `practice` 조각이 둘 다 있는 파일(`src/app/api/**\/listening/**\/practice/**\/route.ts`) —
 *     상대 경로 · 다시 내보내는 모듈로 연습에 닿는 새 라우트도 든다.
 *     `listening` 을 같이 보는 까닭: `api/exam/practice/**` 는 수학 «시험 연습»이라 이 스위치 밖이다.
 */
function practicePath(file: string): boolean {
  const segments = path.relative(API_ROOT, file).split(path.sep);
  const at = segments.indexOf("listening");
  return at >= 0 && segments.indexOf("practice", at + 1) > at;
}
const practiceRoutes = routeFiles(API_ROOT).filter(
  (file) =>
    practicePath(file) || readFileSync(file, "utf8").includes(PRACTICE_MODULE),
);

function urlOf(file: string): string {
  const rel = path
    .relative(API_ROOT, path.dirname(file))
    .split(path.sep)
    .map((segment) => (segment.startsWith("[") ? "x" : segment));
  return `http://localhost/api/${rel.join("/")}`;
}

beforeEach(() => {
  touched.length = 0;
  recordErrorLog.mockClear();
  auth.mockClear();
  requireStudent.mockClear();
  vi.unstubAllEnvs();
});
afterEach(() => vi.unstubAllEnvs());

describe("listeningPracticeEnabled — 값이 없으면 꺼짐 · `on` 만 켜짐", () => {
  it("환경 변수 이름", () => {
    expect(LISTENING_PRACTICE_ENV).toBe("ENGLISH_LISTENING_PRACTICE");
  });
  it.each([
    [undefined, false],
    ["", false],
    ["on", true],
    ["ON", false],
    ["On", false],
    [" on", false],
    ["on ", false],
    ["true", false],
    ["1", false],
    ["yes", false],
    ["off", false],
    ["onn", false],
  ] as const)("%j → %s", (value, expected) => {
    const env: Record<string, string | undefined> = {};
    if (value !== undefined) env.ENGLISH_LISTENING_PRACTICE = value;
    expect(listeningPracticeEnabled(env)).toBe(expected);
  });
  it("인자 없이 부르면 process.env 를 읽는다", () => {
    vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "on");
    expect(listeningPracticeEnabled()).toBe(true);
    vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "of");
    expect(listeningPracticeEnabled()).toBe(false);
  });
});

describe("연습 API 전수 — 꺼져 있으면 로그인 · DB 전에 404 · error_log 없음", () => {
  it("연습 라우트를 센다(모집단이 비어 초록이 되지 않게)", () => {
    const routes = practiceRoutes
      .map((file) => path.relative(API_ROOT, file))
      .sort();
    // 지금 넷 — 교사 연습(신호 읽기 · 한마디 포함) · 교사 미리 듣기 · 학생 연습(신호 받기 포함) · 학생 매체
    expect(routes).toEqual(
      expect.arrayContaining([
        "english/listening/practice/[[...path]]/route.ts",
        "english/listening/practice/preview/[...path]/route.ts",
        "english/learn/listening/practice/[[...path]]/route.ts",
        "english/learn/listening/practice/media/[...path]/route.ts",
      ]),
    );
    expect(routes.length).toBeGreaterThanOrEqual(4);
  });

  for (const file of practiceRoutes) {
    const name = path.relative(API_ROOT, file);
    for (const value of [undefined, "", "On", "true", "yes"] as const) {
      it(`${name} — ${JSON.stringify(value)} 이면 내보낸 방법 전부 404`, async () => {
        if (value !== undefined)
          vi.stubEnv("ENGLISH_LISTENING_PRACTICE", value);
        else vi.stubEnv("ENGLISH_LISTENING_PRACTICE", undefined as never);
        const mod = (await import(/* @vite-ignore */ file)) as Record<
          string,
          unknown
        >;
        const methods = METHODS.filter((m) => typeof mod[m] === "function");
        expect(methods.length, name).toBeGreaterThan(0);
        for (const method of methods) {
          const handler = mod[method] as (
            request: Request,
            context: { params: Promise<{ path?: string[] }> },
          ) => Promise<Response>;
          const response = await handler(
            new Request(`${urlOf(file)}/homeworks`, { method }),
            { params: Promise.resolve({ path: ["homeworks"] }) },
          );
          expect(response.status, `${method} ${name}`).toBe(404);
          expect(response.headers.get("x-error-log-id")).toBeNull();
        }
        await settleErrorLogWrites();
        expect(recordErrorLog).not.toHaveBeenCalled();
        expect(auth).not.toHaveBeenCalled();
        expect(requireStudent).not.toHaveBeenCalled();
        expect(touched).toEqual([]);
      });
    }

    it(`${name} — on 이면 스위치를 지나 로그인 관문에 닿는다`, async () => {
      vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "on");
      const mod = (await import(/* @vite-ignore */ file)) as Record<
        string,
        unknown
      >;
      const method = METHODS.find((m) => typeof mod[m] === "function")!;
      const handler = mod[method] as (
        request: Request,
        context: { params: Promise<{ path?: string[] }> },
      ) => Promise<Response>;
      const response = await handler(
        new Request(`${urlOf(file)}/homeworks`, { method }),
        { params: Promise.resolve({ path: ["homeworks"] }) },
      );
      // 로그인 안 함 → 401(연습 모듈 전에 끝난다) · 그 거절은 여느 때처럼 기록된다
      expect(response.status).toBe(401);
      expect(auth.mock.calls.length + requireStudent.mock.calls.length).toBe(1);
      expect(touched).toEqual([]);
      await settleErrorLogWrites();
      expect(recordErrorLog).toHaveBeenCalledTimes(1);
    });
  }
});
