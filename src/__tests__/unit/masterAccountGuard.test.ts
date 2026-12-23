// @vitest-environment node
/** 최상위 계정 보호(2026-12-23) — 마스터 키 없이는 권한 · 상태를 못 바꾸고, 본인이 쓰는 칸은 그대로 바뀐다. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";

const SQL = readFileSync(
  "prisma/migrations/20261223140000_master_account_guard/migration.sql",
  "utf8",
);
const TOP = "00000000-0000-4000-8000-000000000001";
const OTHER = "00000000-0000-4000-8000-000000000002";
const KEY = "test-master-key";
const hash = createHash("sha256").update(KEY).digest("hex");
let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`CREATE TABLE "user" (id uuid PRIMARY KEY, email text, name text, password_hash text, session_version int DEFAULT 0,
    eywa_user_id uuid, role text DEFAULT 'director', is_admin bool DEFAULT true, is_super_admin bool DEFAULT true, branch_id uuid, branch_role text,
    approval_status text DEFAULT 'approved', disabled_menus text[] DEFAULT '{}', deleted_at timestamptz, suspended_at timestamptz,
    manual_suspended_at timestamptz, auth_source text DEFAULT 'local');
    INSERT INTO "user" (id, email) VALUES ('${TOP}', 'top@example.com'), ('${OTHER}', 'other@example.com');`);
  await db.exec(SQL);
});
const register = () =>
  db.query(
    "INSERT INTO master_guard.protected_account (user_id, key_sha256) VALUES ($1, $2)",
    [TOP, hash],
  );

describe("최상위 계정 보호", () => {
  it.each([
    "is_super_admin = false",
    "is_admin = false",
    "email = 'x@example.com'",
    "role = 'reviewer'",
    "approval_status = 'pending'",
    "suspended_at = now()",
    "manual_suspended_at = now()",
    "deleted_at = now()",
    "disabled_menus = '{bank}'",
    "branch_role = 'teacher'",
    `branch_id = '${OTHER}'`,
    "auth_source = 'eywa'",
  ])("키 없이 막는다: %s", async (set) => {
    await register();
    await expect(
      db.query(`UPDATE "user" SET ${set} WHERE id = $1`, [TOP]),
    ).rejects.toThrow("master_account_protected");
    await db.query(`UPDATE "user" SET ${set} WHERE id = $1`, [OTHER]);
  });

  it("키 없이 지우지 못하고 틀린 키도 막는다", async () => {
    await register();
    await expect(
      db.query(`DELETE FROM "user" WHERE id = $1`, [TOP]),
    ).rejects.toThrow("master_account_protected");
    await db.query("SELECT set_config('app.master_key', 'wrong', false)");
    await expect(
      db.query(`UPDATE "user" SET is_admin = false WHERE id = $1`, [TOP]),
    ).rejects.toThrow("master_account_protected");
  });

  it("본인이 바꾸는 이름 · 비밀번호 · 세션 · eywa 연결은 막지 않는다", async () => {
    await register();
    const done = await db.query(
      `UPDATE "user" SET name='a', password_hash='b', session_version=1, eywa_user_id=$2 WHERE id=$1`,
      [TOP, OTHER],
    );
    expect(done.affectedRows).toBe(1);
  });

  it("맞는 키는 그 거래 안에서만 연다", async () => {
    await register();
    await db.transaction(async (tx) => {
      await tx.query("SELECT set_config('app.master_key', $1, true)", [KEY]);
      await tx.query(`UPDATE "user" SET disabled_menus='{bank}' WHERE id=$1`, [
        TOP,
      ]);
    });
    await expect(
      db.query(`UPDATE "user" SET is_admin=false WHERE id=$1`, [TOP]),
    ).rejects.toThrow("master_account_protected");
  });

  it("보호 목록도 키 없이 바꾸거나 지우지 못한다", async () => {
    await register();
    await expect(
      db.query("DELETE FROM master_guard.protected_account"),
    ).rejects.toThrow("master_account_protected");
    await expect(
      db.query(
        "UPDATE master_guard.protected_account SET key_sha256 = repeat('0', 64)",
      ),
    ).rejects.toThrow("master_account_protected");
  });

  it("등록이 없으면 아무것도 막지 않는다", async () => {
    await db.query(`UPDATE "user" SET is_admin=false WHERE id=$1`, [TOP]);
    expect(
      (await db.query(`DELETE FROM "user" WHERE id=$1`, [TOP])).affectedRows,
    ).toBe(1);
  });
});
