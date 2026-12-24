"use client";

/**
 * 지문 과제 내기 — 듣기평가 연습의 과제 출제 폼과 같은 짜임(왼쪽 카드에 묶음 넷, 오른쪽 «이렇게 나갑니다»).
 * 멱등 열쇠는 창을 열 때 하나다. 응답을 잃고 다시 눌러도 과제는 하나이고, 앞 요청이 다른 내용으로 이미 들어가 있으면(409)
 * 그때만 새 열쇠로 바꿔 «이 설정으로 새로 내기»를 받는다.
 */
import { useId, useRef, useState } from "react";

import {
  ENGLISH_READING_CLASSES_MAX,
  ENGLISH_READING_DEFAULT_RULES,
  ENGLISH_READING_PERIOD_DAYS_MAX,
  ENGLISH_READING_SETS_MAX,
  ENGLISH_READING_STUDENTS_MAX,
} from "@/contracts/englishReading.contract";
import {
  addDays,
  daysBetween,
  HOMEWORK_LATE_DAYS,
} from "@/lib/english/listening/practice/homework";

import {
  Field,
  Icon,
  newRequestId,
  Seg,
} from "../listening/practice-teacher/parts";
import s from "@/components/check-sheet/checkSheet.module.css";
import {
  EMPTY_TARGET,
  TargetPicker,
  targetStudents,
  targetText,
  type Target,
} from "../listening/practice-teacher/TargetPicker";
import { ClosedMenuNotice } from "../student-menu/ClosedMenuNotice";
import { periodText, rulesText } from "./model";
import t from "./readingTask.module.css";
import { effectiveRules, RulesFields } from "./RulesFields";
import { SetPicker } from "./SetPicker";
import {
  ReadingRequestError,
  readingErrorText,
  type ReadingSetOption,
  type ReadingTaskDetail,
  type ReadingTaskSource,
} from "./source";
import { useReading } from "./useReading";

const TITLE_MAX = 160;

