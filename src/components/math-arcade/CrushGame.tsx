"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { useLearningMotion } from "@/components/math-srs/LearningMotion";
import {
  CRUSH_COLUMNS,
  CRUSH_DIFFICULTIES,
  CRUSH_DURATION_MS,
  CRUSH_ROWS,
  crushColorsOf,
  crushFadeAtMs,
  crushStart,
  crushSubmit,
  crushSummary,
  crushTick,
  type CrushBlock,
  type CrushBurstStage,
  type CrushColor,
  type CrushDifficulty,
  type CrushPosition,
  type CrushResult,
  type CrushState,
  type CrushSummary,
} from "@/lib/math-arcade/crush";
import type { CrushItem } from "@/lib/math-arcade/crushItems";
import {
  ArcadeSoundToggle,
  ArcadeSubHeader,
  CrushMeters,
  crushEndText,
  crushRuleText,
} from "./ArcadeParts";
import { useArcadeRoundSounds, useArcadeState } from "./useArcadeRound";
import arcade from "./arcade.module.css";
import s from "./crush.module.css";

const COLOR_NAME: Record<CrushColor, string> = {
  red: "빨강",
  yellow: "노랑",
  green: "초록",
  blue: "파랑",
  purple: "보라",
  teal: "청록",
};

/** 화면 읽기 프로그램에 읽히는 색 — 섞인 블록은 «빨강 · 파랑 섞임». */
function colorName(block: CrushBlock): string {
  const colors = crushColorsOf(block);
  const names = colors.map((color) => COLOR_NAME[color]).join(" · ");
  return colors.length > 1 ? `${names} 섞임` : names;
}
const TICK_MS = 100;
const BURST_STAGE_MS = 420;
/** 섞인 블록에 묶음 색이 차오르는 시간(`crush.module.css` 의 `fill-up`). 그 단계는 이만큼 길다. */
const FILL_MS = 260;
const stageFills = (stage?: CrushBurstStage) =>
  !!stage?.groups.some((group) =>
    group.some(({ block }) => crushColorsOf(block).length > 1),
  );
const FINISH_HOLD_MS = 650;
/** 사라지기 전 이만큼 동안 흐려진다(`crush.module.css` 의 `--fade`). 그 전에는 또렷하다. */
const FADE_SPAN_MS = 6_000;
/** 덤 점수는 붙은 것만 «연쇄 +80 · 한번에 +30 · 콤보 +20» 처럼 잇는다. */
function bonusText(stages: readonly CrushBurstStage[]): string {
  const sum = (key: "chainBonus" | "manyBonus") =>
    stages.reduce((total, stage) => total + stage[key], 0);
  return [
    ["연쇄", sum("chainBonus")],
    ["한번에", sum("manyBonus")],
  ]
    .filter(([, points]) => Number(points) > 0)
    .map(([label, points]) => ` · ${label} +${points}`)
    .join("");
}
const comboText = (state: CrushState, points: number) =>
  points > 0 ? ` · 콤보 ${state.combo} +${points}` : "";
const remainingSeconds = (state: CrushState) =>
  Math.ceil((CRUSH_DURATION_MS - state.elapsedMs) / 1000);

/** 0 = 또렷함 · 1 = 사라지기 직전. 켜지지 않은 블록은 없음. */
function fadeOf(block: CrushBlock, elapsedMs: number): number | undefined {
  if (!block.lit) return undefined;
  const left = crushFadeAtMs(block) - elapsedMs;
  return Math.min(1, Math.max(0, (FADE_SPAN_MS - left) / FADE_SPAN_MS));
}

type Feedback = {
  id: number;
  text: string;
  kind: "miss" | "lit" | "burst";
  stages: CrushBurstStage[];
  combo?: { level: number; points: number };
};
type Scene = {
  state: CrushState;
  feedback: Feedback | null;
  stageIndex: number | null;
};
type Action = { atMs: number; answer?: string };

