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

export function CrushGame({
  grade,
  seed,
  difficulty = "normal",
  onExit,
  onDone,
}: {
  grade: string;
  seed: number;
  difficulty?: CrushDifficulty;
  onExit?: () => void;
  onDone: (summary: CrushSummary) => void;
}) {
  const id = useId();
  const { reduceMotion } = useLearningMotion();
  const { gesture, cue, streakAccent } = useArcadeRoundSounds();
  const [scene, commit] = useArcadeState<Scene>(() => ({
    state: crushStart(grade, seed, difficulty),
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
      reduceMotion ? 0 : BURST_STAGE_MS,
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
  const burstingIds = new Set<number>();
  const bursting = (stage?.groups.flat() ?? []).filter(
    ({ block }) => !burstingIds.has(block.id) && burstingIds.add(block.id),
  );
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
  const chain =
    stageIndex !== null && stageIndex > 0 && stage ? stageIndex + 1 : null;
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
          crumb={grade}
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
        <div className={s.field}>
          <ul
            className={s.board}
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
                    <span className={`${s.equation} ${s.solved}`}>
                      {cell.block.item.answer}
                    </span>
                  ) : (
                    <span className={s.equation}>{cell.block.item.text}</span>
                  )}
                  <span className={s.srOnly}>
                    {`, ${colorName(cell.block)}, ${cell.block.lit ? `켜짐, ${cell.block.item.text} 답 ${cell.block.item.answer}` : "안 켜짐"}, 위에서 ${CRUSH_ROWS - cell.row}줄 왼쪽에서 ${cell.column + 1}칸`}
                  </span>
                </li>
              );
            })}
          </ul>
          {stage && (
            <div key={stageIndex} className={s.effects} aria-hidden="true">
              {bursting.map((cell) => (
                <span
                  key={cell.block.id}
                  className={s.burst}
                  style={cellStyle(cell)}
                />
              ))}
            </div>
          )}
          {chain && (
            <p className={s.chain} aria-hidden="true">
              연쇄 {chain}
            </p>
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
            inputMode={grade.startsWith("중") ? "text" : "numeric"}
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
