// @vitest-environment node
/** 저장한 뒤 문항 표에 맞추기 — 표가 없거나 실패해도 저장은 그대로다. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  tasks: [] as (() => Promise<void>)[],
  outside: false,
  log: vi.fn(async () => true),
  set: { id: "00000000-0000-4000-8000-000000000009" },
  fail: false,
  db: null as unknown,
  transport: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (task: () => Promise<void>) => {
    if (mocks.outside) throw new Error("요청 밖");
    mocks.tasks.push(task);
  },
}));
vi.mock("@/lib/english/items/transport", () => ({
  englishItemClassifyTransport: mocks.transport,
}));
vi.mock("@/lib/english/listening/practice/runtime.server", () => ({
  get practiceDatabase() {
    return mocks.db;
  },
}));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: mocks.log }));
vi.mock("@/lib/english/listening/runtime/database", async (original) => ({
  ...(await original<
    typeof import("@/lib/english/listening/runtime/database")
  >()),
  lock: vi.fn(),
  teacher: vi.fn(async () => ({ id: "t", menus: ["english-bank"] })),
}));
vi.mock("@/lib/english/listening/runtime/sets", () => {
  const save = async () => {
    if (mocks.fail) throw new Error("저장 실패");
    return mocks.set;
  };
  return Object.fromEntries(
    [
      "createSet",
      "updateSet",
      "reviewSet",
      "publishSet",
      "deleteSet",
      "setDetail",
    ].map((name) => [name, save]),
  );
});
vi.mock("@/lib/english/listening/runtime/compose", () => ({
  composeListeningSet: async () => {
    if (mocks.fail) throw new Error("저장 실패");
    return mocks.set;
  },
}));

import {
  englishExamChanged,
  englishItemSetChanged,
  refreshSavedEnglishItems,
} from "@/lib/english/items/capture";
import type { ListeningDatabase } from "@/lib/english/listening/runtime/database";
import { createListeningRuntime } from "@/lib/english/listening/runtime/service";
import { AiConfigError, AiGenerationError } from "@/lib/ai/errors";
import {
  classifyingModel,
  englishItemPglite,
  listeningDocument,
  questionSet,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

beforeEach(() => {
  mocks.tasks.length = 0;
  mocks.outside = false;
  mocks.fail = false;
  mocks.log.mockClear();
  mocks.transport.mockReset();
});

describe("저장한 뒤 맞추기", () => {
  const ref = { store: "listening_set", setId: uuid(1) } as const;

  it("원본을 다시 읽어 넣는다", async () => {
    const fixture = await englishItemPglite();
    await fixture.putListeningSet(listeningDocument({ id: ref.setId }));
    await refreshSavedEnglishItems(
      async () => fixture.db,
      async () => [ref],
    );
    const { rows } = await fixture.pg.query(`SELECT code FROM english_item`);
    expect(rows).toHaveLength(1);
    expect(mocks.log).not.toHaveBeenCalled();
  });

  it("학년이 없어 줄을 못 만드는 자료는 조용히 지나간다", async () => {
    const fixture = await englishItemPglite();
    const document = listeningDocument({ id: ref.setId });
    document.level = null;
    document.groups[0].questions[0].metadata!.level = null;
    delete document.groups[0].transcript.speechPace;
    await fixture.putListeningSet(document);
    await refreshSavedEnglishItems(
      async () => fixture.db,
      async () => [ref],
    );
    expect(mocks.log).not.toHaveBeenCalled();
  });

  it("표가 아직 없으면 조용히, 그 밖의 실패는 기록만 남기고 던지지 않는다", async () => {
    const fixture = await englishItemPglite();
    await fixture.putListeningSet(listeningDocument({ id: ref.setId }));
    await fixture.pg.exec(`ALTER TABLE english_item RENAME TO gone`);
    const run = () =>
      refreshSavedEnglishItems(
        async () => fixture.db,
        async () => [ref],
      );
    await run();
    expect(mocks.log).not.toHaveBeenCalled();
    await fixture.pg.exec(
      `ALTER TABLE gone RENAME TO english_item; ALTER TABLE english_item ADD CHECK (words > 1000)`,
    );
    await run();
    expect(mocks.log).toHaveBeenCalledTimes(1);
    expect(mocks.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "english-item-refresh",
        context: ref,
      }),
    );
  });

  it("응답 뒤로 미루고, 요청 밖에서는 아무것도 하지 않는다", () => {
    englishItemSetChanged(ref);
    englishExamChanged({ id: uuid(2), userId: uuid(3) });
    expect(mocks.tasks).toHaveLength(2);
    mocks.outside = true;
    expect(() => englishItemSetChanged(ref)).not.toThrow();
  });
});

describe("맞춘 뒤 AI 로 가르기", () => {
  const listening = { store: "listening_set", setId: uuid(1) } as const;
  const reading = { store: "question_set", setId: uuid(3) } as const;
  let fixture: Awaited<ReturnType<typeof englishItemPglite>>;
  const states = async () =>
    (
      await fixture.pg.query<{ state: string; tries: number }>(
        `SELECT classify_state AS state, classify_tries AS tries FROM english_item`,
      )
    ).rows;
  /** 저장하는 라우트가 응답을 낸 뒤 */
  const settle = async () => {
    for (const task of mocks.tasks.splice(0)) await task();
  };
  beforeEach(async () => {
    fixture = await englishItemPglite();
    mocks.db = fixture.db;
    await fixture.putListeningSet(listeningDocument({ id: listening.setId }));
  });

  it("저장하면 맞추고 이어서 가른다. 같은 글을 다시 저장하면 부르지 않는다", async () => {
    const call = vi.fn(classifyingModel());
    mocks.transport.mockResolvedValue(call);
    englishItemSetChanged(listening);
    await settle();
    expect(await states()).toEqual([{ state: "done", tries: 1 }]);
    englishItemSetChanged(listening);
    await settle();
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("음성을 아직 안 만든 듣기 대본은 부르지 않는다", async () => {
    const draft = listeningDocument({ id: listening.setId });
    draft.groups[0].audio = null;
    draft.revision = 2;
    await fixture.putListeningSet(draft);
    const call = vi.fn(classifyingModel());
    mocks.transport.mockResolvedValue(call);
    englishItemSetChanged(listening);
    await settle();
    expect(call).not.toHaveBeenCalled();
    expect(await states()).toEqual([{ state: "waiting", tries: 0 }]);
  });

  it("전송이 없거나 AI 를 이어 두지 않았으면 기록 없이 기다린다", async () => {
    mocks.transport.mockResolvedValueOnce(null);
    englishItemSetChanged(listening);
    await settle();
    mocks.transport.mockRejectedValueOnce(new AiConfigError("열쇠 없음"));
    englishItemSetChanged(listening);
    await settle();
    expect(mocks.log).not.toHaveBeenCalled();
    expect(await states()).toEqual([{ state: "waiting", tries: 0 }]);
  });

  it("부르다 실패하면 맞춘 줄은 남고 기록 하나를 남긴다", async () => {
    mocks.transport.mockResolvedValue(async () => {
      throw new AiGenerationError("끊김");
    });
    englishItemSetChanged(listening);
    await settle();
    expect(await states()).toEqual([{ state: "waiting", tries: 1 }]);
    expect(mocks.log.mock.calls).toEqual([
      [
        expect.objectContaining({
          action: "english-item-classify",
          context: listening,
        }),
      ],
    ]);
  });

  it("지워진 자료 · 시험 이름 바꾸기는 AI 를 부르지 않는다", async () => {
    const source = questionSet({ id: reading.setId });
    await fixture.putQuestionSet(source);
    englishItemSetChanged({ store: "listening_set", setId: uuid(77) });
    const exam = (
      await fixture.pg.query<{ id: string; user_id: string }>(
        `SELECT id::text, user_id::text FROM english_exam`,
      )
    ).rows[0];
    englishExamChanged({ id: exam.id, userId: exam.user_id });
    await settle();
    expect(await states()).toHaveLength(1);
    expect(mocks.transport).not.toHaveBeenCalled();
  });
});

