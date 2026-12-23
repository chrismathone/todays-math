"use client";

import {
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { GuideId } from "@/contracts/mathSrsGuide.contract";
import type { MathStudyDay } from "@/contracts/mathStudyHomework.contract";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import {
  boardRecordCondition,
  browserArcadeStore,
  crushRecordCondition,
  readArcadeRecord,
  readCrushRecord,
  saveArcadeRound,
  saveCrushRound,
  type ArcadeSaveResult,
} from "@/lib/math-arcade/records";
import {
  CRUSH_DIFFICULTIES,
  crushDifficulty,
  type CrushDifficulty,
  type CrushSummary,
} from "@/lib/math-arcade/crush";
import type { CrushItem } from "@/lib/math-arcade/crushItems";
import {
  drillEntry,
  pickDrillRound,
  type DrillItem,
} from "@/lib/math-arcade/drill";
import type { EntryItem } from "@/lib/math-arcade/entry";
import { exampleItems, pickExampleRound } from "@/lib/math-arcade/examples";
import {
  readWeakKinds,
  saveWeakKinds,
  updateWeakKinds,
  type WeakKinds,
} from "@/lib/math-arcade/weak";
import {
  arcadeRoundRecord,
  crushRoundRecord,
  sendArcadeRound,
} from "@/lib/math-arcade/roundRecord";
import { pickTruthRound } from "@/lib/math-arcade/truth";
import { pickChosungRound } from "@/lib/math-arcade/chosung";
import {
  RAIN_DIFFICULTY_LABELS,
  RAIN_MODE_LABELS,
  rainRecordCondition,
  type RainDifficulty,
  type RainMode,
} from "@/lib/math-arcade/rainInput";
import {
  BOARD_DIFFICULTIES,
  boardDifficulty,
  boardSize,
  type BoardDifficulty,
} from "@/lib/math-arcade/board";
import {
  ARCADE_GAME_IDS,
  ARCADE_GAMES,
  type ArcadeBoardCard,
  type ArcadeClozeItem,
  type ArcadeGameId,
  type ArcadePool,
  type ArcadeSummary,
  type ArcadeTruthItem,
} from "@/lib/math-arcade/types";
import { ArcadeEnd, CrushArcadeEnd } from "./ArcadeEnd";
import {
  ArcadeHomeCard,
  ArcadeLobby,
  arcadeOpen,
  type ArcadeLobbyHomework,
  type ArcadeToday,
} from "./ArcadeLobby";
import { TruthGame } from "./TruthGame";
import { ChosungGame } from "./ChosungGame";
import { BoardGame } from "./BoardGame";
import { EntryGame } from "./EntryGame";
import { RainGame } from "./RainGame";
import { CrushGame } from "./CrushGame";
import { NextLineGame } from "./NextLineGame";
import { ArcadeReady } from "./ArcadeReady";
import {
  RoundSetup,
  restoreRoundSetupSelection,
  type RoundSetupSelection,
} from "./RoundSetup";
import { crushRuleText, crushScoreText, scoreText } from "./ArcadeParts";
import { useArcadeRoundSounds } from "./useArcadeRound";
import s from "./arcade.module.css";

type Round =
  | { game: "truth"; items: ArcadeTruthItem[]; retryOnly: boolean }
  | { game: "chosung"; items: ArcadeClozeItem[]; retryOnly: boolean }
  | { game: "drill" | "example"; items: EntryItem[]; retryOnly: boolean }
  | { game: "board"; difficulty: BoardDifficulty }
  | { game: "rain"; mode: RainMode; difficulty: RainDifficulty }
  | { game: "nextLine" }
  | CrushRound;

type CrushRound = { game: "crush"; difficulty: CrushDifficulty };

type View =
  | { kind: "home" }
  | { kind: "lobby" }
  | {
      kind: "setup";
      game: "rain" | "crush" | "board";
      repeat?: RoundSetupSelection;
    }
  | { kind: "ready" | "play"; round: Round; seed: number; key: number }
  | {
      kind: "end";
      round: Round;
      summary: ArcadeSummary;
      save: ArcadeSaveResult;
      key: number;
    }
  | {
      kind: "crushEnd";
      round: CrushRound;
      summary: CrushSummary;
      save: ArcadeSaveResult<CrushSummary>;
      key: number;
    };

const ELEMENTARY = /^초/;
const NO_CALC: readonly CrushItem[] = [];
const NO_DRILL: readonly DrillItem[] = [];
const NO_WEAK: WeakKinds = {};
const subscribeNever = () => () => {};
const RAIN_MODE_KEY = "math-arcade:rain-mode:v1";
const RAIN_SETUP_KEY = "math-arcade:rain-setup:v1";
const BOARD_SETUP_KEY = "math-arcade:board-setup:v1";
const CRUSH_SETUP_KEY = "math-arcade:crush-setup:v1";
const CRUSH_SETUP_GROUPS = [
  {
    key: "difficulty",
    label: "난이도",
    defaultValue: "normal",
    options: Object.entries(CRUSH_DIFFICULTIES).map(
      ([value, { label, description }]) => ({ value, label, description }),
    ),
  },
];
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
 * 수학 학습실 — 탐험 홈 카드 → 목록 → 놀이 → 한 판 끝(§8.27).
 * 게임 결과는 그 판의 기록으로만 남는다 — 장기 복습 일정 · 별 · 하루 칸을 건드리지 않는다.
 * «내 최고»는 그 브라우저에, 한 판의 기록은 `studentId` 가 있을 때 학생 계정에 남는다(시연 화면에는 학생이 없다).
 */
export function ArcadeApp({
  pool,
  calcPool = NO_CALC,
  drillPool = NO_DRILL,
  boardCards,
  boardLead = 0,
  theme,
  guide,
  today,
  seed,
  start = "lobby",
  startRainMode = "choice",
  startRainDifficulty = "normal",
  startBoardDifficulty = "normal",
  startCrushDifficulty = "normal",
  studentId,
  weakKinds = NO_WEAK,
  homework,
  onHome,
  lobbyAction,
}: {
  /** 로그인한 학생 — 있으면 한 판이 끝날 때마다 계정에 남긴다. */
  studentId?: string;
  /** 계정의 기록에서 센 이 단원의 다시 볼 유형 — `studentId` 와 같이 온다(시연은 브라우저의 것을 쓴다). */
  weakKinds?: WeakKinds;
  /**
   * 과제 모드(`/learn/arcade?homework=&date=`) — 그날 몫. 목록에는 과제 게임만 진행과 함께 보이고,
   * 한 판을 마치면 과제 칸을 실어 보낸다(`sendArcadeRound` 의 `homework`). 학생(`studentId`)이 있을 때만 쓴다.
   */
  homework?: MathStudyDay;
  /** «학습 홈» — 없으면 시연의 홈 카드로 간다. */
  onHome?: () => void;
  /** 목록 머리의 단추 — 학생 화면의 «단원 바꾸기». */
  lobbyAction?: ReactNode;
  pool: ArcadePool;
  /** 고른 대단원의 연산대장 재료(`calcStandard.ts` — 서버가 뽑는다). 비면 계산 블록 깨기는 학년 식으로 논다. */
  calcPool?: readonly CrushItem[];
  /** 대단원의 연산대장 유형 전부에서 뽑은 문항(`drillStandard.ts`). 비면 «유형 계산»을 닫는다. */
  drillPool?: readonly DrillItem[];
  boardCards: ArcadeBoardCard[];
  /** `boardCards` 앞에서부터 이 대단원의 카드 수. 0 이면 학년 카드다. */
  boardLead?: number;
  theme: JourneyTheme;
  guide: GuideId | null;
  /** 시연의 «오늘 학습» 상태(`/dev/math-arcade`) — 학생 화면은 주지 않는다: 학습실은 늘 열려 있다(원장님 2026-12-23). */
  today?: ArcadeToday;
  seed: number;
  /** 처음 보일 자리 — 시연 · 화면 찍기가 바로 그 게임을 연다 */
  start?: "home" | "lobby" | ArcadeGameId;
  startRainMode?: RainMode;
  startRainDifficulty?: RainDifficulty;
  startBoardDifficulty?: BoardDifficulty;
  startCrushDifficulty?: CrushDifficulty;
}) {
  const grade = pool.grade;
  // 기록은 같은 재료끼리만 견준다 — 단원 재료로 논 판은 대단원, 아니면 예전대로 학년
  const crushScope = calcPool.length ? pool.chapterKey : grade;
  const crushCrumb = calcPool.length
    ? `${grade} · ${pool.chapterTitle}`
    : grade;
  const chapterCrumb = `${grade} · ${pool.chapterTitle}`;
  const boardScope = boardLead ? pool.chapterKey : grade;
  const boardCrumb = boardLead ? chapterCrumb : grade;
  // 산성비는 정수 답만 — 소수 · 분수는 60초 안에 고르거나 치기 어렵다
  const rainPool = useMemo(
    () => calcPool.filter((item) => Number.isInteger(item.answer)),
    [calcPool],
  );
  const rainScope = rainPool.length ? pool.chapterKey : grade;
  const rainCrumb = rainPool.length ? chapterCrumb : grade;
  const drills = useMemo(() => drillPool.map(drillEntry), [drillPool]);
  const examples = useMemo(
    () =>
      exampleItems(pool.chapterKey, pool.chapterTitle, pool.exampleConcepts),
    [pool.chapterKey, pool.chapterTitle, pool.exampleConcepts],
  );
  const { gesture, cue } = useArcadeRoundSounds();
  const open = today === undefined || arcadeOpen(today);
  const [weakNow, setWeakNow] = useState(weakKinds);
  // 과제 모드 — 이 화면에서 마친 판만큼 진행을 올린다(서버는 받은 판을 센다 · 학생 홈은 다시 읽어 맞춘다)
  const [played, setPlayed] = useState<readonly ArcadeGameId[]>([]);
  const task = useMemo<ArcadeLobbyHomework | undefined>(() => {
    if (!homework) return undefined;
    const games = homework.games.map((g) => ({
      ...g,
      done: Math.min(
        g.need,
        g.done + played.filter((game) => game === g.game).length,
      ),
    }));
    return {
      day: homework.day,
      days: homework.days,
      games,
      complete: games.every((g) => g.done >= g.need),
    };
  }, [homework, played]);
  const assignment = useMemo(
    () =>
      homework ? { id: homework.homeworkId, date: homework.date } : undefined,
    [homework],
  );
  /** 계정에 남긴다 — 과제 모드면 과제 칸을 싣고 범위는 그날 단원(서버가 단원으로 맞춰 본다) */
  const sendRound = useCallback(
    (record: Parameters<typeof sendArcadeRound>[1]) => {
      if (!studentId) return;
      if (assignment) {
        setPlayed((all) => [...all, record.game]);
        void sendArcadeRound(
          studentId,
          { ...record, scope: pool.chapterKey },
          undefined,
          assignment,
        );
      } else void sendArcadeRound(studentId, record);
    },
    [studentId, assignment, pool.chapterKey],
  );
  const conditionOf = useCallback(
    (
      game: ArcadeSummary["game"],
      rainMode: RainMode = "choice",
      difficulty: RainDifficulty = "normal",
    ) =>
      game === "rain"
        ? rainRecordCondition(rainScope, rainMode, difficulty)
        : game === "nextLine"
          ? "중1"
          : pool.chapterKey,
    [rainScope, pool.chapterKey],
  );
  const crumbOf = (round: Round) =>
    round.game === "rain"
      ? `${rainCrumb} · ${RAIN_MODE_LABELS[round.mode]} · ${RAIN_DIFFICULTY_LABELS[round.difficulty]}`
      : round.game === "crush"
        ? `${crushCrumb} · ${CRUSH_DIFFICULTIES[round.difficulty].label}`
        : round.game === "nextLine"
          ? ELEMENTARY.test(grade)
            ? "중1 시연 · 일차방정식"
            : "중1 · 일차방정식"
          : round.game === "board"
            ? `${boardCrumb} · ${BOARD_DIFFICULTIES[round.difficulty].label}`
            : `${grade} · ${pool.chapterTitle}`;

  const roundOf = useCallback(
    (
      game: Exclude<ArcadeSummary["game"], "board">,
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
      if (game === "drill" || game === "example") {
        const weak = studentId
          ? weakNow
          : readWeakKinds(browserArcadeStore(), pool.chapterKey);
        return {
          game,
          items:
            game === "drill"
              ? pickDrillRound(drills, weak, roundSeed)
              : pickExampleRound(examples, weak, roundSeed),
          retryOnly: false,
        };
      }
      return game === "rain" ? { game, mode, difficulty } : { game };
    },
    [pool, drills, examples, studentId, weakNow],
  );

  const boardSetupGroups = useMemo(
    () => [
      {
        key: "difficulty",
        label: "난이도",
        defaultValue: "normal",
        options: Object.entries(BOARD_DIFFICULTIES).map(
          ([value, { label }]) => {
            const size = boardSize(boardCards.length, boardDifficulty(value));
            return {
              value,
              label,
              description: size
                ? `${size}×${size} 빙고판`
                : "카드가 아직 부족해요.",
            };
          },
        ),
      },
    ],
    [boardCards.length],
  );

  const [counter, setCounter] = useState(1);
  const [selectedRain, setSelectedRain] = useState<RoundSetupSelection>();
  const [selectedBoard, setSelectedBoard] = useState<RoundSetupSelection>();
  const [selectedCrush, setSelectedCrush] = useState<RoundSetupSelection>();
  const closed: ArcadeGameId[] = [
    ...(drills.length ? [] : ["drill" as const]),
    ...(examples.length ? [] : ["example" as const]),
  ];
  const [view, setView] = useState<View>(() =>
    start === "home" || start === "lobby"
      ? { kind: start }
      : closed.includes(start)
        ? { kind: "lobby" }
        : {
            kind: "ready",
            round:
              start === "crush"
                ? { game: "crush", difficulty: startCrushDifficulty }
                : start === "board"
                  ? { game: "board", difficulty: startBoardDifficulty }
                  : roundOf(start, seed, startRainMode, startRainDifficulty),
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
    const out: Partial<Record<ArcadeGameId, string>> = {};
    if (!hydrated || view.kind !== "lobby") return out;
    const store = browserArcadeStore(studentId);
    for (const game of ARCADE_GAME_IDS) {
      if (game === "crush" || game === "board") continue;
      const record = readArcadeRecord(store, game, conditionOf(game));
      if (record)
        out[game] =
          `${game === "rain" ? "보통 · 번호 고르기 최고" : "내 최고"} ${scoreText(game, record.best)}`;
    }
    const selection = restoreRoundSetupSelection(
      CRUSH_SETUP_KEY,
      CRUSH_SETUP_GROUPS,
      selectedCrush,
    );
    const difficulty = crushDifficulty(selection.difficulty);
    const crush = readCrushRecord(
      store,
      crushRecordCondition(crushScope, difficulty),
    );
    if (crush)
      out.crush = `${CRUSH_DIFFICULTIES[difficulty].label} · 내 최고 ${crushScoreText(crush.best.score)}`;
    const boardSelection = restoreRoundSetupSelection(
      BOARD_SETUP_KEY,
      boardSetupGroups,
      selectedBoard,
    );
    const boardLevel = boardDifficulty(boardSelection.difficulty);
    const board = readArcadeRecord(
      store,
      "board",
      boardRecordCondition(boardScope, boardLevel),
    );
    if (board)
      out.board = `${BOARD_DIFFICULTIES[boardLevel].label} · 내 최고 ${scoreText("board", board.best)}`;
    return out;
  }, [
    hydrated,
    view,
    conditionOf,
    boardScope,
    crushScope,
    selectedCrush,
    boardSetupGroups,
    selectedBoard,
    studentId,
  ]);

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
    if (game === "rain" || game === "crush" || game === "board") {
      setView({ kind: "setup", game });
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
        browserArcadeStore(studentId),
        round.game === "board"
          ? boardRecordCondition(boardScope, round.difficulty)
          : conditionOf(
              summary.game,
              round.game === "rain" ? round.mode : undefined,
              round.game === "rain" ? round.difficulty : undefined,
            ),
        summary,
      );
      if (!studentId)
        saveWeakKinds(browserArcadeStore(), pool.chapterKey, summary.results);
      // 계정에는 «틀린 것만 다시»가 안 남는다 — 이 화면의 셈도 같은 규칙으로 간다
      else if (!summary.retryOnly)
        setWeakNow((weak) => updateWeakKinds(weak, summary.results ?? []));
      const record =
        studentId &&
        arcadeRoundRecord(
          crypto.randomUUID(),
          round.game === "board"
            ? boardScope
            : round.game === "rain"
              ? rainScope
              : conditionOf(summary.game),
          "difficulty" in round ? round.difficulty : null,
          summary,
        );
      if (record) sendRound(record);
      setView({ kind: "end", round, summary, save, key });
    },
    [conditionOf, boardScope, rainScope, pool.chapterKey, studentId, sendRound],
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
          today={today ?? "done"}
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
        homework={task}
        crumb={`${grade} · ${pool.chapterTitle}`}
        showDemoTag={ELEMENTARY.test(grade)}
        best={best}
        closed={closed}
        sources={
          ELEMENTARY.test(grade)
            ? {}
            : {
                board: boardLead
                  ? `이 단원 카드 ${boardLead}장부터`
                  : `${grade} 카드`,
                rain: rainPool.length ? "이 단원의 식" : `${grade} 전체의 식`,
                nextLine: "중1 일차방정식",
                ...(drills.some((item) => item.kind.startsWith("bank:"))
                  ? { drill: "연산 유형 + 문제은행" }
                  : {}),
                crush: calcPool.length ? "이 단원의 식" : `${grade} 전체의 식`,
              }
        }
        onBack={onHome ?? (() => setView({ kind: "home" }))}
        onStart={startGame}
        action={lobbyAction}
      />
    );

  if (view.kind === "setup" && view.game === "rain")
    return (
      <div
        className={s.stage}
        data-game="rain"
        data-theme={theme.id}
        data-student-practice="true"
      >
        <RoundSetup
          title="연산 산성비"
          crumb={rainCrumb}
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
              browserArcadeStore(studentId),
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

  if (view.kind === "setup" && view.game === "board")
    return (
      <div
        className={s.stage}
        data-game="board"
        data-theme={theme.id}
        data-student-practice="true"
      >
        <RoundSetup
          title={ARCADE_GAMES.board.name}
          crumb={boardCrumb}
          groups={boardSetupGroups}
          storageKey={BOARD_SETUP_KEY}
          repeat={view.repeat ?? selectedBoard}
          status={(selection) => {
            const condition = boardRecordCondition(
              boardScope,
              boardDifficulty(selection.difficulty),
            );
            const record = readArcadeRecord(
              browserArcadeStore(studentId),
              "board",
              condition,
            );
            return record ? `내 최고 ${scoreText("board", record.best)}` : "";
          }}
          onBack={toLobby}
          onStart={(selection) => {
            setSelectedBoard(selection);
            play({
              game: "board",
              difficulty: boardDifficulty(selection.difficulty),
            });
          }}
        />
      </div>
    );

  if (view.kind === "setup")
    return (
      <div
        className={s.stage}
        data-game="crush"
        data-theme={theme.id}
        data-student-practice="true"
      >
        <RoundSetup
          title={ARCADE_GAMES.crush.name}
          description={`답을 맞히면 블록이 켜져요. ${crushRuleText} 색이 섞인 블록은 가진 색 어느 쪽과도 이어져요. 켜진 블록은 20초 동안 더 이어지지 않으면 사라지고, 틀리면 블록이 하나 내려와요. 한 번에 많이 터뜨리거나 연달아 터뜨리면 점수가 커요.`}
          crumb={crushCrumb}
          groups={CRUSH_SETUP_GROUPS}
          storageKey={CRUSH_SETUP_KEY}
          repeat={view.repeat ?? selectedCrush}
          status={(selection) => {
            const condition = crushRecordCondition(
              crushScope,
              crushDifficulty(selection.difficulty),
            );
            const record = readCrushRecord(
              browserArcadeStore(studentId),
              condition,
            );
            return record ? `내 최고 ${crushScoreText(record.best.score)}` : "";
          }}
          onBack={toLobby}
          onStart={(selection) => {
            setSelectedCrush(selection);
            play({
              game: "crush",
              difficulty: crushDifficulty(selection.difficulty),
            });
          }}
        />
      </div>
    );

  if (view.kind === "crushEnd") {
    const { round, summary, save, key } = view;
    return (
      <CrushArcadeEnd
        key={key}
        summary={summary}
        save={save}
        theme={theme}
        guide={guide}
        crumb={crumbOf(round)}
        onLobby={toLobby}
        onAgain={open ? () => play(round) : null}
        onConfigure={
          open
            ? () =>
                setView({
                  kind: "setup",
                  game: "crush",
                  repeat: { difficulty: round.difficulty },
                })
            : undefined
        }
      />
    );
  }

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
          : (round.game === "drill" || round.game === "example") &&
              wrongIds.size > 0
            ? () =>
                play({
                  game: round.game,
                  // 판 도중에 바뀐 문항도 있으므로 처음 목록이 아니라 재료에서 찾는다
                  items: (round.game === "drill" ? drills : examples).filter(
                    (i) => wrongIds.has(i.id),
                  ),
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
          open && round.game === "board"
            ? () =>
                setView({
                  kind: "setup",
                  game: "board",
                  repeat: { difficulty: round.difficulty },
                })
            : open && round.game === "rain"
              ? () =>
                  setView({
                    kind: "setup",
                    game: "rain",
                    repeat: { mode: round.mode, difficulty: round.difficulty },
                  })
              : undefined
        }
        onAgain={
          open
            ? () =>
                round.game === "rain" || round.game === "board"
                  ? play(round)
                  : startGame(round.game)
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
    case "drill":
    case "example":
      playScreen = (
        <EntryGame
          key={view.key}
          game={round.game}
          crumb={crumb}
          items={round.items}
          spare={round.game === "drill" ? drills : undefined}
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
          cards={boardCards}
          lead={boardLead}
          difficulty={round.difficulty}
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
          pool={rainPool}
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
    case "crush":
      playScreen = (
        <CrushGame
          key={view.key}
          grade={grade}
          seed={view.seed}
          difficulty={round.difficulty}
          pool={calcPool}
          crumb={crushCrumb}
          onExit={toLobby}
          onDone={(summary) => {
            const condition = crushRecordCondition(
              crushScope,
              round.difficulty,
            );
            const save = saveCrushRound(
              browserArcadeStore(studentId),
              condition,
              summary,
            );
            if (studentId)
              sendRound(
                crushRoundRecord(
                  crypto.randomUUID(),
                  crushScope,
                  round.difficulty,
                  summary,
                ),
              );
            setView({ kind: "crushEnd", round, summary, save, key: view.key });
          }}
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
