"use client";

import { reportV2Pages } from "@/components/exam-report/ExamReportV2Paper";
import { EXAM_REPORT_PAPER_CSS } from "@/components/exam-report/paperStyles";
import { unitsReport } from "./fixture";

export interface UnitsPlanParams {
  plan: "now" | "ga" | "na" | "da";
  units: number;
  nameLength: number;
  items: number;
  retest: boolean;
}

/*
 * 시안 CSS — 운영 지면(`v2Css.ts`)은 그대로 두고 그 위에 안마다 덮는다. 색 · 글꼴 · 글자 크기는 H1-a 그대로.
 * 1쪽의 두 막대 묶음(`.v2-two` 의 왼쪽 난이도 · 오른쪽 소단원)만 바꾼다.
 */
const W = (plan: string) =>
  `[data-units-plan="${plan}"] [data-exam-report-page="V2"]`;
const U = `.v2-two > .v2-bars:last-child`;
/* 단계 촘촘 — 세 안이 같이 쓴다. 글자 크기는 그대로, 줄 사이 · 줄 높이만 정해진 두 단계로 좁힌다(7개 · 11개부터). */
const dense = (plan: string) => `
[data-units-plan="${plan}"][data-dense="1"] [data-exam-report-page="V2"] ${U} .v2-r { margin: .6mm 0; }
[data-units-plan="${plan}"][data-dense="1"] [data-exam-report-page="V2"] ${U} .v2-r > span { line-height: 1.25; }
[data-units-plan="${plan}"][data-dense="2"] [data-exam-report-page="V2"] ${U} .v2-r { margin: .2mm 0; }
[data-units-plan="${plan}"][data-dense="2"] [data-exam-report-page="V2"] ${U} .v2-r > span { line-height: 1.18; }
[data-units-plan="${plan}"][data-dense="2"] [data-exam-report-page="V2"] ${U} .v2-t { height: 2.6mm; }
`;
const PLAN_CSS = `
/* (가) 오른쪽 긴 열 — 왼쪽 좁은 열에 난이도 막대와 «반 안에서» 띠를 쌓고, 소단원 막대는 오른쪽 넓은 열을 두 칸 높이로 쓴다. */
${W("ga")} .v2-sheet { display: grid; grid-template-columns: 58mm 1fr; column-gap: 6mm; row-gap: 4.2mm; align-content: start;
  grid-template-areas: "head head" "sum sum" "nums nums" "lv lv" "diff unit" "band unit" "next next" "note note"; }
${W("ga")} .v2-sheet > :not(.v2-foot) { grid-column: 1 / -1; }
${W("ga")} .v2-sheet > [data-v2-block="band"] .v2-sh { flex-wrap: wrap; column-gap: 2.4mm; row-gap: 0; }
${W("ga")} .v2-sheet > .v2-two { display: contents; }
${W("ga")} .v2-two > .v2-bars:first-child { grid-area: diff; }
${W("ga")} ${U} { grid-area: unit; }
${W("ga")} .v2-sheet > [data-v2-block="next"] { grid-area: next; }
${W("ga")} .v2-sheet > [data-v2-block="band"] { grid-area: band; }
${W("ga")} .v2-sheet > [data-v2-block="band"] .v2-band { margin: 1mm 2mm 0; }
${W("ga")} .v2-sheet > :is([data-v2-block="note"], [data-v2-block="note-space"]) { grid-area: note; }
${W("ga")} ${U} .v2-r { grid-template-columns: 1fr 20mm 12mm; }
${dense("ga")}

/* (나) 지금 짜임 그대로(반 폭 두 칸) — 소단원 칸 안의 이름 몫만 넓히고(막대 20mm) 단계 촘촘. */
${W("na")} ${U} .v2-r { grid-template-columns: 1fr 20mm 12mm; }
${dense("na")}

/* (다) 난이도 셋은 한 줄에 나란히 · 소단원은 전체 폭 2열(위에서 아래로 읽고 오른쪽 열로) · 단계 촘촘. */
${W("da")} .v2-two { grid-template-columns: 1fr; gap: 3mm; }
${W("da")} .v2-two > .v2-bars:first-child { display: grid; grid-template-columns: repeat(3, 1fr); column-gap: 8mm; }
${W("da")} .v2-two > .v2-bars:first-child > :is(.v2-sh, .v2-lg) { grid-column: 1 / -1; }
${W("da")} .v2-two > .v2-bars:first-child .v2-r { grid-template-columns: 9mm 1fr 13mm; margin: 0; }
${W("da")} ${U} { columns: 2; column-gap: 8mm; }
${W("da")} ${U} > :is(.v2-sh, .v2-lg) { column-span: all; }
${W("da")} ${U} .v2-r { break-inside: avoid; grid-template-columns: 1fr 20mm 12mm; }
${dense("da")}
`;

/** 성적표 v2 1쪽 — 소단원 수 · 이름 길이를 주소로 바꿔 그린다(지어낸 예시). */
export function UnitsPlanDev({ plan, units, nameLength, items, retest }: UnitsPlanParams) {
  const report = unitsReport(units, nameLength, items, retest);
  const [first] = reportV2Pages(report, { average: true });
  const dense = units >= 11 ? 2 : units >= 7 ? 1 : 0;
  return (
    <main style={{ padding: 24, background: "#e9e9ec", minHeight: "100vh" }}>
      <style>{EXAM_REPORT_PAPER_CSS}</style>
      <style>{PLAN_CSS}</style>
      <p style={{ margin: "0 0 12px", fontSize: 14 }}>
        성적표 v2 1쪽 시안 · 안 {plan} · 소단원 {units}개 · 이름 {nameLength}자 ·{" "}
        {Math.max(items, units)}문항 · 한마디 4줄 · 반 평균 켬
      </p>
      <div
        data-units-plan={plan}
        data-dense={dense}
        data-units-shot
        style={{ width: "210mm" }}
      >
        {first}
      </div>
    </main>
  );
}
