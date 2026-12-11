/**
 * 그림을 정적 import 하는 코드가 있으면, 그림 모듈의 형은 «저장소에 든» 파일에서 실린다.
 *
 * 2026-12-11 — 수학 오락실 안내 그림(`ArcadeGuide.tsx`)의 `.webp` import 가 로컬 타입 검사는 초록인데
 * Vercel 에서만 TS2307 로 죽어 main 배포가 실패했다. 운영 빌드는 tsc 를 next build «앞에» 따로 돌리고
 * (`scripts/deploy/build-next-plan.mjs`), 그 차례에는 Next 가 만드는 `next-env.d.ts`(.gitignore)가 아직 없다.
 * 그래서 형은 `src/static-images.d.ts` 가 직접 싣는다 — 이 시험은 그 파일이 살아 있고 유효한지 본다.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "src");
const DECL = path.join(SRC, "static-images.d.ts");
const DIRECTIVE = '/// <reference types="next/image-types/global" />';
const IMAGE_IMPORT =
  /^\s*import\s+[\w{}\s,]+\s+from\s+["'][^"']+\.(?:webp|png|jpe?g|gif|avif|ico|bmp|svg)["']/m;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === "__tests__" ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe("정적 그림 import 의 형 — next-env.d.ts 없이 도는 운영 tsc", () => {
  const importers = sourceFiles(SRC).filter((file) =>
    IMAGE_IMPORT.test(readFileSync(file, "utf8")),
  );

  it("그림을 정적 import 하는 코드가 있으면 src/static-images.d.ts 가 그림 형을 싣는다", () => {
    if (importers.length === 0) return;
    const lines = readFileSync(DECL, "utf8").split("\n");
    const at = lines.findIndex((line) => line.trim() === DIRECTIVE);
    expect(
      at,
      "src/static-images.d.ts 에 그림 형 참조가 없다",
    ).toBeGreaterThanOrEqual(0);
    // 세 빗금 지시는 파일 맨 앞(주석 뒤)에서만 듣는다 — 앞에 문장이 오면 소리 없이 무시된다.
    const before = lines.slice(0, at).filter((line) => line.trim() !== "");
    expect(before.every((line) => line.trim().startsWith("//"))).toBe(true);
  });

  it("next-env.d.ts 는 저장소 밖이다 — 그래서 위 파일이 따로 있어야 한다", () => {
    const ignored = readFileSync(path.join(ROOT, ".gitignore"), "utf8")
      .split("\n")
      .map((line) => line.trim());
    expect(ignored).toContain("next-env.d.ts");
  });
});
