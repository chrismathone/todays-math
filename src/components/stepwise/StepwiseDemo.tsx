"use client";

/**
 * 단계별 풀이 — 안내 풀이에서는 방정식의 다음 줄을 직접 쓴다.
 * 하루 30분 흐름 — 구간 다섯을 시간으로 넘어간다(`flow.ts`).
 * 진행 표시는 H1 이름표 줄이 기본, 머리의 «진행 표시»에서 H3 칠판 구석으로 바꿔 본다(원장님 2026-12-07).
 * 기록은 이 화면을 연 동안에만 — DB 저장 없음.
 * 흐름 근거: docs/planning/stepwise-solve-handoff-20261125.md §8(원장님 · Codex 합의) ·
 * 시안 docs/design/mockups/stepwise-flow30-hifi-20261202.html.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { MathText } from "@/components/math/MathText";
import { answerKey, useAnswerKeys } from "@/components/math-srs/useAnswerKeys";
import { EnterKey, NumberKey } from "@/components/math-srs/AnswerKeyCaps";
import { toLatex, type Eq } from "@/lib/stepwise/equation";
import {
  STEP_KIND_LABEL,
  type StepNote,
  type GuidedStep,
  type StepKind,
} from "@/lib/stepwise/generate";
import { CONCEPT_LABEL, type Concept } from "@/lib/stepwise/concept";
import {
  ROLE_LABEL,
  conceptStatus,
  firstTry,
  recordTags,
  roundSeed,
  weakKinds,
  type QuestionRecord,
  type RoundItem,
  type RoundRole,
} from "@/lib/stepwise/round";
import s from "./stepwise.module.css";
import { WORD_KIND_LABEL, type WordItem } from "@/lib/stepwise/word";
import {
  SEGMENTS,
  SEGMENT_LABEL,
  SOLO_COUNT,
  buildFlowItem,
  climb,
  dayNumber,
  nextSegment,
  type Ladder,
  type Segment,
} from "@/lib/stepwise/flow";
import {
  openWritingHint,
  startWriting,
  startWritingTwin,
  stopWritingTwin,
  submitWritten,
  writtenHintLabel,
  type WritingSession,
} from "@/lib/stepwise/writing";
import {
  AiLabel,
  BOARD_FONTS,
  BoardInk,
  GOOGLE_FONTS_HREF,
  Ink,
  type BoardFont,
} from "./boardInk";
import { WritingBoard, WritingEditor } from "./WrittenLines";

const m = (latex: string) => `$${latex}$`;
const eqText = (e: Eq) => m(toLatex(e));

/** 왼쪽 칸 · 교사 기록에 보일 문제 — 개념 문항은 방정식이 아닐 수 있다. */
function sourceOf(item: RoundItem): { label: string; lines: string[] } {
  if (item.type === "concept")
    return { label: item.sourceLabel, lines: item.source };
  if (item.type === "word") return { label: "문제", lines: [item.story] };
  return {
    label: item.type === "findError" ? "이 방정식의 풀이" : "풀 방정식",
    lines: [eqText(item.problem.eq)],
  };
}

interface LoggedItem {
  round: number;
  index: number;
  role: RoundRole;
  item: RoundItem;
  segment: Segment;
}

interface State {
  seed: number;
  /** 흐름에는 바퀴가 없다 — 기록 열쇠를 맞추려고 늘 0. */
  round: number;
  /** 오늘 몇 번째 문항(0부터) — 기록의 itemIndex. */
  index: number;
  item: RoundItem;
  role: RoundRole;
  segment: Segment;
  /** 이 구간에서 몇 번째 문항. */
  segIndex: number;
  ladder: Ladder;
  /** 섞어 오르기에서 푼 활용 수(하루 하나). */
  wordDone: number;
  soloDone: number;
  /** 끝 화면에서 «더 풀기»를 누른 뒤. */
  extra: boolean;
  day: number;
  /** 시연용 «다음 구간» 단추가 앞당긴 시간(ms). */
  offsetMs: number;
  /** 활용 문제에서 지금 묻는 단계(자동 채움은 건너뛴다). */
  step: number;
  writing?: WritingSession;
  picks: number[];
  revealed: boolean;
  shownAt: number;
  firstMs?: number;
  feedback: string;
  phase: "question" | "itemDone" | "dayDone";
  records: QuestionRecord[];
  log: LoggedItem[];
  startedAt: number;
  /** 마지막으로 답한 때 — 연습 시간은 이것으로 센다(그릴 때 시계를 읽지 않는다). */
  lastAt: number;
}

/** 보기를 고르는 여러 단계(활용 문제) — 그 밖은 null. */
function multiSteps(item: RoundItem):
  | {
      autoFilled: boolean;
      answerIndex: number;
      kind?: StepKind;
      /** 고를 것이 없어 채운 줄(보기 하나). */
      forced?: boolean;
    }[]
  | null {
  if (item.type === "word")
    return item.stages.map((g) =>
      g.stage === "solve"
        ? {
            autoFilled: g.autoFilled,
            answerIndex: g.step.answerIndex,
            kind: g.step.kind,
            forced: g.step.choices.length === 1,
          }
        : { autoFilled: false, answerIndex: g.answerIndex },
    );
  return null;
}

function firstAsked(item: RoundItem, from: number) {
  const steps = multiSteps(item);
  if (!steps) return 0;
  let i = from;
  while (i < steps.length && steps[i]!.autoFilled) i++;
  return i;
}

/** 자동 채움 단계를 기록으로 남긴다(성공으로 세지 않는다). */
function autoRecords(
  st: Pick<State, "round" | "index" | "item" | "role">,
  from: number,
  to: number,
): QuestionRecord[] {
  const steps = multiSteps(st.item);
  if (!steps) return [];
  return steps.slice(from, to).map((step, k) => ({
    round: st.round,
    itemIndex: st.index,
    role: st.role,
    kind: step.kind,
    ...recordTags(st.item, step.kind, from + k),
    stepIndex: from + k,
    picks: [],
    answerIndex: step.answerIndex,
    revealed: false,
    autoFilled: true,
    forced: step.forced,
  }));
}

type Carry = Omit<
  State,
  | "item"
  | "role"
  | "step"
  | "picks"
  | "revealed"
  | "shownAt"
  | "feedback"
  | "phase"
  | "firstMs"
  | "writing"
>;

function writingRecordsFor(
  st: Pick<State, "round" | "index" | "role" | "item">,
  writing: WritingSession,
  from = 0,
): QuestionRecord[] {
  return writing.records.slice(from).map((record) => ({
    round: st.round,
    itemIndex: st.index,
    role: st.role,
    ...record,
    ...recordTags(st.item, record.kind),
    picks: [],
    answerIndex: -1,
    revealed: record.written?.shown ?? false,
  }));
}

type WritingAction =
  { type: "submit"; value: string } | { type: "hint" | "startTwin" | "stop" };

function updateWriting(st: State, action: WritingAction): State {
  if (st.phase !== "question" || !st.writing) return st;
  const current = st.writing;
  const writing =
    action.type === "submit"
      ? submitWritten(current, action.value)
      : action.type === "hint"
        ? openWritingHint(current)
        : action.type === "startTwin"
          ? startWritingTwin(current)
          : stopWritingTwin(current);
  if (current === writing) return st;
  const added = writingRecordsFor(st, writing, current.records.length);
  return {
    ...st,
    writing,
    phase: writing.phase === "done" ? "itemDone" : "question",
    records: added.length ? [...st.records, ...added] : st.records,
    lastAt: Date.now(),
  };
}

function enterItem(prev: Carry): State {
  const seed = roundSeed(prev.seed, prev.round, prev.index);
  const { item, role } = buildFlowItem(
    {
      segment: prev.segment,
      segIndex: prev.segIndex,
      level: prev.ladder.level,
      wordDone: prev.wordDone,
      extra: prev.extra,
    },
    seed,
    prev.records,
    prev.day,
  );
  const writing =
    item.type === "guided" ? startWriting(item, seed + 1) : undefined;
  const step = firstAsked(item, 0);
  const base = { ...prev, item, role, step: 0 };
  return {
    ...prev,
    item,
    role,
    step,
    picks: [],
    revealed: false,
    shownAt: Date.now(),
    feedback: "",
    phase: writing?.phase === "done" ? "itemDone" : "question",
    writing,
    records: [
      ...prev.records,
      ...(writing
        ? writingRecordsFor(base, writing)
        : autoRecords(base, 0, step)),
    ],
    log: [
      ...prev.log,
      {
        round: prev.round,
        index: prev.index,
        role,
        item,
        segment: prev.segment,
      },
    ],
  };
}

function freshState(seed: number): State {
  const now = Date.now();
  return enterItem({
    seed,
    round: 0,
    index: 0,
    segment: "warmup",
    segIndex: 0,
    ladder: { level: 1, streak: 0 },
    wordDone: 0,
    soloDone: 0,
    extra: false,
    day: dayNumber(now),
    offsetMs: 0,
    records: [],
    log: [],
    startedAt: now,
    lastAt: now,
  });
}

