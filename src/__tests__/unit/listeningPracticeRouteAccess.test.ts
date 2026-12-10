// @vitest-environment node
/**
 * 듣기평가 연습(D-166)의 경로가 **실제 관문**에 적혀 있는가 — 라우트 시험만으로는 관문의 빠진 줄을 못 본다
 * (교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»). 학생 · 교사 · 메뉴 세 관문을 같이 잰다.
 *
 * 🔴 학생 쪽은 손 목록이 아니다(검토 3차 F9). 모집단을 스스로 뽑는다 — `src/app/**` 의 `route.ts` 가운데 연습 라우터에
 * 학생을 싣는 파일을 **파일 시스템에서 전부** 세고, 묶음 경로(`[[...path]]`)는 라우터가 실제로 나누는 표
 * `PRACTICE_STUDENT_ROUTES` 로 편다. 그 하나하나를 관문 · 메뉴 관문에 묻고(빠진 줄이면 운다), 거꾸로 관문이 연 연습 경로가
 * 라우터 표에 다 있는지(남는 줄이면 운다) 본다. 표에 줄을 더하거나 이름을 바꾸고 관문을 잊으면 여기서 빨개진다.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import {
  handlePracticeHttp,
  PRACTICE_STUDENT_ROUTES,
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
/** 연습 라우터(`handlePracticeHttp`)에 학생을 싣는 라우트 파일 — 그 주소의 뿌리 · 내보낸 방법 · 묶음 경로인가 */
const STUDENT_ROUTE_FILES = walk(APP)
  .filter((file) => /[\\/]route\.ts$/.test(file))
  .map((file) => ({ file, text: readFileSync(file, "utf8") }))
  .filter(
    ({ text }) =>
      text.includes("handlePracticeHttp") && /kind:\s*"student"/.test(text),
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
/** 학생이 부를 수 있는 연습 요청 전부 — 파일마다 라우터 표를 편다(`{id}` 는 uuid 하나로) */
const STUDENT_REQUESTS = STUDENT_ROUTE_FILES.flatMap((route) =>
  route.catchAll
    ? PRACTICE_STUDENT_ROUTES.map((r) => ({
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
const TEACHER = [
  ["GET", "/api/english/listening/practice/homeworks"],
  ["POST", "/api/english/listening/practice/homeworks"],
  ["GET", `/api/english/listening/practice/homeworks/${ID}`],
  ["POST", `/api/english/listening/practice/homeworks/${ID}/cancel`],
  ["GET", `/api/english/listening/practice/homeworks/${ID}/plan`],
  ["GET", `/api/english/listening/practice/homeworks/${ID}/check`],
  ["GET", `/api/english/listening/practice/students/${ID}/report`],
  ["GET", `/api/english/listening/practice/students/${ID}/sets/${ID}/report`],
] as const;

describe("듣기평가 연습의 관문", () => {
  it("학생 라우트 파일을 파일 시스템에서 센다 — 비어 있지 않게 · 라우터 표의 방법은 그 파일이 내보낸다", () => {
    expect(STUDENT_ROUTE_FILES.map((r) => r.file)).toContain(
      path.join(
        "src",
        "app",
        "api",
        "english",
        "learn",
        "listening",
        "practice",
        "[[...path]]",
        "route.ts",
      ),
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
    const service = new Proxy(
      {},
      { get: () => async () => ({ ok: true }) },
    ) as unknown as PracticeService;
    const deps = { service, enabled: () => true, sameOrigin: () => true };
    const student = {
      kind: "student" as const,
      session: {
        accountId: ID,
        studentId: ID,
        name: "학생",
        mustChangePassword: false,
      },
    };
    const send = (method: string, segments: string[]) =>
      handlePracticeHttp(
        new Request(`https://app.test/x/${segments.join("/")}`, {
          method,
          ...(method === "POST" ? { body: "{}" } : {}),
        }),
        segments,
        student,
        deps,
      );
    for (const r of PRACTICE_STUDENT_ROUTES) {
      const segments = r.path.replaceAll("{id}", ID).split("/");
      expect((await send(r.method, segments)).status, r.path).not.toBe(404);
      expect(
        (await send(r.method, [...segments, "x"])).status,
        `${r.path}/x`,
      ).toBe(404);
    }
  });

  it("교사 — 영어듣기 메뉴에만 · 학생에게는 닫힘", () => {
    for (const [method, path] of TEACHER) {
      expect(
        englishRouteAllowed(["english-listening"], method, path),
        path,
      ).toBe(true);
      expect(englishRouteAllowed(["english-bank"], method, path), path).toBe(
        false,
      );
      expect(studentGateFor(false, method, path).kind, path).toBe("forbidden");
    }
    for (const [method, path] of [
      ["DELETE", `/api/english/listening/practice/homeworks/${ID}`],
      ["POST", `/api/english/listening/practice/homeworks/${ID}/check`],
      ["GET", "/api/english/listening/practice/admin"],
    ])
      expect(
        englishRouteAllowed(["english-listening"], method, path),
        path,
      ).toBe(false);
  });
});
