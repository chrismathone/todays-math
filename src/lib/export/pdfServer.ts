import chromium from "@sparticuz/chromium-min";
import { existsSync } from "node:fs";
import path from "node:path";
import puppeteer, { type Page } from "puppeteer-core";
import { z } from "zod";
import { paginateWrongTableRows } from "@/lib/examReport/wrongTable";
import { examReportTableDom } from "@/lib/examReport/wrongTableDom";
import {
  styledReportTableDom,
  styledReportOverflow,
} from "@/lib/examReport/styledReportDom";
import { v2ReportOverflow } from "@/lib/examReport/v2/overflowDom";

const PACK =
  "https://github.com/Sparticuz/chromium/releases/download/v149.0.0/chromium-v149.0.0-pack.x64.tar";
const FONT_HOSTS = new Set([
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "cdn.jsdelivr.net",
]);
const FONT_CSS = [
  "https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&family=Nanum+Gothic:wght@400;700;800&display=swap",
  "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&family=Noto+Serif+KR:wght@400;500;700;900&display=swap",
  "https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=Gowun+Dodum&display=swap",
];
export const PdfPayloadSchema = z.object({
  html: z.string().min(1).max(8_000_000),
  cssUrls: z.array(z.string().max(4000)).max(32).default([]),
  cssText: z.string().max(2_000_000).default(""),
  title: z.string().trim().max(200).default("시험지"),
  /** 기존 시험지의 외부 글꼴 적재는 유지하고, 자체 글꼴 문서만 명시적으로 닫는다. */
  fontPolicy: z.enum(["default", "self-hosted"]).default("default"),
  /** 반 성적표 C2 가로 A4. 기존 시험지의 방향은 유지한다. */
  landscape: z.boolean().optional(),
});
export type PdfPayload = z.infer<typeof PdfPayloadSchema>;
const escape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );

export function allowedPdfResource(
  raw: string,
  type: string,
  origin: string,
  fontPolicy: PdfPayload["fontPolicy"] = "default",
): boolean {
  if (raw === "about:blank") return true;
  if (raw.startsWith("data:")) return ["image", "font"].includes(type);
  try {
    const url = new URL(raw);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return false;
    // Asset-only requests: submitted HTML must never drive an API/navigation request.
    if (url.origin === origin)
      return (
        ["stylesheet", "font", "image"].includes(type) &&
        !url.pathname.startsWith("/api/")
      );
    return (
      url.protocol === "https:" &&
      fontPolicy !== "self-hosted" &&
      FONT_HOSTS.has(url.hostname) &&
      ["stylesheet", "font"].includes(type)
    );
  } catch {
    return false;
  }
}

