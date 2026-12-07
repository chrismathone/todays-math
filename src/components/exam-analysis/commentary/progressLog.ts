/**
 * 총평 만들기 진행 로그 — mathlab 의 경과 시간 이정표 그대로(analyze-extended 는 흘려 보내지 않아 시간으로 짚는다).
 * 첫 만들기: `AnalysisDetail.tsx` 238–262 · 다시 만들기: `CommentarySection.tsx` 154–178.
 */
import { useEffect, useState } from "react";

export type Milestone = { at: number; msg: string };

export const FIRST_RUN_MILESTONES: readonly Milestone[] = [
  { at: 1, msg: "AI 분석 호출 시작" },
  { at: 6, msg: "시험 메타 + 문항별 난이도·단원 입력 중" },
  { at: 14, msg: "종합 평가 + 강·약점 분석 중" },
  { at: 26, msg: "주변 학교 · 작년 시험 비교 분석 중" },
  { at: 40, msg: "V3 매거진 필드 생성 중 (헤드라인 · Q&A 인터뷰)" },
  { at: 56, msg: "등급컷 추정 · 단원별 성취 분석 중" },
  { at: 74, msg: "킬러 문항 맵 · 학습 전략 작성 중" },
  { at: 94, msg: "JSON 응답 정규화 (영문 enum·수식 보정) 중" },
  { at: 115, msg: "거의 완료 — DB 저장 중" },
];

export const REGEN_MILESTONES: readonly Milestone[] = [
  { at: 1, msg: "AI 분석 호출 시작" },
  { at: 4, msg: "시험 데이터 + 단원별 출제 분석 입력 중" },
  { at: 10, msg: "종합 평가 · 등급별 전략 · 강약점 작성 중" },
  { at: 20, msg: "Q&A 인터뷰 · 거대 숫자 헤드라인 생성 중" },
  { at: 32, msg: "문항별 난이도 표 · 영역별 분석 생성 중" },
  { at: 44, msg: "주요 킬러 문항 해설 · 단원별 피드백 작성 중" },
  { at: 56, msg: "JSON 정규화 + DB 저장 중" },
];

const stamp = (ms: number) => {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/**
 * 지금까지 지난 이정표 — 시각은 그 이정표에 닿은 때(시작 + at초).
 * mathlab 은 «로그를 단 때»를 찍어 돌아온 화면에서 지난 단계가 한 시각으로 몰렸다 — 값은 같고 시각만 바로잡았다.
 */
export function reachedMilestones(
  milestones: readonly Milestone[],
  startMs: number,
  nowMs: number,
): { time: string; msg: string }[] {
  const elapsed = Math.floor((nowMs - startMs) / 1000);
  return milestones
    .filter((m) => elapsed >= m.at)
    .map((m) => ({ time: stamp(startMs + m.at * 1000), msg: m.msg }));
}

/** 1초마다 다시 센다 — 진행 중일 때만 */
export function useMilestoneLog(
  milestones: readonly Milestone[],
  startMs: number | null,
) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startMs === null) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [startMs]);
  return startMs === null ? [] : reachedMilestones(milestones, startMs, now);
}
