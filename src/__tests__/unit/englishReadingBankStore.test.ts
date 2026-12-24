// @vitest-environment node
/** 은행 지문의 표 — 싣기 · 판 올리기 · 거두기, 문항 표에 맞추기, 찾기. 표본은 실제 은행의 글 열 편이다. */
import { beforeAll, describe, expect, it } from "vitest";

import FIXTURE from "@/app/dev/english-reading/bankFixture.json";
import {
  englishItemQuerySchema,
  type EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";
import { SUBTYPE_LABELS } from "@/lib/exam-analysis/english/question-evidence";
import { abilityOf } from "@/lib/english/items/draft";
import {
  loadEnglishItems,
  searchEnglishItems,
  type EnglishItemAccess,
} from "@/lib/english/items/search";
import {
  listEnglishItemSets,
  refreshEnglishItems,
} from "@/lib/english/items/sources";
import { PASSAGE_TYPES } from "@/lib/english/passage-engine/types";
import {
  freezeReadingTask,
  type ReadingSourceUnit,
} from "@/lib/english/reading/freeze";
import { readingUnitId } from "@/lib/english/reading-bank/ids";
import { readingUnitItemDrafts } from "@/lib/english/reading-bank/itemDrafts";
import {
  putReadingUnit,
  readCurrentReadingUnit,
  readCurrentReadingUnits,
  readReadingUnitState,
  readingUnitOutcome,
  retireReadingUnit,
} from "@/lib/english/reading-bank/store";
import {
  readingBankUnitSchema,
  type ReadingBankUnit,
} from "@/lib/english/reading-bank/unit";
import type { ScopeViewer } from "@/lib/ownerScope";

import {
  accessOf,
  BRANCH_A,
  BRANCH_B,
  bankSet,
  COLLEAGUE,
  englishItemPglite,
  LONER,
  OUTSIDER,
  TEACHER,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const UNITS = FIXTURE.map((unit) => readingBankUnitSchema.parse(unit));
const unitOf = (name: string): ReadingBankUnit =>
  UNITS.find(({ slot }) => slot.id === name)!;
const BY = {
  importedAt: "2026-12-25T00:00:00.000Z",
  importedBy: TEACHER,
};
const LATER = { ...BY, importedAt: "2026-12-26T00:00:00.000Z" };
const teacher: ScopeViewer = { id: TEACHER, branchId: BRANCH_A };
const service: ScopeViewer = { id: LONER, isAdmin: true, isSuperAdmin: true };

type Fixture = Awaited<ReturnType<typeof englishItemPglite>>;
const put = (fixture: Fixture, unit: ReadingBankUnit, by = BY) =>
  fixture.db.transaction((tx) => putReadingUnit(tx, unit, by));
const refresh = (fixture: Fixture, name: string) =>
  refreshEnglishItems(
    fixture.db,
    { store: "reading_unit", setId: readingUnitId(name) },
    { write: true },
  );

describe("은행의 유형과 평가 요소", () => {
  it("평가 요소는 지문 엔진의 유형표와 같다 — 유형을 고치면 요소도 따라간다", () => {
    for (const { ko, ability } of Object.values(PASSAGE_TYPES))
      expect(abilityOf(ko), ko).toBe(ability);
  });
});

describe("싣기 · 판 · 거두기", () => {
  let fixture: Fixture;
  beforeAll(async () => {
    fixture = await englishItemPglite();
  });
  const NAME = "고1-5-37";
  const ID = readingUnitId(NAME);
  const changed: ReadingBankUnit = {
    ...unitOf(NAME),
    title: "제목을 고친 지문",
  };

  it("처음은 1판, 같은 것을 또 실으면 그대로, 고치면 2판 — 옛 판은 남는다", async () => {
    expect(readingUnitOutcome(unitOf(NAME), null)).toBe("created");
    expect(await put(fixture, unitOf(NAME))).toEqual({
      id: ID,
      outcome: "created",
      version: 1,
    });
    expect(await put(fixture, unitOf(NAME))).toMatchObject({
      outcome: "unchanged",
      version: 1,
    });
    const state = await readReadingUnitState(fixture.db, ID);
    expect(readingUnitOutcome(changed, state)).toBe("new_version");
    expect(await put(fixture, changed, LATER)).toMatchObject({
      outcome: "new_version",
      version: 2,
    });
    const now = await readCurrentReadingUnit(fixture.db, ID);
    expect(now).toMatchObject({ version: 2, updatedAt: LATER.importedAt });
    expect(now!.unit).toEqual(changed);
    const { rows } = await fixture.pg.query(
      `SELECT version FROM english_reading_bank_unit_version ORDER BY version`,
    );
    expect(rows).toEqual([{ version: 1 }, { version: 2 }]);
  });

  it("거둔 지문은 읽히지 않고, 다시 실으면 판을 올리지 않고 도로 열린다", async () => {
    expect(await retireReadingUnit(fixture.db, NAME, BY.importedAt)).toBe(ID);
    expect(await retireReadingUnit(fixture.db, NAME, BY.importedAt)).toBeNull();
    expect(await readCurrentReadingUnit(fixture.db, ID)).toBeNull();
    expect(await readCurrentReadingUnits(fixture.db, [ID])).toEqual([]);
    expect(await put(fixture, changed)).toMatchObject({
      outcome: "reopened",
      version: 2,
    });
    expect(await readCurrentReadingUnits(fixture.db, [ID])).toHaveLength(1);
  });

  it("같은 글로 만든 것은 글의 열쇠가 같다", async () => {
    await put(fixture, unitOf("고1-5-37-word_order"));
    await put(fixture, unitOf("고1-5-26"));
    const { rows } = await fixture.pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM english_reading_bank_unit GROUP BY passage_key ORDER BY n`,
    );
    expect(rows.map(({ n }) => n)).toEqual([1, 2]);
  });

  it("지금 꼴로 읽히지 않는 판은 과제에 담기지 않고, 문항 표에서도 뺀다", async () => {
    await put(fixture, unitOf("고1-5-07"));
    const id = readingUnitId("고1-5-07");
    expect(await refresh(fixture, "고1-5-07")).toMatchObject({ added: 1 });
    await fixture.pg.query(
      `UPDATE english_reading_bank_unit_version SET document = '{"schemaVersion":9}' WHERE unit_id = $1`,
      [id],
    );
    expect(await readCurrentReadingUnits(fixture.db, [id])).toEqual([]);
    expect(await refresh(fixture, "고1-5-07")).toMatchObject({
      state: "skipped",
      removed: 1,
    });
  });
});

describe("문항 표의 줄", () => {
  const draftOf = (name: string) =>
    readingUnitItemDrafts({
      id: readingUnitId(name),
      version: 1,
      unit: unitOf(name),
      updatedAt: BY.importedAt,
    });

  it("표본 열 편의 모든 문항이 한 줄씩 서고, 발문에 답이 없다", () => {
    for (const unit of UNITS) {
      const draft = draftOf(unit.slot.id);
      expect(draft.items.map(({ number }) => number)).toEqual(
        unit.slot.questions.map(({ q }) => q),
      );
      for (const item of draft.items) {
        expect(item.prompt).not.toContain("\n");
        expect(item.metadata).toMatchObject({
          skill: "reading",
          passage: { questionCount: unit.slot.questions.length, text: "new" },
          bank: { grouping: unit.slot.grouping, engine: unit.engine },
        });
      }
    }
  });
  it("기출분석과 같은 열쇠 · 지을 때 정한 난이도와 소재 · 글에 쓰인 낱말을 싣는다", () => {
    const [first] = draftOf("고1-5-07").items;
    const { slot, draft } = unitOf("고1-5-07");
    expect(first).toMatchObject({
      type: "요지",
      difficulty: slot.questions[0]!.level,
      theme: slot.theme,
      metadata: {
        ability: "main_idea",
        answer: { format: "choice", choiceCount: 5, choiceKind: "korean" },
        bank: {
          area: "reading",
          subtype: "main_idea",
          topic: "고1 영어 > 독해 > 주제·요지",
          level: draft.questions[0]!.level,
          words: slot.targetWords,
        },
      },
    });
    for (const unit of UNITS)
      for (const { metadata } of draftOf(unit.slot.id).items)
        expect(SUBTYPE_LABELS).toHaveProperty(
          metadata.skill === "reading" ? metadata.bank!.subtype : "",
        );
  });
  it("근거의 자리를 찾고, 서술형은 조건과 답의 길이를 적는다", () => {
    const rows = UNITS.flatMap(({ slot }) => draftOf(slot.id).items);
    for (const { metadata, type } of rows)
      if (metadata.skill === "reading") {
        expect(metadata.question.path.evidenceAt, type).not.toBeNull();
        expect(metadata.question.open !== null, type).toBe(
          metadata.answer.format !== "choice",
        );
      }
  });
});

describe("찾기", () => {
  let fixture: Fixture;
  const LISTENING = bankSet(1, "mid", 200);
  const find = (
    viewer: ScopeViewer,
    query: Partial<EnglishItemQuery> = {},
    over: Partial<EnglishItemAccess> = {},
  ) =>
    searchEnglishItems(
      fixture.db,
      accessOf(viewer, over),
      englishItemQuerySchema.parse({ skill: "reading", ...query }),
    );
  beforeAll(async () => {
    fixture = await englishItemPglite();
    for (const unit of UNITS) {
      await put(fixture, unit);
      expect(await refresh(fixture, unit.slot.id)).toMatchObject({
        state: "ready",
        added: unit.slot.questions.length,
      });
    }
    await fixture.putBankSet(LISTENING);
    await refreshEnglishItems(
      fixture.db,
      { store: "bank_set", setId: LISTENING.setId },
      { write: true },
    );
  });
  const TOTAL = UNITS.reduce((n, { slot }) => n + slot.questions.length, 0);

  it("모든 선생님에게 보이고 메타데이터는 서비스 관리자만 고친다", async () => {
    expect(await listEnglishItemSets(fixture.db, "reading_unit")).toHaveLength(
      UNITS.length,
    );
    for (const [viewer, editable] of [
      [teacher, false],
      [{ id: OUTSIDER, branchId: BRANCH_B }, false],
      [service, true],
    ] as const) {
      const page = await find(viewer, { origins: ["bank"], limit: 100 });
      expect(page.total).toBe(TOTAL);
      expect(page.items.every((item) => item.editable === editable)).toBe(true);
      expect(page.items.every((item) => item.code.startsWith("ER21-"))).toBe(
        true,
      );
    }
  });

  it("유형 · 난이도 · 소재로 거르고, 글의 이름과 핵심어로 찾는다", async () => {
    const order = await find(teacher, { types: ["글의 순서"] });
    expect(order.total).toBeGreaterThan(0);
    expect(order.items.every(({ type }) => type === "글의 순서")).toBe(true);
    expect(order.facets.types).toMatchObject({ 어법: expect.any(Number) });
    const [keyword] = unitOf("고1-5-15").draft.keywords;
    const found = await find(teacher, { q: keyword });
    expect(found.items.map(({ ref }) => ref.setId)).toContain(
      readingUnitId("고1-5-15"),
    );
    const { theme } = unitOf("고1-5-07").slot;
    expect(
      (await find(teacher, { themes: [theme] })).items.every(
        (item) => item.theme === theme,
      ),
    ).toBe(true);
  });

  it("지문 한 줄 보기 — 한 지문의 문항 수와 담긴 유형", async () => {
    const { sets } = await find(teacher, { view: "sets", limit: 100 });
    expect(sets).toHaveLength(UNITS.length);
    const pool = sets.find(({ setId }) => setId === readingUnitId("고1-5-37"))!;
    expect(pool).toMatchObject({
      store: "reading_unit",
      itemCount: unitOf("고1-5-37").slot.questions.length,
      assignable: true,
      mine: false,
    });
  });

  it("낸 과제를 문항마다 센다 — 취소한 과제와 남의 과제는 세지 않는다", async () => {
    const source = (name: string, picked: number[]): ReadingSourceUnit => ({
      id: readingUnitId(name),
      version: 1,
      unit: unitOf(name),
      picked,
    });
    const frozen = freezeReadingTask([], ENGLISH_READING_DEFAULT_RULES, [
      source("고1-5-37", [1, 3]),
      source("고1-5-07", [1]),
    ]);
    if (!frozen.ok) throw new Error(frozen.message);
    const insert = (n: number, owner: string, cancelled: string | null) =>
      fixture.pg.query(
        `INSERT INTO english_reading_task(id, owner_id, branch_id, request_id, request_digest, title, snapshot, rules, start_date, cancelled_at)
         VALUES ($1,$2,$3,$1,$4,'지문 문항 3개',$5,'{}','2026-12-25',$6)`,
        [
          uuid(900 + n),
          owner,
          owner === OUTSIDER ? BRANCH_B : BRANCH_A,
          "d".repeat(64),
          JSON.stringify(frozen.snapshot),
          cancelled,
        ],
      );
    await insert(1, TEACHER, null);
    await insert(2, TEACHER, "2026-12-25T00:00:00Z");
    await insert(3, OUTSIDER, null);
    await insert(4, COLLEAGUE, null);
    const used = async (query: Partial<EnglishItemQuery>) =>
      Object.fromEntries(
        (await find(teacher, { limit: 100, ...query })).items.map((item) => [
          item.number,
          item.use.assignments,
        ]),
      );
    expect(await used({ setId: readingUnitId("고1-5-37") })).toMatchObject({
      1: 1,
      2: 0,
      3: 1,
    });
    expect((await find(teacher, { unused: true })).total).toBe(TOTAL - 3);
  });

  it("🔴 듣기 찾기는 은행 지문의 표에 기대지 않는다 — 표가 없는 서버에서도 돈다", async () => {
    const asked: string[] = [];
    const db = {
      ...fixture.db,
      query: <T extends object>(sql: string, values?: readonly unknown[]) => {
        asked.push(sql);
        return fixture.db.query<T>(sql, values);
      },
    } as typeof fixture.db;
    const page = await searchEnglishItems(
      db,
      accessOf(teacher),
      englishItemQuerySchema.parse({ skill: "listening" }),
    );
    expect(page.total).toBe(3);
    await loadEnglishItems(db, accessOf(teacher), [page.items[0]!.code]);
    expect(asked.length).toBeGreaterThan(2);
    for (const sql of asked) expect(sql).not.toContain("english_reading_");
  });

  it("지문 메뉴가 없으면 코드를 알아도 나오지 않는다", async () => {
    const [item] = (await find(teacher)).items;
    expect(
      await loadEnglishItems(
        fixture.db,
        accessOf(teacher, { skills: ["listening"] }),
        [item!.code],
      ),
    ).toEqual([]);
  });

  it("거둔 지문은 색인에 남아 있어도 나오지 않는다", async () => {
    const setId = readingUnitId("고1-5-38");
    expect((await find(teacher, { setId })).total).toBeGreaterThan(0);
    await retireReadingUnit(fixture.db, "고1-5-38", BY.importedAt);
    expect((await find(teacher, { setId })).total).toBe(0);
    expect(await refresh(fixture, "고1-5-38")).toMatchObject({
      state: "gone",
      removed: unitOf("고1-5-38").slot.questions.length,
    });
  });
});
