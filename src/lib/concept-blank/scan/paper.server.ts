import "server-only";
import { createHash } from "node:crypto";
import QRCode from "qrcode";
import type {
  ConceptBlankBank,
  ConceptBlankSelection,
} from "@/contracts/conceptBlank.contract";
import {
  scanPaperArtifactSchema,
  type ScanPaperArtifact,
} from "@/contracts/conceptBlankScanIssued.contract";
import { issuedPaperPages } from "@/components/concept-blank/IssuedPaper";
import {
  planSheet,
  sheetHasContent,
} from "@/components/concept-blank/paper/paginate";
import { composeSheets } from "../compose";
import { createScanSnapshot } from "./snapshot";
import type { PaperIdentity } from "@/components/concept-blank/paper/PaperParts";
import { matchScanLayout, scanQrUrl, studentScanQr } from "./layout";
import { scanPaperCss } from "./paperCss.server";
import { measureScanPaper } from "./paperMeasure";
import { withPage } from "./paperPage.server";
import { ScanPaperError } from "./renderQueue";
import { scanFontFingerprint } from "./fonts.server";
export { scanPaperDocument } from "./paperDocument";

/** Reuse only identical frozen content/layout/font editions, including the QR origin. */
export function scanPublicationEdition(
  selection: ConceptBlankSelection,
  bank: ConceptBlankBank,
  origin: string,
) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        "scan-paper-v5",
        createScanSnapshot(selection, bank),
        scanPaperCss(),
        scanFontFingerprint(),
        origin,
      ]),
    )
    .digest("hex");
}

type PrintInput = {
  id: string;
  selection: ConceptBlankSelection;
  bank: ConceptBlankBank;
  origin: string;
};
export async function prepareScanPaper(
  input: PrintInput & {
    assignmentId?: string;
    identity?: PaperIdentity;
    variant?: boolean;
    studentOnly?: boolean;
  },
) {
  const snapshot = createScanSnapshot(input.selection, input.bank, {
    variant: input.variant,
  });
  const sheets = composeSheets(input.selection, input.bank).filter(
    sheetHasContent,
  );
  const { renderToStaticMarkup } = await import("react-dom/server");
  const pages: ScanPaperArtifact["pages"] = [];
  for (const part of ["student", "key"] as const) {
    if (input.studentOnly && part === "key") continue;
    const count = sheets.reduce(
      (sum, sheet) => sum + planSheet(sheet)[part].length,
      0,
    );
    // 채점표에는 QR을 싣지 않는다(원장님 2026-11-25 — 촬영 대상이 아니다).
    const qr = await Promise.all(
      Array.from({ length: part === "student" ? count : 0 }, async (_, i) => {
        const url = scanQrUrl(
          input.origin,
          studentScanQr(input.id, i + 1, input.assignmentId),
        );
        return {
          url,
          dataUrl: await QRCode.toDataURL(url, {
            errorCorrectionLevel: "M",
            margin: 4,
            scale: 6,
          }),
        };
      }),
    );
    const nodes = issuedPaperPages({
      sheets,
      identity: input.identity,
      part,
      code: snapshot.sheetCode ?? undefined,
      qr,
    });
    pages.push(
      ...nodes.map((node, i) => ({
        part,
        number: i + 1,
        html: renderToStaticMarkup(node),
      })),
    );
  }
  const artifact = scanPaperArtifactSchema.parse({
    version: 1,
    css: scanPaperCss(),
    fontFingerprint: scanFontFingerprint(),
    pages,
  });
  return { snapshot, artifact };
}

export async function renderScanPaper(input: PrintInput) {
  const { snapshot, artifact } = await prepareScanPaper(input);
  const measured = await withPage(artifact, (page) =>
    page.evaluate(measureScanPaper, snapshot),
  );
  // Subpixel rounding up to one CSS pixel is a measurement tolerance, never a clipped text allowance.
  if (measured.overflow.some((px) => px > 1))
    throw new ScanPaperError(
      `발행 지면의 본문이 넘칩니다(최대 ${Math.max(...measured.overflow).toFixed(1)}px). 문항 수를 줄여 다시 발행해 주세요.`,
    );
  const layout = matchScanLayout(snapshot, measured.layout);
  const artifactSha256 = createHash("sha256")
    .update(JSON.stringify(artifact))
    .digest("hex");
  return {
    snapshot,
    layout,
    artifact,
    artifactSha256,
    overflow: measured.overflow,
  };
}

/** QA/authorized PDF export of the already frozen artifact; no paid model and no network assets. */
export async function scanPaperPdf(artifact: ScanPaperArtifact) {
  return withPage(artifact, (page) =>
    page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
    }),
  );
}
