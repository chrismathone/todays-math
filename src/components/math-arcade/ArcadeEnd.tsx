"use client";

import { useEffect, useRef, useState } from "react";
import type { GuideId } from "@/contracts/mathSrsGuide.contract";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import { ARCADE_GAMES, type ArcadeSummary } from "@/lib/math-arcade/types";
import type { ArcadeSaveResult } from "@/lib/math-arcade/records";
import { FadingMath } from "@/components/fading/FadingMath";
import { useLearningMotion } from "@/components/math-srs/LearningMotion";
import { ArcadeGuide } from "./ArcadeGuide";
import {
  ArcadeStrip,
  ArcadeSubHeader,
  Icon,
  boardStyle,
  scoreText,
  streakUnit,
  type BandCell,
} from "./ArcadeParts";
import s from "./arcade.module.css";

/** 걸린 시간 «2분 08초» · «48초» */
export function durationText(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return min > 0 ? `${min}분 ${String(sec).padStart(2, "0")}초` : `${sec}초`;
}

function ResultCount({ score, total }: { score: number; total: number }) {
  const { reduceMotion } = useLearningMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduceMotion || score === 0) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 480));
      setCount(Math.floor(score * progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, score]);

  return (
    <b>
      <span aria-hidden="true">
        {reduceMotion ? score : count} / {total}
      </span>
      <span className={s.srOnly}>
        {score} / {total}
      </span>
    </b>
  );
}

/**
 * 한 판 끝(H3) — 테마 그림 머리에 점수 · 탈것 · 길잡이 «마침» 한 번(§8.27). 아래에 같은 판의 첫 답 눈금 · 기록 칩 ·
 * 틀린 것과 까닭 · «틀린 것만 다시» / «한 판 더». 수는 전부 같은 판의 첫 답에서 나온다(codex 1차 — H4 의 «최고 연속 5»가 칸과 어긋났다).
 */
export function ArcadeEnd({
  summary,
  save,
  theme,
  guide,
  crumb,
  onLobby,
  onRetry,
  onAgain,
  onConfigure,
}: {
  summary: ArcadeSummary;
  save: ArcadeSaveResult;
  theme: JourneyTheme;
  guide: GuideId | null;
  crumb: string;
  onLobby: () => void;
  onRetry: (() => void) | null;
  onAgain: (() => void) | null;
  onConfigure?: () => void;
}) {
  const info = ARCADE_GAMES[summary.game];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const rider = theme.boardImage ? (theme.riderImages?.left ?? null) : null;
  const best = save.record?.best ?? null;
  const chips: string[] = [];
  if (summary.bestStreak > 0)
    chips.push(`최고 연속 ${summary.bestStreak}${streakUnit(summary.game)}`);
  chips.push(durationText(summary.elapsedMs));
  for (const extra of summary.extras) {
    if (summary.game === "rain" && extra.label === "물 높이") continue;
    chips.push(`${extra.label} ${extra.value}`);
  }
  if (save.saved && best && save.bestBefore)
    chips.push(`내 최고 ${scoreText(summary.game, best)}`);
  if (save.saved && save.previous)
    chips.push(`지난 판 ${scoreText(summary.game, save.previous)}`);
  const wrongTitle =
    summary.game === "rain"
      ? summary.extras.some((extra) => extra.label === "헛입력")
        ? "놓친 방울"
        : "다시 볼 방울"
      : summary.game === "chosung"
        ? `틀린 낱말 ${summary.wrong.length}개`
        : summary.game === "board"
          ? `틀린 ${summary.wrong.length}칸`
          : `틀린 ${summary.wrong.length}${info.unit} — 까닭과 함께`;
  const marks: BandCell[] = [...summary.marks];
  if (summary.game === "board" && marks.length > 0) {
    while (marks.length < summary.total) marks.push("todo");
  }

  return (
    <div className={s.screen}>
      <ArcadeSubHeader back="오락실" onBack={onLobby} crumb={crumb} />
      <div className={`${s.scene} ${s.endScene}`} style={boardStyle(theme)}>
        <h2 ref={heading} tabIndex={-1} className={s.endTitle}>
          한 판 끝
        </h2>
        <div className={s.result}>
          <div className={s.trophy} aria-hidden="true" />
          <div className={s.resultText}>
            <p className={s.resultGame}>
              {info.name}
              {summary.retryOnly ? " · 틀린 것만" : ""}
            </p>
            <div className={s.endBig}>
              <ResultCount score={summary.score} total={summary.total} />
              <span>{info.unit}</span>
            </div>
          </div>
        </div>
        {rider ? (
          // eslint-disable-next-line @next/next/no-img-element -- 공개 그림 한 장(진도판의 탈것)
          <img className={s.sceneRider} src={rider} alt="" aria-hidden="true" />
        ) : null}
        {guide ? <ArcadeGuide id={guide} pose="done" /> : null}
      </div>
      {marks.length > 0 ? (
        <ArcadeStrip
          className={s.endStrip}
          cells={marks}
          label="이 판의 첫 답"
        />
      ) : null}
      <div className={s.chips}>
        {chips.map((chip) => (
          <span key={chip} className={s.statChip}>
            {chip}
          </span>
        ))}
      </div>
      {summary.wrong.length > 0 ? (
        <>
          <div className={s.listTitle}>{wrongTitle}</div>
          <ul className={s.reviews}>
            {summary.wrong.map((item, i) => {
              const blank =
                summary.game === "board" ? item.prompt.indexOf("( )") : -1;
              const cloze = summary.game === "chosung";
              const missed = summary.game === "rain" && item.mine === "놓침";
              const explainsAnswer =
                summary.game === "nextLine" && item.why.includes(item.correct);
              return (
                <li key={`${item.id}-${i}`} className={s.review}>
                  <div className={s.reviewText}>
                    {blank >= 0 ? (
                      <>
                        <FadingMath text={item.prompt.slice(0, blank)} />
                        <span
                          className={s.reviewBlank}
                          role="img"
                          aria-label="빈칸"
                        />
                        <FadingMath text={item.prompt.slice(blank + 3)} />
                      </>
                    ) : (
                      <FadingMath
                        text={cloze ? item.why || item.prompt : item.prompt}
                      />
                    )}
                  </div>
                  <div className={s.said}>
                    <span className={s.mine}>
                      {missed ? (
                        "놓쳤어요"
                      ) : (
                        <>
                          내 답 <FadingMath text={item.mine} />
                        </>
                      )}
                    </span>
                    {explainsAnswer ? null : (
                      <span className={s.right}>
                        정답 <FadingMath text={item.correct} />
                      </span>
                    )}
                  </div>
                  {item.why && !cloze && blank < 0 ? (
                    <div className={s.reviewWhy}>
                      <FadingMath text={item.why} />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className={s.allRight}>이 판은 틀린 것이 없어요.</p>
      )}
      {onAgain ? (
        <div
          className={s.endActions}
          data-count={onRetry || onConfigure ? 2 : 1}
        >
          {onRetry ? (
            <button type="button" className={s.button} onClick={onRetry}>
              <span>틀린 것만 다시</span>
            </button>
          ) : null}
          <button
            type="button"
            className={onRetry ? `${s.button} ${s.soft}` : s.button}
            onClick={onAgain}
          >
            <span>한 판 더</span>
            {onRetry ? null : Icon.next}
          </button>
          {onConfigure ? (
            <button
              type="button"
              className={`${s.button} ${s.soft}`}
              onClick={onConfigure}
            >
              설정 바꾸기
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
