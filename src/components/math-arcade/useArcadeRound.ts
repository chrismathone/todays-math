"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useLearningSounds } from "@/components/math-srs/LearningSounds";
import type { ArcadeMark } from "@/lib/math-arcade/types";
import type { LearningSoundCue } from "@/lib/math-srs/learningSoundEngine";

/**
 * 판의 이벤트와 프레임은 같은 최신 상태를 읽는다. 채점은 한 번 계산하고 React에는 결과를 넘겨
 * 확정된 전이에서만 소리를 낼 수 있게 한다.
 */
export function useArcadeState<State>(initialize: () => State) {
  const [state, setState] = useState(initialize);
  const latest = useRef(state);
  const commit = useCallback((update: (previous: State) => State) => {
    const previous = latest.current;
    const next = update(previous);
    if (next === previous) return null;
    latest.current = next;
    setState(next);
    return { previous, next };
  }, []);
  return [state, commit] as const;
}

export function useArcadeRoundSounds() {
  const { gesture, play, status } = useLearningSounds();
  const id = useId();
  const accent = useRef<number | undefined>(undefined);
  const clearAccent = useCallback(
    () => window.clearTimeout(accent.current),
    [],
  );
  useEffect(() => clearAccent, [clearAccent, status]);

  const cue = useCallback(
    (name: LearningSoundCue, event: string, semitones?: number) => {
      clearAccent();
      const key = `${id}:${event}`;
      if (semitones === undefined) play(name, key);
      else play(name, key, semitones);
    },
    [clearAccent, id, play],
  );
  const streakAccent = useCallback(
    (event: string, semitones?: number) => {
      clearAccent();
      if (status !== "ready") return;
      const playAccent = () =>
        cue("arcade-streak", `${event}:streak`, semitones);
      if (semitones === undefined)
        accent.current = window.setTimeout(playAccent, 330);
      else playAccent();
    },
    [clearAccent, cue, status],
  );
  const answer = useCallback(
    (mark: ArcadeMark, event: string, before: number, after: number) => {
      cue(mark === "right" ? "correct" : "soft", event);
      if (
        mark === "right" &&
        after > before &&
        (after === 3 || after === 5 || after === 10)
      )
        streakAccent(event);
    },
    [cue, streakAccent],
  );
  return { gesture, cue, answer, streakAccent };
}
