"use client";

/**
 * 새 숙제 폼(final-1 · «숙제에 쓰기»로 연 꼴 final-10). 왼쪽 카드 하나에 묶음 넷(대상 · 무엇을 · 언제 · 받아쓰기 · 합격),
 * 오른쪽 «이렇게 나갑니다»(첫 주 일정 · 숙제 수 · 구성). 첫 주는 서버와 같은 순수 함수(`homework.ts`)로 짠다.
 * 요청은 계약(`practiceHomeworkCreateSchema`)의 꼴 그대로 — 멱등 열쇠 `requestId` 는 보내는 내용마다 하나(같은 내용 다시 보내기는 같은 열쇠).
 */
import { useId, useRef, useState } from "react";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import {
  addDays,
  isoWeekday,
  type CatalogSetSummary,
} from "@/lib/english/listening/practice/homework";
import {
  DEFAULT_RELISTEN,
  GRADES,
  KIND_LONG,
  KIND_SEG,
  KINDS,
  RELISTEN_LABEL,
  ROUNDS,
  dictationLine,
  gradeLabel,
  homeworkKinds,
  kindsFlow,
  md,
  nextMonday,
  planPreview,
  roundLabel,
  roundWhen,
  typeLabel,
  weekdayChar,
  weekdaysLabel,
} from "./model";
import { Field, Icon, Seg, Stepper, Switch, newRequestId } from "./parts";
import {
  EMPTY_TARGET,
  TargetPicker,
  targetCount,
  targetGroups,
  type Target,
} from "./TargetPicker";
import {
  PracticeRequestError,
  practiceErrorText,
  type ClassOption,
  type HomeworkCreateInput,
  type HomeworkCreated,
  type HomeworkDetail,
  type HomeworkSettings,
  type RelistenAdvance,
  type TeacherPracticeSource,
} from "./source";
import s from "./practiceTeacher.module.css";

export interface Prefill {
  grade: ListeningPracticeGrade;
  year: 2025 | 2026;
  round: 1 | 2;
  kind: ListeningPracticeSetKind;
}

type Scope = "round" | "type";
type After = NonNullable<HomeworkSettings["afterRounds"]>;
type Dictation = HomeworkSettings["dictationScope"];

const TYPES = Object.keys(LISTENING_QUESTION_TYPE_LABELS).filter(
  (t) => t !== "unknown",
);

function afterText(
  after: After,
  grade: ListeningPracticeGrade,
  kind: ListeningPracticeSetKind,
) {
  const next = KINDS[KINDS.indexOf(kind) + 1];
  if (after === "nextLevel")
    return next ? `변형 ${KIND_SEG[next]}으로` : "더 올릴 단계 없음";
  if (after === "nextGrade") {
    const g = GRADES[GRADES.indexOf(grade) + 1];
    return g ? `${gradeLabel(g)} ${KIND_LONG[kind]}으로` : "다음 학년 없음";
  }
  return "거기서 끝";
}
const AFTER_LABEL: Record<After, string> = {
  nextLevel: "같은 학년 한 단계 올림",
  nextGrade: "다음 학년 같은 난이도",
  stop: "네 회차에서 끝",
};

