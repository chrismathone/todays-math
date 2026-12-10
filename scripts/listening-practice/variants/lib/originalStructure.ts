/**
 * 원본 음원 전사(whisper-1 낱말 시각)에서 짜임의 **수치만** 뽑는다 — 글은 내보내지 않는다.
 *
 * 한 문항 = «N번» 읽기 → 한국어 발문(«…고르시오») → 영어 대화 → (배경음 · 답 쓰는 시간) → 다음 «N+1번».
 * 원본은 문항 사이에도 배경음이 깔려 무음 검출로는 경계가 안 나오고(-20 ~ -25dB),
 * whisper 의 구간 시각은 30초 창에 붙어 어긋난다(2026-12-10 첫 측정) — 그래서 낱말 시각으로 잰다.
 * whisper 는 대화 일부를 건너뛰기도 한다 — «발문 끝 → 대화 시작»은 짧은 것(≤ 4초)만 믿는다.
 */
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
