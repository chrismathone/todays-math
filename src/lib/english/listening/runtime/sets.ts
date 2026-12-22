import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import {
  englishListeningDocumentSchema,
  listeningLinesTranscript,
} from "@/contracts/englishListening.contract";
import {
  listeningCreateSetSchema,
  listeningDraftSchema,
  listeningReviewSetSchema,
  listeningRevisionInputSchema,
  listeningUpdateSetSchema,
  type ListeningDraft,
  type ListeningDraftGroupInput,
  type ListeningSetDetail,
  type ListeningSetSummary,
} from "@/contracts/englishListeningHttp.contract";
import { listeningMediaCompletionSchema } from "@/contracts/englishListeningMedia.contract";
import { LISTENING_MAX_DOCUMENT_BYTES } from "@/contracts/englishListeningSource.contract";
import { withinOwnerScope } from "@/lib/ownerScope";
import {
  listeningContentHash,
  listeningValueHash,
  validateListeningPublication,
} from "../publication";
import { publishListeningWithVerifiedMedia } from "../verifiedPublication";
import { listeningQuestionMetadata } from "../metadata";
import { isKnownExternalListeningDocument } from "../externalSourcePolicy";
import {
  carriesNationalListening,
  listeningNationalImportEnabled,
} from "../nationalImport";
import {
  ListeningRuntimeError,
  audit,
  availableListeningDocument,
  denied,
  expected,
  invalid,
  json,
  one,
  ownedSet,
  type ListeningTx,
  type PublicationRow,
  type SetRow,
} from "./database";

