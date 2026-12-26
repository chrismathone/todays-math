"use client";

/**
 * 수학 «학교별 내신 대비»(전 이름 «기출 대비 연습») — 검토한 학교 범위나 고른 유형으로 새 문제를 만든다.
 * 화면 틀은 영어와 한 벌이다(`components/exam-prep/ExamPrep`, 원장님 2026-12-26). 주소 · 권한 값(`exam-practice` · bank)은 그대로다.
 */
import {
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import dynamic from "next/dynamic";
import { EXAM_STUDY_LIMITS } from "@/contracts/examStudy.contract";
import type {
  ExamStudyCatalog,
  ExamStudyCourse,
  ExamStudyGenerateRequest,
  ExamStudyGeneration,
  ExamStudyProfile,
  StudyRequirementId,
} from "@/contracts/examStudy.contract";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import { canUseExamStudy } from "@/lib/examStudyAccess";
import {
  DIFFICULTY_LADDER,
  EXTENDING_DIFFICULTIES,
  REASONING_DIFFICULTIES,
  type Difficulty,
  type ReasoningDifficulty,
} from "@/contracts/difficulty";
import ExamPrep, {
  EXAM_PREP_LABEL,
  PrepChips,
  PrepEmpty,
  PrepField,
  PrepLoadError,
  PrepPanel,
  PrepPicker,
  PrepSettingsFoot,
  PrepSteps,
  SchoolExamFields,
} from "@/components/exam-prep/ExamPrep";
import p from "@/components/exam-prep/ExamPrep.module.css";
import WorkProgress from "@/components/unified/WorkProgress";
import Icon from "@/components/unified/WorkspaceIcon";
import w from "@/components/unified/Workroom.module.css";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintMeta,
  type PrintOptions,
} from "@/components/unified/print/types";
import { chooseReasoningSet } from "./reasoningSelection";
import { lessonKey, type ReasoningScope } from "@/lib/examStudy/reasoningScope";
import { ExamStudyResults } from "./ExamStudyResults";
import {
  generateStudy,
  loadStudyCatalog,
  recheckStudy,
  studyProblem,
} from "./examStudyClient";
import s from "./ExamPracticeWorkspace.module.css";

const WorksheetEditor = dynamic(
  () => import("@/components/unified/WorksheetEditor"),
  {
    loading: () => <p role="status">시험지 양식을 준비하는 중입니다…</p>,
  },
);
const noop = () => {};
const PAGE_SIZE = 20;
const SCOPE_MODES = [
  { id: "profile", label: "학교 검토 범위" },
  { id: "general", label: "유형 직접 선택" },
  { id: "reasoning", label: "서술형 추론" },
] as const;
const examName = ({ scope }: ExamStudyProfile) =>
  `${scope.sourceYear}년 ${scope.semester}학기 ${scope.round}`;
/** 준비 단계 · 만든 뒤 — 그 구역으로 옮겨 간다 */
const moveTo = (ref: RefObject<HTMLElement | null>) => {
  ref.current?.scrollIntoView?.({ block: "start" });
  ref.current?.focus({ preventScroll: true });
};

// One local counter per grade, with no school, student or question data.
// It advances only after successful generation. Keep it on reload in this tab.
function startReasoningTurn(key: string) {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw && /^\d+$/.test(raw) && Number(raw) < 2_147_483_648)
      return Number(raw);
  } catch {
    // A private browsing policy may disable storage.
  }
  return crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000_000;
}
type Conditions = {
  course: ExamStudyCourse;
  mode: "profile" | "general" | "reasoning";
  reasoningLevel: "" | "advanced" | ReasoningDifficulty;
  reasoningConcept: string;
  reasoningLesson: string;
  omittedReasoning: string[] | null;
  profileId: string;
  schoolName: string;
  familyIds: string[];
  requirementIds: StudyRequirementId[] | null;
  format: ExamStudyGenerateRequest["format"];
  difficulty: Difficulty | "";
  count: number;
  maxPerFamily: number;
};
type CatalogState =
  | { course: ExamStudyCourse; status: "loading" }
  | { course: ExamStudyCourse; status: "ready"; data: ExamStudyCatalog }
  | { course: ExamStudyCourse; status: "error"; message: string };

