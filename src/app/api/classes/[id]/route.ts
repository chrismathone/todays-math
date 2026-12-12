/**
 * GET/PATCH/DELETE /api/classes/{id} — 반 단건 조회 · 수정 · 삭제.
 * 대응 계약: src/contracts/class.contract.ts
 * 소유권 검증(존재하지 않으면 404, 타 사용자 소유면 403): src/lib/ownership.ts requireOwnedClass
 */
import type { NextRequest } from "next/server";

import {
  classResponseSchema,
  classUpdateRequestSchema,
} from "@/contracts/class.contract";
import {
  deleteResponseSchema,
  idParamSchema,
} from "@/contracts/common.contract";
import { jsonOk, unauthorizedError, validationError } from "@/lib/apiResponse";
import { operationalClassWhere } from "@/lib/class/operationalClass";
import { db } from "@/lib/db";
import { isRetainedRelationError } from "@/lib/databaseErrors";
import { canManageRoster } from "@/lib/ownerScope";
import { requireOwnedClass } from "@/lib/ownership";
import { serializeClass } from "@/lib/serializers";
import { getSessionUser } from "@/lib/session";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/classes/{id} — 단건 조회
async function handleGet(request: NextRequest, { params }: RouteContext) {
  const session = await getSessionUser();
  if (!session) return unauthorizedError();

  const { id } = await params;
  const idResult = idParamSchema.safeParse({ id });
  if (!idResult.success) return validationError(idResult.error);

  const owned = await requireOwnedClass(id, session, "class:read");
  if (!owned.ok) return owned.response;

  // 지점 목록에 없는 소유 반도 있다. 단건 권한은 유지하고 목록과 같은 운영 조건만 확인한다.
  const operational = await db.class.findFirst({
    where: { id, ...operationalClassWhere() },
    select: { id: true },
  });
  return jsonOk(classResponseSchema, {
    data: { ...serializeClass(owned.data), operational: operational !== null },
  });
}

// PATCH /api/classes/{id} — 반 수정
async function handlePatch(request: NextRequest, { params }: RouteContext) {
  const session = await getSessionUser();
  if (!session) return unauthorizedError();
  if (!canManageRoster(session))
    return Response.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "반 설정은 지점 관리자만 변경할 수 있습니다.",
        },
      },
      { status: 403 },
    );

  const { id } = await params;
  const idResult = idParamSchema.safeParse({ id });
  if (!idResult.success) return validationError(idResult.error);

  const owned = await requireOwnedClass(id, session, "class:manage");
  if (!owned.ok) return owned.response;
  if (owned.data.eywaBindingId)
    return Response.json(
      {
        error: {
          code: "RECORDS_RETAINED",
          message: "연동 명단과 기록은 에이와에서 관리합니다.",
        },
      },
      { status: 409 },
    );

  const body = await request.json().catch(() => undefined);
  const parsed = classUpdateRequestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const updated = await db.class.update({ where: { id }, data: parsed.data });
  return jsonOk(classResponseSchema, { data: serializeClass(updated) });
}

// DELETE /api/classes/{id} — 반 삭제 (cascade: 소속 학생/진도/시험지, schema.prisma 참조)
async function handleDelete(request: NextRequest, { params }: RouteContext) {
  const session = await getSessionUser();
  if (!session) return unauthorizedError();
  if (!canManageRoster(session))
    return Response.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "반 삭제는 지점 관리자만 할 수 있습니다.",
        },
      },
      { status: 403 },
    );

  const { id } = await params;
  const idResult = idParamSchema.safeParse({ id });
  if (!idResult.success) return validationError(idResult.error);

  const owned = await requireOwnedClass(id, session, "class:manage");
  if (!owned.ok) return owned.response;
  if (owned.data.eywaBindingId)
    return Response.json(
      {
        error: {
          code: "RECORDS_RETAINED",
          message: "연동 명단과 기록은 에이와에서 관리합니다.",
        },
      },
      { status: 409 },
    );

  try {
    await db.class.delete({ where: { id } });
  } catch (error) {
    if (isRetainedRelationError(error)) {
      return Response.json(
        {
          error: {
            code: "RECORDS_RETAINED",
            message: "학습 기록이 연결되어 있어 반을 삭제할 수 없습니다.",
          },
        },
        { status: 409 },
      );
    }
    throw error;
  }
  return jsonOk(deleteResponseSchema, { data: { id } });
}

export const GET = withErrorLog("/api/classes/[id]", handleGet);
export const PATCH = withErrorLog("/api/classes/[id]", handlePatch);
export const DELETE = withErrorLog("/api/classes/[id]", handleDelete);
