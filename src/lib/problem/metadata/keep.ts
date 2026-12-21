/**
 * **문항 칸을 바꾸는 도구가 부가 정보(`problem_metadata`)를 잃지 않게** — 트리거를 아는 한 곳.
 *
 * DB 트리거 `invalidate_problem_metadata`(마이그레이션 `20261216170000_problem_metadata`)는 문항의 아래 칸
 * (`METADATA_TRIGGER_FIELDS`)이 바뀌면 그 문항의 부가 정보 행을 지운다 — «본문이 바뀌면 풀이 · 채점 기준 · 분류가 낡는다».
 * 그런데 **그림 칸만 바뀌어도** 지운다. 2026-12-18 그림 갱신(`refresh-engine-content --figure-families`, 1,975행 · 그림만)이
 * 유형 키 · 유형 이름 · 내용 영역 · 생성 씨앗을 지웠고, 갱신 도구도 되돌리기 원장도 그 칸을 몰랐다
 * (12-21 에 정본 도구 backfill → enrich 로 1,979행을 다시 채웠다).
 *
 * 규칙 — 갱신 도구(`refresh-engine-content.ts`)와 스캔 그림 도구(`scan-redraw/apply.ts`)가 같이 쓴다:
 *   · 그림 칸만 바뀌었다(분류가 그대로) → 같은 거래에서 바꾸기 전 행을 바이트까지 그대로 되넣는다(`keepProblemMetadata`).
 *   · 본문 · 정답 · 풀이 · 단원 · 문항류 … 가 바뀌었다 → 트리거의 뜻대로 비운다(같은 값을 되넣지 않는다 — 채점 기준 · 내용 지문이 낡았다).
 *     커밋 뒤 되읽어 빈 행을 세고(`missingProblemMetadata`), 0 이 아니면 정본 도구 이름과 함께 크게 알린다(`metadataRefillAlert`).
 * 트리거 자체는 바꾸지 않는다(DB 먼저 · 코드 나중 · 원장님 승인이 필요한 일).
 */
import type { Prisma } from "@prisma/client";

/**
 * 트리거가 보는 칸(Prisma 칸 이름) — 마이그레이션의 `AFTER UPDATE OF` 목록과 같다.
 * 🔴 손으로 옮긴 목록이다 — `problemMetadataKeep.test.ts` 가 마이그레이션 · Prisma 스키마에서 다시 읽어 견준다.
 */
export const METADATA_TRIGGER_FIELDS = [
  "unitId",
  "difficulty",
  "content",
  "answer",
  "solution",
  "familyKey",
  "questionType",
  "problemType",
  "figureSvg",
  "figureUrls",
  "choiceFigureIndex",
  "originProblemId",
  "sourceMaterialId",
  "source",
] as const;
export type MetadataTriggerField = (typeof METADATA_TRIGGER_FIELDS)[number];

/** 그 가운데 «그림 칸» — 이것만 바뀌면 분류(내용 영역 · 유형 · 생성 씨앗)는 그대로다. */
export const FIGURE_ONLY_FIELDS = [
  "figureSvg",
  "figureUrls",
  "choiceFigureIndex",
] as const satisfies readonly MetadataTriggerField[];

export type TriggerFieldValues = Partial<Record<MetadataTriggerField, unknown>>;

/** kept — 트리거가 안 돈다 · restore — 지워지지만 같은 값을 되넣는다 · dropped — 지워진 채 둔다 */
export type MetadataFate = "kept" | "restore" | "dropped";

const sameValue = (a: unknown, b: unknown) =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const FIGURE_ONLY: ReadonlySet<string> = new Set(FIGURE_ONLY_FIELDS);

/** 이 변경 뒤 부가 정보는 어떻게 되나 — `after` 에 있는(쓰는) 칸만 견준다. */
export function metadataFate(
  before: TriggerFieldValues,
  after: TriggerFieldValues,
): MetadataFate {
  const changed = METADATA_TRIGGER_FIELDS.filter(
    (field) => field in after && !sameValue(before[field], after[field]),
  );
  if (changed.length === 0) return "kept";
  return changed.every((field) => FIGURE_ONLY.has(field))
    ? "restore"
    : "dropped";
}

type ReadTx = Pick<Prisma.TransactionClient, "$queryRawUnsafe">;
type WriteTx = Pick<
  Prisma.TransactionClient,
  "$queryRawUnsafe" | "$executeRawUnsafe"
