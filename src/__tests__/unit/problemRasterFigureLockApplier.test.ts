// @vitest-environment node
/**
 * 래스터 그림 잠금 CHECK 의 적용기 — `scripts/qa/apply-problem-raster-figure-lock-migration.ts`.
 * PGlite 마이그레이션 사슬(이 마이그레이션 바로 앞까지) 위에서, Prisma 가 보내는 매개변수 꼴로 돈다.
 *
 * 무는 것:
 *  ① 드라이런은 짧다 — 위반 수 세기(ADD 앞) + NOT VALID 로 걸어 정의만 확인 · VALIDATE 없음 · 아무것도 안 남긴다
 *     적용 → 다시 돌림 «이미 적용됨 · 변경 없음» · 되돌리기 · 이력만 있고 제약이 없거나 검사 전이면 멈춘다
 *  ② 🔴 ADD … NOT VALID(거래 1)와 VALIDATE(거래 2)가 **다른 거래**이고, 거래마다 잠금 대기 5초
 *  ③ 걸기 전 위반 행이 있으면 멈추고 수만 낸다 · 체크섬이 다르면 DB 에 닿기 전에 거절
 *  ④ VALIDATE 가 실패하면 건 제약을 걷고 이력은 안 쓴다(반쯤 걸린 상태가 안 남는다)
 *  ⑤ 변이 — VALIDATE 를 빼면 convalidated 검사가 운다
 *  ⑥ 적용 뒤: 래스터 문항을 열면 거절 · 같은 거래에서 SVG 로 바꾼 뒤 열면 통과
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import type { Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Tx } from "../../../scripts/qa/apply-lecture-watch-evidence-migration";
import {
  EXPECTED_CHECKSUM,
  MIGRATION,
  migrate,
  readMigration,
  type Runner,
} from "../../../scripts/qa/apply-problem-raster-figure-lock-migration";
import { RASTER_FIGURE_CONSTRAINT } from "@/lib/problem/rasterFigure";
import { bindPrismaPglite, prismaPgParameter } from "../helpers/prismaPglite";
import {
  insertProblem,
  migrationDirs,
  openTextbookDb,
  seedWorld,
  type Db,
} from "../helpers/textbookPglite";

const RASTER = ["/figures/tb/601e1de8c0a63952/tb-601e1de8c0a63952-0-1-1.png"];
const SVG = ["/figures-svg/scan-redraw/J20107-B17-001/f0-0123456789ab.svg"];
const fileSql = () =>
  readFileSync(`prisma/migrations/${MIGRATION}/migration.sql`, "utf8");

let db: Db;
let raster: string;
let svg: string;

function toTx(raw: Transaction): Tx {
  return {
    query: bindPrismaPglite(raw).query,
    execute: async (statement, values = []) => {
      const params = values.map(prismaPgParameter);
      const result = await raw.query(
        statement,
        params.map(({ value }) => value),
        { paramTypes: params.map(({ oid }) => oid) },
      );
      return result.affectedRows ?? 0;
    },
  };
}

/** 거래마다 실행한 문장을 적는다. `wrap` 으로 한 거래의 Tx 를 바꿔 끼울 수 있다(변이 · 끼어들기). */
function runner(wrap?: (tx: Tx, index: number) => Tx) {
  const log: string[][] = [];
  const run: Runner = (work) =>
    db.transaction(async (raw) => {
      const index = log.push([]) - 1;
      const base = toTx(raw);
      const logged: Tx = {
        query: (sql, values) => {
          log[index]!.push(sql);
          return base.query(sql, values);
        },
        execute: (sql, values) => {
          log[index]!.push(sql);
          return base.execute(sql, values);
        },
      };
      return work(wrap ? wrap(logged, index) : logged);
    });
  return { run, log };
}

async function state() {
  const constraints = (
    await db.query<{ convalidated: boolean }>(
      `SELECT convalidated FROM pg_constraint
         WHERE conrelid = 'public.problem'::regclass AND conname = $1`,
      [RASTER_FIGURE_CONSTRAINT],
    )
  ).rows;
  const history = (
    await db.query<{ checksum: string; steps: number }>(
      `SELECT checksum, applied_steps_count AS steps FROM public._prisma_migrations
         WHERE migration_name = $1`,
      [MIGRATION],
    )
  ).rows;
  return {
    constraint: constraints.length
      ? constraints[0]!.convalidated
        ? "valid"
        : "not-valid"
      : "none",
    history,
  };
}

const NOTHING = { constraint: "none", history: [] };
const APPLIED = {
  constraint: "valid",
  history: [{ checksum: EXPECTED_CHECKSUM, steps: 1 }],
};

