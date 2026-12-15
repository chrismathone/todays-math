import { PrismaClient } from "@prisma/client";
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";
import {
  generalBankWhere,
  problemEligibleWhere,
} from "@/lib/problemEligibility";
import { classifyFormat } from "@/lib/problem/provenance";
import { questionIdOf } from "@/lib/problem/questionIdentity";
import { readOnly } from "../../db/problem-actual-format";
import {
  matchesTaskShape,
  possibleRepeat,
  statementKeys,
  type CueGroups,
  type StatementKeys,
} from "./shape";

export type BankProbe = {
  id: string;
  lessonKey: string;
  keys: StatementKeys;
  cues?: CueGroups;
};

function uniqueQuestions(rows: readonly [string, string][]) {
  const parents = new Map<string, string>();
  const root = (key: string) => {
    while (parents.has(key)) key = parents.get(key)!;
    return key;
  };
  const questions = new Set<string>();
  for (const [questionId, representation] of rows) {
    const question = `q:${questionId}`;
    questions.add(question);
    const a = root(question);
    const b = root(`r:${representation}`);
    if (a !== b) parents.set(a, b);
  }
  return new Set([...questions].map(root)).size;
}

export async function readBank(
  lessonKeys: readonly string[],
  probes: readonly BankProbe[],
  status: "eligible" | "pending" = "eligible",
) {
  const db = new PrismaClient({
    log: [],
    ...(process.env.DIRECT_URL
      ? { datasourceUrl: process.env.DIRECT_URL }
      : {}),
  });
  try {
    return await readOnly(db, async (tx) => {
      const [proof] = await tx.$queryRaw<{ isolation: string }[]>`
        SELECT current_setting('transaction_isolation') AS isolation`;
      if (proof?.isolation !== "repeatable read")
        throw Error("ISOLATION_GUARD");
      const grades = [...new Set(lessonKeys.map((key) => key.split("::")[0]))];
      const units = await tx.unit.findMany({
        where: { grade: { in: grades } },
        select: { id: true, grade: true, chapter: true, section: true },
      });
      const byKey = new Map(
        units.map((u) => [[u.grade, u.chapter, u.section].join("::"), u]),
      );
      if (
        lessonKeys.some((key) => !byKey.has(key)) ||
        byKey.size !== units.length
      )
        throw Error("LESSON_KEY_MISMATCH");
      const cells = [];
      const comparisons = [];
      const eligibility =
        status === "pending"
          ? { AND: [generalBankWhere(), { reviewStatus: "pending" as const }] }
          : problemEligibleWhere();
      let statementCount = 0;
      let unclassified = 0;
      for (const lessonKey of lessonKeys) {
        const unitId = byKey.get(lessonKey)!.id;
        const localProbes = probes.filter(
          (probe) => probe.lessonKey === lessonKey,
        );
        const results = localProbes.map(({ id }) => ({
          id,
          scanned: 0,
          numericStem: 0,
          wording: 0,
          diagram: 0,
          taskShape: 0,
        }));
        const tiers = REASONING_DIFFICULTIES.map((difficulty) => ({
          difficulty,
          rows: [] as [string, string][],
        }));
        const rows = await tx.problem.findMany({
          where: { AND: [eligibility, { unitId }] },
          select: {
            id: true,
            questionGroupKey: true,
            difficulty: true,
            content: true,
            answer: true,
            questionType: true,
            problemType: true,
            familyKey: true,
            figureSvg: true,
            figureUrls: true,
            choiceFigureIndex: true,
          },
        });
        statementCount += rows.length;
        for (const row of rows) {
          const format = classifyFormat(row);
          if (format === "unknown") unclassified++;
          const tier =
            format === "descriptive" &&
            tiers.find((cell) => cell.difficulty === row.difficulty);
          if (!tier && !localProbes.length) continue;
          const keys = statementKeys(row);
          if (tier) tier.rows.push([questionIdOf(row), keys.representation]);
          for (const [index, probe] of localProbes.entries()) {
            const result = results[index];
            result.scanned++;
            const match = possibleRepeat(probe.keys, keys);
            if (match === "numeric-stem") result.numericStem++;
            if (match === "diagram-review") result.diagram++;
            if (match === "similar-wording") result.wording++;
            if (
              match === "task-shape-review" ||
              (probe.cues && matchesTaskShape(probe.cues, row.content))
            )
              result.taskShape++;
          }
        }
        comparisons.push(...results);
        cells.push(
          ...tiers.map(({ difficulty, rows }) => ({
            lessonKey,
            difficulty,
            bankRows: rows.length,
            distinctBank: uniqueQuestions(rows),
          })),
        );
      }
      return {
        observedAt: new Date().toISOString(),
        isolation: "repeatable read, read only",
        eligibleStatements: status === "eligible" ? statementCount : 0,
        ...(status === "pending" && { pendingStatements: statementCount }),
        unclassified,
        cells,
        comparisons,
      };
    });
  } finally {
    await db.$disconnect();
  }
}
