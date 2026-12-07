import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  batches,
  insertRows,
  planTable,
  readRowsByIds,
  targetColumns,
} from "@/lib/exam-analysis/copy/plan";
import { setTextFormat, type Row } from "@/lib/exam-analysis/copy/sql";
import { openCopyTargetDb } from "../helpers/examAnalysisCopyDb";

let target: Awaited<ReturnType<typeof openCopyTargetDb>>;
beforeAll(async () => {
  target = await openCopyTargetDb();
}, 60_000);
afterAll(async () => {
  await target?.pg.close();
});

describe("쓰기 계획", () => {
  it("같은 id 가 없으면 넣고, 글이 다 같으면 «이미 있음», 하나라도 다르면 충돌(칸 이름만 — 값은 안 적는다)", () => {
    const expected: Row[] = [
      { id: "a", name: "x", n: "1" },
      { id: "b", name: "y", n: "2" },
      { id: "c", name: "z", n: null },
    ];
    const existing: Row[] = [
      { id: "b", name: "y", n: "2" },
      { id: "c", name: "z", n: "0" },
    ];
    const plan = planTable("t", expected, existing);
    expect(plan.insert.map((r) => r.id)).toEqual(["a"]);
    expect(plan.already).toEqual(["b"]);
    expect(plan.conflicts).toEqual([{ id: "c", columns: ["n"] }]);
  });

  it("묶음은 크기로 자르되 한 줄은 꼭 한 묶음에 들어간다", () => {
    const rows: Row[] = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      v: "x".repeat(40),
    }));
    expect(batches(rows, 120).map((b) => b.length)).toEqual([2, 2, 1]);
    expect(batches(rows, 10).map((b) => b.length)).toEqual([1, 1, 1, 1, 1]);
    expect(batches([], 10)).toEqual([]);
  });
});

describe("글 그대로 넣고 읽기(실제 대상 마이그레이션 · Prisma 파라미터 형)", () => {
  const pattern: Row = {
    id: "cpattern00000000000000001",
    subject: "ENGLISH",
    name: "이름 'quote' \"dq\" \\ back",
    description: "줄\n바꿈",
    error_type: "concept",
    frequency: "2147483647",
    severity: "-3",
    // jsonb 안의 큰 수 · 소수 자릿수는 JS 를 거치면 바뀐다 — 글로 옮기면 그대로다
    wrong_examples:
      '{"a": 1.50, "big": 12345678901234567890123, "tiny": 1e-30}',
    // jsonb 의 null 과 SQL NULL 은 다르다
    correct_examples: "null",
    feedback_message: null,
    detection_keywords: "[]",
    is_active: "false",
    created_at: "2026-06-01 04:58:41.919",
    updated_at: "2026-06-01 04:58:41.9",
  };
  const school: Row = {
    id: "cschool000000000000000001",
    school_code: "D100000123",
    name: "학교",
    school_type: "high",
    region_code: null,
    region_name: null,
    city: "대구",
    district: "북구",
    address: null,
    latitude: "35.8913456789012",
    longitude: "0.1",
    foundation_type: null,
    coeducation_type: null,
    high_school_type: null,
    phone_number: null,
    homepage_url: null,
    foundation_date: null,
    zone_id: null,
    edu_support_code: null,
    edu_support_name: null,
    nearby_group_id: null,
    created_at: "2026-06-01 00:00:00",
    data_updated_at: null,
  };

  it("넣은 글과 읽은 글이 한 글자도 다르지 않다 — 그리고 되돌리면 표가 빈다", async () => {
    await target.db
      .transaction(async (sql) => {
        await setTextFormat(sql);
        for (const [table, row] of [
          ["mathlab_exam_error_pattern", pattern],
          ["mathlab_school", school],
        ] as const) {
          const columns = await targetColumns(sql, table);
          expect(await insertRows(sql, table, columns, [row])).toBe(1);
          const [back] = await readRowsByIds(
            sql,
            table,
            columns.map((c) => c.column),
            [row.id!],
          );
          const expectedRow = { ...row };
          // jsonb 는 저장할 때 띄어쓰기를 고르고 큰 지수를 푼다 — 원본도 jsonb 라 원본 글은 이미 이 꼴이다
          if (table === "mathlab_exam_error_pattern")
            expectedRow.wrong_examples =
              '{"a": 1.50, "big": 12345678901234567890123, "tiny": 0.000000000000000000000000000001}';
          expect(back).toEqual(expectedRow);
        }
        throw new Error("rollback");
      })
      .catch((e: Error) => expect(e.message).toBe("rollback"));
    const [{ n }] = (
      await target.pg.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM mathlab_school`,
      )
    ).rows;
    expect(n).toBe(0);
  });

  it("varchar 길이를 넘는 값은 잘라 넣지 않고 멈춘다", async () => {
    await expect(
      target.db.transaction(async (sql) => {
        const columns = await targetColumns(sql, "mathlab_school");
        await insertRows(sql, "mathlab_school", columns, [
          { ...school, school_code: "x".repeat(21) },
        ]);
      }),
    ).rejects.toThrow(/too long/);
  });

  it("대상 칸의 형 이름이 이상하면 SQL 에 넣지 않는다", async () => {
    await expect(
      target.db.transaction((sql) =>
        insertRows(
          sql,
          "mathlab_school",
          [{ table: "mathlab_school", column: "id", udt: 'text"; DROP' }],
          [{ id: "x" }],
        ),
      ),
    ).rejects.toThrow(/이름 꼴/);
  });
});
