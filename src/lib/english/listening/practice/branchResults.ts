/**
 * 듣기 과제의 «끝낸 하루 몫» — 에이와로 보내는 결과 통로(`src/lib/eywa/managedEnglishListeningResults.ts`)가 읽는다(2026-12-24).
 *
 * 한 행 = 학생 × 과제 × **몫의 날**. 검사표의 ○ 하나와 같다.
 *  - `finishedHomeworkDays` — 어느 몫이 끝났나. 10분마다 · 신호마다 불리므로 가볍다(과제의 차례 · 세트 글 · 판 상태를 읽지 않는다).
 *  - `homeworkDayReader` — 그 몫의 수. 🔴 새로 세지 않는다 — 교사 화면의 «그날 기록»(`service.homeworkDay`)을 그대로 부른다.
 */
import type { PracticeHomeworkMode } from "@/contracts/listeningPracticeSteps.contract";
import { kstDateOf } from "@/lib/kstDate";
import type { PracticeCatalog } from "./catalog";
import { settleExam, type ExamState } from "./exam";
import { planForDate, type PlannedItem } from "./homework";
import { dayMark } from "./report";
import { createPracticeService } from "./service";
import type { HomeworkRow, PracticeDatabase, PracticeSql } from "./store";

export interface FinishedHomeworkDay {
  homeworkId: string;
  /** 몫의 날(학원 날짜) — 푼 날이 아니다 */
  date: string;
  studentId: string;
  /** 반으로 건 대상의 반 — 따로 고른 학생은 null */
  classId: string | null;
  mode: PracticeHomeworkMode;
  /** 그 몫을 끝낸 시각(ISO) — 한 문항씩은 마지막 문항, 실전은 판이 끝난 때. 몫의 날보다 늦을 수 있다 */
  finishedAt: string;
  /** 수가 바뀔 수 있는 근거 — 이 글이 같으면 `homeworkDayReader` 의 답도 같다 */
  stamp: string;
}

