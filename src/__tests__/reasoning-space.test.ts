import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults, negativeSigns } from "@/lib/elementary/rules";
import { spaceFamilies } from "@/lib/examStudy/families/reasoning/space";

const [means, pattern, graphs, towers] = spaceFamilies;
const numbers = (s: string) => (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const tuples = (s: string) =>
  Array.from(s.matchAll(/\(([\d, ]+)\)/g), (m) => numbers(m[1]));
const ascending = (a: number, b: number) => a - b;
const distinct = (values: number[]) => [...new Set(values)].sort(ascending);
const oneTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const label = (values: number[], unit: string) =>
  values.map((n) => `$${n}$${unit}`).join(", ");

// Evaluate just the arithmetic used in printed steps. A syntactically valid
// KaTeX expression can still have a wrong intermediate value or comparison.
function evaluate(expression: string) {
  const s = expression
    .replace(/\\times/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "($1/$2)")
    .replace(/\\%/g, "/100");
  let i = 0;
  function atom(): number {
    if (s[i] === "(") {
      i++;
      const value = sum();
      if (s[i++] !== ")") throw Error(expression);
      return value;
    }
    const number = s.slice(i).match(/^\d+(?:\.\d+)?/);
    if (!number) throw Error(expression);
    i += number[0].length;
    return Number(number[0]);
  }
  function product() {
    let n = atom();
    while (s[i] === "*" || s[i] === "/")
      n = s[i++] === "*" ? n * atom() : n / atom();
    return n;
  }
  function sum() {
    let n = product();
    while (s[i] === "+" || s[i] === "-")
      n = s[i++] === "+" ? n + product() : n - product();
    return n;
  }
  const value = sum();
  if (i !== s.length || !Number.isFinite(value)) throw Error(expression);
  return value;
}

function checkMath(math: string) {
  katex.renderToString(math, { throwOnError: true, strict: "error" });
  expect(math.replace(/\\(times|div|frac)/g, "")).not.toMatch(/[a-zA-Z]/);
  if (!/[=<>]/.test(math)) return;
  const parts = math.split(/([=<>])/);
  let value = evaluate(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const next = evaluate(parts[i + 1]);
    const relation = parts[i];
    if (relation === "=") expect(value, math).toBeCloseTo(next, 10);
    else if (relation === "<") expect(value, math).toBeLessThan(next);
    else expect(value, math).toBeGreaterThan(next);
    value = next;
  }
}

it("uses the four distinct lesson names and grade levels", () => {
  expect(spaceFamilies.map((f) => [f.grade, f.section, f.difficulty])).toEqual([
    ["초5", "2-6-2 평균을 이용하여 문제해결하기", "심화중"],
    ["초5", "2-3-4 점대칭도형과 그 성질 알아보기", "심화상"],
    ["초6", "1-5-5 여러 가지 그래프 비교하기", "심화중"],
    ["초6", "2-3-4 쌓은 모양과 쌓기나무의 개수 알아보기 (3)", "심화상"],
  ]);
  expect(new Set(spaceFamilies.map((f) => f.id)).size).toBe(4);
});

for (const family of spaceFamilies) {
  describe(family.id, () => {
    it("has distinct conditions, solutions and marks across structural branches", () => {
      expect(family.id).toMatch(/^reasoning-g[56]-[a-z]+(?:-[a-z]+)*$/);
      expect(family.cases.length).toBeGreaterThanOrEqual(14);
      const branches = new Set(family.cases.map((c) => c.branch));
      expect(branches.size).toBeGreaterThanOrEqual(2);
      for (const branch of branches)
        expect(
          family.cases.filter((c) => c.branch === branch).length,
        ).toBeGreaterThanOrEqual(3);
      for (const key of [
        "parameters",
        "content",
        "answer",
        "steps",
        "methods",
      ] as const)
        expect(
          new Set(family.cases.map((c) => JSON.stringify(c[key]))).size,
        ).toBe(family.cases.length);
    });
    it.each(family.cases)(
      "solves the printed question and verifies all displayed arithmetic for $parameters",
      (item) => {
        expect(item.figureSpec).toBeUndefined();
        expect(family.solve(item.content)).toBe(item.answer);
        expect(item.content.split("\n\n").length).toBeGreaterThanOrEqual(2);
        expect(item.content.split("\n\n").length).toBeLessThanOrEqual(4);
        expect(item.steps.length).toBeGreaterThanOrEqual(5);
        for (const step of item.steps) {
          expect(step).toMatch(/다\.$/);
          expect(step).not.toMatch(
            /[?？]|요\.|니다\.|(?:^|\n)\s*(?:[①-⑳]|\d+[.)]|단계\s*\d)/,
          );
        }
        expect(item.steps.at(-1)).toContain(item.answer);
        expect(item.methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of item.methods) {
          const fields = [
            mark.full,
            mark.partial,
            mark.alternative,
            mark.error,
          ];
          expect(new Set(fields).size).toBe(4);
          expect(fields.every((field) => field.trim().length > 0)).toBe(true);
        }
        const lines = [
          item.content,
          item.answer,
          ...item.steps,
          ...item.methods.flatMap((m) => Object.values(m)),
        ];
        for (const line of lines) {
          expect(bareNumbers(line)).toEqual([]);
          expect(josaFaults(line)).toEqual([]);
          expect(negativeSigns(line)).toEqual([]);
          expect(line).not.toMatch(
            /undefined|NaN|Infinity|미지수|방정식|연립|소인수|로봇|구슬|카드|전등/,
          );
          const chunks = line.split("$");
          expect(chunks.length % 2).toBe(1);
          for (let i = 1; i < chunks.length; i += 2) checkMath(chunks[i]);
        }
      },
    );

    it("rejects altered text, missing context, out-of-domain numbers and unseen diagrams", () => {
      for (const { content } of family.cases) {
        for (const broken of [
          content.slice(0, -1),
          content.replace(".", "가 아닙니다."),
          content.replace(/\d+/, "0"),
          content.replace(/\d+/, "-1"),
          content.replace(/\d+/, "987654321987654321"),
          content + "\n",
          content + " 첫째 조건은 빼세요.",
        ])
          expect(() => family.solve(broken)).toThrow();
        expect(() => family.solve(content, { width: 1 })).toThrow();
      }
    });
  });
}

