// @vitest-environment node
import { Prisma } from "@prisma/client";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import {
  processLegacyEnginePage,
  recoverLegacyEngineIdentity,
} from "../../../scripts/db/enrich-legacy-engine-problem-metadata";
import type { SqlClient } from "../../../scripts/db/problem-actual-format";
import { prismaPgParameter } from "../helpers/prismaPglite";

const middle = {
  grade: "중1",
  chapter: "3. 방정식",
  section: "일차방정식의 활용(수)",
  externalId: "engine-mid:1-1|일차방정식의 활용|01|s20260827|v3|단답형",
  familyKey: "mid:1-1|일차방정식의 활용|01",
  questionType: "단답형",
};
const elementary = {
  grade: "초3",
  chapter: "1-1 덧셈과 뺄셈",
  section: "1-1-1 받아올림이 없는, 한 번 있는 (세 자리 수)+(세 자리 수)",
  questionType: "단답형",
};
const elemStock = {
  ...elementary,
  externalId: `engine-elem:${elementary.grade}|${elementary.chapter}|${elementary.section}|f01|단답형|s20261836`,
  familyKey: `elem:${elementary.grade}|${elementary.section}|01`,
};

it("recovers exact registered recipe identities from historical IDs without filling unstored facts", () => {
  const mid = recoverLegacyEngineIdentity(middle);
  expect(mid).toEqual({
    kind: "middle",
    typeKey: "1-1|일차방정식의 활용|01",
    typeLabel: expect.any(String),
    generation: {
      engine: "legacy-math",
      familyId: "1-1|일차방정식의 활용|01",
      seed: 20260827,
      variant: 3,
    },
  });
  expect(recoverLegacyEngineIdentity(elemStock)).toEqual({
    kind: "elementary",
    typeKey: elemStock.familyKey,
    generation: { engine: "legacy-math", familyId: "01", seed: 20261836 },
  });

  for (const invalid of [
    { ...middle, chapter: "2. 정수와 유리수" },
    { ...middle, section: `${middle.section} ` },
    { ...middle, externalId: `${middle.externalId}\n` },
    { ...middle, externalId: middle.externalId.replace("v3", "v03") },
    {
      ...middle,
      externalId: middle.externalId.replace("s20260827", "s9007199254740992"),
    },
    { ...middle, questionType: "객관식" },
    { ...middle, familyKey: "solo:00000000-0000-4000-8000-000000000001" },
    {
      ...middle,
      externalId: middle.externalId.replace("|01|", "|00|"),
      familyKey: middle.familyKey.replace("|01", "|00"),
    },
    {
      ...elemStock,
      externalId: elemStock.externalId.replace("|f01|단답형|", "|연산|"),
    },
    {
      ...elemStock,
      externalId: elemStock.externalId.replace("f01", "f999"),
      familyKey: elemStock.familyKey.replace(/01$/, "999"),
    },
  ])
    expect(recoverLegacyEngineIdentity(invalid)).toBeNull();
});

