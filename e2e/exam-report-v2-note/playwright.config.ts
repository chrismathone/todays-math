import { defineConfig } from "@playwright/test";

/**
 * 성적표 v2 — 원장님 한마디 고정 칸(4줄)의 판정(`src/lib/examReport/v2Note.ts`)을 실제 Chromium 조판과 견준다.
 * DB 없이 `/dev/exam-report-v2` 만 쓴다. 이미 떠 있는 개발 서버(3472)가 있으면 그대로 쓴다.
 *
 *     npx playwright test --config e2e/exam-report-v2-note/playwright.config.ts
 *
 * 잰 표는 `test-results/exam-report-v2-note/fill.json`.
 */
/** 다른 워크트리의 개발 서버가 3472 를 쥐고 있으면 그 서버의 글꼴 · 출입 규칙으로 재게 된다 — 그때는 포트를 바꾼다. */
const port = process.env.EXAM_REPORT_NOTE_PORT ?? "3472";

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 300_000,
  reporter: "list",
  outputDir: "../../test-results/exam-report-v2-note/runs",
  use: { baseURL: `http://localhost:${port}`, headless: true },
  webServer: {
    command: `npx next dev --port ${port}`,
    cwd: "../..",
    url: `http://localhost:${port}/dev/exam-report-v2`,
    reuseExistingServer: true,
    timeout: 240_000,
    // 워크트리에는 .env 가 없다 — 로그인 설정 경고(개발 오버레이)를 막는 시험용 값.
    env: { ...process.env, AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-only" },
  },
});
