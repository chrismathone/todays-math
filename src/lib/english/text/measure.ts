/**
 * 영어 글의 수치 — 낱말 · 문장 · 부정 · 수 · 어휘 · 읽기 학년 · 낱말 겹침. 문항 메타데이터의 «잰다» 칸이 쓴다(`items/draft.ts` ·
 * 근거는 `docs/planning/english-item-metadata-20261222.md` §2 · §3). 같은 글이면 늘 같은 값이고, 규칙을 고치면
 * `ENGLISH_ITEM_MEASURE_VERSION` 을 올려 채우기 도구가 다시 재게 한다.
 */
import {
  CURRICULUM_COMMON,
  CURRICULUM_ELEMENTARY,
  CURRICULUM_OTHER,
  NGSL_BEYOND_CURRICULUM,
} from "./basicWords";
import {
  krBand,
  KR_NOT_COUNTED,
  lemmaCandidates,
  type KrLevel,
} from "./vocabulary";
import { englishTokens, splitSentences } from "./words";

const BASIC = new Map<string, KrLevel>();
for (const [words, level] of [
  [CURRICULUM_ELEMENTARY, "E"],
  [CURRICULUM_COMMON, "M"],
  [CURRICULUM_OTHER, "H"],
  [NGSL_BEYOND_CURRICULUM, "H"],
] as const)
  for (const word of words.split(" "))
    if (!BASIC.has(word)) BASIC.set(word, level);

