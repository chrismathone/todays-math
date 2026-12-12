import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { ArcadeReady } from "@/components/math-arcade/ArcadeReady";
import { ArcadeSoundToggle, Icon } from "@/components/math-arcade/ArcadeParts";
import { BoardGame } from "@/components/math-arcade/BoardGame";
import { ChosungGame } from "@/components/math-arcade/ChosungGame";
import { CrushGame } from "@/components/math-arcade/CrushGame";
import { NextLineGame } from "@/components/math-arcade/NextLineGame";
import { RainGame } from "@/components/math-arcade/RainGame";
import { TruthGame } from "@/components/math-arcade/TruthGame";
import arcade from "@/components/math-arcade/arcade.module.css";
import { FadingAnkiCard } from "@/components/fading/FadingCardViews";
import fading from "@/components/fading/fading.module.css";
import { LearningMotionScope } from "@/components/math-srs/LearningMotion";
import { LearningSoundsProvider } from "@/components/math-srs/LearningSounds";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";
import {
  fadingDateOf,
  fadingDayOfDate,
  applyFadingRating,
  NEW_FADING_PROGRESS,
} from "@/lib/fading/schedule";
import type { FadingProposition } from "@/lib/fading/concepts";
import type {
  ArcadeBoardCard,
  ArcadeClozeItem,
  ArcadeTruthItem,
} from "@/lib/math-arcade/types";
import { MathText } from "./OfflineMath";

type Game =
  "rain" | "crush" | "chosung" | "truth" | "board" | "nextLine" | "read";
type Scene =
  | "entry"
  | "handoff"
  | "recall"
  | "practice"
  | "end"
  | "open"
  | "warmup"
  | "sentence"
  | "arcade";
type Sample = "elementary" | "rotation" | "unlinked" | "middle";
type Card = {
  id: string;
  label: string;
  proposition: FadingProposition;
  cloze: ArcadeClozeItem[];
  sentences: string[];
  truth?: ArcadeTruthItem;
  boardLink?: string;
};
type Content = {
  cards: Card[];
  board: ArcadeBoardCard[];
  grade: string;
  title: string;
};
type Review = { good: boolean; due: number; day: number; itemId?: string };
type Controls = {
  variant: number;
  scene: Scene;
  day: number;
  sample: Sample;
  reset: boolean;
};
type Session = {
  scene: Scene;
  stage: number;
  ready: boolean;
  done: number;
  warm: string;
  ledger: Record<string, Review>;
  revisited: string[];
};

// These notifications are added only to the product components in the Hi-fi bundle.
const RouteChosungGame = ChosungGame as ComponentType<
  ComponentProps<typeof ChosungGame> & {
    onFirst: (id: string, good: boolean) => void;
  }
>;
const RouteBoardGame = BoardGame as ComponentType<
  ComponentProps<typeof BoardGame> & {
    onCard: (id: string) => void;
  }
>;

