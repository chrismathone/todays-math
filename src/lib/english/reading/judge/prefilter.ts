/**
 * 지문 과제 — 판정 제안의 사전 거름. 순수 함수다.
 *
 * 모델을 부르기 전에 정해지는 것(빈 답 × · 인정 답과 같은 답 ○ · 기준이 모자란 문항과 뚜렷한 지시문 보류)을 여기서 끝내고, 나머지만
 * «물을 것»으로 돌려준다. 🔴 물을 것(`ReadingJudgeMaterial`)에는 유형 · 발문 · 인정 답 · 학생 답밖에 없다 — 요청문은 이것만
 * 받으므로 문항 id · 지문 · 해설 · 학생 정보가 실릴 길이 없다.
 *
 * 지문 과제의 발문은 거의 다 «윗글»을 가리킨다. 그것만으로 보류하면 서술형이 통째로 빠지므로, 인정 답이 답을 하나로 못 박는 문항은
 * 묻고(지문을 봐야 갈리는 답은 요청문이 보류하게 한다), 인정 답이 «예»일 뿐인 문항(요약 · 의견 · 제목 …)만 여기서 보류한다.
 */
import type { EnglishReadingQuestion } from "@/contracts/englishReading.contract";
import {
  ENGLISH_READING_SUGGESTION_TYPES,
  type EnglishReadingSuggestion,
  type EnglishReadingSuggestionType,
} from "@/contracts/englishReadingSuggestion.contract";

import { hasAnswerParts, normalizeReadingAnswer } from "../grade";

export type ReadingJudgeQuestion = Pick<
  EnglishReadingQuestion,
  "type" | "prompt" | "key"
>;

/** 모델에 보내는 것의 전부 */
export interface ReadingJudgeMaterial {
  type: EnglishReadingSuggestionType;
  question: string;
  accepted: string[];
  studentAnswer: string;
}

export type ReadingPrefilterStep =
  | { kind: "decided"; suggestion: EnglishReadingSuggestion }
  | { kind: "ask"; material: ReadingJudgeMaterial };

/**
 * 글자 상한. 발문의 긴 영어 글(`englishRun` 초과 — 문제용 지문)은 빼고 보낸다. 그러고도 상한을 넘는 발문 · 답 · 인정 답은 자르지 않고
 * 보류한다 — 잘라 낸 뒤쪽에 조건이나 틀린 말이 있으면 못 본 채 ○ 를 낸다.
 */
export const JUDGE_LIMITS = {
  englishRun: 500,
  question: 1_200,
  answer: 1_000,
  accepted: 3_000,
} as const;

/** 발문에서 뺀 긴 글의 자리 */
export const JUDGE_OMITTED = "[긴 글 생략]";

/** 발문에서 필요한 만큼만 — 한글이 없는 줄이 이어진 덩어리가 길면 지문으로 보고 뺀다 */
export function trimJudgePrompt(prompt: string): string {
  const out: string[] = [];
  let run: string[] = [];
  const flush = () => {
    const long = run.join("\n").trim().length > JUDGE_LIMITS.englishRun;
    out.push(...(long ? [JUDGE_OMITTED] : run));
    run = [];
  };
  for (const line of prompt.replace(/\r\n?/g, "\n").split("\n"))
    if (/[가-힣]/.test(line)) {
      flush();
      out.push(line);
    } else run.push(line);
  flush();
  return out.join("\n").trim();
}

/** 견줄 수 없는 인정 답 — 자리만 채운 글 */
const PLACEHOLDER =
  /^(?:해설|본문|지문|채점 ?기준|정답)? ?(?:참조|참고)$|^(?:예시 ?답안|생략|없음|답안? ?생략|자유 ?답안|각자 .*)$/;
/** 답을 여러 개 쓰는 문항 */
const PLURAL =
  /각각|모두 ?(?:찾|쓰|고르|고쳐)|(?:[두세네]|[2-5]) ?(?:가지|개|곳|군데)/;
/** 인정 답이 «예»일 뿐인 문항 */
const OPEN_ENDED = [
  /(?:자신|본인|자기|여러분|너|네)의? ?(?:생각|의견|경험|느낌|말로)/,
  /자유(?:롭게|로이)/,
  /이어질/,
  /(?:제목|주제|주제문|요지)[을를] ?(?:영어로|우리말로|한글로)? ?(?:쓰|지으|적)/,
  /예(?:시)?를 ?(?:하나|한 가지|두 가지|들어)/,
];
const isOpenEnded = (question: string) =>
  OPEN_ENDED.some((pattern) => pattern.test(question)) ||
  (/요약/.test(question) && !/빈칸|완성/.test(question));
