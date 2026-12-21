// @vitest-environment node
/**
 * 교재 학원 이름 — 실제 Chromium(조판기와 같은 출입 규칙 · 같은 글꼴)으로 잰다.
 *
 *   TEXTBOOK_PDF_TEST=1 npx vitest run --config scripts/qa/textbook/vitest.config.mts src/__tests__/unit/textbookAcademyName.integration.test.ts
 *
 * 1. 한글 20자 · 영문 16자(가장 넓은 W · M)여도 열한 자리 어디도 넘치거나 줄이 바뀌지 않는다(높이가 기본 이름과 같다).
 * 2. 기억해 쓰기 칸 워터마크는 칸 폭에 맞춰 글자가 줄어 칸 안에 든다 — 문제은행 활동 칸과 원천 활동 칸 둘 다(`cqi`).
 * 3. 기본 이름(키 없음)은 지금 지면 그대로 — 워터마크 글 «INJAEWON» · 38pt · 크기 질의 칸이 아님.
 * 계획: docs/planning/tracks/reports/textbook-academy-name-impl-20261221.md §4 · §7
 */
import type { Browser, Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  academyMarkStyle,
  DEFAULT_TEXTBOOK_ACADEMY,
  type TextbookAcademy,
} from "@/lib/textbook/academy";
import { academySamplePages } from "@/lib/textbook/academySamples";
import { TEXTBOOK_BINDING_CSS } from "@/lib/textbook/binding/spread";
import {
  editorialResourceUrl,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import { TEXTBOOK_CSS } from "@/lib/textbook/render/html";
import { loadReady, trustedPage } from "@/lib/textbook/render/server";

const run = process.env.TEXTBOOK_PDF_TEST === "1";

/** 한글 20자 — 띄어쓰기 없이 가장 넓게 */
const LONG_NAME = "모멘텀수학학원대구광역시북구침산캠퍼스점";
const CASES: [string, TextbookAcademy][] = [
  ["한글 20자 · W 16자", { name: LONG_NAME, latin: "W".repeat(16) }],
  ["한글 20자 · M 16자", { name: LONG_NAME, latin: "M".repeat(16) }],
  [
    "한글 20자 · WOWMATH MOMENTUM",
    { name: LONG_NAME, latin: "WOWMATH MOMENTUM" },
  ],
  ["한글 20자 · 영문 없음", { name: LONG_NAME, latin: null }],
];

/** 원천 활동의 기억해 쓰기 칸(교과서 원본 쪽) — 본문 폭 169mm 칸 하나 */
function sourceRecall(academy: TextbookAcademy): string {
  const style = academyMarkStyle(academy);
  return `<article class="tb-paper" data-source-recall${style ? ` style="${style.replace(/"/g, "&quot;")}"` : ""}><div style="position:absolute;left:20.5mm;top:40mm;width:169mm"><div class="tb-source-fragments" data-source-kind="recall"><div class="recall-area"><span class="tb-source-small">정의 → 예 → 판단 이유 → 풀이 방법</span></div></div></div></article>`;
}

type Places = Record<
  string,
  { height: number; overflow: number; outside: number }
>;

/** 자리마다 — 높이 · 가로 넘침(px) · 쪽 밖으로 나간 길이(px) */
function measurePlaces(page: Page): Promise<Places> {
  return page.evaluate(() => {
    const out: Record<
      string,
      { height: number; overflow: number; outside: number }
    > = {};
    const places: [string, string, string][] = [
      ["front", ".tb-cover-title>p", "앞표지 제목 위"],
      ["front", ".tb-cover-top", "앞표지 맨 위"],
      ["front", ".tb-cover-bottom", "앞표지 맨 아래"],
      ["solutions", ".tb-cover-title>p", "정답과 해설 표지 제목 위"],
      ["solutions", ".tb-cover-top", "정답과 해설 표지 맨 위"],
      ["solutions", ".tb-cover-bottom", "정답과 해설 표지 맨 아래"],
      ["body", ".tb-header", "본문 머리말"],
      ["body", ".tb-running-brand", "본문 머리말 학원 이름"],
      ["body", ".tb-footer", "본문 꼬리말"],
      ["body", ".tb-footer-brand", "본문 꼬리말 영문"],
      ["back", ".tb-bind-academy", "뒷표지 학원 이름"],
      ["back", ".tb-cover-top", "뒷표지 위"],
      ["back", ".tb-cover-bottom", "뒷표지 아래"],
    ];
    for (const [sheet, selector, label] of places) {
      const root = document.querySelector(`[data-sheet="${sheet}"]`)!;
      const el = root.querySelector(selector) as HTMLElement | null;
      if (!el) {
        out[label] = { height: -1, overflow: -1, outside: -1 };
        continue;
      }
      const paper = root.querySelector(".tb-paper")!.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const overflow = Math.max(0, el.scrollWidth - el.clientWidth);
      out[label] = {
        height: Math.round(box.height * 10) / 10,
        overflow,
        outside: Math.max(
          0,
          paper.left - box.left,
          box.right - paper.right,
          paper.top - box.top,
          box.bottom - paper.bottom,
        ),
      };
    }
    // 책등 — 글이 띠 안에 든다(세로로 넘치지 않는다)
    const spine = document.querySelector(
      '[data-sheet="spine"] .tb-bind-spine-in',
    ) as HTMLElement;
    const items = [...spine.querySelectorAll(".tb-bind-v")] as HTMLElement[];
    const inner = spine.getBoundingClientRect();
    out["책등"] = {
      height: Math.round(inner.height * 10) / 10,
      overflow: Math.max(0, spine.scrollHeight - spine.clientHeight),
      outside: Math.max(
        0,
        ...items.map((item) => {
          const box = item.getBoundingClientRect();
          return Math.max(
            inner.left - box.left,
            box.right - inner.right,
            inner.top - box.top,
            box.bottom - inner.bottom,
          );
        }),
      ),
    };
    return out;
  });
}

