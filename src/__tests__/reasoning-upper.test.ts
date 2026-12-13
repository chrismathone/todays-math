import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { upperFamilies } from "@/lib/examStudy/families/reasoning/upper";

const [track, lights, paper, beads] = upperFamilies;
const digits = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const printedTuples = (s: string) =>
  Array.from(s.matchAll(/\(([\d, ]+)\)/g), (m) => digits(m[1]));
const times = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

it("uses the two actual elementary sections at both reasoning levels", () => {
  expect(upperFamilies.map((f) => [f.grade, f.section, f.difficulty])).toEqual([
    ["초5", "1-2-5 공배수와 최소공배수", "심화중"],
    ["초5", "1-2-5 공배수와 최소공배수", "심화상"],
    ["초6", "2-4-5 비례배분", "심화중"],
    ["초6", "2-4-5 비례배분", "심화상"],
  ]);
  expect(new Set(upperFamilies.map((f) => f.id)).size).toBe(4);
});

for (const family of upperFamilies) {
  describe(family.id, () => {
    it("has distinct printed conditions, answers and structural branches", () => {
      expect(family.id).toMatch(/^reasoning-g[56]-[a-z]+(?:-[a-z]+)*$/);
      const cases = family.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      expect(new Set(cases.map((c) => c.branch)).size).toBeGreaterThanOrEqual(
        2,
      );
      for (const key of [
        "parameters",
        "content",
        "answer",
        "methods",
      ] as const) {
        expect(new Set(cases.map((c) => JSON.stringify(c[key]))).size).toBe(
          cases.length,
        );
      }
    });

    it.each(family.cases)(
      "re-solves and checks the written evidence for $parameters",
      (item) => {
        expect(family.solve(item.content)).toBe(item.answer);
        expect(item.steps.join(" ")).toContain(item.answer);
        expect(item.methods.length).toBeGreaterThanOrEqual(2);
        for (const mark of item.methods) {
          const fields = [
            mark.full,
            mark.partial,
            mark.alternative,
            mark.error,
          ];
          expect(fields.every((text) => text.trim().length > 0)).toBe(true);
          expect(new Set(fields).size).toBe(4);
        }
        const texts = [
          item.content,
          item.answer,
          ...item.steps,
          ...item.methods.flatMap((m) => Object.values(m)),
        ];
        for (const line of texts) {
          expect(bareNumbers(line)).toEqual([]);
          expect(josaFaults(line)).toEqual([]);
          expect(line).not.toMatch(
            /undefined|NaN|Infinity|방정식|미지수|소인수|연립/,
          );
          const parts = line.split("$");
          expect(parts.length % 2).toBe(1);
          for (let i = 1; i < parts.length; i += 2) {
            katex.renderToString(parts[i], {
              throwOnError: true,
              strict: "error",
            });
          }
        }
      },
    );

    it("rejects truncated, contradictory and malformed text even with unchanged numbers", () => {
      for (const { content } of family.cases) {
        for (const bad of [
          content.slice(0, -1),
          content.replace(/\d+/, "0"),
          content.replace(/\d+/, "-1"),
          content.replace(/\d+/, "123456789123456789"),
          content.replace(".", "이 아닙니다."),
          content + " 단, 마지막 조건은 무시합니다.",
        ])
          expect(() => family.solve(bad)).toThrow();
        expect(() => family.solve(content, { count: 2 })).toThrow();
      }
    });
  });
}

