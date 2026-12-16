import type { Prisma } from "@prisma/client";
import {
  diagnosticAbilityDomainSchema,
  diagnosticContentDomainSchema,
  diagnosticItemsSchema,
  diagnosticUnitSchema,
  type DiagnosticItem,
} from "@/contracts/eywaQuestionDiagnostics.contract";
import { curriculumContentDomain } from "@/lib/problem/metadata/curriculum";
import type { GradedAnswer } from "./gradeAnswers";

export const diagnosticProblemInclude = {
  unit: { select: { grade: true, chapter: true, section: true } },
  metadata: {
    select: {
      contentDomain: true,
      abilityDomain: true,
      typeKey: true,
      details: true,
    },
  },
} as const satisfies Prisma.ProblemInclude;

type DiagnosticSource = {
  id: string;
  problemCode?: string | null;
  unitId: string;
  unit?: unknown;
  difficulty: string;
  content?: string;
  answer?: string;
  solution?: string | null;
  questionType?: string | null;
  figureSvg?: string | null;
  figureUrls?: readonly string[];
  choiceFigureIndex?: readonly (number | null)[];
  metadata?: {
    contentDomain: string | null;
    abilityDomain: string | null;
    typeKey: string | null;
    details?: unknown;
  } | null;
};

type QuestionFacts = Omit<
  DiagnosticItem,
  "correct" | "earnedPoints" | "maxPoints" | "difficulty"
>;

export function captureQuestionFacts(
  sequence: number,
  bank: DiagnosticSource,
  graded: DiagnosticSource,
): QuestionFacts | null {
  const parsedUnit = diagnosticUnitSchema.strip().safeParse(graded.unit);
  if (!graded.problemCode || !parsedUnit.success) return null;

  // A publication or textbook snapshot may still show an older version
  // of the bank item. Use its own unit and only attach bank tags when its
  // task, solution and figure references still agree.
  const sameTask =
    bank === graded ||
    (bank.unitId === graded.unitId &&
      bank.difficulty === graded.difficulty &&
      bank.content === graded.content &&
      bank.answer === graded.answer &&
      bank.solution === graded.solution &&
      bank.questionType === graded.questionType &&
      bank.figureSvg === graded.figureSvg &&
      JSON.stringify(bank.figureUrls) === JSON.stringify(graded.figureUrls) &&
      JSON.stringify(bank.choiceFigureIndex) ===
        JSON.stringify(graded.choiceFigureIndex));
  const tags = sameTask ? bank.metadata : null;
  const details = tags?.details;
  const typeLabel =
    details &&
    typeof details === "object" &&
    "typeLabel" in details &&
    typeof details.typeLabel === "string"
      ? details.typeLabel.trim()
      : "";
  return {
    problemId: graded.id,
    problemCode: graded.problemCode,
    sequence,
    unit: parsedUnit.data,
    contentDomain:
      diagnosticContentDomainSchema.safeParse(tags?.contentDomain).data ??
      curriculumContentDomain(parsedUnit.data),
    abilityDomain:
      diagnosticAbilityDomainSchema.safeParse(tags?.abilityDomain).data ?? null,
    typeKey: tags?.typeKey ?? null,
    ...(tags?.typeKey && typeLabel && typeLabel.length <= 200 && { typeLabel }),
  };
}

export function snapshotQuestionDiagnostics(
  facts: readonly (QuestionFacts | null)[],
  graded: readonly GradedAnswer[],
): DiagnosticItem[] | undefined {
  if (!facts.length || facts.length !== graded.length) return undefined;
  const byId = new Map(graded.map((answer) => [answer.problemId, answer]));
  const items: DiagnosticItem[] = [];
  for (const fact of facts) {
    if (!fact) return undefined;
    const answer = byId.get(fact.problemId);
    if (!answer) return undefined;
    items.push({
      ...fact,
      difficulty: answer.difficulty,
      correct: answer.isCorrect,
      earnedPoints: Math.round(answer.pointsEarned * 100) / 100,
      maxPoints: Math.round(answer.maxPoints * 100) / 100,
    });
  }
  items.sort((a, b) => a.sequence - b.sequence);
  return diagnosticItemsSchema.safeParse(items).data;
}
