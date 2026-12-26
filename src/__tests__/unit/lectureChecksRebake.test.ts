// @vitest-environment node
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { assignEdition } from "../../../scripts/lecture-pilot/extract-checks.mjs";
import {
  bankColumns,
  projectQuestion,
  sourceSchema,
} from "../../../scripts/import/lectureChecks/projection";
import {
  carryReview,
  rebakeLecture,
  type RawLecture,
} from "../../../scripts/import/lectureChecks/rebakeFigures";
import { replaceLectureEditions } from "../../../scripts/import/lectureChecks/replaceEdition";
import type { LectureBatch } from "../../../scripts/import/lectureChecks/source";
import { stripCornerJoins } from "../../../scripts/qa/scan-redraw/rebake";
import { openTextbookDb, type Db } from "../helpers/textbookPglite";
import {
  insertBankProblem,
  pgliteTextbookDb,
} from "../helpers/textbookServerWorld";

const ID = "m2-6-2-similar-triangles";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const current = (): RawLecture =>
  JSON.parse(readFileSync(`scripts/lecture-pilot/checks/${ID}.json`, "utf8"));
const figure = (file: RawLecture) => file.problems[2].figures[0];

/** 모서리 이음이 생기기 전 엔진으로 구운 판. 지금 원천에서 이음 조각만 떼어 만든다. */
function beforeJoins() {
  const file = current();
  const f = figure(file);
  f.svg = stripCornerJoins(f.svg).svg;
  f.sha256 = digest(f.svg);
  assignEdition(file);
  return file;
}
const render = () => {
  const { svg, sha256 } = figure(current());
  return { svg, sha256 };
};

describe("엔진이 바뀐 뒤 강의 그림 다시 굽기", () => {
  it("모서리 이음만 다른 그림은 바꾸고 판 번호와 적재 키를 함께 맞춘다", () => {
    const old = beforeJoins();
    const { file, changed, blocked } = rebakeLecture(old, render);
    expect(blocked).toEqual([]);
    expect(changed).toEqual([figure(old).id]);
    expect(file).toEqual(current());
    expect(file.editionRevision).not.toBe(old.editionRevision);
    // 넘겨받은 원본은 고치지 않는다.
    expect(old).toEqual(beforeJoins());
  });

  it("같은 바이트면 아무것도 바꾸지 않는다", () => {
    const { file, changed, blocked } = rebakeLecture(current(), render);
    expect([changed, blocked]).toEqual([[], []]);
    expect(file).toEqual(current());
  });

  it("이음 말고 다른 것이 달라지면 바꾸지 않고 멈출 목록에 남긴다", () => {
    const old = beforeJoins();
    const { file, changed, blocked } = rebakeLecture(old, () => {
      const svg = render().svg.replace(/x1="[^"]+"/, 'x1="1"');
      return { svg, sha256: digest(svg) };
    });
    expect(changed).toEqual([]);
    expect(blocked).toEqual([figure(old).id]);
    expect(file).toEqual(old);
  });

  it("검수 기록은 옛 판을 승인한 것일 때만 까닭을 적어 새 판으로 잇는다", () => {
    const review = {
      lectureId: ID,
      status: "approved",
      reviewedBy: "검수자",
      reviewedEditionRevision: "a".repeat(64),
    };
    const next = carryReview(review, "a".repeat(64), "b".repeat(64));
    expect(next.reviewedEditionRevision).toBe("b".repeat(64));
    expect(next.reviewedBy).toMatch(/^검수자 · .*모서리 이음.*a{12}/);
    expect(() => carryReview(review, "c".repeat(64), "b".repeat(64))).toThrow(
      /검수/,
    );
  });
});

