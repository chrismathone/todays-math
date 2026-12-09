import "server-only";
import { randomUUID } from "node:crypto";
import type { ManuscriptBlock } from "@/contracts/textbookExchange.contract";
import { activityText } from "../quickCreateRecovery";
import { invalid } from "../errors";
import type { QuickCreateAssembly, QuickCreateLesson } from "./context";
import { prependDialogue } from "./dialogue";
import { freezeDialogueTurn } from "./visuals";

export async function prependConceptFormat(
  ctx: QuickCreateAssembly,
  lesson: QuickCreateLesson,
) {
  if (!ctx.components.dialogue) return;
  const { unit, section, conceptFormat } = lesson;
  if (!conceptFormat) {
    if (ctx.input.conceptFormat !== "dialogue") {
      ctx.warnings.push(
        `${unit.section}: ${ctx.input.conceptFormat === "lecture" ? "강의형" : "개념서형"} 원고가 없어 기존 개념 대화를 사용했습니다.`,
      );
    }
    return prependDialogue(ctx, lesson);
  }
  const reasons = {
    missing: "원고 없음",
    stale: "원고 판본 불일치",
    invalid: "원고 형식 오류",
    incomplete: "일부 대사 없음",
  };
  if (conceptFormat.voiceFallbacks.length) {
    const details = conceptFormat.voiceFallbacks.map(
      ({ role, characterId, reason }) => {
        const label = {
          teacher: "선생님",
          student1: "첫째 학생",
          student2: "둘째 학생",
        }[role];
        return `${label} ${characterId}(${reasons[reason]})`;
      },
    );
    ctx.warnings.push(
      `${unit.section}: ${details.join(", ")}의 말씨를 뼈대 문장으로 대신했습니다.`,
    );
  }
  if (conceptFormat.missingFigureIds.length)
    ctx.warnings.push(
      `${unit.section}: 그림 ${conceptFormat.missingFigureIds.join(", ")}을 현재 원고에서 읽지 못했습니다.`,
    );

  if (conceptFormat.format === "book") {
    section.blocks.unshift(
      ...conceptFormat.blocks.flatMap((block) => {
        const figure =
          block.kind === "figure"
            ? conceptFormat.figures[block.ref]
            : undefined;
        if (block.kind === "figure" && !figure) return [];
        return activityText("dialogue", "개념서", "", {
          kind: "conceptBook",
          block,
          ...(figure && { figure }),
        });
      }),
    );
    return;
  }

  const cast = ctx.visuals?.cast;
  if (!cast) throw invalid("교재 등장인물의 그림을 읽지 못했습니다.");
  if (conceptFormat.format === "dialogue") {
    let lessonNumber = 0;
    let previousTitle = "";
    const turns = conceptFormat.turns.map((turn) => {
      if (turn.lessonTitle !== previousTitle) {
        lessonNumber++;
        previousTitle = turn.lessonTitle;
      }
      const frozen = freezeDialogueTurn(
        {
          ...turn,
          presentation: {
            kind: turn.kind,
            lessonTitle: turn.lessonTitle,
            lessonKey: `format-dialogue-${lessonNumber}`,
          },
        },
        cast,
      );
      const boardFigure =
        turn.kind === "board" && turn.figure
          ? conceptFormat.figures[turn.figure]
          : undefined;
      return boardFigure ? { ...frozen, boardFigure } : frozen;
    });
    section.blocks.unshift({
      blockId: randomUUID(),
      kind: "dialogue",
      turns,
      semantic: {
        activity: "dialogue",
        title: "단원을 여는 수업",
        subtitle: unit.section,
      },
    });
    return;
  }

  let previousTitle = "";
  let previousRole: keyof typeof cast | undefined;
  const blocks = conceptFormat.blocks.map((block): ManuscriptBlock => {
    const lessonStart = previousTitle !== block.lessonTitle;
    previousTitle = block.lessonTitle;
    if (lessonStart || block.kind === "board") previousRole = undefined;
    const speaker =
      block.kind === "say"
        ? {
            name: cast[block.role].name,
            speakerId: cast[block.role].speakerId,
            portraitAssetId: cast[block.role].portraitAssetId,
            continued: previousRole === block.role,
          }
        : undefined;
    if (block.kind === "say") previousRole = block.role;
    const figure =
      block.kind === "board" && block.figure
        ? conceptFormat.figures[block.figure]
        : undefined;
    return activityText("dialogue", "강의", "", {
      kind: "lecture",
      block,
      lessonStart,
      speaker,
      ...(figure && { figure }),
    });
  });
  section.blocks.unshift(...blocks);
}