/** 오늘 연습한 분 — 시연 단추가 앞당긴 만큼 더한다. */
const minutesOf = (
  st: Pick<State, "startedAt" | "offsetMs">,
  now = Date.now(),
) => (now - st.startedAt + st.offsetMs) / 60000;

const mineOf = (st: Pick<State, "records" | "round" | "index">) =>
  st.records.filter(
    (r) =>
      r.round === st.round &&
      r.itemIndex === st.index &&
      !r.autoFilled &&
      !r.written?.twin,
  );

/** 문항을 마친 뒤 — 단 오름 · 활용 수를 셈하고, 시간이 된 구간의 다음 문항으로(30분이 지났으면 끝 화면). */
function finishItem(prev: State): State {
  let ladder = prev.ladder;
  if (
    (prev.segment === "core" || prev.segment === "mixed") &&
    (prev.role === "full" || prev.role === "focused")
  ) {
    const mine = mineOf(prev);
    ladder = climb(ladder, mine.length > 0 && mine.every(firstTry));
  }
  const wordDone =
    prev.wordDone +
    (prev.segment === "mixed" && prev.item.type === "word" ? 1 : 0);
  const soloDone = prev.soloDone + (prev.segment === "solo" ? 1 : 0);
  const seg = nextSegment(prev.segment, minutesOf(prev), soloDone, prev.extra);
  if (seg === "end")
    return { ...prev, ladder, wordDone, soloDone, phase: "dayDone" };
  return enterItem({
    ...prev,
    ladder,
    wordDone,
    soloDone,
    segment: seg,
    segIndex: seg === prev.segment ? prev.segIndex + 1 : 0,
    index: prev.index + 1,
  });
}

/** 지금 물음의 보기 수 · 정답 번호 · 단계 종류. */
function current(st: State): {
  answerIndex: number;
  count: number;
  kind?: StepKind;
} {
  const it = st.item;
  if (it.type === "guided") {
    throw new Error("줄 쓰기에는 보기가 없어요.");
  }
  if (it.type === "word") {
    const g = it.stages[st.step]!;
    return g.stage === "solve"
      ? {
          answerIndex: g.step.answerIndex,
          count: g.step.choices.length,
          kind: g.step.kind,
        }
      : { answerIndex: g.answerIndex, count: g.choices.length };
  }
  if (it.type === "findError")
    return {
      answerIndex: it.answerIndex,
      count: it.lines.length,
      kind: it.kind,
    };
  if (it.type === "why")
    return {
      answerIndex: it.answerIndex,
      count: it.choices.length,
      kind: it.kind,
    };
  return { answerIndex: it.answerIndex, count: it.choices.length };
}

function wrongFeedback(st: State, pick: number): string {
  const it = st.item;
  if (it.type === "findError")
    return "그 줄은 바로 앞 줄에서 바르게 이어졌어요. 줄마다 앞 줄과 비교해 보세요.";
  if (it.type === "why")
    return "그렇게 하면 아랫줄이 나오지 않아요. 무엇이 없어졌는지 보세요.";
  if (it.type === "concept")
    return it.choices[pick]!.reason ?? "다시 생각해 보세요.";
  if (it.type === "word") {
    const g = it.stages[st.step]!;
    return (
      (g.stage === "solve"
        ? g.step.choices[pick]!.reason
        : g.choices[pick]!.reason) ?? "다시 생각해 보세요."
    );
  }
  return "이 값을 x에 넣어 보세요. 양변이 같아지지 않아요.";
}

/** 진행 표시 — H1 이름표 줄(기본) · H3 칠판 구석의 차례(원장님 2026-12-07 «h1 기본, 드랍다운에 h3»). */
type Display = "h1" | "h3";

