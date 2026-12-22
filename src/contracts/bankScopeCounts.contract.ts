import { z } from "zod";

/**
 * 미리 센 범위 수의 새로 고치기 결과 — `GET /api/problems/scope-counts/cron`(5분마다) 응답.
 * 계획: docs/planning/tracks/reports/bank-scope-counts-precompute-20261222.md
 *
 * - off: `BANK_SCOPE_COUNTS=off` · missing: 표가 없다(마이그레이션 전) · busy: 다른 새로 고치기가 도는 중
 * - clean: 할 일이 없다 · refreshed: 범위마다 전부(full) 또는 표지 단원만(units) 다시 셌다
 */
const count = z.number().int().min(0);
export const bankScopeRefreshResultSchema = z.union([
  z.strictObject({ status: z.enum(["off", "missing", "busy", "clean"]) }),
  z.strictObject({
    status: z.literal("refreshed"),
    scopes: z.array(
      z.strictObject({
        key: z.string().min(1),
        mode: z.enum(["full", "units"]),
        units: count,
        unitRows: count,
        familyRows: count,
      }),
    ),
    dirtyRows: count,
  }),
]);
export const bankScopeRefreshResponseSchema = z.strictObject({
  data: bankScopeRefreshResultSchema,
});
