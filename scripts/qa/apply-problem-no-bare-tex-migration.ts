/**
 * 운영 DB 에 «본문 · 해설 · 정답의 수식 밖에 TeX 명령(«$l$\parallel $m$»)이 남은 문항은 못 싣는다» CHECK 를 건다 —
 * 마이그레이션 `20261218200000_problem_no_bare_tex`(2026-12-18 · 판정은 `src/lib/problem/bareTex.ts` 한 벌).
 *
 * 꼴은 `apply-problem-raster-figure-lock-migration.ts`(2026-12-18 리드가 운영에 쓴 것)를 그대로 따른다
 * (그 꼴의 뿌리는 `apply-lecture-watch-summary-intervals-migration.ts`) —
 * 파일 체크섬 고정 · `_prisma_migrations` 한 줄(같은 체크섬) · 이력과 제약이 함께 있어야 «적용됨» · 다시 돌리면 «변경 없음».
 * 다른 점은 하나다: 🔴 **NOT VALID 와 VALIDATE 를 다른 거래로 나눈다.**
 *   `ADD CONSTRAINT … NOT VALID` 는 problem 표에 ACCESS EXCLUSIVE 를 잡는다(짧다 — 기존 행을 안 본다).
 *   `VALIDATE` 는 기존 행을 다 읽지만 SHARE UPDATE EXCLUSIVE 만 잡아 읽기 · 쓰기를 막지 않는다.
 *   둘이 한 거래면 VALIDATE 가 도는 내내 ACCESS EXCLUSIVE 가 남아 운영의 문항 읽기가 모두 멈춘다.
 *
 * 차례(`--apply`):
 *   거래 1 — 잠금 대기 5초 · 걸기 전 검사(이력 · 제약 상태 · 위반 행 0) → ADD … NOT VALID → 커밋
 *   거래 2 — 잠금 대기 5초 · VALIDATE → 건 뒤 검사(pg_constraint 이름 · convalidated · 정의가 파일과 같은 뜻 · 위반 0)
 *            → `_prisma_migrations` 한 줄 → 커밋
 *   거래 2 가 실패하면 거래 3 — 우리가 건 제약을 걷는다(이력은 안 쓴다 · 반쯤 걸린 상태를 남기지 않는다).
 *   걷기마저 실패하면 그렇다고 알린다 — 다시 `--apply` 하면 남은 NOT VALID 제약을 이어서 검사하고, `--revert` 는 걷는다.
 *
 * 기본은 드라이런이다 — **짧게** 한 거래: 잠금 대기 5초 · 걸기 전 검사(이력 · 제약 상태) · 위반 수 세기(SELECT 한 번 —
 * ACCESS SHARE 만) → 정의를 NOT VALID 로 걸어 파일과 같은 뜻인지 보고 → 곧바로 ROLLBACK. **VALIDATE 는 하지 않는다**
 * (기존 행을 다 읽는 검사를 ACCESS EXCLUSIVE 아래에서 돌리지 않는다 — 운영 드라이런이 problem 을 3.4초 잡았던 것을 걷었다).
 * VALIDATE 가 지날지는 위반 수 0 이 말한다(같은 술어). 저장은 `ALLOW_SHARED_IMPORT=1` + `--apply` 일 때만. `--revert` 는 제약을 걷고 이력 줄을 지운다(제약이 파일의 정의 그대로일 때만).
 * 출력에는 수 · 이름 · 상태만 찍는다(DB 주소 · 행 값 없음).
 *
 *   npx tsx --env-file=.env scripts/qa/apply-problem-no-bare-tex-migration.ts            # 드라이런
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=.env scripts/qa/apply-problem-no-bare-tex-migration.ts --apply
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=.env scripts/qa/apply-problem-no-bare-tex-migration.ts --revert --apply
 *
 * 🔴 걸기 전 위반이 0 이어야 한다 — 리드가 잰 남은 행(2026-12-18 · content 2 · J10505-B59-001 · B60-001)을 먼저 고친다.
 *    위반이 있으면 드라이런 · 적용 모두 수만 내고 멈춘다.
 *
 * 시험: `src/__tests__/unit/problemNoBareTexApplier.test.ts`(PGlite 마이그레이션 사슬 위).
 */
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
  BARE_TEX_CONSTRAINT,
  bareTexCheckSql,
} from "../../src/lib/problem/bareTex";
import type { Tx } from "./apply-lecture-watch-evidence-migration";
import { splitSqlStatements } from "./textbook-sql-statements";

