import type { ArithmeticSheetPayload } from "@/contracts/arithmeticSheet.contract";
import type { ArithmeticV2SheetPayload } from "@/contracts/arithmeticV2.contract";
import type { ArithmeticSkillSelection } from "@/contracts/arithmetic.contract";
import { listArithmeticSkills } from "@/lib/arithmetic/catalog";
import { arithmeticV2Definitions } from "@/lib/arithmetic-v2/registry";
import { arithmeticSelectionTitle } from "@/lib/arithmeticPresentation";
import {
  arithmeticGeometrySvg,
  arithmeticGeometryAnswerUnit,
  arithmeticAngleWidthMm,
} from "@/lib/arithmetic-v2/geometry";
import { presentArithmeticGeometrySvg } from "@/lib/arithmetic-v2/presentation";
import { svgDataUrl } from "@/lib/svgDataUrl";
import { arithmeticFigurePresentation } from "@/lib/arithmetic-v2/presentation/figurePolicy";
import {
  figureFirstGroupInstruction,
  figureFirstSvg,
  isFigureFirstType,
} from "@/lib/arithmetic-v2/presentation/figureFirst";
import {
  arithmeticGeometryAnswerBlank,
  arithmeticPromptForDisplay,
  arithmeticAnswerUnitLatex,
} from "@/lib/arithmetic-v2/presentation/text";
import {
  arithmeticGeometryNotation,
  arithmeticProseNotation,
} from "@/lib/arithmetic-v2/presentation/notation";

export type ArithmeticOutputSheet =
  ArithmeticSheetPayload | ArithmeticV2SheetPayload;

const operatorLatex = (operator: string) =>
  operator === "×" ? "\\times" : operator === "÷" ? "\\div" : operator;

/** An array preserves place-value alignment through the shared math renderer and exports. */
function vertical(left: number, right: number, operator: string) {
  return `\\begin{array}{r} ${left} \\\\ ${operatorLatex(operator)}\\;${right} \\\\ \\hline \\phantom{${Math.max(Math.abs(left), Math.abs(right))}} \\end{array}`;
}

/**
 * `StudioProblem` 가운데 연산 학습지가 내는 칸만. 그 형을 빌려 쓰지 않는 까닭: 영어 문항 칸이 들어 있어,
 * 이 투영을 쓰는 학생 화면(수학 학습실)이 교사 영어 계약에 이어진다(`englishFence.test.ts`).
 */
type ArithmeticStudioProblem = {
  id: string;
  questionType: "short-answer";
  content: string;
  answer: string;
  solution: string;
  grade: string;
  chapter: string;
  section: string;
  difficulty: string;
  problemCode: string;
  figureUrls: string[];
  figureSvg: string | null;
  figureDims: number[];
  figureSourceMm: number[];
  sourceLabel: string;
  arithmetic: {
    round: number;
    number: number;
    groupKey: string;
    groupTitle: string;
    groupInstruction?: string;
  };
  source: unknown;
};

