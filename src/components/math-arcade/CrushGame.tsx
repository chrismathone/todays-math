"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { useLearningMotion } from "@/components/math-srs/LearningMotion";
import {
  CRUSH_COLUMNS,
  CRUSH_DROP_MS,
  CRUSH_DURATION_MS,
  CRUSH_ROWS,
  CRUSH_START_ROWS,
  crushAdvance,
  crushStart,
  crushSubmit,
  crushSummary,
  type CrushColor,
  type CrushPosition,
  type CrushResult,
  type CrushState,
  type CrushSummary,
} from "@/lib/math-arcade/crush";
import s from "./crush.module.css";

const COLOR_NAME: Record<CrushColor, string> = {
  red: "빨강",
  yellow: "노랑",
  green: "초록",
  blue: "파랑",
};
const INSTRUCTION = "답을 입력해 같은 색으로 이어진 블록을 모두 켜요";
const TICK_MS = 100;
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
      return {
        state: result.state,
        feedback: feedbackFor(result, (scene.feedback?.id ?? 0) + 1),
      };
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

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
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
  onDone,
}: {
  grade: string;
  seed: number;
  onDone: (summary: CrushSummary) => void;
}) {
  const id = useId();
  const { reduceMotion } = useLearningMotion();
  const [scene, dispatch] = useReducer(
    updateScene,
    { grade, seed },
    ({ grade, seed }) => ({
      state: crushStart(grade, seed),
      feedback: null,
    }),
  );
  const [answer, setAnswer] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const cabinet = useRef<HTMLElement>(null);
  const startedAt = useRef<number | null>(null);
  const reported = useRef(false);
  const { state, feedback } = scene;
  const { reason, level, clearedBlocks } = state;
  const seconds = remainingSeconds(state);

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
  }, []);

  useEffect(() => {
    if (reason) return;
    const timer = window.setInterval(() => {
      if (startedAt.current !== null)
        dispatch({ atMs: performance.now() - startedAt.current });
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [reason]);

  useEffect(() => {
    const summary = crushSummary(state);
    if (!summary || reported.current) return;
    reported.current = true;
    onDone(summary);
  }, [onDone, state]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason || startedAt.current === null) return;
    dispatch({ atMs: performance.now() - startedAt.current, answer });
    setAnswer("");
    input.current?.focus({ preventScroll: true });
  }

  const blocks = state.columns.flatMap((pile, column) =>
    pile.map((block, row) => ({ block, column, row })),
  );
  blocks.sort((a, b) => b.row - a.row || a.column - b.column);
  const message =
    reason === "time"
      ? "시간이 다 됐어요"
      : reason === "overflow"
        ? "블록이 위까지 찼어요"
        : (feedback?.text ?? INSTRUCTION);

  return (
    <section
      ref={cabinet}
      className={s.cabinet}
      aria-labelledby={`${id}-title`}
      data-reduced-motion={reduceMotion || undefined}
      style={
        { "--columns": CRUSH_COLUMNS, "--rows": CRUSH_ROWS } as CSSProperties
      }
    >
      <header className={s.header}>
        <h2 id={`${id}-title`} className={s.title}>
          계산 블록 깨기
        </h2>
        <dl className={s.meters}>
          <div className={s.meter}>
            <dt>남은 시간</dt>
            <dd>
              <span
                role="timer"
                aria-label="남은 시간"
                aria-live="off"
                data-low={(!reason && seconds <= 15) || undefined}
              >
                <span aria-hidden="true">{clock(seconds)}</span>
                <span className={s.srOnly}>{seconds}초</span>
              </span>
            </dd>
          </div>
          <div className={s.meter}>
            <dt>레벨</dt>
            <dd>
              {level}
              <span className={s.meterTotal}> / {CRUSH_DROP_MS.length}</span>
            </dd>
          </div>
          <div className={s.meter}>
            <dt>터뜨린 블록</dt>
            <dd>{clearedBlocks}</dd>
          </div>
        </dl>
      </header>
      <div className={s.field}>
        <ul className={s.board} role="list" aria-label="계산 블록 판">
          {blocks.map((cell) => (
            <li
              key={cell.block.id}
              className={s.tile}
              data-color={cell.block.color}
              data-lit={cell.block.lit}
              data-dropped={
                cell.block.id > CRUSH_COLUMNS * CRUSH_START_ROWS || undefined
              }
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
        <p className={s.message} role="status" data-kind={feedback?.kind}>
          <span key={reason ?? feedback?.id ?? 0}>{message}</span>
        </p>
        <label htmlFor={`${id}-answer`} className={s.srOnly}>
          계산 답
        </label>
        <input
          ref={input}
          id={`${id}-answer`}
          className={s.input}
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
  );
}