export const MIGRATION = "20261218200000_problem_no_bare_tex";
/** 검토한 파일 글의 sha256 — Prisma 가 `_prisma_migrations.checksum` 에 쓰는 값과 같은 꼴. 파일을 한 글자라도 고치면 멈춘다. */
export const EXPECTED_CHECKSUM =
  "2ead29be9287570fe0cddedf0141a0edd9335d6c7110534a83aa017cbba11ff8";

/** 잠금을 기다리는 상한 — 넘기면 그 거래만 실패한다(줄 선 운영 요청을 오래 붙잡지 않는다). */
export const LOCK_TIMEOUT = "5s";
/** 문장 하나의 상한. VALIDATE 는 표 전체를 읽는다. */
export const STATEMENT_TIMEOUT = "120s";

export class GuardError extends Error {}
class DryRun extends Error {}

/** 한 거래를 열어 일을 시키고, 던지지 않으면 커밋한다. */
export type Runner = <T>(work: (tx: Tx) => Promise<T>) => Promise<T>;

export interface Migration {
  checksum: string;
  /** `ALTER TABLE … ADD CONSTRAINT … NOT VALID` */
  add: string;
  /** `ALTER TABLE … VALIDATE CONSTRAINT …` */
  validate: string;
  /** ADD 문장의 `CHECK (…)` — 정의가 같은 뜻인지 견줄 때 쓴다. */
  check: string;
}

export function readMigration(
  sql = readFileSync(`prisma/migrations/${MIGRATION}/migration.sql`, "utf8"),
): Migration {
  const checksum = createHash("sha256").update(sql).digest("hex");
  if (checksum !== EXPECTED_CHECKSUM)
    throw new GuardError(
      "검토한 수식 밖 TeX 명령 금지 SQL 과 체크섬이 다릅니다 — 파일을 고쳤다면 다시 검토받으세요.",
    );
  const statements = splitSqlStatements(sql);
  const [add, validate] = statements;
  const check = add?.match(
    new RegExp(
      `^ALTER TABLE public\\.problem\\s+ADD CONSTRAINT ${BARE_TEX_CONSTRAINT}\\s+(CHECK \\(.*\\))\\s+NOT VALID$`,
      "s",
    ),
  )?.[1];
  if (
    statements.length !== 2 ||
    !add ||
    !check ||
    validate !==
      `ALTER TABLE public.problem VALIDATE CONSTRAINT ${BARE_TEX_CONSTRAINT}`
  )
    throw new GuardError(
      "SQL 을 «ADD … NOT VALID» 와 «VALIDATE» 두 문장으로 나누지 못했습니다.",
    );
  return { checksum, add, validate, check };
}

type HistoryState = { kind: "none" } | { kind: "valid"; id: string };
type ConstraintState = "none" | "not-valid" | "valid";
interface State {
  history: HistoryState;
  constraint: ConstraintState;
}

/** 거래 머리 — 잠금 대기 · 문장 상한 · 같은 마이그레이션을 두 실행이 함께 못 하게. */
async function begin(tx: Tx) {
  await tx.execute(`SET LOCAL lock_timeout = '${LOCK_TIMEOUT}'`);
  await tx.execute(`SET LOCAL statement_timeout = '${STATEMENT_TIMEOUT}'`);
  await tx.execute("SET LOCAL search_path = public, pg_temp");
  await tx.query(
    "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))::text AS locked",
    [MIGRATION],
  );
}

/**
 * 파일의 CHECK 를 이 서버가 어떻게 적는지 — problem 과 같은 칸을 가진 임시 표에 같은 글을 걸어 읽는다.
 * 서버 판마다 식을 적는 꼴이 달라도 같은 서버에서 견주므로 «같은 뜻»을 글자 그대로 견줄 수 있다.
 */
async function expectedDefinition(tx: Tx, check: string): Promise<string> {
  const probe = `no_bare_tex_probe_${randomUUID().replaceAll("-", "")}`;
  await tx.execute(
    `CREATE TEMP TABLE ${probe} (LIKE public.problem) ON COMMIT DROP`,
  );
  await tx.execute(
    `ALTER TABLE pg_temp.${probe} ADD CONSTRAINT ${BARE_TEX_CONSTRAINT} ${check}`,
  );
  const [row] = await tx.query<{ definition: string }>(
    `SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint
       WHERE conrelid = ('pg_temp.' || $1)::regclass AND conname = $2`,
    [probe, BARE_TEX_CONSTRAINT],
  );
  await tx.execute(`DROP TABLE pg_temp.${probe}`);
  if (!row) throw new GuardError("비교용 제약 정의를 읽지 못했습니다.");
  return row.definition;
}

