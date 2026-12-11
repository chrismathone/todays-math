import "server-only";
import {
  cardGrade,
  definitionCards,
  gradeLabel,
  type DefinitionCard,
} from "@/lib/math-explorers/definition-cards";
import type { ArcadeBoardCard } from "./types";

/** 수학 오락실 C «복습판 뒤집기»의 재료 — 그 학년의 탐험 카드를 판이 쓰는 꼴로(서버가 읽어 화면에 넘긴다). */

/**
 * 탐험 카드 한 장에서 판이 쓰는 칸만. 조각 셋 · 서로 다른 낱말 넷이 아닌 카드는 빈칸 물음이 서지 않으므로 뺀다 —
 * 그대로 실으면 문장에 «undefined» 가 찍히거나 같은 보기가 둘 나온다. 지금은 그런 카드가 한 장도 없고(시험이
 * 카드 목록의 모양과 «빠진 카드 0»을 잠근다), 거르는 일 자체는 어긋난 카드를 끼운 목록으로 시험한다.
 */
function toBoardCard(card: DefinitionCard): ArcadeBoardCard | null {
  const { pieces, words } = card;
  if (pieces.length !== 3 || words.length !== 4 || new Set(words).size !== 4)
    return null;
  return {
    id: card.id,
    name: card.name,
    pieces: [pieces[0], pieces[1], pieces[2]],
    words: [words[0], words[1], words[2], words[3]],
    trap: card.trap,
    truth: card.truth,
    explanation: card.explanation,
  };
}

/**
 * 그 학년의 탐험 카드 전부(단원 차례 · 단원 안 차례 그대로). grade 는 "초3" ~ "중3". 모르는 학년이면 [].
 *
 * 화면 · 채점 · 복습이 읽는 목록(`definitionCards` — 문장 고침 `conceptSentenceFixes.ts` 를 입은 카드)을 읽는다.
 * 고치기 전 원본 목록에는 정답이 아닌 채움이 참이 되던 낱말이 남아 있다 — 앱 코드는 그 목록을 읽지 않는다
 * (`conceptSentenceFixes.test.ts` 의 전수 가드는 그 이름이 적힌 파일을 센다 · 그래서 주석에도 이름을 적지 않았다).
 * 🔴 서버 전용 — 탐험 카드 모듈(`definition-cards.ts` — 230장의 정답 열쇠와 탐험 엔진)을 끌고 오는 것은 이 파일뿐이다.
 *    탐험은 정답 열쇠가 든 그 모듈을 학생 화면 묶음에 싣지 않는다(`conceptKinds.ts` 머리말) — 판 계산(`board.ts`)은
 *    받은 카드만 보므로 화면은 그쪽만 가져간다.
 */
export function arcadeBoardCards(grade: string): ArcadeBoardCard[] {
  return definitionCards.flatMap((card) => {
    if (gradeLabel(cardGrade(card)) !== grade) return [];
    const boardCard = toBoardCard(card);
    return boardCard ? [boardCard] : [];
  });
}
