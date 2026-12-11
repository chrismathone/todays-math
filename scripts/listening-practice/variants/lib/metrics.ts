/**
 * 세트의 결정적 수치 — 원본과의 겹침 · 난이도 사다리 · 정답 분포.
 * 입력은 글과 시각뿐이고 같은 입력이면 같은 값이다.
 */
import {
  englishTokens,
  ngramOverlap,
  ngrams,
  sentenceCount,
  vocabProfile,
  type WordList,
} from "./textMetrics";
import type { ScriptItem } from "./originalScript";
import { krProfile, type KrLevel } from "./krVocab";

export interface ItemText {
  number: number;
  /** 말 차례(문장)들. */
  lines: string[];
}

export interface ItemOverlap {
  number: number;
  words: number;
  /** 같은 번호 원본 대비 길이 비. */
  lengthRatio: number;
  /** 같은 번호 원본과의 4-gram 겹침 비율. */
  sameNumber4gram: number;
  /** 원본 대본 전체와의 4-gram 겹침 비율. */
  wholeScript4gram: number;
  /** 원본 전체와 겹친 4-gram 종류(저장소 밖 결과 파일에만 둔다). */
  sharedWithWhole: string[];
}

export function overlapByItem(
  items: ItemText[],
  original: ScriptItem[],
  n = 4,
): ItemOverlap[] {
  const originalText = (item: ScriptItem) =>
    item.lines.map((line) => line.en).join(" ");
  const originalByNumber = new Map(
    original.map((item) => [item.number, originalText(item)]),
  );
  // 원본 전체의 n-gram 은 문항마다 따로 만들어 합친다(문항 경계를 넘는 n-gram 을 만들지 않는다).
  const wholeGrams = new Set(
    original.flatMap((item) => ngrams(englishTokens(originalText(item)), n)),
  );
  return items.map((item) => {
    const text = item.lines.join(" ");
    const reference = originalByNumber.get(item.number) ?? "";
    const same = ngramOverlap(text, reference, n);
    const grams = ngrams(englishTokens(text), n);
    const sharedWhole = grams.filter((gram) => wholeGrams.has(gram));
    const words = englishTokens(text).length;
    const referenceWords = englishTokens(reference).length;
    return {
      number: item.number,
      words,
      lengthRatio: referenceWords ? words / referenceWords : 0,
      sameNumber4gram: same.ratio,
      wholeScript4gram: grams.length ? sharedWhole.length / grams.length : 0,
      sharedWithWhole: [...new Set(sharedWhole)],
    };
  });
}

/** 낱말 꼴이 NGSL 에 없는 대문자 낱말은 고유 이름으로 보고 어휘 수치에서 뺀다. */
export function nameTokens(lines: string[], list: WordList): Set<string> {
  const names = new Set<string>();
  for (const line of lines) {
    for (const raw of line.replace(/[’]/g, "'").split(/\s+/)) {
      // 붙임표 낱말(«T-shirt»)은 이름이 아니다.
      if (raw.includes("-")) continue;
      const word = raw.replace(/[^A-Za-z']/g, "").replace(/'s$/, "");
      // 축약(«We'll» · «I'm»)은 이름이 아니다.
      if (!/^[A-Z][a-z]/.test(word) || word.includes("'")) continue;
      const lower = word.toLowerCase();
      if (!list.formToLemma.has(lower)) names.add(lower);
    }
  }
  return names;
}

export interface LadderRow {
  label: string;
  items: number;
  totalWords: number;
  wordsPerItem: number;
  wordsPerSentence: number;
  /** NGSL 1001위 밖 + 목록 밖(이름 · 수 제외) 낱말 비율. */
  beyond1000: number;
  beyond2000: number;
  /** 2022 교육과정 기본 어휘의 초등 권장 800(*) 밖 비율(이름 · 수 제외). */
  krBeyondElementary: number;
  /** 중고 공통 권장 1,200(**)까지도 밖(표 없음 + 목록 밖) 비율. */
  krBeyondMiddle: number;
  /** 8글자 이상 낱말 비율. */
  longWordShare: number;
  /** 말만 잰 속도(낱말 / 말소리 분) — 시각이 있을 때. */
  speechWpm: number | null;
  /** 대화 구간(말 사이 쉼 포함) 속도 — 시각이 있을 때. */
  dialogueWpm: number | null;
}

export function ladderRow(
  label: string,
  items: ItemText[],
  list: WordList,
  kr: Map<string, KrLevel>,
  timing?: {
    speechSeconds: number;
    dialogueSeconds: number;
    timedWords: number;
  },
): LadderRow {
  const lines = items.flatMap((item) => item.lines);
  const tokens = lines.flatMap((line) => englishTokens(line));
  const names = nameTokens(lines, list);
  const sentences = lines.reduce((n, line) => n + sentenceCount(line), 0);
  const profile = vocabProfile(tokens, list, names);
  const school = krProfile(tokens, kr, names);
  const wordTokens = tokens.filter((t) => !/^\d/.test(t));
  const long = wordTokens.filter((t) => t.replace(/'/g, "").length >= 8).length;
  return {
    label,
    items: items.length,
    totalWords: tokens.length,
    wordsPerItem: tokens.length / items.length,
    wordsPerSentence: tokens.length / sentences,
    beyond1000: profile.beyond1000,
    beyond2000: profile.beyond2000,
    krBeyondElementary: school.beyondElementary,
    krBeyondMiddle: school.beyondMiddle,
    longWordShare: wordTokens.length ? long / wordTokens.length : 0,
    speechWpm: timing ? timing.timedWords / (timing.speechSeconds / 60) : null,
    dialogueWpm: timing
      ? timing.timedWords / (timing.dialogueSeconds / 60)
      : null,
  };
}

export const pct = (value: number, digits = 1) =>
  `${(value * 100).toFixed(digits)}%`;
