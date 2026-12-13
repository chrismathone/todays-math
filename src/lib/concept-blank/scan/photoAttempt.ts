import "server-only";
import { ScanAccessError, type ScanSql, type ScanDatabase } from "./database";

// 사진 API의 최장 실행 시간과 같다. 검사·전송 중 작업자가 사라지면 다음 요청과 정리 작업이 푼다.
const ATTEMPT_SECONDS = 300;

function expired() {
  return new ScanAccessError(
    "사진을 확인하는 시간이 지났습니다. 다시 찍어 주세요.",
    409,
  );
}

/** 요청은 이미 잠근 제출만, 정리 작업은 잠기지 않은 제출 최대 50건만 처리한다. */
async function expireAttempts(
  tx: ScanSql,
  scope: { submissionId: string } | { now: Date },
) {
  await tx.query(
    `WITH stale AS (
      SELECT a.id FROM concept_blank_scan_photo_attempt a
      JOIN concept_blank_scan_submission s ON s.id=a.submission_id
      WHERE ($1::uuid IS NULL OR s.id=$1::uuid) AND a.state IN ('checking','uploading')
      AND a.changed_at < COALESCE($2::timestamptz,clock_timestamp()) - $3::int * interval '1 second'
      ORDER BY a.changed_at,a.id LIMIT 50 FOR UPDATE OF s,a SKIP LOCKED
    ), cleared AS (
      DELETE FROM concept_blank_scan_photo_attempt a USING stale
      WHERE a.id=stale.id AND a.state='checking'
    )
    UPDATE concept_blank_scan_photo_attempt a SET state='failed',submission_id=NULL,changed_at=clock_timestamp()
    FROM stale WHERE a.id=stale.id AND a.state='uploading'`,
    [
      "submissionId" in scope ? scope.submissionId : null,
      "now" in scope ? scope.now.toISOString() : null,
      ATTEMPT_SECONDS,
    ],
  );
}

export function expirePhotoAttempt(tx: ScanSql, submissionId: string) {
  return expireAttempts(tx, { submissionId });
}

export async function beginPhotoAttempt(
  tx: ScanSql,
  submissionId: string,
  id: string,
) {
  await expirePhotoAttempt(tx, submissionId);
  const [started] = await tx.query(
    `INSERT INTO concept_blank_scan_photo_attempt (id,submission_id,state)
    VALUES($1::uuid,$2::uuid,'checking') ON CONFLICT (submission_id) DO NOTHING RETURNING id`,
    [id, submissionId],
  );
  if (!started)
    throw new ScanAccessError(
      "이 답안의 사진을 확인하고 있습니다. 잠시 후 다시 시도해 주세요.",
      409,
    );
}

/** 원본 검사 자체가 응답하지 않는 경우에도 API 제한 전에 실패 처리를 마친다. */
export async function inspectWithDeadline<T>(inspect: () => Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      inspect(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(expired()),
          (ATTEMPT_SECONDS - 10) * 1000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** 보정과 파일 전송은 어느 쪽도 DB 트랜잭션에 넣지 않는다. */
export async function markPhotoUpload(
  tx: ScanSql,
  submissionId: string,
  id: string,
  bucket: string,
  key: string,
) {
  const [changed] = await tx.query(
    `UPDATE concept_blank_scan_photo_attempt SET state='uploading',changed_at=clock_timestamp(),
    bucket=$3::text,object_key=$4::text WHERE id=$1::uuid AND submission_id=$2::uuid AND state='checking'
    AND changed_at >= clock_timestamp()-$5::int*interval '1 second' RETURNING id`,
    [id, submissionId, bucket, key, ATTEMPT_SECONDS],
  );
  if (!changed) throw expired();
}

/** 이 표지를 회수한 뒤에만 같은 트랜잭션에서 사진을 확정한다. 다른 시도의 표지는 지우지 않는다. */
export async function confirmPhotoUpload(
  tx: ScanSql,
  submissionId: string,
  id: string,
) {
  const [confirmed] = await tx.query(
    `DELETE FROM concept_blank_scan_photo_attempt WHERE id=$1::uuid AND submission_id=$2::uuid
    AND state='uploading' AND changed_at >= clock_timestamp()-$3::int*interval '1 second' RETURNING id`,
    [id, submissionId, ATTEMPT_SECONDS],
  );
  if (!confirmed) throw expired();
}

/** 전송 실패에는 저장 뒤 응답이 끊긴 경우도 포함된다. 기존 사진 표에 실패를 저장하지 않는다. */
export async function failPhotoAttempt(
  db: ScanDatabase,
  submissionId: string,
  id: string,
  transfer?: { bucket: string; key: string },
) {
  await db.transaction(async (tx) => {
    await tx.query(
      "SELECT id FROM concept_blank_scan_submission WHERE id=$1::uuid FOR UPDATE",
      [submissionId],
    );
    const [rejected] = await tx.query(
      `DELETE FROM concept_blank_scan_photo_attempt WHERE id=$1::uuid AND submission_id=$2::uuid
      AND state='checking' RETURNING id`,
      [id, submissionId],
    );
    const [failed] = rejected
      ? []
      : await tx.query(
          `UPDATE concept_blank_scan_photo_attempt SET state='failed',submission_id=NULL,
      changed_at=clock_timestamp() WHERE id=$1::uuid AND submission_id=$2::uuid AND state='uploading' RETURNING id`,
          [id, submissionId],
        );
    // 정리 후에 전송이 끝난 경우 다시 예약한다. 커밋 응답만 끊긴 실제 사진은 보호한다.
    if (transfer && !failed)
      await tx.query(
        `INSERT INTO concept_blank_scan_photo_attempt(id,state,bucket,object_key)
         SELECT $1::uuid,'failed',$2::text,$3::text WHERE NOT EXISTS (
           SELECT 1 FROM concept_blank_scan_photo WHERE id=$1::uuid)
         ON CONFLICT (id) DO UPDATE SET changed_at=clock_timestamp()
         WHERE concept_blank_scan_photo_attempt.state='failed'`,
        [id, transfer.bucket, transfer.key],
      );
    if (rejected || failed)
      await tx.query(
        "UPDATE concept_blank_scan_submission SET updated_at=clock_timestamp() WHERE id=$1::uuid",
        [submissionId],
      );
  });
}

/** 배정 판이 없는 DB에서도 옛 촬영의 정리 작업은 유지한다. 정리 대상은 잠금이 풀린 뒤 처리한다. */
export async function pendingPhotoCleanup(db: ScanDatabase, now: Date) {
  const [table] = await db.query<{ ready: boolean }>(
    "SELECT to_regclass('public.concept_blank_scan_photo_attempt') IS NOT NULL AS ready",
  );
  if (!table.ready) return [];
  await expireAttempts(db, { now });
  return db.query<{
    id: string;
    bucket: string;
    object_key: string;
    changed_at: Date;
  }>(`SELECT id,bucket,object_key,changed_at FROM concept_blank_scan_photo_attempt
    WHERE state='failed' ORDER BY changed_at,id LIMIT 50`);
}
