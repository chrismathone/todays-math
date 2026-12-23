/**
 * 영어 글을 낱말 · 문장으로 나눈다 — 문항 메타데이터(`items/measure.ts`)와 듣기 변형본 도구(`scripts/listening-practice/variants`)가 같이
 * 쓴다. 같은 입력이면 늘 같은 값이다.
 */

/** 낱말 꼴을 맞춘다 — 소문자 · 굽은 따옴표 → 곧은 따옴표 · 수의 쉼표 제거 · «p.m.» → «pm». */
export function normalizeEnglish(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[‘’ʼ]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\b([ap])\.\s?m\./g, "$1m")
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .replace(/\$(\d+(?:\.\d+)?)/g, "$1 dollars")
      // 전사기는 «25 percent» 를 «25%» 로 적는다(갈래 셋이 겪음) — 같은 낱말로.
      .replace(/(\d)\s*%/g, "$1 percent")
      .replace(/\bper\s+cent\b/g, "percent")
  );
}

/** 영어 낱말(수 포함). 아포스트로피 축약은 한 낱말(«don't»). 시각 «1:40» 은 «1 40». */
export function englishTokens(text: string): string[] {
  const normalized = normalizeEnglish(text).replace(/(\d):(\d)/g, "$1 $2");
  return (
    normalized.match(/\d+(?:\.\d+)?(?:st|nd|rd|th)?|[a-z]+(?:'[a-z]+)*/g) ?? []
  );
}

/** 축약을 풀어 표제어를 찾는다 — «can't» → can · «won't» → will · «don't» → do · «it's» → it. */
export function stripContraction(token: string): string {
  if (token === "can't") return "can";
  if (token === "won't") return "will";
  if (token === "shan't") return "shall";
  return token.replace(/n't$/, "").replace(/'(s|re|ve|ll|d|m)$/, "");
}

/** 마침표 · 물음표 · 느낌표로 문장을 나눈다(«p.m.» · «Mr.» 같은 줄임은 끊지 않는다). 끝 부호는 떼고 돌려준다. */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, "$1")
    .replace(/\b([ap])\.m\./gi, "$1m")
    .trim()
    .split(/[.?!]+(?:["'’”])?(?:\s+|$)/)
    .filter((part) => /[A-Za-z0-9]/.test(part));
}

export const sentenceCount = (text: string): number =>
  Math.max(splitSentences(text).length, 1);
