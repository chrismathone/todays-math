import type { Prisma } from "@prisma/client";

import { EXAM_NO_BRANCH_LABEL, examBranchIdOfKey } from "../noBranch";

/**
 * 업로드 정리 — mathlab `admin/exam-uploads`(화면 · API). 최고관리자가 모든 지점의 시험지 업로드를
 * 대조 · 정리한다. 원본은 전부(1,000건)를 받아 브라우저에서 거르고 정렬했다 — 그 계산이 여기 있다.
 * 지점 없는 최고관리자가 올린 시험지(원장님 2026-12-08)는 지점 칸이 null · 이름은 «지점 없음» · 거르기 값은 `none`.
 */

export type UploadStatus = "PENDING" | "ANALYZING" | "COMPLETED" | "FAILED";

/** 원본 STATUS_LABEL 의 글 (색은 화면이 정한다) */
export const UPLOAD_STATUS_LABEL: Record<UploadStatus, string> = {
  PENDING: "대기",
  ANALYZING: "분석중",
  COMPLETED: "완료",
  FAILED: "실패",
};

/** 화면이 받는 한 줄(원본 응답 + 지점 이름) */
export interface ExamUploadItem {
  id: string;
  title: string;
  schoolName: string | null;
  grade: string | null;
  subject: string | null;
  status: string;
  createdAt: string;
  teacher: { id: string; name: string; email: string } | null;
  /** null = «지점 없음»(지점 없는 최고관리자가 올린 시험지) */
  branchId: string | null;
  branchName: string;
  school: { id: string; name: string } | null;
  analyses: {
    id: string;
    totalQuestions: number | null;
    analyzedAt: string | null;
  }[];
}

/**
 * 학교 매핑 상태 — 학교 DB 와 이어졌으면(GPS · 주변 학교 비교 가능) 매핑됨, 이름만 있으면 미매핑,
 * 둘 다 없으면 미지정(원본 주석 그대로).
 */
export type MapState = "mapped" | "unmapped" | "none";
export function mapStateOf(i: {
  school: { id: string } | null;
  schoolName: string | null;
}): MapState {
  if (i.school) return "mapped";
  if (i.schoolName) return "unmapped";
  return "none";
}

export function mapCounts(items: readonly ExamUploadItem[]) {
  let mapped = 0;
  let unmapped = 0;
  for (const i of items) {
    const s = mapStateOf(i);
    if (s === "mapped") mapped++;
    else if (s === "unmapped") unmapped++;
  }
  return { mapped, unmapped };
}

export type UploadSortKey =
  | "title"
  | "branch"
  | "teacher"
  | "school"
  | "status"
  | "questions"
  | "createdAt";

export interface UploadFilters {
  search: string;
  /** '' 전체 · 지점 id · `none`(«지점 없음») */
  branchId: string;
  status: string;
  grade: string;
  /** '' | 'mapped' | 'unmapped' */
  map: string;
}

function sortValue(i: ExamUploadItem, key: UploadSortKey): string | number {
  switch (key) {
    case "title":
      return i.title ?? "";
    case "branch":
      return i.branchName ?? "";
    case "teacher":
      return i.teacher?.name ?? "";
    case "school":
      return i.school?.name ?? i.schoolName ?? "";
    case "status":
      return i.status ?? "";
    case "questions":
      return i.analyses[0]?.totalQuestions ?? -1;
    case "createdAt":
      return new Date(i.createdAt).getTime();
  }
}

export function filterAndSortUploads(
  items: readonly ExamUploadItem[],
  f: UploadFilters,
  sort: { key: UploadSortKey; dir: "asc" | "desc" },
): ExamUploadItem[] {
  const q = f.search.trim().toLowerCase();
  const list = items.filter(
    (i) =>
      (!q ||
        i.title?.toLowerCase().includes(q) ||
        (i.school?.name ?? i.schoolName ?? "").toLowerCase().includes(q) ||
        (i.teacher?.name ?? "").toLowerCase().includes(q)) &&
      (!f.branchId || i.branchId === examBranchIdOfKey(f.branchId)) &&
      (!f.status || i.status === f.status) &&
      (!f.grade || i.grade === f.grade) &&
      (!f.map || mapStateOf(i) === f.map),
  );
  const dir = sort.dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    const va = sortValue(a, sort.key);
    const vb = sortValue(b, sort.key);
    if (typeof va === "number" && typeof vb === "number")
      return (va - vb) * dir;
    return String(va).localeCompare(String(vb), "ko") * dir;
  });
}

/** 학년 고르기 칸 — 자료에 있는 값만 */
export function uploadGradeOptions(items: readonly ExamUploadItem[]): string[] {
  return Array.from(
    new Set(items.map((i) => i.grade).filter((g): g is string => !!g)),
  ).sort();
}

/** 한 번에 받는 시험지 수의 끝 — 화면은 전부(원본 1,000)를 받아 브라우저에서 거른다 */
export const UPLOAD_LIST_MAX = 1000;

function intOr(raw: string | null, fallback: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}

/** GET — 지점(`none` 이면 «지점 없음» 시험지) · 검색(제목 · 학교 · 선생님 이름) */
export function uploadListQuery(params: URLSearchParams) {
  const where: Prisma.MathlabExamPaperWhereInput = {};
  const branchId = params.get("branchId");
  const search = params.get("search");
  if (branchId) where.branchId = examBranchIdOfKey(branchId);
  if (search)
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { schoolName: { contains: search, mode: "insensitive" } },
      { teacher: { name: { contains: search, mode: "insensitive" } } },
    ];
  const page = Math.max(1, intOr(params.get("page"), 1));
  const limit = Math.min(
    UPLOAD_LIST_MAX,
    Math.max(1, intOr(params.get("limit"), 20)),
  );
  return { where, page, limit, skip: (page - 1) * limit };
}

/** DB 한 줄(시험지 + 선생님 · 학교 · 최신 분석 하나) */
export interface UploadRow {
  id: string;
  title: string;
  schoolName: string | null;
  grade: string | null;
  subject: string | null;
  status: string;
  createdAt: Date;
  branchId: string | null;
  fileUrls?: string | null;
  teacher: { id: string; name: string; email: string } | null;
  school: { id: string; name: string } | null;
  analyses: {
    id: string;
    totalQuestions: number | null;
    analyzedAt: Date | null;
  }[];
}

/** 화면 줄 — 지점 이름을 붙인다. 원본 파일 주소(file_urls)는 내보내지 않는다 */
export function mapUploadRows(
  rows: readonly UploadRow[],
  branches: readonly { id: string; name: string }[],
): ExamUploadItem[] {
  const branchName = new Map(branches.map((b) => [b.id, b.name]));
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    schoolName: r.schoolName,
    grade: r.grade,
    subject: r.subject,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    teacher: r.teacher,
    branchId: r.branchId,
    branchName:
      r.branchId === null
        ? EXAM_NO_BRANCH_LABEL
        : (branchName.get(r.branchId) ?? r.branchId),
    school: r.school,
    analyses: r.analyses.map((a) => ({
      id: a.id,
      totalQuestions: a.totalQuestions,
      analyzedAt: a.analyzedAt ? a.analyzedAt.toISOString() : null,
    })),
  }));
}
