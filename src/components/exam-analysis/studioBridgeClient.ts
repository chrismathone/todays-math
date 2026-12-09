import {
  examPaperStudioFiles,
  type ExamPaperOriginalsResponse,
} from "@/lib/exam-analysis/studioBridge";

/**
 * 기출분석 → 문제 추출(검토서 §6 A안 · 원장님 2026-12-07): 시험지 원본을 «문제 추출»이 여는 파일로 가져온다.
 * 서버가 보이는 범위 안에서 낸 서명된 읽기 주소(`GET /api/exam-analysis/[id]/files`)를 저장된 차례대로 읽는다.
 * 한 장이라도 못 읽으면 실패로 알린다 — 한 장이 빠진 시험지로 «추출한 자료»를 만들지 않는다.
 */
const FAILED = "시험지 원본을 불러오지 못했습니다.";

export async function loadExamPaperStudioFiles(
  paperId: string,
  fetchImpl: typeof fetch = fetch,
  /** 과목 API 의 뿌리 — 수학 `/api/exam-analysis` · 영어 `/api/exam-analysis/english`(2026-12-08) */
  api = "/api/exam-analysis",
): Promise<File[]> {
  let response: Response;
  let body: unknown = null;
  try {
    response = await fetchImpl(`${api}/${encodeURIComponent(paperId)}/files`, {
      cache: "no-store",
    });
    body = await response.json().catch(() => null);
  } catch {
    throw new Error(FAILED);
  }
  if (!response.ok) {
    const message = (body as { error?: { message?: unknown } } | null)?.error
      ?.message;
    throw new Error(typeof message === "string" && message ? message : FAILED);
  }
  const data = (body as ExamPaperOriginalsResponse | null)?.data;
  if (!data || !Array.isArray(data.files) || !data.files.length)
    throw new Error(FAILED);
  const originals: { blob: Blob; key: string }[] = [];
  for (const file of data.files) {
    try {
      // 서명 주소는 저장소(다른 출처)다 — 쿠키 · 이 화면의 주소를 싣지 않는다.
      const read = await fetchImpl(file.url, {
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!read.ok) throw new Error(FAILED);
      originals.push({ blob: await read.blob(), key: file.name });
    } catch {
      throw new Error(FAILED);
    }
  }
  return examPaperStudioFiles(data.title, originals);
}
