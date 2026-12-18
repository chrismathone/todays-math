/**
 * 갈래 먼저 가르기 — 스캔 그림 문항 전부를 «엔진 갈래 · 지금 그릴 수 있나»로 가르는 **가벼운** 단계(지시서 §5).
 * 그리기 전에 원본만 한 번 보고 한 줄씩 적는다. «지금»인 것만 묶음 50 으로 나눠 그리는 쪽에 넘긴다.
 *
 *   npx tsx scripts/qa/scan-redraw/triage.ts sheets  <조사본 jsonl> <갈래 폴더> [--per 20] [--from 0] [--count 5]
 *       → <갈래 폴더>/population.json(모집단: 문항 코드 · 층 · 그림 수 · 보기 그림)
 *         <갈래 폴더>/sheets/s0000.png …(원본 그림을 문항마다 한 칸 · 칸 위에 코드)  · sheets.json(쪽 → 코드)
 *   npx tsx --env-file=<.env> scripts/qa/scan-redraw/triage.ts population-db <갈래 폴더> [--locked <잠금 목록>]
 *       → 모집단을 운영 DB 에서 바로 짓는다(READ ONLY). 🔴 **리드의 잠금 목록**(`lockList.ts` — 스캔 그림 때문에 잠근 3,560)
 *         으로 좁힌다 — 래스터가 붙은 행은 출처 무관 3,878 이지만, 나머지는 다른 까닭으로 잠겨 다시 그려도 열지 않는다
 *         그다음 `sheets - <갈래 폴더>`(조사본 자리에 `-`)로 쪽을 만든다
 *   npx tsx scripts/qa/scan-redraw/triage.ts summary <갈래 폴더> [--batch 50]
 *       → triage.jsonl 을 모집단과 맞대 표를 낸다 · 빠진 코드 · 모르는 갈래 · 겹친 코드를 센다
 *         «지금» 문항을 갈래끼리 이어 50 씩 `batches/b0001.codes.txt` … 로 나눈다(묶음 만들기 `make-batch.ts` 의 입력)
 *
 * triage.jsonl 한 줄(문항마다 · 같은 코드는 마지막 줄이 이긴다):
 *   {"code":"J20402-A89-001","kind":"좌표 그래프","now":"지금","by":"codex","at":"…"}
 *   {"code":"J10701-A67-001","kind":"입체","now":"넓힌 뒤","gap":"B 입체 — 임의 밑면 각기둥","by":"codex","at":"…"}
 * 한 문항에 갈래가 둘 이상이면 «가장 어려운» 갈래 하나(그 문항을 막는 쪽)를 적는다.
 *
 * 읽기만 한다(DB · 공용 버킷 · `public/` 에 안 쓴다). 조사본은 저장소 밖(운영 데이터 — 밖으로 보내지 않는다).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { hasRasterFigure } from "../../../src/lib/problem/rasterFigure";

import { readJsonl } from "./batchFormat";
import { lockListPath, readLockList } from "./lockList";

/** 엔진 갈래 — 요청문 꼴 하나에 한 갈래. 시범 보고서 §2.2 의 갈래와 같은 이름. */
export const KINDS = {
  "삼각형 · 다각형 · 각": "version 2 — 점 · 선분 · 각 · 치수 · 표지",
  "원 · 부채꼴": "version 2 — circles · arcs · sectors",
  "좌표 그래프": "graph-1 — 축 · 직선 · 곡선 · 점 · 라벨(dx · dy 손으로)",
  수직선: "numberLine",
  표: "elem-1 table",
  "입체 · 전개도": "cuboid · solidRow · hollowSolid · net",
  "통계 그래프": "histogram · freqPolygon · scatterPlot · boxPlot",
  "글 상자": "그림이 아니라 <보기> · 자료 상자 — 본문 글로 옮긴다",
  기타: "위 어디에도 안 맞는다 — note 에 적는다",
} as const;
export type Kind = keyof typeof KINDS;

/**
 * 지금 그릴 수 있나:
 *  · 지금 — 엔진 그대로 엄한 기준(검수 지시서 §2)을 지날 수 있다
 *  · 넓힌 뒤 — 엔진 한 칸이 모자라다(gap 에 무엇이 · 시범 보고서 §4.1 의 줄 A ~ F 또는 새 줄)
 *  · 글로 옮김 — 글 상자
 *  · 못 그림 — 엔진에 갈래가 없다(사진 · 삽화 · 손 그림)
 */
