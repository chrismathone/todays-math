// @vitest-environment node
/** 영어 문항 찾기 — 남의 문항은 줄로도 수로도 새지 않는다 · 개수는 그 칸만 푼 수 · 이어 보기는 빠지거나 겹치지 않는다. */
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import {
  englishItemQuerySchema,
  type EnglishItemPage,
  type EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import type { ListeningDraft } from "@/contracts/englishListeningHttp.contract";
import {
  listeningItemDrafts,
  practiceItemDrafts,
  questionItemDrafts,
} from "@/lib/english/items/draft";
import {
  loadEnglishItems,
  searchEnglishItems,
  type EnglishItemAccess,
} from "@/lib/english/items/search";
import { syncEnglishItems } from "@/lib/english/items/store";
import {
  ownItemId,
  ownItemIdSql,
} from "@/lib/english/listening/practice/ownSets";
import type { ScopeViewer } from "@/lib/ownerScope";
import {
  accessOf,
  BRANCH_A,
  BRANCH_B,
  COLLEAGUE,
  englishItemPglite,
  LONER,
  listeningDocument,
  OUTSIDER,
  practiceSet,
  question,
  questionSet,
  students,
  TEACHER,
} from "../helpers/englishItemFixture";
import { rejects, uuid } from "../helpers/listeningPracticeFixture";

const teacher: ScopeViewer = { id: TEACHER, branchId: BRANCH_A };
const colleague: ScopeViewer = { id: COLLEAGUE, branchId: BRANCH_A };
const outsider: ScopeViewer = { id: OUTSIDER, branchId: BRANCH_B };
const manager: ScopeViewer = {
  id: COLLEAGUE,
  isAdmin: true,
  branchId: BRANCH_A,
};
const loner: ScopeViewer = { id: LONER, branchId: null };
const service: ScopeViewer = { id: LONER, isAdmin: true, isSuperAdmin: true };

const OWN = uuid(1);
const OTHER = uuid(2);
const READING = uuid(3);
const ORIGINAL = practiceSet("original", 100);
const LOW = practiceSet("low", 200);
const HIGH = practiceSet("high", 300);
const OLDER = practiceSet("mid", 400, { year: 2025, grade: "middle3" });

describe("영어 문항 찾기", () => {
  let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
  let code: Record<string, string>;
  beforeAll(async () => {
    fixture = await englishItemPglite();
    const { db } = fixture;
    for (const [set, updatedAt] of [
      [ORIGINAL, "2026-12-01T00:00:00.000Z"],
      [LOW, "2026-12-03T00:00:00.000Z"],
      [HIGH, "2026-12-02T00:00:00.000Z"],
      [OLDER, "2026-12-10T00:00:00.000Z"],
    ] as const) {
      await fixture.putPracticeSet(set);
      await syncEnglishItems(
        db,
        practiceItemDrafts({ set, version: 1, updatedAt }),
        { write: true },
      );
    }
    for (const [document, updatedAt] of [
      [
        listeningDocument({ id: OWN, title: "소풍 100%" }),
        "2026-12-20T00:00:00.000Z",
      ],
      [
        listeningDocument({
          id: OTHER,
          ownerId: OUTSIDER,
          branchId: BRANCH_B,
          title: "다른 지점의 자료",
        }),
        "2026-12-21T00:00:00.000Z",
      ],
    ] as const) {
      await fixture.putListeningSet(document);
      const draft = listeningItemDrafts({
        document,
        published: true,
        updatedAt,
      });
      if (!draft.ok) throw new Error(draft.reason);
      await syncEnglishItems(db, draft.set, { write: true });
    }
    const source = questionSet({
      id: READING,
      questions: [
        question(),
        question({ type: "빈칸 추론", prompt: "빈칸은?" }),
      ],
    });
    await fixture.putQuestionSet(source);
    await syncEnglishItems(db, questionItemDrafts(source), { write: true });
    const { rows } = await fixture.pg.query<{ key: string; code: string }>(
      `SELECT set_id::text || '/' || number AS key, code FROM english_item`,
    );
    code = Object.fromEntries(rows.map((row) => [row.key, row.code]));
  });

  const find = (
    viewer: ScopeViewer,
    query: Partial<EnglishItemQuery> = {},
    over: Partial<EnglishItemAccess> = {},
  ): Promise<EnglishItemPage> =>
    searchEnglishItems(
      fixture.db,
      accessOf(viewer, over),
      englishItemQuerySchema.parse({ skill: "listening", ...query }),
    );
  const setIds = (page: EnglishItemPage) => [
    ...new Set([
      ...page.items.map((item) => item.ref.setId),
      ...page.sets.map((set) => set.setId),
    ]),
  ];

  describe("🔴 볼 수 있는 것", () => {
    it.each([
      ["만든 선생님", teacher, true, false],
      ["같은 지점의 다른 선생님", colleague, false, false],
      ["그 지점의 관리자", manager, true, false],
      ["다른 지점의 선생님", outsider, false, true],
      ["지점 없는 선생님", loner, false, false],
      ["서비스 관리자", service, true, true],
    ] as const)("%s — 줄 · 묶음 · 개수 모두", async (_, viewer, own, other) => {
      const extra = Number(own) + Number(other);
      const items = await find(viewer);
      const sets = await find(viewer, { view: "sets" });
      for (const page of [items, sets]) {
        expect(setIds(page).includes(OWN)).toBe(own);
        expect(setIds(page).includes(OTHER)).toBe(other);
        expect(page.facets.origins.ai ?? 0).toBe(extra);
        expect(page.facets.types.detail ?? 0).toBe(extra);
      }
      expect(items.total).toBe(12 + extra);
      expect(sets.total).toBe(4 + extra);
      // 이름을 대고 찾아도 · 세트를 짚어도 · 코드를 알아도
      expect((await find(viewer, { q: "다른 지점의" })).total).toBe(
        Number(other),
      );
      expect((await find(viewer, { setId: OTHER })).total).toBe(Number(other));
      expect(
        await loadEnglishItems(fixture.db, accessOf(viewer), [
          code[`${OTHER}/1`],
        ]),
      ).toHaveLength(Number(other));
      const reading = await find(viewer, { skill: "reading" });
      expect(reading.total).toBe(own ? 2 : 0);
      expect(Object.keys(reading.facets.types)).toHaveLength(own ? 2 : 0);
    });

    it("색인에 적힌 소유자가 낡아도 원본의 소유자로 가른다", async () => {
      const give = (owner: string, branch: string) =>
        fixture.pg.query(
          `UPDATE english_listening_set SET owner_id = $1::uuid, branch_id = $2::uuid,
             document = document || jsonb_build_object('ownerId', $1::text, 'branchId', $2::text) WHERE id = $3`,
          [owner, branch, OWN],
        );
      await give(OUTSIDER, BRANCH_B);
      try {
        expect(setIds(await find(teacher))).not.toContain(OWN);
        const [item] = (await find(outsider, { setId: OWN })).items;
        expect(item.mine).toBe(true);
      } finally {
        await give(TEACHER, BRANCH_A);
      }
    });

    it("지운 자료의 문항은 색인에 남아 있어도 나오지 않는다", async () => {
      await fixture.pg.query(
        `UPDATE english_listening_set SET deleted_at = now() WHERE id = $1`,
        [OWN],
      );
      try {
        expect((await find(teacher)).total).toBe(12);
      } finally {
        await fixture.pg.query(
          `UPDATE english_listening_set SET deleted_at = NULL WHERE id = $1`,
          [OWN],
        );
      }
    });

    it("원본에서 빠진 문항은 줄 · 묶음의 문항 수 · 코드로 찾기에 없다", async () => {
      const removed = code[`${OLDER.setId}/2`];
      const mark = (value: string) =>
        fixture.pg.exec(
          `UPDATE english_item SET removed_at = ${value} WHERE code = '${removed}'`,
        );
      await mark("now()");
      try {
        expect((await find(teacher, { setId: OLDER.setId })).total).toBe(2);
        const { sets } = await find(teacher, {
          view: "sets",
          setId: OLDER.setId,
        });
        expect(sets[0]).toMatchObject({ itemCount: 2, matched: 2 });
        expect(
          await loadEnglishItems(fixture.db, accessOf(teacher), [removed]),
        ).toEqual([]);
      } finally {
        await mark("NULL");
      }
    });

    it("스위치가 꺼지면 실제 기출은 줄 · 묶음 · 개수 어디에도 없다", async () => {
      const closed = { nationalOpen: false };
      const page = await find(service, {}, closed);
      expect(page.facets.origins.national).toBeUndefined();
      expect(setIds(page)).not.toContain(ORIGINAL.setId);
      expect(page.total).toBe(9 + 2);
      expect((await find(service, { view: "sets" }, closed)).total).toBe(5);
      expect(
        await loadEnglishItems(fixture.db, accessOf(service, closed), [
          code[`${ORIGINAL.setId}/1`],
        ]),
      ).toEqual([]);
      expect(
        (await find(teacher, {}, { practiceOpen: false })).facets.origins,
      ).toEqual({ ai: 1 });
    });

    it("메뉴가 없는 갈래는 코드를 알아도 나오지 않는다", async () => {
      expect(
        await loadEnglishItems(
          fixture.db,
          accessOf(teacher, { skills: ["reading"] }),
          [code[`${OWN}/1`], code[`${READING}/1`]],
        ),
      ).toMatchObject([{ skill: "reading" }]);
    });
  });

  it("한 줄의 값", async () => {
    const [item] = (await find(teacher, { setId: OWN })).items;
    expect(item).toMatchObject({
      code: code[`${OWN}/1`],
      ref: { store: "listening_set", setId: OWN, version: 1 },
      grade: "중2",
      difficulty: "high",
      origin: "ai",
      setTitle: "소풍 100%",
      setItemCount: 1,
      mine: true,
      assignable: true,
      use: { assignments: 0, lastUsedOn: null, correctRate: null, answered: 0 },
    });
    const [shared] = (await find(teacher, { setId: LOW.setId })).items;
    expect(shared.mine).toBe(false);
  });

  it("개수는 그 칸만 풀었을 때의 문항 수다", async () => {
    const page = await find(teacher, {
      grades: ["중2"],
      difficulties: ["low", "high"],
      types: ["reply"],
    });
    expect(page.total).toBe(2);
    expect(page.facets.grades).toEqual({ 중2: 2 });
    // 어림한 «중»(실제 기출)도 센다
    expect(page.facets.difficulties).toEqual({ low: 1, mid: 1, high: 1 });
    expect(page.facets.types).toEqual({
      reply: 2,
      number: 2,
      gist: 2,
      detail: 1,
    });
    expect(page.facets.years).toEqual({ 2026: 2 });
    expect(page.facets.rounds).toEqual({ 2: 2 });
    expect(page.facets.abilities).toEqual({ production: 2 });
    const sets = await find(teacher, {
      view: "sets",
      grades: ["중2"],
      difficulties: ["low", "high"],
      types: ["reply"],
    });
    expect(sets.total).toBe(2);
    expect(sets.facets).toEqual(page.facets);
    expect(sets.sets.map((set) => [set.itemCount, set.matched])).toEqual([
      [3, 1],
      [3, 1],
    ]);
  });

  it.each([
    [{ q: "소풍" }, 1],
    [{ q: "100%" }, 1],
    [{ q: "%" }, 1],
    [{ q: "_" }, 0],
    [{ q: "2025 변형" }, 3],
    [{ q: "backpack" }, 0],
    [{ mine: true }, 1],
    [{ assignable: false }, 0],
    [{ years: [2025] }, 3],
    [{ rounds: [1] }, 0],
    [{ origins: ["national"] }, 3],
    [{ abilities: ["main_idea"], origins: ["national_variant"] }, 3],
    [{ words: [20, 30] }, 1],
    [{ wordsPerMinute: [170, 180] }, 1],
    [{ themes: ["school"] }, 0],
  ] as [Partial<EnglishItemQuery>, number][])(
    "거르기 %j → %i",
    async (query, total) => {
      expect((await find(teacher, query)).total).toBe(total);
    },
  );

  it("난이도로 거르면 어림한 문항도 나오고, 어림인지는 출처로 안다", async () => {
    const { items } = await find(teacher, {
      grades: ["중2"],
      difficulties: ["mid"],
    });
    expect(items.map((item) => item.ref.setId)).toEqual(
      ORIGINAL.items.map(() => ORIGINAL.setId),
    );
    for (const { metadata } of items)
      expect(metadata.provenance.difficulty).toBe("measured");
  });

  it("코드로도 찾는다", async () => {
    const wanted = code[`${OWN}/1`];
    expect(
      (await find(teacher, { q: wanted.toLowerCase() })).items[0].code,
    ).toBe(wanted);
  });

  it.each(["recent", "source", "difficulty", "least_used"] as const)(
    "이어 보기(%s) — 한 번에 본 차례와 같고 빠지거나 겹치지 않는다",
    async (sort) => {
      for (const view of ["items", "sets"] as const) {
        const whole = await find(service, { view, sort, limit: 100 });
        const key = (page: EnglishItemPage) =>
          view === "items"
            ? page.items.map((item) => item.code)
            : page.sets.map((set) => set.setId);
        const walked: string[] = [];
        let cursor: string | null = null;
        do {
          const page: EnglishItemPage = await find(service, {
            view,
            sort,
            limit: 2,
            cursor,
          });
          walked.push(...key(page));
          cursor = page.nextCursor;
        } while (cursor);
        expect(walked).toEqual(key(whole));
        expect(new Set(walked).size).toBe(whole.total);
      }
    },
  );

  it("묶음은 어떤 정렬에서도 같은 회차가 이어지고 원본 · 하 · 상 차례다", async () => {
    for (const sort of [
      "recent",
      "source",
      "difficulty",
      "least_used",
    ] as const) {
      const { sets } = await find(service, { view: "sets", sort });
      const at = sets.map((set) => set.setId).indexOf(ORIGINAL.setId);
      expect(sets.slice(at, at + 3).map((set) => set.setId)).toEqual([
        ORIGINAL.setId,
        LOW.setId,
        HIGH.setId,
      ]);
    }
    const { sets } = await find(teacher, { view: "sets", sort: "source" });
    expect(sets[0]).toMatchObject({
      title: "중2 2026 2회 · 실제 기출",
      family: "national:middle2:2026-2",
      origin: "national",
      difficulty: "mid",
      durationMs: 90_000,
      types: ["gist", "number", "reply"],
      updatedAt: "2026-12-01T00:00:00.000Z",
    });
    const recent = await find(service, { view: "sets" });
    expect(recent.sets.slice(0, 3).map((set) => set.setId)).toEqual([
      OTHER,
      OWN,
      OLDER.setId,
    ]);
  });

  it("다른 정렬의 자리나 망가진 자리는 거절한다", async () => {
    const { nextCursor } = await find(teacher, { limit: 1 });
    await rejects(
      find(teacher, { limit: 1, cursor: nextCursor, sort: "source" }),
      400,
      "VALIDATION_ERROR",
    );
    await rejects(find(teacher, { cursor: "망가짐" }), 400, "VALIDATION_ERROR");
  });

  describe("과제로 쓴 기록", () => {
    const [low] = LOW.items;
    const homework = (
      n: number,
      owner: string,
      branch: string,
      at: string,
      itemId = low.itemId,
      cancelled = false,
    ) =>
      fixture.pg.query(
        `INSERT INTO english_listening_practice_homework
           (id, owner_id, branch_id, request_id, request_digest, settings, sequence, start_date, end_date, created_at, cancelled_at)
         VALUES ($1,$2,$3,$1,$4,'{}',$5,'2026-12-01','2026-12-02',$6,$7)`,
        [
          uuid(n),
          owner,
          branch,
          "d".repeat(64),
          JSON.stringify([{ setId: LOW.setId, itemId }]),
          at,
          cancelled ? at : null,
        ],
      );
    beforeAll(async () => {
      await homework(601, TEACHER, BRANCH_A, "2026-12-05T16:00:00Z");
      await homework(602, TEACHER, BRANCH_A, "2026-12-04T00:00:00Z");
      await homework(
        603,
        TEACHER,
        BRANCH_A,
        "2026-12-09T00:00:00Z",
        low.itemId,
        true,
      );
      await homework(
        604,
        OUTSIDER,
        BRANCH_B,
        "2026-12-10T00:00:00Z",
        LOW.items[1].itemId,
      );
    });

    it("내 범위의 과제만 세고, 취소한 과제는 세지 않는다", async () => {
      const [item] = (await find(teacher, { setId: LOW.setId })).items;
      expect(item.use).toMatchObject({
        assignments: 2,
        lastUsedOn: "2026-12-06",
      });
      const [, second] = (await find(teacher, { setId: LOW.setId })).items;
      expect(second.use.assignments).toBe(0);
      expect((await find(teacher, { unused: true })).total).toBe(12);
      expect((await find(outsider, { unused: true })).total).toBe(12);
      const { sets } = await find(teacher, { view: "sets", setId: LOW.setId });
      expect(sets[0].assignments).toBe(2);
      const least = await find(teacher, { sort: "least_used", limit: 100 });
      expect(least.items.at(-1)!.ref.itemId).toBe(low.itemId);
    });

    it("발행본의 문항 번호는 SQL 로 지어도 같다", async () => {
      for (let n = 0; n < 40; n++) {
        const [publication, question] = [randomUUID(), randomUUID()];
        const { rows } = await fixture.pg.query<{ id: string }>(
          `SELECT ${ownItemIdSql("$1::uuid", "$2::text")}::text AS id`,
          [publication, question],
        );
        expect(rows[0].id).toBe(ownItemId(publication, question));
      }
    });

    it("🔴 직접 만든 듣기는 발행본 번호로 적힌 과제 · 풀이를 자료의 문항으로 세고, 다시 발행해도 이어진다", async () => {
      const { rows } = await fixture.pg.query<{ document: ListeningDraft }>(
        `SELECT document FROM english_listening_set WHERE id = $1`,
        [OWN],
      );
      const [{ document }] = rows;
      const question = document.groups[0].questions[0].id;
      const [first, second] = [uuid(651), uuid(652)];
      await fixture.publish(document, first);
      await fixture.publish({ ...document, revision: 2 }, second);
      const play = (id: string) => ({
        setId: id,
        itemId: ownItemId(id, question),
      });
      const assign = (n: number, at: string, ids: string[]) =>
        fixture.pg.query(
          `INSERT INTO english_listening_practice_homework
             (id, owner_id, branch_id, request_id, request_digest, settings, sequence, start_date, end_date, created_at)
           VALUES ($1,$2,$3,$1,$4,'{}',$5,'2026-12-01','2026-12-02',$6)`,
          [
            uuid(n),
            TEACHER,
            BRANCH_A,
            "d".repeat(64),
            JSON.stringify(ids.map(play)),
            at,
          ],
        );
      const own = async () => (await find(teacher, { setId: OWN })).items[0];
      expect((await own()).use.assignments).toBe(0);
      await assign(661, "2026-12-11T00:00:00Z", [first]);
      // 한 과제에 두 발행본이 같이 들어도 그 과제는 한 번이다
      await assign(662, "2026-12-12T00:00:00Z", [first, second]);
      expect((await own()).use).toMatchObject({
        assignments: 2,
        lastUsedOn: "2026-12-12",
      });
      const unused = await find(teacher, { unused: true, limit: 100 });
      expect(unused.items.map((item) => item.ref.setId)).not.toContain(OWN);
      const { sets } = await find(teacher, { view: "sets", setId: OWN });
      expect(sets[0].assignments).toBe(2);
      // 앞의 네 학생은 첫 발행본, 다섯째는 둘째 발행본. 첫 학생이 다시 푼 것은 첫 답만 센다
      const answers: [string, string, boolean][] = [
        ...students
          .slice(0, 4)
          .map((id): [string, string, boolean] => [id, first, true]),
        [students[4], second, false],
        [students[0], second, false],
      ];
      for (const [at, [student, id, correct]] of answers.entries())
        await fixture.pg.query(
          `INSERT INTO english_listening_practice_run(id, student_id, owner_id, branch_id, set_id, item_id, state, phase,
             first_try_correct, started_at, finished_at) VALUES ($1,$2,$3,$4,$5,$6,'{}','done',$7,$8,$8)`,
          [
            uuid(670 + at),
            student,
            TEACHER,
            BRANCH_A,
            id,
            ownItemId(id, question),
            correct,
            `2026-12-13T0${at}:00:00Z`,
          ],
        );
      expect((await own()).use).toMatchObject({
        answered: 5,
        correctRate: 0.8,
      });
    });

    it("정답률은 다섯 명부터, 학생마다 첫 답으로, 내 학생만", async () => {
      let n = 700;
      const run = (
        student: string,
        correct: boolean | null,
        at: string,
        [owner, branch]: [string, string] = [TEACHER, BRANCH_A],
      ) =>
        fixture.pg.query(
          `INSERT INTO english_listening_practice_run(id, student_id, owner_id, branch_id, set_id, item_id, state, phase,
             first_try_correct, started_at, finished_at) VALUES ($1,$2,$3,$4,$5,$6,'{}',$7,$8,$9,$10)`,
          [
            uuid(n++),
            student,
            owner,
            branch,
            LOW.setId,
            low.itemId,
            correct === null ? "question" : "done",
            correct,
            at,
            correct === null ? null : at,
          ],
        );
      const use = async (viewer: ScopeViewer) =>
        (await find(viewer, { setId: LOW.setId })).items[0].use;
      for (const student of students.slice(0, 4))
        await run(student, true, "2026-12-06T00:00:00Z");
      await run(students[0], false, "2026-12-07T00:00:00Z");
      await run(students[4], null, "2026-12-06T00:00:00Z");
      await run(students[5], false, "2026-12-06T00:00:00Z", [
        OUTSIDER,
        BRANCH_B,
      ]);
      expect(await use(teacher)).toMatchObject({
        answered: 4,
        correctRate: null,
      });
      await run(students[6], false, "2026-12-06T00:00:00Z");
      expect(await use(teacher)).toMatchObject({
        answered: 5,
        correctRate: 0.8,
      });
      expect(await use(outsider)).toMatchObject({
        answered: 1,
        correctRate: null,
      });
    });
  });
});
