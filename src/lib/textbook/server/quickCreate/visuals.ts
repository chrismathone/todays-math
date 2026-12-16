import "server-only";
import { textbookDialogueSeat } from "../../characters";
import { conceptScriptForCast } from "../../conceptScripts";
import { planRestStories } from "../../restStories";
import { freezeTextbookVisualLibrary } from "../visualLibrary";
import { invalid } from "../errors";
import type { QuickCreateDependencies } from "./context";
import type { ConceptScriptTurn } from "../../conceptScripts";
import type { FrozenTextbookVisualLibrary } from "../visualLibrary";

export function freezeDialogueTurn(
  turn: Pick<
    ConceptScriptTurn,
    "role" | "expression" | "markdown" | "presentation"
  >,
  cast: FrozenTextbookVisualLibrary["cast"],
) {
  const character = cast[turn.role];
  const seat = textbookDialogueSeat(turn.role);
  return {
    speakerId: character.speakerId,
    portraitAssetId: character.portraitAssetId,
    side: seat.side,
    expression: turn.expression,
    mirrorPortrait: seat.mirrorPortrait,
    markdown: turn.markdown,
    ...(turn.presentation ? { presentation: turn.presentation } : {}),
  };
}

/** Authored scripts and validated bundled assets; new creation is the casting boundary. */
export const prepareQuickCreateVisuals: NonNullable<
  QuickCreateDependencies["prepareVisuals"]
> = async (tx, input) => {
  const plan = input.rest
    ? planRestStories({
        grade: input.units[0].grade,
        semester: input.semester,
        units: input.units,
      })
    : null;
  const assignments = new Map(
    plan?.assignments.map((entry) => [entry.chapter, entry.story]) ?? [],
  );
  const library = await freezeTextbookVisualLibrary(tx, {
    userId: input.userId,
    editionId: input.editionId,
    cast: input.cast,
    includeCast: input.dialogue,
    storyIds: [...assignments.values()].flatMap((story) =>
      story ? [story.id] : [],
    ),
  });
  return {
    assetIds: library.assets.map((asset) => asset.assetId),
    cast: library.cast,
    async dialogueForSection(sectionKey) {
      const { cast } = library;
      if (!cast) throw invalid("개념 대화의 인물 그림을 읽지 못했습니다.");
      const script = await conceptScriptForCast(sectionKey, {
        student1: cast.student1.name,
        student2: cast.student2.name,
      });
      if (!script)
        throw invalid("선택한 소단원의 개념 대화를 찾을 수 없습니다.");
      return script.dialogue.map((turn) => freezeDialogueTurn(turn, cast));
    },
    restForUnit(unit) {
      const selected = assignments.get(unit.chapter);
      if (!selected) return null;
      const frozen = library.stories[selected.id];
      if (!frozen) throw invalid("쉬어가기 이야기의 그림을 읽지 못했습니다.");
      return { ...frozen.story, imageAssetId: frozen.imageAssetId };
    },
  };
};
