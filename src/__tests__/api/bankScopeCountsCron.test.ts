// @vitest-environment node
/**
 * 미리 센 범위 수의 새로 고치기 cron — `GET /api/problems/scope-counts/cron`(2026-12-22).
 * 문지기는 다른 cron 과 같다(CRON_SECRET 없으면 503 · 다르면 401). vercel.json 에 5분마다 등록돼 있어야 한다 —
 * 빠지면 응답 뒤 예약만 남아 오래 아무도 안 부르는 동안 표지가 쌓인다(수는 맞고 느려진다).
 * 저장 · 표지 · 새로 고치기 자체는 bankScopeCountsPglite.test.ts 가 실제 마이그레이션 위에서 본다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("@/lib/bankScopeCounts", () => ({ refreshBankScopeCounts: refresh }));

import { GET } from "@/app/api/problems/scope-counts/cron/route";

const call = (auth?: string) =>
  GET(
    new Request("https://math.example/api/problems/scope-counts/cron", {
      headers: auth ? { authorization: auth } : {},
    }),
  );

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "cron-secret-for-test");
  refresh.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("문지기", () => {
  it("시크릿이 env 에 없으면 503 · 새로 고치지 않는다", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer anything")).status).toBe(503);
    expect(refresh).not.toHaveBeenCalled();
  });
  it("다르면 401 · 새로 고치지 않는다", async () => {
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("새로 고치기", () => {
  it("결과를 계약 그대로 돌려준다 — 거래는 함수 한도 안(280초)", async () => {
    refresh.mockResolvedValue({
      status: "refreshed",
      scopes: [
        { key: "engine", mode: "units", units: 2, unitRows: 2, familyRows: 9 },
      ],
      dirtyRows: 3,
    });
    const res = await call("Bearer cron-secret-for-test");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: {
        status: "refreshed",
        scopes: [
          {
            key: "engine",
            mode: "units",
            units: 2,
            unitRows: 2,
            familyRows: 9,
          },
        ],
        dirtyRows: 3,
      },
    });
    expect(refresh).toHaveBeenCalledWith(undefined, { timeoutMs: 280_000 });
  });
  it.each(["off", "missing", "busy", "clean"])(
    "«%s» 도 200",
    async (status) => {
      refresh.mockResolvedValue({ status });
      const res = await call("Bearer cron-secret-for-test");
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ data: { status } });
    },
  );
});

describe("vercel.json", () => {
  it("5분마다 등록돼 있고 라우트의 한도는 300초", () => {
    const config = JSON.parse(
      readFileSync(path.join(process.cwd(), "vercel.json"), "utf8"),
    ) as { crons?: { path: string; schedule: string }[] };
    expect(config.crons).toContainEqual({
      path: "/api/problems/scope-counts/cron",
      schedule: "*/5 * * * *",
    });
    expect(
      readFileSync(
        path.join(
          process.cwd(),
          "src/app/api/problems/scope-counts/cron/route.ts",
        ),
        "utf8",
      ),
    ).toContain("export const maxDuration = 300;");
  });
});
