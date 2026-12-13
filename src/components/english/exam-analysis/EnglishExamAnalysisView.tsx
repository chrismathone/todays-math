"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import w from "@/components/unified/Workroom.module.css";
import {
  CommentTable,
  PaperFrame,
  PaperHead,
  SchoolStats,
  SchoolStatsIcon,
} from "@/components/exam-analysis/BasicAnalysis";
import {
  toAQ,
  toQuestionPatch,
  type AQ,
} from "@/components/exam-analysis/analysisView";
import {
  ENGLISH_EXAM_API,
  analyzeExamPaper,
  call,
  patchExamQuestion,
  readExamPaper,
  saveExamStats,
} from "@/components/exam-analysis/examAnalysisClient";
import { ExamSubjectContext } from "@/components/exam-analysis/examSubject";
import {
  AutoStart,
  ListScreen,
  ListTop,
  SubTabs,
  type TabIds,
} from "@/components/exam-analysis/ExamAnalysisView";
import s from "@/components/exam-analysis/ExamAnalysisView.module.css";
import { UploadForm } from "@/components/exam-analysis/UploadForm";
import { SchoolTrendsPanel } from "@/components/exam-analysis/trends/SchoolTrendsPanel";
import type {
  EnglishExamQuestionPatch,
  ExamPaperDetail,
} from "@/contracts/examAnalysis.contract";
import type { EnglishQuestionAnalysis } from "@/lib/exam-analysis/english/question-evidence";
import { ANALYZING_STEP_LOGS } from "@/lib/exam-analysis/analyzing-progress-copy";
import { getEnglishTopicOptionsGrouped } from "@/lib/exam-analysis/english/topics";
import type { ExamStats } from "@/lib/exam-analysis/shared/exam-stats";
import {
  CURRENT_PROMPT_VERSION,
  extractPromptVersion,
  isStalePromptVersion,
} from "@/lib/exam-analysis/shared/constants";
import type {
  AnalysisCompleteness,
  AnalyzedQuestion,
} from "@/lib/exam-analysis/types";
import { EnglishBasicAnalysis } from "./EnglishBasicAnalysis";
import { KeyTermChips } from "./EnglishSections";
import { headLines, normalizeEnglishQuestion } from "./englishBreakdown";
import { EnglishCommentarySection } from "./EnglishCommentarySection";
import { EnglishStudyStrategyTab } from "./EnglishStudyStrategyTab";
import { ENGLISH_SUBJECT_VIEW, ENGLISH_UPLOAD } from "./englishSubject";

/**
 * 오늘 영어 «기출분석»(원장님 2026-12-08 «수학 기출분석같이 '영어 기출분석'을 따로 메뉴») — 수학 «기출분석» 화면의 영어판.
 * 목록 · 올리기 · 시험지 한 장의 부품은 수학 것을 그대로 쓰고(같은 틀 · 같은 차례), 과목 판만 넘긴다:
 * API 뿌리(`/api/exam-analysis/english`) · 영어 축과 문구(`englishSubject.ts`) · 올리기의 교과서 → 레슨.
 * 색은 작업실 틀(`[data-product="english"]`)의 장미색. 총평은 2단계(`EnglishCommentarySection`) · 셋째 탭 «학습 대책»은 3단계
 * (`EnglishStudyStrategyTab` — mathlab 차례 · 문구, 계획 문서 §4).
 * «학교 경향» 탭(5단계)은 수학과 같은 자리 · 같은 부품이고 영어 주소(`/api/exam-analysis/english/trends`)만 읽는다.
 * 문제 추출 다리(6단계)는 수학과 같은 규칙 — 작업실이 «문제 추출»과 «기출분석»이 둘 다 켜진 계정에만 넘긴다.
 * 시험지에서 목록으로 가는 단추는 두지 않는다 — 옆 메뉴 «기출분석»을 다시 누르면 목록이다(작업실이 `key` 로 새로 그린다).
 */

type Screen =
  | { kind: "papers" }
  | { kind: "trends" }
  | { kind: "upload" }
  /** autoStart — 방금 올린 시험지(원장님 2026-12-08 «업로드하면 바로 분석시작되게») */
  | { kind: "paper"; id: string; autoStart?: boolean };

