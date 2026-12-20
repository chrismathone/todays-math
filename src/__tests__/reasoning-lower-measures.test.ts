import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { lowerFamilies } from "@/lib/examStudy/families/reasoning/lower";

const additions = [
  "reasoning-g3-overlapping-recordings",
  "reasoning-g3-balance-exchange",
  "reasoning-g4-split-triangles",
  "reasoning-g4-shape-neighbours",
].map((id) => {
  const family = lowerFamilies.find((f) => f.id === id);
  if (!family) throw new Error(`Missing family ${id}`);
  return family;
});
const [music, scales, triangles, rows] = additions;
const numbers = (text: string) =>
  [...text.matchAll(/\$(\d+)\$/g)].map((m) => +m[1]);
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

it("adds two levels in the actual grade 3 and grade 4 sections", () => {
  expect(new Set(lowerFamilies.map((f) => f.id)).size).toBe(
    lowerFamilies.length,
  );
  expect(additions.map((f) => [f.grade, f.section, f.difficulty])).toEqual([
    ["초3", "1-5-6 시간의 뺄셈", "심화중"],
    ["초3", "2-5-6 무게의 합과 차", "심화상"],
    ["초4", "2-2-2 이등변삼각형의 성질", "심화중"],
    ["초4", "1-6-2 도형의 배열에서 규칙 찾기", "심화상"],
  ]);
});

for (const family of additions) {
  describe(family.id, () => {
    it("varies the mathematical givens, reasoning, solutions and marking evidence", () => {
      expect(family.id).toMatch(/^reasoning-g[34]-[a-z]+(?:-[a-z]+)*$/);
      const { cases } = family;
      expect(cases.length).toBeGreaterThanOrEqual(14);
      expect(new Set(cases.map((c) => c.branch)).size).toBeGreaterThanOrEqual(
        3,
      );
      for (const field of [
        "parameters",
        "content",
        "answer",
        "steps",
        "methods",
      ] as const) {
        expect(
          new Set(cases.map((c) => JSON.stringify(c[field]))).size,
          field,
        ).toBe(cases.length);
      }
    });

    it.each(family.cases)(
      "checks the printed question, maths, explanation and damaged input %#",
      (item) => {
        const { content, answer, steps, methods } = item;
        expect(item.figureSpec).toBeUndefined();
        expect(content.split("\n\n").length).toBeGreaterThanOrEqual(2);
        expect(content.split("\n\n").length).toBeLessThanOrEqual(4);
        expect(steps.length).toBeGreaterThanOrEqual(5);
        expect(steps.slice(-2).join(" ")).toContain(answer);
        expect(methods.length).toBe(family.difficulty === "심화중" ? 2 : 3);
        for (const mark of methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const field of Object.values(mark))
            expect(field.length).toBeGreaterThan(10);
        }
        const all = [
          content,
          answer,
          ...steps,
          ...methods.flatMap(Object.values),
        ].join("\n");
        expect(all).not.toMatch(
          /undefined|NaN|구슬|카드|포장|깜박|로봇|최소공배수|속력|방정식|증명|나머지 정리|합동|닮음|비례식|그림과 같이/,
        );
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all)).toEqual([]);
        for (const [, calc, result] of all.matchAll(/\$([^$=\n]+)=(\d+)\$/g)) {
          const terms = calc.match(/[+-]?\d+(?:\\times\d+)?/g)!;
          expect(terms.join("")).toBe(calc);
          const values = terms.map((term) =>
            term
              .split("\\times")
              .map(Number)
              .reduce((a, b) => a * b),
          );
          expect(sum(values), calc).toBe(+result);
        }
        expect(
          all.replace(/\$([^$\n]+)\$/g, (_, math: string) => {
            katex.renderToString(math, { throwOnError: true, strict: "error" });
            return "";
          }),
        ).not.toContain("$");
        expect(family.solve(content)).toBe(answer);
        for (const damaged of [
          content.replace(/\$\d+\$/, "□"),
          content.slice(0, -1),
          content + "\n",
          content + " 단, 예외가 있습니다.",
        ]) {
          expect(() => family.solve(damaged)).toThrow();
        }
      },
    );
  });
}

