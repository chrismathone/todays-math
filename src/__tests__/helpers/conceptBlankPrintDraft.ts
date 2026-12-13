import type { PrintDraft } from "@/lib/concept-blank/scan/printBatch";
import type { ScanIssuedLayout } from "@/contracts/conceptBlankScanIssued.contract";
import { renderPrintBatch } from "@/lib/concept-blank/scan/printRender.server";
/** 실제 조판·QR과 같은 경로에서 Chromium의 좌표값만 대역으로 둔다. 기하 검사는 별도 520쪽 시험이 맡는다. */
export const renderDraft = (draft: PrintDraft) =>
  renderPrintBatch(draft, "https://math.example.test", async (papers) =>
    papers.map(({ artifact, snapshot }): ScanIssuedLayout => ({
      version: 1,
      pages: artifact.pages.map(({ part, number }) =>
        part === "key"
          ? { part, number, width: 210, height: 297, slots: [] }
          : {
              part,
              width: 210,
              height: 297,
              markers: [
                { id: "tl", x: 6.5, y: 6.5 },
                { id: "tr", x: 203.5, y: 6.5 },
                { id: "br", x: 203.5, y: 290.5 },
                { id: "bl", x: 6.5, y: 290.5 },
              ],
              qr: { x: 175, y: 10, width: 20, height: 20 },
              number,
              questions: undefined,
              classBox: { x: 154, y: 18, width: 10, height: 4 },
              slots: snapshot.pages[number - 1].slots.map((slot, i) => ({
                slotId: slot.id,
                box: { x: 30, y: 45 + 10 * i, width: 140, height: 8 },
              })),
            },
      ),
    })),
  );
