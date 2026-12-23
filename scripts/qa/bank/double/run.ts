/**
 * 문제은행 두 배 — 기준선 · 준비 · 드라이런 · 적재 · 사후 확인. 기본은 전부 읽기 전용이다.
 *
 *   T="node --conditions=react-server --env-file=<.env> --import tsx scripts/qa/bank/double/run.ts"
 *   $T baseline --work <임시> --out <보고 폴더>          운영 재고를 읽어 baseline.json
 *   $T prepare  --work <임시> --out <보고 폴더>          묶음 파일 · allocation.json · manifest.json (DB 안 부름)
 *   $T verify   --out <폴더>                             묶음 전수 재검사 (DB 안 부름)
 *   $T dry-run  --out <폴더> [--from 1 --to 20]          운영과 대조만 (읽기 전용 거래)
 *   ALLOW_SHARED_IMPORT=1 $T apply --out <폴더> --from 1 --to 20 --manifest-sha <지문> --apply
 *   $T postcheck --out <폴더>                            운영 재고 · 자격 · 교재 조건 재집계
 *   ALLOW_SHARED_IMPORT=1 $T withdraw --out <폴더> --from 3 --to 3 --manifest-sha <지문> --apply
 *
 * 끊기면 같은 apply 를 다시 돌린다. 이미 든 행은 값까지 견줘 건너뛰고, pending 으로 남은 행은 승인부터 이어 간다.
 */
import {
  appendFileSync,
  closeSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { Prisma, PrismaClient } from "@prisma/client";
import { ACTUAL_FORMAT_VERSION } from "../../../../src/lib/problem/actualFormat";
import { ENGINE_PROBLEM_SQL } from "../../../../src/lib/problem/engineProvenance";
import { TEXTBOOK_BANK_ROW_SQL } from "../../../../src/lib/textbook/server/bankSource";
import { THIN } from "./allocate";
import { printedErrors, sha } from "./keys";
import type { BatchRow } from "./prepare";
import {
  approveVerified,
  insertPending,
  inspectBatch,
  parseBatch,
  withdrawBatch,
  type Host,
} from "./store";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
const need = (name: string) => {
  const value = arg(name);
  if (!value) throw new Error(`--${name} 이 필요하다`);
  return path.resolve(value);
};
type Manifest = {
  rows: number;
  baseline: number;
  actualFormatVersion: string;
  batches: { name: string; rows: number; sha256: string }[];
};

function client() {
  const url = process.env.DIRECT_URL;
  if (!url) throw new Error("DIRECT_URL 이 없다");
  return new PrismaClient({ log: [], datasources: { db: { url } } });
}
/** 읽기 명령은 PostgreSQL 이 쓰기를 거절하는 거래 안에서만 돈다. */
async function readOnly<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const db = client();
  try {
    return await db.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe(
          "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY",
        );
        return work(tx);
      },
      { timeout: 900_000, maxWait: 20_000 },
    );
  } finally {
    await db.$disconnect();
  }
}
const count = (n: unknown) => Number(n);

/** 출제 자격이 있는 비연산 자체 엔진 문항 — 앱의 «엔진» 정의(SQL 판)를 그대로 쓴다. */
const STOCK = `p.pool = 'shared' AND p.review_status = 'approved' AND p.direct_use_allowed
  AND p.answer <> '(정답 없음)' AND p.difficulty <> '연산' AND ${ENGINE_PROBLEM_SQL}`;
