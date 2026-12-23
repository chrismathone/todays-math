import { notFound } from "next/navigation";
import { connection } from "next/server";
import { GUIDE_IDS, type GuideId } from "@/contracts/mathSrsGuide.contract";
import { getConceptBlankGradeBank } from "@/lib/concept-blank/bank/runtime";
import { devPageVisible } from "@/lib/devPageAccess";
import { boardDifficulty } from "@/lib/math-arcade/board";
import { arcadeBoardDeck } from "@/lib/math-arcade/boardCards";
import {
  DEFAULT_ARCADE_CHAPTER,
  arcadeChapters,
  buildArcadePool,
  isArcadeChapter,
} from "@/lib/math-arcade/pool";
import { ARCADE_GAME_IDS } from "@/lib/math-arcade/types";
import { buildArcadeBankPool } from "@/lib/math-arcade/bankDrillPool";
import { buildArcadeDrillPool } from "@/lib/math-arcade/drillStandard";
import { buildArcadeCalcPool } from "@/lib/math-arcade/calcStandard";
import { crushDifficulty } from "@/lib/math-arcade/crush";
import {
  JOURNEY_THEMES,
  JOURNEY_THEME_IDS,
  type JourneyThemeId,
} from "@/lib/math-explorers/journeyThemes";
import { ArcadeDemo, type ArcadeDemoStart } from "./ArcadeDemo";

/**
 * 수학 오락실 — 시연(05 §8.27 · 2026-12-11). 학생 화면은 `/learn/arcade` · 여기서는 DB 에 아무것도 쓰지 않는다.
 *
 * 운영 빌드에 든다 — 운영에서는 로그인한 최고관리자에게만 열린다(`accountRouteAccess.ts` 의 `/dev` 관문 + 아래 화면 가드).
 * 재료: 개념 백지 은행(서버에서 대단원 하나치만 뽑아 보낸다 — 은행 전체를 브라우저에 싣지 않는다) · 탐험 카드 ·
 * 산성비 · 다음 줄은 씨앗으로 짓는다. 은행 파일은 `next.config.ts` 의 `outputFileTracingIncludes` 가 실어 간다.
 */
export default async function MathArcadeDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  const params = await searchParams;
  const one = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : undefined;

  const chapterParam = one("chapter");
  const chapterKey =
    chapterParam && isArcadeChapter(chapterParam)
      ? chapterParam
      : DEFAULT_ARCADE_CHAPTER;
  const grade = chapterKey.split("::")[0]!;
  const pool = buildArcadePool(getConceptBlankGradeBank(grade), chapterKey);
  const boardDeck = arcadeBoardDeck(chapterKey);

  const themeParam = one("theme");
  const themeId: JourneyThemeId = (
    JOURNEY_THEME_IDS as readonly string[]
  ).includes(themeParam ?? "")
    ? (themeParam as JourneyThemeId)
    : "sky";
  const guideParam = one("guide");
  const guide: GuideId | null =
    guideParam === "none"
      ? null
      : (GUIDE_IDS as readonly string[]).includes(guideParam ?? "")
        ? (guideParam as GuideId)
        : "marten";
  const todayParam = one("today");
  const today =
    todayParam === "pending" || todayParam === "nothing" ? todayParam : "done";
  const startParam = one("start");
  const start: ArcadeDemoStart =
    startParam === "home" ||
    (ARCADE_GAME_IDS as readonly string[]).includes(startParam ?? "")
      ? (startParam as ArcadeDemoStart)
      : "lobby";
  const seedParam = Number(one("seed"));
  const seed = Number.isInteger(seedParam) ? seedParam : 20261211;
  const rainDifficulty = one("rainDifficulty");

  return (
    <ArcadeDemo
      chapters={arcadeChapters()}
      chapterKey={chapterKey}
      pool={pool}
      calcPool={buildArcadeCalcPool(chapterKey)}
      // «유형 계산»은 중등부터 — 초등 답 꼴(대분수 · 나머지)은 아직 판정하지 않는다
      drillPool={
        grade.startsWith("중")
          ? [
              ...buildArcadeDrillPool(chapterKey, seed),
              ...(await buildArcadeBankPool(chapterKey)),
            ]
          : []
      }
      boardCards={boardDeck.cards}
      boardLead={boardDeck.lead}
      theme={JOURNEY_THEMES[themeId]}
      guide={guide}
      today={today}
      start={start}
      startBoardDifficulty={boardDifficulty(one("boardDifficulty"))}
      startCrushDifficulty={crushDifficulty(one("crushDifficulty"))}
      startRainMode={one("rainMode") === "input" ? "input" : "choice"}
      startRainDifficulty={
        rainDifficulty === "easy" || rainDifficulty === "hard"
          ? rainDifficulty
          : "normal"
      }
      seed={seed}
    />
  );
}
