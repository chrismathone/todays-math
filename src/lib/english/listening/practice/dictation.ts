/**
 * 듣기평가 연습의 받아쓰기(D-166) — 빈칸 고르기 · 글자 판정 · 점수. 모두 결정적 순수 함수다.
 *
 * 서일 Power Listening 의 받아쓰기(분석 보고서 §2-4)를 기능으로 따랐다. 문장 · 해석은 우리 것이다.
 *  - 기본형: 문장마다 핵심어 몇 개만 빈칸. 고르는 규칙은 아래 `basicBlankIndexes` 한 곳.
 *  - 심화형: 문장 전체가 빈칸 · 글자 수만큼 · 문장 부호와 아포스트로피 · 붙임표 · 시각의 쌍점은 미리 찍는다.
 *  - 판정: 대소문자 · 앞뒤 부호 · 따옴표 꼴(굽은 ’ 와 곧은 ')은 가리지 않는다. 기본형은 숫자 표기
 *    (15 = fifteen)를 같게 본다. 심화형은 글자 칸이 정해져 있어 글자 그대로만 본다.
 *  - 점수: 문장마다 100/0(모든 빈칸이 맞아야 그 문장이 맞다). 빈칸이 없는 문장은 점수에 안 넣는다.
 *    넘긴 문장 · 안 보낸 문장은 0. 점수 = 맞힌 문장 / 점수 낼 문장 × 100(반올림). 합격선 기본 70.
 */

export type DictationForm = "basic" | "advanced";
export const DICTATION_FORMS = ["basic", "advanced"] as const;
export const DICTATION_DEFAULT_PASS_MARK = 70;
/** 기본형 한 문장의 빈칸 상한 · 후보 몇 개마다 하나를 비우나 */
export const BASIC_MAX_BLANKS = 3;
export const BASIC_CANDIDATES_PER_BLANK = 4;

export type DictationToken =
  | { kind: "word"; text: string; start: boolean }
  | { kind: "text"; text: string };

export type DictationPart =
  | { kind: "text"; text: string }
  | { kind: "blank"; slot: number; letters: number };

export interface DictationSheet {
  /** 화면에 그릴 조각 — 빈칸의 답은 없다 */
  parts: DictationPart[];
  /** 빈칸 차례대로의 답 — 🔴 그 문항의 받아쓰기 단계에서만 학생에게 간다(`view.ts` — 서일처럼 글자마다 판정). 듣기 · 문제 · 다시 듣기 · 실전 화면에는 없다 */
  answers: string[];
}

