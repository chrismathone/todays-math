import "server-only";

import { launchExportBrowser } from "@/lib/export/pdfServer";

export async function waitForTextbookRender<T>(
  signal: AbortSignal,
  render: () => Promise<T>,
): Promise<T> {
  signal.throwIfAborted();
  let abort!: () => void;
  const cancelled = new Promise<never>((_, reject) => {
    abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
  });
  try {
    return await Promise.race([cancelled, render()]);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}

export function launchTextbookBrowser(signal: AbortSignal) {
  return waitForTextbookRender(signal, async () => {
    const browser = await launchExportBrowser();
    if (signal.aborted) {
      await browser.close().catch(() => undefined);
      signal.throwIfAborted();
    }
    return browser;
  });
}

export function textbookRenderTimedOut(error: unknown): boolean {
  return error instanceof Error && error.name === "TimeoutError";
}