export const NOW = ["지금", "넓힌 뒤", "글로 옮김", "못 그림"] as const;
export type Now = (typeof NOW)[number];

/**
 * 시범(2단계 엄한 판정)에서 «지금»이 될 수 없다고 잰 것 — 갈래를 가를 때 이 줄에 걸리면 «넓힌 뒤».
 * 그리는 쪽이 요청문으로 비킬 수 있는 흠(graph-1 의 원점 O 자리 · 라벨 dx/dy)은 여기 없다.
 */
export const KNOWN_GAPS = {
  "A 수직선":
    "부등식 해 꼴(막대 + 띠) · 폭 480 고정 · 등분 호 · 양쪽 화살표 · 곧은 화살표",
  "B 입체":
    "임의 밑면 각기둥 · 직사각형 밑면 각뿔 · 각뿔대 · 그릇 · 구에 내접 · 입체 치수의 문자/식",
  "C 치수 배치":
    "짧은 치수 글자 축소 · 포개진 치수 · 원 안 글자 · 좁은 평행선 사이",
  "D 표":
    "🔴 칸 글자 굵기 박힘(머리 700 · 몸 600 — 굵기 손잡이 없음) · 칸 분수 · 대각선 머리 칸 · 연산 화살표",
  "E 통계 그래프": "가로축 이름 + 두 자리 눈금 여덟 · 세로축 이름 세로쓰기",
  "F 그 밖":
    "호 끝 화살촉 · 호 길이 화살표 · 라벨 분수 · 함수 대응 그림 · ○ 같음 표지 · 한글 글 폭(잘림)",
} as const;

export interface PopulationItem {
  code: string;
  layer: string;
  source: string;
  figures: number;
  choiceFigure: boolean;
  urls: string[];
  mm: number[];
}

export interface TriageLine {
  code: string;
  kind: Kind;
  now: Now;
  gap?: string;
  note?: string;
  by: string;
  at: string;
}

/** 문항 코드의 머리로 층을 읽는다(J1 중1 · J2 중2 · J3 중3 · H 고등 · E 초등). */
export function layerOf(code: string): string {
  if (/^J1/.test(code)) return "중1";
  if (/^J2/.test(code)) return "중2";
  if (/^J3/.test(code)) return "중3";
  if (/^H/.test(code)) return "고등";
  if (/^E/.test(code)) return "초등";
  return "?";
}

export function populationOf(
  rows: Array<{
    id?: string;
    problemCode: string;
    source: string;
    figureUrls: string[];
    figureSourceMm: number[];
    choiceFigureIndex: number[];
  }>,
  /** 리드의 잠금 목록 — 주면 그 안의 행만(id 가 없는 행은 뺀다) */
  locked?: ReadonlySet<string>,
): PopulationItem[] {
  return rows
    .filter((row) => hasRasterFigure(row.figureUrls))
    .filter((row) => !locked || (row.id !== undefined && locked.has(row.id)))
    .map((row) => ({
      code: row.problemCode,
      layer: layerOf(row.problemCode),
      source: row.source,
      figures: row.figureUrls.length,
      choiceFigure: row.choiceFigureIndex.some((n) => n > 0),
      urls: row.figureUrls,
      mm: row.figureSourceMm,
    }))
    .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
}

export interface TriageSummary {
  population: number;
  judged: number;
  missing: string[];
  unknownCodes: string[];
  badLines: string[];
  table: Record<string, Record<Now, number>>;
  now: string[];
}