async function stockCensus(tx: Prisma.TransactionClient) {
  return tx.$queryRawUnsafe<
    {
      grade: string;
      chapter: string;
      section: string;
      difficulty: string;
      format: string;
      n: bigint;
      families: bigint;
      familyrows: Record<string, number>;
    }[]
  >(`SELECT grade, chapter, section, difficulty, format, sum(n) AS n,
       count(*) AS families, jsonb_object_agg(family_key, n) AS familyrows
     FROM (SELECT u.grade, u.chapter, u.section, u.order_index, p.difficulty::text AS difficulty,
         p.actual_format AS format, p.family_key, count(*) AS n
       FROM problem p JOIN unit u ON u.id = p.unit_id WHERE ${STOCK}
       GROUP BY 1, 2, 3, 4, 5, 6, 7) s
     GROUP BY grade, chapter, section, order_index, difficulty, format
     ORDER BY grade, order_index, difficulty, format`);
}
function summarize(cells: Awaited<ReturnType<typeof stockCensus>>) {
  const by = (keyOf: (c: (typeof cells)[number]) => string) => {
    const out: Record<string, number> = {};
    for (const c of cells) out[keyOf(c)] = (out[keyOf(c)] ?? 0) + count(c.n);
    return out;
  };
  return {
    total: cells.reduce((n, c) => n + count(c.n), 0),
    lessons: new Set(cells.map((c) => `${c.grade}|${c.section}`)).size,
    byGrade: by((c) => c.grade),
    byDifficulty: by((c) => c.difficulty),
    byActualFormat: by((c) => c.format),
    byGradeDifficulty: by((c) => `${c.grade} ${c.difficulty}`),
    byGradeFormat: by((c) => `${c.grade} ${c.format}`),
    cells: cells.length,
    thinCells: cells.filter((c) => count(c.n) < THIN).length,
  };
}

async function baseline() {
  const work = need("work");
  const out = need("out");
  mkdirSync(work, { recursive: true });
  mkdirSync(out, { recursive: true });
  await readOnly(async (tx) => {
    const units = await tx.$queryRawUnsafe(
      "SELECT id::text, grade, semester, chapter, section, order_index FROM unit ORDER BY grade, order_index",
    );
    writeFileSync(path.join(work, "units.json"), JSON.stringify(units));
    // 메모리에 다 올리지 않고 4,000행씩 흘려 쓴다.
    const fd = openSync(path.join(work, "existing.ndjson"), "w");
    let last = "00000000-0000-0000-0000-000000000000";
    for (;;) {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text, external_id x, family_key f, unit_id::text u, difficulty::text d,
          question_type q, actual_format a, review_status::text st, direct_use_allowed ok,
          source::text s, content c, answer, md5(coalesce(figure_svg, '')) fig,
          figure_svg IS NOT NULL hasfig
        FROM problem WHERE id > ${last}::uuid AND source IN ('manual', 'ai_generated')
        ORDER BY id LIMIT 4000`;
      if (!rows.length) break;
      last = rows.at(-1)!.id;
      writeSync(fd, `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);
    }
    closeSync(fd);
    const cells = await stockCensus(tx);
    const others = await tx.$queryRawUnsafe<{ source: string; n: bigint }[]>(
      "SELECT source::text AS source, count(*) AS n FROM problem GROUP BY 1 ORDER BY 2 DESC",
    );
    const summary = summarize(cells);
    writeFileSync(
      path.join(out, "baseline.json"),
      `${JSON.stringify(
        {
          measuredAt: new Date().toISOString(),
          definition:
            "공유 풀 · 승인 · 출제 가능 · 정답 있음 · 연산 제외 · 앱의 «엔진» 정의(ENGINE_PROBLEM_SQL)",
          ...summary,
          goal: summary.total * 2,
          needed: summary.total,
          allRowsBySource: Object.fromEntries(
            others.map((o) => [o.source, count(o.n)]),
          ),
          detail: cells.map((c) => ({
            grade: c.grade,
            chapter: c.chapter,
            section: c.section,
            difficulty: c.difficulty,
            format: c.format,
            rows: count(c.n),
            families: count(c.families),
            familyRows: c.familyrows,
          })),
        },
        null,
        1,
      )}\n`,
    );
    console.log(JSON.stringify(summary, null, 1));
  });
}

function open(out: string) {
  const bytes = readFileSync(path.join(out, "manifest.json"), "utf8");
  const manifest = JSON.parse(bytes) as Manifest;
  if (manifest.actualFormatVersion !== ACTUAL_FORMAT_VERSION)
    throw new Error("형식 판정 규칙이 바뀌었다 — prepare 부터 다시 한다");
  const from = Number(arg("from") ?? 1);
  const to = Number(arg("to") ?? manifest.batches.length);
  const list = manifest.batches
    .map((b, i) => ({ ...b, number: i + 1 }))
    .filter((b) => b.number >= from && b.number <= to);
  if (!list.length) throw new Error("고른 묶음이 없다");
  const load = (b: (typeof list)[number]) =>
    parseBatch(
      gunzipSync(readFileSync(path.join(out, "batches", b.name))).toString(
        "utf8",
      ),
      b.sha256,
    );
  return { manifest, manifestSha: sha(bytes), list, load };
}

