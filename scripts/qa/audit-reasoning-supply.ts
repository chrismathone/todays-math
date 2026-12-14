/**
 * Counts only. Never serialize a bank row, URL, credentials or private identifiers.
 * node --conditions=react-server --env-file=<path> --import tsx scripts/qa/audit-reasoning-supply.ts <new-output-directory>
 * Simulates selection BEFORE snapshot/figure capture. Counts for a section are
 * not attributed to each concept, even where only one concept is marked.
 */
import { PrismaClient } from "@prisma/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readOnly, safeCode } from "../db/problem-actual-format";
import {
  problemEligibleWhere,
  problemIneligibleReason,
} from "@/lib/problemEligibility";
import { classifyFormat } from "@/lib/problem/provenance";
import { coreConceptsForSection } from "@/lib/textbook/coreConceptBank";
import { BLANK_SECTIONS } from "@/lib/concept-blank/sections";
import { ACTIVITY_LABELS } from "@/lib/textbook/activities";
import { QUICK_CREATE_DIFFICULTIES } from "@/lib/textbook/server/quickCreate/context";
import {
  selectLessonProblems,
  textbookVarietyKeys,
  type LessonProblem,
} from "@/lib/textbook/server/quickCreate/variety";
import {
  reasoningAuthors,
  REASONING_STUDY_FAMILIES,
} from "@/lib/examStudy/families/reasoning";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { REASONING_DIFFICULTIES as tiers } from "@/contracts/difficulty";

