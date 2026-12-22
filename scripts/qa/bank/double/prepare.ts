/** 현재 재고 → 배분 → 문항 고르기 · 검사 · 그림 → 묶음 파일. DB 는 부르지 않는다. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import type { ProblemMetadata } from "../../../../src/contracts/problemMetadata.contract";
import {
  ACTUAL_FORMAT_VERSION,
  actualFormatDigest,
} from "../../../../src/lib/problem/actualFormat";
import { classifyFormat } from "../../../../src/lib/problem/provenance";
import { problemMetadata } from "../../../import/load-engine-problems";
import { allocate, THIN, type Cell } from "./allocate";
import {
  addReplayedKeys,
  existingKeys,
  freshStems,
  isStock,
  itemOf,
  SEED_BASE,
  stockedFamilies,
  type Existing,
  type Format,
  type Item,
  type Stem,
  type Unit,
} from "./candidates";
import { checkedEquationCount } from "./equations";
import { openFigureBatch, type Drawn } from "./figures";
import { lostTilde, payloadSha256, printedErrors, sha, stableId } from "./keys";
import {
  freshReasoningCases,
  prepareReasoning,
  type ReasoningCase,
} from "./reasoning";

export const BATCH_ROWS = 500;
/** 유형 하나에서 미리 뽑아 두는 새 발문 수 — 셀이 요구하는 만큼 고를 여유다. */
const STEMS_PER_FAMILY = 90;

export type BatchRow = {
  id: string;
  externalId: string;
  unitId: string;
  familyKey: string;
  difficulty: string;
  problemType: string;
  questionType: Format;
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
  actualFormat: string;
  actualFormatDigest: string;
  metadata: ProblemMetadata;
  payloadSha256: string;
};
type Picked = {
  cell: string;
  rank: number;
  familyKey: string;
  skeleton: string;
  row?: BatchRow;
  reasoning?: ReasoningCase;
};

const cellKey = (unitId: string, difficulty: string, format: string) =>
  `${unitId}|${difficulty}|${format}`;
const tally = <T>(items: Iterable<T>, keyOf: (item: T) => string) => {
  const out: Record<string, number> = {};
  for (const item of items) {
    const key = keyOf(item);
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
};
/** 뼈대(조건 · 물음 갈래)가 다른 발문이 앞에 오게 번갈아 세운다. */
function bySkeleton<T extends { skeleton: string }>(items: readonly T[]): T[] {
  const lanes = new Map<string, T[]>();
  for (const item of items)
    lanes.set(item.skeleton, [...(lanes.get(item.skeleton) ?? []), item]);
  const out: T[] = [];
  for (let i = 0; out.length < items.length; i += 1)
    for (const lane of lanes.values()) if (lane[i]) out.push(lane[i]!);
  return out;
}

export function toRow(item: Item, svg: string | null): BatchRow {
  const { row, unitId, evidence } = item;
  const metadata = problemMetadata(
    row,
    { grade: row.grade, chapter: row.chapter!, section: row.section },
    svg === null ? null : { svg, dropped: [] },
    evidence,
  );
  metadata.details.verification = [
    ...(metadata.details.verification ?? []),
    "independent-print-checks",
    ...(checkedEquationCount(row.solution)
      ? ["solution-equations-recomputed"]
      : []),
  ];
  const fields = {
    content: row.content,
    answer: row.answer,
    questionType: row.questionType,
    problemType: row.problemType,
    familyKey: row.familyKey,
  };
  return {
    id: stableId(row.externalId),
    externalId: row.externalId,
    unitId,
    ...fields,
    questionType: row.questionType as Format,
    difficulty: row.difficulty,
    solution: row.solution,
    figureSvg: svg,
    actualFormat: classifyFormat(fields),
    actualFormatDigest: actualFormatDigest(fields),
    metadata,
    payloadSha256: payloadSha256({ ...row, figureSvg: svg }),
  };
}

export function readExisting(file: string): Existing[] {
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Existing);
}

