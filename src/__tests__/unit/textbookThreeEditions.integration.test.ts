// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { launchExportBrowser } from "@/lib/export/pdfServer";
import { contentHash, snapshotHash } from "@/lib/textbook/hash.server";
import { renderTextbookChunk } from "@/lib/textbook/render/server";
import { textbookFixture, SYNTHETIC_ORIGIN } from "../helpers/textbookFixture";

const readAsset = async () => {
  throw new Error("예상하지 않은 자산 요청");
};

describe("교재 지면 3종의 실제 조판", () => {
  it("교사용은 학생용 배치와 QR을 그대로 두고 응답 자리와 표지만 바꾼다", async () => {
    const browser = await launchExportBrowser();
    try {
      const exchange = textbookFixture(1, 2);
      const section = exchange.units[0]!.sections[0]!;
      section.blocks.push({
        blockId: "cloze-test",
        kind: "concept-recall",
        phase: "keywords",
        markdown: "정수의 절댓값은 [[교사용빈칸]]입니다.",
        showRepetitionChecks: false,
      });
      const input = {
        exchange,
        browser,
        readAsset,
        officialOrigin: SYNTHETIC_ORIGIN,
        mode: "draft" as const,
        draftPageFlow: false,
        sectionIndices: [0],
        firstPhysicalPageIndex: 1,
      };
      const student = await renderTextbookChunk({
        ...input,
        variant: "student",
      });
      const teacher = await renderTextbookChunk({
        ...input,
        variant: "teacher",
        studentPages: student.pages,
      });
      expect(teacher.pages).toEqual(student.pages);
      expect(teacher.pageMap).toEqual(student.pageMap);
      expect(teacher.qrPlacements).toEqual(student.qrPlacements);
      expect(student.html).not.toContain("비공개 정답");
      expect(student.html).not.toContain("교사용빈칸");
      expect(teacher.html).toContain(
        'class="tb-cover-edition tb-cover-teacher">교사용',
      );
      expect(teacher.html).toContain('class="tb-teacher-answer"');
      expect(teacher.html).toContain("비공개 정답");
      expect(teacher.html).toContain("교사용빈칸");
      expect(teacher.html).not.toContain("비공개 해설");
      expect(
        teacher.html.match(/<aside class="tb-edge-tab".*?<\/aside>/g),
      ).toEqual(student.html.match(/<aside class="tb-edge-tab".*?<\/aside>/g));
      expect(
        teacher.html.match(/<footer class="tb-footer".*?<\/footer>/g),
      ).toEqual(student.html.match(/<footer class="tb-footer".*?<\/footer>/g));
    } finally {
      await browser.close();
    }
  }, 60_000);

  it.each([
    [
      "J20107-A03-004",
      String.raw`4x-\left[2x+4y-4-\left\{-4x+4y-2-3\left(-3x+5y+2\right)\right\}\right]`,
    ],
    [
      "J20107-A03-007",
      String.raw`2a-\left[-3a-2b+2-\left\{-4a-2b+2-3\left(-4a+2b+2\right)\right\}\right]`,
    ],
  ])(
    "%s의 겹괄호 식이 학생용 한 열에 들어간다",
    async (_code, formula) => {
      const browser = await launchExportBrowser();
      try {
        const exchange = textbookFixture(1, 1);
        const item = exchange.items[0]!;
        item.layout.columnSpan = 1;
        item.qrTargetId = null;
        exchange.qrTargets = [];
        exchange.config.print.outerMarginMm = 13;
        exchange.config.schoolLevel = "middle";
        exchange.config.grade = 2;
        const snapshot = exchange.snapshots[0]!;
        snapshot.payload.content = "다음 식을 계산하시오.\n$" + formula + "$";
        snapshot.contentHash = contentHash(snapshot.payload);
        snapshot.snapshotHash = snapshotHash(snapshot);
        const result = await renderTextbookChunk({
          exchange,
          browser,
          readAsset,
          officialOrigin: SYNTHETIC_ORIGIN,
          mode: "draft",
          draftPageFlow: false,
          sectionIndices: [0],
          firstPhysicalPageIndex: 1,
          variant: "student",
        });
        expect(result.pageMap).toHaveLength(1);
      } finally {
        await browser.close();
      }
    },
    60_000,
  );
});
