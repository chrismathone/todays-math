/**
 * 작업실 공용 CSS 는 강조색을 글자 그대로 적지 않는다 — 색 변수(`--learn-*`)로 쓴다.
 *
 * 원장님 2026-12-08: «오늘 영어에서 마우스 올리면 수학 걸 같이 써서 그런지 문제 추출 등에서 버튼이
 * 잠깐 파란색으로 보이네». 영어는 `.workspace[data-product="english"]`(Workroom.module.css)에서
 * `--learn-*` 를 장미색으로 바꾸는데, 문제 추출 · 양식 · 작업실 CSS 가 수학 파랑(#3159df · #edf2ff …)을
 * 글자로 적어 두어 영어 화면에서도 파랗게 칠했다. 변수의 대체값(`var(--learn-accent, #3159df)`)은 괜찮다.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../../components");
/** 수학 · 영어가 같이 쓰는 작업실 CSS(영어 «문제 추출» ①~④ · 작업실 틀) */
const SHARED_CSS = [
  "unified/Workroom.module.css",
  "unified/StudioView.module.css",
  "unified/StudioCart.module.css",
  "unified/StudioProgressStrip.module.css",
  "unified/StudioReviewPane.module.css",
  "unified/StudioCropOverlay.module.css",
  "unified/StudioPageOrder.module.css",
  "unified/WorkProgress.module.css",
  "unified/WorksheetEditor.module.css",
  "unified/print/WorksheetPrint.module.css",
];
/** 수학 강조색과 그 옅은 갈래 — 값은 `src/app/globals.css` 의 `--learn-*` */
const MATH_BLUES =
  /#(?:3159df|2448bb|2448bd|edf2ff|e1e9ff|82a1ff|eaf0ff|eaf2ff|edf2fc|c4d1f7|dce5f5|f8faff)\b/gi;

function bareBlues(css: string): string[] {
  // 변수의 대체값은 뺀다 — 변수가 있으면 그 값이 이긴다
  const withoutFallbacks = css.replace(
    /var\(--[\w-]+,\s*#[0-9a-f]{3,8}\)/gi,
    "",
  );
  return withoutFallbacks.match(MATH_BLUES) ?? [];
}

describe("작업실 공용 CSS 의 강조색", () => {
  it.each(SHARED_CSS)("%s 는 수학 파랑을 글자 그대로 적지 않는다", (file) => {
    const css = readFileSync(join(ROOT, file), "utf8");
    expect(bareBlues(css)).toEqual([]);
  });

  it("영어 작업실은 새로 뺀 선 · 바탕 변수도 제 색으로 바꾼다", () => {
    const css = readFileSync(join(ROOT, "unified/Workroom.module.css"), "utf8");
    const english = css.match(
      /\.workspace\[data-product="english"\]\s*\{([^}]*)\}/,
    )?.[1];
    expect(english).toBeDefined();
    for (const token of [
      "--learn-accent",
      "--learn-accent-hover",
      "--learn-soft",
      "--learn-soft-hover",
      "--learn-line",
      "--learn-line-soft",
      "--learn-wash",
      "--learn-focus",
    ])
      expect(english).toMatch(new RegExp(`${token}:\\s*#`));
  });

  it("검사기는 변수의 대체값은 넘기고 맨 글자는 잡는다", () => {
    expect(bareBlues("a { color: var(--learn-accent, #3159df); }")).toEqual([]);
    expect(bareBlues("a:hover { background: #edf2ff; }")).toEqual(["#edf2ff"]);
  });
});
