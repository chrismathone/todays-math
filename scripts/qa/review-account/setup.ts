import { homedir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import { SetupError } from "./credentials";
import { readDatabaseTarget, setupFailureMessage } from "./diagnostics";

async function main() {
  const parsed = parseArgs({
    options: {
      "owner-id": { type: "string" },
      "actor-id": { type: "string" },
      "teacher-email": { type: "string" },
      grade: { type: "string", default: "중2" },
      apply: { type: "boolean" },
      teardown: { type: "boolean" },
    },
  }).values;
  if (!parsed["owner-id"] || !parsed["teacher-email"])
    throw new SetupError("--owner-id와 --teacher-email이 필요합니다.");
  if (parsed.apply && parsed.teardown)
    throw new SetupError("--teardown은 드라이런만 지원합니다.");

  const url = process.env.DATABASE_URL;
  const { hostname, database } = readDatabaseTarget(url, parsed.apply === true);
  const file = resolve(homedir(), ".config/todays-math/review-account.json");
  console.log(
    `대상 DB ${JSON.stringify(hostname)} · ${JSON.stringify(database)}`,
  );
  console.log(`계정 파일 ${file}`);

  // Use the app's singleton without Prisma's raw error messages in this CLI.
  const prisma = new PrismaClient({ datasourceUrl: url, log: [] });
  (globalThis as typeof globalThis & { prisma: PrismaClient }).prisma = prisma;
  try {
    const { runReviewSetup } = await import("./provision");
    const entries = await runReviewSetup(
      {
        ownerId: parsed["owner-id"],
        actorId: parsed["actor-id"],
        teacherEmail: parsed["teacher-email"],
        grade: parsed.grade,
        mode: parsed.apply ? "apply" : parsed.teardown ? "teardown" : "dry-run",
      },
      file,
    );
    for (const { action, resource, id } of entries)
      console.log([action, resource, id].filter(Boolean).join(" · "));
  } finally {
    await prisma.$disconnect();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  void main().catch((error: unknown) => {
    console.error(setupFailureMessage(error));
    process.exitCode = 1;
  });
