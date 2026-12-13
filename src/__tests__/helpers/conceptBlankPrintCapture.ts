import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import sharp from "sharp";
import jsQR from "jsqr";
import { readPrintBatch } from "@/lib/concept-blank/scan/printBatch";
import { withPage } from "@/lib/concept-blank/scan/paperPage.server";
import {
  beginScanSubmission,
  addScanPhoto,
  getScanSubmission,
} from "@/lib/concept-blank/scan/submission";
import { runScanJobAndQueue } from "@/lib/concept-blank/scan/queue";
import { beginScanJob } from "@/lib/concept-blank/scan/jobs";
import {
  startScanNameCapture,
  runScanNameCapture,
} from "@/lib/concept-blank/scan/nameCapture";
import { scanConfig, type ScanModel } from "@/lib/concept-blank/scan/model";
import type { ScanPhotoStorage } from "@/lib/concept-blank/scan/storage.server";
import type { ScanDatabase } from "@/lib/concept-blank/scan/database";

/** 인쇄 자료를 모의 촬영한다. 사진 저장과 모델만 대역으로 두고 답안·연결·첫 공개까지 확인한다. */
export async function checkPrintedSubmission(
  db: ScanDatabase,
  teacher: { kind: "teacher"; id: string },
  batch: string,
  origin: string,
) {
  const responses: { name: boolean; qr: boolean; assigned: boolean }[] = [];
  const model: ScanModel = async (request) => {
    if (request.operation !== "read" || !request.imageDataUrl)
      throw Error("이 시험에는 답 판독만 있습니다.");
    const bytes = Buffer.from(request.imageDataUrl.split(",")[1], "base64");
    const { data, info } = await sharp(bytes)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const hasName = request.prompt.includes("written_name");
    responses.push({
      name: hasName,
      qr: !!jsQR(new Uint8ClampedArray(data), info.width, info.height),
      assigned: !!request.promptVersion?.includes("assigned"),
    });
    const { slots } = JSON.parse(request.prompt.split("\n").at(-1)!);
    return JSON.stringify({
      ...(hasName ? { written_name: { text: "나도윤", status: "read" } } : {}),
      slots: slots.map(({ id }: { id: string }) => ({
        id,
        status: "unreadable",
        text: "",
      })),
    });
  };
  const data = new Map<string, Buffer>();
  const storage: ScanPhotoStorage = {
    bucket: "local",
    upload: async (k, b) => {
      data.set(k, Buffer.from(b));
    },
    read: async (k) => data.get(k)!,
    remove: async (k) => {
      data.delete(k);
    },
    signedUrl: async () => {
      throw Error("외부 저장소를 열지 않습니다.");
    },
  };
  const deps = {
    db,
    storage,
    origin,
    model: () => model,
    config: scanConfig({}),
    gradeAfterRead: true,
  };
  const copies = await db.query<{ id: string; sheet: string; ordinal: number }>(
    `SELECT id, printed_sheet_id AS sheet,ordinal FROM concept_blank_print_assignment WHERE batch_id=$1::uuid AND ordinal IN (1,3) ORDER BY ordinal`,
    [batch],
  );
  expect(copies).toHaveLength(2);
  for (const copy of copies) {
    const fixed = copy.ordinal === 1;
    const artifact = await readPrintBatch(
      teacher,
      batch,
      "student",
      db,
      copy.ordinal,
    );
    const photos = await withPage(artifact, async (page) => {
      await page.setViewport({
        width: 872,
        height: 1200,
        deviceScaleFactor: 2,
      });
      await page.addStyleTag({
        content:
          "body{background:#d6d9df;margin:0;display:flex;flex-direction:column;padding:38px;gap:80px}",
      });
      const offsets = await page.evaluate(() =>
        [...document.querySelectorAll("[data-print-page]")].map((el) =>
          Math.round(el.getBoundingClientRect().top - 38),
        ),
      );
      const images = [];
      for (const y of offsets) {
        const bytes = await page.screenshot({
          clip: { x: 0, y, width: 872, height: 1200 },
          captureBeyondViewport: true,
        });
        images.push(
          "data:image/png;base64," + Buffer.from(bytes).toString("base64"),
        );
      }
      return images;
    });
    const payload = {
      requestId: randomUUID(),
      printedSheetId: copy.sheet,
      assignmentId: copy.id,
    };
    let submission: string;
    if (fixed) {
      submission = (await beginScanSubmission(teacher, payload, db)).id;
    } else {
      const capture = await startScanNameCapture(
        teacher,
        { ...payload, imageDataUrl: photos.shift()! },
        deps,
      );
      await runScanNameCapture({ id: capture.id, jobId: capture.jobId! }, deps);
      submission = capture.id;
    }
    const view = () => getScanSubmission(teacher, submission, db);
    for (const imageDataUrl of photos) {
      const { revision } = await view();
      await addScanPhoto(teacher, submission, { revision, imageDataUrl }, deps);
    }
    const state = await view();
    expect(state.photos).toHaveLength(artifact.pages.length);
    expect(state.student.name).toBe(fixed ? "강하린" : "나도윤");
    await runScanJobAndQueue(
      await beginScanJob(
        teacher,
        submission,
        { kind: "read", revision: state.revision },
        db,
      ),
      deps,
    );
    const result = await view();
    expect(result.lastError).toBeNull();
    expect(result.state).toBe("graded");
    expect(result.grades.length).toBeGreaterThan(0);
    expect(result.writtenName?.text ?? null).toBe(fixed ? null : "나도윤");
    expect(
      await db.query(
        "SELECT student_link_method AS method FROM concept_blank_scan_submission_context WHERE submission_id=$1::uuid",
        [submission],
      ),
    ).toEqual([{ method: fixed ? "assigned-qr" : "name-exact" }]);
    expect(responses.splice(0)).toEqual(
      artifact.pages.map((_, i) => ({
        name: !fixed && i === 0,
        assigned: fixed || i > 0,
        qr: false,
      })),
    );
  }
}