describe("five ranked donations", () => {
  it.each(means.cases)(
    "partitions the books and finds witnesses for every missing condition in $parameters",
    ({ content, steps, parameters, answer }) => {
      const [average, low, high, value] = numbers(content);
      const kind = content.includes("합쳐서")
        ? "sum"
        : content.includes("배만큼")
          ? "times"
          : "gap";
      expect(parameters).toEqual({ average, low, high, [kind]: value });
      const total = Math.round(5 * average);
      const complete: number[][] = [];
      const byGap = new Map<number, number[]>();
      const firstPairs = new Set<string>();
      const extra = Array.from({ length: 5 }, () => new Set<number>());
      // Partition an actual pile into five nondecreasing positive amounts.
      // Nearby piles are needed only to exhibit an alternative without the
      // overall mean. We allow ties so distinctness can be dropped separately.
      for (let n = total - 2; n <= total + 2; n++) {
        for (let a = 1; 5 * a <= n; a++)
          for (let b = a; a + 4 * b <= n; b++)
            for (let c = b; a + b + 3 * c <= n; c++) {
              const lower = a + b + c === 3 * low;
              const upper = n - a - b === 3 * high;
              if (Number(n !== total) + Number(!lower) + Number(!upper) > 1)
                continue;
              for (let d = c; a + b + c + 2 * d <= n; d++) {
                const e = n - a - b - c - d;
                const unique = a < b && b < c && c < d && d < e;
                const relation =
                  kind === "gap"
                    ? e - a === value
                    : kind === "sum"
                      ? e + a === value
                      : e === a * value;
                const tests = [n === total, lower, upper, unique, relation];
                if (tests.slice(0, 4).every(Boolean)) {
                  firstPairs.add([a, b].join(","));
                  byGap.set(e - a, [...(byGap.get(e - a) ?? []), d]);
                }
                if (tests.every(Boolean)) complete.push([a, b, c, d, e]);
                else if (tests.filter((x) => !x).length === 1)
                  extra[tests.indexOf(false)].add(d);
              }
            }
      }
      const possible = distinct(complete.map((row) => row[3]));
      expect(possible.length).toBeGreaterThanOrEqual(2);
      expect(answer).toBe(label(possible, "권"));
      for (const values of extra)
        expect([...values].some((v) => !possible.includes(v))).toBe(true);
      const [newGap, runnerUps] = [...byGap].find(([, runners]) =>
        runners.some((n) => !possible.includes(n)),
      )!;
      const changed = content.replace(
        /가장 [^\n.]+냈어요\./,
        `가장 많이 낸 반은 가장 적게 낸 반보다 $${newGap}$권 더 냈어요.`,
      );
      expect(means.solve(changed)).toBe(label(distinct(runnerUps), "권"));
      const trials = steps.filter((s) => s.startsWith("처음 두 수가"));
      expect(trials.length).toBeGreaterThan(complete.length);
      expect(trials.map((s) => tuples(s)[0].join(","))).toEqual([
        ...firstPairs,
      ]);
      expect(trials.flatMap(tuples).filter((t) => t.length === 5)).toEqual(
        complete,
      );
    },
  );

  it("responds to a new endpoint and rejects a fractional total or a changed assumption", () => {
    const prompt = means.cases[0].content;
    expect(means.solve(prompt.replace("$13$권", "$14$권"))).toBe(
      "$13$권, $14$권, $15$권",
    );
    expect(() => means.solve(prompt.replace("$10.6$", "$10.7$"))).toThrow();
    expect(() =>
      means.solve(prompt.replace("모두 달랐어요", "같을 수도 있어요")),
    ).toThrow();
    expect(() => means.solve(prompt.replace("세 반", "두 반"))).toThrow();
  });
});

