/**
 * mathlab → 오늘의수학 기출분석 복사의 흐름(docs/planning/mathlab-merge-review-20261204.md §7 ⑦).
 * DB · 저장소 · 짝 표 · 원장은 바깥에서 넣는다 — 스크립트는 운영에, 시험은 PGlite · 가짜 저장소에 잇는다.
 *
 *   dry-run  원본 읽기(읽기 전용) → 고르기 → 잇기 → 파일 내려받아 크기 · SHA-256 → 대상에 다 써 보고 같은 트랜잭션에서 대조 → ROLLBACK
 *   apply    위와 같이 다 확인한 뒤 버킷(없으면) → 파일 올리고 되읽어 SHA-256 → DB 한 트랜잭션 COMMIT → 원장(새 파일) → 대조
 *   verify   읽기만 — 표마다 행 수 · id · 글, 가리킴, 남은 mathlab id, 파일 key · 크기 · SHA-256 전수
 *   template 사람 짝 표 빈 틀(파일이 있으면 덮어쓰지 않는다)
 *
 * 🔴 원본은 읽기만 한다(beginReadOnly). 사람은 짝 표로만 잇는다 — apply · verify 는 짝이 다 차야 돈다.
 * 드라이런만 짝이 빈 사람을 후보 한 명으로 «임시 짝» 지어 써 보고 되돌린다(쓰기 시험용 — 남지 않는다).
 * 같은 id 가 이미 있고 글이 다르면 덮어쓰지 않고 멈춘다. 같은 키의 파일이 다르면 멈춘다.
 */
import { createHash } from "node:crypto";
import {
  FILE_DESTINATIONS,
  bucketDecision,
  bucketMisfits,
  countRowsMentioning,
  effectiveMime,
  manifestDigest,
  MIME_RULE,
  selectFiles,
  type BucketMisfit,
  type BucketRules,
  summarizeByBucket,
  type FilePlanItem,
  type FileSelection,
  type StoredObject,
} from "./files";
import {
  MissingLinkError,
  linkRows,
  requiredLinks,
  type Links,
  type TargetRows,
} from "./link";
import {
  buildMapTemplate,
  checkPersonMap,
  parseMapFile,
  type Candidate,
  type MapCheck,
} from "./personMap";
import {
  insertRows,
  planTable,
  readRowsByIds,
  textSelectList,
  type TablePlan,
} from "./plan";
import { selectRows, type Selection, type SourceSnapshot } from "./select";
import {
  beginReadOnly,
  ReadOnlyGuardError,
  setTextFormat,
  type CopyDb,
  type CopySql,
  type Row,
} from "./sql";
import {
  COPY_TABLES,
  checkSpecAgainstColumns,
  quoteIdent,
  type ColumnInfo,
} from "./tables";
import {
  checkLinkedValues,
  checkReferences,
  compareTable,
  scanTextIds,
  type TableCheck,
} from "./verify";

export const SOURCE_TENANT_SLUG = "csganga";
export const TARGET_BRANCH_NAME = "인재원 침산";

export interface ObjectStore {
  /** prefix 아래 전부(하위 폴더까지) */
  list(bucket: string, prefix: string): Promise<StoredObject[]>;
  /** 조각으로 흘려 읽는다 — 파일을 통째로 메모리에 올리지 않는다 */
  read(bucket: string, key: string): AsyncIterable<Uint8Array>;
}

export interface TargetStore extends ObjectStore {
  /** 없으면 null */
  getBucket(bucket: string): Promise<BucketRules | null>;
  createBucket(bucket: string, isPublic: boolean): Promise<void>;
  /** 같은 키가 있으면 덮어쓰지 않고 "exists". mime 은 files.effectiveMime 의 형식 */
  upload(
    bucket: string,
    key: string,
    bytes: Uint8Array,
    mime: string,
  ): Promise<"created" | "exists">;
}

export interface Scratch {
  /** 적용 때만 — 올릴 파일을 조각으로 받아 둔다(드라이런 · 대조는 임시 폴더에 쓰지 않는다) */
  put(key: string, chunks: AsyncIterable<Uint8Array>): Promise<void>;
  /** 올릴 때 한 파일씩(버킷 한도 안 — 시험지 원본 20MiB · 그림 5MiB) */
  get(key: string): Promise<Uint8Array>;
  clear(): Promise<void>;
}

export interface LedgerRecord {
  readonly tool: "copy-mathlab-exam-analysis";
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly targetBranchId: string;
  readonly options: { includeEnglish: boolean; includeOrphanRefs: boolean };
  readonly createdBuckets: string[];
  readonly uploaded: Record<string, string[]>;
  readonly committed: boolean;
  readonly inserted: Record<string, string[]>;
}

export interface CopyDeps {
  readonly source: CopyDb;
  readonly target: CopyDb;
  readonly sourceStorage: ObjectStore;
  readonly sourceBucket: string;
  readonly targetStorage: TargetStore;
  /** 원본 공개 주소의 머리 — file_urls 에서 키를 꺼낸다 */
  readonly sourcePublicBase: string;
  readonly scratch: Scratch;
  /** 짝 표 글(없으면 null) */
  readonly readMap: () => Promise<string | null>;
  /** 없을 때만 쓴다 */
  readonly writeMapTemplate: (text: string) => Promise<"written" | "exists">;
  /** 새 파일로만(덮어쓰지 않는다) — 어디에 썼는지 */
  readonly writeLedger: (record: LedgerRecord) => Promise<string>;
  readonly log: (line: string) => void;
  readonly now: () => Date;
  readonly retryDelayMs?: number;
}

