"use client";

/**
 * 수학 학습실 과제 출제 폼 — 듣기 과제 출제 폼(`HomeworkForm`)의 짜임 그대로(원장님 2026-12-23 «영어듣기처럼 사전에 원하는 세팅으로
 * 학생들에게 배정»). 왼쪽 카드에 묶음 넷(대상 · 무엇을 · 게임 · 언제), 오른쪽 «이렇게 나갑니다»(과제 날마다 단원 · 게임).
 * 날짜 셈은 서버와 같은 순수 함수(`src/lib/math-study/plan.ts`). 요청은 계약(`mathStudyHomeworkCreateSchema`) 꼴 그대로 —
 * 멱등 열쇠 `requestId` 는 보내는 내용마다 하나(같은 내용을 다시 보내면 같은 열쇠).
 */
import { useMemo, useRef, useState, type RefObject } from "react";
import {
  MATH_STUDY_CHAPTERS_MAX,
  MATH_STUDY_DEFAULT_GAMES,
  MATH_STUDY_ROUNDS_MAX,
  type MathStudyClassOption,
  type MathStudyHomework,
  type MathStudyHomeworkCreate,
} from "@/contracts/mathStudyHomework.contract";
import {
  Field,
  Icon,
  Stepper,
  newRequestId,
} from "@/components/english/listening/practice-teacher/parts";
import { DayPicks } from "@/components/english/listening/practice-teacher/RangeFields";
import {
  EMPTY_TARGET,
  TargetPicker,
  targetCount,
  targetGroups,
  type Target,
} from "@/components/english/listening/practice-teacher/TargetPicker";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { isoWeekday, md, weekdayChar } from "@/lib/calendarMonth";
import { arcadeChapters } from "@/lib/math-arcade/pool";
import {
  ARCADE_CATEGORIES,
  ARCADE_GAMES,
  ARCADE_GAME_IDS,
  type ArcadeGameId,
} from "@/lib/math-arcade/types";
import { addDays, chapterOfDay, homeworkDates } from "@/lib/math-study/plan";
import { MathStudyRequestError, type MathStudyTeacherSource } from "./source";
import s from "@/components/check-sheet/checkSheet.module.css";
import arcade from "@/components/math-arcade/arcade.module.css";

/** 미리보기에 보이는 과제 날 수 */
const PREVIEW_DAYS = 7;

/** 다음 월요일 — 듣기 과제의 기본 시작일과 같다 */
const nextMonday = (today: string) => addDays(today, 8 - isoWeekday(today));

/** «월 ~ 금» · «월 · 수 · 금» */
export function weekdaysText(weekdays: readonly number[]): string {
  const days = [...new Set(weekdays)].sort((a, b) => a - b);
  if (!days.length) return "";
  const run = days.every((d, i) => i === 0 || d === days[i - 1]! + 1);
  if (run && days.length >= 3)
    return `${weekdayChar(days[0]!)} ~ ${weekdayChar(days.at(-1)!)}`;
  return days.map(weekdayChar).join(" · ");
}

/** 단원 열쇠 → «중1 · 소인수분해» */
export function useChapterTitles() {
  return useMemo(() => {
    const map = new Map<string, string>();
    for (const group of arcadeChapters())
      for (const chapter of group.chapters)
        map.set(chapter.key, `${group.grade} · ${chapter.title}`);
    return map;
  }, []);
}