function feedbackFor(
  result: Exclude<CrushResult, { kind: "ignored" }>,
  id: number,
  previous: CrushState,
): Feedback {
  const combo =
    result.kind !== "miss" && result.comboBonus > 0
      ? { level: result.state.combo, points: result.comboBonus }
      : undefined;
  switch (result.kind) {
    case "miss":
      return {
        id,
        kind: "miss",
        text: "맞는 블록이 없어요 · 블록 하나가 내려왔어요",
        stages: [],
      };
    case "lit":
      return {
        id,
        kind: "lit",
        text: `${result.block.item.text} 블록이 켜졌어요${comboText(result.state, result.comboBonus)}`,
        stages: [],
        combo,
      };
    case "burst":
      return {
        id,
        kind: "burst",
        text:
          `블록 ${result.state.clearedBlocks - previous.clearedBlocks}개가 터졌어요 +${result.state.score - previous.score}` +
          bonusText(result.stages) +
          comboText(result.state, result.comboBonus) +
          (result.refilled.length ? " · 새 줄이 내려왔어요" : ""),
        stages: result.stages,
        combo,
      };
  }
}

function updateScene(
  scene: Scene,
  { atMs, answer }: Action,
  animateBursts: boolean,
): Scene {
  if (scene.stageIndex !== null) return scene;
  const tick = crushTick(scene.state, atMs);
  const { state } = tick;
  const nextId = (scene.feedback?.id ?? 0) + 1;
  const withLevel = (
    feedback: Feedback,
    after: CrushState,
    before: CrushState,
  ) => {
    if (after.level > before.level) feedback.text += ` · 레벨 ${after.level}`;
    return feedback;
  };
  if (answer !== undefined) {
    const result = crushSubmit(state, answer);
    if (result.kind !== "ignored") {
      return {
        state: result.state,
        feedback: withLevel(
          feedbackFor(result, nextId, state),
          result.state,
          state,
        ),
        stageIndex: result.kind === "burst" && animateBursts ? 0 : null,
      };
    }
  }
  if (tick.stages.length) {
    // 켜진 블록이 사라진 자리로 내려온 블록이 묶음을 이뤘다 — 답으로 터뜨린 것과 똑같이 보인다.
    return {
      state,
      feedback: withLevel(
        feedbackFor(
          {
            kind: "burst",
            comboBonus: 0,
            state,
            stages: tick.stages,
            refilled: tick.refilled,
          },
          nextId,
          scene.state,
        ),
        state,
        scene.state,
      ),
      stageIndex: animateBursts ? 0 : null,
    };
  }
  if (
    state.columns === scene.state.columns &&
    state.reason === scene.state.reason &&
    remainingSeconds(state) === remainingSeconds(scene.state)
  )
    return scene;
  return { ...scene, state };
}

function cellStyle(
  { column, row }: Pick<CrushPosition, "column" | "row">,
  fade?: number,
): CSSProperties {
  return {
    "--column": column,
    "--row": row,
    ...(fade ? { "--fade": fade.toFixed(3) } : {}),
  } as CSSProperties;
}

/** 블록 폭에 맞춰 글자를 줄이는 데 쓰는 글자 수(`crush.module.css` 의 `--glyphs`). */
const glyphsOf = (text: string) =>
  ({ "--glyphs": Array.from(text).length }) as CSSProperties;

function clearedCells(stage?: CrushBurstStage) {
  return [
    ...new Map(
      stage?.groups.flat().map((cell) => [cell.block.id, cell]),
    ).values(),
  ];
}

function clearBounds(cells: readonly CrushPosition[]) {
  return {
    left: Math.min(...cells.map(({ column }) => column)),
    right: Math.max(...cells.map(({ column }) => column)) + 1,
    top: CRUSH_ROWS - 1 - Math.max(...cells.map(({ row }) => row)),
    bottom: CRUSH_ROWS - Math.min(...cells.map(({ row }) => row)),
  };
}

type BonusKind = "combo" | "many" | "chain";
const BONUS_LEVELS = {
  combo: [2, 3, 5, 10],
  many: [4, 5, 6, 7],
  chain: [2, 3, 4],
};
// 글자를 읽을 만큼은 머문다. 한번에 · 연쇄는 그 터짐 단계(420ms)가 끝나면 함께 걷힌다.
const BONUS_DURATION = {
  combo: [700, 760, 840, 920],
  many: [400, 410, 420, 420],
  chain: [400, 410, 420],
};
const bonusTier = (kind: BonusKind, level: number) =>
  BONUS_LEVELS[kind].findLastIndex((threshold) => level >= threshold) + 1;

