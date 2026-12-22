// @vitest-environment node
/** 저장한 뒤 문항 표에 맞추기 — 표가 없거나 실패해도 저장은 그대로다. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  tasks: [] as (() => Promise<void>)[],
  outside: false,
  log: vi.fn(async () => true),
  set: { id: "00000000-0000-4000-8000-000000000009" },
  fail: false,
}));
vi.mock("server-only", () => ({}));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (task: () => Promise<void>) => {
    if (mocks.outside) throw new Error("요청 밖");
    mocks.tasks.push(task);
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
    ["createSet", "updateSet", "reviewSet", "deleteSet", "setDetail"].map(
      (name) => [name, save],
    ),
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
import {
  englishItemPglite,
  listeningDocument,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

beforeEach(() => {
  mocks.tasks.length = 0;
  mocks.outside = false;
  mocks.fail = false;
  mocks.log.mockClear();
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
