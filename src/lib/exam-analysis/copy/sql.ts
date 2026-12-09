/**
 * 복사 도구가 DB 에 닿는 꼴 — 스크립트는 Prisma 트랜잭션으로, 시험은 PGlite(Prisma 의 파라미터 형을 흉내 낸 어댑터)로 잇는다.
 *
 * 🔴 값은 전부 **글(text)** 로 읽고 쓴다. 원본은 `칸::text` 로 읽고, 대상에는 `(r->>'칸')::"형"` 으로 넣는다.
 * Prisma 6 은 문자열 파라미터를 TEXT · 정수를 INT8 · 객체를 JSONB 로 보내므로(2026-11-25 교훈) 파라미터는 문자열과
 * 문자열 배열만 쓰고 SQL 에서 형을 밝힌다. 글로 옮기면 jsonb 안의 큰 수 · 소수 자릿수 · jsonb `null` 과 SQL NULL 의
 * 구분이 JS 를 거치며 바뀌지 않는다. 날짜는 `DateStyle = ISO, YMD` 로 두 DB 에서 같은 글이 된다.
 */

/** 한 행 — 칸 이름 → 글 값(NULL 은 null) */
export type Row = Record<string, string | null>;

export interface CopySql {
  query<T extends object>(
    sql: string,
    values?: readonly unknown[],
  ): Promise<T[]>;
  execute(sql: string, values?: readonly unknown[]): Promise<number>;
}

export interface CopyDb {
  /** 트랜잭션 하나 — run 이 던지면 ROLLBACK */
  transaction<T>(run: (sql: CopySql) => Promise<T>): Promise<T>;
}

/** 두 DB 에서 같은 글이 나오도록 — 트랜잭션 첫머리에 */
export async function setTextFormat(sql: CopySql): Promise<void> {
  await sql.execute(`SET LOCAL "DateStyle" = 'ISO, YMD'`);
  await sql.execute(`SET LOCAL extra_float_digits = 1`);
}

export class ReadOnlyGuardError extends Error {}

/**
 * 원본 읽기의 첫 문장 — `BEGIN READ ONLY` 와 같다(Prisma 는 BEGIN 을 직접 못 쓴다). 반복 읽기로 한 시점의 모습을 본다.
 * 읽기 전용이 아니면 던진다 — 이 가드가 빠지면 원본에 쓸 길이 열린다.
 */
export async function beginReadOnly(sql: CopySql): Promise<void> {
  await sql.execute(
    `SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`,
  );
  const [state] = await sql.query<{ transaction_read_only: string }>(
    `SHOW transaction_read_only`,
  );
  if (state?.transaction_read_only !== "on")
    throw new ReadOnlyGuardError("읽기 전용 트랜잭션이 아니다 — 멈춘다");
  await setTextFormat(sql);
}
