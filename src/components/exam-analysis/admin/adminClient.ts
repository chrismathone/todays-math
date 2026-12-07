import type { BranchListResponse } from "@/contracts/branchAdmin.contract";
import type { ExamUploadItem } from "@/lib/exam-analysis/admin/examUploads";
import type {
  CategoricalFieldSummary,
  NumericFieldSummary,
  RecentCorrection,
  correctionLogSummary,
  patternDiagnostics,
} from "@/lib/exam-analysis/admin/evolution";
import type { ReferenceItem } from "@/lib/exam-analysis/admin/references";
import type {
  ActivityEvent,
  TeacherUsageRow,
} from "@/lib/exam-analysis/admin/teacherUsage";
import type { CalibrationStats } from "@/lib/exam-analysis/calibration";

import { call } from "../examAnalysisClient";

/**
 * 관리 콘솔 «기출분석 관리» → `/api/admin/exam-analysis/**`(최고관리자).
 * 부르는 차례 · 묻는 값은 mathlab `exam-analysis/admin` · `admin/{schools,exam-uploads,evolution}` 화면 그대로.
 * 실패하면 서버 문장을 그대로 던진다(`ExamRequestError` — 기출분석 화면과 같은 요청 함수).
 */

const BASE = "/api/admin/exam-analysis";
const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
const enc = encodeURIComponent;

/* ── 레퍼런스 ── */

export type ReferenceStats = {
  pending: number;
  approved: number;
  rejected: number;
};

export async function readReferenceStats() {
  return (
    await call<{ data: ReferenceStats & { total: number } }>(
      `${BASE}/question-references?mode=stats`,
    )
  ).data;
}
export async function listPendingReferences() {
  return (
    await call<{ data: ReferenceItem[] }>(
      `${BASE}/question-references?reviewStatus=pending&limit=50`,
    )
  ).data;
}
export async function reviewReference(
  id: string,
  body:
    | { reviewStatus: "approved" }
    | { reviewStatus: "rejected"; reviewNote: string },
) {
  await call(`${BASE}/question-references/${enc(id)}`, json("PATCH", body));
}

/* ── 피드백 / 학습 ── */

export type FeedbackItem = {
  id: string;
  examPaperId: string | null;
  questionNumber: number | null;
  feedbackType: string;
  comment: string | null;
  status: string;
  createdAt: string;
};
export type LearnedPattern = {
  id: string;
  subject: string;
  patternType: string;
  description: string;
  confidence: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export async function listFeedback() {
  return (await call<{ data: FeedbackItem[] }>(`${BASE}/feedback`)).data;
}
export async function listLearnedPatterns() {
  return (
    await call<{ data: LearnedPattern[] }>(
      `${BASE}/learned-patterns?subject=MATH`,
    )
  ).data;
}
export async function runPatternLearning() {
  return (
    await call<{
      data: {
        patternsCreated: number;
        feedbacksProcessed: number;
        message?: string;
      };
    }>(`${BASE}/learned-patterns?action=analyze`, json("POST"))
  ).data;
}
export async function setPatternActive(id: string, isActive: boolean) {
  await call(
    `${BASE}/learned-patterns/${enc(id)}`,
    json("PATCH", { isActive }),
  );
}

/* ── 난이도 보정 ── */

export async function readCalibrationStats() {
  return (await call<{ data: CalibrationStats }>(`${BASE}/calibration/stats`))
    .data;
}
export async function recomputeCalibration() {
  return (
    await call<{ data: { appliedBuckets: number } }>(
      `${BASE}/calibration/recompute`,
      json("POST"),
    )
  ).data;
}

/* ── 강사 ── */

export type BranchOption = { id: string; name: string };

/** 지점 고르기 — 지점 관리 목록(`/api/admin/branches`)의 이름만 */
export async function listBranchOptions(): Promise<BranchOption[]> {
  const body = await call<BranchListResponse>("/api/admin/branches");
  return body.data.map((b) => ({ id: b.id, name: b.name }));
}
export async function listTeacherUsage(branchId: string) {
  return (
    await call<{ data: TeacherUsageRow[] }>(
      `${BASE}/teacher-usage?branchId=${enc(branchId)}`,
    )
  ).data;
}
export async function readTeacherLog(teacherId: string) {
  return (
    await call<{
      data: {
        teacher: { id: string; username: string; name: string };
        events: ActivityEvent[];
      };
    }>(`${BASE}/teacher-usage/${enc(teacherId)}/log`)
  ).data;
}
/**
 * 분석자 표시 이름 — 계정 관리의 고치기(`/api/admin/users/[id]` PATCH)를 그대로 쓴다.
 * 그 길이 «다른 관리자가 바꿨다»를 `expectedUpdatedAt` 으로 막고 감사 기록을 남긴다.
 */
export async function renameTeacher(
  id: string,
  name: string,
  expectedUpdatedAt: string,
) {
  return (
    await call<{ data: { name: string; updatedAt: string } }>(
      `/api/admin/users/${enc(id)}`,
      json("PATCH", { name, expectedUpdatedAt }),
    )
  ).data;
}

/* ── 업로드 정리 ── */

export async function listExamUploads() {
  // 전체를 받아 화면에서 거르고 줄 세운다(원본 그대로 — 관리 자료 규모상 충분)
  const body = await call<{ data: ExamUploadItem[]; branches: BranchOption[] }>(
    `${BASE}/exam-uploads?page=1&limit=1000`,
  );
  return { items: body.data, branches: body.branches };
}
export async function deleteExamUploads(ids: readonly string[]) {
  return (
    await call<{ data: { deleted: number; skipped: number } }>(
      `${BASE}/exam-uploads`,
      json("DELETE", { ids }),
    )
  ).data;
}

/* ── 학교 ── */

export type SchoolItem = {
  id: string;
  schoolCode: string | null;
  name: string;
  schoolType: string;
  regionCode: string | null;
  regionName: string | null;
  city: string;
  district: string;
  address: string | null;
  foundationType: string | null;
  highSchoolType: string | null;
  nearbyGroupId: string | null;
  zoneId: string | null;
  examCount: number;
  examLabels: string[];
};
export type SchoolStats = {
  byType: { type: string; count: number }[];
  zoneMatched: number;
  total: number;
};
export type SchoolListParams = {
  page: number;
  limit: number;
  search?: string;
  region?: string;
  type?: string;
  foundation?: string;
};
export async function listSchools(params: SchoolListParams) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== "") search.set(key, String(value));
  const body = await call<{
    data: SchoolItem[];
    meta: { page: number; limit: number; total: number };
    stats: SchoolStats | null;
  }>(`${BASE}/schools?${search}`);
  return { items: body.data, total: body.meta.total, stats: body.stats };
}

