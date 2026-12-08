"use client";

import { useState } from "react";
import w from "@/components/unified/Workroom.module.css";
import { Card } from "@/components/exam-analysis/BasicAnalysis";
import {
  buildEnglishEvidenceBreakdown,
  difficultyBasis,
  readEnglishQuestionAnalysis,
  SOURCE_LABELS,
  SUBTYPE_LABELS,
  THINKING_LABELS,
  TRANSFORMATION_LABELS,
  VERIFICATION_LABELS,
  type EnglishQuestionAnalysis,
} from "@/lib/exam-analysis/english/question-evidence";
import { formatPoints } from "@/lib/exam-analysis/shared/points";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { EnglishEvidenceEditor } from "./EnglishEvidenceEditor";
import e from "./EnglishEvidence.module.css";

/**
 * 영어 문항 근거 분석표 — mathlab `components/exam-analysis/english/EnglishEvidencePanel.tsx`(H1: 차례 · 문구는 mathlab,
 * 틀은 오늘의수학 절 · 표 · 단추). 계획 §6.4 의 4단계 앞당김.
 * mathlab 과 다른 것: 출처별 · 세부 유형별 집계 표 둘은 위 «출처별 · 세부 유형별 출제 현황» 절이 같은 값을 보이므로 여기서 다시 그리지 않는다 ·
 * 알림 띠(toast) 대신 이 절 안의 한 줄 · 수식 그리기(renderInlineMath)는 영어 글이라 쓰지 않는다.
 */
