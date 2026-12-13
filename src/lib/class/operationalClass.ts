import type { Prisma } from "@prisma/client";

/** 운영 반은 종강 시각 직전까지만 보인다. 반 이름이나 현재 학생 수는 판정에 쓰지 않는다. */
export function operationalClassWhere(now = new Date()) {
  return {
    active: true,
    OR: [{ closedAt: null }, { closedAt: { gt: now } }],
  } satisfies Prisma.ClassWhereInput;
}

/** 반을 고르는 목록에서만 사용한다. 권한과 종강일의 OR 조건을 모두 보존한다. */
export function operationalClassListWhere(
  scope: Prisma.ClassWhereInput,
  now = new Date(),
): Prisma.ClassWhereInput {
  return { AND: [scope, operationalClassWhere(now)] };
}

/** 잠금 대기 전 트랜잭션 시작 시각을 쓰지 않는다. c.closed_at은 UTC 기준 timestamp다. */
export const OPERATIONAL_CLASS_SQL =
  "c.active AND (c.closed_at IS NULL OR c.closed_at > (statement_timestamp() AT TIME ZONE 'UTC'))";
