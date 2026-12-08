import { z } from "zod";
import type { DocumentWorkflow } from "./workspaceWorkflow.contract";
import type { SheetTag } from "./sheetTag.contract";

export const documentIdSchema = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z0-9_-]+$/);
/**
 * 내 시험지 자료 종류 — 시험지 · 추출한 자료 · 개념 백지(원장님 2026-10-01 «개념 백지를 담아서 내 시험지에 저장», 26 §9 ⑾).
 * «자료»는 이 넷뿐이다 — 내 시험지 · 우리학원 시험지 목록 · 수 · 공유 · 사본 · 관리자 자료 보기가 전부 이 목록만 다룬다.
 */
export const LIBRARY_DOCUMENT_KINDS = [
  "draft",
  "extraction",
  "conceptBlank",
  "arithmeticSheet",
] as const;
export const libraryDocumentKindSchema = z.enum(LIBRARY_DOCUMENT_KINDS);
export type DocumentKind = z.infer<typeof libraryDocumentKindSchema>;
/**
 * 시험지 만들기의 «이름 붙인 출제 조건»(W5 · 원장님 2026-10-16) — 같은 표(`workspace_document`)에 담지만 **자료가 아니다.**
 * 늘 비공개 · 주인만 · 자료 목록 · 수 · 공유 · 사본에 나오지 않는다. 읽고 쓰는 곳은 `/api/studio/exam-conditions` 뿐이다.
 */
export const EXAM_CONDITION_KIND = "examCondition" as const;
/**
 * 시험지 만들기 3단계의 «내 양식»(W6 · 원장님 2026-10-16) — 출제 조건과 같이 같은 표에 담지만 **자료가 아니다.**
 * 늘 비공개 · 주인만 · 자료 목록 · 수 · 공유 · 사본에 나오지 않는다. 읽고 쓰는 곳은 `/api/studio/print-presets` 뿐이다.
 */
export const PRINT_PRESET_KIND = "printPreset" as const;
/**
 * 오늘 영어 «문제 추출»의 자료(2026-12-08 원장님 승인 «영어 작업도 계정에») — 작업(`englishExtraction`)과
 * ④ 시험지(`englishDraft`). 같은 표에 담지만 **수학 자료가 아니다** — 위 `LIBRARY_DOCUMENT_KINDS` 에 넣지 않는다
 * (수학 내 시험지 · 수 · 공유 · 사본 · 관리자 자료 보기에 영어 자료가 섞이지 않는다). 영어 «내 시험지»만 이 둘을
 * 묻는다(`/api/library/documents?product=english`). 저장 꼴은 수학 짝과 같다 — 작업은 «추출한 자료»(`payload.data` ·
 * `payload.assets`), 시험지는 «시험지»(`payload.problems` · `printOptions` · `printMeta` · `workflow`).
 */
export const ENGLISH_DOCUMENT_KINDS = [
  "englishDraft",
  "englishExtraction",
] as const;
export const englishDocumentKindSchema = z.enum(ENGLISH_DOCUMENT_KINDS);
export type EnglishDocumentKind = z.infer<typeof englishDocumentKindSchema>;
export const isEnglishDocumentKind = (
  kind: string,
): kind is EnglishDocumentKind =>
  (ENGLISH_DOCUMENT_KINDS as readonly string[]).includes(kind);
/** 영어 자료의 이름과 차례 — 수학 짝과 같은 낱말(원장님 «좌우 동일한 구성»). */
export const ENGLISH_DOCUMENT_KIND_ENTRIES = [
  { id: "englishDraft", label: "시험지" },
  { id: "englishExtraction", label: "추출한 자료" },
] as const satisfies readonly { id: EnglishDocumentKind; label: string }[];
export function englishDocumentKindLabel(kind: EnglishDocumentKind): string {
  return (
    ENGLISH_DOCUMENT_KIND_ENTRIES.find((entry) => entry.id === kind)?.label ??
    kind
  );
}
/** 영어 자료의 수학 짝 — 여는 길 · 진행 단계 · 이름 상한은 짝과 같다. */
export const ENGLISH_DOCUMENT_PAIR: Readonly<
  Record<EnglishDocumentKind, DocumentKind>
> = { englishDraft: "draft", englishExtraction: "extraction" };
/** 자료 길(`/api/library/documents`)로 저장 · 열기 · 지우기가 닿는 종류 — 수학 자료 넷 + 영어 자료 둘. */
export const STORED_LIBRARY_KINDS = [
  ...LIBRARY_DOCUMENT_KINDS,
  ...ENGLISH_DOCUMENT_KINDS,
] as const;
export type StoredLibraryKind = (typeof STORED_LIBRARY_KINDS)[number];
export const isStoredLibraryKind = (kind: string): kind is StoredLibraryKind =>
  (STORED_LIBRARY_KINDS as readonly string[]).includes(kind);
