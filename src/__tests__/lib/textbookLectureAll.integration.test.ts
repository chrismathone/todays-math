// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { launchExportBrowser } from "@/lib/export/pdfServer";
import { reservePublish } from "@/lib/textbook/publish/reserve";
import {
  planTextbookChunks,
  renderSolutionsPdf,
  renderTextbookChunk,
} from "@/lib/textbook/render/server";
import type { StudentSolutionChunk } from "@/lib/textbook/render/solutions";
import { quickCreateSemester } from "@/lib/textbook/server/quickCreate";
import {
  lectureWorld,
  type LectureWorld,
} from "../helpers/textbookLectureChecks";
import { fakeHash } from "../helpers/textbookPglite";
import { TEST_ORIGIN } from "../helpers/textbookServerWorld";
import { codexRenderer } from "@/lib/textbook/publish/codexRenderer";
import { publishDeps } from "@/lib/textbook/publish/deps.server";

const run = process.env.TEXTBOOK_PDF_TEST === "1";
let w: LectureWorld;
let browser: Awaited<ReturnType<typeof launchExportBrowser>>;
const groups = new Map<string, string[]>();

beforeAll(async () => {
  if (!run) return;
  w = await lectureWorld();
  const order = await w.db.query<{ code: string }>(
    "SELECT problem_code_prefix AS code FROM unit ORDER BY order_index, id",
  );
  for (const { code } of order) {
    const lecture = w.batch.lectures.find((entry) => entry.unitCode === code);
    if (!lecture) continue;
    await w.post(lecture.id);
    const key = lecture.grade + "-" + quickCreateSemester(lecture);
    groups.set(key, [...(groups.get(key) ?? []), lecture.id]);
  }
  expect([...groups.values()].flat()).toHaveLength(130);
  expect(w.batch.stats.problems).toBe(400);
  vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
  browser = await launchExportBrowser();
}, 120_000);

afterAll(async () => {
  vi.unstubAllEnvs();
  await browser?.close();
  await w?.pg.close();
});

describe.skipIf(!run)(
  "130차시의 확인 문제 400개를 실제 글꼴과 그림으로 조판",
  () => {
    it.each(["중1-1", "중1-2", "중2-1", "중2-2", "중3-1", "중3-2"])(
      "%s 학생용과 교사용의 배치 일치 · 별책 풀이 누락 없음",
      async (key) => {
        const ids = groups.get(key)!;
        const { editionId, exchange: draft } = await w.make(
          ids[0],
          ["cover", "unitIntro"],
          1,
          ids.at(-1),
        );
        const requestId = randomUUID();
        const deps = {
          ...publishDeps(codexRenderer),
          officialOrigin: TEST_ORIGIN,
          publicationContract: 2 as const,
        };
        await reservePublish(
          w.db,
          w.actor,
          editionId,
          { requestId, expectedRevision: draft.edition.revision },
          fakeHash(requestId),
          deps,
        );
        const exchange = await w.read(editionId);
        expect(exchange.qrTargets).toHaveLength(ids.length);
        expect(exchange.items).toHaveLength(
          ids.reduce((sum, id) => sum + w.unit(id).rows.length, 0),
        );
        const blobs = await w.db.query<{ sha256: string; bytes: Uint8Array }>(
          "SELECT sha256, bytes FROM textbook_blob",
        );
        const readAsset = async (id: string) => {
          const asset = exchange.assets.find((a) => a.assetId === id)!;
          return blobs.find((b) => b.sha256 === asset.sha256)!.bytes;
        };
        const base = {
          exchange,
          browser,
          readAsset,
          officialOrigin: TEST_ORIGIN,
        };
        const studentChunks: StudentSolutionChunk[] = [];
        let firstPhysicalPageIndex = 1,
          codes = 0;
        for (const sectionIndices of planTextbookChunks(exchange, 4, {
          draftPageFlow: false,
        })) {
          const options = { ...base, sectionIndices, firstPhysicalPageIndex };
          const student = await renderTextbookChunk({
            ...options,
            variant: "student",
          });
          const teacher = await renderTextbookChunk({
            ...options,
            variant: "teacher",
            studentPages: student.pages,
          });
          expect(teacher.nextPhysicalPageIndex).toBe(
            student.nextPhysicalPageIndex,
          );
          expect(teacher.qrChecks).toEqual(student.qrChecks);
          expect(student.html.includes('tb-teacher-answer" aria-label')).toBe(
            false,
          );
          expect(
            [...teacher.issues, ...student.issues].filter(
              (issue) => issue.severity === "error",
            ),
          ).toEqual([]);
          studentChunks.push({ sectionIndices, pages: student.pages });
          firstPhysicalPageIndex = student.nextPhysicalPageIndex;
          codes += student.qrChecks.length;
        }
        expect(codes).toBe(ids.length);
        const solutions = await renderSolutionsPdf({ ...base, studentChunks });
        expect(solutions.qrChecks).toHaveLength(0);
        expect(solutions.html.includes("data-qr-id=")).toBe(false);
        expect(solutions.html.match(/data-solution-item="/g)?.length).toBe(
          exchange.items.length,
        );
      },
      360_000,
    );
  },
);
