/**
 * 승인 표(`problem_engine_approval`)에 넣을 행. 두 채택 명부(회복 849행 · 원작)를 한 꼴로 읽고, DB 의 행이
 * 명부의 지문 그대로인지 본 뒤에만 넣는다.
 *
 * 생성 코드는 부르지 않는다. 명부의 문항은 저장할 때 다시 만들어 견주었고, 여기서는 DB 에서 읽은 글자로 지문을
 * 다시 만든다. 검수 상태와 잠금은 보지 않는다: 승인은 «우리 엔진이 만든 그 문항»이라는 출처이고, 출제에
 * 나가는지는 `problemEligibleWhere` 가 따로 정한다. 옛 정확 목록과 같은 뜻이다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Prisma } from "@prisma/client";
import type { ProblemMetadata } from "../../../src/contracts/problemMetadata.contract";
import type { HighEngineEntry } from "../../../src/lib/problem/engineProvenance";
import { sha256 } from "../../db/problem-actual-format";
import {
  allowlistEntry,
  metadataDigest,
  relationFaults,
  rowFaults,
  type Manifest,
} from "../high-gap-audit/adoption/manifest";
import { MANIFEST_PATH as RECOVERY_PATH } from "../high-gap-audit/adoption/live-entries";
import {
  common1Faults,
  COMMON1_PATH,
  loadedCommon1,
} from "../high-gap-audit/common1/manifest";
import {
  digestOf,
  openEntry,
  openFaults,
  OPEN_PATH,
  type OpenManifest,
} from "../high-gap-audit/open/manifest";
import {
  fiveFaults,
  FIVE_PATH,
  type FiveManifest,
} from "../high-gap-audit/five/manifest";
import {
  COURSE_EDITIONS,
  entriesOf,
  EXPANSION,
  manifestFaults,
  MANIFEST_PATH as ITEMS_PATH,
  rowDigest,
  versionOf,
  type ItemManifest,
  type Stored,
} from "../high-items/adoption/manifest";

/** `x1` 은 공통수학1 늘린 판의 명부. 행 지문은 묶음의 판(`versionOf`)으로 다시 만든다. */
export const SOURCES = {
  recovery: RECOVERY_PATH,
  items: ITEMS_PATH,
  x1: EXPANSION.path,
  /** 공통수학2 자체 문항(한 판). 행 지문의 판은 묶음의 `edition` 이 정한다. */
  common2: COURSE_EDITIONS.common2!.path,
  /** 공통수학1 밖 다섯 과목의 보강 문항. 되돌리기용 정확 목록에는 없다. */
  gap: OPEN_PATH,
  /** 위 다섯 과목에서 막혔던 행을 대신하는 명부. 그대로 여는 행과 새 행이 같이 있다. */
  five: FIVE_PATH,
  /** 공통수학1 보강 260행. 적재 원장의 문항 ID 도 견준다. */
  gap1: COMMON1_PATH,
} as const;
export type Source = keyof typeof SOURCES;

/** DB 에서 읽은 문항. 두 명부의 지문이 보는 칸을 모두 담는다. */
type Row = Omit<Stored, "metadata"> & {
  id: string;
  unitId: string;
  actualFormatVersion?: string | null;
  groupKey: string | null;
  figureSource: string | null;
  solutionSource: string;
  plain: boolean;
  /** 발문 그림 없이 보기마다 그림인 객관식의 온전한 꼴. 이때 `plain` 은 거짓이다. */
  choiceFigures?: boolean;
  metadata: ProblemMetadata | null;
  /** 이미 있는 승인 */
  approvedSha: string | null;
  eligible?: boolean;
  approvedDigest: string | null;
};
export type Wanted = HighEngineEntry & {
  manifestSha: string;
  rowDigest: string;
  /** 보기 그림이 든 행을 받는 명부인가. 행 지문이 보기 그림의 두 칸까지 보는 명부만 참이다. */
  choiceFigures?: true;
  /** 명부의 문항과 다른 까닭. 같으면 빈 배열이다. */
  faults: (r: Row) => string[];
};

