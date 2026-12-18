// @vitest-environment node
/**
 * 스캔(래스터) 그림이 남은 문항은 출제에 열 수 없다 — DB CHECK `problem_raster_figure_locked`
 * (원장님 2026-12-17 «DB 규칙으로 막기» · 마이그레이션 `20261217180000_problem_raster_figure_locked`).
 *
 * 무는 것:
 *  ① 정규식은 한 벌이다 — 마이그레이션 · 탐침 · 적재기가 `rasterFigure.ts` 의 같은 글을 쓴다.
 *  ② JS 판정과 Postgres 판정이 같은 주소 표에서 같다(PGlite).
 *  ③ **운영과 같은 Prisma 경로**(updateMany · 대화형 거래)로 래스터 문항을 열면 거절 · SVG 문항은 통과.
 *  ④ 다시 그린 그림을 싣는 차례(그림 먼저 바꾸고 같은 거래에서 연다)는 통과 · 거꾸로(먼저 연다)는 거절되고 되돌려진다.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  RASTER_FIGURE_CONSTRAINT,
  RASTER_FIGURE_URL_PATTERN,
  hasRasterFigure,
  isRasterFigureUrl,
  rasterFigureSql,
} from "@/lib/problem/rasterFigure";

import { pglitePrisma } from "../helpers/pglitePrisma";

const MIGRATION_DIR = path.join(process.cwd(), "prisma", "migrations");
const MIGRATION = readdirSync(MIGRATION_DIR).find((dir) =>
  dir.endsWith("_problem_raster_figure_locked"),
);
const migrationSql = () =>
  readFileSync(path.join(MIGRATION_DIR, MIGRATION!, "migration.sql"), "utf8");

/** `-- statement` 줄로 가르고 주석 줄을 뺀다(적용 도구 `apply-*-migration.ts` 와 같은 규칙). */
const statementsOf = (sql: string) =>
  sql
    .split(/^-- statement$/m)
    .map((part) =>
      part
        .split("\n")
        .filter((line) => !line.trimStart().startsWith("--"))
        .join("\n")
        .trim(),
    )
    .filter(Boolean);

/** [주소, 래스터인가] — 판정의 표본. 실제 저장소에 있는 꼴들이다. */
const URLS: Array<[string, boolean]> = [
  ["/figures/tb/601e1de8c0a63952/tb-601e1de8c0a63952-0-1-1.png", true],
  ["/figures/2023-donmun-2-1/q10.jpg", true],
  ["/figures/rpm/1-1/p118.JPEG", true],
  ["/figures/x/q1.gif", true],
  ["/figures/x/q1.webp", true],
  ["/figures/x/q1.png?v=2", true],
  ["https://cdn.example/figures/a.png#frag", true],
  ["data:image/png;base64,iVBORw0KGgo=", true],
  ["data:image/jpeg;base64,/9j/4AAQ", true],
  ["/figures-svg/1318/q10.svg", false],
  ["/figures-svg/scan-redraw/J20107-B17-001/f0-0123456789ab.svg", false],
  // 작업실이 다시 그린 도형 — SVG 안에 에셋 PNG 가 base64 로 들어 있어도 SVG 다
  [
    "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg"><image href="data:image/png;base64,AA=="/></svg>',
      ),
    false,
  ],
  ["data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=", false],
  // SVG 데이터 주소의 끝이 «.png» 여도 SVG 다 — 앞보기 (?!data:) 가 없으면 경로 갈래가 래스터로 읽는다
  ["data:image/svg+xml;utf8,<svg><title>q1.png", false],
  // 끝 빈칸 · 줄바꿈도 래스터로 본다(\s*$) — 빈칸 하나로 문을 비켜 가지 못한다
  ["/figures/a/q1.png \t", true],
  ["/figures/x/q1.png.svg", false],
  ["/figures/pngs/q1.svg", false],
];