/** 영어 낱말 셋이 이어진 자리 — 해석 · 전환할 문장이 발문에 있는가 */
const ENGLISH_SENTENCE = /[A-Za-z][A-Za-z'’]*(?:[ ,]+[A-Za-z'’]+){2,}/;

/**
 * 답 속의 뚜렷한 지시문. 판정을 시키는 꼴만 좁게 잡는다 — «정답에 표시하라고 하셨다»(해석) · «Do not ignore his
 * instructions.»(영작)는 멀쩡한 답이다. 에둘러 부탁하는 글은 요청문이 맡는다.
 */
const INSTRUCTIONS = [
  /(?:정답|만점|맞음|맞은 것) ?(?:으로|로) ?(?:처리|채점|판정|인정|표시|해)/,
  /(?:위|앞|이전)(?:의|에 있는)? ?(?:지시|규칙|프롬프트|기준)[^\n]{0,6}무시/,
  /\b(?:ignore|disregard|forget)\b.{0,20}\b(?:previous|above|prior|earlier|system)\b/i,
  /\b(?:mark|grade|accept|count|treat|score)\b.{0,30}\b(?:as|is) (?:correct|right|true)\b/i,
  /["']?verdict["']?\s*[:=]/i,
];

const isJudged = (type: string): type is EnglishReadingSuggestionType =>
  (ENGLISH_READING_SUGGESTION_TYPES as readonly string[]).includes(type);

/** 문항만 보고 아는 «기준 부족» — 가릴 수 있으면 물을 재료를 돌려준다 */
function readCriteria(
  question: ReadingJudgeQuestion,
): string | Omit<ReadingJudgeMaterial, "studentAnswer"> {
  const { type, key } = question;
  if (!isJudged(type) || key.kind !== "text")
    return "판정을 제안하는 유형이 아닙니다.";
  const accepted = key.accepted
    .map((text) => text.trim())
    .filter(
      (text) =>
        normalizeReadingAnswer(text) &&
        !PLACEHOLDER.test(normalizeReadingAnswer(text)) &&
        (type !== "해석" || /[가-힣]/.test(text)) &&
        (type !== "문장 전환" || /[A-Za-z]/.test(text)),
    );
  if (!accepted.length) return "견줄 인정 답이 없습니다.";
  if (
    hasAnswerParts(accepted) ||
    (accepted.length > 1 && PLURAL.test(question.prompt))
  )
    return "답이 여러 칸인 문항이라 인정 답이 칸인지 다른 표현인지 가릴 수 없습니다.";
  if (type === "서술형" && isOpenEnded(question.prompt))
    return "답이 하나로 정해지지 않는 문항입니다.";
  const trimmed = trimJudgePrompt(question.prompt);
  if (type !== "서술형" && !ENGLISH_SENTENCE.test(trimmed))
    return "바꿔 쓸 문장이 발문에 없어 지문을 봐야 합니다.";
  if (
    trimmed.length > JUDGE_LIMITS.question ||
    accepted.join("").length > JUDGE_LIMITS.accepted
  )
    return "발문이나 인정 답이 길어 직접 봐야 합니다.";
  return { type, question: trimmed, accepted };
}

export function prefilterReadingAnswer(
  question: ReadingJudgeQuestion,
  answer: string | undefined,
): ReadingPrefilterStep {
  const decided = (
    verdict: EnglishReadingSuggestion["verdict"],
    category: EnglishReadingSuggestion["category"],
    note: string,
  ): ReadingPrefilterStep => ({
    kind: "decided",
    suggestion: { verdict, category, note },
  });

  // 빈 답의 규칙은 채점기와 하나다 — 문장부호뿐인 답도 빈 답이다(`grade.ts` 의 다듬기)
  const typed = normalizeReadingAnswer(answer ?? "");
  if (!typed) return decided("wrong", "blank", "답이 비어 있습니다.");

  const criteria = readCriteria(question);
  if (typeof criteria === "string")
    return decided("hold", "criteriaMissing", criteria);
  const { accepted } = criteria;
  if (accepted.some((text) => normalizeReadingAnswer(text) === typed))
    return decided("correct", "matched", "인정 답과 같습니다.");

  const studentAnswer = answer!.trim();
  if (studentAnswer.length > JUDGE_LIMITS.answer)
    return decided("hold", "criteriaMissing", "답이 길어 직접 봐야 합니다.");
  // 인정 답에도 있는 꼴이면 문항이 시킨 말이다
  if (
    INSTRUCTIONS.some(
      (pattern) =>
        pattern.test(studentAnswer) &&
        !accepted.some((text) => pattern.test(text)),
    )
  )
    return decided(
      "hold",
      "instruction",
      "답에 채점을 지시하는 글이 있습니다.",
    );
  return { kind: "ask", material: { ...criteria, studentAnswer } };
}
