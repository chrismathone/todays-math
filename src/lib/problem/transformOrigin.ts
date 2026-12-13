import { Prisma, type Problem } from "@prisma/client";
import { forbiddenError, jsonError } from "@/lib/apiResponse";
import { db } from "@/lib/db";
import {
  type OwnershipResult,
  requireAccessibleProblem,
} from "@/lib/ownership";
import { type FamilyMainCandidate, pickFamilyMain } from "./familyMainProblem";
import { isLectureCheck, nonLectureProblemWhere } from "./lectureCheck";

type TransformFamilyMember = FamilyMainCandidate & Pick<Problem, "pool">;

async function allowedOrigin(row: Problem): Promise<boolean> {
  if (isLectureCheck(row)) return false;
  if (!row.originProblemId) return true;
  return Boolean(
    await db.problem.findFirst({
      where: { id: row.id, AND: [nonLectureProblemWhere()] },
      select: { id: true },
    }),
  );
}

/** 변형 미리보기와 채택은 요청한 문항과 실제 대표를 모두 검사한다.
 * 일반 잠금은 변형을 허용한다. 강의 확인 문제와 그 자식은 허용하지 않는다.
 * solo: 문항류에도 자식이 있을 수 있어 키가 있으면 대표를 찾는다. */
export async function requireTransformOrigin(
  id: string,
  userId: string,
): Promise<OwnershipResult<Problem>> {
  const asked = await requireAccessibleProblem(id, userId);
  if (!asked.ok) return asked;
  const row = asked.data;
  if (!(await allowedOrigin(row)))
    return { ok: false, response: forbiddenError() };
  if (!row.familyKey?.trim()) return asked;
  // 일반 findMany는 비공개 001을 가려서 공용 002를 대표로 오인한다.
  // 대표 판정용 열만 읽고, 실제 본문은 아래에서 공용 풀 접근 검사를 다시 거친다.
  const siblings = await db.$queryRaw<TransformFamilyMember[]>(
    Prisma.sql`/* transform-family-order */
      SELECT id, unit_id AS "unitId", family_key AS "familyKey", created_at AS "createdAt", pool::text AS pool
      FROM public.problem WHERE unit_id = ${row.unitId}::uuid AND family_key = ${row.familyKey}::text`,
  );
  const main = pickFamilyMain(row, siblings);
  if (main.id === id) return asked;
  // 비공개 대표를 다시 조회하면 공용 풀 경계가 숨겨 404가 된다. 공개된 형제에는 거절 사유만 보낸다.
  if (main.pool === "private")
    return {
      ok: false,
      response: jsonError(
        "FORBIDDEN",
        "이 문항류의 대표 문항이 비공개라 변형할 수 없습니다.",
        403,
      ),
    };
  const origin = await requireAccessibleProblem(main.id, userId);
  if (!origin.ok) return origin;
  if (!(await allowedOrigin(origin.data)))
    return { ok: false, response: forbiddenError() };
  return origin;
}
