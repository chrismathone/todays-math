"use client";

/**
 * 듣기평가 연습 — 학생 화면(D-166 · Hi-fi H1 차분한 판 + 실전처럼만 남색, 원장님 2026-12-11).
 * 회차 목록 → 고르기 창(판 · 받아쓰기 형) → 한 문항 흐름. 화면은 원천(`PracticeSource`) 하나만 안다.
 * 시안: `docs/design/mockups/listening-practice-hifi-20261211/final-*.png` — 부품 단위로 그대로 따른다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { practiceErrorLine, type PracticeSource } from "./source";
import { realClock, type PracticeClock } from "./clock";
import { ExamEnd, ExamIntro, ExamPicker, ExamRun } from "./PracticeExam";
import {
  RoundEnd,
  summarizeRound,
  type RoundEntry,
  type RoundSummary,
} from "./PracticeResult";
import { createAudioSegmentPlayer, type SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeDictationForm,
  PracticeExamView,
  PracticeSetSummary,
  PracticeToday,
  PracticeTodayHomework,
  PracticeTodayItem,
} from "./types";
import {
  FORM_KEY,
  GRADE_KEY,
  GRADES,
  gradeLabel,
  KIND_LONG,
  KIND_SHORT,
  KINDS,
  remember,
  remembered,
  roundTitle,
} from "./labels";
import { PracticeItemFlow, type SessionSpec } from "./PracticeItemFlow";
import s from "./practice.module.css";

interface RoundGroup {
  key: string;
  year: number;
  round: number;
  title: string;
  kinds: Partial<Record<ListeningPracticeSetKind, PracticeSetSummary>>;
}

function groupRounds(
  sets: readonly PracticeSetSummary[],
  grade: ListeningPracticeGrade,
): RoundGroup[] {
  const groups = new Map<string, RoundGroup>();
  for (const set of sets) {
    if (set.grade !== grade) continue;
    const key = `${set.year}-${set.round}`;
    const group = groups.get(key) ?? {
      key,
      year: set.year,
      round: set.round,
      title: roundTitle(set.year, set.round),
      kinds: {},
    };
    group.kinds[set.kind] = set;
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.year - a.year || b.round - a.round,
  );
}

const resumeKind = (group: RoundGroup) =>
  KINDS.find((k) => group.kinds[k]?.progress?.resumeNumber != null) ?? null;

/** 숙제 한 몫 — 오늘 몫 또는 받는 기한(7일) 안의 지난 몫 */
interface HomeworkPortion {
  key: string;
  homework: PracticeTodayHomework;
  date: string;
  late: boolean;
  items: PracticeTodayItem[];
}

function homeworkPortions(today: PracticeToday | null): HomeworkPortion[] {
  if (!today) return [];
  const out: HomeworkPortion[] = [];
  for (const homework of today.homeworks) {
    if (homework.items.length)
      out.push({
        key: `${homework.homeworkId}-${today.date}`,
        homework,
        date: today.date,
        late: false,
        items: homework.items,
      });
    for (const late of homework.late)
      if (late.items.some((i) => i.status !== "done"))
        out.push({
          key: `${homework.homeworkId}-${late.date}`,
          homework,
          date: late.date,
          late: true,
          items: late.items,
        });
  }
  return out;
}

const DICTATION_FORM: Record<PracticeDictationForm, string> = {
  basic: "기본형",
  advanced: "심화형",
};

