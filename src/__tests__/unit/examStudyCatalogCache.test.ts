import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  store: new Map<string, unknown>(),
  after: vi.fn(),
  catalog: vi.fn(async (course?: string) => ({ course, families: [] })),
  families: vi.fn(async () => []),
}));
vi.mock("next/cache", () => ({
  unstable_cache: (read: () => Promise<unknown>, key: string[]) => async () => {
    const id = key.join("|");
    if (!mocks.store.has(id)) mocks.store.set(id, await read());
    return mocks.store.get(id);
  },
}));
vi.mock("next/server", () => ({ after: mocks.after }));
vi.mock("@/lib/examStudy/runtime", () => ({
  loadStudyCatalog: mocks.catalog,
  loadStudyFamilies: mocks.families,
}));
vi.mock("@/lib/examStudy/textbookConcepts", () => ({
  attachStudyConcepts: (catalog: unknown) => catalog,
}));
vi.mock("@/lib/concept-blank/bank/runtime", () => ({
  getConceptBlankCoreGradeBank: () => ({ concepts: [] }),
}));

import { examStudyCatalogFor } from "@/lib/examStudy/catalogCache";

describe("기출 대비 연습의 유형 목록은 배포마다 한 번만 만든다", () => {
  beforeEach(() => {
    mocks.store.clear();
    vi.clearAllMocks();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("같은 배포 · 같은 과목이면 다시 만들지 않고, 엔진은 응답 뒤에 켜 둔다", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "a1");
    const first = await examStudyCatalogFor("중2");
    expect(mocks.after).not.toHaveBeenCalled();
    expect(await examStudyCatalogFor("중2")).toEqual(first);
    expect(mocks.catalog).toHaveBeenCalledTimes(1);
    expect(mocks.after).toHaveBeenCalledTimes(1);
    expect(mocks.families).not.toHaveBeenCalled();
    await mocks.after.mock.calls[0][0]();
    expect(mocks.families).toHaveBeenCalledTimes(1);
  });

  it("과목이나 배포가 바뀌면 새로 만든다", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "a1");
    await examStudyCatalogFor("중2");
    await examStudyCatalogFor("중3");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "b2");
    await examStudyCatalogFor("중2");
    expect(mocks.catalog.mock.calls.map(([course]) => course)).toEqual([
      "중2",
      "중3",
      "중2",
    ]);
  });

  it("배포가 아니거나 과목 없이 부르면 저장하지 않는다", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "");
    await examStudyCatalogFor("중2");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "a1");
    await examStudyCatalogFor();
    expect(mocks.store.size).toBe(0);
  });
});
