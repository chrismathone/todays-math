"use client";

import { useState } from "react";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { studentExamReportPages } from "@/components/exam-report/ExamReportPaper";
import { EXAM_REPORT_PAPER_CSS } from "@/components/exam-report/paperStyles";
import {
  V2_FIXTURE_INPUT,
  V2_FULL_NOTE,
  v2FixtureReport,
  v2ManyUnitsInput,
} from "@/lib/examReport/v2/fixtures";
import {
  V2_NOTE_MAX_LINES,
  v2NoteLines,
  v2NoteProblem,
} from "@/lib/examReport/v2Note";
import s from "./ExamReportV2Dev.module.css";

/** 한마디 고정 칸(4줄)을 보는 예시 — 예시 그대로 · 칸을 꼭 채운 4줄(보통 문장) · 없음. */
const FULL_NOTE = V2_FULL_NOTE;
const NOTES = {
  sample: "예시 그대로",
  full: "4줄 꽉 참",
  none: "없음",
} as const;
type NoteKey = keyof typeof NOTES;

const SCENARIOS = {
  normal: "예시 그대로",
  noTrend: "지난 기록 1회 — 추세 쪽 없음",
  small: "반 채점 4명 — 띠 · 반 정답률 숨김",
  units13: "소단원 13개 · 이름 41자",
  units19: "소단원 19개 · 이름 41자",
  units32: "소단원 32개 · 이름 41자 — 묶음",
  units32short: "소단원 32개 · 이름 22자 — 묶음",
  units32noorder: "소단원 32개 · 차례 모름(문항 번호 순) — 묶음",
  units10wrap: "소단원 10개 · 두 줄 이름 9개 + 한 줄 1개",
  units6tall: "소단원 6개 · 세 줄 이름",
} as const;
type Scenario = keyof typeof SCENARIOS;

const MANY_UNITS: Partial<
  Record<Scenario, () => ReturnType<typeof v2ManyUnitsInput>>
> = {
  units13: () => v2ManyUnitsInput(13, 41),
  units19: () => v2ManyUnitsInput(19, 41),
  units32: () => v2ManyUnitsInput(32, 41),
  units32short: () => v2ManyUnitsInput(32, 22),
  units32noorder: () => v2ManyUnitsInput(32, 41, { withOrder: false }),
  // 꺾이는 이름 — 지금 단원표에는 없지만(최장 41자) 판정이 이름 길이에 기대지 않는지 본다.
  units10wrap: () => v2ManyUnitsInput(10, (u) => (u < 9 ? 70 : 30)),
  units6tall: () => v2ManyUnitsInput(6, 110),
};

function reportOf(scenario: Scenario, note: string | undefined) {
  const input = MANY_UNITS[scenario]?.() ?? structuredClone(V2_FIXTURE_INPUT);
  if (scenario === "noTrend") input.past = input.past.slice(-1);
  if (scenario === "small") {
    input.classScores100 = [60, 72, 76, 80];
    input.current.items = input.current.items.map((q) => ({
      ...q,
      classAnswered: 4,
      classCorrect: Math.min(4, Math.round(q.classCorrect / 3.5)),
    }));
  }
  return v2FixtureReport(
    input,
    note === undefined ? {} : { teacherNote: note },
  );
}
const noteText = (key: NoteKey) =>
  key === "sample" ? undefined : key === "full" ? FULL_NOTE : "";

/** 성적표 v2(Hi-fi H1-a) 개발 미리보기 — 지어낸 예시만. 실제 학생 기록이 아니다. */
export function ExamReportV2Dev() {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const [replay, setReplay] = useState(false);
  const [average, setAverage] = useState(false);
  const [noteKey, setNoteKey] = useState<NoteKey>("sample");
  const [typed, setTyped] = useState<string | null>(null);
  const note = typed ?? noteText(noteKey);
  const lines = v2NoteLines(note ?? "");
  const problem = v2NoteProblem(note ?? "");
  const over = Boolean(problem);
  const pages = studentExamReportPages(reportOf(scenario, note), {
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
      <fieldset className={s.choices}>
        <legend>원장님 한마디</legend>
        {(Object.keys(NOTES) as NoteKey[]).map((key) => (
          <label key={key}>
            <input
              type="radio"
              name="v2-note"
              checked={typed === null && noteKey === key}
              onChange={() => {
                setNoteKey(key);
                setTyped(null);
              }}
            />
            {NOTES[key]}
          </label>
        ))}
      </fieldset>
      <div className={s.noteEditor}>
        <label htmlFor="v2-dev-note">한마디 입력</label>
        <textarea
          id="v2-dev-note"
          rows={5}
          value={note ?? ""}
          aria-invalid={over || undefined}
          onChange={(e) => setTyped(e.target.value)}
        />
        <p
          className={s.meta}
          aria-live="polite"
          data-limit={lines >= V2_NOTE_MAX_LINES}
        >
          {V2_NOTE_MAX_LINES}줄 중 {lines}줄
        </p>
        {over && (
          <p role="alert" className={s.alert}>
            {problem}
          </p>
        )}
      </div>
      <PaperStrip
        label="성적표 v2 예시"
        hint={`${pages.length}쪽 · 쪽을 누르면 크게 봅니다.`}
        pages={pages.map((node, i) => ({
          key: `${scenario}-${replay}-${average}-${noteKey}-${i}`,
          node,
          caption: `${i + 1} / ${pages.length}쪽`,
          enlargeLabel: `성적표 v2 ${i + 1}쪽 확대`,
        }))}
      />
    </main>
  );
}