const WORD =
  /\d+(?:[.,:]\d+)+|[A-Za-z0-9]+(?:[-'’][A-Za-z0-9]+)*|\s+|[^\sA-Za-z0-9]/g;
const APOSTROPHE = /['’]/;

/** 낱말 · 숫자 · 부호로 나눈다. `start` 는 «문장의 첫 낱말»(맨 앞 또는 . ? ! 뒤)이다. */
export function tokenize(en: string): DictationToken[] {
  const out: DictationToken[] = [];
  let start = true;
  for (const match of en.matchAll(WORD)) {
    const text = match[0];
    if (/^[A-Za-z0-9]/.test(text)) {
      out.push({ kind: "word", text, start });
      start = false;
    } else {
      if (/[.?!]/.test(text)) start = true;
      const last = out[out.length - 1];
      if (last?.kind === "text") last.text += text;
      else out.push({ kind: "text", text });
    }
  }
  return out;
}

/**
 * 기능어 — 기본형에서 비우지 않는다. 관사 · 대명사 · 조동사 · 전치사 · 접속사 · 맞장구 · 의문사.
 * «one» 은 «this one» 처럼 대명사로 많이 쓰여 숫자 우선에서 뺀다.
 */
const FUNCTION_WORDS = new Set(
  (
    "a an the i you he she it we they me him her us them my your his its our their mine yours ours theirs " +
    "this that these those one ones someone something anyone anything everyone everything " +
    "am is are was were be been being do does did done have has had will would can could shall should may might must " +
    "in on at to for of with from by about into over after before up down out off than through during until " +
    "and or but so if because when while as then also too very just not no yes " +
    "oh okay ok well um uh hi hello hey bye there here what who whom whose how why where which " +
    "let get got go going all some any much many more most really sure"
  ).split(" "),
);

const UNITS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

/**
 * 숫자 낱말(«twenty-five» · «one hundred») 또는 숫자(«25» · 천 단위 쉼표 «1,500»)의 값. 시각 · 소수는 null.
 * «and» 는 숫자 낱말 사이에서만 넘긴다 — 숫자 낱말이 하나도 없으면 null(«and» 가 0 이 되던 구멍).
 */
export function numberValue(text: string): number | null {
  const value = normalizeTyped(text);
  if (/^\d+$/.test(value)) return Number(value);
  if (/^\d{1,3}(?:,\d{3})+$/.test(value))
    return Number(value.replace(/,/g, ""));
  const parts = value.split(/[-\s]+/).filter(Boolean);
  let total = 0;
  let current = 0;
  let seen = false;
  for (const part of parts) {
    if (part in UNITS) current += UNITS[part]!;
    else if (part === "hundred") current = (current || 1) * 100;
    else if (part === "thousand") {
      total += (current || 1) * 1000;
      current = 0;
    } else if (part === "and") continue;
    else return null;
    seen = true;
  }
  return seen ? total + current : null;
}

const isNumberWord = (text: string) =>
  /^\d/.test(text) || numberValue(text) !== null;

/**
 * 문항 안의 이름 — 대본에서 문장 가운데(첫 낱말이 아닌 자리)에 대문자로 나온 낱말과 두 글자 이상의 화자 표지.
 * 문장 첫머리의 «Jennifer» 는 혼자서는 이름인지 모른다 — 이 목록에 있으면 이름으로 본다.
 */
export function itemNames(
  sentences: readonly { speaker: string; en: string }[],
): Set<string> {
  const names = new Set<string>();
  for (const sentence of sentences) {
    if (sentence.speaker.trim().length >= 2)
      names.add(sentence.speaker.trim().toLowerCase());
    for (const token of tokenize(sentence.en))
      if (
        token.kind === "word" &&
        !token.start &&
        /^[A-Z]/.test(token.text) &&
        !APOSTROPHE.test(token.text) &&
        token.text !== "I"
      )
        names.add(token.text.toLowerCase());
  }
  return names;
}

/**
 * 기본형 빈칸의 자리(낱말 차례) — 🔴 규칙은 여기 한 곳.
 *  1. 줄임말 · 소유격(아포스트로피가 든 낱말)은 비우지 않는다.
 *  2. 숫자(숫자 · 숫자 낱말 · 시각)는 후보이고 먼저 고른다 — 시각 · 금액은 듣기의 핵심 정보다.
 *  3. 기능어와 두 글자 이하 낱말은 비우지 않는다.
 *  4. 이름은 비우지 않는다 — 문장 가운데의 대문자 낱말, 또는 이름 목록에 있는 첫머리 낱말.
 *  5. 빈칸 수 = min(3, ⌈후보 수 / 4⌉). 숫자 → 긴 낱말 → 앞 자리 차례로 고르고, 지면은 문장 차례로 낸다.
 */
export function basicBlankIndexes(
  tokens: readonly DictationToken[],
  names: ReadonlySet<string>,
): number[] {
  const candidates: { at: number; number: boolean; length: number }[] = [];
  tokens.forEach((token, at) => {
    if (token.kind !== "word" || APOSTROPHE.test(token.text)) return;
    const lower = token.text.toLowerCase();
    if (FUNCTION_WORDS.has(lower)) return;
    if (isNumberWord(token.text)) {
      candidates.push({ at, number: true, length: token.text.length });
      return;
    }
    if (token.text.length < 3) return;
    if (/^[A-Z]/.test(token.text) && (!token.start || names.has(lower))) return;
    candidates.push({ at, number: false, length: token.text.length });
  });
  if (!candidates.length) return [];
  const count = Math.min(
    BASIC_MAX_BLANKS,
    Math.ceil(candidates.length / BASIC_CANDIDATES_PER_BLANK),
  );
  return [...candidates]
    .sort(
      (a, b) =>
        Number(b.number) - Number(a.number) ||
        b.length - a.length ||
        a.at - b.at,
    )
    .slice(0, count)
    .map((c) => c.at)
    .sort((a, b) => a - b);
}

/** 한 문장의 받아쓰기 지면과 답 */
export function buildDictation(
  en: string,
  form: DictationForm,
  names: ReadonlySet<string>,
): DictationSheet {
  const tokens = tokenize(en);
  const parts: DictationPart[] = [];
  const answers: string[] = [];
  const text = (value: string) => {
    const last = parts[parts.length - 1];
    if (last?.kind === "text") last.text += value;
    else parts.push({ kind: "text", text: value });
  };
  const blank = (answer: string) => {
    parts.push({ kind: "blank", slot: answers.length, letters: answer.length });
    answers.push(answer);
  };
  const chosen =
    form === "basic" ? new Set(basicBlankIndexes(tokens, names)) : null;
  tokens.forEach((token, at) => {
    if (token.kind === "text") return text(token.text);
    if (chosen) return chosen.has(at) ? blank(token.text) : text(token.text);
    for (const piece of token.text.split(/([-'’.,:])/))
      if (!piece) continue;
      else if (/^[A-Za-z0-9]+$/.test(piece)) blank(piece);
      else text(piece);
  });
  return { parts, answers };
}

/** 친 글을 견줄 꼴로 — 소문자 · 따옴표 꼴 · 붙임표 꼴 · 띄어쓰기 · 앞뒤 부호 */
export function normalizeTyped(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐‑‒–—]/g, "-")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[\s.,!?;:"()]+|[\s.,!?;:"()]+$/g, "");
}

/** 빈칸 하나의 판정 */
export function judgeSlot(
  answer: string,
  typed: string,
  form: DictationForm,
): boolean {
  const a = normalizeTyped(answer);
  const t = normalizeTyped(typed);
  if (!t) return false;
  if (a === t) return true;
  if (form !== "basic") return false;
  const av = numberValue(a);
  return av !== null && av === numberValue(t);
}

/** 치는 동안 앞에서부터 맞는 글자 수 — 화면은 이만큼만 받는다(서일처럼 «맞는 글자만 들어간다») */
export function acceptedPrefix(answer: string, typed: string): number {
  const fold = (c: string) =>
    c
      .replace(/[’‘ʼ`´]/g, "'")
      .replace(/[‐‑‒–—]/g, "-")
      .toLowerCase();
  let n = 0;
  while (
    n < answer.length &&
    n < typed.length &&
    fold(answer[n]!) === fold(typed[n]!)
  )
    n++;
  return n;
}

export interface DictationSubmission {
  index: number;
  answers?: readonly string[];
  skipped?: boolean;
}

export interface DictationSentenceResult {
  index: number;
  /** 빈칸이 있어 점수에 드는 문장 */
  scored: boolean;
  skipped: boolean;
  correct: boolean;
  slots: boolean[];
}

export interface DictationResult {
  form: DictationForm;
  sentences: DictationSentenceResult[];
  scoredCount: number;
  correctCount: number;
  score: number;
  passMark: number;
  passed: boolean;
}

/** 받아쓰기 한 판의 채점. `sentences` 는 문장 영문을 문장 차례대로. */
export function scoreDictation(
  sentences: readonly string[],
  form: DictationForm,
  names: ReadonlySet<string>,
  submissions: readonly DictationSubmission[],
  passMark: number,
): DictationResult {
  const byIndex = new Map<number, DictationSubmission>();
  for (const s of submissions)
    if (!byIndex.has(s.index)) byIndex.set(s.index, s);
  const results = sentences.map((en, index): DictationSentenceResult => {
    const sheet = buildDictation(en, form, names);
    const scored = sheet.answers.length > 0;
    const sub = byIndex.get(index);
    const skipped = !sub || sub.skipped === true || !sub.answers;
    const typed = skipped ? null : sub!.answers!;
    const slots =
      typed && typed.length === sheet.answers.length
        ? sheet.answers.map((a, k) => judgeSlot(a, typed[k] ?? "", form))
        : sheet.answers.map(() => false);
    return {
      index,
      scored,
      skipped: scored ? skipped : false,
      correct: scored && !skipped && slots.every(Boolean),
      slots,
    };
  });
  const scoredCount = results.filter((r) => r.scored).length;
  const correctCount = results.filter((r) => r.correct).length;
  const score = scoredCount
    ? Math.round((100 * correctCount) / scoredCount)
    : 100;
  return {
    form,
    sentences: results,
    scoredCount,
    correctCount,
    score,
    passMark,
    passed: score >= passMark,
  };
}