export type CopyMode = "dry-run" | "apply" | "verify" | "template";

export interface CopyOptions {
  readonly mode: CopyMode;
  readonly includeEnglish: boolean;
  readonly includeOrphanRefs: boolean;
}

export type CopyOutcome =
  | "rolled-back"
  | "committed"
  | "already"
  | "verified"
  | "verify-failed"
  | "template-written"
  | "template-exists";

export interface FilePlanSummary {
  readonly bucket: string;
  readonly public: boolean;
  readonly count: number;
  readonly bytes: number;
  readonly bucketAction: "create" | "ok";
  readonly upload: number;
  readonly already: number;
  /** 목록 지문(files.manifestDigest) — 드라이런 · 적용 · 대조에서 같아야 한다 */
  readonly digest: string;
  /** 있는 버킷의 한도(없으면 null — --apply 가 한도 없이 만든다) */
  readonly rules: {
    fileSizeLimit: number | null;
    allowedMimeTypes: readonly string[] | null;
  } | null;
  /** 올릴 파일 가운데 그 한도에 안 맞는 수 */
  readonly misfit: number;
}

export interface CopyReport {
  readonly outcome: CopyOutcome;
  readonly sourceTenantId: string;
  readonly targetBranchId: string;
  readonly tables: {
    source: string;
    target: string;
    total: number;
    selected: number;
    skipped: Record<string, number>;
    insert: number;
    already: number;
  }[];
  readonly people: {
    required: number;
    mapped: number;
    placeholder: number;
    candidates: number;
    warnings: readonly string[];
  };
  readonly students: { refs: number; people: number };
  readonly english: { total: number; inScope: number; included: boolean };
  readonly orphanRefs: {
    count: number;
    byStatus: Record<string, number>;
    included: boolean;
  };
  readonly files: {
    buckets: FilePlanSummary[];
    skipped: Record<string, { count: number; bytes: number }>;
    missing: { paperId: string; key: string }[];
    papersWithoutFile: string[];
    questionImagesMentions: Record<string, number>;
    hashed: number;
    /** 올릴 파일 가운데 대상 버킷 한도에 안 맞는 것 — 있으면 --apply 는 멈춘다 */
    misfits: BucketMisfit[];
    /** 원본 형식이 비었거나 octet-stream 이라 확장자로 형식을 정한 키 */
    mimeByExtension: string[];
    mimeRule: string;
  };
  readonly verify?: {
    checks: TableCheck[];
    problems: string[];
    inherited: { rule: string; count: number }[];
  };
  readonly ledger?: string;
}

export class CopyStop extends Error {}
class DryRunRollback extends Error {
  constructor(readonly result: WriteResult) {
    super("드라이런 — 되돌린다");
  }
}

interface SourceUser {
  readonly id: string;
  readonly role: string;
  readonly tenantId: string | null;
  readonly name?: string;
}

interface SourceRead {
  readonly snapshot: SourceSnapshot;
  readonly users: readonly SourceUser[];
}

interface WriteResult {
  readonly plans: TablePlan[];
  readonly verify: VerifyResult;
}

/** 조각을 흘려 받으며 크기 · SHA-256 을 쌓는다. sink 가 있으면 같은 조각을 넘긴다(적용의 임시 폴더) */
async function streamDigest(
  chunks: AsyncIterable<Uint8Array>,
  sink?: (chunks: AsyncIterable<Uint8Array>) => Promise<void>,
): Promise<{ size: number; sha256: string }> {
  const hash = createHash("sha256");
  let size = 0;
  async function* tap(): AsyncGenerator<Uint8Array> {
    for await (const chunk of chunks) {
      hash.update(chunk);
      size += chunk.byteLength;
      yield chunk;
    }
  }
  if (sink) await sink(tap());
  else for await (const chunk of tap()) void chunk;
  return { size, sha256: hash.digest("hex") };
}
const mb = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 일시 오류(연결 끊김 · 저장소 응답)만 다시 한다 — 가드가 낸 멈춤은 그대로 던진다 */
async function retry<T>(
  label: string,
  op: () => Promise<T>,
  delayMs: number,
): Promise<T> {
  let last: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await op();
    } catch (error) {
      if (
        error instanceof CopyStop ||
        error instanceof ReadOnlyGuardError ||
        error instanceof MissingLinkError
      )
        throw error;
      last = error;
      if (attempt < 3) await sleep(delayMs * attempt);
    }
  }
  throw new CopyStop(
    `${label} — 3번 해도 안 됐다: ${(last as Error)?.message ?? last}`,
  );
}

async function columnsOf(
  sql: CopySql,
  names: readonly string[],
): Promise<ColumnInfo[]> {
  return sql.query<ColumnInfo>(
    `SELECT table_name AS "table", column_name AS "column", udt_name AS udt
       FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ANY($1::text[])
      ORDER BY table_name, ordinal_position`,
    [names],
  );
}

