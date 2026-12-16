// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  CRUSH_BLOCKS_PER_LEVEL,
  CRUSH_COLORS,
  CRUSH_COLUMNS,
  CRUSH_DIFFICULTIES,
  CRUSH_DIFFICULTY_IDS,
  CRUSH_DROP_MS,
  CRUSH_DURATION_MS,
  CRUSH_LIT_MS,
  CRUSH_REFILL_BELOW,
  CRUSH_ROWS,
  crushAdvance,
  crushColorsOf,
  crushDifficulty,
  crushGroups,
  crushPalette,
  crushStart,
  crushSubmit,
  crushSummary,
  crushTick,
  normalizeCrushAnswer,
  type CrushBlock,
  type CrushState,
  crushComboPoints,
  crushManyPoints,
} from "@/lib/math-arcade/crush";
import { crushItem, fitsCrushBlock } from "@/lib/math-arcade/crushItems";
import { RAIN_GRADES } from "@/lib/math-arcade/rainItems";
import { arcadeRng } from "@/lib/math-arcade/rng";

function block(
  id: number,
  color: CrushBlock["color"],
  answer = id,
  lit = false,
  litAtMs?: number,
): CrushBlock {
  return {
    id,
    color,
    item: { text: `1+${answer - 1}`, answer, kind: "test" },
    lit,
    ...(litAtMs === undefined ? {} : { litAtMs }),
  };
}

/** 작은 판으로 규칙 하나만 본다 — 새 줄 보충은 끈다(보충은 아래 «새 줄 보충» 시험이 따로 본다). */
function game(columns: CrushState["columns"]): CrushState {
  return {
    ...crushStart("초3", 1),
    refillBelow: 0,
    columns: Array.from({ length: CRUSH_COLUMNS }, (_, i) => columns[i] ?? []),
  };
}

const count = (state: CrushState) => state.columns.flat().length;
const ids = (state: CrushState) =>
  new Set(state.columns.flat().map(({ id }) => id));

