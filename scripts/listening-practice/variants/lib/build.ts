/**
 * 원고 + 합성 시각 → 계약 세트(`listeningPracticeSetSchema`). parse 를 통과해야 쓴다.
 * ID 는 이름에서 정해지는 UUID(v5 꼴)라 다시 만들어도 같다.
 */
import { createHash } from "node:crypto";
import {
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "../../../../src/contracts/listeningPractice.contract";
import { LISTENING_SOURCE_APPROVAL_D166 } from "../../../../src/contracts/englishListeningSource.contract";
import type { VariantSource } from "./source";
import type { ItemSpan } from "./timeline";

/** 이름 → UUID(v5 꼴: SHA-1, 판 5, RFC 변형 비트). */
export function nameUuid(name: string): string {
  const bytes = createHash("sha1")
    .update(`todays-math:listening-variant:${name}`)
    .digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export const SET_KEY = "middle2:2026:2";
export const setIdFor = (level: VariantSource["level"]) =>
  nameUuid(`${SET_KEY}:${level}:set`);
export const audioAssetIdFor = (level: VariantSource["level"]) =>
  nameUuid(`${SET_KEY}:${level}:audio`);

export function toPracticeSet(
  source: VariantSource,
  spans: ItemSpan[],
): ListeningPracticeSet {
  const byNumber = new Map(spans.map((span) => [span.number, span]));
  const assetId = audioAssetIdFor(source.level);
  const set = {
    setId: setIdFor(source.level),
    grade: "middle2",
    year: 2026,
    round: 2,
    kind: source.level,
    approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
    items: source.items.map((item) => {
      const span = byNumber.get(item.number);
      if (!span) throw new Error(`${item.number}번의 시각이 없습니다.`);
      if (span.sentences.length !== item.lines.length)
        throw new Error(`${item.number}번 문장 수와 시각 수가 다릅니다.`);
      return {
        itemId: nameUuid(`${SET_KEY}:${source.level}:item:${item.number}`),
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
        sentences: item.lines.map((line, index) => ({
          index,
          speaker: source.cast[line.who].speaker,
          en: line.en,
          ko: line.ko,
          startMs: span.sentences[index].startMs,
          endMs: span.sentences[index].endMs,
        })),
      };
    }),
  };
  return listeningPracticeSetSchema.parse(set);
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