const grades = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"];
const sections = BLANK_SECTIONS.filter((s) => grades.includes(s.grade));
const target = process.argv[2];
const db = new PrismaClient({
  log: [],
  ...(process.env.DIRECT_URL ? { datasourceUrl: process.env.DIRECT_URL } : {}),
});
const activities = [
  "basicCheck",
  "workedExamples",
  "practice",
  "reasoning",
  "review",
  "assessment",
  "written",
] as const;
const countUnique = (a: unknown[]) => new Set(a).size;
const csv = (file: string, rows: (string | number)[][]) => {
  const quote = (v: string | number) => {
    const s = String(v);
    return (
      '"' + (/^\s*[=+\-@]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"'
    );
  };
  if (!rows.length || rows.some((row) => row.length !== rows[0].length))
    throw Error("INVALID_CSV");
  writeFileSync(
    join(target, file),
    "\ufeff" +
      rows.map((row) => row.map(quote).join(",")).join("\r\n") +
      "\r\n",
    { flag: "wx", mode: 0o600 },
  );
};

/** Exact single-seat capacity under BOTH locks. It can be lower than
 * min(distinct families, distinct stems) because of overlapping choices. */
function seats(rows: LessonProblem[]) {
  const links = new Map<string, Set<string>>();
  for (const row of rows) {
    const { familyId, stemKey } = textbookVarietyKeys(row);
    if (!links.has(familyId)) links.set(familyId, new Set());
    links.get(familyId)!.add(stemKey);
  }
  const owners = new Map<string, string>();
  function assign(f: string, seen: Set<string>): boolean {
    for (const s of links.get(f)!) {
      if (seen.has(s)) continue;
      seen.add(s);
      const owner = owners.get(s);
      if (!owner || assign(owner, seen)) {
        owners.set(s, f);
        return true;
      }
    }
    return false;
  }
  for (const f of links.keys()) assign(f, new Set());
  return owners.size;
}

async function collect() {
  if (!target || !process.env.DATABASE_URL)
    throw Error("MISSING_ENV_OR_FOLDER");
  return readOnly(db, async (tx) => {
    const units = await tx.unit.findMany({
      where: { grade: { in: grades } },
      select: { id: true, grade: true, chapter: true, section: true },
    });
    const bySection = new Map(
      units.map((u) => [[u.grade, u.chapter, u.section].join("::"), u]),
    );
    if (
      bySection.size !== units.length ||
      sections.some((s) => !bySection.has(s.key))
    )
      throw Error("SECTION_MISMATCH");
    const data = new Map<
      string,
      (LessonProblem & {
        questionGroupKey: string | null;
        actualFormat: string | null;
      })[]
    >();
    for (const grade of grades) {
      const all = await tx.problem.findMany({
        where: {
          ...problemEligibleWhere(),
          unitId: {
            in: units.filter((u) => u.grade === grade).map((u) => u.id),
          },
          difficulty: { not: "연산" },
        },
        orderBy: [{ problemCode: "asc" }, { id: "asc" }],
        select: {
          id: true,
          unitId: true,
          content: true,
          answer: true,
          solution: true,
          difficulty: true,
          problemType: true,
          questionType: true,
          questionGroupKey: true,
          actualFormat: true,
          familyKey: true,
          figureSvg: true,
          figureUrls: true,
          choiceFigureIndex: true,
          reviewStatus: true,
          directUseAllowed: true,
          pool: true,
        },
      });
      for (const p of all) {
        if (problemIneligibleReason(p)) throw Error("ELIGIBILITY_MISMATCH");
        if (!data.has(p.unitId)) data.set(p.unitId, []);
        data.get(p.unitId)!.push(p);
      }
    }
    return sections.map(({ key }) => ({
      key,
      unitId: bySection.get(key)!.id,
      rows: data.get(bySection.get(key)!.id) ?? [],
    }));
  });
}

/** Build a separate, in-memory "if one per strategy were approved" case.
 * Use no persistence client here. The real bank is read once in collect().
 * The lesson picker and the two distinctness checks are the production ones. */
async function simulateRows() {
  const additions = new Map<string, Omit<LessonProblem, "unitId">>();
  process.env.STUDIO_ENGINE_URL = "";
  process.env.VERCEL = "";
  for (const family of REASONING_STUDY_FAMILIES) {
    const draft = family.generate(20261213, 0);
    if (!verifyDraft(family, draft).valid || draft.rubric?.revision !== 2)
      throw Error("UNVERIFIED");
    const rendered = draft.figureSpec
      ? await renderFigureSpec(draft.figureSpec, { strict: true })
      : null;
    if (rendered && (!rendered.ok || rendered.droppedDimensions?.length))
      throw Error("MISSING_DRAWING");
    additions.set(family.id, {
      id: "simulation-" + family.id,
      familyKey: "reasoning:" + family.id,
      problemType: "서술형",
      questionType: "서술형",
      content: draft.content,
      answer: draft.answer,
      difficulty: draft.difficulty,
      solution: serializeNativeSolution(draft.solution, draft.rubric),
      figureSvg: rendered?.svg ?? null,
      figureUrls: [],
      choiceFigureIndex: [],
    });
  }
  return additions;
}

async function audit() {
  const source = await collect();
  const additions = await simulateRows();
  const bank: (string | number)[][] = [
    [
      "학년",
      "대단원",
      "소단원",
      "핵심 개념 수",
      "승인·출제 가능 행(연산 제외)",
      "형식 확인한 문제 묶음(객관·단답 파생 통합)",
      "형식 미분류 행",
      "중복 제거 전 문항류 수",
      "서술형 행",
      "심화중·상 서술형 행",
      "문항류·숫자 중복 제외 한도(미분류 포함)",
      "형식 확인 후 문항류·숫자 중복 제외 한도",
      ...tiers.map((t) => t + " 단독 한도"),
      "교재 심화 8문항 배정",
      "7활동 모두 배정",
      "심화 배정 서술형 수",
      "탐색 한도 도달",
      ...tiers.map((t) => "신규 " + t + " 유형"),
      "신규 유형 변형 포함",
      "연결 개념 수",
      "심화중·상 모두 연결한 개념 수",
      "심화중·상 각각 2유형 이상인 개념 수",
      "가정 · 신규 유형별 한 문제 승인 시 중복 제외 순증",
      "가정 · 승인 시 교재 심화 8문항 배정",
      "가정 · 승인 시 7활동 모두 배정",
      "가정 · 승인 시 실제 뽑힌 신규 서술형",
      "가정 · 승인 시 탐색 한도 도달",
    ],
  ];
  const concepts: (string | number)[][] = [
    [
      "학년",
      "대단원",
      "소단원",
      "교재 개념 ID",
      "교재 개념",
      ...tiers.map((t) => t + " 유형"),
      ...tiers.map((t) => t + " 변형 포함"),
      ...tiers.map((t) => t + " 유형명"),
    ],
  ];
  const byActivity: (string | number)[][] = [
    [
      "학년",
      "대단원",
      "소단원",
      "활동",
      "승인 문제로 배정",
      "신규 유형 1문제씩 승인 가정 시 배정",
      ...tiers.map((t) => "그중 신규 " + t),
    ],
  ];
  const catalog = new Set<string>();
  const lessons = source.map(({ key, unitId, rows }) => {
    const terms = coreConceptsForSection(key);
    if (!terms.length) throw Error("UNMAPPED_SECTION");
    const [grade, chapter, section] = key.split("::");
    const links = reasoningAuthors.filter(
      (f) =>
        f.grade === grade &&
        f.section === section &&
        conceptsOfStrategy(f.id).every((id) => terms.some((t) => t.id === id)),
    );
    for (const link of links) {
      if (
        catalog.has(link.id) ||
        !conceptsOfStrategy(link.id).length ||
        !additions.has(link.id)
      )
        throw Error("AMBIGUOUS_LESSON");
      catalog.add(link.id);
    }
    const sum = (a: typeof links) => a.reduce((n, f) => n + f.cases.length, 0);
    let both = 0,
      multiple = 0,
      covered = 0;
    for (const term of terms) {
      const hits = links.filter((f) =>
        conceptsOfStrategy(f.id).includes(term.id),
      );
      const byTier = tiers.map((t) => hits.filter((f) => f.difficulty === t));
      const mid = byTier[tiers.indexOf("심화중")],
        high = byTier[tiers.indexOf("심화상")];
      if (mid.length && high.length) both++;
      if (mid.length >= 2 && high.length >= 2) multiple++;
      if (hits.length) covered++;
      concepts.push([
        grade,
        chapter,
        section,
        term.id,
        term.term,
        ...byTier.map((group) => group.length),
        ...byTier.map(sum),
        ...byTier.map((group) => group.map((f) => f.title).join(" / ")),
      ]);
    }
    const desc = rows.filter((r) => classifyFormat(r) === "descriptive");
    const advanced = desc.filter(
      (r) => r.difficulty === "심화중" || r.difficulty === "심화상",
    );
    const capacity = seats(rows);
    const known = rows.filter(
      (r) => !!r.actualFormat && r.actualFormat !== "unknown",
    );
    const questions = countUnique(known.map((r) => r.questionGroupKey ?? r.id));
    const families = countUnique(
      rows.map((r) => textbookVarietyKeys(r).familyId),
    );
    const unclassified = rows.length - known.length;
    const knownCapacity = unclassified ? seats(known) : capacity;
    const { selected, remaining, searchLimited } = selectLessonProblems({
      rows,
      activities,
      problemCountPerUnit: 8,
      difficulties: QUICK_CREATE_DIFFICULTIES.challenge,
    });
    const allActivities = selected.every((items) => items.length > 0);
    const descriptive = selected
      .flat()
      .filter((p) => classifyFormat(p.row) === "descriptive").length;
    const sample = links.map((f) => ({ unitId, ...additions.get(f.id)! }));
    const expanded: LessonProblem[] = [...rows, ...sample];
    const gain = sample.length ? seats(expanded) - capacity : 0;
    const trial = sample.length
      ? selectLessonProblems({
          rows: expanded,
          activities,
          problemCountPerUnit: 8,
          difficulties: QUICK_CREATE_DIFFICULTIES.challenge,
        })
      : { selected, remaining, searchLimited };
    const trialAll = trial.selected.every((items) => !!items.length);
    const used = trial.selected
      .flat()
      .filter((item) => item.row.id.startsWith("simulation-")).length;
    activities.forEach((tag, i) => {
      const extras = trial.selected[i].filter((item) =>
        item.row.id.startsWith("simulation-"),
      );
      byActivity.push([
        grade,
        chapter,
        section,
        ACTIVITY_LABELS[tag],
        selected[i].length,
        trial.selected[i].length,
        ...tiers.map(
          (t) => extras.filter((e) => e.row.difficulty === t).length,
        ),
      ]);
    });
    bank.push([
      grade,
      chapter,
      section,
      terms.length,
      rows.length,
      questions,
      unclassified,
      families,
      desc.length,
      advanced.length,
      capacity,
      knownCapacity,
      ...tiers.map((t) => seats(rows.filter((p) => p.difficulty === t))),
      8 - remaining,
      allActivities ? "예" : "아니요",
      descriptive,
      searchLimited ? "예" : "아니요",
      ...tiers.map((t) => links.filter((f) => f.difficulty === t).length),
      sum(links),
      covered,
      both,
      multiple,
      gain,
      8 - trial.remaining,
      trialAll ? "예" : "아니요",
      used,
      trial.searchLimited ? "예" : "아니요",
    ]);
    return {
      grade,
      rows: rows.length,
      questions,
      unclassified,
      families,
      desc: desc.length,
      advanced: advanced.length,
      capacity,
      knownCapacity,
      seatsUsed: 8 - remaining,
      trialSeatsUsed: 8 - trial.remaining,
      full: Number(!remaining),
      allActivities: Number(allActivities),
      hitBudget: Number(searchLimited),
      family: links.length,
      cases: sum(links),
      core: terms.length,
      covered,
      both,
      multiple,
      gain,
      trialFull: Number(!trial.remaining),
      trialAll: Number(trialAll),
      used,
      trialLimit: Number(trial.searchLimited),
    };
  });
  if (catalog.size !== reasoningAuthors.length)
    throw Error("UNMAPPED_STRATEGY");
  mkdirSync(target, { mode: 0o700 });
  csv("교재-360차시-승인문제와-신규유형.csv", bank);
  csv("교재-핵심개념별-심화유형.csv", concepts);
  csv("교재-활동별-배정-모의실험.csv", byActivity);
  for (const grade of ["합계", ...grades]) {
    const group = lessons.filter((r) => grade === "합계" || r.grade === grade);
    const fields = [
      "rows",
      "questions",
      "unclassified",
      "families",
      "desc",
      "advanced",
      "capacity",
      "knownCapacity",
      "full",
      "seatsUsed",
      "trialSeatsUsed",
      "allActivities",
      "hitBudget",
      "family",
      "cases",
      "core",
      "covered",
      "both",
      "multiple",
      "gain",
      "trialFull",
      "trialAll",
      "used",
      "trialLimit",
    ] as const;
    console.log(
      grade,
      JSON.stringify({
        lessons: group.length,
        coveredLessons: group.filter((g) => g.family).length,
        ...Object.fromEntries(
          fields.map((field) => [
            field,
            group.reduce((n, r) => n + r[field], 0),
          ]),
        ),
      }),
    );
  }
}
audit()
  .catch((e) => {
    console.error(safeCode(e));
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
