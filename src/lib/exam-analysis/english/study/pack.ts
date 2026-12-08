/**
 * 영어 학습 대책 — 시험지에 나온 단어·구문만 다룬다(mathlab `english-study-pack.ts` 그대로 옮김, 2026-12-08 · 3단계).
 * 독해 유형명(빈칸 추론, 글의 구조)이나 문항 번호는 구문이 아니다.
 *
 * ⚠️ 이 팩은 **두 경로**로 만들어지고, 경로에 따라 `count` 가 세는 대상이 다르다.
 *   - `source: 'exam'`      — AI가 시험지 본문을 훑어 센 **등장 횟수** (표시: "3회")
 *   - `source: 'questions'` — 이미 분석된 문항의 key_vocab 을 모은 **문항 수** (표시: "3문항")
 *   같은 숫자를 양쪽 다 "회"로 적으면 읽는 사람이 무엇을 센 값인지 알 수 없다 → `countUnitLabel()` 사용.
 *
 * 오늘의수학에서 더한 것(원장님 2026-12-08 «영어에 딱 찰떡같이»):
 *   - `questions` — 그 표현이 나온 **문항 번호**(근거). 문항 경로는 문항에서 바로 · 시험지 경로는 AI 가 적은 번호 중
 *     분석에 있는 번호만 남긴다(없는 번호를 지어내지 않는다).
 *   - `original` — 시험지 안에서 **바꿔 쓴 말의 원래 표현**(지문의 표현 → 선지 · 문제의 표현). 시험지 경로에서 AI 가
 *     시험지에 둘 다 보일 때만 적는다. 문항 경로는 늘 null.
 * 거르기(`isEnglishStudyJunk`)는 분석 걸음과 한 함수(`../keyTerms.ts`).
 */
import { simplifyExamKorean } from "../../simple-korean";
import type { AnalyzedQuestion } from "../../types";
import { isEnglishStudyJunk } from "../keyTerms";

export { isEnglishStudyJunk };

/** 확장 행(`mathlab_exam_analysis_extension`)의 agentType — 총평(`commentary`)과 한 분석에 나란히 산다 */
export const ENGLISH_STUDY_AGENT = "english-study";

/**
 * 학습 대책 팩 파이프라인 버전.
 * 추출 프롬프트·정규화 규칙·팩 구조가 바뀌면 **반드시 올릴 것.**
 * 저장된 팩의 버전이 이 값과 다르면 캐시를 버리고 다시 뽑는다.
 * es-v1.1.0(mathlab) → es-v1.2.0(오늘의수학): 문항 번호 · 바꿔 쓴 말의 원래 표현 · Claude 전송.
 */
export const ENGLISH_STUDY_PACK_VERSION = "es-v1.2.0";

/** 팩을 만든 경로 — `count` 의 단위를 결정한다. */
export type EnglishStudySource = "exam" | "questions";

export interface EnglishStudyTerm {
  word: string;
  meaning: string | null;
  count: number;
  trap: boolean;
  /** 이 표현이 나온 문항 번호(근거) — 모르면 빈 배열 */
  questions: string[];
  /** 시험지 안에서 이 표현으로 바꿔 쓴 원래 표현(지문 → 선지) — 없으면 null */
  original: string | null;
}

export interface EnglishStudyStructure {
  pattern: string;
  meaning: string | null;
  count: number;
  trap: boolean;
  questions: string[];
  original: string | null;
}

export interface EnglishStudyExtracted {
  vocab: EnglishStudyTerm[];
  structures: EnglishStudyStructure[];
  /** 만들어진 경로. `count` 단위가 여기에 달려 있다. */
  source: EnglishStudySource;
  /** 생성 당시 파이프라인 버전. 없으면 버전 도입 이전의 구팩. */
  version?: string;
  /**
   * AI 응답 JSON 이 잘려서 자동 복구로 살려낸 결과인가.
   * true 면 캐시를 신뢰하지 않고 다음 요청에 다시 뽑는다.
   */
  truncated?: boolean;
}