/** Output is a deterministic projection of the saved snapshot, never a generation request. */
export function arithmeticToStudioProblems(
  sheet: ArithmeticOutputSheet,
): ArithmeticStudioProblem[] {
  let number = 0;
  const base = {
    questionType: "short-answer" as const,
    solution: "",
    difficulty: "",
    figureUrls: [],
    figureSvg: null,
    figureDims: [],
    figureSourceMm: [],
  };
  if (sheet.payloadVersion === 2) {
    // Saved items need only type metadata, never all 737 generated examples.
    const types = new Map(
      arithmeticV2Definitions().map((type) => [type.id, type]),
    );
    return sheet.rounds.flatMap((round) =>
      round.items.map((item) => {
        const type = types.get(item.typeId);
        const groupTitle = type?.title ?? item.typeId;
        const figureId =
          item.prompt.layout === "math" ? item.prompt.figureId : undefined;
        if (figureId && !sheet.figures)
          throw new Error("저장된 연산 도형이 없습니다");
        const originalSvg = figureId
          ? arithmeticGeometrySvg(figureId, sheet.figures!)
          : undefined;
        // The saved SVG is still required and validated above; figure-first
        // drills display a redrawn or annotated copy of the same identity
        // (or, for text-only trigonometry, a figure drawn from the prompt).
        const figureFirst = isFigureFirstType(item.typeId)
          ? figureFirstSvg(item.typeId, item.prompt, originalSvg)
          : undefined;
        const presentation = arithmeticFigurePresentation(
          item.prompt,
          item.typeId,
          { figureFirst: figureFirst !== undefined },
        );
        const svg =
          figureFirst ??
          (figureId && originalSvg && presentation.showFigure
            ? presentArithmeticGeometrySvg(figureId, originalSvg)
            : undefined);
        const groupInstruction = figureFirst
          ? figureFirstGroupInstruction(item.typeId)
          : undefined;
        const dimensions = svg
          ? /viewBox="([^"]+)"/.exec(svg)![1].split(/\s+/).map(Number).slice(2)
          : undefined;
        const answerUnit = arithmeticGeometryAnswerUnit(item.prompt);
        const geometryPrompt = Boolean(figureId) || type?.strand === "도형";
        const proseNotation = geometryPrompt
          ? arithmeticGeometryNotation
          : arithmeticProseNotation;
        // textMath families explicitly authored the entire expression as prose.
        // Exact equality avoids guessing from arbitrary TeX commands or contents.
        const prosePrompt =
          geometryPrompt ||
          type?.promptPresentation === "prose" ||
          (item.prompt.layout === "math" &&
            item.prompt.latex === `\\text{${item.prompt.text}}`);
        const answerBlank = arithmeticGeometryAnswerBlank(answerUnit);
        const displayed = arithmeticPromptForDisplay(item.prompt);
        const formula =
          displayed.layout === "vertical"
            ? vertical(displayed.left, displayed.right, displayed.operator)
            : `${displayed.latex} \\quad \\underline{\\hspace{2em}}${arithmeticAnswerUnitLatex(answerUnit)}`;
        return {
          ...base,
          id: `arithmetic-v2:${sheet.seed}:${round.round}:${item.order}`,
          content: prosePrompt
            ? `${[...presentation.lines.map(proseNotation), ...(svg ? ["[그림1]"] : [])].join("\n\n")}\n\n답: ${answerBlank}`
            : `${item.prompt.instruction ? `${arithmeticProseNotation(item.prompt.instruction)}\n\n` : ""}$$${formula}$$`,
          ...(svg
            ? {
                figureSvg: svg,
                figureUrls: [svgDataUrl(svg)],
                figureDims: dimensions!,
                figureSourceMm: [arithmeticAngleWidthMm(svg)],
              }
            : {}),
          answer: `$${item.answer.latex}$`,
          grade: type?.grade ?? "",
          chapter: groupTitle,
          section: groupTitle,
          problemCode: `AR2-R${round.round}-Q${item.order}`,
          sourceLabel: groupTitle,
          arithmetic: {
            round: round.round,
            number: ++number,
            groupKey: item.typeId,
            groupTitle,
            ...(groupInstruction && svg ? { groupInstruction } : {}),
          },
          source: {
            kind: "arithmeticSheet",
            payloadVersion: 2,
            seed: sheet.seed,
            round: round.round,
            item: structuredClone(item),
          },
        };
      }),
    );
  }
  const skills = new Map(
    listArithmeticSkills().map((skill) => [skill.skillId, skill]),
  );
  return sheet.rounds.flatMap((round) =>
    round.items.map((item) => {
      const skill = skills.get(item.spec.skillId);
      // Saved specs have already validated the skill/constraint pairing. The
      // title names the picked preset («3 더하기 · 받아올림 있음»), not the skill.
      const groupTitle = arithmeticSelectionTitle(
        item.spec as ArithmeticSkillSelection,
      );
      const [left, right] = item.prompt.operands;
      const formula =
        item.prompt.notation === "vertical"
          ? vertical(left, right, item.prompt.operator)
          : `${left} ${operatorLatex(item.prompt.operator)} ${right} = \\underline{\\hspace{2em}}`;
      return {
        ...base,
        id: `arithmetic-v1:${sheet.seed}:${round.round}:${item.order}`,
        content: `$$${formula}$$`,
        answer: arithmeticProseNotation(item.answer),
        grade: "",
        chapter: skill?.label ?? item.spec.skillId,
        section: groupTitle,
        problemCode: `AR1-R${round.round}-Q${item.order}`,
        sourceLabel: groupTitle,
        arithmetic: {
          round: round.round,
          number: ++number,
          groupKey: JSON.stringify([item.spec.skillId, item.spec.constraints]),
          groupTitle,
        },
        source: {
          kind: "arithmeticSheet",
          payloadVersion: 1,
          seed: sheet.seed,
          round: round.round,
          item: structuredClone(item),
        },
      };
    }),
  );
}

export {
  arithmeticV2ReviewRounds,
  arithmeticReviewRounds,
} from "./arithmeticReviewRounds";