/** 파일만 보고 전수 재검사 — 준비한 과정이 아니라 **실을 바이트**를 본다. */
function verify(out: string) {
  const { manifest, manifestSha, list, load } = open(out);
  const ids = new Set<string>();
  const externals = new Set<string>();
  const texts = new Set<string>();
  const errors: Record<string, number> = {};
  const formats: Record<string, number> = {};
  const marks: Record<string, number> = {};
  let rows = 0;
  const note = (key: string) => (errors[key] = (errors[key] ?? 0) + 1);
  for (const b of list)
    for (const row of load(b) as BatchRow[]) {
      rows += 1;
      formats[row.actualFormat] = (formats[row.actualFormat] ?? 0) + 1;
      if (row.questionType === "객관식")
        marks[row.answer] = (marks[row.answer] ?? 0) + 1;
      for (const e of printedErrors({
        ...row,
        hasFigure: row.figureSvg !== null,
        choiceValue: null,
      }))
        note(e);
      const text = sha(`${row.content}||${row.answer}||${row.figureSvg ?? ""}`);
      if (ids.has(row.id)) note("duplicate-id");
      if (externals.has(row.externalId)) note("duplicate-external-id");
      if (texts.has(text)) note("duplicate-text");
      ids.add(row.id);
      externals.add(row.externalId);
      texts.add(text);
      const m = row.metadata;
      if (
        m.provenance !== "engine" ||
        !m.contentDomain ||
        !m.typeKey ||
        !m.details.generation?.engine
      )
        note("metadata");
      if (row.difficulty === "연산") note("arithmetic-tier");
    }
  const report = {
    manifestSha,
    batches: list.length,
    rows,
    expected:
      list.length === manifest.batches.length ? manifest.rows : undefined,
    errors,
    formats,
    choiceAnswerPositions: marks,
  };
  console.log(JSON.stringify(report, null, 1));
  writeFileSync(
    path.join(out, "verify.json"),
    `${JSON.stringify(report, null, 1)}\n`,
  );
  if (Object.keys(errors).length) process.exitCode = 1;
}

async function dryRun(out: string) {
  const { manifestSha, list, load } = open(out);
  const started = Date.now();
  const done: Record<string, unknown>[] = [];
  await readOnly(async (tx) => {
    for (const b of list)
      done.push({
        batch: b.number,
        rows: b.rows,
        ...(await inspectBatch(tx, load(b))),
      });
  });
  const report = {
    mode: "read-only",
    at: new Date().toISOString(),
    manifestSha,
    seconds: (Date.now() - started) / 1000,
    rows: list.reduce((n, b) => n + b.rows, 0),
    toInsert: done.reduce((n, d) => n + count(d.toInsert), 0),
    batches: done,
  };
  writeFileSync(
    path.join(out, "dry-run.json"),
    `${JSON.stringify(report, null, 1)}\n`,
  );
  console.log(JSON.stringify({ ...report, batches: done.length }, null, 1));
}

function assertWriteApproved(manifestSha: string) {
  if (
    process.env.ALLOW_SHARED_IMPORT !== "1" ||
    !process.argv.includes("--apply")
  )
    throw new Error(
      "운영 쓰기는 막혀 있다 — ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다",
    );
  if (arg("manifest-sha") !== manifestSha)
    throw new Error(
      `검토한 목록의 지문을 --manifest-sha 로 준다 (지금 파일: ${manifestSha})`,
    );
}
/** 거래마다 한 줄 · 디스크까지 내린다. 원장은 늘기만 한다. */
function journal(out: string, entry: Record<string, unknown>) {
  const file = path.join(out, "journal.ndjson");
  appendFileSync(
    file,
    `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`,
  );
  const fd = openSync(file, "r");
  fsyncSync(fd);
  closeSync(fd);
}

