/**
 * «듣기 문항» 화면의 순수 함수(2026-12-22) — 조건 ↔ 찾기 계약, 묶음 한 줄로 모으기, 담기, 메타데이터 줄.
 */
import { describe, expect, it } from "vitest";
import {
  ENGLISH_PICKED_ITEMS_MAX,
  englishItemQuerySchema,
  englishPickedItemsSchema,
  type EnglishItemRow,
  type EnglishItemSetRow,
} from "@/contracts/englishItem.contract";
import {
  EMPTY_FILTERS,
  addPicks,
  classificationLines,
  clearChip,
  familyRows,
  filterChips,
  lengthText,
  metadataGroups,
  movePick,
  pickedPrefill,
  pickedSummary,
  toItemQuery,
  type ItemFilters,
} from "@/components/english/listening/practice-teacher/itemsModel";
import { createDemoItems } from "@/components/english/listening/practice-teacher/demoItems";
import { demoCatalog } from "@/components/english/listening/practice-teacher/demoData";

const demo = createDemoItems(demoCatalog([]));
const row = (over: Partial<EnglishItemRow> = {}): EnglishItemRow => ({
  ...demo.rows[0]!,
  ...over,
});
const withRef = (itemId: string): EnglishItemRow =>
  row({ ref: { ...demo.rows[0]!.ref, itemId } });

describe("찾기 조건", () => {
  it("고르지 않은 칸은 싣지 않고, 고른 칸은 계약을 지난다", () => {
    expect(toItemQuery(EMPTY_FILTERS, "items", "recent")).toEqual({
      skill: "listening",
      view: "items",
      sort: "recent",
    });
    const filters: ItemFilters = {
      ...EMPTY_FILTERS,
      q: "  축제 ",
      origins: ["ai", "national"],
      grades: ["중2"],
      difficulties: ["high"],
      types: ["purpose"],
      themes: ["daily"],
      years: [2026],
      rounds: [1],
      abilities: ["inference"],
      speed: "fast",
      length: "short",
      unused: true,
      mine: true,
    };
    const query = toItemQuery(filters, "sets", "source");
    expect(englishItemQuerySchema.parse(query)).toMatchObject({
      q: "축제",
      view: "sets",
      sort: "source",
      origins: ["ai", "national"],
      years: [2026],
      rounds: [1],
      unused: true,
      mine: true,
    });
    expect(query.wordsPerMinute![0]).toBeLessThan(query.wordsPerMinute![1]);
    expect(query.words![0]).toBe(0);
  });

  it("고른 조건은 하나씩 지울 수 있는 칸이 되고, 다 지우면 빈 조건이다", () => {
    let filters: ItemFilters = {
      ...EMPTY_FILTERS,
      q: "축제",
      grades: ["중1", "중2"],
      types: ["reply"],
      years: [2025],
      rounds: [2],
      speed: "slow",
      length: "long",
      unused: true,
      mine: true,
    };
    const labels = filterChips(filters).map((c) => c.label);
    expect(labels).toEqual([
      "«축제»",
      "중1",
      "중2",
      "적절한 응답",
      "2025",
      "2회",
      "분당 120낱말까지",
      "121낱말부터",
      "낸 적 없음",
      "내 것",
    ]);
    for (const chip of filterChips(filters)) filters = clearChip(filters, chip);
    expect(filters).toEqual(EMPTY_FILTERS);
  });
});

describe("묶음 — 회차 하나가 한 줄", () => {
  const set = (over: Partial<EnglishItemSetRow>): EnglishItemSetRow => ({
    ...demo.sets[0]!,
    ...over,
  });
  const family = "middle2-2026-1";
  const cells = [
    set({
      setId: "a",
      family,
      origin: "national",
      difficulty: null,
      title: "중2 2026 1회 · 실제 기출",
    }),
    set({
      setId: "b",
      family,
      origin: "national_variant",
      difficulty: "low",
      title: "중2 2026 1회 · 변형 하",
    }),
    set({
      setId: "d",
      family,
      origin: "national_variant",
      difficulty: "high",
      title: "중2 2026 1회 · 변형 상",
    }),
  ];
  const own = set({
    setId: "z",
    family: null,
    origin: "ai",
    title: "축제 준비 · 듣기",
  });

  it("같은 family 는 한 줄의 칸으로, 만든 자료는 자료 하나가 한 줄", () => {
    const rows = familyRows([cells[0]!, own, cells[1]!, cells[2]!]);
    expect(rows.map((r) => r.title)).toEqual([
      "중2 2026 1회",
      "축제 준비 · 듣기",
    ]);
    expect(rows[0]!.cells.map((c) => c.set?.setId ?? null)).toEqual([
      "a",
      "b",
      null,
      "d",
    ]);
    expect(rows[1]!.cells).toEqual([]);
    expect(rows[1]!.sets.map((s) => s.setId)).toEqual(["z"]);
  });

  it("같은 칸에 둘이 오면 버리지 않고 제 줄로 세운다", () => {
    const twin = set({
      setId: "b2",
      family,
      origin: "national_variant",
      difficulty: "low",
    });
    const rows = familyRows([...cells, twin]);
    expect(rows.flatMap((r) => r.sets.map((s) => s.setId)).sort()).toEqual([
      "a",
      "b",
      "b2",
      "d",
    ]);
  });

  it("한 문항의 난이도를 고쳐 묶음의 난이도가 비어도, 연습 세트 목록이 아는 자리에 둔다", () => {
    const mixed = { ...cells[1]!, difficulty: null };
    const rows = familyRows([cells[0]!, mixed], (id) =>
      id === "b" ? "low" : null,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.cells.map((c) => c.set?.setId ?? null)).toEqual([
      "a",
      "b",
      null,
      null,
    ]);
    // 어디에도 자리를 모르면 버리지 않고 제 줄로
    expect(
      familyRows([cells[0]!, mixed]).flatMap((r) => r.sets.map((x) => x.setId)),
    ).toEqual(["a", "b"]);
  });
});

