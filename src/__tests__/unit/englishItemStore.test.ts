// @vitest-environment node
/** 문항 표에 맞추기 — 두 번 돌려도 하나 · 코드와 교사의 고침은 남는다 · 계획은 아무것도 쓰지 않는다. */
import { beforeEach, describe, expect, it } from "vitest";
import {
  composeEnglishItem,
  type EnglishItemClassification,
} from "@/lib/english/items/compose";
import {
  listeningItemDrafts,
  practiceItemDrafts,
  questionItemDrafts,
  type EnglishItemSetDraft,
} from "@/lib/english/items/draft";
import {
  editEnglishItem,
  englishItemCode,
  removeEnglishItems,
  syncEnglishItems,
} from "@/lib/english/items/store";
import {
  englishItemPglite,
  listeningDocument,
  practiceSet,
  question,
  questionSet,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const AT = "2026-12-22T00:00:00.000Z";
const practice = (set: ReturnType<typeof practiceSet>, version = 1) =>
  practiceItemDrafts({ set, version, updatedAt: AT });
function listening(document: ReturnType<typeof listeningDocument>) {
  const result = listeningItemDrafts({
    document,
    published: true,
    updatedAt: AT,
  });
  if (!result.ok) throw new Error(result.reason);
  return result.set;
}
const classified: EnglishItemClassification = {
  skill: "listening",
  theme: "leisure",
  topics: ["소풍 준비"],
  keywords: ["picnic"],
  explicitness: "explicit",
  grammar: ["modal"],
  format: "phone",
  register: "casual",
  situation: "소풍을 앞두고",
  relationship: "친구",
  changesMind: false,
  functions: ["부탁"],
  calculationSteps: null,
};

describe("영어 문항 저장", () => {
  let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
  beforeEach(async () => {
    fixture = await englishItemPglite();
  });
  const rows = async () =>
    (
      await fixture.pg.query<Record<string, never>>(
        `SELECT code, item_id, number, version, type, difficulty, theme, metadata, edits, classify_state, search,
           removed_at IS NOT NULL AS removed FROM english_item ORDER BY store, set_id, number, code`,
      )
    ).rows as unknown as {
      code: string;
      item_id: string;
      number: number;
      version: number;
      type: string;
      difficulty: string | null;
      theme: string | null;
      metadata: { source: { parentCode: string | null } } & Record<
        string,
        never
      >;
      edits: object;
      classify_state: string;
      search: string;
      removed: boolean;
    }[];
  const put = (set: EnglishItemSetDraft) =>
    syncEnglishItems(fixture.db, set, { write: true });

  it("계획은 세기만 하고, 두 번 써도 한 줄이다", async () => {
    const set = practice(practiceSet("mid", 100));
    const plan = await syncEnglishItems(fixture.db, set, { write: false });
    expect(plan).toEqual({
      added: 3,
      changed: 0,
      same: 0,
      removed: 0,
      stale: false,
    });
    expect(await rows()).toHaveLength(0);
    expect(await put(set)).toEqual(plan);
    const before = await rows();
    expect(before.map((row) => row.number)).toEqual([1, 2, 3]);
    for (const row of before) expect(row.code).toMatch(/^EL12-/);
    expect(await put(set)).toMatchObject({ added: 0, changed: 0, same: 3 });
    expect(await rows()).toEqual(before);
  });

  it("판이 올라가도 코드는 그대로다 · 늦게 온 옛 판은 덮지 않는다 · 빠진 문항은 거둔다", async () => {
    const document = listeningDocument({ id: uuid(1) });
    const second = structuredClone(document.groups[0]);
    second.id = uuid(71);
    second.questions[0].id = uuid(72);
    document.groups.push(second);
    await put(listening(document));
    const [first] = await rows();
    const next = structuredClone(document);
    next.revision = 2;
    next.title = "이름을 바꾼 자료";
    next.groups.pop();
    expect(await put(listening(next))).toMatchObject({
      changed: 1,
      removed: 1,
      added: 0,
    });
    const after = await rows();
    expect(after.find((row) => !row.removed)).toMatchObject({
      code: first.code,
      version: 2,
    });
    expect(await put(listening(document))).toMatchObject({ stale: true });
    expect(await rows()).toEqual(after);
    // 되살리면 앞의 코드가 돌아온다
    next.revision = 3;
    next.groups.push(second);
    expect(await put(listening(next))).toMatchObject({ added: 0, changed: 2 });
    expect((await rows()).every((row) => !row.removed)).toBe(true);
  });

  it("교사가 고친 칸은 원본이 바뀌어 다시 재도 남는다", async () => {
    const document = listeningDocument({ id: uuid(1) });
    await put(listening(document));
    const [{ code }] = await rows();
    expect(
      await editEnglishItem(fixture.db, code, {
        difficulty: "low",
        theme: "food_shopping",
        topics: ["장보기"],
      }),
    ).toBe(true);
    expect(await editEnglishItem(fixture.db, code, { type: "gist" })).toBe(
      true,
    );
    document.revision = 2;
    document.groups[0].transcript.lines![1].text = "Are you hungry now?";
    await put(listening(document));
    const [row] = await rows();
    expect(row).toMatchObject({
      code,
      version: 2,
      type: "gist",
      difficulty: "low",
      theme: "food_shopping",
      metadata: {
        ability: "main_idea",
        topics: ["장보기"],
        script: { words: 21 },
        provenance: {
          type: "teacher",
          difficulty: "teacher",
          theme: "teacher",
          topics: "teacher",
        },
      },
    });
    expect(row.search).toContain("음식 · 쇼핑");
    expect(await put(listening(document))).toMatchObject({ same: 1 });
    expect(
      await editEnglishItem(fixture.db, "EL12-9999", { theme: null }),
    ).toBe(false);
  });

  it("분류는 글이 그대로일 때만 남는다", async () => {
    const document = listeningDocument({ id: uuid(1) });
    await put(listening(document));
    await fixture.pg.query(
      `UPDATE english_item SET classified = $1, classify_state = 'done'`,
      [JSON.stringify(classified)],
    );
    document.revision = 2;
    document.title = "이름만 바꿈";
    await put(listening(document));
    expect((await rows())[0]).toMatchObject({
      classify_state: "done",
      theme: "leisure",
      metadata: { script: { situation: "소풍을 앞두고", format: "phone" } },
    });
    document.revision = 3;
    document.groups[0].transcript.lines![1].text = "Are you hungry now?";
    await put(listening(document));
    expect((await rows())[0]).toMatchObject({
      classify_state: "waiting",
      theme: null,
      metadata: { script: { situation: null, format: "dialogue" } },
    });
  });

  it("변형은 같은 회차 · 같은 번호의 실제 기출을 가리킨다", async () => {
    await put(practice(practiceSet("original", 100)));
    await put(practice(practiceSet("mid", 200)));
    const all = await rows();
    expect(all.slice(3).map((row) => row.metadata.source.parentCode)).toEqual(
      all.slice(0, 3).map((row) => row.code),
    );
    expect(all[0].metadata.source.parentCode).toBeNull();
  });

  it("지문 세트 — 자리를 옮기거나 고쳐도 같은 문항이고, 지우고 새로 쓰면 다른 문항이다", async () => {
    const [a, b, c] = ["A", "B", "C"].map((tag) =>
      question({ prompt: `${tag} 글의 주제로 알맞은 것은?` }),
    );
    const source = questionSet({ id: uuid(1), questions: [a, b, c] });
    const save = (questions: typeof source.questions, revision: number) =>
      put(questionItemDrafts({ ...source, questions, revision }));
    await save([a, b, c], 1);
    const code = Object.fromEntries(
      (await rows()).map((row) => [row.search.split("\n")[2][0], row.code]),
    );
    // C 를 맨 앞으로, B 는 고치고, 끝에 새 문항
    const edited = { ...b, prompt: "다시 쓴 발문은?" };
    const added = { ...a, prompt: "새 문항의 주제는?" };
    await save([c, edited, a, added], 2);
    const now = (await rows()).filter((row) => !row.removed);
    expect(now.map((row) => row.code).slice(0, 3)).toEqual([
      code.c,
      code.b,
      code.a,
    ]);
    expect(Object.values(code)).not.toContain(now[3].code);
    // 똑같은 문항이 둘이어도 두 줄이다
    await save([a, a], 3);
    expect(
      new Set(
        (await rows()).filter((row) => !row.removed).map((row) => row.item_id),
      ).size,
    ).toBe(2);
  });

  it("🔴 적힌 줄 어느 칸에도 대본 · 지문 · 해설 · 정답 보기의 글이 없다", async () => {
    const document = listeningDocument({ id: uuid(1) });
    const source = questionSet({ id: uuid(3) });
    await put(listening(document));
    await put(questionItemDrafts(source));
    const { rows: written } = await fixture.pg.query<{ row: string }>(
      `SELECT to_jsonb(i)::text AS row FROM english_item i`,
    );
    expect(written).toHaveLength(2);
    const [group] = document.groups;
    const [asked] = source.questions;
    const secrets = [
      ...group.transcript.lines!.filter((line) => line.speaker !== "N"),
      ...group.questions[0].choices,
    ].map(({ text }) => text);
    secrets.push(
      group.questions[0].explanation,
      ...source.passage.split(/(?<=\.)\s+/),
      ...asked.options,
      asked.explanation,
      asked.evidence,
    );
    expect(secrets.length).toBeGreaterThan(15);
    for (const { row } of written)
      for (const secret of secrets) expect(row).not.toContain(secret);
  });

  it("코드가 겹치면 다시 뽑는다", async () => {
    const draws = [0, 0, 0, 0];
    const queue = [...draws, ...draws, 1, 1, 1, 1];
    const random = (below: number) => (queue.shift() ?? 7) % below;
    const document = listeningDocument({ id: uuid(1) });
    await syncEnglishItems(fixture.db, listening(document), {
      write: true,
      random,
    });
    await syncEnglishItems(
      fixture.db,
      listening(listeningDocument({ id: uuid(2) })),
      { write: true, random },
    );
    expect((await rows()).map((row) => row.code)).toEqual([
      "EL12-2222",
      "EL12-3333",
    ]);
    expect(englishItemCode("reading", "고3", () => 0)).toBe("ER23-2222");
  });

  it("지운 원본의 문항은 거둔다 · 계정이 지워지면 같이 지워진다", async () => {
    await put(listening(listeningDocument({ id: uuid(1) })));
    await removeEnglishItems(fixture.db, {
      store: "listening_set",
      setId: uuid(1),
    });
    expect((await rows())[0].removed).toBe(true);
    await fixture.pg.exec(`DELETE FROM "user" WHERE id = '${uuid(811)}'`);
    expect(await rows()).toHaveLength(0);
  });
});

describe("값 합치기", () => {
  const [draft] = listening(listeningDocument({ id: uuid(1) })).items;
  it("원본이나 만들기가 준 칸은 분류가 덮지 않는다", () => {
    const known = structuredClone(draft);
    known.metadata.topics = ["원본의 주제"];
    known.metadata.provenance.topics = "source";
    const item = composeEnglishItem(known, classified, {});
    expect(item.metadata.topics).toEqual(["원본의 주제"]);
    expect(item.metadata.keywords).toEqual(["picnic"]);
    expect(item.metadata.provenance).toMatchObject({
      topics: "source",
      keywords: "ai",
      theme: "ai",
      "script.situation": "ai",
    });
  });
  it("분류가 모른다고 한 칸은 잰 값을 지우지 않는다", () => {
    const item = composeEnglishItem(
      draft,
      { ...classified, format: null, theme: null },
      {},
    );
    expect(item.metadata).toMatchObject({ script: { format: "dialogue" } });
    expect(item.metadata.provenance).not.toHaveProperty("theme");
  });
  it("교사가 비운 칸은 비워 둔다", () => {
    expect(
      composeEnglishItem(draft, classified, { theme: null }),
    ).toMatchObject({
      theme: null,
      metadata: { provenance: { theme: "teacher" } },
    });
  });
});
