/**
 * 이 학생에게 열린 과제 문항 — 서비스 전체의 목록에 없는 세트(직접 만든 듣기 · 은행 묶음)의 음원과 그림을 내줄지 이것으로 가른다.
 *
 * 판을 여는 규칙(`service.ts` `startRun` · `startHomeworkExam`)과 같다: 취소 안 한 과제의 오늘 몫이거나 늦은 과제를 받는 7일 안의 몫.
 * 이미 연 문항은 과제가 취소되거나 7일이 지나도 든다(열린 판을 끝내고 결과를 다시 듣는다). 대상에서 빠진 학생에게는 어느 쪽도 없다.
 *
 * 🔴 «실전처럼» 낸 과제의 몫은 그날 판이 끝날 때까지 `sealed` 다 — 음원 전체와 그림을 이 문항으로 내주지 않는다(실전의 걸음으로만 한 번 듣는다).
 */
import { addDays, HOMEWORK_LATE_DAYS, planForDate } from "./homework";
import {
  studentHomeworks,
  studentSetHomeworkExams,
  type PracticeSql,
} from "./store";

export interface AssignedItem {
  itemId: string;
  /** 담은 때의 판, 이미 열었으면 연 판. 회차로 낸 과제는 null */
  version: number | null;
  /** 아직 안 끝난 실전의 문항 */
  sealed?: true;
}

export async function assignedItems(
  db: PracticeSql,
  studentId: string,
  setId: string,
  today: string,
): Promise<AssignedItem[]> {
  const from = addDays(today, -HOMEWORK_LATE_DAYS);
  const found: AssignedItem[] = [];
  const exams = await studentSetHomeworkExams(db, studentId, setId);
  const finished = new Set(
    exams
      .filter((e) => e.finished_at)
      .map((e) => `${e.homework_id}|${e.homework_date}`),
  );
  for (const hw of await studentHomeworks(db, studentId, from, today)) {
    // 문항 → 봉해 둔 몫뿐인가. 한 날이라도 열렸으면 열린 문항이다
    const open = new Map<string, boolean>();
    for (let date = from; date <= today; date = addDays(date, 1)) {
      const sealed = hw.mode === "exam" && !finished.has(`${hw.id}|${date}`);
      for (const item of planForDate(hw.settings, hw.sequence, date))
        if (item.setId === setId)
          open.set(item.itemId, sealed && open.get(item.itemId) !== false);
    }
    hw.sequence.forEach(({ itemId, setId: of }, at) => {
      if (of === setId && open.has(itemId))
        found.push({
          itemId,
          version: hw.picked_items?.[at]?.version ?? null,
          ...(open.get(itemId) ? { sealed: true } : {}),
        });
    });
  }
  const runs = await db.query<{ item_id: string; set_version: number }>(
    `SELECT DISTINCT r.item_id::text AS item_id, r.set_version
     FROM english_listening_practice_run r
     JOIN english_listening_practice_homework_target t
       ON t.homework_id = r.homework_id AND t.student_id = r.student_id AND t.revoked_at IS NULL
     WHERE r.student_id = $1::uuid AND r.set_id = $2::uuid`,
    [studentId, setId],
  );
  return [
    ...found,
    ...exams.flatMap((e) =>
      e.state.items
        .filter((item) => item.setId === setId)
        .map((item) => ({
          itemId: item.itemId,
          version: item.setVersion ?? null,
          ...(e.finished_at ? {} : { sealed: true as const }),
        })),
    ),
    ...runs.map((run) => ({
      itemId: run.item_id,
      version: Number(run.set_version),
    })),
  ];
}
