// @vitest-environment node
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import {
  classifyFact,
  formatInputDigest,
  formatRuleVersion,
  MIGRATION_PATH,
  type FormatRow,
} from "../../../scripts/db/problem-actual-format";
import { bindPrismaPglite } from "../helpers/prismaPglite";

const version =
  "format-v1:4632f77465ca858a791672c825a804480e00b4a52a045445fb2dfa2dcea3defa";
const sample = {
  content: "문제\r\n ",
  answer: "②",
  questionType: "객관식",
  problemType: "개념",
  familyKey: "mid:1",
  questionGroupKey: null,
};

it("배포된 분류기 판과 원문 지문을 고정한다", () => {
  expect(formatRuleVersion()).toBe(version);
  expect(ACTUAL_FORMAT_VERSION).toBe(version);
  expect(formatInputDigest(sample)).toBe(
    "ce485f8fb29c7e27cbd521ef09cfcfbddc2cfac2a325424808aa3742e07815d1",
  );
});

it("생성, 해설만 변경, 본문 수정과 묶음 키 변경을 한 거래에서 최종 행 기준으로 판정한다", async () => {
  const { withActualFormat, refreshActualFormats } =
    await import("@/lib/problem/writeActualFormat");
  const pg = new PGlite();
  try {
    await pg.exec(`CREATE TABLE problem(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), pool text, unit_id uuid,
      source_material_id uuid,problem_code text,question_number integer, content text,answer text,
      solution text,question_type text,problem_type text,family_key text,question_group_key text,
      source text,difficulty text,origin_problem_id uuid,figure_svg text,figure_urls text[],figure_dims int[],
      figure_source_mm float8[],choice_figure_index int[],figure_source text,external_id text);`);
    const ddl = readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    );
    await pg.exec(
      ddl.slice(
        ddl.indexOf(
          "CREATE FUNCTION public.invalidate_problem_question_group_key()",
        ),
        ddl.indexOf("REVOKE ALL ON FUNCTION"),
      ) +
        ddl.slice(
          ddl.indexOf("CREATE TRIGGER problem_question_group_invalidate"),
          ddl.lastIndexOf("COMMIT;"),
        ),
    );
    await pg.exec(readFileSync(MIGRATION_PATH, "utf8"));
    await pg.exec(
      "ALTER TABLE problem ADD COLUMN updated_at timestamp DEFAULT '2001-01-01'",
    );
    await pg.transaction(async (tx) => {
      const client = bindPrismaPglite(tx);
      const row = withActualFormat({
        ...sample,
        familyKey: null,
        questionGroupKey: "old",
      });
      expect(row.familyKey).toMatch(/^solo:/);
      const [inserted] = await client.query<{ id: string }>(
        `INSERT INTO problem(content,answer,question_type,problem_type,family_key,question_group_key,actual_format,actual_format_version,actual_format_digest)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [
          row.content,
          row.answer,
          row.questionType,
          row.problemType,
          row.familyKey,
          row.questionGroupKey,
          row.actualFormat,
          row.actualFormatVersion,
          row.actualFormatDigest,
        ],
      );
      const { id } = inserted!;
      const read = async () =>
        (
          await client.query<FormatRow>(`SELECT id, content, answer, question_type AS "questionType",problem_type AS "problemType",family_key AS "familyKey",question_group_key AS "questionGroupKey",
        actual_format AS "actualFormat",actual_format_version AS "actualFormatVersion",actual_format_digest AS "actualFormatDigest" FROM problem`)
        )[0]!;
      const check = async () => {
        const stored = await read();
        expect(stored).toMatchObject(classifyFact(stored, version));
      };
      await check();
      for (const field of [
        "choice_figure_index",
        "figure_dims",
        "figure_source_mm",
        "figure_urls",
      ]) {
        await tx.query("UPDATE problem SET question_group_key='old'");
        await refreshActualFormats(client, [id]);
        await tx.query("UPDATE problem SET " + field + "='{1}'");
        expect(await read()).toMatchObject({
          questionGroupKey: null,
          actualFormat: null,
          actualFormatVersion: null,
          actualFormatDigest: null,
        });
        await refreshActualFormats(client, [id]);
        await check();
      }
      await tx.query("UPDATE problem SET question_group_key='old'");
      await refreshActualFormats(client, [id]);
      await tx.query("UPDATE problem SET solution='풀이'");
      expect(await read()).toMatchObject({
        questionGroupKey: null,
        actualFormat: null,
      });
      await refreshActualFormats(client, [id]);
      await check();
      await tx.query(
        "UPDATE problem SET content='다른 글', answer='1', question_type='단답형'",
      );
      await tx.query("UPDATE problem SET question_group_key='새 키'");
      expect((await read()).actualFormat).toBeNull();
      await refreshActualFormats(client, [id]);
      await check();
    });
    const { fillMissingActualFormats } =
      await import("@/lib/problem/writeActualFormat");
    const { parseBackfillArgs } =
      await import("../../../scripts/db/backfill-problem-actual-format");
    expect(parseBackfillArgs(["--missing-only"], {})).toMatchObject({
      apply: false,
      batchSize: 200,
      missingOnly: true,
    });
    expect(
      parseBackfillArgs(["--missing-only", "--batch-size", "500"], {})
        .batchSize,
    ).toBe(200);
    const host = {
      transaction: <T>(
        work: (
          tx: Pick<ReturnType<typeof bindPrismaPglite>, "query">,
        ) => Promise<T>,
      ) => pg.transaction((tx) => work(bindPrismaPglite(tx))),
    };
    const ids = (
      await pg.query<{ id: string }>(
        "INSERT INTO problem(content,answer,question_type) SELECT 'x','1','단답형' FROM generate_series(1,405) RETURNING id",
      )
    ).rows.map((r) => r.id);
    let runs = 0;
    const broken = {
      ...host,
      transaction: async <T>(
        work: (
          tx: Pick<ReturnType<typeof bindPrismaPglite>, "query">,
        ) => Promise<T>,
      ) => {
        if (++runs === 2) throw new Error("잠금 시간 초과");
        return host.transaction(work);
      },
    };
    const count = async () =>
      Number(
        (
          await pg.query<{ n: number }>(
            "SELECT count(*)::int AS n FROM problem WHERE actual_format IS NULL",
          )
        ).rows[0].n,
      );
    await fillMissingActualFormats(broken, ids);
    expect(runs).toBe(3);
    expect(await count()).toBe(200);
    await pg.exec("UPDATE problem SET answer='2' WHERE actual_format IS NULL");
    await fillMissingActualFormats(host, ids);
    expect(await count()).toBe(0);
    expect(
      (
        await pg.query(
          "select count(*)::int as n from problem where answer='2' AND actual_format_digest=$1",
          [
            formatInputDigest({
              ...sample,
              content: "x",
              answer: "2",
              problemType: null,
              familyKey: null,
              questionType: "단답형",
            }),
          ],
        )
      ).rows,
    ).toEqual([{ n: 200 }]);
    await pg.query(
      "UPDATE problem SET actual_format_digest=repeat('a',64) WHERE id=$1",
      [ids[0]],
    );
    await fillMissingActualFormats(host, ids);
    expect(
      (
        await pg.query("SELECT actual_format_digest FROM problem WHERE id=$1", [
          ids[0],
        ])
      ).rows[0],
    ).toEqual({ actual_format_digest: "a".repeat(64) });
    await pg.query("TRUNCATE TABLE problem");
    await pg.query(
      "INSERT INTO problem(content,answer,question_type) VALUES('다른 글','1','단답형')",
    );
    for (const [file, field] of [
      ["scripts/qa/apply-ambiguous-answers.ts", "answer"],
      ["scripts/qa/apply-hwp-rescue.ts", "content"],
    ] as const) {
      const sql = readFileSync(file, "utf8").match(
        /\x60(UPDATE problem SET [^\x60]+)\x60/,
      )?.[1];
      expect(sql).toContain(
        "UPDATE problem SET " +
          field +
          " = $1 WHERE id = $2::uuid AND " +
          field +
          " = $3",
      );
      const [base] = (
        await pg.query<{ id: string; original: string }>(
          `select id,${field} as original from problem`,
        )
      ).rows;
      for (const [to, from] of [
        ["수정", base!.original],
        [base!.original, "수정"],
      ]) {
        expect((await pg.query(sql!, [to, base!.id, from])).affectedRows).toBe(
          1,
        );
        await fillMissingActualFormats(host, [base!.id]);
        expect(
          (
            await pg.query(
              "SELECT updated_at='2001-01-01' AS same FROM problem",
            )
          ).rows,
        ).toEqual([{ same: true }]);
      }
    }
    await expect(
      pg.transaction(async (tx) => {
        await tx.query(
          "UPDATE problem SET content='되돌릴 글',answer='①',question_type='객관식'",
        );
        await tx.query("UPDATE problem SET question_group_key=$1", [
          "q:v1:" + "a".repeat(64),
        ]);
        await refreshActualFormats(
          bindPrismaPglite(tx),
          (await tx.query<{ id: string }>("SELECT id FROM problem")).rows.map(
            (r) => r.id,
          ),
        );
      }),
    ).rejects.toThrow("FORMAT_EVIDENCE_MISMATCH");
    expect((await pg.query("SELECT content FROM problem")).rows).toEqual([
      { content: "다른 글" },
    ]);
  } finally {
    await pg.close();
  }
}, 120000);