type Mark = {
  content: string;
  fontPx: number;
  container: string;
  overflow: number;
};
/** 워터마크 — 은행 활동 칸(::before)과 원천 활동 칸(::after) */
function measureMarks(page: Page): Promise<{ bank: Mark; source: Mark }> {
  return page.evaluate(() => {
    const read = (
      canvasSelector: string,
      markSelector: string,
      pseudo: string,
    ) => {
      const canvas = document.querySelector(canvasSelector) as HTMLElement;
      const mark = document.querySelector(markSelector) as HTMLElement;
      const style = getComputedStyle(mark, pseudo);
      return {
        content: style.content,
        fontPx: parseFloat(style.fontSize),
        container: getComputedStyle(canvas).containerType,
        overflow: Math.max(
          0,
          canvas.scrollWidth - canvas.clientWidth,
          mark.scrollWidth - mark.clientWidth,
        ),
      };
    };
    return {
      bank: read(
        '[data-sheet="body"] .tb-bank-recall-canvas',
        '[data-sheet="body"] .tb-bank-watermark',
        "::before",
      ),
      source: read(
        "[data-source-recall] .recall-area",
        "[data-source-recall] .recall-area",
        "::after",
      ),
    };
  });
}

describe.skipIf(!run)("교재 학원 이름 — 실제 Chromium", () => {
  let browser: Browser;
  let bundle: Awaited<ReturnType<typeof loadTextbookLocalBundle>>;
  beforeAll(async () => {
    browser = await launchExportBrowser();
    bundle = await loadTextbookLocalBundle();
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
  });

  async function open(academy: TextbookAcademy): Promise<Page> {
    const pages = academySamplePages(academy, editorialResourceUrl);
    const sheet = (key: string, html: string) =>
      `<section data-sheet="${key}" style="position:relative">${html}</section>`;
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${bundle.fontCss}\n${TEXTBOOK_CSS}\n${TEXTBOOK_BINDING_CSS}</style></head><body>${sheet("front", pages.front)}${sheet("body", pages.body)}${sheet("solutions", pages.solutions)}${sheet("back", pages.back)}${sheet("spine", pages.spine)}${sourceRecall(academy)}</body></html>`;
    const { page } = await trustedPage(browser, bundle.resources);
    await page.setViewport({ width: 1000, height: 1400 });
    await page.emulateMediaType("screen");
    await loadReady(page, html);
    return page;
  }

  let base: Places;
  it("기본 이름 — 워터마크는 지금 글 · 38pt · 크기 질의 칸이 아니다", async () => {
    const page = await open(DEFAULT_TEXTBOOK_ACADEMY);
    try {
      base = await measurePlaces(page);
      for (const [label, place] of Object.entries(base)) {
        // 꼬리말은 지금 지면에서도 끝의 마름모 표가 1 ~ 2px 밖으로 나간다(main 과 화소까지 같다) — 그 밖은 0
        expect(place.overflow, label).toBe(
          label === "본문 꼬리말" ? 2 : label === "본문 꼬리말 영문" ? 1 : 0,
        );
        expect(place.outside, label).toBeLessThanOrEqual(0.5);
      }
      const marks = await measureMarks(page);
      for (const mark of [marks.bank, marks.source]) {
        expect(mark.content).toBe('"INJAEWON"');
        expect(mark.fontPx).toBeCloseTo((38 * 96) / 72, 1);
        expect(mark.container).toBe("normal");
        expect(mark.overflow).toBe(0);
      }
    } finally {
      await page.close();
    }
  }, 60_000);

  it.each(CASES)(
    "%s — 열한 자리 넘침 0 · 줄 바뀜 0 · 워터마크는 칸 안",
    async (_label, academy) => {
      const page = await open(academy);
      try {
        const places = await measurePlaces(page);
        for (const [label, place] of Object.entries(places)) {
          // 기본 이름보다 더 넘치지 않는다(1px 은 화소 반올림)
          expect(place.overflow, label).toBeLessThanOrEqual(
            base[label]!.overflow + 1,
          );
          expect(place.outside, label).toBeLessThanOrEqual(0.5);
          // 줄이 바뀌면 높이가 는다 — 기본 이름과 같아야 한다(영문을 비운 꼬리말 글 칸은 마름모만 남아 낮다 · 줄은 같다)
          if (!(academy.latin === null && label === "본문 꼬리말 영문"))
            expect(place.height, label).toBe(base[label]!.height);
        }
        const marks = await measureMarks(page);
        for (const [where, mark] of Object.entries(marks)) {
          if (academy.latin === null) {
            expect(mark.content, where).toBe("none");
            continue;
          }
          expect(mark.content, where).toBe(`"${academy.latin}"`);
          expect(mark.container, where).toBe("inline-size");
          expect(mark.overflow, where).toBe(0);
          // 16자 W · M 은 38pt 로는 칸을 넘는다 — 줄었다
          expect(mark.fontPx, where).toBeLessThan((38 * 96) / 72);
        }
      } finally {
        await page.close();
      }
    },
    60_000,
  );

  it("짧은 영문은 38pt 그대로", async () => {
    const page = await open({ name: "모멘텀 수학", latin: "MOMENTUM" });
    try {
      const marks = await measureMarks(page);
      for (const mark of [marks.bank, marks.source]) {
        expect(mark.content).toBe('"MOMENTUM"');
        expect(mark.fontPx).toBeCloseTo((38 * 96) / 72, 1);
        expect(mark.overflow).toBe(0);
      }
    } finally {
      await page.close();
    }
  }, 60_000);
});
