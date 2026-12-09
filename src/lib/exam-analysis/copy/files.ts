/**
 * 파일 — mathlab 공개 버킷 `uploads` 에서 오늘의수학 버킷 둘로, **키 그대로** 옮긴다.
 *   - `exam-analysis/…` 시험지 원본 → 비공개 `exam-analysis-private`
 *   - `naver-sections/{시험지id}/{섹션}.png` 블로그 그림 → 공개 `exam-analysis-public`(네이버가 주소로 긁어 간다)
 * 고른 시험지가 가리키는 것만 옮긴다 — 시험지 원본은 `file_urls`(쉼표로 이은 공개 주소)로, 섹션 그림은 폴더 이름의 시험지 id 로.
 * `question-images/` 는 가리키는 행이 없어 옮기지 않는다(검토서 §3) — 행 글에 그 낱말이 있는지 따로 센다.
 */
import { createHash } from "node:crypto";
import type { Row } from "./sql";

export const SOURCE_BUCKET = "uploads";

export interface FileDestination {
  readonly prefix: string;
  readonly bucket: string;
  readonly public: boolean;
}

export const FILE_DESTINATIONS: readonly FileDestination[] = [
  { prefix: "exam-analysis/", bucket: "exam-analysis-private", public: false },
  { prefix: "naver-sections/", bucket: "exam-analysis-public", public: true },
];

export interface StoredObject {
  readonly key: string;
  readonly size: number;
  readonly mime: string;
}

export interface FilePlanItem extends StoredObject {
  readonly bucket: string;
  readonly public: boolean;
}

/** `${SUPABASE_URL}/storage/v1/object/public/uploads/` — 원본 공개 주소의 머리 */
export const sourcePublicBase = (supabaseUrl: string): string =>
  `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${SOURCE_BUCKET}/`;