function cleanText(raw: unknown): string {
  return String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanMeaning(raw: unknown): string | null {
  const t = simplifyExamKorean(cleanText(raw)).slice(0, 40);
  return t || null;
}

function cleanCount(raw: unknown): number {
  // AI가 "2회" / "3번" 처럼 단위를 붙여 보내는 경우가 있다 → 앞쪽 숫자를 먼저 뽑는다.
  const n =
    typeof raw === "number"
      ? raw
      : Number(
          String(raw ?? "")
            .trim()
            .match(/^\d+(?:\.\d+)?/)?.[0] ?? NaN,
        );
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(99, Math.round(n));
}

/** 문항 번호 목록 — 아는 번호가 주어지면 그 안의 것만(AI 가 없는 번호를 적어도 싣지 않는다) */
function cleanNumbers(raw: unknown, known?: ReadonlySet<string>): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    const n = cleanText(v).replace(/번$/, "");
    if (!n || n.length > 20) continue;
    if (known && !known.has(n)) continue;
    if (!out.includes(n)) out.push(n);
  }
  return out.slice(0, 20);
}

/** 바꿔 쓴 말의 원래 표현 — 영어 형태이고 그 표현과 다를 때만 */
function cleanOriginal(raw: unknown, self: string): string | null {
  const t = cleanText(raw);
  if (!t || isEnglishStudyJunk(t)) return null;
  return t.toLowerCase() === self.toLowerCase() ? null : t;
}

type ParseOpts = { known?: ReadonlySet<string> };

function parseTerm(row: unknown, opts: ParseOpts): EnglishStudyTerm | null {
  if (!row || typeof row !== "object") return null;
  const rec = row as Record<string, unknown>;
  const word = cleanText(rec.word ?? rec.text ?? rec.pattern);
  if (isEnglishStudyJunk(word)) return null;
  return {
    word,
    meaning: cleanMeaning(rec.meaning),
    count: cleanCount(rec.count),
    trap: rec.trap === true,
    questions: cleanNumbers(rec.questions, opts.known),
    original: cleanOriginal(rec.original, word),
  };
}

function parseStructure(
  row: unknown,
  opts: ParseOpts,
): EnglishStudyStructure | null {
  if (!row || typeof row !== "object") return null;
  const rec = row as Record<string, unknown>;
  const pattern = cleanText(rec.pattern ?? rec.text ?? rec.word);
  if (isEnglishStudyJunk(pattern)) return null;
  return {
    pattern,
    meaning: cleanMeaning(rec.meaning),
    count: cleanCount(rec.count),
    trap: rec.trap === true,
    questions: cleanNumbers(rec.questions, opts.known),
    original: cleanOriginal(rec.original, pattern),
  };
}

function mergeInto<T extends EnglishStudyTerm | EnglishStudyStructure>(
  prev: T,
  item: T,
) {
  prev.count = Math.min(99, prev.count + item.count);
  prev.trap = prev.trap || item.trap;
  if (!prev.meaning && item.meaning) prev.meaning = item.meaning;
  if (!prev.original && item.original) prev.original = item.original;
  for (const n of item.questions)
    if (!prev.questions.includes(n)) prev.questions.push(n);
}

function mergeTerms(list: EnglishStudyTerm[]): EnglishStudyTerm[] {
  const map = new Map<string, EnglishStudyTerm>();
  for (const item of list) {
    const key = item.word.toLowerCase();
    const prev = map.get(key);
    if (!prev) map.set(key, { ...item, questions: [...item.questions] });
    else mergeInto(prev, item);
  }
  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.word.localeCompare(b.word),
  );
}

function mergeStructures(
  list: EnglishStudyStructure[],
): EnglishStudyStructure[] {
  const map = new Map<string, EnglishStudyStructure>();
  for (const item of list) {
    const key = item.pattern.toLowerCase();
    const prev = map.get(key);
    if (!prev) map.set(key, { ...item, questions: [...item.questions] });
    else mergeInto(prev, item);
  }
  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.pattern.localeCompare(b.pattern),
  );
}

