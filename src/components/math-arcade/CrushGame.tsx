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
  crushAdvance,
  crushStart,
  crushSubmit,
  crushSummary,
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
} from "./ArcadeParts";
import { useArcadeRoundSounds, useArcadeState } from "./useArcadeRound";
import arcade from "./arcade.module.css";
import s from "./crush.module.css";

const COLOR_NAME: Record<CrushColor, string> = {
  red: "빨강",
  yellow: "노랑",
  green: "초록",
  blue: "파랑",
};
const INSTRUCTION = "답을 입력해 같은 색으로 이어진 블록을 모두 켜요";
const TICK_MS = 100;
const FINISH_HOLD_MS = 650;
const remainingSeconds = (state: CrushState) =>
  Math.ceil((CRUSH_DURATION_MS - state.elapsedMs) / 1000);

type Feedback = {
  id: number;
  text: string;
  kind: "miss" | "lit" | "burst";
  burst: CrushPosition[][];
};
type Scene = { state: CrushState; feedback: Feedback | null };
type Action = { atMs: number; answer?: string };

function feedbackFor(
  result: Exclude<CrushResult, { kind: "ignored" }>,
  id: number,
): Feedback {
  switch (result.kind) {
    case "miss":
      return { id, kind: "miss", text: "맞는 블록이 없어요", burst: [] };
    case "lit":
      return {
        id,
        kind: "lit",
        text: `${result.block.item.text} 블록이 켜졌어요`,
        burst: [],
      };
    case "burst":
      return {
        id,
        kind: "burst",
        text: `블록 ${result.groups.reduce((count, group) => count + group.length, 0)}개가 터졌어요`,
        burst: result.groups,
      };
  }
}

function updateScene(scene: Scene, { atMs, answer }: Action): Scene {
  const state = crushAdvance(scene.state, atMs);
  if (answer !== undefined) {
    const result = crushSubmit(state, answer);
    if (result.kind !== "ignored") {
      const feedback = feedbackFor(result, (scene.feedback?.id ?? 0) + 1);
      if (result.state.level > state.level)
        feedback.text += ` · 레벨 ${result.state.level}`;
      return { state: result.state, feedback };
    }
  }
  if (
    state.columns === scene.state.columns &&
    state.reason === scene.state.reason &&
    remainingSeconds(state) === remainingSeconds(scene.state)
  )
    return scene;
  return { ...scene, state };
}

function cellStyle({
  column,
  row,
}: Pick<CrushPosition, "column" | "row">): CSSProperties {
  return { "--column": column, "--row": row } as CSSProperties;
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
  }));
  const [answer, setAnswer] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const cabinet = useRef<HTMLElement>(null);
  const startedAt = useRef<number | null>(null);
  const finishTimer = useRef<number | undefined>(undefined);
  const { state, feedback } = scene;
  const { reason, level, clearedBlocks } = state;
  const seconds = remainingSeconds(state);
  const startingBlocks =
    CRUSH_COLUMNS * CRUSH_DIFFICULTIES[difficulty].startRows;

  const advance = useCallback(
    (action: Action) => {
      const transition = commit((current) => updateScene(current, action));
      if (!transition) return;
      const { previous, next } = transition;
      if (next.feedback && previous.feedback !== next.feedback) {
        const { kind, id } = next.feedback;
        const event = `input:${id}`;
        cue(
          kind === "miss" ? "soft" : kind === "lit" ? "correct" : "arcade-flip",
          event,
        );
        if (next.state.level > previous.state.level) streakAccent(event);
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
    if (reason || startedAt.current === null) return;
    gesture();
    advance({ atMs: performance.now() - startedAt.current, answer });
    setAnswer("");
    input.current?.focus({ preventScroll: true });
  }

  const blocks = state.columns.flatMap((pile, column) =>
    pile.map((block, row) => ({ block, column, row })),
  );
  blocks.sort((a, b) => b.row - a.row || a.column - b.column);
  const message = reason
    ? crushEndText(reason)
    : (feedback?.text ?? INSTRUCTION);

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
        style={
          { "--columns": CRUSH_COLUMNS, "--rows": CRUSH_ROWS } as CSSProperties
        }
      >
        <CrushMeters
          id={`${id}-title`}
          difficulty={difficulty}
          seconds={seconds}
          level={level}
          clearedBlocks={clearedBlocks}
          ended={reason !== null}
        />
        <div className={s.field}>
          <ul
            className={s.board}
            role="list"
            aria-label="계산 블록 판"
            data-arcade-rect="board"
          >
            {blocks.map((cell) => (
              <li
                key={cell.block.id}
                className={s.tile}
                data-color={cell.block.color}
                data-lit={cell.block.lit}
                data-dropped={cell.block.id > startingBlocks || undefined}
                style={cellStyle(cell)}
              >
                <span className={s.equation}>{cell.block.item.text}</span>
                <span className={s.srOnly}>
                  {`, ${COLOR_NAME[cell.block.color]}, ${cell.block.lit ? "켜짐" : "안 켜짐"}, 위에서 ${CRUSH_ROWS - cell.row}줄 왼쪽에서 ${cell.column + 1}칸`}
                </span>
              </li>
            ))}
          </ul>
          {!reduceMotion && feedback?.kind === "burst" && (
            <div key={feedback.id} className={s.effects} aria-hidden="true">
              {feedback.burst.flat().map((cell) => (
                <span
                  key={cell.block.id}
                  className={s.burst}
                  style={cellStyle(cell)}
                />
              ))}
            </div>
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
            disabled={reason !== null}
            onMouseDown={(event) => event.preventDefault()}
          >
            입력 <kbd aria-hidden="true">⏎</kbd>
          </button>
        </form>
      </section>
    </div>
  );
}
