// @vitest-environment node
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * 목록을 읽기만 하는 API 는 문항 엔진을 물지 않는다.
 * 함수가 처음 켜질 때 그 코드를 전부 읽으므로, 한 줄의 import 가 첫 화면을 몇 초씩 늦춘다
 * (2026-12-26 — «내 시험지» 목록이 저장 스위치 하나 때문에 연산 엔진 전체를 읽어 38초가 걸렸다).
 */
const root = resolve(__dirname, "../../..");
const IMPORT =
  /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/g;
function find(from: string, name: string): string | null {
  const base = name.startsWith("@/")
    ? join(root, "src", name.slice(2))
    : name.startsWith(".")
      ? resolve(dirname(from), name)
      : null;
  if (!base) return null;
  for (const end of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"])
    if (existsSync(base + end) && statSync(base + end).isFile())
      return base + end;
  return null;
}
/** 처음부터 함께 읽는 파일 전부. `import()` 로 늦게 부르는 것은 세지 않는다. */
function closure(entry: string): Map<string, string | null> {
  const seen = new Map<string, string | null>([[entry, null]]);
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop()!;
    if (!/\.tsx?$/.test(file)) continue;
    for (const [, name] of readFileSync(file, "utf8").matchAll(IMPORT)) {
      const next = find(file, name);
      if (next && !seen.has(next)) {
        seen.set(next, file);
        queue.push(next);
      }
    }
  }
  return seen;
}
const ENGINES =
  /src\/lib\/(arithmetic-v2\/(registry|families)|arithmetic\/(registry|families)|examStudy\/(registry|registryCore|index|families\/(high|middle|advanced|multipleChoice)))/;
const LISTS = [
  "library/documents",
  "tests/library",
  "exam-publications",
  "studio/overview",
  "studio/problems",
  "exam-analysis",
  "textbook/books",
  "classes",
  "students",
  "english/exams",
  "english/questions/bank/scopes",
];

describe("목록 API 의 무게", () => {
  it.each(LISTS)("%s 는 문항 엔진을 읽지 않는다", (route) => {
    const entry = join(root, "src/app/api", route, "route.ts");
    expect(existsSync(entry), entry).toBe(true);
    const files = closure(entry);
    const engine = [...files.keys()].find((file) => ENGINES.test(file));
    const chain: string[] = [];
    for (let at: string | null | undefined = engine; at; at = files.get(at))
      chain.unshift(at.slice(root.length + 1));
    expect(chain.join("\n → ")).toBe("");
  });

  it("이 시험은 엔진을 무는 길을 알아본다", () => {
    const files = closure(
      join(root, "src/app/api/arithmetic/v2/catalog/route.ts"),
    );
    expect([...files.keys()].some((file) => ENGINES.test(file))).toBe(true);
  });
});
