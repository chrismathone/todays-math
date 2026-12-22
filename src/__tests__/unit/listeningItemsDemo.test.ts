/**
 * «듣기 문항» 시연 자료(2026-12-22) — 계약을 지나고, 거르기 · 개수 · 이어 보기가 서로 맞는가.
 * 뒷단이 같은 계약으로 답할 때 화면이 기대하는 뜻이기도 하다.
 */
import { describe, expect, it } from "vitest";
import {
  englishItemPageSchema,
  type EnglishItemPage,
  type EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import { listeningPracticeSetSchema } from "@/contracts/listeningPractice.contract";
import { createDemoItems } from "@/components/english/listening/practice-teacher/demoItems";
import {
  demoCatalog,
  fabricatedPracticeSet,
} from "@/components/english/listening/practice-teacher/demoData";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";

const demo = createDemoItems(demoCatalog([]));
function all(query: Omit<EnglishItemQuery, "skill">) {
  const pages: EnglishItemPage[] = [];
  let cursor: string | null = null;
  do {
    const page = englishItemPageSchema.parse(
      demo.search({ skill: "listening", ...query, cursor }),
    );
    pages.push(page);
    cursor = page.nextCursor;
  } while (cursor);
  return {
    pages,
    items: pages.flatMap((p) => p.items),
    sets: pages.flatMap((p) => p.sets),
  };
}

describe("듣기 문항 시연 자료", () => {
  it("문항 수백 개가 모두 계약을 지나고, 코드와 자리가 겹치지 않는다", () => {
    const { items, pages } = all({ limit: 100 });
    expect(items.length).toBeGreaterThan(900);
    expect(pages[0]!.total).toBe(items.length);
    expect(new Set(items.map((i) => i.code)).size).toBe(items.length);
    expect(
      new Set(items.map((i) => `${i.ref.setId}/${i.ref.itemId}`)).size,
    ).toBe(items.length);
    // 화면이 나눠 보일 갈래가 다 있다
    expect(new Set(items.map((i) => i.origin))).toEqual(
      new Set(["national", "national_variant", "ai", "authored", "pdf"]),
    );
    expect(items.some((i) => !i.assignable && i.blockedReason)).toBe(true);
    expect(items.some((i) => i.prompt.length > 120)).toBe(true);
  });

  it("가짜라는 것이 발문에 드러난다", () => {
    for (const item of demo.rows) expect(item.prompt).toMatch(/^예시 · /);
  });

  it("개수는 그 칸만 풀었을 때의 수 — 고르면 그만큼 나온다", () => {
    const base = { grades: ["중2" as const], types: ["reply" as const] };
    const page = demo.search({ skill: "listening", ...base });
    for (const [type, n] of Object.entries(page.facets.types)) {
      expect(all({ ...base, types: [type as "reply"] }).items).toHaveLength(n);
    }
    // 고른 칸의 개수는 고름에 줄지 않는다
    expect(Object.keys(page.facets.types).length).toBeGreaterThan(3);
    expect(page.total).toBe(page.facets.types.reply);
  });

  it("이어 보기는 겹치지도 빠지지도 않는다 · 차례가 바뀌지 않는다", () => {
    for (const sort of [
      "recent",
      "source",
      "difficulty",
      "least_used",
    ] as const) {
      const small = all({ sort, grades: ["중1"], limit: 37 }).items;
      const big = all({ sort, grades: ["중1"], limit: 100 }).items;
      expect(small.map((i) => i.code)).toEqual(big.map((i) => i.code));
    }
  });

  it("묶음 보기 — 회차의 넷은 이어서 나오고, 맞는 문항 수가 붙는다", () => {
    const { sets } = all({ view: "sets", sort: "source", types: ["number"] });
    const family = sets.filter((s) => s.family === sets[0]!.family);
    expect(family).toHaveLength(4);
    expect(sets.slice(0, 4)).toEqual(family);
    for (const set of sets)
      expect(set.matched).toBe(
        all({ setId: set.setId, types: ["number"] }).items.length,
      );
  });

  it("찾기는 발문 · 묶음 · 소재 · 낱말 · 코드까지 — 대본은 찾지 않는다", () => {
    const one = demo.rows[5]!;
    expect(all({ q: one.code }).items.map((i) => i.code)).toEqual([one.code]);
    expect(all({ q: "science fair next week" }).items).toEqual([]);
  });

  it("빠르기 · 길이 · 낸 적 없음 · 내 것만", () => {
    for (const item of all({ wordsPerMinute: [0, 120] }).items)
      expect(
        item.metadata.skill === "listening" &&
          item.metadata.audio.wordsPerMinute! <= 120,
      ).toBe(true);
    expect(all({ unused: true }).items.every((i) => !i.use.assignments)).toBe(
      true,
    );
    expect(all({ mine: true }).items.every((i) => i.mine)).toBe(true);
  });
});

describe("시연 원천", () => {
  it("목록 · 하나 · 고치기 — 고친 값은 다시 읽어도 남는다", async () => {
    const source = createLocalTeacherSource();
    const page = await source.items({ skill: "listening" });
    const code = page.items[0]!.code;
    const saved = await source.patchItem(code, {
      difficulty: "high",
      theme: null,
      keywords: ["festival"],
    });
    expect(saved).toMatchObject({ difficulty: "high", theme: null });
    expect(saved.metadata.provenance).toMatchObject({
      difficulty: "teacher",
      theme: "teacher",
      keywords: "teacher",
    });
    expect(await source.item(code)).toEqual(saved);
    await expect(source.item("EL11-ZZZZ")).rejects.toMatchObject({
      status: 404,
    });
  });

  it("목록의 문항마다 본문(대본 · 보기 · 정답)이 열린다 — 만든 자료도", async () => {
    const source = createLocalTeacherSource();
    for (const origin of [
      "national_variant",
      "ai",
      "authored",
      "pdf",
    ] as const) {
      const { items } = await source.items({
        skill: "listening",
        origins: [origin],
      });
      const row = items[0]!;
      const body = await source.previewSet(row.ref.setId);
      const item = body.set.items.find((i) => i.itemId === row.ref.itemId)!;
      expect(item.stemKo).toBe(row.prompt);
      expect(item.number).toBe(row.number);
    }
  });

  it("지어낸 세트의 본문은 연습 세트 계약을 지난다", () => {
    for (const set of demoCatalog([]).slice(0, 6))
      expect(
        listeningPracticeSetSchema.safeParse(fabricatedPracticeSet(set))
          .success,
      ).toBe(true);
  });
});