export function fileUrlKeys(
  fileUrls: string | null,
  publicBase: string,
): { keys: string[]; foreign: number } {
  const keys: string[] = [];
  let foreign = 0;
  for (const url of (fileUrls ?? "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean)) {
    if (!url.startsWith(publicBase)) {
      foreign++;
      continue;
    }
    keys.push(
      decodeURIComponent(url.slice(publicBase.length).split(/[?#]/)[0]!),
    );
  }
  return { keys, foreign };
}

export interface FileSelection {
  readonly copy: FilePlanItem[];
  /** "접두 까닭" → 수 · 바이트 */
  readonly skipped: Record<string, { count: number; bytes: number }>;
  /** 고른 시험지가 가리키는데 원본 저장소에 없는 파일 */
  readonly missing: { paperId: string; key: string }[];
  /** 고른 시험지 가운데 파일 주소가 빈 것 */
  readonly papersWithoutFile: string[];
  /** 원본 버킷 밖을 가리키는 주소 수 */
  readonly foreignUrls: number;
}

export function selectFiles(
  objects: readonly StoredObject[],
  /** 원본 ExamPaper 행(id · fileUrls 를 읽는다) */
  papers: readonly Row[],
  keptPaperIds: ReadonlySet<string>,
  publicBase: string,
): FileSelection {
  const referencedBy = new Map<string, Set<string>>();
  const missing: { paperId: string; key: string }[] = [];
  const papersWithoutFile: string[] = [];
  const present = new Set(objects.map((o) => o.key));
  const allPaperIds = new Set(papers.map((p) => p.id!));
  let foreignUrls = 0;
  for (const paper of papers) {
    const { keys, foreign } = fileUrlKeys(paper.fileUrls ?? null, publicBase);
    const kept = keptPaperIds.has(paper.id!);
    if (kept) foreignUrls += foreign;
    if (kept && !keys.length) papersWithoutFile.push(paper.id!);
    for (const key of keys) {
      referencedBy.set(
        key,
        (referencedBy.get(key) ?? new Set()).add(paper.id!),
      );
      if (kept && !present.has(key)) missing.push({ paperId: paper.id!, key });
    }
  }

  const copy: FilePlanItem[] = [];
  const skipped: Record<string, { count: number; bytes: number }> = {};
  const skip = (object: StoredObject, reason: string) => {
    const slot = (skipped[reason] ??= { count: 0, bytes: 0 });
    slot.count++;
    slot.bytes += object.size;
  };
  for (const object of [...objects].sort((a, b) =>
    a.key.localeCompare(b.key),
  )) {
    const destination = FILE_DESTINATIONS.find((d) =>
      object.key.startsWith(d.prefix),
    );
    if (!destination) {
      skip(object, `${object.key.split("/")[0]}/ 옮기지 않음`);
      continue;
    }
    let paperIds: string[];
    if (destination.prefix === "naver-sections/") {
      const paperId = object.key.split("/")[1] ?? "";
      paperIds = allPaperIds.has(paperId) ? [paperId] : [];
    } else paperIds = [...(referencedBy.get(object.key) ?? [])];
    if (paperIds.some((id) => keptPaperIds.has(id)))
      copy.push({
        ...object,
        bucket: destination.bucket,
        public: destination.public,
      });
    else
      skip(
        object,
        `${destination.prefix} ${paperIds.length ? "뺀 시험지" : "가리키는 행 없음"}`,
      );
  }
  return { copy, skipped, missing, papersWithoutFile, foreignUrls };
}

export function summarizeByBucket(
  items: readonly FilePlanItem[],
): { bucket: string; public: boolean; count: number; bytes: number }[] {
  return FILE_DESTINATIONS.map((d) => {
    const mine = items.filter((i) => i.bucket === d.bucket);
    return {
      bucket: d.bucket,
      public: d.public,
      count: mine.length,
      bytes: mine.reduce((sum, i) => sum + i.size, 0),
    };
  });
}

/** 확장자 → 형식 — 원본 형식이 비었거나 application/octet-stream 일 때만 쓴다 */
export const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

export const MIME_RULE =
  "원본 형식이 비었거나 application/octet-stream 이면 확장자로 정한다(.pdf→application/pdf · .png→image/png · " +
  ".jpg/.jpeg→image/jpeg · .webp→image/webp · 그 밖은 application/octet-stream 그대로). " +
  "원본이 다른 형식을 말했으면 소문자로 바꾸고 «;» 뒤 매개변수만 떼어 그대로 쓴다(확장자와 달라도 — 버킷 검사가 판단). 올릴 때도 이 형식.";

const OCTET = "application/octet-stream";

export function effectiveMime(
  key: string,
  mime: string | null | undefined,
): { mime: string; byExtension: boolean } {
  const said = (mime ?? "").split(";")[0]!.trim().toLowerCase();
  if (said && said !== OCTET) return { mime: said, byExtension: false };
  const extension = /\.([a-z0-9]+)$/i.exec(key)?.[1]?.toLowerCase() ?? "";
  const guessed = MIME_BY_EXTENSION[extension];
  return guessed
    ? { mime: guessed, byExtension: true }
    : { mime: OCTET, byExtension: false };
}

/** 버킷의 허용 형식 목록 — 비었으면(null · []) 다 받는다. «image/*» 같은 와일드카드를 안다. */
export function mimeAllowed(
  mime: string,
  allowed: readonly string[] | null,
): boolean {
  if (!allowed?.length) return true;
  return allowed.some((entry) => {
    const pattern = entry.trim().toLowerCase();
    if (pattern === "*" || pattern === "*/*") return true;
    if (pattern.endsWith("/*")) return mime.startsWith(pattern.slice(0, -1));
    return pattern === mime;
  });
}

/** 대상 버킷 설정 — Supabase 의 public · file_size_limit(바이트 · null 이면 없음) · allowed_mime_types */
export interface BucketRules {
  readonly public: boolean;
  readonly fileSizeLimit: number | null;
  readonly allowedMimeTypes: readonly string[] | null;
}

export interface BucketMisfit {
  readonly bucket: string;
  readonly key: string;
  readonly size: number;
  readonly mime: string;
  readonly reasons: string[];
}

/**
 * 올릴 파일이 대상 버킷의 크기 · 형식 한도에 맞는지. 맞지 않는 것만 돌려준다.
 * 버킷이 없으면(null — 도구가 --apply 때 한도 없이 만든다) 다 맞는다. 도구는 버킷 설정을 바꾸지 않는다.
 */
export function bucketMisfits(
  items: readonly FilePlanItem[],
  rules: ReadonlyMap<string, BucketRules | null>,
): BucketMisfit[] {
  const out: BucketMisfit[] = [];
  for (const item of items) {
    const rule = rules.get(item.bucket);
    if (!rule) continue;
    const { mime } = effectiveMime(item.key, item.mime);
    const reasons: string[] = [];
    if (rule.fileSizeLimit && item.size > rule.fileSizeLimit)
      reasons.push(`크기 ${item.size} > 한도 ${rule.fileSizeLimit}`);
    if (!mimeAllowed(mime, rule.allowedMimeTypes))
      reasons.push(
        `형식 ${mime} 은 허용 목록(${rule.allowedMimeTypes!.join(", ")}) 밖`,
      );
    if (reasons.length)
      out.push({
        bucket: item.bucket,
        key: item.key,
        size: item.size,
        mime,
        reasons,
      });
  }
  return out;
}

/**
 * 목록 지문 — 드라이런 · 적용 · 대조가 같은 파일 묶음을 봤는지 한 줄로 견준다.
 * 줄마다 «키 \t 크기 \t SHA-256», 키 차례로 이어 그 SHA-256.
 */
export function manifestDigest(
  items: readonly { key: string; size: number; sha256: string }[],
): string {
  const lines = [...items]
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((i) => `${i.key}\t${i.size}\t${i.sha256}\n`)
    .join("");
  return createHash("sha256").update(lines).digest("hex");
}

/**
 * 있는 버킷은 공개 · 비공개가 목적지와 같아야 한다 — 다르면 고치지 않고 멈춘다.
 * 없으면 «만든다»(--apply 때만 · 목적지의 공개 여부 그대로).
 */
export function bucketDecision(
  destination: FileDestination,
  existing: { public: boolean } | null,
): "create" | "ok" {
  if (!existing) return "create";
  if (existing.public !== destination.public)
    throw new Error(
      `${destination.bucket} 버킷이 ${existing.public ? "공개" : "비공개"}다 — ${destination.public ? "공개" : "비공개"}여야 한다. 고치지 않고 멈춘다.`,
    );
  return "ok";
}

/** 표마다 글 칸 어딘가에 needle 이 든 줄 수(0 인 표는 빼고) */
export function countRowsMentioning(
  tables: Readonly<Record<string, readonly Row[]>>,
  needle: string,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [table, rows] of Object.entries(tables)) {
    const n = rows.filter((row) =>
      Object.values(row).some((v) => v?.includes(needle)),
    ).length;
    if (n) out[table] = n;
  }
  return out;
}