// Use a stride wider than twice the board so two column numbers cannot carry
// into the row number. A half-turn pairs every square across the centroid.
const stride = 32;
function positions(text: string, height: number) {
  const rows = Array.from({ length: height }, () => [] as number[]);
  for (const m of text.matchAll(/(윗줄|가운데 줄|아랫줄) \$([\d, ]+)\$번/g)) {
    rows[m[1] === "윗줄" ? 0 : m[1] === "가운데 줄" ? 1 : height - 1] = numbers(
      m[2],
    );
  }
  const cells = rows.flatMap((cols, r) => cols.map((c) => r * stride + c));
  return { rows, cells };
}

function completions(
  width: number,
  height: number,
  cells: number[],
  limit: number,
) {
  const ink = new Set(cells);
  const blanks = oneTo(height)
    .flatMap((r) => oneTo(width).map((c) => (r - 1) * stride + c))
    .filter((x) => !ink.has(x));
  const placed: number[] = [];
  const results: number[][] = [];
  function choose(start: number, left: number, sum: number) {
    if (left === 0) {
      const twiceMean = (2 * sum) / ink.size;
      if (!Number.isInteger(twiceMean)) return;
      for (const mark of ink) if (!ink.has(twiceMean - mark)) return;
      results.push([...placed]);
      return;
    }
    for (let i = start; i <= blanks.length - left; i++) {
      const x = blanks[i];
      ink.add(x);
      placed.push(x);
      choose(i + 1, left - 1, sum + x);
      placed.pop();
      ink.delete(x);
    }
  }
  for (let cost = 0; cost <= limit; cost++) {
    choose(
      0,
      cost,
      cells.reduce((a, b) => a + b, 0),
    );
    if (results.length) return results;
  }
  throw Error("No completion within the tested budget");
}

