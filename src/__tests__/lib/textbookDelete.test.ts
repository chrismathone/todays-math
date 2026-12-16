// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

import type { TextbookActor } from "@/lib/textbook/access";
import { deleteBook, listBooks } from "@/lib/textbook/server/books";
import { prismaTextbookDb } from "@/lib/textbook/server/sqlAdapter";
import { resolveStudentQr } from "@/lib/textbook/studentAccess";

import { bindPrismaPglite, prismaPgParameter } from "../helpers/prismaPglite";
import {
  type Db,
  type DraftWithContent,
  type World,
  draftWithContent,
  fakeHash,
  finalizePublish,
  insertBook,
  insertQr,
  openTextbookDb,
  publishedEdition,
  reservePublish,
  runSteps,
  seedWorld,
  sqlNow,
  uuid,
} from "../helpers/textbookPglite";

function prismaRaw(client: Pick<Db, "query">) {
  return {
    $queryRawUnsafe: (sql: string, ...values: unknown[]) =>
      bindPrismaPglite(client, { int8AsBigInt: true }).query(sql, values),
    async $executeRawUnsafe(sql: string, ...values: unknown[]) {
      const params = values.map(prismaPgParameter);
      const result = await client.query(
        sql,
        params.map(({ value }) => value),
        { paramTypes: params.map(({ oid }) => oid) },
      );
      return result.affectedRows ?? 0;
    },
  };
}

let db: Db;
let world: World;
let owner: TextbookActor;
let serviceDb: ReturnType<typeof prismaTextbookDb>;
const lecture = uuid();
const revision = uuid();

beforeAll(async () => {
  db = await openTextbookDb();
  world = await seedWorld(db);
  owner = { id: world.userA, branchId: world.branchId, name: "교재 주인" };
  serviceDb = prismaTextbookDb({
    ...prismaRaw(db),
    $transaction: (run) => db.transaction((tx) => run(prismaRaw(tx))),
  });
  await serviceDb.execute(
    `INSERT INTO concept_lecture (id, unit_id, title, updated_at)
     VALUES ($1::uuid, $2::uuid, '강의', $3::timestamp)`,
    [lecture, world.unitId, sqlNow()],
  );
  await serviceDb.execute(
    `INSERT INTO lecture_video_revision
       (id, lecture_id, provider_video_id, duration_ms, published_at)
     VALUES ($1::uuid, $2::uuid, '영상', 10000, $3::timestamp)`,
    [revision, lecture, sqlNow()],
  );
}, 120_000);

afterAll(async () => {
  await db?.close();
});

async function setDeleteIntent(
  sql: Pick<typeof serviceDb, "query">,
  bookId: string,
) {
  await sql.query(
    "SELECT set_config('textbook.delete_book_id', $1::uuid::text, true)",
    [bookId],
  );
}

async function insertDerivedEdition(
  bookId: string,
  sourceId: string,
  ordinal: number,
) {
  const id = uuid();
  await serviceDb.execute(
    `INSERT INTO textbook_edition
       (id, textbook_id, user_id, ordinal, label, schema_version, c14n_version,
        config, outline, renderer_version, template_version, updated_at, derived_from_edition_id)
     SELECT $1::uuid, $2::uuid, user_id, $3::int, '파생', schema_version, c14n_version,
            config, outline, renderer_version, template_version, updated_at, id
       FROM textbook_edition WHERE id = $4::uuid`,
    [id, bookId, ordinal, sourceId],
  );
  return id;
}

async function expectBlocked(
  edition: DraftWithContent,
  appReason: string,
  dbReason: string,
) {
  await expect(
    deleteBook(serviceDb, owner, edition.bookId),
  ).rejects.toMatchObject({
    status: 409,
    message: expect.stringContaining(appReason),
  });
  await expect(
    serviceDb.transaction(async (tx) => {
      await setDeleteIntent(tx, edition.bookId);
      await tx.execute("DELETE FROM textbook_edition WHERE id = $1::uuid", [
        edition.editionId,
      ]);
    }),
  ).rejects.toMatchObject({
    code: "23514",
    message: expect.stringContaining(dbReason),
  });
  expect(
    await serviceDb.query(
      "SELECT 1 FROM textbook_edition WHERE id = $1::uuid",
      [edition.editionId],
    ),
  ).toHaveLength(1);
}

it("실제 Prisma 파라미터 형과 void 결과 처리로 서비스 SQL을 검사한다", async () => {
  await expect(
    serviceDb.query("SELECT 1 FROM textbook WHERE id = $1", [uuid()]),
  ).rejects.toMatchObject({ code: "42883" });
  await expect(
    serviceDb.query("SELECT pg_advisory_xact_lock(1)"),
  ).rejects.toThrow("Failed to deserialize column of type 'void'");
});