export function wantedOf(
  source: Source,
  json: string,
  /** 이 묶음만(`--batches`). 차시를 몇 개씩 올릴 때 아직 넣지 않은 묶음을 «없는 행»으로 세지 않는다. */
  keys?: readonly string[],
): Wanted[] {
  const manifestSha = sha256(json);
  if (source === "recovery") {
    const m = JSON.parse(json) as Manifest;
    const broken = relationFaults(m);
    if (broken.length) throw new Error(broken.slice(0, 20).join("\n"));
    return m.rows.map((want) => ({
      ...allowlistEntry(want),
      manifestSha,
      rowDigest: want.rowDigest,
      faults: (r) => {
        const out: string[] = [];
        if (r.id !== want.id) out.push("문항 ID");
        if (r.groupKey !== want.groupKey) out.push("묶음 열쇠");
        if (r.figureSource !== (r.figureSvg === null ? null : "engine"))
          out.push("그림 출처");
        if (
          r.actualFormat !== want.actualFormat ||
          r.actualFormatDigest !== want.actualFormatDigest
        )
          out.push("형식 캐시");
        if (
          !r.metadata ||
          metadataDigest(r.metadata) !== metadataDigest(want.metadata)
        )
          out.push("메타데이터 지문");
        return [...out, ...rowFaults(want, r)];
      },
    }));
  }
  if (source === "gap" || source === "five" || source === "gap1") {
    const five = source === "five" ? (JSON.parse(json) as FiveManifest) : null;
    const open = JSON.parse(json) as OpenManifest;
    const ids = source === "gap1" ? loadedCommon1() : null;
    const broken = five
      ? fiveFaults(five)
      : ids
        ? common1Faults(open, ids)
        : openFaults(open);
    if (broken.length) throw new Error(broken.slice(0, 20).join("\n"));
    const fresh = new Map(
      (five?.rows ?? []).flatMap((r) =>
        r.action === "새 행" ? [[r.externalId, r] as const] : [],
      ),
    );
    return open.rows.map((want) => ({
      ...openEntry(want),
      manifestSha,
      rowDigest: want.rowDigest,
      faults: (r) => {
        const made = fresh.get(want.externalId);
        const why: string[] = [];
        if (ids) {
          if (!r.eligible) why.push("검수 승인 · 출제 허용");
          if (r.approvedSha !== null && r.approvedSha !== manifestSha)
            why.push("다른 명부로 승인됨");
          if (ids.get(want.externalId) !== r.id)
            why.push("적재 원장의 문항 ID");
          if (r.actualFormatVersion !== open.formatVersion)
            why.push("형식 규칙의 판");
          if (
            r.difficulty !== want.difficulty ||
            r.grade !== want.grade ||
            r.familyKey !== want.familyKey ||
            r.questionType !== want.questionType
          )
            why.push("과목 · 난도 · 유형 · 형식");
        }
        return [
          ...why,
          ...(r.unitId === want.unitId ? [] : ["차시"]),
          ...(!made || (r.id === made.id && r.groupKey === made.groupKey)
            ? []
            : ["문항 ID · 묶음 열쇠"]),
          ...(r.figureSource === (r.figureSvg === null ? null : "engine") &&
          // 적재기(load-engine-problems.ts)는 해설 출처를 늘 none 으로, 명부의 새 행은 original 로 넣는다.
          r.solutionSource === (made ? "original" : "none")
            ? []
            : ["그림 · 해설 출처"]),
          ...(digestOf(r) === want.rowDigest ? [] : ["행 지문"]),
        ];
      },
    }));
  }
  const m = JSON.parse(json) as ItemManifest;
  const broken = manifestFaults(m);
  if (broken.length) throw new Error(broken.join("\n"));
  if (keys) {
    const unknown = keys.filter((k) => !m.batches.some((b) => b.key === k));
    if (unknown.length)
      throw new Error(`명부에 없는 묶음: ${unknown.join(", ")}`);
  }
  return m.batches
    .filter((b) => !keys || keys.includes(b.key))
    .flatMap((b) => {
      const digests = new Map(b.rows.map((r) => [r.externalId, r.rowDigest]));
      return entriesOf(b).map((entry) => {
        const digest = digests.get(entry.externalId)!;
        return {
          ...entry,
          manifestSha,
          rowDigest: digest,
          choiceFigures: true as const,
          faults: (r: Row) => [
            ...(r.unitId === entry.unitId ? [] : ["차시"]),
            ...(r.figureSource ===
              (r.figureSvg === null && !r.figureUrls ? null : "engine") &&
            r.solutionSource === "original"
              ? []
              : ["그림 · 해설 출처"]),
            ...(rowDigest(r, versionOf(b)) === digest ? [] : ["행 지문"]),
          ],
        };
      });
    });
}
export const readWanted = (source: Source, keys?: readonly string[]) =>
  wantedOf(
    source,
    gunzipSync(readFileSync(SOURCES[source])).toString("utf8"),
    keys,
  );

