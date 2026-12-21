// @vitest-environment node
/**
 * 표지 펼침 PDF — 실제 Chromium(조판기와 같은 출입 규칙 · 같은 글꼴)으로 찍어 쪽 수 · 쪽 크기 · 실린 글꼴을 본다.
 *
 *   TEXTBOOK_PDF_TEST=1 node node_modules/vitest/vitest.mjs run --config scripts/qa/textbook/vitest.config.mts src/__tests__/unit/textbookBindingSpread.integration.test.ts
 *
 * `TEXTBOOK_BINDING_OUT=<폴더>` 를 주면 PDF 와 같은 문서의 PNG 를 남긴다(눈으로 보는 검수용).
 * 교훈(2026-10-18): HTML 시험이 다 초록이어도 PDF 에는 글꼴이 하나도 안 실릴 수 있다 — 그래서 PDF 의 글꼴 목록을 직접 읽는다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Browser } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { defaultBindingSettings } from "@/contracts/textbookBinding.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { renderBindingSpreadPdf } from "@/lib/textbook/binding/render.server";
import {
  bindingSpreadDocument,
  type BindingCoverFields,
} from "@/lib/textbook/binding/spread";
import {
  editorialResourceUrl,
  loadTextbookLocalBundle,
} from "@/lib/textbook/render/bundle.server";
import { loadReady, trustedPage } from "@/lib/textbook/render/server";

const run = process.env.TEXTBOOK_PDF_TEST === "1";
const OUT = process.env.TEXTBOOK_BINDING_OUT ?? "";
const cover: BindingCoverFields = {
  title: "중2 부등식과 연립방정식",
  displayCode: "M2-1·B",
  schoolLevel: "middle",
  grade: 2,
  semester: 1,
  volume: 2,
  academy: undefined,
};
const base = defaultBindingSettings();
const everything = {
  ...base,
  style: "academy" as const,
  direction: "upright" as const,
  back: {
    items: Object.fromEntries(
      Object.keys(base.back.items).map((key) => [key, true]),
    ) as typeof base.back.items,
    contact: "02-000-0000 · 서울시 강남구 학원로 12",
    intro:
      "개념을 읽고, 풀이를 설명하는 중2 1학기 교재 — 단원마다 개념 · 유형 · 설명 쓰기",
  },
};

describe.skipIf(!run)("표지 펼침 PDF — 실제 Chromium", () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launchExportBrowser();
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
  });

  async function shoot(
    name: string,
    input: Parameters<typeof renderBindingSpreadPdf>[0],
  ) {
    const result = await renderBindingSpreadPdf({ ...input, browser });
    if (OUT) {
      mkdirSync(OUT, { recursive: true });
      writeFileSync(path.join(OUT, `${name}.pdf`), result.pdf);
      const bundle = await loadTextbookLocalBundle();
      const { page } = await trustedPage(browser, bundle.resources);
      try {
        const document = bindingSpreadDocument({
          ...input,
          resources: {
            editorialAssetUrl: editorialResourceUrl,
            assetUrl: () => "",
            qrDataUrl: () => "",
          },
          fontCss: bundle.fontCss,
        });
        await page.setViewport({
          width: Math.ceil((document.widthMm * 96) / 25.4),
          height: Math.ceil((document.heightMm * 96) / 25.4),
          deviceScaleFactor: 2,
        });
        await page.emulateMediaType("screen");
        await loadReady(page, document.html);
        writeFileSync(
          path.join(OUT, `${name}.png`),
          await page.screenshot({ type: "png" }),
        );
      } finally {
        await page.close();
      }
    }
    return result;
  }

  it("학생용 11.1mm · 판 색 띠 · 눕힌 글 — 한 쪽 437.1 × 303mm · 글꼴은 Noto Sans KR 만", async () => {
    const result = await shoot("student-band-sideways", {
      cover,
      edition: "student",
      spineMm: 11.1,
      settings: base,
    });
    expect(result.widthMm).toBe(437.1);
    expect(result.heightMm).toBe(303);
    expect(result.fonts.length).toBeGreaterThan(0);
    for (const font of result.fonts)
      expect(font.replace(/^[A-Z]{6}\+/, "")).toMatch(/^NotoSansKR/);
  }, 60_000);

  it("교사용 13.2mm · 학원 이름 위 · 세운 글 · 뒷표지 항목 모두 — 글꼴은 Noto Sans KR 만", async () => {
    const result = await shoot("teacher-academy-upright", {
      cover,
      edition: "teacher",
      spineMm: 13.2,
      settings: everything,
    });
    expect(result.widthMm).toBe(439.2);
    for (const font of result.fonts)
      expect(font.replace(/^[A-Z]{6}\+/, "")).toMatch(/^NotoSansKR/);
  }, 60_000);

  it("정답과 해설 2.9mm — 글자 없는 책등도 한 쪽 · 앞표지 글꼴이 실린다", async () => {
    const result = await shoot("solutions-thin", {
      cover,
      edition: "solutions",
      spineMm: 2.9,
      settings: { ...base, style: "volume" },
    });
    expect(result.widthMm).toBe(428.9);
    expect(result.fonts.length).toBeGreaterThan(0);
  }, 60_000);

  it("교재 글꼴에 없는 글자(○)는 찍기 전에 거절한다 — 이 기계는 기기 글꼴(Type3)로, 운영은 빈 네모로 찍혔다", async () => {
    await expect(
      renderBindingSpreadPdf({
        cover,
        edition: "student",
        spineMm: 11.1,
        settings: {
          ...everything,
          back: { ...everything.back, contact: "○○시 ○○구" },
        },
        browser,
      }),
    ).rejects.toThrow(/교재 글꼴에 없는 글자가 있습니다: ○/);
  }, 60_000);

  it("권 번호 띠 · 세운 글 · 긴 제목도 책등 안에 든다", async () => {
    await expect(
      shoot("student-volume-long", {
        cover: {
          ...cover,
          title: "중2 일차부등식과 연립일차방정식의 활용 — 심화 문제 모음",
        },
        edition: "student",
        spineMm: 6.1,
        settings: { ...base, style: "volume", direction: "upright" },
      }),
    ).resolves.toBeTruthy();
  }, 60_000);
});
