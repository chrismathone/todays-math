"use client";

import type { ReactNode } from "react";
import type { GuideId } from "@/contracts/mathSrsGuide.contract";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import type { ArcadeToday } from "@/lib/math-arcade/today";
import {
  ARCADE_CATEGORIES,
  ARCADE_GAMES,
  ARCADE_GAME_IDS,
  type ArcadeGameId,
} from "@/lib/math-arcade/types";
import { ArcadeGuide } from "./ArcadeGuide";
import {
  ArcadeSoundToggle,
  ArcadeSubHeader,
  Icon,
  boardStyle,
} from "./ArcadeParts";
import s from "./arcade.module.css";

export type { ArcadeToday };

export const arcadeOpen = (today: ArcadeToday) => today !== "pending";
const CLOSED_MESSAGE = "오늘 학습을 마치면 열려요";

/**
 * 탐험 홈의 카드 한 장 — 오늘 공부 아래(§8.27 «자리»). 닫힌 동안에도 카드와 여는 조건은 보인다.
 * 카드 자체는 누르는 곳이 아니다(D-30) — 열렸을 때 «들어가기» 단추만 누른다.
 */
export function ArcadeHomeCard({
  today,
  onEnter,
}: {
  today: ArcadeToday;
  onEnter: () => void;
}) {
  const open = arcadeOpen(today);
  return (
    <section className={s.homeCard} aria-label="수학 학습실">
      <div className={s.homeMarks} aria-hidden="true">
        {ARCADE_GAME_IDS.map((id) => (
          <span key={id}>{ARCADE_GAMES[id].mark}</span>
        ))}
      </div>
      <div className={s.gameText}>
        <div className={s.gameName}>수학 학습실</div>
        <div className={s.gameLine}>
          {open ? "배운 개념으로 한 판" : CLOSED_MESSAGE}
        </div>
      </div>
      {open ? (
        <button type="button" className={s.start} onClick={onEnter}>
          들어가기
        </button>
      ) : (
        <span className={s.homeLocked}>닫힘</span>
      )}
    </section>
  );
}

/**
 * 학습실 목록(H3) — 테마 머리 · 탈것 · 길잡이 `guide` 자세.
 * 표지 그림과 진한 기호는 테마 공용이다. 내 최고 기록은 첫 판 뒤에 보인다.
 */
export function ArcadeLobby({
  theme,
  guide,
  today,
  crumb,
  showDemoTag,
  best,
  sources = {},
  closed = [],
  onBack,
  onStart,
  action,
}: {
  theme: JourneyTheme;
  guide: GuideId | null;
  today: ArcadeToday;
  crumb: string;
  /** E 를 초등 단원과 함께 보일 때 «중1 시연»(§8.27) */
  showDemoTag: boolean;
  best: Partial<Record<ArcadeGameId, string>>;
  /** 게임이 무엇으로 문제를 내는지 — 이 단원의 것인지 학년의 것인지 사실대로. */
  sources?: Partial<Record<ArcadeGameId, string>>;
  /** 이 단원에 재료가 없는 게임 — «시작»이 없다. */
  closed?: readonly ArcadeGameId[];
  onBack?: () => void;
  onStart: (game: ArcadeGameId) => void;
  action?: ReactNode;
}) {
  const open = arcadeOpen(today);
  const rider = theme.boardImage ? (theme.riderImages?.left ?? null) : null;
  return (
    <div className={s.screen}>
      <ArcadeSubHeader
        back="학습 홈"
        onBack={onBack}
        crumb={crumb}
        trailing={action}
      />
      <div className={`${s.scene} ${s.lobbyScene}`} style={boardStyle(theme)}>
        <h1 className={s.lobbyTitle}>수학 학습실</h1>
        <ArcadeSoundToggle className={s.lobbySound} />
        {rider ? (
          // eslint-disable-next-line @next/next/no-img-element -- 진도판의 탈것(공개 그림)
          <img className={s.sceneRider} src={rider} alt="" aria-hidden="true" />
        ) : null}
        {guide ? <ArcadeGuide id={guide} pose="guide" /> : null}
      </div>
      <p className={s.lead}>틀린 답은 한 판이 끝나면 다시 볼 수 있어요.</p>
      <div className={s.opened} data-open={open} role="status">
        {open ? Icon.check : null}
        <span>
          {today === "pending"
            ? CLOSED_MESSAGE
            : today === "nothing"
              ? "오늘 할 공부가 없어서 학습실이 열려 있어요"
              : "오늘 학습을 마쳐서 학습실이 열렸어요"}
        </span>
      </div>
      {ARCADE_CATEGORIES.map((category) => (
        <section
          key={category.id}
          className={s.category}
          aria-labelledby={`arcade-${category.id}`}
        >
          <h2 id={`arcade-${category.id}`} className={s.categoryTitle}>
            {category.label}
          </h2>
          <ul className={s.games}>
            {ARCADE_GAME_IDS.filter(
              (id) => ARCADE_GAMES[id].category === category.id,
            ).map((id) => {
              const info = ARCADE_GAMES[id];
              const record = best[id];
              return (
                <li key={id} className={s.game} data-game={id}>
                  <div className={s.cover} aria-hidden="true">
                    <span className={s.thumb} data-mark={id}>
                      {info.mark}
                    </span>
                  </div>
                  <div className={s.gameText}>
                    <div className={s.gameName}>
                      {info.name}
                      {id === "nextLine" && showDemoTag ? (
                        <span className={s.demoTag}>중1 시연</span>
                      ) : null}
                    </div>
                    <div className={s.gameLine}>{info.line}</div>
                    {closed.includes(id) ? (
                      <div className={s.gameLine}>중학 단원에서 열려요</div>
                    ) : sources[id] ? (
                      <div className={s.gameLine}>{sources[id]}</div>
                    ) : null}
                    {record ? <div className={s.gameLine}>{record}</div> : null}
                  </div>
                  {open && !closed.includes(id) ? (
                    <button
                      type="button"
                      className={s.start}
                      onClick={() => onStart(id)}
                      aria-label={`${info.name} 시작`}
                    >
                      시작
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
