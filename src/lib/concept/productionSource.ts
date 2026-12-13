/** 서버와 기존 등록 CLI가 같은 제작 목록과 같은 판정을 쓴다. */
import { type ConceptProductionList, Prisma } from "@prisma/client";
import { z } from "zod";
import {
  productionListSchema,
  sha256Schema,
  type ProductionList,
} from "@/contracts/conceptProduction.contract";
import type { ConceptLectureAdmin } from "@/contracts/conceptAdmin.contract";
import { digest } from "./productionSignature";
import { idFor, uploadPrivacyIssue } from "./productionPlan";
import { mismatch } from "./unitStatus";
import { normalizeYouTubeUrl } from "./youtube";

export type Source = Omit<ConceptProductionList, "anchors" | "document"> & {
  document: ProductionList;
  anchors: Record<string, string>;
};
export const rowKey = { id: 1 };

/** 첫 수신 전에는 잠글 목록 행도 없다. 수신과 단건 쓰기의 마지막 판 확인을 같은 트랜잭션 잠금으로 직렬화한다. */
export async function lockProductionVersion(tx: Prisma.TransactionClient) {
  await tx.$queryRaw(
    Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended(${"concept-production-list:1"},0))::text AS locked`,
  );
}

const validAnchors = z.record(z.uuid(), sha256Schema);

export async function readSource(
  client: Pick<Prisma.TransactionClient, "conceptProductionList">,
): Promise<Source | null> {
  const row = await client.conceptProductionList.findUnique({ where: rowKey });
  if (!row) return null;
  const document = productionListSchema.safeParse(row.document);
  const anchors = validAnchors.safeParse(row.anchors);
  if (
    !document.success ||
    !anchors.success ||
    digest(document.data) !== row.revision
  )
    throw new Error("저장한 제작 목록을 확인할 수 없습니다.");
  return { ...row, document: document.data, anchors: anchors.data };
}

/** 한 편 등록·주소 수정·게시도 목록에서 보류한 주소를 사용할 수 없다. 내리기는 항상 허용한다. */
export function inspectProduction(
  source: Pick<Source, "document" | "anchors"> | null,
  row: { id?: string; sourceJobId: string | null; videoUrl: string | null },
  action: "read" | "video" | "publish" = "read",
): Pick<
  ConceptLectureAdmin,
  "productionIssue" | "uploadPrivacy" | "productionAction"
> {
  if (!source) return {};
  const lessonId = idFor(row.sourceJobId);
  const anchor = row.id ? source.anchors[row.id] : null;
  const entry = source.document.entries.find((e) => e.lectureId === lessonId);
  // 작업 ID가 없는 옛 강의도 같은 영상의 단축·공유 주소를 쓸 수 있다.
  const address = row.videoUrl && normalizeYouTubeUrl(row.videoUrl);
  const usingAddress = address
    ? source.document.entries.filter((e) => e.upload?.url === address)
    : [];
  const block = (productionIssue: string) => ({ productionIssue });
  if (!entry) {
    if (anchor) return block("제작 목록에서 이 강의를 찾을 수 없습니다.");
    if (usingAddress.length) {
      const issue = usingAddress.map(uploadPrivacyIssue).find(Boolean);
      return block(issue ?? "다른 제작 강의의 영상 주소입니다.");
    }
    return {};
  }
  if (
    mismatch(entry) ||
    (anchor && anchor !== entry.videoSha256) ||
    usingAddress.length > 1 ||
    (row.videoUrl && row.videoUrl !== entry.upload?.url)
  )
    return block("영상 불일치");
  const privacyIssue = uploadPrivacyIssue(entry);
  if (privacyIssue) return block(privacyIssue);
  if (!row.id || action === "video")
    return block("제작 목록에 있는 강의입니다. 강의 묶음 등록에서 확인하세요.");
  if (!row.videoUrl)
    return { productionAction: entry.upload && anchor ? "attach" : "wait" };
  return row.videoUrl && entry.upload
    ? { uploadPrivacy: entry.upload.privacyStatus }
    : {};
}
