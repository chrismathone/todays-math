"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { newRequestId } from "@/lib/textbook/client";
import type { QuickCreateApi } from "@/lib/textbook/quickCreateClient";
import {
  RECOMMENDED_QUICK_CREATE_COMPONENTS,
  minimumQuickCreateProblemCount,
  quickCreateSelectionInput,
  type QuickCreateCatalog,
  type QuickCreateComponents,
  type QuickCreateResult,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import {
  DEFAULT_TEXTBOOK_THEME,
  TEXTBOOK_THEME_PRESETS,
  defaultComponentOrder,
  type QuickCreateComponentOrder,
  type TextbookTheme,
} from "@/contracts/textbookQuickCreateLayout.contract";
import {
  DEFAULT_TEXTBOOK_CAST,
  TEXTBOOK_CHARACTERS,
} from "@/lib/textbook/characters";
import {
  QUICK_CREATE_COMPONENT_LIST,
  QUICK_CREATE_CONCEPT_FORMATS,
  TEXTBOOK_CONCEPT_FORMATS_OPEN,
  reviewComponentName,
  type QuickCreateConceptFormat,
} from "./quickCreateComponentList";
import {
  isDefaultTheme,
  QuickCreateReview,
  type QuickCreateReviewPlan,
} from "./QuickCreateReview";
import styles from "./AutoCreatePanel.module.css";

const GRADES = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"];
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
/** 교재 만들기의 세 단계(2026-12-09 원장님 확정 Wire A · Hi-fi H1) — 무엇을 담나 · 어떻게 놓이나 · 확정하고 만든다 */
export const CREATE_STEPS = ["범위와 구성", "구성 확인", "조판"] as const;
type Step = "scope" | "review" | "confirm";
const STEP_INDEX: Record<Step, 0 | 1 | 2> = { scope: 0, review: 1, confirm: 2 };
const RECOMMENDED_COMPONENTS: QuickCreateComponents =
  RECOMMENDED_QUICK_CREATE_COMPONENTS;

const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "교재를 만들지 못했습니다. 다시 시도해 주세요.";

/**
 * 위 단계 띠 — 지금 단계는 강조, 지난 단계는 «끝». 3단계의 초안 담기 · PDF 진행 화면(교재 화면 쪽)도 같은 띠를 쓴다.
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
  detail,
  children,
}: {
  title: ReactNode;
  detail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.bar} role="group" aria-label="교재 만들기 진행">
      <p className={styles.barSummary} aria-live="polite">
        <strong>{title}</strong>
        {detail ? <span> · {detail}</span> : null}
      </p>
      <div className={styles.barActions}>{children}</div>
    </div>
  );
}

/**
 * 3단계의 뒤쪽(초안 담은 뒤 · PDF 진행) 판 — 다른 단계와 같은 흰 카드 안에 위 단계 띠 · 한 줄 알림 띠 · 아래 고정 바를 둔다
 * (리드 2026-12-09 «머리가 거칠다»). 교재 화면이 그린다.
 */
export function CreateFrame({
  notice,
  bar,
  children,
}: {
  notice?: ReactNode;
  bar: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles.creator} aria-label="교재 만들기">
      <CreateSteps current={2} />
      {notice ? (
        <p role="status" className={styles.notice}>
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
  const [semester, setSemester] = useState<1 | 2>(1);
  const [catalog, setCatalog] = useState<QuickCreateCatalog | null>(null);
  const [startId, setStartId] = useState("");
  const [endId, setEndId] = useState("");
  const [difficulty, setDifficulty] = useState<
    "basic" | "standard" | "challenge"
  >("standard");
  const [count, setCount] = useState("8");
  const [title, setTitle] = useState("");
  const [components, setComponents] = useState<QuickCreateComponents>(
    RECOMMENDED_COMPONENTS,
  );
  const [cast, setCast] = useState({ ...DEFAULT_TEXTBOOK_CAST });
  const [step, setStep] = useState<Step>("scope");
  const [rangeOpen, setRangeOpen] = useState<"start" | "end" | null>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const endButton = useRef<HTMLButtonElement>(null);
  const [order, setOrder] = useState<QuickCreateComponentOrder>(
    defaultComponentOrder,
  );
  const [theme, setTheme] = useState<TextbookTheme>(DEFAULT_TEXTBOOK_THEME);
  const [format, setFormat] = useState<QuickCreateConceptFormat>("dialogue");
  const panelRef = useRef<HTMLElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const request = useRef<{ plan: string; id: string } | null>(null);
  const schoolLevel = gradeLabel.startsWith("초") ? "elementary" : "middle";
  const grade = Number(gradeLabel.slice(1));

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
  const shortageUnits =
    availabilityComplete && validCount
      ? knownAvailability.filter(
          (value) =>
            (nonWrittenStages.length ? value.total : value.written) <
            problemCount,
        ).length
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
    ...(title.trim() ? { title: title.trim() } : {}),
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
  const rangeText = selected.length
    ? `${selected[0]?.section ?? ""}${selected.length > 1 ? ` ~ ${selected.at(-1)?.section}` : ""}`
    : "";
  const suggestedTitle = `${gradeLabel} ${semester}학기 · ${selected[0]?.section ?? "범위를 선택하세요"}${selected.length > 1 ? ` ~ ${selected.at(-1)?.section}` : ""}`;
  const formatLabel =
    QUICK_CREATE_CONCEPT_FORMATS.find((entry) => entry.key === format)?.label ??
    "대화형";
  const scopeTitle = selected.length
    ? `${gradeLabel} ${semester}학기 · 소단원 ${selected.length}개`
    : "학습 범위를 선택하세요";
  const problemText =
    problemComponents && validCount
      ? ` · 최대 ${selected.length * problemCount}문제`
      : "";
  const castNames = [cast.teacherId, cast.student1Id, cast.student2Id]
    .map(
      (id) =>
        TEXTBOOK_CHARACTERS.find((character) => character.id === id)?.name,
    )
    .filter(Boolean)
    .join(" · ");
  const presetLabel =
    Object.values(TEXTBOOK_THEME_PRESETS).find(
      (preset) => JSON.stringify(preset.theme) === JSON.stringify(theme),
    )?.label ?? "칸마다 고른 색";
  const orderLabels = [
    ...(["cover", "tableOfContents"] as const),
    ...order.front,
    "unitIntro" as const,
    ...order.section,
    ...order.unitEnd,
    ...order.back,
  ]
    .filter((key) => components[key as keyof QuickCreateComponents])
    .map((key) =>
      key === "dialogue"
        ? `개념 설명(${formatLabel})`
        : reviewComponentName(key as keyof QuickCreateComponents),
    );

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
                entry.key === "dialogue" || TEXTBOOK_CONCEPT_FORMATS_OPEN;
              return (
                <button
                  key={entry.key}
                  type="button"
                  role="radio"
                  aria-checked={format === entry.key}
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
              {COMPONENTS.length}가지 가운데 {enabled}가지 켬 · 개념 원고:
              초3–중3 준비됨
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
                  <small>{hint}</small>
                </span>
                <span className={styles.switchTrack} aria-hidden="true">
                  <span />
                </span>
              </button>
            ))}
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

  const confirmStep = (
    <div className={styles.confirm}>
      <section className={styles.card} aria-labelledby="quick-create-confirm">
        <h3 id="quick-create-confirm">확정할 내용</h3>
        <dl className={styles.facts}>
          <dt>범위</dt>
          <dd>
            {gradeLabel} {semester}학기 · {rangeText} · 소단원 {selected.length}
            개
          </dd>
          <dt>난이도 · 문제</dt>
          <dd>
            {DIFFICULTY_LABELS[difficulty]}
            {problemComponents
              ? ` · 소단원당 최대 ${problemCount}문제`
              : " · 문제 구성 없음"}
          </dd>
          <dt>형태 · 구성</dt>
          <dd>
            {formatLabel} · {enabled}가지 구성
          </dd>
          <dt>순서</dt>
          <dd>{orderLabels.join(" → ")}</dd>
          <dt>색 · 등장인물</dt>
          <dd>
            {presetLabel}
            {format === "book" ? "" : ` · ${castNames}`}
          </dd>
        </dl>
      </section>
      <div className={styles.confirmSide}>
        <section className={styles.card}>
          <label className={styles.titleField}>
            교재 제목
            <input
              value={title}
              maxLength={120}
              placeholder={suggestedTitle}
              disabled={busy}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <p className={styles.muted}>
            비워 두면 «{suggestedTitle}»으로 정합니다.
          </p>
        </section>
        <section className={styles.card} aria-labelledby="quick-create-plan">
          <h3 id="quick-create-plan">조판 순서</h3>
          <ol className={styles.plan}>
            <li data-state={busy ? "running" : undefined}>
              <span>1</span>
              <strong>초안 담기</strong>
              <small>
                {busy
                  ? "문제와 개념을 담고 있습니다…"
                  : "문제와 개념을 담습니다"}
              </small>
            </li>
            <li>
              <span>2</span>
              <strong>초안 확인 · 세부 편집</strong>
              <small>고칠 것이 있으면 고치고 넘어갑니다</small>
            </li>
            <li>
              <span>3</span>
              <strong>PDF 만들기 · 발행</strong>
              <small>학생용 · 교사용 · 정답과 해설 · 발행 뒤 원고 잠김</small>
            </li>
          </ol>
        </section>
        <p className={styles.lock} role="note">
          <strong>되돌릴 수 없음</strong>
          <span>
            조판을 시작하면 범위 · 구성 · 형태와 제작 단계의 구성 순서를 바꿀 수
            없습니다. 바꾸려면 새 교재를 만듭니다. 목차와 원고는 세부 편집에서
            고칠 수 있습니다.
          </span>
        </p>
      </div>
    </div>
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
    ) : step === "review" ? (
      <CreateBar
        title={scopeTitle}
        detail={`${DIFFICULTY_LABELS[difficulty]} · ${formatLabel} · ${enabled}가지 구성${problemText}`}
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
          onClick={() => showStep("confirm")}
        >
          다음 — 조판
        </button>
      </CreateBar>
    ) : (
      <CreateBar
        title={title.trim() || suggestedTitle}
        detail={`${enabled}가지 구성${problemText}`}
      >
        <button
          type="button"
          className={styles.barButton}
          disabled={busy}
          onClick={() => showStep("review")}
        >
          이전
        </button>
        <button
          type="button"
          className={styles.barPrimary}
          disabled={!ready || busy}
          onClick={() => void start()}
        >
          {busy ? "문제와 개념을 담고 있습니다…" : "조판 시작"}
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
            problemCount={problemComponents ? problemCount : 0}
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
        {step === "confirm" ? confirmStep : null}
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
