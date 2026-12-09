// @vitest-environment node
import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { buildExamReportPaperHtml } from "@/lib/examReport/paperHtml";
import { pdfDocument } from "@/lib/export/pdfServer";
import {
  V2_FIXTURE_INPUT,
  v2FixtureReport,
} from "@/lib/examReport/v2/fixtures";

/**
 * 성적표 v2 지면 캡처용 — 평소에는 건너뛴다. `EXAM_REPORT_V2_DUMP=<파일>` 을 주면 서버 PDF 와 같은
 * 문서(지어낸 예시 · 다시 보기 켬 · 반 평균 켬)를 그 파일에 쓴다. 캡처는 Chromium 으로 따로 한다.
 * `EXAM_REPORT_V2_DUMP_NOTE=<글>` 은 원장님 한마디(`\n` 은 줄바꿈), `EXAM_REPORT_V2_DUMP_NOTE_LEN=<n>` 은
 * 그 글을 n 자까지 되풀이한다. `EXAM_REPORT_V2_DUMP_SECTIONS=<n>` 은 문항을 n 개 소단원으로 나눈다(1쪽 높이 재기).
 */
const out = process.env.EXAM_REPORT_V2_DUMP;
it.skipIf(!out)("성적표 v2 문서를 파일로 쓴다", async () => {
  const input = structuredClone(V2_FIXTURE_INPUT);
  const sections = Number(process.env.EXAM_REPORT_V2_DUMP_SECTIONS ?? 0);
  if (sections > 0)
    input.current.items = input.current.items.map((q, i) => ({
      ...q,
      section: `소단원 ${(i % sections) + 1} — 이름이 조금 긴 소단원`,
    }));
  const raw = process.env.EXAM_REPORT_V2_DUMP_NOTE?.replace(/\\n/g, "\n");
  const len = Number(process.env.EXAM_REPORT_V2_DUMP_NOTE_LEN ?? 0);
  let note = raw;
  if (raw && len > 0) {
    note = "";
    while (note.length < len) note += raw;
    note = note.slice(0, len);
  }
  const html = await buildExamReportPaperHtml(
    v2FixtureReport(input, note ? { teacherNote: note } : {}),
    {
      format: "V2",
      replay: true,
      average: { averageScore: 17.1, gradedCount: 14 },
    },
  );
  writeFileSync(out!, pdfDocument(html, "http://127.0.0.1:1"));
});