>;

const CHUNK = 1000;

export async function hasProblemMetadataTable(tx: ReadTx): Promise<boolean> {
  const [row] = await tx.$queryRawUnsafe<{ present: boolean }[]>(
    "SELECT to_regclass('public.problem_metadata') IS NOT NULL AS present",
  );
  return row!.present;
}

/** 문항 id → 부가 정보 행 통째(`to_jsonb(m)::text`). 표가 없으면 빈 Map. 잠그지 않는다. */
export async function readProblemMetadata(
  tx: ReadTx,
  ids: readonly string[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (ids.length === 0 || !(await hasProblemMetadataTable(tx))) return out;
  for (let i = 0; i < ids.length; i += CHUNK) {
    const rows = await tx.$queryRawUnsafe<{ id: string; snapshot: string }[]>(
      `SELECT m.problem_id::text AS id, to_jsonb(m)::text AS snapshot
       FROM public.problem_metadata m WHERE m.problem_id = ANY($1::uuid[])`,
      ids.slice(i, i + CHUNK),
    );
    for (const row of rows) out.set(row.id, row.snapshot);
  }
  return out;
}

/**
 * 거래 안 — 문항 행부터 잠그고(FK 가 새 부가 정보를 붙이는 동안 스냅숏과 변경 사이가 벌어지지 않게)
 * 그 문항들의 부가 정보 행을 통째로 읽어 잠근다. 표가 없으면 빈 Map.
 */
export async function lockProblemMetadata(
  tx: WriteTx,
  ids: readonly string[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (ids.length === 0) return out;
  await tx.$queryRawUnsafe(
    "SELECT id FROM public.problem WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [...ids],
  );
  if (!(await hasProblemMetadataTable(tx))) return out;
  const rows = await tx.$queryRawUnsafe<{ id: string; snapshot: string }[]>(
    `SELECT m.problem_id::text AS id, to_jsonb(m)::text AS snapshot
     FROM public.problem_metadata m WHERE m.problem_id = ANY($1::uuid[])
     ORDER BY m.problem_id FOR UPDATE`,
    [...ids],
  );
  for (const row of rows) out.set(row.id, row.snapshot);
  return out;
}

/**
 * 바꾸기 전 행(`to_jsonb(m)::text`)을 그대로 되넣는다 — 트리거가 지운 뒤에 부른다.
 * 행이 이미 있으면(트리거가 안 돌았다) 넣지 않고 그 행이 바꾸기 전 값과 같은지 본다. 다르면 던진다(거래를 되돌린다).
 */
export async function restoreProblemMetadata(
  tx: WriteTx,
  id: string,
  snapshot: string,
  label: string = id,
): Promise<void> {
  const inserted = await tx.$executeRawUnsafe(
    `INSERT INTO public.problem_metadata
     SELECT m.* FROM jsonb_populate_record(NULL::public.problem_metadata, $1::jsonb) AS m
     WHERE m.problem_id = $2::uuid
     ON CONFLICT (problem_id) DO NOTHING`,
    snapshot,
    id,
  );
  if (inserted === 1) return;
  if ((await readProblemMetadata(tx, [id])).get(id) !== snapshot)
    throw new Error(`문항 메타데이터를 복구하지 못했다: ${label}`);
}

export interface MetadataChange {
  id: string;
  before: TriggerFieldValues;
  after: TriggerFieldValues;
}

export interface KeptMetadata<T> {
  result: T;
  /** 그림 칸만 바뀌어 같은 값으로 되넣은 문항 */
  restored: string[];
  /** 본문 등이 바뀌어 트리거가 지운 채 둔 문항 — 바꾸기 전 행과 함께(출처를 알리려고) */
  dropped: { id: string; snapshot: string }[];
  /** 바꾸기 전 행 — 백업에 쓰는 도구용 */
  snapshots: ReadonlyMap<string, string>;
}

/**
 * 🔴 **한 거래 안에서** 부른다 — 잠그고 스냅숏을 뜬 뒤 `write` 를 부르고, 그림 칸만 바뀐 행은 같은 값으로 되넣고,
 * 되읽어 «남아야 할 행»(그림만 · 트리거 밖 칸만 바뀐 행)이 바이트까지 그대로인지 본다. 아니면 던진다(반쪽 없음).
 */
export async function keepProblemMetadata<T>(
  tx: WriteTx,
  changes: readonly MetadataChange[],
  write: (snapshots: ReadonlyMap<string, string>) => Promise<T>,
): Promise<KeptMetadata<T>> {
  const snapshots = await lockProblemMetadata(
    tx,
    changes.map((change) => change.id),
  );
  const result = await write(snapshots);
  const fates = changes.map(
    (change) => [change, metadataFate(change.before, change.after)] as const,
  );
  const restored: string[] = [];
  for (const [change, fate] of fates) {
    const snapshot = snapshots.get(change.id);
    if (snapshot === undefined || fate !== "restore") continue;
    await restoreProblemMetadata(tx, change.id, snapshot);
    restored.push(change.id);
  }
  // 들어간 것이 아니라 남은 것을 센다 — 되읽어 본다
  const now = await readProblemMetadata(tx, [...snapshots.keys()]);
  const dropped: { id: string; snapshot: string }[] = [];
  for (const [change, fate] of fates) {
    const snapshot = snapshots.get(change.id);
    if (snapshot === undefined) continue;
    const got = now.get(change.id);
    if (fate === "dropped") {
      if (got === undefined) dropped.push({ id: change.id, snapshot });
    } else if (got !== snapshot)
      throw new Error(
        `PROBLEM_METADATA_NOT_KEPT ${change.id} — 그림만 바뀐 문항의 부가 정보가 바꾸기 전과 다르다 · 이 거래를 되돌린다`,
      );
  }
  return { result, restored, dropped, snapshots };
}

/** 커밋 뒤 되읽기 — 이 문항들 가운데 지금 부가 정보가 없는 것(입력 차례). 표가 없으면 빈 목록. */
export async function missingProblemMetadata(
  tx: ReadTx,
  ids: readonly string[],
): Promise<string[]> {
  if (ids.length === 0 || !(await hasProblemMetadataTable(tx))) return [];
  const present = await readProblemMetadata(tx, ids);
  return ids.filter((id) => !present.has(id));
}

function provenanceOf(snapshot: string | undefined): string {
  if (!snapshot) return "?";
  try {
    const value = (JSON.parse(snapshot) as { provenance?: unknown }).provenance;
    return typeof value === "string" ? value : "?";
  } catch {
    return "?";
  }
}

/**
 * 빈 행이 있으면 크게 알리는 줄 — 수 · 바꾸기 전 출처 · 정본 도구(backfill → enrich) · 예. 없으면 빈 목록.
 * 부르는 쪽은 이 줄을 찍고 `process.exitCode = 1` 로 끝낸다(적용은 끝났다 — 채우는 일이 남았다).
 */
export function metadataRefillAlert(
  missing: readonly { id: string; label?: string | null; snapshot?: string }[],
): string[] {
  if (missing.length === 0) return [];
  const byProvenance = new Map<string, number>();
  for (const row of missing) {
    const key = provenanceOf(row.snapshot);
    byProvenance.set(key, (byProvenance.get(key) ?? 0) + 1);
  }
  const provenance = [...byProvenance.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([key, n]) => `${key} ${n}`)
    .join(" · ");
  const examples = missing
    .slice(0, 10)
    .map((row) => row.label ?? row.id)
    .join(" ");
  const lines = [
    `🔴 부가 정보(problem_metadata)가 빈 문항 ${missing.length}행 — 본문 · 정답 · 풀이 등이 바뀌어 DB 트리거가 지웠다(분류가 바뀔 수 있어 같은 값으로 되넣지 않는다).`,
    `   바꾸기 전 출처: ${provenance}`,
    "   정본 도구로 다시 채운다 — 차례대로, 각각 드라이런(--apply 없이) 먼저:",
    "   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<env> scripts/db/backfill-problem-metadata.ts --apply",
    "   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts --apply",
  ];
  if ([...byProvenance.keys()].some((key) => key !== "existing_bank"))
    lines.push(
      "   ⚠️ 두 도구는 existing_bank 로만 채운다 — engine · reviewed · ai 출처가 필요하면 그 행을 만든 길로 다시 넣는다(추론 갈래는 enrich … --reasoning).",
    );
  lines.push(
    `   예: ${examples}${missing.length > 10 ? ` … ${missing.length - 10}행 더` : ""}`,
  );
  return lines;
}
