/**
 * «내 학습»(원장님 2026-12-23 «학생이 내가 어떤 학습을 진행하고 있는지 확인») — 서버 회차 기록(`GET records`)을 화면 숫자로.
 * 순수 함수. 숫자는 서버가 센 것을 더하기만 한다(다시 채점하지 않는다).
 */
import type { PracticeStudentRecords } from "@/contracts/listeningPracticeHttp.contract";
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  type ListeningPracticeGrade,
  type ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import { KIND_LONG, roundTitle, typeLabel } from "../practice/labels";

export type MeRound = PracticeStudentRecords["rounds"][number];
export type MeCell = "first" | "retry" | "todo";

/** 회차 이름 «2025 봄 · 변형 중» */
export function meRoundTitle(round: MeRound): string {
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

/** 문항 칸 — 한 번에 맞힘 · 다시 해서 끝냄 · 아직 */
export function meCell(item: MeRound["items"][number]): MeCell {
  if (!item.done) return "todo";
  return item.firstTryCorrect ? "first" : "retry";
}

/** «1시간 5분» · «12분» · «40초» */
export function studyTime(ms: number): string {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}초`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}분`;
  return `${Math.floor(min / 60)}시간${min % 60 ? ` ${min % 60}분` : ""}`;
}

/** 회차 한 줄의 덧말 — «한 번에 맞힘 5 · 받아쓰기 평균 82점 · 걸린 시간 14분» */
export function meRoundLine(round: MeRound): string {
  if (!round.done) return "아직 끝낸 문항이 없습니다.";
  const parts = [`한 번에 맞힘 ${round.firstTryCorrect}`];
  if (round.dictationAverage !== null)
    parts.push(`받아쓰기 평균 ${Math.round(round.dictationAverage)}점`);
  const ms = round.items.reduce((n, i) => n + (i.elapsedMs ?? 0), 0);
  if (ms > 0) parts.push(`걸린 시간 ${studyTime(ms)}`);
  return parts.join(" · ");
}

export interface MeSummary {
  rounds: number;
  done: number;
  firstTry: number;
  /** 한 번에 맞힌 비율(0 ~ 100) — 끝낸 것이 없으면 null */
  firstTryRate: number | null;
  /** 문항마다 처음 받아쓰기 점수의 평균 — 받아쓰기가 없으면 null */
  dictation: number | null;
  studyMs: number;
  types: { type: string; label: string; done: number; firstTry: number }[];
}

export function meSummary(records: PracticeStudentRecords): MeSummary {
  let done = 0;
  let firstTry = 0;
  let studyMs = 0;
  const scores: number[] = [];
  const types = new Map<string, { done: number; firstTry: number }>();
  for (const round of records.rounds) {
    done += round.done;
    firstTry += round.firstTryCorrect;
    for (const item of round.items) {
      studyMs += item.elapsedMs ?? 0;
      if (item.dictationFirstScore !== null)
        scores.push(item.dictationFirstScore);
      if (!item.done) continue;
      const t = types.get(item.type) ?? { done: 0, firstTry: 0 };
      t.done += 1;
      if (item.firstTryCorrect) t.firstTry += 1;
      types.set(item.type, t);
    }
  }
  return {
    rounds: records.rounds.filter((r) => r.done > 0).length,
    done,
    firstTry,
    firstTryRate: done ? Math.round((firstTry / done) * 100) : null,
    dictation: scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null,
    studyMs,
    types: [...types]
      .map(([type, t]) => ({ type, label: typeLabel(type), ...t }))
      .sort((a, b) => b.done - a.done || a.label.localeCompare(b.label)),
  };
}
