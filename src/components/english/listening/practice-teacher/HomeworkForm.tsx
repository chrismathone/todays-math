"use client";

/**
 * 과제 출제 폼(final-1 · «과제에 쓰기»로 연 꼴 final-10). 왼쪽 카드 하나에 묶음 넷(과제 틀 · 대상 · 무엇을 · 언제),
 * 맨 위의 과제 틀(원장님 2026-12-22)이 단계와 조건을 채우고, 이번만 고치거나 틀로 저장할 수 있다. 틀 표가 아직 없는 서버
 * (`templates === null`)에서는 틀 대신 «받아쓰기 틀린 문항 · 없음»만 고르는 옛 꼴이다. «무엇을»은 범위로 고르거나, «듣기 문항»
 * 화면에서 담아 온 문항(`prefill.items`)을 그 차례대로 낸다 — 틀을 골라도 담은 문항은 남는다. 오른쪽 «이렇게 나갑니다»(첫 주 일정 · 숙제 수 · 구성). 첫 주는 서버와 같은 순수 함수(`homework.ts`)로 짠다.
 * 요청은 계약(`practiceHomeworkCreateSchema`)의 꼴 그대로 — 멱등 열쇠 `requestId` 는 보내는 내용마다 하나(같은 내용 다시 보내기는 같은 열쇠).
 */
import { useRef, useState } from "react";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import type { EnglishItemRef } from "@/contracts/englishItem.contract";
import type { PracticeTemplate } from "@/contracts/listeningPracticeHttp.contract";
import { settingsForSteps } from "@/contracts/listeningPracticeSteps.contract";
import {
  addDays,
  isoWeekday,
  settingsForPicked,
} from "@/lib/english/listening/practice/homework";
import {
  DEFAULT_RELISTEN,
  KIND_LONG,
  gradeLabel,
  homeworkKinds,
  kindsFlow,
  md,
  nextMonday,
  planPreview,
  roundLabel,
  typesLabel,
  weekdayChar,
  weekdaysLabel,
} from "./model";
import {
  Field,
  Icon,
  Seg,
  Stepper,
  newRequestId,
  useRequestIdFor,
} from "./parts";
import {
  DayPicks,
  EMPTY_RANGE,
  RangeFields,
  afterText,
  rangeOf,
  rangeSettings,
  type RangeValue,
} from "./RangeFields";
import {
  SaveTemplateDialog,
  StepsDialog,
  TemplatePicker,
} from "./TemplateDialogs";
import {
  DEFAULT_CHOICE,
  flowLine,
  previewSetFor,
  savedChoice,
  type TemplateChoice,
} from "./templates";
import { ClosedMenuNotice } from "../../student-menu/ClosedMenuNotice";
import {
  EMPTY_TARGET,
  TargetPicker,
  targetCount,
  targetGroups,
  targetStudents,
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
  type PreviewSetSummary,
  type TeacherPracticeSource,
} from "./source";
import s from "@/components/check-sheet/checkSheet.module.css";

/**
 * 폼을 채워 여는 값 — 회차 통째(듣기 문항 «묶음»의 «과제에 쓰기») 또는 직접 담은 문항. `items` 는 `englishPickedItemsSchema` 를 지난
 * 값이고 차례가 곧 푸는 차례다. `summary` 는 «12문항 · 8분 20초» 한 줄 — 그대로 보인다.
 */
export type Prefill =
  | {
      grade: ListeningPracticeGrade;
      year: 2025 | 2026;
      round: 1 | 2;
      kind: ListeningPracticeSetKind;
    }
  | PickedPrefill;
export interface PickedPrefill {
  items: EnglishItemRef[];
  summary: string;
  /** `items` 와 같은 차례 — 묶음 이름 · 문항 번호 · 문장마다 시각이 있는가(없으면 받아쓰기를 할 수 없다) */
  rows: { title: string; number: number; timed: boolean }[];
}

type Dictation = HomeworkSettings["dictationScope"];

