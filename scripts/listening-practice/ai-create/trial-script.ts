/**
 * 목소리 견줌 원고 — 우리가 새로 쓴 글이다(시중 교재 · 기출의 글을 쓰지 않는다). 후보마다 이 글 그대로 읽힌다.
 * 1번은 남녀 대화 8차례, 2번은 학생 목소리(남학생 · 여학생) 확인용 두 차례다.
 */
import type { ListeningSpeaker } from "../../../src/contracts/englishListeningGenerate.contract";

export interface TrialLine {
  speaker: ListeningSpeaker;
  text: string;
  /** 이 줄 뒤의 쉼(밀리초). */
  gapAfterMs: number;
}
const TURN = 450;
export const TRIAL_LINES: readonly TrialLine[] = [
  {
    speaker: "N",
    text: "1번. 대화를 듣고, 여자가 토요일에 가져올 물건을 고르시오.",
    gapAfterMs: 1000,
  },
  {
    speaker: "M",
    text: "Are you coming to the rooftop garden this Saturday?",
    gapAfterMs: TURN,
  },
  {
    speaker: "W",
    text: "I was thinking about it. What's the plan?",
    gapAfterMs: TURN,
  },
  {
    speaker: "M",
    text: "The wind knocked over our tomato plants, so I'm going to tie them up.",
    gapAfterMs: TURN,
  },
  {
    speaker: "W",
    text: "By yourself? That sounds like a lot of work.",
    gapAfterMs: TURN,
  },
  {
    speaker: "M",
    text: "Jake was going to help, but he has a dentist appointment.",
    gapAfterMs: TURN,
  },
  {
    speaker: "W",
    text: "Then I'll join you. What time should I be there?",
    gapAfterMs: TURN,
  },
  {
    speaker: "M",
    text: "Ten thirty would be great, before it gets too hot.",
    gapAfterMs: TURN,
  },
  {
    speaker: "W",
    text: "Perfect. I'll bring some string and two pairs of gloves.",
    gapAfterMs: 1500,
  },
  {
    speaker: "B",
    text: "Did you finish your poster for the science fair?",
    gapAfterMs: TURN,
  },
  {
    speaker: "G",
    text: "Almost! I only have to color the title.",
    gapAfterMs: 500,
  },
];
