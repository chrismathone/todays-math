/**
 * 받아쓰기의 글자 판정 — 서버 `acceptedPrefix`(`src/lib/english/listening/practice/dictation.ts`)와 같은 규칙.
 * 학생 화면은 영어 울타리 때문에 그 파일을 부를 수 없어 여기 다시 적었다 — `listeningDictationLetter.test.ts` 가 두 벌을 묶는다.
 * 대소문자 · 따옴표 꼴(굽은 ’ 와 곧은 ') · 붙임표 꼴은 가리지 않는다.
 */
const fold = (c: string) =>
  c
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/[‐‑‒–—]/g, "-")
    .toLowerCase();

export const sameLetter = (answer: string, typed: string) =>
  fold(answer) === fold(typed);

/** 앞에서부터 맞는 글자 수 */
export function acceptedPrefix(answer: string, typed: string): number {
  let n = 0;
  while (
    n < answer.length &&
    n < typed.length &&
    sameLetter(answer[n]!, typed[n]!)
  )
    n++;
  return n;
}
