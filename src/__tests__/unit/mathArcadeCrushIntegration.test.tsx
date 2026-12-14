import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CrushArcadeEnd } from "@/components/math-arcade/ArcadeEnd";
import {
  CRUSH_DIFFICULTIES,
  CRUSH_DIFFICULTY_IDS,
  crushAdvance,
  crushStart,
  type CrushSummary,
} from "@/lib/math-arcade/crush";
import {
  arcadeRecordKey,
  crushRecordCondition,
  readCrushRecord,
  saveCrushRound,
} from "@/lib/math-arcade/records";
import { ARCADE_GAME_IDS, ARCADE_GAMES } from "@/lib/math-arcade/types";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";

const summary: CrushSummary = {
  score: 410,
  maxChain: 2,
  clearedBlocks: 17,
  clearedGroups: 4,
  largestGroup: 6,
  level: 3,
  misses: 2,
  reason: "overflow",
};

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("계산 블록 깨기의 오락실 연결", () => {
  it("여섯째 게임으로 등록한다", () => {
    expect(ARCADE_GAME_IDS).toHaveLength(6);
    expect(ARCADE_GAME_IDS.at(-1)).toBe("crush");
    expect(ARCADE_GAMES.crush?.name).toBe("계산 블록 깨기");
  });

  it("보통 판의 속도는 그대로이고 쉬움과 어려움은 시작 줄과 모든 낙하 간격이 다르다 · 다섯 단계 모두 시작 줄대로 놓인다", () => {
    expect(CRUSH_DIFFICULTIES.normal).toMatchObject({
      startRows: 4,
      dropMs: [8000, 7000, 6000, 5100, 4400, 3800, 3200],
    });
    expect(crushStart("초5", 920)).toEqual(crushStart("초5", 920, "normal"));
    const { easy, normal, hard } = CRUSH_DIFFICULTIES;
    expect(easy.startRows).toBeLessThan(normal.startRows);
    expect(hard.startRows).toBeGreaterThan(normal.startRows);
    normal.dropMs.forEach((ms, i) => {
      expect(easy.dropMs[i]).toBeGreaterThan(ms);
      expect(hard.dropMs[i]).toBeLessThan(ms);
    });
    for (const difficulty of CRUSH_DIFFICULTY_IDS) {
      const settings = CRUSH_DIFFICULTIES[difficulty];
      const start = crushStart("초5", 920, difficulty);
      const count = settings.startRows * 6;
      expect(start.columns.flat()).toHaveLength(count);
      expect(
        crushAdvance(start, settings.dropMs[0] - 1).columns.flat(),
      ).toHaveLength(count);
      expect(
        crushAdvance(start, settings.dropMs[0]).columns.flat(),
      ).toHaveLength(count + 1);
    }
  });

  it("학년과 난이도별로 결과를 저장하고 새 열쇠에서 점수로 최고 기록을 보존한다", () => {
    const condition = crushRecordCondition("초5", "hard");
    // v3 — 2026-12-14 다섯 단계 · 섞인 블록으로 같은 이름의 단계도 규칙이 바뀌었다.
    expect(arcadeRecordKey("crush", condition)).toBe(
      "math-arcade:v3:crush:초5::hard",
    );
    localStorage.setItem(
      "math-arcade:v2:crush:초5::hard",
      JSON.stringify({ best: summary, last: summary }),
    );
    expect(readCrushRecord(localStorage, condition)).toBeNull();
    const latest = {
      ...summary,
      clearedBlocks: 18,
      clearedGroups: 6,
      largestGroup: 3,
      score: 180,
      maxChain: 1,
      level: 3,
      reason: "time" as const,
    };
    expect(saveCrushRound(localStorage, condition, summary).saved).toBe(true);
    const second = saveCrushRound(localStorage, condition, latest);
    expect(second.previous).toEqual(summary);
    expect(readCrushRecord(localStorage, condition)).toEqual({
      best: summary,
      last: latest,
    });
    expect(
      readCrushRecord(localStorage, crushRecordCondition("초5", "easy")),
    ).toBeNull();
    expect(
      readCrushRecord(localStorage, crushRecordCondition("초6", "hard")),
    ).toBeNull();
  });

  it("처음 논 판에는 «내 최고»를 보이지 않는다 — 다섯 게임과 같은 규칙(지어낸 기록 금지)", () => {
    render(
      <CrushArcadeEnd
        summary={summary}
        save={saveCrushRound(
          localStorage,
          crushRecordCondition("초5", "hard"),
          summary,
        )}
        theme={JOURNEY_THEMES.classic}
        guide={null}
        crumb="초5 · 어려움"
        onLobby={vi.fn()}
        onAgain={vi.fn()}
      />,
    );
    expect(screen.getByText("묶음 4개")).toBeVisible();
    expect(screen.queryByText(/^내 최고/)).toBeNull();
  });

  it("결과에 집계와 까닭, 같은 조건의 앞선 최고 기록과 다시 하기 동작을 보여 준다", () => {
    const onAgain = vi.fn();
    const onConfigure = vi.fn();
    const condition = crushRecordCondition("초5", "hard");
    saveCrushRound(localStorage, condition, {
      ...summary,
      clearedBlocks: 12,
      score: 360,
    });
    render(
      <CrushArcadeEnd
        summary={summary}
        save={saveCrushRound(localStorage, condition, summary)}
        theme={JOURNEY_THEMES.classic}
        guide={null}
        crumb="초5 · 어려움"
        onLobby={vi.fn()}
        onAgain={onAgain}
        onConfigure={onConfigure}
      />,
    );
    for (const text of [
      "점수",
      "410",
      "최대 연쇄 2",
      "터뜨린 블록 17개",
      "묶음 4개",
      "가장 큰 묶음 6블록",
      "레벨 3",
      "헛입력 2번",
      "블록이 위까지 찼어요",
      "내 최고 410점",
    ]) {
      expect(screen.getByText(text, { exact: true })).toBeVisible();
    }
    fireEvent.click(screen.getByRole("button", { name: "한 판 더" }));
    fireEvent.click(screen.getByRole("button", { name: "설정 바꾸기" }));
    expect(onAgain).toHaveBeenCalledOnce();
    expect(onConfigure).toHaveBeenCalledOnce();
  });
});