describe("계산 블록 판", () => {
  it("6×9 판의 아래 네 줄에서 시작하고 씨앗과 입력 시각이 같으면 재현된다", () => {
    const start = crushStart("초4", 920);
    expect([CRUSH_COLUMNS, CRUSH_ROWS]).toEqual([6, 9]);
    expect(start.columns.map((column) => column.length)).toEqual([
      4, 4, 4, 4, 4, 4,
    ]);
    expect(new Set(start.columns.flat().map(({ id }) => id)).size).toBe(24);
    const input = String(start.columns[2]![1]!.item.answer);
    const play = (state: CrushState) =>
      crushAdvance(crushSubmit(state, input).state, 28_001);
    expect(play(start)).toEqual(play(crushStart("초4", 920)));
    expect(start.columns.flat().every(({ lit }) => !lit)).toBe(true);
  });

  it("같은 답 중 켜진 같은 색의 이웃, 가장 아래, 왼쪽 순으로 우선한다", () => {
    const start = game([
      [block(1, "blue", 7)],
      [block(2, "blue", 7)],
      [block(3, "red", 9, true), block(4, "red", 7)],
      [block(5, "red", 8), block(6, "blue", 7)],
    ]);
    const first = crushSubmit(start, "7");
    expect(first).toMatchObject({ kind: "lit", block: { id: 4 } });
    const second = crushSubmit(first.state, "7");
    expect(second).toMatchObject({ kind: "lit", block: { id: 1 } });
    expect(crushSubmit(second.state, "7")).toMatchObject({
      kind: "lit",
      block: { id: 2 },
    });
  });

  it("세 개 중 두 개가 켜져도 묶음 전체를 풀 때까지 남는다", () => {
    const start = game([
      [block(1, "red")],
      [block(2, "red")],
      [block(3, "red")],
    ]);
    const a = crushSubmit(start, "1");
    const b = crushSubmit(a.state, "2");
    expect(b.state.columns.flat().map(({ lit }) => lit)).toEqual([
      true,
      true,
      false,
    ]);
    const result = crushSubmit(b.state, "3");
    expect(result).toMatchObject({
      kind: "burst",
      state: { clearedBlocks: 3, clearedGroups: 1, largestGroup: 3 },
    });
    expect(result.state.columns.flat()).toEqual([]);
  });

  it("같은 색 네 블록 중 이어진 세 개가 켜지면 그 세 개만 터진다", () => {
    const start = game([
      [block(1, "red", 1, true), block(2, "red", 2, true)],
      [block(3, "red"), block(4, "red")],
    ]);
    const third = crushSubmit(start, "3");
    expect(third.kind).toBe("burst");
    expect(third.state).toMatchObject({
      clearedBlocks: 3,
      clearedGroups: 1,
      largestGroup: 3,
      score: 30,
      maxChain: 1,
    });
    expect(third.state.columns.flat()).toEqual([start.columns[1]![1]]);
  });

  it("꺼진 칸은 켜진 블록을 잇지 않고 그 칸을 켜면 큰 묶음에 더 많은 점수를 준다", () => {
    const start = game([
      [block(1, "red", 1, true), block(2, "red", 2, true)],
      [block(3, "red")],
      [block(4, "red", 4, true), block(5, "red", 5, true)],
    ]);
    expect(crushGroups(start.columns).map((group) => group.length)).toEqual([
      2, 2,
    ]);
    const joined = crushSubmit(start, "3");
    expect(joined).toMatchObject({
      kind: "burst",
      // 기본 150 + 한번에(다섯 = 3 × 20) 60.
      state: { clearedBlocks: 5, largestGroup: 5, score: 210, maxChain: 1 },
    });
  });

  it("켜진 1~2개와 대각선은 유지하고 묶음이 커지면 함께 터진다", () => {
    const start = game([
      [block(1, "red")],
      [block(2, "red", 2, true)],
      [block(3, "green"), block(4, "red", 4, true)],
    ]);
    const pair = crushSubmit(start, "1");
    expect(pair.kind).toBe("lit");
    expect(
      crushGroups(pair.state.columns)
        .map((group) => group.length)
        .sort(),
    ).toEqual([1, 2]);
    const bridge = block(5, "red");
    const joined = {
      ...pair.state,
      columns: [
        [pair.state.columns[0]![0]!, bridge],
        ...pair.state.columns.slice(1),
      ],
    };
    // The taller block only touches its own column until another red fills the gap to its right.
    const three = crushSubmit(joined, "5");
    expect(three.kind).toBe("burst");
    expect(three.state.columns.flat().map(({ id }) => id)).toEqual([3, 4]);
  });

  it("중력으로 새로 이어진 켜진 묶음도 터뜨리고 남은 블록을 다시 내린다", () => {
    const start = {
      ...game([
        [block(1, "red", 1, true), block(2, "blue", 2, true)],
        [
          block(3, "red"),
          block(4, "red", 4, true),
          block(5, "blue", 5, true),
          block(6, "green"),
        ],
        [block(7, "blue", 7, true)],
      ]),
      clearedBlocks: 3,
      clearedGroups: 1,
    };
    const result = crushSubmit(start, "3");
    expect(result).toMatchObject({
      kind: "burst",
      state: {
        clearedBlocks: 9,
        clearedGroups: 3,
        largestGroup: 3,
        score: 90,
        maxChain: 2,
        level: 2,
        nextDropAtMs: CRUSH_DROP_MS[1],
      },
    });
    if (result.kind !== "burst") throw new Error("두 묶음이 터져야 합니다");
    expect(result.stages).toHaveLength(2);
    expect(result.stages.map(({ score }) => score)).toEqual([30, 60]);
    // 둘째 단계는 내려와서 이어진 연쇄 — 기본 30 에 연쇄 덤 30.
    expect(
      result.stages.map(({ base, chainBonus, manyBonus }) => [
        base,
        chainBonus,
        manyBonus,
      ]),
    ).toEqual([
      [30, 0, 0],
      [30, 30, 0],
    ]);
    expect(
      result.stages.map(({ groups }) =>
        groups.map((group) => group.map(({ block }) => block.color)),
      ),
    ).toEqual([[["red", "red", "red"]], [["blue", "blue", "blue"]]]);
    expect(result.stages[0]!.columns[1]![0]).toMatchObject({
      id: 3,
      lit: true,
    });
    expect(result.stages[1]!.columns[1]!.map(({ id }) => id)).toEqual([5, 6]);
    expect(result.state.columns[1]).toEqual([start.columns[1]![3]]);
    expect(result.state.columns.flat()).toHaveLength(1);
  });

  it("마지막 레벨은 7이며 묶음이 더 터져도 속도는 그대로다", () => {
    const start = {
      ...game([
        [block(1, "red")],
        [block(2, "red", 2, true)],
        [block(3, "red", 3, true)],
      ]),
      clearedBlocks: CRUSH_BLOCKS_PER_LEVEL * 7,
      clearedGroups: 15,
      level: 7,
      nextDropAtMs: CRUSH_DROP_MS[6],
    };
    expect(crushSubmit(start, "1").state).toMatchObject({
      level: 7,
      clearedBlocks: CRUSH_BLOCKS_PER_LEVEL * 7 + 3,
      clearedGroups: 16,
      nextDropAtMs: CRUSH_DROP_MS[6],
    });
    expect(CRUSH_DROP_MS).toHaveLength(7);
    expect(
      CRUSH_DROP_MS.every((ms, i) => i === 0 || ms < CRUSH_DROP_MS[i - 1]!),
    ).toBe(true);
  });

  it("터진 블록이 누적 7개가 되는 순간 묶음 수와 관계없이 레벨과 낙하 간격이 바뀐다", () => {
    const start = game([
      [block(1, "red", 1, true), block(2, "red", 2, true)],
      [block(3, "red")],
      [block(4, "red", 4, true)],
    ]);
    expect(crushSubmit(start, "3").state).toMatchObject({
      clearedBlocks: 4,
      clearedGroups: 1,
      level: 1,
      nextDropAtMs: CRUSH_DROP_MS[0],
    });
    expect(
      crushSubmit({ ...start, clearedBlocks: 3, clearedGroups: 1 }, "3").state,
    ).toMatchObject({
      clearedBlocks: 7,
      clearedGroups: 2,
      level: 2,
      nextDropAtMs: CRUSH_DROP_MS[1],
    });
  });

  it("없는 답과 이미 켠 블록은 헛입력으로 세고 블록 하나를 떨어뜨린다 · 빈 제출은 무시한다", () => {
    const start = game([[block(1, "red", 7, true)]]);
    expect(crushSubmit(start, " ").kind).toBe("ignored");
    const miss = crushSubmit(start, "7");
    expect(miss.kind).toBe("miss");
    expect(miss.state).toMatchObject({
      misses: 1,
      nextId: start.nextId + 1,
      nextDropAtMs: start.nextDropAtMs,
      elapsedMs: start.elapsedMs,
      reason: null,
      score: 0,
    });
    const blocks = miss.state.columns.flat();
    expect(blocks).toHaveLength(2);
    expect(blocks.find(({ id }) => id === start.nextId)).toMatchObject({
      lit: false,
    });
    expect(crushSubmit(start, "7")).toEqual(miss);
    const second = crushSubmit(miss.state, "2.5");
    expect(second.state.misses).toBe(2);
    expect(second.state.columns.flat()).toHaveLength(3);
  });

  it("헛입력의 블록이 가득 찬 열에 들어가면 넘침으로 끝난다", () => {
    const full = Array.from({ length: CRUSH_ROWS }, (_, id) =>
      block(id + 100, "red"),
    );
    const start = game(Array.from({ length: CRUSH_COLUMNS }, () => full));
    const miss = crushSubmit(start, "999");
    expect(miss.kind).toBe("miss");
    expect(crushSummary(miss.state)).toMatchObject({
      reason: "overflow",
      misses: 1,
    });
  });

  it("헛입력의 블록은 정해진 낙하 시각을 바꾸지 않는다", () => {
    const start = crushStart("초5", 700);
    const miss = crushSubmit(start, "-1");
    const dropped = crushAdvance(miss.state, CRUSH_DROP_MS[0]);
    expect(dropped.columns.flat()).toHaveLength(26);
    expect(dropped.nextDropAtMs).toBe(CRUSH_DROP_MS[0] * 2);
  });

  it("켠 블록은 켠 시각을 기억하고 20초 안에 이어지지 않으면 점수 없이 사라진다", () => {
    const start = {
      ...game([[block(1, "red"), block(2, "blue")], [block(3, "green")]]),
      nextDropAtMs: CRUSH_DURATION_MS,
    };
    const lit = crushSubmit(crushAdvance(start, 3_000), "1");
    expect(lit.kind).toBe("lit");
    expect(lit.state.columns[0]![0]).toMatchObject({
      lit: true,
      litAtMs: 3_000,
    });
    expect(CRUSH_LIT_MS).toBe(20_000);

    const waiting = crushTick(lit.state, 3_000 + CRUSH_LIT_MS - 1);
    expect(waiting.faded).toEqual([]);
    expect(waiting.state.columns[0]).toHaveLength(2);

    const gone = crushTick(waiting.state, 3_000 + CRUSH_LIT_MS);
    expect(gone.faded.map(({ block }) => block.id)).toEqual([1]);
    expect(gone.stages).toEqual([]);
    expect(gone.state.columns[0]!.map(({ id }) => id)).toEqual([2]);
    expect(gone.state).toMatchObject({
      score: 0,
      clearedBlocks: 0,
      clearedGroups: 0,
    });
  });

  it("같은 색 켜진 블록에 이어 켜면 그 묶음 전체의 기다림을 새로 센다 · 다른 색 이웃은 그대로다", () => {
    const start = {
      ...game([
        [block(1, "red", 1, true, 0)],
        [block(2, "red", 2)],
        [block(3, "blue", 3, true, 0)],
      ]),
      nextDropAtMs: CRUSH_DURATION_MS,
    };
    const grown = crushSubmit(crushAdvance(start, 6_000), "2");
    expect(grown.kind).toBe("lit");
    expect(grown.state.columns[0]![0]).toMatchObject({ litAtMs: 6_000 });
    expect(grown.state.columns[1]![0]).toMatchObject({ litAtMs: 6_000 });
    expect(grown.state.columns[2]![0]).toMatchObject({ litAtMs: 0 });

    const blueGone = crushTick(grown.state, CRUSH_LIT_MS);
    expect(blueGone.faded.map(({ block }) => block.id)).toEqual([3]);
    expect(crushTick(blueGone.state, 6_000 + CRUSH_LIT_MS - 1).faded).toEqual(
      [],
    );
    expect(
      crushTick(blueGone.state, 6_000 + CRUSH_LIT_MS)
        .faded.map(({ block }) => block.id)
        .sort(),
    ).toEqual([1, 2]);
  });

  it("사라진 자리로 켜진 블록이 내려와 같은 색 3개가 이어지면 그때 터진다", () => {
    const start = {
      ...game([
        [block(1, "yellow", 1, true, 0), block(2, "red", 2, true, 5_000)],
        [block(3, "red", 3, true, 5_000), block(4, "green")],
        [block(5, "red", 5, true, 5_000)],
      ]),
      nextDropAtMs: CRUSH_DURATION_MS,
    };
    expect(crushTick(start, CRUSH_LIT_MS - 1).stages).toEqual([]);
    const tick = crushTick(start, CRUSH_LIT_MS);
    expect(tick.faded.map(({ block }) => block.id)).toEqual([1]);
    expect(tick.stages).toHaveLength(1);
    expect(
      tick.stages[0]!.groups.map((group) =>
        group.map(({ block }) => block.id).sort(),
      ),
    ).toEqual([[2, 3, 5]]);
    expect(tick.stages[0]!.columns[0]!.map(({ id }) => id)).toEqual([2]);
    expect(tick.state.columns.map((pile) => pile.map(({ id }) => id))).toEqual([
      [],
      [4],
      [],
      [],
      [],
      [],
    ]);
    expect(tick.state).toMatchObject({
      score: 30,
      clearedBlocks: 3,
      clearedGroups: 1,
      largestGroup: 3,
      maxChain: 1,
    });
    expect(crushAdvance(start, CRUSH_LIT_MS)).toEqual(tick.state);
  });

  it("사라짐과 낙하를 시각 순서대로 처리해 한꺼번에 흘려도 결과가 같다", () => {
    const start = crushStart("초5", 700);
    const first = crushSubmit(start, String(start.columns[0]![0]!.item.answer));
    expect(first.kind).not.toBe("miss");
    const later = crushAdvance(first.state, 4_000);
    const second = crushSubmit(
      later,
      String(later.columns[3]![1]!.item.answer),
    );
    const end = 3 * CRUSH_DROP_MS[0] + CRUSH_LIT_MS;
    expect(crushAdvance(crushAdvance(second.state, 9_500), end)).toEqual(
      crushAdvance(second.state, end),
    );
    expect(
      crushAdvance(second.state, end)
        .columns.flat()
        .some(({ lit }) => lit),
    ).toBe(false);
  });

  it("낙하 시각마다 한 블록을 빈칸 없이 쌓고 한꺼번에 흘려도 결과가 같다", () => {
    const start = crushStart("초5", 700);
    const interval = CRUSH_DROP_MS[0];
    const before = crushAdvance(start, interval - 1);
    const one = crushAdvance(before, interval);
    expect(before.columns).toBe(start.columns);
    expect(one.columns.flat()).toHaveLength(25);
    expect(one.columns.map((column) => column.length).sort()).toEqual([
      4, 4, 4, 4, 4, 5,
    ]);
    expect(crushAdvance(one, interval * 2)).toEqual(
      crushAdvance(start, interval * 2),
    );
    expect(crushAdvance(one, interval - 1)).toBe(one);
  });

  it("가득 찬 열에 블록이 들어오면 넘침으로 끝나고 이후 입력을 막는다", () => {
    const completed = Array.from({ length: CRUSH_ROWS }, (_, id) =>
      block(id + 100, "red"),
    );
    const start = game(Array.from({ length: CRUSH_COLUMNS }, () => completed));
    const end = crushAdvance(start, CRUSH_DROP_MS[0]);
    expect(end.columns).toBe(start.columns);
    expect(crushSummary(end)).toEqual({
      reason: "overflow",
      clearedBlocks: 0,
      clearedGroups: 0,
      largestGroup: 0,
      score: 0,
      maxChain: 0,
      level: 1,
      misses: 0,
    });
    expect(crushSubmit(end, "100")).toEqual({ kind: "ignored", state: end });
    expect(crushAdvance(end, CRUSH_DURATION_MS)).toBe(end);
  });

  it("3분이 되는 순간에는 새 블록을 넣기 전에 시간 종료한다", () => {
    const start = { ...game([]), nextDropAtMs: CRUSH_DURATION_MS };
    const end = crushAdvance(start, CRUSH_DURATION_MS + 1200);
    expect(crushSummary(start)).toBeNull();
    expect(end.elapsedMs).toBe(180_000);
    expect(end.columns).toBe(start.columns);
    expect(crushSummary(end)?.reason).toBe("time");
  });

  it.each(CRUSH_DIFFICULTY_IDS)(
    "일곱 학년 700개 씨앗에서 첫 60초 내 3개 묶음이 없는 판이 1% 이하다 — %s",
    (difficulty) => {
      let noGroup = 0;
      let total = 0;
      for (const grade of RAIN_GRADES) {
        for (let seed = 1; seed <= 100; seed++) {
          let state = crushStart(grade, seed, difficulty);
          const hasSupply = () =>
            crushGroups(
              state.columns.map((pile) =>
                pile.map((block) => ({ ...block, lit: true })),
              ),
            ).some((group) => group.length >= 3);
          let found = hasSupply();
          for (
            let time = CRUSH_DROP_MS[0];
            !found && !state.reason && time <= 60_000;
            time += CRUSH_DROP_MS[0]
          ) {
            state = crushAdvance(state, time);
            found = hasSupply();
          }
          noGroup += Number(!found);
          total++;
        }
      }
      expect(noGroup / total).toBeLessThanOrEqual(0.01);
    },
  );

  // 원장님 2026-12-12 «같은 답이 화면에 없도록 — 운 좋게 여러 번 답을 입력하지 않게».
  // 한 번 계산한 답(또는 흔한 수)을 되풀이해 치는 것만으로 블록이 켜지면 안 된다. 켜진 블록도 화면에 있으니 같이 센다.
  it("판 위의 블록은 켜진 것까지 답이 모두 다르다 — 일곱 학년 · 다섯 난이도 · 넘칠 때까지", () => {
    const duplicates: string[] = [];
    const check = (state: CrushState, where: string) => {
      const answers = state.columns.flat().map(({ item }) => item.answer);
      if (new Set(answers).size !== answers.length) duplicates.push(where);
    };
    for (const grade of RAIN_GRADES) {
      for (const difficulty of CRUSH_DIFFICULTY_IDS) {
        for (let seed = 1; seed <= 6; seed++) {
          // 짝수 씨앗은 아무것도 안 치는 학생(판이 넘칠 때까지 찬다) · 홀수는 3초마다 아무 블록이나 켜는 학생.
          const rng = arcadeRng(seed * 31);
          let state = crushStart(grade, seed, difficulty);
          check(state, `${grade}/${difficulty}/${seed}/start`);
          for (let time = 3_000; !state.reason; time += 3_000) {
            state = crushAdvance(state, time);
            check(state, `${grade}/${difficulty}/${seed}/${time}`);
            if (state.reason || seed % 2 === 0) continue;
            const unlit = state.columns.flat().filter(({ lit }) => !lit);
            const answer = unlit.length ? rng.pick(unlit).item.answer : 999;
            state = crushSubmit(state, String(answer)).state;
            check(state, `${grade}/${difficulty}/${seed}/${time}+`);
          }
        }
      }
    }
    expect(duplicates).toEqual([]);
  });

  it("헛입력으로 떨어진 블록도 판에 있는 답과 겹치지 않는다", () => {
    let state = crushStart("중3", 5, "hard");
    for (let i = 0; i < 20 && !state.reason; i++) {
      state = crushSubmit(state, "100000").state;
    }
    const answers = state.columns.flat().map(({ item }) => item.answer);
    expect(answers.length).toBeGreaterThan(38);
    expect(new Set(answers).size).toBe(answers.length);
  });
});

