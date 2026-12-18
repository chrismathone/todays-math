// @vitest-environment node
/**
 * 수식 밖 TeX 명령 금지 — DB CHECK `problem_no_bare_tex`(마이그레이션 `20261218200000_problem_no_bare_tex`).
 *
 * 무는 것:
 *  ① 정규식은 한 벌이다 — 마이그레이션의 CHECK 가 `bareTex.ts` 의 `bareTexCheckSql()` 글 그대로다.
 *  ② 머리 주석은 시점과 무관하다(걸면 체크섬이 굳는다).
 *  ③ 운영과 같은 Prisma 경로(create · updateMany)로 수식 밖 명령을 넣으면 거절 · 합친 글 · null 해설은 통과.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  BARE_TEX_CONSTRAINT,
  bareTexCheckSql,
  joinBareTexRelations,
} from "@/lib/problem/bareTex";

import { pglitePrisma } from "../helpers/pglitePrisma";

const MIGRATION_DIR = path.join(process.cwd(), "prisma", "migrations");
const MIGRATION = readdirSync(MIGRATION_DIR).find((dir) =>
  dir.endsWith("_problem_no_bare_tex"),
);
const migrationSql = () =>
  readFileSync(path.join(MIGRATION_DIR, MIGRATION!, "migration.sql"), "utf8");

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

describe("① ② 마이그레이션의 글", () => {
  it("CHECK 가 bareTex.ts 의 식 · 이름 그대로다", () => {
    expect(MIGRATION).toBeDefined();
    const sql = migrationSql();
    expect(sql).toContain(`ADD CONSTRAINT ${BARE_TEX_CONSTRAINT}`);
    expect(sql).toContain(`CHECK (${bareTexCheckSql()}) NOT VALID;`);
    expect(sql).toContain(`VALIDATE CONSTRAINT ${BARE_TEX_CONSTRAINT};`);
  });

  it("머리 주석은 적용 도구를 가리키고 «아직 · 적용 전 · 초안»을 적지 않는다", () => {
    const head = migrationSql()
      .split("\n")
      .filter((line) => line.startsWith("--"))
      .join("\n");
    expect(head).toContain("scripts/qa/apply-problem-no-bare-tex-migration.ts");
    expect(head).toContain(
      `ALTER TABLE public.problem DROP CONSTRAINT ${BARE_TEX_CONSTRAINT};`,
    );
    expect(head).not.toMatch(/아직|적용 전|초안|걸지 않았다/);
  });
});

describe("③ Prisma 경로 — CHECK 가 걸린 문항 표", () => {
  const pg = new PGlite();
  const { client } = pglitePrisma(pg, "no-bare-tex");
  const ROW = "00000000-0000-4000-8000-000000000001";

  beforeAll(async () => {
    await pg.exec(`
      CREATE TABLE problem (
        id uuid PRIMARY KEY,
        content text NOT NULL,
        answer text NOT NULL,
        solution text,
        updated_at timestamp(3) NOT NULL DEFAULT now()
      );
      INSERT INTO problem (id, content, answer, solution)
        VALUES ('${ROW}', '두 직선 $l \\parallel m$', '$40$', NULL);
    `);
    for (const statement of statementsOf(
      migrationSql().replaceAll("public.problem", "problem"),
    ))
      await pg.exec(statement);
  });
  afterAll(async () => {
    await client.$disconnect();
    await pg.close();
  });

  const BARE = "두 직선 $l$\\parallel $m$ 일 때";

  it.each(["content", "answer", "solution"] as const)(
    "%s 에 수식 밖 명령을 넣으면 거절(제약 이름이 사유에 있다)",
    async (column) => {
      await expect(
        client.problem.updateMany({
          where: { id: ROW },
          data: { [column]: BARE },
        }),
      ).rejects.toThrow(BARE_TEX_CONSTRAINT);
    },
  );

  it("합친 글 · 수식 안의 명령 · \\$ · null 해설은 통과", async () => {
    for (const data of [
      { content: joinBareTexRelations(BARE) },
      { solution: "$\\frac{1}{2}$ 이고 값은 \\$5" },
      { solution: null },
      { answer: "$$\\triangle ABC \\backsim \\triangle DEF$$" },
    ]) {
      const result = await client.problem.updateMany({
        where: { id: ROW },
        data,
      });
      expect(result.count).toBe(1);
    }
  });
});