export function pdfDocument(input: PdfPayload, origin: string): string {
  const styles = [
    ...new Set([
      ...input.cssUrls,
      ...(input.fontPolicy === "self-hosted" ? [] : FONT_CSS),
    ]),
  ].filter((url) =>
    allowedPdfResource(url, "stylesheet", origin, input.fontPolicy),
  );
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><base href="${escape(origin)}/"><title>${escape(input.title)}</title>${styles.map((url) => `<link rel="stylesheet" href="${escape(url)}">`).join("")}<style>${input.cssText.replace(/<\/style/gi, "<\\/style")}</style><style>html,body{margin:0;padding:0}[data-mathgen-document]{display:block!important;--preview-scale:1!important;--preview-trailing-space:0px!important;width:210mm!important;min-width:0!important}[data-unified-paper]{zoom:1!important;margin:0!important;box-shadow:none!important;break-after:page}[data-unified-paper]:last-child{break-after:auto}@page{size:A4;margin:0}</style></head><body>${input.html}</body></html>`;
}

async function preparePage(page: Page, input: PdfPayload, origin: string) {
  await page.setJavaScriptEnabled(false);
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    void (allowedPdfResource(
      request.url(),
      request.resourceType(),
      origin,
      input.fontPolicy,
    )
      ? request.continue()
      : request.abort());
  });
  await page.emulateMediaType("print");
  await page.setContent(pdfDocument(input, origin), {
    waitUntil: "load",
    timeout: 30000,
  });
  await page.evaluate(async (selfHosted: boolean) => {
    const families = selfHosted
      ? // 성적표 자체 글꼴 — 한마디 칸의 기호 부분 집합까지(렌더러에 대체 글꼴이 없어 못 실으면 □ 로 찍힌다).
        ["Noto Serif KR", "Pretendard", "Report Symbols"]
      : [
          "Noto Serif KR",
          "Noto Sans KR",
          "Nanum Myeongjo",
          "Nanum Gothic",
          "Gowun Batang",
          "Gowun Dodum",
          "Pretendard",
        ];
    await Promise.all(
      families.flatMap((family) =>
        [400, 700].map(async (weight) => {
          const loading = document.fonts.load(
            `${weight} 16px "${family}"`,
            "가힣국문수학9A",
          );
          if (selfHosted) {
            const loaded = await loading;
            if (loaded.length === 0)
              throw new Error("성적표 글꼴을 불러오지 못했습니다.");
          } else await loading.catch(() => undefined);
        }),
      ),
    );
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((image) => image.decode()),
    );
    if (!document.querySelector("[data-unified-paper]"))
      throw new Error("내보낼 페이지가 없습니다.");
  }, input.fontPolicy === "self-hosted");
  // 신뢰한 함수만 evaluate한다. 제출 HTML의 JavaScript는 계속 닫아 둔다.
  const table = await page.evaluate(examReportTableDom);
  if (table) {
    const layout = paginateWrongTableRows(
      table.heights,
      table.first,
      table.continuation,
    );
    await page.evaluate(examReportTableDom, null, layout);
  }
  const styledTable = await page.evaluate(styledReportTableDom);
  if (styledTable) {
    const layout = paginateWrongTableRows(
      styledTable.heights,
      styledTable.first,
      styledTable.continuation,
    );
    await page.evaluate(styledReportTableDom, null, layout);
  }
  // 성적표 v2 는 넘친 글을 숨긴다 — 잘린 PDF 를 만들지 않고 거절한다.
  const v2Overflow = await page.evaluate(v2ReportOverflow);
  if (v2Overflow)
    throw new Error(
      `성적표 ${v2Overflow}쪽이 지면을 벗어납니다. 문장·지면 설정을 확인해 주세요.`,
    );
  if (await page.evaluate(styledReportOverflow))
    throw new Error(
      "성적표가 지면을 벗어납니다. 문장·지면 설정을 확인해 주세요.",
    );
  await page.evaluate(() => {
    // 정상적으로 이어지는 표는 먼저 옮긴 뒤 검사한다. 문장 자체의 넘침 등은 거절한다.
    for (const [index, sheet] of [
      ...document.querySelectorAll<HTMLElement>(
        "[data-exam-report-page] .er-sheet",
      ),
    ].entries()) {
      const children = [...sheet.children] as HTMLElement[];
      if (
        sheet.scrollHeight > sheet.clientHeight + 1 ||
        sheet.scrollWidth > sheet.clientWidth + 1 ||
        children.some(
          (child, i) =>
            child.scrollHeight > child.clientHeight + 2 ||
            (children[i + 1] &&
              child.getBoundingClientRect().bottom >
                children[i + 1].getBoundingClientRect().top + 1),
        )
      )
        throw new Error(
          `성적표 ${index + 1}쪽이 지면을 벗어납니다. 문장·지면 설정을 확인해 주세요.`,
        );
    }
  });
}

async function printPdfPage(page: Page, input: PdfPayload, origin: string) {
  await preparePage(page, input, origin);
  return page.pdf({
    format: "A4",
    ...(input.landscape ? { landscape: true } : {}),
    printBackground: true,
    preferCSSPageSize: false,
    margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
  });
}

/** Shared browser runtime for server PDF and bounded SVG comparison rendering. Callers must close it. */
export async function launchExportBrowser() {
  const localCandidates =
    process.platform === "win32"
      ? [
          path.join(
            process.env.PROGRAMFILES ?? "C:/Program Files",
            "Google/Chrome/Application/chrome.exe",
          ),
          path.join(
            process.env["PROGRAMFILES(X86)"] ?? "C:/Program Files (x86)",
            "Microsoft/Edge/Application/msedge.exe",
          ),
          path.join(
            process.env.LOCALAPPDATA ?? "",
            "Google/Chrome/Application/chrome.exe",
          ),
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          ]
        : [];
  const executablePath =
    process.env.PDF_CHROMIUM_EXECUTABLE ||
    localCandidates.find((candidate) => existsSync(candidate)) ||
    (process.platform === "linux"
      ? await chromium.executablePath(PACK)
      : undefined);
  if (!executablePath)
    throw new Error(
      "PDF 생성용 Chromium 경로가 필요합니다. PDF_CHROMIUM_EXECUTABLE을 설정하거나 인쇄에서 PDF로 저장해 주세요.",
    );
  return puppeteer.launch({
    executablePath,
    headless: true,
    pipe: true,
    args:
      process.platform === "linux"
        ? [...chromium.args, "--font-render-hinting=none"]
        : ["--font-render-hinting=none"],
    defaultViewport: { width: 794, height: 1123, deviceScaleFactor: 2 },
  });
}

/** Original Chromium PDF pipeline, with target asset paths and no uploaded scripts. */
export async function buildPdf(
  input: PdfPayload,
  origin: string,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  if (signal?.aborted) throw new Error("내보내기가 취소되었습니다.");
  const browser = await launchExportBrowser();
  const close = () => {
    void browser.close();
  };
  const timeout = setTimeout(close, 60000);
  signal?.addEventListener("abort", close, { once: true });
  try {
    if (signal?.aborted) throw new Error("내보내기가 취소되었습니다.");
    const page = await browser.newPage();
    return await printPdfPage(page, input, origin);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", close);
    await browser.close();
  }
}

const PDF_BATCH_CONCURRENCY = 3;
export type PdfBatchInput = () => Promise<PdfPayload | Uint8Array>;

/** Ordered, all-or-nothing batch. Existing PDFs bypass Chromium; other inputs share one browser. */
export async function buildPdfBatch(
  inputs: readonly PdfBatchInput[],
  origin: string,
): Promise<Uint8Array[]> {
  const output = new Array<Uint8Array>(inputs.length);
  let next = 0;
  let failed = false;
  let failure: unknown;
  let browser: Awaited<ReturnType<typeof launchExportBrowser>> | undefined;
  let launching: ReturnType<typeof launchExportBrowser> | undefined;
  let closing: Promise<void> | undefined;
  const fail = (error: unknown) => {
    if (!failed) {
      failed = true;
      failure = error;
    }
  };
  const closeBrowser = () => {
    if (browser) return (closing ??= browser.close());
  };
  const worker = async () => {
    while (!failed) {
      const index = next++;
      if (index >= inputs.length) return;
      let page: Page | undefined;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const input = await inputs[index]();
        if (failed) return;
        if (input instanceof Uint8Array) {
          output[index] = input;
          continue;
        }
        launching ??= launchExportBrowser().then((value) => {
          browser = value;
          return value;
        });
        const shared = await launching;
        if (failed) return;
        // Keep the existing per-PDF deadline, rather than timing the entire class.
        timeout = setTimeout(() => {
          void closeBrowser()?.catch(fail);
        }, 60000);
        page = await shared.newPage();
        output[index] = await printPdfPage(page, input, origin);
      } catch (error) {
        fail(error);
      } finally {
        clearTimeout(timeout);
        try {
          await page?.close();
        } catch (error) {
          fail(error);
        }
      }
    }
  };
  try {
    await Promise.all(
      Array.from(
        { length: Math.min(PDF_BATCH_CONCURRENCY, inputs.length) },
        worker,
      ),
    );
  } finally {
    // Workers settle before the shared browser closes, including on a render failure.
    try {
      await closeBrowser();
    } catch (error) {
      fail(error);
    }
  }
  if (failed) throw failure;
  return output;
}
