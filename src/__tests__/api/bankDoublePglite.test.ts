// @vitest-environment node
/**
 * 문제은행 대량 보강의 적재 경로 — 저장소의 마이그레이션 · 트리거 전부가 선 PGlite 에서 돈다.
 * `BANK_DOUBLE_OUT` · `BANK_DOUBLE_UNITS` 를 주면 실제로 준비한 묶음을 그대로 싣는다(운영 DB 는 안 부른다).
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  existingKeys,
  freshStems,
  itemOf,
  stockedFamilies,
  type Unit,
} from "../../../scripts/qa/bank/double/candidates";
import { allocate } from "../../../scripts/qa/bank/double/allocate";
import {
  checkedEquationCount,
  solutionEquationErrors,
} from "../../../scripts/qa/bank/double/equations";
import {
  lostTilde,
  printedErrors,
  sha,
  unusualNotation,
  wrongParticles,
} from "../../../scripts/qa/bank/double/keys";
import { toRow, type BatchRow } from "../../../scripts/qa/bank/double/prepare";
import {
  approveVerified,
  BatchConflict,
  insertPending,
  inspectBatch,
  parseBatch,
  withdrawBatch,
  type Host,
} from "../../../scripts/qa/bank/double/store";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";

vi.mock("server-only", () => ({}));

let pg: Db;
let units: Unit[];
let host: Host;
let rows: BatchRow[];
let failOn: RegExp | null = null;

function adapter(client: Pick<Db, "query">) {
  const run = (q: Prisma.Sql | TemplateStringsArray, ...values: unknown[]) => {
    const sql = "raw" in q ? Prisma.sql(q, ...values) : q;
    if (failOn?.test(sql.text)) throw new Error("끊김");
    return bindPrismaPglite(client).query(sql.text, sql.values);
  };
  return { $queryRaw: run, $executeRaw: run };
}
const one = async (sql: string) =>
  (await pg.query<Record<string, unknown>>(sql)).rows[0]!;

beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  const real = process.env.BANK_DOUBLE_UNITS;
  const ids = real
    ? new Map(
        (JSON.parse(readFileSync(real, "utf8")) as Unit[]).map((u) => [
          `${u.grade}|${u.chapter}|${u.section}`,
          u.id,
        ]),
      )
    : null;
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
     SELECT coalesce(id, gen_random_uuid()), grade, chapter, section, "orderIndex", prefix
     FROM jsonb_to_recordset($1::jsonb) AS u(id uuid, grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [
      JSON.stringify(
        buildUnitCodePrefixes(CURRICULUM_UNITS).map((u) => ({
          ...u,
          id: ids?.get(`${u.grade}|${u.chapter}|${u.section}`) ?? null,
        })),
      ),
    ],
  );
  units = (
    await pg.query<Unit>(
      "SELECT id::text, grade, chapter, section, order_index FROM unit",
    )
  ).rows;
  host = {
    ...adapter(pg),
    $transaction: (work: (tx: never) => Promise<unknown>) =>
      pg.transaction((tx) => work(adapter(tx) as never)),
  } as unknown as Host;

  // 학년마다 그림 없는 유형 셋 — 형식을 번갈아 낸다.
  const all = stockedFamilies(units, {
    has: () => true,
  } as unknown as Set<string>).families;
  const known = existingKeys([]);
  const taken = new Set<string>();
  rows = [];
  for (const grade of ["초3", "초4", "초5", "초6", "중1", "중2", "중3"]) {
    let kept = 0;
    for (const family of all.filter((f) => f.unit.grade === grade)) {
      const { stems } = freshStems(family, known, taken, 4);
      if (kept >= 3 || stems.length < 4 || stems.some((s) => s.figureSpec))
        continue;
      kept += 1;
      stems.forEach((stem, i) => {
        const item = itemOf(stem, i % 2 ? "객관식" : "단답형");
        if (item) rows.push(toRow(item, null));
      });
    }
  }
}, 120_000);
afterAll(() => pg?.close());

describe("적재 경로", () => {
  it("새 행만 pending 으로 넣고, 되읽어 맞은 묶음만 승인하며, 다시 돌려도 그대로다", async () => {
    expect(rows.length).toBeGreaterThan(60);
    const unitId = rows[0]!.unitId;
    await pg.query(
      `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, content, answer, review_status, updated_at)
       VALUES (gen_random_uuid(), $1, 'manual', '기본', '계산', '옛 문항', '$1$', 'approved', now())`,
      [unitId],
    );
    const old =
      "SELECT md5(p::text) h FROM problem p WHERE content = '옛 문항'";
    const before = (await one(old)).h;

    expect(await inspectBatch(host, rows)).toEqual({
      toInsert: rows.length,
      pending: 0,
      approved: 0,
    });
    expect(await insertPending(host, rows)).toEqual({ inserted: rows.length });
    expect(await inspectBatch(host, rows)).toMatchObject({
      toInsert: 0,
      pending: rows.length,
    });
    expect(await approveVerified(host, rows)).toEqual({
      approved: rows.length,
      already: 0,
    });
    expect(await insertPending(host, rows)).toEqual({ inserted: 0 });
    expect(await approveVerified(host, rows)).toEqual({
      approved: 0,
      already: rows.length,
    });

    expect(
      await one(`SELECT count(*)::int n, count(DISTINCT problem_code)::int codes,
        count(*) FILTER (WHERE actual_format IS NULL)::int unformatted FROM problem WHERE external_id LIKE 'engine-%'`),
    ).toEqual({ n: rows.length, codes: rows.length, unformatted: 0 });
    expect((await one(old)).h).toBe(before);

    expect(await withdrawBatch(host, rows)).toBe(rows.length);
    expect(await approveVerified(host, rows)).toEqual({
      approved: rows.length,
      already: 0,
    });
  });

  it("승인 앞에서 끊기면 pending 으로 남고, 다시 돌리면 이어서 끝난다", async () => {
    await pg.query("DELETE FROM problem WHERE external_id LIKE 'engine-%'");
    await insertPending(host, rows);
    failOn = /UPDATE public\.problem/;
    await expect(approveVerified(host, rows)).rejects.toThrow("끊김");
    failOn = null;
    expect(await inspectBatch(host, rows)).toEqual({
      toInsert: 0,
      pending: rows.length,
      approved: 0,
    });
    expect(await insertPending(host, rows)).toEqual({ inserted: 0 });
    expect(await approveVerified(host, rows)).toEqual({
      approved: rows.length,
      already: 0,
    });
  });

  it("부가 정보를 넣다 끊기면 문항도 한 행 안 남는다", async () => {
    await pg.query("DELETE FROM problem WHERE external_id LIKE 'engine-%'");
    failOn = /INSERT INTO public\.problem_metadata/;
    await expect(insertPending(host, rows)).rejects.toThrow("끊김");
    failOn = null;
    expect(
      (
        await one(
          "SELECT count(*)::int n FROM problem WHERE external_id LIKE 'engine-%'",
        )
      ).n,
    ).toBe(0);
  });

  it("같은 본문 · 정답이 이미 있거나 저장된 값이 달라졌으면 묶음 전체를 멈춘다", async () => {
    const [first] = rows;
    await pg.query(
      `INSERT INTO problem (id, unit_id, source, difficulty, problem_type, content, answer, updated_at)
       VALUES (gen_random_uuid(), $1, 'manual', '기본', '계산', $2, $3, now())`,
      [first!.unitId, first!.content, first!.answer],
    );
    await expect(insertPending(host, rows)).rejects.toThrow(BatchConflict);
    await pg.query("DELETE FROM problem WHERE content = $1", [first!.content]);
    await insertPending(host, rows);
    await pg.query("UPDATE problem SET answer = '$999$' WHERE id = $1", [
      first!.id,
    ]);
    await expect(approveVerified(host, rows)).rejects.toThrow(BatchConflict);
    expect(
      (
        await one(
          "SELECT count(*)::int n FROM problem WHERE review_status = 'approved' AND external_id LIKE 'engine-%'",
        )
      ).n,
    ).toBe(0);
    await pg.query("DELETE FROM problem WHERE external_id LIKE 'engine-%'");
  });

  it("파일의 바이트나 행이 바뀌면 싣기 전에 거절한다", () => {
    const text = `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`;
    expect(parseBatch(text, sha(text))).toHaveLength(rows.length);
    expect(() => parseBatch(text, sha("다른 파일"))).toThrow(BatchConflict);
    const edited = text.replace('"solution":"', '"solution":"몰래 ');
    expect(() => parseBatch(edited, sha(edited))).toThrow(BatchConflict);
  });

  const out = process.env.BANK_DOUBLE_OUT;
  it.skipIf(!out)(
    "준비한 실제 묶음을 그대로 싣고 승인한다",
    async () => {
      const names = readdirSync(path.join(out!, "batches"))
        .sort()
        .slice(0, Number(process.env.BANK_DOUBLE_BATCHES ?? 2));
      let total = 0;
      for (const name of names) {
        const text = gunzipSync(
          readFileSync(path.join(out!, "batches", name)),
        ).toString("utf8");
        const batch = parseBatch(text, sha(text));
        // 운영에는 통계가 있다. 여기서는 표가 빈 채로 시작하므로 가끔 세어 준다.
        if (names.indexOf(name) % 10 === 0) await pg.exec("ANALYZE");
        const t = Date.now();
        expect(await insertPending(host, batch)).toEqual({
          inserted: batch.length,
        });
        expect(await approveVerified(host, batch)).toEqual({
          approved: batch.length,
          already: 0,
        });
        total += batch.length;
        console.log(`${name} ${batch.length}행 ${Date.now() - t}ms`);
      }
      expect(total).toBeGreaterThan(0);
    },
    300_000,
  );
});

describe("고르기와 검사", () => {
  it("배분은 합을 지키고, 여유가 있으면 모든 셀을 10 이상으로 올린다", () => {
    const cells = [
      { key: "a", grade: "초3", current: 2, capacity: 50 },
      { key: "b", grade: "초3", current: 60, capacity: 90 },
      { key: "c", grade: "초4", current: 40, capacity: 5 },
      { key: "d", grade: "초4", current: 30, capacity: 90 },
    ];
    const add = allocate(cells, 132);
    expect([...add.values()].reduce((a, b) => a + b, 0)).toBe(132);
    expect(add.get("a")).toBeGreaterThanOrEqual(8);
    expect(add.get("c")).toBe(5);
    for (const c of cells)
      expect(add.get(c.key)).toBeLessThanOrEqual(c.capacity);
  });

  it("풀이의 틀린 등식을 잡고, 못 읽는 것은 틀렸다고 하지 않는다", () => {
    expect(
      solutionEquationErrors("$2\\frac{1}{3}+\\frac{2}{3}=3$이고 $12\\div4=3$"),
    ).toEqual([]);
    expect(checkedEquationCount("$2\\frac{1}{3}+\\frac{2}{3}=3$")).toBe(1);
    expect(solutionEquationErrors("$7\\times8=54$")).toEqual(["7\\times8=54"]);
    expect(
      solutionEquationErrors(
        "$17\\div5=3\\cdots2$, $x=3$, $\\sqrt{8}=2\\times1.414$",
      ),
    ).toEqual([]);
  });

  it("조판에서 사라지는 물결표만 잡는다", () => {
    expect(lostTilde('<g data-label="10 ~ 20">')).toBe(true);
    expect(lostTilde('<text data-mj="0이상~10미만">')).toBe(false);
  });

  it("교재에 안 쓰는 표기를 잡고, 정상 표기는 두어 본다", () => {
    const bad = (choice: string) =>
      unusualNotation(`값은? ① ${choice} ② $7$`, "②");
    expect(bad("$0x+40$")).toEqual(["unit-coefficient"]);
    expect(bad("$1\\sqrt{10}$")).toEqual(["unit-coefficient"]);
    expect(bad("$x^1+3$")).toEqual(["unit-exponent"]);
    expect(bad("$18,\\ 18$")).toEqual(["repeated-in-choice"]);
    expect(unusualNotation("무게가 $54 kg$이다.", "$3$")).toEqual([
      "italic-unit",
    ]);
    for (const ok of [
      "$10x+21y$",
      "$9,\\ 18$",
      "$x^{10}$",
      "$1\\,\\mathrm{cm}$",
      "$0.1$",
      "$\\frac{1}{2}a$",
    ])
      expect(bad(ok)).toEqual([]);
  });

  it("받침과 안 맞는 조사만 잡는다", () => {
    expect(wrongParticles("증가은 양의 부호, 카드을 뒤집는다")).toEqual([
      "증가은",
      "카드을",
    ]);
    expect(
      wrongParticles(
        "점을 이은 선분을 그은 뒤 물을 부을 때, 가을 마을 작은 값은",
      ),
    ).toEqual([]);
  });

  it("정답 번호가 가리키는 보기가 엔진의 값과 다르면 버린다", () => {
    const mc = rows.find((r) => r.questionType === "객관식")!;
    const look = { ...mc, hasFigure: false };
    expect(printedErrors({ ...look, choiceValue: null })).toEqual([]);
    expect(printedErrors({ ...look, choiceValue: "없는 값" })).toContain(
      "choice-answer",
    );
    expect(
      printedErrors({
        ...look,
        choiceValue: null,
        content: `다음 그림을 보고 답하시오. ${mc.content}`,
      }),
    ).toContain("figure-missing");
  });
});
