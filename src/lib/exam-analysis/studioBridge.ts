/**
 * 기출분석 ↔ 문제 추출 양방향(검토서 `mathlab-merge-review-20261204.md` §6 A안 · 원장님 2026-12-07).
 * 브라우저 · 서버 공용 순수 함수 — 화면 없이 정할 수 있는 규칙만 둔다.
 *
 * - 기출분석 시험지 화면의 [문제 추출로 열기]: 그 시험지 원본으로 «문제 추출»을 연다. 결과는 «추출한 자료»
 *   (계정의 `workspace_document`, kind `extraction`). mathlab «문제은행에 추가»는 공용 문제은행 · `mathlab_question`
 *   어느 쪽에도 넣지 않는다.
 * - 문제 추출 단계 띠의 [기출분석 하기]: 이 작업의 파일 전부를 기출분석 «시험지 업로드» 양식에 붙여 연다.
 *   분석은 선생님이 [업로드]를 눌러야 시작한다.
 * - 🔴 두 길 모두 계정의 실제 메뉴(개인 ∩ 지점)에 `studio` 와 `examAnalysis` 가 둘 다 켜졌을 때만 선다
 *   (원장님 «지점마다 온/오프가 다르니까 둘다 온 되는 경우에만»).
 */
import {
  EXAM_ANALYSIS_OPEN,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";
import { examAnalysisAllowed } from "./gate";

/** 기출분석은 한 번에 10개까지 — mathlab `signed-upload-urls` 의 `MAX_FILES_PER_REQUEST`. */
export const EXAM_ANALYSIS_MAX_FILES = 10;

/**
 * 시험지 ↔ «추출한 자료»의 짝 — **마이그레이션 없이 자료 id 로 둔다.**
 * `workspace_document` 의 열쇠는 `(user_id, id)` 이고 id 는 화면이 정한다(새 자료는 `crypto.randomUUID()`).
 * 그래서 시험지에서 연 자료는 id 를 `exam-{시험지 id}` 로 정한다 — 같은 사람이 같은 시험지를 다시 누르면
 * 같은 자료가 열리고, 같은 지점의 다른 강사는 제 자료를 따로 갖는다(자료는 주인 것 · 비공개가 기본).
 * 시험지 행(`mathlab_exam_paper`)은 고치지 않는다 — 고치면 `updated_at` 이 바뀌어 학교 경향 배치가 깬다.
 * 자료를 내 시험지에서 지우면 짝도 같이 사라지고, 다음에 누르면 새로 만든다.
 */
export const EXAM_PAPER_EXTRACTION_PREFIX = "exam-";

/** 시험지 id 꼴 — Prisma `cuid()`(mathlab 에서 복사한 id 도 같은 꼴). 자료 id 규칙(100자 · 영숫자)보다 좁다. */
const PAPER_ID = /^[a-z0-9]{20,40}$/;

/**
 * 두 길이 서는가 — 계정의 실제 메뉴(개인 ∩ 지점)에 «문제 추출»(`studio`)이 있고 기출분석 관문(`examAnalysisAllowed`)을
 * 지날 때만. 기출분석을 열기 전(`EXAM_ANALYSIS_OPEN = false`)에는 최고관리자만 참이다.
 */
export function examAnalysisStudioBridgeOpen(
  account: Pick<AccountAccess, "approvalStatus" | "menus" | "isSuperAdmin"> & {
    id?: string | null;
    branchId?: string | null;
  },
  open: boolean = EXAM_ANALYSIS_OPEN,
): boolean {
  return account.menus.includes("studio") && examAnalysisAllowed(account, open);
}

export function examPaperExtractionId(paperId: string): string | null {
  return PAPER_ID.test(paperId)
    ? `${EXAM_PAPER_EXTRACTION_PREFIX}${paperId}`
    : null;
}

export function examPaperIdOfExtraction(documentId: string): string | null {
  if (!documentId.startsWith(EXAM_PAPER_EXTRACTION_PREFIX)) return null;
  const paperId = documentId.slice(EXAM_PAPER_EXTRACTION_PREFIX.length);
  return PAPER_ID.test(paperId) ? paperId : null;
}

/**
 * `GET /api/exam-analysis/[id]/files` — 시험지 원본의 서명된 읽기 주소(몇 분만 산다 · 저장된 차례 그대로).
 * `name` 은 저장소 키의 끝 칸(`{uuid}.pdf` 따위) — 확장자를 알 만큼만 내고 지점 폴더는 내지 않는다.
 */
export type ExamPaperOriginalsResponse = {
  data: { title: string; files: { url: string; name: string }[] };
};

export interface StudioBridgeSource {
  id: string;
  name: string;
  kind: "image" | "pdf" | "sample";
  /** 가져온 원본 — 예제에는 없다. 계정 저장소에서 되살린 것은 Blob 일 수 있다. */
  original?: Blob;
}

export interface StudioBridgePage {
  sourceId: string;
  page: number;
}

/**
 * 문제 추출 → 기출분석: 넘길 파일(«이 작업의 파일 전부» — 사진 여러 장 = 한 시험지).
 * 차례는 쪽 순서에서 그 파일이 처음 나오는 자리다(뺀 쪽도 차례에는 든다 — 파일은 하나다).
 * 쪽 순서에 없는 파일은 가져온 차례로 뒤에 붙인다. 열 개를 넘어도 자르지 않는다 —
 * 무엇을 뺄지는 업로드 양식에서 선생님이 고른다(양식이 열 개 상한을 알린다).
 */
export function studioFilesForExamAnalysis(
  sources: readonly StudioBridgeSource[],
  pageOrder: readonly StudioBridgePage[],
): File[] {
  const first = new Map<string, number>();
  pageOrder.forEach((page, index) => {
    if (!first.has(page.sourceId)) first.set(page.sourceId, index);
  });
  return sources
    .map((source, index) => ({ source, index }))
    .filter(({ source }) => source.kind !== "sample" && source.original)
    .sort(
      (a, b) =>
        (first.get(a.source.id) ?? pageOrder.length + a.index) -
        (first.get(b.source.id) ?? pageOrder.length + b.index),
    )
    .map(({ source }) => asFile(source.original!, source.name));
}

function asFile(blob: Blob, name: string): File {
  return blob instanceof File && blob.name === name
    ? blob
    : new File([blob], name, { type: blob.type });
}

/** 기출분석이 받는 형식(mathlab `ALLOWED_EXTENSIONS` · `FILE_EXTENSIONS`) — 문제 추출도 다 연다. */
const EXTENSION_OF_TYPE: Readonly<Record<string, string>> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const TYPE_OF_EXTENSION: Readonly<Record<string, string>> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const TITLE_MAX = 120;

function fileTitle(title: string): string {
  const cleaned = title
    // 파일 이름에 못 쓰는 글자 · 제어 문자
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, TITLE_MAX)
    .trim();
  return cleaned || "기출 시험지";
}

