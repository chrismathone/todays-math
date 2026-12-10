/**
 * 듣기평가 연습 세트 싣기 — 운영 쪽 자리(D-166). 신뢰 CLI(`scripts/listening-practice/load-practice-sets.mts --apply`)만 부른다.
 *
 *  - 음원: 기존 신뢰 등록 길(`registerStorageListeningAsset`)의 부품과 갈림을 그대로 쓴다 — 32MB 이하는 비공개 Storage 에
 *    한 덩이로 올리고(`storage.upload`) · `storageReadyRecord` + `insertStorageAsset`, 넘으면 1MB 조각으로(`writeStorageChunkAsset`).
 *    쿼터 · 자산 줄 · 실패 시 올린 것 걷기까지 같다. 새 음원 저장소를 짓지 않는다.
 *  - 자산의 "setId" 는 `english_listening_set` FK 라 들인 사람마다 **숨긴 운반 세트** 한 줄을 둔다(deleted_at 이 있어
 *    기존 듣기의 목록 · 상세 · 음원 · 발행이 모두 거절한다 — 표 초안 머리말).
 *  - 연습 표의 원시 SQL 은 `practiceSqlOf`(운영 `runtime.server.ts` 와 같은 결 — 모든 매개변수에 형).
 */
import "server-only";
import { practiceId } from "@/contracts/listeningPracticeHttp.contract";
import { createHash } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import type {
  ListeningStorageApi,
  ListeningStorageRef,
} from "../media/storageApi";
import type { ListeningMediaRecord } from "../media/store";
import {
  insertStorageAsset,
  storageReadyRecord,
} from "../runtime/storageAssets";
import {
  storageChunkReferences,
  writeStorageChunkAsset,
} from "../runtime/storageChunkAssets";
import type { PracticeAudioStore } from "./setImport";
import { practiceStoreUuid } from "./setStore";
import {
  practiceDatabaseError,
  type PracticeDatabase,
  type PracticeSql,
} from "./store";

type RawClient = Pick<
  Prisma.TransactionClient,
  "$queryRawUnsafe" | "$queryRaw" | "$executeRaw"
>;
type Client = Pick<
  PrismaClient,
  "$queryRawUnsafe" | "$queryRaw" | "$executeRaw" | "$transaction"
>;

/** 이보다 크면 조각으로 올린다 — 기존 신뢰 등록 길(`registerStorageListeningAsset`)과 같은 문턱 */
const WHOLE_OBJECT_MAX_BYTES = 32 * 1024 * 1024;

/** 들인 사람의 운반 세트 ID — 이름에서 정해진다(사용자 id 는 소문자 한 꼴로 — 2차 2S2) */
export const practiceCarrierSetId = (ownerId: string) =>
  practiceStoreUuid(`media-carrier:${practiceId(ownerId)}`);

export function practiceSqlOf(client: Client): PracticeDatabase {
  const bind = (c: Pick<RawClient, "$queryRawUnsafe">): PracticeSql => ({
    query: <T extends object>(sql: string, values: readonly unknown[] = []) =>
      c.$queryRawUnsafe<T[]>(sql, ...values).catch(practiceDatabaseError),
  });
  return {
    ...bind(client),
    transaction: (run) =>
      client
        .$transaction((tx) => run(bind(tx)), {
          maxWait: 10_000,
          timeout: 60_000,
        })
        .catch(practiceDatabaseError),
  };
}

