"use client";

import { useState, type ComponentProps } from "react";
import w from "@/components/unified/Workroom.module.css";
import {
  BasicAnalysis,
  type BasicSlots,
  type QuestionColumn,
} from "@/components/exam-analysis/BasicAnalysis";
import {
  isConfirmedSource,
  readEnglishQuestionAnalysis,
  SOURCE_LABELS,
  SUBTYPE_LABELS,
  THINKING_LABELS,
  VERIFICATION_LABELS,
  type EnglishQuestionAnalysis,
} from "@/lib/exam-analysis/english/question-evidence";
import { formatPoints } from "@/lib/exam-analysis/shared/points";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { EnglishEvidenceEditor } from "./EnglishEvidenceEditor";
import {
  EnglishCompositionSections,
  EnglishEssayList,
  KeyTermChips,
} from "./EnglishSections";
import { hasConfirmedSource } from "./englishBreakdown";
import e from "./EnglishEvidence.module.css";

/**
 * 영어 «기본 분석» — 수학 화면(`BasicAnalysis`)에 영어 절과 문항 근거를 얹는다.
 * 원장님 2026-12-08(영어 경명여고 시험지를 보고): «출처 · 세부 유형 · 채점 조건(문항 근거 분석표)을 문항별 분석과 병합» ·
 * «문항 배점을 1행으로 · "분석 근거·조건 보기"는 제거» · «외부 지문 · AI 추정 … 없어도 될 듯».
 * 그래서 따로 서던 근거 분석표(mathlab `EnglishEvidencePanel`)를 걷고, 공용 «문항별 분석» 표의 덧붙임 자리(`questionTable`)로 넘긴다:
 *   - 번호 칸은 «3번 · 3.5점» 한 줄(배점 칸이 번호 칸으로 들어간다)
 *   - «단원» 다음 칸 «세부 유형»(아래 작은 글씨로 요구 사고) · «출처»(시험지 명시 · 교사 확인이 한 문항이라도 있을 때만 — AI 추정은 «—»)
 *   - 행 아래 한 줄: 서술형 조건 · 채점 기준(시험지에 인쇄된 것만 — `scoring_source`) · 다음 연습 · 핵심 단어 · 구문 칩 · [확인·수정]
 *   - [확인·수정]은 그 행 아래 줄에서 편집기를 연다 · «분석표 복사»는 «문항별 분석» 머리
 * 출처 확인 근거 · 원문 관계 · 성취기준 · 실제 응답 같은 나머지 칸은 편집기에서만 본다.
 */