/**
 * 저장된 팩 / AI 응답을 공통 형태로 파싱.
 *
 * `source` 는 팩에 적혀 있으면 그대로, 없으면 `fallbackSource`(기본 'exam').
 * `known` 을 주면 문항 번호는 그 안의 것만 남긴다(AI 응답을 읽을 때).
 */
export function parseEnglishStudyResult(
  raw: unknown,
  fallbackSource: EnglishStudySource = "exam",
  known?: ReadonlySet<string>,
): EnglishStudyExtracted | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const opts: ParseOpts = { known };
  const vocabRaw = Array.isArray(rec.vocab) ? rec.vocab : [];
  const structRaw = Array.isArray(rec.structures) ? rec.structures : [];
  const vocab = mergeTerms(
    vocabRaw
      .map((r) => parseTerm(r, opts))
      .filter((v): v is EnglishStudyTerm => v != null),
  );
  const structures = mergeStructures(
    structRaw
      .map((r) => parseStructure(r, opts))
      .filter((v): v is EnglishStudyStructure => v != null),
  );
  if (vocab.length === 0 && structures.length === 0) return null;
  const source: EnglishStudySource =
    rec.source === "questions" || rec.source === "exam"
      ? rec.source
      : fallbackSource;
  return {
    vocab,
    structures,
    source,
    ...(typeof rec.version === "string" ? { version: rec.version } : {}),
    ...(rec.truncated === true ? { truncated: true } : {}),
  };
}

/** 저장된 팩이 지금 파이프라인으로 만든 것인가 (아니면 캐시를 버리고 재생성). */
export function isCurrentEnglishStudyPack(
  pack: EnglishStudyExtracted | null | undefined,
): boolean {
  return pack?.version === ENGLISH_STUDY_PACK_VERSION;
}

/** `count` 뒤에 붙일 단위 — 경로마다 세는 대상이 다르다. */
export function countUnitLabel(source: EnglishStudySource): string {
  return source === "questions" ? "문항" : "회";
}

/** `count >= 2` 묶음의 제목 — 단위가 다르면 제목도 달라야 한다. */
export function frequentTitle(
  source: EnglishStudySource,
  kind: "단어" | "구문",
): string {
  return source === "questions"
    ? `여러 문항에 나온 ${kind}`
    : `자주 나온 ${kind}`;
}

/** `count >= 2` 묶음이 비었을 때 문구 — 단위에 맞춰야 오해가 없다. */
export function frequentEmptyText(
  source: EnglishStudySource,
  kind: "단어" | "구문",
): string {
  return source === "questions"
    ? `두 문항 이상에 걸쳐 나온 ${kind}가 없습니다. 아래 목록을 보세요.`
    : `두 번 이상 나온 ${kind}가 없습니다. 아래 목록을 보세요.`;
}

/**
 * `trap` 묶음의 제목.
 * ⚠️ 예전 제목 "자주 틀리는 단어·구문"은 틀린 라벨이다 — 학생 답안지를 받지 않아 오답률을 알 수 없다.
 */
export function trapTitle(source: EnglishStudySource): string {
  return source === "questions"
    ? "고난도 문항에 나온 단어·구문"
    : "헷갈리기 쉬운 단어·구문";
}

export function trapHint(source: EnglishStudySource): string {
  return source === "questions"
    ? "난이도 4~5단계 문항에 등장한 표현입니다."
    : "혼동하기 쉽거나 고난도 문항에 쓰인 표현입니다.";
}

export function trapEmptyText(source: EnglishStudySource): string {
  return source === "questions"
    ? "난이도 4~5단계 문항에서 뽑힌 표현이 없습니다."
    : "따로 표시된 표현이 없습니다.";
}

function isHardQuestion(q: AnalyzedQuestion): boolean {
  const d = String(q.difficulty ?? "");
  return d === "4" || d === "5";
}

/**
 * 이미 분석된 문항의 key_vocab / key_structures 만 모은다.
 * topic(빈칸 추론 등)은 절대 넣지 않는다.
 */
