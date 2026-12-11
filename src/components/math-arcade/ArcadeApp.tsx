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
import {
  RAIN_DIFFICULTY_LABELS,
  RAIN_MODE_LABELS,
  rainRecordCondition,
  type RainDifficulty,
  type RainMode,
} from "@/lib/math-arcade/rainInput";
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
import { ArcadeReady } from "./ArcadeReady";
import { RoundSetup, type RoundSetupSelection } from "./RoundSetup";
import { scoreText } from "./ArcadeParts";
import { useArcadeRoundSounds } from "./useArcadeRound";
import s from "./arcade.module.css";

type Round =
  | { game: "truth"; items: ArcadeTruthItem[]; retryOnly: boolean }
  | { game: "chosung"; items: ArcadeClozeItem[]; retryOnly: boolean }
  | { game: "board"; cards: ArcadeBoardCard[] }
  | { game: "rain"; mode: RainMode; difficulty: RainDifficulty }
  | { game: "nextLine" };

type View =
  | { kind: "home" }
  | { kind: "lobby" }
  | { kind: "rainSetup"; repeat?: RoundSetupSelection }
  | { kind: "ready" | "play"; round: Round; seed: number; key: number }
  | {
      kind: "end";
      round: Round;
      summary: ArcadeSummary;
      save: ArcadeSaveResult;
      key: number;
    };

const ELEMENTARY = /^초/;
const subscribeNever = () => () => {};
const RAIN_MODE_KEY = "math-arcade:rain-mode:v1";
const RAIN_SETUP_KEY = "math-arcade:rain-setup:v1";
const MODE_OPTIONS = [
  {
    value: "choice",
    label: RAIN_MODE_LABELS.choice,
    description: "보기에서 답을 골라요.",
  },
  {
    value: "input",
    label: RAIN_MODE_LABELS.input,
    description: "어느 방울이든 답을 써요.",
  },
] as const;
const DIFFICULTY_OPTIONS = [
  {
    value: "easy",
    label: RAIN_DIFFICULTY_LABELS.easy,
    description: "방울이 적고 천천히 와요.",
  },
  {
    value: "normal",
    label: RAIN_DIFFICULTY_LABELS.normal,
    description: "보통 속도로 내려와요.",
  },
  {
    value: "hard",
    label: RAIN_DIFFICULTY_LABELS.hard,
    description: "방울이 많고 빠르게 와요.",
  },
] as const;

function rainSettings(selection: RoundSetupSelection) {
  const mode =
    MODE_OPTIONS.find(({ value }) => value === selection.mode)?.value ??
    "choice";
  const difficulty =
    DIFFICULTY_OPTIONS.find(({ value }) => value === selection.difficulty)
      ?.value ?? "normal";
  return { mode, difficulty };
}