export function TaskForm({
  source,
  set,
  busy,
  onBusy,
  onBack,
  onCancel = onBack,
  onCreated,
}: {
  source: ReadingTaskSource;
  /** 처음부터 담아 둘 세트 — 목록을 읽는 중이거나 못 읽어도 이 값으로 보이고 낼 수 있다 */
  set?: ReadingSetOption;
  /**
   * 내는 중 — 응답이 올 때까지 이 창을 나가는 단추를 모두 잠근다(머리의 단추는 부모의 것이라 값을 부모가 쥔다). 나갔다 다시 열면 새
   * 열쇠라, 앞 요청이 뒤늦게 들어가면 같은 과제가 둘이 된다.
   */
  busy: boolean;
  onBusy: (busy: boolean) => void;
  /** 낸 과제 목록으로 */
  onBack: () => void;
  onCancel?: () => void;
  onCreated: (task: ReadingTaskDetail, created: boolean) => void;
}) {
  const today = source.today();
  const sets = useReading("sets", (signal) => source.sets(signal));
  const classes = useReading("classes", (signal) => source.classes(signal));
  const [requestId, setRequestId] = useState(newRequestId);
  /** 앞 요청이 다른 내용으로 들어가 있어 새 열쇠를 쥐었다 */
  const [fresh, setFresh] = useState(false);
  const [title, setTitle] = useState("");
  const [setIds, setSetIds] = useState<string[]>(set ? [set.id] : []);
  const [target, setTarget] = useState<Target>(EMPTY_TARGET);
  const [startDate, setStartDate] = useState(today);
  const [dueDate, setDueDate] = useState(() => addDays(today, 7));
  const [due, setDue] = useState<"on" | "off">("on");
  const [picked, setPicked] = useState(ENGLISH_READING_DEFAULT_RULES);
  const [dialog, setDialog] = useState<"sets" | "target" | null>(null);
  const [error, setError] = useState<{ text: string; lines: string[] } | null>(
    null,
  );
  // 보관함에서 쓰던 과제와 세트에서 연 과제가 같이 살아 있을 수 있다 — 고정 id 면 이름표가 숨은 쪽 칸을 가리킨다
  const titleId = useId();
  const setsRef = useRef<HTMLButtonElement>(null);
  const targetRef = useRef<HTMLButtonElement>(null);

  const rules = effectiveRules(picked);
  const endDate = due === "on" ? dueDate : null;
  const chosen = setIds
    .map((id) => [...(sets.value ?? []), set].find((one) => one?.id === id))
    .filter((one): one is ReadingSetOption => !!one);
  const classList = classes.value ?? [];
  // 두 반에 다니는 학생은 한 번만 센다 — 서버도 한 번만 건다
  const students = new Set([
    ...target.studentIds,
    ...classList
      .filter((cls) => target.classIds.includes(cls.id))
      .flatMap((cls) => cls.students.map((student) => student.id)),
  ]).size;
  const questions = chosen.reduce((sum, set) => sum + set.questions, 0);
  const periodDays = endDate === null ? 0 : daysBetween(startDate, endDate);
  const badPeriod =
    periodDays < 0
      ? "마감이 시작보다 앞섭니다."
      : periodDays > ENGLISH_READING_PERIOD_DAYS_MAX
        ? `시작부터 마감까지는 ${ENGLISH_READING_PERIOD_DAYS_MAX}일을 넘을 수 없습니다.`
        : "";
  const tooMany =
    target.classIds.length > ENGLISH_READING_CLASSES_MAX
      ? `반은 한 번에 ${ENGLISH_READING_CLASSES_MAX}개까지 고를 수 있습니다.`
      : target.studentIds.length > ENGLISH_READING_STUDENTS_MAX
        ? `따로 고르는 학생은 ${ENGLISH_READING_STUDENTS_MAX}명까지입니다.`
        : "";
  const ready =
    chosen.length > 0 &&
    students > 0 &&
    !badPeriod &&
    !tooMany &&
    !(rules.release === "afterDue" && endDate === null);

  async function submit() {
    if (!ready || busy) return;
    onBusy(true);
    setError(null);
    try {
      const { task, created } = await source.create({
        requestId,
        title: title.trim() || chosen[0]!.title,
        setIds: chosen.map((set) => set.id),
        classIds: target.classIds,
        studentIds: target.studentIds,
        startDate,
        endDate,
        rules,
      });
      onCreated(task, created);
    } catch (e) {
      const refused = e instanceof ReadingRequestError ? e : null;
      if (refused?.code === "IDEMPOTENCY_CONFLICT") {
        setRequestId(newRequestId());
        setFresh(true);
      }
      setError({
        text: readingErrorText(e),
        lines: (refused?.issues ?? []).map((issue) =>
          [
            issue.set === null ? "" : (chosen[issue.set]?.title ?? ""),
            issue.question === null ? "" : `${issue.question + 1}번`,
          ]
            .filter(Boolean)
            .join(" · ")
            .concat(issue.set === null ? "" : " — ", issue.message),
        ),
      });
    } finally {
      onBusy(false);
    }
  }

  return (
    <>
      <div className={t.head}>
        <button
          type="button"
          className={`${s.btn} ${s.sm}`}
          disabled={busy}
          onClick={onBack}
        >
          <Icon name="chevron" size={14} flip />낸 과제
        </button>
        <h2>과제 내기</h2>
      </div>
      {error ? (
        <div role="alert" className={s.error}>
          {error.text}
          {error.lines.length ? (
            <ul className={t.issues}>
              {error.lines.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {classes.error ? (
        <p role="alert" className={s.error}>
          {classes.error}{" "}
          <button
            type="button"
            className={`${s.btn} ${s.sm}`}
            onClick={classes.reload}
          >
            반 다시 읽기
          </button>
        </p>
      ) : null}
      <div className={t.formBox}>
        <div className={`${s.assign} ${t.form}`}>
          <div className={`${s.card} ${s.pad}`}>
            <p className={s.secH}>무엇을</p>
            <div className={`${s.g2} ${t.fields}`}>
              <Field label="문제 세트" span>
                <div
                  className={`${s.pick} ${chosen.length ? "" : s.pickEmpty}`}
                >
                  {chosen.length ? (
                    <>
                      <b>{chosen.length}세트</b>
                      <em>{questions}문항 · 적힌 차례대로 풉니다</em>
                    </>
                  ) : (
                    <em>아직 고르지 않음</em>
                  )}
                  <button
                    ref={setsRef}
                    type="button"
                    className={`${s.btn} ${s.sm}`}
                    onClick={() => setDialog("sets")}
                  >
                    세트 고르기
                  </button>
                </div>
                {chosen.length ? (
                  <ol className={s.sent} aria-label="고른 세트">
                    {chosen.map((set, index) => (
                      <li key={set.id}>
                        <em>{index + 1}</em>
                        <p>
                          {set.title}
                          <small>
                            {set.exam} · {set.questions}문항
                          </small>
                        </p>
                        <button
                          type="button"
                          className={`${s.btn} ${s.xs}`}
                          aria-label={`${set.title} 빼기`}
                          onClick={() =>
                            setSetIds((now) =>
                              now.filter((id) => id !== set.id),
                            )
                          }
                        >
                          빼기
                        </button>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </Field>
              <Field label="제목" htmlFor={titleId} span>
                <input
                  id={titleId}
                  className={s.input}
                  maxLength={TITLE_MAX}
                  value={title}
                  placeholder={chosen[0]?.title ?? "비우면 첫 세트의 제목"}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Field>
            </div>

            <div className={s.sep} />
            <p className={s.secH}>대상</p>
            <Field label="반 · 학생">
              <div className={`${s.pick} ${students ? "" : s.pickEmpty}`}>
                {students ? (
                  <>
                    <b>{students}명</b>
                    <em>{targetText(target, classList)}</em>
                  </>
                ) : (
                  <em>
                    {classes.value ? "아직 고르지 않음" : "반을 읽는 중입니다."}
                  </em>
                )}
                <button
                  ref={targetRef}
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  disabled={!classes.value}
                  onClick={() => setDialog("target")}
                >
                  대상 고르기
                </button>
              </div>
            </Field>
            <ClosedMenuNotice
              menus={source.studentMenus}
              students={targetStudents(target, classList)}
            />

            <div className={s.sep} />
            <p className={s.secH}>언제</p>
            <div className={`${s.g2} ${t.fields}`}>
              <Field label="시작">
                <span className={s.row}>
                  <span className={s.dateBox}>
                    <input
                      type="date"
                      aria-label="시작 날"
                      value={startDate}
                      onChange={(e) =>
                        e.target.value && setStartDate(e.target.value)
                      }
                    />
                  </span>
                </span>
              </Field>
              <Field label="마감">
                <span className={s.row}>
                  <Seg
                    label="마감"
                    value={due}
                    options={[
                      ["on", "있음"],
                      ["off", "없음"],
                    ]}
                    onChange={setDue}
                  />
                  {due === "on" ? (
                    <span className={s.dateBox}>
                      <input
                        type="date"
                        aria-label="마감 날"
                        min={startDate}
                        value={dueDate}
                        onChange={(e) =>
                          e.target.value && setDueDate(e.target.value)
                        }
                      />
                    </span>
                  ) : null}
                </span>
                <p className={s.pathRule}>
                  {badPeriod ||
                    (due === "on"
                      ? `마감 뒤 ${HOMEWORK_LATE_DAYS}일까지는 늦게 낼 수 있습니다.`
                      : "언제든 낼 수 있습니다.")}
                </p>
              </Field>
            </div>

            <div className={s.sep} />
            <p className={s.secH}>규칙</p>
            <RulesFields
              rules={picked}
              noDue={endDate === null}
              onChange={setPicked}
            />
          </div>

          <section
            className={`${s.card} ${s.side} ${s.stickySide}`}
            aria-label="이렇게 나갑니다"
          >
            <header>
              <h3>이렇게 나갑니다</h3>
            </header>
            <div className={s.sideBody}>
              <ul>
                <li>
                  {chosen.length ? (
                    <>
                      <b>{title.trim() || chosen[0]!.title}</b> · {questions}
                      문항
                    </>
                  ) : (
                    <>
                      세트 <b>아직 고르지 않음</b>
                    </>
                  )}
                </li>
                <li>
                  {students ? (
                    <>
                      {targetText(target, classList)} — <b>{students}명</b>
                    </>
                  ) : (
                    <>
                      대상 <b>아직 고르지 않음</b>
                    </>
                  )}
                </li>
                <li>{periodText({ startDate, endDate })}</li>
                {rulesText(rules).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className={s.note}>
                {tooMany ||
                  "낸 뒤에 세트를 고쳐도 이 과제의 문항과 정답은 바뀌지 않습니다."}
              </p>
              <div className={`${s.row} ${s.end}`}>
                <button
                  type="button"
                  className={s.btn}
                  disabled={busy}
                  onClick={onCancel}
                >
                  취소
                </button>
                <button
                  type="button"
                  className={`${s.btn} ${s.pri}`}
                  disabled={!ready || busy}
                  onClick={() => void submit()}
                >
                  {fresh ? "이 설정으로 새로 내기" : "과제 내기"}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
      {dialog === "sets" ? (
        <SetPicker
          sets={sets}
          initial={setIds}
          returnFocus={setsRef}
          onApply={(ids) => {
            setSetIds(ids.slice(0, ENGLISH_READING_SETS_MAX));
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}
      {dialog === "target" ? (
        <TargetPicker
          classes={classList}
          live={[]}
          initial={target}
          returnFocus={targetRef}
          wholeDetail="지금 반에 있는 학생에게 냅니다"
          onApply={(next) => {
            setTarget(next);
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}
    </>
  );
}