const noReviews = () => ({ content: null, audio: null, alignment: null });
/** D-166 원본은 서버 스위치가 켜져야 들인다 — 승인 기록은 화면이 붙이는 범위 표지일 뿐이다(`nationalImport.ts`). */
function assertNationalImportOpen(
  document: Parameters<typeof carriesNationalListening>[0],
) {
  if (carriesNationalListening(document) && !listeningNationalImportEnabled())
    throw new ListeningRuntimeError(
      403,
      "FORBIDDEN",
      "전국 영어듣기능력평가 등록이 아직 열려 있지 않습니다.",
    );
}
export function teacherMediaUrls(setId: string, assetIds: string[]) {
  return Object.fromEntries(
    assetIds.map((id) => [
      id,
      `/api/english/listening/sets/${setId}/media/${id}`,
    ]),
  );
}
async function checkExam(
  tx: ListeningTx,
  account: AccountAccess,
  examId: string | null,
) {
  if (!examId) return;
  const exam = await tx.englishExam.findUnique({
    where: { id: examId },
    include: { user: true },
  });
  if (!exam || !withinOwnerScope(account, exam.userId, exam.branchId))
    throw denied();
}
export async function listSets(
  tx: ListeningTx,
  account: AccountAccess,
): Promise<ListeningSetSummary[]> {
  const rows = await tx.$queryRaw<
    (SetRow & { publication_count: bigint })[]
  >(Prisma.sql`
    SELECT s.*, (SELECT count(*) FROM english_listening_publication p WHERE p.set_id=s.id) AS publication_count
    FROM english_listening_set s WHERE s.deleted_at IS NULL
    AND ${availableListeningDocument(Prisma.sql`s.document`)} AND
    (${account.isSuperAdmin === true} OR (s.owner_id=${account.id}::uuid AND (s.branch_id IS NULL OR s.branch_id=${account.branchId ?? null}::uuid)) OR (${account.isAdmin && !!account.branchId} AND s.branch_id=${account.branchId ?? null}::uuid)) ORDER BY s.updated_at DESC LIMIT 200`);
  return rows.map((r) => ({
    id: r.id,
    revision: r.revision,
    title: r.document.title,
    level: r.document.level,
    groupCount: r.document.groups.length,
    publicationCount: Number(r.publication_count),
    updatedAt: r.updated_at.toISOString(),
  }));
}
export async function setDetail(
  tx: ListeningTx,
  account: AccountAccess,
  id: string,
): Promise<ListeningSetDetail> {
  const row = await ownedSet(tx, account, id);
  const rows = await tx.$queryRaw<PublicationRow[]>(
    Prisma.sql`SELECT * FROM english_listening_publication WHERE set_id=${id}::uuid ORDER BY created_at DESC`,
  );
  return {
    id,
    revision: row.revision,
    document: listeningDraftSchema.parse(row.document),
    publications: rows
      .filter((p) => !isKnownExternalListeningDocument(p.snapshot.document))
      .map((p) => validateListeningPublication(p.snapshot)),
    mediaUrlsByAssetId: teacherMediaUrls(
      id,
      row.document.groups.flatMap((g) => (g.audio ? [g.audio.assetId] : [])),
    ),
  };
}
export async function createSet(
  tx: ListeningTx,
  account: AccountAccess,
  input: unknown,
  now: string,
) {
  const data = listeningCreateSetSchema.parse(input);
  // D-166 승인 범위의 학년은 문서의 level 이다 — 출처와 같이 넘긴다.
  if (
    isKnownExternalListeningDocument({
      source: data.source,
      level: data.level ?? null,
    })
  )
    throw denied();
  assertNationalImportOpen({ source: data.source });
  await checkExam(tx, account, data.examId ?? null);
  const id = randomUUID();
  const document = listeningDraftSchema.parse({
    schemaVersion: 1,
    id,
    ownerId: account.id,
    branchId: account.branchId ?? null,
    revision: 1,
    title: data.title,
    level: data.level ?? null,
    examId: data.examId ?? null,
    ...(data.source ? { source: data.source } : {}),
    rights: data.rights,
    rightsReview: null,
    provenance: {
      kind: data.source ? "uploaded_assessment" : "teacher_authored",
      recordedBy: account.id,
      recordedAt: now,
      basis: data.basis,
    },
    groups: [],
  });
  await tx.$executeRaw(
    Prisma.sql`INSERT INTO english_listening_set(id,owner_id,branch_id,revision,document,created_at,updated_at) VALUES(${id}::uuid,${account.id}::uuid,${account.branchId ?? null}::uuid,1,${json(document)},${new Date(now)},${new Date(now)})`,
  );
  await audit(tx, id, account.id, "set_created", { revision: 1 }, now);
  return setDetail(tx, account, id);
}
/**
 * AI 음성이 있는 묶음의 문장 칸을 서버가 정리한다. 요청이 적은 `linesStale` 은 버리고, 음성을 만든 뒤 문장(글 · 화자 · 차례 ·
 * 시각)이 바뀌었으면 표지를 단다. 음원 자체를 갈아 끼웠으면 문장 시각은 옛 음원의 것이라 지운다.
 */