describe("듣기 자료를 바꾸는 길마다 알린다", () => {
  const actor = { kind: "teacher", userId: "t" } as const;
  const database = {
    $transaction: async (run: (tx: object) => unknown) =>
      run({ $executeRawUnsafe: async () => 0 }),
  } as unknown as ListeningDatabase;
  const revision = { expectedRevision: 1 };
  const SAVES: [string, (r: ReturnType<typeof runtime>) => Promise<unknown>][] =
    [
      ["만들기", (r) => r.createSet(actor, {})],
      ["은행에서 엮기", (r) => r.composeSet(actor, {})],
      ["고치기", (r) => r.updateSet(actor, mocks.set.id, {})],
      ["음성 달기", (r) => r.attachSpeech(actor, mocks.set.id, {}, "g")],
      ["확인", (r) => r.reviewSet(actor, mocks.set.id, {})],
      ["발행", (r) => r.publishSet(actor, mocks.set.id, revision)],
      ["지우기", (r) => r.deleteSet(actor, mocks.set.id, revision)],
    ];
  const runtime = (changed: (id: string) => void) =>
    createListeningRuntime(database, undefined, { changed });

  it.each(SAVES)("%s", async (_, save) => {
    const changed = vi.fn();
    await save(runtime(changed));
    expect(changed.mock.calls).toEqual([[mocks.set.id]]);
    // 저장이 안 됐으면 알리지 않는다
    mocks.fail = true;
    await expect(save(runtime(changed))).rejects.toThrow("저장 실패");
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("읽기는 알리지 않고, 알림이 실패해도 저장은 성공이다", async () => {
    const changed = vi.fn(() => {
      throw new Error("알림 실패");
    });
    await runtime(changed).setDetail(actor, mocks.set.id);
    expect(changed).not.toHaveBeenCalled();
    for (const [, save] of SAVES)
      await expect(save(runtime(changed))).resolves.toBeDefined();
    expect(changed).toHaveBeenCalledTimes(SAVES.length);
  });
});