/** 원본 읽기 — 읽기 전용 · 한 시점. 이름은 짝 표 빈 틀을 만들 때만 읽는다 */
export async function readSource(
  sql: CopySql,
  withNames: boolean,
): Promise<SourceRead> {
  await beginReadOnly(sql);
  const problems = checkSpecAgainstColumns(
    "source",
    await columnsOf(
      sql,
      COPY_TABLES.map((t) => t.source),
    ),
  );
  if (problems.length)
    throw new CopyStop(`원본 표가 짝과 다르다:\n  ${problems.join("\n  ")}`);
  const tables: Record<string, Row[]> = {};
  for (const table of COPY_TABLES)
    tables[table.source] = await sql.query<Row>(
      `SELECT ${textSelectList(table.columns.map((c) => c.source))} FROM ${quoteIdent(table.source)} ORDER BY "id"`,
    );
  const tenants = await sql.query<{ id: string; slug: string; name: string }>(
    `SELECT id, slug, name FROM "Tenant" ORDER BY id`,
  );
  const users = await sql.query<SourceUser>(
    `SELECT id, role::text AS role, "tenantId"${withNames ? ", name" : ""} FROM "User" ORDER BY id`,
  );
  return { snapshot: { tables, tenants }, users };
}

interface TargetMeta {
  readonly branchId: string;
  readonly candidates: Candidate[];
  readonly studentIds: Set<string>;
}

async function readTargetMeta(
  sql: CopySql,
  withNames: boolean,
): Promise<TargetMeta> {
  await beginReadOnly(sql);
  const branches = await sql.query<{ id: string }>(
    `SELECT id::text AS id FROM branch WHERE name = $1::text`,
    [TARGET_BRANCH_NAME],
  );
  if (branches.length !== 1)
    throw new CopyStop(
      `오늘의수학 «${TARGET_BRANCH_NAME}» 지점이 ${branches.length}개다 — 하나여야 한다`,
    );
  const branchId = branches[0]!.id;
  const users = await sql.query<{
    id: string;
    branch_role: string | null;
    is_super_admin: boolean;
    name?: string;
  }>(
    `SELECT id::text AS id, branch_role::text AS branch_role, is_super_admin${withNames ? ", name" : ""}
       FROM "user"
      WHERE deleted_at IS NULL
        AND (is_super_admin OR (branch_id = $1::uuid AND branch_role::text IN ('owner', 'teacher')))
      ORDER BY id`,
    [branchId],
  );
  const candidates: Candidate[] = users.map((u) => ({
    id: u.id,
    role: u.is_super_admin
      ? "superAdmin"
      : (u.branch_role as "owner" | "teacher"),
    name: u.name ?? "",
  }));
  const students = await sql.query<{ id: string }>(
    `SELECT id::text AS id FROM student WHERE branch_id = $1::uuid`,
    [branchId],
  );
  return {
    branchId,
    candidates,
    studentIds: new Set(students.map((s) => s.id)),
  };
}

async function countTarget(sql: CopySql): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const table of COPY_TABLES) {
    const [row] = await sql.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM ${quoteIdent(table.target)}`,
    );
    out[table.target] = row!.n;
  }
  return out;
}

interface VerifyContext {
  readonly objects: {
    private: ReadonlySet<string>;
    public: ReadonlySet<string>;
  };
  readonly publicBase: string;
  readonly known: {
    orphanRefIds: ReadonlySet<string>;
    missingKeys: ReadonlySet<string>;
    sourceIds: ReadonlySet<string>;
  };
  readonly sourcePeople: ReadonlySet<string>;
  readonly skippedSourceIds: ReadonlySet<string>;
  readonly links: Links;
}

async function verifyTarget(
  sql: CopySql,
  expected: TargetRows,
  context: VerifyContext,
): Promise<VerifyResult> {
  const checks: TableCheck[] = [];
  const actual: TargetRows = {};
  for (const table of COPY_TABLES) {
    const rows = expected[table.target] ?? [];
    const columns = table.columns.map((c) => c.target);
    actual[table.target] = await readRowsByIds(
      sql,
      table.target,
      columns,
      rows.map((r) => r.id!),
    );
    const [count] = await sql.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM ${quoteIdent(table.target)}`,
    );
    checks.push(
      compareTable(table.target, rows, actual[table.target]!, count!.n),
    );
  }
  const problems: string[] = [];
  for (const check of checks.filter((c) => !c.ok))
    problems.push(
      `${check.table}: 없음 ${check.missing.length} · 글이 다름 ${check.differing.length}${
        check.differing.length
          ? ` (${check.differing
              .slice(0, 3)
              .map((d) => `${d.id}:${d.columns.join("/")}`)
              .join(", ")})`
          : ""
      }`,
    );
  const references = checkReferences(
    actual,
    context.objects,
    context.publicBase,
    context.known,
  );
  for (const ref of references.broken)
    problems.push(
      `끊긴 가리킴 ${ref.rule}: ${ref.broken.length}줄 (${ref.broken.slice(0, 3).join(", ")})`,
    );
  const inherited = references.inherited.map((r) => ({
    rule: r.rule,
    count: r.broken.length,
  }));
  const scan = scanTextIds(actual, {
    people: context.sourcePeople,
    skippedRows: context.skippedSourceIds,
  });
  for (const [where, n] of Object.entries(scan.people ?? {}))
    problems.push(`mathlab 사람 · 지점 id 가 남았다 ${where}: ${n}줄`);
  for (const [where, n] of Object.entries(scan.skippedRows ?? {}))
    problems.push(`고르지 않은 원본 행을 가리킨다 ${where}: ${n}줄`);
  problems.push(...checkLinkedValues(actual, context.links));
  return { checks, problems, inherited };
}

interface VerifyResult {
  checks: TableCheck[];
  problems: string[];
  /** 원본에서도 끊겨 있던 가리킴 — 그대로 옮겼다 */
  inherited: { rule: string; count: number }[];
}