export function normalizeListeningLines(
  group: ListeningDraftGroupInput,
  previous: ListeningDraftGroupInput | undefined,
): ListeningDraftGroupInput["transcript"] {
  const {
    lines,
    linesStale: _client,
    speechPace: sent,
    ...rest
  } = group.transcript;
  if (!lines) return rest;
  // 대본 글은 문장에서 짓는다 — 화면은 문장만 고치면 된다. 문장을 두고 글 칸만 고친 요청은 고침이 말없이 사라지므로 돌려보낸다.
  const derived = listeningLinesTranscript(lines);
  for (const key of ["text", "spokenText", "translation"] as const)
    if (rest[key] !== derived[key] && rest[key] !== previous?.transcript[key])
      throw invalid(
        "문장으로 나뉜 대본입니다. 대본과 해석은 문장별로 고쳐 주세요.",
      );
  const sameAudio = group.audio?.assetId === previous?.audio?.assetId;
  // 음원이 있으면 그것을 만든 빠르기는 서버가 안다 — 요청이 빼거나 바꿔 보내도 지킨다.
  const speechPace =
    (group.audio && sameAudio && previous?.transcript.speechPace) || sent;
  const transcript = {
    ...rest,
    ...derived,
    ...(speechPace ? { speechPace } : {}),
  };
  if (!sameAudio)
    return {
      ...transcript,
      lines: lines.map((line) => ({ ...line, time: null, clipKey: null })),
    };
  const spoken = (value: typeof lines | undefined) =>
    listeningValueHash(
      (value ?? []).map(({ id, speaker, text, time }) => ({
        id,
        speaker,
        text,
        time,
      })),
    );
  const stale =
    group.audio &&
    (previous?.transcript.linesStale ||
      spoken(previous?.transcript.lines) !== spoken(lines));
  return { ...transcript, lines, ...(stale ? { linesStale: true } : {}) };
}
export async function updateSet(
  tx: ListeningTx,
  account: AccountAccess,
  id: string,
  input: unknown,
  now: string,
  /** 서버가 방금 음성을 만들어 매단 묶음 — 이 묶음의 문장 시각은 요청이 아니라 서버의 값이다. */
  { spokenGroupId }: { spokenGroupId?: string } = {},
) {
  const data = listeningUpdateSetSchema.parse(input);
  const row = await ownedSet(tx, account, id);
  expected(row.revision, data.expectedRevision);
  await checkExam(tx, account, data.examId);
  const groups = data.groups.map((group) => {
    const previousGroup = row.document.groups.find((g) => g.id === group.id);
    const previous = previousGroup?.transcript;
    const transcript =
      group.id === spokenGroupId
        ? group.transcript
        : normalizeListeningLines(group, previousGroup);
    const unchanged =
      previous &&
      previous.text === transcript.text &&
      previous.spokenText === transcript.spokenText &&
      previous.translation === transcript.translation &&
      listeningValueHash(previous.lines ?? null) ===
        listeningValueHash(transcript.lines ?? null);
    return {
      ...group,
      questions: group.questions.map((question) => ({
        ...question,
        metadata: listeningQuestionMetadata(question, {
          source: row.document.source,
          level: data.level,
        }),
      })),
      transcript: {
        ...transcript,
        revision: previous ? previous.revision + (unchanged ? 0 : 1) : 1,
      },
      reviews: noReviews(),
    };
  });
  const rightsUnchanged =
    listeningValueHash(row.document.rights) ===
      listeningValueHash(data.rights) &&
    row.document.provenance.basis === data.basis;
  const document = listeningDraftSchema.parse({
    ...row.document,
    title: data.title,
    level: data.level,
    examId: data.examId,
    rights: data.rights,
    rightsReview: rightsUnchanged ? row.document.rightsReview : null,
    revision: row.document.revision + 1,
    provenance: rightsUnchanged
      ? row.document.provenance
      : {
          kind: row.document.provenance.kind,
          recordedBy: account.id,
          recordedAt: now,
          basis: data.basis,
        },
    groups,
  });
  if (isKnownExternalListeningDocument(document)) throw denied();
  assertNationalImportOpen(document);
  const ids = [
    id,
    ...groups.flatMap((g) => [
      g.id,
      ...(g.transcript.lines ?? []).map((line) => line.id),
      ...g.questions.flatMap((q) => [q.id, ...q.choices.map((c) => c.id)]),
    ]),
  ];
  if (new Set(ids).size !== ids.length)
    throw invalid("문항과 보기 ID는 중복될 수 없습니다.");
  if (
    Buffer.byteLength(JSON.stringify(document), "utf8") >
    LISTENING_MAX_DOCUMENT_BYTES
  )
    throw invalid("문항 그림의 합계가 너무 큽니다. 자료를 나눠 저장하세요.");
  const changed = await tx.$executeRaw(
    Prisma.sql`UPDATE english_listening_set SET document=${json(document)},revision=revision+1,updated_at=${new Date(now)} WHERE id=${id}::uuid AND revision=${data.expectedRevision}`,
  );
  if (changed !== 1) throw invalid("자료 저장 충돌입니다.");
  await audit(
    tx,
    id,
    account.id,
    "set_updated",
    { revision: row.revision + 1, contentRevision: document.revision },
    now,
  );
  return setDetail(tx, account, id);
}
export async function recordSpeech(
  tx: ListeningTx,
  account: AccountAccess,
  id: string,
  payload: unknown,
  now: string,
) {
  await ownedSet(tx, account, id);
  await audit(tx, id, account.id, "speech_bought", payload, now);
}
export async function verifiedMedia(
  tx: ListeningTx,
  set: SetRow,
  assetId: string,
) {
  if (isKnownExternalListeningDocument(set.document)) throw denied();
  const row = await one<{ record: unknown }>(
    tx,
    Prisma.sql`SELECT record FROM english_listening_media_asset WHERE "assetId"=${assetId}::uuid AND "setId"=${set.id}::uuid AND state='ready'`,
  );
  const record = row?.record as
    | { completion?: unknown; ownerId?: string; branchId?: string | null }
    | undefined;
  if (
    !record ||
    record.ownerId !== set.owner_id ||
    record.branchId !== set.branch_id
  )
    throw invalid("검증된 음원이 필요합니다.");
  const completion = listeningMediaCompletionSchema.parse(record.completion);
  if (
    completion.state !== "ready" ||
    completion.setId !== set.id ||
    completion.assetId !== assetId ||
    completion.ownerId !== set.owner_id ||
    completion.branchId !== set.branch_id
  )
    throw invalid("음원 범위가 일치하지 않습니다.");
  return completion;
}
type ReviewKind = keyof ListeningDraft["groups"][number]["reviews"];
/** 확인한 이 · 때 · 내용 지문을 묶음에 적는다 — 음성은 지금 보관된 것과 같은지 다시 본다 */
async function stampReviews(
  tx: ListeningTx,
  account: AccountAccess,
  row: SetRow,
  document: ListeningDraft,
  groups: ListeningDraft["groups"],
  kinds: readonly ReviewKind[],
  now: string,
) {
  const complete = englishListeningDocumentSchema.parse(document);
  if (!complete.rightsReview)
    throw invalid("출처와 권리를 먼저 확인해 주세요.");
  if (!groups.length) throw invalid("검수할 묶음이 필요합니다.");
  const stamp = {
    reviewerId: account.id,
    reviewedAt: now,
    revision: document.revision,
    contentHash: listeningContentHash(complete),
  };
  for (const { audio, transcript, reviews } of groups) {
    if (!audio) throw invalid("검수할 묶음이 필요합니다.");
    if (kinds.includes("content")) reviews.content = stamp;
    const heard = kinds.filter((kind) => kind !== "content");
    if (!heard.length) continue;
    const readiness = await verifiedMedia(tx, row, audio.assetId);
    if (
      readiness.sha256 !== audio.sha256 ||
      readiness.durationMs !== audio.durationMs
    )
      throw invalid("검증된 음원 정보와 다릅니다.");
    for (const kind of heard)
      reviews[kind] = {
        ...stamp,
        assetId: audio.assetId,
        sha256: audio.sha256,
        transcriptRevision: transcript.revision,
      };
  }
}
export async function reviewSet(
  tx: ListeningTx,
  account: AccountAccess,
  id: string,
  input: unknown,
  now: string,
) {
  const data = listeningReviewSetSchema.parse(input);
  const row = await ownedSet(tx, account, id);
  expected(row.revision, data.expectedRevision);
  const document = listeningDraftSchema.parse(row.document);
  if (data.kind === "rights") {
    if (document.rights.rightsStatus !== "approved" || !data.basis?.trim())
      throw invalid("허용 용도와 권리 확인 근거가 필요합니다.");
    document.rightsReview = {
      confirmedBy: account.id,
      confirmedAt: now,
      basis: data.basis,
    };
    document.revision++;
    for (const group of document.groups) group.reviews = noReviews();
  } else {
    const group = document.groups.find((group) => group.id === data.groupId);
    await stampReviews(
      tx,
      account,
      row,
      document,
      group ? [group] : [],
      [data.kind],
      now,
    );
  }
  const changed = await tx.$executeRaw(
    Prisma.sql`UPDATE english_listening_set SET document=${json(document)},revision=revision+1,updated_at=${new Date(now)} WHERE id=${id}::uuid AND revision=${data.expectedRevision}`,
  );
  if (changed !== 1) throw invalid("검수 저장 충돌입니다.");
  await audit(
    tx,
    id,
    account.id,
    "review_" + data.kind,
    { contentRevision: document.revision, groupId: data.groupId ?? null },
    now,
  );
  return setDetail(tx, account, id);
}
export async function publishSet(
  tx: ListeningTx,
  account: AccountAccess,
  id: string,
  revision: number,
  now: string,
) {
  const row = await ownedSet(tx, account, id);
  assertNationalImportOpen(row.document);
  expected(row.revision, revision);
  const existing = await one<PublicationRow>(
    tx,
    Prisma.sql`SELECT * FROM english_listening_publication WHERE set_id=${id}::uuid AND source_revision=${row.document.revision}`,
  );
  if (existing) {
    if (isKnownExternalListeningDocument(existing.snapshot.document))
      throw denied();
    return validateListeningPublication(existing.snapshot);
  }
  const publication = await publishListeningWithVerifiedMedia(
    row.document,
    { id: randomUUID(), publishedAt: now },
    (target) => verifiedMedia(tx, row, target.assetId),
  );
  await tx.$executeRaw(
    Prisma.sql`INSERT INTO english_listening_publication(id,set_id,source_revision,snapshot,created_at) VALUES(${publication.id}::uuid,${id}::uuid,${row.document.revision},${json(publication)},${new Date(now)})`,
  );
  await audit(
    tx,
    id,
    account.id,
    "published",
    { publicationId: publication.id, contentRevision: row.document.revision },
    now,
  );
  return publication;
}
/**
 * 선생님이 한 번에 확인한다(2026-12-22) — 묶음마다 내용 · 음성 · 구간을 따로 누르던 것과 발행을 한 걸음으로 묶는다. 적히는 기록은 같다.
 * 🔴 권리 확인은 대신하지 않는다 — 따로 확인하지 않은 자료는 거절한다. 부르는 자리는 «확인 끝 · 과제에 쓰기» 단추 하나다.
 */
