import { z } from "zod";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { conceptBlankPrintInputSchema } from "@/contracts/conceptBlankPrint.contract";
import { scanDatabase } from "@/lib/concept-blank/scan/database.server";
import {
  scanHttp,
  scanNoStore,
  readScanJson,
  scanRequestActor,
} from "@/lib/concept-blank/scan/http";
import {
  issuePrintBatch,
  readPrintRoster,
  printSetup,
  readPrintBatch,
  requireAssignedPrint,
} from "@/lib/concept-blank/scan/printBatch";
import {
  readPrintRecords,
  listPrintHistory,
} from "@/lib/concept-blank/scan/printRecords";
import { ScanPaperError } from "@/lib/concept-blank/scan/renderQueue";

export const runtime = "nodejs";
export const maxDuration = 300;
const json = (data: unknown, status = 200) =>
  Response.json({ data }, { status, headers: scanNoStore });

async function handleGet(request: Request) {
  return scanHttp(async () => {
    const actor = await scanRequestActor(request, true);
    const params = new URL(request.url).searchParams;
    if (params.get("format") === "css") {
      const id = z.uuidv4().parse(params.get("batch"));
      const copy = z.coerce
        .number()
        .int()
        .positive()
        .max(599)
        .parse(params.get("copy") ?? 1);
      const artifact = await readPrintBatch(
        actor,
        id,
        "student",
        scanDatabase,
        copy,
      );
      const { browserScanCss } =
        await import("@/lib/concept-blank/scan/fonts.server");
      return new Response(browserScanCss(artifact), {
        headers: {
          ...scanNoStore,
          "Content-Type": "text/css; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    return json(await printSetup(actor, scanDatabase));
  });
}
const action = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("roster"), classId: z.uuid() }),
  z.strictObject({
    action: z.literal("history"),
    q: z.string().max(100),
    offset: z.number().int().min(0).max(1_000_000),
  }),
  z.strictObject({ action: z.literal("records"), id: z.uuidv4() }),
  z.strictObject({
    action: z.literal("issue"),
    input: conceptBlankPrintInputSchema,
  }),
]);
async function handlePost(request: Request) {
  return scanHttp(async () => {
    const actor = await scanRequestActor(request, true);
    const input = action.parse(await readScanJson(request, 1_500_000));
    if (input.action === "history")
      return json(
        await listPrintHistory(actor, scanDatabase, input.q, input.offset),
      );
    if (input.action === "records")
      return json(await readPrintRecords(actor, input.id, scanDatabase));
    if (input.action === "roster")
      return json(await readPrintRoster(actor, input.classId, scanDatabase));
    requireAssignedPrint(actor.id);
    const origin = new URL(
      process.env.AUTH_URL || process.env.NEXTAUTH_URL || request.url,
    ).origin;
    const { getConceptBlankBankForSections } =
      await import("@/lib/concept-blank/bank/runtime");
    return json(
      await issuePrintBatch(actor, input.input, {
        db: scanDatabase,
        bank: (selection) => getConceptBlankBankForSections(selection.sections),
        render: async (draft) => {
          try {
            const { renderPrintBatch } =
              await import("@/lib/concept-blank/scan/printRender.server");
            return await renderPrintBatch(draft, origin);
          } catch (error) {
            if (error instanceof ScanPaperError) throw error;
            throw new ScanPaperError(
              "학생지 배치와 이름 길이를 확인해 주세요. 준비한 지면은 저장하지 않았습니다.",
            );
          }
        },
      }),
      201,
    );
  });
}
export const GET = withErrorLog(
  "/api/concept-blank/scan/print-batches",
  handleGet,
  { metadataOnly: true },
);
export const POST = withErrorLog(
  "/api/concept-blank/scan/print-batches",
  handlePost,
  { metadataOnly: true },
);
