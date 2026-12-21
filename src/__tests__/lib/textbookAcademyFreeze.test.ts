// @vitest-environment node
/**
 * 교재 학원 이름 — DB 칸 · 침산 처음 값 · 판본에 얼리기(PGlite 위 실제 마이그레이션 사슬).
 * 계획: docs/planning/tracks/reports/textbook-academy-name-impl-20261221.md §2.3 · §3
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import type { TextbookActor } from "@/lib/textbook/access";
import { sha256 } from "@/lib/textbook/hash.server";
import { completeUpload, putUploadChunk } from "@/lib/textbook/server/blobs";
import { createBook, createEdition } from "@/lib/textbook/server/books";
import {
  getEditionDetail,
  saveStructure,
} from "@/lib/textbook/server/editions";
import { assembleExchange } from "@/lib/textbook/server/exchange";
import {
  importPackage,
  type VerifiedArchive,
} from "@/lib/textbook/server/imports";
import { actorTextbookAcademy } from "@/lib/textbook/server/academy";
import type { TextbookDb } from "@/lib/textbook/server/sql";

import { type Db, openTextbookDb, rejected } from "../helpers/textbookPglite";
import {
  insertTeacher,
  pgliteTextbookDb,
  requestKey,
  sampleConfig,
} from "../helpers/textbookServerWorld";

const MIGRATION = "20261221120000_branch_textbook_academy";
const BEFORE = "20261218200000_problem_no_bare_tex";
const migrationSql = () =>
  readFileSync(
    path.join(process.cwd(), "prisma/migrations", MIGRATION, "migration.sql"),
    "utf8",
  );

let pg: Db;
let db: TextbookDb;

async function branch(
  name: string,
  academy: { name: string | null; latin: string | null } = {
    name: null,
    latin: null,
  },
): Promise<string> {
  const id = randomUUID();
  await pg.query(
    `INSERT INTO "branch" ("id", "name", "textbook_academy_name", "textbook_academy_latin") VALUES ($1, $2, $3, $4)`,
    [id, name, academy.name, academy.latin],
  );
  return id;
}

async function storedAcademy(editionId: string): Promise<unknown> {
  const { rows } = await pg.query<{ academy: unknown }>(
    `SELECT "config"->'academy' AS "academy" FROM "textbook_edition" WHERE "id" = $1`,
    [editionId],
  );
  return rows[0]?.academy ?? null;
}

/**
 * 발행을 흉내 낸다 — 발행 걸음(산출물 · 걸음 기록) 없이 상태만 바꾸려면 트리거를 잠시 끈다.
 * 켠 뒤의 «발행본은 못 바꾼다»는 진짜 트리거가 잰다.
 */
async function publishForTest(editionId: string): Promise<void> {
  await pg.exec(`ALTER TABLE "textbook_edition" DISABLE TRIGGER USER`);
  try {
    await pg.query(
      `UPDATE "textbook_edition" SET "status" = 'published', "published_at" = now(), "manifest_hash" = repeat('a', 64) WHERE "id" = $1`,
      [editionId],
    );
  } finally {
    await pg.exec(`ALTER TABLE "textbook_edition" ENABLE TRIGGER USER`);
  }
}

async function newBook(actor: TextbookActor, academy?: unknown) {
  const config = sampleConfig();
  const { book } = await createBook(db, actor, requestKey(actor, "book"), {
    config: (academy ? { ...config, academy } : config) as typeof config,
  });
  return { bookId: book.id, editionId: book.draftEditionId! };
}