// 원장님 2026-12-14 «난이도를 5단계로» · «난이도 올라갈수록 블럭색상 다양하게» ·
// «색상 섞인 블록도 있어서 두세가지 색상을 같이 커버하는 블록도» → 색 3 · 4 · 4 · 5 · 6, 보통부터 섞인 블록.
describe("다섯 단계 · 블록 색 · 섞인 블록", () => {
  const mixed = (
    id: number,
    colors: CrushBlock["color"][],
    answer = id,
    lit = false,
  ): CrushBlock => ({
    ...block(id, colors[0]!, answer, lit, lit ? 0 : undefined),
    also: colors.slice(1),
  });
  /** 그 단계의 판에 나온 블록 — 시작 판과, 넘칠 때까지 떨어진 블록. */
  const dealt = (difficulty: (typeof CRUSH_DIFFICULTY_IDS)[number]) => {
    const blocks: CrushBlock[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      let state = crushStart("초5", seed, difficulty);
      const seen = new Set<number>();
      for (let time = 0; !state.reason && time <= 120_000; time += 2_000) {
        state = crushAdvance(state, time);
        for (const cell of state.columns.flat()) {
          if (seen.has(cell.id)) continue;
          seen.add(cell.id);
          blocks.push(cell);
        }
      }
    }
    return blocks;
  };

  it("다섯 단계의 이름 · 차례 · 색 수가 정해져 있고 모르는 값은 보통이다", () => {
    expect(CRUSH_DIFFICULTY_IDS).toEqual([
      "veryEasy",
      "easy",
      "normal",
      "hard",
      "veryHard",
    ]);
    expect(
      CRUSH_DIFFICULTY_IDS.map((id) => CRUSH_DIFFICULTIES[id].label),
    ).toEqual(["아주 쉬움", "쉬움", "보통", "어려움", "아주 어려움"]);
    expect(CRUSH_DIFFICULTY_IDS.map((id) => crushPalette(id).length)).toEqual([
      3, 4, 4, 5, 6,
    ]);
    expect(crushPalette("veryEasy")).toEqual(["red", "yellow", "blue"]);
    expect(crushPalette("veryHard")).toEqual(CRUSH_COLORS);
    for (const id of CRUSH_DIFFICULTY_IDS) expect(crushDifficulty(id)).toBe(id);
    expect(crushDifficulty("extreme")).toBe("normal");
    expect(crushDifficulty(undefined)).toBe("normal");
  });

  it("단계가 오를수록 시작 줄은 같거나 많고 모든 낙하 간격은 같거나 짧다", () => {
    CRUSH_DIFFICULTY_IDS.slice(1).forEach((id, i) => {
      const lower = CRUSH_DIFFICULTIES[CRUSH_DIFFICULTY_IDS[i]!];
      const upper = CRUSH_DIFFICULTIES[id];
      expect(upper.startRows).toBeGreaterThanOrEqual(lower.startRows);
      upper.dropMs.forEach((ms, level) =>
        expect(ms).toBeLessThan(lower.dropMs[level]!),
      );
    });
  });

  it("판에는 그 단계의 색만 나오고 색을 다 쓴다 · 섞인 블록은 보통부터 · 세 색은 아주 어려움에만", () => {
    for (const difficulty of CRUSH_DIFFICULTY_IDS) {
      const palette = crushPalette(difficulty);
      const blocks = dealt(difficulty);
      const colors = new Set(blocks.flatMap((cell) => crushColorsOf(cell)));
      expect([...colors].sort(), difficulty).toEqual([...palette].sort());
      const sizes = new Set(blocks.map((cell) => crushColorsOf(cell).length));
      const expected =
        difficulty === "veryHard"
          ? [1, 2, 3]
          : difficulty === "normal" || difficulty === "hard"
            ? [1, 2]
            : [1];
      expect([...sizes].sort(), difficulty).toEqual(expected);
      for (const cell of blocks) {
        const own = crushColorsOf(cell);
        // 섞인 블록의 색은 서로 다르고 그 단계의 색 안에 있다.
        expect(new Set(own).size).toBe(own.length);
        expect(own.every((color) => palette.includes(color))).toBe(true);
        if (own.length === 1) expect(cell.also).toBeUndefined();
      }
    }
  });

  it("섞인 블록은 가끔 나온다 — 블록 백에 넷에서 스물 사이(보통 · 어려움 · 아주 어려움)", () => {
    for (const difficulty of ["normal", "hard", "veryHard"] as const) {
      const blocks = dealt(difficulty);
      const share =
        blocks.filter((cell) => crushColorsOf(cell).length > 1).length /
        blocks.length;
      expect(share, difficulty).toBeGreaterThan(0.04);
      expect(share, difficulty).toBeLessThan(0.2);
    }
  });

  it("섞인 블록은 가진 색 어느 묶음에도 들어 두 묶음이 함께 터지고, 터진 블록은 한 번만 센다", () => {
    // 빨강 둘 · [빨강 · 파랑] · 파랑 둘이 한 줄. 가운데를 켜면 빨강 셋 · 파랑 셋이 함께 터진다.
    const start = game([
      [block(1, "red", 11, true)],
      [block(2, "red", 12, true)],
      [mixed(3, ["red", "blue"], 13)],
      [block(4, "blue", 14, true)],
      [block(5, "blue", 15, true)],
    ]);
    const result = crushSubmit(start, "13");
    expect(result.kind).toBe("burst");
    if (result.kind !== "burst") return;
    expect(result.stages).toHaveLength(1);
    expect(
      result.stages[0]!.groups.map((group) =>
        group.map(({ block: cell }) => cell.id).sort(),
      ),
    ).toEqual([
      [1, 2, 3],
      [3, 4, 5],
    ]);
    expect(result.state).toMatchObject({
      clearedBlocks: 5,
      clearedGroups: 2,
      largestGroup: 3,
      // 기본 30 + 30, 한 번에 다섯이 터졌으니 한번에 3 × 20.
      score: 120,
    });
    expect(count(result.state)).toBe(0);
  });

  it("섞인 블록이 두 색을 하나로 잇지는 않는다 — 빨강 · [빨강 · 파랑] · 파랑은 터지지 않는다", () => {
    const start = game([
      [block(1, "red", 11, true)],
      [mixed(2, ["red", "blue"], 12)],
      [block(3, "blue", 13, true)],
    ]);
    const result = crushSubmit(start, "12");
    expect(result.kind).toBe("lit");
    expect(
      crushGroups(result.state.columns).map((group) => group.length),
    ).toEqual([2, 2]);
  });

  it("세 색 블록은 세 묶음 어디에도 들고 다른 섞인 블록과도 같은 색으로 이어진다", () => {
    const start = game([
      [mixed(1, ["green", "purple"], 11, true)],
      [mixed(2, ["red", "green", "teal"], 12)],
      [block(3, "green", 13, true)],
      [block(4, "teal", 14, true)],
    ]);
    const result = crushSubmit(start, "12");
    expect(result.kind).toBe("burst");
    if (result.kind !== "burst") return;
    expect(
      result.stages[0]!.groups.map((group) =>
        group.map(({ block: cell }) => cell.id).sort(),
      ),
    ).toEqual([[1, 2, 3]]);
    expect(count(result.state)).toBe(1);
  });

  it("같은 답이면 켜진 이웃과 색을 하나라도 나눠 가진 블록을 먼저 켠다", () => {
    const start = game([
      [block(1, "red", 7)],
      [mixed(2, ["yellow", "blue"], 7)],
      [block(3, "blue", 9, true)],
    ]);
    expect(crushSubmit(start, "7")).toMatchObject({
      kind: "lit",
      block: { id: 2 },
    });
  });

  it("섞인 블록을 켜면 그 블록이 든 묶음 모두의 기다림을 새로 센다", () => {
    const start = {
      ...game([
        [block(1, "red", 11, true, 0)],
        [mixed(2, ["red", "blue"], 12)],
        [block(3, "blue", 13, true, 0)],
      ]),
      elapsedMs: 5_000,
    };
    const result = crushSubmit(start, "12");
    expect(
      result.state.columns.flat().map((cell) => [cell.id, cell.litAtMs]),
    ).toEqual([
      [1, 5_000],
      [2, 5_000],
      [3, 5_000],
    ]);
  });

  it("쉬움은 다섯 단계 전의 쉬움과 같다 — 네 색 · 섞임 없음", () => {
    expect(CRUSH_DIFFICULTIES.easy).toMatchObject({
      startRows: 3,
      dropMs: [8700, 7700, 6700, 5800, 5100, 4500, 3900],
      colors: 4,
      mixChance: 0,
    });
  });
});