async function inspect(tx: Tx, migration: Migration): Promise<State> {
  const history = await tx.query<{ id: string; valid: boolean }>(
    `SELECT id, (checksum = $1 AND finished_at IS NOT NULL
       AND rolled_back_at IS NULL AND applied_steps_count = 1) AS valid
       FROM public._prisma_migrations WHERE migration_name = $2`,
    [migration.checksum, MIGRATION],
  );
  if (history.length > 1 || (history[0] && !history[0].valid))
    throw new GuardError(
      "이 마이그레이션의 이력 줄이 여럿이거나 체크섬 · 완료 표시가 다릅니다.",
    );
  const constraints = await tx.query<{
    contype: string;
    convalidated: boolean;
    definition: string;
  }>(
    `SELECT contype::text AS contype, convalidated, pg_get_constraintdef(oid) AS definition
       FROM pg_constraint WHERE conrelid = 'public.problem'::regclass AND conname = $1`,
    [BARE_TEX_CONSTRAINT],
  );
  let constraint: ConstraintState = "none";
  if (constraints.length) {
    const [found] = constraints;
    if (
      constraints.length !== 1 ||
      found!.contype !== "c" ||
      // 검사 전 제약은 정의 끝에 « NOT VALID» 가 붙어 나온다
      found!.definition.replace(/ NOT VALID$/, "") !==
        (await expectedDefinition(tx, migration.check))
    )
      throw new GuardError(
        `같은 이름(${BARE_TEX_CONSTRAINT})의 제약이 파일과 다른 정의로 있습니다 — 손대지 않습니다.`,
      );
    constraint = found!.convalidated ? "valid" : "not-valid";
  }
  return {
    history: history[0]
      ? { kind: "valid", id: history[0].id }
      : { kind: "none" },
    constraint,
  };
}