function preferredRainMode(): RainMode {
  try {
    const stored = window.localStorage.getItem(RAIN_MODE_KEY);
    if (stored === "choice" || stored === "input") return stored;
  } catch {
    // The device default also works when storage is blocked.
  }
  return window.matchMedia?.("(min-width: 768px) and (pointer: fine)").matches
    ? "input"
    : "choice";
}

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
  startRainMode = "choice",
  startRainDifficulty = "normal",
}: {
  pool: ArcadePool;
  boardCards: ArcadeBoardCard[];
  theme: JourneyTheme;
  guide: GuideId | null;
  today: ArcadeToday;
  seed: number;
  /** 처음 보일 자리 — 시연 · 화면 찍기가 바로 그 게임을 연다 */
  start?: "home" | "lobby" | ArcadeGameId;
  startRainMode?: RainMode;
  startRainDifficulty?: RainDifficulty;
}) {
  const grade = pool.grade;
  const { gesture, cue } = useArcadeRoundSounds();
  const open = arcadeOpen(today);
  const conditionOf = useCallback(
    (
      game: ArcadeGameId,
      rainMode: RainMode = "choice",
      difficulty: RainDifficulty = "normal",
    ) =>
      game === "rain"
        ? rainRecordCondition(grade, rainMode, difficulty)
        : game === "nextLine"
          ? "중1"
          : game === "board"
            ? `${grade}::탐험 카드`
            : pool.chapterKey,
    [grade, pool.chapterKey],
  );
  const crumbOf = (round: Round) =>
    round.game === "rain"
      ? `${grade} · ${RAIN_MODE_LABELS[round.mode]} · ${RAIN_DIFFICULTY_LABELS[round.difficulty]}`
      : round.game === "nextLine"
        ? ELEMENTARY.test(grade)
          ? "중1 시연 · 일차방정식"
          : "중1 · 일차방정식"
        : round.game === "board"
          ? `${grade} · 배운 개념`
          : `${grade} · ${pool.chapterTitle}`;

  const roundOf = useCallback(
    (
      game: ArcadeGameId,
      roundSeed: number,
      mode: RainMode = "choice",
      difficulty: RainDifficulty = "normal",
    ): Round => {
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
      return game === "rain" ? { game, mode, difficulty } : { game };
    },
    [pool, boardCards],
  );

  const [counter, setCounter] = useState(1);
  const [selectedRain, setSelectedRain] = useState<RoundSetupSelection>();
  const [view, setView] = useState<View>(() =>
    start === "home" || start === "lobby"
      ? { kind: start }
      : {
          kind: "ready",
          round: roundOf(start, seed, startRainMode, startRainDifficulty),
          seed,
          key: 0,
        },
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
      gesture();
      cue("arcade-ready", `ready:${next}`);
      setCounter(next);
      setView({ kind: "ready", round, seed: seed + next * 7919, key: next });
    },
    [counter, cue, gesture, open, seed],
  );
  const startGame = (game: ArcadeGameId) => {
    if (!open) return;
    if (game === "rain") {
      setView({ kind: "rainSetup" });
      return;
    }
    play(roundOf(game, seed + (counter + 1) * 7919));
  };
  const toLobby = () => setView({ kind: "lobby" });
  const beginPlay = useCallback(() => {
    setView((current) =>
      current.kind === "ready" ? { ...current, kind: "play" } : current,
    );
  }, []);
  const finish = useCallback(
    (round: Round, key: number) => (summary: ArcadeSummary) => {
      const save = saveArcadeRound(
        browserArcadeStore(),
        conditionOf(
          summary.game,
          round.game === "rain" ? round.mode : undefined,
          round.game === "rain" ? round.difficulty : undefined,
        ),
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

  if (view.kind === "rainSetup")
    return (
      <div
        className={s.stage}
        data-game="rain"
        data-theme={theme.id}
        data-student-practice="true"
      >
        <RoundSetup
          title="연산 산성비"
          crumb={grade}
          groups={[
            {
              key: "mode",
              label: "답 내는 방법",
              defaultValue: preferredRainMode(),
              options: MODE_OPTIONS,
            },
            {
              key: "difficulty",
              label: "난이도",
              defaultValue: "normal",
              options: DIFFICULTY_OPTIONS,
            },
          ]}
          storageKey={RAIN_SETUP_KEY}
          repeat={view.repeat ?? selectedRain}
          status={(selection) => {
            const { mode, difficulty } = rainSettings(selection);
            const record = readArcadeRecord(
              browserArcadeStore(),
              "rain",
              conditionOf("rain", mode, difficulty),
            );
            return record ? `내 최고 ${scoreText("rain", record.best)}` : "";
          }}
          onBack={toLobby}
          onStart={(selection) => {
            setSelectedRain(selection);
            play({ game: "rain", ...rainSettings(selection) });
          }}
        />
      </div>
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
        crumb={crumbOf(round)}
        onLobby={toLobby}
        onRetry={retry}
        onConfigure={
          open && round.game === "rain"
            ? () =>
                setView({
                  kind: "rainSetup",
                  repeat: { mode: round.mode, difficulty: round.difficulty },
                })
            : undefined
        }
        onAgain={
          open
            ? () =>
                round.game === "rain" ? play(round) : startGame(round.game)
            : null
        }
      />
    );
  }

  const { round } = view;
  const crumb = crumbOf(round);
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
          mode={round.mode}
          difficulty={round.difficulty}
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
      {view.kind === "ready" ? (
        <ArcadeReady key={view.key} onPlay={beginPlay} />
      ) : (
        playScreen
      )}
    </div>
  );
}