// 원장님 2026-12-13 «너무 빨리 하면 다음 블록이 (올 때까지) 없어질 때까지 할 수도» → «모자라면 새 줄».
describe("새 줄 보충", () => {
  const refilling = (columns: CrushState["columns"]) => ({
    ...game(columns),
    refillBelow: CRUSH_REFILL_BELOW,
  });

  it("시작 판은 보충 문턱보다 많고 판마다 문턱을 지닌다", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const start = crushStart("초5", 3, difficulty);
      expect(start.refillBelow).toBe(CRUSH_REFILL_BELOW);
      expect(count(start)).toBeGreaterThanOrEqual(CRUSH_REFILL_BELOW);
    }
  });

  it("터져서 문턱보다 적어지면 문턱을 넘을 때까지 한 줄씩(열마다 하나) 바로 내려온다", () => {
    const start = refilling([
      [block(1, "red", 1, true), block(2, "red", 2, true)],
      [block(3, "red"), block(4, "red")],
    ]);
    const result = crushSubmit(start, "3");
    if (result.kind !== "burst") throw new Error("터져야 합니다");
    // 남은 1개 + 6 = 7 은 아직 문턱 아래라 한 줄 더 — 13개.
    expect(count(result.state)).toBe(13);
    expect(result.refilled).toHaveLength(12);
    expect(result.state.columns.map((pile) => pile.length)).toEqual([
      2, 3, 2, 2, 2, 2,
    ]);
    const fresh = result.state.columns
      .flat()
      .filter(({ id }) => id >= start.nextId);
    expect(fresh).toHaveLength(12);
    expect(fresh.every(({ lit }) => !lit)).toBe(true);
    expect(result.refilled.map(({ block }) => block.id).sort()).toEqual(
      fresh.map(({ id }) => id).sort(),
    );
    for (const { column, row, block: added } of result.refilled)
      expect(result.state.columns[column]![row]).toBe(added);
    const answers = result.state.columns.flat().map(({ item }) => item.answer);
    expect(new Set(answers).size).toBe(answers.length);
    // 정해진 낙하 시각 · 집계는 터짐 그대로다.
    expect(result.state).toMatchObject({
      nextDropAtMs: start.nextDropAtMs,
      clearedBlocks: 3,
      misses: 0,
      reason: null,
    });
  });

  it("터진 뒤에도 문턱 이상이면 보태지 않는다", () => {
    const filler = Array.from({ length: 12 }, (_, i) =>
      block(100 + i, i % 2 ? "blue" : "green"),
    );
    const start = refilling([
      [block(1, "red", 1, true), block(2, "red", 2, true)],
      [block(3, "red"), ...filler.slice(0, 6)],
      filler.slice(6),
    ]);
    const result = crushSubmit(start, "3");
    if (result.kind !== "burst") throw new Error("터져야 합니다");
    expect(count(result.state)).toBe(12);
    expect(result.refilled).toEqual([]);
  });

  it("켜기만 하거나 헛입력이면 보태지 않는다", () => {
    const start = refilling([[block(1, "red")], [block(2, "blue")]]);
    const lit = crushSubmit(start, "1");
    expect(lit.kind).toBe("lit");
    expect(count(lit.state)).toBe(2);
    const miss = crushSubmit(start, "999");
    expect(count(miss.state)).toBe(3);
  });

  it("켜진 블록이 사라져 적어져도 그 시각에 보태고, 한꺼번에 흘려도 같다", () => {
    const start = {
      ...refilling([[block(1, "red", 1, true, 0), block(2, "blue")]]),
      nextDropAtMs: CRUSH_DURATION_MS,
    };
    // 시작부터 문턱 아래인 판은 사라짐이 있을 때 비로소 보탠다(시작 판은 늘 문턱 위다).
    expect(crushTick(start, CRUSH_LIT_MS - 1).refilled).toEqual([]);
    const tick = crushTick(start, CRUSH_LIT_MS);
    expect(tick.faded.map(({ block }) => block.id)).toEqual([1]);
    expect(count(tick.state)).toBe(13);
    expect(tick.refilled).toHaveLength(12);
    expect(crushAdvance(crushAdvance(start, 7_000), 25_000)).toEqual(
      crushAdvance(start, 25_000),
    );
  });

  it("가득 찬 열은 건너뛰고 보충으로는 넘치지 않는다", () => {
    const full = Array.from({ length: CRUSH_ROWS }, (_, i) =>
      block(200 + i, "green"),
    );
    const start = {
      ...refilling([full, [block(1, "red", 1, true, 0)]]),
      nextDropAtMs: CRUSH_DURATION_MS,
    };
    const tick = crushTick(start, CRUSH_LIT_MS);
    expect(tick.state.reason).toBeNull();
    expect(tick.state.columns.map((pile) => pile.length)).toEqual([
      9, 1, 1, 1, 1, 1,
    ]);
    expect(ids(tick.state).has(1)).toBe(false);
  });
});