export async function readySet(
  tx: ListeningTx,
  account: AccountAccess,
  id: string,
  input: unknown,
  now: string,
) {
  const { expectedRevision } = listeningRevisionInputSchema.parse(input);
  const row = await ownedSet(tx, account, id);
  assertNationalImportOpen(row.document);
  expected(row.revision, expectedRevision);
  const document = listeningDraftSchema.parse(row.document);
  await stampReviews(
    tx,
    account,
    row,
    document,
    document.groups,
    ["content", "audio", "alignment"],
    now,
  );
  const changed = await tx.$executeRaw(
    Prisma.sql`UPDATE english_listening_set SET document=${json(document)},revision=revision+1,updated_at=${new Date(now)} WHERE id=${id}::uuid AND revision=${expectedRevision}`,
  );
  if (changed !== 1) throw invalid("검수 저장 충돌입니다.");
  await audit(
    tx,
    id,
    account.id,
    "review_all",
    { contentRevision: document.revision, groups: document.groups.length },
    now,
  );
  await publishSet(tx, account, id, expectedRevision + 1, now);
  return setDetail(tx, account, id);
}
export async function deleteSet(
  tx: ListeningTx,
  account: AccountAccess,
  id: string,
  revision: number,
  now: string,
) {
  const row = await ownedSet(tx, account, id);
  expected(row.revision, revision);
  if (
    await one(
      tx,
      Prisma.sql`SELECT id FROM english_listening_publication WHERE set_id=${id}::uuid LIMIT 1`,
    )
  )
    throw invalid("발행 이력이 있는 자료는 삭제할 수 없습니다.");
  await tx.$executeRaw(
    Prisma.sql`UPDATE english_listening_set SET deleted_at=${new Date(now)},revision=revision+1 WHERE id=${id}::uuid AND revision=${revision}`,
  );
  await audit(tx, id, account.id, "draft_deleted", { revision }, now);
  return { id, deleted: true };
}
