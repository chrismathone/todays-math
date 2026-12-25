// @vitest-environment node
/** 은행 시험지의 자동 구성 — 범위의 수 · 난이도 · 형식을 지키고, 같은 글은 한 번만 내고, 모자라면 다른 데서 채우지 않고 알린다. */
import { describe, expect, it } from "vitest";

import { seeded } from "@/lib/english/passage-engine/random";
import {
  composeBankSheet,
  type SheetCandidate,
} from "@/lib/english/reading-bank/sheetCompose";

type Tier = SheetCandidate["tier"];
const TIERS: Tier[] = ["하", "중", "상"];
let serial = 0;
const one = (
  type: string,
  tier: Tier,
  passage = `글 ${++serial}`,
): SheetCandidate => ({
  unitId: `${type}-${passage}`,
  version: 1,
  q: 1,
  scopeId: `고1:${type}`,
  type: type as SheetCandidate["type"],
  tier,
  passage,
  grouping: "single",
});
const many = (type: string, each: number) =>
  TIERS.flatMap((tier) => Array.from({ length: each }, () => one(type, tier)));
/** 한 지문 여러 문항 — `types` 만큼의 문항 */
const set = (
  name: string,
  grouping: "together" | "pool",
  types: string[],
  tiers: Tier[] = types.map(() => "중"),
): SheetCandidate[] =>
  types.map((type, i) => ({
    unitId: name,
    version: 1,
    q: i + 1,
    scopeId: "고1:장문",
    type: type as SheetCandidate["type"],
    tier: tiers[i]!,
    passage: name,
    grouping,
  }));
const count = <T>(items: readonly T[], of: (item: T) => string) =>
  items.reduce<Record<string, number>>(
    (sum, item) => ({ ...sum, [of(item)]: (sum[of(item)] ?? 0) + 1 }),
    {},
  );
const run = (
  input: Omit<Parameters<typeof composeBankSheet>[0], "random">,
  seed = 7,
) => composeBankSheet({ ...input, random: seeded(seed) });

