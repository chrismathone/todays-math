/**
 * 문장 구간 맞춤(D-166 · 듣기평가 연습) — 대본 문장을 전사(단어 시각)에 맞대어 문장마다 시작 · 끝 ms 를 얻는다.
 *
 * 🔴 결정적이다 — 같은 입력이면 같은 답. 모델 · 네트워크 · 시계 · 난수를 쓰지 않는다.
 * 🔴 전사 시각은 어림이다. 결과의 `status` 가 `aligned` 가 아니면 사람이 듣고 고친다(교사 검수 화면은 뒤의 일).
 * 음원 파일은 자르지 않는다 — 구간만 낸다(서일 분석 §6 1단계).
 *
 * 방법: 두 쪽을 소리 나는 낱말로 고른 뒤(숫자 → 영어 낱말 · 축약 풀기 · 기호 걷기) 전역 정렬(Needleman–Wunsch)을
 * 한다. 같은 낱말이 이어진 «줄»에 든 짝만 믿고(문항 사이 안내말의 `the` 같은 외톨이 짝은 버린다), 문장의 첫 · 끝 믿는
 * 짝의 시각에 여유(lead · tail)를 붙인다. 짝이 없는 문장은 앞뒤 사이를 낱말 수로 나눠 어림하고 `unaligned` 로 둔다.
 */

export interface ListeningAsrWord {
  text: string;
  startMs: number;
  endMs: number;
}
export interface ListeningScriptSentence {
  /** 대본의 화자 표지 — `M` · `W` · `B` · `G` · 안내 `N`. */
  speaker: string;
  en: string;
}
export type ListeningSentenceAlignStatus = "aligned" | "review" | "unaligned";
export interface AlignedListeningSentence extends ListeningScriptSentence {
  index: number;
  startMs: number;
  endMs: number;
  status: ListeningSentenceAlignStatus;
  /** 믿는 짝(같거나 한 글자 다른 낱말)의 수 / 문장의 낱말 수. */
  matchedTokens: number;
  totalTokens: number;
  /**
   * 구간의 길이가 `LISTENING_MIN_SENTENCE_MS` 이상인가. 🔴 `false` 면 이 문장은 **세트로 옮길 수 없다** — 이웃의 여유에
   * 먹혀 길이가 0 이거나 몇 ms 뿐이다(계약의 `startMs < endMs` 를 못 지나거나 들을 수 없다). 사람이 구간을 정한다.
   * `true` 는 길이만 말한다 — 세트로 옮기려면 `status` 도 `aligned` 이거나 사람이 확인해야 한다.
   */
  usableSpan: boolean;
  /**
   * 문장 **첫 낱말**의 짝 전사 낱말 시작 · **끝 낱말**의 짝 전사 낱말 끝(ms) — 여유 · 흘린 낱말 넓히기 · 이웃과 자르기 **전**의
   * 소리 자리. 그 낱말 자체에 짝이 없으면(전사가 흘림 · `unaligned`) 그쪽은 없다 — 맞은 둘째 낱말은 첫 낱말 소리가 아니다.
   * 문항 가장자리 문장의 구간이 문장 밖 소리(한국어 번호 · 발문 읽기 · 답 쓰는 쉼)를 품지 않게 자르는 데 쓴다(`originalEdges.ts`).
   */
  firstWordMs?: number;
  lastWordMs?: number;
  /**
   * 문장 안 이웃 짝(첫 ~ 끝 짝 사이) 전사 낱말 사이의 가장 긴 틈(ms) — 한 문장 안에서 몇 초씩 비면 짝 하나가 엉뚱한 자리
   * (다시 전사 조각 경계에서 10초 남짓 밀린 낱말 · 3차 검토 3F1)에 붙은 것이다. 짝이 없는 문장은 없다.
   */
  wordGapMs?: number;
}
export interface ListeningAlignment {
  sentences: AlignedListeningSentence[];
  summary: {
    sentences: number;
    aligned: number;
    review: number;
    unaligned: number;
    /** `usableSpan` 이 `false` 인 문장 수. */
    unusableSpans: number;
    scriptTokens: number;
    matchedTokens: number;
    asrWords: number;
  };
}
export interface ListeningAlignOptions {
  /** 이 구간 안의 낱말만 쓰고, 결과도 이 안으로 묶는다(문항 음원 구간). */
  window?: { startMs: number; endMs: number };
  /** 첫 낱말 앞 여유. 기본 250ms. */
  leadMs?: number;
  /** 끝 낱말 뒤 여유. 기본 350ms. */
  tailMs?: number;
}

