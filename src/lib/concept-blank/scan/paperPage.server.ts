import "server-only";
import type { Page } from "puppeteer-core";
import type { ScanPaperArtifact } from "@/contracts/conceptBlankScanIssued.contract";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { scanFontCss, scanFontFingerprint } from "./fonts.server";
import { measureScanPaper } from "./paperMeasure";
import { scanPaperDocument } from "./paperDocument";
import { createScanRenderQueue, ScanPaperError } from "./renderQueue";

/*
 * 저장된 지면 HTML 을 Chromium 한 쪽에 띄우는 일 — 발행(`paper.server.ts`)과 옛 지면 다시 재기가 같이 쓴다.
 * React 지면 부품을 들이지 않는다(스크립트가 tsx 로 부를 수 있게).
 */
// Keeps our renderer to one Chromium per process. No database lock spans rendering.
const renderQueue = createScanRenderQueue();
export async function withPage<T>(
  artifact: ScanPaperArtifact,
  run: (page: Page) => Promise<T>,
) {
  if (
    artifact.fontFingerprint &&
    artifact.fontFingerprint !== scanFontFingerprint()
  )
    throw new ScanPaperError("저장된 지면의 글꼴 판을 확인해야 합니다.");
  return renderQueue(async (signal) => {
    let browser: Awaited<ReturnType<typeof launchExportBrowser>> | undefined;
    try {
      browser = await launchExportBrowser();
      signal.throwIfAborted();
      signal.addEventListener(
        "abort",
        () => {
          void browser?.close().catch(() => undefined);
        },
        { once: true },
      );
      const page = await browser.newPage();
      await page.setJavaScriptEnabled(false);
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        void (/^(data:|about:blank)/.test(request.url())
          ? request.continue()
          : request.abort());
      });
      await page.emulateMediaType("print");
      await page.setContent(
        scanPaperDocument(
          artifact.fontFingerprint
            ? { ...artifact, css: scanFontCss("embedded") + artifact.css }
            : artifact,
        ),
        { waitUntil: "load" },
      );
      await page.evaluate(async () => {
        await Promise.all(
          ["Noto Serif KR", "Pretendard"].flatMap((family) =>
            [400, 700, 800].map(async (weight) => {
              if (
                !(
                  await document.fonts.load(
                    `${weight} 16px "${family}"`,
                    "가힣국문수학9A",
                  )
                ).length
              )
                throw new Error("발행 글꼴을 읽지 못했습니다.");
            }),
          ),
        );
        await document.fonts.ready;
        await Promise.all([...document.images].map((img) => img.decode()));
      });
      return await run(page);
    } catch (error) {
      if (signal.aborted) throw signal.reason;
      throw error;
    } finally {
      await browser?.close();
    }
  });
}

/**
 * 저장된 지면을 그대로 다시 잰다 — 번호 자리를 재기 전에 발행한 지면의 문항 번호 자리를 곁 표에 적을 때(2026-12-04).
 * 같은 HTML · 글꼴이라 답 칸 자리도 같게 나와야 한다 — 다르면 쓰지 않는다(적는 쪽이 견준다).
 */
export function measureIssuedScanArtifact(
  artifact: ScanPaperArtifact,
  snapshot: Parameters<typeof measureScanPaper>[0],
) {
  return withPage(artifact, async (page) => {
    // tsx(esbuild)로 부르면 함수에 `__name` 도우미가 붙는다 — 페이지에는 없다. Next 빌드는 붙이지 않는다.
    await page.evaluate("globalThis.__name = globalThis.__name || ((f) => f)");
    return page.evaluate(measureScanPaper, snapshot);
  });
}
