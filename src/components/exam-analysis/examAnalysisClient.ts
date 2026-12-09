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

/**
 * 과목의 API 뿌리 — 수학은 `/api/exam-analysis`, 오늘 영어 «기출분석»(2026-12-08)은 `/api/exam-analysis/english`.
 * 목록 · 시험지 한 장 · 지우기 · 분석 · 교정 · 만들기만 과목을 가른다(서명 올리기 주소 · 학교 찾기는 같이 쓴다).
 */
export const MATH_EXAM_API = "/api/exam-analysis";
export const ENGLISH_EXAM_API = "/api/exam-analysis/english";

export type ExamListParams = {
  page: number;
  grade?: string;
  status?: string;
  commentary?: string;
  teacherId?: string;
  q?: string;
};

export function listExamPapers(params: ExamListParams, api = MATH_EXAM_API) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== "") search.set(key, String(value));
  return call<ExamPaperListResponse>(`${api}?${search}`);
}

export async function readExamPaper(id: string, api = MATH_EXAM_API) {
  return (
    await call<{ data: ExamPaperDetail }>(`${api}/${encodeURIComponent(id)}`)
  ).data;
}

export async function saveExamStats(
  id: string,
  examStats: ExamStats | null,
  api = MATH_EXAM_API,
) {
  return (
    await call<{ data: ExamPaperDetail }>(
      `${api}/${encodeURIComponent(id)}`,
      json("PATCH", { examStats }),
    )
  ).data;
}

export function deleteExamPaper(id: string, api = MATH_EXAM_API) {
  return call<unknown>(`${api}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function analyzeExamPaper(id: string, api = MATH_EXAM_API) {
  return call<{ data: { analysisId: string } }>(
    `${api}/${encodeURIComponent(id)}/analyze`,
    { method: "POST" },
  );
}

export function patchExamQuestion(
  id: string,
  questionNumber: string,
  patch: ExamQuestionPatch,
  api = MATH_EXAM_API,
) {
  return call<unknown>(
    `${api}/${encodeURIComponent(id)}/questions/${encodeURIComponent(questionNumber)}`,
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
  api = MATH_EXAM_API,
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
    api,
    json("POST", { ...meta, fileKeys: signed.data.map((s) => s.key) }),
  );
  return created.data.id;
}

// ── 총평 · 블로그용 총평지(ea-commentary — mathlab 의 켜진 길 그대로) ──

/** 총평 만들기 — 응답 본문은 그대로 돌려준다(성패는 `readCommentaryOutcome` 이 읽는다) */
export function generateCommentary(
  id: string,
  body: {
    forceRegenerate: boolean;
    includeNearby: boolean;
    includeYearCompare: boolean;
  },
) {
  return call<unknown>(
    `/api/exam-analysis/${encodeURIComponent(id)}/analyze-extended`,
    json("POST", { agents: ["commentary"], ...body }),
  );
}

/**
 * 영어 총평지 만들기 — 영어 주소 하나가 메타 + V3 를 잇달아 만든다(수학 `CommentaryClient` 꼴에 맞췄다 · 비교 토글은 쓰지 않는다).
 */
export function generateEnglishCommentary(
  id: string,
  body: { forceRegenerate: boolean },
) {
  return call<unknown>(
    `${ENGLISH_EXAM_API}/${encodeURIComponent(id)}/commentary`,
    json("POST", { forceRegenerate: body.forceRegenerate }),
  );
}

/** 총평 바탕(메타) 미리 만들기 — 분석이 끝난 뒤 한 번(mathlab `ExamAnalysisClient` 의 ① 단계) */
export function generateCommentaryMetadata(id: string) {
  return call<unknown>(
    `/api/exam-analysis/${encodeURIComponent(id)}/generate-metadata`,
    { method: "POST" },
  );
}

export type ExamNearbyCount = {
  nearbyCount: number;
  yearCount: number;
  nearbySchools: string[];
  years: string[];
};
export async function readNearbyCount(paper: {
  id: string;
  schoolId: string;
  grade: string;
}) {
  const search = new URLSearchParams({
    schoolId: paper.schoolId,
    grade: paper.grade,
    examPaperId: paper.id,
  });
  return (
    await call<{ data: ExamNearbyCount }>(
      `/api/exam-analysis/nearby-count?${search}`,
    )
  ).data;
}

/** 총평 템플릿 · 블로그 그림 · 복사 셈은 과목 주소 뿌리(`api`)를 받는다 — 영어 총평지는 `ENGLISH_EXAM_API` */
export async function readCommentaryTemplate(id: string, api = MATH_EXAM_API) {
  return (
    await call<{ data: { config: unknown; source: "analysis" | "default" } }>(
      `${api}/${encodeURIComponent(id)}/template`,
    )
  ).data;
}

/** 템플릿 저장 — 지점 기본값 칸은 싣지 않는다(리드 2026-12-07 «화면 쪽 저장 요청에서 그 칸을 아예 빼라») */
export async function saveCommentaryTemplate(
  id: string,
  config: unknown,
  api = MATH_EXAM_API,
) {
  return (
    await call<{ data: { config: unknown; source: "analysis" } }>(
      `${api}/${encodeURIComponent(id)}/template`,
      json("PUT", { config }),
    )
  ).data;
}

/** 블로그용 총평지 그림 한 장 올리기 — 공개 주소(실패하면 null) */
export async function uploadBlogSheetImage(
  id: string,
  section: string,
  dataUrl: string,
  api = MATH_EXAM_API,
) {
  try {
    const res = await call<{ data?: { url?: unknown } }>(
      `${api}/${encodeURIComponent(id)}/upload-section-image`,
      json("POST", { section, dataUrl }),
    );
    return typeof res?.data?.url === "string" ? res.data.url : null;
  } catch {
    return null;
  }
}

/** 복사 셈 — 결과를 기다리지 않는다 */
export function countBlogSheetCopy(id: string, api = MATH_EXAM_API) {
  void fetch(`${api}/${encodeURIComponent(id)}/article-copy`, {
    method: "POST",
  }).catch(() => {});
}
