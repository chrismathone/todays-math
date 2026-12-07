// BENCH: re-run the production analysis pipeline (analyzeExam + prompt builder) on stored exam PDFs.
// Usage: BENCH_VENDOR=anthropic|gemini npx tsx bench/run.ts <outDir> [paperIdSuffix ...]
import fs from "fs";
import { AsyncLocalStorage } from "async_hooks";
const als = new AsyncLocalStorage<unknown[]>();
(globalThis as unknown as { __benchALS: unknown }).__benchALS = als;
import path from "path";
import { analyzeExam } from "@/lib/exam-analysis/ai-engine";
import { ExamPromptBuilder } from "@/lib/exam-analysis/prompt-builder";
import type { ExamContext } from "@/lib/exam-analysis/types";
import { toExamSubjectKey } from "@/lib/exam-analysis/subject";

const DATA = path.resolve(__dirname, "../../data");
const outDir = path.resolve(process.argv[2]);
const only = process.argv.slice(3);
const CONC = Number(process.env.BENCH_CONC || 3);
fs.mkdirSync(outDir, { recursive: true });

type Paper = {
  id: string;
  tenant: string | null;
  subject: string;
  grade: string;
  category: string | null;
  unit: string | null;
  examScope: unknown;
  examType: string;
  fileUrls: string;
  fileType: string;
};
const { papers } = JSON.parse(
  fs.readFileSync(path.join(DATA, "papers.json"), "utf8"),
) as { papers: Paper[] };

function context(p: Paper): ExamContext {
  const scopeRaw = p.examScope;
  let examScopeArr: string[] | null = null;
  let examYear: number | null = null;
  let examSemester: number | null = null;
  let examCategory: "MIDTERM" | "FINAL" | "MOCK" | "OTHER" | null = null;
  if (Array.isArray(scopeRaw)) examScopeArr = scopeRaw as string[];
  else if (scopeRaw && typeof scopeRaw === "object") {
    const obj = scopeRaw as Record<string, unknown>;
    if (Array.isArray(obj.topics)) examScopeArr = obj.topics as string[];
    if (typeof obj.examYear === "number") examYear = obj.examYear;
    if (typeof obj.examSemester === "number") examSemester = obj.examSemester;
    if (typeof obj.examCategory === "string") {
      const c = obj.examCategory.toUpperCase();
      if (c === "MIDTERM" || c === "FINAL" || c === "MOCK" || c === "OTHER")
        examCategory = c;
    }
  }
  return {
    subject: toExamSubjectKey(p.subject),
    grade_level: p.grade,
    unit: p.unit,
    category: p.category,
    exam_scope: examScopeArr,
    paper_type: p.examType,
    has_essay: true,
    exam_year: examYear,
    exam_semester: examSemester,
    exam_category: examCategory,
  } as ExamContext;
}

async function runOne(p: Paper) {
  const out = path.join(outDir, `${p.id}.json`);
  if (fs.existsSync(out)) return;
  const files = fs
    .readdirSync(path.join(DATA, "files"))
    .filter((f) => f.startsWith(p.id + "-"))
    .sort();
  if (!files.length) return;
  const images = files.map((f) =>
    fs.readFileSync(path.join(DATA, "files", f)).toString("base64"),
  );
  const ctx = context(p);
  const prompt = await ExamPromptBuilder.buildWithDbContext(ctx);
  const t0 = Date.now();
  const calls: unknown[] = [];
  let result: unknown = null;
  let error: string | null = null;
  try {
    result = await als.run(calls, () =>
      analyzeExam(
        images,
        p.fileType === "pdf" ? "application/pdf" : "",
        prompt.combined_prompt,
        undefined,
        undefined,
        ctx.subject,
      ),
    );
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const ms = Date.now() - t0;
  fs.writeFileSync(
    out,
    JSON.stringify(
      {
        paperId: p.id,
        vendor: process.env.BENCH_VENDOR || "gemini",
        ms,
        promptChars: prompt.combined_prompt.length,
        usedTemplates: prompt.used_templates,
        error,
        calls,
        result,
      },
      null,
      1,
    ),
  );
  console.log(
    p.id.slice(-6),
    error ? "ERR " + error.slice(0, 160) : "ok",
    Math.round(ms / 1000) + "s",
  );
}

(async () => {
  const list = papers.filter(
    (p) => !only.length || only.some((s) => p.id.endsWith(s)),
  );
  let i = 0;
  await Promise.all(
    Array.from({ length: CONC }, async () => {
      while (i < list.length) {
        const p = list[i++];
        await runOne(p);
      }
    }),
  );
  process.exit(0);
})();