/** 수학 자료면 그대로, 영어 자료면 그 수학 짝. */
export const pairedDocumentKind = (kind: StoredLibraryKind): DocumentKind =>
  isEnglishDocumentKind(kind) ? ENGLISH_DOCUMENT_PAIR[kind] : kind;
export function storedDocumentKindLabel(kind: StoredLibraryKind): string {
  return isEnglishDocumentKind(kind)
    ? englishDocumentKindLabel(kind)
    : documentKindLabel(kind);
}
/**
 * 표에 저장되는 종류 전부 — 자료 넷 + 영어 자료 둘 + 출제 조건 + 내 양식.
 * 🔴 종류를 더하면 DB CHECK `workspace_document_kind_check` 도 넓힌다 — `workspaceDocumentKindConstraint.test.ts` 가 막는다.
 */
export const documentKindSchema = z.enum([
  ...LIBRARY_DOCUMENT_KINDS,
  ...ENGLISH_DOCUMENT_KINDS,
  EXAM_CONDITION_KIND,
  PRINT_PRESET_KIND,
]);
export type WorkspaceDocumentKind = z.infer<typeof documentKindSchema>;
export const isLibraryDocumentKind = (kind: string): kind is DocumentKind =>
  (LIBRARY_DOCUMENT_KINDS as readonly string[]).includes(kind);
/**
 * 종류의 이름과 화면 차례 — 목록의 종류 칸 · 종류 고르기 · 정보 창 · 저장 창이 전부 여기서 읽는다(2026-10-16 외부 검토 §3).
 * 저장값은 위 자료 넷 그대로다(출제 조건은 자료가 아니라 여기 없다). 자료 종류를 더하면 여기에도 한 줄을 더한다 —
 * `workspaceDocumentKindConstraint.test.ts` 가 막는다.
 */
export const DOCUMENT_KINDS = [
  { id: "draft", label: "시험지" },
  { id: "arithmeticSheet", label: "연산 연습지" },
  { id: "extraction", label: "추출한 자료" },
  { id: "conceptBlank", label: "개념 백지" },
] as const satisfies readonly { id: DocumentKind; label: string }[];
export function documentKindLabel(kind: DocumentKind): string {
  return DOCUMENT_KINDS.find((entry) => entry.id === kind)?.label ?? kind;
}
export const documentVisibilitySchema = z.enum(["private", "branch"]);
export type DocumentVisibility = z.infer<typeof documentVisibilitySchema>;
export type DocumentSharing = {
  visibility: DocumentVisibility;
  sharedBranchId: string | null;
};
export const saveDocumentSchema = z.strictObject({
  kind: z.enum(STORED_LIBRARY_KINDS),
  title: z.string().trim().min(1).max(200),
  payload: z.record(z.string(), z.unknown()),
  expectedRevision: z.number().int().min(0).nullable(),
  // Omission preserves an existing scope; new documents default to private.
  visibility: documentVisibilitySchema.optional(),
  sharedBranchId: z.uuid().nullable().optional(),
});
/** `K` — 수학 자료(기본) 또는 영어 자료(`EnglishDocumentSummary`). 수학 화면은 기본 꼴만 다룬다. */
export type PrivateDocumentSummary<K extends StoredLibraryKind = DocumentKind> =
  {
    workflow?: DocumentWorkflow;
    /** 시험지 태그(W8) — 시험지 · 연산 연습지에만. 없으면 «태그 없음». */
    tag?: SheetTag;
    ownerId?: string;
    ownerName?: string;
    isOwner?: boolean;
    visibility?: DocumentVisibility;
    sharedBranchId?: string | null;
    id: string;
    kind: K;
    title: string;
    problemCount: number;
    revision: number;
    createdAt: string;
    updatedAt: string;
  };
export const documentKey = (
  document: Pick<PrivateDocumentSummary<StoredLibraryKind>, "ownerId" | "id">,
) => `${document.ownerId ?? ""}:${document.id}`;
export type PrivateDocument<K extends StoredLibraryKind = DocumentKind> =
  PrivateDocumentSummary<K> & {
    payload: Record<string, unknown>;
  };
export type EnglishDocumentSummary =
  PrivateDocumentSummary<EnglishDocumentKind>;