export function MathStudyHomeworkForm({
  source,
  classes,
  live,
  backLabel,
  onBack,
  onCreated,
}: {
  source: MathStudyTeacherSource;
  classes: readonly MathStudyClassOption[];
  /** 지금 걸린 과제 — 대상 고르기의 «진행 중» 표시 */
  live: readonly MathStudyHomework[];
  backLabel: string;
  onBack: () => void;
  onCreated: (homework: MathStudyHomework) => void;
}) {
  const today = source.today();
  const titles = useChapterTitles();
  const sent = useRef<{ body: string; requestId: string } | null>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  const chapterRef = useRef<HTMLButtonElement>(null);
  const [dialog, setDialog] = useState<"target" | "chapter" | null>(null);
  const [target, setTarget] = useState<Target>(EMPTY_TARGET);
  const [chapterKeys, setChapterKeys] = useState<string[]>([]);
  const [games, setGames] = useState<ArcadeGameId[]>([
    ...MATH_STUDY_DEFAULT_GAMES,
  ]);
  const [rounds, setRounds] = useState(1);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [startDate, setStartDate] = useState(() => nextMonday(today));
  const [endDate, setEndDate] = useState(() => addDays(nextMonday(today), 25));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ordered = ARCADE_GAME_IDS.filter((id) => games.includes(id));
  const sortedDays = [...weekdays].sort((a, b) => a - b);
  const validPeriod = startDate >= today && endDate >= startDate;
  const dates = validPeriod
    ? homeworkDates({ startDate, endDate, weekdays: sortedDays })
    : [];
  const groups = targetGroups(target, classes);
  const count = targetCount(target, classes);
  const ready =
    count > 0 &&
    chapterKeys.length > 0 &&
    ordered.length > 0 &&
    dates.length > 0 &&
    !busy;
  const liveTargets = useMemo(
    () =>
      live.map((h) => ({
        students: h.targets.map((t) => ({
          studentId: t.studentId,
          classId: t.classId,
        })),
      })),
    [live],
  );

  async function submit() {
    if (!ready) return;
    setBusy(true);
    setError("");
    const payload = {
      classIds: target.classIds,
      studentIds: target.studentIds,
      settings: {
        chapterKeys,
        games: ordered,
        roundsPerGame: rounds,
        weekdays: sortedDays,
      },
      startDate,
      endDate,
    };
    const body = JSON.stringify(payload);
    const requestId =
      sent.current?.body === body ? sent.current.requestId : newRequestId();
    sent.current = { body, requestId };
    const input: MathStudyHomeworkCreate = { requestId, ...payload };
    try {
      onCreated(await source.create(input));
    } catch (e) {
      setError(
        e instanceof MathStudyRequestError
          ? e.message
          : "출제하지 못했습니다. 다시 눌러 주세요 — 같은 과제가 두 번 나가지 않습니다.",
      );
    } finally {
      setBusy(false);
    }
  }

  const gameNames = ordered.map((id) => ARCADE_GAMES[id].name).join(" · ");

  return (
    <>
      <div className={s.crumb}>
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onBack}>
          <Icon name="chevron" size={14} flip />
          {backLabel}
        </button>
        <b>과제 출제</b>
      </div>
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      <div className={s.assign}>
        <div className={`${s.card} ${s.pad}`}>
          <p className={s.secH}>대상</p>
          <div className={s.g2}>
            <Field label="반 · 학생" span>
              <div className={`${s.pick} ${count ? "" : s.pickEmpty}`}>
                {count ? (
                  <>
                    <b>{groups[0]!.name}</b>
                    <em>
                      {groups[0]!.count}명{groups[0]!.whole ? " 전원" : ""}
                      {groups.length > 1
                        ? ` 외 ${groups.length - 1}반 · 모두 ${count}명`
                        : ""}
                    </em>
                  </>
                ) : (
                  <em>아직 고르지 않음</em>
                )}
                <button
                  ref={pickRef}
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  onClick={() => setDialog("target")}
                >
                  대상 고르기
                </button>
              </div>
            </Field>
          </div>

          <div className={s.sep} />
          <p className={s.secH}>
            단원 <small>과제 날마다 고른 차례대로 돕니다</small>
          </p>
          <div className={s.g2}>
            <Field label="단원" span>
              <div
                className={`${s.pick} ${chapterKeys.length ? "" : s.pickEmpty}`}
              >
                {chapterKeys.length ? (
                  <>
                    <b>{titles.get(chapterKeys[0]!) ?? chapterKeys[0]}</b>
                    {chapterKeys.length > 1 ? (
                      <em>외 {chapterKeys.length - 1}단원</em>
                    ) : null}
                  </>
                ) : (
                  <em>아직 고르지 않음</em>
                )}
                <button
                  ref={chapterRef}
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  onClick={() => setDialog("chapter")}
                >
                  단원 고르기
                </button>
              </div>
            </Field>
            {chapterKeys.length > 1 ? (
              <Field span>
                <p className={s.fixed}>
                  {chapterKeys
                    .map((key, i) => `${i + 1}. ${titles.get(key) ?? key}`)
                    .join("  ")}
                </p>
              </Field>
            ) : null}
          </div>

          <div className={s.sep} />
          <p className={s.secH}>
            게임 <small>기본은 개념 게임 · 연산은 더할 수 있습니다</small>
          </p>
          <div className={s.g2}>
            {ARCADE_CATEGORIES.map((category) => (
              <Field key={category.id} label={category.label}>
                <ul
                  role="group"
                  aria-label={category.label}
                  className={s.students}
                >
                  {ARCADE_GAME_IDS.filter(
                    (id) => ARCADE_GAMES[id].category === category.id,
                  ).map((id) => (
                    <li key={id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={games.includes(id)}
                          onChange={() =>
                            setGames((all) =>
                              all.includes(id)
                                ? all.filter((g) => g !== id)
                                : [...all, id],
                            )
                          }
                        />
                        <b>{ARCADE_GAMES[id].name}</b>
                        <span>{ARCADE_GAMES[id].line}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Field>
            ))}
            <Field label="게임마다 하루 판 수" span>
              <span className={s.row}>
                <Stepper
                  label="게임마다 하루 판 수"
                  value={rounds}
                  unit="판"
                  min={1}
                  max={MATH_STUDY_ROUNDS_MAX}
                  onChange={setRounds}
                />
                <span className={s.hint}>1 ~ {MATH_STUDY_ROUNDS_MAX}</span>
              </span>
            </Field>
          </div>

          <div className={s.sep} />
          <p className={s.secH}>언제</p>
          <div className={s.g2}>
            <Field label="과제 요일" span>
              <DayPicks value={weekdays} onChange={setWeekdays} />
            </Field>
            <Field label="기간" span>
              <span className={s.row}>
                <span className={s.dateBox}>
                  <input
                    type="date"
                    aria-label="시작일"
                    min={today}
                    value={startDate}
                    onChange={(e) =>
                      e.target.value && setStartDate(e.target.value)
                    }
                  />
                  <span className={s.mut}>
                    ({weekdayChar(isoWeekday(startDate))})
                  </span>
                </span>
                <span className={s.mut}>~</span>
                <span className={s.dateBox}>
                  <input
                    type="date"
                    aria-label="끝날"
                    min={startDate}
                    value={endDate}
                    onChange={(e) =>
                      e.target.value && setEndDate(e.target.value)
                    }
                  />
                  <span className={s.mut}>
                    ({weekdayChar(isoWeekday(endDate))})
                  </span>
                </span>
                <span className={s.hint}>
                  {!validPeriod
                    ? startDate < today
                      ? "시작일은 오늘부터 고를 수 있습니다"
                      : "끝날이 시작일보다 앞입니다"
                    : weekdays.length
                      ? `과제 ${dates.length}번`
                      : "요일을 고르면 과제 수가 나옵니다"}
                </span>
              </span>
            </Field>
            <Field label="늦게 한 과제" span>
              <p className={s.fixed}>
                기한 뒤 7일까지 학생 홈의 «밀린 과제»에 남습니다
              </p>
            </Field>
          </div>
        </div>

        <section className={`${s.card} ${s.side}`} aria-label="이렇게 나갑니다">
          <header>
            <h3>이렇게 나갑니다</h3>
          </header>
          <div className={s.sideBody}>
            <ul>
              <li>
                {count ? (
                  <>
                    {groups.map((g) => g.name).join(" · ")} <b>{count}명</b>
                  </>
                ) : (
                  <>
                    대상 <b>아직 고르지 않음</b>
                  </>
                )}
              </li>
              <li>
                {gameNames ? (
                  <>
                    {gameNames} · 게임마다 하루 <b>{rounds}판</b>
                  </>
                ) : (
                  <>
                    게임 <b>아직 고르지 않음</b>
                  </>
                )}
              </li>
              <li>
                {weekdays.length ? (
                  weekdaysText(weekdays)
                ) : (
                  <>
                    요일 <b>아직 고르지 않음</b>
                  </>
                )}{" "}
                · {md(startDate)} ~ {md(endDate)}
              </li>
            </ul>
            {chapterKeys.length && dates.length ? (
              <>
                <div>
                  <div className={s.lbl} style={{ marginBottom: 6 }}>
                    앞의 과제 날
                  </div>
                  <table className={`${s.tb} ${s.plan}`} aria-label="과제 날">
                    <colgroup>
                      <col style={{ width: "26%" }} />
                      <col />
                    </colgroup>
                    <tbody>
                      {dates.slice(0, PREVIEW_DAYS).map((date, i) => {
                        const key = chapterOfDay({ chapterKeys }, i + 1);
                        return (
                          <tr key={date}>
                            <td className={s.num}>
                              {md(date)}{" "}
                              <span className={s.mut}>
                                {weekdayChar(isoWeekday(date))}
                              </span>
                            </td>
                            <td>{titles.get(key) ?? key}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className={s.note}>
                  과제 {dates.length}번 · 단원 {chapterKeys.length}개를 차례대로
                  {ordered.length ? ` · 하루 ${ordered.length * rounds}판` : ""}
                </p>
              </>
            ) : (
              <p className={s.note}>
                단원과 요일을 고르면 과제 날마다의 단원이 여기에 나옵니다.
              </p>
            )}
            <div className={`${s.row} ${s.end}`}>
              <button type="button" className={s.btn} onClick={onBack}>
                취소
              </button>
              <button
                type="button"
                className={`${s.btn} ${s.pri}`}
                disabled={!ready}
                onClick={() => void submit()}
              >
                출제하기
              </button>
            </div>
          </div>
        </section>
      </div>
      {dialog === "target" ? (
        <TargetPicker
          classes={classes}
          live={liveTargets}
          liveNoun="학습실 과제"
          initial={target}
          returnFocus={pickRef}
          onApply={(t) => {
            setTarget(t);
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}
      {dialog === "chapter" ? (
        <ChapterPicker
          initial={chapterKeys}
          returnFocus={chapterRef}
          onApply={(keys) => {
            setChapterKeys(keys);
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}
    </>
  );
}

/**
 * 단원 고르기 — 공용 고르기 창(D-159). 학생 학습실의 «단원 고르기» 창과 같은 단추 꼴이고, 누른 차례가 과제의 차례다.
 * [적용]을 눌러야 걸리고 [취소] · Esc 는 버린다.
 */
function ChapterPicker({
  initial,
  returnFocus,
  onApply,
  onCancel,
}: {
  initial: readonly string[];
  returnFocus: RefObject<HTMLButtonElement | null>;
  onApply: (keys: string[]) => void;
  onCancel: () => void;
}) {
  const [keys, setKeys] = useState<string[]>([...initial]);
  const chapters = useMemo(() => arcadeChapters(), []);
  const full = keys.length >= MATH_STUDY_CHAPTERS_MAX;
  return (
    <PickerDialog
      title="단원 고르기"
      cancelLabel="취소"
      doneLabel="적용"
      onClose={() => onApply(keys)}
      onCancel={onCancel}
      returnFocus={returnFocus}
      size="fit"
      titleAside={<span>{keys.length}개 고름</span>}
      footer={
        <span className={s.pickerFoot}>
          누른 차례대로 과제 날마다 돕니다 · 최대 {MATH_STUDY_CHAPTERS_MAX}개
        </span>
      }
    >
      <div className={arcade.chapterPicker}>
        {chapters.map((group) => (
          <section key={group.grade} className={arcade.chapterGroup}>
            <h3>{group.grade}</h3>
            <div>
              {group.chapters.map((chapter) => {
                const at = keys.indexOf(chapter.key);
                return (
                  <button
                    key={chapter.key}
                    type="button"
                    className={arcade.chapter}
                    aria-pressed={at >= 0}
                    aria-label={`${group.grade} ${chapter.title}`}
                    disabled={at < 0 && full}
                    onClick={() =>
                      setKeys((all) =>
                        all.includes(chapter.key)
                          ? all.filter((k) => k !== chapter.key)
                          : [...all, chapter.key],
                      )
                    }
                  >
                    {at >= 0 ? `${at + 1}. ` : ""}
                    {chapter.title}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </PickerDialog>
  );
}