// Search the common part of the two files, without assigning the known song
// to a slot (author) or trying possible concert durations (printed solver).
function songTrials(content: string) {
  const [am, as, bm, bs, cm, cs] = numbers(content);
  const firstTwo = 60 * am + as,
    lastTwo = 60 * bm + bs,
    oneSong = 60 * cm + cs;
  const rank = content.includes("나머지 한 곡")
    ? "between"
    : content.includes("길었습니다")
      ? "longest"
      : "shortest";
  function compare([a, b, c]: number[]) {
    if (rank === "longest") return a < b && c < b;
    if (rank === "shortest") return a > b && c > b;
    return (a < b && b < c) || (c < b && b < a);
  }
  const possibilities = Array.from(
    { length: Math.min(firstTwo, lastTwo) - 1 },
    (_, i) => [firstTwo - i - 1, i + 1, lastTwo - i - 1],
  );
  const known = possibilities.filter((t) => t.includes(oneSong));
  const valid = known.filter(compare);
  return {
    firstTwo,
    lastTwo,
    oneSong,
    rank,
    compare,
    possibilities,
    known,
    valid,
  };
}

it("uses every possible song position for each comparison", () => {
  for (const rank of new Set(music.cases.map((c) => c.branch))) {
    const positions = music.cases
      .filter((c) => c.branch === rank)
      .map((c) => {
        const { valid, oneSong } = songTrials(c.content);
        return valid[0].indexOf(oneSong);
      });
    expect(new Set(positions)).toEqual(new Set([0, 1, 2]));
  }
});

it.each(music.cases)(
  "needs each file, the one known length and the comparison %#",
  (item) => {
    const {
      firstTwo,
      lastTwo,
      oneSong,
      rank,
      compare,
      possibilities,
      known,
      valid,
    } = songTrials(item.content);
    expect(item.parameters).toEqual({ firstTwo, lastTwo, oneSong, rank });
    expect(known).toHaveLength(3);
    for (const triple of known) {
      expect(new Set(triple).size).toBe(3);
      const slot = triple.indexOf(oneSong);
      const trial = item.steps[slot + 2];
      const [a, b, c] = triple;
      const calculation = [
        [firstTwo, a, b, lastTwo, b, c],
        [firstTwo, b, a, lastTwo, b, c],
        [lastTwo, c, b, firstTwo, b, a],
      ][slot];
      expect(numbers(trial).slice(0, 7)).toEqual([oneSong, ...calculation]);
      expect(trial.endsWith("조건에 맞습니다.")).toBe(compare(triple));
    }
    expect(valid).toHaveLength(1);
    const total = sum(valid[0]);
    const [a, b, c] = valid[0];
    expect(numbers(item.steps[5])).toEqual([
      oneSong,
      a,
      b,
      firstTwo,
      b,
      c,
      lastTwo,
    ]);
    expect(item.steps[6]).toContain(`$${a}+${b}+${c}=${total}$`);
    const [minutes, seconds] = numbers(item.answer);
    expect(minutes * 60 + seconds).toBe(total);
    expect(seconds).toBeLessThan(60);
    expect(known.some((t) => !compare(t) && sum(t) !== total)).toBe(true);
    expect(
      possibilities.some(
        (t) => compare(t) && !t.includes(oneSong) && sum(t) !== total,
      ),
    ).toBe(true);

    function differentConcert(keepOpening: boolean) {
      const file = keepOpening ? firstTwo : lastTwo;
      for (let middle = 1; middle < file; middle++) {
        for (let free = 1; free <= Math.max(firstTwo, lastTwo); free++) {
          const songs = keepOpening
            ? [file - middle, middle, free]
            : [free, middle, file - middle];
          if (songs.includes(oneSong) && compare(songs) && sum(songs) !== total)
            return true;
        }
      }
      return false;
    }
    expect(differentConcert(true)).toBe(true);
    expect(differentConcert(false)).toBe(true);
  },
);

