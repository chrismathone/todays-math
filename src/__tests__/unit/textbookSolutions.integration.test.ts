// @vitest-environment node
import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { launchExportBrowser } from "@/lib/export/pdfServer";
import { contentHash, snapshotHash } from "@/lib/textbook/hash.server";
import {
  renderTextbookChunk,
  renderSolutionsPdf,
} from "@/lib/textbook/render/server";
import { SYNTHETIC_ORIGIN, textbookFixture } from "../helpers/textbookFixture";

it("권두 정답표와 본문의 쪽 참조는 배치 ID를 따르고 대표예제 풀이와 QR은 싣지 않는다", async () => {
  const browser = await launchExportBrowser();
  try {
    const exchange = textbookFixture(2, 2);
    exchange.units[0]!.sections[1]!.startPolicy = "continue";
    exchange.items[0]!.learningStage = "worked-example";
    exchange.items[2]!.learningStage = "written";
    exchange.items[3]!.snapshotId = exchange.items[1]!.snapshotId;
    exchange.items[3]!.displayNumber = exchange.items[1]!.displayNumber;
    const snapshot = exchange.snapshots[1]!;
    snapshot.payload.solution = String.raw`$\frac{17}{22}$$=0.7\dot{7}\dot{2}$이므로 순환소수입니다.`;
    snapshot.contentHash = contentHash(snapshot.payload);
    snapshot.snapshotHash = snapshotHash(snapshot);
    const sectionIndices = [0, 1];
    const base = {
      exchange,
      browser,
      officialOrigin: SYNTHETIC_ORIGIN,
      readAsset: async () => {
        throw new Error("그림이 없는 표본입니다.");
      },
      mode: "draft" as const,
    };
    const student = await renderTextbookChunk({
      ...base,
      sectionIndices,
      firstPhysicalPageIndex: 1,
      variant: "student",
    });
    const options = {
      ...base,
      studentChunks: [{ sectionIndices, pages: student.pages }],
    };
    const result = await renderSolutionsPdf(options);
    expect(result.pages[0]?.kind).toBe("cover");
    expect(result.pages[1]?.sectionTitle).toBe("빠른 정답표");
    expect(result.qrChecks).toEqual([]);
    expect(result.html).not.toContain("data-qr-id=");
    expect(result.html).not.toContain("비공개 해설 0");
    expect(result.html).not.toContain("비공개 정답 0");
    expect(result.html).toContain('class="tb-solutions-wide"');
    expect(result.html).toContain("이므로 순환소수입니다.");
    for (const { itemId, printedPageLabel } of student.pageMap) {
      const item = result.html.match(
        new RegExp('data-solution-item="' + itemId + '"[^>]*'),
      );
      expect(item?.[0]).toContain(
        'data-student-label="' + printedPageLabel + '"',
      );
    }
    await expect(
      renderSolutionsPdf({
        ...options,
        studentChunks: [{ sectionIndices, pages: student.pages.slice(0, 1) }],
      }),
    ).rejects.toThrow();
  } finally {
    await browser.close();
  }
}, 60_000);