export function HomeworkForm({
  source,
  classes,
  live,
  sets,
  today,
  prefill,
  backLabel,
  onBack,
  onCreated,
  known,
}: {
  source: TeacherPracticeSource;
  classes: readonly ClassOption[];
  /** 지금 걸린 숙제(대상까지) */
  live: readonly HomeworkDetail[];
  sets: readonly CatalogSetSummary[];
  today: string;
  prefill: Prefill | null;
  backLabel: string;
  onBack: () => void;
  /** `already` = 응답은 잃었지만 앞 요청이 들어가 있었다(목록을 다시 읽어 찾았다 — 검토 2S1) */
  onCreated: (result: HomeworkCreated, already?: boolean) => void;
  /** 보내기 전에 화면이 아는 숙제 id(취소 · 끝난 것까지) — 다시 읽은 목록에서 «새로 생긴 것»을 가른다 */
  known: readonly string[];
}) {
  const id = useId();
  /**
   * 멱등 열쇠 — 같은 내용을 다시 보내면 같은 열쇠(응답만 잃은 첫 요청을 서버가 알아본다), 내용이 바뀌면 새 열쇠
   * (안 그러면 서버가 처음 것을 돌려주고 바꾼 설정은 말없이 버려진다 — 검토 S4)
   */
  const sent = useRef<{ body: string; requestId: string } | null>(null);
  /** 409 IDEMPOTENCY_CONFLICT 뒤 — 다음 누름은 새 열쇠(단추 글도 바뀐다) */
  const [fresh, setFresh] = useState(false);
  const pickRef = useRef<HTMLButtonElement>(null);
  const [picking, setPicking] = useState(false);
  const [target, setTarget] = useState<Target>(EMPTY_TARGET);
  const [grade, setGrade] = useState<ListeningPracticeGrade>(
    prefill?.grade ?? "middle1",
  );
  const [scope, setScope] = useState<Scope>("round");
  const [start, setStart] = useState(
    prefill ? `${prefill.year}-${prefill.round}` : "2025-1",
  );
  const [type, setType] = useState("detail");
  const [kind, setKind] = useState<ListeningPracticeSetKind>(
    prefill?.kind ?? "original",
  );
  const [after, setAfter] = useState<After>("nextLevel");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [perDay, setPerDay] = useState(5);
  const [startDate, setStartDate] = useState(() => nextMonday(today));
  const [endDate, setEndDate] = useState(() => addDays(nextMonday(today), 25));
  const [dictation, setDictation] = useState<Dictation>("wrongOnly");
  const [passMark, setPassMark] = useState(70);
  const [form, setForm] = useState<"basic" | "advanced">("basic");
  const [retry, setRetry] = useState(true);
  const [relisten, setRelisten] = useState<RelistenAdvance>(DEFAULT_RELISTEN);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [year, round] = start.split("-").map(Number) as [2025 | 2026, 1 | 2];
  const settings: HomeworkSettings = {
    start:
      scope === "round"
        ? { mode: "round", grade, year, round }
        : { mode: "type", type: type as never, grades: [grade] },
    kind,
    weekdays: [...weekdays].sort((a, b) => a - b),
    itemsPerDay: perDay,
    startDate,
    endDate,
    dictationScope: dictation,
    dictationForm: form,
    passMark,
    retryBelowPass: retry,
    afterRounds: after,
    relistenAdvance: relisten,
  };
  const validPeriod = startDate >= today && endDate >= startDate;
  // 고를 때마다 다시 짠다 — 한 숙제의 차례(수백 문항)라 가볍다
  const plan = validPeriod
    ? planPreview(settings, sets)
    : { dates: [], totalItems: 0, weeks: 0, firstWeek: [], composition: "" };
  const groups = targetGroups(target, classes);
  const count = targetCount(target, classes);
  const ready =
    count > 0 && weekdays.length > 0 && validPeriod && plan.totalItems > 0;

  // 이 대상(반 전원)에 지금 걸린 숙제 — 이어지나 · 겹치나
  const existing = live.find((h) =>
    target.classIds.some((cid) => h.students.some((st) => st.classId === cid)),
  );
  const existingNote = (() => {
    if (!existing) return null;
    const kinds = kindsFlow(homeworkKinds(existing, sets));
    const head = `지금 숙제(${md(existing.settings.startDate)} ~ ${md(
      existing.settings.endDate,
    )} · ${kinds})`;
    if (startDate === nextMonday(existing.settings.endDate))
      return `${head}가 끝난 다음 월요일부터 이어집니다.`;
    if (startDate <= existing.settings.endDate)
      return `${head}와 기간이 겹칩니다 — 학생은 두 숙제를 다 받습니다.`;
    return null;
  })();

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    const payload = {
      classIds: target.classIds,
      studentIds: target.studentIds,
      settings,
    };
    const body = JSON.stringify(payload);
    const requestId =
      sent.current?.body === body ? sent.current.requestId : newRequestId();
    sent.current = { body, requestId };
    const input: HomeworkCreateInput = { requestId, ...payload };
    const before = new Set(known);
    try {
      onCreated(await source.createHomework(input));
      setFresh(false);
    } catch (e) {
      // 같은 열쇠 · 다른 내용(409 IDEMPOTENCY_CONFLICT) — 앞 요청이 이미 들어갔다. 목록을 다시 읽어 지금 설정과 같으면
      // «이미 걸렸습니다», 아니면 알리고 다음 누름은 새 열쇠로 보낸다(서버 6차 · 교사 화면 2S1)
      if (
        e instanceof PracticeRequestError &&
        e.code === "IDEMPOTENCY_CONFLICT"
      ) {
        const found = await findSent(before, payload).catch(() => undefined);
        if (found) {
          setFresh(false);
          onCreated(found, true);
          return;
        }
        sent.current = null;
        setFresh(true);
        setError(
          found === undefined
            ? "앞서 보낸 요청이 먼저 걸렸습니다. 숙제 목록을 읽지 못했습니다 — 목록을 먼저 확인하세요."
            : "앞서 보낸 요청이 다른 설정으로 걸렸습니다. 숙제 목록을 확인하세요. 이 설정으로도 걸려면 «이 설정으로 다시 걸기»를 누르세요.",
        );
        return;
      }
      // 결과를 모르는 실패(망 · 5xx) — 앞 요청이 들어갔을 수 있다. 목록을 다시 읽어 같은 숙제가 새로 생겼나 본다(검토 2S1)
      const unknown = !(e instanceof PracticeRequestError) || e.status >= 500;
      if (unknown) {
        const found = await findSent(before, payload).catch(() => undefined);
        if (found) {
          onCreated(found, true);
          return;
        }
        setError(
          found === undefined
            ? `${practiceErrorText(e)} 숙제 목록도 다시 읽지 못했습니다 — 목록에서 걸렸는지 먼저 보세요.`
            : practiceErrorText(e),
        );
        return;
      }
      setError(practiceErrorText(e));
    } finally {
      setBusy(false);
    }
  }

  /** 보낸 것과 같은 숙제(새 id · 같은 설정 · 같은 학생)가 목록에 생겼나 — 있으면 그 결과, 없으면 null */
  async function findSent(
    before: ReadonlySet<string>,
    payload: Pick<HomeworkCreateInput, "classIds" | "studentIds" | "settings">,
  ): Promise<HomeworkCreated | null> {
    const list = await source.homeworks();
    const want = canonical(payload.settings);
    const expected = new Set([
      ...(payload.studentIds ?? []),
      ...classes
        .filter((c) => (payload.classIds ?? []).includes(c.id))
        .flatMap((c) => c.students.map((st) => st.id)),
    ]);
    for (const h of list) {
      if (before.has(h.homeworkId) || h.cancelledAt) continue;
      if (canonical(h.settings) !== want) continue;
      const detail = await source.homework(h.homeworkId);
      if (
        detail.students.length &&
        detail.students.every((st) => expected.has(st.studentId))
      )
        return {
          homeworkId: h.homeworkId,
          revision: h.revision,
          students: detail.students.length,
          sequenceLength: h.sequenceLength,
        };
    }
    return null;
  }

  const dict = dictationLine(settings);
  // 학년은 대상 이름이 이미 말하면 뺀다(«중2 화목반» → «2025 1회부터» — final-1), 아니면 앞에(final-10)
  const sameGrade =
    groups.length > 0 &&
    groups.every((g) => g.name.startsWith(gradeLabel(grade)));
  const gradeHead = sameGrade ? "" : `${gradeLabel(grade)} · `;
  const what =
    scope === "round"
      ? `${gradeHead}${roundLabel(year, round)}부터`
      : `${gradeHead}${typeLabel(type)}만`;
  const next = scope === "round" ? afterText(after, grade, kind) : null;

  return (
    <>
      <div className={s.crumb}>
        <button type="button" className={s.link} onClick={onBack}>
          <Icon name="chevron" size={14} flip />
          {backLabel}
        </button>
        <b>새 숙제</b>
      </div>
      {prefill ? (
        <p className={s.pfnote}>
          회차 표의 «숙제에 쓰기»로 채웠습니다 —{" "}
          <b>
            {gradeLabel(prefill.grade)} ·{" "}
            {roundLabel(prefill.year, prefill.round)} ·{" "}
            {KIND_LONG[prefill.kind]}
          </b>
          . 대상과 요일을 고르세요.
        </p>
      ) : null}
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
                  onClick={() => setPicking(true)}
                >
                  대상 고르기
                </button>
              </div>
            </Field>
          </div>

          <div className={s.sep} />
          <p className={s.secH}>
            무엇을 <small>학년의 네 회차 · 회차마다 20문항</small>
          </p>
          <div className={s.g2}>
            <Field label="학년" span>
              <Seg
                label="학년"
                full
                value={grade}
                options={GRADES.map((g) => [g, gradeLabel(g)] as const)}
                onChange={setGrade}
              />
            </Field>
            <Field label="범위">
              <Seg
                label="범위"
                full
                value={scope}
                options={[
                  ["round", "회차 차례로"],
                  ["type", "유형만"],
                ]}
                onChange={setScope}
              />
            </Field>
            {scope === "round" ? (
              <Field label="시작 회차" htmlFor={`${id}-start`}>
                <select
                  id={`${id}-start`}
                  className={s.select}
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                >
                  {ROUNDS.map((r) => (
                    <option
                      key={`${r.year}-${r.round}`}
                      value={`${r.year}-${r.round}`}
                    >
                      {roundLabel(r.year, r.round)} ·{" "}
                      {roundWhen(r.year, r.round)}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field label="유형" htmlFor={`${id}-type`}>
                <select
                  id={`${id}-type`}
                  className={s.select}
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {typeLabel(t)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="난이도">
              <Seg
                label="난이도"
                full
                value={kind}
                options={KINDS.map((k) => [k, KIND_SEG[k]] as const)}
                onChange={setKind}
              />
            </Field>
            {scope === "round" ? (
              <Field label="네 회차를 다 돌면" htmlFor={`${id}-after`}>
                <select
                  id={`${id}-after`}
                  className={s.select}
                  value={after}
                  onChange={(e) => setAfter(e.target.value as After)}
                >
                  {(Object.keys(AFTER_LABEL) as After[]).map((a) => (
                    <option key={a} value={a}>
                      {AFTER_LABEL[a]} · {afterText(a, grade, kind)}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}
          </div>

          <div className={s.sep} />
          <p className={s.secH}>언제</p>
          <div className={s.g2}>
            <Field label="숙제 요일">
              <div role="group" aria-label="숙제 요일" className={s.days}>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={s.day}
                    aria-pressed={weekdays.includes(d)}
                    onClick={() =>
                      setWeekdays((w) =>
                        w.includes(d) ? w.filter((x) => x !== d) : [...w, d],
                      )
                    }
                  >
                    {weekdayChar(d)}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="하루 문항 수">
              <span className={s.row}>
                <Stepper
                  label="하루 문항 수"
                  value={perDay}
                  unit="문항"
                  min={1}
                  max={20}
                  onChange={setPerDay}
                />
                <span className={s.hint}>1 ~ 20</span>
              </span>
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
                      ? `${plan.weeks}주 · 숙제 ${plan.dates.length}번`
                      : "요일을 고르면 숙제 수가 나옵니다"}
                </span>
              </span>
            </Field>
            <Field label="늦게 한 숙제" span>
              <p className={s.fixed}>
                기한 뒤 7일까지 받고, 검사표에 «늦»으로 따로 표시합니다
              </p>
            </Field>
          </div>

          <div className={s.sep} />
          <p className={s.secH}>
            받아쓰기 · 합격{" "}
            <small>
              «없음»이면 검사표에 합격률 칸이 빠지고 한 번에 맞힘만 보입니다
            </small>
          </p>
          <div className={s.g2}>
            <Field label="받아쓰기">
              <Seg
                label="받아쓰기"
                full
                value={dictation}
                options={[
                  ["none", "없음"],
                  ["all", "전부"],
                  ["wrongOnly", "틀린 것만"],
                ]}
                onChange={setDictation}
              />
            </Field>
            {dictation !== "none" ? (
              <>
                <Field label="합격선(받아쓰기 점수)">
                  <span className={s.row}>
                    <Stepper
                      label="합격선"
                      value={passMark}
                      unit="점"
                      min={50}
                      max={100}
                      step={5}
                      onChange={setPassMark}
                    />
                    <span className={s.hint}>50 ~ 100</span>
                  </span>
                </Field>
                <Field label="받아쓰기 꼴" span>
                  <Seg
                    label="받아쓰기 꼴"
                    full
                    value={form}
                    options={[
                      ["basic", "기본형 · 핵심어 빈칸"],
                      ["advanced", "심화형 · 문장 전체"],
                    ]}
                    onChange={setForm}
                  />
                </Field>
                <Field span>
                  <Switch
                    checked={retry}
                    onChange={setRetry}
                    title="합격선 미달이면 다시"
                    detail="합격할 때까지 받아쓰기를 다시 합니다"
                  />
                </Field>
              </>
            ) : null}
            {/* 리드 2026-12-11 — 숙제를 만들 때 고르는 옵션(기본은 시험 종류의 값 · 전국 듣기평가 = 누를 때만) */}
            <Field label="다시 듣기 넘어가기">
              <Seg
                label="다시 듣기 넘어가기"
                full
                value={relisten}
                options={[
                  ["manual", RELISTEN_LABEL.manual],
                  ["auto", RELISTEN_LABEL.auto],
                ]}
                onChange={setRelisten}
              />
            </Field>
            <p className={`${s.hint} ${s.relistenHint}`}>
              {relisten === "manual"
                ? "문장마다 멈추고 [다시 재생] · [다음]을 기다립니다"
                : "0.8초 쉬고 다음 문장으로 끝까지 이어 갑니다"}
            </p>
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
                {what} <b>{KIND_LONG[kind]}</b>
                {next ? ` · 다 돌면 ${next.replace(/으로$/, "")}` : ""}
              </li>
              <li>
                {weekdays.length ? (
                  weekdaysLabel(settings.weekdays)
                ) : (
                  <>
                    요일 <b>아직 고르지 않음</b>
                  </>
                )}{" "}
                · 하루 <b>{perDay}문항</b> · {md(startDate)} ~ {md(endDate)}
              </li>
              <li>
                {dict.tail ? (
                  <>
                    {dict.scope} · <b>{passMark}점</b>{" "}
                    {dict.tail.replace(`${passMark}점 `, "")}
                  </>
                ) : (
                  "받아쓰기 없음 · 한 번에 맞힘만 셉니다"
                )}
              </li>
              <li>
                다시 듣기는 <b>{RELISTEN_LABEL[relisten]}</b> 다음 문장으로
                {relisten === "auto" ? "(0.8초 쉼)" : ""}
              </li>
            </ul>
            {count && weekdays.length && validPeriod ? (
              plan.totalItems ? (
                <>
                  <div>
                    <div className={s.lbl} style={{ marginBottom: 6 }}>
                      첫 주
                    </div>
                    <table className={`${s.tb} ${s.plan}`} aria-label="첫 주">
                      <colgroup>
                        <col style={{ width: "34%" }} />
                        <col />
                        <col style={{ width: "30%" }} />
                      </colgroup>
                      <tbody>
                        {plan.firstWeek.map((p) => (
                          <tr key={p.date}>
                            <td className={s.num}>
                              {md(p.date)}{" "}
                              <span className={s.mut}>
                                {weekdayChar(isoWeekday(p.date))}
                              </span>
                            </td>
                            <td>{p.sets}</td>
                            <td className={`${s.num} ${s.r}`}>{p.numbers}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className={s.note}>
                    숙제 {plan.dates.length}번 · {plan.totalItems}문항 —{" "}
                    {plan.composition}
                  </p>
                  {existingNote ? (
                    <p className={s.note}>{existingNote}</p>
                  ) : null}
                </>
              ) : (
                <p className={s.note}>
                  고른 회차 · 유형에 준비된 세트가 아직 없습니다.
                </p>
              )
            ) : (
              <p className={s.note}>
                대상과 요일을 고르면 첫 주 일정이 여기에 나옵니다.
              </p>
            )}
            <div className={`${s.row} ${s.end}`}>
              <button type="button" className={s.btn} onClick={onBack}>
                취소
              </button>
              <button
                type="button"
                className={`${s.btn} ${s.pri}`}
                disabled={!ready || busy}
                onClick={() => void submit()}
              >
                {fresh ? "이 설정으로 다시 걸기" : "숙제 걸기"}
              </button>
            </div>
          </div>
        </section>
      </div>
      {picking ? (
        <TargetPicker
          classes={classes}
          live={live}
          initial={target}
          returnFocus={pickRef}
          onApply={(t) => {
            setTarget(t);
            setPicking(false);
          }}
          onCancel={() => setPicking(false)}
        />
      ) : null}
    </>
  );
}

/** 열쇠 차례를 맞춘 JSON — 서버가 돌려준 설정과 보낸 설정을 견준다 */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v as Record<string, unknown>).sort(([a], [b]) =>
            a < b ? -1 : a > b ? 1 : 0,
          ),
        )
      : v,
  );
}
