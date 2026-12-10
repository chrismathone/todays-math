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
import { createAudioSegmentPlayer, type SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeDictationForm,
  PracticeItemRecord,
  PracticeSetSummary,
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

interface Session {
  spec: SessionSpec;
  index: number;
  records: PracticeItemRecord[];
}

export function ListeningPracticeApp({
  source,
  player: injected,
  originNote,
  startAt,
  onPosition,
}: {
  source: PracticeSource;
  player?: SegmentPlayer;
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
  const [grade, setGrade] = useState<ListeningPracticeGrade | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [picker, setPicker] = useState<RoundGroup | null>(null);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const gradeButton = useRef<HTMLButtonElement>(null);
  const roundButton = useRef<HTMLButtonElement | null>(null);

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
    Promise.all([source.sets(), source.studentGrade()]).then(
      ([list, own]) => {
        if (cancelled) return;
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

  if (session)
    return (
      <PracticeItemFlow
        key={`${session.spec.items[session.index]!.itemId}-${session.index}`}
        source={source}
        player={player}
        spec={session.spec}
        index={session.index}
        onExit={() => {
          onPosition?.(null);
          setSession(null);
          setReload((n) => n + 1);
        }}
        onDone={(record) => {
          const records = record
            ? [...session.records, record]
            : session.records;
          const next = session.spec.items[session.index + 1];
          if (next) {
            onPosition?.({ setId: next.setId, number: next.number });
            setSession({ ...session, index: session.index + 1, records });
          } else {
            onPosition?.(null);
            setSession(null);
            setReload((n) => n + 1);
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
