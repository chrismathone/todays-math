"use client";

import { useState } from "react";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { studentExamReportPages } from "@/components/exam-report/ExamReportPaper";
import { EXAM_REPORT_PAPER_CSS } from "@/components/exam-report/paperStyles";
import {
  V2_FIXTURE_INPUT,
  v2FixtureReport,
} from "@/lib/examReport/v2/fixtures";
import s from "./ExamReportV2Dev.module.css";

const SCENARIOS = {
  normal: "예시 그대로",
  noTrend: "지난 기록 1회 — 추세 쪽 없음",
  small: "반 채점 4명 — 띠 · 반 정답률 숨김",
} as const;
type Scenario = keyof typeof SCENARIOS;

function reportOf(scenario: Scenario) {
  const input = structuredClone(V2_FIXTURE_INPUT);
  if (scenario === "noTrend") input.past = input.past.slice(-1);
  if (scenario === "small") {
    input.classScores100 = [60, 72, 76, 80];
    input.current.items = input.current.items.map((q) => ({
      ...q,
      classAnswered: 4,
      classCorrect: Math.min(4, Math.round(q.classCorrect / 3.5)),
    }));
  }
  return v2FixtureReport(input);
}

/** 성적표 v2(Hi-fi H1-a) 개발 미리보기 — 지어낸 예시만. 실제 학생 기록이 아니다. */
export function ExamReportV2Dev() {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const [replay, setReplay] = useState(false);
  const [average, setAverage] = useState(false);
  const pages = studentExamReportPages(reportOf(scenario), {
    format: "V2",
    replay,
    average: average ? { averageScore: 17.1, gradedCount: 14 } : null,
  });
  return (
    <main className={s.shell}>
      <style>{EXAM_REPORT_PAPER_CSS}</style>
      <h1>월말평가 성적표 v2 — 요약 한 장 + 뒷장</h1>
      <p className={s.meta}>
        Hi-fi H1-a(2026-12-09 확정). 지어낸 예시(초4-2 꺾은선그래프 25문항 · 반
        14명)입니다.
      </p>
      <fieldset className={s.choices}>
        <legend>상황</legend>
        {(Object.keys(SCENARIOS) as Scenario[]).map((key) => (
          <label key={key}>
            <input
              type="radio"
              name="v2-scenario"
              checked={scenario === key}
              onChange={() => setScenario(key)}
            />
            {SCENARIOS[key]}
          </label>
        ))}
        <label>
          <input
            type="checkbox"
            checked={replay}
            onChange={(e) => setReplay(e.target.checked)}
          />
          틀린 문항 다시 보기
        </label>
        <label>
          <input
            type="checkbox"
            checked={average}
            onChange={(e) => setAverage(e.target.checked)}
          />
          반 평균 칸
        </label>
      </fieldset>
      <PaperStrip
        label="성적표 v2 예시"
        hint={`${pages.length}쪽 · 쪽을 누르면 크게 봅니다.`}
        pages={pages.map((node, i) => ({
          key: `${scenario}-${replay}-${average}-${i}`,
          node,
          caption: `${i + 1} / ${pages.length}쪽`,
          enlargeLabel: `성적표 v2 ${i + 1}쪽 확대`,
        }))}
      />
    </main>
  );
}
