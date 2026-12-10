/**
 * 받아쓰기 글자 판정 — 화면(`dictationInput.ts`)은 영어 울타리 때문에 서버의 `acceptedPrefix` 를 부를 수 없어 다시 적었다.
 * 두 벌이 같은 글자를 받는지 여기서 묶는다(따옴표 꼴 · 붙임표 꼴 · 대소문자 · 숫자 · 부호).
 */
import { describe, expect, it } from "vitest";

import { acceptedPrefix as screenPrefix } from "@/components/learn/english-listening/practice/dictationInput";
import { acceptedPrefix as serverPrefix } from "@/lib/english/listening/practice/dictation";

const ANSWERS = [
  "weekend",
  "Good",
  "I'll",
  "don’t",
  "twenty-five",
  "3:30",
  "1,500",
  "Ms",
  "e-mail",
];
const TYPED = [
  "WEEKEND",
  "weekenx",
  "good",
  "i'll",
  "I’ll",
  "i`ll",
  "don't",
  "don’t",
  "dont",
  "twenty–five",
  "twenty—five",
  "twenty-five",
  "twentyfive",
  "3:30",
  "330",
  "1,500",
  "ms",
  "MS",
  "e‐mail",
  "email",
  "",
  "x",
];

describe("받아쓰기 글자 판정 — 화면과 서버가 같다", () => {
  it.each(ANSWERS)("%s", (answer) => {
    for (const typed of TYPED)
      expect([typed, screenPrefix(answer, typed)]).toEqual([
        typed,
        serverPrefix(answer, typed),
      ]);
  });
});
