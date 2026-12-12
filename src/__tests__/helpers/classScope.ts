import { expect } from "vitest";

/** 권한 조건의 OR와 종강일 조건의 OR가 모두 남아야 한다. */
export const operating = (scope: object) => ({
  AND: [
    scope,
    {
      active: true,
      OR: [{ closedAt: null }, { closedAt: { gt: expect.any(Date) } }],
    },
  ],
});

export type Where = Record<string, unknown>;

/** 반과 학생 명단을 흉내 내는 대역에서도 중첩 조건을 평가한다. */
export const matches = (
  row: Record<string, unknown>,
  where: Where = {},
): boolean =>
  Object.entries(where).every(([key, cond]) => {
    if (cond === undefined) return true;
    if (key === "OR" || key === "AND") {
      const list = (cond as Where[]).map((part) => matches(row, part));
      return key === "OR" ? list.some(Boolean) : list.every(Boolean);
    }
    if (cond && typeof cond === "object") {
      if ("in" in cond) return (cond.in as unknown[]).includes(row[key]);
      if ("not" in cond) return row[key] !== cond.not;
      if ("gt" in cond && cond.gt instanceof Date) {
        const value = row[key];
        return value instanceof Date && value > cond.gt;
      }
      return matches((row[key] ?? {}) as Where, cond as Where);
    }
    return (row[key] ?? null) === cond;
  });
