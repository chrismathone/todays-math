import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  COPY_TABLES,
  checkSpecAgainstColumns,
  type ColumnInfo,
  type TableSpec,
} from "@/lib/exam-analysis/copy/tables";
import {
  COLUMNS_SQL,
  openCopySourceDb,
  openCopyTargetDb,
} from "../helpers/examAnalysisCopyDb";

let target: Awaited<ReturnType<typeof openCopyTargetDb>>;
let source: Awaited<ReturnType<typeof openCopySourceDb>>;
let targetColumns: ColumnInfo[];
let sourceColumns: ColumnInfo[];

beforeAll(async () => {
  [target, source] = await Promise.all([
    openCopyTargetDb(),
    openCopySourceDb(),
  ]);
  targetColumns = (await target.pg.query<ColumnInfo>(COLUMNS_SQL)).rows;
  sourceColumns = (await source.pg.query<ColumnInfo>(COLUMNS_SQL)).rows;
}, 60_000);
afterAll(async () => {
  await Promise.all([target?.pg.close(), source?.pg.close()]);
});

describe("표 짝(mathlab → mathlab_*)", () => {
  it("검토서 §3 의 16표를 빠짐 · 겹침 없이 잇는다", () => {
    const mathlabModels = Prisma.dmmf.datamodel.models.filter((m) =>
      m.name.startsWith("Mathlab"),
    );
    expect(mathlabModels).toHaveLength(16);
    expect(new Set(COPY_TABLES.map((t) => t.target))).toEqual(
      new Set(mathlabModels.map((m) => m.dbName)),
    );
    expect(new Set(COPY_TABLES.map((t) => t.source)).size).toBe(16);
  });

  it("대상 칸은 schema.prisma 의 Mathlab 모델과 같고, uuid 칸에만 잇기가 붙는다", () => {
    for (const model of Prisma.dmmf.datamodel.models.filter((m) =>
      m.name.startsWith("Mathlab"),
    )) {
      const spec = COPY_TABLES.find((t) => t.target === model.dbName)!;
      const fields = model.fields.filter(
        (f) => f.kind === "scalar" || f.kind === "enum",
      );
      expect(spec.columns.map((c) => c.target).sort(), model.name).toEqual(
        fields.map((f) => f.dbName ?? f.name).sort(),
      );
      for (const field of fields) {
        const column = spec.columns.find(
          (c) => c.target === (field.dbName ?? field.name),
        )!;
        const uuid = field.nativeType?.[0] === "Uuid";
        expect(Boolean(column.link), `${model.name}.${field.name}`).toBe(uuid);
      }
    }
  });

  it("실제 대상 마이그레이션 · 원본 고정본과 칸이 꼭 맞는다", () => {
    expect(checkSpecAgainstColumns("target", targetColumns)).toEqual([]);
    expect(checkSpecAgainstColumns("source", sourceColumns)).toEqual([]);
  });

  it("원본에 칸이 하나 늘거나 짝에서 하나 빠지면 멈출 말을 낸다", () => {
    const grown = [
      ...sourceColumns,
      { table: "ExamPaper", column: "newColumn", udt: "text" },
    ];
    expect(checkSpecAgainstColumns("source", grown)).toEqual([
      "source ExamPaper: DB 에는 있고 짝에 없는 칸 newColumn",
    ]);
    const dropped: TableSpec[] = COPY_TABLES.map((t) =>
      t.source === "ExamAnalysis"
        ? { ...t, columns: t.columns.filter((c) => c.source !== "summary") }
        : t,
    );
    expect(checkSpecAgainstColumns("source", sourceColumns, dropped)).toEqual([
      "source ExamAnalysis: DB 에는 있고 짝에 없는 칸 summary",
    ]);
  });

  it("uuid 칸에서 잇기가 빠지면 멈출 말을 낸다(mathlab id 가 그대로 들어갈 자리)", () => {
    const unlinked: TableSpec[] = COPY_TABLES.map((t) =>
      t.source === "ArticleCopyEvent"
        ? {
            ...t,
            columns: t.columns.map((c) =>
              c.source === "userId"
                ? { source: c.source, target: c.target }
                : c,
            ),
          }
        : t,
    );
    expect(checkSpecAgainstColumns("target", targetColumns, unlinked)).toEqual([
      "target mathlab_article_copy_event.user_id: uuid 칸과 잇기 칸이 어긋난다(형 uuid · 잇기 없음)",
    ]);
  });

  it("넣는 차례는 외래 키의 부모가 먼저다(실제 마이그레이션의 외래 키로)", async () => {
    const fks = (
      await target.pg.query<{ child: string; parent: string }>(
        `SELECT conrelid::regclass::text AS child, confrelid::regclass::text AS parent
           FROM pg_constraint WHERE contype = 'f' AND conrelid::regclass::text LIKE 'mathlab\\_%'`,
      )
    ).rows;
    expect(fks).toHaveLength(16);
    const order = COPY_TABLES.map((t) => t.target);
    for (const { child, parent } of fks) {
      if (!parent.startsWith("mathlab_") || parent === child) continue;
      expect(order.indexOf(parent), `${parent} → ${child}`).toBeLessThan(
        order.indexOf(child),
      );
    }
  });
});
