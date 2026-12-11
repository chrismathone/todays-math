"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLearningMotion } from "@/components/math-srs/LearningMotion";
import { useArcadeRoundSounds } from "./useArcadeRound";
import s from "./arcade.module.css";

const READY_MS = 700;
const START_MS = 500;

export function ArcadeReady({ onPlay }: { onPlay: () => void }) {
  const [phase, setPhase] = useState<"ready" | "start">("ready");
  const { gesture, cue } = useArcadeRoundSounds();
  const { reduceMotion } = useLearningMotion();
  const button = useRef<HTMLButtonElement>(null);
  const announced = useRef(false);
  const finished = useRef(false);

  const announce = useCallback(() => {
    if (announced.current) return;
    announced.current = true;
    cue("arcade-start", "start");
    setPhase("start");
  }, [cue]);
  const begin = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onPlay();
  }, [onPlay]);

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
    const startTimer = window.setTimeout(announce, READY_MS);
    const playTimer = window.setTimeout(begin, READY_MS + START_MS);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(playTimer);
    };
  }, [announce, begin]);

  const label = phase === "ready" ? "준비" : "시작";
  return (
    <div className={`${s.screen} ${s.readyScreen}`}>
      <div className={s.readyFrame} data-arcade-rect="intro">
        <button
          ref={button}
          type="button"
          className={s.readyButton}
          aria-label="건너뛰기"
          data-arcade-intro={phase}
          data-reduced={reduceMotion || undefined}
          onClick={() => {
            gesture();
            announce();
            begin();
          }}
        >
          <span key={phase} className={s.readyWord} aria-hidden="true">
            {label}
          </span>
        </button>
        <span role="status" className={s.srOnly}>
          {label}
        </span>
      </div>
    </div>
  );
}
