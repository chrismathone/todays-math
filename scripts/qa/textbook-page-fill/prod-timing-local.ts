/** Disposable local HTTP exercise. This process only binds and calls loopback. */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { hash } from "bcryptjs";
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";
import { openScanPostgres } from "@/__tests__/helpers/conceptBlankPostgres";
import { auditBankProblems, auditUnits } from "./auditCases";
import { saveCredentials } from "../review-account/credentials";

async function main() {
  // Next can load these files even when the child environment is explicitly set.
  if (
    [".env", ".env.local", ".env.development", ".env.development.local"].some(
      (file) => existsSync(file),
    )
  ) {
    console.error(
      "로컬 검증은 Next 환경 파일이 없는 작업 폴더에서 실행해 주세요.",
    );
    process.exitCode = 1;
    return;
  }
  const pg = await openScanPostgres({ serviceClient: true });
  const privateDir = await mkdtemp(join(tmpdir(), "textbook-timing-local-"));
  let next: ReturnType<typeof spawn> | undefined;
  try {
    const branch = await pg.prisma.branch.create({
      data: { name: "로컬 인쇄 검수" },
    });
    const login = "local-book-timing@aywa.invalid";
    const password = randomBytes(18).toString("base64url");
    const teacher = await pg.prisma.user.create({
      data: {
        name: "로컬 검수 교사",
        email: login,
        passwordHash: await hash(password, 10),
        branchId: branch.id,
        approvalStatus: "approved",
        branchRole: "teacher",
        disabledMenus: ALL_WORKSPACE_MENUS.filter(
          (menu) => !["textbook", "concept", "conceptBlank"].includes(menu),
        ),
      },
    });
    for (const grade of ["중1", "중2"] as const) {
      for (const [i, unit] of auditUnits(grade, 3).entries()) {
        const created = await pg.prisma.unit.create({
          data: {
            ...unit,
            problemCodePrefix: `J${grade[1]}${String(unit.orderIndex).padStart(4, "0")}`,
            semester: 1,
          },
        });
        // exam-wiring: 테스트 — 로컬 PGlite에서 교재 처리 시간만 잰다.
        await pg.prisma.problem.createMany({
          data: [...auditBankProblems(grade, i * 13)].map((problem) => ({
            ...problem,
            unitId: created.id,
            source: "manual",
            reviewStatus: "approved",
            directUseAllowed: true,
            pool: "shared",
          })),
        });
      }
    }
    const credentialsFile = join(privateDir, "account.json");
    const unusedStudent = () => ({
      id: randomUUID(),
      login: "unused-qa",
      password: randomBytes(18).toString("base64url"),
    });
    await saveCredentials(credentialsFile, {
      version: 1,
      ownerId: teacher.id,
      branchId: branch.id,
      grade: "중2",
      teacher: { id: teacher.id, login, password },
      classId: randomUUID(),
      students: [unusedStudent(), unusedStudent()],
    });

    const socket = createServer().listen(0, "127.0.0.1");
    await once(socket, "listening");
    const address = socket.address();
    if (!address || typeof address === "string")
      throw new Error("Local test port unavailable");
    await new Promise<void>((resolve, reject) =>
      socket.close((error) => (error ? reject(error) : resolve())),
    );
    const origin = `http://127.0.0.1:${address.port}`;
    next = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--webpack",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(address.port),
      ],
      {
        detached: true,
        stdio: "ignore",
        env: {
          PATH: process.env.PATH,
          DATABASE_URL: pg.databaseUrl,
          DIRECT_URL: pg.databaseUrl,
          AUTH_URL: origin,
          AUTH_SECRET: randomBytes(32).toString("hex"),
          AUTH_TRUST_HOST: "true",
          NEXT_TELEMETRY_DISABLED: "1",
          NODE_ENV: "development",
          TEXTBOOK_RECOVERY_WRITER_ENABLED: "true",
          TEXTBOOK_THREE_EDITIONS: "on",
          TEXTBOOK_PAGE_FLOW: teacher.id,
          TEXTBOOK_EXERCISE_FILL: teacher.id,
          TEXTBOOK_LECTURE_CHECKS: teacher.id,
          CONCEPT_BLANK_ASSIGNED_PRINT: teacher.id,
          // Used for PDF QR bytes only. HTTP calls still go exclusively to the loopback server.
          TEXTBOOK_PUBLIC_ORIGIN: "https://textbook.todays-math.kr",
          SHARED_FIGURE_ASSETS_EXTERNALIZED: "0",
        },
      },
    );
    let ready = false;
    for (let tries = 0; tries < 40 && !ready; tries++) {
      if (next.exitCode !== null) throw new Error("Next dev exited");
      const response = await fetch(origin + "/api/auth/csrf", {
        signal: AbortSignal.timeout(8_000),
      }).catch(() => null);
      ready = response?.status === 200;
      await response?.body?.cancel().catch(() => undefined);
      if (!ready) await sleep(1_000);
    }
    if (!ready) throw new Error("Local Auth.js endpoint unavailable");
    const runner = spawn(
      process.execPath,
      [
        "--conditions=react-server",
        "--import",
        "tsx",
        "scripts/qa/textbook-page-fill/prod-timing.ts",
        "--origin",
        origin,
        "--credentials-file",
        credentialsFile,
        ...process.argv.slice(2),
      ],
      { stdio: "inherit" },
    );
    const [code] = await once(runner, "close");
    process.exitCode = code === 0 ? 0 : 1;
  } finally {
    if (next?.pid && next.exitCode === null) {
      const closed = once(next, "close");
      process.kill(-next.pid, "SIGTERM");
      await closed;
    }
    await pg.close();
    await rm(privateDir, { recursive: true, force: true });
  }
}

void main().catch(() => {
  console.error("로컬 교재 실측 준비 또는 실행에 실패했습니다.");
  process.exitCode = 1;
});