describe("은행 시험지의 자동 구성", () => {
  it("범위마다 정한 수를 범위의 차례로 뽑는다", () => {
    const { picks, notes } = run({
      candidates: [...many("어법", 5), ...many("주제", 5)],
      allocations: [
        { scopeId: "고1:주제", count: 4 },
        { scopeId: "고1:어법", count: 6 },
      ],
    });
    expect(picks.map(({ scopeId }) => scopeId)).toEqual([
      ...Array(4).fill("고1:주제"),
      ...Array(6).fill("고1:어법"),
    ]);
    expect(notes).toEqual([]);
  });

  it("🔴 난이도와 형식을 정하면 범위가 갈려도 그 수를 맞춘다", () => {
    // 상 난이도는 주제에만 있다 — 어법에서 먼저 하 · 중을 다 쓰면 못 맞춘다
    const candidates = [
      ...Array.from({ length: 6 }, () => one("어법", "하")),
      ...Array.from({ length: 6 }, () => one("어법", "중")),
      ...many("주제", 3),
      ...many("단어 배열", 3),
    ];
    for (let seed = 1; seed <= 20; seed++) {
      const { picks, notes } = run(
        {
          candidates,
          allocations: [
            { scopeId: "고1:어법", count: 4 },
            { scopeId: "고1:주제", count: 4 },
            { scopeId: "고1:단어 배열", count: 2 },
          ],
          difficulty: { 하: 3, 중: 3, 상: 4 },
          formats: { 객관식: 8, 서술형: 2 },
        },
        seed,
      );
      expect(count(picks, ({ tier }) => tier)).toEqual({ 하: 3, 중: 3, 상: 4 });
      expect(notes).toEqual([]);
    }
  });

  it("정하지 않은 난이도는 남은 자리에만 든다", () => {
    const { picks } = run({
      candidates: many("어법", 10),
      allocations: [{ scopeId: "고1:어법", count: 10 }],
      difficulty: { 상: 7, 하: 0 },
    });
    expect(count(picks, ({ tier }) => tier)).toEqual({ 상: 7, 중: 3 });
  });

  it("🔴 난이도를 정하지 않으면 하 · 중 · 상을 고르게 뽑는다 — 쉬운 것으로 쏠리지 않는다", () => {
    const types = ["어법", "주제", "요지", "제목", "순서", "삽입"];
    const candidates = types.flatMap((type) => many(type, 12));
    const first = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const whole = run(
        { candidates, allocations: [{ scopeId: "고1:어법", count: 9 }] },
        seed,
      );
      expect(count(whole.picks, ({ tier }) => tier)).toEqual({
        하: 3,
        중: 3,
        상: 3,
      });
      // 범위마다 한 문항이어도 고르고, 앞 범위라고 늘 쉬운 것이 아니다
      const each = run(
        {
          candidates,
          allocations: types.map((type) => ({
            scopeId: `고1:${type}`,
            count: 1,
          })),
        },
        seed,
      );
      expect(count(each.picks, ({ tier }) => tier)).toEqual({
        하: 2,
        중: 2,
        상: 2,
      });
      first.add(each.picks[0]!.tier);
    }
    expect(first.size).toBe(3);
    // 한 난이도밖에 없으면 그것으로 채운다
    expect(
      run({
        candidates: Array.from({ length: 5 }, () => one("어법", "하")),
        allocations: [{ scopeId: "고1:어법", count: 5 }],
      }).picks,
    ).toHaveLength(5);
  });

  it("🔴 같은 글은 한 시험지에 한 번만 낸다 — 유형이 달라도", () => {
    const shared = Array.from({ length: 6 }, (_, i) => `같은 글 ${i}`);
    const candidates = [
      ...shared.map((passage) => one("어법", "중", passage)),
      ...shared.map((passage) => one("주제", "중", passage)),
    ];
    const { picks } = run({
      candidates,
      allocations: [
        { scopeId: "고1:어법", count: 3 },
        { scopeId: "고1:주제", count: 3 },
      ],
    });
    expect(picks).toHaveLength(6);
    expect(new Set(picks.map(({ passage }) => passage)).size).toBe(6);
  });

  it("모자라면 다른 범위 · 난이도로 채우지 않고 알린다", () => {
    const { picks, notes } = run({
      candidates: [
        ...Array.from({ length: 2 }, () => one("어법", "상")),
        ...Array.from({ length: 9 }, () => one("어법", "하")),
      ],
      allocations: [{ scopeId: "고1:어법", count: 8 }],
      difficulty: { 상: 5 },
    });
    expect(count(picks, ({ tier }) => tier)).toEqual({ 상: 2, 하: 3 });
    expect(notes).toEqual([
      "난이도 «상»은 5문항 가운데 2문항만 뽑았습니다. 다른 난이도로 채우지 않았습니다.",
    ]);
  });

  describe("장문", () => {
    const sets = [
      ...set("가", "together", ["글의 순서", "지칭 추론", "내용 일치"]),
      ...set("나", "together", ["제목", "어휘"]),
      ...set("다", "pool", ["주제", "어법", "어휘", "빈칸 추론", "조건 영작"]),
      ...set("라", "pool", ["요지", "지칭 추론", "단어 배열", "문장 삽입"]),
      ...set("마", "pool", ["주제", "어법"]),
    ];
    it.each([2, 3, 4, 5, 6, 7, 9, 11])(
      "%i문항을 딱 맞춰 채우고, 한 지문의 문항은 붙어 있다",
      (total) => {
        for (let seed = 1; seed <= 15; seed++) {
          const { picks, notes } = run(
            {
              candidates: sets,
              allocations: [{ scopeId: "고1:장문", count: total }],
            },
            seed,
          );
          expect(picks).toHaveLength(total);
          expect(notes).toEqual([]);
          const runs = picks
            .map(({ unitId }) => unitId)
            .filter((id, i, all) => id !== all[i - 1]);
          expect(new Set(runs).size).toBe(runs.length);
          const sizes = count(picks, ({ unitId }) => unitId);
          for (const [unitId, size] of Object.entries(sizes)) {
            expect(size).toBeGreaterThanOrEqual(2);
            const whole = sets.filter((x) => x.unitId === unitId);
            if (whole[0]!.grouping === "together")
              expect(size).toBe(whole.length);
            const qs = picks
              .filter((x) => x.unitId === unitId)
              .map(({ q }) => q);
            expect(qs).toEqual([...qs].sort((a, b) => a - b));
          }
        }
      },
    );

    it("한 문항으로는 장문을 낼 수 없다고 알린다", () => {
      const { picks, notes } = run({
        candidates: sets,
        allocations: [{ scopeId: "고1:장문", count: 1 }],
      });
      expect(picks).toEqual([]);
      expect(notes).toEqual([
        "고1 장문은 1문항 가운데 0문항만 뽑았습니다. 장문은 한 지문에 두 문항부터입니다.",
      ]);
    });

    it("장문에 쓴 난이도는 정한 수에서 뺀다", () => {
      const { picks } = run({
        candidates: [
          ...set("바", "together", ["제목", "어휘"], ["상", "상"]),
          ...many("어법", 6),
        ],
        allocations: [
          { scopeId: "고1:장문", count: 2 },
          { scopeId: "고1:어법", count: 6 },
        ],
        difficulty: { 상: 4 },
      });
      expect(count(picks, ({ tier }) => tier)["상"]).toBe(4);
      expect(picks).toHaveLength(8);
    });
  });

  it("씨앗이 다르면 다른 문항을 뽑는다", () => {
    const candidates = many("어법", 20);
    const allocations = [{ scopeId: "고1:어법", count: 5 }];
    const a = run({ candidates, allocations }, 1).picks.map((x) => x.unitId);
    const b = run({ candidates, allocations }, 2).picks.map((x) => x.unitId);
    expect(a).not.toEqual(b);
  });
});
