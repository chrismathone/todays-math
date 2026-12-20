import type { Difficulty } from "@/contracts/difficulty";
import type {
  CanonicalParams,
  ExamStudyDraft,
  ExamStudyFamily,
} from "@/contracts/examStudy.contract";
import { createRng, intBetween } from "@/lib/elementary/rng";
import type { Rng } from "@/lib/elementary/types";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

export type NumericTask = {
  stem: string;
  parameters: CanonicalParams;
  answer: number;
  distractors: readonly [number, number, number, number];
  solution: string;
  figureSpec?: Record<string, unknown>;
};

export type NumericFamily = {
  key: string;
  title: string;
  grade: "초3" | "초4" | "초5" | "초6" | "중1" | "중2" | "중3";
  section: string;
  difficulty: Exclude<Difficulty, "연산">;
  version?: string;
  recipeScopedVersion?: true;
  directSelectionOnly?: true;
  instructional?: ExamStudyFamily["instructional"];
  basis: string;
  choiceUnit?: string;
  figure?: "figure-v2" | "elem-1";
  figureKind?: string;
  make: (rng: Rng) => NumericTask;
  solve: (
    printedStem: string,
    printedChoices: readonly number[],
    figure: ExamStudyDraft["figureSpec"],
  ) => number;
};

/** Read the mathematical data from the statement served to the student. */
export function readNumbers(stem: string, pattern: RegExp): number[] {
  const match = stem.match(pattern);
  if (!match)
    throw new Error("발문에서 검산에 필요한 조건을 읽을 수 없습니다.");
  const values = match.slice(1).map(Number);
  if (values.some((value) => !Number.isSafeInteger(value)))
    throw new Error("발문의 조건이 정수가 아닙니다.");
  return values;
}

export function nativeNumericChoice(config: NumericFamily): ExamStudyFamily {
  const answerUnit = config.choiceUnit ?? "";
  return {
    id: `mcq:${config.grade}:${config.key}`,
    title: config.title,
    course: config.grade,
    source: "authored",
    unitIds: [`${config.grade}|${config.section}`],
    unitSections: [config.section],
    version: config.version ?? "1",
    ...((config.recipeScopedVersion || config.directSelectionOnly) && {
      recipeScopedVersion: true,
    }),
    ...(config.directSelectionOnly && { directSelectionOnly: true }),
    ...(config.instructional && { instructional: config.instructional }),
    fulfills: [],
    formats: ["객관식"],
    difficulties: [config.difficulty],
    representation: config.figure ? "figure-required" : "text",
    figureKinds: config.figure ? [config.figureKind ?? config.figure] : [],
    paramDomain: {
      kind: "sampled",
      description: "정수 조건을 바꾸는 객관식 문형",
      maxAttempts: 48,
    },
    generate(seed, variant) {
      const rng = createRng(seed + Math.imul(variant, 0x9e37));
      const t = config.make(rng);
      const values = [t.answer, ...t.distractors];
      if (
        values.some((v) => !Number.isSafeInteger(v)) ||
        new Set(values).size !== 5
      )
        throw new Error("정답과 네 오답의 값이 모두 달라야 합니다.");
      for (let i = values.length - 1; i > 0; i--) {
        const j = intBetween(rng, 0, i);
        [values[i], values[j]] = [values[j]!, values[i]!];
      }
      return {
        content: `${t.stem}\n\n${values.map((value, i) => `${CHOICE_MARKS[i]} $${value}${answerUnit}$`).join("\n")}`,
        answer: CHOICE_MARKS[values.indexOf(t.answer)]!,
        solution: t.solution,
        difficulty: config.difficulty,
        difficultyBasis: [config.basis],
        questionType: "객관식",
        parameters: t.parameters,
        figureSpec: t.figureSpec ?? null,
      };
    },
    canonicalParams: (item) => item.parameters,
    verify(item) {
      const errors: string[] = [];
      const { question, choices } = parseProblemContent(item.content);
      const values = choices.map((choice) => {
        const match = /^\$(-?\d+)(.*)\$$/.exec(choice.trim());
        return match && match[2] === answerUnit ? Number(match[1]) : NaN;
      });
      if (
        values.length !== 5 ||
        values.some((v) => !Number.isSafeInteger(v)) ||
        new Set(values).size !== 5
      )
        errors.push(
          "보기 다섯 개를 같은 단위의 서로 다른 값으로 읽을 수 없습니다.",
        );
      if (
        item.questionType !== "객관식" ||
        item.difficulty !== config.difficulty
      )
        errors.push("등록된 형식 또는 난도와 다릅니다.");
      const answerIndex = CHOICE_MARKS.findIndex(
        (mark) => mark === item.answer,
      );
      const figureVersion = config.figure === "figure-v2" ? 2 : config.figure;
      if (
        (figureVersion && item.figureSpec?.version !== figureVersion) ||
        (config.figureKind && item.figureSpec?.kind !== config.figureKind)
      )
        errors.push("필요한 도형을 확인할 수 없습니다.");
      if (
        values[answerIndex] !== config.solve(question, values, item.figureSpec)
      )
        errors.push("선택지의 값이 발문을 따로 풀어 얻은 답과 다릅니다.");
      return {
        valid: errors.length === 0,
        checks: config.figure
          ? ["independent-solution", "visual-information"]
          : ["independent-solution"],
        errors,
      };
    },
  };
}
