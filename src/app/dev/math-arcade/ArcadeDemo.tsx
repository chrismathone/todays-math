"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { GuideId } from "@/contracts/mathSrsGuide.contract";
import { GUIDE_IDS } from "@/contracts/mathSrsGuide.contract";
import type { CrushItem } from "@/lib/math-arcade/crushItems";
import type { DrillItem } from "@/lib/math-arcade/drill";
import type { ArcadeChapter } from "@/lib/math-arcade/pool";
import {
  ARCADE_GAMES,
  ARCADE_GAME_IDS,
  type ArcadeBoardCard,
  type ArcadeGameId,
  type ArcadePool,
} from "@/lib/math-arcade/types";
import {
  JOURNEY_THEMES,
  JOURNEY_THEME_IDS,
  type JourneyTheme,
} from "@/lib/math-explorers/journeyThemes";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import type { RainDifficulty, RainMode } from "@/lib/math-arcade/rainInput";
import {
  BOARD_DIFFICULTIES,
  type BoardDifficulty,
} from "@/lib/math-arcade/board";
import {
  CRUSH_DIFFICULTIES,
  type CrushDifficulty,
} from "@/lib/math-arcade/crush";
import { ArcadeApp } from "@/components/math-arcade/ArcadeApp";
import { LearningSoundsProvider } from "@/components/math-srs/LearningSounds";
import type { ArcadeToday } from "@/components/math-arcade/ArcadeLobby";
import s from "./demo.module.css";

export type ArcadeDemoStart = "home" | "lobby" | ArcadeGameId;

const GUIDE_NAMES: Record<GuideId, string> = {
  "peer-recorder": "또래 기록가",
  marten: "담비",
  "paper-swallow": "종이 제비",
  "bookmark-spirit": "책갈피 정령",
  "wood-friend": "나무 조각 친구",
};
const TODAY_NAMES: Record<ArcadeToday, string> = {
  done: "마침 — 열림",
  pending: "아직 — 닫힘",
  nothing: "할 공부 없음 — 열림",
};

/**
 * 시연 설정 줄 + 학생 화면 틀(미리보기). 설정은 주소에 싣는다 — 같은 주소면 같은 판이 다시 선다(화면 찍기 · 공유).
 * 이 줄은 개발 화면의 도구라 학생 화면이 아니다 — 학생 틀 밖, 맨 위에 둔다.
 */
export function ArcadeDemo({
  chapters,
  chapterKey,
  pool,
  calcPool,
  drillPool,
  boardCards,
  boardLead,
  theme,
  guide,
  today,
  start,
  startRainMode,
  startRainDifficulty,
  startBoardDifficulty,
  startCrushDifficulty,
  seed,
}: {
  chapters: { grade: string; chapters: ArcadeChapter[] }[];
  chapterKey: string;
  pool: ArcadePool;
  calcPool: readonly CrushItem[];
  drillPool: readonly DrillItem[];
  boardCards: ArcadeBoardCard[];
  boardLead: number;
  theme: JourneyTheme;
  guide: GuideId | null;
  today: ArcadeToday;
  start: ArcadeDemoStart;
  startRainMode: RainMode;
  startRainDifficulty: RainDifficulty;
  startBoardDifficulty: BoardDifficulty;
  startCrushDifficulty: CrushDifficulty;
  seed: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(search.toString());
    next.set(key, value);
    if (
      key !== "start" &&
      key !== "crushDifficulty" &&
      key !== "boardDifficulty"
    )
      next.delete("start");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  const grade = chapterKey.split("::")[0]!;
  const gradeChapters = chapters.find((g) => g.grade === grade)?.chapters ?? [];

  return (
    <div className={s.demo}>
      <details className={s.settings}>
        <summary className={s.settingsToggle}>수학 오락실 · 시연 설정</summary>
        <div className={s.bar}>
          <label className={s.field}>
            <span>학년</span>
            <select
              value={grade}
              onChange={(event) => {
                const first = chapters.find(
                  (g) => g.grade === event.target.value,
                )?.chapters[0];
                if (first) set("chapter", first.key);
              }}
            >
              {chapters.map((g) => (
                <option key={g.grade} value={g.grade}>
                  {g.grade}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span>대단원</span>
            <select
              value={chapterKey}
              onChange={(event) => set("chapter", event.target.value)}
            >
              {gradeChapters.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.raw}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span>테마</span>
            <select
              value={theme.id}
              onChange={(event) => set("theme", event.target.value)}
            >
              {JOURNEY_THEME_IDS.map((id) => (
                <option key={id} value={id}>
                  {JOURNEY_THEMES[id].name}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span>길잡이</span>
            <select
              value={guide ?? "none"}
              onChange={(event) => set("guide", event.target.value)}
            >
              {GUIDE_IDS.map((id) => (
                <option key={id} value={id}>
                  {GUIDE_NAMES[id]}
                </option>
              ))}
              <option value="none">아직 안 고름</option>
            </select>
          </label>
          <label className={s.field}>
            <span>오늘 학습</span>
            <select
              value={today}
              onChange={(event) => set("today", event.target.value)}
            >
              {(Object.keys(TODAY_NAMES) as ArcadeToday[]).map((id) => (
                <option key={id} value={id}>
                  {TODAY_NAMES[id]}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span>처음 화면</span>
            <select
              value={start}
              onChange={(event) => set("start", event.target.value)}
            >
              <option value="home">탐험 홈 카드</option>
              <option value="lobby">오락실 목록</option>
              {ARCADE_GAME_IDS.map((id) => (
                <option key={id} value={id}>
                  {ARCADE_GAMES[id].name}
                </option>
              ))}
            </select>
          </label>
          {start === "board" ? (
            <label className={s.field}>
              <span>복습판 난이도</span>
              <select
                value={startBoardDifficulty}
                onChange={(event) => set("boardDifficulty", event.target.value)}
              >
                {Object.entries(BOARD_DIFFICULTIES).map(([id, { label }]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {start === "crush" ? (
            <label className={s.field}>
              <span>블록 깨기 난이도</span>
              <select
                value={startCrushDifficulty}
                onChange={(event) => set("crushDifficulty", event.target.value)}
              >
                {Object.entries(CRUSH_DIFFICULTIES).map(([id, { label }]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <span className={s.note}>
            기록은 이 브라우저에만 남아요 · 학생에게는 아직 열지 않았어요
          </span>
        </div>
      </details>
      <StudentAppShell
        student={{ name: "시연 학생" }}
        preview
        previewPath="/learn"
      >
        <LearningSoundsProvider arcade>
          <ArcadeApp
            key={`${chapterKey}|${theme.id}|${guide}|${today}|${start}|${startRainMode}|${startRainDifficulty}|${startCrushDifficulty}|${startBoardDifficulty}|${seed}`}
            pool={pool}
            calcPool={calcPool}
            drillPool={drillPool}
            boardCards={boardCards}
            boardLead={boardLead}
            theme={theme}
            guide={guide}
            today={today}
            seed={seed}
            start={start}
            startRainMode={startRainMode}
            startRainDifficulty={startRainDifficulty}
            startBoardDifficulty={startBoardDifficulty}
            startCrushDifficulty={startCrushDifficulty}
          />
        </LearningSoundsProvider>
      </StudentAppShell>
    </div>
  );
}
