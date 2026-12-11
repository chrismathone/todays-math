"use client";

import type { GuideId } from "@/contracts/mathSrsGuide.contract";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import { guideAssetPath } from "@/lib/math-srs/guideAssets";
import {
  ARCADE_GAMES,
  ARCADE_GAME_IDS,
  type ArcadeGameId,
} from "@/lib/math-arcade/types";
import type { ArcadeScore } from "@/lib/math-arcade/records";
import { ArcadeSubHeader, Icon, boardStyle, scoreText } from "./ArcadeParts";
import s from "./arcade.module.css";

/** 오늘 학습의 상태 — 마치면 그날 내내 열리고, 할 공부가 없는 날도 열린다(§8.27 «열리는 때»). */
export type ArcadeToday = "done" | "pending" | "nothing";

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
    <section className={s.homeCard} aria-label="오락실">
      <div className={s.homeMarks} aria-hidden="true">
        {ARCADE_GAME_IDS.map((id) => (
          <span key={id}>{ARCADE_GAMES[id].mark}</span>
        ))}
      </div>
      <div className={s.gameText}>
        <div className={s.gameName}>오락실</div>
        <div className={s.gameLine}>
          {open ? "배운 개념으로 한 판 · 게임 다섯" : CLOSED_MESSAGE}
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
 * 오락실 목록(H3) — 테마 그림 머리(«배운 개념으로 한 판 · 오락실» · 탈것 · 길잡이 `guide` 자세) + 게임 다섯 줄.
 * 표지는 흰 면 위 진한 기호(어느 테마에서나 같은 게임을 찾게 — codex 2차). 기록은 내 것만, 처음이면 비운다.
 */
export function ArcadeLobby({
  theme,
  guide,
  today,
  crumb,
  showDemoTag,
  best,
  onBack,
  onStart,
}: {
  theme: JourneyTheme;
  guide: GuideId | null;
  today: ArcadeToday;
  crumb: string;
  /** E 를 초등 단원과 함께 보일 때 «중1 시연»(§8.27) */
  showDemoTag: boolean;
  best: Partial<Record<ArcadeGameId, ArcadeScore>>;
  onBack?: () => void;
  onStart: (game: ArcadeGameId) => void;
}) {
  const open = arcadeOpen(today);
  const rider = theme.boardImage ? (theme.riderImages?.left ?? null) : null;
  return (
    <div className={s.screen}>
      <ArcadeSubHeader back="학습 홈" onBack={onBack} crumb={crumb} />
      <div className={`${s.scene} ${s.lobbyScene}`} style={boardStyle(theme)}>
        <div className={s.scenePad}>
          <div className={s.eyebrow}>배운 개념으로 한 판</div>
          <h1 className={s.lobbyTitle}>오락실</h1>
        </div>
        {rider ? (
          // eslint-disable-next-line @next/next/no-img-element -- 진도판의 탈것(공개 그림)
          <img
            className={s.sceneRider}
            src={rider}
            alt=""
            style={{ left: "48%", top: 12 }}
          />
        ) : null}
        {guide ? (
          // eslint-disable-next-line @next/next/no-img-element -- 학생이 고른 길잡이(공개 그림)
          <img
            className={s.sceneGuide}
            src={guideAssetPath(guide, "guide")}
            alt=""
            width={200}
            height={152}
          />
        ) : null}
      </div>
      <p className={s.lead}>틀린 답은 한 판이 끝나면 다시 볼 수 있어요.</p>
      <div className={s.opened} data-open={open} role="status">
        {open ? Icon.check : null}
        <span>
          {today === "pending"
            ? CLOSED_MESSAGE
            : today === "nothing"
              ? "오늘 할 공부가 없어서 오락실이 열려 있어요"
              : "오늘 학습을 마쳐서 오락실이 열렸어요"}
        </span>
      </div>
      <ul className={s.games}>
        {ARCADE_GAME_IDS.map((id) => {
          const info = ARCADE_GAMES[id];
          const record = best[id];
          return (
            <li key={id} className={s.game}>
              <span className={s.thumb} data-mark={id} aria-hidden="true">
                {info.mark}
              </span>
              <div className={s.gameText}>
                <div className={s.gameName}>
                  {info.name}
                  {id === "nextLine" && showDemoTag ? (
                    <span className={s.demoTag}>중1 시연</span>
                  ) : null}
                </div>
                <div className={s.gameLine}>{info.line}</div>
                {record ? (
                  <div className={s.gameLine}>
                    내 최고 {scoreText(id, record)}
                  </div>
                ) : null}
              </div>
              {open ? (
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
    </div>
  );
}
