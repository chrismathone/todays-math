"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import type { GuideId } from "@/contracts/mathSrsGuide.contract";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import {
  browserArcadeStore,
  readArcadeRecord,
  saveArcadeRound,
  type ArcadeSaveResult,
  type ArcadeScore,
} from "@/lib/math-arcade/records";
import { pickTruthRound } from "@/lib/math-arcade/truth";
import { pickChosungRound } from "@/lib/math-arcade/chosung";
import { pickBoardCards } from "@/lib/math-arcade/board";
import {
  ARCADE_GAME_IDS,
  type ArcadeBoardCard,
  type ArcadeClozeItem,
  type ArcadeGameId,
  type ArcadePool,
  type ArcadeSummary,
  type ArcadeTruthItem,
} from "@/lib/math-arcade/types";
import { ArcadeEnd } from "./ArcadeEnd";
import {
  ArcadeHomeCard,
  ArcadeLobby,
  arcadeOpen,
  type ArcadeToday,
} from "./ArcadeLobby";
import { TruthGame } from "./TruthGame";
import { ChosungGame } from "./ChosungGame";
import { BoardGame } from "./BoardGame";
import { RainGame } from "./RainGame";
import { NextLineGame } from "./NextLineGame";
import s from "./arcade.module.css";

type Round =
  | { game: "truth"; items: ArcadeTruthItem[]; retryOnly: boolean }
  | { game: "chosung"; items: ArcadeClozeItem[]; retryOnly: boolean }
  | { game: "board"; cards: ArcadeBoardCard[] }
  | { game: "rain" }
  | { game: "nextLine" };

type View =
  | { kind: "home" }
  | { kind: "lobby" }
  | { kind: "play"; round: Round; seed: number; key: number }
  | {
      kind: "end";
      round: Round;
      summary: ArcadeSummary;
      save: ArcadeSaveResult;
      key: number;
    };

const ELEMENTARY = /^초/;
const subscribeNever = () => () => {};

/**
 * 수학 오락실 — 탐험 홈 카드 → 목록 → 게임 다섯 → 한 판 끝(§8.27).
 * 게임 결과는 그 판의 기록으로만 남는다 — 장기 복습 일정 · 별 · 하루 칸을 건드리지 않는다. 기록은 그 브라우저에만.
 */