// A permutation fixes the stones on the two pans and puts the stones to
// exchange first on their respective pans. Try every cut to drop the 3+3 rule.
function permutations(xs: number[]): number[][] {
  if (!xs.length) return [[]];
  return xs.flatMap((x) =>
    permutations(xs.filter((y) => y !== x)).map((rest) => [x, ...rest]),
  );
}
const orders = permutations([0, 1, 2, 3, 4, 5]);
function readPans(placed: number[], cut: number) {
  const left = placed.slice(0, cut),
    right = placed.slice(cut);
  const before = sum(right) - sum(left);
  const pair = `$(${[left[0], right[0]].sort((a, b) => a - b).join(", ")})$`;
  [left[0], right[0]] = [right[0], left[0]];
  return { before, after: sum(right) - sum(left), pair };
}

it.each(scales.cases)(
  "needs the six masses, both readings, their directions and three stones per pan %#",
  (item) => {
    const grams = [...item.content.matchAll(/\$(\d+)\\,\\mathrm\{g\}\$/g)].map(
      (m) => +m[1],
    );
    const stones = grams.slice(0, 6),
      firstWeight = grams[6],
      second = grams[7] ?? 0;
    const side = item.content.includes("이번에는 오른쪽") ? "오른쪽" : "왼쪽";
    const finalReading = side === "왼쪽" ? second : -second;
    expect(item.parameters).toEqual({
      stones,
      firstWeight,
      secondReading: second ? [side, second] : "수평",
    });
    const placements = orders.map((order) =>
      order.map((index) => stones[index]),
    );
    const trials = placements.flatMap((placed) =>
      [1, 2, 3, 4, 5].map((cut) => ({ cut, ...readPans(placed, cut) })),
    );
    const three = (t: (typeof trials)[number]) => t.cut === 3;
    const first = (t: (typeof trials)[number]) => t.before === firstWeight;
    const last = (t: (typeof trials)[number]) => t.after === finalReading;
    const conditions = [three, first, last];
    const valid = new Set(
      trials
        .filter((t) => conditions.every((check) => check(t)))
        .map((t) => t.pair),
    );
    const byLightest = (p: string) => +p.match(/\d+/)![0];
    expect(
      [...valid].sort((x, y) => byLightest(x) - byLightest(y)).join(", "),
    ).toBe(item.answer);
    expect(valid.size).toBeGreaterThanOrEqual(2);
    for (const dropped of conditions) {
      expect(
        trials.some(
          (t) =>
            !valid.has(t.pair) &&
            conditions.every((check) => check === dropped || check(t)),
        ),
      ).toBe(true);
    }
    if (second) {
      expect(
        trials.some(
          (t) =>
            three(t) &&
            first(t) &&
            t.after === -finalReading &&
            !valid.has(t.pair),
        ),
      ).toBe(true);
      expect(
        trials.some(
          (t) =>
            three(t) &&
            last(t) &&
            t.before === -firstWeight &&
            !valid.has(t.pair),
        ),
      ).toBe(true);
    }
    for (const stone of stones) {
      // Replace just one unlabelled mass to level the first weighing. Reweigh
      // the changed set from scratch and require an additional possible answer.
      expect(
        placements.some((placed) => {
          const index = placed.indexOf(stone);
          const imbalance = readPans(placed, 3).before - firstWeight;
          const replacement = stone + (index < 3 ? imbalance : -imbalance);
          if (replacement <= 0 || stones.includes(replacement)) return false;
          const changed = placed.slice();
          changed[index] = replacement;
          const test = readPans(changed, 3);
          return (
            firstWeight === test.before &&
            finalReading === test.after &&
            !valid.has(test.pair)
          );
        }),
        `${stone}g`,
      ).toBe(true);
    }

    // Check the worked placements, and the tempting but impossible pair.
    const examples = [
      ...item.steps
        .join(" ")
        .matchAll(
          /(\$\((\d+), (\d+)\)\$)의 경우 왼쪽에 (\$\d+\$, \$\d+\$, \$\d+\$)/g,
        ),
    ];
    expect(examples.map((m) => m[1]).join(", ")).toBe(item.answer);
    for (const [, pair, small, large, group] of examples) {
      const initial = numbers(group);
      const other = stones.filter((x) => !initial.includes(x) && x !== +large);
      expect(readPans([...initial, +large, ...other], 3)).toEqual({
        before: firstWeight,
        after: finalReading,
        pair,
      });
      expect(initial[0]).toBe(+small);
    }
    const [, miss, x, y] = item.steps.at(-3)!.match(/^(\$\((\d+), (\d+)\)\$)/)!;
    expect(valid.has(miss)).toBe(false);
    expect(stones).toContain(+x);
    expect(stones).toContain(+y);
    expect(+y - +x).toBe(+examples[0][3] - +examples[0][2]);
    const [a, b, c, d] = stones.filter((n) => n !== +x && n !== +y);
    const sums = [a + b, a + c, a + d, b + c, b + d, c + d];
    const required = sum(numbers(examples[0][4])) - Number(x);
    expect(sums).not.toContain(required);
    expect(numbers(item.steps.at(-2)!)).toEqual([
      a,
      b,
      c,
      d,
      ...sums.slice(0, 3),
      b,
      c,
      d,
      ...sums.slice(3, 5),
      c,
      d,
      c + d,
      required,
    ]);
    expect(item.steps[4]).toContain(`$${stones.join("+")}$`);
    expect(numbers(item.steps[4])[0]).toBe(sum(stones));
  },
);

