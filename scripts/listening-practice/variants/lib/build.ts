/**
 * 원고 + 합성 시각 → 계약 세트(`listeningPracticeSetSchema`). parse 를 통과해야 쓴다.
 * ID 는 이름에서 정해지는 UUID(v5 꼴)라 다시 만들어도 같다.
 */
import { z } from "zod";
import {
  listeningPracticeGradeSchema,
  listeningPracticeItemSchema,
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "../../../../src/contracts/listeningPractice.contract";
import { LISTENING_SOURCE_APPROVAL_D166 } from "../../../../src/contracts/englishListeningSource.contract";
import type { VariantSource } from "./source";
import type { ItemSpan } from "./timeline";
import { BANK_BUNDLES, gradeCode, type BankRef, type RoundRef } from "./paths";
import {
  nameUuid,
  variantAudioPlaceholderId,
  variantItemId,
  variantSetId,
} from "./variantIds.mjs";

/**
 * id 규칙은 `./variantIds.mjs` 한 벌이다(연습 서버 4차 검토 S14 — 시험 고정본 · 시험 도우미도 그것을 쓴다). 이름은
 * `{학년}:{해}:{회}:{난이도}` 뒤에 `:set` · `:audio` · `:item:{번호}` — 시범(중2 2026-2)의 ID 가 그대로 남는다.
 */
export { nameUuid };

/** ID 의 이름 머리 «middle2:2026:2» */
export const setKey = (ref: RoundRef) =>
  `${gradeCode(ref)}:${ref.year}:${ref.round}`;
const idSet = (ref: RoundRef, level: VariantSource["level"]) => ({
  grade: gradeCode(ref),
  year: ref.year,
  round: ref.round,
  kind: level,
});
export const setIdFor = (ref: RoundRef, level: VariantSource["level"]) =>
  variantSetId(idSet(ref, level));
export const audioAssetIdFor = (ref: RoundRef, level: VariantSource["level"]) =>
  variantAudioPlaceholderId(idSet(ref, level));

export function toPracticeSet(
  source: VariantSource,
  spans: ItemSpan[],
  ref: RoundRef,
): ListeningPracticeSet {
  return listeningPracticeSetSchema.parse({
    setId: setIdFor(ref, source.level),
    grade: gradeCode(ref),
    year: ref.year,
    round: ref.round,
    kind: source.level,
    approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
    items: practiceItems(
      source,
      spans,
      audioAssetIdFor(ref, source.level),
      (number) => variantItemId(idSet(ref, source.level), number),
    ),
  });
}

/**
 * 은행 묶음의 세트 — 도구 안의 꼴이다. 연습 세트 계약은 회차(해 · 회)를 요구해 은행을 담지 못한다. 문항의 꼴은 계약과 같다.
 */
export const bankSetSchema = z.strictObject({
  setId: z.uuid(),
  grade: listeningPracticeGradeSchema,
  bank: z.number().int().min(1).max(BANK_BUNDLES.length),
  kind: z.enum(["low", "mid", "high"]),
  items: z.array(listeningPracticeItemSchema).length(20),
});
export type BankSet = z.infer<typeof bankSetSchema>;
/** 은행의 이름 머리 «bank:middle2:1:mid» — 변형의 이름과 겹치지 않는다. */
export const bankSetKey = (ref: BankRef, level: VariantSource["level"]) =>
  `bank:${gradeCode(ref)}:${ref.bank}:${level}`;
export function toBankSet(
  source: VariantSource,
  spans: ItemSpan[],
  ref: BankRef,
): BankSet {
  const key = bankSetKey(ref, source.level);
  return bankSetSchema.parse({
    setId: nameUuid(`${key}:set`),
    grade: gradeCode(ref),
    bank: ref.bank,
    kind: source.level,
    items: practiceItems(source, spans, nameUuid(`${key}:audio`), (number) =>
      nameUuid(`${key}:item:${number}`),
    ),
  });
}

function practiceItems(
  source: VariantSource,
  spans: ItemSpan[],
  assetId: string,
  itemId: (number: number) => string,
) {
  const byNumber = new Map(spans.map((span) => [span.number, span]));
  const sourceByNumber = new Map(
    source.items.map((item) => [item.number, item]),
  );
  return source.items.map((item) => {
    const span = byNumber.get(item.number);
    if (!span) throw new Error(`${item.number}번의 시각이 없습니다.`);
    // 한 담화 두 문항의 뒤 문항은 앞 문항의 담화(말 차례)를 같이 싣는다.
    const lines =
      item.sharedWith === undefined
        ? item.lines
        : sourceByNumber.get(item.sharedWith)!.lines;
    if (span.sentences.length !== lines.length)
      throw new Error(`${item.number}번 문장 수와 시각 수가 다릅니다.`);
    return {
      itemId: itemId(item.number),
      number: item.number,
      type: item.type,
      stemKo: item.stemKo,
      ...(item.stemImage
        ? {
            stemImage: {
              key: item.stemImage.key,
              width: item.stemImage.width,
              height: item.stemImage.height,
              alt: item.stemImage.alt,
            },
          }
        : {}),
      choices: item.choices.map((choice) =>
        choice.kind === "text"
          ? { kind: "text" as const, text: choice.text }
          : {
              kind: "image" as const,
              image: {
                key: choice.image.key,
                width: choice.image.width,
                height: choice.image.height,
                alt: choice.image.alt,
              },
            },
      ),
      answer: item.answer,
      audio: { assetId, startMs: span.startMs, endMs: span.endMs },
      sentences: lines.map((line, index) => ({
        index,
        speaker: source.cast[line.who].speaker,
        en: line.en,
        ko: line.ko,
        startMs: span.sentences[index].startMs,
        endMs: span.sentences[index].endMs,
      })),
    };
  });
}

/** 정답 번호의 분포 — 보기 다섯이면 세트 20문항에 넷씩이 고르다. */
export function answerDistribution(
  answers: number[],
  choiceCount = 5,
): number[] {
  const counts = new Array<number>(choiceCount).fill(0);
  for (const answer of answers) counts[answer - 1]++;
  return counts;
}

/** 쏠림 검사: 가장 많은 번호와 가장 적은 번호의 차이가 `maxSpread` 이하인가. */
export function isAnswerBalanced(
  answers: number[],
  maxSpread = 1,
  choiceCount = 5,
): boolean {
  const counts = answerDistribution(answers, choiceCount);
  return Math.max(...counts) - Math.min(...counts) <= maxSpread;
}

/** 원본 정답 차례와 같은 자리의 수(같은 정답 차례를 되쓰지 않았는지). */
export function sameAnswerPositions(a: number[], b: number[]): number {
  let same = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++)
    if (a[i] === b[i]) same++;
  return same;
}
