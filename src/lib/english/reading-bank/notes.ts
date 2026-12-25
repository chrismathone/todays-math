/**
 * 글 밑 낱말 뜻(«*stethoscope 청진기») — 원고에 달린 것 가운데 이 문항에 꼭 있어야 하는 것만 낸다. 순수 함수다.
 * 원장님 2026-12-26 «이런 단어들은 지문에서 굳이 안 알려줘도 되지 않을까?».
 *
 * 원고의 `notes` 는 «어려운 낱말»의 목록일 뿐이고, 낼지는 고른 문항이 정한다. 지면(`paper.ts`) · 학생에게 얼리는 글과 고르기 창
 * (`unit.ts`)이 이 함수 하나를 쓴다. 빠진 낱말은 정답지의 어휘에 선다.
 *
 * - 꼴 · 차례 · 우리말을 보고 푸는 문항만 고르면 하나도 내지 않는다 — 낱말의 뜻이 답을 가르지 않는다.
 * - 그 밖에는 답을 가르는 자리(보기 · 주어진 상자 · 근거 문장 · 뜻을 묻는 밑줄)에 나오거나, 글에 거듭 나와 모르면 글이 읽히지 않는 것만.
 * - 그 학년까지 배우는 기본 어휘면 내지 않는다. 배운 뜻과 다르게 쓰였으면 낸다.
 *
 * 🔴 근거 문장은 비밀 칸이다. 고른 결과만 학생에게 가고, 무엇 때문에 골랐는지는 내보내지 않는다.
 */
import type { ShownQuestion, ShownText } from "../passage-engine/item";
import type { PassageGrade, PassageType } from "../passage-engine/types";
import {
  CURRICULUM_COMMON,
  CURRICULUM_ELEMENTARY,
  CURRICULUM_OTHER,
} from "../text/basicWords";
import { lemmaCandidates } from "../text/vocabulary";
import { englishTokens } from "../text/words";
import type { ReadingBankUnit } from "./unit";

/** 낱말의 뜻이 답을 가르지 않는 유형 — 조건 영작 · 단어 배열은 쓸 낱말과 우리말을 문항이 준다 */
const BY_FORM: ReadonlySet<PassageType> = new Set([
  "grammar",
  "word_form",
  "word_order",
  "write_condition",
  "order",
  "insertion",
]);
/** 이만큼 나오면 그 글이 다루는 말이다 — 모르면 글 전체가 읽히지 않는다 */
const CENTRAL = 3;

const words = (list: string) => list.split(" ");
/** 교육과정이 그 학년까지 권하는 기본 어휘 — 초등, 중학교 · 공통영어(중3 부터), 그 밖의 과목(고2 부터) */
const learned = {
  early: new Set(words(CURRICULUM_ELEMENTARY)),
  common: new Set(words(CURRICULUM_COMMON)),
  later: new Set(words(CURRICULUM_OTHER)),
};
const learnedBy = (grade: PassageGrade, word: string) =>
  learned.early.has(word) ||
  (!["중1", "중2"].includes(grade) && learned.common.has(word)) ||
  (["고2", "고3"].includes(grade) && learned.later.has(word));

/** 기본 어휘지만 배운 뜻과 다르게 쓰인 것 — 뜻풀이의 첫말로 가른다. 앞에 쓰임을 밝힌 뜻(«(새의) 부리»)은 늘 다른 뜻으로 본다 */
const OTHER_SENSE = new Set(
  (
    "band 띠 · bank 물가 · bark 나무껍질 · base 기지 · beam 활짝 · beam 들보 · beat 박자 · cast 깁스 · channel 물길 · charge 전하 · " +
    "cheap 쩨쩨한 · club 골프채 · column 기둥 · court 궁정 · crown 치관 · entry 응모작 · fine 벌금 · fork 포크 · grain 나뭇결 · gum 잇몸 · " +
    "helmet 투구 · lead 납 · lead 연필심 · lead 샤프심 · margin 차이 · mate 항해사 · note 음 · official 관리 · peer 자세히 · " +
    "perspective 원근법 · pitch 음의 · plane 대패 · platform 승강장 · premium 보험료 · premium 웃돈 · record 음반 · register 계산대 · " +
    "ring 나이테 · scale 비늘 · scale 저울 · scope 관측용 · seal 빈틈없이 · season 양념 · shave 얇게 · shift 교대 · shoot 싹 · stand 받침대 · " +
    "strike 파업 · stroke 노 · swallow 제비 · swell 너울 · thread 스레드 · tick 진드기 · tin 양철 · trail 뒤지다 · trail ~에 · trunk 나무 · " +
    "uniform 균일한 · vessel 혈관 · waste 배설물"
  ).split(" · "),
);
const usualSense = (word: string, ko: string) =>
  !ko.startsWith("(") && !OTHER_SENSE.has(`${word} ${ko.split(/[\s,;(]/)[0]}`);

const stems = (text: string) =>
  englishTokens(text).map((token) => new Set(lemmaCandidates(token)));
/** 글에 그 낱말이 나온 횟수 — 굴절한 꼴도 센다 */
function countIn(text: string, word: string): number {
  const want = stems(word);
  const got = stems(text);
  return got.filter((_, i) =>
    want.every((one, j) =>
      [...(got[i + j] ?? [])].some((stem) => one.has(stem)),
    ),
  ).length;
}

/** 고른 문항과 함께 낼 낱말 뜻 — `shown` 은 그 문항만 드러낸 꼴(`showUnit`) */
export function notesToShow(
  { slot, draft }: Pick<ReadingBankUnit, "slot" | "draft">,
  shown: { texts: readonly ShownText[]; questions: readonly ShownQuestion[] },
): ReadingBankUnit["draft"]["notes"] {
  const asked = shown.questions.filter(({ type }) => !BY_FORM.has(type));
  if (!asked.length || !draft.notes.length) return [];
  const spans = shown.texts.flatMap((text) => text.spans);
  const passage = spans
    .map((span) => ("text" in span ? span.text : " "))
    .join("");
  const deciding = asked.flatMap(({ q, type, choices, box }) => [
    ...choices,
    ...box,
    ...draft.questions.find((one) => one.q === q)!.evidence,
    ...(type === "implication"
      ? spans.flatMap((span) => (span.kind === "under" ? [span.text] : []))
      : []),
  ]);
  const seen = [
    passage,
    ...shown.questions.flatMap(({ choices, box }) => [...choices, ...box]),
  ];
  return draft.notes.filter(
    ({ word, ko }) =>
      !(learnedBy(slot.grade, word.toLowerCase()) && usualSense(word, ko)) &&
      // 고치기 전의 글에만 있는 말은 «틀린 낱말» 문항의 답이다
      seen.some((text) => countIn(text, word) > 0) &&
      (deciding.some((text) => countIn(text, word) > 0) ||
        countIn(passage, word) >= CENTRAL),
  );
}