it.each(triangles.cases)(
  "needs both given angles, both isosceles conditions and the straight side %#",
  (item) => {
    const [atB, atC] = numbers(item.content);
    const target = item.content.includes("가장 큰 각")
      ? "largest"
      : item.content.includes("각 $\\mathrm{BAD}$와 각 $\\mathrm{DAC}$")
        ? "ㄱ"
        : "ㄹ";
    expect(item.parameters).toEqual({ atB, atC, target });
    // For these even givens all possible angles are whole degrees. Independently
    // vary the two angles at D and check the complete triples for equal angles.
    expect([atB % 2, atC % 2]).toEqual([0, 0]);
    const iso = (a: number, b: number, c: number) =>
      a === b || b === c || a === c;
    const answers = new Set<number>();
    const missing = Array.from({ length: 5 }, () => new Set<number>());
    const placements = new Set<string>();
    function assess(b: number, c: number, d: number, e: number) {
      const left = 180 - b - d,
        right = 180 - c - e;
      if (left <= 0 || right <= 0 || left + right >= 180) return;
      const checks = [
        b === atB,
        c === atC,
        iso(left, b, d),
        iso(right, c, e),
        d + e === 180,
      ];
      const result =
        target === "ㄹ"
          ? Math.abs(d - e)
          : target === "ㄱ"
            ? Math.abs(left - right)
            : Math.abs(Math.max(b, d, left) - Math.max(c, e, right));
      if (checks.every(Boolean)) {
        answers.add(result);
        placements.add(`$${d}$도와 $${e}$도`);
      } else if (checks.filter(Boolean).length === 4) {
        missing[checks.indexOf(false)].add(result);
      }
    }
    for (let i = 1; i < 180; i++)
      for (let j = 1; j < 180; j++) {
        assess(i, atC, j, 180 - j);
        assess(atB, i, j, 180 - j);
        assess(atB, atC, i, j);
      }
    expect(placements.size).toBe(1);
    expect(item.steps[4]).toContain([...placements][0]);
    const [d, e] = numbers([...placements][0]);
    const [sameLeft, sameRight, dCheck, eCheck] = numbers(item.steps[6]);
    expect([atB, d, 180 - atB - d].filter((x) => x === sameLeft)).toHaveLength(
      2,
    );
    expect([atC, e, 180 - atC - e].filter((x) => x === sameRight)).toHaveLength(
      2,
    );
    expect([dCheck, eCheck]).toEqual([d, e]);
    expect(answers.size).toBe(1);
    expect(item.answer).toBe(`$${[...answers][0]}$도`);
    for (const alternatives of missing) {
      expect([...alternatives].some((value) => !answers.has(value))).toBe(true);
    }
  },
);

