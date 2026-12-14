import "server-only";
import { generate } from "./examStudy/serve";

import {
  EXAM_STUDY_LIMITS,
  examStudyCourseSchema,
  examStudyGenerateRequestSchema,
  examStudyResolveRequestSchema,
} from "@/contracts/examStudy.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { routeAccessFor } from "@/lib/routeAccess";
import { readStrictJson } from "@/lib/textbook/strictJson";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { attachStudyConcepts } from "@/lib/examStudy/textbookConcepts";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const BODY_LIMITS = {
  maxBytes: EXAM_STUDY_LIMITS.maxRequestBytes,
  maxDepth: 8,
  maxTokens: 1_000,
  maxStringLength: 512,
};

function error(message: string, status: number, code = "VALIDATION_ERROR") {
  return Response.json({ error: { code, message } }, { status, headers });
}

async function authorize(request: Request) {
  const access = await authorizeAccount(request);
  if (access.response) return access.response;
  const account = access.account!;
  const path = new URL(request.url).pathname;
  if (
    account.role !== "director" ||
    routeAccessFor(account.role, request.method, path) !== "allow" ||
    !accountRouteAllowed(account, request.method, path)
  ) {
    return error("기출 대비 연습을 사용할 권한이 없습니다.", 403, "FORBIDDEN");
  }
  return null;
}

export { generate };

export async function examStudyCatalog(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  if (
    [...params.keys()].some((key) => key !== "course") ||
    params.getAll("course").length > 1
  )
    return error("조회할 학년·과목을 확인해 주세요.", 400);
  const course = params.get("course");
  const parsed =
    course === null ? null : examStudyCourseSchema.safeParse(course);
  if (parsed && !parsed.success)
    return error("지원하지 않는 학년·과목입니다.", 400);
  const catalog = await loadStudyCatalog(
    parsed?.success ? parsed.data : undefined,
  );
  return Response.json(
    {
      data: attachStudyConcepts(
        catalog,
        (grade) => getConceptBlankCoreGradeBank(grade).concepts,
      ),
    },
    { headers },
  );
}

export async function createExamStudy(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await readStrictJson(request, BODY_LIMITS);
  } catch {
    return error("생성 요청의 형식과 크기를 확인해 주세요.", 400);
  }
  const parsed = examStudyGenerateRequestSchema.safeParse(body);
  if (!parsed.success)
    return error("학년·유형·문항 수와 응답 형식을 확인해 주세요.", 400);
  try {
    return Response.json(
      { data: await generate(request, parsed.data) },
      { headers },
    );
  } catch {
    return error(
      "요청한 범위를 만들 수 없습니다. 학교·유형·형식 조건을 확인해 주세요.",
      422,
    );
  }
}

export async function resolveExamStudy(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await readStrictJson(request, BODY_LIMITS);
  } catch {
    return error("출력 확인 요청의 형식과 크기를 확인해 주세요.", 400);
  }
  const parsed = examStudyResolveRequestSchema.safeParse(body);
  if (!parsed.success)
    return error("출력할 연습 문항을 다시 확인해 주세요.", 400);
  try {
    const current = await generate(request, parsed.data.recipe);
    if (
      current.digest !== parsed.data.expectedDigest ||
      current.deliveredCount === 0 ||
      current.status === "unavailable"
    )
      return error(
        "문항이나 지원 범위가 바뀌었습니다. 다시 만든 뒤 출력해 주세요.",
        409,
        "CONFLICT",
      );
    return Response.json(
      {
        data: {
          digest: current.digest,
          deliveredCount: current.deliveredCount,
        },
      },
      { headers },
    );
  } catch {
    return error(
      "출력할 문항을 확인하지 못했습니다. 다시 만든 뒤 출력해 주세요.",
      409,
      "CONFLICT",
    );
  }
}
