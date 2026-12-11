import path from "node:path";

/**
 * 운영 빌드의 차례: 타입 검사(tsc) → next build → 산출물 예산(`check-build-budget.mjs`).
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

export function planBuild({ env, argv, execPath, cwd }) {
  // Next forwards NODE_OPTIONS to its workers; a parent-only flag can be overridden
  // by inherited options. Keep other options and scope the budget to the build.
  const nodeOptions =
    `${env.NODE_OPTIONS ?? ""} --max-old-space-size=8192`.trim();
  const base = { ...env, NODE_OPTIONS: nodeOptions };
  return [
    {
      label: "타입 검사",
      args: [
        path.resolve(cwd, "node_modules/typescript/bin/tsc"),
        "--noEmit",
        "--project",
        "tsconfig.build.json",
      ],
      env: base,
      cacheFile: path.resolve(cwd, TSC_BUILD_INFO),
    },
    {
      label: "next build",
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
      args: [path.resolve(cwd, "scripts/deploy/check-build-budget.mjs")],
      env: base,
    },
  ].map((step) => ({ ...step, command: execPath }));
}