// At depth k the descendant at offset j in each block has changed shape
// once per right turn. Use binary offsets, not the author's run decomposition
// or the printed solver's successive whole-string replacements.
const binary = (n: number, width: number) =>
  n.toString(2).padStart(width, "0").replaceAll("0", "○").replaceAll("1", "△");
const blocks = Array.from({ length: 6 }, (_, depth) =>
  Array.from({ length: 2 ** (depth + 1) }, (_, j) =>
    j.toString(2).split("1").length % 2 === 0 ? "△" : "○",
  ).join(""),
);
function countSame(s: string) {
  let count = 0;
  for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) count++;
  return count;
}
const possibilities = Array.from({ length: 9 }, (_, n) => {
  const length = n + 2;
  return Array.from({ length: 2 ** length }, (_, i) => {
    const row = binary(i, length);
    const circles = row.split("○").length - 1;
    const same = blocks.map((block) => {
      const inverse = block.replace(/[○△]/g, (x) => (x === "○" ? "△" : "○"));
      return countSame(
        [...row].map((x) => (x === "○" ? block : inverse)).join(""),
      );
    });
    return { row, circles, triangles: length - circles, same };
  });
}).flat();

it.each(rows.cases)(
  "needs both original counts, each replacement rule and the observed count %#",
  (item) => {
    const [circles, triangles, equalNeighbours] = numbers(item.content);
    expect(item.parameters).toEqual({ circles, triangles, equalNeighbours });
    // After six changes every pair already contains different neighbours,
    // forcing at least 64 equal neighbours on the seventh for length >= 2.
    expect(equalNeighbours).toBeLessThan(64);
    const words = possibilities.filter(
      (w) => w.circles === circles && w.triangles === triangles,
    );
    const valid = words.filter((w) => w.same.includes(equalNeighbours));
    expect(valid.length).toBeGreaterThanOrEqual(3);
    expect(valid.map((w) => w.row).join(", ")).toBe(item.answer);
    const depths = new Set(valid.map((w) => w.same.indexOf(equalNeighbours)));
    expect(depths.size).toBe(1);
    const [depth] = depths;
    expect(item.steps[4]).toContain(`$${depth + 1}$번 바꾼 뒤`);
    const history = valid[0].same.slice(0, depth + 1);
    for (const word of valid)
      expect(word.same.slice(0, depth + 1)).toEqual(history);
    const check = [circles, triangles, history[0], history[0]];
    for (let k = 1; k <= depth; k++) {
      const length = (circles + triangles) * 2 ** k;
      const previous = history[k - 1],
        current = history[k];
      expect(numbers(item.steps[5 + depth - k])).toEqual([
        length,
        current,
        length - 1,
        previous,
        length / 2,
        previous,
      ]);
      check.push(length, length - 1, previous, current, current);
    }
    expect(numbers(item.steps.at(-1)!)).toEqual([
      ...check,
      valid.length,
      depth + 1,
      equalNeighbours,
    ]);
    expect(
      possibilities.some(
        (w) =>
          w.triangles === triangles &&
          w.circles > 0 &&
          w.circles !== circles &&
          w.same[depth] === equalNeighbours,
      ),
    ).toBe(true);
    expect(
      possibilities.some(
        (w) =>
          w.circles === circles &&
          w.triangles > 0 &&
          w.triangles !== triangles &&
          w.same[depth] === equalNeighbours,
      ),
    ).toBe(true);
    const other = words.filter((w) => !valid.includes(w));
    expect(other.length).toBeGreaterThan(0);
    const alternatives = [
      "○",
      "△",
      ...Array.from({ length: 8 }, (_, i) => binary(i, 3)),
    ];
    for (const omitted of ["○", "△"]) {
      expect(
        alternatives.some((rule) =>
          other.some(({ row }) => {
            let changed = row;
            for (let step = 1; step <= 5; step++) {
              changed = changed.replace(/[○△]/g, (s) =>
                s === omitted ? rule : s === "○" ? "○△" : "△○",
              );
              if (countSame(changed) === equalNeighbours) return true;
            }
            return false;
          }),
        ),
      ).toBe(true);
    }
  },
);

