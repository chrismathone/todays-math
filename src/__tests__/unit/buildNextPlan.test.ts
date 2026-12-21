// @vitest-environment node
/**
 * 운영 빌드의 메모리 순서 (2026-11-28 — Vercel 2코어 · 8GB 에서 OOM 6회).
 *
 * 캐시 없는 배포에서 컴파일은 114s 에 통과했고, 그 뒤 Next 의 타입 검사(tsc ≈ 5GB)가
 * Turbopack 이 메모리에 그대로 떠 있는 동안 돌면서 «filesystem cache» 쓰기와 겹쳐 죽었다.
 * 그래서 타입 검사는 Next 밖에서 **먼저, 따로** 돌리고, 그것이 통과한 빌드에서만
 * Next 가 같은 검사를 건너뛴다. 타입 오류가 운영 빌드를 막는 것은 그대로다.
 */
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  TSC_BUILD_INFO,
  planBuild,
} from "../../../scripts/deploy/build-next-plan.mjs";
import nextConfig from "../../../next.config";
import { reasoningLoaderFixture } from "../helpers/reasoningLoaderFixture";

const ROOT = path.resolve(__dirname, "../../..");
const readJson = (file: string) =>
  JSON.parse(readFileSync(path.join(ROOT, file), "utf8"));

type Step = {
  args: string[];
  env: Record<string, string | undefined>;
  label: string;
  cacheFile?: string;
  timeoutMs?: number;
};

describe("production build plan", () => {
  const steps: Step[] = planBuild({
    env: { NODE_OPTIONS: "--foo" },
    argv: ["--debug"],
    execPath: "/usr/bin/node",
    cwd: "/repo",
  });

  it("type-checks the shipped code before next build, in its own process", () => {
    expect(steps).toHaveLength(4);
    expect(steps[0]!.args).toEqual([
      "--import",
      "tsx",
      "/repo/scripts/qa/sync-reasoning-loaders.ts",
      "--repair",
    ]);
    expect(steps[1]!.args.join(" ")).toContain("typescript/bin/tsc");
    expect(steps[1]!.args).toEqual(
      expect.arrayContaining(["--noEmit", "--project", "tsconfig.build.json"]),
    );
    expect(steps[2]!.args.join(" ")).toContain(
      "next/dist/bin/next build --debug",
    );
  });

  it("bounds only the isolated type check so a stalled checker fails the build", () => {
    expect(steps.map((step) => step.timeoutMs)).toEqual([
      undefined,
      600_000,
      undefined,
      undefined,
    ]);
  });

  it("checks the artifact budget after next build", () => {
    expect(steps[3]!.args.join(" ")).toContain(
      "scripts/deploy/check-build-budget.mjs",
    );
  });

  it("tells next build to skip its own check only after tsc passed", () => {
    expect(steps[0]!.env.NEXT_BUILD_TYPECHECKED).toBeUndefined();
    expect(steps[1]!.env.NEXT_BUILD_TYPECHECKED).toBeUndefined();
    expect(steps[2]!.env.NEXT_BUILD_TYPECHECKED).toBe("1");
    for (const step of steps)
      expect(step.env.NODE_OPTIONS).toBe("--foo --max-old-space-size=8192");
  });

  it("keeps Next's type check when next build runs on its own", () => {
    // 이 시험 프로세스에는 신호가 없다 — 설정은 검사를 켠 채다.
    expect(process.env.NEXT_BUILD_TYPECHECKED).toBeUndefined();
    expect(nextConfig.typescript?.ignoreBuildErrors).toBe(false);
    expect(nextConfig.typescript?.tsconfigPath).toBe("tsconfig.build.json");
  });

  it("keeps tsc's incremental record where the next deploy gets it back", () => {
    // 2026-12-11 — 운영 빌드 5분 중 tsc 가 103초였다. 증분 기록을 저장소 뿌리에 써서 Vercel
    // 빌드 캐시에 안 들어갔고, 매 배포가 처음부터 검사했다. Vercel 은 `.next/cache` 를 다음 빌드에
    // 돌려주고(11-28 OOM 때 2.3GB 캐시가 거기서 되살아났다), next build 는 `.next` 를 비울 때
    // `cache` 를 남긴다(`recursiveDelete(distDir, /^(cache|dev|lock|trace)/)`).
    expect(TSC_BUILD_INFO.startsWith(".next/cache/")).toBe(true);
    const build = readJson("tsconfig.build.json");
    expect(path.normalize(build.compilerOptions.tsBuildInfoFile)).toBe(
      path.normalize(TSC_BUILD_INFO),
    );
    // 기록을 남기는 스위치는 부모 설정에 있다 — 꺼지면 위 자리는 빈 채로 남는다.
    expect(readJson("tsconfig.json").compilerOptions.incremental).toBe(true);
    expect(steps[1]!.label).toBe("타입 검사");
    expect(steps[1]!.cacheFile).toBe(path.resolve("/repo", TSC_BUILD_INFO));
  });

  it("does not restore or write the Turbopack build cache", () => {
    // 받아 온 2.3GB 캐시로 시작한 빌드는 컴파일에서 12 ~ 20분을 끌다 죽었다.
    expect(nextConfig.experimental?.turbopackFileSystemCacheForBuild).toBe(
      false,
    );
    expect(nextConfig.experimental?.turbopackSourceMaps).toBe(false);
  });
});

