/**
 * 최상위 계정의 마스터 키(2026-12-23). 키는 이 컴퓨터의 파일에만, DB 에는 sha256 만 있다. 키 값은 출력하지 않는다.
 *
 *   npx tsx --env-file=.env scripts/admin/master-key.ts status
 *   npx tsx --env-file=.env scripts/admin/master-key.ts init <계정 이메일>        — 키 파일을 새로 만들고 등록
 *   npx tsx --env-file=.env scripts/admin/master-key.ts revoke-super <이메일>     — 다른 최고관리자 권한 회수
 */
import { createHash, randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const FILE =
  process.env.TODAYS_MATH_MASTER_KEY_FILE ??
  path.join(homedir(), ".config/todays-math/master.key");
const sha = (value: string) =>
  createHash("sha256").update(value, "utf8").digest("hex");
type Entry = { user_id: string; email: string; key_sha256: string };

function readKey(): string {
  if (!existsSync(FILE)) throw new Error(`마스터 키 파일이 없다: ${FILE}`);
  if (statSync(FILE).mode & 0o077)
    throw new Error(`키 파일을 다른 사용자가 읽을 수 있다 — chmod 600 ${FILE}`);
  return readFileSync(FILE, "utf8").trim();
}

async function main() {
  const [command, email] = process.argv.slice(2);
  const db = new PrismaClient();
  const entries = () =>
    db.$queryRaw<
      Entry[]
    >`SELECT p.user_id::text, u.email, p.key_sha256 FROM master_guard.protected_account p JOIN public."user" u ON u.id = p.user_id`;
  try {
    if (command === "init" && email) {
      if ((await entries()).length)
        throw new Error("이미 등록된 최상위 계정이 있다");
      const user = await db.user.findFirst({
        where: { email, deletedAt: null, isSuperAdmin: true },
        select: { id: true },
      });
      if (!user) throw new Error("살아 있는 최고관리자 계정이 아니다");
      const key = randomBytes(32).toString("base64url");
      mkdirSync(path.dirname(FILE), { recursive: true, mode: 0o700 });
      writeFileSync(FILE, key + "\n", { flag: "wx", mode: 0o600 });
      try {
        await db.$executeRaw`INSERT INTO master_guard.protected_account (user_id, key_sha256) VALUES (${user.id}::uuid, ${sha(key)})`;
      } catch (error) {
        unlinkSync(FILE); // 방금 만든, 등록되지 못한 키
        throw error;
      }
      console.log(`등록했다 — ${email} · 키 파일 ${FILE}`);
    } else if (command === "status") {
      const rows = await entries();
      const key = existsSync(FILE) ? readKey() : null;
      for (const row of rows)
        console.log(
          `${row.email} — 보호됨 · 이 컴퓨터의 키 ${key && sha(key) === row.key_sha256 ? "맞음" : "안 맞음"}`,
        );
      if (!rows.length) console.log("등록된 최상위 계정이 없다");
    } else if (command === "revoke-super" && email) {
      const row = (await entries())[0];
      if (!row || sha(readKey()) !== row.key_sha256)
        throw new Error("마스터 키가 맞지 않는다");
      if (row.email.toLowerCase() === email.toLowerCase())
        throw new Error("최상위 계정의 권한은 회수하지 않는다");
      await db.$transaction(async (tx) => {
        const target = await tx.user.findFirst({
          where: { email, isSuperAdmin: true },
          select: { id: true },
        });
        if (!target) throw new Error("최고관리자 계정이 아니다");
        await tx.user.update({
          where: { id: target.id },
          data: { isSuperAdmin: false },
        });
        await tx.accountAuditLog.create({
          data: {
            userId: target.id,
            actorId: row.user_id,
            action: "account.super_admin_revoked",
            outcome: "success",
            details: { via: "master-key" },
          },
        });
      });
      console.log(`최고관리자 권한을 회수했다 — ${email}`);
    } else
      throw new Error(
        "사용: master-key.ts status | init <이메일> | revoke-super <이메일>",
      );
  } finally {
    await db.$disconnect();
  }
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
