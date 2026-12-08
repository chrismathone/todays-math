/**
 * 작업실 공용 CSS 는 강조색을 글자 그대로 적지 않는다 — 색 변수(`--learn-*`)로 쓴다.
 *
 * 원장님 2026-12-08: «오늘 영어에서 마우스 올리면 수학 걸 같이 써서 그런지 문제 추출 등에서 버튼이
 * 잠깐 파란색으로 보이네». 영어는 `.workspace[data-product="english"]`(Workroom.module.css)에서
 * `--learn-*` 를 장미색으로 바꾸는데, 문제 추출 · 양식 · 작업실 CSS 가 수학 파랑(#3159df · #edf2ff …)을
 * 글자로 적어 두어 영어 화면에서도 파랗게 칠했다. 변수의 대체값(`var(--learn-accent, #3159df)`)은 괜찮다.
 *
 * 같은 날 두 번째: «편집창 확대» 단추에 마우스를 올리면 또 파랬다 — `.primaryButton:hover` 의 `#2445bb` 가
 * 손으로 적은 값 목록(`#2448bb` …)에 없었다. 그래서 값 목록이 아니라 **색상(hue)으로** 거른다 — 파랑 계열
 * (색상 200~250° · 채도 45% 이상 · 밝기 30% 이상)이면 어떤 값이든 잡는다. 밝기 30% 아래의 남색은 글자 · 옆 메뉴
 * 바탕(먹색 역할)이라 넘긴다. 같은 날 원장님 «수학 색상을 12시와 동일하게, 영어를 7시와 동일하게 · 기준색상으로» —
 * 기준색은 에이와 연결 탐색 도넛의 «수업»(#3b82f6) · «특이사항»(#f43f5e) 조각.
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
/**
 * 남색 옆 메뉴 바탕 위의 글자색 — 강조색이 아니라 «어두운 바탕 위 옅은 글자»다(영어는 옆 메뉴 규칙의 짝이 따로 칠한다).
 * 여기 적힌 값만 넘긴다 — 새 파랑을 더하려면 이 목록을 고치고 까닭을 적는다.
 */
const ON_NAV_TEXT = new Set(["#c9d6ed", "#e0e8f7", "#e0e9fa", "#d2def1"]);

function isBlue(hex: string): boolean {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4)
    h = [...h.slice(0, 3)].map((c) => c + c).join("");
  h = h.slice(0, 6);
  if (h.length !== 6) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  if (max === min) return false;
  const delta = max - min;
  const saturation =
    light > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  const hue =
    60 *
    (max === r
      ? (g - b) / delta + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / delta + 2
        : (r - g) / delta + 4);
  return (
    hue >= 200 &&
    hue <= 250 &&
    saturation >= 0.45 &&
    delta * 255 >= 8 &&
    light >= 0.3
  );
}

function bareBlues(css: string): string[] {
  // 주석과 변수의 대체값은 뺀다 — 변수가 있으면 그 값이 이긴다
  const plain = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/var\(--[\w-]+,\s*#[0-9a-f]{3,8}\)/gi, "");
  return (plain.match(/#[0-9a-f]{3,8}\b/gi) ?? []).filter(
    (hex) => isBlue(hex) && !ON_NAV_TEXT.has(hex.toLowerCase()),
  );
}

describe("작업실 공용 CSS 의 강조색", () => {
  it.each(SHARED_CSS)("%s 는 파랑 계열을 글자 그대로 적지 않는다", (file) => {
    const css = readFileSync(join(ROOT, file), "utf8");
    expect(bareBlues(css)).toEqual([]);
  });

  it("영어 색 변수는 작업실 틀과 문서 맨 위 표지 둘 다에서 바뀐다 — 새로 뺀 선 · 바탕 변수까지", () => {
    const css = readFileSync(join(__dirname, "../../app/globals.css"), "utf8");
    const english = css.match(
      /html\[data-workspace-product="english"\],\s*\[data-product="english"\]\s*\{([^}]*)\}/,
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
      "--learn-bg",
    ])
      expect(english).toMatch(new RegExp(`${token}:\\s*#`));
    // 작업실 CSS 에 한 벌 더 두지 않는다(값이 두 곳이면 한쪽만 고쳐진다)
    const workroom = readFileSync(
      join(ROOT, "unified/Workroom.module.css"),
      "utf8",
    );
    expect(workroom).not.toMatch(/--learn-accent:\s*#/);
  });

  it("영어 틀의 규칙마다 문서 맨 위 표지 쪽 짝이 있고, 표지는 영어인데 틀이 아직 수학이면 가린다", () => {
    const css = readFileSync(join(ROOT, "unified/Workroom.module.css"), "utf8");
    const selectors = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) =>
      m[1].split(",").map((x) => x.replace(/\/\*[\s\S]*?\*\//g, "").trim()),
    );
    const prefix = '.workspace[data-product="english"] ';
    const english = selectors.filter((x) => x.startsWith(prefix));
    expect(english.length).toBeGreaterThan(10);
    for (const selector of english)
      expect(selectors).toContain(
        `:global(html[data-workspace-product="english"]) .workspace ${selector.slice(prefix.length)}`,
      );
    expect(selectors).toContain(
      ':global(html[data-workspace-product="english"]) .workspace[data-product="math"] > *',
    );
  });

  it("검사기는 변수의 대체값 · 남색 글자는 넘기고, 목록에 없던 파랑도 잡는다", () => {
    expect(bareBlues("a { color: var(--learn-accent, #3159df); }")).toEqual([]);
    expect(bareBlues("a:hover { background: #edf2ff; }")).toEqual(["#edf2ff"]);
    // 2026-12-08 — 값 목록에 없어 빠졌던 «편집창 확대» 마우스 올림 색
    expect(bareBlues(".primaryButton:hover { background: #2445bb; }")).toEqual([
      "#2445bb",
    ]);
    expect(bareBlues("a { box-shadow: 0 2px 3px #3159df0d; }")).toEqual([
      "#3159df0d",
    ]);
    expect(bareBlues("a { color: #172b4d; background: #fff; }")).toEqual([]);
    expect(bareBlues("/* #3159df */ a { color: #c9d6ed; }")).toEqual([]);
  });

  it("기준색 — 수학은 도넛 12시 «수업» #3b82f6 · 영어는 7시 «특이사항» #f43f5e", () => {
    const css = readFileSync(join(__dirname, "../../app/globals.css"), "utf8");
    const root = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(root).toMatch(/--learn-accent:\s*#3b82f6;/);
    const english = css.match(
      /html\[data-workspace-product="english"\],\s*\[data-product="english"\]\s*\{([^}]*)\}/,
    )?.[1];
    expect(english).toMatch(/--learn-accent:\s*#f43f5e;/);
  });
});
