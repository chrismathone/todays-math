/**
 * 학년 · 난이도마다의 대본 길이와 읽는 빠르기 — 72세트(변형본)에서 잰 값(2026-12-22).
 * 길이는 문항 하나의 영어 낱말 수 중앙값(칸마다 76 ~ 80문항), 빠르기는 말 구간의 1분 낱말 수 평균(칸마다 네 회차).
 */
import type { EnglishGrade } from "@/contracts/english.contract";
import type { ListeningDifficulty } from "@/contracts/englishListeningGenerate.contract";

type ByLevel = Readonly<Record<ListeningDifficulty, number>>;
const levels = (low: number, mid: number, high: number): ByLevel => ({
  low,
  mid,
  high,
});
export const LISTENING_SCRIPT_WORDS: Readonly<Record<EnglishGrade, ByLevel>> = {
  중1: levels(36, 48, 62),
  중2: levels(46, 61, 78),
  중3: levels(58, 76, 97),
  고1: levels(66, 90, 110),
  고2: levels(81, 106, 131),
  고3: levels(82, 105, 136),
};
export const LISTENING_SPEECH_WPM: Readonly<Record<EnglishGrade, ByLevel>> = {
  중1: levels(125, 138, 151),
  중2: levels(135, 143, 161),
  중3: levels(145, 150, 169),
  고1: levels(149, 157, 179),
  고2: levels(152, 158, 172),
  고3: levels(152, 166, 180),
};
/** 받아들이는 길이 — 중앙값의 절반에서 1.7배(72세트의 끝값이 대개 이 안이다). */
export function listeningWordRange(
  grade: EnglishGrade,
  difficulty: ListeningDifficulty,
): { target: number; min: number; max: number } {
  const target = LISTENING_SCRIPT_WORDS[grade][difficulty];
  return {
    target,
    min: Math.floor(target * 0.5),
    max: Math.ceil(target * 1.7),
  };
}