const setProblem = (id: string, urls: string[], open: boolean) =>
  db.query(
    `UPDATE problem SET figure_urls = $2::text[], direct_use_allowed = $3 WHERE id = $1`,
    [id, urls, open],
  );

beforeAll(async () => {
  const dirs = migrationDirs();
  const index = dirs.indexOf(MIGRATION);
  if (index < 1)
    throw new Error("래스터 그림 잠금 마이그레이션을 찾을 수 없다");
  db = await openTextbookDb({ until: dirs[index - 1] });
  const world = await seedWorld(db);
  // 사슬은 DDL 만 돈다 — 적용기가 쓰는 Prisma 이력 표를 준비한다(본보기 시험과 같은 꼴)
  await db.exec(`CREATE TABLE public._prisma_migrations (
    id varchar(36) PRIMARY KEY, checksum varchar(64) NOT NULL, finished_at timestamptz,
    migration_name varchar(255) NOT NULL, logs text, rolled_back_at timestamptz,
    started_at timestamptz NOT NULL DEFAULT now(), applied_steps_count integer NOT NULL DEFAULT 0
  )`);
  raster = (await insertProblem(db, world.unitId)).id;
  svg = (await insertProblem(db, world.unitId)).id;
  await setProblem(raster, RASTER, false);
  await setProblem(svg, SVG, true);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe("파일 고정", () => {
  it("체크섬은 지금 파일 글의 sha256 이고, 두 문장으로 나뉜다", () => {
    expect(createHash("sha256").update(fileSql()).digest("hex")).toBe(
      EXPECTED_CHECKSUM,
    );
    const migration = readMigration();
    expect(migration.add).toMatch(
      /ADD CONSTRAINT problem_raster_figure_locked/,
    );
    expect(migration.add).toMatch(/NOT VALID$/);
    expect(migration.validate).toBe(
      "ALTER TABLE public.problem VALIDATE CONSTRAINT problem_raster_figure_locked",
    );
  });

  it("체크섬이 다르면 DB 에 닿기 전에 거절한다", async () => {
    const { run, log } = runner();
    await expect(
      migrate(run, { apply: true, revert: false }, `${fileSql()}\n`),
    ).rejects.toThrow("체크섬");
    await expect(
      migrate(
        run,
        { apply: false, revert: false },
        fileSql().replace("bmp", "tif"),
      ),
    ).rejects.toThrow("체크섬");
    expect(log).toEqual([]);
  });
});

describe("적용기", () => {
  it("드라이런은 짧다 — 위반 세기는 ADD 앞에 한 번 · NOT VALID 로 정의만 확인 · VALIDATE 없음 · 아무것도 안 남긴다", async () => {
    const { run, log } = runner();
    await expect(migrate(run, { apply: false, revert: false })).resolves.toBe(
      "걸기 전 위반 0건 → NOT VALID 로 걸어 정의가 파일과 같음을 확인(VALIDATE 는 --apply 의 거래 2 에서) · 드라이런, 전체 롤백",
    );
    expect(log).toHaveLength(1);
    const [tx] = log as [string[]];
    expect(tx[0]).toBe("SET LOCAL lock_timeout = '5s'");
    expect(tx.some((sql) => sql.includes("VALIDATE CONSTRAINT"))).toBe(false);
    const counts = tx.filter((sql) =>
      sql.includes("count(*)::int AS n FROM public.problem"),
    );
    expect(counts).toHaveLength(1);
    const addAt = tx.findIndex((sql) =>
      /^ALTER TABLE public\.problem\s+ADD/.test(sql),
    );
    expect(addAt).toBeGreaterThan(tx.indexOf(counts[0]!));
    expect(await state()).toEqual(NOTHING);
  });

  it("이력은 있는데 제약이 없거나 검사 전이면 드라이런 · 적용 모두 멈춘다(손대지 않는다)", async () => {
    const { add } = readMigration();
    await db.query(
      `INSERT INTO public._prisma_migrations (id, checksum, finished_at, migration_name, applied_steps_count)
         VALUES ('h', $1, now(), $2, 1)`,
      [EXPECTED_CHECKSUM, MIGRATION],
    );
    try {
      for (const prepare of [async () => {}, async () => db.exec(add)]) {
        await prepare();
        for (const apply of [false, true])
          await expect(
            migrate(runner().run, { apply, revert: false }),
          ).rejects.toThrow("이력은 있는데 제약이 없거나 검사되지 않았습니다");
      }
      expect(await state()).toEqual({
        constraint: "not-valid",
        history: [{ checksum: EXPECTED_CHECKSUM, steps: 1 }],
      });
    } finally {
      // 실패해도 뒤 시험에 번지지 않게 — 제약 · 이력을 되돌린다
      await db.exec(
        `ALTER TABLE public.problem DROP CONSTRAINT IF EXISTS ${RASTER_FIGURE_CONSTRAINT}`,
      );
      await db.query("DELETE FROM public._prisma_migrations WHERE id = 'h'");
    }
    expect(await state()).toEqual(NOTHING);
  });

  it("적용은 ADD(거래 1)와 VALIDATE(거래 2)를 나누고, 다시 돌리면 변경 없음", async () => {
    const { run, log } = runner();
    await expect(migrate(run, { apply: true, revert: false })).resolves.toMatch(
      /걸기 전 위반 0건 → NOT VALID 로 걺\(거래 1\) → VALIDATE 통과\(거래 2\)/,
    );
    expect(log).toHaveLength(2);
    const [first, second] = log as [string[], string[]];
    for (const tx of log) {
      expect(tx[0]).toBe("SET LOCAL lock_timeout = '5s'");
      expect(tx).toContain("SET LOCAL statement_timeout = '120s'");
    }
    expect(first.some((sql) => sql.endsWith("NOT VALID"))).toBe(true);
    expect(first.some((sql) => sql.includes("VALIDATE CONSTRAINT"))).toBe(
      false,
    );
    expect(second.some((sql) => sql.includes("VALIDATE CONSTRAINT"))).toBe(
      true,
    );
    // 거래 2 의 «정의 견주기»는 임시 표에 같은 글을 건다 — problem 표에 대한 ADD 만 센다
    expect(
      second.some((sql) => /^ALTER TABLE public\.problem\s+ADD/.test(sql)),
    ).toBe(false);
    // 이력 한 줄은 VALIDATE 뒤에
    const validateAt = second.findIndex((sql) =>
      sql.includes("VALIDATE CONSTRAINT"),
    );
    const historyAt = second.findIndex((sql) =>
      sql.includes("INSERT INTO public._prisma_migrations"),
    );
    expect(historyAt).toBeGreaterThan(validateAt);
    expect(await state()).toEqual(APPLIED);

    const again = runner();
    await expect(
      migrate(again.run, { apply: true, revert: false }),
    ).resolves.toBe("이미 적용됨 · 변경 없음");
    expect(again.log).toHaveLength(1);
    expect(
      again.log[0]!.some((sql) => sql.startsWith("ALTER TABLE public.problem")),
    ).toBe(false);
    await expect(
      migrate(runner().run, { apply: false, revert: false }),
    ).resolves.toContain("이미 적용됨 · 변경 없음");
    expect(await state()).toEqual(APPLIED);
  });

  it("적용 뒤: 래스터 문항을 열면 거절 · 같은 거래에서 SVG 로 바꾼 뒤 열면 통과", async () => {
    const sql = bindPrismaPglite(db);
    await expect(
      sql.query(
        "UPDATE problem SET direct_use_allowed = true WHERE id = $1::uuid RETURNING id",
        [raster],
      ),
    ).rejects.toMatchObject({
      code: "23514",
      constraint: RASTER_FIGURE_CONSTRAINT,
    });
    await db.transaction(async (raw) => {
      const tx = bindPrismaPglite(raw);
      await tx.query(
        "UPDATE problem SET figure_urls = $2 WHERE id = $1::uuid RETURNING id",
        [raster, SVG],
      );
      await tx.query(
        "UPDATE problem SET direct_use_allowed = true WHERE id = $1::uuid RETURNING id",
        [raster],
      );
    });
    expect(
      (
        await db.query<{ open: boolean }>(
          "SELECT direct_use_allowed AS open FROM problem WHERE id = $1",
          [raster],
        )
      ).rows,
    ).toEqual([{ open: true }]);
    await setProblem(raster, RASTER, false);
  });

  it("되돌리기 — 드라이런은 남기고, --apply 는 제약과 이력을 걷고, 다시 돌리면 없음", async () => {
    await expect(
      migrate(runner().run, { apply: false, revert: true }),
    ).resolves.toBe(
      "래스터 그림 잠금 제약과 이력 한 줄을 되돌림 · 드라이런, 전체 롤백",
    );
    expect(await state()).toEqual(APPLIED);
    await expect(
      migrate(runner().run, { apply: true, revert: true }),
    ).resolves.toBe("래스터 그림 잠금 제약과 이력 한 줄을 되돌림");
    expect(await state()).toEqual(NOTHING);
    await expect(
      migrate(runner().run, { apply: true, revert: true }),
    ).resolves.toBe("되돌릴 제약과 이력 없음");
    // 되돌린 뒤에는 래스터 문항을 다시 열 수 있다(규칙이 걷혔다)
    await setProblem(raster, RASTER, true);
    await setProblem(raster, RASTER, false);
  });

  it("걸기 전 위반 행이 있으면 멈추고 수만 낸다 — 아무것도 안 남는다", async () => {
    await setProblem(raster, RASTER, true);
    for (const apply of [false, true]) {
      await expect(
        migrate(runner().run, { apply, revert: false }),
      ).rejects.toThrow(
        "출제에 열린 래스터 그림 문항이 1건 있어 걸지 않습니다",
      );
      expect(await state()).toEqual(NOTHING);
    }
    await setProblem(raster, RASTER, false);
  });

  it("VALIDATE 가 실패하면 건 제약을 걷고 이력은 안 쓴다", async () => {
    // 세기와 걸기 사이에 다른 요청이 래스터 문항을 연 것처럼 — ADD 바로 앞에 끼워 넣는다
    const { run, log } = runner((tx, index) =>
      index === 0
        ? {
            ...tx,
            execute: async (sql, values) => {
              if (sql.endsWith("NOT VALID"))
                await tx.execute(
                  "UPDATE problem SET direct_use_allowed = true WHERE id = $1::uuid",
                  [raster],
                );
              return tx.execute(sql, values);
            },
          }
        : tx,
    );
    await expect(migrate(run, { apply: true, revert: false })).rejects.toThrow(
      "VALIDATE 실패(SQLSTATE 23514) · 건 제약을 걷음 · 이력은 쓰지 않음",
    );
    expect(log).toHaveLength(3);
    expect(log[2]!.some((sql) => sql.includes("DROP CONSTRAINT"))).toBe(true);
    expect(await state()).toEqual(NOTHING);
    await setProblem(raster, RASTER, false);
  });

  it("변이 — VALIDATE 를 빼면 convalidated 검사가 울고 제약을 걷는다", async () => {
    const skipValidate = (tx: Tx): Tx => ({
      ...tx,
      execute: (sql, values) =>
        sql.includes("VALIDATE CONSTRAINT")
          ? Promise.resolve(0)
          : tx.execute(sql, values),
    });
    await expect(
      migrate(runner(skipValidate).run, { apply: true, revert: false }),
    ).rejects.toThrow("convalidated = false");
    expect(await state()).toEqual(NOTHING);
  });

  it("앞선 실행이 남긴 NOT VALID 제약은 이어서 검사한다 · --revert 는 이력 없이 걷는다", async () => {
    const { add } = readMigration();
    await db.exec(add);
    expect(await state()).toEqual({ constraint: "not-valid", history: [] });
    await expect(
      migrate(runner().run, { apply: false, revert: true }),
    ).resolves.toBe("이력 없이 남은 제약을 걷음 · 드라이런, 전체 롤백");
    await expect(
      migrate(runner().run, { apply: true, revert: false }),
    ).resolves.toContain("남아 있던 NOT VALID 제약을 이어서 검사");
    expect(await state()).toEqual(APPLIED);
    await migrate(runner().run, { apply: true, revert: true });
    await db.exec(add);
    await expect(
      migrate(runner().run, { apply: true, revert: true }),
    ).resolves.toBe("이력 없이 남은 제약을 걷음");
    expect(await state()).toEqual(NOTHING);
  });

  it("같은 이름의 다른 제약 · 맞지 않는 이력은 손대지 않는다", async () => {
    await db.exec(
      `ALTER TABLE public.problem ADD CONSTRAINT ${RASTER_FIGURE_CONSTRAINT} CHECK (true)`,
    );
    for (const opts of [
      { apply: true, revert: false },
      { apply: true, revert: true },
    ])
      await expect(migrate(runner().run, opts)).rejects.toThrow(
        "파일과 다른 정의",
      );
    await db.exec(
      `ALTER TABLE public.problem DROP CONSTRAINT ${RASTER_FIGURE_CONSTRAINT}`,
    );
    await db.query(
      `INSERT INTO public._prisma_migrations (id, checksum, finished_at, migration_name, applied_steps_count)
         VALUES ('x', 'other', now(), $1, 1)`,
      [MIGRATION],
    );
    await expect(
      migrate(runner().run, { apply: true, revert: false }),
    ).rejects.toThrow("체크섬 · 완료 표시가 다릅니다");
    await db.query("DELETE FROM public._prisma_migrations WHERE id = 'x'");
    expect(await state()).toEqual(NOTHING);
  });
});