async function writeAndVerify(
  sql: CopySql,
  expected: TargetRows,
  context: VerifyContext,
  write: boolean,
): Promise<WriteResult> {
  await sql.execute(`SET LOCAL lock_timeout = '10s'`);
  await setTextFormat(sql);
  const infos = await columnsOf(
    sql,
    COPY_TABLES.map((t) => t.target),
  );
  const specProblems = checkSpecAgainstColumns("target", infos);
  if (specProblems.length)
    throw new CopyStop(
      `대상 표가 짝과 다르다:\n  ${specProblems.join("\n  ")}`,
    );
  const plans: TablePlan[] = [];
  for (const table of COPY_TABLES) {
    const rows = expected[table.target] ?? [];
    const existing = await readRowsByIds(
      sql,
      table.target,
      table.columns.map((c) => c.target),
      rows.map((r) => r.id!),
    );
    plans.push(planTable(table.target, rows, existing));
  }
  const conflicts = plans.flatMap((p) =>
    p.conflicts.map((c) => `${p.table} ${c.id}(${c.columns.join("/")})`),
  );
  if (conflicts.length)
    throw new CopyStop(
      `같은 id 인데 글이 다른 행 ${conflicts.length}개 — 덮어쓰지 않고 멈춘다:\n  ${conflicts.slice(0, 20).join("\n  ")}`,
    );
  if (write)
    for (const plan of plans) {
      if (!plan.insert.length) continue;
      const columns = infos.filter((i) => i.table === plan.table);
      await insertRows(sql, plan.table, columns, plan.insert);
    }
  return { plans, verify: await verifyTarget(sql, expected, context) };
}

