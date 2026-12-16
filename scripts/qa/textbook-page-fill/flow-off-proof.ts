// node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/flow-off-proof.ts
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { sha256 } from "@/lib/textbook/hash.server";
import { renderTextbookChunk } from "@/lib/textbook/render/server";
import { qaDraftPageFlow as draftPageFlow } from "../textbook/draft-page-flow";
import { controlCases, localFixture } from "./fixtures";

/** Chromium writes its current wall clock in both metadata fields. Keep byte offsets intact. */
function normalizeClock(pdf: Uint8Array) {
  return Buffer.from(
    Buffer.from(pdf)
      .toString("latin1")
      .replace(/\/(CreationDate|ModDate) \(D:\d{14}/g, "/$1 (D:00000000000000"),
    "latin1",
  );
}

async function main() {
  assert(!draftPageFlow, "Run with textbook page flow off");
  const browser = await launchExportBrowser();
  const fixture = await localFixture();
  try {
    const { exchange, readAsset } = await fixture.assemble(
      controlCases.find((spec) => spec.id === "practice-2")!,
    );
    const rendered = await renderTextbookChunk({
      exchange,
      readAsset,
      browser,
      officialOrigin: "https://textbook.invalid",
      mode: "draft",
      draftPageFlow,
      variant: "student",
      sectionIndices: [0],
      firstPhysicalPageIndex: 1,
    });
    const legacy = await readFile(
      "output/pdf/textbook-page-fill-20261216/practice-2/chunk-1.pdf",
    );
    const previous = sha256(normalizeClock(legacy));
    const current = sha256(normalizeClock(rendered.pdf));
    assert.equal(current, previous);
    console.log(`기존 PDF와 날짜 메타데이터 외 바이트 동일: ${current}`);
  } finally {
    await browser.close();
    await fixture.close();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
