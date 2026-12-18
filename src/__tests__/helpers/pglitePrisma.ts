/**
 * PGlite 위에 **Prisma 6 의 실제 엔진**을 얹는다 — 쓰기 · 대화형 거래까지(시험 전용).
 *
 * 왜: «운영과 같은 Prisma 경로»로 DB 제약을 시험하려면 Prisma 가 만든 SQL · 인자 그대로 Postgres 에 닿아야 한다
 * (20번 문서 2026-11-25 — 같은 SQL 을 시험했지만 드라이버가 보내는 형이 달라 운영에서 500).
 * 읽기만 하는 판은 `lectureCheckPrisma.test.ts` 에 있다. 이 판은 `executeRaw`(updateMany · update) 와
 * `startTransaction`(`$transaction(async tx => …)`)을 더한다.
 *
 * 거래: PGlite 는 연결이 하나라 `BEGIN` 을 여기서 직접 보낸다. 엔진이 `COMMIT`/`ROLLBACK` 을 SQL 로 보내도,
 * `commit()`/`rollback()` 만 불러도 둘 다 받는다(어느 쪽이든 한 번만 닫는다).
 */
import type { PGlite } from "@electric-sql/pglite";
import { PrismaClient, type Prisma } from "@prisma/client";

type Adapter = NonNullable<Prisma.PrismaClientOptions["adapter"]>;

/** PostgreSQL 형 OID → Prisma ColumnTypeEnum(`@prisma/client/runtime/library.d.ts`). 모르는 형(열거형 등)은 글자로. */
const COLUMN_TYPE: Record<number, number> = {
  16: 5, // bool
  20: 1, // int8
  21: 0, // int2
  23: 0, // int4
  25: 7, // text
  700: 2, // float4
  701: 3, // float8
  1043: 7, // varchar
  1042: 7, // bpchar
  1700: 4, // numeric
  2950: 15, // uuid
  114: 11, // json
  3802: 11, // jsonb
  1000: 69, // bool[]
  1005: 64, // int2[]
  1007: 64, // int4[]
  1016: 65, // int8[]
  1009: 71, // text[]
  1015: 71, // varchar[]
  1021: 66, // float4[]
  1022: 67, // float8[]
  2951: 78, // uuid[]
};
const TEXT = 7;

export interface PglitePrisma {
  client: PrismaClient;
  /** 엔진이 보낸 SQL(시험이 «정말 Prisma 가 보냈나»를 볼 수 있게). */
  statements: string[];
}

export function pglitePrisma(pg: PGlite, name = "pglite-test"): PglitePrisma {
  const statements: string[] = [];
  const info = { provider: "postgres", adapterName: name } as const;

  const queryable = () => ({
    ...info,
    async queryRaw({ sql, args }: { sql: string; args: unknown[] }) {
      statements.push(sql);
      const { fields, rows } = await pg.query<Record<string, unknown>>(
        sql,
        args,
      );
      return {
        columnNames: fields.map((f) => f.name),
        columnTypes: fields.map(
          ({ dataTypeID }) => COLUMN_TYPE[dataTypeID] ?? TEXT,
        ),
        rows: rows.map((row) =>
          fields.map((f) => {
            const value = row[f.name];
            return value instanceof Date ? value.toISOString() : value;
          }),
        ),
      };
    },
    async executeRaw({ sql, args }: { sql: string; args: unknown[] }) {
      statements.push(sql);
      const result = await pg.query(sql, args);
      return result.affectedRows ?? 0;
    },
  });

  const adapter = {
    ...info,
    async connect() {
      return {
        ...info,
        ...queryable(),
        async executeScript(script: string) {
          statements.push(script);
          await pg.exec(script);
        },
        async startTransaction() {
          let open = true;
          await pg.exec("BEGIN");
          const base = queryable();
          const closing = (sql: string) => {
            if (/^\s*(COMMIT|ROLLBACK)\b/i.test(sql)) open = false;
          };
          return {
            ...base,
            options: { usePhantomQuery: false },
            async queryRaw(query: { sql: string; args: unknown[] }) {
              closing(query.sql);
              return base.queryRaw(query);
            },
            async executeRaw(query: { sql: string; args: unknown[] }) {
              closing(query.sql);
              return base.executeRaw(query);
            },
            async commit() {
              if (open) await pg.exec("COMMIT");
              open = false;
            },
            async rollback() {
              if (open) await pg.exec("ROLLBACK");
              open = false;
            },
          };
        },
        async dispose() {},
      };
    },
  } as unknown as Adapter;

  return { client: new PrismaClient({ adapter }), statements };
}
