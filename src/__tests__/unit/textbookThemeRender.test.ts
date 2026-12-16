// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  getTextbookCharacter,
  textbookDialogueSeat,
} from "@/lib/textbook/characters";
import {
  conceptScriptForCast,
  type ConceptScriptRole,
} from "@/lib/textbook/conceptScripts";
import {
  renderDialogueHtml,
  type DialogueRenderFields,
} from "@/lib/textbook/render/blocks/dialogue";
import { DIALOGUE_CSS } from "@/lib/textbook/render/blocks/dialogueCss";
import type { RenderResources } from "@/lib/textbook/render/blocks/shared";
import {
  inlineBundleCss,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import type { EditorialBlock } from "@/lib/textbook/render/editorial";
import { TEXTBOOK_CSS } from "@/lib/textbook/render/html";
import {
  textbookThemeAttributes,
  TEXTBOOK_THEME_CSS,
} from "@/lib/textbook/render/theme";
import {
  DEFAULT_TEXTBOOK_THEME,
  TEXTBOOK_THEME_PRESETS,
} from "@/contracts/textbookQuickCreateLayout.contract";

/**
 * 사용자 지면 색(원장님 확정 2026-12-08 E안). 블록 CSS 에 박혀 있던 색을 CSS 변수로 바꿨고, 기본값은 지금 값 그대로다.
 * 교재에 색이 저장되어 있으면 쪽(`article.tb-paper`)이 그 변수를 덮어쓴다. 색만 바꾸고 크기는 바꾸지 않는다.
 */
/** The stylesheet as it was before the variables: every `var(--name,fallback)` read as its fallback. */
const literal = (css: string) =>
  css.replace(/var\(--tb-[a-z0-9-]+,(#[0-9a-f]{3,8}|white)\)/g, "$1");

describe("theme attributes", () => {
  it("are absent without a theme and for the default colours: the page is unchanged", () => {
    expect(textbookThemeAttributes(undefined)).toBe("");
    expect(textbookThemeAttributes(DEFAULT_TEXTBOOK_THEME)).toBe("");
  });

  it("carry only the slots that differ, the accent's shades with it", () => {
    const attributes = textbookThemeAttributes({
      ...DEFAULT_TEXTBOOK_THEME,
      student1: "#fde7c8",
    });
    expect(attributes).toBe(
      ' style="--tb-student1-bubble:#fde7c8;--tb-student1-line:#dfcbb0;--tb-format-student1-line:#dfcbb0"',
    );
    const ocean = textbookThemeAttributes(TEXTBOOK_THEME_PRESETS.ocean.theme);
    expect(ocean).toMatch(/^ data-tb-theme="accent" style="/);
    for (const part of [
      "--tb-theme-accent:#2f5d8a",
      "--tb-theme-dark:",
      "--tb-theme-soft:",
      "--tb-student2-bubble:#d6eef0",
      "--tb-format-student2-bubble:#d6eef0",
      "--tb-board-bg:#1f3a4f",
      "--tb-format-board-bg:#1f3a4f",
      "--tb-concept-box:#e8f0f7",
      "--tb-format-definition:#e8f0f7",
    ])
      expect(ocean).toContain(part);
    // The teacher stays white in the ocean preset, so its bubble is not overridden.
    expect(ocean).not.toContain("--tb-teacher-bubble");
  });

  it("overrides the stage accents only when the accent is chosen", () => {
    expect(TEXTBOOK_CSS).toContain(TEXTBOOK_THEME_CSS);
    expect(TEXTBOOK_THEME_CSS).toContain(
      ':is(.tb-paper,.tb-measure)[data-tb-theme~="accent"] *',
    );
    expect(TEXTBOOK_THEME_CSS).toContain(
      "--tb-accent:var(--tb-theme-accent)!important",
    );
  });
});

describe("dialogue colours are variables with today's values", () => {
  const rule = (selector: string) =>
    new RegExp(
      `(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\{([^}]*)\\}`,
    ).exec(DIALOGUE_CSS)?.[1];
  it.each([
    [
      ".tb-dialogue.tb-dialogue-atlas.tb-speaker-student .tb-bubble",
      "background:var(--tb-student1-bubble,#fff0b8)",
    ],
    [
      ".tb-dialogue.tb-dialogue-atlas.tb-speaker-student",
      "--tb-dialogue-edge:var(--tb-student1-line,#eadfaf)",
    ],
    [
      '.tb-dialogue.tb-dialogue-atlas.tb-speaker-student[data-dialogue-cast="student2"]',
      "--tb-dialogue-edge:var(--tb-student2-line,#bcd6e8)",
    ],
    [
      '.tb-dialogue.tb-dialogue-atlas.tb-speaker-student[data-dialogue-cast="student2"] .tb-bubble',
      "background:var(--tb-student2-bubble,#dcedf8)",
    ],
    [
      ".tb-dialogue.tb-dialogue-atlas .tb-bubble",
      "background:var(--tb-teacher-bubble,white)",
    ],
    [".tb-dialogue-board", "background:var(--tb-board-bg,#2e4a3b)"],
    [".tb-dialogue-board", "0 0 0 3pt var(--tb-board-frame,#9a7550)"],
    [".tb-dialogue-board", "color:var(--tb-board-ink,#f4f2e8)"],
    [
      ".tb-dialogue-board>.tb-board-title",
      "color:var(--tb-board-title,#f3dd8a)",
    ],
  ])("%s → %s", (selector, part) => {
    expect(rule(selector)).toContain(part);
  });

  it("reads exactly as the literal sheet when no variable is set", () => {
    expect(literal(DIALOGUE_CSS)).toContain("background:#2e4a3b");
    expect(literal(DIALOGUE_CSS)).toContain(
      "box-shadow:inset 0 0 0 .25mm #00000040,0 0 0 3pt #9a7550,0 .7mm 0 3pt #7d5c3c",
    );
    expect(literal(DIALOGUE_CSS)).not.toMatch(
      /var\(--tb-(student|teacher|board)/,
    );
  });

  it("puts the concept box behind a variable too", () => {
    expect(TEXTBOOK_CSS).toContain(
      ".tb-concept-row:first-child{padding:3.2mm 4.5mm;border-bottom:0;border-left:2.3pt solid var(--tb-accent);border-radius:0 4mm 0 0;background:var(--tb-concept-box,var(--tb-soft))",
    );
  });
});

type DialogueBlock = Extract<EditorialBlock, { kind: "dialogue" }> &
  DialogueRenderFields;
const CAST: Record<ConceptScriptRole, string> = {
  teacher: "teacher-f1",
  student1: "student-f1",
  student2: "student-m1",
};
const KEY = "중2::1. 수와 식::유리수와 소수";

describe("in Chromium, a theme repaints and never moves anything", () => {
  const WIDTH_MM = 176;
  async function page(sheet: string, theme: string) {
    const bundle = await loadTextbookLocalBundle();
    const urls = new Map<string, string>();
    for (const id of Object.values(CAST))
      urls.set(
        `asset-${id}`,
        `data:image/png;base64,${(await readFile(path.join(process.cwd(), "public", getTextbookCharacter(id)!.src.slice(1)))).toString("base64")}`,
      );
    const resources: RenderResources = {
      assetUrl: (id) => urls.get(id)!,
      qrDataUrl: () => "data:image/png;base64,AA==",
    };
    const script = (await conceptScriptForCast(KEY, {
      student1: getTextbookCharacter(CAST.student1)!.name,
      student2: getTextbookCharacter(CAST.student2)!.name,
    }))!;
    const blocks: DialogueBlock[] = script.dialogue
      .map((turn, index) => ({
        sourceBlockId: "dialogue",
        unitKey: "u01",
        sectionKey: "lesson",
        kind: "dialogue" as const,
        id: `turn-${index}`,
        speakerId: `tb-portrait-${CAST[turn.role]}`,
        portraitAssetId: `asset-${CAST[turn.role]}`,
        ...textbookDialogueSeat(turn.role),
        expression: turn.expression,
        markdown: turn.markdown,
        presentation: turn.presentation,
        castRole: turn.role,
      }))
      .slice(0, 14);
    const concept = `<div class="tb-measure-block" data-measure-id="concept"><section class="tb-concept tb-concept-card"><div class="tb-concept-rows"><div class="tb-concept-row"><div class="tb-concept-row-label">정의</div><div class="tb-concept-row-body">유리수는 분수로 나타낼 수 있는 수이다.</div></div></div></section></div>`;
    const body = `<main class="tb-measure"${theme} style="position:relative;width:${WIDTH_MM}mm">${blocks
      .map(
        (block) =>
          `<div class="tb-measure-block" data-measure-id="${block.id}" style="width:${WIDTH_MM}mm"><div class="tb-editorial tb-editorial-dialogue tb-stage-opening" data-editorial-stage="opening">${renderDialogueHtml(block, resources)}</div></div>`,
      )
      .join(
        "",
      )}<div class="tb-editorial tb-stage-concept">${concept}</div></main>`;
    // A theme's inline variables must sit beside the measure's own width style.
    const html = body.replace(
      /(<main class="tb-measure"[^>]*?) style="([^"]*)" style="([^"]*)"/,
      '$1 style="$2;$3"',
    );
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${inlineBundleCss(bundle.fontCss, bundle.resources)}\n${inlineBundleCss(bundle.katexCss, bundle.resources)}\n${sheet}</style></head><body>${html}</body></html>`;
  }

  it("keeps every block's size and today's colours; the mono preset only changes colours", async () => {
    const browser = await launchExportBrowser();
    try {
      const measure = async (sheet: string, theme: string) => {
        const tab = await browser.newPage();
        try {
          await tab.setContent(await page(sheet, theme), { waitUntil: "load" });
          await tab.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all(
              Array.from(document.images).map((image) => image.decode()),
            );
          });
          return await tab.evaluate(() => {
            const css = (element: Element | null) =>
              element ? getComputedStyle(element) : null;
            return Array.from(
              document.querySelectorAll<HTMLElement>("[data-measure-id]"),
            ).map((block) => {
              const box = block.getBoundingClientRect();
              const bubble = block.querySelector(".tb-bubble");
              const board = block.querySelector(".tb-dialogue-board");
              const row = block.querySelector(".tb-concept-row");
              return {
                id: block.dataset.measureId,
                top: box.top,
                height: box.height,
                bubble: css(bubble)?.backgroundColor,
                edge: css(bubble)?.borderTopColor,
                board: css(board)?.backgroundColor,
                chalk: css(board)?.color,
                frame: css(board)?.boxShadow,
                concept: css(row)?.backgroundColor,
                accent: css(row)?.borderLeftColor,
              };
            });
          });
        } finally {
          await tab.close();
        }
      };
      const before = await measure(literal(TEXTBOOK_CSS), "");
      const now = await measure(TEXTBOOK_CSS, "");
      const mono = await measure(
        TEXTBOOK_CSS,
        textbookThemeAttributes(TEXTBOOK_THEME_PRESETS.mono.theme),
      );
      expect(now).toEqual(before);
      expect(before.some((row) => row.board)).toBe(true);
      expect(
        new Set(before.map((row) => row.bubble)).size,
      ).toBeGreaterThanOrEqual(3);
      // Same geometry, block by block: the page breaks where it broke.
      expect(mono.map(({ id, top, height }) => ({ id, top, height }))).toEqual(
        before.map(({ id, top, height }) => ({ id, top, height })),
      );
      const painted = new Set(
        mono.flatMap((row) => [row.bubble, row.board, row.concept, row.accent]),
      );
      for (const colour of [
        "rgb(238, 238, 238)",
        "rgb(217, 217, 217)",
        "rgb(51, 51, 51)",
        "rgb(240, 240, 240)",
      ])
        expect(painted).toContain(colour);
      for (const colour of [
        "rgb(255, 240, 184)",
        "rgb(220, 237, 248)",
        "rgb(46, 74, 59)",
        "rgb(8, 108, 97)",
      ])
        expect(painted).not.toContain(colour);
    } finally {
      await browser.close();
    }
  }, 60_000);
});
