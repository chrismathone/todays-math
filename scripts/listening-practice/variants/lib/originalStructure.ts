/**
 * 원본 음원 전사(whisper-1 낱말 시각)에서 짜임의 **수치만** 뽑는다 — 글은 내보내지 않는다.
 *
 * 한 문항 = «N번» 읽기 → 한국어 발문(«…고르시오») → 영어 대화 → (배경음 · 답 쓰는 시간) → 다음 «N+1번».
 * 원본은 문항 사이에도 배경음이 깔려 무음 검출로는 경계가 안 나오고(-20 ~ -25dB),
 * whisper 의 구간 시각은 30초 창에 붙어 어긋난다(2026-12-10 첫 측정) — 그래서 낱말 시각으로 잰다.
 * whisper 는 대화 일부를 건너뛰기도 한다 — «발문 끝 → 대화 시작»은 짧은 것(≤ 4초)만 믿는다.
 */
import { englishTokens, werTokens } from "./textMetrics";
import type { ScriptItem } from "./originalScript";

export interface WhisperWord {
  word: string;
  start: number;
  end: number;
}

export interface OriginalItemTiming {
  number: number;
  /** «N번» 읽기 시작(초). */
  promptStart: number;
  /** 발문 끝(«고르시오»의 끝). 못 찾으면 null. */
  promptEnd: number | null;
  /** 발문 끝 → 다음 낱말. whisper 가 대화 머리를 건너뛰면 길어진다(4초 넘으면 중앙값에서 뺀다). */
  promptToNextWord: number | null;
  /** 이 문항 마지막 낱말의 끝 → 다음 «N+1번»(마지막 문항은 끝맺음 안내) 시작. */
  answerGap: number | null;
}

export interface OriginalStructureSummary {
  durationSeconds: number;
  /** 음원 시작 → «1번» 읽기 시작. */
  introSeconds: number;
  /** 마지막 문항 뒤 끝맺음 안내 시작 → 음원 끝. */
  outroSeconds: number | null;
  items: OriginalItemTiming[];
  medians: {
    promptSeconds: number | null;
    promptToDialogue: number | null;
    answerGap: number | null;
  };
}

const NUMBER_WORD = /^\s*(\d{1,2})\s*번/;
const PROMPT_END = /고르시오/;
const round = (value: number) => Math.round(value * 100) / 100;

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const value =
    sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return round(value);
}

/**
 * 문항 번호 읽기를 차례로 찾는다(1, 2, 3 …). «19번과 20번»처럼 묶음 안내가 먼저 오면
 * 그 안내의 «19번과» 를 19 의 시작으로 본다 — 원본은 묶음 안내 뒤에 «19번» 을 다시 읽는다.
 * 앞 번호에서 `minSpacing` 초 안에 나온 다음 번호는 안내 속 낱말로 보고 건너뛴다(«19번과 20번»의 20).
 */
export function findItemStarts(
  words: WhisperWord[],
  minSpacing = 15,
): { index: number; number: number }[] {
  const starts: { index: number; number: number }[] = [];
  let expected = 1;
  words.forEach((word, index) => {
    const match = NUMBER_WORD.exec(word.word);
    const previous = starts[starts.length - 1];
    if (previous && word.start - words[previous.index].start < minSpacing)
      return;
    if (match && Number(match[1]) === expected) {
      starts.push({ index, number: expected });
      expected++;
    }
  });
  return starts;
}

export function summarizeOriginalStructure(
  words: WhisperWord[],
  durationSeconds: number,
  outroPattern = /수고하셨습니다/,
): OriginalStructureSummary {
  const starts = findItemStarts(words);
  const outroIndex = words.findIndex((word) => outroPattern.test(word.word));
  const items = starts.map((start, position) => {
    const endIndex =
      position + 1 < starts.length
        ? starts[position + 1].index
        : outroIndex >= 0
          ? outroIndex
          : words.length;
    const own = words.slice(start.index, endIndex);
    const promptEndOffset = own.findIndex((word) => PROMPT_END.test(word.word));
    const promptEnd = promptEndOffset >= 0 ? own[promptEndOffset].end : null;
    const afterPrompt =
      promptEndOffset >= 0 && promptEndOffset + 1 < own.length
        ? own[promptEndOffset + 1]
        : null;
    const lastWord = own[own.length - 1];
    const following = endIndex < words.length ? words[endIndex].start : null;
    return {
      number: start.number,
      promptStart: round(own[0].start),
      promptEnd: promptEnd === null ? null : round(promptEnd),
      promptToNextWord:
        promptEnd === null || !afterPrompt
          ? null
          : round(afterPrompt.start - promptEnd),
      answerGap:
        following === null || !lastWord
          ? null
          : round(following - lastWord.end),
    } satisfies OriginalItemTiming;
  });
  return {
    durationSeconds: round(durationSeconds),
    introSeconds: items.length ? items[0].promptStart : round(durationSeconds),
    outroSeconds:
      outroIndex >= 0 ? round(durationSeconds - words[outroIndex].start) : null,
    items,
    medians: {
      promptSeconds: median(
        items.flatMap((item) =>
          item.promptEnd === null ? [] : [item.promptEnd - item.promptStart],
        ),
      ),
      promptToDialogue: median(
        items.flatMap((item) =>
          item.promptToNextWord !== null && item.promptToNextWord <= 4
            ? [item.promptToNextWord]
            : [],
        ),
      ),
      answerGap: median(
        items.flatMap((item) =>
          item.answerGap === null ? [] : [item.answerGap],
        ),
      ),
    },
  };
}

