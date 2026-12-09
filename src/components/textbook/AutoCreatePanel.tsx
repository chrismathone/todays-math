"use client";

import { useEffect, useRef, useState } from "react";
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
  defaultComponentOrder,
  type QuickCreateComponentOrder,
  type TextbookTheme,
} from "@/contracts/textbookQuickCreateLayout.contract";
import { DEFAULT_TEXTBOOK_CAST } from "@/lib/textbook/characters";
import {
  QUICK_CREATE_COMPONENT_LIST,
  TEXTBOOK_CONCEPT_FORMATS_OPEN,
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
const STEPS = ["범위와 구성", "구성 확인", "조판"] as const;
const RECOMMENDED_COMPONENTS: QuickCreateComponents =
  RECOMMENDED_QUICK_CREATE_COMPONENTS;

const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "교재를 만들지 못했습니다. 다시 시도해 주세요.";

export function AutoCreatePanel({
  api,
  onCreated,
}: {
  api: QuickCreateApi;
  onCreated: (result: QuickCreateResult) => Promise<void>;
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
  const [step, setStep] = useState<"scope" | "review">("scope");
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
  const showStep = (next: "scope" | "review") => {
    setError(null);
    setStep(next);
    panelRef.current?.scrollIntoView?.({ block: "start" });
  };
  const stepBar = (
    <ol className={styles.steps} aria-label="교재 만들기 단계">
      {STEPS.map((label, index) => {
        const current = (step === "scope" ? 0 : 1) === index;
        return (
          <li key={label} aria-current={current ? "step" : undefined}>
            <span>{index + 1}</span>
            {label}
            {index === 0 && step === "review" ? " · 끝" : ""}
          </li>
        );
      })}
    </ol>
  );
  const suggestedTitle = `${gradeLabel} ${semester}학기 · ${selected[0]?.section ?? "범위를 선택하세요"}${selected.length > 1 ? ` ~ ${selected.at(-1)?.section}` : ""}`;

  return (
    <section
      className={styles.creator}
      aria-label="간편 교재 만들기"
      ref={panelRef}
    >
      {stepBar}
      {step === "review" ? (
        <QuickCreateReview
          api={api}
          plan={plan}
          components={components}
          onComponentsChange={setComponents}
          lessons={selected}
          rangeLabel={`${gradeLabel} ${semester}학기 · ${selected[0]?.section ?? ""}${selected.length > 1 ? ` ~ ${selected.at(-1)?.section}` : ""}`}
          detailLabel={`${DIFFICULTY_LABELS[difficulty]} · 소단원 ${selected.length}개`}
          gradeLabel={gradeLabel}
          problemCount={problemComponents ? problemCount : 0}
          cast={cast}
          onCastChange={setCast}
          format={format}
          onFormatChange={setFormat}
          order={order}
          onOrderChange={setOrder}
          theme={theme}
          onThemeChange={setTheme}
          busy={busy}
          canStart={ready}
          error={error}
          onBack={() => showStep("scope")}
          onStart={() => void start()}
        />
      ) : (
        <>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>범위만 고르면, 한 권으로</p>
            <h2>어떤 교재를 만들까요?</h2>
            <p>
              문제와 준비된 개념 원고를 자동으로 담습니다. 필요한 구성은 켜고,
              필요 없는 구성은 꺼 주세요.
            </p>
            <p>
              개념 원고: 초3–중3 준비됨 · 어휘와 수업 흐름은 전체 편집 검수 전
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!ready || busy) return;
              // 만들지 않는다 — «2 구성 확인»에서 형태 · 차례 · 색을 정한 뒤 조판을 시작한다(E안).
              showStep("review");
            }}
          >
            {catalog?.writerReady === false && (
              <p role="status">
                교재 제작 기능을 업데이트하고 있습니다. 잠시 후 다시 시도해
                주세요.
              </p>
            )}
            <fieldset disabled={busy} className={styles.fields}>
              <legend className={styles.step}>1. 학년과 학기</legend>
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
              </div>
              <h3 className={styles.step}>2. 여기서부터 여기까지</h3>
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
                <label>
                  시작 범위
                  <select
                    value={startId}
                    disabled={!units.length}
                    onChange={(event) => {
                      const id = event.target.value;
                      setStartId(id);
                      if (units.findIndex((unit) => unit.id === id) > endIndex)
                        setEndId(id);
                    }}
                  >
                    {units.map((unit) => (
                      <option value={unit.id} key={unit.id}>
                        {unit.label}
                      </option>
                    ))}
                  </select>
                </label>
                <span className={styles.rangeArrow} aria-hidden="true">
                  →
                </span>
                <label>
                  끝 범위
                  <select
                    value={endId}
                    disabled={!units.length}
                    onChange={(event) => setEndId(event.target.value)}
                  >
                    {units
                      .filter((_, index) => index >= startIndex)
                      .map((unit) => (
                        <option value={unit.id} key={unit.id}>
                          {unit.label}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              <h3 className={styles.step}>3. 난이도와 구성</h3>
              <div className={styles.scope}>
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
              <details className={styles.details}>
                <summary>교재 구성 선택</summary>
                <p>
                  {COMPONENTS.length}가지 구성을 켜고 끌 수 있습니다. 기본은
                  표지·단원 도입·개념·문제로 시작합니다.
                </p>
                <p>
                  <button
                    type="button"
                    onClick={() => setComponents(RECOMMENDED_COMPONENTS)}
                  >
                    추천 구성
                  </button>{" "}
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
                  </button>{" "}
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
                </p>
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
              </details>
              <details className={styles.details}>
                <summary>교재 제목 직접 정하기</summary>
                <label>
                  교재 제목
                  <input
                    value={title}
                    maxLength={120}
                    placeholder={suggestedTitle}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </label>
              </details>
              <div className={styles.summary} aria-live="polite">
                <strong>
                  {selected.length
                    ? `${gradeLabel} ${semester}학기 · ${selected.length}개 소단원`
                    : "학습 범위를 선택하세요"}
                </strong>
                <span>
                  {enabled}가지 구성
                  {problemComponents && validCount
                    ? ` · 최대 ${selected.length * problemCount}문제`
                    : ""}
                  {components.dialogue ? " · 개념 원고 자동 첨부" : ""}
                </span>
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
                    선택한 난이도의 문제만 소단원당 목표 최대 수까지 담습니다.
                    문제가 부족하면 준비된 만큼 담고, 빈 문제 구성은 생략합니다.
                  </p>
                  {noQuestionContent ? (
                    <p role="alert" className={styles.error}>
                      사용 가능한 문제가 없습니다. 범위나 난이도를 바꾸거나 개념
                      구성을 켜 주세요.
                    </p>
                  ) : noAvailableQuestions ? (
                    <p className={styles.adjustment}>
                      사용 가능한 문제가 없어 문제 구성은 생략합니다. 켜 둔
                      개념과 다른 구성은 그대로 담습니다.
                    </p>
                  ) : shortageUnits > 0 ? (
                    <p className={styles.adjustment}>
                      문제가 부족한 {shortageUnits}개 소단원은 목표 최대 수보다
                      적게 담습니다.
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
              {!contentEnabled ? (
                <p className={styles.error}>
                  표지 외에 구성을 하나 이상 켜 주세요.
                </p>
              ) : null}
              {problemComponents > 0 && !validCount ? (
                <p className={styles.error}>
                  문제 수는 {minimumProblemCount}~30 사이의 정수로 입력해
                  주세요.
                </p>
              ) : null}
              {error ? (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                className={styles.create}
                disabled={!ready || busy}
              >
                {busy
                  ? "문제와 개념을 담고 있습니다…"
                  : "이 범위로 교재 만들기"}
              </button>
              <p className={styles.footnote}>
                완성한 뒤 미리보고, 내용을 수정하거나 PDF로 만들 수 있습니다.
              </p>
            </fieldset>
          </form>
        </>
      )}
    </section>
  );
}
