/**
 * 서버 PDF 경로 그대로(`buildExamReportPaperHtml` → `buildPdf`) 글 기호 한마디의 성적표 PDF 를 만든다.
 * pdf.spec.ts 가 부른다 — Playwright 시험 프로세스는 JSX 를 자기 방식으로 바꿔 서버 렌더를 못 해서 따로 띄운다.
 *
 *     npx tsx --require ./e2e/exam-report-v2-note/server-only-stub.cjs e2e/exam-report-v2-note/symbols-pdf.ts <origin> <출력.pdf> <한마디>
 */
import { writeFileSync } from "node:fs";
import { buildExamReportPaperHtml } from "../../src/lib/examReport/paperHtml";
import { v2FixtureReport } from "../../src/lib/examReport/v2/fixtures";
import { buildPdf } from "../../src/lib/export/pdfServer";

const [origin, out, note] = process.argv.slice(2);
void (async () => {
  const payload = await buildExamReportPaperHtml(
    v2FixtureReport(undefined, { teacherNote: note }),
    { format: "V2" },
  );
  writeFileSync(out, await buildPdf(payload, origin));
})();
