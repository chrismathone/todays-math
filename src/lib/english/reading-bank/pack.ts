/**
 * 지문 문항 은행 — 엔진이 만든 것을 저장할 단위로 싼다. 두 엔진(지문 엔진 · 문항 엔진)의 결과가 같은 꼴(`slot` · `draft`)이라 길이 하나다.
 * 싣는 도구만 부른다 — 낱말 목록까지 읽는 엔진의 검사(`passage-engine/check.ts`)에 기댄다.
 */
import { isEnglishNotice } from "../notice";
import { hasPhrase, targetsIn } from "../passage-engine/check";
import {
  originalsOf,
  plainSheet,
  showUnit,
  type UnitDraft,
} from "../passage-engine/item";
import type { UnitSlot } from "../passage-engine/plan";
import { lemmaCandidates } from "../text/vocabulary";
import { englishTokens } from "../text/words";
import {
  readingBankUnitSchema,
  type READING_BANK_ENGINES,
  type ReadingBankUnit,
} from "./unit";

const lemmasOf = (text: string) =>
  new Set(englishTokens(text).flatMap((token) => lemmaCandidates(token)));
/**
 * 낱말 뜻에서 답을 뺀다 — «틀린 낱말» 문항(어휘 · 도표)은 고치기 전의 낱말이 답인데, 낱말 뜻은 고치기 전 글로 적는다. 학생이 보는 글과
 * 보기에는 없고 고치기 전 글에만 있는 말을 뺀다(중3 묶음 9 는 그런 글이 여섯 가운데 넷이었다).
 */
export function withoutAnswerWords(
  slot: UnitSlot,
  draft: UnitDraft,
): UnitDraft {
  const original = originalsOf(draft).join("\n");
  const seen = plainSheet(showUnit(slot, draft));
  const [originals, shown] = [lemmasOf(original), lemmasOf(seen)];
  // so + 형용사 + that · spend 시간 -ing — 꼴로 찾는다. 토막(so · that)은 글 곳곳에 남아 있다
  const asWhole = (text: string, _: Set<string>, word: string) =>
    word.includes(" ") && hasPhrase(text, word);
  // «three times as many ~ as ...» — 꼴을 모르는 숙어는 자리를 비워 둔 데서 끊어 영어 토막마다 찾는다
  const inPieces = (text: string, lemmas: Set<string>, word: string) =>
    word
      .split(/\s*(?:~|…|\.{3}|[+/(),]|-ing\b|[가-힣]+)\s*/)
      .filter(Boolean)
      .every((piece) =>
        piece.includes(" ")
          ? hasPhrase(text, piece)
          : lemmaCandidates(piece.toLowerCase()).some((one) => lemmas.has(one)),
      );
  return {
    ...draft,
    glossary: draft.glossary.filter(
      ({ word }) =>
        ![asWhole, inPieces].some(
          (has) => has(original, originals, word) && !has(seen, shown, word),
        ),
    ),
  };
}

/**
 * 배정표에서 짓는 데만 쓴 칸(이름 후보 · 글을 끌고 가는 법 · 길이)은 싣지 않는다. 익힐 낱말 · 숙어는 후보 가운데 글에 쓰인 것만 남긴다.
 * 꼴이 어긋나면 던진다
 */
export function packReadingUnit(
  { slot, draft }: { slot: UnitSlot; draft: UnitDraft },
  more: {
    engine: (typeof READING_BANK_ENGINES)[number];
    title: string;
    figure: string | null;
  },
): ReadingBankUnit {
  const used = targetsIn(slot, originalsOf(draft));
  // 안내문 상자는 글의 꼴로 선다 — 저장한 시험지와 과제에는 글의 종류가 없다
  if (
    isEnglishNotice(originalsOf(draft).join("\n\n")) !==
    (slot.textType === "notice")
  )
    throw new Error(
      `${slot.id} — ${slot.textType === "notice" ? "안내문인데 제목과 «• 이름: 내용» 줄의 꼴이 아닙니다." : "안내문이 아닌데 안내문의 꼴입니다."}`,
    );
  return readingBankUnitSchema.parse({
    schemaVersion: 1,
    engine: more.engine,
    title: more.title.trim().slice(0, 160),
    slot: {
      id: slot.id,
      grade: slot.grade,
      grouping: slot.grouping,
      textType: slot.textType,
      field: slot.field,
      theme: slot.theme,
      targetWords: used.words,
      targetPhrases: used.phrases,
      grammarTopic: slot.grammarTopic,
      questions: slot.questions,
    },
    draft: withoutAnswerWords(slot, draft),
    figure: more.figure,
  });
}