export function EnglishBasicAnalysis({
  raw,
  declaredPoints,
  onSaveEvidence,
  ...table
}: Omit<ComponentProps<typeof BasicAnalysis>, "slots"> & {
  /** 저장된 영어 문항(정규화) — 영어 근거 · 절의 원천 */
  raw: readonly AnalyzedQuestion[];
  /** 시험지에서 읽은 만점 — 출처 · 세부 유형 배점 비율의 분모 */
  declaredPoints: number | null;
  /** 근거 저장 — 서버가 돌려준 문항으로 화면을 바꾼다. 거절이면 문장을 던진다 */
  onSaveEvidence?: (
    no: string,
    value: EnglishQuestionAnalysis,
  ) => Promise<void>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const byNo = new Map(
    raw.map((q) => [
      String(q.question_number),
      { q, a: readEnglishQuestionAnalysis(q.english_analysis) },
    ]),
  );
  const withSource = hasConfirmedSource(raw);

  const columns: QuestionColumn[] = [
    {
      key: "subtype",
      head: "세부 유형",
      width: 136,
      cell: (no) => {
        const a = byNo.get(no)?.a;
        if (!a) return "–";
        return (
          <>
            {a.subtype ? SUBTYPE_LABELS[a.subtype] : "미분류"}
            {a.thinking && (
              <span className={e.subLine}>{THINKING_LABELS[a.thinking]}</span>
            )}
          </>
        );
      },
    },
    ...(withSource
      ? [
          {
            key: "source",
            head: "출처",
            width: 168,
            cell: (no: string) => {
              const a = byNo.get(no)?.a;
              return (a && confirmedSourceText(a)) ?? "—";
            },
          },
        ]
      : []),
  ];

  async function copyTable() {
    const clean = (value: string) => value.replace(/[\t\r\n]+/g, " ");
    const rows = raw.map((q) => {
      const a = readEnglishQuestionAnalysis(q.english_analysis);
      return [
        String(q.question_number),
        q.points == null ? "미확인" : formatPoints(q.points),
        confirmedSourceText(a) ?? "미확인",
        a.subtype ? SUBTYPE_LABELS[a.subtype] : "미분류",
        a.skills.join(" · "),
        a.thinking ? THINKING_LABELS[a.thinking] : "미확인",
        conditionsOf(a).join(" · "),
        printedCriteriaOf(a).join(" · ") || "미확인",
        a.scoring_source || "미확인",
        q.difficulty
          ? `${q.difficulty}단계 (${q.difficulty_reviewed || q.ai_difficulty != null ? "교사 판단" : "AI 추정"})`
          : "미확인",
        a.observation
          ? `${a.observation.group}: ${a.observation.incorrect}/${a.observation.respondents}명 오답 (${a.observation.source})`
          : "미확인",
        a.next_practice || "미기록",
      ]
        .map(clean)
        .join("\t");
    });
    try {
      await navigator.clipboard.writeText(
        [
          "번호\t배점\t출처·확인 상태\t세부 유형\t핵심 기술\t요구 사고\t서술형 조건\t채점 기준\t채점 출처\t난이도\t실제 응답\t다음 연습",
          ...rows,
        ].join("\n"),
      );
      setCopyNote("문항 분석표를 복사했습니다");
    } catch {
      setCopyNote("분석표 복사에 실패했습니다");
    }
  }

  const rowDetail = (no: string) => {
    const hit = byNo.get(no);
    if (!hit) return null;
    const { q, a } = hit;
    if (editing === no && onSaveEvidence)
      return (
        <EnglishEvidenceEditor
          key={no}
          question={q}
          onCancel={() => setEditing(null)}
          onSave={async (value) => {
            await onSaveEvidence(no, value);
            setEditing(null);
          }}
        />
      );
    const items: [string, string][] = [];
    const conditions = conditionsOf(a);
    if (conditions.length) items.push(["서술형 조건", conditions.join(" · ")]);
    const criteria = printedCriteriaOf(a);
    if (criteria.length) items.push(["채점 기준", criteria.join(" · ")]);
    if (a.next_practice) items.push(["다음 연습", a.next_practice]);
    const chips = <KeyTermChips q={q} />;
    const hasChips =
      (Array.isArray(q.key_vocab) && q.key_vocab.some((v) => v?.word)) ||
      (Array.isArray(q.key_structures) &&
        q.key_structures.some((s) => s?.pattern));
    if (!items.length && !hasChips && !onSaveEvidence) return null;
    return (
      <div className={e.rowLine} role="group" aria-label={`${no}번 근거`}>
        {items.map(([label, value]) => (
          <span key={label} className={e.rowItem}>
            <b>{label}</b>
            {value}
          </span>
        ))}
        {hasChips && chips}
        {onSaveEvidence && (
          <button
            type="button"
            className={e.smallButton}
            data-end=""
            aria-label={`${no}번 확인·수정`}
            disabled={editing !== null}
            onClick={() => setEditing(no)}
          >
            확인·수정
          </button>
        )}
      </div>
    );
  };

  const slots: BasicSlots = {
    afterTopics: (
      <EnglishCompositionSections qs={raw} declaredPoints={declaredPoints} />
    ),
    essay: <EnglishEssayList qs={raw} />,
    questionTable: {
      pointsInNo: true,
      columns,
      rowDetail,
      headActions: (
        <>
          {copyNote && (
            <span className={e.muted} role="status">
              {copyNote}
            </span>
          )}
          <button
            type="button"
            className={w.outlineButton}
            onClick={() => void copyTable()}
          >
            분석표 복사
          </button>
        </>
      ),
    },
  };
  return <BasicAnalysis {...table} slots={slots} />;
}

/** 확인된 출처(시험지 명시 · 교사 확인)의 글 — AI 추정 · 미확인은 null(원장님 2026-12-08) */
function confirmedSourceText(a: EnglishQuestionAnalysis): string | null {
  if (!isConfirmedSource(a.source)) return null;
  return [
    SOURCE_LABELS[a.source.kind],
    a.source.title,
    a.source.location,
    VERIFICATION_LABELS[a.source.verification],
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 서술형 조건 — 문항 조건 + 소문항 조건(«(가) …») */
function conditionsOf(a: EnglishQuestionAnalysis): string[] {
  return [
    ...a.writing_conditions,
    ...a.subquestions.flatMap((p) =>
      p.conditions.map((c) => `(${p.label}) ${c}`),
    ),
  ];
}

/** 채점 기준 — 시험지에 인쇄된 것만(`scoring_source` 가 있을 때). AI 가 지어낸 기준은 싣지 않는다 */
function printedCriteriaOf(a: EnglishQuestionAnalysis): string[] {
  if (!a.scoring_source) return [];
  return [
    ...(a.scoring_criteria ? [a.scoring_criteria] : []),
    ...a.subquestions.flatMap((p) =>
      p.scoring_criteria ? [`(${p.label}) ${p.scoring_criteria}`] : [],
    ),
  ];
}
