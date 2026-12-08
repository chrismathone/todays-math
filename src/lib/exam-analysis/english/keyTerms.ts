import type { EnglishKeyStructure, EnglishKeyTerm } from "../types";

/**
 * 영어 문항의 핵심 단어 · 구문 — 분석 걸음에서 AI 가 준 칸을 거른다(mathlab `ai-engine.ts` 의 `parseEnglishKeyFields` 그대로, 2026-12-08).
 * 거르기 규칙은 mathlab `english-study-pack.ts` 의 `isEnglishStudyJunk` 그대로 — 학습팩(3단계)도 같은 함수를 쓴다.
 */

/** 독해 유형·문항 번호 — 구문/단어로 쓰면 안 됨 */
const NOT_AN_EXPRESSION =
  /빈칸\s*추론|글의\s*구조|주제|요지|세부\s*정보|함축|필자\s*의도|독해|서술형|어휘\s*\d|문항|객관식|글의\s*순서|문장\s*삽입/;

function hasLatin(text: string): boolean {
  return /[A-Za-z]/.test(text);
}

function hangulHeavierThanLatin(text: string): boolean {
  const hangul = (text.match(/[가-힣]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return hangul > latin;
}

/** 영어 형태가 없는 독해 유형명·한글 단원명은 단어/구문이 아님 */
export function isEnglishStudyJunk(text: string): boolean {
  if (!text || text.length > 60) return true;
  if (NOT_AN_EXPRESSION.test(text)) return true;
  if (/^\d+번/.test(text)) return true;
  if (!hasLatin(text)) return true;
  if (hangulHeavierThanLatin(text)) return true;
  return false;
}

function toEnglishKeyTerms(raw: unknown): EnglishKeyTerm[] {
  if (!Array.isArray(raw)) return [];
  const out: EnglishKeyTerm[] = [];
  for (const row of raw.slice(0, 6)) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const word = String(r.word ?? r.text ?? r.pattern ?? "").trim();
    if (!word || word.length > 80 || isEnglishStudyJunk(word)) continue;
    const meaning =
      typeof r.meaning === "string"
        ? r.meaning.trim().slice(0, 40) || null
        : null;
    out.push({ word, meaning });
  }
  return out;
}

function toEnglishKeyStructures(raw: unknown): EnglishKeyStructure[] {
  if (!Array.isArray(raw)) return [];
  const out: EnglishKeyStructure[] = [];
  for (const row of raw.slice(0, 6)) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const pattern = String(r.pattern ?? r.text ?? r.word ?? "").trim();
    if (!pattern || pattern.length > 80 || isEnglishStudyJunk(pattern))
      continue;
    const meaning =
      typeof r.meaning === "string"
        ? r.meaning.trim().slice(0, 40) || null
        : null;
    out.push({ pattern, meaning });
  }
  return out;
}

/** 문항 원본 → `key_vocab` · `key_structures`(빈 칸은 싣지 않는다 — 옛 분석본과 같은 꼴) */
export function parseEnglishKeyFields(rec: Record<string, unknown>): {
  key_vocab?: EnglishKeyTerm[];
  key_structures?: EnglishKeyStructure[];
} {
  const vocab = toEnglishKeyTerms(rec.key_vocab);
  const structures = toEnglishKeyStructures(rec.key_structures);
  const out: {
    key_vocab?: EnglishKeyTerm[];
    key_structures?: EnglishKeyStructure[];
  } = {};
  if (vocab.length) out.key_vocab = vocab;
  if (structures.length) out.key_structures = structures;
  return out;
}
