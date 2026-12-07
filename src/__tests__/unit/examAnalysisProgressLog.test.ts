/**
 * 총평 만들기 진행 로그 — mathlab 의 경과 시간 이정표(첫 만들기 9 · 다시 만들기 7)를 시각과 함께 그 차례로.
 * 시각은 «그 이정표에 닿은 때»(시작 + at초)라 화면을 떠났다 돌아와도 한 시각으로 몰리지 않는다.
 */
import { describe, expect, it } from "vitest";
import {
  FIRST_RUN_MILESTONES,
  REGEN_MILESTONES,
  reachedMilestones,
} from "@/components/exam-analysis/commentary/progressLog";

const start = new Date(2026, 11, 7, 9, 0, 0).getTime();

describe("reachedMilestones", () => {
  it("아직 1초가 안 됐으면 비었다", () => {
    expect(reachedMilestones(FIRST_RUN_MILESTONES, start, start + 999)).toEqual(
      [],
    );
  });

  it("지난 이정표만 차례대로 — 시각은 시작 + at초", () => {
    expect(reachedMilestones(REGEN_MILESTONES, start, start + 10_500)).toEqual([
      { time: "09:00:01", msg: "AI 분석 호출 시작" },
      { time: "09:00:04", msg: "시험 데이터 + 단원별 출제 분석 입력 중" },
      { time: "09:00:10", msg: "종합 평가 · 등급별 전략 · 강약점 작성 중" },
    ]);
  });

  it("다 지나면 전부 — 첫 만들기 9 · 다시 만들기 7, 마지막은 저장", () => {
    const late = start + 10 * 60_000;
    const first = reachedMilestones(FIRST_RUN_MILESTONES, start, late);
    const regen = reachedMilestones(REGEN_MILESTONES, start, late);
    expect(first).toHaveLength(9);
    expect(regen).toHaveLength(7);
    expect(first.at(-1)).toEqual({
      time: "09:01:55",
      msg: "거의 완료 — DB 저장 중",
    });
    expect(regen.at(-1)?.msg).toBe("JSON 정규화 + DB 저장 중");
  });

  it("이정표는 시간 차례로 늘어선다(at 이 커진다)", () => {
    for (const ms of [FIRST_RUN_MILESTONES, REGEN_MILESTONES]) {
      const at = ms.map((m) => m.at);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(new Set(at).size).toBe(at.length);
    }
  });
});