/** Put the wave caption above the clear, or in the upper-left rail when the stack reaches it. */
function placeManyBonus(
  element: HTMLSpanElement,
  bounds: ReturnType<typeof clearBounds>,
) {
  const field = element.parentElement;
  const board = field?.querySelector("[data-arcade-rect='board']");
  if (!field || !board) return;
  const rail = Number.parseFloat(
    getComputedStyle(field).getPropertyValue("--fx-rail"),
  );
  const wave = element.getBoundingClientRect();
  const frame = field.getBoundingClientRect();
  const grid = board.getBoundingClientRect();
  const x = frame.left + field.clientLeft;
  const y = frame.top + field.clientTop;
  const cellWidth = grid.width / CRUSH_COLUMNS;
  const cellHeight = grid.height / CRUSH_ROWS;
  const hitX = grid.left - x + ((bounds.left + bounds.right) / 2) * cellWidth;
  const hitTop = grid.top - y + bounds.top * cellHeight;
  const tiles = [...board.children]
    .map((tile) => tile.getBoundingClientRect())
    .filter((tile) => tile.bottom > y + rail);
  let best: { left: number; top: number; distance: number } | undefined;
  for (const offset of [0, -1, 1, -2, 2]) {
    const left = Math.max(
      5,
      Math.min(
        hitX + offset * cellWidth - wave.width / 2,
        field.clientWidth - wave.width - 5,
      ),
    );
    const top =
      Math.min(
        hitTop,
        ...tiles
          .filter(
            (tile) =>
              tile.left - x < left + wave.width + 4 &&
              tile.right - x > left - 4,
          )
          .map((tile) => Math.max(tile.top - y, rail)),
      ) -
      wave.height -
      6;
    if (top < rail) continue;
    const distance = hitTop - top + Math.abs(left + wave.width / 2 - hitX);
    if (!best || distance < best.distance) best = { left, top, distance };
  }
  element.style.setProperty("--fx-many-x", `${best?.left ?? 4}px`);
  element.style.setProperty("--fx-many-y", `${best?.top ?? 3}px`);
}

function BonusPlate({
  kind,
  level,
  points,
  reduceMotion,
  bounds,
}: {
  kind: BonusKind;
  level: number;
  points: number;
  reduceMotion: boolean;
  bounds?: ReturnType<typeof clearBounds>;
}) {
  const plate = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(true);
  const tier = bonusTier(kind, level);
  const duration = reduceMotion
    ? kind === "combo"
      ? 320
      : 510
    : BONUS_DURATION[kind][tier - 1]!;
  const label =
    kind === "many"
      ? `한번에 ${level}개`
      : `${kind === "combo" ? "콤보" : "연쇄"} ${level}`;

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), duration);
    return () => window.clearTimeout(timer);
  }, [duration]);

  const left = bounds?.left;
  const right = bounds?.right;
  const top = bounds?.top;
  const bottom = bounds?.bottom;
  useLayoutEffect(() => {
    const element = plate.current;
    const field = element?.parentElement;
    if (
      !element ||
      !field ||
      left === undefined ||
      right === undefined ||
      top === undefined ||
      bottom === undefined
    )
      return;
    const place = () => placeManyBonus(element, { left, right, top, bottom });
    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(field);
    observer.observe(element);
    return () => observer.disconnect();
  }, [left, right, top, bottom, visible]);

  if (!visible) return null;
  return (
    <span
      ref={plate}
      className={s.bonus}
      data-crush-bonus={kind}
      data-level={level}
      data-tier={tier}
      aria-hidden="true"
      style={{ "--fx-duration": `${duration}ms` } as CSSProperties}
    >
      <span className={s.bonusWords} data-crush-bonus-words="">
        <strong>{label}</strong> <small>+{points}</small>
      </span>
    </span>
  );
}

function ManyWave({ cells }: { cells: readonly CrushPosition[] }) {
  const bounds = clearBounds(cells);
  const col = 100 / CRUSH_COLUMNS;
  const row = 100 / CRUSH_ROWS;
  return cells.map(({ block, column, row: fromBottom }) => (
    <span
      key={block.id}
      className={s.waveClip}
      data-tier={bonusTier("many", cells.length)}
      style={{
        clipPath: `inset(${(CRUSH_ROWS - 1 - fromBottom) * row}% ${(CRUSH_COLUMNS - 1 - column) * col}% ${fromBottom * row}% ${column * col}%)`,
      }}
    >
      <span
        className={s.wave}
        style={{
          left: `${bounds.left * col}%`,
          top: `${bounds.top * row}%`,
          width: `${(bounds.right - bounds.left) * col}%`,
          height: `${(bounds.bottom - bounds.top) * row}%`,
        }}
      />
    </span>
  ));
}