/** 이보다 짧은 구간은 쓸 수 없다고 본다 — `usableSpan: false`(검토 S2). */
export const LISTENING_MIN_SENTENCE_MS = 200;
/** 정렬표의 칸 수 상한 — 넘으면 문항마다 나눠 맞춘다(회차 전체 한 번은 이 안에 든다). */
export const LISTENING_ALIGN_MAX_CELLS = 25_000_000;
/**
 * 전사가 문장 앞뒤 낱말을 흘렸을 때 낱말 하나에 주는 몫, 길이가 이보다 짧은 낱말은 시각이 뭉개진 것으로 본다.
 * 2026-12-10 중2 2026-2 실측: whisper-1 이 문장 첫 · 끝 낱말을 길이 0 으로 찍거나 끝 낱말을 안 적어 문장 끝이 잘렸다
 * (`docs/planning/tracks/reports/listening-practice-20261210/core.md`).
 */
const MISSING_WORD_MS = 350;
const BLURRED_WORD_MS = 60;
const BLURRED_START_MS = 250;
const BLURRED_END_MS = 300;
/**
 * 문장 가장자리의 «다름» 짝으로 넓힐 때, 그 전사 낱말이 안쪽 짝 낱말과 이보다 멀고 **반대쪽 이웃 낱말에 더 가까우면**
 * 넓히지 않는다 — 첫(끝) 낱말을 흘린 문장이 앞(뒤)의 문항 사이 안내 · 잡음 낱말을 제 낱말로 삼아 몇 초씩 늘어나던 것을
 * 막는다(검토 R1). 잘못 알아들은 가장자리 낱말은 안쪽 낱말에 붙어 있거나(0.1 ~ 0.3초), 부르는 이름 뒤 쉼표처럼 쉼이
 * 길어도 반대쪽이 비어 있다(중2 2026-2 실측: 이름 뒤 0.66초 · 앞은 22초 빔). 문턱만 두면 그 이름을 잘랐다.
 */
const WIDEN_MISMATCH_GAP_MS = 600;
/**
 * 위의 «반대쪽 이웃보다 가까우면»에도 넘지 않는 거리 — 첫 낱말(호칭)을 흘린 문장이 8.2초 앞의 한국어 번호 읽기(숫자로
 * 전사됨)를 제 낱말로 삼아 문항 음원과 첫 문장이 한국어로 시작했다(중2 2026-1 11번 · 3차 검토 3F1 b). 반대쪽(앞 문항 끝)이
 * 더 멀었기 때문이다. 24회차에서 이 길로 넓힌 것은 그것(8.17초)과 0.62 · 0.66 · 0.66초(부르는 이름 뒤 쉼)뿐이었다.
 */
const WIDEN_MISMATCH_MAX_MS = 1_500;

// ─────────────────────────────────────────────
// 대본 글 → 문장
// ─────────────────────────────────────────────

const SPEAKER_NAMES: Record<string, string> = {
  m: "M",
  w: "W",
  b: "B",
  g: "G",
  n: "N",
  man: "M",
  woman: "W",
  boy: "B",
  girl: "G",
  narrator: "N",
};
const SPEAKER_TAG =
  /(?:^|(?<=\s))(Man|Woman|Boy|Girl|Narrator|M|W|B|G|N)\s*:(?=\s|$)/g;
/** 뒤에 대문자가 와도 문장을 끊지 않는 약어. */
const NEVER_SPLIT = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "st",
  "jr",
  "sr",
  "vs",
  "prof",
]);

function splitSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  const end = /[.?!]+["'”’)\]]*(?=\s|$)/g;
  for (let match = end.exec(text); match; match = end.exec(text)) {
    const stop = match.index + match[0].length;
    const before = text.slice(start, match.index);
    const lastWord = (before.match(/([A-Za-z.]+)$/)?.[1] ?? "")
      .replace(/\./g, "")
      .toLowerCase();
    const next = text.slice(stop).trimStart();
    const sentenceEnd =
      next === "" ||
      (!NEVER_SPLIT.has(lastWord) && /^["'“‘(\[]?[A-Z0-9]/.test(next));
    if (!sentenceEnd) continue;
    const sentence = text.slice(start, stop).trim();
    if (sentence) out.push(sentence);
    start = stop;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/** 대본 글(화자 표지 `M:` · `W:` …)을 문장 목록으로. 표지 앞의 글은 안내(`N`). */
export function parseListeningScript(text: string): ListeningScriptSentence[] {
  const flat = text.replace(/\s+/g, " ").trim();
  const turns: { speaker: string; text: string }[] = [];
  let speaker = "N";
  let from = 0;
  for (const match of flat.matchAll(SPEAKER_TAG)) {
    turns.push({ speaker, text: flat.slice(from, match.index) });
    speaker = SPEAKER_NAMES[match[1].toLowerCase()];
    from = match.index + match[0].length;
  }
  turns.push({ speaker, text: flat.slice(from) });
  return turns.flatMap((turn) =>
    splitSentences(turn.text.trim()).map((en) => ({
      speaker: turn.speaker,
      en,
    })),
  );
}

// ─────────────────────────────────────────────
// 낱말 고르기
// ─────────────────────────────────────────────

const ONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

function numberWords(value: number): string[] {
  if (value < 20) return [ONES[value]];
  if (value < 100)
    return [
      TENS[Math.floor(value / 10)],
      ...(value % 10 ? [ONES[value % 10]] : []),
    ];
  if (value < 1000)
    return [
      ONES[Math.floor(value / 100)],
      "hundred",
      ...(value % 100 ? numberWords(value % 100) : []),
    ];
  if (value < 1_000_000)
    return [
      ...numberWords(Math.floor(value / 1000)),
      "thousand",
      ...(value % 1000 ? numberWords(value % 1000) : []),
    ];
  return String(value).split("");
}
const ORDINAL_IRREGULAR: Record<string, string> = {
  one: "first",
  two: "second",
  three: "third",
  five: "fifth",
  eight: "eighth",
  nine: "ninth",
  twelve: "twelfth",
};
function ordinalWords(value: number): string[] {
  const words = numberWords(value);
  const last = words[words.length - 1];
  words[words.length - 1] =
    ORDINAL_IRREGULAR[last] ??
    (last.endsWith("y") ? `${last.slice(0, -1)}ieth` : `${last}th`);
  return words;
}
/** 같은 말의 다른 표기. */
const SPELLINGS: Record<string, string> = { ok: "okay" };
const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, "can not"],
  [/\bwon't\b/g, "will not"],
  [/\blet's\b/g, "let us"],
  [/\bi'm\b/g, "i am"],
  [/n't\b/g, " not"],
  [/'re\b/g, " are"],
  [/'ll\b/g, " will"],
  [/'ve\b/g, " have"],
];

/** 소리 나는 낱말 목록 — 맞춤에만 쓴다(화면에 보이는 글은 대본 그대로). */
export function normalizeListeningTokens(text: string): string[] {
  let value = text
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\$(\d+(?:\.\d+)?)/g, "$1 dollars")
    .replace(/(\d)%/g, "$1 percent")
    .replace(/&/g, " and ")
    .replace(/(\d)(am|pm)\b/g, "$1 $2")
    .replace(/(\d):(\d)/g, "$1 $2")
    // 전사는 시각을 «7.25 p.m.» 로도 적는다 — 소수가 아니라 시각이다.
    .replace(/\b(\d{1,2})\.(\d{2})(?=\s*[ap]\.?\s?m\b)/g, "$1 $2")
    .replace(/(\d)\.(\d)/g, "$1 point $2")
    .replace(/\b([a-z])\.(?=[a-z]\.)/g, "$1")
    .replace(/\b([a-z]{1,4})\.(?=[\s,;!?"')\]]|$)/g, "$1");
  for (const [pattern, replacement] of CONTRACTIONS)
    value = value.replace(pattern, replacement);
  return value
    .replace(/[-–—/]/g, " ")
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^'+|'+$/g, ""))
    .filter(Boolean)
    .flatMap((token) => {
      if (/^\d+$/.test(token)) return numberWords(Number(token));
      const ordinal = token.match(/^(\d+)(st|nd|rd|th)$/);
      if (ordinal) return ordinalWords(Number(ordinal[1]));
      return [SPELLINGS[token] ?? token];
    });
}

// ─────────────────────────────────────────────
// 정렬
// ─────────────────────────────────────────────

const SCORE = { exact: 6, near: 2, mismatch: -3, gap: -2 } as const;
type Pair = { i: number; j: number; kind: "exact" | "near" | "mismatch" };

function oneEditApart(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1)
    return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function align(script: readonly string[], asr: readonly string[]): Pair[] {
  const n = script.length;
  const m = asr.length;
  const width = m + 1;
  const score = new Int32Array((n + 1) * width);
  /** 0 대각 · 1 위(대본 낱말 건너뜀) · 2 왼쪽(전사 낱말 건너뜀) */
  const move = new Uint8Array((n + 1) * width);
  const kinds = new Uint8Array((n + 1) * width);
  for (let i = 1; i <= n; i += 1) {
    score[i * width] = i * SCORE.gap;
    move[i * width] = 1;
  }
  for (let j = 1; j <= m; j += 1) {
    score[j] = j * SCORE.gap;
    move[j] = 2;
  }
  for (let i = 1; i <= n; i += 1) {
    const token = script[i - 1];
    for (let j = 1; j <= m; j += 1) {
      const word = asr[j - 1];
      const kind = token === word ? 0 : oneEditApart(token, word) ? 1 : 2;
      const diagonal =
        score[(i - 1) * width + j - 1] +
        (kind === 0 ? SCORE.exact : kind === 1 ? SCORE.near : SCORE.mismatch);
      const up = score[(i - 1) * width + j] + SCORE.gap;
      const left = score[i * width + j - 1] + SCORE.gap;
      const cell = i * width + j;
      // 같은 점수면 대각 → 위 → 왼쪽(결정적).
      if (diagonal >= up && diagonal >= left) {
        score[cell] = diagonal;
        move[cell] = 0;
        kinds[cell] = kind;
      } else if (up >= left) {
        score[cell] = up;
        move[cell] = 1;
      } else {
        score[cell] = left;
        move[cell] = 2;
      }
    }
  }
  const pairs: Pair[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const cell = i * width + j;
    if (i > 0 && j > 0 && move[cell] === 0) {
      pairs.push({
        i: i - 1,
        j: j - 1,
        kind:
          kinds[cell] === 0 ? "exact" : kinds[cell] === 1 ? "near" : "mismatch",
      });
      i -= 1;
      j -= 1;
    } else if (i > 0 && (j === 0 || move[cell] === 1)) i -= 1;
    else j -= 1;
  }
  return pairs.reverse();
}

/** 같은 낱말 짝이 앞이나 뒤로 이어져 있어야 믿는다 — 외톨이 짝(문항 사이 안내말의 `the`)은 버린다. */
function trustedPairs(pairs: readonly Pair[]): Set<number> {
  const good = (pair: Pair | undefined) =>
    pair !== undefined && pair.kind !== "mismatch";
  const trusted = new Set<number>();
  pairs.forEach((pair, position) => {
    if (!good(pair)) return;
    const previous = pairs[position - 1];
    const next = pairs[position + 1];
    const joined = (a: Pair | undefined, b: Pair | undefined) =>
      good(a) && good(b) && b!.i === a!.i + 1 && b!.j === a!.j + 1;
    if (joined(previous, pair) || joined(pair, next)) trusted.add(position);
  });
  return trusted;
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

export function alignScriptToWords(
  script: readonly ListeningScriptSentence[],
  words: readonly ListeningAsrWord[],
  options: ListeningAlignOptions = {},
): ListeningAlignment {
  if (!script.length) throw new Error("맞출 대본 문장이 없습니다.");
  const leadMs = options.leadMs ?? 250;
  const tailMs = options.tailMs ?? 350;
  const window = options.window;
  const used = words.filter(
    (word) =>
      !window || (word.startMs >= window.startMs && word.endMs <= window.endMs),
  );
  if (!window && !used.length)
    throw new Error("전사 낱말도 구간도 없어 시각을 어림할 수 없습니다.");
  // 창이 없으면 음원 처음(0)부터 끝 낱말 뒤 여유까지.
  const low = window?.startMs ?? 0;
  const high = window?.endMs ?? used[used.length - 1].endMs + tailMs;

  const tokens: { sentence: number; text: string }[] = [];
  const sentenceTokens = script.map((sentence, index) => {
    const list = normalizeListeningTokens(sentence.en);
    const first = tokens.length;
    for (const text of list) tokens.push({ sentence: index, text });
    return { first, count: list.length };
  });
  const asrTokens: { word: number; text: string }[] = [];
  used.forEach((word, index) => {
    for (const text of normalizeListeningTokens(word.text))
      asrTokens.push({ word: index, text });
  });
  if (tokens.length * asrTokens.length > LISTENING_ALIGN_MAX_CELLS)
    throw new Error(
      `정렬표가 너무 큽니다(${tokens.length} × ${asrTokens.length}). 문항마다 나눠 맞추세요.`,
    );

  const pairs = asrTokens.length
    ? align(
        tokens.map((token) => token.text),
        asrTokens.map((token) => token.text),
      )
    : [];
  const trusted = trustedPairs(pairs);
  /** 문장마다 첫 · 끝 기준 짝(믿는 짝에서 대각으로 이어진 짝까지 두 걸음 넓힌다). */
  const spans = script.map(() => ({
    first: -1,
    last: -1,
    matched: 0,
  }));
  pairs.forEach((pair, position) => {
    if (!trusted.has(position)) return;
    const span = spans[tokens[pair.i].sentence];
    span.matched += 1;
    if (span.first < 0) span.first = position;
    span.last = position;
  });
  const sameSentenceDiagonal = (a: Pair, b: Pair) =>
    b.i === a.i + 1 &&
    b.j === a.j + 1 &&
    tokens[a.i].sentence === tokens[b.i].sentence;
  const wordAt = (pair: Pair) => used[asrTokens[pair.j].word];
  /** «다름» 짝은 안쪽 짝 낱말에 붙어 있거나, 반대쪽 이웃보다 문장 쪽에 가까울 때만 문장의 낱말로 삼는다. */
  const close = (outer: Pair, inner: Pair, before: boolean) => {
    if (outer.kind !== "mismatch") return true;
    const at = asrTokens[outer.j].word;
    const word = used[at];
    const toSentence = before
      ? wordAt(inner).startMs - word.endMs
      : word.startMs - wordAt(inner).endMs;
    if (toSentence <= WIDEN_MISMATCH_GAP_MS) return true;
    if (toSentence > WIDEN_MISMATCH_MAX_MS) return false;
    const neighbour = used[before ? at - 1 : at + 1];
    const away = !neighbour
      ? Number.POSITIVE_INFINITY
      : before
        ? word.startMs - neighbour.endMs
        : neighbour.startMs - word.endMs;
    return toSentence <= away;
  };
  for (const span of spans) {
    if (span.first < 0) continue;
    for (let step = 0; step < 2; step += 1) {
      const previous = pairs[span.first - 1];
      if (
        previous &&
        sameSentenceDiagonal(previous, pairs[span.first]) &&
        close(previous, pairs[span.first], true)
      )
        span.first -= 1;
      const next = pairs[span.last + 1];
      if (
        next &&
        sameSentenceDiagonal(pairs[span.last], next) &&
        close(next, pairs[span.last], false)
      )
        span.last += 1;
    }
  }

  const wordOf = (position: number) => wordAt(pairs[position]);
  const extend = script.map(() => ({ start: 0, end: 0 }));
  const result: AlignedListeningSentence[] = script.map((sentence, index) => {
    const span = spans[index];
    const { count } = sentenceTokens[index];
    if (span.first < 0)
      return {
        index,
        speaker: sentence.speaker,
        en: sentence.en,
        startMs: Number.NaN,
        endMs: Number.NaN,
        status: "unaligned",
        matchedTokens: 0,
        totalTokens: count,
        usableSpan: false,
      };
    const firstWord = wordOf(span.first);
    const lastWord = wordOf(span.last);
    const rawStart = firstWord.startMs;
    const rawEnd = lastWord.endMs;
    const firstToken = pairs[span.first].i - sentenceTokens[index].first;
    const lastToken = pairs[span.last].i - sentenceTokens[index].first;
    // 전사가 흘린 앞뒤 낱말 · 길이 0 으로 뭉갠 끝 낱말만큼 넓힐 몫(이웃 문장 앞에서 멈춘다 — 아래).
    extend[index] = {
      start:
        firstToken * MISSING_WORD_MS +
        (firstWord.endMs - firstWord.startMs < BLURRED_WORD_MS
          ? BLURRED_START_MS
          : 0),
      end:
        (count - 1 - lastToken) * MISSING_WORD_MS +
        (lastWord.endMs - lastWord.startMs < BLURRED_WORD_MS
          ? BLURRED_END_MS
          : 0),
    };
    const edgesCovered = firstToken <= 1 && lastToken >= count - 2;
    // 같은 전사 낱말에 두 대본 낱말이 짝지어진 자리는 «시작 − 끝»이 음수라 0 을 넘지 않는다.
    let wordGapMs = 0;
    for (let position = span.first + 1; position <= span.last; position += 1)
      wordGapMs = Math.max(
        wordGapMs,
        wordOf(position).startMs - wordOf(position - 1).endMs,
      );
    return {
      index,
      speaker: sentence.speaker,
      en: sentence.en,
      startMs: rawStart,
      endMs: rawEnd,
      status:
        span.matched / count >= 0.6 && edgesCovered ? "aligned" : "review",
      matchedTokens: span.matched,
      totalTokens: count,
      usableSpan: false,
      ...(firstToken === 0 ? { firstWordMs: rawStart } : {}),
      ...(lastToken === count - 1 ? { lastWordMs: rawEnd } : {}),
      wordGapMs,
    };
  });

  // 흘린 낱말 몫을 넓히되 이웃 문장의 짝 낱말을 넘지 않는다. 그 뒤 여유를 붙이고,
  // 이웃과 겹치면 두 문장 사이(여유 붙이기 전)의 가운데에서 자른다.
  const anchored = result.filter((sentence) => sentence.status !== "unaligned");
  const raw = anchored.map((sentence, k) => ({
    start: Math.max(
      sentence.startMs - extend[sentence.index].start,
      k > 0 ? anchored[k - 1].endMs : low,
    ),
    end: Math.min(
      sentence.endMs + extend[sentence.index].end,
      k < anchored.length - 1 ? anchored[k + 1].startMs : high,
    ),
  }));
  anchored.forEach((sentence, k) => {
    sentence.startMs = clamp(raw[k].start - leadMs, low, high);
    sentence.endMs = clamp(raw[k].end + tailMs, low, high);
    if (k > 0 && anchored[k - 1].endMs > sentence.startMs) {
      const cut = clamp(
        Math.round((raw[k - 1].end + raw[k].start) / 2),
        low,
        high,
      );
      anchored[k - 1].endMs = Math.max(cut, anchored[k - 1].startMs);
      sentence.startMs = cut;
    }
  });

  // 짝이 없는 문장은 앞뒤 사이를 낱말 수로 나눈다.
  for (let index = 0; index < result.length;) {
    if (result[index].status !== "unaligned") {
      index += 1;
      continue;
    }
    let stop = index;
    while (stop < result.length && result[stop].status === "unaligned")
      stop += 1;
    const from = index > 0 ? result[index - 1].endMs : low;
    const to = stop < result.length ? result[stop].startMs : high;
    const weights = result
      .slice(index, stop)
      .map((s) => Math.max(1, s.totalTokens));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let at = from;
    for (let k = index; k < stop; k += 1) {
      const next =
        k === stop - 1
          ? to
          : Math.round(at + ((to - from) * weights[k - index]) / total);
      result[k].startMs = at;
      result[k].endMs = next;
      at = next;
    }
    index = stop;
  }

  // 마지막 손질 — 앞 문장 뒤에서 시작한다. 구간이 너무 짧으면 쓸 수 없다는 표지를 달고 «맞춤»에서 내린다.
  result.forEach((sentence, index) => {
    const previousEnd = index > 0 ? result[index - 1].endMs : low;
    if (sentence.startMs < previousEnd) sentence.startMs = previousEnd;
    if (sentence.endMs <= sentence.startMs)
      sentence.endMs = Math.min(sentence.startMs + 1, high);
    sentence.usableSpan =
      sentence.endMs - sentence.startMs >= LISTENING_MIN_SENTENCE_MS;
    if (!sentence.usableSpan && sentence.status === "aligned")
      sentence.status = "review";
  });

  const count = (status: ListeningSentenceAlignStatus) =>
    result.filter((sentence) => sentence.status === status).length;
  return {
    sentences: result,
    summary: {
      sentences: result.length,
      aligned: count("aligned"),
      review: count("review"),
      unaligned: count("unaligned"),
      unusableSpans: result.filter((sentence) => !sentence.usableSpan).length,
      scriptTokens: tokens.length,
      matchedTokens: result.reduce(
        (sum, sentence) => sum + sentence.matchedTokens,
        0,
      ),
      asrWords: used.length,
    },
  };
}