/** 갈래 줄을 모집단과 맞댄다 — 같은 코드는 마지막 줄 · 모집단 밖 코드 · 모르는 갈래 · 모르는 «지금» 은 따로 센다. */
export function summarizeTriage(
  population: PopulationItem[],
  lines: TriageLine[],
): TriageSummary {
  const known = new Set(population.map((p) => p.code));
  const last = new Map<string, TriageLine>();
  const badLines: string[] = [];
  const unknownCodes: string[] = [];
  for (const line of lines) {
    if (!(line.kind in KINDS) || !NOW.includes(line.now)) {
      badLines.push(line.code);
      continue;
    }
    if (!known.has(line.code)) {
      unknownCodes.push(line.code);
      continue;
    }
    last.set(line.code, line);
  }
  const table: TriageSummary["table"] = {};
  for (const line of last.values()) {
    table[line.kind] ??= {
      지금: 0,
      "넓힌 뒤": 0,
      "글로 옮김": 0,
      "못 그림": 0,
    };
    table[line.kind]![line.now] += 1;
  }
  // «지금» 은 갈래끼리 잇고, 갈래 안에서는 코드 차례 — 한 묶음이 한 요청문 꼴에 몰려 그리는 쪽이 빨라진다
  const order = Object.keys(KINDS);
  const now = [...last.values()]
    .filter((line) => line.now === "지금")
    .sort(
      (a, b) =>
        order.indexOf(a.kind) - order.indexOf(b.kind) ||
        (a.code < b.code ? -1 : a.code > b.code ? 1 : 0),
    )
    .map((line) => line.code);
  return {
    population: population.length,
    judged: last.size,
    missing: population.filter((p) => !last.has(p.code)).map((p) => p.code),
    unknownCodes,
    badLines,
    table,
    now,
  };
}

export function splitBatches(codes: string[], size = 50): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < codes.length; i += size)
    out.push(codes.slice(i, i + size));
  return out;
}

