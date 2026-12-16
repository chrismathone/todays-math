import "server-only";
import type { ClassCreateRequest } from "@/contracts/class.contract";
import { planCreateData } from "@/lib/daily/progressPlanStore";
import { db } from "@/lib/db";
import { canManageRoster, type ScopeViewer } from "@/lib/ownerScope";

export async function createClass(
  actor: ScopeViewer,
  input: ClassCreateRequest,
  id?: string,
) {
  if (!canManageRoster(actor)) throw new Error("지점관리 권한이 필요합니다.");
  const { name, grade, defaultProblemCount, difficultyRatio, progressPlan } =
    input;
  const data = {
    ...(id ? { id } : {}),
    userId: actor.id,
    branchId: actor.branchId ?? null,
    name,
    grade,
    defaultProblemCount,
    difficultyRatio,
  };
  if (!progressPlan) return db.class.create({ data });
  return db.$transaction(async (tx) => {
    const cls = await tx.class.create({ data });
    await tx.progressPlan.create({
      data: planCreateData({ classId: cls.id, studentId: null }, progressPlan),
    });
    return cls;
  });
}
