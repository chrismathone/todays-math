/**
 * node --conditions=react-server --env-file=<read-db-env> --import tsx + *   scripts/qa/mcq-stock/dryRunRegistration.ts <questions.json> <previous-batch-audit.json> <output>
 */
import { randomUUID } from "node:crypto";
import {
  linkSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { sha256 } from "@/lib/examStudy/identity";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { readOnly, safeCode } from "../../db/problem-actual-format";
import {
  type Registration,
  collisionDecisions,
  excludedExport,
  proveRegistration,
  stockExport,
} from "@/lib/examStudy/choiceStock/registration";
import { constructionsForStock } from "@/lib/examStudy/choiceStock/stockConstructions";

const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(file, "utf8"));

// Publish complete files. A resumed run must agree byte-for-byte with its
// prior manifest and proof receipts before it can export POST input.
function publish(file: string, value: unknown, replace = false) {
  const bytes = JSON.stringify(value, null, 2) + "\n";
  const temp = file + ".partial-" + randomUUID();
  writeFileSync(temp, bytes, { flag: "wx", mode: 0o600 });
  try {
    if (replace) renameSync(temp, file);
    else linkSync(temp, file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    if (readFileSync(file, "utf8") !== bytes)
      throw Error("RESUME_ARTIFACT_CONFLICT");
  } finally {
    rmSync(temp, { force: true });
  }
}

async function inspectBank(entries: readonly Registration[]) {
  const datasourceUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!datasourceUrl) throw Error("MISSING_READ_DB_ENV");
  const db = new PrismaClient({ datasourceUrl, log: [] });
  try {
    return await readOnly(db, async (tx) => {
      const [{ checkedAt }] = await tx.$queryRaw<
        { checkedAt: Date }[]
      >`SELECT now() AS "checkedAt"`;
      const units = await tx.unit.findMany({
        where: { grade: { in: ["중1", "중2", "중3"] } },
        select: { id: true, grade: true, chapter: true, section: true },
      });
      const bank = await tx.problem.findMany({
        where: {
          OR: [
            {
              unitId: {
                in: [...new Set(entries.map((entry) => entry.unit.id))],
              },
            },
            { externalId: { in: entries.map((entry) => entry.id) } },
          ],
        },
        select: {
          id: true,
          unitId: true,
          externalId: true,
          familyKey: true,
          content: true,
          answer: true,
          solution: true,
          choiceFigureIndex: true,
          figureUrls: true,
          figureSvg: true,
          source: true,
          pool: true,
          difficulty: true,
          problemType: true,
          questionType: true,
          reviewStatus: true,
          directUseAllowed: true,
        },
      });
      return {
        checkedAt: checkedAt.toISOString(),
        unitCount: units.length,
        rowsCompared: bank.length,
        decisions: collisionDecisions(entries, units, bank),
      };
    });
  } finally {
    await db.$disconnect();
  }
}

async function main() {
  const [, , inputFile, auditFile, output, ...extra] = process.argv;
  if (!output || extra.length) throw Error("INVALID_DRY_RUN_ARGUMENTS");
  const stock = stockExport.parse(readJson(inputFile));
  const excluded = excludedExport
    .parse(readJson(auditFile))
    .sort((a, b) => a.id.localeCompare(b.id));
  const rows = stock.questions.sort((a, b) => a.id.localeCompare(b.id));
  if (new Set(rows.map(({ id }) => id)).size !== rows.length)
    throw Error("STOCK_ID_COLLISION");
  const dir = join(output, "proofs");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const manifest = {
    revision: 1,
    stockSnapshot: stock.queriedAt,
    inputDigest: sha256([rows, excluded]),
    ids: rows.map(({ id }) => id),
    excludedIds: excluded.map(({ id }) => id),
  };
  publish(join(output, "input.json"), manifest);

  const registered = new Map(
    (await loadStudyFamilies()).map((family) => [family.id, family]),
  );
  const authored = new Map(
    constructionsForStock.map((family) => [family.id, family]),
  );
  const excludedIds = new Set(manifest.excludedIds);
  const entries: Registration[] = [];
  const invalid: { id: string; state: string }[] = [];
  for (const row of rows) {
    let receipt;
    try {
      receipt = proveRegistration(row, registered, authored, excludedIds);
      entries.push(receipt);
    } catch (error) {
      receipt = { id: row.id, state: safeCode(error) };
      invalid.push(receipt);
    }
    publish(join(dir, row.id + ".json"), receipt);
  }
  // A resumed run rechecks the live bank. Prior decisions are never authority
  // to send a write or to attach a bank row to a candidate.
  const bank = await inspectBank(entries);
  const decisions = new Map(
    bank.decisions.map((decision) => [decision.id, decision]),
  );
  const origins = Object.fromEntries(
    [...Map.groupBy(entries, ({ origin }) => origin)].map(
      ([origin, matches]) => [origin, matches.length],
    ),
  );
  const states = Object.fromEntries(
    [...Map.groupBy(bank.decisions, ({ state }) => state)].map(
      ([state, matches]) => [state, matches.length],
    ),
  );
  const inputs = entries
    .filter(({ id }) => decisions.get(id)?.state === "manual-pending-input")
    .map(({ id, candidateDigest, body }) => ({ id, candidateDigest, body }));
  const report = {
    inputDigest: manifest.inputDigest,
    ...bank,
    origins,
    states,
    invalid,
  };
  const runFile = "run-" + sha256(report) + ".json";
  publish(join(output, runFile), report);
  publish(
    join(output, "pending-inputs.json"),
    {
      kind: "review-preview",
      route: "POST /api/problems",
      expectedReviewStatus: "pending",
      evidence: runFile,
      inputs,
    },
    true,
  );
  console.log(
    JSON.stringify({
      checkedAt: bank.checkedAt,
      rowsCompared: bank.rowsCompared,
      origins,
      states,
      invalid: invalid.length,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(safeCode(error));
  process.exitCode = 1;
});