describe("운영 행을 그 자리에서 새 판으로 옮기기", () => {
  let pg: Db;
  let unitId: string;
  const rowsOf = (raw: RawLecture) => {
    const file = sourceSchema.parse(raw);
    return file.problems.map((q) => projectQuestion(file, q).row);
  };
  const batch = () => {
    const file = sourceSchema.parse(current());
    return {
      lectures: [
        {
          ...file.lecture,
          editionRevision: file.editionRevision,
          approved: true,
          presentation: false,
          rows: rowsOf(current()),
        },
      ],
    } as unknown as LectureBatch;
  };
  const run = (apply = false) =>
    replaceLectureEditions(pgliteTextbookDb(pg), batch(), { apply });
  const bank = async () =>
    (
      await pg.query<Record<string, unknown> & { id: string }>(
        "SELECT * FROM problem WHERE external_id LIKE 'lecture:%' ORDER BY question_number",
      )
    ).rows;
  async function seedOld() {
    await pg.exec("DELETE FROM problem; DELETE FROM problem_family;");
    const names = bankColumns
      .filter((name) => name !== "question_group_key")
      .join(", ");
    await pg.query(
      `INSERT INTO problem (id, ${names}, updated_at)
       SELECT gen_random_uuid(), ${names}, '2026-12-13' FROM jsonb_populate_recordset(NULL::problem, $1::jsonb)`,
      [
        JSON.stringify(
          rowsOf(beforeJoins()).map((row) => ({ ...row, unit_id: unitId })),
        ),
      ],
    );
  }
  const families = async () =>
    (
      await pg.query(
        "SELECT family_key, family_code, next_seq FROM problem_family WHERE family_key LIKE 'lecture:%' ORDER BY family_code",
      )
    ).rows;

  beforeAll(async () => {
    vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
    pg = await openTextbookDb();
    await pg.exec(
      readFileSync(
        "supabase/migrations/20261018063016_question_group_identity.sql",
        "utf8",
      ),
    );
    unitId = randomUUID();
    const { unitCode, grade, chapter, section } = current().lecture;
    await pg.query(
      "INSERT INTO unit(id,grade,chapter,section,order_index,problem_code_prefix) VALUES ($1,$2,$3,$4,1,$5)",
      [unitId, grade, chapter, section, unitCode],
    );
  }, 120_000);
  afterAll(async () => {
    vi.unstubAllEnvs();
    await pg?.close();
  });
  beforeEach(seedOld);

  it("드라이런은 세기만 하고, 적용하면 행 번호와 문항 코드를 지킨 채 판만 옮긴다", async () => {
    const before = await bank();
    const codes = await families();
    expect(await run()).toEqual({
      lectures: [ID],
      rows: 3,
      figures: 1,
      updated: 0,
    });
    expect(await bank()).toEqual(before);

    expect(await run(true)).toEqual({
      lectures: [ID],
      rows: 3,
      figures: 1,
      updated: 3,
    });
    const after = await bank();
    const target = rowsOf(current());
    for (const [i, row] of after.entries()) {
      expect(row).toMatchObject({ ...target[i], unit_id: unitId });
      expect(row.actual_format_digest).toMatch(/^[a-f0-9]{64}$/);
      const moved = new Set([
        "external_id",
        "family_key",
        "figure_svg",
        "updated_at",
        "actual_format",
        "actual_format_version",
        "actual_format_digest",
      ]);
      for (const name of Object.keys(row))
        if (!moved.has(name)) expect(row[name], name).toEqual(before[i][name]);
    }
    expect(await families()).toEqual(
      codes.map((row, i) => ({
        ...(row as object),
        family_key: target[i].family_key,
      })),
    );
    expect(await run(true)).toEqual({
      lectures: [],
      rows: 0,
      figures: 0,
      updated: 0,
    });
  });

  it("그림의 이음 말고 다른 칸이 다르면 한 행도 고치지 않는다", async () => {
    for (const [sql, reason] of [
      [
        "UPDATE problem SET answer = '다른 답' WHERE question_number = 2",
        /2번 · answer 칸/,
      ],
      [
        "UPDATE problem SET figure_svg = replace(figure_svg, 'viewBox', 'viewbox') WHERE question_number = 3",
        /3번 · 그림이 모서리 이음 말고도/,
      ],
      ["DELETE FROM problem WHERE question_number = 1", /빠졌거나 판이 섞/],
      [
        `UPDATE problem SET external_id = 'lecture:${ID}:1:${"f".repeat(24)}' WHERE question_number = 1`,
        /빠졌거나 판이 섞/,
      ],
      [
        "UPDATE problem_family SET family_key = 'lecture:other' WHERE family_key LIKE '%:2:%'",
        /문항 3 · 문항류 2 · 대상 3/,
      ],
    ] as const) {
      await seedOld();
      await pg.exec(sql);
      const before = [await bank(), await families()];
      await expect(run(true), sql).rejects.toThrow(reason);
      expect([await bank(), await families()]).toEqual(before);
    }
  });

  it("다른 표가 이미 가리키는 문항은 고치지 않고 어느 표인지 알린다", async () => {
    const [row] = await bank();
    const child = await insertBankProblem(pg, unitId, {
      content: "변형",
      answer: "1",
    });
    await pg.query("UPDATE problem SET origin_problem_id = $1 WHERE id = $2", [
      row.id,
      child.id,
    ]);
    const before = await bank();
    await expect(run(true)).rejects.toThrow(/problem\.origin_problem_id 1/);
    expect(await bank()).toEqual(before);
  });

  it("허용값이 없으면 적용하지 않는다", async () => {
    vi.stubEnv("ALLOW_SHARED_IMPORT", "");
    try {
      await expect(run(true)).rejects.toThrow(/ALLOW_SHARED_IMPORT/);
    } finally {
      vi.stubEnv("ALLOW_SHARED_IMPORT", "1");
    }
  });
});
