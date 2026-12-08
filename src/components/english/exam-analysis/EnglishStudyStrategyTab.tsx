"use client";

/**
 * 오늘 영어 «기출분석» 셋째 탭 «학습 대책»(3단계 · 2026-12-08) — mathlab `EnglishStudyStrategyTab` 의 기능 · 차례 · 문구 그대로,
 * 틀은 수학 «학습 대책» 탭과 같은 부품(접는 절 `StudyStrategy.module.css` · 근거 목록 · 능력 막대 · 표 `PartTable` ·
 * 칩 `EnglishEvidence.module.css`)이다. 색은 작업실 틀(`[data-product="english"]`)의 장미색.
 *
 * 원본 차례: 이 시험에서 특히 볼 문항 → 능력 영역별 배점 → 문항별 다음 학습 → 단원별 학습 전략 → 수준별 학습 전략 →
 * 자주 나온 단어 · 구문 → 헷갈리기 쉬운 단어 · 구문 → 이번 시험 단어장 · 구문.
 * 더한 것(원장님 «영어에 딱 찰떡같이» — 모두 저장된 분석 값에서, AI 호출 없음):
 *   «이 시험이 요구한 것 → 공부법»(특히 볼 문항 다음) · «서술형 대비» · 능력 축마다 문항 번호 · 단어장의 근거 문항 ·
 *   함정 묶음의 «시험에서 바꿔 쓴 말» · 수준별 전략 위 «이 시험의 성격»에 출처 · 서술형 비중.
 * 들이지 않은 것: 요금제 · 데모 · CLI 고르기 · 분석 직후 백그라운드 추출(`preparing`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import w from "@/components/unified/Workroom.module.css";
import { PartTable } from "@/components/exam-analysis/BasicAnalysis";
import {
  call,
  ENGLISH_EXAM_API,
} from "@/components/exam-analysis/examAnalysisClient";
import s from "@/components/exam-analysis/ExamAnalysisView.module.css";
import { AbilityBreakdownView } from "@/components/exam-analysis/study-strategy/AbilityBreakdownView";
import { QuestionEvidenceList } from "@/components/exam-analysis/study-strategy/QuestionEvidenceList";
import st from "@/components/exam-analysis/study-strategy/StudyStrategy.module.css";
import { buildAbilityBreakdown } from "@/lib/exam-analysis/shared/ability-breakdown";
import { isHighDifficulty } from "@/lib/exam-analysis/shared/difficulty";
import { formatPoints, sumPoints } from "@/lib/exam-analysis/shared/points";
import { collectQuestionEvidence } from "@/lib/exam-analysis/shared/question-evidence";
import { isEssay } from "@/lib/exam-analysis/shared/question-format";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import {
  buildEnglishStudyFromQuestions,
  countUnitLabel,
  frequentEmptyText,
  frequentTitle,
  isCurrentEnglishStudyPack,
  parseEnglishStudyResult,
  splitEnglishStudy,
  splitEnglishTraps,
  trapEmptyText,
  trapHint,
  trapTitle,
  type EnglishStudyExtracted,
  type EnglishStudyStructure,
  type EnglishStudyTerm,
} from "@/lib/exam-analysis/english/study/pack";
import {
  buildEnglishEssayPrep,
  buildEnglishExamProfile,
  buildEnglishPracticeTasks,
  buildEnglishRequirements,
  type EnglishExamProfile,
} from "@/lib/exam-analysis/english/study/requirements";
import { ESSAY_DEDUCTION_CHECKS } from "@/lib/exam-analysis/english/study/data/studyRules";
import {
  buildEnglishTopicStrategies,
  englishLevelStrategiesFor,
  matchedStrategyCount,
  type EnglishTopicStrategyGroup,
} from "@/lib/exam-analysis/english/study/strategy";
import e from "./EnglishEvidence.module.css";

const SECTIONS = [
  "focus",
  "requirements",
  "ability",
  "essay",
  "practice",
  "topics",
  "levels",
  "frequentVocab",
  "frequentStructures",
  "traps",
  "vocab",
  "structures",
] as const;
type SectionId = (typeof SECTIONS)[number];

type StoredStudy = {
  analysisId: string | null;
  pack: unknown;
  current?: boolean;
  incomplete?: boolean;
};

const STUDY_FAILED = "단어·구문 정리에 실패했습니다";
const NOT_FOUND = "시험지에서 단어·구문을 찾지 못했습니다";
const nums = (ns: readonly string[]) => ns.map((n) => `${n}번`).join(" · ");

export function EnglishStudyStrategyTab({
  examPaperId,
  analysisId,
  questions,
  grade,
}: {
  examPaperId: string;
  analysisId: string;
  questions: AnalyzedQuestion[];
  grade: string | null;
}) {
  const [expanded, setExpanded] = useState<Set<SectionId>>(
    () => new Set(SECTIONS),
  );
  const toggle = (id: SectionId) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setExpanded(expanded.size === 0 ? new Set(SECTIONS) : new Set());
  const open = (id: SectionId) => ({
    open: expanded.has(id),
    onToggle: () => toggle(id),
  });

  /* ── 문항 메타데이터만 쓰는 계산(단어 · 구문 추출과 무관 — 로딩 · 실패 때도 보인다) ── */
  const fromQuestions = useMemo(
    () => buildEnglishStudyFromQuestions(questions),
    [questions],
  );
  const focusQuestions = useMemo(
    () => questions.filter((q) => isHighDifficulty(q.difficulty) || isEssay(q)),
    [questions],
  );
  const focusEvidence = useMemo(
    () => collectQuestionEvidence(focusQuestions),
    [focusQuestions],
  );
  const focusMissing = focusQuestions.length - focusEvidence.length;
  const requirements = useMemo(
    () => buildEnglishRequirements(questions),
    [questions],
  );
  const ability = useMemo(
    () => buildAbilityBreakdown("ENGLISH", questions),
    [questions],
  );
  const essayPrep = useMemo(
    () => buildEnglishEssayPrep(questions),
    [questions],
  );
  const practiceTasks = useMemo(
    () => buildEnglishPracticeTasks(questions),
    [questions],
  );
  const topicGroups = useMemo(
    () => buildEnglishTopicStrategies(questions),
    [questions],
  );
  const levelStrategies = useMemo(
    () => englishLevelStrategiesFor(grade),
    [grade],
  );
  const profile = useMemo(
    () => buildEnglishExamProfile(questions),
    [questions],
  );
  const unknownPoints = questions.some((q) => q.points == null);

  /* ── 단어 · 구문 팩 — 저장분(GET) → 문항 분석분 → 모자라면 시험지 본문(POST · AI 한 번) ── */
  const base = `${ENGLISH_EXAM_API}/${encodeURIComponent(examPaperId)}/study`;
  const [stored, setStored] = useState<StoredStudy | null>(null);
  /** 시험지 본문에서 뽑은 팩(POST) — 있으면 seed 보다 앞선다 */
  const [fetched, setFetched] = useState<EnglishStudyExtracted | null>(null);
  const [autoDone, setAutoDone] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** 결과는 보여 주되 «완전한 결과가 아니다»를 알리는 문구(조용한 폴백 방지) */
  const [notice, setNotice] = useState<string | null>(null);
  const startedKey = useRef("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    call<{ data: StoredStudy }>(base).then(
      (res) => alive.current && setStored(res.data),
      () => alive.current && setStored({ analysisId: null, pack: null }),
    );
  }, [base, analysisId]);

  const extract = useCallback(
    async (force: boolean) => {
      const res = await call<{ data: unknown }>(base, {
        method: "POST",
        body: JSON.stringify(force ? { forceRegenerate: true } : {}),
      });
      const next = parseEnglishStudyResult(res.data);
      if (!next) throw new Error(NOT_FOUND);
      return next;
    },
    [base],
  );

  // 지금 판이고 실패 · 잘림 표시가 없는 저장분만 seed — 옛 결과로 규칙 개선을 가리지 않는다
  const seed = useMemo(() => {
    if (!stored) return null;
    const parsedStored =
      stored.analysisId === analysisId && !stored.incomplete
        ? parseEnglishStudyResult(stored.pack)
        : null;
    return parsedStored && isCurrentEnglishStudyPack(parsedStored)
      ? parsedStored
      : fromQuestions;
  }, [stored, analysisId, fromQuestions]);
  const seedEnough = !!seed && seed.vocab.length + seed.structures.length >= 5;
  /** 저장분 · 문항 분석분이 모자라면 시험지 본문에서 한 번(AI) — 원본 그대로 */
  const needsAuto = stored !== null && !seedEnough;

  useEffect(() => {
    if (!needsAuto) return;
    const key = `${examPaperId}:${analysisId}`;
    if (startedKey.current === key) return;
    startedKey.current = key;
    extract(false).then(
      (next) => {
        if (!alive.current) return;
        setFetched(next);
        setAutoDone(true);
      },
      (err: unknown) => {
        if (!alive.current) return;
        const msg = err instanceof Error ? err.message : STUDY_FAILED;
        if (fromQuestions) {
          // 폴백은 하되 조용히 하지 않는다
          setFetched(fromQuestions);
          setNotice(
            `시험지 본문을 훑지 못해 문항 분석에 있던 표현만 보여줍니다. (${msg})`,
          );
        } else setError(msg);
        setAutoDone(true);
      },
    );
  }, [needsAuto, analysisId, examPaperId, fromQuestions, extract]);

  const pack = fetched ?? seed;
  const loading = stored === null || retrying || (needsAuto && !autoDone);

  const retry = async () => {
    setRetrying(true);
    setError(null);
    setNotice(null);
    try {
      const next = await extract(true);
      setFetched(next);
      if (next.source === "questions")
        setNotice(
          "시험지 본문에서는 표현을 뽑지 못해 문항 분석분을 그대로 보여줍니다.",
        );
    } catch (err) {
      setError(err instanceof Error ? err.message : STUDY_FAILED);
    } finally {
      setRetrying(false);
    }
  };

  if (!questions.length)
    return <p className={st.empty}>분석할 문항이 없습니다.</p>;

  return (
    <section className={st.tab} aria-label="학습 대책">
      <div className={st.toolbar}>
        <button type="button" onClick={toggleAll}>
          {expanded.size === 0 ? "모든 섹션 펼치기" : "모든 섹션 접기"}
        </button>
      </div>

      {focusEvidence.length > 0 && (
        <Section
          title="이 시험에서 특히 볼 문항"
          hint={`${focusEvidence.length}개`}
          {...open("focus")}
        >
          <p className={e.muted}>
            난이도 4~5단계이거나 서술형인 문항입니다. 아래 문장은 AI가 시험지를
            보고 적은 소견입니다.
          </p>
          <QuestionEvidenceList items={focusEvidence} keyPrefix="en" />
          {focusMissing > 0 && (
            <p className={e.muted}>
              대상 {focusQuestions.length}문항 중 소견이 기록된{" "}
              {focusEvidence.length}개입니다
            </p>
          )}
        </Section>
      )}

      {requirements.length > 0 && (
        <Section
          title="이 시험이 요구한 것 → 공부법"
          hint={`${requirements.length}가지 · 배점 큰 순`}
          {...open("requirements")}
        >
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {requirements.map((r, i) => (
              <li
                key={r.id}
                className="border-b border-[var(--learn-track)] pb-3 last:border-b-0 last:pb-0"
              >
                <p className={e.muted}>
                  {r.fact} {r.numbers.length}문항({nums(r.numbers)})
                  {r.pointsComplete && ` · ${formatPoints(r.points)}점`}
                  {r.pointsPercent != null && ` · 배점의 ${r.pointsPercent}%`}
                  {` · 문항의 ${r.countPercent}%`}
                </p>
                <p className="m-0 mt-0.5 text-sm font-semibold text-[var(--learn-ink)]">
                  {i + 1}. {r.title}
                </p>
                <ul className="m-0 mt-1 flex flex-col gap-0.5 pl-4 text-xs text-[var(--learn-ink)]">
                  {r.actions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {ability.groups.length > 0 && (
        <Section
          title="능력 영역별 배점"
          hint={`${ability.groups.length}개 영역`}
          {...open("ability")}
        >
          <p className={e.muted}>
            전체 {questions.length}문항 중 능력이 분류된{" "}
            {ability.totalQuestions}문항의 확인 배점{" "}
            {formatPoints(ability.totalPoints)}점 기준입니다.
            {unknownPoints && " 배점 미확인 문항은 비율에 포함되지 않습니다."}
          </p>
          <AbilityBreakdownView
            breakdown={ability}
            partial={
              ability.totalQuestions !== questions.length || unknownPoints
            }
            showNumbers
          />
        </Section>
      )}

      {essayPrep.length > 0 && (
        <Section
          title="서술형 대비"
          hint={`${essayPrep.length}문항`}
          {...open("essay")}
        >
          <p className={e.muted}>채점 기준은 시험지에 인쇄된 것만 옮깁니다.</p>
          <p className={e.muted}>
            감점 점검: {ESSAY_DEDUCTION_CHECKS.join(" · ")}
          </p>
          <PartTable
            label="서술형 대비"
            head={[
              { text: "번호", width: 80 },
              { text: "세부 유형", width: 120 },
              { text: "배점", center: true, width: 64 },
              { text: "조건" },
              { text: "채점 기준" },
              { text: "풀이 순서" },
              { text: "다음 학습" },
            ]}
            rows={essayPrep.map((it) => ({
              key: it.number,
              cells: [
                `${it.number}번`,
                it.subtype ?? "미분류",
                it.points == null ? "–" : `${formatPoints(it.points)}점`,
                it.conditions.length ? (
                  <ul className="m-0 pl-4">
                    {it.conditions.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                ) : (
                  "조건 없음"
                ),
                it.scoring || it.subScoring.length ? (
                  <>
                    {it.scoring && <span>{it.scoring}</span>}
                    {it.subScoring.map((p) => (
                      <span key={p.label} className="block">
                        ({p.label}
                        {p.points != null &&
                          ` · ${formatPoints(p.points)}점`}) {p.criteria}
                      </span>
                    ))}
                  </>
                ) : (
                  "시험지에 기준 없음"
                ),
                it.solvingOrder.length ? (
                  <ol className="m-0 pl-4">
                    {it.solvingOrder.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ol>
                ) : (
                  "–"
                ),
                it.nextPractice ?? "–",
              ],
            }))}
          />
        </Section>
      )}

      {practiceTasks.length > 0 && (
        <Section
          title="문항별 다음 학습"
          hint={`${practiceTasks.length}문항`}
          {...open("practice")}
        >
          <p className={e.muted}>
            이번 시험의 문항 기술을 연습하는 과제입니다. 학생 개인의 오답
            진단과는 구분됩니다.
          </p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-xs text-[var(--learn-ink)]">
            {practiceTasks.map((p) => (
              <li key={p.number}>
                <span className="font-semibold">
                  {p.number}번{p.subtype ? ` · ${p.subtype}` : ""}
                </span>{" "}
                — {p.task}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {topicGroups.length > 0 && (
        <Section
          title="단원별 학습 전략"
          hint={`${topicGroups.length}개 단원 · 전략 ${matchedStrategyCount(topicGroups)}개`}
          {...open("topics")}
        >
          <p className={e.muted}>
            전체 {questions.length}문항 중 단원이 분류된{" "}
            {topicGroups.reduce((sum, g) => sum + g.questionCount, 0)}문항의
            확인 배점{" "}
            {formatPoints(sumPoints(topicGroups.map((g) => g.points)))}점
            기준입니다.
            {unknownPoints && " 배점 미확인 문항은 비율에 포함되지 않습니다."}
          </p>
          <TopicStrategies groups={topicGroups} />
        </Section>
      )}

      {(levelStrategies.length > 0 || profile) && (
        <Section
          title={
            levelStrategies.length > 0 ? "수준별 학습 전략" : "이 시험의 성격"
          }
          hint={
            levelStrategies.length > 0
              ? `${levelStrategies.length}단계`
              : undefined
          }
          {...open("levels")}
        >
          {profile && (
            <ProfileLine
              profile={profile}
              withLevels={levelStrategies.length > 0}
            />
          )}
          {levelStrategies.length > 0 && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {levelStrategies.map((lv, i) => (
                <LevelCard key={lv.level} level={lv} index={i} />
              ))}
            </div>
          )}
        </Section>
      )}

      <StudyPackSections
        pack={pack}
        loading={loading}
        error={error}
        notice={notice}
        onRetry={() => void retry()}
        open={open}
      />
    </section>
  );
}

/* ───────────── 접는 절 — 수학 학습 대책의 절과 같은 껍데기 ───────────── */

function Section({
  title,
  hint,
  open,
  onToggle,
  children,
}: {
  title: string;
  hint?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={st.section}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={st.head}
      >
        <div className={st.headText}>
          <span>{title}</span>
          {hint && <span>{hint}</span>}
        </div>
        <span className={st.chev} data-open={open || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>
      {open && (
        <div className={st.body}>
          <div className="flex flex-col gap-2 pt-3">{children}</div>
        </div>
      )}
    </div>
  );
}

/* ───────────── 이 시험의 성격 — 계산해서 나온 사실만 ───────────── */

function ProfileLine({
  profile,
  withLevels,
}: {
  profile: EnglishExamProfile;
  withLevels: boolean;
}) {
  const sources = profile.sources.map((x) => `${x.label} ${x.count}문항`);
  return (
    <p className="m-0 rounded-sm bg-[var(--learn-bg)] p-3 text-xs leading-relaxed text-[var(--learn-muted)]">
      이 시험은 고난도(4~5단계) 비율이{" "}
      <strong className="text-[var(--learn-ink)]">
        {Math.round(profile.hardRatio * 100)}%
      </strong>
      {profile.avgDifficulty !== null && (
        <>
          , 평균 난이도가{" "}
          <strong className="text-[var(--learn-ink)]">
            {profile.avgDifficulty.toFixed(1)}단계
          </strong>
        </>
      )}
      입니다.
      {sources.length > 0 && (
        <>
          {" "}
          출처는 {sources.join(" · ")}
          {profile.sourceUnknown > 0 && `(미확인 ${profile.sourceUnknown}문항)`}
          입니다.
        </>
      )}
      {profile.essayCount > 0 && (
        <>
          {" "}
          서술형은 {profile.essayCount}문항 ·{" "}
          {formatPoints(profile.essayPoints)}점
          {profile.essayPercent != null && `(배점의 ${profile.essayPercent}%)`}
          입니다.
        </>
      )}
      {withLevels && " 아래 셋 중 학생에게 해당하는 전략을 참고하세요."}
    </p>
  );
}

/* ───────────── 수준별 전략 카드 — 수학 수준별 전략과 같은 틀 · 같은 색 ───────────── */

const LEVEL_TONES = [
  ["var(--learn-done)", "var(--learn-done-bg)"],
  ["var(--learn-warning)", "var(--learn-warning-bg)"],
  ["var(--learn-danger)", "var(--learn-danger-bg)"],
] as const;

function LevelCard({
  level,
  index,
}: {
  level: ReturnType<typeof englishLevelStrategiesFor>[number];
  index: number;
}) {
  const [ink, bg] = LEVEL_TONES[index] ?? LEVEL_TONES[0];
  return (
    <div
      className="rounded-sm border-2 p-4"
      style={{ borderColor: ink, backgroundColor: bg }}
    >
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-bold" style={{ color: ink }}>
          {level.level}
        </span>
        <span className="ml-auto rounded-sm border border-[var(--learn-track)] bg-[var(--learn-surface)] px-1.5 py-0.5 text-[10px] text-[var(--learn-muted)]">
          {level.targetGrade}
        </span>
      </div>
      <p className="mb-3 text-xs font-medium text-[var(--learn-ink)]">
        {level.description}
      </p>
      <ul className="mb-3 flex list-none flex-col gap-1.5 p-0">
        {level.coreStrategies.map((c) => (
          <li
            key={c}
            className="flex items-start gap-1.5 text-xs text-[var(--learn-muted)]"
          >
            <span
              className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
              style={{ backgroundColor: ink }}
            />
            {c}
          </li>
        ))}
      </ul>
      <p className="mb-1 text-[10px] text-[var(--learn-muted)]">
        권장 학습량 {level.studyHours}
      </p>
      {level.recommendedBooks.length > 0 && (
        <p className="mb-2 text-[10px] text-[var(--learn-muted)]">
          교재 {level.recommendedBooks.join(" · ")}
        </p>
      )}
      <p className="m-0 rounded-sm bg-[var(--learn-surface)] px-2 py-1.5 text-[11px] leading-relaxed text-[var(--learn-ink)]">
        {level.keyPrinciple}
      </p>
    </div>
  );
}

/* ───────────── 단원별 전략 — 펼치면 이 시험의 근거 먼저, 맞춘 단원만 교육과정 전략 ───────────── */

function TopicStrategies({ groups }: { groups: EnglishTopicStrategyGroup[] }) {
  const [openSet, setOpenSet] = useState<Set<string>>(new Set());
  const toggle = (t: string) =>
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  return (
    <div className="flex flex-col gap-2">
      {groups.map((g) => {
        const isOpen = openSet.has(g.topic);
        return (
          <div
            key={g.topic}
            className="overflow-hidden rounded-sm border border-[var(--learn-track)]"
          >
            <button
              type="button"
              onClick={() => toggle(g.topic)}
              aria-expanded={isOpen}
              className="flex w-full items-center gap-2 bg-[var(--learn-bg)] px-3 py-2.5 transition-colors hover:bg-[var(--learn-soft-hover)]"
            >
              <span className="min-w-0 flex-1 truncate text-left text-sm font-medium text-[var(--learn-ink)]">
                {g.leaf}
              </span>
              {g.strategies.length > 0 && (
                <span className="shrink-0 rounded-sm border border-[var(--learn-accent)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--learn-accent)]">
                  전략 {g.strategies.length}
                </span>
              )}
              <span className="shrink-0 text-xs tabular-nums text-[var(--learn-muted)]">
                {g.questionCount}문항 · {formatPoints(g.points)}점
              </span>
              <span className="w-9 shrink-0 text-right text-xs font-semibold tabular-nums text-[var(--learn-ink)]">
                {g.percent}%
              </span>
              <span className={st.chev} data-open={isOpen || undefined}>
                <Icon name="down" size={14} />
              </span>
            </button>
            {isOpen && (
              <div className="flex flex-col gap-2.5 border-t border-[var(--learn-track)] bg-[var(--learn-surface)] px-3 py-2.5">
                <p className={e.muted}>문항 {nums(g.numbers)}</p>
                {g.evidence.length > 0 && (
                  <QuestionEvidenceList
                    items={g.evidence}
                    keyPrefix={`ets-${g.leaf}`}
                  />
                )}
                {g.strategies.length > 0 && (
                  <div className="rounded-sm bg-[var(--learn-soft)] p-2.5">
                    <p className="m-0 mb-1.5 text-[11px] font-semibold text-[var(--learn-accent)]">
                      교육과정 맞춤{g.unit && ` · ${g.unit}`}
                    </p>
                    <ul className="m-0 flex flex-col gap-1 pl-4 text-[11px] text-[var(--learn-ink)]">
                      {g.strategies.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ───────────── 단어 · 구문 ───────────── */

function StudyPackSections({
  pack,
  loading,
  error,
  notice,
  onRetry,
  open,
}: {
  pack: EnglishStudyExtracted | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
  onRetry: () => void;
  open: (id: SectionId) => { open: boolean; onToggle: () => void };
}) {
  if (loading && !pack)
    return (
      <WorkProgress
        label="시험지에 적힌 영어 단어와 구문을 찾고 있습니다"
        detail="빈칸 추론 같은 유형 이름이 아니라, 실제로 나온 표현만 모읍니다."
      />
    );
  if (error || !pack)
    return (
      <div className={s.alert} data-tone="warning" role="status">
        <span>{error || NOT_FOUND}</span>
        <button type="button" className={w.outlineButton} onClick={onRetry}>
          다시 정리
        </button>
      </div>
    );

  const split = splitEnglishStudy(pack);
  const traps = splitEnglishTraps(pack);
  const source = pack.source;
  const unit = countUnitLabel(source);
  const trapCount = traps.paraphrased.length + traps.others.length;

  return (
    <>
      <p className="m-0 text-sm leading-relaxed text-[var(--learn-ink)]">
        {source === "questions"
          ? "문항 분석에서 뽑아 둔 문항별 핵심 표현을 모았습니다. 옆의 숫자는 그 표현이 나온 문항 수입니다."
          : "이번 시험지에 실제로 적혀 있던 단어와 구문입니다. 옆의 숫자는 시험지에서 보인 횟수입니다."}{" "}
        빈칸 추론·글의 구조 같은 유형 이름은 넣지 않았습니다.
      </p>
      {loading && <WorkProgress label="시험지 본문에서 다시 뽑는 중입니다" />}
      {(notice || source === "questions") && (
        <div className={s.alert} data-tone="warning" role="status">
          <span>
            {notice ??
              "문항 분석에서 모은 표현입니다. 시험지 본문까지 훑으면 더 많이 나옵니다."}
          </span>
          <button
            type="button"
            className={w.outlineButton}
            onClick={onRetry}
            disabled={loading}
          >
            {notice ? "다시 정리" : "본문에서 다시 뽑기"}
          </button>
        </div>
      )}

      <Section
        title={frequentTitle(source, "단어")}
        hint={
          split.frequentVocab.length
            ? `${split.frequentVocab.length}개`
            : undefined
        }
        {...open("frequentVocab")}
      >
        {split.frequentVocab.length === 0 ? (
          <p className={e.muted}>{frequentEmptyText(source, "단어")}</p>
        ) : (
          <TermChips items={split.frequentVocab} unit={unit} />
        )}
      </Section>

      <Section
        title={frequentTitle(source, "구문")}
        hint={
          split.frequentStructures.length
            ? `${split.frequentStructures.length}개`
            : undefined
        }
        {...open("frequentStructures")}
      >
        {split.frequentStructures.length === 0 ? (
          <p className={e.muted}>{frequentEmptyText(source, "구문")}</p>
        ) : (
          <TermChips items={split.frequentStructures} unit={unit} structure />
        )}
      </Section>

      {/* 예전 제목 "자주 틀리는 단어·구문"은 틀린 라벨이었다 — 학생 답안지를 받지 않아 오답률을 알 수 없다 */}
      <Section
        title={trapTitle(source)}
        hint={trapCount ? `${trapCount}개` : undefined}
        {...open("traps")}
      >
        <p className={e.muted}>{trapHint(source)}</p>
        {trapCount === 0 && <p className={e.muted}>{trapEmptyText(source)}</p>}
        {traps.paraphrased.length > 0 && (
          <>
            <p className="m-0 text-xs font-semibold text-[var(--learn-ink)]">
              시험에서 바꿔 쓴 말
            </p>
            <PartTable
              label="시험에서 바꿔 쓴 말"
              head={[
                { text: "원래 표현", width: 180 },
                { text: "시험 표현", width: 180 },
                { text: "뜻" },
                { text: "문항", width: 120 },
              ]}
              rows={traps.paraphrased.map((t) => ({
                key: `${t.kind}-${t.text}`,
                cells: [
                  t.original,
                  <b key="t">{t.text}</b>,
                  t.meaning ?? "–",
                  t.questions.length ? nums(t.questions) : "–",
                ],
              }))}
            />
          </>
        )}
        {traps.others.length > 0 && (
          <span className={e.chips}>
            {traps.others.map((t) => (
              <span
                key={`${t.kind}-${t.text}`}
                className={e.chip}
                data-kind={t.kind === "structure" ? "structure" : undefined}
              >
                <span>{t.kind === "vocab" ? "단어" : "구문"}</span>
                <b>{t.text}</b>
                {t.meaning && <span>{t.meaning}</span>}
              </span>
            ))}
          </span>
        )}
      </Section>

      <Section
        title="이번 시험 단어장"
        hint={`${pack.vocab.length}개`}
        {...open("vocab")}
      >
        {pack.vocab.length === 0 ? (
          <p className={e.muted}>뽑아 둔 단어가 없습니다.</p>
        ) : (
          <TermTable label="이번 시험 단어장" items={pack.vocab} unit={unit} />
        )}
      </Section>

      <Section
        title="이번 시험 구문"
        hint={`${pack.structures.length}개`}
        {...open("structures")}
      >
        {pack.structures.length === 0 ? (
          <p className={e.muted}>뽑아 둔 구문이 없습니다.</p>
        ) : (
          <TermTable
            label="이번 시험 구문"
            items={pack.structures}
            unit={unit}
          />
        )}
      </Section>

      <div className="flex justify-end">
        <button
          type="button"
          className={w.outlineButton}
          onClick={onRetry}
          disabled={loading}
        >
          다시 정리
        </button>
      </div>
    </>
  );
}

type AnyTerm = EnglishStudyTerm | EnglishStudyStructure;
const textOf = (t: AnyTerm) => ("word" in t ? t.word : t.pattern);

function TermChips({
  items,
  unit,
  structure = false,
}: {
  items: AnyTerm[];
  unit: string;
  structure?: boolean;
}) {
  return (
    <span className={e.chips}>
      {items.map((t) => (
        <span
          key={textOf(t)}
          className={e.chip}
          data-kind={structure ? "structure" : undefined}
        >
          <b>{textOf(t)}</b>
          {t.meaning && <span>{t.meaning}</span>}
          {t.count >= 2 && (
            <span>
              {t.count}
              {unit}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

function TermTable({
  label,
  items,
  unit,
}: {
  label: string;
  items: AnyTerm[];
  unit: string;
}) {
  return (
    <PartTable
      label={label}
      head={[
        { text: label.endsWith("구문") ? "구문" : "단어", width: 200 },
        { text: "뜻" },
        { text: "문항", width: 140 },
        { text: unit === "회" ? "횟수" : "문항 수", center: true, width: 72 },
      ]}
      rows={items.map((t) => ({
        key: textOf(t),
        cells: [
          <b key="t">{textOf(t)}</b>,
          t.meaning ?? "–",
          t.questions.length ? nums(t.questions) : "–",
          t.count >= 2 ? `${t.count}${unit}` : "–",
        ],
      }))}
    />
  );
}
