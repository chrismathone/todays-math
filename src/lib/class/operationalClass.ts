import type { Prisma } from "@prisma/client";

/** 운영 반은 종강 시각 직전까지만 보인다. 반 이름이나 현재 학생 수는 판정에 쓰지 않는다. */
export function operationalClassWhere(now = new Date()) {
  return {
    active: true,
    OR: [{ closedAt: null }, { closedAt: { gt: now } }],
  } satisfies Prisma.ClassWhereInput;
}