/** «받아쓰기 심화형 · 틀린 문항만 · 70 미만 다시» */
function policyLine(policy: PracticeTodayHomework["policy"]): string {
  if (policy.dictationScope === "none") return "받아쓰기 없음";
  return [
    `받아쓰기 ${DICTATION_FORM[policy.dictationForm]}`,
    policy.dictationScope === "wrongOnly" ? "틀린 문항만" : null,
    policy.retryBelowPass ? `${policy.passMark} 미만 다시` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** «2026 봄 · 변형 중» — 학년은 학생의 것이라 뺀다 */
function homeworkTitle(item: PracticeTodayItem): string {
  return [
    item.year && item.round ? roundTitle(item.year, item.round) : null,
    item.kind ? KIND_LONG[item.kind] : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const monthDay = (date: string) => {
  const [, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일`;
};

interface Session {
  spec: SessionSpec;
  index: number;
  /** 이번에 끝낸 문항의 기록 — 회차 끝의 숫자 */
  records: RoundEntry[];
}

/** 실전처럼 — 안내(밝은 판) → 도는 중(남색) → 끝(밝은 판) */
type ExamStage =
  | { at: "intro"; set: PracticeSetSummary; title: string }
  | { at: "run"; view: PracticeExamView; title: string }
  | {
      at: "end";
      view: PracticeExamView;
      title: string;
      elapsedMs: number | null;
    };

export function ListeningPracticeApp({
  source,
  player: injected,
  originNote,
  startAt,
  onPosition,
  clock = realClock,
}: {
  source: PracticeSource;
  player?: SegmentPlayer;
  /** 실전처럼의 10초 · 경과 시간 — 시험은 손으로 미는 시계를 넣는다 */
  clock?: PracticeClock;
  /** 시연 화면이 목록 아래에 적는 한 줄(세트를 어디서 읽었나) */
  originNote?: string;
  /** 시연 화면 전용 — 이 세트의 이 번호부터 바로 연다(원장님이 문항을 차례 없이 보신다) */
  startAt?: { setId: string; number: number };
  /**
   * 시연 화면 전용 — 문항을 옮길 때마다 지금 자리(회차를 나가면 null). 시연은 주소 꼬리를 이것으로 갱신해
   * 개발 서버가 화면을 다시 그려도(빠른 새로 고침) 1번으로 돌아가지 않는다.
   */
  onPosition?: (at: { setId: string; number: number } | null) => void;
}) {
  const player = useMemo(
    () => injected ?? createAudioSegmentPlayer(),
    [injected],
  );
  const [sets, setSets] = useState<PracticeSetSummary[] | null>(null);
  const [today, setToday] = useState<PracticeToday | null>(null);
  const [grade, setGrade] = useState<ListeningPracticeGrade | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [picker, setPicker] = useState<RoundGroup | null>(null);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [examPick, setExamPick] = useState(false);
  const [exam, setExam] = useState<ExamStage | null>(null);
  const [examError, setExamError] = useState("");
  const [examBusy, setExamBusy] = useState(false);
  const [roundEnd, setRoundEnd] = useState<{
    title: string;
    summary: RoundSummary;
  } | null>(null);
  const gradeButton = useRef<HTMLButtonElement>(null);
  const roundButton = useRef<HTMLButtonElement | null>(null);
  const examButton = useRef<HTMLButtonElement>(null);

  const groups = useMemo(
    () => (sets && grade ? groupRounds(sets, grade) : []),
    [sets, grade],
  );
  const itemCount = useMemo(
    () =>
      Math.max(
        0,
        ...(sets ?? []).filter((x) => x.grade === grade).map((x) => x.items),
      ),
    [sets, grade],
  );

  const start = useCallback(
    async (
      set: PracticeSetSummary,
      form: PracticeDictationForm,
      from?: number,
    ) => {
      remember(FORM_KEY, form);
      player.unlock();
      setPicker(null);
      try {
        const items = (await source.setItems(set.setId)) ?? [];
        if (!items.length) {
          setError("이 회차의 문항을 읽지 못했습니다.");
          return;
        }
        const ordered = [...items].sort((a, b) => a.number - b.number);
        const resume = from ?? set.progress?.resumeNumber ?? null;
        const index = Math.max(
          0,
          resume === null ? 0 : ordered.findIndex((i) => i.number === resume),
        );
        const first = ordered[index]!;
        onPosition?.({ setId: set.setId, number: first.number });
        setSession({
          spec: {
            mode: "self",
            title: `${roundTitle(set.year, set.round)} · ${gradeLabel(set.grade)} · ${KIND_LONG[set.kind]}`,
            form,
            items: ordered.map((i) => ({
              setId: set.setId,
              itemId: i.itemId,
              number: i.number,
              type: i.type,
            })),
          },
          index,
          records: [],
        });
      } catch (reason) {
        setError(practiceErrorLine(reason));
      }
    },
    [player, source, onPosition],
  );

  const jumped = useRef(false);
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      source.sets(),
      source.studentGrade(),
      // 숙제를 못 읽어도 혼자 연습은 연다
      source.today().catch(() => null),
    ]).then(
      ([list, own, homework]) => {
        if (cancelled) return;
        setToday(homework);
        const jump =
          startAt && !jumped.current
            ? list.find((x) => x.setId === startAt.setId)
            : undefined;
        if (jump && startAt) {
          jumped.current = true;
          void start(
            jump,
            remembered(FORM_KEY, ["basic", "advanced"] as const) ?? "basic",
            startAt.number,
          );
        }
        setSets(list);
        setGrade(
          (current) =>
            current ??
            own ??
            remembered(GRADE_KEY, GRADES) ??
            list[0]?.grade ??
            "middle1",
        );
      },
      (reason: unknown) => {
        if (!cancelled) setError(practiceErrorLine(reason));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [source, reload, start, startAt]);

  const titleOf = (set: PracticeSetSummary) =>
    `${roundTitle(set.year, set.round)} · ${gradeLabel(set.grade)} · ${KIND_LONG[set.kind]}`;

  function startHomework(portion: HomeworkPortion) {
    const items = portion.items
      .filter((i) => i.status !== "done")
      .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
    const first = items[0];
    if (!first) return;
    const set = sets?.find((x) => x.setId === first.setId);
    player.unlock();
    onPosition?.(null);
    setError("");
    setSession({
      spec: {
        mode: "homework",
        title: set ? titleOf(set) : homeworkTitle(first) || "숙제",
        homeworkId: portion.homework.homeworkId,
        homeworkDate: portion.date,
        items: items.map((i) => ({
          setId: i.setId,
          itemId: i.itemId,
          number: i.number ?? 0,
          type: i.type ?? "unknown",
        })),
      },
      index: 0,
      records: [],
    });
  }

  async function beginExam(set: PracticeSetSummary, title: string) {
    if (examBusy) return;
    setExamBusy(true);
    setExamError("");
    player.unlock();
    try {
      const view = await source.startExam(set.setId);
      // 끝나지 않은 실전이 있으면 서버가 그 판을 돌려준다 — 그 회차의 이름으로
      const own = sets?.find((x) => x.setId === view.setId);
      onPosition?.(null);
      setExam({
        at: "run",
        view,
        title: view.setId === set.setId || !own ? title : titleOf(own),
      });
    } catch (reason) {
      setExamError(practiceErrorLine(reason));
    } finally {
      setExamBusy(false);
    }
  }

  const finishExam = useCallback(
    (view: PracticeExamView, at: number) => {
      const elapsedMs = Math.max(0, at - Date.parse(view.startedAt));
      setExam((stage) =>
        stage && stage.at === "run"
          ? { at: "end", view, title: stage.title, elapsedMs }
          : stage,
      );
      // 끝난 판에 채점이 아직 안 실렸으면(거절에 실린 판) 한 번 다시 읽는다
      if (!view.grade)
        void source.getExam(view.examId).then(
          (fresh) =>
            setExam((stage) =>
              stage && stage.at === "end" && stage.view.examId === fresh.examId
                ? { ...stage, view: fresh }
                : stage,
            ),
          () => {},
        );
    },
    [source],
  );

  if (roundEnd)
    return (
      <RoundEnd
        title={roundEnd.title}
        summary={roundEnd.summary}
        onList={() => setRoundEnd(null)}
      />
    );
  if (exam?.at === "run")
    return (
      <ExamRun
        key={exam.view.examId}
        source={source}
        player={player}
        clock={clock}
        initial={exam.view}
        onFinished={finishExam}
      />
    );
  if (exam?.at === "end")
    return (
      <ExamEnd
        exam={exam.view}
        title={exam.title}
        elapsedMs={exam.elapsedMs}
        onList={() => {
          setExam(null);
          setReload((n) => n + 1);
        }}
        onPractice={() => {
          const wrong = [...(exam.view.wrong ?? [])].sort(
            (a, b) => a.number - b.number,
          );
          if (!wrong.length) return;
          player.unlock();
          setExam(null);
          setSession({
            spec: {
              mode: "wrong",
              title: exam.title,
              form:
                remembered(FORM_KEY, ["basic", "advanced"] as const) ?? "basic",
              fromExamId: exam.view.examId,
              items: wrong.map((w) => ({
                setId: exam.view.setId,
                itemId: w.itemId,
                number: w.number,
              })),
            },
            index: 0,
            records: [],
          });
        }}
      />
    );
  if (exam?.at === "intro")
    return (
      <ExamIntro
        title={exam.title}
        total={exam.set.items}
        error={examError}
        busy={examBusy}
        onStart={() => void beginExam(exam.set, exam.title)}
        onBack={() => {
          setExam(null);
          setExamError("");
        }}
      />
    );

  if (session)
    return (
      <PracticeItemFlow
        key={`${session.spec.items[session.index]!.itemId}-${session.index}`}
        source={source}
        player={player}
        clock={clock}
        spec={session.spec}
        index={session.index}
        onExit={() => {
          onPosition?.(null);
          setSession(null);
          setReload((n) => n + 1);
        }}
        onDone={(record) => {
          const current = session.spec.items[session.index]!;
          const records = record
            ? [...session.records, { type: current.type ?? "unknown", record }]
            : session.records;
          const next = session.spec.items[session.index + 1];
          if (next) {
            if (session.spec.mode === "self")
              onPosition?.({ setId: next.setId, number: next.number });
            setSession({ ...session, index: session.index + 1, records });
          } else {
            onPosition?.(null);
            setSession(null);
            setReload((n) => n + 1);
            // 혼자 연습 · 숙제는 회차 끝(final-7) · 틀린 문항 연습은 목록으로
            if (session.spec.mode !== "wrong")
              setRoundEnd({
                title: session.spec.title,
                summary: summarizeRound(records, session.spec.items.length),
              });
          }
        }}
      />
    );

  return (
    <main className={s.app} aria-labelledby="listening-practice-title">
      <div className={s.pagehead}>
        <h1 id="listening-practice-title">듣기평가 연습</h1>
      </div>
      {error ? (
        <p className={s.alert} role="alert">
          {error}
        </p>
      ) : null}
      {sets === null || grade === null ? (
        error ? null : (
          <p className={s.origin} role="status">
            회차를 불러오는 중입니다.
          </p>
        )
      ) : (
        <>
          <div className={s.pickline}>
            <span>학년</span>
            <b>{gradeLabel(grade)}</b>
            <button
              ref={gradeButton}
              type="button"
              className={s.btn}
              onClick={() => setGradeOpen(true)}
            >
              바꾸기
            </button>
          </div>
          {homeworkPortions(today).map((portion) => {
            const first = portion.items[0];
            const left = portion.items.filter((i) => i.status !== "done");
            const going = portion.items.some((i) => i.status !== "todo");
            return (
              <div
                key={portion.key}
                className={s.hw}
                role="group"
                aria-label="숙제"
              >
                <span>
                  {portion.late
                    ? `숙제 · ${monthDay(portion.date)} 몫`
                    : "숙제 · 오늘"}
                </span>
                <b>{first ? homeworkTitle(first) : "숙제"}</b>
                <p>
                  {policyLine(portion.homework.policy)}
                  {left.length ? "" : " · 끝냈습니다"}
                </p>
                {left.length ? (
                  <button
                    type="button"
                    className={`${s.btn} ${s.pri}`}
                    onClick={() => startHomework(portion)}
                  >
                    {going ? "이어 하기" : "시작"}
                  </button>
                ) : null}
              </div>
            );
          })}
          <p className={s.lh}>
            혼자 연습
            <span>한 번에 맞힌 수 · {itemCount}문항</span>
          </p>
          {groups.length ? (
            <ul className={s.rounds}>
              {groups.map((group) => {
                const going = resumeKind(group);
                return (
                  <li key={group.key} className={s.rc} aria-label={group.title}>
                    <div>
                      <h2>{group.title}</h2>
                      <span className={s.pans}>
                        {KINDS.map((kind) => {
                          const progress = group.kinds[kind]?.progress;
                          if (kind === going && progress?.resumeNumber != null)
                            return (
                              <span key={kind} className={s.cont}>
                                {KIND_SHORT[kind]}
                                <b>{progress.resumeNumber - 1}번까지</b>
                              </span>
                            );
                          return progress && progress.done > 0 ? (
                            <span key={kind}>
                              {KIND_SHORT[kind]}
                              <b>{progress.firstTry}</b>
                            </span>
                          ) : (
                            <span key={kind} className={s.none}>
                              {KIND_SHORT[kind]}
                              <b>–</b>
                            </span>
                          );
                        })}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`${s.btn} ${going ? s.pri : ""}`}
                      onClick={(event) => {
                        roundButton.current = event.currentTarget;
                        setPicker(group);
                      }}
                    >
                      {going ? "이어 하기" : "열기"}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={s.origin}>이 학년의 회차가 아직 없습니다.</p>
          )}
          {groups.length ? (
            <div className={s.ex}>
              <div>
                <h2>실전처럼</h2>
                <p>{itemCount}문항을 시험처럼 한 번에 · 대화는 한 번씩</p>
              </div>
              <button
                ref={examButton}
                type="button"
                className={s.btn}
                onClick={() => setExamPick(true)}
              >
                열기
              </button>
            </div>
          ) : null}
          {originNote ? <p className={s.origin}>{originNote}</p> : null}
        </>
      )}
      {gradeOpen && grade ? (
        <PickerDialog
          title="학년"
          size="fit"
          phone="fit"
          onClose={() => setGradeOpen(false)}
          returnFocus={gradeButton}
        >
          <div className={s.pickBody}>
            {GRADES.map((g) => (
              <label key={g} className={s.opt}>
                <input
                  type="radio"
                  name="listening-practice-grade"
                  checked={grade === g}
                  onChange={() => {
                    setGrade(g);
                    remember(GRADE_KEY, g);
                  }}
                />
                <span>
                  <b>{gradeLabel(g)}</b>
                  <small>
                    {sets?.filter((x) => x.grade === g).length
                      ? `${new Set(sets.filter((x) => x.grade === g).map((x) => `${x.year}-${x.round}`)).size}회차`
                      : "없음"}
                  </small>
                </span>
              </label>
            ))}
          </div>
        </PickerDialog>
      ) : null}
      {examPick && grade ? (
        <ExamPicker
          rounds={groups}
          gradeName={gradeLabel(grade)}
          returnFocus={examButton}
          onClose={() => setExamPick(false)}
          onPick={(set, title) => {
            setExamPick(false);
            setExamError("");
            setExam({ at: "intro", set, title });
          }}
        />
      ) : null}
      {picker && grade ? (
        <RoundPicker
          group={picker}
          grade={grade}
          returnFocus={roundButton}
          onClose={() => setPicker(null)}
          onStart={(set, form) => void start(set, form)}
        />
      ) : null}
    </main>
  );
}

function RoundPicker({
  group,
  grade,
  returnFocus,
  onClose,
  onStart,
}: {
  group: RoundGroup;
  grade: ListeningPracticeGrade;
  returnFocus: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onStart: (set: PracticeSetSummary, form: PracticeDictationForm) => void;
}) {
  const [kind, setKind] = useState<ListeningPracticeSetKind | null>(
    () => resumeKind(group) ?? KINDS.find((k) => group.kinds[k]) ?? null,
  );
  const [form, setForm] = useState<PracticeDictationForm>(
    () => remembered(FORM_KEY, ["basic", "advanced"] as const) ?? "basic",
  );
  const chosen = kind ? group.kinds[kind] : undefined;
  return (
    <PickerDialog
      title={`${group.title} · ${gradeLabel(grade)}`}
      size="fit"
      phone="fit"
      cancelLabel="닫기"
      doneLabel="시작"
      doneDisabled={!chosen}
      onCancel={onClose}
      onClose={() => chosen && onStart(chosen, form)}
      returnFocus={returnFocus}
    >
      <div className={s.pickBody}>
        <p className={s.sub}>판</p>
        {KINDS.map((k) => {
          const set = group.kinds[k];
          const p = set?.progress;
          return (
            <label key={k} className={s.opt}>
              <input
                type="radio"
                name={`listening-practice-kind-${group.key}`}
                checked={kind === k}
                disabled={!set}
                onChange={() => setKind(k)}
              />
              <span>
                <b>{KIND_LONG[k]}</b>
                <small>
                  {!set
                    ? "준비 중"
                    : p && p.done > 0
                      ? `한 번에 ${p.firstTry} / ${set.items}${p.dictationAverage === null ? "" : ` · 받아쓰기 ${p.dictationAverage}`}`
                      : "안 함"}
                </small>
              </span>
            </label>
          );
        })}
        <p className={s.sub}>받아쓰기</p>
        <div className={s.seg}>
          {(["basic", "advanced"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={form === f}
              onClick={() => setForm(f)}
            >
              {f === "basic" ? "기본형" : "심화형"}
            </button>
          ))}
        </div>
        <p className={`${s.muted}`} style={{ fontSize: 12 }}>
          기본형은 핵심어만 빈칸, 심화형은 문장 전체가 빈칸입니다. 이 회차 동안
          그대로 갑니다.
        </p>
      </div>
    </PickerDialog>
  );
}