export function EnglishEvidencePanel({
  questions,
  declaredPoints,
  onSave,
}: {
  questions: readonly AnalyzedQuestion[];
  declaredPoints: number | null;
  /** 저장 — 서버가 돌려준 문항으로 화면을 바꾼다. 거절이면 문장을 던진다 */
  onSave?: (no: string, value: EnglishQuestionAnalysis) => Promise<void>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const source = buildEnglishEvidenceBreakdown(
    [...questions],
    "source",
    declaredPoints,
  );
  const selected = questions.find((q) => String(q.question_number) === editing);

  async function copyTable() {
    const clean = (value: string) => value.replace(/[\t\r\n]+/g, " ");
    const rows = questions.map((q) => {
      const a = readEnglishQuestionAnalysis(q.english_analysis);
      return [
        String(q.question_number),
        q.points == null ? "미확인" : formatPoints(q.points),
        sourceText(a),
        a.subtype ? SUBTYPE_LABELS[a.subtype] : "미분류",
        a.skills.join(" · "),
        a.thinking ? THINKING_LABELS[a.thinking] : "미확인",
        a.writing_conditions.join(" · "),
        a.scoring_criteria || "미확인",
        a.scoring_source || "미확인",
        q.difficulty ? `${difficultyBasis(q)} ${q.difficulty}단계` : "미확인",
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
          "번호\t배점\t출처·확인 상태\t세부 유형\t핵심 기술\t요구 사고\t서술형 조건\t채점 기준\t채점 출처\t추정 난이도\t실제 응답\t다음 연습",
          ...rows,
        ].join("\n"),
      );
      setCopyNote("문항 분석표를 복사했습니다");
    } catch {
      setCopyNote("분석표 복사에 실패했습니다");
    }
  }

  return (
    <Card title="출처·세부 유형·채점 조건">
      <div className={e.panelHead}>
        <p className={e.muted}>
          시험지의 사실과 교사 판단을 구분해 기록합니다. 원문·채점표가 없으면
          미확인으로 남깁니다.
        </p>
        <button
          type="button"
          className={w.outlineButton}
          onClick={() => void copyTable()}
        >
          분석표 복사
        </button>
      </div>
      {copyNote && (
        <p className={e.muted} role="status">
          {copyNote}
        </p>
      )}
      <p className={e.muted}>
        문항 수 기준: 전체 {source.totalQuestions}문항 · 배점 기준:{" "}
        {source.denominator == null
          ? "총점 미확인"
          : `${formatPoints(source.denominator)}점 (${declaredPoints != null ? "시험지 만점" : "확인된 문항 배점 합계"})`}{" "}
        · 확인된 배점 합계 {formatPoints(source.knownPoints)}점
        {source.unknownPoints > 0 &&
          ` · 배점 미확인 ${source.unknownPoints}문항`}
        . 주 출처·세부 유형은 문항당 하나씩 집계하며 소문항 배점은 중복 합산하지
        않습니다.
      </p>
      {selected && onSave && (
        <EnglishEvidenceEditor
          key={String(selected.question_number)}
          question={selected}
          onCancel={() => setEditing(null)}
          onSave={async (value) => {
            await onSave(String(selected.question_number), value);
            setEditing(null);
          }}
        />
      )}
      <div className={e.tableScroll}>
        <table className={e.table} aria-label="영어 문항 근거 분석">
          <thead>
            <tr>
              <th>문항·배점</th>
              <th>주 출처</th>
              <th>세부 유형</th>
              <th>근거·채점 조건·다음 연습</th>
              <th>기록</th>
            </tr>
          </thead>
          <tbody>
            {questions.map((q) => {
              const a = readEnglishQuestionAnalysis(q.english_analysis);
              const no = String(q.question_number);
              return (
                <tr key={no}>
                  <td className={e.nowrap}>
                    {no}번
                    <br />
                    <span className={e.muted}>
                      {q.points == null
                        ? "배점 미확인"
                        : `${formatPoints(q.points)}점`}
                    </span>
                  </td>
                  <td>{sourceText(a)}</td>
                  <td>
                    {a.subtype ? SUBTYPE_LABELS[a.subtype] : "미분류"}
                    <br />
                    <span className={e.muted}>
                      {a.thinking
                        ? THINKING_LABELS[a.thinking]
                        : "요구 사고 미확인"}
                    </span>
                  </td>
                  <td>
                    <p className={e.cellText}>
                      {a.next_practice || "학습 과제 미기록"}
                    </p>
                    <details className={e.details}>
                      <summary>분석 근거·조건 보기</summary>
                      <EvidenceDetails analysis={a} question={q} />
                    </details>
                  </td>
                  <td className={e.nowrap}>
                    {onSave && (
                      <button
                        type="button"
                        className={e.smallButton}
                        aria-label={`${no}번 확인·수정`}
                        disabled={editing !== null}
                        onClick={() => setEditing(no)}
                      >
                        확인·수정
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function sourceText(a: EnglishQuestionAnalysis): string {
  return [
    SOURCE_LABELS[a.source.kind],
    a.source.title,
    a.source.location,
    VERIFICATION_LABELS[a.source.verification],
  ]
    .filter(Boolean)
    .join(" · ");
}

function EvidenceDetails({
  analysis: a,
  question: q,
}: {
  analysis: EnglishQuestionAnalysis;
  question: AnalyzedQuestion;
}) {
  const fields: [string, string | null][] = [
    ["출처 근거", a.source.evidence],
    ["원문 관계", TRANSFORMATION_LABELS[a.transformation]],
    ["원문 대조 근거", a.transformation_evidence],
    ["동일 지문", a.passage_id],
    ["핵심 기술", a.skills.join(" · ")],
    ["오답 유도 지점", a.distractors],
    ["서술형 조건", a.writing_conditions.join(" · ")],
    ["정답 인정 범위", a.accepted_answers],
    ["채점 기준", a.scoring_criteria],
    ["채점 기준 출처", a.scoring_source],
    ["성취기준", a.achievement_standards.join(" · ")],
    ["성취기준 출처", a.standards_source],
    [
      "난이도 근거",
      `${difficultyBasis(q)}${q.difficulty ? ` ${q.difficulty}단계` : ""}${q.difficulty_reason ? ` · ${q.difficulty_reason}` : ""}`,
    ],
  ];
  return (
    <div className={e.detailBody}>
      <dl className={e.dl}>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "미확인"}</dd>
          </div>
        ))}
      </dl>
      {a.subquestions.map((p) => (
        <p key={p.label}>
          {p.label}:{" "}
          {p.points == null ? "배점 미확인" : `${formatPoints(p.points)}점`} ·{" "}
          {p.conditions.join(" · ") || "조건 미확인"}
          {p.scoring_criteria && <> · {p.scoring_criteria}</>}
        </p>
      ))}
      {a.observation ? (
        <p className={e.observation}>
          실제 응답: {a.observation.group} · {a.observation.respondents}명 중{" "}
          {a.observation.incorrect}명 오답 (
          {(
            (a.observation.incorrect / a.observation.respondents) *
            100
          ).toFixed(1)}
          %)
          <br />
          출처: {a.observation.source}
          {a.observation.observed_at && ` · ${a.observation.observed_at}`}
        </p>
      ) : (
        <p>실제 응답 통계: 미확인. 추정 난이도는 실제 오답률과 다릅니다.</p>
      )}
    </div>
  );
}