describe("minimum extra squares", () => {
  it.each(pattern.cases)(
    "tries all blank subsets and checks every missing cell and width for $parameters",
    ({ content, parameters, answer, steps }) => {
      const [width] = numbers(content);
      const height = content.includes("세 줄인") ? 3 : 2;
      const { rows, cells } = positions(content, height);
      expect(parameters).toEqual({ width, rows });
      const [count] = numbers(answer);
      const ways = completions(width, height, cells, count);
      expect(ways[0].length).toBe(count);
      const found = Array.from(
        answer.matchAll(/\(([^)]+)\)/g),
        (m) => positions(m[1], height).cells,
      );
      const keys = (xs: number[][]) => xs.map((a) => a.join(",")).sort();
      expect(keys(found)).toEqual(keys(ways));
      for (const erased of cells) {
        // Putting the erased mark back always gives an upper bound of count+1.
        const other = completions(
          width,
          height,
          cells.filter((x) => x !== erased),
          count + 1,
        );
        expect(other[0].length).not.toBe(count);
      }
      const wider = completions(width + 2, height, cells, count);
      expect(wider.some((way) => way.some((x) => x % stride > width))).toBe(
        true,
      );
      const changed = pattern.solve(
        content.replace(`$${width}$칸씩`, `$${width + 2}$칸씩`),
      );
      const newWays = Array.from(
        changed.matchAll(/\(([^)]+)\)/g),
        (m) => positions(m[1], height).cells,
      );
      expect(numbers(changed)[0]).toBe(wider[0].length);
      expect(keys(newWays)).toEqual(keys(wider));
      // Each printed centre must include the full set of reflected marks,
      // even when some hit existing cells or a middle square maps to itself.
      const trials = steps.filter((s) => s.includes("이면 짝의 자리는"));
      const columns = cells.map((x) => x % stride);
      expect(trials.length).toBe(
        width - Math.max(...columns) + Math.min(...columns),
      );
      const costs = trials.map((s, i) => {
        const sum = Math.max(...columns) + 1 + i;
        expect(numbers(s)[0]).toBe(sum);
        const target = cells
          .map((x) => (height - 1) * stride + sum - x)
          .sort(ascending);
        expect(positions(s.split(".")[0], height).cells).toEqual(target);
        const missing = target.filter((x) => !cells.includes(x));
        expect(numbers(s).at(-1)).toBe(missing.length);
        return missing.length;
      });
      expect(Math.min(...costs)).toBe(count);
      expect(costs.filter((x) => x === count).length).toBe(ways.length);
    },
  );

  it("accepts an already symmetrical pattern and rejects repeated or impossible marks", () => {
    const content = pattern.cases[0].content;
    const symmetric = content
      .replace("$3, 6, 8$", "$3$")
      .replace("$2, 5, 7$", "$3$");
    expect(pattern.solve(symmetric)).toBe("$0$칸");
    expect(pattern.solve(content.replace("$10$칸씩", "$12$칸씩"))).not.toBe(
      pattern.cases[0].answer,
    );
    for (const bad of ["$3, 3, 8$", "$0, 6, 8$", "$3, 6, 11$"])
      expect(() => pattern.solve(content.replace("$3, 6, 8$", bad))).toThrow();
    expect(() => pattern.solve(content.replace("두 줄", "세 줄"))).toThrow();
    expect(() =>
      pattern.solve(content.replace("지우지 않고", "지우고")),
    ).toThrow();
  });
});

