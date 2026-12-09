import type { StudentExamReport } from "@/contracts/examReport.contract";
import {
  V2_FIXTURE_INPUT,
  V2_FULL_NOTE,
  v2FixtureReport,
} from "@/lib/examReport/v2/fixtures";
import type { AnalysisInput } from "@/lib/examReport/v2/analysis";

/**
 * 소단원 n 개 · 이름 길이 len 자의 지어낸 성적표(실제 학생 기록이 아니다).
 * 이름은 공유 DB 단원표에서 가장 긴 소단원 이름 꼴(«1-1-2 받아올림이 두 번, 세 번 있는 (세 자리 수)+(세 자리 수)», 41자)을 본떠 늘이거나 줄인다.
 * 최악 조합: 한마디 4줄 꽉 참 · 반 채점 14명(띠 · 반 정답률 표시) · 재시험 날짜 줄까지.
 */
const BODY =
  "받아올림이 두 번, 세 번 있는 (세 자리 수)+(세 자리 수) 계산하고 어림셈으로 확인하기";
export function unitName(i: number, len: number) {
  const prefix = `1-${Math.floor(i / 9) + 1}-${(i % 9) + 1} `;
  let body = BODY;
  while (prefix.length + body.length < len) body += ` ${BODY}`;
  return (prefix + body.slice(0, len - prefix.length)).trimEnd();
}
const DIFF = ["기본", "응용", "기본", "심화중", "응용", "기본", "심화상"];

export function unitsReport(
  units: number,
  nameLength: number,
  itemCount: number,
  retest = true,
): StudentExamReport {
  const n = Math.max(itemCount, units);
  const input: AnalysisInput = structuredClone(V2_FIXTURE_INPUT);
  input.current.items = Array.from({ length: n }, (_, k) => ({
    no: k + 1,
    problemId: `00000000-0000-4000-8000-${String(k + 1).padStart(12, "0")}`,
    difficulty: DIFF[k % DIFF.length],
    chapter: "1. 덧셈과 뺄셈",
    section: unitName(k % units, nameLength),
    correct: (k * 7) % 10 < 7,
    classCorrect: 4 + ((k * 5) % 10),
    classAnswered: 14,
  }));
  const report = v2FixtureReport(input, { teacherNote: V2_FULL_NOTE });
  // 재시험 줄까지 켠 최악(운영 분석은 지금 늘 null 이지만 계약은 받는다).
  if (retest) report.analysis!.retestDate = "2026-12-12";
  return report;
}
