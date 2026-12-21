import { existsSync } from "node:fs";
import path from "node:path";

/**
 * 운영 빌드의 차례: 추론 로더 검사·복구 → 타입 검사(tsc) → next build → 산출물 예산.
 *
 * Next 안의 타입 검사는 Turbopack 이 메모리에 떠 있는 동안 돈다. Vercel(2코어 · 8GB)에서
 * 그 둘이 겹쳐 OOM 이 났다(2026-11-28). 그래서 tsc 를 먼저 따로 돌리고, 통과하면
 * `NEXT_BUILD_TYPECHECKED=1` 로 Next 가 같은 검사를 건너뛰게 한다(`next.config.ts`).
 * 시험: `src/__tests__/unit/buildNextPlan.test.ts`.
 */

/**
 * tsc 의 증분 기록 자리(`tsconfig.build.json` 의 `tsBuildInfoFile` 과 같아야 한다).
 *
 * 2026-12-11 — 운영 빌드 5분 중 tsc 가 103초였다. 기록을 저장소 뿌리에 써서 Vercel 빌드 캐시에
 * 안 들어갔고, 매 배포가 처음부터 검사했다. `.next/cache` 는 Vercel 이 다음 빌드에 돌려주고
 * next build 도 지우지 않는다. 기록이 없거나 안 맞으면 tsc 는 전부 다시 검사한다(결과는 같다).
 */
export const TSC_BUILD_INFO = ".next/cache/tsc/tsconfig.build.tsbuildinfo";

// TS 7은 Vercel 배포 검사에만 쓴다. Next와 개발 도구의 TypeScript 5 설치 및
// 증분 기록과 분리하고, 선택 패키지가 없는 빌드에서도 기존 검사를 반드시 실행한다.
// TS7 기본 병렬 checker는 8GB 운영 장비에서 정체됐다.
// 2026-12-21 동일 운영 tsconfig의 새 기록 검사: 기본 32.81초/RSS 8.35GB,
// 단일 스레드 17.97초/RSS 5.59GB. 이전 병렬 검사 기록과도 분리한다.
const NATIVE_BUILD_INFO = ".next/cache/tsc/ts7-single-threaded.tsbuildinfo";
const TYPECHECK_TIMEOUT_MS = 10 * 60 * 1000;

export function planBuild({
  env,
  argv,
  execPath,
  cwd,
  platform = process.platform,
  arch = process.arch,
}) {
  // Next forwards NODE_OPTIONS to its workers; a parent-only flag can be overridden
  // by inherited options. Keep other options and scope the budget to the build.
  const nodeOptions =
    `${env.NODE_OPTIONS ?? ""} --max-old-space-size=8192`.trim();
  const base = { ...env, NODE_OPTIONS: nodeOptions };
  const nativeTsc = path.resolve(
    cwd,
    "node_modules/@typescript/typescript-linux-x64/lib/tsc",
  );
  const native =
    env.VERCEL === "1" &&
    platform === "linux" &&
    arch === "x64" &&
    existsSync(nativeTsc);
  const checkArgs = ["--noEmit", "--project", "tsconfig.build.json"];
  return [
    {
      label: "추론 로더 동기 검사",
      command: execPath,
      args: [
        "--import",
        "tsx",
        path.resolve(cwd, "scripts/qa/sync-reasoning-loaders.ts"),
        "--repair",
      ],
      env: base,
    },
    {
      label: "타입 검사",
      command: native ? nativeTsc : execPath,
      args: native
        ? [
            ...checkArgs,
            "--singleThreaded",
            "--tsBuildInfoFile",
            NATIVE_BUILD_INFO,
          ]
        : [path.resolve(cwd, "node_modules/typescript/bin/tsc"), ...checkArgs],
      env: native ? { ...base, GOMAXPROCS: "2", GOMEMLIMIT: "5GiB" } : base,
      cacheFile: path.resolve(cwd, native ? NATIVE_BUILD_INFO : TSC_BUILD_INFO),
      timeoutMs: TYPECHECK_TIMEOUT_MS,
    },
    {
      label: "next build",
      command: execPath,
      args: [
        path.resolve(cwd, "node_modules/next/dist/bin/next"),
        "build",
        ...argv,
      ],
      env: { ...base, NEXT_BUILD_TYPECHECKED: "1" },
    },
    {
      // 큰 서버 청크 · 서버 소스맵 · 새 큰 청크가 다시 생기면 여기서 운다(P3a).
      label: "산출물 예산",
      command: execPath,
      args: [path.resolve(cwd, "scripts/deploy/check-build-budget.mjs")],
      env: base,
    },
  ];
}