it("re-solves unseen inputs and rejects impossible or ambiguous measurements", () => {
  const concert = music.cases[0].content;
  expect(music.solve(concert.replace("$46$초", "$47$초"))).toBe("$5$분 $51$초");
  expect(music.solve(concert.replace("길었습니다", "짧았습니다"))).toBe(
    "$6$분 $22$초",
  );
  expect(() => music.solve(concert.replace("$46$초", "$60$초"))).toThrow();
  expect(() => music.solve(concert.replace("$2$분", "$9$분"))).toThrow();
  const underMinute = concert
    .replace("$2$분 $4$초", "$0$분 $58$초")
    .replace("길었습니다", "짧았습니다");
  expect(music.solve(underMinute)).toBe("$7$분 $6$초");
  expect(() => music.solve(underMinute.replace("$58$초", "$0$초"))).toThrow();
  const wholeMinutes = concert.replace("$2$분 $4$초", "$3$분 $0$초");
  expect(music.solve(wholeMinutes)).toBe("$5$분 $4$초");
  // Either (180, 78, 148) or (212, 46, 180) has the middle song shortest.
  expect(() =>
    music.solve(wholeMinutes.replace("길었습니다", "짧았습니다")),
  ).toThrow();
  expect(music.cases.some((c) => c.answer.endsWith("$0$초"))).toBe(true);

  const balance = scales.cases[0].content;
  expect(
    scales.solve(
      balance.replace("추 없이", "왼쪽에 $20\\,\\mathrm{g}$짜리 추를 올리니"),
    ),
  ).toBe("$(40, 50)$, $(60, 70)$");
  expect(() => scales.solve(balance.replace("50\\,", "40\\,"))).toThrow();
  expect(() => scales.solve(balance.replace("40\\,", "0\\,"))).toThrow();
  expect(() => scales.solve(balance.replace("40\\,", "41\\,"))).toThrow();
  expect(() => scales.solve(balance.replace("3$개씩", "2$개씩"))).toThrow();
});

it("reads the requested angles and substitution rules, including off-bank counts", () => {
  const triangle = triangles.cases[0].content;
  expect(triangles.solve(triangle.replace("$46$도", "$22$도"))).toBe("$92$도");
  expect(
    triangles.solve(
      triangle.replace(
        "각 $\\mathrm{BDA}$와 각 $\\mathrm{ADC}$",
        "각 $\\mathrm{BAD}$와 각 $\\mathrm{DAC}$",
      ),
    ),
  ).toBe("$2$도");
  expect(() => triangles.solve(triangle.replace("$46$도", "$45$도"))).toThrow();
  expect(() =>
    triangles.solve(triangle.replace("$44$도", "$134$도")),
  ).toThrow();
  expect(() =>
    triangles.solve(triangle.replace("\\overline{\\mathrm{BC}}", "\\overline{\\mathrm{AC}}")),
  ).toThrow();

  const strip = rows.cases[0].content;
  expect(rows.solve(strip.replace("$13$곳", "$12$곳"))).toBe(
    "○○△△○, ○△△○○, △○○○△",
  );
  expect(() => rows.solve(strip.replace("$13$곳", "$10$곳"))).toThrow();
  expect(() => rows.solve(strip.replace("$13$곳", "$0$곳"))).toThrow();
  expect(() => rows.solve(strip.replace("○△로", "△○로"))).toThrow();
  expect(() => rows.solve(strip.replace("동시에", "차례로"))).toThrow();
});
