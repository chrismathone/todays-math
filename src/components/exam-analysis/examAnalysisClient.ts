import type {
  ExamPaperCreateRequest,
  ExamPaperDetail,
  ExamPaperListResponse,
  ExamQuestionPatch,
  ExamUploadUrlResponse,
} from "@/contracts/examAnalysis.contract";
import type { ExamStats } from "@/lib/exam-analysis/shared/exam-stats";

/** 기출분석 화면 → `/api/exam-analysis/**`. 실패하면 서버 문장을 그대로 던진다(D-08 — 사무적 문장은 서버가 정한다). */
export class ExamRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ExamRequestError";
  }
}

const FALLBACK = "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";

/** 공용 요청 — 관리 콘솔 «기출분석 관리»(`admin/adminClient.ts`)도 이것을 쓴다 */
export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: init?.body ? { "content-type": "application/json" } : undefined,
  });
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "error" in body
        ? (body as { error?: { message?: unknown } }).error?.message
        : null;
    throw new ExamRequestError(
      typeof message === "string" && message ? message : FALLBACK,
      response.status,
    );
  }
  return body as T;
}
const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

export type ExamListParams = {
  page: number;
  grade?: string;
  status?: string;
  commentary?: string;
  teacherId?: string;
  q?: string;
};

export function listExamPapers(params: ExamListParams) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== "") search.set(key, String(value));
  return call<ExamPaperListResponse>(`/api/exam-analysis?${search}`);
}

export async function readExamPaper(id: string) {
  return (
    await call<{ data: ExamPaperDetail }>(
      `/api/exam-analysis/${encodeURIComponent(id)}`,
    )
  ).data;
}

export async function saveExamStats(id: string, examStats: ExamStats | null) {
  return (
    await call<{ data: ExamPaperDetail }>(
      `/api/exam-analysis/${encodeURIComponent(id)}`,
      json("PATCH", { examStats }),
    )
  ).data;
}

export function deleteExamPaper(id: string) {
  return call<unknown>(`/api/exam-analysis/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function analyzeExamPaper(id: string) {
  return call<{ data: { analysisId: string } }>(
    `/api/exam-analysis/${encodeURIComponent(id)}/analyze`,
    { method: "POST" },
  );
}

export function patchExamQuestion(
  id: string,
  questionNumber: string,
  patch: ExamQuestionPatch,
) {
  return call<unknown>(
    `/api/exam-analysis/${encodeURIComponent(id)}/questions/${encodeURIComponent(questionNumber)}`,
    json("PATCH", patch),
  );
}

export type ExamSchoolHit = {
  id: string;
  name: string;
  schoolType: string | null;
  regionName: string | null;
  district: string | null;
};
export async function searchExamSchools(q: string, type?: string) {
  const search = new URLSearchParams({ q });
  if (type) search.set("type", type);
  return (
    await call<{ data: ExamSchoolHit[] }>(
      `/api/exam-analysis/school-search?${search}`,
    )
  ).data;
}

/** 올리기: 서명 주소 → 파일마다 PUT → 시험지 행. 시험지 id 를 돌려준다. */
export async function uploadExamPaper(
  files: readonly File[],
  meta: Omit<ExamPaperCreateRequest, "fileKeys">,
  onStep?: (step: "sign" | "upload" | "create", done?: number) => void,
) {
  onStep?.("sign");
  const signed = await call<ExamUploadUrlResponse>(
    "/api/exam-analysis/signed-upload-urls",
    json("POST", {
      files: files.map((f) => ({ name: f.name, type: f.type, size: f.size })),
    }),
  );
  for (const [i, file] of files.entries()) {
    onStep?.("upload", i);
    const slot = signed.data[i]!;
    const put = await fetch(slot.uploadUrl, {
      method: "PUT",
      headers: { "content-type": slot.contentType },
      body: file,
    });
    if (!put.ok)
      throw new ExamRequestError(
        "파일을 올리지 못했습니다. 잠시 후 다시 시도해 주세요.",
        put.status,
      );
  }
  onStep?.("create");
  const created = await call<{ data: { id: string } }>(
    "/api/exam-analysis",
    json("POST", { ...meta, fileKeys: signed.data.map((s) => s.key) }),
  );
  return created.data.id;
}
