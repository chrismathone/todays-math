import "server-only";
import type { Browser } from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
import type {
  BindingEdition,
  TextbookBindingSettings,
} from "@/contracts/textbookBinding.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import {
  editorialResourceUrl,
  loadTextbookLocalBundle,
} from "../render/bundle.server";
import type { RenderResources } from "../render/blocks/shared";
import { loadReady, trustedPage } from "../render/server";
import { invalid } from "../server/errors";
import { assertBindingPdfFonts, pdfFontNames } from "./files";
import { textbookAcademyOf } from "../academy";
import { missingTextbookGlyphs } from "./glyphs.server";
import { bindingSpreadDocument, type BindingCoverFields } from "./spread";

const PT_PER_MM = 72 / 25.4;

export interface BindingSpreadPdf {
  pdf: Uint8Array;
  /** PDF 에 실린 글꼴 — 모두 Noto Sans KR 이어야 한다(`assertBindingPdfFonts`) */
  fonts: string[];
  widthMm: number;
  heightMm: number;
}

/**
 * 표지 펼침 한 장을 조판기와 같은 Chromium · 같은 출입 규칙 · 같은 글꼴로 찍는다.
 * 발행본은 다시 조판하지 않는다 — 앞표지는 지금 표지 함수 그대로, 뒷표지 · 책등만 새로 그린다.
 */
export async function renderBindingSpreadPdf(input: {
  cover: BindingCoverFields;
  edition: BindingEdition;
  spineMm: number;
  settings: Pick<TextbookBindingSettings, "style" | "direction" | "back">;
  browser?: Browser;
}): Promise<BindingSpreadPdf> {
  const back = input.settings.back;
  const academy = textbookAcademyOf(input.cover);
  const missing = await missingTextbookGlyphs([
    input.cover.title,
    input.cover.displayCode,
    academy.name,
    academy.latin ?? "",
    back.items.contact ? back.contact : "",
    back.items.intro ? back.intro : "",
  ]);
  if (missing.length)
    throw invalid(
      `교재 글꼴에 없는 글자가 있습니다: ${missing.join(" ")} — 다른 글자로 바꿔 주세요.`,
    );
  const bundle = await loadTextbookLocalBundle();
  const resources: RenderResources = {
    editorialAssetUrl: editorialResourceUrl,
    assetUrl: () => {
      throw new Error("표지 펼침에는 원고 그림이 없습니다.");
    },
    qrDataUrl: () => {
      throw new Error("표지 펼침에는 QR 을 싣지 않습니다.");
    },
  };
  const document = bindingSpreadDocument({
    cover: input.cover,
    edition: input.edition,
    spineMm: input.spineMm,
    settings: input.settings,
    resources,
    fontCss: bundle.fontCss,
  });
  const browser = input.browser ?? (await launchExportBrowser());
  const { page, errors } = await trustedPage(browser, bundle.resources);
  const timer = setTimeout(() => {
    void page.close().catch(() => undefined);
  }, 90_000);
  try {
    await loadReady(page, document.html);
    // 책등 글자 크기는 어림으로 정했다 — 글자가 재단선(책등 297mm · 폭) 밖으로 나가면 잘린 채 나가지 않게 막는다.
    // 띠는 일부러 재단 여백까지 칠하므로(위아래 3mm) 띠가 아니라 글자만 잰다.
    const overflow = await page.$$eval(".tb-bind-spine-in", (nodes) =>
      nodes.some((node) => {
        const box = node.getBoundingClientRect();
        return Array.from(node.querySelectorAll(".tb-bind-v")).some((text) => {
          const r = text.getBoundingClientRect();
          return (
            r.top < box.top - 0.5 ||
            r.bottom > box.bottom + 0.5 ||
            r.left < box.left - 0.5 ||
            r.right > box.right + 0.5
          );
        });
      }),
    );
    if (overflow)
      throw new Error("책등 글자가 책등 길이를 넘습니다. 제목을 줄여 주세요.");
    const pdf = await page.pdf({
      width: `${document.widthMm}mm`,
      height: `${document.heightMm}mm`,
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, bottom: 0, left: 0, right: 0 },
      timeout: 60_000,
    });
    if (errors.length) throw new Error(errors.join("\n"));
    const loaded = await PDFDocument.load(pdf, { updateMetadata: false });
    if (loaded.getPageCount() !== 1)
      throw new Error("표지 펼침 PDF 가 한 쪽이 아닙니다.");
    const size = loaded.getPage(0).getSize();
    if (
      Math.abs(size.width - document.widthMm * PT_PER_MM) > 1 ||
      Math.abs(size.height - document.heightMm * PT_PER_MM) > 1
    )
      throw new Error("표지 펼침 PDF 의 쪽 크기가 펼침 치수와 다릅니다.");
    const fonts = await pdfFontNames(pdf);
    assertBindingPdfFonts(fonts);
    return {
      pdf,
      fonts,
      widthMm: document.widthMm,
      heightMm: document.heightMm,
    };
  } finally {
    clearTimeout(timer);
    await page.close().catch(() => undefined);
    if (!input.browser) await browser.close();
  }
}