export function CrushGame({
  grade,
  seed,
  difficulty = "normal",
  pool,
  crumb = grade,
  onExit,
  onDone,
}: {
  grade: string;
  seed: number;
  difficulty?: CrushDifficulty;
  /** 고른 대단원의 연산대장 재료 — 없으면 학년 식으로 논다. */
  pool?: readonly CrushItem[];
  crumb?: string;
  onExit?: () => void;
  onDone: (summary: CrushSummary) => void;
}) {
  const id = useId();
  const { reduceMotion } = useLearningMotion();
  const { gesture, cue, streakAccent } = useArcadeRoundSounds();
  const [scene, commit] = useArcadeState<Scene>(() => ({
    state: crushStart(grade, seed, difficulty, pool),
    feedback: null,
    stageIndex: null,
  }));
  const [answer, setAnswer] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const cabinet = useRef<HTMLElement>(null);
  const startedAt = useRef<number | null>(null);
  const finishTimer = useRef<number | undefined>(undefined);
  const { state, feedback, stageIndex } = scene;
  const { reason, level } = state;
  const stage =
    !reduceMotion && stageIndex !== null
      ? feedback?.stages[stageIndex]
      : undefined;
  const seconds = remainingSeconds(state);
  const startingBlocks =
    CRUSH_COLUMNS * CRUSH_DIFFICULTIES[difficulty].startRows;

  const advance = useCallback(
    (action: Action) => {
      const transition = commit((current) =>
        updateScene(current, action, !reduceMotion),
      );
      if (!transition) return;
      const { previous, next } = transition;
      if (next.feedback && previous.feedback !== next.feedback) {
        const { kind, id } = next.feedback;
        const event = `input:${id}`;
        if (next.stageIndex === 0) streakAccent(event, 0);
        else
          cue(
            kind === "miss"
              ? "soft"
              : kind === "lit"
                ? "correct"
                : "arcade-flip",
            event,
          );
      }
      const summary = crushSummary(next.state);
      if (summary && !previous.state.reason) {
        cue("complete", "end");
        if (reduceMotion) onDone(summary);
        else
          finishTimer.current = window.setTimeout(
            () => onDone(summary),
            FINISH_HOLD_MS,
          );
      }
    },
    [commit, cue, onDone, reduceMotion, streakAccent],
  );

  useEffect(() => {
    if (stageIndex === null || !feedback) return;
    const nextIndex = stageIndex + 1;
    const timer = window.setTimeout(
      () => {
        const hasNext = !reduceMotion && nextIndex < feedback.stages.length;
        commit((current) => ({
          ...current,
          stageIndex: hasNext ? nextIndex : null,
        }));
        if (hasNext)
          streakAccent(
            `input:${feedback.id}:chain:${nextIndex + 1}`,
            nextIndex,
          );
      },
      reduceMotion
        ? 0
        : BURST_STAGE_MS +
            (stageFills(feedback.stages[stageIndex]) ? FILL_MS : 0),
    );
    return () => window.clearTimeout(timer);
  }, [commit, feedback, reduceMotion, stageIndex, streakAccent]);

  useLayoutEffect(() => {
    const element = cabinet.current;
    if (!element) return;
    const viewport = window.visualViewport;
    const fit = () => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      element.style.setProperty(
        "--crush-chrome-height",
        `${Math.ceil(top + 8)}px`,
      );
      // Some phone browsers only resize the visual viewport for their keyboard.
      if (viewport && viewport.height < window.innerHeight - 1) {
        element.style.setProperty(
          "--crush-viewport-height",
          `${Math.floor(viewport.height)}px`,
        );
      } else {
        element.style.removeProperty("--crush-viewport-height");
      }
    };
    fit();
    window.addEventListener("resize", fit);
    viewport?.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      viewport?.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    startedAt.current ??= performance.now();
    input.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(finishTimer.current);
  }, []);

  useEffect(() => {
    if (reason) return;
    const timer = window.setInterval(() => {
      if (startedAt.current !== null)
        advance({ atMs: performance.now() - startedAt.current });
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [advance, reason]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason || stageIndex !== null || startedAt.current === null) return;
    gesture();
    advance({ atMs: performance.now() - startedAt.current, answer });
    setAnswer("");
    input.current?.focus({ preventScroll: true });
  }

  const blocks = (stage?.columns ?? state.columns).flatMap((pile, column) =>
    pile.map((block, row) => ({ block, column, row })),
  );
  blocks.sort((a, b) => b.row - a.row || a.column - b.column);
  // 섞인 블록은 두 묶음에 함께 들 수 있다 — 터지는 블록은 한 번씩만.
  const bursting = clearedCells(stage);
  const burstingIds = new Set(bursting.map(({ block }) => block.id));
  // 섞인 블록이 터질 때는 함께 터지는 묶음의 색이 아래에서 차오른다(원장님 12-15).
  const fillColorOf = new Map<number, string>();
  for (const group of stage?.groups ?? []) {
    const shared = group
      .map(({ block }) => crushColorsOf(block))
      .reduce((left, right) => left.filter((color) => right.includes(color)));
    for (const { block } of group)
      if (crushColorsOf(block).length > 1 && !fillColorOf.has(block.id))
        fillColorOf.set(block.id, shared[0]);
  }
  const filling = fillColorOf.size > 0;
  // In reduced motion the board settles at once, so use the largest clear and last chain from this answer.
  const stages = feedback?.stages ?? [];
  const manyStage = reduceMotion
    ? stages.reduce<CrushBurstStage | undefined>(
        (largest, candidate) =>
          candidate.manyBonus > (largest?.manyBonus ?? 0) ? candidate : largest,
        undefined,
      )
    : stage;
  const manyCells = reduceMotion ? clearedCells(manyStage) : bursting;
  const chainStage = reduceMotion ? stages.at(-1) : stage;
  const chainLevel = reduceMotion ? stages.length : (stageIndex ?? -1) + 1;
  // Award the visible combo once. If this answer produces a stage with both other bonuses, show all three together.
  const sharedBonusStage = stages.findIndex(
    ({ chainBonus, manyBonus }) => chainBonus > 0 && manyBonus > 0,
  );
  const combo =
    reduceMotion ||
    !stages.length ||
    stageIndex === Math.max(0, sharedBonusStage)
      ? feedback?.combo
      : undefined;
  const message = reason
    ? crushEndText(reason)
    : stage
      ? `블록 ${bursting.length}개가 터졌어요 +${stage.score}${bonusText([stage])}`
      : (feedback?.text ?? crushRuleText);
  // 틀리면 틀을 흔든다. 연달아 틀려도 다시 흔들리도록 이름을 번갈아 준다(같은 이름이면 애니메이션이 다시 안 돈다).
  const shake =
    !reduceMotion && feedback?.kind === "miss"
      ? feedback.id % 2
        ? "odd"
        : "even"
      : undefined;
  const score =
    stage && feedback && stageIndex !== null
      ? state.score -
        feedback.stages
          .slice(stageIndex + 1)
          .reduce((sum, next) => sum + next.score, 0)
      : state.score;

  return (
    <div className={`${arcade.screen} ${s.screen}`}>
      {onExit && (
        <ArcadeSubHeader
          back="그만하기"
          onBack={onExit}
          backDisabled={reason !== null}
          crumb={crumb}
          trailing={<ArcadeSoundToggle />}
        />
      )}
      <section
        ref={cabinet}
        className={s.cabinet}
        aria-labelledby={`${id}-title`}
        data-reduced-motion={reduceMotion || undefined}
        data-arcade-rect="frame"
        data-crush-ending={reason ?? undefined}
        data-shake={shake}
        style={
          { "--columns": CRUSH_COLUMNS, "--rows": CRUSH_ROWS } as CSSProperties
        }
      >
        <CrushMeters
          id={`${id}-title`}
          difficulty={difficulty}
          seconds={seconds}
          level={level}
          score={score}
          ended={reason !== null}
        />
        <div className={s.field} data-arcade-rect="field">
          <div className={s.playfield}>
            <ul
              className={s.board}
              data-filling={filling || undefined}
              role="list"
              aria-label="계산 블록 판"
              data-arcade-rect="board"
            >
              {blocks.map((cell) => {
                const fade = fadeOf(cell.block, state.elapsedMs);
                const colors = crushColorsOf(cell.block);
                return (
                  <li
                    key={cell.block.id}
                    className={s.tile}
                    data-color={cell.block.color}
                    data-mix={colors.length > 1 ? colors.length : undefined}
                    data-lit={cell.block.lit}
                    data-dropped={cell.block.id > startingBlocks || undefined}
                    data-bursting={burstingIds.has(cell.block.id) || undefined}
                    data-fading={fade ? true : undefined}
                    style={cellStyle(cell, fade)}
                  >
                    {colors.length > 1 &&
                      colors.map((color) => (
                        <span
                          key={color}
                          className={s.slice}
                          data-color={color}
                          aria-hidden="true"
                        />
                      ))}
                    {burstingIds.has(cell.block.id) &&
                      fillColorOf.has(cell.block.id) && (
                        <span
                          className={s.fill}
                          data-color={fillColorOf.get(cell.block.id)}
                          aria-hidden="true"
                        />
                      )}
                    {cell.block.lit ? (
                      <span
                        className={`${s.equation} ${s.solved}`}
                        style={glyphsOf(String(cell.block.item.answer))}
                      >
                        {cell.block.item.answer}
                      </span>
                    ) : (
                      <span
                        className={s.equation}
                        style={glyphsOf(cell.block.item.text)}
                      >
                        {cell.block.item.text}
                      </span>
                    )}
                    <span className={s.srOnly}>
                      {`, ${colorName(cell.block)}, ${cell.block.lit ? `켜짐, ${cell.block.item.text} 답 ${cell.block.item.answer}` : "안 켜짐"}, 위에서 ${CRUSH_ROWS - cell.row}줄 왼쪽에서 ${cell.column + 1}칸`}
                    </span>
                  </li>
                );
              })}
            </ul>
            {stage && (
              <div
                key={stageIndex}
                className={s.effects}
                data-filling={filling || undefined}
                aria-hidden="true"
              >
                {bursting.map((cell) => (
                  <span
                    key={cell.block.id}
                    className={s.burst}
                    style={cellStyle(cell)}
                  />
                ))}
                {stage.manyBonus > 0 && <ManyWave cells={bursting} />}
              </div>
            )}
          </div>
          {!reason && combo && (
            <BonusPlate
              key={`combo:${feedback?.id}`}
              kind="combo"
              {...combo}
              reduceMotion={reduceMotion}
            />
          )}
          {!reason && manyStage && manyStage.manyBonus > 0 && (
            <BonusPlate
              key={`many:${feedback?.id}:${stageIndex}`}
              kind="many"
              level={manyCells.length}
              points={manyStage.manyBonus}
              reduceMotion={reduceMotion}
              bounds={clearBounds(manyCells)}
            />
          )}
          {!reason && chainStage && chainStage.chainBonus > 0 && (
            <BonusPlate
              key={`chain:${feedback?.id}:${chainLevel}`}
              kind="chain"
              level={chainLevel}
              points={chainStage.chainBonus}
              reduceMotion={reduceMotion}
            />
          )}
        </div>
        <form className={s.console} onSubmit={submit}>
          <p
            className={s.message}
            role="status"
            data-kind={reason ? undefined : feedback?.kind}
            data-arcade-rect="feedback"
          >
            <span key={reason ?? feedback?.id ?? 0}>{message}</span>
          </p>
          <label htmlFor={`${id}-answer`} className={s.srOnly}>
            계산 답
          </label>
          <input
            ref={input}
            id={`${id}-answer`}
            className={s.input}
            data-arcade-rect="input"
            type="text"
            inputMode={
              grade.startsWith("중")
                ? "text"
                : pool?.length
                  ? "decimal"
                  : "numeric"
            }
            enterKeyHint="go"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            placeholder="답을 입력해요"
            disabled={reason !== null}
            readOnly={stageIndex !== null}
            value={answer}
            onChange={(event) => setAnswer(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && event.nativeEvent.isComposing)
                event.preventDefault();
            }}
          />
          <button
            type="submit"
            className={s.submit}
            disabled={reason !== null || stageIndex !== null}
            onMouseDown={(event) => event.preventDefault()}
          >
            입력 <kbd aria-hidden="true">⏎</kbd>
          </button>
        </form>
      </section>
    </div>
  );
}
