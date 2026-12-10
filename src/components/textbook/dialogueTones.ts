import type { CSSProperties } from "react";
import {
  getTextbookCharacter,
  textbookDialogueSeatOf,
} from "@/lib/textbook/characters";
import {
  themeBubbleEdge,
  type TextbookTheme,
} from "@/contracts/textbookQuickCreateLayout.contract";
import type { SectionBlock } from "./model";

/**
 * 세부 편집의 대사 줄 색 띠(원장님 2026-12-10 — Hi-fi H1 바탕에 H4 의 띠만 섞음).
 *
 * 원고의 한 줄이 지면의 어느 말풍선인지 색으로 짝짓는다. 값은 지면 CSS(`render/blocks/dialogueCss.ts`)의
 * 기본 말풍선 · 판서 값 그대로다 — `fill` 은 말풍선 바탕(판서는 나무 틀), `line` 은 말풍선 테두리(판서는 받침).
 * 지면 값이 바뀌면 `TextbookDetailEdit.test.tsx` 가 운다.
 */
export const DIALOGUE_TONES = {
  teacher: { fill: "#ffffff", line: "#dfe8e1" },
  student1: { fill: "#fff0b8", line: "#eadfaf" },
  student2: { fill: "#dcedf8", line: "#bcd6e8" },
  board: { fill: "#9a7550", line: "#7d5c3c" },
} as const;

export type DialogueTone = keyof typeof DIALOGUE_TONES;

/** 대사 한 줄의 자리 — 지면이 말풍선 색을 고르는 규칙(`textbookDialogueSeatOf`)을 그대로 쓴다. */
export function dialogueToneOf(
  turn: Extract<SectionBlock, { kind: "dialogue" }>["turns"][number],
): DialogueTone {
  const character = turn.speakerId.startsWith("tb-portrait-")
    ? getTextbookCharacter(turn.speakerId.slice("tb-portrait-".length))
    : undefined;
  if (character)
    return textbookDialogueSeatOf({
      role: character.role,
      mirrorPortrait: turn.mirror,
    });
  return turn.speaker === "선생님" ? "teacher" : "student1";
}

/**
 * 띠의 색 — 교재에 고른 색(`config.theme`, 2단계 «색»)이 있으면 지면 말풍선과 같은 값이다(검토 2026-12-10 F4).
 * 말풍선 바탕은 그 색, 테두리는 지면이 짓는 규칙(`themeBubbleEdge` — `render/theme.ts` 가 쓰는 것) 그대로.
 * 판서 띠는 나무 틀이라 고른 칠판 색(`theme.board` — 칠판 바탕)과 다르다 — 지면의 틀도 색을 바꾸지 않으므로 그대로 둔다.
 */
export function toneColors(tone: DialogueTone, theme?: TextbookTheme) {
  if (tone === "board" || !theme) return DIALOGUE_TONES[tone];
  return { fill: theme[tone], line: themeBubbleEdge(tone, theme[tone]) };
}

/** 띠의 색을 인라인 변수로 — 칸의 CSS 는 `var(--tone-fill)` · `var(--tone-line)` 만 읽는다. */
export function toneStyle(tone: DialogueTone, theme?: TextbookTheme) {
  const colors = toneColors(tone, theme);
  return {
    "--tone-fill": colors.fill,
    "--tone-line": colors.line,
  } as CSSProperties;
}