describe("① 정규식은 한 벌", () => {
  it("마이그레이션이 있다", () => {
    expect(MIGRATION).toBeDefined();
  });

  it("마이그레이션의 CHECK 가 rasterFigure.ts 의 정규식 · 이름 그대로다", () => {
    const sql = migrationSql();
    expect(sql).toContain(RASTER_FIGURE_CONSTRAINT);
    expect(sql).toContain(rasterFigureSql("figure_urls"));
    expect(sql).toContain(RASTER_FIGURE_URL_PATTERN);
  });

  it("머리 주석은 시점과 무관하다 — 적용 도구를 가리키고 «아직 · 적용 전 · 초안»을 적지 않는다(걸면 체크섬이 굳는다)", () => {
    const head = migrationSql()
      .split("\n")
      .filter((line) => line.startsWith("--"))
      .join("\n");
    expect(head).toContain(
      "scripts/qa/apply-problem-raster-figure-lock-migration.ts",
    );
    expect(head).not.toMatch(/아직|적용 전|초안|걸지 않았다/);
  });
});

describe("② JS 와 Postgres 가 같은 판정", () => {
  const pg = new PGlite();
  afterAll(() => pg.close());

  it.each(URLS)("%s → %s", async (url, raster) => {
    expect(isRasterFigureUrl(url)).toBe(raster);
    const { rows } = await pg.query<{ hit: boolean }>(
      `SELECT ${rasterFigureSql("$1::text[]")} AS hit`,
      [[url]],
    );
    expect(rows[0]!.hit).toBe(raster);
  });

  it("배열 — 한 장이라도 래스터면 래스터 · 빈 배열은 아니다 · 래스터가 앞에 있어도(줄 단위 (?n))", async () => {
    const mixed = ["/figures-svg/a/q1.svg", "/figures/a/q2.png"];
    // 래스터가 앞 · SVG 가 뒤 — (?n) 이 없으면 $ 가 문자열 끝(«.svg»)에만 붙어 앞 원소의 png 를 못 본다
    const rasterFirst = ["/figures/a/q2.png", "/figures-svg/a/q1.svg"];
    expect(hasRasterFigure(mixed)).toBe(true);
    expect(hasRasterFigure(rasterFirst)).toBe(true);
    expect(hasRasterFigure([])).toBe(false);
    for (const [list, want] of [
      [mixed, true],
      [rasterFirst, true],
      [[], false],
      [["/figures-svg/a/q1.svg", "/figures-svg/a/q2.svg"], false],
    ] as const) {
      const { rows } = await pg.query<{ hit: boolean }>(
        `SELECT ${rasterFigureSql("$1::text[]")} AS hit`,
        [list],
      );
      expect(rows[0]!.hit).toBe(want);
    }
  });
});