export function HomeworkForm({
  source,
  classes,
  live,
  sets,
  today,
  prefill,
  template,
  templates,
  onTemplateSaved,
  backLabel,
  onBack,
  onCreated,
  known,
}: {
  source: TeacherPracticeSource;
  classes: readonly ClassOption[];
  /** 지금 출제한 과제(대상까지) */
  live: readonly HomeworkDetail[];
  sets: readonly PreviewSetSummary[];
  today: string;
  prefill: Prefill | null;
  /** 틀의 [출제]로 열었으면 그 틀 — 없으면 기본 틀 */
  template: TemplateChoice | null;
  /** 저장한 틀 — null 이면 틀 표가 아직 없는 서버(단계를 보내지 않는다) */
  templates: readonly PracticeTemplate[] | null;
  /** [틀로 저장] 뒤 — 목록에 더한다 */
  onTemplateSaved: (template: PracticeTemplate) => void;
  backLabel: string;
  onBack: () => void;
  /** `already` = 응답은 잃었지만 앞 요청이 들어가 있었다(목록을 다시 읽어 찾았다 — 검토 2S1) */
  onCreated: (result: HomeworkCreated, already?: boolean) => void;
  /** 보내기 전에 화면이 아는 숙제 id(취소 · 끝난 것까지) — 다시 읽은 목록에서 «새로 생긴 것»을 가른다 */
  known: readonly string[];
}) {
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
  const picks = prefill && "items" in prefill ? prefill : null;
  const [from, setFrom] = useState<"picked" | "range">(
    picks ? "picked" : "range",
  );
  const [choice, setChoice] = useState<TemplateChoice>(
    template ?? DEFAULT_CHOICE,
  );
  const [mode, setMode] = useState(choice.mode);
  const [steps, setSteps] = useState(choice.steps);
  const [passMark, setPassMark] = useState(choice.settings?.passMark ?? 70);
  const [range, setRange] = useState<RangeValue>(() =>
    prefill && !("items" in prefill)
      ? {
          ...EMPTY_RANGE,
          grade: prefill.grade,
          start: `${prefill.year}-${prefill.round}`,
          kind: prefill.kind,
        }
      : withTemplate(EMPTY_RANGE, template),
  );
  const [dialog, setDialog] = useState<"pick" | "steps" | "save" | null>(null);
  const [saved, setSaved] = useState("");
  const pickTemplateRef = useRef<HTMLButtonElement>(null);
  const stepsRef = useRef<HTMLButtonElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const templateRequestId = useRequestIdFor();
  const [weekdays, setWeekdays] = useState<number[]>(
    template?.settings?.weekdays ?? [],
  );
  const [perDay, setPerDay] = useState(template?.settings?.itemsPerDay ?? 5);
  const [startDate, setStartDate] = useState(() => nextMonday(today));
  const [endDate, setEndDate] = useState(() => addDays(nextMonday(today), 25));
  const [dictation, setDictation] = useState<Dictation>("wrongOnly");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { grade, kind } = range;
  const items = from === "picked" ? (picks?.items ?? null) : null;
  // 회차가 있는 첫 문항의 회차 — 만든 자료에는 회차가 없다(서버 `resolvePicked` 와 같은 셈)
  const firstSet =
    items
      ?.map(({ setId }) => sets.find((x) => x.setId === setId))
      .find(Boolean) ?? null;
  const chosen = rangeSettings(range);
  const base: HomeworkSettings = {
    kind,
    afterRounds: chosen.afterRounds,
    // 폼에는 «정하지 않음»이 없다 — 범위를 비운 틀은 지금 고른 범위를 그대로 둔다(`withTemplate`)
    start: chosen.start!,
    weekdays: [...weekdays].sort((a, b) => a - b),
    itemsPerDay: perDay,
    startDate,
    endDate,
    dictationScope: dictation,
    dictationForm: "basic",
    passMark: templates ? passMark : 70,
    retryBelowPass: true,
    relistenAdvance: DEFAULT_RELISTEN,
  };
  // 서버가 바꿔 적는 것과 같은 셈 — 담은 문항이면 범위 칸은 첫 문항의 회차, 받아쓰기 칸은 단계에서
  const ranged = items ? settingsForPicked(base, firstSet) : base;
  const settings = templates ? settingsForSteps(ranged, steps) : ranged;
  const edited =
    mode !== choice.mode ||
    canonical(steps) !== canonical(choice.steps) ||
    (choice.settings !== null && passMark !== choice.settings.passMark);
  const validPeriod = startDate >= today && endDate >= startDate;
  // 고를 때마다 다시 짠다 — 한 숙제의 차례(수백 문항)라 가볍다
  const plan = validPeriod
    ? planPreview(
        settings,
        sets,
        items?.map((item, at) => ({ ...item, ...picks!.rows[at]! })),
      )
    : { dates: [], totalItems: 0, weeks: 0, firstWeek: [], composition: "" };
  // 문장마다 시각이 없는 문항 — 서버가 판을 열 때 그 문항의 단계만 바꾼다(`wholeListen.ts`)
  const untimed = items ? picks!.rows.filter(({ timed }) => !timed).length : 0;
  const dictated = templates
    ? mode !== "exam" && steps.blocks.some(({ kind }) => kind === "dictation")
    : dictation !== "none";
  const groups = targetGroups(target, classes);
  const count = targetCount(target, classes);
  const ready =
    count > 0 && weekdays.length > 0 && validPeriod && plan.totalItems > 0;

  // 이 대상(반 전원)에 지금 출제한 과제 — 이어지나 · 겹치나
  const existing = live.find((h) =>
    target.classIds.some((cid) => h.students.some((st) => st.classId === cid)),
  );
  const existingNote = (() => {
    if (!existing) return null;
    const kinds = kindsFlow(homeworkKinds(existing, sets));
    const head = `지금 과제(${md(existing.settings.startDate)} ~ ${md(
      existing.settings.endDate,
    )} · ${kinds})`;
    if (startDate === nextMonday(existing.settings.endDate))
      return `${head}가 끝난 다음 월요일부터 이어집니다.`;
    if (startDate <= existing.settings.endDate)
      return `${head}와 기간이 겹칩니다 — 학생은 두 과제를 다 받습니다.`;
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
      ...(templates ? { steps } : {}),
      // 안 실으면 한 문항씩 — 이 칸을 모르는 서버(배포가 엇갈린 사이)는 모르는 열쇠를 거절한다
      ...(mode === "exam" ? { mode } : {}),
      ...(items ? { pickedItems: items } : {}),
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
            ? "앞서 보낸 요청이 먼저 출제됐습니다. 과제 목록을 읽지 못했습니다 — 목록을 먼저 확인하세요."
            : "앞서 보낸 요청이 다른 설정으로 출제됐습니다. 과제 목록을 확인하세요. 이 설정으로도 출제하려면 «이 설정으로 다시 출제»를 누르세요.",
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
            ? `${practiceErrorText(e)} 과제 목록도 다시 읽지 못했습니다 — 목록에서 출제됐는지 먼저 보세요.`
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
    payload: Omit<HomeworkCreateInput, "requestId">,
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
      if (
        canonical(h.settings) !== want ||
        canonical(h.steps ?? null) !== canonical(payload.steps ?? null) ||
        (h.mode ?? "steps") !== (payload.mode ?? "steps") ||
        (h.picked ?? null) !== (payload.pickedItems?.length ?? null)
      )
        continue;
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

  // 학년은 대상 이름이 이미 말하면 뺀다(«중2 화목반» → «2025 1회부터» — final-1), 아니면 앞에(final-10)
  const sameGrade =
    groups.length > 0 &&
    groups.every((g) => g.name.startsWith(gradeLabel(grade)));
  const gradeHead = sameGrade ? "" : `${gradeLabel(grade)} · `;
  const [year, round] = range.start.split("-").map(Number) as [number, number];
  const what =
    range.scope === "round"
      ? `${gradeHead}${roundLabel(year, round)}부터`
      : `${gradeHead}${typesLabel({ type: range.types[0]!, types: [...range.types] })}만`;
  const next =
    range.scope === "round" ? afterText(range.after, grade, kind) : null;

  function applyTemplate(picked: TemplateChoice) {
    setChoice(picked);
    setMode(picked.mode);
    setSteps(picked.steps);
    setSaved("");
    if (picked.settings) {
      setRange((now) => withTemplate(now, picked));
      setPerDay(picked.settings.itemsPerDay);
      if (picked.settings.weekdays.length)
        setWeekdays(picked.settings.weekdays);
      setPassMark(picked.settings.passMark);
    }
    setDialog(null);
  }
  async function saveTemplate(name: string) {
    const body = {
      name,
      steps,
      ...(mode === "exam" ? { mode } : {}),
      settings: {
        ...chosen,
        // 담은 문항은 틀에 담지 않는다 — 범위를 비운 틀이 된다
        start: items ? null : chosen.start,
        itemsPerDay: perDay,
        weekdays: settings.weekdays,
        passMark,
      },
    };
    const made = await source.createTemplate({
      requestId: templateRequestId(body),
      ...body,
    });
    onTemplateSaved(made);
    setChoice(savedChoice(made));
    setSaved(`«${made.name}» 틀로 저장했습니다.`);
    setDialog(null);
  }

  return (
    <>
      <div className={s.crumb}>
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onBack}>
          <Icon name="chevron" size={14} flip />
          {backLabel}
        </button>
        <b>과제 출제</b>
      </div>
      {picks ? (
        <p className={s.pfnote}>
          «듣기 문항»에서 담은 문항으로 채웠습니다. 대상과 요일을 고르세요.
        </p>
      ) : prefill && !("items" in prefill) ? (
        <p className={s.pfnote}>
          듣기 문항의 «과제에 쓰기»로 채웠습니다 —{" "}
          <b>
            {gradeLabel(prefill.grade)} ·{" "}
            {roundLabel(prefill.year, prefill.round)} ·{" "}
            {KIND_LONG[prefill.kind]}
          </b>
          . 대상과 요일을 고르세요.
        </p>
      ) : template ? (
        <p className={s.pfnote}>
          과제 틀로 채웠습니다. 대상과 기간을 고르세요.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      <div className={s.assign}>
        <div className={`${s.card} ${s.pad}`}>
          {templates ? (
            <>
              <p className={s.secH}>
                과제 틀 <small>단계와 조건을 한 번에 채웁니다</small>
              </p>
              <div className={s.pick}>
                <b>{choice.name}</b>
                {edited ? <em>이번만 고침</em> : null}
                <button
                  ref={pickTemplateRef}
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  onClick={() => setDialog("pick")}
                >
                  틀 고르기
                </button>
              </div>
              <p className={s.stepsLine}>{flowLine(mode, steps, passMark)}</p>
              <span className={s.row}>
                <button
                  ref={stepsRef}
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  onClick={() => setDialog("steps")}
                >
                  이번만 고치기
                </button>
                <button
                  ref={saveRef}
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  onClick={() => setDialog("save")}
                >
                  틀로 저장
                </button>
                {saved ? (
                  <span role="status" className={s.hint}>
                    {saved}
                  </span>
                ) : null}
              </span>
              <div className={s.sep} />
            </>
          ) : null}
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
          <ClosedMenuNotice
            menus={source.studentMenus}
            students={targetStudents(target, classes)}
          />

          <div className={s.sep} />
          <p className={s.secH}>
            무엇을{" "}
            {items ? null : <small>학년의 네 회차 · 회차마다 20문항</small>}
          </p>
          {picks ? (
            <div style={{ marginBottom: 16 }}>
              <Seg
                label="무엇을 고르나"
                full
                value={from}
                options={[
                  ["range", "범위로 고르기"],
                  ["picked", `담은 문항 ${picks.items.length}개`],
                ]}
                onChange={setFrom}
              />
            </div>
          ) : null}
          {items && picks ? (
            <p className={s.fixed}>
              <b>{picks.summary}</b>
              <span className={s.hint} style={{ display: "block" }}>
                담은 차례대로 하루 문항 수만큼 나눠 나갑니다
              </span>
              {untimed && dictated ? (
                <span className={s.hint} style={{ display: "block" }}>
                  받아쓰기를 할 수 없는 문항 {untimed}개 — 음원을 통째로 다시
                  듣고 다시 풉니다
                </span>
              ) : null}
            </p>
          ) : (
            <RangeFields value={range} onChange={setRange} />
          )}

          <div className={s.sep} />
          <p className={s.secH}>언제</p>
          <div className={s.g2}>
            <Field label="과제 요일">
              <DayPicks value={weekdays} onChange={setWeekdays} />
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
                      ? `${plan.weeks}주 · 과제 ${plan.dates.length}번`
                      : "요일을 고르면 과제 수가 나옵니다"}
                </span>
              </span>
            </Field>
            <Field label="늦게 한 과제" span>
              <p className={s.fixed}>
                기한 뒤 7일까지 받고, 검사표에 «늦»으로 따로 표시합니다
              </p>
            </Field>
          </div>

          {templates ? null : (
            <>
              <div className={s.sep} />
              <p className={s.secH}>
                받아쓰기 <small>틀린 문항은 맞을 때까지 받아씁니다</small>
              </p>
              <div className={s.g2}>
                <Field>
                  <Seg
                    label="받아쓰기"
                    full
                    value={dictation}
                    options={[
                      ["wrongOnly", "틀린 문항"],
                      ["none", "없음"],
                    ]}
                    onChange={setDictation}
                  />
                </Field>
              </div>
            </>
          )}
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
                {items ? (
                  <>
                    담은 문항 <b>{items.length}문항</b>
                  </>
                ) : (
                  <>
                    {what} <b>{KIND_LONG[kind]}</b>
                    {next ? ` · 다 돌면 ${next.replace(/으로$/, "")}` : ""}
                  </>
                )}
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
                {templates ? (
                  flowLine(mode, steps, passMark)
                ) : dictation === "none" ? (
                  "받아쓰기 없음 · 한 번에 맞힘만 셉니다"
                ) : (
                  <>
                    <b>틀린 문항</b>은 맞을 때까지 받아쓰기
                  </>
                )}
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
                    과제 {plan.dates.length}번 · {plan.totalItems}문항 —{" "}
                    {plan.composition}
                  </p>
                  {items && plan.totalItems < items.length ? (
                    <p className={s.note}>
                      담은 {items.length}문항 가운데 {plan.totalItems}문항만
                      들어갑니다. 기간이나 하루 문항 수를 늘려 주세요.
                    </p>
                  ) : null}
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
                {fresh ? "이 설정으로 다시 출제" : "출제하기"}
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
      {dialog === "pick" && templates ? (
        <TemplatePicker
          templates={templates}
          current={choice.id}
          returnFocus={pickTemplateRef}
          onApply={applyTemplate}
          onCancel={() => setDialog(null)}
        />
      ) : null}
      {dialog === "steps" ? (
        <StepsDialog
          mode={mode}
          steps={steps}
          passMark={passMark}
          source={source}
          sets={sets}
          previewSetId={firstSet?.setId ?? previewSetFor(range, sets)}
          returnFocus={stepsRef}
          onApply={(nextSteps, mark, nextMode) => {
            setMode(nextMode);
            setSteps(nextSteps);
            setPassMark(mark);
            setSaved("");
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}
      {dialog === "save" ? (
        <SaveTemplateDialog
          returnFocus={saveRef}
          onSave={saveTemplate}
          onCancel={() => setDialog(null)}
        />
      ) : null}
    </>
  );
}

/** 틀의 범위로 채운다 — 범위를 비운 틀이면 지금 고른 범위를 그대로 둔다 */
const withTemplate = (
  range: RangeValue,
  template: TemplateChoice | null,
): RangeValue =>
  template?.settings?.start ? rangeOf(template.settings, range) : range;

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
