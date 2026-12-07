import fs from "fs";
import { ExamPromptBuilder } from "@/lib/exam-analysis/prompt-builder";
import { toExamSubjectKey } from "@/lib/exam-analysis/subject";
const { papers } = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const p = papers.find((x: { id: string }) => x.id.endsWith(process.argv[3]));
const r = ExamPromptBuilder.build({
  subject: toExamSubjectKey(p.subject),
  grade_level: p.grade,
  unit: p.unit,
  category: p.category,
  exam_scope: p.examScope?.topics ?? null,
  paper_type: p.examType,
  has_essay: true,
} as never);
fs.writeFileSync(process.argv[4], r.combined_prompt);