it("takes judge revision from the ID and leaves ambiguous combo subfamilies and native type keys open", () => {
  const judge = {
    grade: "중1",
    chapter: "2. 정수와 유리수",
    section: "유리수의 덧셈과 뺄셈",
    questionType: "객관식",
    familyKey: "mid:judge:중1|유리수의 덧셈과 뺄셈|calc-add2",
    externalId:
      "engine-mid-judge:중1|유리수의 덧셈과 뺄셈|calc-add2|r1|s20261008|v0|객관식",
  };
  expect(recoverLegacyEngineIdentity(judge)).toEqual({
    kind: "judge",
    typeKey: "중1|유리수의 덧셈과 뺄셈|calc-add2",
    typeLabel: expect.any(String),
    generation: {
      engine: "legacy-math",
      familyId: "calc-add2",
      familyVersion: "r1",
      seed: 20261008,
      variant: 0,
    },
  });
  expect(
    recoverLegacyEngineIdentity({
      ...judge,
      externalId: judge.externalId.replace("|r1|", "|r2|"),
    }),
  ).toBeNull();

  const combo = "중2|일차함수의 활용::중2|일차부등식의 풀이";
  expect(
    recoverLegacyEngineIdentity({
      grade: "중2",
      chapter: "4. 함수",
      section: "일차함수의 활용(속력, 도형, 기타)",
      questionType: "단답형",
      familyKey: `mid:${combo}`,
      externalId: `engine-mid-combo:${combo}|s20260827|v1|단답형`,
    }),
  ).toEqual({
    kind: "combo",
    typeKey: combo,
    generation: { engine: "legacy-math", seed: 20260827, variant: 1 },
  });

  const native = "e4-equilateral-audit-r1";
  expect(
    recoverLegacyEngineIdentity({
      grade: "초4",
      chapter: "2-2 삼각형",
      section: "2-2-3 정삼각형의 성질",
      questionType: "서술형",
      familyKey: `native-desc:${native}`,
      externalId: `engine-native-desc:${native}|s20261118|v0`,
    }),
  ).toEqual(
    // 2026-12-17 에 옮긴 뒤의 키(추론 갈래의 꼴)도 같은 정의로 읽는다
    recoverLegacyEngineIdentity({
      grade: "초4",
      chapter: "2-2 삼각형",
      section: "2-2-3 정삼각형의 성질",
      questionType: "서술형",
      familyKey: `reasoning:reasoning-g4-equilateral-audit-r1`,
      externalId: `engine-native-desc:${native}|s20261118|v0`,
    }),
  );
  expect(
    recoverLegacyEngineIdentity({
      grade: "초4",
      chapter: "2-2 삼각형",
      section: "2-2-3 정삼각형의 성질",
      questionType: "서술형",
      familyKey: `native-desc:${native}`,
      externalId: `engine-native-desc:${native}|s20261118|v0`,
    }),
  ).toEqual({
    kind: "native",
    typeLabel: "정삼각형 설계안의 길이·각 주장 검토",
    generation: {
      engine: "legacy-math",
      familyId: native,
      seed: 20261118,
      variant: 0,
    },
  });
});

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function sqlClient(db: Pick<PGlite, "query">): SqlClient {
  async function query(
    sql: Prisma.Sql | TemplateStringsArray,
    args: unknown[],
  ) {
    const statement = "text" in sql ? sql : Prisma.sql(sql, ...args);
    const params = statement.values.map(prismaPgParameter);
    return db.query(
      statement.text,
      params.map((param) => param.value),
      {
        paramTypes: params.map((param) => param.oid),
      },
    );
  }
  return {
    $queryRaw: async <T>(
      sql: Prisma.Sql | TemplateStringsArray,
      ...args: unknown[]
    ) => (await query(sql, args)).rows as T,
    $executeRaw: async (sql, ...args) =>
      (await query(sql, args)).affectedRows ?? 0,
  } as SqlClient;
}