export function buildEnglishStudyFromQuestions(
  questions: AnalyzedQuestion[],
): EnglishStudyExtracted | null {
  const vocab: unknown[] = [];
  const structures: unknown[] = [];
  for (const q of questions) {
    const trap = isHardQuestion(q);
    const no = String(q.question_number);
    // ⚠️ **문항 안에서 먼저 중복을 제거한다.** count 는 "표현이 등장한 문항 수" 계약이다.
    const seenWords = new Set<string>();
    const seenPatterns = new Set<string>();
    if (Array.isArray(q.key_vocab)) {
      for (const v of q.key_vocab) {
        if (!v || typeof v !== "object") continue;
        const key = cleanText(v.word).toLowerCase();
        if (!key || seenWords.has(key)) continue;
        seenWords.add(key);
        vocab.push({
          word: v.word,
          meaning: v.meaning,
          count: 1,
          trap,
          questions: [no],
        });
      }
    }
    if (Array.isArray(q.key_structures)) {
      for (const s of q.key_structures) {
        if (!s || typeof s !== "object") continue;
        const key = cleanText(s.pattern).toLowerCase();
        if (!key || seenPatterns.has(key)) continue;
        seenPatterns.add(key);
        structures.push({
          pattern: s.pattern,
          meaning: s.meaning,
          count: 1,
          trap,
          questions: [no],
        });
      }
    }
  }
  return stampEnglishStudyPack(
    parseEnglishStudyResult({ vocab, structures }, "questions"),
    "questions",
  );
}

/** 팩에 경로·버전을 찍는다. 저장·캐시 판정의 기준이 된다. */
export function stampEnglishStudyPack(
  pack: EnglishStudyExtracted | null,
  source: EnglishStudySource,
): EnglishStudyExtracted | null {
  if (!pack) return null;
  return { ...pack, source, version: ENGLISH_STUDY_PACK_VERSION };
}

export function splitEnglishStudy(pack: EnglishStudyExtracted): {
  frequentVocab: EnglishStudyTerm[];
  frequentStructures: EnglishStudyStructure[];
  trapVocab: EnglishStudyTerm[];
  trapStructures: EnglishStudyStructure[];
} {
  return {
    frequentVocab: pack.vocab.filter((v) => v.count >= 2),
    frequentStructures: pack.structures.filter((s) => s.count >= 2),
    trapVocab: pack.vocab.filter((v) => v.trap),
    trapStructures: pack.structures.filter((s) => s.trap),
  };
}

/** 함정 묶음 한 줄 — 단어 · 구문을 같은 꼴로 */
export interface EnglishStudyTrap {
  kind: "vocab" | "structure";
  text: string;
  meaning: string | null;
  questions: string[];
  original: string | null;
}

/**
 * 함정 묶음을 둘로 가른다(오늘의수학 — 원장님 2026-12-08): 시험지 안에서 **바꿔 쓴 말**(원래 표현이 있는 것)은
 * «원래 표현 → 시험 표현»으로 나란히, 나머지는 원본 칩 그대로.
 */
export function splitEnglishTraps(pack: EnglishStudyExtracted): {
  paraphrased: EnglishStudyTrap[];
  others: EnglishStudyTrap[];
} {
  // 바꿔 쓴 말은 그 자체가 함정이다 — trap 표시가 없어도 원래 표현이 있으면 이 묶음에 든다
  const all: EnglishStudyTrap[] = [
    ...pack.vocab
      .filter((v) => v.trap || v.original)
      .map((v) => ({
        kind: "vocab" as const,
        text: v.word,
        meaning: v.meaning,
        questions: v.questions,
        original: v.original,
      })),
    ...pack.structures
      .filter((s) => s.trap || s.original)
      .map((s) => ({
        kind: "structure" as const,
        text: s.pattern,
        meaning: s.meaning,
        questions: s.questions,
        original: s.original,
      })),
  ];
  return {
    paraphrased: all.filter((t) => t.original),
    others: all.filter((t) => !t.original),
  };
}
