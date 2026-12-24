// @vitest-environment node
/** 채우기 도구 — 계획은 쓸 수 없는 거래에서 세기만 하고, 두 번 써도 문항마다 한 줄이다. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ENGLISH_ITEM_STORES } from "@/lib/english/items/sources";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";
import {
  backfillEnglishItems,
  classifyEnglishItems,
} from "../../../scripts/english-items/backfill";
import {
  classifyingModel,
  englishItemPglite,
  listeningDocument,
  practiceSet,
  question,
  questionSet,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

vi.mock("server-only", () => ({}));

describe("문항 표 채우기", () => {
  let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
  beforeEach(async () => {
    fixture = await englishItemPglite();
    await fixture.putPracticeSet(practiceSet("low", 100));
    await fixture.putPracticeSet(practiceSet("original", 200));
    await fixture.putListeningSet(listeningDocument({ id: uuid(1) }));
    await fixture.putQuestionSet(
      questionSet({ id: uuid(3), questions: [question(), question()] }),
    );
  });
  const run = async (write: boolean, setId?: string) => {
    const lines: string[] = [];
    const { failed } = await backfillEnglishItems(
      fixture.db,
      { stores: ENGLISH_ITEM_STORES, setId, write },
      (line) => lines.push(line),
    );
    return { lines, failed };
  };
  const rows = async () =>
    (
      await fixture.pg.query<{ code: string; parent: string | null }>(
        `SELECT code, metadata->'source'->>'parentCode' AS parent FROM english_item
         WHERE removed_at IS NULL ORDER BY family_order, number, code`,
      )
    ).rows;

  it("계획 → 쓰기 → 다시 쓰기", async () => {
    const plan = await run(false);
    expect(plan.lines).toEqual([
      "연습 세트 2개 — 새로 6 · 바뀜 0 · 그대로 0 · 거둠 0",
      "은행 묶음 0개 — 새로 0 · 바뀜 0 · 그대로 0 · 거둠 0",
      "듣기 자료 1개 — 새로 1 · 바뀜 0 · 그대로 0 · 거둠 0",
      "지문 세트 1개 — 새로 2 · 바뀜 0 · 그대로 0 · 거둠 0",
      "은행 지문 0개 — 새로 0 · 바뀜 0 · 그대로 0 · 거둠 0",
      "계획만 세웠습니다. 쓰려면 --write 를 붙입니다.",
    ]);
    expect(await rows()).toEqual([]);
    const written = await run(true);
    expect(written.lines.slice(0, 5)).toEqual(plan.lines.slice(0, 5));
    const first = await rows();
    expect(first).toHaveLength(9);
    // 실제 기출을 먼저 넣어 변형이 한 번에 원본의 코드를 찾는다
    expect(first.filter((row) => row.parent)).toHaveLength(3);
    const again = await run(true);
    expect(again.lines[0]).toBe(
      "연습 세트 2개 — 새로 0 · 바뀜 0 · 그대로 6 · 거둠 0",
    );
    expect(await rows()).toEqual(first);
  });

  it("🔴 계획은 쓸 수 없는 거래에서만 읽는다", async () => {
    const modes: string[] = [];
    const watched: PracticeDatabase = {
      query: async () => {
        throw new Error("거래 밖에서 읽었다");
      },
      transaction: (work) =>
        fixture.db.transaction(async (tx) => {
          const result = await work(tx);
          const [mode] = await tx.query<{ transaction_read_only: string }>(
            "SHOW transaction_read_only",
          );
          modes.push(mode.transaction_read_only);
          return result;
        }),
    };
    const { failed } = await backfillEnglishItems(
      watched,
      { stores: ENGLISH_ITEM_STORES, write: false },
      () => {},
    );
    expect(failed).toBe(0);
    expect(modes.length).toBeGreaterThan(6);
    expect(new Set(modes)).toEqual(new Set(["on"]));
  });

  it("뺀 자료와 문항은 까닭을 찍고, 한 자료가 실패해도 나머지는 이어 간다", async () => {
    const noGrade = listeningDocument({ id: uuid(5) });
    noGrade.level = null;
    noGrade.groups[0].questions[0].metadata!.level = null;
    delete noGrade.groups[0].transcript.speechPace;
    await fixture.putListeningSet(noGrade);
    const noStem = listeningDocument({ id: uuid(6) });
    noStem.groups[0].questions[0].prompt = " ";
    await fixture.putListeningSet(noStem);
    const { lines } = await run(true);
    expect(lines).toContain(`  - ${uuid(5)} 뺌: 학년이 적혀 있지 않습니다.`);
    expect(lines).toContain(`  - ${uuid(6)} 1번 뺌: 발문이 비어 있습니다.`);
    expect(await rows()).toHaveLength(9);

    await fixture.pg.exec(
      `TRUNCATE english_item; ALTER TABLE english_item ADD CHECK (store <> 'listening_set')`,
    );
    const broken = await run(true);
    expect(broken.failed).toBe(1);
    expect(await rows()).toHaveLength(8);
  });

  it("하나만 고를 수 있고, 지운 원본은 거둔다", async () => {
    await run(true);
    await fixture.pg.exec(`DELETE FROM english_question_set`);
    const plan = await run(false);
    expect(plan.lines[3]).toBe(
      "지문 세트 1개 — 새로 0 · 바뀜 0 · 그대로 0 · 거둠 2",
    );
    await run(true, uuid(1));
    expect(await rows()).toHaveLength(9);
    await run(true, uuid(3));
    expect(await rows()).toHaveLength(7);
  });

  describe("--classify", () => {
    const classify = async (
      write: boolean,
      call = vi.fn(classifyingModel()),
      over: { limit?: number; setId?: string } = {},
    ) => {
      const lines: string[] = [];
      const result = await classifyEnglishItems(
        fixture.db,
        { stores: ENGLISH_ITEM_STORES, write, ...over },
        call,
        (line) => lines.push(line),
      );
      return { lines, calls: call.mock.calls.length, ...result };
    };
    const waiting = async () =>
      (
        await fixture.pg.query(
          `SELECT 1 FROM english_item WHERE classify_state = 'waiting'`,
        )
      ).rows.length;

    it("계획은 부르지 않고 센다 → 가른다 → 남은 것이 없다", async () => {
      await run(true);
      expect(await classify(false)).toEqual({
        failed: 0,
        calls: 0,
        lines: [
          "연습 세트 2개 — 가를 문항 6 · 부를 횟수 2",
          "은행 묶음 0개 — 가를 문항 0 · 부를 횟수 0",
          "듣기 자료 1개 — 가를 문항 1 · 부를 횟수 1",
          "지문 세트 1개 — 가를 문항 2 · 부를 횟수 1",
          "은행 지문 0개 — 가를 문항 0 · 부를 횟수 0",
          "계획만 세웠습니다. 가르려면 --write 를 붙입니다.",
        ],
      });
      expect(await waiting()).toBe(9);
      expect(await classify(true)).toMatchObject({ failed: 0, calls: 4 });
      expect(await waiting()).toBe(0);
      expect(await classify(true)).toMatchObject({ calls: 0 });
    });

    it("--limit 만큼만, --set 만", async () => {
      await run(true);
      await classify(true, undefined, { limit: 4 });
      expect(await waiting()).toBe(5);
      await classify(true, undefined, { setId: uuid(3) });
      expect(await waiting()).toBe(3);
    });

    it("잇달아 세 번 실패하면 멈춘다 — 남은 문항의 횟수를 태우지 않는다", async () => {
      await run(true);
      const broken = vi.fn(async (): Promise<string> => {
        throw new Error("로그인 필요");
      });
      const result = await classify(true, broken);
      expect(result).toMatchObject({ failed: 3, calls: 3 });
      expect(result.lines.at(-1)).toMatch(/^잇달아 실패해 멈췄습니다/);
      const { rows: untouched } = await fixture.pg.query(
        `SELECT 1 FROM english_item WHERE classify_tries = 0`,
      );
      expect(untouched).toHaveLength(2);
    });
  });
});
