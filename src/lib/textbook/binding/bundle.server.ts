import "server-only";
import {
  bindingEditionSchema,
  decodeBindingSettings,
  type BindingEdition,
  type TextbookBindingInfo,
} from "@/contracts/textbookBinding.contract";
import { teacherFeatureEnabled } from "@/lib/teacherFeatureSwitch.server";
import { type TextbookActor, requireReadableEdition } from "../access";
import { RANGE_WINDOW_BYTES } from "../server/bytes";
import { readBlobRange } from "../server/blobs";
import { editionStructure } from "../server/editions";
import { TextbookError, invalid, notFound } from "../server/errors";
import type { TextbookSql } from "../server/sql";
import {
  BINDING_ARTIFACT_KIND,
  bindingBodyPdf,
  bindingEditionsFromArtifacts,
  bindingZip,
  bindingZipName,
} from "./files";
import { bodyPageCount, spineWidthMm } from "./geometry";
import { renderBindingSpreadPdf } from "./render.server";
import type { BindingCoverFields } from "./spread";

interface ArtifactRow {
  kind: string;
  sha256: string;
  size: number;
  pageCount: number | null;
}

async function publishedArtifacts(
  sql: TextbookSql,
  actor: TextbookActor,
  editionId: string,
): Promise<ArtifactRow[] | null> {
  const access = await requireReadableEdition(sql, actor, editionId);
  if (access.status === "draft") return null;
  return sql.query<ArtifactRow>(
    `SELECT "kind", "sha256", "byte_size" AS "size", "page_count" AS "pageCount"
       FROM "textbook_artifact"
      WHERE "edition_id" = $1::uuid AND "kind" IN ('student-pdf', 'teacher-pdf', 'solutions-pdf')
      ORDER BY "kind", "id"`,
    [editionId],
  );
}

/**
 * «제본소 파일» 창이 여는 판 정보 — 판마다 발행 PDF 의 실제 쪽 수 · 첫 쪽이 표지인지.
 * 스위치 `TEXTBOOK_SPINE` 이 닫혀 있으면 판을 읽지 않고 «꺼짐»만 준다(화면은 단추를 그리지 않는다).
 */
export async function readBindingInfo(
  sql: TextbookSql,
  actor: TextbookActor,
  editionId: string,
): Promise<TextbookBindingInfo> {
  if (!teacherFeatureEnabled("TEXTBOOK_SPINE", actor.id))
    return { enabled: false, editions: [] };
  const artifacts = await publishedArtifacts(sql, actor, editionId);
  if (!artifacts) return { enabled: true, editions: [] };
  const { config } = await editionStructure(sql, editionId);
  return {
    enabled: true,
    editions: bindingEditionsFromArtifacts(artifacts, config.print.coverMode),
  };
}

/** 발행 PDF 전체 — DB 에서 4MB 창으로 나눠 읽는다(`server/bytes.ts` 와 같은 창) */
async function readWholeBlob(
  sql: TextbookSql,
  sha256: string,
  size: number,
): Promise<Uint8Array> {
  const out = new Uint8Array(size);
  for (let offset = 0; offset < size; offset += RANGE_WINDOW_BYTES) {
    const length = Math.min(RANGE_WINDOW_BYTES, size - offset);
    const part = await readBlobRange(sql, sha256, offset, length);
    if (!part || part.byteLength !== length)
      throw new Error("발행 PDF 바이트를 읽지 못했습니다.");
    out.set(part, offset);
  }
  return out;
}

/**
 * 판 하나의 제본소 묶음(ZIP) — 본문.pdf(발행 PDF 에서 앞표지 쪽만 뺌) + 표지펼침.pdf(뒷표지 | 책등 | 앞표지).
 * 설정은 저장하지 않고 요청에 실려 온다(`encodeBindingSettings`). 발행본은 다시 조판하지 않는다.
 */
export async function buildBindingBundle(
  sql: TextbookSql,
  actor: TextbookActor,
  editionId: string,
  editionParam: string | null,
  settingsToken: string | null,
): Promise<{ zip: Uint8Array; name: string }> {
  if (!teacherFeatureEnabled("TEXTBOOK_SPINE", actor.id))
    throw notFound("제본소 파일");
  const edition = bindingEditionSchema.safeParse(editionParam);
  if (!edition.success) throw invalid("판을 확인해 주세요.");
  let settings;
  try {
    settings = decodeBindingSettings(settingsToken ?? "");
  } catch {
    throw invalid("제본소 파일 설정을 확인해 주세요.");
  }
  if (!settings.spine[edition.data])
    throw new TextbookError(
      409,
      "CONFLICT",
      "책등을 끈 판은 표지 펼침을 만들지 않습니다.",
    );
  const artifacts = await publishedArtifacts(sql, actor, editionId);
  if (!artifacts) throw notFound("발행한 PDF");
  const { config } = await editionStructure(sql, editionId);
  const info = bindingEditionsFromArtifacts(
    artifacts,
    config.print.coverMode,
  ).find((row) => row.edition === edition.data);
  const artifact = artifacts.find(
    (row) => row.kind === BINDING_ARTIFACT_KIND[edition.data as BindingEdition],
  );
  if (!info || !artifact) throw notFound("발행한 PDF");
  const bodyPages = bodyPageCount(info.pageCount, info.coverIsFirstPage);
  const cover: BindingCoverFields = {
    title: config.title,
    displayCode: config.displayCode,
    schoolLevel: config.schoolLevel,
    grade: config.grade,
    semester: config.semester,
    volume: config.volume,
    academy: config.academy,
  };
  const published = await readWholeBlob(sql, artifact.sha256, artifact.size);
  const [body, spread] = await Promise.all([
    bindingBodyPdf(published, info.coverIsFirstPage),
    renderBindingSpreadPdf({
      cover,
      edition: edition.data,
      spineMm: spineWidthMm(bodyPages, settings.paper),
      settings,
    }),
  ]);
  return {
    zip: bindingZip(body, spread.pdf),
    name: bindingZipName(config.displayCode, edition.data),
  };
}