export type NearbySchool = {
  id: string;
  name: string;
  schoolType: string;
  district: string | null;
  address: string | null;
  foundationType: string | null;
  highSchoolType: string | null;
  distance: number;
  examLabels: string[];
  sameDistrict: boolean;
};
export type NearbyResult = {
  data: NearbySchool[];
  center: {
    id: string;
    name: string;
    district: string | null;
    examLabels?: string[];
  };
  /** 0 = 묶음, 1~4 = GPS 넓히기 단계 */
  stage?: number;
  groupId?: string;
  sameDistrictCount?: number;
  message?: string;
};
export function readNearbySchools(schoolId: string) {
  return call<NearbyResult>(`${BASE}/schools?nearbyId=${enc(schoolId)}`);
}
export async function saveSchoolGroup(
  schoolId: string,
  schoolIds: readonly string[],
) {
  return (
    await call<{ data: { groupId: string; count: number } }>(
      `${BASE}/schools`,
      json("POST", { action: "saveGroup", schoolId, schoolIds }),
    )
  ).data;
}
export async function removeSchoolFromGroup(schoolId: string) {
  await call(
    `${BASE}/schools`,
    json("POST", { action: "removeFromGroup", schoolId }),
  );
}
export async function addSchoolToGroup(schoolId: string, groupId: string) {
  await call(
    `${BASE}/schools`,
    json("POST", { action: "addToGroup", schoolId, groupId }),
  );
}

/* ── 품질 지표 ── */

export type EvolutionData = {
  generatedAt: string;
  scale: {
    analyses: number;
    totalQuestions: number;
    examPapers: number;
    schools: number;
  };
  numericFields: NumericFieldSummary[];
  categoricalFields: CategoricalFieldSummary[];
  recentCorrections: RecentCorrection[];
  collected: {
    manualEdits: {
      totalEditedQuestions: number;
      perField: Record<string, number>;
    };
    feedback: {
      total: number;
      byType: Record<string, number>;
      byStatus: Record<string, number>;
      withCorrectionValue: number;
    };
    patterns: ReturnType<typeof patternDiagnostics>;
    references: { total: number; byStatus: Record<string, number> };
  };
  generative: {
    commentaryRuns: number;
    articleRuns: number;
    copyEvents: number;
  };
  correctionLog: ReturnType<typeof correctionLogSummary>;
};
export async function readEvolution() {
  return (await call<{ data: EvolutionData }>(`${BASE}/evolution`)).data;
}
