import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { prismaPgParameter } from "./prismaPglite";
import type { CopyDb, CopySql } from "@/lib/exam-analysis/copy/sql";

/** PGlite 를 복사 도구의 CopySql 로 — 파라미터 형은 Prisma 6 이 보내는 그대로(문자열 → TEXT 등) */
export function bindCopySql(client: Pick<PGlite, "query">): CopySql {
  const run = async (sql: string, values: readonly unknown[] = []) => {
    const params = values.map(prismaPgParameter);
    return client.query(
      sql,
      params.map((p) => p.value),
      { paramTypes: params.map((p) => p.oid) },
    );
  };
  return {
    async query<T extends object>(sql: string, values?: readonly unknown[]) {
      const result = await run(sql, values);
      if (result.fields.some((field) => field.dataTypeID === 2278))
        throw new Error("Failed to deserialize column of type 'void'");
      return result.rows as T[];
    },
    async execute(sql: string, values?: readonly unknown[]) {
      return (await run(sql, values)).affectedRows ?? 0;
    },
  };
}

export function copyDb(pg: PGlite): CopyDb {
  return { transaction: (run) => pg.transaction((tx) => run(bindCopySql(tx))) };
}

/** 대상 — 오늘의수학 마이그레이션 사슬 전부(공유 DB 와 같은 모양) */
export async function openCopyTargetDb() {
  const pg = new PGlite();
  await pg.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;`);
  const root = path.join(process.cwd(), "prisma/migrations");
  for (const dir of readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort())
    await pg.exec(readFileSync(path.join(root, dir, "migration.sql"), "utf8"));
  return { pg, db: copyDb(pg) };
}

/** 원본 — mathlab 기출분석 표 18개(운영 원본과 칸이 같음을 확인한 고정본) */
export async function openCopySourceDb() {
  const pg = new PGlite();
  await pg.exec(
    readFileSync(
      path.join(
        process.cwd(),
        "src/__tests__/fixtures/mathlab-source-schema.sql",
      ),
      "utf8",
    ),
  );
  return { pg, db: copyDb(pg) };
}

export const COLUMNS_SQL = `SELECT table_name AS "table", column_name AS "column", udt_name AS udt
  FROM information_schema.columns WHERE table_schema = 'public'`;