describe("robot crossings", () => {
  it("needs every lap time, the triple-crossing rule, the spacing and the time limit", () => {
    for (const { content, parameters, answer, methods } of track.cases) {
      const [a, b, c, end, gap] = digits(content);
      const laps = [a, b, c];
      const exact = content.includes("정확히 두 대");
      const between = content.includes("서로 이웃한") ? 0 : 1;
      expect(parameters).toEqual({ laps, end, exact, between, gap });

      // Write each robot's return tickets separately, then compare all pairs.
      function pairs(
        periods: number[],
        strict: boolean,
        limit: number,
        skip?: number,
        start = false,
      ) {
        const visits = new Map<number, number>();
        for (const lap of periods) {
          for (let t = start ? 0 : lap; t <= limit; t += lap)
            visits.set(t, (visits.get(t) ?? 0) + 1);
        }
        const log = [...visits]
          .filter(([, n]) => (strict ? n === 2 : n >= 2))
          .map(([t]) => t)
          .sort((u, v) => u - v);
        return log.flatMap((t, i) =>
          log.flatMap((u, j) =>
            u - t === gap && (skip === undefined || j - i === skip + 1)
              ? [[t, u]]
              : [],
          ),
        );
      }
      const expected = printedTuples(answer);
      expect(pairs(laps, exact, end, between)).toEqual(expected);
      expect(pairs(laps, !exact, end, between)).not.toEqual(expected);
      if (!exact) {
        expect(pairs(laps, exact, end, between, true)).toEqual([
          [0, gap],
          ...expected,
        ]);
      }
      expect(pairs(laps, exact, end).length).toBeGreaterThan(expected.length);
      const [decoy] = printedTuples(methods[2].error);
      expect(pairs(laps, exact, end)).toContainEqual(decoy);
      expect(expected).not.toContainEqual(decoy);
      expect(pairs(laps, exact, 2 * end, between).length).toBeGreaterThan(
        expected.length,
      );
      for (const omitted of laps) {
        expect(
          pairs(
            laps.filter((x) => x !== omitted),
            exact,
            end,
            between,
          ),
        ).not.toEqual(expected);
      }
    }
  });

  it("includes the last tick, never counts the start and reads a changed rule", () => {
    const q = track.cases[0].content.replace("$80$", "$72$");
    expect(track.solve(q)).toBe("$(48, 72)$");
    expect(() => track.solve(q.replace("$72$", "$71$"))).toThrow();
    expect(
      track.solve(
        q.replace("정확히 두 대가", "두 대 이상이").replace("$24$", "$12$"),
      ),
    ).toBe("$(48, 60)$, $(60, 72)$");
    expect(() => track.solve(q.replace("정확히 두 대가", "세 대가"))).toThrow();
  });
});

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

describe("unknown flash interval", () => {
  it("requires the first recurrence, positive interior counts and integral seconds in every case", () => {
    for (const {
      content,
      parameters,
      answer,
      steps,
      methods,
    } of lights.cases) {
      const [red, count] = digits(content);
      const sum = content.includes("두 횟수의 합");
      expect(parameters).toEqual({ red, sum, count });
      const valid: number[] = [];
      const later: number[] = [];
      const zeroInterior: number[] = [];
      // Reduce the period ratio. The reversed primitive pair gives the number
      // of flashes through the next coincidence, independent of a time search.
      for (const blue of times(red * (count + 1))) {
        const divisor = gcd(red, blue);
        const r = blue / divisor;
        const b = red / divisor;
        const fits = (cycles: number) =>
          sum ? (r + b) * cycles - 2 === count : (r - b) * cycles === count;
        if (fits(1)) (r > 1 && b > 1 ? valid : zeroInterior).push(blue);
        if (!fits(1) && times(count + 2).some((k) => k > 1 && fits(k)))
          later.push(blue);
      }
      expect(digits(answer)).toEqual(valid);
      expect(valid.length).toBeGreaterThan(1);
      expect(zeroInterior.length).toBeGreaterThan(0);
      expect(later.length).toBeGreaterThan(0);
      const candidates = printedTuples(steps.join(" "));
      for (const [flashes, interval] of candidates) {
        const redFlashes = (flashes * interval) / red;
        expect(Number.isInteger(redFlashes)).toBe(true);
        expect(sum ? redFlashes + flashes - 2 : redFlashes - flashes).toBe(
          count,
        );
        expect([...valid, ...later]).toContain(interval);
      }
      expect(candidates.map((pair) => pair[1])).toEqual(
        expect.arrayContaining(valid),
      );
      const [decoy, first, mistaken] = digits(methods[3].error);
      expect(later).toContain(decoy);
      expect(first).toBe((red * decoy) / gcd(red, decoy));
      expect(mistaken).toBeGreaterThan(first);
      expect(candidates).toContainEqual([mistaken / decoy, decoy]);
      // A genuine first meeting with a fractional blue period must be lost.
      expect(
        times(count + red).some((b) => {
          const r = sum ? count + 2 - b : b + count;
          return r > 1 && b > 1 && gcd(r, b) === 1 && (r * red) % b !== 0;
        }),
      ).toBe(true);
    }
  });

  it("solves unlisted periods and rejects a one-second red interval", () => {
    const q = lights.cases[0].content;
    expect(lights.solve(q.replace("$4$", "$5$"))).toBe("$4$초");
    expect(() => lights.solve(q.replace("$4$", "$1$"))).toThrow();
    expect(() => lights.solve(q.replace("바로 다음에", "언젠가"))).toThrow();
  });
});