export type Tx = Pick<Prisma.TransactionClient, "$queryRaw">;
export type Host = Tx & {
  $transaction<T>(
    work: (tx: Tx) => Promise<T>,
    options?: { timeout?: number; maxWait?: number },
  ): Promise<T>;
};

export async function tableExists(tx: Tx) {
  const [r] = await tx.$queryRaw<{ t: string | null }[]>(
    Prisma.sql`SELECT to_regclass('public.problem_engine_approval')::text AS t`,
  );
  return r!.t !== null;
}

export async function readApprovalRows(
  tx: Tx,
  ids: readonly string[],
  approvals: boolean,
) {
  const rows = await tx.$queryRaw<
    (Omit<Row, "figureUrls" | "choiceFigureIndex"> & {
      actualFormatVersion: string | null;
      figureUrls: string[];
      choiceFigureIndex: number[];
    })[]
  >(Prisma.sql`
    SELECT p.id::text AS id, p.external_id AS "externalId", p.family_key AS "familyKey",
      p.unit_id::text AS "unitId", u.grade, u.chapter, u.section, p.difficulty::text AS difficulty,
      p.problem_type AS "problemType", p.question_type AS "questionType",
      p.content, p.answer, p.solution, p.figure_svg AS "figureSvg",
      p.figure_urls AS "figureUrls", p.choice_figure_index AS "choiceFigureIndex",
      p.actual_format AS "actualFormat", p.actual_format_version AS "actualFormatVersion", p.actual_format_digest AS "actualFormatDigest",
      p.question_group_key AS "groupKey", p.figure_source AS "figureSource",
      p.solution_source::text AS "solutionSource",
      (p.review_status = 'approved' AND p.direct_use_allowed) AS eligible,
      (p.source = 'manual' AND p.pool = 'shared' AND p.user_id IS NULL
        AND p.origin_problem_id IS NULL AND p.source_material_id IS NULL
        AND p.source_file IS NULL AND p.exam_id IS NULL) AS plain,
      CASE WHEN m.problem_id IS NOT NULL THEN jsonb_build_object(
        'schemaVersion', m.schema_version, 'contentDomain', m.content_domain,
        'abilityDomain', m.ability_domain, 'typeKey', m.type_key,
        'provenance', m.provenance, 'details', m.details) END AS metadata,
      ${
        approvals
          ? Prisma.sql`a.manifest_sha::text AS "approvedSha", a.row_digest::text AS "approvedDigest"`
          : Prisma.sql`NULL::text AS "approvedSha", NULL::text AS "approvedDigest"`
      }
    FROM public.problem p JOIN public.unit u ON u.id = p.unit_id
    LEFT JOIN public.problem_metadata m ON m.problem_id = p.id
    ${approvals ? Prisma.sql`LEFT JOIN public.problem_engine_approval a ON a.problem_id = p.id` : Prisma.empty}
    WHERE p.external_id = ANY(${[...ids]}::text[])`);
  // 보기 그림의 두 칸은 있는 행에만 둔다 — 없는 행은 전과 같은 꼴이라 행 지문이 그대로다.
  return new Map(
    rows.map(({ figureUrls, choiceFigureIndex, plain, ...r }) => {
      const none = !figureUrls.length && !choiceFigureIndex.length;
      return [
        r.externalId,
        {
          ...r,
          ...(none ? {} : { figureUrls, choiceFigureIndex }),
          plain: plain && none,
          choiceFigures:
            plain &&
            r.figureSvg === null &&
            figureUrls.length > 0 &&
            figureUrls.length === choiceFigureIndex.length,
        },
      ] as const;
    }),
  );
}

export type Plan = {
  /** 이미 같은 행 지문으로 승인됐다. 명부 지문은 앞선 판의 것일 수 있다. */
  existing: number;
  ready: { problemId: string; want: Wanted }[];
  /** 명부에 있는데 DB 에 없다. 아직 저장하지 않은 문항이다. */
  missing: string[];
  /** DB 의 행이 명부와 다르다. 승인하지 않는다. */
  faults: { externalId: string; why: string[] }[];
};
const CHUNK = 500;
const chunks = <T>(rows: readonly T[]) =>
  Array.from({ length: Math.ceil(rows.length / CHUNK) }, (_, i) =>
    rows.slice(i * CHUNK, (i + 1) * CHUNK),
  );