it("보관 목록의 미사용 발행본을 QR·판본 자료와 함께 지우고 공유 바이트와 확정본은 보존한다", async () => {
  const edition = await draftWithContent(db, world);
  const conceptQr = await insertQr(db, {
    editionId: edition.editionId,
    conceptKey: edition.conceptKey,
  });
  const plan = await reservePublish(db, edition);
  await runSteps(db, edition, plan);
  await serviceDb.execute(
    "UPDATE textbook_qr_target SET state = 'active', activated_at = $2::timestamp WHERE id = $1::uuid",
    [conceptQr.id, sqlNow()],
  );
  await finalizePublish(db, edition, plan);
  await serviceDb.execute(
    "UPDATE textbook SET archived_at = $2::timestamp WHERE id = $1::uuid",
    [edition.bookId, sqlNow()],
  );
  expect(await listBooks(serviceDb, owner)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        id: edition.bookId,
        archivedAt: expect.any(String),
        latestPublishedEditionId: edition.editionId,
      }),
    ]),
  );

  await deleteBook(serviceDb, owner, edition.bookId);

  for (const table of [
    "textbook_section",
    "textbook_item",
    "textbook_concept",
    "textbook_edition_asset",
    "textbook_qr_target",
    "textbook_request",
    "textbook_artifact",
  ]) {
    expect(
      await serviceDb.query(
        `SELECT 1 FROM ${table} WHERE edition_id = $1::uuid`,
        [edition.editionId],
      ),
      table,
    ).toEqual([]);
  }
  expect(
    await serviceDb.query(
      "SELECT 1 FROM textbook_publish_step WHERE request_id = $1::uuid",
      [plan.requestId],
    ),
  ).toEqual([]);
  expect(
    await serviceDb.query("SELECT 1 FROM textbook WHERE id = $1::uuid", [
      edition.bookId,
    ]),
  ).toEqual([]);
  expect(
    await serviceDb.query(
      "SELECT 1 FROM textbook_edition WHERE id = $1::uuid",
      [edition.editionId],
    ),
  ).toEqual([]);
  expect(
    await resolveStudentQr(serviceDb, world.studentA, conceptQr.slug),
  ).toEqual({
    ok: false,
    reason: "not-found",
  });
  expect(
    await serviceDb.query(
      "SELECT 1 FROM textbook_blob WHERE sha256 = $1::text",
      [plan.stepBlobs[0]!],
    ),
  ).toHaveLength(1);
  expect(
    await serviceDb.query(
      "SELECT 1 FROM textbook_problem_snapshot WHERE id = $1::uuid",
      [edition.snapshotId],
    ),
  ).toHaveLength(1);
});

it("같은 교재의 파생 초안과 발행본은 한꺼번에 삭제한다", async () => {
  const edition = await publishedEdition(db, world);
  const draftId = await insertDerivedEdition(
    edition.bookId,
    edition.editionId,
    2,
  );
  await deleteBook(serviceDb, owner, edition.bookId);
  expect(
    await serviceDb.query(
      "SELECT 1 FROM textbook_edition WHERE id = $1::uuid",
      [draftId],
    ),
  ).toEqual([]);
});

it("미사용 종료 판본도 삭제할 수 있고 주인만 실행한다", async () => {
  const edition = await publishedEdition(db, world);
  await serviceDb.execute(
    "UPDATE textbook_edition SET status = 'retired', retired_at = $2::timestamp WHERE id = $1::uuid",
    [edition.editionId, sqlNow()],
  );
  await expect(
    deleteBook(serviceDb, { ...owner, id: world.userB }, edition.bookId),
  ).rejects.toMatchObject({ status: 404 });
  await deleteBook(serviceDb, owner, edition.bookId);
});

it.each(["반 배정", "회수한 학생 배정"])("%s이 있으면 막는다", async (kind) => {
  const edition = await publishedEdition(db, world);
  const id = uuid();
  const student = kind === "회수한 학생 배정";
  await serviceDb.execute(
    `INSERT INTO textbook_assignment (id, edition_id, class_id, student_id, scope_kind, opens_at)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'edition', $5::timestamp)`,
    [
      id,
      edition.editionId,
      student ? null : world.classA,
      student ? world.studentA : null,
      sqlNow(),
    ],
  );
  if (student) {
    await serviceDb.execute(
      "UPDATE textbook_assignment SET revoked_at = $2::timestamp WHERE id = $1::uuid",
      [id, sqlNow()],
    );
  }
  await expectBlocked(edition, "배정(회수 포함) 1건", "assignments 1");
});

