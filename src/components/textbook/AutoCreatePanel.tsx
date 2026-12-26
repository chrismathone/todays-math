"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { newRequestId } from "@/lib/textbook/client";
import type { TextbookAcademyConfig } from "@/contracts/textbookAcademy.contract";
import type { QuickCreateApi } from "@/lib/textbook/quickCreateClient";
import {
  QUICK_CREATE_HIGH_COURSE,
  QUICK_CREATE_HIGH_UNAVAILABLE,
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  availableQuickCreateComponents,
  minimumQuickCreateProblemCount,
  quickCreateScopeLabel,
  quickCreateSelectionInput,
  type QuickCreateCatalog,
  type QuickCreateComponents,
  type QuickCreateResult,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import {
  DEFAULT_TEXTBOOK_THEME,
  defaultComponentOrder,
  type QuickCreateComponentOrder,
  type TextbookTheme,
} from "@/contracts/textbookQuickCreateLayout.contract";
import { DEFAULT_TEXTBOOK_CAST } from "@/lib/textbook/characters";
import {
  QUICK_CREATE_COMPONENT_LIST,
  QUICK_CREATE_CONCEPT_FORMATS,
  TEXTBOOK_CONCEPT_FORMATS_OPEN,
  type QuickCreateConceptFormat,
} from "./quickCreateComponentList";
import {
  isDefaultTheme,
  QuickCreateReview,
  type QuickCreateReviewPlan,
} from "./QuickCreateReview";
import styles from "./AutoCreatePanel.module.css";

const GRADES = [
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
  QUICK_CREATE_HIGH_COURSE,
];
const HIGH_UNAVAILABLE = new Set<keyof QuickCreateComponents>(
  QUICK_CREATE_HIGH_UNAVAILABLE,
);
type CatalogUnit = QuickCreateCatalog["units"][number] & {
  availability?: Record<
    QuickCreateInput["difficulty"],
    { total: number; written: number }
  >;
};
const DIFFICULTY_LABELS = {
  basic: "기초",
  standard: "표준",
  challenge: "심화",
};
const COMPONENTS = QUICK_CREATE_COMPONENT_LIST;
/**
 * 교재 만들기의 세 단계 — 무엇을 담나 · 어떻게 놓이나 · 고치고 PDF 로(2026-12-09 Wire A · Hi-fi H1,
 * 3단계는 2026-12-10 원장님 «세부 편집»으로 — Wire B2). «조판»이라는 낱말은 PDF 에만 쓴다.
 * 이 판은 1 · 2단계를 맡는다. 2단계의 «초안 담기»로 담으면 3단계(세부 편집)는 교재 화면이 `CreateFrame` 안에 그린다.
 */
export const CREATE_STEPS = ["범위와 구성", "구성 확인", "세부 편집"] as const;
type Step = "scope" | "review";
const STEP_INDEX: Record<Step, 0 | 1> = { scope: 0, review: 1 };
const RECOMMENDED_COMPONENTS: QuickCreateComponents =
  RECOMMENDED_QUICK_CREATE_COMPONENTS;

const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "교재를 만들지 못했습니다. 다시 시도해 주세요.";

/**
 * 위 단계 띠 — 지금 단계는 강조, 지난 단계는 «끝». 3단계 세부 편집(교재 화면 쪽)도 같은 띠를 쓴다.
 */
export function CreateSteps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className={styles.steps} aria-label="교재 만들기 단계">
      {CREATE_STEPS.map((label, index) => (
        <li
          key={label}
          aria-current={index === current ? "step" : undefined}
          data-done={index < current ? "true" : undefined}
        >
          <span>{index < current ? "✓" : index + 1}</span>
          {label}
          {index < current ? (
            <span className={styles.visuallyHidden}> · 끝</span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * 아래 고정 바 — 요약 한 줄과 이전/다음. 요약과 돌아가기는 여기 한 곳에만 둔다(Wire A — 단계마다 머리 요약 · 돌아가기 단추를 두지 않는다).
 */
export function CreateBar({
  title,
  titleAction,
  detail,
  note,
  children,
}: {
  title: ReactNode;
  /** 바 위에 붙어 다니는 한 줄(2단계 «되돌릴 수 없음»). 바와 같이 아래에 고정된다. */
  note?: ReactNode;
  /** 제목 바로 옆의 작은 단추(3단계 «제목 바꾸기»). */
  titleAction?: ReactNode;
  detail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.bar} role="group" aria-label="교재 만들기 진행">
      {note ? <div className={styles.barNote}>{note}</div> : null}
      <p className={styles.barSummary} aria-live="polite">
        <strong>{title}</strong>
        {titleAction}
        {detail ? <span> · {detail}</span> : null}
      </p>
      <div className={styles.barActions}>{children}</div>
    </div>
  );
}

/**
 * 3단계 «세부 편집»의 판 — 다른 단계와 같은 흰 카드 안에 위 단계 띠 · 한 줄 알림 띠 · 아래 고정 바를 둔다
 * (리드 2026-12-09 «머리가 거칠다» · 원장님 2026-12-10 Wire B2). 교재 화면이 그린다.
 */
export function CreateFrame({
  notice,
  noticeKind,
  noticeStamp,
  bar,
  children,
}: {
  notice?: ReactNode;
  /** «warn» — 막힘 · 실패는 주의 색(2단계 «되돌릴 수 없음»과 같은 노랑). 없으면 끝난 일의 초록 */
  noticeKind?: "warn";
  /**
   * 알림이 새로 섰다는 표 — 바뀌면 알림 줄로 스크롤한다. 아래로 내려 고친 뒤 아래 바의 «PDF 만들기»를 누르면 막힘 알림이
   * 화면 위 밖에 찍혀 «아무 일 없음»으로 보였다(검토 2026-12-10 F1). 이미 보이면 움직이지 않는다(`block: "nearest"`).
   */
  noticeStamp?: unknown;
  bar: ReactNode;
  children: ReactNode;
}) {
  const noticeRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (noticeStamp == null) return;
    noticeRef.current?.scrollIntoView?.({
      block: "nearest",
      behavior: "smooth",
    });
  }, [noticeStamp]);
  return (
    <section className={styles.creator} aria-label="교재 만들기">
      <CreateSteps current={2} />
      {notice ? (
        <p
          ref={noticeRef}
          role="status"
          className={styles.notice}
          data-kind={noticeKind}
        >
          {notice}
        </p>
      ) : null}
      {/* 고정 바 높이만큼 끝 여백 — 맨 끝까지 내리면 지면 띠의 쪽 이름 줄이 바 뒤에 숨지 않는다 */}
      <div className={`${styles.stage} ${styles.frameStage}`}>{children}</div>
      {bar}
    </section>
  );
}

export function AutoCreatePanel({
  api,
  onCreated,
  onCancel,
}: {
  api: QuickCreateApi;
  onCreated: (result: QuickCreateResult) => Promise<void>;
  /** 목록으로 — 만들기 전에만 누를 수 있다 */
  onCancel?: () => void;
}) {
  const [gradeLabel, setGradeLabel] = useState("중2");
  const [chosenSemester, setSemester] = useState<1 | 2>(1);
  const [catalog, setCatalog] = useState<QuickCreateCatalog | null>(null);
  const [startId, setStartId] = useState("");
  const [endId, setEndId] = useState("");
  const [difficulty, setDifficulty] = useState<
    "basic" | "standard" | "challenge"
  >("standard");
  const [count, setCount] = useState("8");
  const [chosenComponents, setComponents] = useState<QuickCreateComponents>(
    RECOMMENDED_COMPONENTS,
  );
  const [chosenLectureQr, setInsertLectureQr] = useState(false);
  const [linkDailyTests, setLinkDailyTests] = useState(false);
  const [cast, setCast] = useState({ ...DEFAULT_TEXTBOOK_CAST });
  const [step, setStep] = useState<Step>("scope");
  const [rangeOpen, setRangeOpen] = useState<"start" | "end" | null>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const endButton = useRef<HTMLButtonElement>(null);
  const [order, setOrder] = useState<QuickCreateComponentOrder>(
    defaultComponentOrder,
  );
  const [theme, setTheme] = useState<TextbookTheme>(DEFAULT_TEXTBOOK_THEME);
  const [chosenFormat, setFormat] =
    useState<QuickCreateConceptFormat>("dialogue");
  const panelRef = useRef<HTMLElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [academy, setAcademy] = useState<TextbookAcademyConfig | null>(null);
  const request = useRef<{ plan: string; id: string } | null>(null);
  const high = gradeLabel === QUICK_CREATE_HIGH_COURSE;
  const schoolLevel = high
    ? "high"
    : gradeLabel.startsWith("초")
      ? "elementary"
      : "middle";
  const grade = high ? 1 : Number(gradeLabel.slice(1));
  // 공통수학1은 과목이 곧 1학기이고 개념 원고가 없다. 고른 값은 남겨 두어 초 · 중으로 돌아오면 그대로다.
  const semester = high ? 1 : chosenSemester;
  const components = availableQuickCreateComponents(
    schoolLevel,
    chosenComponents,
  );
  const insertLectureQr = chosenLectureQr && !high;
  const format: QuickCreateConceptFormat = high ? "dialogue" : chosenFormat;

  // 표지 학원 이름 — 지점관리 «교재 표지»의 값(만들 때 판본에 얼린다). 못 읽으면 안내 줄을 비운다.
  useEffect(() => {
    let cancelled = false;
    api
      .academy?.()
      .then((next) => {
        if (!cancelled) setAcademy(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [api]);

  useEffect(() => {
    let cancelled = false;
    api
      .listUnits({ schoolLevel, grade, semester })
      .then((next) => {
        if (cancelled) return;
        setCatalog(next);
        setStartId(next.units[0]?.id ?? "");
        setEndId(next.units[0]?.id ?? "");
        setLoadError(null);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setCatalog(null);
          setLoadError(errorMessage(reason));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [api, schoolLevel, grade, semester, reload]);

  function changeScope(change: () => void) {
    setCatalog(null);
    setStartId("");
    setEndId("");
    setLoadError(null);
    setError(null);
    change();
  }
  const units: CatalogUnit[] = catalog?.units ?? [];
  const startIndex = units.findIndex((unit) => unit.id === startId);
  const endIndex = units.findIndex((unit) => unit.id === endId);
  const selected =
    startIndex >= 0 && endIndex >= startIndex
      ? units.slice(startIndex, endIndex + 1)
      : [];
  const enabled = Object.values(components).filter(Boolean).length;
  const contentEnabled = Object.entries(components).some(
    ([key, value]) => key !== "cover" && value,
  );
  const problemComponents = [
    components.practice,
    components.workedExamples,
    components.written,
    components.review,
    components.assessment,
    components.basicCheck,
    components.reasoning,
  ].filter(Boolean).length;
  const problemCount = Number(count);
  const minimumProblemCount = minimumQuickCreateProblemCount(components);
  const validCount =
    Number.isSafeInteger(problemCount) &&
    problemCount >= minimumProblemCount &&
    problemCount <= 30;
  const nonWrittenStages = COMPONENTS.filter(
    ({ key }) =>
      (key === "practice" ||
        key === "workedExamples" ||
        key === "review" ||
        key === "assessment" ||
        key === "basicCheck") &&
      components[key],
  ).map(({ label }) => label);
  const availability = selected.map((unit) => unit.availability?.[difficulty]);
  const knownAvailability = availability.flatMap((value) =>
    value ? [value] : [],
  );
  const availabilityComplete =
    selected.length > 0 && knownAvailability.length === selected.length;
  const availableTotal = knownAvailability.reduce(
    (total, value) => total + value.total,
    0,
  );
  const availableWritten = knownAvailability.reduce(
    (total, value) => total + value.written,
    0,
  );
  // 한 소단원에는 유형마다 한 문항만 담긴다. 유형 수를 보내는 과목(공통수학1)은 그것이 담을 수 있는 상한이다.
  const families = selected.flatMap((unit) =>
    unit.families ? [unit.families[difficulty]] : [],
  );
  const familyTotal =
    families.length > 0 && families.length === selected.length
      ? families.reduce((total, value) => total + value, 0)
      : null;
  const stockedUnits = units.filter((unit) => unit.problemCount > 0).length;
  const shortageUnits =
    availabilityComplete && validCount
      ? selected.filter((unit) => {
          const value = unit.availability![difficulty];
          const supply = nonWrittenStages.length ? value.total : value.written;
          return (
            Math.min(supply, unit.families?.[difficulty] ?? supply) <
            problemCount
          );
        }).length
      : 0;
  const noAvailableQuestions =
    availabilityComplete &&
    (nonWrittenStages.length ? availableTotal : availableWritten) === 0;
  const learningContentEnabled =
    quickCreateSelectionInput(components).includeConcepts;
  const noQuestionContent =
    problemComponents > 0 && noAvailableQuestions && !learningContentEnabled;
  const ready =
    catalog?.writerReady !== false &&
    selected.length > 0 &&
    contentEnabled &&
    (!problemComponents || validCount) &&
    !noQuestionContent;
  const plan: QuickCreateReviewPlan = {
    schoolLevel,
    grade,
    semester,
    startUnitId: startId,
    endUnitId: endId,
    difficulty,
    problemCountPerUnit: problemComponents ? problemCount : 8,
    ...quickCreateSelectionInput(components),
    ...(insertLectureQr ? { insertLectureQr: true } : {}),
    ...(linkDailyTests ? { linkDailyTests: true } : {}),
  };
  /**
   * The creation request: the plan, then what step 2 decided. An untouched order or colour sends
   * nothing, so the request is today's; the format is sent only once its lane is open.
   */
  async function start() {
    if (!ready || busy) return;
    const body: Omit<QuickCreateInput, "requestId"> = {
      ...plan,
      ...(format === "book" ? {} : { cast }),
      ...(JSON.stringify(order) !== JSON.stringify(defaultComponentOrder())
        ? { componentOrder: order }
        : {}),
      ...(isDefaultTheme(theme) ? {} : { theme }),
      ...(TEXTBOOK_CONCEPT_FORMATS_OPEN && format !== "dialogue"
        ? ({ conceptFormat: format } as object)
        : {}),
    };
    const serialized = JSON.stringify(body);
    if (request.current?.plan !== serialized)
      request.current = { plan: serialized, id: newRequestId() };
    setBusy(true);
    setError(null);
    try {
      const result = await api.create({
        ...body,
        requestId: request.current.id,
      });
      await onCreated(result);
      request.current = null;
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }
  const showStep = (next: Step) => {
    setError(null);
    setStep(next);
    panelRef.current?.scrollIntoView?.({ block: "start" });
  };
  const formatLabel =
    QUICK_CREATE_CONCEPT_FORMATS.find((entry) => entry.key === format)?.label ??
    "대화형";
  const scopeTitle = selected.length
    ? `${quickCreateScopeLabel({ schoolLevel, grade, semester })} · 소단원 ${selected.length}개`
    : "학습 범위를 선택하세요";
  const plannedTotal =
    familyTotal === null
      ? selected.length * problemCount
      : families.reduce(
          (total, value) => total + Math.min(value, problemCount),
          0,
        );
  const problemText =
    problemComponents && validCount ? ` · 최대 ${plannedTotal}문제` : "";
  const rangePicker = rangeOpen ? (
    <PickerDialog
      title={rangeOpen === "start" ? "시작 범위 고르기" : "끝 범위 고르기"}
      onClose={() => setRangeOpen(null)}
      returnFocus={rangeOpen === "start" ? startButton : endButton}
      size="fit"
    >
      <div
        role="radiogroup"
        aria-label={rangeOpen === "start" ? "시작 범위" : "끝 범위"}
        className={styles.rangeList}
      >
        {units.map((unit, index) => {
          const hidden = rangeOpen === "end" && index < startIndex;
          if (hidden) return null;
          const chosen = (rangeOpen === "start" ? startId : endId) === unit.id;
          const chapterHead =
            index === 0 || units[index - 1]?.chapter !== unit.chapter;
          const count = unit.availability?.[difficulty]?.total;
          return (
            <div key={unit.id}>
              {chapterHead ? (
                <p className={styles.rangeChapter}>{unit.chapter}</p>
              ) : null}
              <label className={styles.rangeOption}>
                <input
                  type="radio"
                  name={`quick-create-${rangeOpen}`}
                  checked={chosen}
                  onChange={() => {
                    if (rangeOpen === "start") {
                      setStartId(unit.id);
                      if (index > endIndex) setEndId(unit.id);
                    } else setEndId(unit.id);
                  }}
                />
                <span>{unit.label}</span>
                {count !== undefined ? (
                  <small>
                    {DIFFICULTY_LABELS[difficulty]} {count}문제
                  </small>
                ) : null}
              </label>
            </div>
          );
        })}
      </div>
    </PickerDialog>
  ) : null;

  const scopeStep = (
    <>
      {catalog?.writerReady === false && (
        <p role="status">
          교재 제작 기능을 업데이트하고 있습니다. 잠시 후 다시 시도해 주세요.
        </p>
      )}
      <fieldset disabled={busy} className={styles.fields}>
        <legend className={styles.visuallyHidden}>범위와 구성</legend>
        <div className={styles.scope}>
          <label>
            학년
            <select
              value={gradeLabel}
              onChange={(event) =>
                changeScope(() => setGradeLabel(event.target.value))
              }
            >
              {GRADES.map((label) => (
                <option key={label}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            학기
            <select
              value={semester}
              disabled={high}
              onChange={(event) =>
                changeScope(() =>
                  setSemester(event.target.value === "2" ? 2 : 1),
                )
              }
            >
              <option value="1">1학기</option>
              <option value="2">2학기</option>
            </select>
          </label>
          <label>
            난이도
            <select
              value={difficulty}
              onChange={(event) =>
                setDifficulty(event.target.value as typeof difficulty)
              }
            >
              <option value="basic">기초 · 연산과 기본</option>
              <option value="standard">표준 · 기본과 응용</option>
              <option value="challenge">심화 · 응용과 심화</option>
            </select>
          </label>
          <label>
            소단원당 최대 문제 수
            <input
              type="number"
              min={minimumProblemCount}
              max="30"
              value={count}
              disabled={!problemComponents}
              aria-describedby="quick-create-availability"
              onChange={(event) => setCount(event.target.value)}
            />
          </label>
        </div>
        {loadError ? (
          <div role="alert" className={styles.error}>
            {loadError}{" "}
            <button
              type="button"
              onClick={() => {
                setLoadError(null);
                setReload((value) => value + 1);
              }}
            >
              범위 다시 불러오기
            </button>
          </div>
        ) : !catalog ? (
          <p role="status">선택한 학기의 범위를 불러오는 중입니다.</p>
        ) : units.length === 0 ? (
          <p className={styles.error}>
            이 학기의 문제 범위가 아직 준비되지 않았습니다.
          </p>
        ) : null}
        <div className={styles.scope}>
          <div className={styles.rangeField}>
            <span>시작 범위</span>
            <div className={styles.pick}>
              <strong>
                {units.find((unit) => unit.id === startId)?.label ?? "—"}
              </strong>
              <button
                type="button"
                ref={startButton}
                aria-label="시작 범위 고르기"
                disabled={!units.length}
                onClick={() => setRangeOpen("start")}
              >
                고르기
              </button>
            </div>
          </div>
          <span className={styles.rangeArrow} aria-hidden="true">
            →
          </span>
          <div className={styles.rangeField}>
            <span>끝 범위</span>
            <div className={styles.pick}>
              <strong>
                {units.find((unit) => unit.id === endId)?.label ?? "—"}
              </strong>
              <button
                type="button"
                ref={endButton}
                aria-label="끝 범위 고르기"
                disabled={!units.length}
                onClick={() => setRangeOpen("end")}
              >
                고르기
              </button>
            </div>
          </div>
        </div>
        <div className={styles.formatRow}>
          <span>형태</span>
          <div className={styles.segments} role="radiogroup" aria-label="형태">
            {QUICK_CREATE_CONCEPT_FORMATS.map((entry) => {
              const open =
                !high &&
                (entry.key === "dialogue" || TEXTBOOK_CONCEPT_FORMATS_OPEN);
              return (
                <button
                  key={entry.key}
                  type="button"
                  role="radio"
                  aria-checked={!high && format === entry.key}
                  disabled={!open}
                  onClick={() => setFormat(entry.key)}
                >
                  {entry.label}
                  {open ? "" : " · 준비 중"}
                </button>
              );
            })}
          </div>
        </div>
        {academy ? (
          <p className={styles.academyNote}>
            표지 학원 이름:{" "}
            {academy.latin
              ? `${academy.name} · ${academy.latin}`
              : academy.name}
            (지점관리에서 바꿈)
          </p>
        ) : null}
        {selected.length > 0 && problemComponents > 0 ? (
          <div
            id="quick-create-availability"
            className={styles.availability}
            aria-live="polite"
          >
            <strong>
              {availabilityComplete
                ? `${DIFFICULTY_LABELS[difficulty]} 난이도 사용 가능 ${availableTotal}문제 · 서술형 ${availableWritten}문제 포함`
                : "선택한 난이도의 사용 가능한 문제 수는 만들 때 확인합니다."}
            </strong>
            {familyTotal !== null ? (
              <p>
                서로 다른 유형 {familyTotal}가지 · 소단원마다 유형별로 1문제씩
                담습니다. {gradeLabel} 소단원 {units.length}개 중 {stockedUnits}
                개에 문제가 준비되어 있습니다.
              </p>
            ) : null}
            <p>
              선택한 난이도의 문제만 소단원당 목표 최대 수까지 담습니다. 문제가
              부족하면 준비된 만큼 담고, 빈 문제 구성은 생략합니다.
            </p>
            {noQuestionContent ? (
              <p role="alert" className={styles.error}>
                사용 가능한 문제가 없습니다. 범위나 난이도를 바꾸거나 개념
                구성을 켜 주세요.
              </p>
            ) : noAvailableQuestions ? (
              <p className={styles.adjustment}>
                사용 가능한 문제가 없어 문제 구성은 생략합니다. 켜 둔 개념과
                다른 구성은 그대로 담습니다.
              </p>
            ) : shortageUnits > 0 ? (
              <p className={styles.adjustment}>
                문제가 부족한 {shortageUnits}개 소단원은 목표 최대 수보다 적게
                담습니다.
              </p>
            ) : null}
            {components.written ? (
              <p className={styles.adjustment}>
                {nonWrittenStages.length
                  ? `서술형이 부족하면 부족한 수만큼 켜 둔 ${nonWrittenStages.join("·")}에 자동 배분합니다.`
                  : "서술형이 부족하면 준비된 서술형만 담고, 서술형이 없는 소단원은 해당 구성을 생략합니다."}
              </p>
            ) : null}
          </div>
        ) : null}
        <section className={styles.components} aria-label="구성">
          <div className={styles.componentsHead}>
            <h3>구성</h3>
            <span className={styles.muted}>
              {COMPONENTS.length}가지 가운데 {enabled}가지 켬 ·{" "}
              {high
                ? `${QUICK_CREATE_HIGH_COURSE} 개념 원고: 준비 중`
                : "개념 원고: 초3–중3 준비됨"}
            </span>
            <span className={styles.componentsActions}>
              <button
                type="button"
                onClick={() => setComponents(RECOMMENDED_COMPONENTS)}
              >
                추천 구성
              </button>
              <button
                type="button"
                onClick={() =>
                  setComponents(
                    Object.fromEntries(
                      COMPONENTS.map(({ key }) => [key, true]),
                    ) as QuickCreateComponents,
                  )
                }
              >
                모두 켜기
              </button>
              <button
                type="button"
                onClick={() =>
                  setComponents(
                    Object.fromEntries(
                      COMPONENTS.map(({ key }) => [key, false]),
                    ) as QuickCreateComponents,
                  )
                }
              >
                모두 끄기
              </button>
            </span>
          </div>
          <div className={styles.toggleGrid}>
            {COMPONENTS.map(({ key, label, hint }) => (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={components[key]}
                disabled={high && HIGH_UNAVAILABLE.has(key)}
                className={styles.toggle}
                onClick={() =>
                  setComponents((current) => ({
                    ...current,
                    [key]: !current[key],
                  }))
                }
              >
                <span>
                  <strong>{label}</strong>
                  <small>
                    {high && HIGH_UNAVAILABLE.has(key) ? "준비 중" : hint}
                  </small>
                </span>
                <span className={styles.switchTrack} aria-hidden="true">
                  <span />
                </span>
              </button>
            ))}
            <button
              type="button"
              role="switch"
              aria-checked={insertLectureQr}
              disabled={high}
              className={styles.toggle}
              onClick={() => setInsertLectureQr((current) => !current)}
            >
              <span>
                <strong>강의 QR 삽입</strong>
                <small>
                  {high
                    ? "준비 중"
                    : "자유 개념 백지에 게시된 강의 QR을 넣습니다."}
                </small>
              </span>
              <span className={styles.switchTrack} aria-hidden="true">
                <span />
              </span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={linkDailyTests}
              className={styles.toggle}
              onClick={() => setLinkDailyTests((current) => !current)}
            >
              <span>
                <strong>일일테스트 연계</strong>
                <small>
                  차시마다 일일테스트와 같은 유형을 담고, 시험지 문항은 뺍니다.
                </small>
              </span>
              <span className={styles.switchTrack} aria-hidden="true">
                <span />
              </span>
            </button>
          </div>
        </section>
        {!contentEnabled ? (
          <p className={styles.error}>표지 외에 구성을 하나 이상 켜 주세요.</p>
        ) : null}
        {problemComponents > 0 && !validCount ? (
          <p className={styles.error}>
            문제 수는 {minimumProblemCount}~30 사이의 정수로 입력해 주세요.
          </p>
        ) : null}
      </fieldset>
      {rangePicker}
    </>
  );

  const bar =
    step === "scope" ? (
      <CreateBar
        title={scopeTitle}
        detail={`${DIFFICULTY_LABELS[difficulty]} · ${enabled}가지 구성${problemText}`}
      >
        {onCancel ? (
          <button
            type="button"
            className={styles.barButton}
            disabled={busy}
            onClick={onCancel}
          >
            취소
          </button>
        ) : null}
        <button
          type="button"
          className={styles.barPrimary}
          disabled={!ready || busy}
          onClick={() => showStep("review")}
        >
          다음 — 구성 확인
        </button>
      </CreateBar>
    ) : (
      <CreateBar
        title={scopeTitle}
        detail={`${DIFFICULTY_LABELS[difficulty]} · ${formatLabel} · ${enabled}가지 구성${problemText}`}
        note={
          <p className={styles.lock} role="note">
            <strong>되돌릴 수 없음</strong>
            <span>
              초안을 담으면 범위 · 구성 · 형태 · 순서를 바꿀 수 없습니다. 원고는
              다음 단계(세부 편집)에서 고칩니다.
            </span>
          </p>
        }
      >
        <button
          type="button"
          className={styles.barButton}
          disabled={busy}
          onClick={() => showStep("scope")}
        >
          이전
        </button>
        <button
          type="button"
          className={styles.barPrimary}
          disabled={!ready || busy}
          onClick={() => void start()}
        >
          {busy ? "문제와 개념을 담고 있습니다…" : "초안 담기"}
        </button>
      </CreateBar>
    );

  return (
    <section className={styles.creator} aria-label="교재 만들기" ref={panelRef}>
      <CreateSteps current={STEP_INDEX[step]} />
      <div className={styles.stage}>
        {step === "scope" ? scopeStep : null}
        {step === "review" ? (
          <QuickCreateReview
            api={api}
            plan={plan}
            components={components}
            lessons={selected}
            gradeLabel={gradeLabel}
            problemCount={
              problemComponents
                ? Math.ceil(plannedTotal / Math.max(1, selected.length))
                : 0
            }
            cast={cast}
            onCastChange={setCast}
            format={format}
            order={order}
            onOrderChange={setOrder}
            theme={theme}
            onThemeChange={setTheme}
            busy={busy}
          />
        ) : null}
        {error ? (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}
      </div>
      {bar}
    </section>
  );
}
