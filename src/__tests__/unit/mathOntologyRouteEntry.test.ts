// @vitest-environment node
/**
 * 온톨로지 라우트는 처리기를 한 진입 모듈(`routeHandlers.server.ts`)로만 부른다.
 *
 * 2026-12-21 — 라우트 25개가 네 진입 모듈(read.server · assist.server · production.server ·
 * stageHandler)로 나뉘어 들어오자, Turbopack 이 질의 엔진(@comunica/query-sparql 등) 4.6MB 청크를
 * 진입마다 이름만 달리해 같은 내용으로 네 벌 냈다(서버 JS 13.85MB 중복). 하나로 모으자 한 벌이 됐다.
 * 빌드 끝의 가드는 `scripts/deploy/build-budget.mjs` 의 `largeChunkCopies` — 이 시험은 그보다 먼저 운다.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { expect, it } from "vitest";

const ENTRY = "@/lib/math-ontology/routeHandlers.server";

const appFiles = readdirSync("src/app", {
  recursive: true,
  withFileTypes: true,
})
  .filter((item) => item.isFile() && /\.(ts|tsx)$/.test(item.name))
  .map((item) => join(item.parentPath, item.name));

const ontologyImports = (file: string) =>
  [...readFileSync(file, "utf8").matchAll(/from\s+["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((source) => source.startsWith("@/lib/math-ontology/"));

it("every ontology route reaches its handler through the one shared entry module", () => {
  const routes = appFiles.filter(
    (file) =>
      file.endsWith(`${sep}route.ts`) &&
      file.split(sep).includes("math-ontology"),
  );
  expect(routes.length).toBeGreaterThanOrEqual(25);
  for (const route of routes)
    expect(ontologyImports(route), route).toEqual([ENTRY]);
  // 라우트 밖(화면 · 다른 라우트)에서 온톨로지 서버 모듈을 따로 부르면 또 한 벌이 생긴다.
  for (const file of appFiles.filter((file) => !routes.includes(file)))
    expect(ontologyImports(file), file).toEqual([]);
});