/** 영어 학교 경향의 주소 — 수학 주소와 나눈다(한 주소가 두 과목을 섞지 않는다) */
export const ENGLISH_TRENDS_API = `${ENGLISH_EXAM_API}/trends`;

export default function EnglishExamAnalysisView({
  initialUpload,
  onOpenInStudio,
}: {
  /**
   * 영어 «문제 추출»의 [기출분석 하기]가 넘긴 파일 — 이 파일을 붙인 «시험지 업로드»로 연다(수학과 같다).
   * 처음 그릴 때만 읽는다(작업실은 그때 이 화면을 새로 그린다 — `key`). 취소하거나 올리면 다시 붙이지 않는다.
   */
  initialUpload?: readonly File[];
  /** 시험지 원본을 영어 «문제 추출»로 연다 — 🔴 두 메뉴가 다 켜진 계정에만 작업실이 넘긴다. 없으면 단추가 없다 */
  onOpenInStudio?: (paperId: string) => void;
} = {}) {
  const [screen, setScreen] = useState<Screen>(
    initialUpload?.length ? { kind: "upload" } : { kind: "papers" },
  );
  const [carried, setCarried] = useState(initialUpload);
  // 목록이 알려 준다(지점이 없는 일반 계정은 올리지 못한다). 처음 읽기 전에는 단추 자리를 비워 둔다.
  const [canUpload, setCanUpload] = useState<boolean | null>(null);
  const uid = useId();
  const ids: TabIds<"papers" | "trends"> = {
    tab: (t) => `${uid}-tab-${t}`,
    panel: (t) => `${uid}-panel-${t}`,
  };
  if (screen.kind === "paper")
    return (
      <EnglishPaperScreen
        id={screen.id}
        autoStart={screen.autoStart}
        onOpenInStudio={onOpenInStudio}
      />
    );
  // 올리기 양식은 «시험지» 탭 안이다(수학과 같다)
  const tab = screen.kind === "trends" ? "trends" : "papers";
  return (
    <>
      <ListTop
        ids={ids}
        tab={tab}
        canUpload={canUpload}
        onTab={(next) => setScreen({ kind: next })}
        onUpload={() => setScreen({ kind: "upload" })}
      />
      <section
        role="tabpanel"
        id={ids.panel(tab)}
        aria-labelledby={ids.tab(tab)}
        tabIndex={0}
      >
        {screen.kind === "papers" && (
          <ListScreen
            api={ENGLISH_EXAM_API}
            commentary={false}
            onCanUpload={setCanUpload}
            onOpen={(id) => setScreen({ kind: "paper", id })}
          />
        )}
        {screen.kind === "trends" && (
          <ExamSubjectContext.Provider value={ENGLISH_SUBJECT_VIEW}>
            <SchoolTrendsPanel api={ENGLISH_TRENDS_API} />
          </ExamSubjectContext.Provider>
        )}
        {screen.kind === "upload" && (
          <UploadForm
            subject={ENGLISH_UPLOAD}
            initialFiles={carried}
            onDone={(id) => {
              setCarried(undefined);
              setScreen({ kind: "paper", id, autoStart: true });
            }}
            onCancel={() => {
              setCarried(undefined);
              setScreen({ kind: "papers" });
            }}
          />
        )}
      </section>
    </>
  );
}

/* ───────────── 시험지 한 장 — mathlab 영어 `AnalysisDetail` 의 차례 · 문구, 틀은 수학 화면 ───────────── */

/** mathlab 영어 `AnalysisDetail` 의 탭 차례 — 기본 분석 · AI 코멘트 · 학습 대책(3단계) */
type Sub = "basic" | "comments" | "strategy";
const POLL_MS = 4000;

