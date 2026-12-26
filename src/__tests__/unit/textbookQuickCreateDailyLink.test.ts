// @vitest-environment node
/**
 * 교재 만들기 «일일테스트 연계»(원장님 2026-12-26) — 켜면 차시마다
 *   ① 그 차시 일일테스트의 다섯 유형을 교재 문항에 하나씩(고른 문항 수 안에서, 자리 차례 앞에서부터) 담고
 *   ② 시험지 문항(네 회차 · 같은 문항의 다른 형식)은 뺀다
 *   ③ 세트가 없는 차시는 지금과 같다.
 * 끄면(기본) 요청 · 판본 설정에 칸이 생기지 않는다.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  quickCreateInputSchema,
  type QuickCreateComponents,
  type QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import { textbookConfigSchema } from "@/contracts/textbookExchange.contract";
import {
  createQuickTextbook,
  quickCreateSemester,
  type QuickCreateDependencies,
} from "@/lib/textbook/server/quickCreate";
import {
  selectLessonProblems,
  type LessonProblem,
} from "@/lib/textbook/server/quickCreate/variety";
import type { TextbookActor } from "@/lib/textbook/access";
import type { TextbookDb } from "@/lib/textbook/server/sql";
import { openTextbookDb, type Db } from "../helpers/textbookPglite";
import {
  insertBankProblem,
  insertTeacher,
  pgliteTextbookDb,
} from "../helpers/textbookServerWorld";

// 낱말이 다르면 서로 다른 문항(숫자만 바꾼 것은 같은 꼴로 읽힌다)
const WORDS = [
  "사과",
  "포도",
  "자두",
  "딸기",
  "참외",
  "수박",
  "앵두",
  "살구",
  "모과",
  "유자",
  "대추",
  "석류",
  "다래",
  "머루",
  "오디",
  "보리",
  "기장",
  "수수",
  "율무",
  "녹두",
];

// ─────────────────────── 고르기(순수 함수) ───────────────────────
function row(
  id: string,
  content: string,
  extra: Partial<LessonProblem> = {},
): LessonProblem {
  return {
    id,
    unitId: "unit",
    content,
    familyKey: `mid:${id}`,
    difficulty: "기본",
    problemType: "개념",
    questionType: "단답형",
    answer: "3",
    solution: "풀이",
    ...extra,
  };
}
const fillers = WORDS.slice(0, 10).map((word, i) =>
  row(`f${i}`, `${word}의 수를 구하시오.`),
);
// 일일테스트 유형 다섯 — 교재 난이도(기본 · 응용) 밖의 것도 있다
const setRows = [
  row("s1", "넓이를 구하시오.", { familyKey: "mid:set-1" }),
  row("s1b", "둘레를 구하시오.", {
    familyKey: "mid:set-1",
    difficulty: "응용",
  }),
  row("s2", "부피를 구하시오.", { familyKey: "mid:set-2" }),
  row("s3", "거리를 구하시오.", { familyKey: "mid:set-3", difficulty: "응용" }),
  row("s4", "속력을 구하시오.", {
    familyKey: "mid:set-4",
    difficulty: "심화하",
  }),
  row("s4b", "시간을 구하시오.", {
    familyKey: "mid:set-4",
    difficulty: "응용",
  }),
  row("s5", "농도를 구하시오.", {
    familyKey: "mid:set-5",
    difficulty: "심화중",
  }),
];
const required = [
  { familyKey: "mid:set-1", difficulty: "기본" },
  { familyKey: "mid:set-2", difficulty: "기본" },
  { familyKey: "mid:set-3", difficulty: "응용" },
  { familyKey: "mid:set-4", difficulty: "심화하" },
  { familyKey: "mid:set-5", difficulty: "심화중" },
];
const pick = (count: number, withRequired?: typeof required) =>
  selectLessonProblems({
    rows: [...fillers, ...setRows],
    activities: ["basicCheck", "practice"],
    problemCountPerUnit: count,
    difficulties: ["기본", "응용"],
    ...(withRequired ? { required: withRequired } : {}),
  });
const chosen = (plan: ReturnType<typeof pick>) =>
  plan.selected.flat().map(({ row }) => row);

describe("selectLessonProblems — 일일테스트 유형을 먼저 앉힌다", () => {
  it("다섯 유형을 하나씩, 고른 문항 수는 그대로 · 교재 난이도 안의 문항이 먼저", () => {
    const plan = pick(8, required);
    const rows = chosen(plan);
    expect(rows).toHaveLength(8);
    const families = rows.map((r) => r.familyKey);
    for (const { familyKey } of required)
      expect(families.filter((key) => key === familyKey)).toHaveLength(1);
    // 자리 4 는 심화하지만 교재 난이도(기본 · 응용) 안의 같은 유형 행이 먼저
    expect(rows.find((r) => r.familyKey === "mid:set-4")!.id).toBe("s4b");
    // 자리 5 는 교재 난이도 안의 행이 없다 — 밖의 행으로 유형을 채운다
    expect(rows.find((r) => r.familyKey === "mid:set-5")!.id).toBe("s5");
    expect(rows.find((r) => r.familyKey === "mid:set-1")!.id).toBe("s1");
    expect(plan.required).toEqual({ wanted: 5, placed: 5 });
    expect(plan.remaining).toBe(0);
  });

  it("문항 수가 다섯보다 적으면 자리 차례 앞에서부터", () => {
    const rows = chosen(pick(3, required));
    expect(rows.map((r) => r.familyKey).sort()).toEqual([
      "mid:set-1",
      "mid:set-2",
      "mid:set-3",
    ]);
  });

  it("required 가 없거나 비면 지금 고르기와 같다", () => {
    expect(pick(8, [])).toEqual(pick(8));
    // 지금 고르기는 교재 난이도 밖의 행(자리 4 의 심화하 · 자리 5)을 쓰지 않는다
    expect(chosen(pick(8)).some((r) => r.id === "s4" || r.id === "s5")).toBe(
      false,
    );
  });

  it("그 유형의 문항이 없으면 그 자리는 비우고 다른 문항으로 채운다", () => {
    const plan = selectLessonProblems({
      rows: fillers,
      activities: ["practice"],
      problemCountPerUnit: 4,
      difficulties: ["기본", "응용"],
      required,
    });
    expect(plan.required).toEqual({ wanted: 4, placed: 0 });
    expect(chosen(plan)).toHaveLength(4);
  });
});

// ─────────────────────── 교재 만들기(PGlite) ───────────────────────
let pg: Db, db: TextbookDb, actor: TextbookActor;
const m1 = CURRICULUM_UNITS.filter(
  (u) => u.grade === "중1" && quickCreateSemester(u) === 1,
).slice(0, 2);
const unitIds: string[] = [];
const testIds: string[] = [];
let siblingId = "";
const SLOT_DIFFICULTIES = ["기본", "기본", "응용", "심화하", "심화중"];

beforeAll(async () => {
  pg = await openTextbookDb();
  // 같은 문항의 다른 형식 칸 — 운영 DB 에 있고 시험 DB 는 supabase 마이그레이션으로 더한다
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  db = pgliteTextbookDb(pg);
  actor = await insertTeacher(pg);
  for (const [index, unit] of m1.entries()) {
    const id = randomUUID();
    unitIds.push(id);
    await pg.query(
      `INSERT INTO "unit" ("id","grade","chapter","section","order_index","problem_code_prefix") VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        id,
        unit.grade,
        unit.chapter,
        unit.section,
        unit.orderIndex,
        `J3${String(1000 + index)}`,
      ],
    );
  }
  const [linked, plain] = unitIds;
  // 두 차시 모두 같은 채움 문항(기본 · 응용) 여덟 유형
  for (const unitId of [linked, plain])
    for (const [i, word] of WORDS.slice(0, 8).entries())
      await insertBankProblem(pg, unitId, {
        content: `${word}의 개수를 구하시오.`,
        difficulty: i % 2 ? "응용" : "기본",
      });
  // 세트 유형 다섯 — 자리마다 시험지 문항 넷(숫자만 바꾼 것)
  const columns: string[][] = [];
  for (const [p, difficulty] of SLOT_DIFFICULTIES.entries()) {
    const familyKey = `mid:daily-${p + 1}`;
    const ids: string[] = [];
    for (let r = 0; r < 4; r++) {
      const { id } = await insertBankProblem(pg, linked, {
        content: `${WORDS[10 + p]} ${r + 2}개의 값을 구하시오.`,
        difficulty,
        familyKey,
      });
      ids.push(id);
    }
    columns.push(ids);
    testIds.push(...ids);
    // 자리 2 는 시험지 문항 밖에 «같은 문항의 다른 형식» 하나뿐 — 연계하면 담지 못한다
    if (p === 1) {
      const { id } = await insertBankProblem(pg, linked, {
        content: `${WORDS[10 + p]} 이야기를 읽고 답하시오.`,
        difficulty,
        familyKey,
        questionType: "객관식",
      });
      siblingId = id;
      await pg.query(
        `UPDATE "problem" SET "question_group_key" = 'daily-q2' WHERE "id" IN ($1, $2)`,
        [ids[0], id],
      );
    } else
      await insertBankProblem(pg, linked, {
        content: `${WORDS[15 + p]} 문제를 푸시오.`,
        difficulty,
        familyKey,
      });
  }
  for (let r = 0; r < 4; r++) {
    const setId = randomUUID();
    await pg.query(
      `INSERT INTO "daily_test_set" ("id","unit_id","round","builder") VALUES ($1,$2,$3,'daily-sets-v1')`,
      [setId, linked, r + 1],
    );
    for (let p = 0; p < 5; p++)
      await pg.query(
        `INSERT INTO "daily_test_set_item" ("set_id","position","problem_id") VALUES ($1,$2,$3)`,
        [setId, p + 1, columns[p][r]],
      );
  }
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

const allOff = Object.fromEntries(
  Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [key, false]),
) as QuickCreateComponents;
const deps: QuickCreateDependencies = { loadFigure: async () => null };
function input(overrides: Partial<QuickCreateInput> = {}): QuickCreateInput {
  return {
    requestId: randomUUID(),
    schoolLevel: "middle",
    grade: 1,
    semester: 1,
    startUnitId: unitIds[0],
    endUnitId: unitIds[1],
    difficulty: "standard",
    problemCountPerUnit: 6,
    includeConcepts: false,
    components: { ...allOff, practice: true },
    ...overrides,
  };
}
async function placed(editionId: string) {
  const rows = await pg.query<{
    problemId: string;
    unitId: string;
    familyKey: string;
    difficulty: string;
  }>(
    `SELECT s."problem_id" AS "problemId", s."unit_id" AS "unitId", s."family_key" AS "familyKey",
            s."difficulty"::text AS "difficulty"
       FROM "textbook_item" i JOIN "textbook_problem_snapshot" s ON s."id" = i."snapshot_id"
      WHERE i."edition_id" = $1::uuid ORDER BY i."order_index"`,
    [editionId],
  );
  return rows.rows;
}
async function config(editionId: string) {
  const { rows } = await pg.query<{ config: unknown }>(
    `SELECT "config" FROM "textbook_edition" WHERE "id" = $1::uuid`,
    [editionId],
  );
  return textbookConfigSchema.parse(rows[0]!.config);
}

describe("교재 만들기 — 일일테스트 연계", () => {
  it("끄면(기본) 요청 · 설정에 칸이 없고, 세트 문항도 그대로 후보다", async () => {
    const raw = input();
    expect(quickCreateInputSchema.parse(raw)).not.toHaveProperty(
      "linkDailyTests",
    );
    const result = await createQuickTextbook(db, actor, raw, deps);
    const editionId = result.book.draftEditionId!;
    expect(await config(editionId)).not.toHaveProperty("linkDailyTests");
    const rows = await placed(editionId);
    const linked = rows.filter((r) => r.unitId === unitIds[0]);
    expect(linked).toHaveLength(6);
    // 교재 난이도(기본 · 응용) 밖의 자리 4 · 5 유형은 담기지 않는다
    expect(
      linked.some((r) => ["mid:daily-4", "mid:daily-5"].includes(r.familyKey)),
    ).toBe(false);
    expect(result.warnings.join("\n")).not.toMatch(/일일테스트/);
  });

  it("켜면 다섯 유형을 하나씩 담고(없는 유형은 알림) 시험지 문항 · 다른 형식은 빼며, 문항 수는 그대로", async () => {
    const off = await createQuickTextbook(db, actor, input(), deps);
    const result = await createQuickTextbook(
      db,
      actor,
      input({ linkDailyTests: true }),
      deps,
    );
    const editionId = result.book.draftEditionId!;
    expect(await config(editionId)).toMatchObject({ linkDailyTests: true });
    const rows = await placed(editionId);
    const linked = rows.filter((r) => r.unitId === unitIds[0]);
    expect(linked).toHaveLength(6);
    const families = linked.map((r) => r.familyKey);
    for (const key of [
      "mid:daily-1",
      "mid:daily-3",
      "mid:daily-4",
      "mid:daily-5",
    ])
      expect(families.filter((f) => f === key)).toHaveLength(1);
    // 자리 2 는 시험지 문항과 그 다른 형식밖에 없다 — 담지 않는다
    expect(families).not.toContain("mid:daily-2");
    const ids = new Set(rows.map((r) => r.problemId));
    for (const id of [...testIds, siblingId]) expect(ids.has(id)).toBe(false);
    expect(linked.find((r) => r.familyKey === "mid:daily-4")!.difficulty).toBe(
      "심화하",
    );
    expect(result.warnings.join("\n")).toMatch(
      /일일테스트 유형 5개 중 4개를 담았습니다/,
    );
    // 세트가 없는 차시는 끈 것과 같은 문항
    const plainOf = async (id: string) =>
      (await placed(id))
        .filter((r) => r.unitId === unitIds[1])
        .map((r) => r.problemId);
    expect(await plainOf(editionId)).toEqual(
      await plainOf(off.book.draftEditionId!),
    );
  });
});
