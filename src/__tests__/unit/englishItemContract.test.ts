import { describe, expect, it } from "vitest";
import {
  englishItemCodeSchema,
  englishItemPatchSchema,
  englishItemPaths,
  englishItemQuerySchema,
  englishItemSetRowSchema,
  englishListeningMetadataSchema,
  englishPickedItemsSchema,
} from "@/contracts/englishItem.contract";

const ref = (itemId: string) => ({
  store: "practice_set" as const,
  setId: "00000000-0000-4000-8000-000000000001",
  version: 1,
  itemId,
});

describe("영어 문항 계약", () => {
  it("코드는 갈래 · 학년 · 헷갈리지 않는 글자 넷", () => {
    for (const code of ["EL12-K7M2", "ER23-Q4XZ"])
      expect(englishItemCodeSchema.safeParse(code).success).toBe(true);
    for (const code of ["EX12-K7M2", "EL14-K7M2", "EL12-K0M2", "EL12-K7M"])
      expect(englishItemCodeSchema.safeParse(code).success).toBe(false);
  });

  it("찾기 조건은 주소에 실려 그대로 돌아온다", () => {
    const query = { skill: "listening", q: "축제 & 연습", types: ["purpose"] };
    const url = new URL(englishItemPaths.list(query as never), "http://x");
    const read = JSON.parse(url.searchParams.get("query")!);
    expect(englishItemQuerySchema.parse(read)).toMatchObject({
      ...query,
      view: "items",
      limit: 40,
    });
  });

  it("담은 문항은 차례를 지키고 같은 문항을 두 번 받지 않는다", () => {
    const picked = [ref("b"), ref("a")];
    expect(englishPickedItemsSchema.parse(picked)).toEqual(picked);
    expect(
      englishPickedItemsSchema.safeParse([ref("a"), ref("a")]).success,
    ).toBe(false);
  });

  it("빈 고침은 받지 않고, null 은 비움으로 받는다", () => {
    expect(englishItemPatchSchema.safeParse({}).success).toBe(false);
    expect(englishItemPatchSchema.parse({ theme: null })).toEqual({
      theme: null,
    });
  });

  it("100초가 넘는 문항과 20분짜리 회차의 길이를 받는다", () => {
    const { audio } = englishListeningMetadataSchema.shape;
    expect(audio.shape.durationMs.parse(150_000)).toBe(150_000);
    expect(englishItemSetRowSchema.shape.durationMs.parse(20 * 60 * 1000)).toBe(
      1_200_000,
    );
  });
});