export function ExamPracticeWorkspace({
  allowedMenus,
  initialScope,
}: {
  allowedMenus: WorkspaceMenu[];
  initialScope?: ReasoningScope;
}) {
  const [conditions, setConditions] = useState<Conditions>({
    course: initialScope?.course ?? "중1",
    mode: initialScope ? "reasoning" : "profile",
    reasoningLevel: "",
    reasoningConcept: "",
    reasoningLesson: initialScope ? "selected" : "",
    omittedReasoning: null,
    profileId: "",
    schoolName: "",
    familyIds: [],
    requirementIds: null,
    format: "혼합",
    difficulty: "",
    count: 10,
    maxPerFamily: 3,
  });
  const [catalogState, setCatalogState] = useState<CatalogState>({
    course: initialScope?.course ?? "중1",
    status: "loading",
  });
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("");
  const [page, setPage] = useState(0);
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase());
  const [busy, setBusy] = useState(false);
  const [adopting, setAdopting] = useState(false);
  // Visits, selections and failed requests are not generated problems.
  // Keep only completed method ids for this page, independently of bank review.
  const [generatedMethods, setGeneratedMethods] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ExamStudyGeneration | null>(null);
  const [output, setOutput] = useState(false);
  const [title, setTitle] = useState("기출 대비 범위 연습");
  const [printOptions, setPrintOptions] = useState<PrintOptions>(() => ({
    ...DEFAULT_PRINT_OPTIONS,
    template: "workbook",
  }));
  const [printMeta, setPrintMeta] = useState<PrintMeta>(() => ({
    ...DEFAULT_PRINT_META,
    academyName: "기출 대비 자작 연습",
  }));
  const generation = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const seed = useRef(20261018);
  const selectionTurn = useRef(0);
  const reasoningTurns = useRef(new Map<string, number>());
  const previousQuestions = useRef(new Map<string, string[]>());
  const scopeRef = useRef<HTMLElement>(null);
  const workRef = useRef<HTMLElement>(null);
  // 만든 문제는 범위 아래에 선다 — 새로 만들면 그 자리로 데려간다(양식에서 돌아올 때도 문제부터 보인다)
  const digest = output ? undefined : result?.digest;
  useEffect(() => {
    if (digest) moveTo(workRef);
  }, [digest]);

  useEffect(() => {
    const controller = new AbortController();
    const course = conditions.course;
    loadStudyCatalog(course, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted)
          setCatalogState({ course, status: "ready", data });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setCatalogState({
            course,
            status: "error",
            message:
              cause instanceof Error
                ? cause.message
                : "유형을 불러오지 못했습니다.",
          });
      });
    return () => controller.abort();
  }, [conditions.course, attempt]);
  useEffect(() => () => generation.current?.abort(), []);

  const catalog =
    catalogState.status === "ready" && catalogState.course === conditions.course
      ? catalogState.data
      : null;
  const profiles =
    catalog?.profiles.filter((item) => item.course === conditions.course) ?? [];
  const profile =
    profiles.find((item) => item.id === conditions.profileId) ?? profiles[0];
  const requirementIds =
    conditions.requirementIds ??
    profile?.requirements.map((row) => row.id) ??
    [];
  const families =
    catalog?.families.filter((item) => item.course === conditions.course) ?? [];
  const reasoning = conditions.mode === "reasoning";
  const gradeRows = families.filter(
    (item) => item.practiceGroup === "reasoning",
  );
  const allConcepts = [
    ...new Map(
      gradeRows.flatMap((item) =>
        (item.concepts ?? []).map((c) => [c.id, c] as const),
      ),
    ).values(),
  ].sort((a, b) => a.id.localeCompare(b.id, "ko", { numeric: true }));
  const transferred =
    initialScope?.course === conditions.course ? initialScope.lessons : [];
  const choice = conditions.reasoningLesson;
  const inScope = (c: { chapter: string; section: string }) =>
    !choice ||
    (choice === "selected"
      ? transferred.includes(lessonKey(c))
      : choice === "chapter:" + c.chapter || choice === lessonKey(c));
  const concepts = allConcepts.filter(inScope);
  const lessons = new Map(allConcepts.map((c) => [lessonKey(c), c]));
  const scopedRows = choice
    ? gradeRows.filter((f) => f.concepts?.some(inScope))
    : gradeRows;
  const gradeSize = catalog?.coreConceptCounts?.[conditions.course];
  const { reasoningLevel } = conditions;
  const levelRows = scopedRows.filter((item) =>
    reasoningLevel === "advanced"
      ? EXTENDING_DIFFICULTIES.some((d) => item.difficulties.includes(d))
      : !reasoningLevel || item.difficulties.includes(reasoningLevel),
  );
  const coveredConcepts = new Set(
    levelRows.flatMap((item) => item.concepts?.map((c) => c.id) ?? []),
  );
  const reasoningRows = levelRows.filter(
    (item) =>
      !conditions.reasoningConcept ||
      item.concepts?.some((c) => c.id === conditions.reasoningConcept),
  );
  const remainingMethods = reasoningRows.filter(
    (family) => !generatedMethods.has(family.id),
  );
  const usedInScope = reasoningRows.length - remainingMethods.length;
  // A growing catalog should stay usable before any checkbox has been
  // touched. Once a teacher edits the list, keep that exact selection.
  const automatic =
    conditions.omittedReasoning === null && reasoningRows.length > 30
      ? chooseReasoningSet(reasoningRows, 10)
      : null;
  const omittedReasoning =
    conditions.omittedReasoning ??
    (automatic
      ? reasoningRows
          .filter((item) => !automatic.has(item.id))
          .map((item) => item.id)
      : []);
  const reasoningIds = reasoningRows
    .filter((item) => !omittedReasoning.includes(item.id))
    .map((item) => item.id);
  const validCount = reasoning
    ? reasoningIds.length > 0 && reasoningIds.length <= 30
    : Number.isInteger(conditions.count) &&
      conditions.count >= 1 &&
      conditions.count <= 30 &&
      Number.isInteger(conditions.maxPerFamily) &&
      conditions.maxPerFamily >= 1 &&
      conditions.maxPerFamily <= 30;
  const sections = [...new Set(families.flatMap((item) => item.unitSections))];
  const visible = families.filter(
    (item) =>
      (!section || item.unitSections.includes(section)) &&
      (!deferredQuery ||
        `${item.title} ${item.unitSections.join(" ")}`
          .toLocaleLowerCase()
          .includes(deferredQuery)),
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const rows = visible.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  );
  const selected = families.filter((item) =>
    conditions.familyIds.includes(item.id),
  );
  const selectedProblems = result?.questions.map(studyProblem) ?? [];
  const canOutput = canUseExamStudy(allowedMenus);

  function change(patch: Partial<Conditions>) {
    generation.current?.abort();
    sequence.current += 1;
    setBusy(false);
    setMessage(null);
    setResult(null);
    setOutput(false);
    setConditions((previous) => ({ ...previous, ...patch }));
  }

  function changeCourse(course: ExamStudyCourse) {
    change({
      course,
      profileId: "",
      familyIds: [],
      requirementIds: null,
      omittedReasoning: null,
      reasoningConcept: "",
      reasoningLesson: course === initialScope?.course ? "selected" : "",
    });
    setCatalogState({ course, status: "loading" });
    setSection("");
    setQuery("");
    setPage(0);
  }

  function pickReasoning(count: number) {
    const chosen = chooseReasoningSet(
      reasoningRows,
      count,
      reasoningIds,
      selectionTurn.current++,
      generatedMethods,
    );
    change({
      omittedReasoning: reasoningRows
        .filter((f) => !chosen.has(f.id))
        .map((f) => f.id),
    });
  }

  function toggleFamily(id: string) {
    if (
      !conditions.familyIds.includes(id) &&
      conditions.familyIds.length >= 40
    ) {
      setMessage("한 번에 최대 40유형을 선택할 수 있습니다.");
      return;
    }
    change({
      familyIds: conditions.familyIds.includes(id)
        ? conditions.familyIds.filter((value) => value !== id)
        : [...conditions.familyIds, id],
    });
  }

  function toggleRequirement(id: StudyRequirementId) {
    change({
      requirementIds: requirementIds.includes(id)
        ? requirementIds.filter((value) => value !== id)
        : [...requirementIds, id],
    });
  }

  async function create() {
    if (!catalog || busy || adopting || !canOutput || !validCount) return;
    if (conditions.mode === "general" && !conditions.familyIds.length) {
      setMessage("연습할 유형을 하나 이상 선택해 주세요.");
      return;
    }
    if (conditions.mode === "profile" && (!profile || !requirementIds.length)) {
      setMessage(
        "검토 범위에서 연습할 항목을 선택하거나 유형 직접 선택을 이용해 주세요.",
      );
      return;
    }
    const turnKey = `mathgen:practice:reasoning:v1:${conditions.course}`;
    const start = reasoning
      ? (reasoningTurns.current.get(turnKey) ?? startReasoningTurn(turnKey))
      : seed.current;
    const recipe: ExamStudyGenerateRequest = reasoning
      ? {
          course: conditions.course,
          familyIds: reasoningIds,
          count: reasoningIds.length,
          format: "서술형",
          maxPerFamily: 1,
          seed: start,
          ...(reasoningLevel && reasoningLevel !== "advanced"
            ? { difficulty: reasoningLevel }
            : {}),
        }
      : {
          course: conditions.course,
          count: conditions.count,
          format: conditions.format,
          seed: seed.current,
          maxPerFamily: conditions.maxPerFamily,
          ...(conditions.difficulty
            ? { difficulty: conditions.difficulty }
            : {}),
          ...(conditions.mode === "profile" && profile
            ? {
                profileId: profile.id,
                schoolName: profile.schoolName,
                requirementIds,
              }
            : {
                familyIds: conditions.familyIds,
                ...(["중1", "중2", "중3"].includes(conditions.course)
                  ? { preferDistinctFamilies: true }
                  : {}),
                ...(conditions.schoolName.trim()
                  ? { schoolName: conditions.schoolName.trim() }
                  : {}),
              }),
        };
    const scope = JSON.stringify([
      recipe.course,
      recipe.profileId,
      recipe.format,
      recipe.difficulty,
      recipe.familyIds?.slice().sort(),
      recipe.requirementIds?.slice().sort(),
    ]);
    const previousDigests = previousQuestions.current.get(scope) ?? [];
    generation.current?.abort();
    const controller = new AbortController();
    generation.current = controller;
    const current = ++sequence.current;
    setBusy(true);
    setMessage(null);
    setOutput(false);
    try {
      const previousKeys = result?.questions
        .map((item) => item.logicalKey)
        .sort()
        .join("\n");
      let next: ExamStudyGeneration | null = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const candidate = await generateStudy(
          {
            ...recipe,
            seed: (start + attempt) % 2_147_483_648,
            ...(previousDigests.length
              ? { excludeContentDigests: previousDigests }
              : {}),
          },
          controller.signal,
        );
        if (current !== sequence.current || controller.signal.aborted) return;
        if (!reasoning) seed.current = (seed.current + 1) % 2_147_483_648;
        const candidateKeys = candidate.questions
          .map((item) => item.logicalKey)
          .sort()
          .join("\n");
        if (
          (previousDigests.length && !candidate.questions.length) ||
          (previousKeys && candidateKeys === previousKeys)
        )
          continue;
        next = candidate;
        if (reasoning && candidate.questions.length) {
          // A rejected figure may have consumed more than one variant.
          const used =
            1 + Math.max(0, ...candidate.questions.map((q) => q.variant));
          const turn = (start + attempt + used) % 2_147_483_648;
          reasoningTurns.current.set(turnKey, turn);
          try {
            window.sessionStorage.setItem(turnKey, String(turn));
          } catch {
            // The in-memory counter remains available while this page is open.
          }
        }
        break;
      }
      if (!next) {
        setMessage(
          "현재 조건에서 다른 문항 조합을 찾지 못했습니다. 유형이나 문항 수를 바꾸면 다른 범위를 연습할 수 있습니다.",
        );
        return;
      }
      if (next.questions.length) {
        previousQuestions.current.set(
          scope,
          [
            ...new Set([
              ...previousDigests,
              ...next.questions.map((q) => q.contentDigest),
            ]),
          ].slice(-EXAM_STUDY_LIMITS.maxExcludedContentDigests),
        );
      }
      if (reasoning && next.questions.length) {
        const delivered = next.questions.map((q) => q.familyId);
        setGeneratedMethods((seen) => new Set([...seen, ...delivered]));
      }
      setResult(next);
      setTitle(
        reasoning
          ? `${conditions.course} 서술형 추론`
          : `${conditions.mode === "profile" && profile ? `${profile.schoolName} · ` : ""}${conditions.course} 범위 연습`,
      );
      setPrintOptions((previous) => ({ ...previous, showAnswers: false }));
      setPrintMeta((previous) => ({
        ...previous,
        schoolName:
          conditions.mode === "profile" && profile
            ? profile.schoolName
            : "자작 범위 연습",
        grade: conditions.course,
      }));
    } catch (cause: unknown) {
      if (current === sequence.current && !controller.signal.aborted)
        setMessage(
          cause instanceof Error ? cause.message : "문항을 만들지 못했습니다.",
        );
    } finally {
      if (current === sequence.current) setBusy(false);
    }
  }

  if (output && result) {
    return (
      <div className={s.workspace}>
        <div className={s.output}>
          <WorksheetEditor
            headerTitle={EXAM_PREP_LABEL}
            draftActions={false}
            fixedComposition
            allowedMenus={allowedMenus}
            selected={selectedProblems}
            title={title}
            setTitle={setTitle}
            columns={printOptions.columns}
            answers={printOptions.showAnswers}
            savedAt=""
            printOptions={printOptions}
            printMeta={printMeta}
            setPrintOptions={(patch) =>
              setPrintOptions((previous) => ({ ...previous, ...patch }))
            }
            setPrintMeta={(patch) =>
              setPrintMeta((previous) => ({ ...previous, ...patch }))
            }
            setColumns={(value) =>
              setPrintOptions((previous) => ({
                ...previous,
                columns: value === 1 ? 1 : 2,
              }))
            }
            setAnswers={(value) =>
              setPrintOptions((previous) => ({
                ...previous,
                showAnswers: value,
              }))
            }
            beforeOutput={() => recheckStudy(result)}
            outputNotice={
              <p className={s.notice}>
                {result.deliveredCount}문항 ·{" "}
                {result.status === "complete"
                  ? "선택한 연습 범위"
                  : "현재 제공된 범위의 연습"}
                . 정답·해설은 교사용 출력에서 선택할 수 있습니다.
              </p>
            }
            stepNavigation={{
              label: "내신 대비 단계",
              items: [
                {
                  id: "review",
                  label: "문항 검토로 돌아가기",
                  current: false,
                  onSelect: () => setOutput(false),
                },
                {
                  id: "output",
                  label: "양식 구성·출력",
                  current: true,
                  onSelect: noop,
                },
              ],
            }}
            save={noop}
            restore={noop}
            download={noop}
            toggle={noop}
            move={noop}
            reorder={noop}
            navigate={noop}
          />
        </div>
      </div>
    );
  }

  const catalogError =
    catalogState.status === "error" && catalogState.course === conditions.course
      ? catalogState.message
      : null;
  const scopeCount = !catalog
    ? undefined
    : reasoning
      ? reasoningIds.length
      : conditions.mode === "general"
        ? selected.length
        : requirementIds.length;
  const delivered = result?.deliveredCount ?? 0;

  return (
    <div className={s.workspace}>
      <ExamPrep
        description="시험 범위를 고르고 새 문제를 만들어 검토합니다."
        picker={
          <PrepPicker inert={adopting}>
            <PrepField label="학년·과목">
              <select
                value={conditions.course}
                onChange={(event) =>
                  changeCourse(event.target.value as ExamStudyCourse)
                }
              >
                {(catalog?.courses ?? [conditions.course]).map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
            </PrepField>
            <PrepField label="범위를 고르는 방법" fit>
              <PrepChips
                label="범위를 고르는 방법"
                options={SCOPE_MODES}
                value={conditions.mode}
                onChange={(mode) => change({ mode })}
              />
            </PrepField>
            {catalog && conditions.mode === "profile" && profile && (
              <SchoolExamFields
                exams={profiles.map((item) => ({
                  id: item.id,
                  school: item.schoolName,
                  label: examName(item),
                }))}
                examId={profile.id}
                onSelect={(profileId) =>
                  change({ profileId, requirementIds: null })
                }
              />
            )}
            {catalog && conditions.mode === "general" && (
              <PrepField
                label={
                  <>
                    학교 이름 <small>(선택)</small>
                  </>
                }
              >
                <input
                  maxLength={80}
                  value={conditions.schoolName}
                  onChange={(event) =>
                    change({ schoolName: event.target.value })
                  }
                />
              </PrepField>
            )}
            {catalog &&
              reasoning &&
              (lessons.size > 0 || transferred.length > 0) && (
                <PrepField label="교재 차시">
                  <select
                    aria-label="교재 차시"
                    value={choice}
                    onChange={(event) =>
                      change({
                        reasoningLesson: event.target.value,
                        reasoningConcept: "",
                        omittedReasoning: null,
                      })
                    }
                  >
                    {transferred.length > 0 && (
                      <option value="selected">
                        시험지에서 고른 {transferred.length}개 차시
                      </option>
                    )}
                    <option value="">학년 전체</option>
                    {[...new Set(allConcepts.map((c) => c.chapter))].map(
                      (chapter) => (
                        <optgroup key={chapter} label={chapter}>
                          <option value={"chapter:" + chapter}>
                            {chapter} 전체
                          </option>
                          {[...lessons]
                            .filter(([, c]) => c.chapter === chapter)
                            .map(([key, c]) => (
                              <option value={key} key={key}>
                                {c.section}
                              </option>
                            ))}
                        </optgroup>
                      ),
                    )}
                  </select>
                </PrepField>
              )}
            {catalog && reasoning && concepts.length > 0 && (
              <PrepField label="교재 개념">
                <select
                  aria-label="교재 개념"
                  value={conditions.reasoningConcept}
                  onChange={(event) =>
                    change({
                      reasoningConcept: event.target.value,
                      omittedReasoning: null,
                    })
                  }
                >
                  <option value="">등록된 개념 전체</option>
                  {[...new Set(concepts.map((c) => c.section))].map(
                    (section) => (
                      <optgroup label={section} key={section}>
                        {concepts
                          .filter((c) => c.section === section)
                          .map((c) => (
                            <option value={c.id} key={c.id}>
                              {c.term.replaceAll("$", "")} ·{" "}
                              {
                                levelRows.filter((item) =>
                                  item.concepts?.some((x) => x.id === c.id),
                                ).length
                              }
                              유형
                            </option>
                          ))}
                      </optgroup>
                    ),
                  )}
                </select>
                {gradeSize && !choice && (
                  <small>
                    교재 기본 개념 {gradeSize}개 중 {coveredConcepts.size}개에
                    선택한 난이도의 서술형이 있습니다.
                  </small>
                )}
              </PrepField>
            )}
          </PrepPicker>
        }
        scope={
          <PrepPanel
            ref={scopeRef}
            title="연습할 범위"
            count={scopeCount}
            inert={adopting}
            description={
              !catalog
                ? undefined
                : reasoning
                  ? "선택한 유형에서 한 문제씩 만듭니다. ‘유형 직접 선택’에서 한 유형을 여러 번 연습할 수 있습니다."
                  : conditions.mode === "general"
                    ? "학교별 검토 범위를 적용하지 않는 일반 유형 연습입니다."
                    : profile &&
                      `확인한 자료 ${profile.scope.visibleCount}/${profile.scope.totalCount}문항의 학습 요구를 사용합니다. 학교 전체 기출의 재현이나 실측 난도를 보장하는 범위는 아닙니다.`
            }
          >
            {!catalog && !catalogError && (
              <WorkProgress label="유형과 검토 범위를 불러오는 중입니다…" />
            )}
            {catalogError && (
              <PrepLoadError
                message={catalogError}
                onRetry={() => {
                  setCatalogState({
                    course: conditions.course,
                    status: "loading",
                  });
                  setAttempt((value) => value + 1);
                }}
              />
            )}
            {catalog &&
              conditions.mode === "profile" &&
              (profile ? (
                <ul className={s.list} aria-label="연습할 항목">
                  {profile.requirements.map((row) => {
                    const requirement = catalog.requirements.find(
                      (item) => item.id === row.id,
                    );
                    const full = families.some((family) =>
                      family.fulfills.some(
                        (value) =>
                          value.requirement === row.id &&
                          value.level === "full",
                      ),
                    );
                    return (
                      <li key={row.id}>
                        <label>
                          <input
                            type="checkbox"
                            checked={requirementIds.includes(row.id)}
                            onChange={() => toggleRequirement(row.id)}
                          />
                          <span>
                            {requirement?.title ?? "학습 요구 확인 전"}
                            <small>
                              {full
                                ? "완결 과제 연습 가능"
                                : "기초 요소 또는 미제공 범위 확인 필요"}
                            </small>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <PrepEmpty title="이 학년·과목의 학교별 검토 범위는 아직 없습니다.">
                  «유형 직접 선택»에서 지원하는 범위를 연습할 수 있습니다.
                </PrepEmpty>
              ))}
            {catalog && conditions.mode === "general" && (
              <>
                <div className={p.fields}>
                  <PrepField label="단원에서 찾기">
                    <select
                      value={section}
                      onChange={(event) => {
                        setSection(event.target.value);
                        setPage(0);
                      }}
                    >
                      <option value="">전체 단원</option>
                      {sections.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </PrepField>
                  <PrepField label="유형 찾기">
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setPage(0);
                      }}
                    />
                  </PrepField>
                </div>
                <p className={s.muted}>
                  검색 결과 {visible.length}유형 · 선택 {selected.length}유형 /
                  최대 40
                </p>
                {selected.length > 0 && (
                  <ul className={s.selected} aria-label="선택한 유형">
                    {selected.map((family) => (
                      <li key={family.id}>
                        <button
                          type="button"
                          className={p.chip}
                          onClick={() => toggleFamily(family.id)}
                          aria-label={`${family.title} 선택 해제`}
                        >
                          {family.title}
                          <Icon name="close" size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {rows.length > 0 ? (
                  <ul className={s.list} aria-label="유형">
                    {rows.map((family) => {
                      const checked = conditions.familyIds.includes(family.id);
                      const disabled = !checked && selected.length >= 40;
                      return (
                        <li key={family.id}>
                          <label data-disabled={disabled}>
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={disabled}
                              onChange={() => toggleFamily(family.id)}
                            />
                            <span>
                              {family.title}
                              <small>
                                {family.unitSections.join(" · ")} ·{" "}
                                {family.formats.join(" / ")}
                              </small>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <PrepEmpty title="조건에 맞는 유형이 없습니다.">
                    단원이나 검색어를 바꿔 주세요.
                  </PrepEmpty>
                )}
                {pageCount > 1 && (
                  <div className={s.pager}>
                    <button
                      type="button"
                      className={w.outlineButton}
                      disabled={currentPage === 0}
                      onClick={() => setPage((value) => value - 1)}
                    >
                      이전
                    </button>
                    <span>
                      {currentPage + 1} / {pageCount}
                    </span>
                    <button
                      type="button"
                      className={w.outlineButton}
                      disabled={currentPage + 1 >= pageCount}
                      onClick={() => setPage((value) => value + 1)}
                    >
                      다음
                    </button>
                  </div>
                )}
              </>
            )}
            {reasoning && catalog && (
              <>
                {choice === "selected" && (
                  <div className={s.notice}>
                    <p>
                      시험지에서 차시만 가져왔습니다. 자료와 난이도 조건은
                      적용되지 않습니다. 만든 문항을 문제은행에 보관하면 승인
                      후에 쓸 수 있습니다.
                    </p>
                    <ul>
                      {transferred.map((key) => {
                        const n = levelRows.filter((f) =>
                          f.concepts?.some((c) => lessonKey(c) === key),
                        ).length;
                        return (
                          <li key={key}>
                            {key.split("::")[1]} ·{" "}
                            {n ? n + "유형" : "해당 유형 없음"}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                {reasoningRows.length ? (
                  <>
                    {reasoningRows.length > 1 && (
                      <div
                        className={s.quick}
                        role="group"
                        aria-label="서술형 추론 빠른 선택"
                      >
                        {(reasoningRows.length > 30 ? [5, 10, 30] : [5, 10])
                          .filter((n) => n <= reasoningRows.length)
                          .map((n) => (
                            <button
                              type="button"
                              className={p.chip}
                              key={n}
                              onClick={() => pickReasoning(n)}
                            >
                              {n}문항 골고루
                            </button>
                          ))}
                        {usedInScope > 0 && remainingMethods.length > 0 && (
                          <button
                            type="button"
                            className={p.chip}
                            disabled={busy}
                            onClick={() =>
                              pickReasoning(
                                Math.min(30, remainingMethods.length),
                              )
                            }
                          >
                            새 유형 {Math.min(30, remainingMethods.length)}개만
                            선택
                          </button>
                        )}
                        {reasoningRows.length <= 30 && (
                          <button
                            type="button"
                            className={p.chip}
                            onClick={() => change({ omittedReasoning: [] })}
                          >
                            전체 선택
                          </button>
                        )}
                        <button
                          type="button"
                          className={p.chip}
                          onClick={() => pickReasoning(0)}
                        >
                          선택 해제
                        </button>
                      </div>
                    )}
                    {usedInScope > 0 && (
                      <p className={s.muted} role="status">
                        이 화면에서 만든 유형 {usedInScope}/
                        {reasoningRows.length}개.{" "}
                        {remainingMethods.length
                          ? `현재 범위에서 아직 만들지 않은 유형은 ${remainingMethods.length}개입니다.`
                          : "이 범위의 유형을 모두 사용했습니다. 다시 만들면 같은 유형의 변형이 나옵니다."}
                      </p>
                    )}
                    {reasoningRows.length > 30 && (
                      <p className={s.muted} role="status">
                        {automatic
                          ? `${reasoningRows.length}유형 중 차시와 난이도를 고려해 10유형을 골랐습니다. 한 번에 30유형까지 선택할 수 있습니다.`
                          : reasoningIds.length === 30
                            ? "30유형을 선택했습니다. 다른 유형을 추가하려면 먼저 하나를 해제하세요."
                            : `전체 ${reasoningRows.length}유형 중 30유형까지 선택할 수 있습니다.`}
                      </p>
                    )}
                    <ul
                      className={s.list}
                      aria-label="서술형 추론 유형"
                      data-long={reasoningRows.length > PAGE_SIZE || undefined}
                    >
                      {reasoningRows.map((family) => (
                        <li key={family.id}>
                          <label
                            data-disabled={
                              reasoningIds.length >= 30 &&
                              !reasoningIds.includes(family.id)
                            }
                          >
                            <input
                              type="checkbox"
                              checked={reasoningIds.includes(family.id)}
                              disabled={
                                reasoningIds.length >= 30 &&
                                !reasoningIds.includes(family.id)
                              }
                              onChange={(event) =>
                                change({
                                  omittedReasoning: event.target.checked
                                    ? omittedReasoning.filter(
                                        (id) => id !== family.id,
                                      )
                                    : [...omittedReasoning, family.id],
                                })
                              }
                            />
                            <span>
                              {family.title}
                              <small>
                                {family.difficulties.join(" · ")} ·{" "}
                                {family.unitSections.join(" · ")}
                                {family.caseCount !== undefined &&
                                  ` · 변형 포함 ${family.caseCount}문항`}
                              </small>
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className={s.notice} role="status">
                    {conditions.reasoningConcept
                      ? "선택한 개념에 이 난도의 풀이 유형이 아직 없습니다. 다른 개념이나 난도를 선택해 주세요."
                      : choice
                        ? "선택한 차시와 난도에 등록된 유형이 없습니다. 차시나 난도를 바꿔 주세요."
                        : "이 조건에 등록된 서술형 추론 문제가 없습니다. 초3~중3에서 학년과 난이도를 선택해 주세요."}
                  </p>
                )}
              </>
            )}
          </PrepPanel>
        }
        side={
          <>
            <PrepSteps
              description={
                conditions.mode === "profile" && profile
                  ? `${profile.schoolName} · ${examName(profile)}`
                  : `${conditions.course} · ${reasoning ? "서술형 추론" : "유형 직접 선택"}`
              }
              steps={[
                {
                  label: "범위 고르기",
                  meta: catalog
                    ? `${scopeCount}개 ${conditions.mode === "profile" ? "항목" : "유형"}`
                    : catalogError
                      ? "불러오지 못함"
                      : "불러오는 중",
                  onClick: () => moveTo(scopeRef),
                },
                {
                  label: "문제 만들기",
                  meta: `${delivered}문항`,
                  onClick: () => moveTo(workRef),
                },
                {
                  label: "검토 및 인쇄",
                  meta: delivered ? "양식 구성 · 출력" : "문제를 만든 뒤",
                  enabled: delivered > 0 && !busy && !adopting,
                  onClick: () => setOutput(true),
                },
              ]}
            />
            <PrepPanel
              title="출제 설정"
              inert={adopting}
              description={
                reasoning
                  ? "서술형은 풀이 과정과 채점 기준이 함께 나옵니다."
                  : "형식만 다른 같은 문제는 한 번만 포함합니다. 서술형은 풀이 과정과 채점 기준이 있는 유형에서 제공합니다."
              }
            >
              <div className={p.fields}>
                {reasoning ? (
                  <PrepField label="난이도">
                    <select
                      aria-label="난이도"
                      value={conditions.reasoningLevel}
                      onChange={(event) =>
                        change({
                          omittedReasoning: null,
                          reasoningLevel: event.target
                            .value as Conditions["reasoningLevel"],
                        })
                      }
                    >
                      <option value="">전체 (기본~심화상)</option>
                      {REASONING_DIFFICULTIES.map((level) => (
                        <option value={level} key={level}>
                          {level}
                        </option>
                      ))}
                      <option value="advanced">심화중 · 심화상</option>
                    </select>
                  </PrepField>
                ) : (
                  <>
                    <PrepField label="응답 형식">
                      <select
                        value={conditions.format}
                        onChange={(event) =>
                          change({
                            format: event.target.value as Conditions["format"],
                          })
                        }
                      >
                        {["혼합", "객관식", "단답형", "서술형"].map(
                          (format) => (
                            <option key={format} value={format}>
                              {format}
                            </option>
                          ),
                        )}
                      </select>
                    </PrepField>
                    <PrepField label="난이도">
                      <select
                        value={conditions.difficulty}
                        onChange={(event) =>
                          change({
                            difficulty: event.target
                              .value as Conditions["difficulty"],
                          })
                        }
                      >
                        <option value="">모두</option>
                        {DIFFICULTY_LADDER.map((tier) => (
                          <option key={tier} value={tier}>
                            {tier}
                          </option>
                        ))}
                      </select>
                    </PrepField>
                    <PrepField label="문항 수">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={
                          Number.isFinite(conditions.count)
                            ? conditions.count
                            : ""
                        }
                        onChange={(event) =>
                          change({ count: event.target.valueAsNumber })
                        }
                      />
                    </PrepField>
                    <PrepField label="유형마다 최대 문항 수">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={
                          Number.isFinite(conditions.maxPerFamily)
                            ? conditions.maxPerFamily
                            : ""
                        }
                        onChange={(event) =>
                          change({ maxPerFamily: event.target.valueAsNumber })
                        }
                      />
                    </PrepField>
                  </>
                )}
              </div>
              {reasoning && catalog && reasoningRows.length > 0 && (
                <p className={s.muted} role="status">
                  {validCount
                    ? `${reasoningIds.length}유형 선택 · 서술형 ${reasoningIds.length}문항`
                    : "출제할 유형을 1~30개 선택해 주세요."}
                </p>
              )}
              {message && (
                <p className={s.error} role="alert">
                  {message}
                </p>
              )}
              {busy && (
                <p className={s.muted} role="status">
                  조건과 중복을 확인하고 필요한 그림을 만들고 있습니다.
                </p>
              )}
              <PrepSettingsFoot grade={conditions.course}>
                <button
                  className={w.primaryButton}
                  type="button"
                  disabled={
                    !catalog || busy || adopting || !canOutput || !validCount
                  }
                  onClick={() => void create()}
                >
                  {busy ? "문항 만드는 중…" : "연습 문제 만들기"}
                </button>
              </PrepSettingsFoot>
            </PrepPanel>
          </>
        }
      >
        {result ? (
          <ExamStudyResults
            key={result.digest}
            panelRef={workRef}
            allowBankReview={reasoning && allowedMenus.includes("bank")}
            adopting={adopting}
            setAdopting={setAdopting}
            result={result}
            busy={busy}
            onRegenerate={() => void create()}
            onOutput={() => setOutput(true)}
          />
        ) : (
          <PrepPanel
            ref={workRef}
            title="대비 문제"
            count={0}
            busy={busy}
            description="만든 문제를 열어 검토하고 시험지로 냅니다."
          >
            {busy ? (
              <WorkProgress label="문항을 만드는 중입니다…" />
            ) : (
              <PrepEmpty title="아직 만든 문제가 없습니다.">
                범위와 설정을 정하고 «연습 문제 만들기»를 누르세요.
              </PrepEmpty>
            )}
          </PrepPanel>
        )}
      </ExamPrep>
    </div>
  );
}