const TS = (value: string) =>
  `to_char(${value} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
const KEYS = `h.id::text AS homework_id, to_char(r.homework_date, 'YYYY-MM-DD') AS date,
  t.student_id::text AS student_id, t.class_id::text AS class_id`;
/**
 * 거두지 않은 과제 × 빼지 않은 학생 × 기간 안의 풀이. 반으로 건 대상은 준 반만, 따로 고른 학생은 이 지점이 낸 과제만이다 — 반으로 건
 * 과제의 지점을 보지 않는 까닭은 그 칸이 **낸 교사의** 지점이라서다(다른 지점의 서비스 관리자가 이 지점 반에 낼 수 있다).
 */
const given = (table: string) => `FROM english_listening_practice_homework h
  JOIN english_listening_practice_homework_target t ON t.homework_id = h.id AND t.revoked_at IS NULL
    AND (t.class_id = ANY(string_to_array($3::text, ',')::uuid[])
      OR (t.class_id IS NULL AND h.branch_id = $4::uuid))
  JOIN ${table} r ON r.homework_id = h.id AND r.student_id = t.student_id
    AND r.homework_date BETWEEN $1::date AND $2::date
  WHERE h.cancelled_at IS NULL AND h.start_date <= $2::date AND h.end_date >= $1::date`;

interface KeyRow {
  homework_id: string;
  date: string;
  student_id: string;
  class_id: string | null;
}

export async function finishedHomeworkDays(
  tx: PracticeSql,
  scope: {
    branchId: string;
    /** 이 지점의 반 — 부르는 쪽이 가린다 */
    classIds: readonly string[];
    from: string;
    to: string;
    now: Date;
  },
): Promise<FinishedHomeworkDay[]> {
  const values = [
    scope.from,
    scope.to,
    scope.classIds.join(","),
    scope.branchId,
  ];
  const steps = await finishedSteps(tx, values, kstDateOf(scope.now));
  const exams = await tx.query<
    KeyRow & {
      id: string;
      finished_at: string | null;
      open_state: ExamState | null;
    }
  >(
    `SELECT ${KEYS}, r.id::text AS id, ${TS("r.finished_at")} AS finished_at,
       CASE WHEN r.finished_at IS NULL THEN r.state END AS open_state
     ${given("english_listening_practice_homework_exam")}`,
    values,
  );
  return [
    ...steps,
    ...exams.flatMap((e) => {
      // 시각이 끝냈지만 아직 안 적힌 판(학생이 창을 닫고 떠났다)도 끝난 판이다 — 화면과 같은 함수로 메모리에서만 닫는다
      const finishedAt = e.open_state
        ? settleExam(e.open_state, scope.now.toISOString()).finishedAt
        : e.finished_at;
      return finishedAt
        ? [{ ...keysOf(e), mode: "exam" as const, finishedAt, stamp: e.id }]
        : [];
    }),
  ];
}

const keysOf = (row: KeyRow) => ({
  homeworkId: row.homework_id,
  date: row.date,
  studentId: row.student_id,
  classId: row.class_id,
});

/** 한 문항씩 낸 과제 — 그날 계획한 문항을 다 끝낸 몫. «실전처럼» 낸 과제의 뒤풀이(틀린 문항 연습하기)는 세지 않는다 */
async function finishedSteps(
  tx: PracticeSql,
  values: readonly unknown[],
  today: string,
): Promise<FinishedHomeworkDay[]> {
  const rows = await tx.query<
    KeyRow & { done: number; finished_at: string; set_ids: string }
  >(
    `SELECT ${KEYS}, count(*)::int AS done, ${TS("max(r.finished_at)")} AS finished_at,
       string_agg(DISTINCT r.set_id::text, ',') AS set_ids
     ${given("english_listening_practice_run")}
       AND h.mode IS DISTINCT FROM 'exam' AND r.phase = 'done'
     GROUP BY h.id, r.homework_date, t.student_id, t.class_id`,
    values,
  );
  if (!rows.length) return [];
  const homeworks = await tx.query<{
    id: string;
    settings: HomeworkRow["settings"];
    items: number;
  }>(
    `SELECT h.id::text AS id, h.settings, jsonb_array_length(h.sequence) AS items
     FROM english_listening_practice_homework h WHERE h.id = ANY($1::text[]::uuid[])`,
    [[...new Set(rows.map((r) => r.homework_id))]],
  );
  // 그날 몇 문항인가는 차례의 길이만으로 정해진다 — 차례(수백 문항)를 읽지 않고 빈 자리로 센다
  const plans = new Map(
    homeworks.map(({ id, settings, items }) => [
      id,
      (date: string) =>
        planForDate(settings, new Array<PlannedItem>(items), date).length,
    ]),
  );
  const finished = rows.filter(
    (r) =>
      dayMark(plans.get(r.homework_id)!(r.date), r.done, r.date, today) ===
      "done",
  );
  const versions = await setVersions(
    tx,
    finished.flatMap((r) => r.set_ids.split(",")),
  );
  return finished.map((r) => ({
    ...keysOf(r),
    mode: "steps",
    finishedAt: r.finished_at,
    // 세트의 정답만 고친 판이 오르면 «첫 답이 맞았나»를 다시 본다(`rejudgeFirstAnswer`) — 지금 판 번호가 같으면 수도 같다
    stamp: r.set_ids
      .split(",")
      .map((id) => `${id}@${versions.get(id) ?? ""}`)
      .join(","),
  }));
}

/** 세트(회차 · 은행 묶음)의 지금 판 번호 — 직접 만든 듣기는 판이 하나라 없다 */
async function setVersions(
  tx: PracticeSql,
  setIds: readonly string[],
): Promise<Map<string, number>> {
  if (!setIds.length) return new Map();
  const rows = await tx.query<{ id: string; version: number }>(
    ["english_listening_practice_set", "english_listening_bank_set"]
      .map(
        (table) => `SELECT s.id::text AS id, s.current_version AS version
     FROM ${table} s WHERE s.id = ANY($1::text[]::uuid[])`,
      )
      .join("\n     UNION ALL\n     "),
    [[...new Set(setIds)]],
  );
  return new Map(rows.map((r) => [r.id, r.version]));
}

/** 끝낸 하루 몫의 수 — 화면에 보이는 그대로 */
export interface HomeworkDayFigures {
  questionCount: number;
  /** 한 문항씩은 **첫 답**이 맞은 문항 수(«한 번에 맞힘»), 실전은 맞은 문항 수 */
  correctCount: number;
  /** 100점 환산 — 실전만. 한 문항씩 낸 과제의 화면에는 점수가 없다 */
  score: number | null;
  /** 그날 받아쓰기의 처음 점수 평균(검사표 · A4 의 날 점수) — 받아쓰기를 하지 않았으면 null */
  dictationScore: number | null;
}

/**
 * 하루 몫의 수를 읽는 함수 — 교사 화면과 같은 서비스를 세우고 «그날 기록»을 부른다. 받는 쪽은 `finishedHomeworkDays` 가 고른 몫만
 * 넘긴다 — 누구의 것을 내보낼지는 거기서 끝났으므로 여기서는 소유 범위를 다시 가르지 않는다.
 * 한 번 세운 것은 요청 하나에서만 쓴다: 같은 과제 · 같은 학생 · 같은 세트를 다시 묻지 않게 답을 기억한다.
 */
export function homeworkDayReader(
  db: PracticeDatabase,
  catalog: PracticeCatalog,
  now: Date,
): (
  day: Pick<FinishedHomeworkDay, "homeworkId" | "studentId" | "date">,
) => Promise<HomeworkDayFigures> {
  const service = createPracticeService({
    db: {
      query: once((sql: string, values?: readonly unknown[]) =>
        db.query(sql, values),
      ) as PracticeDatabase["query"],
      transaction: db.transaction,
    },
    catalog: {
      get: once(catalog.get),
      current: catalog.current && once(catalog.current),
      version: catalog.version && once(catalog.version),
      // 회차 · 번호의 이름표에만 쓰인다 — 통로는 이름표를 싣지 않으므로 세트 전부를 읽지 않는다. 직접 만든 듣기의 읽는 길(`own`)을
      // 넘기지 않는 것도 같은 까닭이다(정답 표시 · 이름표에만 쓰이고, 판이 하나라 첫 답을 다시 판정할 일이 없다)
      summaries: async () => [],
    },
    access: {
      teacher: async (id) => ({
        viewer: { id, isSuperAdmin: true },
        branchName: async () => null,
        classStudentIds: async () => null,
        students: async (ids) =>
          ids.map((studentId) => ({ id: studentId, name: "" })),
      }),
      student: () => Promise.reject(new Error("학생의 길이 아닙니다.")),
    },
    now: () => now,
  });
  return async ({ homeworkId, studentId, date }) => {
    const { exam, items, dictation } = await service.homeworkDay(
      "",
      homeworkId,
      studentId,
      date,
    );
    return exam
      ? {
          questionCount: exam.total,
          correctCount: exam.correct ?? 0,
          score: exam.score,
          dictationScore: null,
        }
      : {
          questionCount: items.length,
          correctCount: items.filter((i) => i.correct).length,
          score: null,
          dictationScore: dictation?.firstScore ?? null,
        };
  };
}

/** 같은 물음은 한 번만 — 답(약속)을 기억한다 */
function once<Args extends unknown[], Answer>(
  ask: (...args: Args) => Promise<Answer>,
): (...args: Args) => Promise<Answer> {
  const answers = new Map<string, Promise<Answer>>();
  return (...args) => {
    const key = JSON.stringify(args);
    const known = answers.get(key);
    if (known) return known;
    const answer = ask(...args);
    answers.set(key, answer);
    return answer;
  };
}
