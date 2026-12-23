/**
 * 듣기 문항 은행 — 묶음 하나의 계약(원장님 2026-12-22 «듣기문항을 각 학년별로 300개정도씩»).
 *
 * 회차가 없다 — 학년 · 묶음 번호 · 난이도가 이름이다. 문항의 꼴은 연습 세트와 같다(`listeningPracticeItemSchema`).
 * 🔴 회차로 내는 과제 · 회차 목록 · 실전에는 나오지 않는다. «듣기 문항»에서 골라 담은 과제로만 학생에게 간다.
 * 🔴 그림은 WebP 이고, 자산 하나를 여러 묶음의 문항이 같이 쓴다(열쇠 = 자산 이름, 바이트는 지문으로 찾는다).
 */
import { z } from "zod";
import {
  checkListeningPracticeItemOrder,
  LISTENING_PRACTICE_GRADE_LABELS,
  listeningPracticeGradeSchema,
  listeningPracticeItemSchema,
  type ListeningPracticeSet,
} from "./listeningPractice.contract";

export const LISTENING_BANK_BUNDLES = 15;
export const LISTENING_BANK_LEVEL_LABELS = {
  low: "하",
  mid: "중",
  high: "상",
} as const;

/** 묶음의 이름 — 학년 · 묶음 번호 · 난이도 */
export const listeningBankNameSchema = z.strictObject({
  grade: listeningPracticeGradeSchema,
  bank: z.number().int().min(1).max(LISTENING_BANK_BUNDLES),
  kind: z.enum(["low", "mid", "high"]),
});
export type ListeningBankName = z.infer<typeof listeningBankNameSchema>;

export const listeningBankSetSchema = z
  .strictObject({
    setId: z.uuid(),
    ...listeningBankNameSchema.shape,
    items: z.array(listeningPracticeItemSchema).min(1).max(30),
  })
  .superRefine(checkListeningPracticeItemOrder);
export type ListeningBankSet = z.infer<typeof listeningBankSetSchema>;

/** 서비스 전체가 같이 쓰는 세트 — 회차의 것이거나 은행의 것 */
export type SharedPracticeSet = ListeningPracticeSet | ListeningBankSet;
export const isBankSet = (set: object): set is ListeningBankSet =>
  "bank" in set;

/** «중2 은행 1 · 중» */
export const listeningBankTitle = (set: ListeningBankName) =>
  `${LISTENING_PRACTICE_GRADE_LABELS[set.grade]} 은행 ${set.bank} · ${LISTENING_BANK_LEVEL_LABELS[set.kind]}`;