it.each(["판본", "QR", "판본과 QR"])(
  "%s에 연결된 시청 세션을 한 번 센다",
  async (link) => {
    const edition = await publishedEdition(db, world);
    await serviceDb.execute(
      `INSERT INTO lecture_watch_session
       (id, student_id, lecture_id, revision_id, source, edition_id, qr_target_id, opened_at)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'textbook_problem_qr', $5::uuid, $6::uuid, $7::timestamp)`,
      [
        uuid(),
        world.studentA,
        lecture,
        revision,
        link === "QR" ? null : edition.editionId,
        link === "판본" ? null : edition.plan.qrId,
        sqlNow(),
      ],
    );
    await expectBlocked(edition, "시청 세션 1건", "watch sessions 1");
  },
);

it("개념 시도가 있으면 막는다", async () => {
  const edition = await publishedEdition(db, world);
  await serviceDb.execute(
    `INSERT INTO textbook_concept_attempt
       (id, edition_id, concept_key, student_id, request_id, body_hash, frozen_hash, form, channel, response)
     VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::uuid, $6::text, $7::text, 'recall', 'student-text', '답')`,
    [
      uuid(),
      edition.editionId,
      edition.conceptKey,
      world.studentA,
      uuid(),
      fakeHash("body"),
      fakeHash(`frozen-${edition.editionId}`),
    ],
  );
  await expectBlocked(edition, "개념 시도 1건", "concept attempts 1");
});

it("다른 교재에 파생 판본 또는 파생 배치가 있으면 막는다", async () => {
  const source = await publishedEdition(db, world);
  const itemChild = await draftWithContent(db, world);
  const editionChild = await insertBook(db, owner.id);
  await deleteEditionDirectly(editionChild.editionId);
  await insertDerivedEdition(editionChild.bookId, source.editionId, 2);
  await serviceDb.execute(
    "UPDATE textbook_item SET derived_from_item_id = $2::uuid WHERE id = $1::uuid",
    [itemChild.itemId, source.itemId],
  );
  await expectBlocked(
    source,
    "다른 교재의 파생 판본 2건",
    "derived editions 2",
  );
});

function deleteEditionDirectly(editionId: string) {
  return serviceDb.execute("DELETE FROM textbook_edition WHERE id = $1::uuid", [
    editionId,
  ]);
}

it("직접 DELETE는 발행본과 그 자식을 보호하고 다른 교재의 삭제 의도는 인정하지 않는다", async () => {
  const edition = await publishedEdition(db, world);
  await expect(deleteEditionDirectly(edition.editionId)).rejects.toThrow(
    "cannot be deleted",
  );
  await expect(
    serviceDb.transaction(async (tx) => {
      await setDeleteIntent(tx, uuid());
      await tx.execute("DELETE FROM textbook_edition WHERE id = $1::uuid", [
        edition.editionId,
      ]);
    }),
  ).rejects.toThrow("cannot be deleted");
  await expect(
    serviceDb.transaction(async (tx) => {
      await setDeleteIntent(tx, edition.bookId);
      await tx.execute("DELETE FROM textbook_qr_target WHERE id = $1::uuid", [
        edition.plan.qrId,
      ]);
    }),
  ).rejects.toThrow("is permanent");
  await expect(
    serviceDb.transaction(async (tx) => {
      await setDeleteIntent(tx, edition.bookId);
      await tx.execute(
        "DELETE FROM textbook_request WHERE request_id = $1::uuid",
        [edition.plan.requestId],
      );
    }),
  ).rejects.toThrow("is permanent");
  await serviceDb.transaction((tx) => setDeleteIntent(tx, edition.bookId));
  await expect(deleteEditionDirectly(edition.editionId)).rejects.toThrow(
    "cannot be deleted",
  );
});

it("되돌림 SQL은 기존 판본 삭제 제한을 복원한다", async () => {
  const base = "prisma/migrations/20261216200000_textbook_delete_unused";
  const edition = await publishedEdition(db, world);
  await db.exec(readFileSync(`${base}/rollback.sql`, "utf8"));
  try {
    await expect(
      serviceDb.transaction(async (tx) => {
        await setDeleteIntent(tx, edition.bookId);
        await tx.execute("DELETE FROM textbook_edition WHERE id = $1::uuid", [
          edition.editionId,
        ]);
      }),
    ).rejects.toThrow("cannot be deleted");
  } finally {
    await db.exec(readFileSync(`${base}/migration.sql`, "utf8"));
  }
});