describe("계산 블록의 답과 식", () => {
  it.each([
    ["  −７ ", -7],
    ["-７", -7],
    ["－１２", -12],
    ["　０２　", 2],
    ["-0", 0],
    ["0", 0],
    ["", null],
    ["1 2", null],
    ["0x20", null],
    ["2.0", null],
    ["²", null],
    ["9007199254740992", null],
  ])("%j를 정수 또는 읽을 수 없는 답으로 정규화한다", (raw, answer) => {
    expect(normalizeCrushAnswer(raw)).toBe(answer);
  });

  it.each(RAIN_GRADES)(
    "%s에 판에 들어가는 종류가 세 가지 이상 있다",
    (grade) => {
      const rng = arcadeRng(100);
      const items = Array.from({ length: 400 }, () => crushItem(grade, rng));
      expect(
        items.every(
          ({ answer, text }) =>
            Number.isInteger(answer) && fitsCrushBlock(text),
        ),
      ).toBe(true);
      expect(
        new Set(items.map(({ kind }) => kind)).size,
      ).toBeGreaterThanOrEqual(3);
      expect(items.some(({ answer }) => answer < 0)).toBe(
        grade.startsWith("중"),
      );
    },
  );

  it("이미 판에 있는 답은 피하고, 그 학년의 답이 바닥나면 아래 학년의 식으로 채운다", () => {
    const sample = (grade: string) => {
      const rng = arcadeRng(4242);
      return Array.from({ length: 30_000 }, () => crushItem(grade, rng));
    };
    // 중3 의 식은 답이 38가지뿐이라 판(54칸)이 차면 모자란다.
    const own = sample("중3");
    const ownAnswers = new Set(own.map(({ answer }) => answer));
    const ownKinds = new Set(own.map(({ kind }) => kind));
    const rng = arcadeRng(7);
    const taken = new Set(ownAnswers);
    for (let i = 0; i < 20; i++) {
      const item = crushItem("중3", rng, taken);
      expect(taken.has(item.answer)).toBe(false);
      expect(ownKinds.has(item.kind)).toBe(false);
      expect(fitsCrushBlock(item.text)).toBe(true);
      taken.add(item.answer);
    }
    // 바닥나지 않았으면 그 학년의 식만 쓴다.
    const fewTaken = new Set([...ownAnswers].slice(0, 10));
    const ownRng = arcadeRng(8);
    for (let i = 0; i < 50; i++) {
      const item = crushItem("중3", ownRng, fewTaken);
      expect(fewTaken.has(item.answer)).toBe(false);
      expect(ownKinds.has(item.kind)).toBe(true);
    }
  });
});

