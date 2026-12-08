// @vitest-environment node
/**
 * 총평지(V3) CSS — 전역 CSS 에 넣지 않고 총평지 뿌리 한 곳 아래로만 건다(리드 2026-12-07).
 * 지키는 것: `@scope` 로 감싸지 않는다(2026-12-09 — @scope 안에서는 뿌리 자신이 안 걸려 디자인이 통째로 빠졌다) · 선택자는 모두 `.v3` 로 시작 · 전역 CSS 에 `.v3` 없음 ·
 * 이 파일을 싣는 곳은 총평 띠 하나 · 테마 · 골격 변수는 코드의 원천과 글자 그대로 같다 ·
 * 총평지가 부르는 서체 변수는 모두 누군가 싣는다 · 색은 캡처기가 읽는 값만(oklch · color-mix 없음).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postcss, { type AtRule, type Rule } from "postcss";
import { describe, expect, it } from "vitest";
import {
  COMMENTARY_LAYOUTS,
  DEFAULT_LAYOUT_ID,
  layoutCssVars,
} from "@/lib/exam-analysis/commentary-layouts";
import {
  COMMENTARY_THEMES,
  DEFAULT_THEME_ID,
  themeCssVars,
} from "@/lib/exam-analysis/commentary-themes";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");
const SHEET = "src/components/exam-analysis/commentary/v3/v3-sheet.css";
const css = read(SHEET);
const ast = postcss.parse(css);

/** 괄호 밖 쉼표로만 나눈다(`:not(a, b)` 를 쪼개지 않는다) */
function splitSelectors(selector: string) {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of selector) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

const scope = ast.nodes.filter((n) => n.type !== "comment");
const rules: Rule[] = [];
ast.walkRules((r) => void rules.push(r));
const declsOf = (selector: string) => {
  const out: Record<string, string> = {};
  for (const r of rules)
    if (r.selector === selector)
      r.walkDecls((d) => void (out[d.prop] = d.value));
  return out;
};

describe("총평지 CSS 는 `.v3` 뿌리 아래에만", () => {
  it("🔴 `@scope` 로 감싸지 않는다 — 그 안의 선택자는 «뿌리의 자손»이라 `.v3 { 변수 }` 가 뿌리에 안 걸린다(2026-12-09 운영)", () => {
    const at: string[] = [];
    ast.walkAtRules((a) => void at.push(a.name));
    expect(at).toEqual([]);
    expect(scope.every((n) => n.type === "rule")).toBe(true);
    expect(rules.length).toBeGreaterThan(700);
    // 뿌리 자신에 거는 변수 규칙이 맨 위 수준에 있다
    expect(rules.some((r) => r.selector === ".v3" && r.parent === ast)).toBe(
      true,
    );
  });

  it("모든 선택자가 `.v3` 로 시작한다 — 뿌리가 없어도 남의 요소에 걸리지 않는다", () => {
    const off = rules
      .flatMap((r) => splitSelectors(r.selector))
      .filter((s) => !/^\.v3(?![\w-])|^\.v3-/.test(s));
    expect(off).toEqual([]);
  });

  it("전역 CSS 에 `.v3` 규칙이 없고, 이 파일은 총평 띠만 싣는다", () => {
    expect(read("src/app/globals.css")).not.toMatch(/\.v3[\s.{:-]/);
    // 수학 총평 띠 · 영어 총평 보고서(mathlab 영어도 `.v3` 테마 변수를 읽는다 — 2026-12-09)
    expect(
      read("src/components/exam-analysis/commentary/CommentarySection.tsx"),
    ).toContain('"./v3/v3-sheet.css"');
    expect(
      read("src/components/english/exam-analysis/EnglishCommentaryView.tsx"),
    ).toContain('"@/components/exam-analysis/commentary/v3/v3-sheet.css"');
    // 영어 총평지(2026-12-09 «수학급으로»)는 수학 총평 띠를 그대로 쓴다 — 같은 CSS · 같은 `.v3` 뿌리
    const englishSection = read(
      "src/components/english/exam-analysis/EnglishCommentarySection.tsx",
    );
    expect(englishSection).toContain(
      '"@/components/exam-analysis/commentary/CommentarySection"',
    );
    expect(englishSection).toContain("<CommentarySection");
    // 다른 곳에서 싣지 않는다 — 앱 뿌리 레이아웃 · 전역 진입점
    expect(read("src/app/layout.tsx")).not.toContain("v3-sheet");
  });

  it("캡처기가 못 읽는 색 함수가 없다(mathlab: 블로그 그림 복사가 깨졌다)", () => {
    const values: string[] = [];
    ast.walkDecls((d) => void values.push(d.value));
    expect(values.length).toBeGreaterThan(1000);
    expect(values.filter((v) => /oklch\(|color-mix\(/.test(v))).toEqual([]);
  });
});

describe("테마 · 골격 변수 — 코드의 원천(commentary-themes · commentary-layouts)과 같다", () => {
  it("테마마다 색 변수", () => {
    for (const theme of COMMENTARY_THEMES) {
      const selector =
        theme.id === DEFAULT_THEME_ID ? ".v3" : `.v3.v3-theme-${theme.id}`;
      expect(declsOf(selector), theme.id).toMatchObject(
        themeCssVars(theme.colors),
      );
    }
  });

  it("골격마다 활자 · 여백 변수", () => {
    for (const layout of COMMENTARY_LAYOUTS) {
      const selector =
        layout.id === DEFAULT_LAYOUT_ID ? ".v3" : `.v3.v3-layout-${layout.id}`;
      expect(declsOf(selector), layout.id).toMatchObject(
        layoutCssVars(layout.tokens),
      );
    }
  });
});

describe("서체 — 총평지가 부르는 변수는 모두 실린다", () => {
  const fontsTs = read("src/app/fonts.ts");
  const sheetFonts = read(
    "src/components/exam-analysis/commentary/v3/sheetFonts.ts",
  );
  const loaded = new Set(
    [
      ...`${fontsTs}\n${sheetFonts}`.matchAll(/variable:\s*"(--font-[\w-]+)"/g),
    ].map((m) => m[1]!),
  );

  it("명조 · 본문은 오늘수학이 싣는 글꼴에 잇는다", () => {
    expect(declsOf(".v3")).toMatchObject({
      "--font-serif-kr": "var(--font-noto-serif-kr)",
      "--font-display": "var(--font-pretendard)",
    });
    expect(loaded.has("--font-noto-serif-kr")).toBe(true);
    expect(loaded.has("--font-pretendard")).toBe(true);
  });

  it("시트 · 골격 토큰이 부르는 `--font-*` 마다 싣는 곳이 있다", () => {
    const mapped = new Set(["--font-serif-kr", "--font-display"]);
    const layouts = read("src/lib/exam-analysis/commentary-layouts.ts");
    const used = new Set(
      [...`${css}\n${layouts}`.matchAll(/var\((--font-[\w-]+)/g)].map(
        (m) => m[1]!,
      ),
    );
    const missing = [...used].filter((v) => !loaded.has(v) && !mapped.has(v));
    expect(missing).toEqual([]);
  });

  it("표시 서체는 미리 받지 않는다(preload: false — 한글 서체는 켜 두면 배포 빌드가 멈춘다)", () => {
    const calls = sheetFonts.match(/^\s*variable: "/gm)?.length ?? 0;
    const off = sheetFonts.match(/^\s*preload: false,$/gm)?.length ?? 0;
    expect(calls).toBe(10);
    expect(off).toBe(calls);
  });
});
