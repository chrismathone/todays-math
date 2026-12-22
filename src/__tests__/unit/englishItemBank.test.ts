// @vitest-environment node
/** 은행 묶음의 문항 — 문항 표에 들어가는 꼴 · «듣기 문항»에서 찾기 · 거두기 · 쓴 기록. 이어 보기는 다시 세지 않는다. */
import { beforeAll, describe, expect, it } from "vitest";
import {
  englishItemQuerySchema,
  type EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import {
  loadEnglishItems,
  searchEnglishItems,
  type EnglishItemAccess,
} from "@/lib/english/items/search";
import {
  listEnglishItemSets,
  refreshEnglishItems,
} from "@/lib/english/items/sources";
import type { ScopeViewer } from "@/lib/ownerScope";
import {
  accessOf,
  bankSet,
  BRANCH_A,
  BRANCH_B,
  englishItemPglite,
  LONER,
  OUTSIDER,
  practiceSet,
  students,
  TEACHER,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const teacher: ScopeViewer = { id: TEACHER, branchId: BRANCH_A };
const service: ScopeViewer = { id: LONER, isAdmin: true, isSuperAdmin: true };
const ROUND = practiceSet("mid", 100);
const MID = bankSet(1, "mid", 200);
const HIGH = bankSet(1, "high", 300);
const bank = (setId: string) => ({ store: "bank_set", setId }) as const;

describe("은행 묶음의 문항", () => {
  let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
  const find = (
    viewer: ScopeViewer,
    query: Partial<EnglishItemQuery> = {},
    over: Partial<EnglishItemAccess> = {},
    db = fixture.db,
  ) =>
    searchEnglishItems(
      db,
      accessOf(viewer, over),
      englishItemQuerySchema.parse({ skill: "listening", ...query }),
    );
  beforeAll(async () => {
    fixture = await englishItemPglite();
    await fixture.putPracticeSet(ROUND);
    await refreshEnglishItems(
      fixture.db,
      { store: "practice_set", setId: ROUND.setId },
      { write: true },
    );
    for (const set of [MID, HIGH]) {
      await fixture.putBankSet(set);
      expect(
        await refreshEnglishItems(fixture.db, bank(set.setId), { write: true }),
      ).toMatchObject({ state: "ready", added: 3 });
    }
  });

  it("출처는 «은행», 난이도는 묶음의 것 — 회차가 없고 다른 난이도와 이어지지 않는다", async () => {
    expect((await listEnglishItemSets(fixture.db, "bank_set")).sort()).toEqual(
      [MID.setId, HIGH.setId].sort(),
    );
    const page = await find(teacher, { origins: ["bank"], limit: 100 });
    expect(page.total).toBe(6);
    expect(page.facets.origins).toEqual({ national_variant: 3, bank: 6 });
    expect(page.facets.difficulties).toEqual({ mid: 3, high: 3 });
    expect(page.facets.years).toEqual({});
    const item = page.items.find((i) => i.ref.setId === HIGH.setId)!;
    expect(item).toMatchObject({
      ref: { store: "bank_set", version: 1 },
      setTitle: "중2 은행 1 · 상",
      difficulty: "high",
      origin: "bank",
      mine: false,
      assignable: true,
      metadata: {
        source: { label: "듣기 문항 은행", year: null, round: null },
        generation: { mode: "bank" },
      },
    });
    const { sets } = await find(teacher, { view: "sets", origins: ["bank"] });
    expect(sets.map((set) => set.family)).toEqual([null, null]);
  });

  it("모든 선생님에게 보이고, 메타데이터는 서비스 관리자만 고친다", async () => {
    for (const [viewer, editable] of [
      [{ id: OUTSIDER, branchId: BRANCH_B }, false],
      [{ id: LONER, branchId: null }, false],
      [service, true],
    ] as const) {
      const page = await find(viewer, { setId: MID.setId });
      expect(page.total).toBe(3);
      expect(page.items[0]!.editable).toBe(editable);
    }
    expect(
      (await find(teacher, {}, { practiceOpen: false })).facets.origins,
    ).toEqual({});
  });

  it("쓴 과제와 정답률을 센다", async () => {
    const { itemId } = MID.items[0]!;
    await fixture.pg.query(
      `INSERT INTO english_listening_practice_homework
         (id, owner_id, branch_id, request_id, request_digest, settings, sequence, start_date, end_date, created_at)
       VALUES ($1,$2,$3,$1,$4,'{}',$5,'2026-12-01','2026-12-02','2026-12-05T00:00:00Z')`,
      [
        uuid(601),
        TEACHER,
        BRANCH_A,
        "d".repeat(64),
        JSON.stringify([{ setId: MID.setId, itemId }]),
      ],
    );
    for (const [at, student] of students.slice(0, 5).entries())
      await fixture.pg.query(
        `INSERT INTO english_listening_practice_run(id, student_id, owner_id, branch_id, set_id, item_id, state, phase,
           first_try_correct, started_at, finished_at) VALUES ($1,$2,$3,$4,$5,$6,'{}','done',$7,now(),now())`,
        [uuid(610 + at), student, TEACHER, BRANCH_A, MID.setId, itemId, at > 0],
      );
    const { items } = await find(teacher, { setId: MID.setId });
    expect(items.find((i) => i.ref.itemId === itemId)!.use).toMatchObject({
      assignments: 1,
      answered: 5,
      correctRate: 0.8,
    });
  });

  it("이어 보기는 다시 세지 않고 첫 쪽의 개수를 돌려준다 — 보는 사람 · 조건이 다르면 따로 센다", async () => {
    let counts = 0;
    const db = {
      ...fixture.db,
      query: <T extends object>(sql: string, values?: readonly unknown[]) => {
        if (sql.includes("counted AS")) counts++;
        return fixture.db.query<T>(sql, values);
      },
    } as typeof fixture.db;
    const first = await find(teacher, { limit: 2 }, {}, db);
    const next = await find(
      teacher,
      { limit: 2, cursor: first.nextCursor },
      {},
      db,
    );
    expect(counts).toBe(1);
    expect([next.total, next.facets]).toEqual([first.total, first.facets]);
    // 첫 쪽을 센 적이 없는 사람 · 스위치
    const outsider = { id: OUTSIDER, branchId: BRANCH_B };
    await find(outsider, { limit: 2, cursor: first.nextCursor }, {}, db);
    expect(counts).toBe(2);
    const closed = await find(
      teacher,
      { limit: 2, cursor: first.nextCursor },
      { practiceOpen: false },
      db,
    );
    expect(counts).toBe(3);
    expect(closed.total).toBe(0);
    // 첫 쪽은 늘 새로 센다
    await find(teacher, { limit: 2 }, {}, db);
    expect(counts).toBe(4);
  });

  it("거둔 묶음은 색인에 남아 있어도 나오지 않고, 다시 맞추면 거둔다", async () => {
    const [{ code }] = (await find(teacher, { setId: HIGH.setId })).items;
    await fixture.pg.query(
      `UPDATE english_listening_bank_set SET retired_at = now() WHERE id = $1`,
      [HIGH.setId],
    );
    expect((await find(teacher, { setId: HIGH.setId })).total).toBe(0);
    expect(
      await loadEnglishItems(fixture.db, accessOf(teacher), [code]),
    ).toEqual([]);
    expect(
      await refreshEnglishItems(fixture.db, bank(HIGH.setId), { write: true }),
    ).toMatchObject({ removed: 3 });
  });
});
