import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import { planBuild } from "./build-next-plan.mjs";

// tsc first, then next build — each in its own process, so the type checker and
// Turbopack are never in memory together (see build-next-plan.mjs).
// 단계마다 걸린 시간과 «지난 검사 기록이 있었나»를 한 줄씩 남긴다 — Vercel 로그에서
// tsc 단계는 다른 출력이 없어 시간을 잴 수 없었다(2026-12-11 빌드 시간 점검).
const sizeOf = (file) => {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
};

for (const step of planBuild({
  env: process.env,
  argv: process.argv.slice(2),
  execPath: process.execPath,
  cwd: process.cwd(),
})) {
  if (step.cacheFile) {
    const bytes = sizeOf(step.cacheFile);
    const checker =
      step.command === process.execPath ? "TypeScript 5" : "TypeScript 7";
    const cache = bytes > 0 ? `있음 (${(bytes / 1e6).toFixed(1)}MB)` : "없음";
    console.log(`[build] ${step.label}: 지난 검사 기록 ${cache} · ${checker}`);
  }
  const startedAt = Date.now();
  const result = spawnSync(step.command, step.args, {
    stdio: "inherit",
    env: step.env,
    timeout: step.timeoutMs,
    killSignal: "SIGKILL",
  });
  if (result.error?.code === "ETIMEDOUT") {
    console.error(
      `[build] ${step.label}: ${step.timeoutMs / 60_000}분 초과 — 검사 메모리와 실행 상태를 확인하세요.`,
    );
    process.exitCode = 1;
    break;
  }
  if (result.error) throw result.error;
  console.log(
    `[build] ${step.label}: ${((Date.now() - startedAt) / 1000).toFixed(1)}s` +
      (result.status === 0 ? "" : ` (실패 ${result.status})`),
  );
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    break;
  }
}
