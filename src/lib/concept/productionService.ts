import "server-only";
import { randomUUID } from "node:crypto";
import type { ConceptLecture } from "@prisma/client";
import type {
  BatchRequest,
  BatchView,
  ProductionView,
} from "@/contracts/conceptProduction.contract";
import {
  lockProductionVersion,
  readSource,
  rowKey,
  type Source,
} from "./productionSource";
import { db } from "@/lib/db";
import { isPrismaErrorCode } from "@/lib/prismaErrors";
import type { ServiceResult } from "./adminService";
import { planLectureChange } from "./lectureTransition";
import { loadLectureLinks } from "./lectureLinks";
import { digest, verifyProduction } from "./productionSignature";
import { planProduction, selectBatch } from "./productionPlan";

type Client = Pick<
  typeof db,
  "conceptProductionList" | "conceptLecture" | "unit"
>;
const changed = "목록이나 강의가 바뀌었습니다. 다시 불러온 뒤 미리 보세요.";
class ListConflict extends Error {}
const conflict = (message: string): ServiceResult<never> => ({
  ok: false,
  status: 409,
  code: "CONFLICT",
  message,
});
/** 미적용 표만 빈 목록으로 다룬다. 권한이나 연결 오류는 덮지 않는다. */
export async function currentProduction() {
  try {
    return await readSource(db);
  } catch (error) {
    if (isPrismaErrorCode(error, "P2021")) return null;
    throw error;
  }
}

async function guarded<T>(work: () => Promise<T>): Promise<ServiceResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (error instanceof ListConflict) return conflict(error.message);
    if (isPrismaErrorCode(error, "P2021"))
      return conflict("제작 목록 저장소가 아직 준비되지 않았습니다.");
    if (isPrismaErrorCode(error, "P2002") || isPrismaErrorCode(error, "P2034"))
      return conflict(changed);
    throw error;
  }
}
export async function receiveProduction(envelope: unknown, now: Date) {
  const document = verifyProduction(
    envelope,
    process.env.CONCEPT_PRODUCTION_SECRET,
    now,
  );
  if (!document)
    return {
      ok: false as const,
      status: 403,
      code: "FORBIDDEN" as const,
      message: "제작 목록의 서명 또는 작성 시각을 확인하세요.",
    };
  const revision = digest(document);
  const generatedAt = new Date(document.generatedAt);
  const count = document.entries.length;
  return guarded(() =>
    db.$transaction(
      async (tx) => {
        await lockProductionVersion(tx);
        const current = await tx.conceptProductionList.findUnique({
          where: rowKey,
        });
        if (current?.revision === revision)
          return { count, receivedAt: current.receivedAt.toISOString() };
        const data = { revision, document, generatedAt, receivedAt: now };
        if (!current)
          await tx.conceptProductionList.create({
            data: { ...rowKey, ...data },
          });
        else {
          if (current.generatedAt >= generatedAt)
            throw new ListConflict(
              "이미 같은 시각이나 더 최근에 만든 목록을 받았습니다.",
            );
          const result = await tx.conceptProductionList.updateMany({
            where: { ...rowKey, revision: current.revision },
            data,
          });
          if (!result.count) throw new ListConflict(changed);
        }
        return { count, receivedAt: now.toISOString() };
      },
      { isolationLevel: "Serializable" },
    ),
  );
}
async function planFor(client: Client, source: Source) {
  const [units, lectures] = await Promise.all([
    client.unit.findMany({
      select: {
        id: true,
        problemCodePrefix: true,
        grade: true,
        chapter: true,
        section: true,
      },
    }),
    client.conceptLecture.findMany(),
  ]);
  return planProduction(source.document, units, lectures, source.anchors);
}
export async function readProductionView(): Promise<ProductionView | null> {
  const source = await currentProduction();
  if (!source) return null;
  const plan = await planFor(db, source);
  return {
    revision: source.revision,
    receivedAt: source.receivedAt.toISOString(),
    rows: plan.rows,
  };
}

type Choice = Exclude<BatchRequest, { action: "import" }>;
type NewRow = Omit<ConceptLecture, "createdAt" | "updatedAt">;
async function evaluate(
  client: Client,
  input: Choice,
  actorId: string,
  now: Date,
): Promise<BatchView> {
  const source = await readSource(client);
  if (!source || source.revision !== input.revision)
    throw new ListConflict(changed);
  const selection = selectBatch(await planFor(client, source), input.ids);
  if (!selection)
    throw new ListConflict(
      "선택할 수 없는 강의가 있습니다. 목록을 다시 확인하세요.",
    );
  const { rows, targets, planId } = selection;
  if (input.action === "preview") {
    // 등록 전 강의는 제작 ID를 쓴다. 수록 문제는 안내일 뿐 게시 판정과 확정에 관여하지 않는다.
    const links = await loadLectureLinks(
      targets.map(({ unitId, draft }, i) => ({
        id: rows[i]!.lectureId,
        unitId,
        sourceJobId: draft.sourceJobId,
      })),
    );
    return {
      rows: rows.map((row) => {
        const checkCount = links.get(row.lectureId)?.checks?.length;
        return checkCount ? { ...row, checkCount } : row;
      }),
      planId,
      published: 0,
    };
  }
  if (planId !== input.planId) throw new ListConflict(changed);
  if (input.publish && !rows.some((r) => r.ready))
    throw new ListConflict("게시할 강의가 없습니다. 초안으로 저장하세요.");

  const creates: NewRow[] = [];
  const anchors = { ...source.anchors };
  let published = 0;
  for (const { draft, existing, unitId, videoSha256 } of targets) {
    const id = existing?.id ?? randomUUID();
    const row: NewRow = {
      ...draft,
      id,
      unitId,
      createdById: actorId,
      status: "draft",
      publishedAt: null,
      reviewedAt: null,
    };
    if (existing) {
      if (!draft.videoUrl) throw new ListConflict(changed);
      const video = planLectureChange(
        existing,
        { action: "video", videoUrl: draft.videoUrl },
        now,
      );
      if (!video.ok) throw new ListConflict(video.message);
      Object.assign(row, video.patch);
    }
    if (input.publish && row.videoUrl) {
      const publish = planLectureChange(row, { action: "publish" }, now);
      if (!publish.ok) throw new ListConflict(publish.message);
      Object.assign(row, publish.patch);
      published++;
    }
    if (existing) {
      const result = await client.conceptLecture.updateMany({
        where: {
          id,
          unitId,
          status: "draft",
          sourceJobId: row.sourceJobId,
          videoUrl: null,
        },
        data: {
          videoUrl: row.videoUrl,
          reviewedAt: null,
          status: row.status,
          publishedAt: row.publishedAt,
        },
      });
      if (result.count !== 1) throw new ListConflict(changed);
    } else creates.push(row);
    anchors[id] = videoSha256;
  }
  if (creates.length) await client.conceptLecture.createMany({ data: creates });
  // 같은 판을 읽은 두 묶음도 이 행을 함께 갱신한다. 충돌은 트랜잭션 밖에서만 응답으로 바꾼다.
  const lock = await client.conceptProductionList.updateMany({
    where: { ...rowKey, revision: source.revision },
    data: { anchors },
  });
  if (lock.count !== 1) throw new ListConflict(changed);
  return { rows, planId, published };
}
export function handleBatch(input: Choice, actorId: string, now: Date) {
  return guarded(() =>
    input.action === "preview"
      ? evaluate(db, input, actorId, now)
      : db.$transaction((tx) => evaluate(tx, input, actorId, now), {
          isolationLevel: "Serializable",
          timeout: 20000,
        }),
  );
}