it("audits read-only and enriches missing fields in eligible records only, across retries", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(`
      CREATE TYPE public.problem_pool AS ENUM ('shared', 'private');
      CREATE TABLE public.unit (id uuid PRIMARY KEY, grade text, chapter text, section text);
      CREATE TABLE public.problem (
        id uuid PRIMARY KEY, unit_id uuid REFERENCES public.unit, external_id text UNIQUE,
        family_key text, question_type text, pool public.problem_pool DEFAULT 'shared',
        review_status text DEFAULT 'approved', direct_use_allowed boolean DEFAULT true,
        source text DEFAULT 'manual'
      );
      INSERT INTO public.unit VALUES ('${id(1)}', '${middle.grade}', '${middle.chapter}', '${middle.section}');
    `);
    for (let index = 0; index < 10; index++) {
      await pg.query(
        "INSERT INTO public.problem (id, unit_id, external_id, family_key, question_type) VALUES ($1, $2, $3, $4, $5)",
        [
          id(index + 10),
          id(1),
          middle.externalId.replace("|v3|", `|v${index}|`),
          middle.familyKey,
          middle.questionType,
        ],
      );
    }
    await pg.exec(`
      UPDATE public.problem SET pool = 'private' WHERE id = '${id(15)}';
      UPDATE public.problem SET review_status = 'pending' WHERE id = '${id(16)}';
      UPDATE public.problem SET direct_use_allowed = false WHERE id = '${id(17)}';
      UPDATE public.problem SET source = 'past_exam' WHERE id = '${id(18)}';
      UPDATE public.problem SET family_key = 'solo:fixture' WHERE id = '${id(19)}';
    `);
    const audit = (hasTable: boolean) =>
      pg.transaction(async (tx) => {
        await tx.exec(
          "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY",
        );
        return processLegacyEnginePage(
          sqlClient(tx),
          "중1",
          null,
          50,
          hasTable,
        );
      });
    expect(await audit(false)).toMatchObject({
      scanned: 6,
      coverage: { middle: 5 },
      missingMetadata: 5,
      unmatched: 1,
      updated: 0,
    });
    await pg.exec(`
      CREATE TABLE public.problem_metadata (
        problem_id uuid PRIMARY KEY REFERENCES public.problem, schema_version int NOT NULL,
        content_domain text, ability_domain text, type_key text, provenance text NOT NULL,
        details jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
      );
      INSERT INTO public.problem_metadata VALUES
        ('${id(10)}', 1, 'change_relation', 'reasoning', NULL, 'existing_bank', '{"rubric":{"score":3},"generation":{"engineVersion":"prior","parameters":{"a":2}}}', '2000-01-01Z'),
        ('${id(11)}', 1, NULL, NULL, 'reviewed-type', 'existing_bank', '{"typeLabel":"reviewed label"}', '2000-01-01Z'),
        ('${id(12)}', 1, NULL, NULL, NULL, 'engine', '{}', '2000-01-01Z'),
        ('${id(13)}', 1, NULL, NULL, NULL, 'existing_bank', '{"generation":{"seed":2}}', '2000-01-01Z'),
        ('${id(15)}', 1, NULL, NULL, NULL, 'existing_bank', '{}', '2000-01-01Z'),
        ('${id(16)}', 1, NULL, NULL, NULL, 'existing_bank', '{}', '2000-01-01Z'),
        ('${id(17)}', 1, NULL, NULL, NULL, 'existing_bank', '{}', '2000-01-01Z'),
        ('${id(18)}', 1, NULL, NULL, NULL, 'existing_bank', '{}', '2000-01-01Z'),
        ('${id(19)}', 1, NULL, NULL, NULL, 'existing_bank', '{}', '2000-01-01Z');
    `);
    expect(await audit(true)).toMatchObject({
      scanned: 6,
      missingMetadata: 1,
      protectedMetadata: 1,
      conflicts: 1,
      enrichable: 2,
      updated: 0,
    });
    const readMetadata = async () =>
      (
        await pg.query(
          "SELECT * FROM public.problem_metadata ORDER BY problem_id",
        )
      ).rows;
    const before = await readMetadata();
    const applyPage = (cursor: string | null) =>
      pg.transaction(async (tx) => {
        await tx.exec("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
        return processLegacyEnginePage(
          sqlClient(tx),
          "중1",
          cursor,
          1,
          true,
          true,
        );
      });
    const apply = async () => {
      let updated = 0;
      let cursor: string | null = null;
      do {
        const batch = await applyPage(cursor);
        updated += batch.updated;
        cursor = batch.nextCursor;
      } while (cursor !== null);
      return updated;
    };
    expect(await apply()).toBe(2);
    const after = await readMetadata();
    expect(after[0]).toMatchObject({
      provenance: "existing_bank",
      content_domain: "change_relation",
      ability_domain: "reasoning",
      type_key: "1-1|일차방정식의 활용|01",
      details: {
        rubric: { score: 3 },
        generation: {
          engine: "legacy-math",
          variant: 0,
          engineVersion: "prior",
          parameters: { a: 2 },
        },
      },
    });
    expect(after[1]).toMatchObject({
      type_key: "reviewed-type",
      details: { typeLabel: "reviewed label", generation: { variant: 1 } },
    });
    expect(after.slice(2)).toEqual(before.slice(2));
    expect(await apply()).toBe(0);
    expect(await readMetadata()).toEqual(after);
    expect(await audit(true)).toMatchObject({
      enrichable: 0,
      complete: 2,
      conflicts: 1,
    });
  } finally {
    await pg.close();
  }
});
