/**
 * Replay the three lesson, 100-question example without a class, exclusions
 * or history. Only read approved, non-arithmetic math candidates. The second
 * pool exists in memory only. No problem text or identifiers leave the script.
 * node --conditions=react-server --env-file=<path> --import tsx scripts/qa/audit-reasoning-exam.ts
 */
import { PrismaClient } from "@prisma/client";
import { readOnly, safeCode } from "../db/problem-actual-format";
import { problemEligibleWhere } from "@/lib/problemEligibility";
import { familyIdOf } from "@/lib/generator/familyKey";
import { textbookVarietyKeys } from "@/lib/textbook/server/quickCreate/variety";
import { loadQuestionCandidates } from "@/lib/problem/questionProjection";
import {
  solveQuestionSelection,
  type QuestionSelectionCandidate,
} from "@/lib/problem/questionSelectionSolver";
import { classifyFormat } from "@/lib/problem/provenance";
import { DIFFICULTY_LADDER } from "@/contracts/difficulty";
import { planComposition } from "@/components/exam-builder/conditionsPlan";
import {
  reasoningAuthors,
  REASONING_STUDY_FAMILIES,
} from "@/lib/examStudy/families/reasoning";
import { verifyDraft } from "@/lib/examStudy/evidence";

const db = new PrismaClient({
  log: [],
  ...(process.env.DIRECT_URL ? { datasourceUrl: process.env.DIRECT_URL } : {}),
});
const labels = [
  "제곱근의 뜻과 성질",
  "무리수와 실수",
  "근호를 포함한 식의 계산",
];
const distinct = (ids: string[]) => new Set(ids).size;
type Row = QuestionSelectionCandidate & { hypothetical: boolean; stem: string };
async function snapshot() {
  return readOnly(db, async (tx) => {
    const available = await tx.unit.findMany({
      where: {
        grade: "중3",
        chapter: "1. 실수와 그 계산",
        section: { in: labels },
      },
      select: { id: true, section: true },
    });
    if (
      available.length !== labels.length ||
      distinct(available.map((r) => r.section)) !== labels.length
    )
      throw Error("UNIT_MISMATCH");
    const lessons = labels.map((l) => available.find((u) => u.section === l)!);
    const rows = await loadQuestionCandidates(
      {
        ...problemEligibleWhere(),
        unitId: { in: lessons.map((u) => u.id) },
        difficulty: { not: "연산" },
      },
      [{ problemCode: "asc" }, { id: "asc" }],
      tx,
    );
    // Audit the numeric-only repetition rule independently of family ids.
    // This read remains inside the same read-only transaction.
    const payloads = await tx.problem.findMany({
      where: {
        id: {
          in: rows
            .filter((q) => q.available && q.actualFormat)
            .map((q) => q.id),
        },
      },
      select: {
        id: true,
        unitId: true,
        content: true,
        figureSvg: true,
        figureUrls: true,
        choiceFigureIndex: true,
      },
    });
    const stems = new Map(
      payloads.map((q) => [q.id, textbookVarietyKeys(q).stemKey]),
    );
    const current: Row[] = rows.flatMap((row) =>
      row.available && row.actualFormat
        ? [
            {
              id: row.id,
              questionId: row.questionId,
              format: row.actualFormat,
              unitId: row.unitId,
              difficulty: row.difficulty,
              familyId: familyIdOf(row),
              hypothetical: false,
              stem: stems.get(row.id)!,
            },
          ]
        : [],
    );
    return { lessons, current };
  });
}
type Lesson = { section: string; id: string };
function hypothetical(lessons: Lesson[]) {
  const result: Row[] = [];
  for (const family of REASONING_STUDY_FAMILIES) {
    const author = reasoningAuthors.find((f) => f.id === family.id)!;
    const lesson = lessons.find((u) => u.section === author.section);
    if (author.grade !== "중3" || !lesson) continue;
    const draft = family.generate(20261213, 0);
    const id = "simulation-" + family.id;
    const candidate = {
      id,
      unitId: lesson.id,
      familyKey: "reasoning:" + family.id,
    };
    const format = classifyFormat({
      ...candidate,
      content: draft.content,
      answer: draft.answer,
      questionType: draft.questionType,
      problemType: "서술형",
    });
    if (format !== "descriptive" || !verifyDraft(family, draft).valid)
      throw Error("INVALID_TRIAL");
    result.push({
      id,
      unitId: lesson.id,
      familyId: familyIdOf(candidate),
      questionId: id,
      format,
      difficulty: draft.difficulty,
      hypothetical: true,
      stem: textbookVarietyKeys({ ...candidate, content: draft.content })
        .stemKey,
    });
  }
  return result;
}
function replay(lessons: Lesson[], pool: Row[], run: string) {
  const inventory = lessons.map(({ id, section }) => {
    const rows = pool.filter((r) => r.unitId === id);
    const families = distinct(rows.map((r) => r.familyId));
    return {
      scopeId: id,
      label: section,
      count: 0,
      usable: families,
      questions: distinct(rows.map((r) => r.questionId)),
      added: rows.filter((r) => r.hypothetical).length,
    };
  });
  const plan = planComposition(
    {
      fixed: {},
      total: 100,
      recent: false,
      ladder: { 연산: 0 },
      formats: {},
      mcFirst: true,
    },
    inventory,
    { ladder: DIFFICULTY_LADDER, max: 100, unit: "갈래" },
  );
  if (plan.block.length) throw Error("BAD_PLAN");
  const allocations = plan.rows.map((row) => ({
    unitId: row.scopeId,
    count: row.next,
  }));
  const reports = Array.from({ length: 10 }, (_, i) => {
    let seed = 20261213 + i;
    const solved = solveQuestionSelection({
      candidates: pool,
      allocations,
      distinctFamilies: true,
      difficulty: { 연산: 0 },
      random: () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
      },
    });
    const out = solved.selected;
    if (
      solved.status !== "complete" ||
      out.length !== plan.total ||
      distinct(out.map((x) => x.familyId)) !== out.length ||
      distinct(out.map((x) => x.questionId)) !== out.length ||
      allocations.some(
        (a) => out.filter((x) => x.unitId === a.unitId).length !== a.count,
      ) ||
      out.some((x) => x.difficulty === "연산")
    )
      throw Error("INCONSISTENT_ASSIGNMENT");
    if (out.some((r) => !r.stem)) throw Error("MISSING_STEM");
    return {
      newCount: out.filter((r) => r.hypothetical).length,
      repeatedStems: out.length - distinct(out.map((r) => r.stem)),
    };
  });
  console.log(
    run,
    JSON.stringify({
      target: 100,
      assigned: plan.total,
      short: 100 - plan.total,
      seeds: reports.length,
      fromNew: [
        Math.min(...reports.map((r) => r.newCount)),
        Math.max(...reports.map((r) => r.newCount)),
      ],
      maxRepeatedNumericStems: Math.max(...reports.map((r) => r.repeatedStems)),
      lessons: plan.rows.map((r, i) => ({
        label: r.label,
        groups: inventory[i].questions,
        distinct: r.usable,
        added: inventory[i].added,
        wanted: r.want,
        assigned: r.next,
      })),
    }),
  );
}
async function main() {
  if (!process.env.DATABASE_URL) throw Error("NO_SOURCE");
  const { lessons, current } = await snapshot();
  replay(lessons, current, "승인분");
  const future = hypothetical(lessons);
  replay(
    lessons,
    [...current, ...future],
    "새 유형별 한 문항을 승인한다고 가정",
  );
}
main()
  .catch((err) => {
    console.error(safeCode(err));
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