/** 뜻을 나르지 않는 낱말 — 관사 · 대명사 · 조동사 · be/have/do · 전치사 · 접속사 · 대답 */
const FUNCTION_WORDS = new Set(
  `a an the this that these those some any each every no not none all both
  i you he she it we they me him her us them my your his its our their mine yours hers ours theirs
  myself yourself himself herself itself ourselves yourselves themselves
  who whom whose which what when where why how
  am is are was were be been being do does did done doing have has had having
  can could will would shall should may might must
  of in on at to for from by with about into onto over under after before between through during without within
  up down out off as than like near around against toward towards across along
  and or but so if because while though although until since unless whether nor either neither then there here
  yes yeah ok okay oh well too very just also let please o'clock`
    .split(/\s+/)
    .filter(Boolean),
);
const NEGATIVE =
  /\b(?:no|not|never|none|nobody|nothing|nowhere|neither|nor|hardly|rarely|seldom|cannot|without)\b|n['’]t\b/i;
const NUMBER_WORDS = new Set(
  `zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen
  eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion`.split(
    /\s+/,
  ),
);
const round = (value: number, digits: number) =>
  Math.round(value * 10 ** digits) / 10 ** digits;
const isNumber = (token: string) => /^\d/.test(token);
/** 줄 하나가 문장 하나 이상이다 — 제목 · 목록처럼 마침표 없는 줄도 문장으로 센다. */
export const sentencesOf = (text: string) =>
  text.split(/\n+/).flatMap(splitSentences);
export const wordCount = (text: string) => englishTokens(text).length;

export function textShape(texts: readonly string[]) {
  const sentences = texts.flatMap(sentencesOf);
  const lengths = sentences.map(wordCount);
  const words = lengths.reduce((sum, length) => sum + length, 0);
  return {
    words,
    sentences: sentences.length,
    averageSentenceWords: sentences.length
      ? round(words / sentences.length, 1)
      : 0,
    longestSentenceWords: Math.max(0, ...lengths),
    negatives: sentences.filter((sentence) => NEGATIVE.test(sentence)).length,
  };
}

/** 글에 나오는 수 — «three hundred and twenty» · «3:30» · «two thirty» 는 하나다. «that one»의 one 은 세지 않는다. */
export function countNumbers(texts: readonly string[]): number {
  let count = 0;
  for (const part of texts.flatMap((text) =>
    text.replace(/(\d),(?=\d{3}\b)/g, "$1").split(/[,;?!]+|\.(?=\s|$)/),
  )) {
    let run: string[] = [];
    const close = () => {
      if (run.length && !(run.length === 1 && run[0] === "one")) count++;
      run = [];
    };
    for (const token of englishTokens(part)) {
      if (isNumber(token) || NUMBER_WORDS.has(token)) run.push(token);
      else if (token !== "and") close();
    }
    close();
  }
  return count;
}

const isBasic = (word: string) => krBand(word, BASIC) !== "off";
/** 같은 낱말로 볼 꼴 — 목록에 있는 대표형, 없으면 적힌 그대로 */
const lemmaOf = (token: string) =>
  lemmaCandidates(token).find((candidate) => BASIC.has(candidate)) ?? token;

/** 대문자로 적힌, 목록에 없는 낱말은 이름으로 본다 — 어려운 낱말로 잘못 세지 않는 쪽으로 */
function namesIn(texts: readonly string[]): Set<string> {
  const names = new Set<string>();
  const lower = new Set(
    texts.flatMap((text) => text.match(/\b[a-z]+\b/g) ?? []),
  );
  for (const text of texts)
    for (const word of text.match(/\b[A-Z][a-z]+\b/g) ?? []) {
      const token = word.toLowerCase();
      if (!lower.has(token) && !isBasic(token)) names.add(token);
    }
  return names;
}

const contentTokens = (text: string) =>
  englishTokens(text).filter(
    (token) =>
      token.length > 1 &&
      !isNumber(token) &&
      !NUMBER_WORDS.has(token) &&
      !FUNCTION_WORDS.has(token.replace(/n't$|'(?:s|re|ve|ll|d|m)$/, "")) &&
      !FUNCTION_WORDS.has(token),
  );

/** `known` 을 주면 «기본 어휘» 대신 그 목록 밖을 어려운 낱말로 센다(중학교 글 — 그 학년까지의 낱말). */
export function vocabularyOf(
  texts: readonly string[],
  known: Map<string, KrLevel> = BASIC,
) {
  const names = namesIn(texts);
  const content = texts
    .flatMap(contentTokens)
    .map((token) => token.replace(/'s$/, ""))
    .filter((token) => !names.has(token) && !KR_NOT_COUNTED.has(token));
  const hard = content.filter((token) => krBand(token, known) === "off");
  return {
    contentWords: content.length,
    uniqueWords: new Set(content.map(lemmaOf)).size,
    beyondBasicShare: content.length
      ? round(hard.length / content.length, 3)
      : null,
    hardWords: [...new Set(hard)].slice(0, 30),
  };
}

function syllables(word: string): number {
  const bare = word
    .replace(/[^a-z]/g, "")
    .replace(/(?:[^laeiouy]es|[^dt]ed|[^laeiouy]e)$/, (end) => end[0]);
  return Math.max(1, bare.match(/[aeiouy]+/g)?.length ?? 0);
}

/** Flesch-Kincaid 학년. 글이 100낱말보다 짧으면 값이 크게 흔들리지만 식은 같다. */
export function readingGrade(texts: readonly string[]): number | null {
  const { words, sentences } = textShape(texts);
  if (!words) return null;
  const beats = texts
    .flatMap(englishTokens)
    .reduce((sum, token) => sum + syllables(token), 0);
  return round(0.39 * (words / sentences) + 11.8 * (beats / words) - 15.59, 1);
}

/** 보기의 내용어 가운데 글에 그대로(굴절은 같게) 나오는 몫. 내용어가 없는 보기는 null */
export function wordOverlap(
  choice: string,
  texts: readonly string[],
): number | null {
  const wanted = [...new Set(contentTokens(choice).map(lemmaOf))];
  if (!wanted.length) return null;
  const found = new Set(texts.flatMap(contentTokens).map(lemmaOf));
  return round(
    wanted.filter((word) => found.has(word)).length / wanted.length,
    3,
  );
}