describe("덤 점수 — 콤보 · 한번에 · 연쇄(원장님 12-15)", () => {
  it("콤보는 정답을 연달아 맞힐 때마다 붙고, 헛입력이면 처음부터", () => {
    let state = game([
      [block(1, "red", 1), block(2, "blue", 2), block(3, "red", 3)],
      [block(4, "blue", 4), block(5, "red", 5), block(6, "blue", 6)],
    ]);
    const points: number[] = [];
    for (const answer of ["1", "2", "4"]) {
      const result = crushSubmit(state, answer);
      if (result.kind !== "lit") throw new Error(answer);
      points.push(result.comboBonus);
      state = result.state;
    }
    expect(points).toEqual([0, 10, 20]);
    expect(state).toMatchObject({ combo: 3, maxCombo: 3, score: 30 });
    const miss = crushSubmit(state, "999");
    expect(miss.kind).toBe("miss");
    expect(miss.state).toMatchObject({ combo: 0, maxCombo: 3 });
    const again = crushSubmit(miss.state, "6");
    expect(again).toMatchObject({ kind: "lit", comboBonus: 0 });
  });

  it("콤보 덤은 열한 번째(+100)부터 더 오르지 않는다", () => {
    expect(
      [1, 2, 3, 10, 11, 12, 30].map((combo) => crushComboPoints(combo)),
    ).toEqual([0, 10, 20, 90, 100, 100, 100]);
  });

  it("한번에 많이 깰수록 계단처럼 더하고, 어려운 단계일수록 더 많다", () => {
    expect([3, 4, 5, 6, 7].map((n) => crushManyPoints("normal", n))).toEqual([
      0, 20, 60, 120, 200,
    ]);
    const six = CRUSH_DIFFICULTY_IDS.map((id) => crushManyPoints(id, 6));
    expect(six).toEqual([...six].sort((a, b) => a - b));
    expect(new Set(six).size).toBe(six.length);
  });
});
