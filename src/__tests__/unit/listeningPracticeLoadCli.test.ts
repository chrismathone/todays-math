// @vitest-environment node
/**
 * 듣기평가 연습 싣기 CLI(검토 S7) — 실제로 띄워 «계획 모드는 쓰지 않는다» · «시험 · CI 에서는 싣지 않는다» · «--apply 에는 --owner» 를 잰다.
 * DB 주소는 닿지 않는 값으로 바꿔 둔다 — 계획 모드는 DB 를 만들지도 않고, 거절은 DB 를 열기 전에 난다. 비공개 Storage 변수는 지운다.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { writeVariantFolder } from "../helpers/listeningPracticeSetFolder";

let root: string;
let folder: string;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), "practice-cli-"));
  folder = writeVariantFolder(root, "low").folder;
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

function run(args: string[], extra: Record<string, string | undefined> = {}) {
  const env: Record<string, string | undefined> = {
    ...process.env,
    DATABASE_URL: "postgresql://nobody:nothing@127.0.0.1:9/none",
    DIRECT_URL: "postgresql://nobody:nothing@127.0.0.1:9/none",
    ENGLISH_LISTENING_NATIONAL_IMPORT: undefined,
    ...extra,
  };
  for (const key of Object.keys(env))
    if (
      env[key] === undefined ||
      key.startsWith("ENGLISH_LISTENING_STORAGE") ||
      key.startsWith("SUPABASE")
    )
      delete env[key];
  const result = spawnSync(
    process.execPath,
    [
      path.resolve("node_modules/tsx/dist/cli.mjs"),
      "--conditions=react-server",
      path.resolve("scripts/listening-practice/load-practice-sets.mts"),
      ...args,
    ],
    { encoding: "utf8", env: env as NodeJS.ProcessEnv, timeout: 60_000 },
  );
  return {
    status: result.status,
    out: `${result.stdout}${result.stderr}`,
  };
}

describe("싣기 CLI", () => {
  it("기본은 계획만 — 쓰지 않고 DB 도 열지 않는다 · 시험 · CI 에서는 --apply 거절 · --owner 없으면 거절", () => {
    const plan = run(["--set", folder]);
    expect(plan.out).toContain("■ 중2/2026-2/low");
    expect(plan.out).toContain("판: DB 를 읽지 않았다(--against-db)");
    expect(plan.out).toContain("계획만 세웠습니다");
    expect(plan.status).toBe(0);

    const underTest = run(["--set", folder, "--apply", "--owner", folder], {
      VITEST: "true",
    });
    expect(underTest.status).not.toBe(0);
    expect(underTest.out).toContain("시험 · CI 에서는 싣지 않습니다.");

    const noOwner = run(["--set", folder, "--apply"], {
      VITEST: undefined,
      CI: undefined,
    });
    expect(noOwner.status).not.toBe(0);
    expect(noOwner.out).toContain("--apply 에는 --owner");
    expect(noOwner.out).not.toContain("■ 중2/2026-2/low");
  }, 120_000);
});