/**
 * 기출분석 → 문제 추출: 시험지 원본(비공개 버킷에서 읽은 것)을 문제 추출이 여는 파일로.
 * 이름은 시험지 제목 — 문제 추출의 «추출한 자료» 이름이 첫 파일 이름을 따른다. 여러 장이면 « (1)» « (2)» 를
 * 붙인다(mathlab 파일명 해석이 괄호 꼬리를 떼므로, 이 파일로 다시 [기출분석 하기]를 눌러도 제목이 그대로 읽힌다).
 * 형식은 저장소가 알려 준 것, 없으면 키의 확장자.
 */
export function examPaperStudioFiles(
  title: string,
  originals: readonly { blob: Blob; key: string }[],
): File[] {
  const base = fileTitle(title);
  return originals.map(({ blob, key }, index) => {
    const keyExtension = /\.([A-Za-z0-9]+)$/.exec(key)?.[1]?.toLowerCase();
    const type =
      (EXTENSION_OF_TYPE[blob.type] ? blob.type : undefined) ??
      (keyExtension ? TYPE_OF_EXTENSION[keyExtension] : undefined) ??
      blob.type;
    const extension =
      EXTENSION_OF_TYPE[type] ??
      (keyExtension && /^[a-z0-9]{1,5}$/.test(keyExtension)
        ? keyExtension
        : "");
    const suffix = originals.length > 1 ? ` (${index + 1})` : "";
    return new File(
      [blob],
      `${base}${suffix}${extension ? `.${extension}` : ""}`,
      { type },
    );
  });
}