export async function runCopy(
  deps: CopyDeps,
  options: CopyOptions,
): Promise<CopyReport> {
  const startedAt = deps.now();
  const log = deps.log;
  const delay = deps.retryDelayMs ?? 1000;
  // 보고에 쓰는 값 — 단계가 지나며 채운다(빈 틀 모드는 앞에서 끝난다)
  const state: {
    check?: MapCheck;
    placeholder: number;
    files?: FileSelection;
    questionImagesMentions: Record<string, number>;
    misfits: BucketMisfit[];
  } = { placeholder: 0, questionImagesMentions: {}, misfits: [] };
  const hashes = new Map<string, string>();

  // ── 원본 · 대상 머리 ─────────────────────────────────────────────
  // 원본은 읽기 전용 트랜잭션이라 통째로 다시 읽어도 된다(같은 시점의 한 벌을 얻는다)
  const source = await retry(
    "원본 DB 읽기",
    () =>
      deps.source.transaction((sql) =>
        readSource(sql, options.mode === "template"),
      ),
    delay,
  );
  const { snapshot } = source;
  const tenant = snapshot.tenants.filter((t) => t.slug === SOURCE_TENANT_SLUG);
  if (tenant.length !== 1)
    throw new CopyStop(
      `mathlab 지점 ${SOURCE_TENANT_SLUG} 이(가) ${tenant.length}개다 — 하나여야 한다`,
    );
  const sourceTenant = tenant[0]!;
  const meta = await deps.target.transaction((sql) =>
    readTargetMeta(sql, options.mode === "template"),
  );
  log(
    `지점: mathlab ${sourceTenant.slug} ${sourceTenant.id} → 오늘의수학 «${TARGET_BRANCH_NAME}» ${meta.branchId}`,
  );
  const branchMap = new Map([
    [sourceTenant.id, meta.branchId],
    ["", meta.branchId],
  ]);

  const selection = selectRows(snapshot, {
    branchMap,
    includeEnglish: options.includeEnglish,
    includeOrphanRefs: options.includeOrphanRefs,
  });
  const required = requiredLinks(selection);
  const papers = snapshot.tables.ExamPaper ?? [];
  const english = {
    total: papers.filter((p) => p.subject !== "MATH").length,
    inScope: papers.filter(
      (p) => p.subject !== "MATH" && branchMap.has(p.tenantId ?? ""),
    ).length,
    included: options.includeEnglish,
  };
  const allPaperIds = new Set(papers.map((p) => p.id!));
  const orphanRows = (snapshot.tables.ExamQuestionReference ?? []).filter(
    (r) => r.examPaperId && !allPaperIds.has(r.examPaperId),
  );
  const orphanRefs = {
    count: orphanRows.length,
    byStatus: orphanRows.reduce<Record<string, number>>((acc, r) => {
      acc[r.reviewStatus ?? "null"] = (acc[r.reviewStatus ?? "null"] ?? 0) + 1;
      return acc;
    }, {}),
    included: options.includeOrphanRefs,
  };
  const students = {
    refs: [...required.student.values()].reduce(
      (n, r) => n + Object.values(r).reduce((a, b) => a + b, 0),
      0,
    ),
    people: required.student.size,
  };

  // ── 짝 표 빈 틀 ────────────────────────────────────────────────
  if (options.mode === "template") {
    const widest = requiredLinks(
      selectRows(snapshot, {
        branchMap,
        includeEnglish: true,
        includeOrphanRefs: true,
      }),
    );
    const usersById = new Map(source.users.map((u) => [u.id, u]));
    const byDefault = new Set(
      requiredLinks(
        selectRows(snapshot, {
          branchMap,
          includeEnglish: false,
          includeOrphanRefs: false,
        }),
      ).person.keys(),
    );
    const template = buildMapTemplate({
      createdAt: startedAt.toISOString(),
      sourceBranch: { id: sourceTenant.id, name: sourceTenant.name },
      targetBranch: { id: meta.branchId, name: TARGET_BRANCH_NAME },
      people: [...widest.person].map(([id, refs]) => {
        const user = usersById.get(id);
        return {
          mathlabId: id,
          mathlabRole: user?.role ?? "없음",
          mathlabBranch:
            snapshot.tenants.find((t) => t.id === user?.tenantId)?.slug ??
            "없음",
          name: user?.name ?? "",
          refs,
          neededByDefault: byDefault.has(id),
        };
      }),
      students: [...widest.student].map(([id, refs]) => ({
        mathlabId: id,
        name: usersById.get(id)?.name ?? "",
        refs,
      })),
      candidates: meta.candidates,
    });
    const written = await deps.writeMapTemplate(
      `${JSON.stringify(template, null, 2)}\n`,
    );
    log(
      `짝 표 빈 틀: ${written === "written" ? "썼다" : "이미 있다 — 덮어쓰지 않았다"} · mathlab 사람 ${template.people.length}명` +
        `(기본 복사에 필요 ${template.people.filter((p) => p.neededByDefault).length}) · 학생 ${template.students.length} · 후보 계정 ${template.candidates.length}` +
        ` (원장 ${template.candidates.filter((c) => c.role === "owner").length} · 강사 ${template.candidates.filter((c) => c.role === "teacher").length} · 최고관리자 ${template.candidates.filter((c) => c.role === "superAdmin").length})`,
    );
    return baseReport(
      written === "written" ? "template-written" : "template-exists",
    );
  }

  // ── 사람 잇기 ───────────────────────────────────────────────────
  const mapText = await deps.readMap();
  const mapFile = mapText === null ? null : parseMapFile(mapText);
  if (mapFile && mapFile.targetBranch.id !== meta.branchId)
    throw new CopyStop(
      `짝 표의 대상 지점 ${mapFile.targetBranch.id} 가 지금 지점 ${meta.branchId} 와 다르다`,
    );
  const check = (state.check = checkPersonMap(mapFile, required, meta));
  if (check.errors.length)
    throw new CopyStop(`짝 표가 틀렸다:\n  ${check.errors.join("\n  ")}`);
  for (const warning of check.warnings) log(`  (짝 표) ${warning}`);
  const person = new Map(check.person);
  if (check.unmapped.length) {
    if (options.mode !== "dry-run")
      throw new MissingLinkError(
        check.unmapped.map((u) => ({
          kind: u.kind,
          id: u.id,
          refs: required[u.kind].get(u.id) ?? {},
        })),
      );
    if (check.unmapped.some((u) => u.kind === "student"))
      throw new CopyStop("짝이 빈 학생이 있다 — 학생은 임시 짝을 짓지 않는다");
    const stand =
      meta.candidates.find((c) => c.role === "owner") ??
      meta.candidates[0] ??
      null;
    if (!stand) throw new CopyStop("임시 짝을 지을 후보 계정이 없다");
    for (const u of check.unmapped) person.set(u.id, stand.id);
    state.placeholder = check.unmapped.length;
    log(
      `  🔸 짝 표에 짝이 빈 사람 ${state.placeholder}명 — 드라이런만 후보 한 명(${stand.role} ${stand.id})으로 임시 짝을 지어 써 보고 되돌린다. --apply 는 짝 표가 다 차야 돈다.`,
    );
  }
  const links: Links = { branch: branchMap, person, student: check.student };
  const expected = linkRows(selection, links);

  // ── 파일 ───────────────────────────────────────────────────────
  const objects = await retry(
    "원본 저장소 목록",
    () => deps.sourceStorage.list(deps.sourceBucket, ""),
    delay,
  );
  const files = selectFiles(
    objects,
    papers,
    selection.paperIds,
    deps.sourcePublicBase,
  );
  state.files = files;
  state.questionImagesMentions = countRowsMentioning(
    snapshot.tables,
    "question-images/",
  );
  const bucketState = new Map<string, "create" | "ok">();
  const bucketRules = new Map<string, BucketRules | null>();
  const targetExisting = new Map<string, Map<string, StoredObject>>();
  const toUpload: FilePlanItem[] = [];
  const alreadyThere: FilePlanItem[] = [];
  try {
    for (const destination of FILE_DESTINATIONS) {
      const existing = await retry(
        `대상 버킷 ${destination.bucket}`,
        () => deps.targetStorage.getBucket(destination.bucket),
        delay,
      );
      const decision = bucketDecision(destination, existing);
      bucketState.set(destination.bucket, decision);
      bucketRules.set(destination.bucket, existing);
      targetExisting.set(
        destination.bucket,
        new Map(
          decision === "ok"
            ? (
                await retry(
                  `대상 목록 ${destination.bucket}`,
                  () =>
                    deps.targetStorage.list(
                      destination.bucket,
                      destination.prefix,
                    ),
                  delay,
                )
              ).map((o) => [o.key, o] as const)
            : [],
        ),
      );
    }
    // 원본 파일을 하나씩 흘려 읽어 크기 · SHA-256 — 적용 때 올릴 것만 임시 폴더에 받아 둔다
    for (const item of files.copy) {
      const keep =
        options.mode === "apply" &&
        !targetExisting.get(item.bucket)!.has(item.key);
      const got = await retry(
        `원본 파일 ${item.key}`,
        () =>
          streamDigest(
            deps.sourceStorage.read(deps.sourceBucket, item.key),
            keep ? (chunks) => deps.scratch.put(item.key, chunks) : undefined,
          ),
        delay,
      );
      if (got.size !== item.size)
        throw new CopyStop(
          `원본 파일 ${item.key}: 목록 크기 ${item.size} · 받은 크기 ${got.size}`,
        );
      hashes.set(item.key, got.sha256);
    }
    for (const item of files.copy) {
      const there = targetExisting.get(item.bucket)!.get(item.key);
      if (!there) {
        toUpload.push(item);
        continue;
      }
      const got = await retry(
        `대상 파일 ${item.key}`,
        () => streamDigest(deps.targetStorage.read(item.bucket, item.key)),
        delay,
      );
      if (got.size !== item.size || got.sha256 !== hashes.get(item.key))
        throw new CopyStop(
          `대상 ${item.bucket}/${item.key} 가 이미 있고 내용이 다르다 — 덮어쓰지 않고 멈춘다`,
        );
      alreadyThere.push(item);
    }

    const misfits = bucketMisfits(toUpload, bucketRules);
    state.misfits = misfits;
    const fileSummary = summarizeByBucket(files.copy).map((b) => ({
      ...b,
      bucketAction: bucketState.get(b.bucket)!,
      upload: toUpload.filter((i) => i.bucket === b.bucket).length,
      already: alreadyThere.filter((i) => i.bucket === b.bucket).length,
      digest: manifestDigest(
        files.copy
          .filter((i) => i.bucket === b.bucket)
          .map((i) => ({
            key: i.key,
            size: i.size,
            sha256: hashes.get(i.key)!,
          })),
      ),
      rules: ((r) =>
        r
          ? {
              fileSizeLimit: r.fileSizeLimit,
              allowedMimeTypes: r.allowedMimeTypes,
            }
          : null)(bucketRules.get(b.bucket)!),
      misfit: misfits.filter((m) => m.bucket === b.bucket).length,
    }));
    const plannedPrivate = new Set([
      ...files.copy.filter((i) => !i.public).map((i) => i.key),
      ...(targetExisting.get("exam-analysis-private")?.keys() ?? []),
    ]);
    const plannedPublic = new Set([
      ...files.copy.filter((i) => i.public).map((i) => i.key),
      ...(targetExisting.get("exam-analysis-public")?.keys() ?? []),
    ]);
    const copiedIds = new Set(
      Object.values(expected).flatMap((rows) => rows.map((r) => r.id!)),
    );
    const context: VerifyContext = {
      objects: { private: plannedPrivate, public: plannedPublic },
      publicBase: deps.sourcePublicBase,
      known: {
        orphanRefIds: selection.orphanRefIds,
        missingKeys: new Set(files.missing.map((m) => m.key)),
        sourceIds: new Set(
          Object.values(snapshot.tables).flatMap((rows) =>
            rows.map((r) => r.id!),
          ),
        ),
      },
      sourcePeople: new Set([
        ...source.users.map((u) => u.id),
        ...snapshot.tenants.map((t) => t.id),
      ]),
      skippedSourceIds: new Set(
        Object.values(snapshot.tables)
          .flatMap((rows) => rows.map((r) => r.id!))
          .filter((id) => !copiedIds.has(id)),
      ),
      links,
    };

    // ── 대조만 ───────────────────────────────────────────────────
    if (options.mode === "verify") {
      if (fileSummary.some((b) => b.bucketAction === "create"))
        throw new CopyStop("대상 버킷이 아직 없다 — 복사 전이다");
      const verify = await deps.target.transaction(async (sql) => {
        await beginReadOnly(sql);
        return verifyTarget(sql, expected, context);
      });
      const fileProblems = toUpload.map(
        (i) => `파일 없음 ${i.bucket}/${i.key}`,
      );
      for (const destination of FILE_DESTINATIONS)
        for (const key of targetExisting.get(destination.bucket)!.keys())
          if (
            !files.copy.some(
              (i) => i.bucket === destination.bucket && i.key === key,
            )
          )
            log(`  (대상에만 있는 파일) ${destination.bucket}/${key}`);
      verify.problems.push(...fileProblems);
      const report = baseReport(
        verify.problems.length ? "verify-failed" : "verified",
        fileSummary,
        undefined,
        verify,
      );
      printTables(report);
      log(
        verify.problems.length
          ? `대조 실패 ${verify.problems.length}건:\n  ${verify.problems.join("\n  ")}`
          : `대조 끝 — 표 ${verify.checks.length}개 행 · id · 글 같음 · 가리킴 끊김 0 · mathlab id 남음 0 · 파일 ${alreadyThere.length}개 key · 크기 · SHA-256 같음`,
      );
      return report;
    }

    // ── 대상에 써 보기(드라이런) / 쓰기(적용) ─────────────────────
    const before = await deps.target.transaction(async (sql) => {
      await beginReadOnly(sql);
      return countTarget(sql);
    });
    const preflight = await deps.target
      .transaction(async (sql) => {
        throw new DryRunRollback(
          await writeAndVerify(sql, expected, context, true),
        );
      })
      .catch((error: unknown) => {
        if (error instanceof DryRunRollback) return error.result;
        throw error;
      });
    const after = await deps.target.transaction(async (sql) => {
      await beginReadOnly(sql);
      return countTarget(sql);
    });
    if (COPY_TABLES.some((t) => before[t.target] !== after[t.target]))
      throw new CopyStop(
        "드라이런 뒤 대상 행 수가 바뀌었다 — ROLLBACK 이 안 됐다",
      );
    if (preflight.verify.problems.length)
      throw new CopyStop(
        `써 본 결과 대조가 어긋난다 — 쓰지 않는다:\n  ${preflight.verify.problems.join("\n  ")}`,
      );
    const nothingToDo =
      preflight.plans.every((p) => !p.insert.length) && !toUpload.length;

    if (options.mode === "dry-run") {
      const report = baseReport(
        nothingToDo ? "already" : "rolled-back",
        fileSummary,
        preflight.plans,
        preflight.verify,
      );
      printTables(report);
      log(
        nothingToDo
          ? "이미 복사됨 — 넣을 행 · 올릴 파일이 없다."
          : `드라이런 — 대상에 써 보고 같은 트랜잭션에서 대조(어긋남 0)한 뒤 ROLLBACK 했다. 대상 행 수 그대로(${Object.values(after).reduce((a, b) => a + b, 0)}). 파일은 올리지 않았다.`,
      );
      return report;
    }

    // ── 적용 ────────────────────────────────────────────────────
    if (misfits.length)
      throw new CopyStop(
        `버킷 한도에 안 맞는 파일 ${misfits.length}개 — 버킷 설정은 바꾸지 않는다. 아무것도 쓰지 않고 멈춘다:\n  ` +
          misfits
            .map(
              (m) =>
                `${m.bucket}/${m.key} ${m.size}바이트 ${m.mime} — ${m.reasons.join(" · ")}`,
            )
            .join("\n  "),
      );
    if (nothingToDo) {
      const report = baseReport(
        "already",
        fileSummary,
        preflight.plans,
        preflight.verify,
      );
      printTables(report);
      log("이미 복사됨 — 넣을 행 · 올릴 파일이 없다. 아무것도 쓰지 않았다.");
      return report;
    }
    const ledger: {
      createdBuckets: string[];
      uploaded: Record<string, string[]>;
      committed: boolean;
      inserted: Record<string, string[]>;
    } = {
      createdBuckets: [],
      uploaded: {},
      committed: false,
      inserted: {},
    };
    let ledgerPath: string | undefined;
    try {
      for (const destination of FILE_DESTINATIONS) {
        if (bucketState.get(destination.bucket) !== "create") continue;
        await deps.targetStorage.createBucket(
          destination.bucket,
          destination.public,
        );
        ledger.createdBuckets.push(destination.bucket);
        if (
          bucketDecision(
            destination,
            await deps.targetStorage.getBucket(destination.bucket),
          ) !== "ok"
        )
          throw new CopyStop(
            `${destination.bucket} 를 만들었는데 확인이 안 된다`,
          );
        log(
          `버킷 ${destination.bucket} 만들었다(${destination.public ? "공개" : "비공개"})`,
        );
      }
      for (const item of toUpload) {
        const bytes = await deps.scratch.get(item.key);
        const result = await retry(
          `올리기 ${item.bucket}/${item.key}`,
          () =>
            deps.targetStorage.upload(
              item.bucket,
              item.key,
              bytes,
              effectiveMime(item.key, item.mime).mime,
            ),
          delay,
        );
        const back = await retry(
          `되읽기 ${item.bucket}/${item.key}`,
          () => streamDigest(deps.targetStorage.read(item.bucket, item.key)),
          delay,
        );
        if (back.size !== item.size || back.sha256 !== hashes.get(item.key))
          throw new CopyStop(
            `올린 ${item.bucket}/${item.key} 를 되읽으니 다르다(${result}) — 멈춘다`,
          );
        if (result === "created")
          (ledger.uploaded[item.bucket] ??= []).push(item.key);
      }
      log(`파일 올림 ${toUpload.length}개 — 되읽어 크기 · SHA-256 같음`);
      const written = await deps.target.transaction((sql) =>
        writeAndVerify(sql, expected, context, true).then((result) => {
          if (result.verify.problems.length)
            throw new CopyStop(
              `쓴 뒤 대조가 어긋난다 — 되돌린다:\n  ${result.verify.problems.join("\n  ")}`,
            );
          return result;
        }),
      );
      ledger.committed = true;
      for (const plan of written.plans)
        if (plan.insert.length)
          ledger.inserted[plan.table] = plan.insert.map((r) => r.id!);
      log(
        `DB COMMIT — ${written.plans.reduce((n, p) => n + p.insert.length, 0)}줄`,
      );
    } finally {
      if (
        ledger.createdBuckets.length ||
        Object.keys(ledger.uploaded).length ||
        ledger.committed
      )
        ledgerPath = await deps.writeLedger({
          tool: "copy-mathlab-exam-analysis",
          startedAt: startedAt.toISOString(),
          finishedAt: deps.now().toISOString(),
          targetBranchId: meta.branchId,
          options: {
            includeEnglish: options.includeEnglish,
            includeOrphanRefs: options.includeOrphanRefs,
          },
          ...ledger,
        });
      if (ledgerPath) log(`원장: ${ledgerPath}`);
    }
    const verify = await deps.target.transaction(async (sql) => {
      await beginReadOnly(sql);
      return verifyTarget(sql, expected, context);
    });
    const report = baseReport(
      verify.problems.length ? "verify-failed" : "committed",
      fileSummary,
      preflight.plans,
      verify,
      ledgerPath,
    );
    printTables(report);
    log(
      verify.problems.length
        ? `적용 뒤 대조 실패:\n  ${verify.problems.join("\n  ")}`
        : "적용 끝 — 대조 어긋남 0.",
    );
    return report;
  } finally {
    await deps.scratch.clear();
  }

  function baseReport(
    outcome: CopyOutcome,
    buckets: FilePlanSummary[] = [],
    plans?: TablePlan[],
    verify?: VerifyResult,
    ledger?: string,
  ): CopyReport {
    return {
      outcome,
      sourceTenantId: sourceTenant.id,
      targetBranchId: meta.branchId,
      tables: COPY_TABLES.map((t) => {
        const s = selection.tables[t.source]!;
        const plan = plans?.find((p) => p.table === t.target);
        return {
          source: t.source,
          target: t.target,
          total: s.total,
          selected: s.kept.length,
          skipped: s.skipped,
          insert: plan?.insert.length ?? 0,
          already: plan?.already.length ?? 0,
        };
      }),
      people: {
        required: required.person.size,
        mapped: state.check?.person.size ?? 0,
        placeholder: state.placeholder,
        candidates: meta.candidates.length,
        warnings: state.check?.warnings ?? [],
      },
      students,
      english,
      orphanRefs,
      files: {
        buckets,
        skipped: state.files?.skipped ?? {},
        missing: state.files?.missing ?? [],
        papersWithoutFile: state.files?.papersWithoutFile ?? [],
        questionImagesMentions: state.questionImagesMentions,
        hashed: hashes.size,
        misfits: state.misfits,
        mimeByExtension: (state.files?.copy ?? [])
          .filter((i) => effectiveMime(i.key, i.mime).byExtension)
          .map((i) => i.key),
        mimeRule: MIME_RULE,
      },
      ...(verify ? { verify } : {}),
      ...(ledger ? { ledger } : {}),
    };
  }

  function printTables(report: CopyReport) {
    log(`표(원본 → 고름 → 넣을 · 이미 있음):`);
    for (const t of report.tables) {
      const skipped = Object.entries(t.skipped)
        .map(([k, n]) => `${k} ${n}`)
        .join(", ");
      log(
        `  ${t.source.padEnd(22)} ${String(t.total).padStart(5)} → ${String(t.selected).padStart(5)} → 넣을 ${t.insert} · 이미 ${t.already}${skipped ? `   (뺌: ${skipped})` : ""}`,
      );
    }
    log(
      `사람: 잇는 사람 ${report.people.required}명(짝 있음 ${report.people.mapped} · 임시 짝 ${report.people.placeholder}) · 후보 계정 ${report.people.candidates} · 학생 칸 ${report.students.refs}줄(${report.students.people}명)`,
    );
    log(
      `영어 시험지: 원본 ${report.english.total} · 그 가운데 복사 범위 ${report.english.inScope} · ${report.english.included ? "넣음" : "뺌(--include-english 로 넣는다)"}`,
    );
    log(
      `시험지가 없는 참조 문항(원본에서도 끊김): ${report.orphanRefs.count} (${
        Object.entries(report.orphanRefs.byStatus)
          .map(([k, n]) => `${k} ${n}`)
          .join(", ") || "-"
      }) · ${report.orphanRefs.included ? "넣음" : "뺌(--include-orphan-refs)"}`,
    );
    for (const r of report.verify?.inherited ?? [])
      log(`원본에서도 끊긴 가리킴(그대로 옮김) ${r.rule}: ${r.count}줄`);
    for (const b of report.files.buckets)
      log(
        `파일 ${b.bucket}(${b.public ? "공개" : "비공개"} · ${b.bucketAction === "create" ? "만들 버킷" : "있음"}): ${b.count}개 ${mb(b.bytes)}(${b.bytes} 바이트) — 올릴 ${b.upload} · 이미 ${b.already} · 목록 지문 ${b.digest}`,
      );
    for (const b of report.files.buckets)
      log(
        `  ${b.bucket} 한도: ${
          b.rules
            ? `크기 ${b.rules.fileSizeLimit ?? "없음"}${b.rules.fileSizeLimit ? "바이트" : ""} · 형식 ${b.rules.allowedMimeTypes?.length ? b.rules.allowedMimeTypes.join(", ") : "제한 없음"}`
            : "버킷이 없다(--apply 가 한도 없이 만든다)"
        } — 안 맞음 ${b.misfit}`,
      );
    for (const m of report.files.misfits)
      log(
        `  ⚠ 버킷 한도에 안 맞음 ${m.bucket}/${m.key} ${m.size}바이트 ${m.mime} — ${m.reasons.join(" · ")}`,
      );
    if (report.files.misfits.length)
      log(
        `  → 안 맞는 파일이 있으면 --apply 는 멈춘다(도구는 버킷 설정을 바꾸지 않는다).`,
      );
    log(
      `  형식을 확장자로 정한 파일 ${report.files.mimeByExtension.length}개 — 규칙: ${report.files.mimeRule}`,
    );
    for (const [reason, s] of Object.entries(report.files.skipped))
      log(`  옮기지 않음 ${reason}: ${s.count}개 ${mb(s.bytes)}`);
    log(
      `  SHA-256 계산 ${report.files.hashed}개 · 고른 시험지가 가리키는데 원본에 없는 파일 ${report.files.missing.length} · 파일 주소가 빈 시험지 ${report.files.papersWithoutFile.length}` +
        ` · question-images 를 가리키는 행 ${Object.values(report.files.questionImagesMentions).reduce((a, b) => a + b, 0)}`,
    );
  }
}

export type { Selection };
