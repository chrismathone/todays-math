/** Classifier-version transitions for the bank revision counter (DB first), oldest first —
 * `FORMAT_TRANSITIONS` in apply-bank-read-revision-migration.ts. The tool works on the first one
 * not yet recorded; --apply applies every pending one in order, each in its own transaction.
 * Default: READ ONLY preflight — prints how many shared rows sit on each version and whether the
 * new classifier agrees with every stored fact. Only the lead may run ALLOW_SHARED_IMPORT=1 --apply.
 *
 *   npx tsx --env-file=<env> scripts/db/apply-bank-format-version-migration.ts [--report <json>]
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<env> scripts/db/apply-bank-format-version-migration.ts --apply
 *     [--statement-timeout-seconds <120..900>]   기본 120. 22만 행 규모의 DO 블록은 120초를 넘는다(2026-12-23).
 *
 * Apply = ONE transaction: lock_timeout 3s · advisory lock · the migration's LOCK (four tables,
 * SHARE ROW EXCLUSIVE) · re-classify every row on the previous version with the new classifier and
 * refuse on any changed fact · the migration's DO block (recount = previous count, else RAISE) ·
 * exact Prisma history row · post-check of catalog and counter. Any failure rolls everything back.
 * Never runs prisma migrate deploy.
 */
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";
import { ACTUAL_FORMAT_VERSION } from "../../src/lib/problem/actualFormat";
import {
  BANK_REVISION_PATH,
  FORMAT_TRANSITIONS,
  FORMAT_TRANSITION_MIGRATION,
  type FormatTransition,
  bankRevisionCatalog,
  expectedFormatVersion,
  validateBankRevisionCatalog,
  verifyBankRevisionCounter,
} from "./apply-bank-read-revision-migration";
import {
  FORMAT_VALUES,
  ROOT,
  classifyFact,
  hasFormatColumns,
  readOnly,
  readPage,
  safeCode,
  sha256,
  splitMigration,
  type SqlClient,
} from "./problem-actual-format";

export { FORMAT_TRANSITION_MIGRATION };
/** The newest transition (this checkout's classifier) — the default for every helper below. */
const LATEST = FORMAT_TRANSITIONS[FORMAT_TRANSITIONS.length - 1];
export const transitionPath = (t: FormatTransition) =>
  resolve(ROOT, "prisma/migrations", t.migration, "migration.sql");
export const FORMAT_TRANSITION_PATH = transitionPath(LATEST);
export const FORMAT_TRANSITION_FROM = LATEST.from;
export const FORMAT_TRANSITION_TO = LATEST.to;

export type TransitionScan = {
  rows: number;
  unstamped: number;
  atFrom: number;
  atTo: number;
  otherVersion: number;
  agree: number;
  formatChanged: number;
  digestChanged: number;
  byFormat: Record<string, number>;
  /** Changed facts — hashed ids only (row contents never leave the database). */
  changes: {
    rowHash: string;
    from: string;
    to: string;
    digestChanged: boolean;
  }[];
};

/** Re-classify every shared row stamped with the transition's previous version (with this
 * checkout's classifier). Read only. */
export async function scanTransition(
  tx: SqlClient,
  batchSize = 500,
  t: FormatTransition = LATEST,
): Promise<TransitionScan> {
  if (!(await hasFormatColumns(tx))) throw new Error("FORMAT_COLUMNS_MISSING");
  const scan: TransitionScan = {
    rows: 0,
    unstamped: 0,
    atFrom: 0,
    atTo: 0,
    otherVersion: 0,
    agree: 0,
    formatChanged: 0,
    digestChanged: 0,
    byFormat: Object.fromEntries(FORMAT_VALUES.map((f) => [f, 0])),
    changes: [],
  };
  let cursor: string | null = null;
  while (true) {
    const page = await readPage(tx, cursor, batchSize, true);
    if (!page.length) break;
    for (const row of page) {
      scan.rows++;
      if (row.actualFormat === null) scan.unstamped++;
      else if (row.actualFormatVersion === t.to) scan.atTo++;
      else if (row.actualFormatVersion !== t.from) scan.otherVersion++;
      else {
        scan.atFrom++;
        const fact = classifyFact(row, t.to);
        const formatChanged = fact.actualFormat !== row.actualFormat;
        const digestChanged =
          fact.actualFormatDigest !== row.actualFormatDigest;
        if (formatChanged) scan.formatChanged++;
        if (digestChanged) scan.digestChanged++;
        if (!formatChanged && !digestChanged) {
          scan.agree++;
          scan.byFormat[fact.actualFormat] =
            (scan.byFormat[fact.actualFormat] ?? 0) + 1;
        } else if (scan.changes.length < 50)
          scan.changes.push({
            rowHash: sha256(row.id).slice(0, 16),
            from: row.actualFormat!,
            to: fact.actualFormat,
            digestChanged,
          });
      }
    }
    cursor = page[page.length - 1].id;
  }
  return scan;
}