export function StepwiseDemo({ initialSeed }: { initialSeed: number }) {
  const [st, setSt] = useState<State>(() => freshState(initialSeed));
  const [view, setView] = useState<"student" | "teacher">("student");
  const [board, setBoard] = useState<Board>("chalk");
  // 원장님 2026-12-14 «h3이 좋을듯» — 진행 표시의 기본은 칠판 구석(H3). H1 이름표 줄은 고르기에 남겨요.
  const [display, setDisplay] = useState<Display>("h3");
  const fontId = useSyncExternalStore(subscribeFont, readFont, () => "default");
  const font = BOARD_FONTS.find((f) => f.id === fontId) ?? BOARD_FONTS[0]!;
  const pickFont = useCallback((id: string) => writeFont(id), []);
  const [announce, setAnnounce] = useState("");
  const writingView =
    view === "student" && st.phase !== "dayDone" && Boolean(st.writing);
  const scope = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLElement>(null);
  const lastAction = useRef(0);
  useAnswerKeys(scope);

  useLayoutEffect(() => {
    // 긴 보기 화면에서 넘어와도 판의 문제부터 보여요.
    // 폰에서는 머리의 시연 도구(판 · 보기 · 글꼴)를 위로 밀어 두고 진행 줄과 두 판이 화면을 채워요
    // (원장님 2026-12-13 «처음부터 칠판을 좀 여유롭게» — 시연 도구가 폰 칠판을 160px 로 줄였다).
    if (!writingView) return;
    const narrow = window.matchMedia?.("(max-width: 720px)").matches;
    (narrow ? body.current : scope.current)?.scrollIntoView?.({
      block: "start",
    });
  }, [writingView]);

  const choose = useCallback((pick: number) => {
    if (Date.now() - lastAction.current < 250) return;
    lastAction.current = Date.now();
    setSt((prev) => {
      if (
        prev.phase !== "question" ||
        prev.writing ||
        prev.revealed ||
        prev.picks.includes(pick)
      )
        return prev;
      const cur = current(prev);
      const picks = [...prev.picks, pick];
      const firstMs = prev.firstMs ?? Date.now() - prev.shownAt;
      // 혼자 풀기 — 첨삭 없이 고른 것을 남기고 바로 다음 문항(맞고 틀림은 넷을 다 푼 뒤에)
      if (prev.segment === "solo") {
        setAnnounce("다음 문항으로 넘어갑니다.");
        return finishItem(soloRecord({ ...prev, picks, firstMs }));
      }
      if (pick === cur.answerIndex) {
        setAnnounce("맞았어요.");
        return advance({ ...prev, picks, firstMs }, false);
      }
      const revealed = picks.length >= 2;
      const feedback = wrongFeedback(prev, pick);
      setAnnounce(
        revealed ? "풀이를 확인해 보세요." : feedback.replace(/\$/g, ""),
      );
      return { ...prev, picks, firstMs, revealed, feedback };
    });
  }, []);

  const reveal = useCallback(() => {
    setSt((prev) =>
      prev.phase === "question" && prev.segment !== "solo"
        ? { ...prev, revealed: true, feedback: "" }
        : prev,
    );
    setAnnounce("풀이를 열었어요.");
  }, []);

  const understood = useCallback(() => {
    setSt((prev) =>
      prev.phase === "question" && prev.revealed ? advance(prev, true) : prev,
    );
  }, []);

  const next = useCallback(() => {
    setSt((prev) => (prev.phase === "itemDone" ? finishItem(prev) : prev));
  }, []);
  const write = useCallback((action: WritingAction) => {
    setSt((prev) => updateWriting(prev, action));
  }, []);

  /** 끝 화면의 «더 풀기» — 섞어 오르기부터 다시 이어 간다. */
  const more = useCallback(() => {
    setSt((prev) =>
      prev.phase === "dayDone"
        ? enterItem({
            ...prev,
            extra: true,
            segment: "mixed",
            segIndex: 0,
            index: prev.index + 1,
          })
        : prev,
    );
  }, []);

  /** 시연만 — 30분을 기다리지 않고 지금 구간의 끝으로 시간을 앞당겨 다음 구간을 띄운다. */
  const skipSegment = useCallback(() => {
    setSt((prev) => {
      if (prev.phase === "dayDone" || prev.extra) return prev;
      const end = SEGMENTS.find((x) => x.id === prev.segment)!.endMin;
      const now = Date.now();
      const offsetMs =
        prev.offsetMs + Math.max(0, end * 60000 - minutesOf(prev, now) * 60000);
      const soloDone = prev.segment === "solo" ? SOLO_COUNT : prev.soloDone;
      const moved = { ...prev, offsetMs, soloDone, lastAt: now };
      const seg = nextSegment(prev.segment, minutesOf(moved, now), soloDone);
      // 손대지 않은 문항은 기록에서 뺀다(교사 보기에 «진행 중»으로 남지 않게)
      const touched = mineOf(prev).length > 0;
      const log = touched ? prev.log : prev.log.slice(0, -1);
      if (seg === "end") return { ...moved, log, phase: "dayDone" };
      return enterItem({
        ...moved,
        log,
        segment: seg,
        segIndex: 0,
        index: prev.index + 1,
      });
    });
  }, []);

  const restart = useCallback(() => {
    setSt(() => freshState(Date.now() % 100000));
    setView("student");
  }, []);

  // 새 물음이 뜨면 첫 보기로 포커스 — 키보드만으로 이어 간다.
  useEffect(() => {
    if (view !== "student") return;
    const el = scope.current?.querySelector<HTMLButtonElement>(
      st.phase === "question" &&
        !st.revealed &&
        st.writing?.phase !== "twinReady"
        ? "[data-answer-control]:not(:disabled)"
        : "[data-primary]",
    );
    el?.focus({ preventScroll: true });
  }, [st.index, st.step, st.phase, st.revealed, st.writing?.phase, view]);

  return (
    <div
      className={`${s.root} ${writingView ? s.writingRoot : ""}`}
      ref={scope}
    >
      {/* 시안에서만 — 손글씨 글꼴 후보를 Google Fonts 에서 읽는다(정식 화면은 글꼴 파일을 저장소에) */}
      <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      <header className={s.top}>
        <div className={s.brand}>
          오늘 수학 <span className={s.proto}>단계별 풀이 · 시안</span>
        </div>
        <div className={s.topTools}>
          <label className={s.displayPick}>
            <span>진행 표시</span>
            <select
              className={s.displaySelect}
              value={display}
              onChange={(e) => setDisplay(e.target.value as Display)}
            >
              <option value="h1">H1 이름표 줄</option>
              <option value="h3">H3 칠판 구석</option>
            </select>
          </label>
          <div className={s.switch} aria-label="판 고르기">
            <button
              type="button"
              className={s.switchButton}
              aria-pressed={board === "chalk"}
              onClick={() => setBoard("chalk")}
            >
              칠판
            </button>
            <button
              type="button"
              className={s.switchButton}
              aria-pressed={board === "white"}
              onClick={() => setBoard("white")}
            >
              화이트보드
            </button>
          </div>
          <div className={s.switch} aria-label="보기 전환">
            <button
              type="button"
              className={s.switchButton}
              aria-pressed={view === "student"}
              onClick={() => setView("student")}
            >
              학생 연습
            </button>
            <button
              type="button"
              className={s.switchButton}
              aria-pressed={view === "teacher"}
              onClick={() => setView("teacher")}
            >
              선생님 보기
            </button>
          </div>
        </div>
      </header>
      <FontList fontId={fontId} onPick={pickFont} />
      <main className={s.body} ref={body}>
        {view === "teacher" ? (
          <Teacher st={st} />
        ) : (
          <>
            {display === "h1" && <SegRow st={st} />}
            {st.phase === "dayDone" ? (
              <DayEnd st={st} board={board} font={font} onMore={more} />
            ) : (
              <ItemView
                st={st}
                board={board}
                font={font}
                corner={display === "h3"}
                onChoose={choose}
                onReveal={reveal}
                onUnderstood={understood}
                onNext={next}
                onWrite={write}
              />
            )}
          </>
        )}
      </main>
      <footer className={s.bottom}>
        <button
          type="button"
          className={s.bottomButton}
          onClick={skipSegment}
          disabled={st.phase === "dayDone" || st.extra}
        >
          다음 구간으로(시연)
        </button>
        <button type="button" className={s.bottomButton} onClick={restart}>
          처음부터
        </button>
      </footer>
      <div className={s.sr} role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}

/** 혼자 풀기의 한 번 고름 — 첨삭 · 다시 고르기 없이 첫 선택만 남긴다. */
function soloRecord(prev: State): State {
  const cur = current(prev);
  const it = prev.item;
  const rec: QuestionRecord = {
    round: prev.round,
    itemIndex: prev.index,
    role: prev.role,
    kind: cur.kind,
    ...recordTags(it, cur.kind, multiSteps(it) ? prev.step : undefined),
    stepIndex: multiSteps(it) ? prev.step : undefined,
    picks: prev.picks,
    answerIndex: cur.answerIndex,
    revealed: false,
    autoFilled: false,
    firstMs: prev.firstMs,
  };
  return { ...prev, records: [...prev.records, rec], lastAt: Date.now() };
}

/** 맞혔거나(revealed=false) 풀이를 보고 이해했을 때 — 기록을 남기고 다음 단계 · 문항으로. */
function advance(prev: State, viaReveal: boolean): State {
  const cur = current(prev);
  const it = prev.item;
  const rec: QuestionRecord = {
    round: prev.round,
    itemIndex: prev.index,
    role: prev.role,
    kind: cur.kind,
    ...recordTags(it, cur.kind, multiSteps(it) ? prev.step : undefined),
    stepIndex: multiSteps(it) ? prev.step : undefined,
    picks: prev.picks,
    answerIndex: cur.answerIndex,
    revealed: viaReveal,
    autoFilled: false,
    firstMs: prev.firstMs,
  };
  const records = [...prev.records, rec];
  prev = { ...prev, lastAt: Date.now() };
  const steps = multiSteps(it);
  if (steps) {
    const nextStep = firstAsked(it, prev.step + 1);
    const withAuto = [
      ...records,
      ...autoRecords(prev, prev.step + 1, nextStep),
    ];
    if (nextStep < steps.length)
      return {
        ...prev,
        records: withAuto,
        step: nextStep,
        picks: [],
        revealed: false,
        feedback: "",
        firstMs: undefined,
        shownAt: Date.now(),
      };
    return {
      ...prev,
      records: withAuto,
      step: steps.length,
      phase: "itemDone",
      feedback: "",
      revealed: false,
    };
  }
  return { ...prev, records, phase: "itemDone", feedback: "", revealed: false };
}

const SEG_ORDER: readonly Segment[] = SEGMENTS.map((x) => x.id);

/** 구간마다 끝났나 · 지금인가. 끝 화면이면 다섯 다 끝, «더 풀기» 뒤에는 섞어 오르기만 지금. */
function segStates(st: State): ("done" | "on" | "next")[] {
  if (st.phase === "dayDone") return SEG_ORDER.map(() => "done");
  if (st.extra) return SEG_ORDER.map((id) => (id === "mixed" ? "on" : "done"));
  const cur = SEG_ORDER.indexOf(st.segment);
  return SEG_ORDER.map((_, i) =>
    i < cur ? "done" : i === cur ? "on" : "next",
  );
}

/**
 * H1 이름표 줄 — 진행 줄 자리에 구간 이름 다섯과 마디 막대. 막대 폭은 구간의 분(5 · 8 · 8 · 6 · 3).
 * 마디는 구간이 끝나야 칠해진다(구간 안에서 차오르지 않는다 — 시계처럼 읽히지 않게).
 */
function SegRow({ st }: { st: State }) {
  const states = segStates(st);
  const cur = states.indexOf("on");
  return (
    <ol className={s.segRow} aria-label="오늘의 차례">
      {SEGMENTS.map((seg, i) => {
        const width = seg.endMin - (i === 0 ? 0 : SEGMENTS[i - 1]!.endMin);
        return (
          <li
            key={seg.id}
            className={`${s.seg} ${states[i] === "done" ? s.segDone : states[i] === "on" ? s.segOn : ""}`}
            style={{ flexGrow: width }}
            aria-current={i === cur ? "step" : undefined}
          >
            <span className={s.segName}>{seg.label}</span>
            <span className={s.segBar} aria-hidden="true" />
          </li>
        );
      })}
    </ol>
  );
}

/**
 * H3 칠판 구석의 차례 — 왼쪽 판 오른쪽 아래에 분필로 «오늘 할 것». 끝난 구간은 긋고, 지금 구간은 노란 동그라미.
 * 판의 맨 끝 줄로 둔다(풀이 줄이 길면 그 아래로 밀린다 — 겹치지 않는다).
 */
function Corner({ st }: { st: State }) {
  const states = segStates(st);
  const solo =
    st.segment === "solo" && !st.extra
      ? ` ${st.soloDone + 1}/${SOLO_COUNT}`
      : "";
  return (
    <div className={s.corner} role="group" aria-label="오늘 할 것">
      <span className={s.cornerTitle}>오늘 할 것</span>
      {SEGMENTS.map((seg, i) =>
        states[i] === "done" ? (
          <span key={seg.id} className={s.cornerDone}>
            {seg.label}
          </span>
        ) : states[i] === "on" ? (
          <span key={seg.id} className={s.cornerOn} aria-current="step">
            <span>
              {seg.label}
              {seg.id === "solo" ? solo : ""}
            </span>
          </span>
        ) : (
          <span key={seg.id} className={s.cornerNext}>
            {seg.label}
          </span>
        ),
      )}
    </div>
  );
}

type Board = "chalk" | "white";
const FONT_KEY = "stepwise.boardFont";
const FONT_EVENT = "stepwise-board-font";
/** 고른 글꼴 — 이 브라우저에만 기억한다(저장소를 못 써도 이 화면을 연 동안은 유지). */
let fontMemory: string | null = null;
function readFont(): string {
  if (fontMemory) return fontMemory;
  try {
    const saved = localStorage.getItem(FONT_KEY);
    if (saved && BOARD_FONTS.some((f) => f.id === saved)) return saved;
  } catch {
    /* 저장소를 못 쓰면 기본 */
  }
  return "default";
}
function writeFont(id: string) {
  fontMemory = id;
  try {
    localStorage.setItem(FONT_KEY, id);
  } catch {
    /* 무시 */
  }
  window.dispatchEvent(new Event(FONT_EVENT));
}
function subscribeFont(cb: () => void) {
  window.addEventListener(FONT_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(FONT_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** 판 글씨의 글꼴 — 손글씨면 앱 글꼴을 뒤에 둔다(없는 글자 대비). */
function fontStyle(
  font: BoardFont | undefined,
): React.CSSProperties | undefined {
  return font?.family
    ? { fontFamily: `${font.family}, var(--font-pretendard), sans-serif` }
    : undefined;
}

/** 왼쪽 글꼴 목록 — 누르면 판과 보기 칠판의 글씨가 바뀐다. */
function FontList({
  fontId,
  onPick,
}: {
  fontId: string;
  onPick: (id: string) => void;
}) {
  return (
    <nav className={s.fontList} aria-label="칠판 글꼴">
      <p className={s.fontListTitle}>칠판 글꼴</p>
      {BOARD_FONTS.map((f) => (
        <button
          key={f.id}
          type="button"
          className={s.fontButton}
          aria-pressed={f.id === fontId}
          onClick={() => onPick(f.id)}
        >
          <span className={s.fontSample} style={fontStyle(f)}>
            2x + 4 = 19
          </span>
          <span className={s.fontName}>{f.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** 판에 쓰는 시간 — 글이 길수록 길게, 그래도 기다리게 하지 않는다(0.3 ~ 1.1초). */
/** 한 줄을 쓰는 시간 — 글자 수에 비례(0.3 ~ 1.1초). */
function writeMs(text: string): number {
  const len = text.replace(/\$|\\[a-z]+|[{}\s]/g, "").length;
  return Math.min(1100, Math.max(300, len * 45));
}

function writeStyle(text: string, delayMs = 0): React.CSSProperties {
  return {
    animationDuration: `${writeMs(text)}ms`,
    animationDelay: `${delayMs}ms`,
  };
}

/**
 * 판에 글을 줄 순서대로 쓴다(원장님 2026-11-27 «모든 줄이 한번에 하지 말고 줄 순서대로»).
 * 접힌 줄의 실제 위치를 재서, 윗줄을 다 쓴 뒤 다음 줄을 왼쪽부터 드러낸다.
 */
function WriteLines({
  className,
  text,
  delayMs = 0,
  children,
}: {
  className?: string;
  /** 쓸 글 — children 이 있으면 다시 쓰기의 열쇠로만 써요. */
  text: string;
  delayMs?: number;
  /** 여러 줄을 한 덩어리로 — 윗줄(접힌 줄까지)을 다 쓴 뒤 아랫줄을 써요. */
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const box = el.getBoundingClientRect();
    // 글자 상자만 모은다 — 감싼 div · KaTeX 받침 상자는 두 줄에 걸쳐 있어 두 줄을 한 줄로 묶어 버린다
    // (원장님 2026-12-14 «한번에 생기게하지말고 윗줄부터 순서대로» — 접힌 둘째 줄이 첫 줄과 같이 써졌다).
    const range = document.createRange();
    const glyphs: DOMRect[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim() || n.parentElement?.closest(".katex-mathml"))
        continue;
      range.selectNodeContents(n);
      glyphs.push(...Array.from(range.getClientRects()));
    }
    // 글자 상자를 줄로 묶는다 — 세로로 겹치면 같은 줄
    const rows: { top: number; bottom: number; right: number }[] = [];
    for (const r of glyphs) {
      if (r.width === 0 || r.height === 0) continue;
      const top = r.top - box.top;
      const bottom = r.bottom - box.top;
      const right = r.right - box.left;
      const row = rows.find((w) => top < w.bottom - 2 && bottom > w.top + 2);
      if (row) {
        row.top = Math.min(row.top, top);
        row.bottom = Math.max(row.bottom, bottom);
        row.right = Math.max(row.right, right);
      } else rows.push({ top, bottom, right });
    }
    if (rows.length === 0) return;
    rows.sort((a, b) => a.top - b.top);
    const W = box.width + 4;
    // 줄 k 의 경계 — 위는 윗줄과의 가운데, 아래는 다음 줄과의 가운데
    const edge = (k: number) =>
      k <= 0
        ? -6
        : k >= rows.length
          ? box.height + 6
          : (rows[k - 1]!.bottom + rows[k]!.top) / 2;
    const shape = (k: number, x: number) =>
      `polygon(-6px -6px, ${W}px -6px, ${W}px ${edge(k)}px, ${x}px ${edge(k)}px, ${x}px ${edge(k + 1)}px, -6px ${edge(k + 1)}px)`;
    const durs = rows.map((r) =>
      Math.max(260, Math.min(1100, (r.right / Math.max(1, box.width)) * 1000)),
    );
    const total = durs.reduce((a, b) => a + b, 0);
    const frames: Keyframe[] = [];
    let t = 0;
    rows.forEach((r, k) => {
      frames.push({
        offset: t / total,
        clipPath: shape(k, -6),
        easing: "steps(16, end)",
      });
      t += durs[k]!;
      frames.push({ offset: t / total, clipPath: shape(k, r.right + 4) });
    });
    frames[frames.length - 1]!.clipPath = shape(rows.length - 1, W);
    const anim = el.animate(frames, {
      duration: total,
      delay: delayMs,
      fill: "backwards",
    });
    return () => anim.cancel();
  }, [text, delayMs]);
  return (
    <div ref={ref} className={className}>
      {children ?? <Ink text={text} />}
    </div>
  );
}

interface ItemProps {
  st: State;
  board?: Board;
  font?: BoardFont;
  /** H3 — 왼쪽 판 구석에 오늘의 차례. */
  corner?: boolean;
  onChoose: (i: number) => void;
  onReveal: () => void;
  onUnderstood: () => void;
  onNext: () => void;
  onWrite: (action: WritingAction) => void;
}

function ItemView(p: ItemProps) {
  const { st } = p;
  const it = st.item;
  const src = sourceOf(it);
  const { writing } = st;
  const font = p.font ?? BOARD_FONTS[0]!;
  // 혼자 풀기 — 판에는 문제만(풀이 줄 · 마무리 없음)
  const solo = st.segment === "solo";
  return (
    <div className={`${s.workspace} ${writing ? s.writingWorkspace : ""}`}>
      <aside className={s.source}>
        <div
          className={`${s.board} ${p.board === "white" ? s.boardWhite : s.boardChalk} ${it.type === "word" ? s.wordBoard : ""}`}
          style={fontStyle(p.font)}
        >
          <BoardInk font={font}>
            {writing ? (
              <WritingBoard session={writing} font={font} />
            ) : (
              <>
                <span className={s.sourceLabel}>{src.label}</span>
                {src.lines.map((line, i) => (
                  <WriteLines
                    key={`${st.round}-${st.index}-${i}`}
                    className={it.type === "word" ? s.story : s.question}
                    text={line}
                    delayMs={i * 250}
                  />
                ))}
              </>
            )}
            {!solo && it.type === "word" && <WordTrail st={st} item={it} />}
            {it.type === "concept" && it.lines && (
              <ol className={s.trailList} aria-label="풀이">
                {it.lines.map((line, i) => (
                  <li key={`${st.round}-${st.index}-${i}`} className={s.line}>
                    <span className={s.mark} />
                    {line === "?" && st.phase !== "itemDone" ? (
                      <span className={s.blankLine} aria-label="고를 줄">
                        ?
                      </span>
                    ) : (
                      <span
                        className={`${s.lineMath} ${s.write}`}
                        style={writeStyle(line, i * 300)}
                      >
                        {line === "?" ? (
                          <span className={s.circled}>
                            <Ink text={it.choices[it.answerIndex]!.text} />
                          </span>
                        ) : (
                          <Ink text={line} />
                        )}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}
            {st.phase === "itemDone" && <BoardFinish st={st} />}
            {p.corner && <Corner st={st} />}
          </BoardInk>
        </div>
        <div
          className={`${s.tray} ${p.board === "white" ? s.boardWhite : s.boardChalk}`}
          aria-hidden="true"
        />
      </aside>
      <section
        className={`${s.panel} ${s.board} ${s.questionBoard} ${p.board === "white" ? s.boardWhite : s.boardChalk} ${it.type === "word" ? s.wordBoard : ""}`}
        style={fontStyle(p.font)}
        aria-label="지금 물음"
      >
        <BoardInk font={p.font ?? BOARD_FONTS[0]!}>
          {st.phase === "itemDone" ? (
            <ItemDone {...p} />
          ) : writing?.phase === "twinReady" ? (
            <div className={`${s.actions} ${s.actionsEnd}`}>
              <button
                type="button"
                className={`${s.button} ${s.primary}`}
                data-primary=""
                onClick={() => p.onWrite({ type: "startTwin" })}
              >
                쌍둥이 문제 풀기
              </button>
            </div>
          ) : writing ? (
            <WritingEditor
              key={st.index}
              session={writing}
              font={font}
              onSubmit={(value) => p.onWrite({ type: "submit", value })}
              onHint={() => p.onWrite({ type: "hint" })}
              onStop={() => p.onWrite({ type: "stop" })}
            />
          ) : (
            <Question {...p} />
          )}
        </BoardInk>
      </section>
    </div>
  );
}

/** 마친 문항의 결과 — 물은 단계 수 · 처음 선택 정답 수. */
function doneSummary(st: State): string {
  const mine = mineOf(st);
  if (st.writing) return "풀이를 마쳤어요";
  const first = mine.filter(firstTry).length;
  const n = mine.length;
  if (st.item.type === "word" && n > 1) {
    if (first === n) return `${n}단계 모두 한 번에 맞혔어요`;
    if (first === 0)
      return mine.some((r) => r.revealed)
        ? `${n}단계 모두 다시 생각해서 마쳤어요`
        : `${n}단계 모두 다시 골라서 맞혔어요`;
    return `${n}단계 중 ${first}단계를 한 번에 맞혔어요`;
  }
  if (first === n && n > 0) return "한 번에 맞혔어요";
  return mine.some((r) => r.revealed)
    ? "풀이를 보고 마쳤어요"
    : "다시 골라서 맞혔어요";
}

/** 문항을 마치면 판에 마무리를 쓴다 — 아직 판에 없는 답 · 까닭, 그리고 맨 아래 결과 한 줄(원장님 2026-11-26 «칠판에 마무리»). */
function BoardFinish({ st }: { st: State }) {
  const it = st.item;
  let body: React.ReactNode = null;
  if (it.type === "answer")
    body = (
      <ol className={s.trailList} aria-label="풀이">
        {it.solution.map((l, i) => (
          <NoteLine
            key={i}
            note={it.solutionNotes[i]}
            eq={l}
            circled={i === it.solution.length - 1}
            delayMs={it.solution
              .slice(0, i)
              .reduce((t, e, k) => t + noteLineMs(it.solutionNotes[k], e), 0)}
          />
        ))}
      </ol>
    );
  else if (it.type === "findError")
    body = (
      <div className={s.boardNote}>
        <div className={s.write} style={writeStyle(it.reason)}>
          <span className={s.circled}>{it.answerIndex + 1}번 줄</span>{" "}
          <Ink text={it.reason} />
        </div>
      </div>
    );
  else if (it.type === "why")
    body = (
      <div className={s.boardNote}>
        <div className={s.write}>
          <Ink text={eqText(it.before)} />
        </div>
        <div className={s.write} style={writeStyle("", 300)}>
          <span className={s.circled}>
            <Ink text={it.choices[it.answerIndex]!.text} />
          </span>
        </div>
        <div className={s.write} style={writeStyle("", 600)}>
          <Ink text={eqText(it.after)} />
        </div>
      </div>
    );
  else if (it.type === "concept" && !it.lines)
    body = (
      <div className={s.boardNote}>
        <div className={s.write}>
          <span className={s.circled}>
            <Ink text={it.choices[it.answerIndex]!.text} />
          </span>
        </div>
        {/* 대입은 동그라미 친 보기에 두 쪽 값이 이미 있다 — 첫 줄(값)은 되풀이하지 않는다 */}
        <ExplainLines
          lines={it.form === "substitute" ? it.explain.slice(1) : it.explain}
          delayMs={300}
        />
      </div>
    );
  else if (it.type === "concept")
    body = (
      <div className={s.boardNote}>
        <ExplainLines lines={it.explain} />
      </div>
    );
  return <>{body}</>;
}

/**
 * 판에 적는 설명 여러 줄 — 한꺼번에 생기지 않고 윗줄부터 차례로(원장님 2026-12-14 «한번에 생기게하지말고
 * 윗줄부터 순서대로» · 11-27 과 같은 뜻). 접혀서 두 줄이 된 문장도 윗줄을 다 쓴 뒤 아랫줄을 써요.
 */
function ExplainLines({
  lines,
  delayMs = 0,
}: {
  lines: readonly string[];
  delayMs?: number;
}) {
  return (
    <WriteLines
      className={s.explainLines}
      text={lines.join("\n")}
      delayMs={delayMs}
    >
      {lines.map((line, i) => (
        <div key={i}>
          <Ink text={line} />
        </div>
      ))}
    </WriteLines>
  );
}

/** 풀이 한 줄 — 쓴 규칙 · 한 일, 그 아래 식. 실제 풀이처럼. */
/** 풀이 한 줄(규칙 줄 → 식 줄)을 다 쓰는 시간. */
function noteLineMs(note: StepNote | undefined, eq: Eq): number {
  return (note ? writeMs(note.rule + note.act) : 0) + writeMs(toLatex(eq));
}

function NoteLine({
  note,
  eq,
  mark,
  tone,
  circled,
  auto,
  delayMs = 0,
}: {
  /** 여러 줄을 한꺼번에 판에 올릴 때 — 윗줄을 다 쓴 뒤에 이 줄을 써요. */
  delayMs?: number;
  note?: StepNote;
  eq: Eq;
  mark?: string;
  tone?: string;
  /** 마지막 답 — 노란 분필 동그라미. */
  circled?: boolean;
  /** 학생이 고르지 않고 프로그램이 적어 준 줄 — «AI 작성» 라벨. */
  auto?: boolean;
}) {
  return (
    <li className={s.line}>
      <span className={`${s.mark} ${tone ?? ""}`}>{mark ?? ""}</span>
      <div className={s.lineBody}>
        {note && (
          <span
            className={`${s.stepNote} ${s.write}`}
            style={writeStyle(note.rule + note.act, delayMs)}
          >
            {auto && <AiLabel />}
            <span className={s.rule}>{note.rule}</span> <Ink text={note.act} />
          </span>
        )}
        <span
          className={`${s.lineMath} ${s.write}`}
          style={writeStyle(
            toLatex(eq),
            delayMs + (note ? writeMs(note.rule + note.act) : 0),
          )}
        >
          {circled ? (
            <span className={s.circled}>
              <Ink text={eqText(eq)} />
            </span>
          ) : (
            <Ink text={eqText(eq)} />
          )}
        </span>
      </div>
    </li>
  );
}

/** 글로 쓴 한 줄(활용 문제의 x로 나타내기 · 식 세우기 · 답) — 이름표 칩, 그 아래 글. */
function TextLine({
  title,
  text,
  mark,
  tone,
  circled,
}: {
  title: string;
  text: string;
  mark?: string;
  tone?: string;
  circled?: boolean;
}) {
  return (
    <li className={s.line}>
      <span className={`${s.mark} ${tone ?? ""}`}>{mark ?? ""}</span>
      <div className={s.lineBody}>
        <span className={`${s.stepNote} ${s.write}`}>
          <span className={s.rule}>
            <Ink text={title} />
          </span>
        </span>
        {text.split("\n").map((row, r, rows) => (
          <span
            key={r}
            className={`${s.lineMath} ${s.write}`}
            style={writeStyle(
              row,
              300 + rows.slice(0, r).reduce((t, x) => t + writeMs(x), 0),
            )}
          >
            {circled ? (
              <span className={s.circled}>
                <Ink text={row} />
              </span>
            ) : (
              <Ink text={row} />
            )}
          </span>
        ))}
      </div>
    </li>
  );
}

/** 활용 문제의 판 — 단계마다 한 줄씩 쌓이고, 다음 자리는 «?». 마치면 답 줄에 동그라미. */
function WordTrail({ st, item }: { st: State; item: WordItem }) {
  const done = st.phase === "itemDone";
  const upto = done ? item.stages.length : st.step;
  const recFor = (i: number) =>
    st.records.find(
      (r) =>
        r.round === st.round && r.itemIndex === st.index && r.stepIndex === i,
    );
  const cur = item.stages[st.step];
  return (
    <ol className={s.trailList} aria-label="풀이">
      {item.stages.slice(0, upto).map((g, i) => {
        const r = recFor(i);
        const help = r && !firstTry(r);
        const mark = g.autoFilled ? "" : help ? "↳" : "✓";
        const tone = g.autoFilled ? s.markAuto : help ? s.markHelp : "";
        if (g.stage === "solve") {
          const c = g.step.choices[g.step.answerIndex]!;
          return (
            <NoteLine
              key={i}
              note={c}
              eq={c.eq}
              mark={mark}
              tone={tone}
              auto={g.autoFilled}
            />
          );
        }
        return (
          <TextLine
            key={i}
            title={g.stage === "answer" ? "답" : g.title}
            text={g.line}
            mark={mark}
            tone={tone}
            circled={g.stage === "answer"}
          />
        );
      })}
      {!done && cur?.stage === "solve" && cur.step.ask === "why" && (
        <li className={s.line}>
          <span className={s.mark} />
          <div className={s.lineBody}>
            <span className={s.stepNote}>
              <span className={s.blankNote} aria-label="이 줄의 까닭">
                ?
              </span>
            </span>
            <span className={s.lineMath}>
              <Ink text={eqText(cur.step.choices[cur.step.answerIndex]!.eq)} />
            </span>
          </div>
        </li>
      )}
      {!done && !(cur?.stage === "solve" && cur.step.ask === "why") && (
        <li className={s.line}>
          <span className={s.mark} />
          <span className={s.blankLine} aria-label="다음 줄">
            ?
          </span>
        </li>
      )}
    </ol>
  );
}

/** 보기 · 풀이 보기 안의 한 줄 — 규칙 · 한 일, 그 아래 식. */
function ChoiceLine({ note, eq }: { note?: StepNote; eq?: Eq }) {
  return (
    <span className={s.choiceLine}>
      {note && (
        <span className={s.stepNote}>
          <span className={s.rule}>{note.rule}</span> <Ink text={note.act} />
        </span>
      )}
      {eq && <Ink text={eqText(eq)} />}
    </span>
  );
}

function Choice({
  index,
  wrong,
  right,
  disabled,
  onChoose,
  note,
  children,
}: {
  index: number;
  wrong: boolean;
  right: boolean;
  disabled: boolean;
  onChoose: (i: number) => void;
  children: React.ReactNode;
  /** 방금 틀린 보기 위에 덮어 보일 까닭 — 칠판이 늘지 않게 보기 자리 안에서(원장님 2026-11-26). */
  note?: string;
}) {
  return (
    <button
      type="button"
      className={`${s.choiceButton} ${wrong ? s.choiceWrong : ""} ${right ? s.choiceRight : ""}`}
      disabled={disabled || wrong}
      aria-keyshortcuts={answerKey(index)}
      data-answer-control=""
      onClick={() => onChoose(index)}
    >
      <NumberKey index={index} className={s.choiceKey} />
      <span className={s.choiceCopy}>{children}</span>
      {note && (
        <span className={s.choiceNote} role="status">
          <Ink text={note} />
        </span>
      )}
    </button>
  );
}

/**
 * 풀이 단계의 물음 · 보기 · 풀이 보기.
 * «다음 줄» 보기 넷이 같은 규칙 · 한 일을 말하면(검토 2026-11-26 뒤로 늘 그렇다) 그 말은 물음 위에 한 번만 적고
 * 보기에는 식만 둔다 — 같은 문장을 네 번 읽지 않게.
 */
function stepQuestion(step: GuidedStep): {
  prompt: React.ReactNode;
  options: React.ReactNode[];
  revealBody: React.ReactNode;
} {
  const first = step.choices[0]!;
  const shared =
    step.ask === "next" &&
    step.choices.every((c) => c.act === first.act && c.rule === first.rule);
  return {
    prompt: shared ? (
      <>
        <span className={`${s.stepNote} ${s.promptNote}`}>
          <span className={s.rule}>{first.rule}</span> <Ink text={first.act} />
        </span>
        <Ink text={step.prompt} />
      </>
    ) : (
      <Ink text={step.prompt} />
    ),
    options: step.choices.map((c) => (
      <ChoiceLine
        key={`${c.act}|${c.latex}`}
        note={shared ? undefined : c}
        eq={step.ask === "why" ? undefined : c.eq}
      />
    )),
    revealBody: (
      <>
        <strong>이 줄</strong>
        <ChoiceLine
          note={step.choices[step.answerIndex]!}
          eq={step.choices[step.answerIndex]!.eq}
        />
      </>
    ),
  };
}

function Question(p: ItemProps) {
  if (p.st.segment === "solo") return <SoloQuestion {...p} />;
  return <GuidedQuestion {...p} />;
}

/**
 * 혼자 풀기 — 안내 · 첨삭 · «아직 모르겠어요» 없이 답 하나를 고르면 바로 다음 문항(원장님 2026-12-02).
 * 활용은 문제 글의 «묻는 답»만 고른다.
 */
function SoloQuestion({ st, onChoose }: ItemProps) {
  const it = st.item;
  let prompt: React.ReactNode;
  let options: React.ReactNode[];
  if (it.type === "word") {
    const g = it.stages[0]!;
    const choices = g.stage === "solve" ? [] : g.choices;
    prompt = <Ink text={g.stage === "solve" ? "" : g.prompt} />;
    options = choices.map((c) => (
      <span key={c.text} className={s.choiceText}>
        <Ink text={c.text} />
      </span>
    ));
  } else if (it.type === "answer") {
    prompt = <Ink text={`$x$의 값은?`} />;
    options = it.choices.map((c) => (
      <Ink key={c.latex} text={m(`x = ${c.latex}`)} />
    ));
  } else {
    prompt = null;
    options = [];
  }
  return (
    <>
      <div className={s.panelHead}>
        <span className={s.label}>혼자 풀기</span>
        <span className={s.count}>
          {st.soloDone + 1} / {SOLO_COUNT}
        </span>
      </div>
      <div className={s.prompt} role="heading" aria-level={2}>
        {prompt}
      </div>
      <div className={`${s.choices} ${s.choicesList}`}>
        {options.map((node, i) => (
          <Choice
            key={`${st.index}-${i}`}
            index={i}
            wrong={false}
            right={false}
            disabled={false}
            onChoose={onChoose}
          >
            {node}
          </Choice>
        ))}
      </div>
      <p className={s.soloHint}>
        고르면 바로 다음 문항으로 넘어가요. 맞았는지는 넷을 다 푼 뒤에 봐요.
      </p>
    </>
  );
}

function GuidedQuestion({ st, onChoose, onReveal, onUnderstood }: ItemProps) {
  const it = st.item;
  const role = st.role;
  let head: React.ReactNode;
  let prompt: React.ReactNode;
  let live: React.ReactNode = null;
  let options: React.ReactNode[] = [];
  let revealBody: React.ReactNode = null;

  if (it.type === "guided") return null;
  if (it.type === "word") {
    const g = it.stages[st.step]!;
    const asked = it.stages.filter((x) => !x.autoFilled);
    const nth = asked.indexOf(g) + 1;
    head = (
      <>
        <span className={s.label}>
          <Ink text={g.stage === "solve" ? "식 풀기" : g.title} />
        </span>
        <span className={s.count}>
          {nth} / {asked.length} 단계
        </span>
      </>
    );
    if (g.stage === "solve") {
      ({ prompt, options, revealBody } = stepQuestion(g.step));
    } else {
      prompt = <Ink text={g.prompt} />;
      options = g.choices.map((c) => (
        <span key={c.text} className={s.choiceText}>
          <Ink text={c.text} />
        </span>
      ));
      revealBody = (
        <>
          <strong>
            <Ink text={g.choices[g.answerIndex]!.text} />
          </strong>
        </>
      );
    }
  } else if (it.type === "findError") {
    head = (
      <>
        <span className={s.label}>틀린 줄 찾기</span>
        <span className={s.count}>{it.lines.length}줄 풀이</span>
      </>
    );
    prompt = "이 풀이에서 처음으로 틀린 줄은?";
    options = it.lines.map((l, i) => (
      <ChoiceLine key={i} note={it.notes[i]} eq={l} />
    ));
    const before =
      it.answerIndex === 0 ? it.problem.eq : it.lines[it.answerIndex - 1]!;
    revealBody = (
      <>
        <strong>{it.answerIndex + 1}번 줄이 틀렸어요</strong>
        <Ink text={it.reason} />
        <span className={s.small}>바로 앞 식</span>
        <Ink text={eqText(before)} />
      </>
    );
  } else if (it.type === "answer") {
    head = (
      <>
        <span className={s.label}>새 문제 · 단계 안내 없이</span>
        <span className={s.count}>답 고르기</span>
      </>
    );
    prompt = <Ink text={`$x$의 값은?`} />;
    options = it.choices.map((c) => (
      <Ink key={c.latex} text={m(`x = ${c.latex}`)} />
    ));
    revealBody = (
      <>
        <strong>풀이</strong>
        <div className={s.revealLines}>
          {it.solution.map((l, i) => (
            <ChoiceLine key={i} note={it.solutionNotes[i]} eq={l} />
          ))}
        </div>
      </>
    );
  } else if (it.type === "concept") {
    head = (
      <>
        <span className={s.label}>{ROLE_LABEL[role]}</span>
        <span className={s.count}>개념 물음</span>
      </>
    );
    prompt = <Ink text={it.prompt} />;
    options = it.choices.map((c) => (
      <span key={c.text} className={s.choiceText}>
        <Ink text={c.text} />
      </span>
    ));
    revealBody = (
      <>
        <strong>
          <Ink text={it.choices[it.answerIndex]!.text} />
        </strong>
        {it.explain.map((line, i) => (
          <div key={i}>
            <Ink text={line} />
          </div>
        ))}
      </>
    );
  } else {
    head = (
      <>
        <span className={s.label}>무엇을 했나</span>
        <span className={s.count}>이유 고르기</span>
      </>
    );
    prompt = "윗줄에 한 번 하면 아랫줄이 되는 일은?";
    live = (
      <div className={s.live}>
        <span className={s.liveMath}>
          <Ink text={eqText(it.before)} />
        </span>
        <span className={s.liveArrow} aria-hidden="true">
          ↓
        </span>
        <span className={s.liveMath}>
          <Ink text={eqText(it.after)} />
        </span>
      </div>
    );
    options = it.choices.map((c) => (
      <span key={c.text} className={s.choiceText}>
        <Ink text={c.text} />
      </span>
    ));
    revealBody = (
      <>
        <strong>한 일</strong>
        <Ink text={it.choices[it.answerIndex]!.text} />
      </>
    );
  }

  return (
    <>
      <div className={s.panelHead}>{head}</div>
      <div className={s.prompt} role="heading" aria-level={2}>
        {prompt}
      </div>
      {live}
      {st.revealed ? (
        <>
          <div className={s.reveal}>{revealBody}</div>
          <div className={s.actions}>
            <button
              type="button"
              className={`${s.button} ${s.primary}`}
              data-primary=""
              aria-keyshortcuts="Enter"
              onClick={onUnderstood}
            >
              이해했어요 <EnterKey />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className={`${s.choices} ${s.choicesList}`}>
            {options.map((node, i) => (
              <Choice
                key={i}
                index={i}
                wrong={st.picks.includes(i)}
                right={false}
                disabled={false}
                onChoose={onChoose}
                note={
                  st.feedback && st.picks[st.picks.length - 1] === i
                    ? st.feedback
                    : undefined
                }
              >
                {node}
              </Choice>
            ))}
          </div>
          <div className={s.actions}>
            <button
              type="button"
              className={`${s.button} ${s.quiet}`}
              onClick={onReveal}
            >
              아직 모르겠어요
            </button>
          </div>
        </>
      )}
    </>
  );
}

function ItemDone({ st, onNext }: ItemProps) {
  const summary = doneSummary(st);
  // 도장은 한 번에 맞힌 문항에만(원장님 2026-11-26) — 물은 단계를 모두 첫 선택으로 맞혔을 때
  const mine = mineOf(st);
  const clean = mine.length > 0 && mine.every(firstTry);
  return (
    <>
      {/* 다 풀면 오른쪽 칠판에 «참 잘했어요» 도장을 쾅, 그 아래 결과 한 줄(원장님 2026-11-26) — 그림은 Codex 제작 */}
      <div className={s.doneStage} key={`${st.round}-${st.index}`}>
        {clean && (
          <span className={s.stamp} role="img" aria-label="참 잘했어요" />
        )}
        <p
          className={`${s.boardResult} ${s.write}`}
          style={writeStyle(summary, 700)}
        >
          {summary}
        </p>
      </div>
      <div className={`${s.actions} ${s.actionsEnd}`}>
        <button
          type="button"
          className={`${s.button} ${s.primary}`}
          data-primary=""
          aria-keyshortcuts="Enter"
          onClick={onNext}
        >
          다음 문제 <EnterKey />
        </button>
      </div>
    </>
  );
}

function statusOf(recs: QuestionRecord[]): {
  label: string;
  tone: "good" | "help" | "";
} {
  const asked = recs.filter((r) => !r.autoFilled && !r.written?.twin);
  if (asked.length === 0) return { label: "아직 확인 전", tone: "" };
  if (asked.some((r) => r.revealed))
    return { label: "풀이 보고 확인", tone: "help" };
  if (asked.some((r) => r.written))
    return asked.every(firstTry)
      ? { label: "첫 시도 정답", tone: "good" }
      : { label: "풀이를 마쳤어요", tone: "help" };
  if (asked.every(firstTry)) return { label: "첫 선택 정답", tone: "good" };
  return { label: "다시 골라 정답", tone: "help" };
}

const toneClass = (t: "good" | "help" | "") =>
  t === "good" ? s.tagGood : t === "help" ? s.tagHelp : "";

/** 혼자 풀기 넷의 결과 — 기록에서 다시 모은다. */
function soloResults(st: State) {
  return st.log
    .filter((e) => e.segment === "solo")
    .map((e) => {
      const r = st.records.find(
        (x) => x.round === e.round && x.itemIndex === e.index && !x.autoFilled,
      );
      return { entry: e, rec: r };
    })
    .filter((x) => x.rec);
}

function soloChoiceText(item: RoundItem, pick: number | undefined): string {
  if (pick === undefined || pick < 0) return "—";
  if (item.type === "answer") return m(`x = ${item.choices[pick]!.latex}`);
  if (item.type === "word") {
    const g = item.stages[0]!;
    return g.stage === "solve" ? "" : g.choices[pick]!.text;
  }
  return "";
}

const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧"];

/**
 * 끝 화면 — 왼쪽 판에 혼자 풀기 넷의 ○ ×, 오른쪽 판에 «오늘은 여기까지» · 다시 볼 것 · «더 풀기».
 * 걸린 시간은 학생에게 보이지 않는다(교사 보기에만 — 원장님 2026-12-02).
 */
function DayEnd({
  st,
  board,
  font,
  onMore,
}: {
  st: State;
  board: Board;
  font: BoardFont;
  onMore: () => void;
}) {
  const results = soloResults(st);
  const wrong = results.findIndex((x) => !firstTry(x.rec!));
  const [open, setOpen] = useState(false);
  const weak = [...weakKinds(st.records)];
  const missedWord = results.find(
    (x) => x.entry.item.type === "word" && !firstTry(x.rec!),
  )?.entry.item;
  const again =
    weak.length > 0
      ? STEP_KIND_LABEL[weak[weak.length - 1]!]
      : missedWord?.type === "word"
        ? `활용 · ${WORD_KIND_LABEL[missedWord.kind]}`
        : "";
  const tone = board === "white" ? s.boardWhite : s.boardChalk;
  const shown = wrong >= 0 ? results[wrong]!.entry.item : null;
  return (
    <div className={s.workspace}>
      <aside className={s.source}>
        <div className={`${s.board} ${tone}`} style={fontStyle(font)}>
          <BoardInk font={font}>
            <span className={s.sourceLabel}>오늘의 혼자 풀기</span>
            <ol className={s.soloResults} aria-label="혼자 풀기 결과">
              {results.map(({ entry, rec }, i) => {
                const ok = firstTry(rec!);
                const src =
                  entry.item.type === "word"
                    ? `활용 · ${WORD_KIND_LABEL[entry.item.kind]}`
                    : sourceOf(entry.item).lines[0]!;
                return (
                  <li key={entry.index}>
                    <span className={s.soloNo}>{CIRCLED[i]}</span>
                    <span>
                      <Ink text={src} />
                      <small>
                        고른 답{" "}
                        <Ink text={soloChoiceText(entry.item, rec!.picks[0])} />
                      </small>
                    </span>
                    <span
                      className={s.soloOx}
                      aria-label={ok ? "맞음" : "틀림"}
                    >
                      {ok ? "○" : "×"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </BoardInk>
        </div>
        <div className={`${s.tray} ${tone}`} aria-hidden="true" />
      </aside>
      <section
        className={`${s.panel} ${s.board} ${s.questionBoard} ${tone}`}
        style={fontStyle(font)}
        aria-label="오늘"
      >
        <BoardInk font={font}>
          <div className={s.panelHead}>
            <span className={s.label}>오늘</span>
          </div>
          {open && shown ? (
            <div className={s.reveal}>
              <SoloSolution item={shown} />
            </div>
          ) : (
            <div className={s.dayEnd}>
              <h2 className={s.dayEndTitle}>오늘은 여기까지</h2>
              {again && (
                <p className={s.dayEndAgain}>
                  다시 볼 것
                  <br />
                  <b>{again}</b>
                </p>
              )}
            </div>
          )}
          <div className={`${s.actions} ${s.actionsEnd}`}>
            {wrong >= 0 && (
              <button
                type="button"
                className={s.button}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? "닫기" : `${CIRCLED[wrong]} 풀이 보기`}
              </button>
            )}
            <button
              type="button"
              className={`${s.button} ${s.primary}`}
              data-primary=""
              aria-keyshortcuts="Enter"
              onClick={onMore}
            >
              더 풀기 <EnterKey />
            </button>
          </div>
        </BoardInk>
      </section>
    </div>
  );
}

/** 끝 화면의 «풀이 보기» — 틀린 혼자 풀기 문항의 풀이. */
function SoloSolution({ item }: { item: RoundItem }) {
  if (item.type === "answer")
    return (
      <>
        <strong>풀이</strong>
        <div className={s.revealLines}>
          <ChoiceLine eq={item.problem.eq} />
          {item.solution.map((l, i) => (
            <ChoiceLine key={i} note={item.solutionNotes[i]} eq={l} />
          ))}
        </div>
      </>
    );
  if (item.type === "word") {
    const g = item.stages[0]!;
    return (
      <>
        <strong>풀이</strong>
        <div className={s.revealLines}>
          <Ink text={item.story} />
          <span>
            식 <Ink text={eqText(item.eq)} /> · 해{" "}
            <Ink text={m(`x = ${item.x}`)} />
          </span>
          {g.stage !== "solve" && <Ink text={g.line} />}
        </div>
      </>
    );
  }
  return null;
}

function Teacher({ st }: { st: State }) {
  // 걸린 시간은 교사 보기에만(원장님 2026-12-02)
  const minutes = Math.max(0, Math.round(minutesOf(st, st.lastAt)));
  const asked = st.records.filter((r) => !r.autoFilled && !r.written?.twin);
  const indep = st.records.filter((r) => r.role === "answer");
  const indepFirst = indep.filter(firstTry).length;
  const solo = soloResults(st);
  const soloFirst = solo.filter((x) => firstTry(x.rec!)).length;
  const weak = [...weakKinds(st.records)];
  const concepts = conceptStatus(st.records);
  const rows = useMemo(
    () =>
      st.log.map((entry) => {
        const recs = st.records.filter(
          (r) => r.round === entry.round && r.itemIndex === entry.index,
        );
        return { entry, recs, status: statusOf(recs) };
      }),
    [st.log, st.records],
  );
  return (
    <>
      <section className={s.card}>
        <p className={s.small}>단계별 풀이 · 학습 관찰 (체험)</p>
        <h2 className={s.resultTitle}>어디에서 멈췄는지</h2>
        <div className={s.stats}>
          <span>
            연습 <strong>{minutes}분</strong>
          </span>
          <span>
            답한 물음 <strong>{asked.length}</strong>
          </span>
          <span>
            첫 시도 정답 <strong>{asked.filter(firstTry).length}</strong>
          </span>
          <span>
            지금 단 <strong>{st.ladder.level}단</strong>
          </span>
          <span>
            혼자 풀기 첫 정답{" "}
            <strong>
              {soloFirst} / {solo.length}
            </strong>
          </span>
          <span>
            안내 없는 새 문제 첫 정답{" "}
            <strong>
              {indepFirst} / {indep.length}
            </strong>
          </span>
        </div>
        <div className={s.rows}>
          {rows.length === 0 && (
            <p className={s.muted}>학생 연습을 하면 기록이 생깁니다.</p>
          )}
          {rows.map(({ entry, recs, status }) => (
            <div
              key={`${entry.round}-${entry.index}`}
              className={`${s.row} ${s.rowWide}`}
            >
              <div>
                <h3>
                  {entry.index + 1}. {SEGMENT_LABEL[entry.segment]} ·{" "}
                  {ROLE_LABEL[entry.role]}
                </h3>
                <div className={s.small}>
                  <MathText text={sourceOf(entry.item).lines.join(" · ")} />
                </div>
              </div>
              <div>
                {recs.length === 0 ? (
                  <p>진행 중</p>
                ) : (
                  recs.map((r, i) => (
                    <RecordLine key={i} r={r} item={entry.item} />
                  ))
                )}
              </div>
              <span className={`${s.tag} ${toneClass(status.tone)}`}>
                {status.label}
              </span>
            </div>
          ))}
        </div>
      </section>
      <h2 className={s.sectionTitle}>개념 확인</h2>
      <div className={s.concepts}>
        {(Object.keys(CONCEPT_LABEL) as Concept[]).map((c) => {
          const cs = concepts[c];
          const label =
            cs.ground && cs.apply
              ? "다른 문제에서도 확인했어요"
              : cs.ground
                ? "근거만 확인 — 적용은 아직"
                : cs.apply
                  ? "적용만 확인 — 근거는 아직"
                  : "아직 확인 전";
          return (
            <div key={c} className={s.concept}>
              {CONCEPT_LABEL[c]}
              <p>{label}</p>
            </div>
          );
        })}
      </div>
      <h2 className={s.sectionTitle}>다음 수업에서 확인할 것</h2>
      <div className={s.concepts}>
        {weak.length === 0 ? (
          <div className={s.concept}>
            아직 없음<p>틀렸거나 풀이를 연 단계가 생기면 여기에 모입니다.</p>
          </div>
        ) : (
          weak.map((k) => (
            <div key={k} className={s.concept}>
              {STEP_KIND_LABEL[k]}
              <p>
                첫 시도에서 틀렸거나 풀이를 열었고, 그 뒤 첫 시도로 맞힌 적이
                없어요.
              </p>
            </div>
          ))
        )}
      </div>
      <p className={s.note}>
        한 번의 시도는 원인을 확정하지 않습니다. 네 개 중 하나를 고르면 우연히
        맞을 수도 있어서, 단서가 나온 단계는 다른 식으로 다시 확인합니다. AI
        작성 단계(자동으로 채운 단계)는 성공으로 세지 않습니다. 개념은 근거를
        묻는 문항과 적용하는 문항을 각각 최근 두 번 연달아 첫 시도로 맞혀야
        확인으로 보고, 그 뒤에 틀리면 다시 내려갑니다. 단계는 최근 세 번 연달아
        맞혀야 AI 작성으로 넘기고, 세 번 넘긴 뒤에는 한 번 다시 묻습니다.
      </p>
    </>
  );
}

function RecordLine({ r, item }: { r: QuestionRecord; item: RoundItem }) {
  if (r.written) {
    const { equation, attempts, hint, twin, outcome } = r.written;
    const kind = r.kind && STEP_KIND_LABEL[r.kind];
    return (
      <div>
        {equation && (
          <div className={s.writtenRecord}>
            {twin ? "쌍둥이 · " : ""}
            {kind} · <MathText text={m(equation)} />
          </div>
        )}
        {attempts.length > 0 && (
          <div className={s.writtenRecord}>
            틀린 줄 · <MathText text={attempts.map(m).join(" · ")} />
          </div>
        )}
        {!twin && <p>{writtenHintLabel(hint)}</p>}
        {outcome && (
          <p>쌍둥이 · {outcome === "solved" ? "풀었어요" : "멈췄어요"}</p>
        )}
      </div>
    );
  }
  if (r.autoFilled) {
    // 고를 것이 없는 단계(괄호 앞이 1 뿐인 괄호 풀기)와 익혀서 넘긴 단계를 가른다(검토 2026-11-27)
    const step =
      r.stepIndex === undefined
        ? undefined
        : item.type === "guided"
          ? item.steps[r.stepIndex]
          : item.type === "word"
            ? (() => {
                const g = item.stages[r.stepIndex!];
                return g?.stage === "solve" ? g.step : undefined;
              })()
            : undefined;
    const why =
      r.forced || step?.choices.length === 1
        ? "고를 것 없는 단계"
        : "익힌 단계";
    return (
      <p>
        {r.kind ? STEP_KIND_LABEL[r.kind] : "단계"}: AI 작성 · {why} (성공으로
        세지 않음)
      </p>
    );
  }
  const first = r.picks[0] >= 0 ? r.picks[0] : undefined;
  let clue = "";
  if (first !== undefined && first !== r.answerIndex) {
    if (item.type === "guided" && r.stepIndex !== undefined)
      clue = item.steps[r.stepIndex]!.choices[first]!.tag ?? "";
    else if (item.type === "answer")
      clue = item.choices[first]!.tag ?? "값 확인";
    else if (item.type === "findError")
      clue = `${first + 1}번 줄을 골랐음 · 실제 오류: ${item.tag}`;
    else if (item.type === "concept") clue = item.choices[first]!.tag ?? "";
    else if (item.type === "word" && r.stepIndex !== undefined) {
      const g = item.stages[r.stepIndex]!;
      clue =
        (g.stage === "solve"
          ? g.step.choices[first]!.tag
          : g.choices[first]!.tag) ?? "";
    } else clue = "한 일 구별";
  }
  const wordStage =
    item.type === "word" && r.stepIndex !== undefined
      ? item.stages[r.stepIndex]
      : undefined;
  const label = r.kind
    ? STEP_KIND_LABEL[r.kind]
    : item.type === "concept"
      ? CONCEPT_LABEL[item.concept]
      : wordStage && wordStage.stage !== "solve"
        ? wordStage.stage === "answer"
          ? "묻는 답"
          : wordStage.title.replace(/\$/g, "")
        : "답";
  const result = r.revealed
    ? first === undefined
      ? "고르기 전에 풀이를 열었어요"
      : "두 번 틀려 풀이를 확인"
    : firstTry(r)
      ? "첫 선택 정답"
      : "다시 골라 정답";
  return (
    <p>
      {label}: {result}
      {first !== undefined ? ` · 첫 선택 ${first + 1}번` : ""}
      {clue ? ` · 확인할 단서: ${clue}` : ""}
    </p>
  );
}
