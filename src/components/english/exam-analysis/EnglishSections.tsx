"use client";

import {
  BarSection,
  Card,
  PartTable,
} from "@/components/exam-analysis/BasicAnalysis";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import {
  essayRows,
  hardQuestions,
  hasConfirmedSource,
  sourceRows,
  subtypeRows,
} from "./englishBreakdown";
import e from "./EnglishEvidence.module.css";

/**
 * 영어 기본 분석에 더하는 절(계획 §6.4) — «단원별 출제현황» 다음에 ② 출처별 ③ 세부 유형별 출제 현황 ④ 어려운 문항.
 * 모양은 수학 화면의 막대 절 · 표 그대로(새 그림 꼴 없음).
 */
export function EnglishCompositionSections({
  qs,
  declaredPoints,
}: {
  qs: readonly AnalyzedQuestion[];
  declaredPoints: number | null;
}) {
  const hard = hardQuestions(qs);
  return (
    <>
      {/* 확인된 출처가 있을 때만 — AI 추정만으로는 그리지 않는다(원장님 2026-12-08) */}
      {hasConfirmedSource(qs) && (
        <BarSection
          title="출처별 출제 현황"
          sub="시험지 명시 · 교사 확인"
          rows={sourceRows(qs, declaredPoints)}
        />
      )}
      {/* 세부 유형 · 어려운 문항은 두 단으로 — 한 단이면 오른쪽이 비었다(원장님 2026-12-08) */}
      <div className={e.pair}>
        <BarSection
          title="세부 유형별 출제 현황"
          sub={`${qs.length}문항`}
          rows={subtypeRows(qs, declaredPoints)}
        />
        <Card title="어려운 문항" sub="난이도 4 · 5단계">
          {hard.length === 0 ? (
            <p className={e.muted}>난이도 4 · 5단계 문항이 없습니다.</p>
          ) : (
            <PartTable
              label="어려운 문항"
              head={[
                { text: "번호", width: 84 },
                { text: "난이도", center: true, width: 64 },
                { text: "세부 유형", width: 104 },
                { text: "까닭" },
              ]}
              rows={hard.map((h) => ({
                key: h.no,
                cells: [
                  <span key="n" className={e.nowrap}>{`${h.no}번`}</span>,
                  `${h.level}단계`,
                  h.subtype,
                  h.reason,
                ],
              }))}
            />
          )}
        </Card>
      </div>
    </>
  );
}

/** «서술형 문항 집중 분석» 안의 목록 — 세부 유형 · 조건 · 배점 */
export function EnglishEssayList({ qs }: { qs: readonly AnalyzedQuestion[] }) {
  const rows = essayRows(qs);
  if (rows.length === 0) return null;
  return (
    <div className={e.essayList}>
      <h4>서술형 조건</h4>
      <PartTable
        label="서술형 조건"
        head={[
          { text: "번호", width: 88 },
          { text: "세부 유형", width: 140 },
          { text: "조건" },
          { text: "배점", center: true, width: 88 },
        ]}
        rows={rows.map((r) => ({
          key: r.no,
          cells: [r.no, r.subtype, r.conditions, r.points],
        }))}
      />
    </div>
  );
}

/**
 * 문항별 핵심 단어 · 구문 칩 — mathlab `AnalysisCommentTab` 의 `KeyTermChips`. 값이 없으면(옛 분석 · 빈 배열) 그리지 않는다
 * — 빈 이름만 남으면 «분석이 빠졌다»는 인상을 준다(원본 주석).
 */
export function KeyTermChips({ q }: { q: AnalyzedQuestion | undefined }) {
  const words = Array.isArray(q?.key_vocab)
    ? q.key_vocab.filter((v) => v?.word)
    : [];
  const patterns = Array.isArray(q?.key_structures)
    ? q.key_structures.filter((s) => s?.pattern)
    : [];
  if (!words.length && !patterns.length) return null;
  return (
    <span
      className={e.chips}
      aria-label={`${q!.question_number}번 핵심 단어 · 구문`}
    >
      {words.map((v, i) => (
        <span key={`kv-${i}`} className={e.chip}>
          <b>{v.word}</b>
          {v.meaning && <span>{v.meaning}</span>}
        </span>
      ))}
      {patterns.map((s, i) => (
        <span key={`ks-${i}`} className={e.chip} data-kind="structure">
          <b>{s.pattern}</b>
          {s.meaning && <span>{s.meaning}</span>}
        </span>
      ))}
    </span>
  );
}
