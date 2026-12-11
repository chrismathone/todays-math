import { COMBO_SHOWN_FROM, COMBO_TIME_FACTOR } from "@/lib/math-srs/combo";
import type { ArcadeMark } from "./types";

/**
 * 오락실의 «연속 정답» — 한 걸음 복습의 확정 규칙 ②ㄴ 그대로다(05 §8.15 · `src/lib/math-srs/combo.ts`).
 *
 * - 제때 맞힘(걸린 시간 ≤ 목표 × 1.5) → 하나 더
 * - 늦게 맞힘 · «아직 모르겠어요» → 그대로(끊지 않는다)
 * - 틀림 → 0
 * - 3 이상이고 **이번 답으로 늘었을 때만** «N문제 연속 정답»이라고 말한다.
 *
 * 그래서 «연속 시간» 막대가 다 줄어도 문제는 남는다 — 줄어드는 것은 «연속이 느는 창»이다.
 * 잣대(1.5배 · 3부터)는 그 파일의 상수를 그대로 쓴다. 따로 적지 않는다.
 */
export const streakWindowMs = (targetMs: number) =>
  targetMs * COMBO_TIME_FACTOR;

export const answeredInTime = (elapsedMs: number, targetMs: number) =>
  elapsedMs <= streakWindowMs(targetMs);

export function streakNext(
  streak: number,
  mark: ArcadeMark,
  inTime: boolean,
): { streak: number; grew: boolean } {
  if (mark === "wrong") return { streak: 0, grew: false };
  if (mark === "right" && inTime) return { streak: streak + 1, grew: true };
  return { streak, grew: false };
}

/** 정답 연출이 말할 연속 수 — 이번 답으로 늘었고 3 이상일 때만, 아니면 null. */
export const streakToShow = (streak: number, grew: boolean) =>
  grew && streak >= COMBO_SHOWN_FROM ? streak : null;

/** 보이는 글자 수 — `$…$` 수식의 명령어는 글자로 세지 않는다(어림). */
export function visibleLength(text: string): number {
  return text.replace(/\\[a-zA-Z]+/g, "").replace(/[${}\\^_\s]/g, "").length;
}

/**
 * 글 길이로 잡는 목표 시간 — 읽는 시간(글자마다 170ms) + 고르는 시간(2.5초), 4 ~ 20초.
 * 은행 ○× 문장의 가운데 길이(30자 안팎)면 7.6초, 상위 1%(66자)면 13.7초다. 막대는 이 값의 1.5배 동안 준다.
 * 재서 정한 값이 아니다 — 초등 읽기 속도를 어림한 출발점이고, 학생 기록이 쌓이면 다시 잡는다.
 */
export function readingTargetMs(text: string, extraMs = 0): number {
  const base = 2500 + visibleLength(text) * 170;
  return Math.min(20000, Math.max(4000, base)) + extraMs;
}