/** Restamping only renames the version when every stored fact is what the new classifier says. */
export function assertTransitionSafe(scan: TransitionScan) {
  if (scan.formatChanged || scan.digestChanged)
    throw new Error("FORMAT_TRANSITION_FACT_CHANGED");
  if (scan.agree !== scan.atFrom)
    throw new Error("FORMAT_TRANSITION_SCAN_INCONSISTENT");
}

export async function transitionHistory(
  tx: SqlClient,
  t: FormatTransition = LATEST,
) {
  return tx.$queryRaw<
    {
      checksum: string;
      finished_at: Date | null;
      rolled_back_at: Date | null;
    }[]
  >`
    SELECT checksum,finished_at,rolled_back_at FROM public._prisma_migrations WHERE migration_name=${t.migration}`;
}

/** "pending" — no history for this transition and the singleton carries its `from` (every earlier
 *  transition recorded). "applied" — the exact history row exists and the singleton carries the
 *  version the recorded chain ends at (this `to`, or a later transition's). */
export async function transitionStatus(
  tx: SqlClient,
  checksum: string,
  baseChecksum: string,
  t: FormatTransition = LATEST,
): Promise<"pending" | "applied"> {
  const history = await transitionHistory(tx, t);
  const expected = await expectedFormatVersion(tx);
  const catalog = await bankRevisionCatalog(tx);
  if (!history.length) {
    if (expected !== t.from)
      throw new Error("FORMAT_TRANSITION_PREVIOUS_PENDING");
    if (
      validateBankRevisionCatalog(catalog, baseChecksum, t.from) !== "applied"
    )
      throw new Error("BANK_REVISION_BASE_NOT_APPLIED");
    return "pending";
  }
  if (
    history.length === 1 &&
    history[0].checksum === checksum &&
    history[0].finished_at &&
    !history[0].rolled_back_at &&
    validateBankRevisionCatalog(catalog, baseChecksum, expected) === "applied"
  )
    return "applied";
  throw new Error("FORMAT_TRANSITION_CATALOG_MISMATCH");
}

export function readTransitionMigration(t: FormatTransition = LATEST) {
  const raw = readFileSync(transitionPath(t), "utf8");
  const statements = splitMigration(raw);
  // Each draft names exactly its own two versions. A later parser change moves ACTUAL_FORMAT_VERSION
  // again and must ship its own transition (one more FORMAT_TRANSITIONS entry) — fail closed here.
  if (
    statements.length !== 2 ||
    !raw.includes(`from_version constant text := '${t.from}'`) ||
    !raw.includes(`to_version constant text := '${t.to}'`)
  )
    throw new Error("FORMAT_TRANSITION_MIGRATION_CHANGED");
  return { raw, statements, checksum: sha256(raw.replaceAll("\r", "")) };
}

/** Bounds for one statement of the apply transaction. The default is the limit every earlier transition ran with. */
export const STATEMENT_TIMEOUT_SECONDS = { default: 120, max: 900 } as const;

export function parseTransitionArgs(args: readonly string[]) {
  let apply = false,
    report: string | undefined,
    seconds: number | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--apply") apply = true;
    else if (args[i] === "--report" && args[i + 1]) report = args[++i];
    else if (args[i] === "--statement-timeout-seconds") {
      const value = args[++i] ?? "";
      if (
        seconds !== undefined ||
        !/^[1-9]\d{2}$/.test(value) ||
        Number(value) < STATEMENT_TIMEOUT_SECONDS.default ||
        Number(value) > STATEMENT_TIMEOUT_SECONDS.max
      )
        throw new Error("STATEMENT_TIMEOUT_OUT_OF_RANGE");
      seconds = Number(value);
    } else throw new Error("UNKNOWN_ARGUMENT");
  }
  // The preflight is read only and keeps its own limits — accepting the flag there would only look like it worked.
  if (seconds !== undefined && !apply)
    throw new Error("STATEMENT_TIMEOUT_REQUIRES_APPLY");
  return {
    apply,
    report,
    statementTimeoutSeconds: seconds ?? STATEMENT_TIMEOUT_SECONDS.default,
  };
}

/** Room for the locked scan and the post-checks around the one long statement; 300s at the default. */
export const transitionTransactionTimeoutMs = (statementSeconds: number) =>
  (statementSeconds + 180) * 1000;

/** Transaction-local limits only: the connection keeps its own values after COMMIT or ROLLBACK. */
export async function setTransitionLimits(
  tx: Pick<SqlClient, "$queryRaw">,
  statementSeconds: number,
) {
  await tx.$queryRaw`SELECT set_config('lock_timeout','3s',true),
    set_config('statement_timeout',${`${statementSeconds}s`}::text,true)`;
}

/** safeCode, plus the bare SQLSTATE of a failed raw query. Never the message or any other Prisma detail. */
export function transitionFailure(error: unknown): string {
  const code = safeCode(error);
  const state = (error as { meta?: { code?: unknown } } | null)?.meta?.code;
  return code === "P2010" &&
    typeof state === "string" &&
    /^[0-9A-Z]{5}$/.test(state)
    ? `${code} SQLSTATE=${state}`
    : code;
}

