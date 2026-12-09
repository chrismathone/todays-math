// @vitest-environment node
import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { buildExamReportPaperHtml } from "@/lib/examReport/paperHtml";
import { pdfDocument } from "@/lib/export/pdfServer";
import { v2FixtureReport } from "@/lib/examReport/v2/fixtures";

/**
 * 성적표 v2 지면 캡처용 — 평소에는 건너뛴다. `EXAM_REPORT_V2_DUMP=<파일>` 을 주면 서버 PDF 와 같은
 * 문서(지어낸 예시 · 다시 보기 켬 · 반 평균 켬)를 그 파일에 쓴다. 캡처는 Chromium 으로 따로 한다.
 */
const out = process.env.EXAM_REPORT_V2_DUMP;
it.skipIf(!out)("성적표 v2 문서를 파일로 쓴다", async () => {
  const input = await buildExamReportPaperHtml(v2FixtureReport(), {
    format: "V2",
    replay: true,
    average: { averageScore: 17.1, gradedCount: 14 },
  });
  writeFileSync(out!, pdfDocument(input, "http://127.0.0.1:1"));
});
