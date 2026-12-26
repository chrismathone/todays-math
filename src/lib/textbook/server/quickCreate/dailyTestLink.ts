import "server-only";
import { type TextbookSql } from "../sql";

/**
 * «일일테스트 연계»(원장님 2026-12-26) — 차시 하나의 미리 만든 일일테스트(`daily_test_set`)에서
 * 교재가 알아야 할 것 둘을 읽는다.
 *
 * - `slots`: 자리(난이도 단계 1~5) 차례의 유형과 은행 난이도 — 교재가 그 유형을 하나씩 연습시킨다.
 * - `excludedIds`: 네 회차의 시험지 문항과, 같은 문항의 다른 형식(`question_group_key` 가 같은 행) —
 *   교재 후보에서 뺀다. 교재로 익히고 시험은 같은 꼴의 다른 숫자로 본다.
 *
 * 다섯 자리를 다 갖춘 회차가 없으면 null — 그 차시는 연계하지 않는다(지금과 같다).
 */
export interface DailyTestLink {
  slots: { position: number; familyKey: string; difficulty: string }[];
  excludedIds: ReadonlySet<string>;
}

type SetItemRow = {
  round: number;
  position: number;
  problemId: string;
  familyKey: string | null;
  difficulty: string;
};

export async function loadDailyTestLink(
  sql: TextbookSql,
  unitId: string,
): Promise<DailyTestLink | null> {
  const items = await sql.query<SetItemRow>(
    `SELECT s."round"::int AS "round", i."position"::int AS "position", i."problem_id" AS "problemId",
            p."family_key" AS "familyKey", p."difficulty"::text AS "difficulty"
       FROM "daily_test_set" s
       JOIN "daily_test_set_item" i ON i."set_id" = s."id"
       JOIN "problem" p ON p."id" = i."problem_id"
      WHERE s."unit_id" = $1::uuid
      ORDER BY s."round", i."position"`,
    [unitId],
  );
  const byRound = new Map<number, SetItemRow[]>();
  for (const item of items) {
    const round = byRound.get(item.round) ?? [];
    round.push(item);
    byRound.set(item.round, round);
  }
  // 자리의 유형은 다섯 자리를 다 갖춘 가장 앞 회차에서 읽는다(같은 자리의 네 회차는 같은 유형이다)
  const complete = [...byRound.entries()]
    .filter(([, round]) => round.length === 5)
    .sort(([a], [b]) => a - b)
    .map(([, round]) => round);
  if (!complete.length) return null;
  const slots = complete[0].flatMap((item) => {
    const familyKey = item.familyKey?.trim();
    return familyKey
      ? [{ position: item.position, familyKey, difficulty: item.difficulty }]
      : [];
  });
  const siblings = await sql.query<{ id: string }>(
    `SELECT q."id" FROM "daily_test_set" s
       JOIN "daily_test_set_item" i ON i."set_id" = s."id"
       JOIN "problem" p ON p."id" = i."problem_id"
       JOIN "problem" q ON q."question_group_key" = p."question_group_key"
      WHERE s."unit_id" = $1::uuid AND p."question_group_key" IS NOT NULL`,
    [unitId],
  );
  return {
    slots,
    excludedIds: new Set([
      ...items.map((item) => item.problemId),
      ...siblings.map((row) => row.id),
    ]),
  };
}
