/** «내 학습»(원장님 2026-12-23)의 낱말 — 회차 이름 · 학년 · 시간. 순수 함수. */
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  type ListeningPracticeGrade,
  type ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import { KIND_LONG, roundTitle } from "../english-listening/practice/labels";

/** 회차 이름 «2025 봄 · 변형 중» */
export function meRoundTitle(round: {
  year: number;
  round: number;
  kind: string;
}): string {
  const kind = KIND_LONG[round.kind as ListeningPracticeSetKind];
  return [roundTitle(round.year, round.round), kind]
    .filter(Boolean)
    .join(" · ");
}

export function meGrade(grade: string): string {
  return (
    (LISTENING_PRACTICE_GRADE_LABELS as Record<string, string>)[
      grade as ListeningPracticeGrade
    ] ?? grade
  );
}

/** «1시간 5분» · «12분» · «40초» */
export function studyTime(ms: number): string {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}초`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}분`;
  return `${Math.floor(min / 60)}시간${min % 60 ? ` ${min % 60}분` : ""}`;
}