declare global {
  interface Window {
    routeData: {
      art: Record<string, string>;
      elementary: Content;
      middle: Content;
    };
  }
}
const { routeData } = window;
const artwork = getComputedStyle(document.documentElement);
const art = Object.fromEntries(
  Object.entries(routeData.art).map(([name, key]) => [
    name,
    artwork.getPropertyValue(key).trim().slice(5, -2),
  ]),
);
const variants = [
  "오늘 공부 카드",
  "오락기 세 대",
  "하늘섬 세 섬",
  "주간 도장판",
  "오늘의 승차권",
];
const roles = ["몸풀기", "떠올리기", "굳히기"];
const week = [
  ["월", "rain", "truth"],
  ["화", "crush", "board"],
  ["수", "rain", "board"],
  ["목", "crush", "truth"],
  ["금", "rain", "board"],
  ["토", "crush", "board"],
  ["일", "rain", "truth"],
] as const;
const games: Record<Game, { name: string; short: string; mark: string }> = {
  rain: { name: "연산 산성비", short: "산성비", mark: "÷" },
  crush: { name: "계산 블록 깨기", short: "블록 깨기", mark: "▥" },
  chosung: { name: "초성 빈칸", short: "초성 빈칸", mark: "ㅊㅅ" },
  truth: { name: "참·거짓 가리기", short: "참·거짓", mark: "○×" },
  board: { name: "복습판 뒤집기", short: "빙고", mark: "▦" },
  nextLine: { name: "다음 줄 고르기", short: "다음 줄", mark: "x=" },
  read: { name: "놓친 문장 다시 보기", short: "문장 다시 보기", mark: "ㄱ" },
};
const theme = {
  ...JOURNEY_THEMES.sky,
  boardImage: art.map,
  riderImages: { left: art.rider, up: art.riderUp, down: art.riderDown },
};
const dates = { 6: "2026-12-13", 1: "2026-12-15" };
const baseControls: Controls = {
  variant: 1,
  scene: "entry",
  day: 6,
  sample: "elementary",
  reset: true,
};
const dateLabel = (date: string) =>
  `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
const dateOf = (day: number) => dates[day as keyof typeof dates];
const contentOf = (sample: Sample) =>
  sample === "middle" ? routeData.middle : routeData.elementary;
const getRoute = (day: number, sample: Sample): [Game, Game, Game] => {
  const [, first, last] = week[day];
  const practice =
    sample === "middle"
      ? "nextLine"
      : last === "board" && sample === "unlinked"
        ? "truth"
        : last;
  return [first, "chosung", practice];
};
const progressBefore = (day: number, sample: Sample) =>
  sample === "rotation"
    ? applyFadingRating(NEW_FADING_PROGRESS, 1, "good", day - 3)
    : NEW_FADING_PROGRESS;
const itemOf = (card: Card, day: number, sample: Sample) =>
  card.cloze.length
    ? card.cloze[progressBefore(day, sample).reviews % card.cloze.length]
    : undefined;

function reviewFor(
  good: boolean,
  day: number,
  sample: Sample,
  itemId?: string,
): Review {
  const previous = progressBefore(day, sample);
  const updated = applyFadingRating(
    previous,
    previous.step,
    good ? "good" : "again",
    day,
  );
  return { good, day, due: updated.dueDay as number, itemId };
}

function fixture(config: Controls): Session {
  const { scene, sample } = config;
  const grade = contentOf(sample);
  const day = fadingDayOfDate(dateOf(config.day));
  const reviewed =
    scene === "handoff" ||
    scene === "practice" ||
    scene === "end" ||
    scene === "open";
  const done =
    scene === "end" || scene === "open"
      ? 3
      : reviewed
        ? 2
        : scene === "recall"
          ? 1
          : 0;
  const ledger = Object.fromEntries(
    grade.cards.flatMap((card, index) => {
      const item = itemOf(card, day, sample);
      const use = item ? reviewed : scene === "open";
      return use
        ? [
            [
              card.id,
              reviewFor(index !== 0 && index !== 5, day, sample, item?.id),
            ],
          ]
        : [];
    }),
  );
  const revisited =
    done === 3
      ? grade.cards
          .filter((card) => ledger[card.id]?.itemId && !ledger[card.id].good)
          .map(({ id }) => id)
      : [];
  return {
    scene,
    done,
    stage: reviewed ? 2 : scene === "recall" ? 1 : 0,
    ready: false,
    ledger,
    revisited,
    warm: scene === "recall" ? "몸풀기를 마쳤어요" : "",
  };
}

function Button({
  children,
  onClick,
  quiet = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  quiet?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={quiet ? "route-quiet" : "route-primary"}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

function Art({ name, className }: { name: string; className?: string }) {
  // The preview embeds optimized WebP data URLs and runs outside Next.js.
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" draggable="false" className={className} src={art[name]} />;
}

function RouteLook({
  variant,
  route,
  next,
  day,
  done,
  sample,
}: {
  variant: number;
  route: Game[];
  next: Game[];
  day: number;
  done: number;
  sample: Sample;
}) {
  const past = day === 6 ? [0, 2, 5] : [0];
  const state = (index: number) =>
    index < done ? "done" : index === done ? "next" : "waiting";
  const isDone = done === 3;
  const previous = (index: number) =>
    past.includes(index) ? 3 : day === index ? done : 0;
  const tomorrowLine = next.map((game) => games[game].short).join(" · ");
  const track = (className: string, gameArt: boolean) => (
    <ol className={className}>
      {route.map((game, index) => (
        <li key={game} data-stop={state(index)}>
          {gameArt && <Art name={game} className="stop-cover" />}
          <span className="stop-mark">{index < done ? "✓" : index + 1}</span>
          <span className="stop-copy">
            <small>{roles[index]}</small>
            <b>{games[game].short}</b>
          </span>
        </li>
      ))}
    </ol>
  );
  const weekTrail = (
    <ol className="week-trail" aria-label="이번 주 지나온 길">
      {week.map(([name], index) => (
        <li
          key={name}
          data-day={
            index === day ? "today" : past.includes(index) ? "past" : "other"
          }
        >
          <span>{name}</span>
          <b
            aria-label={
              previous(index) === 3
                ? "완료"
                : index === day
                  ? `${done}곳 완료`
                  : "기록 없음"
            }
          >
            {previous(index) === 3
              ? "✓"
              : index === day && done > 0
                ? `${done}/3`
                : "·"}
          </b>
        </li>
      ))}
    </ol>
  );
  const heading = (
    <div className="look-heading">
      <strong>{variants[variant - 1]}</strong>
      <span>{done} / 3곳</span>
    </div>
  );

  if (variant === 2)
    return (
      <section className="look cabinet-look" aria-label={variants[1]}>
        {heading}
        <ol className="cabinet-row">
          {route.map((game, index) => (
            <li key={game} data-stop={state(index)}>
              <div className="cabinet-art">
                <Art name="cabinet" />
                <Art name={game} className="cabinet-screen" />
                <span className="cabinet-light" aria-hidden="true" />
              </div>
              <span className="cabinet-name">{games[game].short}</span>
              <small>{index < done ? "켜졌어요" : roles[index]}</small>
            </li>
          ))}
        </ol>
        <div className="look-footer">
          <span>{isDone ? "세 대에 불이 켜졌어요" : "한 곳씩 불을 켜요"}</span>
          <b>내일 {games[next[0]].short}</b>
        </div>
      </section>
    );

  if (variant === 3)
    return (
      <section className="look map-look" aria-label={variants[2]}>
        {heading}
        <div className="island-map">
          <div className="island-art">
            {[0, 1, 2].map((index) => (
              <span key={index} className="island-land" data-island={index} />
            ))}
            <span className="island-trace" />
            <Art
              key={done}
              name="rider"
              className={`map-rider rider-${Math.min(done, 2)}`}
            />
          </div>
          {track("island-labels", false)}
        </div>
        {weekTrail}
      </section>
    );

  if (variant === 4)
    return (
      <section className="look stamp-look" aria-label={variants[3]}>
        {heading}
        <table className="stamp-grid">
          <thead>
            <tr>
              <th scope="col">요일</th>
              {roles.map((role) => (
                <th key={role} scope="col">
                  {role}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {week.map(([name], dayIndex) => (
              <tr key={name} data-today={dayIndex === day}>
                <th scope="row">{name}</th>
                {getRoute(dayIndex, sample).map((game, index) => (
                  <td key={game} data-marked={index < previous(dayIndex)}>
                    {index < previous(dayIndex) ? (
                      <Art name="stamp" />
                    ) : (
                      <span className="stamp-space" aria-hidden="true" />
                    )}
                    <span>{games[game].short}</span>
                    {index < previous(dayIndex) && (
                      <span className="route-sr"> · 완료</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="look-footer">
          <span>지난 날은 그대로 두어요</span>
          <b>오늘 도장 {done}개</b>
        </div>
      </section>
    );

  if (variant === 5)
    return (
      <section className="look ticket-look" aria-label={variants[4]}>
        {heading}
        <div className="ticket">
          <div className="ticket-head">
            <b>{week[day][0]}요일 승차권</b>
            <span>{dateLabel(dateOf(day))}</span>
          </div>
          <ol>
            {route.map((game, index) => (
              <li key={game} data-punched={index < done}>
                <span className="punch" aria-hidden="true" />
                <small>{roles[index]}</small>
                <b>{games[game].short}</b>
                {index < done && <span className="route-sr"> · 완료</span>}
              </li>
            ))}
          </ol>
        </div>
        <div className="ticket-next">
          <span>내일 승차권</span>
          <b>{tomorrowLine}</b>
        </div>
        <div className="look-footer">
          <span>이번 주 모은 표</span>
          <b>{past.length + Number(isDone)}장</b>
        </div>
      </section>
    );

  return (
    <section className="look card-look" aria-label={variants[0]}>
      <div className="study-cover">
        <Art name="stage" />
        <div className="cover-plaque">
          <Art name="marquee" />
          <span>수학 오락실</span>
        </div>
        <strong>{isDone ? "세 정거장 완료" : "오늘의 학습 루트"}</strong>
      </div>
      <div className="card-track-head">
        <b>오늘 세 정거장</b>
        <span>{done} / 3곳</span>
      </div>
      {track("study-track", true)}
      <div className="look-footer">
        <span>내일 만날 게임</span>
        <b>{tomorrowLine}</b>
      </div>
    </section>
  );
}

function StudentBar({ game, sound }: { game: boolean; sound: boolean }) {
  return (
    <header className="student-bar">
      <div className="wordmark">
        <span aria-hidden="true">÷</span>오늘의수학
      </div>
      {game ? (
        <span className="student-section">수학 오락실</span>
      ) : (
        <span className="student-section">탐험</span>
      )}
      {sound && <ArcadeSoundToggle />}
    </header>
  );
}

function ReviewPanel({
  children,
  title,
  onClose,
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="review-panel"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="panel-head">
        <h2>{title}</h2>
        <Button quiet onClick={onClose}>
          닫기
        </Button>
      </div>
      {children}
    </dialog>
  );
}

function App() {
  const [config, setConfig] = useState(baseControls);
  const [session, setSession] = useState(() => fixture(baseControls));
  const [round, setRound] = useState<ArcadeClozeItem[]>([]);
  const [replay, setReplay] = useState<number | null>(null);
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [peek, setPeek] = useState(false);
  const [viewKey, setViewKey] = useState(0);
  const [freeGame, setFreeGame] = useState<Game | null>(null);
  const [freeScore, setFreeScore] = useState<string | null>(null);
  const [freeReady, setFreeReady] = useState(false);
  const { variant, day, sample } = config;
  const { scene, stage, done, ledger } = session;
  const content = contentOf(sample);
  const { cards } = content;
  const today = fadingDayOfDate(dateOf(day));
  const route = getRoute(day, sample);
  const next = getRoute((day + 1) % 7, sample);
  const dayName = `${week[day][0]}요일`;
  const available = cards.filter(
    (card) => !ledger[card.id] || ledger[card.id].day !== today,
  );
  const gameCards = available.filter((card) => card.cloze.length);
  const sentenceCount = available.length - gameCards.length;
  const sentenceCards = [
    ...available.filter((card) => !card.cloze.length),
    ...gameCards,
  ];
  const gameReviews = cards.filter((card) => ledger[card.id]?.itemId);
  const missed = gameReviews.filter((card) => !ledger[card.id].good);
  const good = gameReviews.length - missed.length;
  const allDone = available.length === 0;
  const due = Object.entries(ledger).reduce<Record<string, number>>(
    (days, [, review]) => {
      days[review.due] = (days[review.due] ?? 0) + 1;
      return days;
    },
    {},
  );
  const practice = route[2];
  const look = <RouteLook {...{ variant, route, next, day, done, sample }} />;
  const startRecall = (which: Card[], date: number, option: Sample) =>
    setRound(which.flatMap((card) => itemOf(card, date, option) ?? []));

  useEffect(() => {
    function load(event: MessageEvent) {
      if (event.source !== parent || event.data?.kind !== "route-preview")
        return;
      const incoming: Controls = {
        ...event.data,
        variant: Number(event.data.variant),
        day: Number(event.data.day),
      };
      setConfig(incoming);
      if (!incoming.reset) return;
      setSession(fixture(incoming));
      startRecall(
        contentOf(incoming.sample).cards,
        fadingDayOfDate(dateOf(incoming.day)),
        incoming.sample,
      );
      setReplay(null);
      setPeek(false);
      setFreeGame(null);
      setFreeScore(null);
      setViewKey((key) => key + 1);
      document.scrollingElement?.scrollTo(0, 0);
    }
    addEventListener("message", load);
    return () => removeEventListener("message", load);
  }, []);

  const beginPlay = useCallback(
    () => setSession((state) => ({ ...state, ready: false })),
    [],
  );
  const playFree = useCallback(() => setFreeReady(false), []);
  const setScene = (to: Scene) =>
    setSession((state) => ({ ...state, scene: to }));
  const move = (to: Scene, nextStage: number) => {
    if (to === "recall" && gameCards.length === 0) {
      setSession((state) => ({
        ...state,
        scene: "handoff",
        stage: 2,
        done: 2,
        ready: false,
      }));
      return;
    }
    if (to === "recall") startRecall(gameCards, today, sample);
    setSession((state) => ({
      ...state,
      scene: to,
      stage: nextStage,
      ready: true,
    }));
    setViewKey((key) => key + 1);
  };
  const warmFinished = (warm: string) =>
    setSession((state) => ({
      ...state,
      warm,
      done: 1,
      scene: "handoff",
      stage: 1,
    }));
  const record = (card: Card, remembered: boolean, itemId?: string) =>
    setSession((state) => {
      if (state.ledger[card.id]?.day === today) return state;
      return {
        ...state,
        ledger: {
          ...state.ledger,
          [card.id]: reviewFor(remembered, today, sample, itemId),
        },
      };
    });
  const recordGame = (id: string, remembered: boolean) => {
    const card = cards.find((candidate) =>
      candidate.cloze.some((item) => item.id === id),
    );
    if (card) record(card, remembered, id);
  };
  const markRevisited = (list: Card[]) =>
    setSession((state) => ({
      ...state,
      revisited: [
        ...new Set([...state.revisited, ...list.map(({ id }) => id)]),
      ],
    }));
  const finishPractice = () =>
    setSession((state) => ({ ...state, scene: "end", done: 3 }));
  const replayCard = (index: number) => {
    setReplay(index);
    if (missed[index]) markRevisited([missed[index]]);
  };
  const openSentences = (returnTo: Scene) => {
    setSentenceIndex(0);
    setPeek(false);
    sentenceReturn.current = returnTo;
    setScene("sentence");
  };
  const sentenceReturn = useRef<Scene>("entry");
  const chosen = sentenceCards[sentenceIndex];
  const openFree = (game: Game) => {
    setFreeGame(game);
    setFreeReady(true);
    setFreeScore(null);
    setViewKey((key) => key + 1);
  };
  const exitFree = () => {
    setFreeGame(null);
    setFreeScore(null);
  };
  const playing =
    scene === "warmup" || scene === "recall" || scene === "practice";
  const openArcade = scene === "arcade" && freeGame !== null;
  const game = playing ? route[stage] : openArcade ? freeGame : null;
  const seed = day === 6 ? 1213 : 1215;
  const truthCards = (missed.length ? missed : cards).filter(
    (card) => card.truth,
  );
  const truthItems = [
    ...new Map(
      truthCards.map((card) => [card.truth!.id, card.truth!]),
    ).values(),
  ].slice(0, missed.length || 2);
  const firstBoard = missed.map(({ boardLink }) => boardLink);
  const deck = [...content.board].sort(
    (left, right) =>
      Number(firstBoard.includes(right.id)) -
      Number(firstBoard.includes(left.id)),
  );
  const stageTitle = (
    <div className="station-line">
      <span>{playing ? `오늘 정거장 ${stage + 1} / 3` : "자유 오락실"}</span>
      {playing ? (
        <div className="tiny-track" aria-label={`${done}곳 완료`}>
          {route.map((key, index) => (
            <i
              key={key}
              data-step={
                index < done ? "done" : index === stage ? "now" : "next"
              }
            />
          ))}
        </div>
      ) : null}
      <b>{playing ? roles[stage] : freeGame ? games[freeGame].short : ""}</b>
    </div>
  );
  const goBack = () => setScene("entry");

  function warmGame(free = false) {
    const onExit = free ? exitFree : goBack;
    const finish = free ? setFreeScore : warmFinished;
    if (game === "crush")
      return (
        <CrushGame
          grade={content.grade}
          seed={seed}
          difficulty="easy"
          onExit={onExit}
          onDone={(summary) =>
            finish(
              `깬 블록 ${summary.clearedBlocks}개 · 놓친 답 ${summary.misses}개`,
            )
          }
        />
      );
    return (
      <RainGame
        grade={content.grade}
        seed={seed}
        theme={theme}
        difficulty="easy"
        crumb={content.grade}
        onExit={onExit}
        onDone={(summary) => {
          const missedDrops =
            summary.extras.find((item) => item.label === "놓침")?.value ??
            "0방울";
          finish(`맞힌 방울 ${summary.score}개 · 놓침 ${missedDrops}`);
        }}
      />
    );
  }

  const practiceBar = (
    <div className="practice-bar">
      <span>
        {missed.length
          ? `다시 볼 카드 ${missed.length}장`
          : "관련 문장으로 한 번 더"}
      </span>
      {missed.length > 0 && (
        <Button quiet onClick={() => replayCard(0)}>
          놓친 문장 다시 보기
        </Button>
      )}
    </div>
  );
  const fallback =
    practice === "read" || (practice === "truth" && truthItems.length === 0);
  const gameContent = () => {
    if (openArcade)
      return freeScore ? (
        <section className="plain-panel">
          <h2>한 판을 마쳤어요</h2>
          <p>{freeScore}</p>
          <Button onClick={exitFree}>게임 고르기</Button>
        </section>
      ) : freeReady ? (
        <ArcadeReady onPlay={playFree} />
      ) : (
        warmGame(true)
      );
    if (session.ready) return <ArcadeReady onPlay={beginPlay} />;
    if (scene === "warmup") return warmGame();
    if (scene === "recall")
      return (
        <RouteChosungGame
          items={round}
          theme={theme}
          grade={content.grade}
          chapterTitle={content.title}
          onFirst={recordGame}
          onExit={goBack}
          onDone={() =>
            setSession((state) => ({
              ...state,
              scene: "handoff",
              stage: 2,
              done: 2,
            }))
          }
        />
      );
    if (fallback)
      return (
        <section className="plain-panel">
          <h2>같은 문장을 한 번 더 봐요</h2>
          {practiceBar}
          <Button onClick={finishPractice}>루트 마치기</Button>
        </section>
      );
    if (practice === "truth")
      return (
        <>
          <TruthGame
            items={truthItems}
            theme={theme}
            crumb={content.grade}
            onExit={goBack}
            onDone={() => {
              markRevisited(
                missed.filter((card) =>
                  truthItems.some((item) => item.id === card.truth?.id),
                ),
              );
              finishPractice();
            }}
          />
          {practiceBar}
        </>
      );
    if (practice === "board")
      return (
        <>
          <RouteBoardGame
            cards={deck}
            difficulty="easy"
            seed={seed}
            theme={theme}
            crumb={content.grade}
            onExit={goBack}
            onCard={(id) =>
              markRevisited(missed.filter((card) => card.boardLink === id))
            }
            onDone={finishPractice}
          />
          {practiceBar}
        </>
      );
    return (
      <>
        <NextLineGame
          seed={seed}
          crumb={content.grade}
          onExit={goBack}
          onDone={finishPractice}
        />
        {practiceBar}
      </>
    );
  };

  return (
    <div
      className={`student skin-${variant} ${game ? "student-playing" : ""}`}
      data-student-shell=""
      data-scene={scene}
    >
      <StudentBar
        game={Boolean(game)}
        sound={
          !game || session.ready || freeReady || fallback || Boolean(freeScore)
        }
      />
      {game ? (
        <main className="game-main">
          {stageTitle}
          <div
            key={viewKey}
            className={arcade.stage}
            data-game={game}
            data-theme="sky"
            data-student-practice="true"
            data-route-stage=""
          >
            {gameContent()}
          </div>
        </main>
      ) : scene === "sentence" ? (
        <main className="sentence-main">
          <Button quiet onClick={() => setScene(sentenceReturn.current)}>
            {Icon.back} 학습 루트로
          </Button>
          <h1>오늘의 기억</h1>
          <p className="route-muted">
            오늘 문장으로 볼 카드 {sentenceCards.length}장
          </p>
          {chosen ? (
            <section className="sentence-panel" key={chosen.id}>
              <p className="route-muted">{chosen.label}</p>
              <div className={`${fading.root} route-fading`}>
                <FadingAnkiCard
                  student
                  proposition={chosen.proposition}
                  revealed={peek}
                  disabled={false}
                  onReveal={() => setPeek(true)}
                  onSeen={(value) => {
                    record(chosen, value === "3");
                    setPeek(false);
                    setSentenceIndex(0);
                  }}
                />
              </div>
              <Button
                quiet
                disabled={sentenceCards.length < 2}
                onClick={() => {
                  setPeek(false);
                  setSentenceIndex((sentenceIndex + 1) % sentenceCards.length);
                }}
              >
                다른 카드
              </Button>
            </section>
          ) : (
            <section className="plain-panel">
              <h2>오늘 볼 문장을 마쳤어요</h2>
              <Button onClick={() => setScene(sentenceReturn.current)}>
                학습 루트로 돌아가기
              </Button>
            </section>
          )}
        </main>
      ) : scene === "arcade" ? (
        <main className="sentence-main">
          <Button quiet onClick={() => setScene(done === 3 ? "end" : "entry")}>
            {Icon.back} 오늘 공부
          </Button>
          <section className="plain-panel arcade-open">
            <h1>수학 오락실</h1>
            <p>오늘 학습을 마쳐서 오락실이 열렸어요.</p>
            <div className="free-picks">
              {(["rain", "crush"] as const).map((key) => (
                <Button key={key} onClick={() => openFree(key)}>
                  {games[key].name}
                </Button>
              ))}
            </div>
          </section>
        </main>
      ) : (
        <main className="hub">
          <header className="hub-heading">
            <div>
              <p>
                {content.grade} <span>·</span> {content.title}
              </p>
              <h1>
                {scene === "entry"
                  ? "오늘 공부"
                  : scene === "handoff"
                    ? `${roles[stage - 1]}를 마쳤어요`
                    : "오늘 루트를 마쳤어요"}
              </h1>
            </div>
            <span className="day-label">
              {dateLabel(dateOf(day))} {dayName}
            </span>
          </header>
          <div className="hub-layout">
            {look}
            {scene === "entry" ? (
              <section className="lesson-panel">
                <div className="lesson-title">
                  <span>{dayName} 루트</span>
                  <h2>세 정거장을 돌아요</h2>
                </div>
                <dl className="entry-data">
                  <div>
                    <dt>게임으로 볼 카드</dt>
                    <dd>{gameCards.length}장</dd>
                  </div>
                  <div>
                    <dt>문장으로 볼 카드</dt>
                    <dd>{sentenceCount}장</dd>
                  </div>
                  <div>
                    <dt>걸리는 시간</dt>
                    <dd>약 4분</dd>
                  </div>
                </dl>
                <div className="action-row">
                  <Button
                    onClick={() =>
                      allDone
                        ? setScene("arcade")
                        : done === 3
                          ? setScene("end")
                          : done > 0
                            ? setScene("handoff")
                            : move("warmup", 0)
                    }
                  >
                    {allDone
                      ? "자유 오락실 가기"
                      : done === 3
                        ? "루트 결과 보기"
                        : done > 0
                          ? "이어서 하기"
                          : "루트 시작하기"}
                    {Icon.next}
                  </Button>
                  <Button quiet onClick={() => openSentences("entry")}>
                    문장으로 복습하기
                  </Button>
                </div>
              </section>
            ) : scene === "handoff" ? (
              <section className="lesson-panel">
                <p className="result-line">
                  {stage === 1
                    ? session.warm
                    : `${gameReviews.length}장 중 ${good}장을 바로 떠올렸어요.`}
                </p>
                <div className="next-stop">
                  <Art name={route[stage]} />
                  <div>
                    <span>다음 정거장</span>
                    <h2>{games[route[stage]].name}</h2>
                  </div>
                </div>
                {stage === 2 && missed.length > 0 && (
                  <div className="missed-box">
                    <b>굳히기에서 다시 볼 카드 {missed.length}장</b>
                    <p>
                      {missed
                        .map((card) => card.label)
                        .filter(
                          (label, index, all) => all.indexOf(label) === index,
                        )
                        .join(" · ")}
                    </p>
                  </div>
                )}
                <div className="action-row">
                  <Button
                    onClick={() =>
                      move(stage === 1 ? "recall" : "practice", stage)
                    }
                  >
                    {stage === 1 ? "떠올리기로 가기" : "굳히기로 가기"}
                    {Icon.next}
                  </Button>
                </div>
              </section>
            ) : (
              <section className="lesson-panel end-panel">
                <div className="finish-counts">
                  <div>
                    <span>다시 본 카드</span>
                    <b>{session.revisited.length}장</b>
                  </div>
                  <div>
                    <span>이번 주 루트 완료</span>
                    <b>{(day === 6 ? 3 : 1) + 1}일</b>
                  </div>
                </div>
                <div className="due-list">
                  <h2>다음에 만나요</h2>
                  {Object.entries(due)
                    .sort(([left], [right]) => Number(left) - Number(right))
                    .map(([date, count]) => (
                      <div key={date}>
                        <span>{dateLabel(fadingDateOf(Number(date)))}</span>
                        <b>{count}장</b>
                      </div>
                    ))}
                  {Object.keys(due).length === 0 && (
                    <p>오늘 새로 평가한 카드가 없어요.</p>
                  )}
                </div>
                <div className={`end-access ${allDone ? "is-open" : ""}`}>
                  <h2>
                    {allDone ? "수학 오락실이 열렸어요" : "남은 오늘 공부"}
                  </h2>
                  <p>
                    {allDone
                      ? "오늘 학습을 모두 마쳤어요."
                      : `문장으로 볼 카드 ${available.length}장`}
                  </p>
                  {allDone ? (
                    <Button onClick={() => setScene("arcade")}>
                      자유 오락실 가기{Icon.next}
                    </Button>
                  ) : (
                    <Button onClick={() => openSentences("end")}>
                      문장으로 복습하기{Icon.next}
                    </Button>
                  )}
                </div>
              </section>
            )}
          </div>
        </main>
      )}
      {replay !== null &&
        missed[replay] &&
        (() => {
          const card = missed[replay];
          const shown = card.cloze.find(
            (item) => item.id === ledger[card.id].itemId,
          );
          return (
            <ReviewPanel
              title="놓친 문장 다시 보기"
              onClose={() => setReplay(null)}
            >
              <p className="route-muted">
                {replay + 1} / {missed.length}장 · {card.label}
              </p>
              <p className="replay-copy">
                {shown ? (
                  <>
                    <MathText text={shown.before} />
                    <mark>{shown.answer}</mark>
                    <MathText text={shown.after} />
                  </>
                ) : (
                  <MathText text={card.sentences[0]} />
                )}
              </p>
              {replay + 1 < missed.length && (
                <Button onClick={() => replayCard(replay + 1)}>
                  다음 문장
                </Button>
              )}
            </ReviewPanel>
          );
        })()}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <LearningMotionScope>
    <LearningSoundsProvider arcade>
      <App />
    </LearningSoundsProvider>
  </LearningMotionScope>,
);
