// @vitest-environment node
/**
 * 듣기평가 연습(D-166)의 경로가 **실제 관문**에 적혀 있는가 — 라우트 시험만으로는 관문의 빠진 줄을 못 본다
 * (교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»). 학생 · 교사 · 메뉴 세 관문을 같이 잰다.
 *
 * 🔴 손 목록이 아니다(검토 3차 F9 · 4차 F12). 모집단을 스스로 뽑는다 — 연습 뿌리 **폴더** 아래의 `route.ts` 를 파일
 * 시스템에서 **전부** 센다(학생 `src/app/api/english/learn/listening/practice/**` · 교사 `src/app/api/english/listening/practice/**`
 * — 연습 라우터를 부르든 안 부르든). 그 파일마다 경로 표(`PRACTICE_STUDENT_ROUTES` · `PRACTICE_TEACHER_ROUTES`)에 받는 줄이
 * 있어야 한다: 라우터 파일은 표의 `run` 줄로 펴고, 다른 파일(세트 저장소의 음원 · 그림 · 신호 읽기 …)은 표의 `file` 줄로 편다.
 * 표의 줄 하나하나를 관문에 묻고(빠진 줄이면 운다), 거꾸로 관문이 그 뿌리 아래에 연 줄(학생 `STUDENT_CAPABILITIES` · 교사
 * `LISTENING_PRACTICE_TEACHER_RULES`)이 표에 다 있는지(남는 줄이면 운다) 본다. 라우터는 표 앞에서 경로를 따로 받지 않는다
 * (검토 4차 S13 — 글로 잠근다).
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
/** `{date}` 자리(학원 날짜) */
const DATE = "2027-01-04";
/** 표의 경로 → 실제 조각(`{id}` 는 uuid · `{date}` 는 날짜 · 끝의 `**` 는 두 조각) */
const fill = (path: string) =>
  path
    .replaceAll("{id}", ID)
    .replaceAll("{date}", DATE)
    .replace(/\*\*$/, "a/b.png");
const APP = path.join(process.cwd(), "src", "app");
const STUDENT_ROOT = "/api/english/learn/listening/practice";
const TEACHER_ROOT = LISTENING_PRACTICE_TEACHER_BASE;
/** 연습 라우터를 싣는 묶음 경로 폴더(뿌리 뒤) — 표의 `run` 줄을 받는 파일 */
const ROUTER_DIR = "[[...path]]";

type Table = readonly {
  method: string;
  path: string;
  file?: string;
  run?: unknown;
}[];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
/**
 * 연습 뿌리 폴더 아래의 `route.ts` 전부 — `dir` 는 뿌리 뒤의 폴더(경로 묶음 `(…)` 은 뺀다), `router` 는 그 사람을 연습 라우터에
 * 싣는 파일인가, `methods` 는 내보낸 방법
 */