async function apply(out: string) {
  const { manifestSha, list, load } = open(out);
  assertWriteApproved(manifestSha);
  const pause = Number(arg("pause-ms") ?? 500);
  const db = client();
  try {
    for (const b of list) {
      const rows = load(b);
      const t = Date.now();
      journal(out, {
        batch: b.number,
        phase: "intent",
        sha256: b.sha256,
        rows: rows.length,
      });
      const { inserted } = await insertPending(db as unknown as Host, rows);
      journal(out, { batch: b.number, phase: "pending", inserted });
      const { approved, already } = await approveVerified(
        db as unknown as Host,
        rows,
      );
      journal(out, { batch: b.number, phase: "approved", approved, already });
      console.log(
        `묶음 ${b.number} — 넣음 ${inserted} · 승인 ${approved} · 이미 ${already} · ${Date.now() - t}ms`,
      );
      await new Promise((r) => setTimeout(r, pause));
    }
  } finally {
    await db.$disconnect();
  }
}

async function withdraw(out: string) {
  const { manifestSha, list, load } = open(out);
  assertWriteApproved(manifestSha);
  const db = client();
  try {
    for (const b of list) {
      const n = await withdrawBatch(db as unknown as Host, load(b));
      journal(out, { batch: b.number, phase: "withdrawn", rows: n });
      console.log(`묶음 ${b.number} — 검수 대기로 ${n}`);
    }
  } finally {
    await db.$disconnect();
  }
}

/** 적재 뒤: 재고 총수, 교재 조건, 기존 행이 그대로인지(기준선의 셀이 줄지 않았는지). */
async function postcheck(out: string) {
  const before = JSON.parse(
    readFileSync(path.join(out, "baseline.json"), "utf8"),
  ) as {
    total: number;
    detail: {
      grade: string;
      section: string;
      difficulty: string;
      format: string;
      rows: number;
    }[];
  };
  const report = await readOnly(async (tx) => {
    const cells = await stockCensus(tx);
    const now = new Map(
      cells.map((c) => [
        `${c.grade}|${c.section}|${c.difficulty}|${c.format}`,
        count(c.n),
      ]),
    );
    const [health] = await tx.$queryRawUnsafe<Record<string, bigint>[]>(`
      SELECT count(*) FILTER (WHERE p.review_status = 'pending') AS pending,
        count(*) FILTER (WHERE m.problem_id IS NULL) AS "withoutMetadata",
        count(*) FILTER (WHERE p.actual_format IS NULL) AS "withoutFormat",
        count(*) FILTER (WHERE NOT ${TEXTBOOK_BANK_ROW_SQL}) AS "notForTextbook",
        count(*) AS loaded
      FROM problem p LEFT JOIN problem_metadata m ON m.problem_id = p.id
      WHERE p.solution_source = 'original' AND p.user_id IS NULL
        AND (p.external_id LIKE 'engine-%' AND p.external_id ~ 's2027' OR p.external_id LIKE 'reasoning:%')`);
    return {
      ...summarize(cells),
      baseline: before.total,
      shrunkCells: before.detail.filter(
        (c) =>
          (now.get(`${c.grade}|${c.section}|${c.difficulty}|${c.format}`) ??
            0) < c.rows,
      ).length,
      loaded: Object.fromEntries(
        Object.entries(health!).map(([k, v]) => [k, count(v)]),
      ),
    };
  });
  writeFileSync(
    path.join(out, "postcheck.json"),
    `${JSON.stringify(report, null, 1)}\n`,
  );
  console.log(JSON.stringify(report, null, 1));
}

async function main() {
  const command = process.argv[2];
  if (command === "baseline") return baseline();
  const out = need("out");
  if (command === "prepare") {
    const { prepare } = await import("./prepare");
    const work = need("work");
    await prepare({
      existing: path.join(work, "existing.ndjson"),
      units: path.join(work, "units.json"),
      figureCache: path.join(work, "figcache"),
      out,
      limit: arg("limit") ? Number(arg("limit")) : undefined,
    });
    return;
  }
  if (command === "verify") return verify(out);
  if (command === "dry-run") return dryRun(out);
  if (command === "apply") return apply(out);
  if (command === "withdraw") return withdraw(out);
  if (command === "postcheck") return postcheck(out);
  throw new Error(
    "baseline | prepare | verify | dry-run | apply | postcheck | withdraw",
  );
}
main().catch((error: unknown) => {
  // 접속 문자열이 오류 문구에 실려 나가지 않게 한다.
  console.error(
    String((error as Error)?.message ?? error).replace(
      /postgres(?:ql)?:\/\/\S+/g,
      "<db>",
    ),
  );
  process.exitCode = 1;
});