describe("percentages with separate school totals", () => {
  it.each(graphs.cases)(
    "starts from whole swimmer counts and drops each of the four observations for $parameters",
    ({ content, parameters, answer, steps }) => {
      const [garam, hanbit, total, gap] = numbers(content);
      const whole = content.includes("합치면 설문 참여자는");
      expect(parameters).toEqual(
        whole
          ? { garam, hanbit, participantSum: total, swimmerGap: gap }
          : { garam, hanbit, swimmerSum: total, participantGap: gap },
      );

      // Even if the sum refers to all participants, no school can have as
      // many swimmers as this sum. Go farther only for the missing-sum witness.
      function school(rate: number) {
        return oneTo(2 * total + gap).flatMap((swim) =>
          (100 * swim) % rate === 0 ? [{ swim, all: (100 * swim) / rate }] : [],
        );
      }
      const left = school(garam),
        right = school(hanbit);
      const summed = whole ? "all" : "swim",
        compared = whole ? "swim" : "all";
      type Counts = { swim: number; all: number };
      const trials: { a: Counts; b: Counts; diff: number }[] = [];
      const extraSum = new Set<number>();
      for (const a of left)
        for (const b of right) {
          const diff = Math.abs(a[compared] - b[compared]);
          if (a[summed] + b[summed] === total) trials.push({ a, b, diff });
          else if (diff === gap) extraSum.add(a.swim);
        }
      const valid = trials.filter((t) => t.diff === gap);
      const actual = valid.map((t) => t.a.swim);
      expect(valid.length).toBeGreaterThan(0);
      expect(valid.every(({ a, b }) => a.all !== b.all)).toBe(true);
      function report(rows: typeof trials) {
        const yes = rows.some(({ a, b }) => a.swim > b.swim);
        const no = rows.some(({ a, b }) => a.swim <= b.swim);
        return `${label(
          rows.map((t) => t.a.swim),
          "명",
        )} (${yes && no ? "경우에 따라 다름" : yes ? "항상 맞음" : "항상 틀림"})`;
      }
      expect(answer).toBe(report(valid));
      const newGap = trials.find((t) => t.diff > 0 && t.diff !== gap)!.diff;
      const changed = content.replace(`$${gap}$명 차이`, `$${newGap}$명 차이`);
      expect(graphs.solve(changed)).toBe(
        report(trials.filter((t) => t.diff === newGap)),
      );
      expect(trials.length).toBeGreaterThanOrEqual(4);
      expect(trials.some(({ a }) => !actual.includes(a.swim))).toBe(true);
      expect([...extraSum].some((n) => !actual.includes(n))).toBe(true);

      // Retain one exact percentage. Rebuild the other school solely from
      // the two count observations and demand a genuinely different answer.
      for (const omitFirst of [true, false]) {
        const extras = [];
        for (const kept of omitFirst ? right : left)
          for (const delta of [-gap, gap]) {
            const swim = whole ? kept.swim + delta : total - kept.swim;
            const all = whole ? total - kept.all : kept.all + delta;
            if (swim > 0 && swim < all)
              extras.push(omitFirst ? swim : kept.swim);
          }
        expect(extras.some((n) => !actual.includes(n))).toBe(true);
      }
      const lines = steps.filter((s) => s.startsWith("$("));
      expect(lines.length).toBe(trials.length);
      lines.forEach((line, i) => {
        const { a, b, diff } = trials[i];
        expect(tuples(line)).toEqual([[a[summed], b[summed]]]);
        expect(
          Array.from(line.matchAll(/=(\d+)\$명/g), (m) => Number(m[1])),
        ).toEqual([a[compared], b[compared], diff]);
        expect(line.includes("조건에 맞는다")).toBe(diff === gap);
      });
      const checks = steps.filter((s) => s.startsWith("참여자 수가"));
      expect(checks.map(tuples)).toEqual(
        valid.map(({ a, b }) => [
          [a.all, b.all],
          [a.swim, b.swim],
        ]),
      );
    },
  );
  it("distinguishes strict comparison, tied votes and all three judgements", () => {
    for (const decision of ["항상 맞음", "항상 틀림", "경우에 따라 다름"])
      expect(graphs.cases.some((c) => c.answer.includes(decision))).toBe(true);
    expect(
      graphs.cases.some(
        (c) =>
          c.steps.some((s) => s.includes("두 학교가 같다")) &&
          c.answer.includes("항상 틀림"),
      ),
    ).toBe(true);
    const prompt = graphs.cases[0].content;
    expect(graphs.solve(prompt.replace("$7$명", "$14$명"))).toBe(
      "$1$명, $17$명 (경우에 따라 다름)",
    );
    expect(() => graphs.solve(prompt.replace("$7$명", "$1$명"))).toThrow();
    expect(() =>
      graphs.solve(prompt.replace("어림하지 않은", "어림한")),
    ).toThrow();
    expect(() => graphs.solve(prompt.replace("더 많아", "적어"))).toThrow();
  });
});

// Build actual unit cubes on a board. Count each uncovered face separately,
// omitting only downward faces on the floor. Adjacent coordinates are kept
// apart from other rows and levels by a stride larger than the board.
function paintedFaces(layout: number[], width: number) {
  const occupied = new Set<number>();
  layout.forEach((height, i) => {
    const base = 10 * Math.floor(i / width) + (i % width);
    for (let level = 0; level < height; level++)
      occupied.add(100 * level + base);
  });
  let area = 0;
  for (const cube of occupied) {
    for (const offset of [1, -1, 10, -10, 100, -100]) {
      if (offset === -100 && cube < 100) continue;
      if (!occupied.has(cube + offset)) area++;
    }
  }
  return area;
}

function arrangements(n: number) {
  const all = [];
  for (let a = 1; a < n; a++)
    for (let b = 1; a + b < n; b++)
      for (let c = 1; a + b + c < n; c++) {
        const layout = [a, b, c, n - a - b - c];
        const heights = [...layout].sort(ascending);
        all.push({
          heights,
          unique: new Set(layout).size === 4,
          painted: paintedFaces(layout, 2),
          strip: paintedFaces(layout, 4),
        });
      }
  return all;
}