/* ───────────── 영어로 받아 적은 원본 — 대화 구간 (2026-12-11) ───────────── */

/**
 * 한국어로 정해진 받아 적기는 영어 대화를 한국어로 **옮겨** 적기도 한다(고3 2025-1: 낱말 818개 가운데 영어 2개).
 * 그래서 새 회차는 `language=en` 으로 한 번 받아 적고(한국어 안내는 영어로 옮겨진다 — 쓰지 않는다),
 * 문항마다 대본의 앞 낱말 · 뒤 낱말을 찾아 대화의 처음과 끝을 정한다.
 */
export interface DialogueSpan {
  number: number;
  /** 대화 첫 낱말의 시작(초). */
  start: number;
  /** 대화 마지막 낱말의 끝(초). */
  end: number;
  /** 대본의 낱말 수(`englishTokens`). */
  words: number;
}

/** 낱말 열의 `at` 자리부터 `pattern` 과 자리마다 견줘 맞은 수. */
function matchesAt(tokens: string[], at: number, pattern: string[]): number {
  let same = 0;
  pattern.forEach((token, offset) => {
    if (tokens[at + offset] === token) same++;
  });
  return same;
}

export function alignDialogueSpans(
  words: WhisperWord[],
  items: ScriptItem[],
  anchor = 5,
  searchWindow = 600,
): DialogueSpan[] {
  // 받아 적은 낱말을 견줄 꼴로(수 낱말 → 숫자 등). 한 낱말이 둘로 갈리면 같은 시각을 나눠 준다.
  const tokens: string[] = [];
  const times: { start: number; end: number }[] = [];
  for (const word of words)
    for (const token of werTokens(word.word)) {
      tokens.push(token);
      times.push({ start: word.start, end: word.end });
    }
  const spans: DialogueSpan[] = [];
  let pointer = 0;
  for (const item of items) {
    const text = item.lines.map((line) => line.en).join(" ");
    const script = werTokens(text);
    if (script.length < anchor * 2) continue;
    const head = script.slice(0, anchor);
    const tail = script.slice(-anchor);
    const need = anchor - 1;
    let start = -1;
    for (
      let at = pointer;
      at <= Math.min(tokens.length - anchor, pointer + searchWindow);
      at++
    )
      if (matchesAt(tokens, at, head) >= need) {
        start = at;
        break;
      }
    if (start < 0) continue;
    let end = -1;
    const from = start + Math.floor(script.length * 0.5);
    const to = Math.min(
      tokens.length - anchor,
      start + Math.ceil(script.length * 1.5) + 10,
    );
    for (let at = from; at <= to; at++)
      if (matchesAt(tokens, at, tail) >= need) {
        end = at + anchor - 1;
        break;
      }
    if (end < 0) {
      pointer = start + anchor;
      continue;
    }
    spans.push({
      number: item.number,
      start: times[start].start,
      end: times[end].end,
      words: englishTokens(text).length,
    });
    pointer = end + 1;
  }
  return spans;
}

/**
 * 원본의 대화 구간 속도(쉼 포함 wpm) — 맞대어 찾은 문항만. 1초에 1 ~ 4.5낱말 밖은 잘못 맞댄 것으로 보고 뺀다.
 */
export function dialogueWpmFromSpans(spans: DialogueSpan[]): {
  wpm: number | null;
  used: number[];
  seconds: number;
  words: number;
} {
  const usable = spans.filter((span) => {
    const seconds = span.end - span.start;
    const perSecond = seconds > 0 ? span.words / seconds : 0;
    return perSecond >= 1 && perSecond <= 4.5;
  });
  const seconds = usable.reduce((n, s) => n + s.end - s.start, 0);
  const words = usable.reduce((n, s) => n + s.words, 0);
  return {
    wpm: seconds > 0 ? words / (seconds / 60) : null,
    used: usable.map((s) => s.number),
    seconds: Math.round(seconds * 100) / 100,
    words,
  };
}
