import "server-only";
/**
 * 수학 학습실 과제의 라우트 처리 — 교사(`/api/math-study/**`, 문지기는 «오늘의 기억» 교사와 같은 `teacherGate` · «srs» 메뉴)와
 * 학생(`/api/learn/math-study/today`). 계약: `src/contracts/mathStudyHomework.contract.ts`. 응답은 전부 no-store.
 */
import { idParamSchema } from "@/contracts/common.contract";
import {
  mathStudyClassesResponseSchema,
  mathStudyHomeworkCreateSchema,
  mathStudyHomeworkListResponseSchema,
  mathStudyHomeworkResponseSchema,
  mathStudyTodayResponseSchema,
} from "@/contracts/mathStudyHomework.contract";
import { sameOriginMutation } from "@/lib/accountAccess";
import { jsonError, jsonOk, validationError } from "@/lib/apiResponse";
import { ClassAccessDenied } from "@/lib/classAccess";
import { crossSiteError, noStore } from "@/lib/learn/accountRoutes";
import { requireStudent } from "@/lib/learn/studentRequest";
import { teacherGate } from "@/lib/math-srs/teacherGate";
import {
  cancelMathStudyHomework,
  createMathStudyHomework,
  listMathStudyClasses,
  listMathStudyHomeworks,
  MathStudyRefusal,
  mathStudyTodayOf,
} from "./service";

function refusalResponse(error: unknown): Response {
  if (error instanceof MathStudyRefusal) {
    const code =
      error.status === 404
        ? "NOT_FOUND"
        : error.status === 403
          ? "FORBIDDEN"
          : error.status === 409
            ? "CONFLICT"
            : "VALIDATION_ERROR";
    return noStore(jsonError(code, error.message, error.status));
  }
  if (error instanceof ClassAccessDenied)
    return noStore(jsonError("FORBIDDEN", error.message, 403));
  throw error;
}

/** GET /api/math-study/classes */
export async function handleMathStudyClasses(
  request: Request,
): Promise<Response> {
  const access = await teacherGate(request);
  if (access.response) return noStore(access.response);
  try {
    return noStore(
      jsonOk(mathStudyClassesResponseSchema, {
        data: await listMathStudyClasses(access.account),
      }),
    );
  } catch (error) {
    return refusalResponse(error);
  }
}

/** GET /api/math-study/homeworks */
export async function handleMathStudyHomeworkList(
  request: Request,
): Promise<Response> {
  const access = await teacherGate(request);
  if (access.response) return noStore(access.response);
  return noStore(
    jsonOk(mathStudyHomeworkListResponseSchema, {
      data: { homeworks: await listMathStudyHomeworks(access.account) },
    }),
  );
}

/** POST /api/math-study/homeworks — 같은 requestId 면 그 과제를 그대로. */
export async function handleMathStudyHomeworkCreate(
  request: Request,
): Promise<Response> {
  if (!sameOriginMutation(request)) return noStore(crossSiteError());
  const access = await teacherGate(request);
  if (access.response) return noStore(access.response);
  const input = mathStudyHomeworkCreateSchema.safeParse(
    await request.json().catch(() => undefined),
  );
  if (!input.success) return noStore(validationError(input.error));
  try {
    return noStore(
      jsonOk(mathStudyHomeworkResponseSchema, {
        data: {
          homework: await createMathStudyHomework(access.account, input.data),
        },
      }),
    );
  } catch (error) {
    return refusalResponse(error);
  }
}

/** POST /api/math-study/homeworks/{id}/cancel — 멱등. */
export async function handleMathStudyHomeworkCancel(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  if (!sameOriginMutation(request)) return noStore(crossSiteError());
  const access = await teacherGate(request);
  if (access.response) return noStore(access.response);
  const parsed = idParamSchema.safeParse(await context.params);
  if (!parsed.success) return noStore(validationError(parsed.error));
  try {
    return noStore(
      jsonOk(mathStudyHomeworkResponseSchema, {
        data: {
          homework: await cancelMathStudyHomework(
            access.account,
            parsed.data.id,
          ),
        },
      }),
    );
  } catch (error) {
    return refusalResponse(error);
  }
}

/** GET /api/learn/math-study/today — 로그인한 학생의 오늘 몫 · 밀린 몫. */
export async function handleMathStudyToday(): Promise<Response> {
  const gate = await requireStudent({ active: true });
  if (gate.response) return noStore(gate.response);
  return noStore(
    jsonOk(mathStudyTodayResponseSchema, {
      data: await mathStudyTodayOf(gate.student.studentId, new Date()),
    }),
  );
}
