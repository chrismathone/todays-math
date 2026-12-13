import {
  scanRecordChoicesSchema,
  scanRecordsPageSchema,
  scanRecordSummarySchema,
  type ScanRecordChoices,
  type ScanRecordsPage,
  type ScanRecordsQuery,
  type ScanRecordSummary,
} from "@/contracts/conceptBlankScanRecords.contract";
import {
  SCAN_REVIEW_BASIS_HEADER,
  SCAN_ASSIGNMENT_HEADER,
} from "@/contracts/conceptBlankScanApi.contract";
import { ScanRequestError } from "@/components/concept-blank/scan/api";

/**
 * 채점 기록의 목록 · 고르기 · 요약 상세 — 화면은 이 셋만 안다(시험에서는 가짜로 바꿔 끼운다).
 * `full` 답안은 기존 `scanSource` 로 연다. `summary` 답안은 문항별 판정만 읽는 요약 상세로.
 */
export type ScanRecordsSource = {
  list(query: ScanRecordsQuery, signal?: AbortSignal): Promise<ScanRecordsPage>;
  choices(
    query: { kind: "class" | "student" | "sheet"; classId?: string; q: string },
    signal?: AbortSignal,
  ): Promise<ScanRecordChoices>;
  summary(
    id: string,
    query: { classId?: string },
    signal?: AbortSignal,
  ): Promise<ScanRecordSummary>;
};

async function get<T>(
  path: string,
  params: Record<string, string | number | undefined>,
  parse: (value: unknown) => T,
  signal?: AbortSignal,
) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== "") search.set(key, String(value));
  const qs = search.toString();
  const response = await fetch(qs ? `${path}?${qs}` : path, {
    credentials: "same-origin",
    cache: "no-store",
    signal,
    // 요약 상세의 표지를 읽는다 — 묻지 않는 옛 화면에는 서버가 그 전 꼴로 낸다.
    headers: { [SCAN_ASSIGNMENT_HEADER]: "1", [SCAN_REVIEW_BASIS_HEADER]: "1" },
  });
  // 사진 채점 API 의 봉투 — `{ data }` · `{ error: { message } }`(`scan/http.ts`).
  const body = (await response.json().catch(() => null)) as {
    data?: unknown;
    error?: { message?: unknown };
  } | null;
  if (!response.ok)
    throw new ScanRequestError(
      typeof body?.error?.message === "string"
        ? body.error.message
        : "기록을 불러오지 못했습니다.",
      response.status,
    );
  try {
    return parse(body?.data);
  } catch {
    throw new ScanRequestError(
      "기록 응답을 확인해야 합니다. 새로고침해 주세요.",
      502,
    );
  }
}

export const scanRecordsSource: ScanRecordsSource = {
  list: (query, signal) =>
    get(
      "/api/concept-blank/scan/submissions",
      {
        by: query.by,
        studentId: query.by === "sheet" ? undefined : query.studentId,
        printedSheetId:
          query.by === "student" ? undefined : query.printedSheetId,
        classId: query.classId,
        from: query.from,
        to: query.to,
        cursor: query.cursor,
        limit: query.limit,
      },
      (value) => scanRecordsPageSchema.parse(value),
      signal,
    ),
  choices: (query, signal) =>
    get(
      "/api/concept-blank/scan/records/choices",
      query,
      (value) => scanRecordChoicesSchema.parse(value),
      signal,
    ),
  summary: (id, query, signal) =>
    get(
      `/api/concept-blank/scan/submissions/${encodeURIComponent(id)}/summary`,
      { classId: query.classId },
      (value) => scanRecordSummarySchema.parse(value),
      signal,
    ),
};
