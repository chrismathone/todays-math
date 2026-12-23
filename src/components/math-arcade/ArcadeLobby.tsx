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

/** 과제 모드의 목록 머리 — 그날 몫의 n일차와 게임마다의 진행 */
export type ArcadeLobbyHomework = {
  day: number;
  days: number;
  complete: boolean;
  games: readonly { game: ArcadeGameId; done: number; need: number }[];
};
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
  homework,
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
  /**
   * 시연의 «오늘 학습» 상태 — 주면 그 상태줄과 잠금을 보인다(`/dev/math-arcade`).
   * 학생 화면은 주지 않는다 — 학습실은 늘 열려 있다(원장님 2026-12-23 «연산 학습실은 추가로 더 얼마든지»).
   */
  today?: ArcadeToday;
  /** 과제 모드 — 과제의 게임만 진행(done/need)과 함께 보인다. 다 하면 «오늘 과제 완료»와 학습 홈 단추. */
  homework?: ArcadeLobbyHomework;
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
  const open = today === undefined || arcadeOpen(today);
  const assigned = homework
    ? new Map(homework.games.map((g) => [g.game, g]))
    : null;
  const shown = (id: ArcadeGameId) => !assigned || assigned.has(id);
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
      {homework ? (
        <div
          className={s.opened}
          data-open={homework.complete}
          data-homework="true"
          role="status"
        >
          {homework.complete ? Icon.check : null}
          <span>
            {homework.complete
              ? "오늘 과제 완료"
              : `오늘 과제 · ${homework.day}일차 / ${homework.days}일`}
          </span>
          {homework.complete && onBack ? (
            <button type="button" className={s.start} onClick={onBack}>
              학습 홈으로
            </button>
          ) : null}
        </div>
      ) : today !== undefined ? (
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
      ) : null}
      {ARCADE_CATEGORIES.filter((category) =>
        ARCADE_GAME_IDS.some(
          (id) => ARCADE_GAMES[id].category === category.id && shown(id),
        ),
      ).map((category) => (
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
              (id) => ARCADE_GAMES[id].category === category.id && shown(id),
            ).map((id) => {
              const info = ARCADE_GAMES[id];
              const record = best[id];
              const task = assigned?.get(id);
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
                    {task ? (
                      <div className={s.gameLine} data-homework="true">
                        {task.done >= task.need
                          ? `오늘 과제 완료 · ${task.need}판`
                          : `오늘 과제 ${task.done} / ${task.need}판`}
                      </div>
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