describe("production reasoning loader gate", () => {
  function runFirstStep(cwd: string) {
    const [gate] = planBuild({
      cwd,
      argv: [],
      env: process.env,
      execPath: process.execPath,
    });
    return spawnSync(gate.command, gate.args, {
      cwd,
      env: gate.env,
      encoding: "utf8",
    });
  }

  it("regenerates a missing registered export and removes an empty bin before continuing", () => {
    const fixture = reasoningLoaderFixture();
    try {
      writeFileSync(
        fixture.source("added.ts"),
        'export const g3AddedFamilies = [{ grade: "초3" }];\n',
      );
      appendFileSync(
        fixture.source("elementary34.ts"),
        'export { g3AddedFamilies } from "./added";\n',
      );
      writeFileSync(fixture.source("bins.generated/g3_99.ts"), "");
      const result = runFirstStep(fixture.cwd);
      expect(result.status).toBe(0);
      expect(result.stderr).toMatch(
        /추론 로더를 복구했습니다.*g3AddedFamilies.*커밋/,
      );
      expect(fixture.binSnapshot().map(([name]) => name)).not.toContain(
        "g3_99.ts",
      );
      expect(fixture.run().status).toBe(0);
    } finally {
      fixture.dispose();
    }
  }, 20_000);

  it("stops the build on inline authoring without rewriting the generated bins", () => {
    const fixture = reasoningLoaderFixture();
    try {
      const before = fixture.binSnapshot();
      appendFileSync(
        fixture.source("elementary34.ts"),
        "export const inlineFamilies = [];\n",
      );
      const result = runFirstStep(fixture.cwd);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("등록 모듈은 re-export만 하세요");
      expect(result.stderr).not.toContain("복구했습니다");
      expect(fixture.binSnapshot()).toEqual(before);
    } finally {
      fixture.dispose();
    }
  }, 20_000);
});

describe("native Vercel type check", () => {
  const execPath = "/usr/bin/node";
  let cwd: string;
  let nativeTsc: string;

  beforeEach(() => {
    cwd = mkdtempSync(path.join(tmpdir(), "build-next-plan-"));
    nativeTsc = path.join(
      cwd,
      "node_modules/@typescript/typescript-linux-x64/lib/tsc",
    );
    mkdirSync(path.dirname(nativeTsc), { recursive: true });
    writeFileSync(nativeTsc, "#!/bin/sh\nexit 0\n", { mode: 0o755 });
  });

  afterEach(() => rmSync(cwd, { recursive: true, force: true }));

  function planFor(
    vercel: string | undefined,
    platform: NodeJS.Platform = "linux",
    arch: NodeJS.Architecture = "x64",
  ) {
    const options = {
      cwd,
      execPath,
      env: { VERCEL: vercel, NODE_OPTIONS: "--foo" },
      argv: ["--debug"],
      platform,
      arch,
    };
    return planBuild(options);
  }

  it("runs the installed Linux x64 compiler with its own cache and Go limits", () => {
    const [sync, typeCheck, ...remaining] = planFor("1");
    const [fallbackSync, , ...fallbackRemaining] = planFor(
      "1",
      "linux",
      "arm64",
    );

    expect(typeCheck!.command).toBe(nativeTsc);
    expect(typeCheck!.args).toContain("--noEmit");
    expect(typeCheck!.args).toContain("--singleThreaded");
    expect(typeCheck!.timeoutMs).toBe(600_000);
    expect(typeCheck!.args.join(" ")).toContain(
      "--project tsconfig.build.json",
    );
    const cacheFlag = typeCheck!.args.indexOf("--tsBuildInfoFile");
    expect(cacheFlag).toBeGreaterThanOrEqual(0);
    const cacheFile = path.resolve(cwd, typeCheck!.args[cacheFlag + 1]!);
    expect(path.dirname(cacheFile)).toBe(path.join(cwd, ".next/cache/tsc"));
    expect(cacheFile).toBe(typeCheck!.cacheFile);
    expect(cacheFile).not.toBe(path.resolve(cwd, TSC_BUILD_INFO));
    expect(path.basename(cacheFile)).toBe("ts7-single-threaded.tsbuildinfo");
    expect(typeCheck!.env).toMatchObject({
      GOMEMLIMIT: "5GiB",
      GOMAXPROCS: "2",
    });
    expect(typeCheck!.env.NEXT_BUILD_TYPECHECKED).toBeUndefined();

    expect(sync).toEqual(fallbackSync);
    expect(remaining).toEqual(fallbackRemaining);
    for (const step of remaining) {
      expect(step.command).toBe(execPath);
      expect(step.env.GOMEMLIMIT).toBeUndefined();
      expect(step.env.GOMAXPROCS).toBeUndefined();
    }
  });

  it.each([
    ["local Linux x64", undefined, "linux", "x64", true],
    ["a VERCEL value other than 1", "true", "linux", "x64", true],
    ["Vercel on macOS", "1", "darwin", "x64", true],
    ["Vercel on ARM64", "1", "linux", "arm64", true],
    ["Vercel without the binary", "1", "linux", "x64", false],
  ] as const)(
    "keeps Node tsc for %s",
    (_, vercel, platform, arch, installed) => {
      if (!installed) rmSync(nativeTsc);

      const [, typeCheck] = planFor(vercel, platform, arch);
      expect(typeCheck!.command).toBe(execPath);
      expect(typeCheck!.args).toEqual([
        path.join(cwd, "node_modules/typescript/bin/tsc"),
        "--noEmit",
        "--project",
        "tsconfig.build.json",
      ]);
      expect(typeCheck!.cacheFile).toBe(path.resolve(cwd, TSC_BUILD_INFO));
      expect(typeCheck!.env.GOMEMLIMIT).toBeUndefined();
      expect(typeCheck!.env.GOMAXPROCS).toBeUndefined();
    },
  );
});
