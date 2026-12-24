/**
 * 지문 문항 은행 — 유형 이름과, 과제에 담을 때의 꼴 (2026-12-25).
 * 설계: docs/planning/english-reading-bank-metadata-20261224.md
 *
 * 은행의 유형은 «문제 만들기»의 유형(`ENGLISH_QUESTION_TYPES`)과 따로 둔다 — 그 목록에 더하면 유형 고르기와 AI 생성 요청까지 번진다.
 * 이름이 같은 것(어법 · 어휘 …)은 같은 유형이다. 이름의 정본은 지문 엔진(`passage-engine/types.ts`)이고 시험이 둘을 견준다.
 */
import { z } from "zod";

import { englishQuestionTypeSchema } from "./english.contract";

export const ENGLISH_BANK_TYPES = [
  "목적",
  "심경",
  "요지",
  "주제",
  "제목",
  "함축 의미",
  "내용 일치",
  "답할 수 없는 질문",
  "도표",
  "어법",
  "어휘",
  "영영풀이",
  "빈칸 추론",
  "무관한 문장",
  "글의 순서",
  "문장 삽입",
  "요약문",
  "지칭 추론",
  "대화·상황 표현",
  "조건 영작",
  "어형 바꾸기",
  "요약문 완성",
  "단어 배열",
] as const;
export const englishBankTypeSchema = z.enum(ENGLISH_BANK_TYPES);
export type EnglishBankType = z.infer<typeof englishBankTypeSchema>;

/** 지문 과제에 나올 수 있는 유형 — 세트의 유형과 은행의 유형 */
export const englishReadingTypeSchema = z.union([
  englishQuestionTypeSchema,
  englishBankTypeSchema,
]);
export type EnglishReadingType = z.infer<typeof englishReadingTypeSchema>;

/** 한 과제에 담는 은행 지문의 상한 — 문항의 상한(`ENGLISH_PICKED_ITEMS_MAX`)과 따로 센다 */
export const ENGLISH_READING_UNITS_MAX = 50;

/** 은행 문항의 이름 — 지문 안의 번호(`[[q.…]]` 의 q) */
export const bankItemId = (q: number) => `q${q}`;
/** `q3` → 3. 은행 문항의 이름이 아니면 null */
export const bankItemNumber = (itemId: string): number | null =>
  /^q[1-8]$/.test(itemId) ? Number(itemId.slice(1)) : null;