function EnglishPaperScreen({
  id,
  autoStart = false,
  onOpenInStudio,
}: {
  id: string;
  onOpenInStudio?: (paperId: string) => void;
  /** 방금 올린 시험지 — 열리면 [분석 실행]을 기다리지 않고 분석을 시작한다(한 번만 · 대기 상태일 때만) */
  autoStart?: boolean;
}) {
  const [detail, setDetail] = useState<ExamPaperDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sub, setSub] = useState<Sub>("basic");
  // 이 화면이 연 분석 — 끝날 때까지 상태를 몇 초마다 다시 읽어 단계를 보인다
  const [run, setRun] = useState<{ startedAt: number } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [patchError, setPatchError] = useState<string | null>(null);
  /** 머리의 [학교 공지 지표 입력]으로 연 입력 칸(원장님 2026-12-13 — 본문 위 열기 줄을 걷었다) */
  const [statsOpen, setStatsOpen] = useState(false);
  const statsOpener = useRef<HTMLButtonElement>(null);
  const uid = useId();
  const subIds: TabIds<Sub> = {
    tab: (t) => `${uid}-subtab-${t}`,
    panel: (t) => `${uid}-subpanel-${t}`,
  };

  useEffect(() => {
    let alive = true;
    readExamPaper(id, ENGLISH_EXAM_API).then(
      (d) => alive && setDetail(d),
      (error: unknown) =>
        alive &&
        setLoadError(
          error instanceof Error
            ? error.message
            : "시험지를 불러오지 못했습니다.",
        ),
    );
    return () => {
      alive = false;
    };
  }, [id]);

  // 다른 사람이 돌리는 분석(또는 이 화면의 분석)이 끝날 때까지 몇 초마다 다시 읽는다
  const analyzing = detail?.status === "ANALYZING" || run !== null;
  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      readExamPaper(id, ENGLISH_EXAM_API).then(setDetail, () => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [analyzing, id]);

  // 올린 직후 — 시험지를 읽으면 분석을 바로 시작한다(수학과 같다)
  const [autoPending, setAutoPending] = useState(autoStart);

  // 옛 능력 넷은 영어 다섯으로 읽는다(en-v1.6.0) — 표 · 방사형 · 더한 절이 같은 목록을 본다
  const raw = useMemo(
    () => (detail?.analysis?.questions ?? []).map(normalizeEnglishQuestion),
    [detail?.analysis?.questions],
  );
  const qs = useMemo(() => raw.map(toAQ), [raw]);
  // 단원 고치기 — 영어 단원표(mathlab `getEnglishTopicOptionsGrouped` — 듣기는 뺀다)
  const topicGroups = useMemo(
    () => getEnglishTopicOptionsGrouped(detail?.grade ?? null),
    [detail?.grade],
  );

  if (loadError)
    return (
      <p className={s.empty} role="alert">
        {loadError}
      </p>
    );
  if (!detail) return <WorkProgress label="시험지를 불러오는 중입니다…" />;

  const analysis = detail.analysis;
  const startAnalysis = async () => {
    setRun({ startedAt: Date.now() });
    setRunError(null);
    try {
      await analyzeExamPaper(detail.id, ENGLISH_EXAM_API);
    } catch (error) {
      setRunError(
        error instanceof Error ? error.message : "분석하지 못했습니다.",
      );
    } finally {
      setRun(null);
    }
    const fresh = await readExamPaper(detail.id, ENGLISH_EXAM_API).catch(
      () => null,
    );
    if (fresh) setDetail(fresh);
  };
  const onPatch = (no: string, patch: Partial<AQ>) => {
    if (!analysis) return;
    const body = toQuestionPatch(patch, analysis.id);
    if (!body) return;
    setPatchError(null);
    // 먼저 화면을 바꾸고, 서버가 거절하면 서버 값으로 되돌린다(그 사이 재분석 · 범위 밖 값)
    setDetail((prev) =>
      prev?.analysis
        ? {
            ...prev,
            analysis: {
              ...prev.analysis,
              questions: prev.analysis.questions.map((q) =>
                String(q.question_number) === no
                  ? {
                      ...q,
                      ...(body.difficulty !== undefined && {
                        difficulty: body.difficulty,
                        ai_difficulty: q.ai_difficulty ?? q.difficulty,
                      }),
                      ...(body.question_type !== undefined && {
                        question_type: body.question_type,
                        ai_question_type: q.ai_question_type ?? q.question_type,
                      }),
                      ...(body.ability_domain !== undefined && {
                        ability_domain: body.ability_domain,
                        ai_ability_domain:
                          q.ai_ability_domain ?? q.ability_domain ?? null,
                      }),
                      ...(body.topic !== undefined && {
                        topic: body.topic,
                        ai_topic: q.ai_topic ?? q.topic,
                      }),
                      ...(body.points !== undefined && {
                        points: body.points,
                        ai_points: q.ai_points ?? q.points,
                      }),
                      manually_edited: true,
                    }
                  : q,
              ),
            },
          }
        : prev,
    );
    patchExamQuestion(detail.id, no, body, ENGLISH_EXAM_API).then(
      () => {},
      (error: unknown) => {
        setPatchError(
          error instanceof Error ? error.message : "고치지 못했습니다.",
        );
        readExamPaper(detail.id, ENGLISH_EXAM_API).then(setDetail, () => {});
      },
    );
  };
  // 문항 근거 저장(계획 §6.4) — 서버가 돌려준 문항(«교사 확인» · 검토 표지를 입힌 것)으로 바꾼다. 거절은 편집기가 보인다
  const onSaveEvidence = async (no: string, value: EnglishQuestionAnalysis) => {
    if (!analysis) return;
    const body: EnglishExamQuestionPatch = {
      english_analysis: value,
      analysisId: analysis.id,
    };
    const res = await call<{ data: { question: AnalyzedQuestion } }>(
      `${ENGLISH_EXAM_API}/${encodeURIComponent(detail.id)}/questions/${encodeURIComponent(no)}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    );
    setDetail((prev) =>
      prev?.analysis
        ? {
            ...prev,
            analysis: {
              ...prev.analysis,
              questions: prev.analysis.questions.map((q) =>
                String(q.question_number) === no ? res.data.question : q,
              ),
            },
          }
        : prev,
    );
  };
  const onSaveStats = async (next: ExamStats | null) => {
    setDetail(await saveExamStats(detail.id, next, ENGLISH_EXAM_API));
  };

  const step = Math.min(4, Math.max(1, detail.analysisStep || 1));
  const stale =
    analysis !== null && isStalePromptVersion(analysis.modelVersion, "ENGLISH");
  const completeness = (analysis?.summary?.completeness ??
    null) as AnalysisCompleteness | null;
  const version = extractPromptVersion(analysis?.modelVersion);
  // 출처 · 세부 유형 배점 비율의 분모 — 시험지에서 읽은 만점(mathlab `readCompleteness(summary).declaredPoints`)
  const declaredPoints = completeness?.declaredPoints ?? null;
  const canStart =
    !analyzing && (detail.status === "PENDING" || detail.status === "FAILED");
  const tabs: readonly (readonly [Sub, string, string?])[] = [
    ["basic", "기본 분석"],
    ["comments", "AI 코멘트", String(qs.filter((q) => q.comment).length)],
    ["strategy", "학습 대책"],
  ];

  return (
    <ExamSubjectContext.Provider value={ENGLISH_SUBJECT_VIEW}>
      <PaperFrame>
        {autoPending && detail.status === "PENDING" && (
          <AutoStart
            onStart={() => {
              setAutoPending(false);
              void startAnalysis();
            }}
          />
        )}
        <PaperHead
          title={detail.title}
          grade={detail.grade}
          qs={analysis ? qs : []}
          notes={analysis ? headLines(raw) : undefined}
          version={version ? `prompt ${version}` : null}
          actions={
            <>
              {/* 수학과 같은 자리(분석 실행 옆) — 원본이 있으면 분석 상태와 상관없이 선다 */}
              {analysis && !detail.examStats && (
                <button
                  ref={statsOpener}
                  type="button"
                  className={w.outlineButton}
                  onClick={() => setStatsOpen(true)}
                >
                  <SchoolStatsIcon size={18} />
                  학교 공지 지표 입력
                </button>
              )}
              {onOpenInStudio && detail.fileCount > 0 && (
                <button
                  type="button"
                  className={w.outlineButton}
                  onClick={() => onOpenInStudio(detail.id)}
                >
                  <Icon name="crop" size={18} />
                  문제 추출로 열기
                </button>
              )}
              {canStart && (
                <button
                  type="button"
                  className={w.primaryButton}
                  onClick={() => void startAnalysis()}
                >
                  분석 실행
                </button>
              )}
            </>
          }
        />
        {analyzing && (
          <WorkProgress
            label={
              analysis ? "다시 분석하는 중입니다" : "시험지를 분석하는 중입니다"
            }
            detail={ANALYZING_STEP_LOGS.ENGLISH[step - 1]}
            completed={step}
            total={4}
            unit="단계"
            startedAt={run?.startedAt}
          />
        )}
        {runError && (
          <p className={s.alert} data-tone="danger" role="alert">
            {runError}
          </p>
        )}
        {!analyzing &&
          !runError &&
          detail.status === "FAILED" &&
          detail.errorMessage && (
            <p className={s.alert} data-tone="danger" role="alert">
              {detail.errorMessage}
            </p>
          )}
        {analysis && (
          <>
            <SchoolStats
              key={statsOpen ? "open" : "closed"}
              stats={detail.examStats}
              onSave={onSaveStats}
              startEditing={statsOpen}
              onClose={() => setStatsOpen(false)}
              returnFocus={statsOpener}
            />
            <EnglishCommentarySection
              key={analysis.id}
              detail={detail}
              analyzing={analyzing}
              onRefresh={() => {
                readExamPaper(detail.id, ENGLISH_EXAM_API).then(
                  setDetail,
                  () => {},
                );
              }}
            />
            {!analyzing && stale && (
              <div className={s.alert} data-tone="warning" role="status">
                <strong>
                  이전 버전({version ?? "구버전"})으로 분석된 시험지입니다 —
                  현재 {CURRENT_PROMPT_VERSION.ENGLISH}
                </strong>
                <span>
                  구버전 분석 데이터는 최신 난이도 · 단원 기준과 어긋날 수
                  있습니다. 재분석으로 최신 분석을 받으세요. 재분석이 실패하면
                  지금 분석이 그대로 남습니다.
                </span>
                <button
                  type="button"
                  className={w.outlineButton}
                  onClick={() => void startAnalysis()}
                >
                  최신 버전으로 재분석
                </button>
              </div>
            )}
            {!analyzing && !stale && completeness?.status === "incomplete" && (
              <div className={s.alert} data-tone="warning" role="status">
                <strong>
                  {completeness.pointsShortfall < 0
                    ? "분석된 배점이 시험지 만점과 맞지 않습니다"
                    : "자동 분석에서 문항이 누락되었습니다"}
                </strong>
                <span>
                  {completeness.reason}
                  {completeness.retried && " (재분석 1회 후에도 동일)"}
                </span>
                {completeness.filledQuestions > 0 && (
                  <span>
                    누락된 자리에 임시 문항 {completeness.filledQuestions}개를
                    추가해 두었습니다. 시험지와 대조해 직접 채우거나, 재분석으로
                    다시 시도하세요.
                  </span>
                )}
                <button
                  type="button"
                  className={w.outlineButton}
                  onClick={() => void startAnalysis()}
                >
                  재분석
                </button>
              </div>
            )}
            {patchError && (
              <p className={s.alert} data-tone="danger" role="alert">
                {patchError}
              </p>
            )}
            <SubTabs<Sub>
              ids={subIds}
              items={tabs}
              value={sub}
              onChange={setSub}
            />
            <section
              role="tabpanel"
              id={subIds.panel(sub)}
              aria-labelledby={subIds.tab(sub)}
              tabIndex={0}
            >
              {sub === "basic" && (
                // 영어 절 · 문항 근거는 «문항별 분석» 표에 합친다(원장님 2026-12-08 — `EnglishBasicAnalysis`)
                <EnglishBasicAnalysis
                  key={analysis.id}
                  qs={qs}
                  raw={raw}
                  declaredPoints={declaredPoints}
                  onSaveEvidence={onSaveEvidence}
                  totalPoints={analysis.totalPoints}
                  topicGroups={topicGroups}
                  onPatch={onPatch}
                  feedback={{
                    examPaperId: detail.id,
                    analysisId: analysis.id,
                    questions: analysis.questions,
                  }}
                />
              )}
              {sub === "comments" && (
                <CommentTable
                  qs={qs}
                  onPatch={onPatch}
                  feedback={{
                    examPaperId: detail.id,
                    analysisId: analysis.id,
                    questions: analysis.questions,
                  }}
                  extra={(no) => (
                    <KeyTermChips
                      q={raw.find((q) => String(q.question_number) === no)}
                    />
                  )}
                />
              )}
              {sub === "strategy" && (
                <EnglishStudyStrategyTab
                  key={analysis.id}
                  examPaperId={detail.id}
                  analysisId={analysis.id}
                  questions={raw}
                  grade={detail.grade}
                />
              )}
            </section>
          </>
        )}
      </PaperFrame>
    </ExamSubjectContext.Provider>
  );
}