describe("담기", () => {
  it("담은 차례를 지키고, 이미 담은 것과 못 내는 것은 건너뛴다", () => {
    const a = withRef("a");
    const b = withRef("b");
    const blocked = { ...withRef("c"), assignable: false };
    const first = addPicks([], [a]);
    const next = addPicks(first.picks, [b, a, blocked]);
    expect(next.picks.map((p) => p.ref.itemId)).toEqual(["a", "b"]);
    expect(next.added).toBe(1);
  });

  it(`한 과제에 ${ENGLISH_PICKED_ITEMS_MAX}문항까지`, () => {
    const many = Array.from({ length: ENGLISH_PICKED_ITEMS_MAX + 5 }, (_, i) =>
      withRef(`i${i}`),
    );
    const { picks, over } = addPicks([], many);
    expect(picks).toHaveLength(ENGLISH_PICKED_ITEMS_MAX);
    expect(over).toBe(5);
  });

  it("차례를 옮긴 그대로 과제 폼에 넘긴다 — 계약을 지난 값과 한 줄 요약", () => {
    const picks = ["a", "b", "c"].map(withRef);
    const moved = movePick(picks, 2, 0);
    const fill = pickedPrefill(moved)!;
    expect(fill.items.map((i) => i.itemId)).toEqual(["c", "a", "b"]);
    expect(englishPickedItemsSchema.parse(fill.items)).toEqual(fill.items);
    expect(fill.summary).toBe(pickedSummary(moved));
    expect(pickedPrefill([])).toBeNull();
  });

  it("요약은 문항 수와 모두 듣는 시간 — 길이를 모르는 문항이 있으면 그 수를 말한다", () => {
    const timed = (itemId: string, durationMs: number | null) => {
      const r = withRef(itemId);
      const m = r.metadata as Extract<
        EnglishItemRow["metadata"],
        { skill: "listening" }
      >;
      return { ...r, metadata: { ...m, audio: { ...m.audio, durationMs } } };
    };
    expect(pickedSummary([timed("a", 60_000), timed("b", 80_000)])).toBe(
      "2문항 · 2분 20초",
    );
    expect(pickedSummary([timed("a", 60_000), timed("b", null)])).toBe(
      "2문항 · 1분 0초 · 길이를 모르는 문항 1개",
    );
    expect(lengthText(59_600)).toBe("1:00");
  });
});

describe("메타데이터 줄", () => {
  it("어림한 난이도에는 «추정»을 붙인다", () => {
    const level = (r: EnglishItemRow) => classificationLines(r)[0]![1];
    expect(level(demo.rows.find((r) => r.origin === "national")!)).toBe(
      "중 · 추정",
    );
    const known = demo.rows.find(
      (r) => r.origin === "national_variant" && r.difficulty === "mid",
    )!;
    expect(level(known)).toBe("중");
  });

  it("모르는 값은 줄을 빼고, 줄이 없는 묶음은 이름도 없다", () => {
    const r = demo.rows.find((x) => x.origin === "ai")!;
    const m = r.metadata as Extract<
      EnglishItemRow["metadata"],
      { skill: "listening" }
    >;
    const full = metadataGroups(r);
    expect(full.map((g) => g.title)).toEqual([
      "음성",
      "대본",
      "정답을 찾는 길",
      "소재와 낱말",
      "만든 조건",
    ]);
    const text = JSON.stringify(full);
    expect(text).not.toMatch(/null|undefined|—|NaN/);
    // 화자 표지가 없는 대본 — 몇 명인지 적지 않는다(«1명»이라고 하지 않는다)
    const unknown = metadataGroups({
      ...r,
      metadata: {
        ...m,
        script: { ...m.script, speakers: null, voices: null, turns: 9 },
      },
    });
    expect(JSON.stringify(unknown)).not.toMatch(/말하는 사람|\d명|주고받은/);
    const bare = metadataGroups({
      ...r,
      metadata: {
        ...m,
        audio: {
          durationMs: null,
          wordsPerMinute: null,
          pauseMs: null,
          voice: null,
          voiceVendor: null,
          accent: null,
          sentenceTimed: false,
        },
        generation: null,
        source: {
          label: null,
          provider: null,
          school: null,
          textbook: null,
          year: null,
          round: null,
          month: null,
          number: null,
          parentCode: null,
        },
        standards: [],
      },
    });
    expect(bare.map((g) => g.title)).toEqual([
      "대본",
      "정답을 찾는 길",
      "소재와 낱말",
    ]);
  });
});
