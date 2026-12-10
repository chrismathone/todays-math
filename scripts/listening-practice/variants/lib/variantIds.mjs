/**
 * 듣기평가 연습 변형 세트의 id 규칙 — 이름에서 정해지는 UUID(v5 꼴: SHA-1 · 판 5 · RFC 변형 비트 · 이름 공간 없이 머리 글자).
 *
 * 변형 도구(`listen-var-fix` 가지 `scripts/listening-practice/variants/lib/build.ts` 의 `nameUuid` · `setIdFor` ·
 * `audioAssetIdFor` · 문항 id)와 **같은 규칙**이다 — 그 가지를 합칠 때 도구가 이 파일을 불러 쓰게 한다(규칙이 두 벌이 되지
 * 않게 · 검토 4차 S14). 시험 고정본(`scripts/qa/listening-exam-steps/build-fixture.mjs`)과 시험 도우미
 * (`listeningPracticeExamSteps.test.ts`)도 이것을 쓴다.
 *
 * 이름은 `{학년}:{해}:{회}:{난이도}` 뒤에 `:set` · `:audio` · `:item:{번호}` — 내용(대화 · 음원)과 무관하다. 그래서 변형을
 * 다시 만들어도 세트 · 문항 id 가 같고, 다시 만든 판은 같은 문항 id 로 옛 첫 답에 닿는다(검토 3차 B6).
 * 음원 자산 id 는 여기서는 **자리표**다 — 싣기가 음원 sha256 에서 정한 id 로 바꿔 끼운다(`listen-store` `setImport.ts`).
 */
import { createHash } from "node:crypto";

export const VARIANT_ID_PREFIX = "todays-math:listening-variant:";

/**
 * 이름 → UUID(v5 꼴)
 * @param {string} name
 * @returns {string}
 */
export function nameUuid(name) {
  const bytes = createHash("sha1")
    .update(`${VARIANT_ID_PREFIX}${name}`)
    .digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * 세트의 이름 머리 «middle2:2026:2:mid»
 * @param {{ grade: string; year: number; round: number; kind: string }} set
 */
export const variantKey = (set) =>
  `${set.grade}:${set.year}:${set.round}:${set.kind}`;

/** @param {{ grade: string; year: number; round: number; kind: string }} set */
export const variantSetId = (set) => nameUuid(`${variantKey(set)}:set`);

/** 음원 자리표(싣기 전) @param {{ grade: string; year: number; round: number; kind: string }} set */
export const variantAudioPlaceholderId = (set) =>
  nameUuid(`${variantKey(set)}:audio`);

/**
 * @param {{ grade: string; year: number; round: number; kind: string }} set
 * @param {number} number 문항 번호
 */
export const variantItemId = (set, number) =>
  nameUuid(`${variantKey(set)}:item:${number}`);