export function prismaPracticeAudioStore(
  db: Client,
  storage: ListeningStorageApi,
): PracticeAudioStore {
  return {
    async ensureCarrier(ownerId, now) {
      const id = practiceCarrierSetId(ownerId);
      const document = {
        id,
        ownerId,
        branchId: null,
        practiceMediaCarrier: {
          decision: "D-166",
          purpose: "듣기평가 연습 세트의 음원 자산을 매다는 숨긴 운반 세트",
        },
      };
      await db.$executeRaw(
        Prisma.sql`INSERT INTO english_listening_set(id, owner_id, branch_id, revision, document, created_at, updated_at, deleted_at)
          VALUES (${id}::uuid, ${ownerId}::uuid, NULL, 1, ${JSON.stringify(document)}::jsonb, ${now}, ${now}, ${now})
          ON CONFLICT (id) DO NOTHING`,
      );
      const rows = await db.$queryRaw<
        { owner_id: string; carrier: boolean; hidden: boolean }[]
      >(
        Prisma.sql`SELECT owner_id::text AS owner_id, (document->'practiceMediaCarrier' IS NOT NULL) AS carrier,
          (deleted_at IS NOT NULL) AS hidden FROM english_listening_set WHERE id = ${id}::uuid`,
      );
      const row = rows[0];
      if (!row || row.owner_id !== ownerId || !row.carrier || !row.hidden)
        throw new Error("운반 세트가 이 사람의 숨긴 운반 세트가 아닙니다.");
      return id;
    },
    async findAsset(assetId) {
      const rows = await db.$queryRaw<{ record: ListeningMediaRecord }[]>(
        Prisma.sql`SELECT record FROM english_listening_media_asset WHERE "assetId" = ${assetId}::uuid`,
      );
      const record = rows[0]?.record;
      return record
        ? {
            setId: record.setId,
            ownerId: record.ownerId,
            state: record.state,
            playbackSha256: record.playback?.sha256 ?? null,
            playbackBytes: record.playback?.totalBytes ?? null,
          }
        : null;
    },
    async checkAsset(assetId) {
      const rows = await db.$queryRaw<{ record: ListeningMediaRecord }[]>(
        Prisma.sql`SELECT record FROM english_listening_media_asset WHERE "assetId" = ${assetId}::uuid`,
      );
      const record = rows[0]?.record;
      if (!record) throw new Error("음원 자산이 없습니다.");
      // 기존 신뢰 등록 길(`registerStorageListeningAsset`)이 있던 자산을 다시 쓸 때와 같은 확인
      if (record.storage) await storage.check(record.storage);
      else
        await db.$transaction(
          (tx) => storageChunkReferences(tx, record, storage),
          { maxWait: 10_000, timeout: 60_000 },
        );
    },
    async putAsset(input) {
      const bytes = input.bytes;
      if (bytes.length > WHOLE_OBJECT_MAX_BYTES) {
        const created: ListeningStorageRef[] = [];
        try {
          await db.$transaction(
            async (tx) => {
              await tx.$executeRaw(
                Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended(${`listening-media:${input.ownerId}`},0))`,
              );
              const record = await writeStorageChunkAsset(
                tx,
                storage,
                {
                  assetId: input.assetId,
                  setId: input.carrierSetId,
                  ownerId: input.ownerId,
                  branchId: null,
                  mimeType: "audio/mpeg",
                  totalBytes: bytes.length,
                  durationMs: input.playback.durationMs,
                  now: input.now.getTime(),
                  playbackSpan: {
                    start: input.playback.start,
                    endExclusive: input.playback.endExclusive,
                  },
                  expectedSha256: createHash("sha256")
                    .update(bytes)
                    .digest("hex"),
                  read: async function* () {
                    for (let i = 0; i < bytes.length; i += 1024 * 1024)
                      yield bytes.subarray(i, i + 1024 * 1024);
                  },
                },
                created,
              );
              if (record.playback?.sha256 !== input.playback.sha256)
                throw new Error("음원 재생 해시가 일치하지 않습니다.");
            },
            { maxWait: 10_000, timeout: 600_000 },
          );
        } catch (error) {
          await Promise.allSettled(created.map((ref) => storage.remove(ref)));
          throw error;
        }
        return;
      }
      const ref = await storage.upload({
        ownerId: input.ownerId,
        assetId: input.assetId,
        bytes: bytes.length,
        mimeType: "audio/mpeg",
        read: async function* () {
          for (let i = 0; i < bytes.length; i += 1024 * 1024)
            yield bytes.subarray(i, i + 1024 * 1024);
        },
      });
      try {
        await db.$transaction(
          async (tx) => {
            await tx.$executeRaw(
              Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended(${`listening-media:${input.ownerId}`},0))`,
            );
            await insertStorageAsset(
              tx,
              storageReadyRecord({
                assetId: input.assetId,
                setId: input.carrierSetId,
                ownerId: input.ownerId,
                branchId: null,
                storage: {
                  ...ref,
                  start: input.playback.start,
                  endExclusive: input.playback.endExclusive,
                },
                mimeType: "audio/mpeg",
                sha256: input.playback.sha256,
                durationMs: input.playback.durationMs,
                now: input.now.getTime(),
              }),
            );
          },
          { maxWait: 10_000, timeout: 30_000 },
        );
      } catch (error) {
        await storage.remove(ref).catch(() => {});
        throw error;
      }
    },
  };
}

/** 운반 세트의 범위(기존 음원 길 `resolveScope`) — 숨긴 운반 세트만, 지운 표시가 있어도 읽는다 */
export async function practiceCarrierScope(
  db: Pick<RawClient, "$queryRaw">,
  setId: string,
): Promise<{ ownerId: string; branchId: string | null } | null> {
  const rows = await db.$queryRaw<
    { ownerId: string; branchId: string | null }[]
  >(
    Prisma.sql`SELECT owner_id::text AS "ownerId", branch_id::text AS "branchId" FROM english_listening_set
      WHERE id = ${setId}::uuid AND document->'practiceMediaCarrier' IS NOT NULL AND deleted_at IS NOT NULL`,
  );
  return rows[0] ?? null;
}
