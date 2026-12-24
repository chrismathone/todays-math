/**
 * 지문 과제 — «AI 판정 제안»의 화면 스위치(원장님 2026-12-24). 값은 `app_setting` 의 한 줄 `{ on: true }` 이고 서비스 전체에 하나다 —
 * 월 상한과 요금이 서비스 전체에 하나라서 스위치도 그렇다. 줄이 없거나 모르는 값이면 꺼짐이다.
 *
 * 서버 변수(`settings.ts` — 키 · 단가 · 상한)와는 다른 것이다. 변수는 «켤 수 있는가», 이 줄은 «지금 켜 두었는가»이고 둘 다여야 부른다.
 */
import type { ReadingSql } from "../store";

const KEY = "english.reading-suggestion";

export async function suggestionSwitchOn(sql: ReadingSql): Promise<boolean> {
  const [row] = await sql.query<{ enabled: boolean | null }>(
    `SELECT value -> 'on' = 'true'::jsonb AS enabled FROM app_setting WHERE key = $1::text`,
    [KEY],
  );
  return row?.enabled === true;
}

export async function setSuggestionSwitch(
  sql: ReadingSql,
  { on, by, now }: { on: boolean; by: string; now: Date },
): Promise<void> {
  // `updated_at` 은 시간대 없는 UTC 다(Prisma 의 다른 줄과 같게) — 세션의 시간대로 바뀌지 않게 적는다
  await sql.query(
    `INSERT INTO app_setting (key, value, updated_at, updated_by_id)
     VALUES ($1::text, $2::jsonb, $3::timestamptz AT TIME ZONE 'UTC', $4::uuid)
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at, updated_by_id = EXCLUDED.updated_by_id
     RETURNING key`,
    [KEY, JSON.stringify({ on }), now.toISOString(), by],
  );
}