export function ArcadeApp({
  pool,
  boardCards,
  theme,
  guide,
  today,
  seed,
  start = "lobby",
}: {
  pool: ArcadePool;
  boardCards: ArcadeBoardCard[];
  theme: JourneyTheme;
  guide: GuideId | null;
  today: ArcadeToday;
  seed: number;
  /** 처음 보일 자리 — 시연 · 화면 찍기가 바로 그 게임을 연다 */
  start?: "home" | "lobby" | ArcadeGameId;
}) {
  const grade = pool.grade;
  const open = arcadeOpen(today);
  const conditionOf = useCallback(
    (game: ArcadeGameId) =>
      game === "rain"
        ? grade
        : game === "nextLine"
          ? "중1"
          : game === "board"
            ? `${grade}::탐험 카드`
            : pool.chapterKey,
    [grade, pool.chapterKey],
  );
  const crumbOf = (game: ArcadeGameId | null) =>
    game === "rain"
      ? `${grade} · 계산`
      : game === "nextLine"
        ? ELEMENTARY.test(grade)
          ? "중1 시연 · 일차방정식"
          : "중1 · 일차방정식"
        : game === "board"
          ? `${grade} · 배운 개념`
          : `${grade} · ${pool.chapterTitle}`;

  const roundOf = useCallback(
    (game: ArcadeGameId, roundSeed: number): Round => {
      if (game === "truth")
        return {
          game,
          items: pickTruthRound(pool.truth, roundSeed),
          retryOnly: false,
        };
      if (game === "chosung")
        return {
          game,
          items: pickChosungRound(pool.cloze, roundSeed),
          retryOnly: false,
        };
      if (game === "board")
        return { game, cards: pickBoardCards(boardCards, roundSeed) };
      return { game };
    },
    [pool, boardCards],
  );

  const [counter, setCounter] = useState(1);
  const [view, setView] = useState<View>(() =>
    start === "home" || start === "lobby"
      ? { kind: start }
      : { kind: "play", round: roundOf(start, seed), seed, key: 0 },
  );
  // 기록은 브라우저에만 있다 — 서버가 그린 첫 화면과 어긋나지 않게 붙은 뒤에만 읽는다.
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  // 목록에 들어설 때마다 다시 읽는다(한 판 끝에서 기록이 바뀐다)
  const best = useMemo(() => {
    const out: Partial<Record<ArcadeGameId, ArcadeScore>> = {};
    if (!hydrated || view.kind !== "lobby") return out;
    const store = browserArcadeStore();
    for (const game of ARCADE_GAME_IDS) {
      const record = readArcadeRecord(store, game, conditionOf(game));
      if (record) out[game] = record.best;
    }
    return out;
  }, [hydrated, view, conditionOf]);

  const play = useCallback(
    (round: Round) => {
      if (!open) return;
      const next = counter + 1;
      setCounter(next);
      setView({ kind: "play", round, seed: seed + next * 7919, key: next });
    },
    [counter, open, seed],
  );
  const startGame = (game: ArcadeGameId) =>
    play(roundOf(game, seed + (counter + 1) * 7919));
  const toLobby = () => setView({ kind: "lobby" });
  const finish = useCallback(
    (round: Round, key: number) => (summary: ArcadeSummary) => {
      const save = saveArcadeRound(
        browserArcadeStore(),
        conditionOf(summary.game),
        summary,
      );
      setView({ kind: "end", round, summary, save, key });
    },
    [conditionOf],
  );
  const onDone = useMemo(
    () => (view.kind === "play" ? finish(view.round, view.key) : null),
    [view, finish],
  );

  if (view.kind === "home")
    return (
      <div className={s.screen}>
        <p className={s.lead}>
          탐험 홈의 오늘 공부 아래에 서는 카드예요(시연).
        </p>
        <ArcadeHomeCard
          today={today}
          onEnter={() => setView({ kind: "lobby" })}
        />
      </div>
    );

  if (view.kind === "lobby")
    return (
      <ArcadeLobby
        theme={theme}
        guide={guide}
        today={today}
        crumb={`${grade} · ${pool.chapterTitle}`}
        showDemoTag={ELEMENTARY.test(grade)}
        best={best}
        onBack={() => setView({ kind: "home" })}
        onStart={startGame}
      />
    );

  if (view.kind === "end") {
    const { round, summary } = view;
    const wrongIds = new Set(open ? summary.wrong.map((w) => w.id) : []);
    const retry =
      round.game === "truth" && wrongIds.size > 0
        ? () =>
            play({
              game: "truth",
              items: round.items.filter((i) => wrongIds.has(i.id)),
              retryOnly: true,
            })
        : round.game === "chosung" && wrongIds.size > 0
          ? () =>
              play({
                game: "chosung",
                items: round.items.filter((i) => wrongIds.has(i.id)),
                retryOnly: true,
              })
          : null;
    return (
      <ArcadeEnd
        key={view.key}
        summary={summary}
        save={view.save}
        theme={theme}
        guide={guide}
        crumb={crumbOf(round.game)}
        onLobby={toLobby}
        onRetry={retry}
        onAgain={open ? () => startGame(round.game) : null}
      />
    );
  }

  const { round } = view;
  const crumb = crumbOf(round.game);
  const common = {
    theme,
    onExit: toLobby,
    onDone: onDone!,
  };
  let playScreen;
  switch (round.game) {
    case "truth":
      playScreen = (
        <TruthGame
          key={view.key}
          crumb={crumb}
          items={round.items}
          retryOnly={round.retryOnly}
          {...common}
        />
      );
      break;
    case "chosung":
      playScreen = (
        <ChosungGame
          key={view.key}
          grade={grade}
          chapterTitle={pool.chapterTitle}
          items={round.items}
          retryOnly={round.retryOnly}
          {...common}
        />
      );
      break;
    case "board":
      playScreen = (
        <BoardGame
          key={view.key}
          crumb={crumb}
          cards={round.cards}
          seed={view.seed}
          {...common}
        />
      );
      break;
    case "rain":
      playScreen = (
        <RainGame
          key={view.key}
          crumb={crumb}
          grade={grade}
          seed={view.seed}
          {...common}
        />
      );
      break;
    case "nextLine":
      playScreen = (
        <NextLineGame
          key={view.key}
          crumb={crumb}
          seed={view.seed}
          {...common}
        />
      );
      break;
  }
  return (
    <div
      className={s.stage}
      data-game={round.game}
      data-theme={theme.id}
      data-student-practice="true"
    >
      {playScreen}
    </div>
  );
}
