// @vitest-environment node
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  latestClassProgressSql,
  recentDistinctClassProgressSql,
} from "@/lib/concept/latestClassProgress";

describe("concept board batch latest progress (actual PostgreSQL)", () => {
  const db = new PGlite();
  const classes = [randomUUID(), randomUUID(), randomUUID()];
  const student = randomUUID();
  const units = Array.from({ length: 6 }, () => randomUUID());
  beforeAll(async () => {
    await db.exec(`CREATE TABLE progress (
      class_id uuid NOT NULL, student_id uuid, unit_id uuid NOT NULL,
      recorded_at date NOT NULL, created_at timestamp NOT NULL, retired_at timestamp
    )`);
    for (const [classId, studentId, unitId, date, createdAt, retiredAt] of [
      [classes[0], null, units[0], "2026-10-18", "2026-10-20T01:00:00", null],
      [classes[0], null, units[1], "2026-10-19", "2026-10-19T01:00:00", null],
      [classes[0], null, units[2], "2026-10-19", "2026-10-19T02:00:00", null],
      [
        classes[0],
        student,
        units[3],
        "2026-10-20",
        "2026-10-20T01:00:00",
        null,
      ],
      [
        classes[0],
        null,
        units[4],
        "2026-10-20",
        "2026-10-20T01:00:00",
        "2026-10-20T02:00:00",
      ],
      [classes[1], null, units[5], "2026-10-17", "2026-10-17T01:00:00", null],
    ])
      await db.query(
        "INSERT INTO progress VALUES ($1::uuid,$2::uuid,$3::uuid,$4::date,$5::timestamp,$6::timestamp)",
        [classId, studentId, unitId, date, createdAt, retiredAt],
      );
  });
  afterAll(() => db.close());

  it("equals per-class queries including same-day order, no progress, retired and individual records", async () => {
    const order = [classes[2], classes[1], classes[0]];
    const before = (
      await Promise.all(
        order.map(
          async (classId) =>
            (
              await db.query(
                `SELECT class_id::text AS "classId", unit_id::text AS "unitId",
        to_char(recorded_at,'YYYY-MM-DD') AS "recordedAt"
       FROM progress WHERE class_id=$1::uuid AND student_id IS NULL AND retired_at IS NULL
       ORDER BY recorded_at DESC, created_at DESC LIMIT 1`,
                [classId],
              )
            ).rows,
        ),
      )
    ).flat();
    const sql = latestClassProgressSql(order);
    const after = (await db.query(sql.text, sql.values)).rows;
    expect(after).toEqual(before);
    expect(after).toEqual([
      { classId: classes[1], unitId: units[5], recordedAt: "2026-10-17" },
      { classId: classes[0], unitId: units[2], recordedAt: "2026-10-19" },
    ]);
  });

  it("returns no other classes and accepts an empty scope", async () => {
    for (const scope of [[], [classes[2]]]) {
      const sql = latestClassProgressSql(scope);
      expect((await db.query(sql.text, sql.values)).rows).toEqual([]);
    }
  });
});

it("같은 날의 같은 차시를 먼저 합친 뒤 최근 여섯 차시를 읽는다", async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE TABLE unit (id uuid PRIMARY KEY, section text NOT NULL);
      CREATE TABLE progress (
        id uuid PRIMARY KEY, class_id uuid NOT NULL, student_id uuid, unit_id uuid NOT NULL REFERENCES unit,
        recorded_at date NOT NULL, created_at timestamp NOT NULL, retired_at timestamp
      )`);
    const classId = randomUUID();
    const unit = randomUUID();
    const otherUnit = randomUUID();
    const newest = randomUUID();
    const sameDayOtherUnit = randomUUID();
    const records = [
      ...Array.from({ length: 6 }, (_, i) => ({
        id: randomUUID(),
        unit,
        date: "2026-12-17",
        created: `2026-12-17T0${i}:00:00`,
      })),
      { id: newest, unit, date: "2026-12-17", created: "2026-12-17T07:00:00" },
      {
        id: sameDayOtherUnit,
        unit: otherUnit,
        date: "2026-12-17",
        created: "2026-12-17T06:00:00",
      },
      ...[16, 15, 14, 13, 12].map((d) => ({
        id: randomUUID(),
        unit,
        date: `2026-12-${d}`,
        created: `2026-12-${d}T00:00:00`,
      })),
    ];
    await db.query("INSERT INTO unit VALUES ($1, '가능성'), ($2, '평균')", [
      unit,
      otherUnit,
    ]);
    for (const entry of records)
      await db.query(
        "INSERT INTO progress VALUES ($1, $2, NULL, $3, $4, $5, NULL)",
        [entry.id, classId, entry.unit, entry.date, entry.created],
      );
    await db.query(
      "INSERT INTO progress VALUES ($1, $2, $3, $4, '2026-12-18', '2026-12-18', NULL), ($5, $2, NULL, $4, '2026-12-18', '2026-12-18', '2026-12-18'), ($6, $7, NULL, $4, '2026-12-18', '2026-12-18', NULL)",
      [
        randomUUID(),
        classId,
        randomUUID(),
        unit,
        randomUUID(),
        randomUUID(),
        randomUUID(),
      ],
    );
    const sql = recentDistinctClassProgressSql(classId);
    const { rows } = await db.query<{
      id: string;
      recordedDate: string;
      title: string;
    }>(sql.text, sql.values);
    expect(rows.map(({ recordedDate }) => recordedDate)).toEqual([
      "2026-12-17",
      "2026-12-17",
      "2026-12-16",
      "2026-12-15",
      "2026-12-14",
      "2026-12-13",
    ]);
    expect(rows.slice(0, 2).map(({ id, title }) => ({ id, title }))).toEqual([
      { id: newest, title: "가능성" },
      { id: sameDayOtherUnit, title: "평균" },
    ]);
  } finally {
    await db.close();
  }
});
