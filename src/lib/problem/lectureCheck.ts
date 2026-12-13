import type { Prisma } from "@prisma/client";

/** 강의 확인 문제는 승인된 판을 교재에 고정할 때만 쓴다. 일반 잠금과 달리 변형도 금지한다. */
export const LECTURE_CHECK_PREFIX = "lecture:";

type Provenance = { externalId?: string | null; familyKey?: string | null };
export function isLectureCheck(row: Provenance): boolean {
  return Boolean(
    row.externalId?.startsWith(LECTURE_CHECK_PREFIX) ||
    row.familyKey?.startsWith(LECTURE_CHECK_PREFIX),
  );
}

/** 목록·개수는 행의 두 표지만 검사한다. 변형 생성은 transformOrigin에서 막는다.
 * 고른 문항은 담기·발행 직전에 부모도 확인한다. NULL인 일반 문항은 어느 쪽에서도 남긴다. */
export type BankScope = "list" | "selected";
export function nonLectureProblemWhere(
  scope: BankScope = "selected",
): Prisma.ProblemWhereInput {
  const external = { externalId: { startsWith: LECTURE_CHECK_PREFIX } };
  const family = { familyKey: { startsWith: LECTURE_CHECK_PREFIX } };
  const conditions: Prisma.ProblemWhereInput[] = [
    { OR: [{ externalId: null }, { NOT: external }] },
    { OR: [{ familyKey: null }, { NOT: family }] },
  ];
  // 부모가 있어도 그 외부 키·문항류가 NULL일 수 있다. 부정 안에서 먼저 NULL을 제외한다.
  if (scope === "selected")
    conditions.push({
      NOT: {
        originProblem: {
          OR: [
            { AND: [{ externalId: { not: null } }, external] },
            { AND: [{ familyKey: { not: null } }, family] },
          ],
        },
      },
    });
  return { AND: conditions };
}

/** 교재의 원시 질의도 위 조건과 같다. 바깥 문항의 별칭은 p로 고정한다. */
export const NON_LECTURE_ROW_SQL = `(
  COALESCE(p.external_id, '') NOT LIKE '${LECTURE_CHECK_PREFIX}%'
  AND COALESCE(p.family_key, '') NOT LIKE '${LECTURE_CHECK_PREFIX}%'
)`;
export const NON_LECTURE_PROBLEM_SQL = `(
  ${NON_LECTURE_ROW_SQL}
  AND NOT EXISTS (
    SELECT 1 FROM "problem" parent WHERE parent.id = p.origin_problem_id
      AND (parent.external_id LIKE '${LECTURE_CHECK_PREFIX}%' OR parent.family_key LIKE '${LECTURE_CHECK_PREFIX}%')
  )
)`;
