/**
 * 은행 그림 — 바이트는 비공개 보관함(지금 듣기 음원이 있는 버킷)에, 열쇠 · 크기 · 지문은 `english_listening_bank_image` 에 둔다.
 *
 * 내용 지문이 이름이다. 같은 그림은 어느 묶음에서 싣든 한 번만 올리고 한 줄만 둔다. 보관함의 열쇠도 지문에서 정해져, 올린 뒤 줄을
 * 적기 전에 끊겨도 다시 돌리면 그 객체를 그대로 쓴다. 🔴 지우는 길을 두지 않는다 — 다른 묶음의 문항과 이미 낸 과제가 같은 그림을 쓴다.
 */
import type { ListeningStorageApi } from "../media/storageApi";
import { practiceStoreUuid } from "./setStore";
import type { PracticeSql } from "./store";

export const BANK_IMAGE_MIME = "image/webp" as const;

export interface BankImageFile {
  sha256: string;
  width: number;
  height: number;
  bytes: Uint8Array;
}
export interface BankImageStore {
  /** 싣는다. 이미 있으면 보관함의 객체가 그대로인지만 본다 */
  put(
    image: BankImageFile,
    by: { ownerId: string; now: string },
  ): Promise<"inserted" | "existing">;
  read(sha256: string): Promise<{ mimeType: string; bytes: Buffer } | null>;
}

export function createBankImageStore(
  db: PracticeSql,
  storage: Pick<ListeningStorageApi, "check" | "read" | "uploadChunk">,
): BankImageStore {
  async function refOf(sha256: string) {
    const [row] = await db.query<{
      bucket: string;
      key: string;
      etag: string;
      bytes: number;
    }>(
      `SELECT storage_bucket AS bucket, storage_key AS key, storage_etag AS etag, byte_length AS bytes
       FROM english_listening_bank_image WHERE sha256 = $1::text`,
      [sha256],
    );
    return row
      ? {
          ...row,
          ownerId: row.key.split("/")[0]!,
          sha256,
          start: 0,
          endExclusive: row.bytes,
        }
      : null;
  }
  return {
    async put(image, { ownerId, now }) {
      const have = await refOf(image.sha256);
      if (have) {
        await storage.check(have);
        return "existing";
      }
      const id = practiceStoreUuid(`bank-image:${image.sha256}`);
      const ref = await storage.uploadChunk({
        ownerId,
        assetId: id,
        key: id,
        bytes: image.bytes,
        mimeType: BANK_IMAGE_MIME,
      });
      await db.query(
        `INSERT INTO english_listening_bank_image
           (sha256, mime_type, width, height, byte_length, storage_bucket, storage_key, storage_etag, created_at)
         VALUES ($1::text, $2::varchar, $3::int, $4::int, $5::int, $6::varchar, $7::varchar, $8::varchar, $9::timestamptz)
         ON CONFLICT (sha256) DO NOTHING`,
        [
          image.sha256,
          BANK_IMAGE_MIME,
          image.width,
          image.height,
          image.bytes.byteLength,
          ref.bucket,
          ref.key,
          ref.etag,
          now,
        ],
      );
      return "inserted";
    },
    async read(sha256) {
      const ref = await refOf(sha256);
      if (!ref) return null;
      const parts: Uint8Array[] = [];
      for await (const part of storage.read(ref, 0, ref.bytes))
        parts.push(part);
      return { mimeType: BANK_IMAGE_MIME, bytes: Buffer.concat(parts) };
    },
  };
}
