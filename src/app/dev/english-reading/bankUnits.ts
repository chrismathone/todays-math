/**
 * 시연과 시험이 같이 쓰는 은행 지문 열한 편 — 운영 은행의 글이 아니라 `bankFixture.json`(도구 `scripts/english-reading-bank/fixture.ts` 가 만든다)이다.
 * 브라우저에서도 부르므로 번호는 이름으로 셈하지 않고 차례로 매긴다.
 */
import type { StoredReadingUnit } from "@/lib/english/reading-bank/store";
import { readingBankUnitSchema } from "@/lib/english/reading-bank/unit";

import FIXTURE from "./bankFixture.json";

export const READING_DEV_UNITS: readonly StoredReadingUnit[] = FIXTURE.map(
  (raw, index) => ({
    id: `7e000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    version: 1,
    unit: readingBankUnitSchema.parse(raw),
    updatedAt: "2026-12-25T00:00:00.000Z",
  }),
);

/** 과제에 담을 꼴 — 문항을 안 적으면 그 지문의 문항 전부 */
export function pickDevUnit(name: string, picked?: readonly number[]) {
  const stored = READING_DEV_UNITS.find(({ unit }) => unit.slot.id === name);
  if (!stored) throw new Error(`시연 지문이 없습니다: ${name}`);
  return {
    ...stored,
    picked: picked ?? stored.unit.slot.questions.map(({ q }) => q),
  };
}
