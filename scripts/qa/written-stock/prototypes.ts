import {
  sharedMultiples,
  repeatingDigits,
  identicalBoxes,
} from "@/lib/examStudy/families/reasoning/stock/reviewed02";

export const prototypes = [
  {
    author: sharedMultiples,
    anchors: ["m1-01-04-c2", "m1-01-04-c5"],
    cues: [
      [/최소공배수/, /최소공배수.*최소공배수/],
      [/순서쌍/, /합|A\+B/],
      [/추가 조건|조건을 더|배수가 아니/],
    ],
  },
  {
    author: repeatingDigits,
    anchors: ["m2-01-02-c2", "m2-01-02-c5"],
    cues: [
      [/순환마디/, /길이/],
      [/자리/, /숫자/],
      [/다른 길이|두 가지 길이|길이가 .*또는/],
    ],
  },
  {
    author: identicalBoxes,
    anchors: ["m3-07-03-c2", "m3-07-03-c9"],
    cues: [
      [/상자그림/, /사분위수/],
      [/미만/, /최솟값/, /최댓값/],
      [/자료를 .*제시|두 자료|구성/],
    ],
  },
] as const;