async function main() {
  const { apply, report, statementTimeoutSeconds } = parseTransitionArgs(
    process.argv.slice(2),
  );
  if (apply && process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("SHARED_WRITE_GATE_CLOSED");
  // The chain must end at this checkout's classifier — otherwise the scan would judge with the wrong rules.
  if (FORMAT_TRANSITION_TO !== ACTUAL_FORMAT_VERSION)
    throw new Error("FORMAT_TRANSITION_CHAIN_BEHIND_CLASSIFIER");
  const baseChecksum = sha256(
    readFileSync(BANK_REVISION_PATH, "utf8").replaceAll("\r", ""),
  );
  const drafts = FORMAT_TRANSITIONS.map((t) => ({
    t,
    ...readTransitionMigration(t),
  }));
  const db = new PrismaClient({ log: [] });
  try {
    while (true) {
      const pre = await readOnly(db, async (tx) => {
        let next: (typeof drafts)[number] | undefined;
        for (const draft of drafts)
          if (
            (await transitionStatus(
              tx,
              draft.checksum,
              baseChecksum,
              draft.t,
            )) === "pending"
          ) {
            next = draft;
            break;
          }
        await verifyBankRevisionCounter(tx);
        const [counter] = await tx.$queryRaw<
          { invalid: string }[]
        >`SELECT invalid_format_count::text AS invalid FROM public.bank_read_revision WHERE id=1`;
        return {
          next,
          counter: counter.invalid,
          scan: next ? await scanTransition(tx, 500, next.t) : undefined,
        };
      });
      if (!pre.next || !pre.scan) {
        console.log(
          JSON.stringify({
            mode: apply ? "apply" : "read-only-preflight",
            status: "applied",
            current: FORMAT_TRANSITION_TO,
            invalidFormatCount: pre.counter,
          }),
        );
        return;
      }
      const { t, statements, checksum } = pre.next;
      const summary = {
        mode: apply ? "apply" : "read-only-preflight",
        migration: t.migration,
        checksum,
        from: t.from,
        to: t.to,
        status: "pending",
        invalidFormatCount: pre.counter,
        ...pre.scan,
        ...(apply && { statementTimeoutSeconds }),
        willRestamp: pre.scan.atFrom,
        expectedCounterAfter: pre.counter,
        note: "판만 옮긴다(형식 · 입력 지문은 그대로). 재집계 수 = 옛 수가 아니면 마이그레이션이 RAISE 로 전체를 되돌린다.",
      };
      if (report)
        writeFileSync(report, JSON.stringify(summary, null, 2) + "\n");
      console.log(
        JSON.stringify({ ...summary, changes: summary.changes.length }),
      );
      assertTransitionSafe(pre.scan);
      if (!apply) return;
      await db.$transaction(
        async (tx) => {
          await setTransitionLimits(tx, statementTimeoutSeconds);
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(20261021,90000)`;
          if (
            (await transitionStatus(tx, checksum, baseChecksum, t)) !==
            "pending"
          )
            throw new Error("FORMAT_TRANSITION_APPLIED_CONCURRENTLY");
          await verifyBankRevisionCounter(tx);
          const [before] = await tx.$queryRaw<
            { invalid: string }[]
          >`SELECT invalid_format_count::text AS invalid FROM public.bank_read_revision WHERE id=1`;
          await tx.$executeRawUnsafe(statements[0]); // LOCK — writers wait from here until COMMIT
          assertTransitionSafe(await scanTransition(tx, 500, t)); // same snapshot as the restamp below
          await tx.$executeRawUnsafe(statements[1]); // DO block: guard · recount · restamp · recount = previous
          await tx.$executeRaw`INSERT INTO public._prisma_migrations
          (id,checksum,finished_at,migration_name,logs,rolled_back_at,started_at,applied_steps_count)
          VALUES (${randomUUID()},${checksum},now(),${t.migration},NULL,NULL,now(),1)`;
          if (
            (await transitionStatus(tx, checksum, baseChecksum, t)) !==
            "applied"
          )
            throw new Error("FORMAT_TRANSITION_POSTCHECK_FAILED");
          await verifyBankRevisionCounter(tx);
          const [after] = await tx.$queryRaw<
            { invalid: string }[]
          >`SELECT invalid_format_count::text AS invalid FROM public.bank_read_revision WHERE id=1`;
          if (after.invalid !== before.invalid)
            throw new Error("FORMAT_TRANSITION_COUNT_CHANGED");
        },
        {
          timeout: transitionTransactionTimeoutMs(statementTimeoutSeconds),
          maxWait: 20_000,
        },
      );
      console.log(
        `분류기 판 옮기기 완료(${t.migration}) — singleton 과 형식 칸이 새 판입니다.`,
      );
    }
  } finally {
    await db.$disconnect();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  main().catch((error) => {
    console.error(`FORMAT_TRANSITION_FAILED: ${transitionFailure(error)}`);
    process.exitCode = 1;
  });