describe("one transfer after proportional distribution", () => {
  it("allows another initial share when either observation is missing", () => {
    for (const { content, answer } of paper.cases) {
      const [a, b, c, ...rest] = digits(content);
      const [measure, x, y] = rest.slice(-3);
      const fraction = content.includes("\\frac");
      for (const [part, observed] of [
        [a, x],
        [b, y],
      ]) {
        // One witness suffices. In the pack branch let the observed group
        // give whole packs. In the fraction branch 다 can give to either group.
        const other = times(2 * Math.max(x, y) + 2 * measure).some((unit) => {
          const initial = c * unit;
          if (initial === digits(answer)[0]) return false;
          const loss = part * unit - observed;
          return fraction
            ? initial % measure === 0 &&
                (loss === 0 || Math.abs(loss) * measure === initial)
            : loss > 0 && loss % measure === 0;
        });
        expect(other, content).toBe(true);
      }
    }
  });

  it("can undo exactly three transfers before applying the last clue, and one after it", () => {
    for (const { content, parameters, answer, steps } of paper.cases) {
      const [a, b, c, ...rest] = digits(content);
      const fraction = content.includes("\\frac");
      const [m, x, y] = rest.slice(-3);
      expect(parameters).toEqual({
        ratio: [a, b, c],
        x,
        y,
        ...(fraction ? { denominator: m } : { pack: m }),
      });

      // Undo a directed transfer, recovering the missing share by cross products.
      const options: { initial: number; moved: number }[] = [];
      for (const from of [0, 1, 2])
        for (const to of [0, 1, 2]) {
          if (from === to) continue;
          const limit = Math.max(x, y) * Math.max(a, b, c);
          for (let moved = 1; moved <= limit; moved++) {
            const undo = (i: number) =>
              from === i ? moved : to === i ? -moved : 0;
            const first = x + undo(0);
            const second = y + undo(1);
            const initial = (first * c) / a;
            if (
              first <= 0 ||
              first * b !== second * a ||
              !Number.isInteger(initial)
            )
              continue;
            if (initial < undo(2)) continue;
            options.push({ initial, moved });
            const group = ["가", "나", "다"];
            const line = steps.find((step) =>
              step.includes(`$(${first}, ${second}, ${initial})$`),
            );
            expect(line).toContain(
              `${group[from]} 모둠이 ${group[to]} 모둠에 $${moved}$장`,
            );
          }
        }
      expect(new Set(options.map((row) => row.initial)).size).toBe(3);
      if (fraction)
        expect(options.every((row) => row.initial % m === 0)).toBe(true);
      const winners = options.filter((row) =>
        fraction ? row.initial === row.moved * m : row.moved % m === 0,
      );
      expect(winners).toEqual([
        { initial: digits(answer)[0], moved: expect.any(Number) },
      ]);
    }
  });

  it("distinguishes alternate, ambiguous, impossible and stock-limited transfers", () => {
    const q = paper.cases[0].content;
    expect(paper.solve(q.replace("$6$", "$14$"))).toBe("$35$장");
    expect(() => paper.solve(q.replace("$6$", "$3$"))).toThrow();
    expect(() => paper.solve(q.replace("$6$", "$8$"))).toThrow();
    const all = q.replace("$6$", "$14$").replace("3:4:5", "3:4:4");
    expect(paper.solve(all)).toBe("$28$장");
    expect(() => paper.solve(all.replace("3:4:4", "3:4:3"))).toThrow();
    expect(() => paper.solve(q.replace("한 번", "두 번"))).toThrow();
  });
});