/** 읽기만 한다. 표가 아직 없으면 모두 승인 전으로 센다. */
export async function plan(tx: Tx, wanted: readonly Wanted[]): Promise<Plan> {
  const approvals = await tableExists(tx);
  const out: Plan = { existing: 0, ready: [], missing: [], faults: [] };
  for (const part of chunks(wanted)) {
    const rows = await readApprovalRows(
      tx,
      part.map((w) => w.externalId),
      approvals,
    );
    for (const want of part) {
      const r = rows.get(want.externalId);
      if (!r) {
        out.missing.push(want.externalId);
        continue;
      }
      const plain = r.plain || (want.choiceFigures && r.choiceFigures);
      const why = [...(plain ? [] : ["출처 칸"]), ...want.faults(r)];
      if (r.approvedDigest !== null && r.approvedDigest !== want.rowDigest)
        why.push("다른 지문으로 이미 승인됨");
      if (why.length) out.faults.push({ externalId: want.externalId, why });
      else if (r.approvedDigest !== null) out.existing++;
      else out.ready.push({ problemId: r.id, want });
    }
  }
  return out;
}

export const approvalInsertSql = (
  rows: readonly (HighEngineEntry & {
    problemId: string;
    manifestSha: string;
    rowDigest: string;
  })[],
) => Prisma.sql`
  INSERT INTO public.problem_engine_approval
    (problem_id, manifest_sha, row_digest, external_id, family_key, unit_id, difficulty, question_type)
  SELECT "problemId", "manifestSha", "rowDigest", "externalId", "familyKey", "unitId", difficulty, "questionType"
  FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS r("problemId" uuid, "manifestSha" text,
    "rowDigest" text, "externalId" text, "familyKey" text, "unitId" uuid, difficulty text, "questionType" text)
  ORDER BY "problemId"
  RETURNING problem_id::text AS id`;

/**
 * 500행씩 한 거래로 넣는다. 거래마다 문항을 ID 차례로 먼저 잡고 **다시 읽어** 지문을 견준다: 계획을 세운 뒤에
 * 바뀐 문항이 하나라도 있으면 그 거래는 아무것도 넣지 않고 멈춘다. 끊긴 뒤 같은 명령을 다시 돌려도 된다.
 */
export async function approve(
  host: Host,
  ready: Plan["ready"],
  done: (rows: { problemId: string; externalId: string }[]) => void = () => {},
) {
  let inserted = 0;
  for (const part of chunks(ready)) {
    const ids = part.map((r) => r.problemId);
    const made = await host.$transaction(
      async (tx) => {
        await tx.$queryRaw(
          Prisma.sql`SELECT set_config('lock_timeout', '5s', true)`,
        );
        // 문항 → 메타데이터 → 승인 차례. 문항을 고치는 거래도 이 차례로 잡는다.
        await tx.$queryRaw(Prisma.sql`
          SELECT p.id::text FROM public.problem p WHERE p.id = ANY(${ids}::uuid[])
          ORDER BY p.id FOR NO KEY UPDATE`);
        await tx.$queryRaw(Prisma.sql`
          SELECT m.problem_id::text FROM public.problem_metadata m
          WHERE m.problem_id = ANY(${ids}::uuid[]) ORDER BY m.problem_id FOR SHARE`);
        const now = await plan(
          tx,
          part.map((r) => r.want),
        );
        if (now.missing.length || now.faults.length)
          throw new Error(
            `계획을 세운 뒤 바뀐 문항이 있다: ${[...now.missing, ...now.faults.map((f) => f.externalId)][0]}`,
          );
        if (!now.ready.length) return [];
        const rows = await tx.$queryRaw<{ id: string }[]>(
          approvalInsertSql(
            now.ready.map(({ problemId, want: { faults: _, ...rest } }) => ({
              problemId,
              ...rest,
            })),
          ),
        );
        if (rows.length !== now.ready.length)
          throw new Error("넣은 승인의 수가 다르다");
        return now.ready.map((r) => ({
          problemId: r.problemId,
          externalId: r.want.externalId,
        }));
      },
      { timeout: 60_000, maxWait: 15_000 },
    );
    inserted += made.length;
    done(made);
  }
  return inserted;
}