beforeAll(async () => {
  pg = await openTextbookDb();
  db = pgliteTextbookDb(pg);
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

describe("마이그레이션 — 칸 둘 · CHECK", () => {
  it.each([
    ["앞뒤 공백", " 인재원", null],
    ["21자", "가".repeat(21), null],
    ["빈 이름", "", null],
    ["제어 문자", "가\u0007나", null],
    ["소문자 영문", "인재원", "injaewon"],
    ["영문 밖 글자", "인재원", "INJAEWON-1"],
    ["띄어쓰기 둘", "인재원", "A  B"],
    ["17자 영문", "인재원", "W".repeat(17)],
    ["이름 없이 영문만", null, "INJAEWON"],
  ])("거절 — %s", async (_label, name, latin) => {
    await rejected(
      pg.query(
        `INSERT INTO "branch" ("id", "name", "textbook_academy_name", "textbook_academy_latin") VALUES ($1, '지점', $2, $3)`,
        [randomUUID(), name, latin],
      ),
    );
  });
  it("받음 — 20자 이름 · 16자 영문 · 영문 없음 · 둘 다 없음", async () => {
    await branch("가", { name: "가".repeat(20), latin: "W".repeat(16) });
    await branch("나", { name: "모멘텀 수학", latin: null });
    await branch("다");
  });
});

describe("마이그레이션 — 침산 처음 값(이름으로 정확히 한 행)", () => {
  it("«인재원 침산» 한 행만 «인재원 수학» · «INJAEWON» — 다른 지점은 그대로", async () => {
    const old = await openTextbookDb({ until: BEFORE });
    try {
      const chimsan = randomUUID();
      const demo = randomUUID();
      await old.query(
        `INSERT INTO "branch" ("id", "name") VALUES ($1, '인재원 침산'), ($2, '데모 지점')`,
        [chimsan, demo],
      );
      await old.exec(migrationSql());
      const { rows } = await old.query<{
        id: string;
        a: string | null;
        l: string | null;
      }>(
        `SELECT "id", "textbook_academy_name" AS "a", "textbook_academy_latin" AS "l" FROM "branch"`,
      );
      const byId = new Map(rows.map((row) => [row.id, row]));
      expect(byId.get(chimsan)).toMatchObject({
        a: "인재원 수학",
        l: "INJAEWON",
      });
      expect(byId.get(demo)).toMatchObject({ a: null, l: null });
      expect(rows.filter((row) => row.a !== null)).toHaveLength(1);
    } finally {
      await old.close();
    }
  }, 120_000);
  it("같은 이름이 둘이면 아무것도 적지 않는다", async () => {
    const old = await openTextbookDb({ until: BEFORE });
    try {
      await old.query(
        `INSERT INTO "branch" ("id", "name") VALUES ($1, '인재원 침산'), ($2, '인재원 침산')`,
        [randomUUID(), randomUUID()],
      );
      await old.exec(migrationSql());
      const { rows } = await old.query(
        `SELECT 1 FROM "branch" WHERE "textbook_academy_name" IS NOT NULL`,
      );
      expect(rows).toHaveLength(0);
    } finally {
      await old.close();
    }
  }, 120_000);
});

describe("지점에서 고른다", () => {
  it("지점 없음 · 적은 값 · 지점 이름", async () => {
    const stored = await branch("인재원 침산", {
      name: "인재원 수학",
      latin: "INJAEWON",
    });
    const plain = await branch("데모 지점");
    expect(await actorTextbookAcademy(db, { branchId: null })).toEqual({
      name: "인재원 수학",
      latin: "INJAEWON",
    });
    expect(await actorTextbookAcademy(db, { branchId: stored })).toEqual({
      name: "인재원 수학",
      latin: "INJAEWON",
    });
    expect(await actorTextbookAcademy(db, { branchId: plain })).toEqual({
      name: "데모 지점",
      latin: null,
    });
  });
});

describe("판본에 얼린다", () => {
  it("새 교재 — 지점 값을 적고, 화면이 보낸 값은 버린다 · 기본 이름이면 키가 없다", async () => {
    const momentum = await branch("모멘텀 본원", {
      name: "모멘텀 수학",
      latin: "MOMENTUM",
    });
    const chimsan = await branch("침산 둘", {
      name: "인재원 수학",
      latin: "INJAEWON",
    });
    const teacher = await insertTeacher(pg, { branchId: momentum });
    const forged = await newBook(teacher, { name: "가짜 학원", latin: "FAKE" });
    expect(await storedAcademy(forged.editionId)).toEqual({
      name: "모멘텀 수학",
      latin: "MOMENTUM",
    });
    const plain = await newBook(await insertTeacher(pg, { branchId: chimsan }));
    expect(await storedAcademy(plain.editionId)).toBeNull();
    const lone = await newBook(await insertTeacher(pg));
    expect(await storedAcademy(lone.editionId)).toBeNull();
  });

  it("지점 값을 바꿔도 만든 초안은 그대로 · 구조 저장은 얼린 값을 지킨다", async () => {
    const branchId = await branch("바뀌는 지점", {
      name: "처음 이름",
      latin: "FIRST",
    });
    const teacher = await insertTeacher(pg, { branchId });
    const { editionId } = await newBook(teacher);
    await pg.query(
      `UPDATE "branch" SET "textbook_academy_name" = '나중 이름', "textbook_academy_latin" = NULL WHERE "id" = $1`,
      [branchId],
    );
    const detail = await getEditionDetail(db, teacher, editionId);
    expect(detail.config.academy).toEqual({
      name: "처음 이름",
      latin: "FIRST",
    });
    // 편집기가 다른 이름을 보내거나 키를 빼도 얼린 값이 남는다
    for (const config of [
      { ...detail.config, academy: { name: "편집기 이름", latin: null } },
      (({ academy: _a, ...rest }) => rest)(detail.config),
    ]) {
      const now = await getEditionDetail(db, teacher, editionId);
      await saveStructure(
        db,
        teacher,
        editionId,
        requestKey(teacher, "structure"),
        {
          expectedRevision: now.structureRevision,
          config: config as typeof detail.config,
          outline: [],
        },
      );
      expect(await storedAcademy(editionId)).toEqual({
        name: "처음 이름",
        latin: "FIRST",
      });
    }
    // 새 교재부터 바뀐다
    const next = await newBook(teacher);
    expect(await storedAcademy(next.editionId)).toEqual({
      name: "나중 이름",
      latin: null,
    });
  });

  it("새 판 · 복사본은 지금 지점의 이름으로 다시 얼린다 — 원본 판본은 그대로", async () => {
    const branchId = await branch("판 지점", {
      name: "판 이름",
      latin: "EDITION",
    });
    const teacher = await insertTeacher(pg, { branchId });
    const { bookId, editionId } = await newBook(teacher);
    await pg.query(
      `UPDATE "branch" SET "textbook_academy_name" = '다른 이름' WHERE "id" = $1`,
      [branchId],
    );
    await publishForTest(editionId);
    // 발행하면 잠긴다 — 설정(학원 이름)을 바꾸는 문장을 트리거가 거절한다
    await rejected(
      pg.query(
        `UPDATE "textbook_edition" SET "config" = jsonb_set("config", '{academy,name}', '"바꾼 이름"') WHERE "id" = $1`,
        [editionId],
      ),
    );
    const made = await createEdition(
      db,
      teacher,
      bookId,
      requestKey(teacher, "edition"),
      { sourceEditionId: editionId, label: "복사본" },
    );
    expect(await storedAcademy(made.edition.edition.editionId)).toEqual({
      name: "다른 이름",
      latin: "EDITION",
    });
    expect(await storedAcademy(editionId)).toEqual({
      name: "판 이름",
      latin: "EDITION",
    });
  });

  it("가져오기 — 꾸러미의 이름이 아니라 가져오는 사람의 지점 이름", async () => {
    const fromBranch = await branch("보낸 지점", {
      name: "보낸 학원",
      latin: "SENDER",
    });
    const toBranch = await branch("받는 지점", {
      name: "받는 학원",
      latin: null,
    });
    const from = await insertTeacher(pg, { branchId: fromBranch });
    const to = await insertTeacher(pg, { branchId: toBranch });
    const { editionId } = await newBook(from);
    const exchange: TextbookExchange = await assembleExchange(db, editionId, {
      exportedAt: "2026-12-21T00:00:00.000Z",
    });
    expect(exchange.config.academy).toEqual({
      name: "보낸 학원",
      latin: "SENDER",
    });
    const archive: VerifiedArchive = {
      exchange,
      files: new Map(),
      validation: {},
    };
    const zip = Buffer.from(`PK-${randomUUID()}`);
    await putUploadChunk(db, to, sha256(zip), 0, zip);
    const upload = await completeUpload(db, to, sha256(zip), {
      byteLength: zip.length,
    });
    const result = await importPackage(
      db,
      to,
      requestKey(to, "import"),
      { mode: "copy", uploadId: upload.uploadId, expectedSha256: sha256(zip) },
      async () => archive,
      async () => {
        throw new Error("그림 없음");
      },
    );
    expect(result.editionId).toBeTruthy();
    expect(await storedAcademy(result.editionId!)).toEqual({
      name: "받는 학원",
      latin: null,
    });
  });
});