describe("three colours and equal totals", () => {
  it("partitions one team's half independently, needing each colour ratio and equality", () => {
    for (const { content, parameters, answer, steps, methods } of beads.cases) {
      const [total, a, b, c, d, e, f] = digits(content);
      const ratios = [
        [a, b],
        [c, d],
        [e, f],
      ];
      expect(parameters).toEqual({
        total,
        red: [a, b],
        yellow: [c, d],
        blue: [e, f],
      });
      expect(ratios.every(([x, y]) => gcd(x, y) === 1)).toBe(true);
      const half = total / 2;
      function allocations(omit = -1, minimum = 1) {
        const rows: number[][] = [];
        for (let i = minimum; i <= half - 2 * minimum; i++) {
          for (let j = minimum; j <= half - i - minimum; j++) {
            const first = [i, j, half - i - j];
            const second = first.map((n, k) =>
              k === omit ? 0 : (n * ratios[k][1]) / ratios[k][0],
            );
            if (omit >= 0)
              second[omit] = half - second.reduce((s, n) => s + n, 0);
            if (second.some((n) => n < minimum || !Number.isInteger(n)))
              continue;
            if (second.reduce((s, n) => s + n, 0) !== half) continue;
            rows.push(first.map((n, k) => n + second[k]));
          }
        }
        return rows;
      }
      const result = printedTuples(answer);
      expect(result.length).toBeGreaterThan(1);
      expect(allocations()).toEqual(result);
      const packs = printedTuples(steps.join(" ")).filter(
        (row) => row.length === 2,
      );
      expect(packs).toEqual(
        result.map(([red, yellow]) => [red / (a + b), yellow / (c + d)]),
      );
      const [removed, left, size] = digits(methods[2].error);
      expect(left).toBe(
        (f - e) * total - removed * ((f - e) * (c + d) + (c - d) * (e + f)),
      );
      expect(left % size).not.toBe(0);
      // The multi-copy branch must have an answer in which the two
      // surpluses cannot individually be balanced by whole blue bundles.
      if (f - e > 1) {
        expect(
          result.some(([red]) => ((red / (a + b)) * (a - b)) % (f - e) !== 0),
        ).toBe(true);
      }
      for (const omit of [0, 1, 2]) {
        expect(allocations(omit).length).toBeGreaterThan(result.length);
      }
      expect(allocations(-1, 0).length).toBeGreaterThan(result.length);
      // Positive colour multiples alone leave additional, unbalanced allocations.
      const candidates = times(total).flatMap((r) =>
        times(total - r).filter(
          (y) =>
            total > r + y &&
            r % (a + b) === 0 &&
            y % (c + d) === 0 &&
            (total - r - y) % (e + f) === 0,
        ),
      );
      expect(candidates.length).toBeGreaterThan(result.length);
    }
  });

  it("handles a minimum balanced set, missing colours, odd totals and equivalent ratios", () => {
    const q = beads.cases[0].content;
    expect(beads.solve(q.replace("$88$", "$18$"))).toBe("$(5, 4, 9)$");
    expect(() => beads.solve(q.replace("$88$", "$16$"))).toThrow();
    expect(() => beads.solve(q.replace("$88$", "$87$"))).toThrow();
    expect(beads.solve(q.replace("3:2", "6:4"))).toBe(beads.cases[0].answer);
    expect(() =>
      beads.solve(q.replace("서로 같습니다", "서로 다릅니다")),
    ).toThrow();
  });
});
