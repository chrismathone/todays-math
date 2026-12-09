/**
 * 오늘 영어 «문제 추출» ③ — 읽은 글의 결정적 표기 맞춤. 시험대 `step2-seg/normalize.py`(2026-12-07)를 옮겼다.
 * 모델마다 · 읽을 때마다 갈리는 표기를 한 가지로 둔다(글자를 더하거나 빼지 않는다).
 *  - 굽은 따옴표 → 곧은 따옴표
 *  - ⋯ · ··· · ... → …
 *  - 줄표(— –)는 앞뒤 띄어쓰기 없이 — 하나로(붙임표 - 는 그대로)
 *  - ①~⑤ 뒤의 띄어쓰기를 지운다(뒤가 영문 · < · " 일 때) — 끼워 넣을 자리 «( ① )» · «(①» 는 그대로
 *  - 줄머리 각주 «* x» → «*x»
 */

export function normalizeEnglishExtractText(text: string): string {
  return text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/⋯|···|…|\.\.\./g, "…")
    .replace(/\s*[—–]\s*/g, "—")
    .replace(/(?<!\( )(?<!\()([①-⑤])\s+(?=[A-Za-z<"])/g, "$1")
    .replace(/^(\*+)\s+/gm, "$1");
}

/** 칸 안의 모든 글자 — 배열 · 객체를 따라 내려가 글자만 맞춘다. 글자가 아닌 값(수 · null · 참거짓)은 그대로. */
export function normalizeEnglishExtractValue<T>(value: T): T {
  if (typeof value === "string") return normalizeEnglishExtractText(value) as T;
  if (Array.isArray(value))
    return value.map((item) => normalizeEnglishExtractValue(item)) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        normalizeEnglishExtractValue(item),
      ]),
    ) as T;
  return value;
}
