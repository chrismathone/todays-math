/**
 * 2022 개정 영어과 교육과정 [별표 3] 기본 어휘 목록(3,000) — 학교급 어휘 등급.
 *   `*`  800  초등학교 권장(E)
 *   `**` 1,200 중학교 · 고등학교 공통과목 권장(M)
 *   표 없음 1,000 그 외 과목(H)
 * 출처: 교육부(2022). 영어과 교육과정. 교육부 고시 제2022-33호 [별책 14]. pp. 254-290
 * (경기도교육청 검정 자료 PDF 에 실린 목록을 `pdftotext -layout` 으로 읽는다 — 고시 본문이라 저작권 제약 없음).
 *
 * 목록은 «단어군의 대표형»이다 — 굴절형(-s · -ed · -ing …)은 대표형으로 되돌려 찾는다.
 * 괄호 속 파생어(«able** (disabled)»)는 앞 대표형의 등급을 따른다.
 */
import {
  krBand,
  KR_NOT_COUNTED,
  type KrBand,
  type KrLevel,
} from "../../../../src/lib/english/text/vocabulary";

export { krBand, KR_NOT_COUNTED, type KrBand, type KrLevel };

const HEAD = /([a-z][a-z'-]*)(\*{0,2})/g;

/** 목록 구간의 글(머리 «기본 어휘 목록» ~ «II. 기본 어휘 관련 지침 개정 내용») → 낱말 → 등급. */
export function parseKrVocabList(text: string): Map<string, KrLevel> {
  const start = text.indexOf("기본 어휘 목록\n");
  const end = text.indexOf("II. 기본 어휘 관련 지침 개정 내용");
  const body = text.slice(
    start >= 0 ? start : 0,
    end > start ? end : text.length,
  );
  const levels = new Map<string, KrLevel>();
  const levelOf = (marks: string): KrLevel =>
    marks === "**" ? "M" : marks === "*" ? "E" : "H";
  for (const line of body.split(/\r?\n/)) {
    if (/[가-힣]/.test(line) || /^\s*-\s*\d+\s*-\s*$/.test(line)) continue;
    // 칸(두 칸 이상 빈칸)마다 «대표형[표] (파생어, …)» 하나.
    for (const cell of line.split(/\s{2,}/)) {
      const trimmed = cell.trim();
      if (!trimmed || /^[A-Z]$/.test(trimmed)) continue;
      const derived = /\(([^)]*)\)/.exec(trimmed);
      // «I*» 처럼 대문자로 실린 대표형도 있다 — 소문자로 읽는다(한 글자 머리 «A» 는 위에서 걸렀다).
      const head = trimmed
        .replace(/\([^)]*\)?/g, " ")
        .replace(/\)/g, " ")
        .toLowerCase();
      let headLevel: KrLevel | null = null;
      for (const match of head.matchAll(HEAD)) {
        const level = levelOf(match[2]);
        headLevel ??= level;
        if (!levels.has(match[1])) levels.set(match[1], level);
      }
      if (derived)
        for (const word of derived[1]
          .split(/[,/]/)
          .map((w) => w.trim().toLowerCase()))
          if (/^[a-z][a-z'-]*$/.test(word) && !levels.has(word))
            levels.set(word, headLevel ?? "H");
    }
  }
  return levels;
}

/** 이름 · 수를 뺀 낱말의 학교급 분포. `beyondElementary` = 초등 800 밖 비율. */
export function krProfile(
  tokens: string[],
  list: Map<string, KrLevel>,
  exclude: Set<string>,
) {
  const counts: Record<KrBand, number> = { E: 0, M: 0, H: 0, off: 0 };
  let counted = 0;
  for (const token of tokens) {
    if (/^\d/.test(token) || exclude.has(token) || KR_NOT_COUNTED.has(token))
      continue;
    counts[krBand(token, list)]++;
    counted++;
  }
  const share = (n: number) => (counted ? n / counted : 0);
  return {
    counted,
    counts,
    beyondElementary: share(counts.M + counts.H + counts.off),
    beyondMiddle: share(counts.H + counts.off),
  };
}