export async function prepare(options: {
  existing: string;
  units: string;
  out: string;
  /** 전체 대신 이만큼만(파일럿). 셀 배분은 그대로 하고 묶음 차례의 앞에서 자른다. */
  limit?: number;
  total?: number;
  figureCache?: string;
  log?: (line: string) => void;
}) {
  const log = options.log ?? console.log;
  const started = Date.now();
  const clock = () => `${((Date.now() - started) / 1000).toFixed(0)}s`;
  const rows = readExisting(options.existing);
  const units = JSON.parse(readFileSync(options.units, "utf8")) as Unit[];
  const unitOf = new Map(units.map((u) => [u.id, u]));
  const stock = rows.filter(isStock);
  const target = options.total ?? stock.length;

  // ── 후보 ──
  const known = existingKeys(rows);
  const byFamily = new Map<string, Existing[]>();
  for (const r of rows)
    if (r.f) byFamily.set(r.f, [...(byFamily.get(r.f) ?? []), r]);
  const { families, skipped } = stockedFamilies(
    units,
    new Set(stock.map((r) => r.f!)),
  );
  const taken = new Set<string>();
  const pools = new Map<string, Stem[]>(); // `${unit}|${difficulty}|${family}`
  const capacityReport: Record<string, unknown>[] = [];
  for (const family of families) {
    addReplayedKeys(
      family,
      (byFamily.get(family.key) ?? []).flatMap((r) => r.x ?? []),
      known,
    );
    const got = freshStems(family, known, taken, STEMS_PER_FAMILY);
    capacityReport.push({
      family: family.key,
      fresh: got.stems.length,
      exhausted: got.exhausted,
      branches: new Set(got.stems.map((s) => s.skeleton)).size,
    });
    for (const s of got.stems) {
      const key = `${family.unit.id}|${s.difficulty}|${family.key}`;
      pools.set(key, [...(pools.get(key) ?? []), s]);
    }
  }
  for (const [key, stems] of pools) pools.set(key, bySkeleton(stems));
  log(
    `${clock()} 발문 후보 ${[...pools.values()].reduce((n, p) => n + p.length, 0)}`,
  );

  const reasoningCases = await freshReasoningCases(rows);
  const reasoningPools = new Map<string, ReasoningCase[]>();
  const unitByLesson = new Map(
    units.map((u) => [`${u.grade}|${u.section}`, u.id]),
  );
  const reasoningUnit = new Map<string, string>();
  for (const r of rows)
    if (r.f?.startsWith("reasoning:")) reasoningUnit.set(r.f, r.u);
  for (const c of reasoningCases) {
    const unitId =
      reasoningUnit.get(`reasoning:${c.family.id}`) ??
      unitByLesson.get(`${c.family.course}|${c.family.unitSections[0]}`)!;
    const key = `${unitId}|${c.difficulty}|reasoning:${c.family.id}`;
    reasoningPools.set(key, [...(reasoningPools.get(key) ?? []), c]);
  }
  for (const [key, cases] of reasoningPools)
    reasoningPools.set(key, bySkeleton(cases));
  log(`${clock()} 서술형 사례 후보 ${reasoningCases.length}`);

  // ── 셀 ──
  const familyFormat = tally(stock, (r) => `${r.f}|${r.d}|${r.q}`);
  const current = tally(stock, (r) => cellKey(r.u, r.d, r.q!));
  const groups = new Map<string, Map<string, Stem[]>>();
  for (const [key, stems] of pools) {
    const [unitId, difficulty, ...rest] = key.split("|");
    const group = `${unitId}|${difficulty}`;
    if (!groups.has(group)) groups.set(group, new Map());
    groups.get(group)!.set(rest.join("|"), stems);
  }
  const writtenGroups = new Map<string, Map<string, ReasoningCase[]>>();
  for (const [key, cases] of reasoningPools) {
    const [unitId, difficulty, ...rest] = key.split("|");
    const group = `${unitId}|${difficulty}`;
    if (!writtenGroups.has(group)) writtenGroups.set(group, new Map());
    writtenGroups.get(group)!.set(rest.join("|"), cases);
  }
  const capacity = new Map<string, number>();
  for (const key of new Set([
    ...Object.keys(current),
    ...[...groups.keys()].flatMap((g) => [`${g}|단답형`, `${g}|객관식`]),
    ...[...writtenGroups.keys()].map((g) => `${g}|서술형`),
  ])) {
    const [unitId, difficulty, format] = key.split("|");
    const source: Map<string, readonly unknown[]> =
      (format === "서술형" ? writtenGroups : groups).get(
        `${unitId}|${difficulty}`,
      ) ?? new Map();
    capacity.set(
      key,
      [...source.values()].reduce((n, list) => n + list.length, 0),
    );
  }

  const md5 = (text: string) => createHash("md5").update(text).digest("hex");
  const textKey = (content: string, answer: string, svg: string | null) =>
    sha(`${content}||${answer}||${md5(svg ?? "")}`);
  const existingTexts = new Set(
    rows.map((r) => sha(`${r.c}||${r.answer}||${r.fig}`)),
  );

  // ── 고르기: 모자란 셀이 나오면 그 셀의 여유를 낮춰 다시 배분한다 ──
  const figures = openFigureBatch(options.figureCache);
  const drawn = new Map<Stem, Drawn>();
  const items = new Map<string, Item | null>();
  const rejects: Record<string, number> = {};
  const rejectSamples: Record<string, string[]> = {};
  const reject = (reason: string, sample: string) => {
    rejects[reason] = (rejects[reason] ?? 0) + 1;
    const samples = (rejectSamples[reason] ??= []);
    if (samples.length < 5) samples.push(sample);
  };
  const usable = (stem: Stem, format: Format) => {
    const key = `${stem.family.key}|${stem.variant}|${format}`;
    let item = items.get(key);
    if (item === undefined) {
      item = itemOf(stem, format);
      if (item) {
        const errors = printedErrors({
          ...item.row,
          hasFigure: item.row.figureSpec !== null,
          choiceValue: item.choiceValue,
        });
        for (const e of errors) reject(e, item.row.externalId);
        if (errors.length) item = null;
      }
      items.set(key, item);
    }
    return item;
  };
  const written = new Map<ReasoningCase, BatchRow | null>();
  const lostOf = new Map<string, number>();
  /** 아직 안 만든 서술형을 만든다. 돌려주는 값은 못 쓰게 된 사례 수. */
  const writeOut = async (list: readonly Picked[]) => {
    const waiting = list.filter(
      (p) => p.reasoning && !written.has(p.reasoning),
    );
    const cellOf = new Map(waiting.map((p) => [p.reasoning!, p.cell]));
    let lost = 0;
    await prepareReasoning([...cellOf.keys()], (c, item) => {
      written.set(c, null);
      if (!item) {
        lost += 1;
        return reject("reasoning-not-reproduced", c.family.id);
      }
      const errors = printedErrors({
        ...item,
        hasFigure: item.figureSvg !== null,
        choiceValue: null,
      });
      const unitId = cellOf.get(c)!.split("|")[0]!;
      const unit = unitOf.get(unitId)!;
      if (
        unit.grade !== item.unit.grade ||
        unit.chapter !== item.unit.chapter ||
        unit.section !== item.unit.section
      )
        errors.push("unit");
      if (existingTexts.has(textKey(item.content, item.answer, item.figureSvg)))
        errors.push("duplicate");
      if (lostTilde(item.figureSvg)) errors.push("lost-tilde");
      for (const e of errors) reject(`서술형 ${e}`, item.familyKey);
      if (errors.length) {
        lost += 1;
        lostOf.set(item.familyKey, (lostOf.get(item.familyKey) ?? 0) + 1);
        return;
      }
      written.set(c, {
        id: stableId(item.externalId),
        externalId: item.externalId,
        unitId,
        familyKey: item.familyKey,
        difficulty: item.difficulty,
        problemType: item.problemType,
        questionType: "서술형",
        content: item.content,
        answer: item.answer,
        solution: item.solution,
        figureSvg: item.figureSvg,
        actualFormat: item.actualFormat,
        actualFormatDigest: item.actualFormatDigest,
        metadata: item.metadata,
        payloadSha256: payloadSha256(item),
      });
    });
    if (waiting.length)
      log(`${clock()} 서술형 ${waiting.length} 준비 · 못 쓴 것 ${lost}`);
    return lost;
  };
  let add = new Map<string, number>();
  let picked: (Picked & { stem?: Stem; item?: Item })[] = [];
  for (let round = 1; round <= 60; round += 1) {
    const cells: Cell[] = [...capacity].map(([key, cap]) => ({
      key,
      grade: unitOf.get(key.split("|")[0]!)!.grade,
      current: current[key] ?? 0,
      capacity: cap,
    }));
    add = allocate(cells, target);
    picked = [];
    let short = 0;
    const cut = (key: string, got: number) => {
      const want = add.get(key) ?? 0;
      if (got < want) {
        capacity.set(key, got);
        short += want - got;
      }
    };
    for (const [group, byKey] of groups) {
      const used = new Set<Stem>();
      // 객관식을 먼저 — 정답 모양 때문에 못 만드는 발문이 있어 더 귀하다.
      for (const format of ["객관식", "단답형"] as const) {
        const cell = `${group}|${format}`;
        const difficulty = group.split("|")[1];
        const lanes = [...byKey].map(([key, stems]) => ({
          key,
          stems,
          at: 0,
          count: familyFormat[`${key}|${difficulty}|${format}`] ?? 0,
        }));
        let got = 0;
        while (got < (add.get(cell) ?? 0) && lanes.length) {
          lanes.sort((a, b) => a.count - b.count || (a.key < b.key ? -1 : 1));
          const lane = lanes[0]!;
          let stem: Stem | undefined;
          let item: Item | null = null;
          while (!item && lane.at < lane.stems.length) {
            stem = lane.stems[lane.at++]!;
            const drawing = drawn.get(stem);
            if (used.has(stem) || (drawing && "error" in drawing)) continue;
            item = usable(stem, format);
          }
          if (!item || !stem) {
            lanes.shift();
            continue;
          }
          used.add(stem);
          lane.count += 1;
          picked.push({
            cell,
            rank: got++,
            familyKey: lane.key,
            skeleton: stem.skeleton,
            stem,
            item,
          });
        }
        cut(cell, got);
      }
    }
    for (const [group, byKey] of writtenGroups) {
      const cell = `${group}|서술형`;
      const difficulty = group.split("|")[1];
      const lanes = [...byKey].map(([key, cases]) => ({
        key,
        cases,
        at: 0,
        count: familyFormat[`${key}|${difficulty}|서술형`] ?? 0,
      }));
      let got = 0;
      while (got < (add.get(cell) ?? 0) && lanes.length) {
        lanes.sort((a, b) => a.count - b.count || (a.key < b.key ? -1 : 1));
        const lane = lanes[0]!;
        const c = lane.cases[lane.at++];
        if (!c) {
          lanes.shift();
          continue;
        }
        if (written.get(c) === null) continue;
        // 사례 셋이 내리 못 쓰게 됐으면 문안 자체의 흠이다. 유형째 건너뛴다.
        if (
          (lostOf.get(lane.key) ?? 0) >= 3 &&
          !lane.cases.some((x) => written.get(x))
        ) {
          lanes.shift();
          continue;
        }
        lane.count += 1;
        picked.push({
          cell,
          rank: got++,
          familyKey: lane.key,
          skeleton: c.skeleton,
          reasoning: c,
        });
      }
      cut(cell, got);
    }
    // 그림은 고른 것만 그린다. 못 그린 것은 다음 바퀴에 다른 발문으로 바뀐다.
    let failed = 0;
    const waiting = picked.filter(
      (p) => p.item?.row.figureSpec && !drawn.has(p.stem!),
    );
    log(
      `${clock()} 배분 ${round}회 — 고른 ${picked.length} · 모자람 ${short} · 그릴 그림 ${waiting.length}`,
    );
    for (let i = 0; i < waiting.length; i += 64)
      await Promise.all(
        waiting.slice(i, i + 64).map(async (p) => {
          const drawing = await figures.draw(p.item!.row.figureSpec!);
          const result =
            "svg" in drawing && lostTilde(drawing.svg)
              ? { error: "lost-tilde" }
              : drawing;
          drawn.set(p.stem!, result);
          if ("error" in result) {
            failed += 1;
            reject(
              `figure: ${result.error.replace(/'[^']*'/g, "'…'").slice(0, 80)}`,
              p.item!.row.externalId,
            );
          }
        }),
      );
    log(
      `${clock()} 배분 ${round}회 — 고른 ${picked.length} · 모자람 ${short} · 그림 실패 ${failed} · RSS ${Math.round(process.memoryUsage().rss / 1e6)}MB`,
    );
    // 그린 뒤에야 보이는 중복 — 스펙은 달라도 본문 · 정답 · 그림의 글자가 같은 것.
    const printed = new Set<string>();
    for (const p of picked) {
      const d = p.stem && drawn.get(p.stem);
      if (!d || "error" in d) continue;
      const { content, answer, externalId } = p.item!.row;
      const text = textKey(content, answer, d.svg);
      if (existingTexts.has(text) || printed.has(text)) {
        drawn.set(p.stem!, { error: "duplicate" });
        reject("figure-duplicate", externalId);
        failed += 1;
      }
      printed.add(text);
    }
    // 서술형은 공식 경로가 실제로 내준 것만 남긴다. 못 낸 사례는 빼고 다시 고른다.
    if (!short && !failed && !options.limit) failed += await writeOut(picked);
    if (!short && !failed) break;
  }
  figures.close();
  picked = picked.filter((p) => {
    const d = p.stem && drawn.get(p.stem);
    return !(d && "error" in d);
  });

  // ── 묶음 차례: 10개 미만 셀을 먼저 채우고, 그 뒤는 모든 셀이 고르게 자란다 ──
  const order = (p: Picked) => {
    const thin = (current[p.cell] ?? 0) + p.rank < THIN ? 0 : 1;
    return [
      thin,
      p.rank / (add.get(p.cell) || 1),
      sha(`${p.cell}|${p.rank}`),
    ] as const;
  };
  const sorted = picked
    .map((p) => ({ p, o: order(p) }))
    .sort(
      (a, b) =>
        a.o[0] - b.o[0] || a.o[1] - b.o[1] || (a.o[2] < b.o[2] ? -1 : 1),
    )
    .map(({ p }) => p);
  let chosen = sorted;
  if (options.limit && options.limit < sorted.length) {
    // 파일럿은 전체를 고른 간격으로 훑는다 — 앞에서 자르면 얇은 셀(거의 서술형)만 남는다.
    const gap = sorted.length / options.limit;
    chosen = Array.from(
      { length: options.limit },
      (_, i) => sorted[Math.floor(i * gap)]!,
    );
  }

  await writeOut(chosen);
  for (const p of chosen)
    if (p.reasoning) p.row = written.get(p.reasoning) ?? undefined;
  for (const p of chosen)
    if (p.item && p.stem) {
      const d = drawn.get(p.stem);
      p.row = toRow(p.item, d && "svg" in d ? d.svg : null);
    }
  const ready = chosen.filter((p) => p.row) as (Picked & { row: BatchRow })[];

  // ── 마지막 전수 검사 — 고리 안에서 이미 걸렀으므로 여기서 걸리는 것은 0 이어야 한다 ──
  const ids = new Set(rows.map((r) => r.id));
  const externals = new Set(rows.map((r) => r.x));
  const texts = new Set(existingTexts);
  const final = ready.filter(({ row }) => {
    const text = textKey(row.content, row.answer, row.figureSvg);
    if (ids.has(row.id) || externals.has(row.externalId) || texts.has(text)) {
      reject("final-duplicate", row.externalId);
      return false;
    }
    ids.add(row.id);
    externals.add(row.externalId);
    texts.add(text);
    return true;
  });

  // ── 파일 ──
  const dir = path.join(options.out, "batches");
  mkdirSync(dir, { recursive: true });
  const batches = [];
  for (let at = 0; at < final.length; at += BATCH_ROWS) {
    const name = `batch-${String(at / BATCH_ROWS + 1).padStart(4, "0")}.ndjson.gz`;
    const lines = final
      .slice(at, at + BATCH_ROWS)
      .map((p) => JSON.stringify(p.row));
    const text = `${lines.join("\n")}\n`;
    writeFileSync(path.join(dir, name), gzipSync(text));
    batches.push({
      name,
      rows: lines.length,
      sha256: sha(text),
      bytes: Buffer.byteLength(text),
    });
  }
  const added = tally(final, (p) => p.cell);
  const summary = (keyOf: (cell: string) => string) => {
    const out: Record<
      string,
      { current: number; added: number; after: number }
    > = {};
    for (const cell of new Set([
      ...Object.keys(current),
      ...Object.keys(added),
    ])) {
      const row = (out[keyOf(cell)] ??= { current: 0, added: 0, after: 0 });
      row.current += current[cell] ?? 0;
      row.added += added[cell] ?? 0;
      row.after = row.current + row.added;
    }
    return out;
  };
  const gradeOf = (cell: string) => unitOf.get(cell.split("|")[0]!)!.grade;
  const cells = [
    ...new Set([...Object.keys(current), ...Object.keys(added)]),
  ].map((key) => {
    const [unitId, difficulty, format] = key.split("|");
    const u = unitOf.get(unitId!)!;
    const now = current[key] ?? 0;
    return {
      grade: u.grade,
      chapter: u.chapter,
      section: u.section,
      difficulty,
      format,
      current: now,
      added: added[key] ?? 0,
      after: now + (added[key] ?? 0),
    };
  });
  const perFamily = tally(final, (p) => p.familyKey);
  const familySizes = Object.values(perFamily).sort((a, b) => a - b);
  const distinctBranches = new Set(
    final.map((p) => `${p.familyKey}||${p.skeleton}`),
  ).size;
  const allocation = {
    baseline: stock.length,
    goal: stock.length + target,
    requested: options.limit ?? target,
    prepared: final.length,
    shortBy: (options.limit ?? target) - final.length,
    byGrade: summary(gradeOf),
    byFormat: summary((c) => c.split("|")[2]!),
    byDifficulty: summary((c) => c.split("|")[1]!),
    byGradeFormat: summary((c) => `${gradeOf(c)} ${c.split("|")[2]}`),
    byGradeDifficulty: summary((c) => `${gradeOf(c)} ${c.split("|")[1]}`),
    thinCells: {
      threshold: THIN,
      total: cells.length,
      before: cells.filter((c) => c.current < THIN).length,
      after: cells.filter((c) => c.after < THIN).length,
      remaining: cells.filter((c) => c.after < THIN),
    },
    diversity: {
      families: Object.keys(perFamily).length,
      rowsPerFamily: {
        median: familySizes[familySizes.length >> 1],
        p90: familySizes[Math.floor(familySizes.length * 0.9)],
        max: familySizes.at(-1),
      },
      promptBranches: distinctBranches,
      byEngine: tally(final, (p) => p.familyKey.split(":")[0]!),
      withFigure: final.filter((p) => p.row.figureSvg).length,
      solutionEquationsRecomputed: final.filter((p) =>
        checkedEquationCount(p.row.solution),
      ).length,
    },
    rejected: rejects,
    rejectSamples,
    skippedFamilies: tally(skipped, (s) => s.reason),
    exhaustedFamilies: capacityReport.filter((c) => c.exhausted),
    capacity: {
      stemsPerFamilyProbe: STEMS_PER_FAMILY,
      stems: capacityReport.reduce((n, c) => n + (c.fresh as number), 0),
      writtenCases: reasoningCases.length,
    },
    cells,
  };
  const manifest = {
    version: 1,
    kind: "bank-double",
    seedBase: SEED_BASE,
    actualFormatVersion: ACTUAL_FORMAT_VERSION,
    baseline: stock.length,
    rows: final.length,
    batches,
    seconds: Math.round((Date.now() - started) / 1000),
    peakRssMb: Math.round(process.resourceUsage().maxRSS / 1024),
  };
  writeFileSync(
    path.join(options.out, "allocation.json"),
    `${JSON.stringify(allocation, null, 1)}\n`,
  );
  writeFileSync(
    path.join(options.out, "manifest.json"),
    `${JSON.stringify(manifest, null, 1)}\n`,
  );
  log(
    `${clock()} 끝 — ${final.length}행 · 묶음 ${batches.length} · 최대 메모리 ${manifest.peakRssMb}MB`,
  );
  return { allocation, manifest };
}
