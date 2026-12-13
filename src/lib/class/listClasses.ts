import "server-only";

import {
  classListResponseSchema,
  type ClassEntity,
} from "@/contracts/class.contract";
import { accessibleClassesWhere } from "@/lib/classAccess";
import { operationalClassListWhere } from "@/lib/class/operationalClass";
import {
  CLASS_OWNER_NAME,
  showsClassOwner,
  toClassOwner,
} from "@/lib/class/classOwner";
import { db } from "@/lib/db";
import type { ScopeViewer } from "@/lib/ownerScope";
import { serializeClass } from "@/lib/serializers";

type ClassWithOwnerName = Parameters<typeof serializeClass>[0] & {
  user: { name: string };
};

export function serializeClassWithOwner(
  viewer: ScopeViewer,
  row: ClassWithOwnerName,
) {
  return { ...serializeClass(row), owner: toClassOwner(viewer, row) };
}

/** 반 선택창과 수업 초기 목록에 같은 권한과 페이지 규칙을 적용한다. */
export async function listClasses(
  viewer: ScopeViewer,
  page: number,
  pageSize: number,
  purpose: "current" | "test-source" = "current",
) {
  const accessible = await accessibleClassesWhere(viewer);
  // 교재 편집에서 원본 시험지를 찾을 때는 종강한 출처도 조회한다.
  const scope =
    purpose === "test-source"
      ? accessible
      : operationalClassListWhere(accessible);
  const skip = (page - 1) * pageSize;
  let data: ClassEntity[];
  let total: number;
  if (showsClassOwner(viewer)) {
    // D-132: mine first, then others; createdAt desc within each group.
    const mineWhere = { AND: [{ userId: viewer.id }, scope] };
    const othersWhere = { AND: [{ userId: { not: viewer.id } }, scope] };
    const orderBy = { createdAt: "desc" as const };
    const [mineTotal, othersTotal] = await Promise.all([
      db.class.count({ where: mineWhere }),
      db.class.count({ where: othersWhere }),
    ]);
    const mine =
      skip < mineTotal
        ? await db.class.findMany({
            where: mineWhere,
            skip,
            take: pageSize,
            orderBy,
            include: CLASS_OWNER_NAME,
          })
        : [];
    const room = pageSize - mine.length;
    const others =
      room > 0
        ? await db.class.findMany({
            where: othersWhere,
            skip: Math.max(0, skip - mineTotal),
            take: room,
            orderBy,
            include: CLASS_OWNER_NAME,
          })
        : [];
    data = [...mine, ...others].map((row) =>
      serializeClassWithOwner(viewer, row),
    );
    total = mineTotal + othersTotal;
  } else {
    const [rows, count] = await Promise.all([
      db.class.findMany({
        where: scope,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      db.class.count({ where: scope }),
    ]);
    data = rows.map(serializeClass);
    total = count;
  }
  return classListResponseSchema.parse({
    data,
    meta: { page, pageSize, total },
  });
}
