import "server-only";
import type { PracticeHomeworkMode } from "@/contracts/listeningPracticeSteps.contract";
import { db } from "@/lib/db";
import { listeningNationalImportEnabled } from "@/lib/english/listening/nationalImport";
import {
  finishedHomeworkDays,
  homeworkDayReader,
  type FinishedHomeworkDay,
} from "@/lib/english/listening/practice/branchResults";
import {
  practiceCatalog,
  practiceDatabase,
} from "@/lib/english/listening/practice/runtime.server";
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
 * 에이와로 보내는 **영어 듣기 과제의 결과**(2026-12-24 · 보강 계획 단계 3). 규약은 수학 · 지문 과제의 통로와 같다 — 날짜별 지문
 * (`englishListeningDays`) → 지문이 달라진 날의 행 전부(`englishListeningDay`). 에이와가 그날 행을 통째로 갈아끼우므로
 * 🔴 연결이 꺼졌거나 확인이 안 되거나 표가 없으면 빈 목록이 아니라 **오류**다.
 *
 * 한 행 = 학생 × 과제 × **몫의 날**, 그날 몫을 다 끝낸 것만(검사표의 ○). 과제 하나가 여러 날에 걸치므로
 * 🔴 행의 열쇠는 (`sourceTestId`, `sourceStudentId`, `testDate`) 셋이다 — 수학 · 지문 과제처럼 앞의 둘이 아니다.
 * `testDate` 가 푼 날이 아니라 몫의 날인 까닭: 검사표 · 학생 리포트(A4)의 칸이 몫의 날이고, 늦은 몫 둘을 같은 날 끝내도 행이 겹치지
 * 않는다. 푼 때는 `takenAt` 이다 — 그 학원 날짜가 `testDate` 보다 뒤면 늦게 한 몫이다.
 *
 * 대상 = 반으로 건 과제는 이 연결 · 이 지점의 반(수학 통로와 같은 조건), 따로 고른 학생은 이 지점이 낸 과제 × 이 연결의 학생.
 * 문항별 진단(`diagnostics`)은 싣지 않는다 — 그 꼴은 수학 단원 · 내용 영역 · 문항 코드를 꼭 요구하고 듣기 문항에는 없다.
 */
export interface EnglishListeningResultRow extends Omit<
  TestResultRow,
  "kind" | "diagnostics"
> {
  kind: "english-listening";
  /**
   * `exam` = «실전처럼» 낸 과제 — `score`(100점) · `correctCount` 가 그 판의 채점이다.
   * `steps` = 한 문항씩 낸 과제 — 화면에 점수가 없어 `score` · `maxScore` 는 null, `correctCount` 는 **첫 답**이 맞은 문항 수다.
   */
  mode: PracticeHomeworkMode;
  /** 그날 받아쓰기의 처음 점수 평균 — 받아쓰기를 하지 않았으면(다 맞힌 날 · 실전) null */
  dictationScore: number | null;
}

// 행 모양을 바꾸면 버전을 올린다 — 지문이 바뀌어야 에이와가 이미 받은 날을 새 모양으로 다시 받는다.
const DIGEST_VERSION = "english-listening-v1";

interface OutgoingDay extends FinishedHomeworkDay {
  sourceStudentId: string;
  sourceClassId: string | null;
}

/** 기간 안에 내보낼 몫 — 지문과 행이 같은 집합을 본다. */
async function outgoingDays(
  bindingId: string,
  from: Date,
  to: Date,
  now: Date,
): Promise<OutgoingDay[]> {
  const binding = await requireActiveBinding(bindingId);
  const classes = await db.class.findMany({
    where: bindingClassWhere(binding),
    select: { id: true, eywaClassId: true },
  });
  const finished = await finishedHomeworkDays(practiceDatabase, {
    branchId: binding.targetBranchId,
    classIds: classes.map((c) => c.id),
    from: day(from),
    to: day(to),
    now,
  });
  const students = await linkedStudents(
    binding,
    finished.map((f) => f.studentId),
  );
  const classById = new Map(classes.map((c) => [c.id, c.eywaClassId]));
  return finished.flatMap((f) => {
    const sourceStudentId = students.get(f.studentId);
    return sourceStudentId
      ? [
          {
            ...f,
            sourceStudentId,
            sourceClassId: f.classId && (classById.get(f.classId) ?? null),
          },
        ]
      : [];
  });
}

/** 원본 스위치도 넣는다 — 끄면 고친 정답을 읽지 못해 «첫 답이 맞았나»가 풀 때의 판정으로 돌아간다(판 번호는 그대로다) */
const digestOf = (days: readonly OutgoingDay[]) =>
  digest(
    days.map((d) =>
      [
        DIGEST_VERSION,
        listeningNationalImportEnabled() ? "originals" : "",
        d.homeworkId,
        d.sourceStudentId,
        d.sourceClassId ?? "",
        d.finishedAt,
        d.stamp,
      ].join(":"),
    ),
  );

export async function englishListeningDays(
  bindingId: string,
  fromText: string | null,
  toText: string | null,
) {
  const { from, to } = parseWindow(fromText, toText);
  const byDate = new Map<string, OutgoingDay[]>();
  for (const found of await outgoingDays(bindingId, from, to, new Date()))
    byDate.set(found.date, [...(byDate.get(found.date) ?? []), found]);
  return {
    bindingId,
    from: day(from),
    to: day(to),
    days: [...byDate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, found]) => ({
        date,
        count: found.length,
        sha256: digestOf(found),
      })),
  };
}

export async function englishListeningDay(
  bindingId: string,
  dateText: string | null,
) {
  const date = parseDate(dateText);
  const now = new Date();
  const found = await outgoingDays(bindingId, date, date, now);
  found.sort(
    (a, b) =>
      a.homeworkId.localeCompare(b.homeworkId) ||
      a.sourceStudentId.localeCompare(b.sourceStudentId),
  );
  const figuresOf = homeworkDayReader(practiceDatabase, practiceCatalog, now);
  const rows: EnglishListeningResultRow[] = [];
  // 차례로 읽는다 — 한 반의 몫을 한꺼번에 물으면 DB 연결을 다 쓴다
  for (const d of found) {
    const { score, ...figures } = await figuresOf(d);
    rows.push({
      sourceTestId: d.homeworkId,
      sourceStudentId: d.sourceStudentId,
      sourceClassId: d.sourceClassId,
      kind: "english-listening",
      mode: d.mode,
      // 듣기 과제에는 이름이 없다(화면은 범위 · 유형으로 부른다)
      title: null,
      unitName: null,
      testDate: d.date,
      maxScore: score === null ? null : 100,
      absent: false,
      score,
      ...figures,
      takenAt: d.finishedAt,
    });
  }
  return { bindingId, date: day(date), sha256: digestOf(found), rows };
}