describe("③④ Prisma 경로 — CHECK 가 걸린 문항 표", () => {
  const pg = new PGlite();
  const { client } = pglitePrisma(pg, "raster-lock");
  const id = (i: number) =>
    "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
  const RASTER = id(1);
  const SVG = id(2);
  const STUDIO = id(3);
  const SWAP = id(4);
  const WRONG_ORDER = id(5);
  const studioSvg =
    "data:image/svg+xml," +
    encodeURIComponent('<svg><image href="data:image/png;base64,AA=="/></svg>');

  beforeAll(async () => {
    await pg.exec(`
      CREATE TABLE problem (
        id uuid PRIMARY KEY,
        figure_urls text[] NOT NULL DEFAULT '{}',
        figure_dims integer[] NOT NULL DEFAULT '{}',
        figure_source_mm double precision[] NOT NULL DEFAULT '{}',
        direct_use_allowed boolean NOT NULL DEFAULT true,
        updated_at timestamp(3) NOT NULL DEFAULT now()
      );
      INSERT INTO problem (id, figure_urls, figure_dims, figure_source_mm, direct_use_allowed) VALUES
        ('${RASTER}', '{/figures/tb/a/q1.png}', '{400,200}', '{40}', false),
        ('${SVG}', '{/figures-svg/a/q1.svg}', '{200,100}', '{40}', false),
        ('${STUDIO}', ARRAY['${studioSvg}'], '{}', '{}', false),
        ('${SWAP}', '{/figures/tb/b/q1.png,/figures/tb/b/q2.png}', '{400,200,300,300}', '{40,30}', false),
        ('${WRONG_ORDER}', '{/figures/tb/c/q1.png}', '{400,200}', '{40}', false);
    `);
    // 마이그레이션의 문장 그대로 — 표에 기존 행이 있어도 0 위반이라 VALIDATE 가 통과해야 한다
    for (const statement of statementsOf(
      migrationSql().replaceAll("public.problem", "problem"),
    ))
      await pg.exec(statement);
  });
  afterAll(async () => {
    await client.$disconnect();
    await pg.close();
  });

  const openOf = async (rowId: string) =>
    (
      await pg.query<{ open: boolean; urls: string[] }>(
        "SELECT direct_use_allowed AS open, figure_urls AS urls FROM problem WHERE id = $1",
        [rowId],
      )
    ).rows[0]!;

  it("래스터 문항을 updateMany 로 열면 거절된다(제약 이름이 사유에 있다)", async () => {
    await expect(
      client.problem.updateMany({
        where: { id: RASTER },
        data: { directUseAllowed: true },
      }),
    ).rejects.toThrow(RASTER_FIGURE_CONSTRAINT);
    expect((await openOf(RASTER)).open).toBe(false);
  });

  it("SVG 문항 · 작업실 SVG 주소 문항은 열린다", async () => {
    for (const rowId of [SVG, STUDIO]) {
      const result = await client.problem.updateMany({
        where: { id: rowId },
        data: { directUseAllowed: true },
      });
      expect(result.count).toBe(1);
      expect((await openOf(rowId)).open).toBe(true);
    }
  });

  it("열린 SVG 문항에 래스터를 다시 넣는 것도 거절된다", async () => {
    await expect(
      client.problem.updateMany({
        where: { id: SVG },
        data: { figureUrls: ["/figures/tb/a/q1.png"] },
      }),
    ).rejects.toThrow(RASTER_FIGURE_CONSTRAINT);
    expect((await openOf(SVG)).urls).toEqual(["/figures-svg/a/q1.svg"]);
  });

  it("싣는 차례 — 그림 먼저 바꾸고 같은 거래에서 연다: 통과", async () => {
    const after = [
      "/figures-svg/scan-redraw/X/f0-aaaaaaaaaaaa.svg",
      "/figures-svg/scan-redraw/X/f1-bbbbbbbbbbbb.svg",
    ];
    await client.$transaction(async (tx) => {
      const swapped = await tx.problem.updateMany({
        where: {
          id: SWAP,
          directUseAllowed: false,
          figureUrls: {
            equals: ["/figures/tb/b/q1.png", "/figures/tb/b/q2.png"],
          },
        },
        data: {
          figureUrls: after,
          figureDims: [274, 185, 200, 120],
          figureSourceMm: [50.1, 36.4],
        },
      });
      expect(swapped.count).toBe(1);
      const opened = await tx.problem.updateMany({
        where: { id: { in: [SWAP] }, directUseAllowed: false },
        data: { directUseAllowed: true },
      });
      expect(opened.count).toBe(1);
    });
    const row = await openOf(SWAP);
    expect(row).toEqual({ open: true, urls: after });
  });

  it("거꾸로(먼저 연다) — 거절되고 거래 전체가 되돌려진다", async () => {
    await expect(
      client.$transaction(async (tx) => {
        await tx.problem.updateMany({
          where: { id: WRONG_ORDER },
          data: { figureSourceMm: [41] },
        });
        await tx.problem.updateMany({
          where: { id: WRONG_ORDER },
          data: { directUseAllowed: true },
        });
        await tx.problem.updateMany({
          where: { id: WRONG_ORDER },
          data: {
            figureUrls: ["/figures-svg/scan-redraw/Y/f0-cccccccccccc.svg"],
          },
        });
      }),
    ).rejects.toThrow(RASTER_FIGURE_CONSTRAINT);
    const { rows } = await pg.query<{ mm: number[]; open: boolean }>(
      "SELECT figure_source_mm AS mm, direct_use_allowed AS open FROM problem WHERE id = $1",
      [WRONG_ORDER],
    );
    expect(rows[0]).toEqual({ mm: [40], open: false });
  });
});