describe("painted cube towers", () => {
  it.each(towers.cases)(
    "counts exposed faces from unit cubes and verifies the witnesses for $parameters",
    ({ content, parameters, answer, steps }) => {
      const [total, height, painted] = numbers(content);
      const kind = content.includes("한 기둥은")
        ? "known"
        : content.includes("가운데 두")
          ? "middle"
          : "span";
      expect(parameters).toEqual({ total, [kind]: height, painted });
      const clue = (h: number[]) =>
        kind === "known"
          ? h.includes(height)
          : kind === "span"
            ? h[3] - h[0] === height
            : h[2] - h[1] === height;
      const layouts = arrangements(total);
      const candidates = layouts.filter((s) => s.unique && clue(s.heights));
      const possible = new Set(
        candidates
          .filter((s) => s.painted === painted)
          .map((s) => s.heights.join(",")),
      );
      expect(possible.size).toBeGreaterThanOrEqual(2);
      expect(tuples(answer).map((h) => h.join(","))).toEqual(
        [...possible].sort((a, b) => {
          const x = numbers(a),
            y = numbers(b);
          return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || x[3] - y[3];
        }),
      );
      const different = (s: { heights: number[] }) =>
        !possible.has(s.heights.join(","));
      expect(
        layouts.some((s) => s.unique && s.painted === painted && different(s)),
      ).toBe(true);
      expect(
        layouts.some(
          (s) => !s.unique && clue(s.heights) && s.painted === painted,
        ),
      ).toBe(true);
      expect(
        arrangements(total - 1).some(
          (s) => s.unique && clue(s.heights) && s.painted === painted,
        ),
      ).toBe(true);
      const newCount = candidates.find(different)!.painted;
      const changed = towers.solve(
        content.replace(`$${painted}$개`, `$${newCount}$개`),
      );
      expect(new Set(tuples(changed).map((h) => h.join(",")))).toEqual(
        new Set(
          candidates
            .filter((s) => s.painted === newCount)
            .map((s) => s.heights.join(",")),
        ),
      );
      expect(
        candidates.some((s) => different(s) && s.painted + 4 === painted),
      ).toBe(true);
      expect(candidates.some((s) => different(s) && s.strip === painted)).toBe(
        true,
      );

      const keys = [
        ...new Set(candidates.map((s) => s.heights.join(","))),
      ].sort();
      const listed = steps
        .filter((s) => s.includes("높이 묶음은"))
        .flatMap(tuples)
        .filter((h) => h.length === 4);
      expect(listed.map((h) => h.join(",")).sort()).toEqual(keys);
      const counted = steps.filter((s) => s.startsWith("$("));
      expect(counted.map((line) => tuples(line)[0].join(",")).sort()).toEqual(
        keys,
      );
      for (const line of counted) {
        const group = tuples(line)[0].join(",");
        const areas = distinct(
          candidates
            .filter((s) => s.heights.join(",") === group)
            .map((s) => s.painted),
        );
        expect(
          Array.from(line.matchAll(/=(\d+)\$개/g), (m) => Number(m[1])),
        ).toEqual(areas);
        expect(line.includes("때만 맞는다")).toBe(possible.has(group));
      }
      const witnesses = steps.filter((s) => s.startsWith("왼쪽부터 앞줄"));
      const examples = witnesses.map((line) => tuples(line).flat());
      expect(
        new Set(
          examples.map((layout) => [...layout].sort(ascending).join(",")),
        ),
      ).toEqual(possible);
      for (const [i, layout] of examples.entries()) {
        expect(paintedFaces(layout, 2)).toBe(painted);
        const line = witnesses[i];
        const projections =
          /앞에서 본 높이는 왼쪽부터 \$(\d+)\$층, \$(\d+)\$층이고, 옆에서 본 높이는 앞줄부터 \$(\d+)\$층, \$(\d+)\$층/.exec(
            line,
          );
        expect(projections).not.toBeNull();
        const [a, b, c, d] = layout;
        expect(projections!.slice(1).map(Number)).toEqual([
          Math.max(a, c),
          Math.max(b, d),
          Math.max(a, b),
          Math.max(c, d),
        ]);
        expect(line).toContain(`=${painted}$개이다`);
      }
    },
  );
  it("responds to another paint count and rejects an impossible odd result", () => {
    const prompt = towers.cases[0].content;
    expect(towers.solve(prompt.replace("$52$개", "$48$개"))).toBe(
      "$(1, 4, 5, 6)$, $(2, 3, 4, 7)$",
    );
    expect(() => towers.solve(prompt.replace("$52$개", "$51$개"))).toThrow();
    expect(() => towers.solve(prompt.replace("판에 닿거나 ", ""))).toThrow();
    expect(() =>
      towers.solve(prompt.replace("모두 달라요", "같아도 돼요")),
    ).toThrow();
  });
});