function routeFiles(root: string, kind: "student" | "teacher") {
  const folder = path.join(APP, ...root.split("/").filter(Boolean));
  const actor = new RegExp(`kind:\\s*"${kind}"`);
  return walk(folder)
    .filter((file) => /[\\/]route\.ts$/.test(file))
    .map((file) => {
      const text = readFileSync(file, "utf8");
      return {
        file: path.relative(process.cwd(), file),
        dir: path
          .relative(folder, path.dirname(file))
          .split(path.sep)
          .filter((s) => s !== "" && !/^\(.*\)$/.test(s))
          .join("/"),
        router: text.includes("handlePracticeHttp") && actor.test(text),
        methods: [
          ...text.matchAll(
            /export\s+(?:const|async\s+function|function)\s+(GET|HEAD|POST|PUT|PATCH|DELETE)\b/g,
          ),
        ].map((m) => m[1]!),
      };
    });
}
type RouteFile = ReturnType<typeof routeFiles>[number];
/** 묶음 경로가 아닌 파일의 경로(`[x]` → `{id}`) — 묶음 경로 파일은 null(표가 편다) */
const fixedPath = (dir: string) =>
  /(^|\/)\[\[?\.\.\./.test(dir) ? null : dir.replace(/\[[^\]]+\]/g, "{id}");
const ownerDir = (row: Table[number]) => row.file ?? ROUTER_DIR;

/** 모집단(파일) ↔ 표 — 파일마다 표에 받는 줄이 있고, 표의 줄은 있는 파일을 가리키고, 그 파일이 그 방법을 내보낸다 */
function fileProblems(files: RouteFile[], table: Table): string[] {
  const problems: string[] = [];
  const byDir = new Map(files.map((f) => [f.dir, f]));
  for (const f of files) {
    const mine = table.filter((r) => ownerDir(r) === f.dir);
    if (!mine.length)
      problems.push(`${f.file} — 경로 표에 이 파일이 받는 줄이 없다`);
    if (f.dir === ROUTER_DIR && !f.router)
      problems.push(`${f.file} — 연습 라우터에 그 사람을 싣지 않는다`);
    for (const r of mine)
      if (!f.methods.includes(r.method))
        problems.push(
          `${r.method} ${r.path} — ${f.file} 가 ${r.method} 를 내보내지 않는다`,
        );
    const fixed = fixedPath(f.dir);
    if (fixed === null) {
      // 묶음 경로 파일도 내보낸 방법마다 표에 그 파일의 줄이 하나는 있다(5차 검토 S17)
      for (const method of f.methods)
        if (!mine.some((r) => r.method === method))
          problems.push(
            `${method} — ${f.file} 가 내보내는데 표에 그 방법의 줄이 없다`,
          );
      // 라우터가 아닌 묶음 경로 파일(`file` 줄 — 미리 듣기 · 매체)은 표가 펴는 경로마다 내보낸 방법 전부(경로 × 방법 —
      // 6차 검토 S20). 표 · 관문 둘 다 한 경로의 HEAD 만 잊어도 운영에서 그 경로의 HEAD 는 관문 403 인 죽은 길이다.
      // 라우터는 경로마다 받는 방법이 달라(표가 정한다) 빼고, 경로마다 방법이 다른 `file` 묶음이 생기면 파일을 가른다(§10.7)
      if (f.dir !== ROUTER_DIR)
        for (const p of new Set(mine.map((r) => r.path)))
          for (const method of f.methods)
            if (
              mine.some((r) => r.method === method) &&
              !mine.some((r) => r.method === method && r.path === p)
            )
              problems.push(
                `${method} ${p} — ${f.file} 가 ${method} 를 내보내는데 표에 그 경로의 줄이 없다`,
              );
      continue;
    }
    for (const method of f.methods)
      if (!mine.some((r) => r.method === method && r.path === fixed))
        problems.push(`${method} ${fixed} — ${f.file} 가 받는데 표에 없다`);
    for (const r of mine)
      if (r.path !== fixed)
        problems.push(
          `${r.method} ${r.path} — ${f.file} 의 경로(${fixed})가 아니다`,
        );
  }
  for (const r of table) {
    if ((r.run === undefined) === (r.file === undefined))
      problems.push(`${r.method} ${r.path} — run 과 file 가운데 하나만`);
    if (!byDir.has(ownerDir(r)))
      problems.push(`${r.method} ${r.path} — 받는 파일 ${ownerDir(r)} 가 없다`);
  }
  return problems;
}
/** 표의 줄 → 요청(`fill`) */
const requestsOf = (root: string, table: Table) =>
  table.map((r) => ({
    method: r.method,
    pattern: `${root}/${r.path}`,
    url: `${root}/${fill(r.path)}`,
  }));

const STUDENT_FILES = routeFiles(STUDENT_ROOT, "student");
const TEACHER_FILES = routeFiles(TEACHER_ROOT, "teacher");
const STUDENT_REQUESTS = requestsOf(STUDENT_ROOT, PRACTICE_STUDENT_ROUTES);
const TEACHER_REQUESTS = requestsOf(TEACHER_ROOT, PRACTICE_TEACHER_ROUTES);

/** 표의 줄을 라우터에 실제로 보낸다(서비스는 무엇이든 받는 대역) — 라우터 줄은 404 가 아니고 한 조각 더 붙이면 404, 다른 파일의 줄은 404 */
async function expectRouted(
  table: Table,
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
        ...(method === "POST" || method === "PUT" ? { body: "{}" } : {}),
      }),
      segments,
      actor,
      deps,
    );
  for (const r of table) {
    const segments = fill(r.path).split("/");
    const status = (await send(r.method, segments)).status;
    if (r.run === undefined) {
      expect(status, `${r.path} — 다른 파일이 받는 줄`).toBe(404);
      continue;
    }
    expect(status, r.path).not.toBe(404);
    expect(
      (await send(r.method, [...segments, "x"])).status,
      `${r.path}/x`,
    ).toBe(404);
    // `{date}` 자리는 학원 날짜만 — 없는 날 · 날짜 아닌 조각은 404
    if (r.path.includes("{date}"))
      for (const bad of ["2027-02-30", "x"])
        expect(
          (
            await send(
              r.method,
              fill(r.path.replaceAll("{date}", bad)).split("/"),
            )
          ).status,
          `${r.path} — ${bad}`,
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
  it("학생 — 연습 뿌리 폴더의 route.ts 를 전부 센다 · 파일마다 표에 받는 줄이 있고 표의 줄은 있는 파일 · 내보낸 방법을 가리킨다", () => {
    expect(STUDENT_FILES.map((r) => r.dir)).toContain(ROUTER_DIR);
    expect(PRACTICE_STUDENT_ROUTES.length).toBeGreaterThan(0);
    expect(fileProblems(STUDENT_FILES, PRACTICE_STUDENT_ROUTES)).toEqual([]);
  });

  it("학생 — 표의 줄 하나하나를 관문이 연다(첫 비밀번호를 바꾼 학생) · 영어듣기 메뉴를 따른다", () => {
    for (const { method, url, pattern } of STUDENT_REQUESTS) {
      const what = `${method} ${pattern}`;
      expect(studentGateFor(false, method, url).kind, what).toBe("allow");
      expect(studentGateFor(true, method, url).kind, what).toBe("forbidden");
      expect(studentOptionalMenuForPath(url), what).toBe("english-listening");
      expect(studentOptionalMenuAllowed([], url), what).toBe(false);
    }
    // 음원 · 그림은 읽기만
    for (const path of [
      `/api/english/learn/listening/practice/media/sets/${ID}/audio/${ID}`,
      `/api/english/learn/listening/practice/media/exams/${ID}/items/0/audio`,
    ])
      expect(studentGateFor(false, "POST", path).kind, path).toBe("forbidden");
    // 적지 않은 방법은 닫힌다
    expect(
      studentGateFor(false, "DELETE", `${STUDENT_ROOT}/runs/${ID}`).kind,
    ).toBe("forbidden");
  });

  it("학생 — 관문이 연습 뿌리 아래에 연 줄은 표에 다 있다(남는 줄 없음)", () => {
    const tabled = new Set(
      STUDENT_REQUESTS.map(({ method, pattern }) => `${method} ${pattern}`),
    );
    const opened = STUDENT_CAPABILITIES.flatMap((line) => {
      const [methods, pattern] = line.split(" ") as [string, string];
      return pattern === STUDENT_ROOT || pattern.startsWith(`${STUDENT_ROOT}/`)
        ? methods.split("|").map((method) => `${method} ${pattern}`)
        : [];
    });
    expect(opened.length).toBeGreaterThan(0);
    for (const line of opened) expect(tabled, line).toContain(line);
  });

  it("학생 — 표의 라우터 줄은 실제로 라우터를 지난다(404 가 아니다) · 표 밖 경로는 404", async () => {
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

  it("교사 — 연습 뿌리 폴더의 route.ts 를 전부 센다 · 파일마다 표에 받는 줄이 있고 표의 줄은 있는 파일 · 내보낸 방법을 가리킨다", () => {
    expect(TEACHER_FILES.map((r) => r.dir)).toContain(ROUTER_DIR);
    expect(PRACTICE_TEACHER_ROUTES.length).toBeGreaterThan(0);
    expect(fileProblems(TEACHER_FILES, PRACTICE_TEACHER_ROUTES)).toEqual([]);
  });

  it("교사 — 표의 줄 하나하나를 관문이 영어듣기 메뉴에만 연다 · 학생에게는 닫힘", () => {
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
    for (const [method, path] of [
      ["DELETE", `/api/english/listening/practice/homeworks/${ID}`],
      ["POST", `/api/english/listening/practice/homeworks/${ID}/check`],
      ["GET", "/api/english/listening/practice/admin"],
      // 미리 듣기는 읽기만 · 적지 않은 꼴은 닫힘
      ["POST", `/api/english/listening/practice/preview/sets/${ID}`],
      [
        "DELETE",
        `/api/english/listening/practice/preview/sets/${ID}/audio/${ID}`,
      ],
      ["GET", "/api/english/listening/practice/preview"],
      ["GET", `/api/english/listening/practice/preview/sets/${ID}/script`],
      [
        "GET",
        `/api/english/listening/practice/preview/sets/${ID}/audio/${ID}/x`,
      ],
    ])
      expect(
        englishRouteAllowed(["english-listening"], method, path),
        path,
      ).toBe(false);
  });

  it("교사 — 관문이 연 연습 경로는 표에 다 있다(남는 줄 없음) · 그 뿌리 아래 표 밖 경로는 닫힘", () => {
    const tabled = new Set(
      TEACHER_REQUESTS.map(({ method, pattern }) => `${method} ${pattern}`),
    );
    expect(LISTENING_PRACTICE_TEACHER_RULES.length).toBeGreaterThan(0);
    for (const rule of LISTENING_PRACTICE_TEACHER_RULES) {
      const line = `${rule.method} ${TEACHER_ROOT}/${rule.path}`;
      expect(tabled, line).toContain(line);
    }
    // 뿌리 아래는 표만 본다 — 표의 줄에 한 조각 더(그것이 표의 다른 줄이 아니면) · 빈 `{id}` · 다른 방법 · 모르는 이름은 닫힘
    const all = [...ENGLISH_MENUS];
    for (const { method, url, pattern } of TEACHER_REQUESTS) {
      if (!pattern.endsWith("/**") && !tabled.has(`${method} ${pattern}/{id}`))
        expect(englishRouteAllowed(all, method, `${url}/x`), `${url}/x`).toBe(
          false,
        );
      if (pattern.includes("{id}"))
        expect(
          englishRouteAllowed(all, method, url.replaceAll(ID, "")),
          `${method} ${url.replaceAll(ID, "")}`,
        ).toBe(false);
      if (pattern.includes("{date}"))
        expect(
          englishRouteAllowed(all, method, url.replaceAll(DATE, "")),
          `${method} ${url.replaceAll(DATE, "")}`,
        ).toBe(false);
      for (const other of ["HEAD", "PUT", "PATCH", "DELETE"])
        if (!tabled.has(`${other} ${pattern}`))
          expect(englishRouteAllowed(all, other, url), `${other} ${url}`).toBe(
            false,
          );
    }
    for (const url of [TEACHER_ROOT, `${TEACHER_ROOT}/admin`])
      for (const method of ["GET", "POST"])
        expect(englishRouteAllowed(all, method, url), `${method} ${url}`).toBe(
          false,
        );
  });

  it("교사 — 표의 라우터 줄은 실제로 라우터를 지난다(404 가 아니다) · 표 밖 경로는 404", async () => {
    await expectRouted(PRACTICE_TEACHER_ROUTES, {
      kind: "teacher",
      userId: ID,
    });
  });

  it("라우터는 경로를 표 나누기(dispatch)에만 넘긴다 — 표 앞에서 따로 받는 경로가 없다(검토 4차 S13)", () => {
    const source = readFileSync(
      "src/lib/english/listening/practice/http.ts",
      "utf8",
    );
    const start = source.indexOf("export async function handlePracticeHttp(");
    expect(start).toBeGreaterThan(-1);
    // 머리(서명)부터 오류 갈래(catch) 앞까지 — 오류 갈래는 응답을 짓지 않는다
    const head = source.indexOf("): Promise<Response> {", start);
    const end = source.indexOf("} catch (error) {", head);
    expect(end).toBeGreaterThan(head);
    const body = source.slice(head, end);
    // `path` 는 dispatch 의 셋째 인자로만
    const uses = [...body.matchAll(/\bpath\b/g)].map((m) =>
      body.slice(Math.max(0, m.index! - 80), m.index!),
    );
    expect(uses.length).toBeGreaterThan(0);
    for (const before of uses)
      expect(before).toMatch(
        /dispatch\(\s*PRACTICE_(STUDENT|TEACHER)_ROUTES,\s*method,\s*$/,
      );
    // 경로를 다른 길로 읽거나, 서비스를 표 밖에서 부르거나, 표 밖에서 성공 응답을 짓지 않는다
    expect(body).not.toMatch(/pathname|\bservice\.|\bok\(/);
  });
});
