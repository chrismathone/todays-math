import { defineConfig } from "@playwright/test";

/**
 * 성적표 v2 — 원장님 한마디 고정 칸(4줄)의 판정(`src/lib/examReport/v2Note.ts`)을 실제 Chromium 조판과 견준다.
 * DB 없이 `/dev/exam-report-v2` 만 쓴다. 이미 떠 있는 개발 서버(3472)가 있으면 그대로 쓴다.
 *
 *     npx playwright test --config e2e/exam-report-v2-note/playwright.config.ts
 *
 * 잰 표는 `test-results/exam-report-v2-note/fill.json`.
 */
export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 300_000,
  reporter: "list",
  outputDir: "../../test-results/exam-report-v2-note/runs",
  use: { baseURL: "http://localhost:3472", headless: true },
  webServer: {
    command: "npx next dev --port 3472",
    cwd: "../..",
    url: "http://localhost:3472/dev/exam-report-v2",
    reuseExistingServer: true,
    timeout: 240_000,
    // 워크트리에는 .env 가 없다 — 로그인 설정 경고(개발 오버레이)를 막는 시험용 값.
    env: { ...process.env, AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-only" },
  },
});