async function populationFromDb(dir: string, locked: ReadonlySet<string>) {
  const { PrismaClient } = await import("@prisma/client");
  const { rasterFigureSql } =
    await import("../../../src/lib/problem/rasterFigure");
  const prisma = new PrismaClient();
  try {
    const rows = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
      return tx.$queryRawUnsafe<
        Array<{
          id: string;
          problemCode: string;
          source: string;
          figureUrls: string[];
          figureSourceMm: number[];
          choiceFigureIndex: number[];
        }>
      >(
        `SELECT id::text AS id, problem_code AS "problemCode", source::text AS source, figure_urls AS "figureUrls",
                figure_source_mm AS "figureSourceMm", choice_figure_index AS "choiceFigureIndex"
           FROM problem WHERE ${rasterFigureSql("figure_urls")} AND id = ANY($1::uuid[])`,
        [...locked],
      );
    });
    const population = populationOf(rows, locked);
    console.log(
      `잠금 목록 ${locked.size}건 가운데 래스터 그림이 남은 행 ${population.length}`,
    );
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      path.join(dir, "population.json"),
      JSON.stringify(population, null, 1),
    );
    const by = new Map<string, number>();
    for (const p of population) by.set(p.source, (by.get(p.source) ?? 0) + 1);
    console.log(
      `모집단(DB) ${population.length}문항 · 그림 ${population.reduce((s, p) => s + p.figures, 0)}장 · ${[...by].map(([k, v]) => `${k} ${v}`).join(" · ")}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

async function sheets(
  census: string,
  dir: string,
  per: number,
  from: number,
  count: number,
) {
  const sharp = (await import("sharp")).default;
  let population: PopulationItem[];
  if (census === "-")
    population = JSON.parse(
      readFileSync(path.join(dir, "population.json"), "utf8"),
    );
  else {
    population = populationOf(
      readJsonl<Parameters<typeof populationOf>[0][number]>(census),
    );
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      path.join(dir, "population.json"),
      JSON.stringify(population, null, 1),
    );
  }
  mkdirSync(path.join(dir, "sheets"), { recursive: true });
  console.log(
    `모집단 ${population.length}문항 · 그림 ${population.reduce((s, p) => s + p.figures, 0)}장`,
  );
  const index: Record<string, string[]> = {};
  const pages = Math.ceil(population.length / per);
  for (let page = from; page < Math.min(pages, from + count); page += 1) {
    const items = population.slice(page * per, (page + 1) * per);
    const cell = { w: 560, h: 260, head: 24 };
    const cols = 4;
    const comps: Array<{ input: Buffer; left: number; top: number }> = [];
    for (let k = 0; k < items.length; k += 1) {
      const item = items[k]!;
      const cx = (k % cols) * cell.w;
      const cy = Math.floor(k / cols) * cell.h;
      let x = cx + 6;
      for (let n = 0; n < item.urls.length && x < cx + cell.w - 20; n += 1) {
        const width = Math.max(40, Math.round((item.mm[n] ?? 30) * 5));
        try {
          let buf = await sharp(path.join("public", item.urls[n]!))
            .flatten({ background: "#ffffff" })
            .resize({ width, height: cell.h - cell.head - 12, fit: "inside" })
            .png()
            .toBuffer();
          const meta = await sharp(buf).metadata();
          if (x + meta.width! > cx + cell.w - 6)
            buf = await sharp(buf)
              .resize({ width: Math.max(10, cx + cell.w - 6 - x) })
              .png()
              .toBuffer();
          comps.push({ input: buf, left: x, top: cy + cell.head });
          x += (await sharp(buf).metadata()).width! + 8;
        } catch {
          // 원본이 저장소에 없으면 칸을 비운다(제목에 표시)
        }
      }
      const title = `${item.code} · ${item.layer} · 그림 ${item.figures}${item.choiceFigure ? " · 보기" : ""}`;
      comps.push({
        input: Buffer.from(
          `<svg width="${cell.w}" height="${cell.head}" xmlns="http://www.w3.org/2000/svg"><rect width="${cell.w}" height="${cell.head}" fill="#eef3f8"/><text x="6" y="17" font-size="14" font-family="sans-serif" fill="#123">${title}</text></svg>`,
        ),
        left: cx,
        top: cy,
      });
    }
    const name = `s${String(page).padStart(4, "0")}.png`;
    await sharp({
      create: {
        width: cols * cell.w,
        height: Math.ceil(items.length / cols) * cell.h,
        channels: 3,
        background: "#ffffff",
      },
    })
      .composite(comps)
      .png()
      .toFile(path.join(dir, "sheets", name));
    index[name] = items.map((i) => i.code);
  }
  const indexFile = path.join(dir, "sheets.json");
  let previous: Record<string, string[]> = {};
  try {
    previous = JSON.parse(readFileSync(indexFile, "utf8"));
  } catch {
    previous = {};
  }
  writeFileSync(indexFile, JSON.stringify({ ...previous, ...index }, null, 1));
  console.log(
    `쪽 ${Object.keys(index).length}장(전체 ${pages}) → ${path.join(dir, "sheets")}`,
  );
}

function summary(dir: string, size: number) {
  const population = JSON.parse(
    readFileSync(path.join(dir, "population.json"), "utf8"),
  ) as PopulationItem[];
  const result = summarizeTriage(
    population,
    readJsonl<TriageLine>(path.join(dir, "triage.jsonl")),
  );
  console.log(
    `모집단 ${result.population} · 가른 것 ${result.judged} · 안 가른 것 ${result.missing.length}`,
  );
  if (result.unknownCodes.length)
    console.log(
      `🔴 모집단 밖 코드 ${result.unknownCodes.length}: ${result.unknownCodes.slice(0, 10).join(" ")}`,
    );
  if (result.badLines.length)
    console.log(
      `🔴 갈래 · 지금 값이 틀린 줄 ${result.badLines.length}: ${result.badLines.slice(0, 10).join(" ")}`,
    );
  console.log(`| 갈래 | ${NOW.join(" | ")} |`);
  for (const [kind, row] of Object.entries(result.table))
    console.log(`| ${kind} | ${NOW.map((n) => row[n]).join(" | ")} |`);
  const batches = splitBatches(result.now, size);
  mkdirSync(path.join(dir, "batches"), { recursive: true });
  batches.forEach((codes, i) =>
    writeFileSync(
      path.join(dir, "batches", `b${String(i + 1).padStart(4, "0")}.codes.txt`),
      codes.join("\n") + "\n",
    ),
  );
  console.log(
    `«지금» ${result.now.length}문항 → 묶음 ${batches.length}개(${size}씩) → ${path.join(dir, "batches")}`,
  );
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const flag = (name: string, fallback: number) => {
    const at = rest.indexOf(name);
    return at >= 0 ? Number(rest[at + 1]) : fallback;
  };
  const positional = rest.filter(
    (a, i) => !a.startsWith("--") && !(i > 0 && rest[i - 1]!.startsWith("--")),
  );
  if (command === "sheets")
    await sheets(
      positional[0]!,
      positional[1]!,
      flag("--per", 20),
      flag("--from", 0),
      flag("--count", Infinity),
    );
  else if (command === "summary") summary(positional[0]!, flag("--batch", 50));
  else if (command === "population-db")
    await populationFromDb(positional[0]!, readLockList(lockListPath(rest)));
  else
    throw new Error(
      "사용: triage.ts sheets <조사본 jsonl> <갈래 폴더> | summary <갈래 폴더>",
    );
}

if (process.argv[1] && /scan-redraw[\\/]triage\.ts$/.test(process.argv[1]))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
