import "server-only";
import { db } from "@/lib/db";
import { readingDatabase } from "@/lib/english/reading/runtime.server";
import { branchLatestResults } from "@/lib/english/reading/store";
import { kstDateOf, kstMidnight } from "@/lib/kstDate";
import {
  bindingClassWhere,
  day,
  digest,
  linkedStudents,
  parseDate,
  parseWindow,
  requireActiveBinding,
  type TestResultRow,
} from "./managedTestResults";

/**
 * 에이와로 보내는 **영어 지문 과제의 채점 결과**(2026-12-23 · 보강 계획 단계 3). 규약은 수학 결과 통로(`managedTestResults.ts`)와
 * 같다 — 날짜별 지문(`englishReadingDays`) → 지문이 달라진 날의 행 전부(`englishReadingDay`). 에이와가 그날 행을 통째로 갈아끼우므로
 * 🔴 연결이 꺼졌거나 확인이 안 되거나 표가 없으면 빈 목록이 아니라 **오류**다.
 *
 * 대상 = 이 지점이 낸 과제(만들 때 적은 `branch_id`) × 이 연결의 학생. 반으로 건 대상은 그 반도 이 연결 · 이 지점의 반이어야 한다
 * (수학 통로와 같은 조건 `bindingClassWhere` · `linkedStudents`). 따로 고른 학생은 반이 없으므로 `sourceClassId` 가 null 이다.
 * 한 학생 · 한 과제에 한 행 — 가장 최근 **제출** 차수. 날짜는 그 차수를 낸 학원 날짜(KST)라, 다시 풀면 행이 새 날로 옮겨 가고
 * 앞 날에서는 빠진다.
 */
export interface EnglishReadingResultRow extends Omit<
  TestResultRow,
  "kind" | "diagnostics"
> {
  kind: "english-reading";
  /** 판정 대기 문항 수 — 0 이 아니면 점수는 잠정이다(대기 문항은 맞은 것으로 세지 않았다) */
  pending: number;
  /** 몇 차 응시인가 — 1부터 */
  attempt: number;
}

// 행 모양을 바꾸면 버전을 올린다 — 지문이 바뀌어야 에이와가 이미 받은 날을 새 모양으로 다시 받는다.
const DIGEST_VERSION = "english-reading-v1";

/** 기간 안의 행을 날짜별로 — 지문과 행이 같은 집합을 본다. */
async function loadDays(bindingId: string, from: Date, to: Date) {
  const binding = await requireActiveBinding(bindingId);
  const results = await branchLatestResults(readingDatabase, {
    branchId: binding.targetBranchId,
    from: kstMidnight(day(from)),
    before: kstMidnight(day(new Date(to.getTime() + 86_400_000))),
  });
  const [students, classes] = await Promise.all([
    linkedStudents(
      binding,
      results.map((r) => r.student_id),
    ),
    db.class.findMany({
      where: {
        id: {
          in: [
            ...new Set(
              results.flatMap((r) => (r.class_id ? [r.class_id] : [])),
            ),
          ],
        },
        ...bindingClassWhere(binding),
      },
      select: { id: true, eywaClassId: true },
    }),
  ]);
  const classById = new Map(classes.map((c) => [c.id, c.eywaClassId]));
  const days = new Map<
    string,
    { entries: string[]; rows: EnglishReadingResultRow[] }
  >();
  for (const r of results) {
    const sourceStudentId = students.get(r.student_id);
    if (!sourceStudentId) continue;
    if (r.class_id !== null && !classById.has(r.class_id)) continue;
    const sourceClassId = r.class_id && (classById.get(r.class_id) ?? null);
    const testDate = kstDateOf(new Date(r.submitted_at));
    const found = days.get(testDate) ?? { entries: [], rows: [] };
    // 판정을 고치면 차수의 판 번호가 오른다 — 점수를 넣지 않아도 바뀜이 잡힌다.
    found.entries.push(
      `${DIGEST_VERSION}:${r.task_id}:${sourceStudentId}:${sourceClassId ?? ""}:${r.attempt_id}:${r.revision}`,
    );
    found.rows.push({
      sourceTestId: r.task_id,
      sourceStudentId,
      sourceClassId,
      kind: "english-reading",
      title: r.title,
      unitName: null,
      testDate,
      questionCount: r.total,
      maxScore: 100,
      absent: false,
      score: r.score,
      correctCount: r.correct,
      takenAt: r.submitted_at,
      pending: r.pending,
      attempt: r.ordinal,
    });
    days.set(testDate, found);
  }
  return days;
}

export async function englishReadingDays(
  bindingId: string,
  fromText: string | null,
  toText: string | null,
) {
  const { from, to } = parseWindow(fromText, toText);
  const days = await loadDays(bindingId, from, to);
  return {
    bindingId,
    from: day(from),
    to: day(to),
    days: [...days.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, { entries }]) => ({
        date,
        count: entries.length,
        sha256: digest(entries),
      })),
  };
}

export async function englishReadingDay(
  bindingId: string,
  dateText: string | null,
) {
  const date = parseDate(dateText);
  const found = (await loadDays(bindingId, date, date)).get(day(date));
  const rows = found?.rows ?? [];
  rows.sort(
    (a, b) =>
      a.sourceTestId.localeCompare(b.sourceTestId) ||
      a.sourceStudentId.localeCompare(b.sourceStudentId),
  );
  return {
    bindingId,
    date: day(date),
    sha256: digest(found?.entries ?? []),
    rows,
  };
}
