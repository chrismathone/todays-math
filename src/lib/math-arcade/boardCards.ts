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

/** 중등 탐험 단원 · 카드 → 시드의 대단원. 한 단원이 두 대단원에 걸치면 카드 id 로 가른다. */
const CHAPTER_OF: Readonly<Record<string, string>> = {
  factors: "중1::1. 소인수분해",
  numbers: "중1::2. 정수와 유리수",
  expressions: "중1::3. 방정식",
  "g7-equation": "중1::3. 방정식",
  "g7-coordinate": "중1::4. 그래프와 비례",
  "g7-geometry": "중1::5. 기본 도형",
  "g7-measure": "중1::6. 평면도형",
  "g7-polyhedron": "중1::7. 입체도형",
  "g7-pyramid-volume": "중1::7. 입체도형",
  "g7-statistics": "중1::8. 통계",
  "g8-numbers": "중2::1. 수와 식",
  "g8-distribution": "중2::1. 수와 식",
  "g8-inequality": "중2::2. 부등식",
  "g8-simultaneous": "중2::3. 방정식",
  "g8-function": "중2::4. 함수",
  "g8-shapes": "중2::5. 도형의 성질",
  "g8-similarity": "중2::6. 도형의 닮음",
  "g8-similarity-area": "중2::7. 닮음의 활용",
  "g8-centroid": "중2::7. 닮음의 활용",
  "g8-pythagoras": "중2::8. 피타고라스 정리",
  "g8-probability": "중2::9. 확률",
  "g9-real": "중3::1. 실수와 그 계산",
  "g9-polynomial": "중3::2. 다항식의 곱셈과 인수분해",
  "g9-equation": "중3::3. 이차방정식",
  "g9-function": "중3::4. 이차함수",
  "g9-trigonometry": "중3::5. 삼각비",
  "g9-circle": "중3::6. 원의 성질",
  "g9-statistics": "중3::7. 통계",
};
/** 탐험 단원의 대단원 열쇠 — 초등 단원이면 null. */
export const arcadeChapterOfUnit = (unitId: string): string | null =>
  CHAPTER_OF[unitId] ?? null;

/** 카드 id 가 단원 id 와 같은 글자인 것(`g8-inequality` · `g8-similarity` …)도 같은 대단원이라 먼저 봐도 된다. */
const SPLIT_CARDS: ReadonlySet<string> = new Set([
  "g7-polyhedron",
  "g7-pyramid-volume",
  "g8-distribution",
  "g8-similarity-area",
  "g8-centroid",
  "g8-pythagoras",
]);
const chapterOfCard = (card: DefinitionCard) =>
  CHAPTER_OF[SPLIT_CARDS.has(card.id) ? card.id : card.unit];

/** 가장 큰 판(5×5) 하나를 채우는 카드 수. */
const DECK_SIZE = 25;

/**
 * 대단원의 복습판 — 그 단원의 카드를 앞에, 모자란 자리는 이미 배운 앞 단원의 카드(가까운 것부터)로 채운다.
 * 아직 안 배운 뒤 단원은 넣지 않는다. 대단원에 카드가 없으면(초등) 예전대로 그 학년 전부 · `lead` 0.
 */
export function arcadeBoardDeck(chapterKey: string): {
  cards: ArcadeBoardCard[];
  lead: number;
} {
  const grade = chapterKey.split("::")[0]!;
  const own = definitionCards.filter(
    (card) => chapterOfCard(card) === chapterKey,
  );
  if (!own.length) return { cards: arcadeBoardCards(grade), lead: 0 };
  const chapters = Object.values(CHAPTER_OF).sort();
  // 앞 학년(초등 카드 포함)은 목록 차례, 중등은 대단원 차례 — «학년 → 단원»으로 줄 세운 뒤 뒤에서부터 고른다
  const order = (card: DefinitionCard) =>
    cardGrade(card) * 100 + Math.max(0, chapters.indexOf(chapterOfCard(card)!));
  const here = order(own[0]!);
  const learned = definitionCards
    .map((card, at) => ({ card, at, order: order(card) }))
    .filter((each) => each.order < here)
    .sort((a, b) => b.order - a.order || b.at - a.at)
    .map(({ card }) => card);
  const cards = [...own, ...learned]
    .flatMap((card) => toBoardCard(card) ?? [])
    .slice(0, DECK_SIZE);
  return { cards, lead: own.length };
}
