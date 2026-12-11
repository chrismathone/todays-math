// @vitest-environment node
/**
 * 🔴 가드 — 라우트 틀의 `unlogged`(기록하지 않을 응답) 선택(통합 검토 `integration-review.md` S1).
 *
 * `unlogged` 는 아무 판정이나 받는다. 한 라우트가 `{ unlogged: () => true }` 를 쓰면 그 라우트의 거절이 모두 조용히
 * 사라진다(원장님 2026-09-22 «모든 곳에 로그를 붙여서 오류 로그 수집»에 어긋남). 그래서
 *  ⑴ `src/app/**\/route.ts` 전부를 훑어 `unlogged` 가 **`isPracticeOffResponse` 하고만** 쓰이는지 센다
 *     (errorLogRouteCoverage 와 같은 꼴 — 글자 훑기 · 음성 대조).
 *  ⑵ 판정 함수가 던지면 처리기의 응답을 잃지 않고 **기록하는 쪽**으로 간다.
 * 새 판정을 들이려면 아래 ALLOWED 에 까닭과 함께 적는다(리뷰에 보이게).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/errorLog/record", () => ({
  recordErrorLog: vi.fn(async () => true),
}));

import { recordErrorLog } from "@/lib/errorLog/record";
import { resetServerLogQuota } from "@/lib/errorLog/serverQuota";
import {
  settleErrorLogWrites,
  withErrorLog,
} from "@/lib/errorLog/withErrorLog";

const APP_ROOT = path.join(process.cwd(), "src", "app");

/** 들인 판정 — 이름 → 까닭 */
const ALLOWED: Record<string, string> = {
  isPracticeOffResponse:
    "듣기평가 연습 스위치가 꺼져 낸 404 하나(`listeningPilot.ts` — 그 응답 객체만 참)",
};

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return routeFiles(full);
    return /^route(\.dev)?\.tsx?$/.test(name) ? [full] : [];
  });
}

/** 소스 하나의 `unlogged` 쓰임 — 들인 이름이 아니면 문제 */
function unloggedProblems(source: string): {
  uses: number;
  problems: string[];
} {
  const problems: string[] = [];
  let uses = 0;
  for (const match of source.matchAll(/\bunlogged\b\s*(:)?\s*([^,}\n]*)/g)) {
    uses += 1;
    const value = match[1] ? match[2]!.trim() : "unlogged"; // 줄임 꼴 `{ unlogged }` 은 무엇을 넘기는지 모른다
    if (!Object.hasOwn(ALLOWED, value))
      problems.push(`unlogged 에 «${value}» — 들인 판정이 아니다`);
  }
  return { uses, problems };
}

describe("⑴ unlogged 는 들인 판정하고만 쓰인다 — 라우트 전수", () => {
  const files = routeFiles(APP_ROOT);

  it("모든 라우트 파일", () => {
    expect(files.length).toBeGreaterThan(100);
    const problems: string[] = [];
    let uses = 0;
    for (const file of files) {
      const found = unloggedProblems(readFileSync(file, "utf8"));
      uses += found.uses;
      for (const problem of found.problems)
        problems.push(`${path.relative(APP_ROOT, file)}: ${problem}`);
    }
    expect(problems).toEqual([]);
    // 모집단이 비어 초록이 되지 않게 — 지금은 듣기평가 연습 라우트 넷
    expect(uses).toBeGreaterThanOrEqual(4);
  });

  it.each([
    ["() => true", "{ unlogged: () => true }"],
    ["다른 이름", "{ unlogged: isQuiet }"],
    ["줄임 꼴", "{ unlogged }"],
    ["줄 바꿈", "{\n  unlogged:\n    (r) => r.status === 404,\n}"],
  ])("가드가 운다 — %s", (_what, snippet) => {
    expect(unloggedProblems(snippet).problems).not.toEqual([]);
  });

  it("들인 판정은 지난다", () => {
    expect(
      unloggedProblems(
        "withErrorLog(r, h, { unlogged: isPracticeOffResponse })",
      ).problems,
    ).toEqual([]);
  });
});

describe("⑵ 판정이 던지면 기록하는 쪽 — 응답을 잃지 않는다", () => {
  beforeEach(() => {
    vi.mocked(recordErrorLog).mockClear();
    resetServerLogQuota();
  });

  it("처리기의 404 를 그대로 돌려주고 한 줄을 남긴다", async () => {
    const original = Response.json(
      { error: { code: "NOT_FOUND", message: "없음" } },
      { status: 404 },
    );
    const GET = withErrorLog<(request: Request) => Promise<Response>>(
      "/api/tests/[id]",
      async () => original,
      {
        unlogged: () => {
          throw new Error("판정 실패");
        },
      },
    );
    const response = await GET(new Request("http://localhost/api/tests/x"));
    expect(response).toBe(original);
    expect(response.status).toBe(404);
    await settleErrorLogWrites();
    expect(recordErrorLog).toHaveBeenCalledTimes(1);
  });
});