/** 수식 밖 TeX 명령이 남은 문항 수 — 제약이 거절할 행(CHECK 식이 거짓인 행 · null 은 통과). 술어는 `bareTex.ts` 한 벌. */
async function violations(tx: Tx): Promise<number> {
  const [rls] = await tx.query<{ filtered: boolean }>(
    "SELECT row_security_active('public.problem'::regclass) AS filtered",
  );
  if (!rls || rls.filtered)
    throw new GuardError("RLS 때문에 problem 의 모든 행을 셀 수 없습니다.");
  const [row] = await tx.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM public.problem
       WHERE (${bareTexCheckSql()}) IS FALSE`,
  );
  return Number(row?.n ?? 0);
}

function sqlState(error: unknown): string | undefined {
  // Prisma 는 원시 질의 오류를 P2010 으로 싸고 SQLSTATE 를 meta.code 에 둔다
  const e = error as { code?: unknown; meta?: { code?: unknown } };
  if (typeof e?.meta?.code === "string") return e.meta.code;
  if (typeof e?.code === "string" && /^[0-9A-Z]{5}$/.test(e.code))
    return e.code;
  return undefined;
}

/** 거래 1 — 걸기 전 검사 → NOT VALID 로 건다. 돌려주는 값이 null 이면 이미 적용됨. */
async function addStep(tx: Tx, migration: Migration) {
  await begin(tx);
  const state = await inspect(tx, migration);
  if (state.history.kind === "valid") {
    if (state.constraint !== "valid")
      throw new GuardError(
        "이력은 있는데 제약이 없거나 검사되지 않았습니다 — 손으로 살펴야 합니다.",
      );
    return null;
  }
  if (state.constraint !== "none")
    return { resumed: true, violations: await violations(tx) };
  const count = await violations(tx);
  if (count !== 0)
    throw new GuardError(
      `수식 밖 TeX 명령이 남은 문항이 ${count}건 있어 걸지 않습니다 — 먼저 고치세요(joinBareTexRelations · src/lib/problem/bareTex.ts).`,
    );
  await tx.execute(migration.add);
  if ((await inspect(tx, migration)).constraint !== "not-valid")
    throw new GuardError("NOT VALID 제약을 확인하지 못했습니다.");
  return { resumed: false, violations: count };
}

/** 거래 2 — VALIDATE → 건 뒤 검사 → 이력 한 줄. 돌려주는 값이 null 이면 다른 실행이 이미 마쳤다. */
async function validateStep(tx: Tx, migration: Migration) {
  await begin(tx);
  const before = await inspect(tx, migration);
  if (before.history.kind === "valid" && before.constraint === "valid")
    return null;
  if (before.history.kind !== "none" || before.constraint === "none")
    throw new GuardError("검사할 NOT VALID 제약이 없습니다.");
  await tx.execute(migration.validate);
  const after = await inspect(tx, migration);
  if (after.constraint !== "valid")
    throw new GuardError(
      "VALIDATE 뒤에도 제약이 검사되지 않은 상태입니다(convalidated = false).",
    );
  const left = await violations(tx);
  if (left !== 0)
    throw new GuardError(`검사 뒤에도 위반 행이 ${left}건 셉니다.`);
  const id = randomUUID();
  const added = await tx.execute(
    `INSERT INTO public._prisma_migrations
       (id, checksum, finished_at, migration_name, started_at, applied_steps_count)
       VALUES ($1, $2, now(), $3, now(), 1)`,
    [id, migration.checksum, MIGRATION],
  );
  const receipt = await inspect(tx, migration);
  if (
    added !== 1 ||
    receipt.history.kind !== "valid" ||
    receipt.history.id !== id ||
    receipt.constraint !== "valid"
  )
    throw new GuardError("제약과 이력 한 줄을 확인하지 못했습니다.");
  return true;
}

/**
 * 드라이런 한 거래 — 위반 수는 ADD **앞에서** 센다(표 전체 읽기를 ACCESS EXCLUSIVE 아래에서 하지 않는다).
 * ADD … NOT VALID 는 기존 행을 안 읽어 잠금이 짧고, 정의를 확인하자마자 호출한 쪽이 ROLLBACK 한다. VALIDATE 없음.
 */
async function dryRunStep(tx: Tx, migration: Migration): Promise<string> {
  await begin(tx);
  const state = await inspect(tx, migration);
  if (state.history.kind === "valid") {
    if (state.constraint !== "valid")
      throw new GuardError(
        "이력은 있는데 제약이 없거나 검사되지 않았습니다 — 손으로 살펴야 합니다.",
      );
    return "이미 적용됨 · 변경 없음";
  }
  const count = await violations(tx);
  if (state.constraint !== "none")
    return `남아 있던 NOT VALID 제약(정의가 파일과 같음) · 위반 ${count}건 — --apply 가 이어서 검사`;
  if (count !== 0)
    throw new GuardError(
      `수식 밖 TeX 명령이 남은 문항이 ${count}건 있어 걸지 않습니다 — 먼저 고치세요(joinBareTexRelations · src/lib/problem/bareTex.ts).`,
    );
  await tx.execute(migration.add);
  if ((await inspect(tx, migration)).constraint !== "not-valid")
    throw new GuardError("NOT VALID 제약을 확인하지 못했습니다.");
  return "걸기 전 위반 0건 → NOT VALID 로 걸어 정의가 파일과 같음을 확인(VALIDATE 는 --apply 의 거래 2 에서)";
}

/** 거래 3 — 거래 2 가 실패했을 때 우리가 건(이력 없는) 제약을 걷는다. */
async function dropUnrecorded(tx: Tx, migration: Migration) {
  await begin(tx);
  const state = await inspect(tx, migration);
  if (state.history.kind !== "none" || state.constraint === "none")
    return false;
  await tx.execute(
    `ALTER TABLE public.problem DROP CONSTRAINT ${BARE_TEX_CONSTRAINT}`,
  );
  if ((await inspect(tx, migration)).constraint !== "none")
    throw new GuardError("제약을 걷지 못했습니다.");
  return true;
}

async function revertStep(tx: Tx, migration: Migration) {
  await begin(tx);
  const state = await inspect(tx, migration);
  if (state.constraint === "none") {
    if (state.history.kind === "none") return "되돌릴 제약과 이력 없음";
    throw new GuardError(
      "이력 줄은 있는데 제약이 없습니다 — 손으로 살펴야 합니다.",
    );
  }
  await tx.execute(
    `ALTER TABLE public.problem DROP CONSTRAINT ${BARE_TEX_CONSTRAINT}`,
  );
  if (state.history.kind === "valid") {
    const removed = await tx.execute(
      "DELETE FROM public._prisma_migrations WHERE id = $1 AND migration_name = $2 AND checksum = $3",
      [state.history.id, MIGRATION, migration.checksum],
    );
    if (removed !== 1) throw new GuardError("이력 줄을 지우지 못했습니다.");
  }
  const after = await inspect(tx, migration);
  if (after.constraint !== "none" || after.history.kind !== "none")
    throw new GuardError("제약과 이력을 되돌리지 못했습니다.");
  return state.history.kind === "valid"
    ? "수식 밖 TeX 명령 금지 제약과 이력 한 줄을 되돌림"
    : "이력 없이 남은 제약을 걷음";
}

export async function migrate(
  run: Runner,
  options: { apply: boolean; revert: boolean },
  sql?: string,
): Promise<string> {
  const migration = readMigration(sql);
  if (options.revert) {
    if (options.apply) return run((tx) => revertStep(tx, migration));
    let result = "";
    try {
      await run(async (tx) => {
        result = await revertStep(tx, migration);
        throw new DryRun();
      });
    } catch (error) {
      if (!(error instanceof DryRun)) throw error;
    }
    return `${result} · 드라이런, 전체 롤백`;
  }

  if (!options.apply) {
    let result = "";
    try {
      await run(async (tx) => {
        result = await dryRunStep(tx, migration);
        throw new DryRun();
      });
    } catch (error) {
      if (!(error instanceof DryRun)) throw error;
    }
    return `${result} · 드라이런, 전체 롤백`;
  }

  const added = await run((tx) => addStep(tx, migration));
  if (added === null) return "이미 적용됨 · 변경 없음";
  try {
    const validated = await run((tx) => validateStep(tx, migration));
    if (validated === null) return "이미 적용됨 · 변경 없음(다른 실행이 마침)";
  } catch (error) {
    const state = sqlState(error);
    const why =
      error instanceof GuardError
        ? error.message
        : `VALIDATE 실패${state ? `(SQLSTATE ${state})` : ""}`;
    let dropped: boolean;
    try {
      dropped = await run((tx) => dropUnrecorded(tx, migration));
    } catch {
      throw new GuardError(
        `${why} · 제약을 걷는 것도 실패했습니다 — NOT VALID 제약이 남았을 수 있습니다(--revert --apply 로 걷거나 --apply 로 이어서 검사).`,
      );
    }
    throw new GuardError(
      `${why} · ${dropped ? "건 제약을 걷음" : "걷을 제약 없음"} · 이력은 쓰지 않음`,
    );
  }
  return `${added.resumed ? "남아 있던 NOT VALID 제약을 이어서 검사" : `걸기 전 위반 ${added.violations}건 → NOT VALID 로 걺(거래 1)`} → VALIDATE 통과(거래 2) · 정의가 파일과 같음 · 위반 0 · 이력 한 줄`;
}

function options() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  if (
    new Set(args).size !== args.length ||
    args.some((arg) => !["--apply", "--revert", "--dry-run"].includes(arg)) ||
    (apply && args.includes("--dry-run"))
  )
    throw new GuardError(
      "옵션을 확인하세요. --apply 와 --dry-run 은 함께 쓸 수 없습니다.",
    );
  if (apply && process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new GuardError(
      "저장하려면 ALLOW_SHARED_IMPORT=1 과 --apply 가 모두 필요합니다.",
    );
  return { apply, revert: args.includes("--revert") };
}

async function main() {
  const opts = options();
  readMigration();
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ log: [], errorFormat: "minimal" });
  const run: Runner = (work) =>
    db.$transaction(
      (tx) =>
        work({
          query: <T extends object>(
            sql: string,
            values: readonly unknown[] = [],
          ) => tx.$queryRawUnsafe<T[]>(sql, ...values),
          execute: (sql, values = []) => tx.$executeRawUnsafe(sql, ...values),
        }),
      { timeout: 180_000, maxWait: 30_000, isolationLevel: "ReadCommitted" },
    );
  const started = Date.now();
  try {
    const result = await migrate(run, opts);
    console.log(
      `${result}${opts.apply ? " · 저장 완료" : ""} · ${Date.now() - started}ms`,
    );
  } finally {
    await db.$disconnect();
  }
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  main().catch((error: unknown) => {
    const state = sqlState(error);
    console.error(
      error instanceof GuardError
        ? error.message
        : `처리 실패${state ? `(SQLSTATE ${state})` : ""} · SQL 파일과 DB 연결 · 권한 · 잠금을 확인하세요.`,
    );
    process.exitCode = 1;
  });
}
