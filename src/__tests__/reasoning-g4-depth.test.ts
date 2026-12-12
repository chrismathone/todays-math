import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import {
  g4DepthAnchors,
  g4DepthFamilies,
} from "@/lib/examStudy/families/reasoning/g4Depth";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

const get = (key: string) =>
  g4DepthFamilies.find((f) => f.id === "reasoning-g4-" + key)!;
const offsets = get("offset-products");
const carries = get("carry-claims");
const boards = get("shared-rows");
const games = get("bundle-scores");

const integers = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const series = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const tuples = (s: string) =>
  Array.from(s.matchAll(/\$\(([\d, ]+)\)\$/g), (m) => integers(m[1]));
const numList = (a: number[]) => a.map((x) => `$${x}$`).join(", ");
const tupleList = (a: number[][]) =>
  a.map((row) => `$(${row.join(", ")})$`).join(", ");
const countMost = (a: string[]) =>
  Math.max(...a.map((x) => a.filter((y) => x === y).length));

it("uses actual grade-four terms and the exact lesson titles in both textbook sources", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e4.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e4.json", "utf8"),
  ) as {
    sectionKey: string;
    title: string;
    grade: string;
    conceptIds: string[];
    dialogue: { markdown: string }[];
  }[];
  const terms: Record<string, string> = {
    "e4-1-3-2-c1": "부분 곱",
    "e4-1-3-2-c2": "세 자리 수에 $24$를 곱할 때 부분 곱 합치기",
  };
  const ids = g4DepthFamilies.map((f) => f.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBeGreaterThanOrEqual(4);
  expect(Object.keys(g4DepthAnchors).sort()).toEqual(ids.sort());
  for (const family of g4DepthFamilies) {
    const anchors = g4DepthAnchors[family.id];
    expect([1, 2]).toContain(anchors.length);
    expect(new Set(anchors).size).toEqual(anchors.length);
    for (const id of anchors) {
      const c = concepts.find((c) => c.id === id)!;
      expect(c.term).toBe(terms[id]);
      expect(c.section.split("::")[2]).toBe(family.section);
      const lesson = scripts.find((s) => s.sectionKey === c.section)!;
      expect(lesson.grade).toBe("초4");
      expect(lesson.title).toBe(family.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some((line) => line.markdown.includes(c.term)),
      ).toBe(true);
    }
  }
  for (const f of [offsets, carries, boards, games])
    expect(g4DepthAnchors[f.id]).toEqual(["e4-1-3-2-c1", "e4-1-3-2-c2"]);
});

// Recompute every numeric equality, including intermediate results and checks.
// The allowed student arithmetic has no variables or signed input numbers.
function equalities(formula: string) {
  if (!formula.includes("=")) return;
  const parts = formula.replaceAll("^\\circ", "").split("=");
  const evaluated = parts.map((side) => {
    if (!/^\d+(?:(?:\\times|\\div|[+-])\d+)*$/.test(side))
      throw new Error(`확인하지 않은 계산식 ${formula}`);
    const terms = side.match(/[+-]?\d+(?:(?:\\times|\\div)\d+)*/g)!;
    return terms.reduce((sum, t) => {
      const [first, ...ops] = t.split(/(\\times|\\div)/);
      let value = Number(first);
      for (let i = 0; i < ops.length; i += 2)
        value =
          ops[i] === "\\times"
            ? value * Number(ops[i + 1])
            : value / Number(ops[i + 1]);
      return sum + value;
    }, 0);
  });
  if (new Set(evaluated).size !== 1)
    throw new Error(`맞지 않는 계산식 ${formula}`);
}

const rendered = new Set<string>();
for (const family of g4DepthFamilies) {
  describe(family.id, () => {
    it("balances substantive branches and varies prompts, results and evidence", () => {
      expect(family.grade).toBe("초4");
      expect(family.id).toMatch(/^reasoning-g4-[a-z]+(?:-[a-z]+)*$/);
      expect(family.difficulty).toBe("심화상");
      const cs = family.cases;
      expect(cs.length).toBeGreaterThanOrEqual(12);
      for (const key of ["answer", "branch"] as const)
        expect(countMost(cs.map((c) => c[key]))).toBeLessThanOrEqual(
          cs.length / 2,
        );
      for (const key of [
        "parameters",
        "content",
        "answer",
        "steps",
        "methods",
      ] as const)
        expect(new Set(cs.map((c) => JSON.stringify(c[key]))).size, key).toBe(
          cs.length,
        );
    });
    it.each(family.cases)(
      "solves the printed question independently and rejects damage (case %#)",
      (item) => {
        const { content, answer, steps, methods, parameters } = item;
        expect(family.solve(content)).toBe(answer);
        expect(item.figureSpec).toBeUndefined();
        expect(() => family.solve(content, { points: [] })).toThrow();
        expect(Object.keys(parameters).join(" ")).not.toMatch(
          /answer|solution|case|seed|branch|index|step|result|method/i,
        );
        for (const bad of [
          content.slice(0, -1),
          content + "\\n",
          content + "\n",
          content.replace(/\d+/, "-1"),
          content.replace(/\d+/, "000"),
          content.replace(/\d+/, "123456789012345"),
          content.replace(".", "일 수도 있습니다."),
          content + " 다른 조건도 있습니다.",
          content.replace(/\$[^$]+\$/, "□"),
        ])
          expect(() => family.solve(bad), bad).toThrow();
        expect(steps.length).toBeGreaterThanOrEqual(5);
        expect(steps.at(-1)).toContain(answer);
        expect(
          steps.every(
            (s) =>
              !/[?？]|^\s*\d+[.)]|[습입]니다|세요/.test(s) && s.endsWith("다."),
          ),
        ).toBe(true);
        expect(methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          expect(Object.values(mark).every((s) => s.length > 10)).toBe(true);
        }
        const text = [
          content,
          answer,
          ...steps,
          ...methods.flatMap(Object.values),
        ].join("\n");
        expect(text).not.toMatch(
          /NaN|Infinity|undefined|연립|미지수|방정식|음수|공배수|약수|배수|비례식|좌표|거리 공식|기울기|합동|보각|외각|변수/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, formula: string) => {
            if (!rendered.has(formula)) {
              katex.renderToString(formula, {
                throwOnError: true,
                strict: "error",
              });
              equalities(formula);
              rendered.add(formula);
            }
            return "";
          }),
        ).not.toContain("$");
      },
    );
  });
}

function altered(family: ReasoningFamily, content: string, expected: string) {
  expect(family.cases.some((c) => c.content === content)).toBe(false);
  expect(family.solve(content)).toBe(expected);
}

it.each(offsets.cases)(
  "checks all three-digit originals and every permissible multiplier, with both copying errors necessary (case %#)",
  ({ content, answer, parameters, steps }) => {
    const [a, b, amount = 0] = integers(content);
    const tensChange = content.includes(`$${a}$ 큰 수를,`) ? a : -a;
    const onesChange = content.includes(`$${b}$ 큰 수를 잘못`) ? b : -b;
    const sign = content.includes("컸고")
      ? 1
      : content.includes("작았고")
        ? -1
        : 0;
    const strict = content.includes("보다 작았습니다");
    const rule =
      amount === 0
        ? "같음"
        : sign === 1
          ? strict
            ? "큰 쪽 미만"
            : "큼"
          : sign === -1
            ? strict
              ? "작은 쪽 미만"
              : "작음"
            : strict
              ? "차 미만"
              : "차";
    expect(parameters).toEqual({ tensChange, onesChange, rule, amount });
    const values = series(10, 99);
    function work(
      x: number,
      t: number,
      u: number,
      dropDirection = false,
      allowBoundary = false,
    ) {
      return values.filter((y) => {
        const ones = y % 10;
        const obtained = (x + t) * (y - ones) + (x + u) * ones;
        const correct = x * y;
        const gap = Math.abs(correct - obtained);
        return (
          (dropDirection || !sign || Math.sign(obtained - correct) === sign) &&
          (strict
            ? allowBoundary
              ? gap <= amount
              : gap < amount
            : gap === amount)
        );
      });
    }
    const hits = work(100, tensChange, onesChange);
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(answer).toBe(numList(hits));
    const expected = hits.join();
    for (let x = 101; x <= 999; x++)
      if (work(x, tensChange, onesChange).join() !== expected)
        throw new Error(`처음 수 ${x}에서 답이 달라집니다.`);
    for (const [t, u] of [
      [0, onesChange],
      [tensChange, 0],
      [-tensChange, onesChange],
      [tensChange, -onesChange],
    ])
      expect(work(107, t, u)).not.toEqual(hits);
    if (sign)
      expect(work(100, tensChange, onesChange, true).length).toBeGreaterThan(
        hits.length,
      );
    if (strict)
      expect(
        work(100, tensChange, onesChange, false, true).length,
      ).toBeGreaterThan(hits.length);
    for (const y of hits) expect(steps.join(" ")).toContain(`$${y}$일 때`);
  },
);

it.each(carries.cases)(
  "checks every substitution against the finished sum and proves both parts of the counterexample matter (case %#)",
  ({ content, answer, parameters, steps }) => {
    const [first, second] = content
      .split("$")[1]
      .replace("\\square", "?")
      .split("\\times");
    const column = content.includes("백의 자리에서") ? 100 : 1000;
    const always = content.includes("반드시");
    expect(parameters).toEqual({ first, second, column, always });
    const trials = series(0, 9).map((d) => {
      const x = Number(first.replace("?", String(d))),
        y = Number(second.replace("?", String(d)));
      const firstRow = x * (y % 10),
        other = x * y - firstRow;
      const digit = (n: number) =>
        Number(
          String(n)
            .padStart(5, "0")
            .at(column === 100 ? -3 : -4),
        );
      const sum = digit(firstRow) + digit(other);
      const above = (n: number) => Math.floor(n / (10 * column));
      const carry = above(x * y) > above(firstRow) + above(other);
      return { d, firstRow, other, sum, carry };
    });
    const matches = trials.filter((t) => t.sum === 9 && t.carry !== always);
    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(trials.some((t) => t.sum === 9 && t.carry === always)).toBe(true);
    expect(trials.some((t) => t.sum !== 9 && t.carry !== always)).toBe(true);
    expect(answer).toBe(numList(matches.map((t) => t.d)));
    for (const t of trials.filter((t) => t.sum === 9))
      expect(steps.join(" ")).toContain(
        `$${t.firstRow % column}+${t.other % column}=${(t.firstRow % column) + (t.other % column)}$`,
      );
    const reverse = always
      ? content.replace("반드시 $1$을 올린다", "절대로 $1$을 올리지 않는다")
      : content.replace("절대로 $1$을 올리지 않는다", "반드시 $1$을 올린다");
    altered(
      carries,
      reverse,
      numList(
        trials.filter((t) => t.sum === 9 && t.carry === always).map((t) => t.d),
      ),
    );
  },
);

it.each(boards.cases)(
  "checks all line plans, including plans with a factor or restriction removed (case %#)",
  ({ content, parameters, answer, steps }) => {
    const [base, ...factors] = integers(content.split(".")[0]);
    const forbidden =
      Number(content.match(/\$(\d)\$배는 적을 수/)?.[1]) || null;
    const different = content.includes("서로 다른 두 수");
    const subtractions = ["", "한", "두", "세"].findIndex(
      (s) => s === content.match(/꼭 (.) 번/)?.[1],
    );
    expect(parameters).toEqual({
      base,
      factors,
      forbidden,
      different,
      subtractions: subtractions < 0 ? null : subtractions,
    });
    // Build legal pairs directly from all 81 ways of choosing the two rows.
    const digits = series(1, 9);
    const plans = factors.map((m) =>
      digits.flatMap((x) =>
        digits.flatMap((y) =>
          [false, true].flatMap((minus) => {
            if (
              Number(`${x * base}0`) + (minus ? -1 : 1) * y * base !==
              m * base
            )
              return [];
            return [{ x, y, minus }];
          }),
        ),
      ),
    );
    function winners(
      skip = -1,
      ban = forbidden,
      distinct = different,
      quota = subtractions,
    ) {
      const ways: number[][] = [];
      function visit(i: number, minus: number, used: number[]) {
        if (i === plans.length) {
          if (quota < 0 || minus === quota)
            ways.push([...new Set(used)].sort((a, b) => a - b));
          return;
        }
        if (i === skip) {
          // Drop one target, allowing either sign at that unobserved position.
          visit(i + 1, minus, used);
          visit(i + 1, minus + 1, used);
          return;
        }
        for (const { x, y, minus: sub } of plans[i]) {
          if (x === ban || y === ban || (distinct && x === y)) continue;
          visit(i + 1, minus + Number(sub), [...used, x, y]);
        }
      }
      visit(0, 0, []);
      const best = Math.min(...ways.map((w) => w.length));
      return Array.from(
        new Set(ways.filter((w) => w.length === best).map((w) => w.join(""))),
      )
        .sort()
        .map((w) => w.split("").map((d) => Number(d) * base));
    }
    const expected = winners();
    expect(tuples(answer)).toEqual(expected);
    expect(answer).toBe(tupleList(expected));
    for (const i of factors.keys()) expect(winners(i)).not.toEqual(expected);
    if (forbidden) expect(winners(-1, null)).not.toEqual(expected);
    if (different) expect(winners(-1, forbidden, false)).not.toEqual(expected);
    if (subtractions > 0)
      expect(winners(-1, forbidden, different, -1)).not.toEqual(expected);
    for (const m of factors)
      expect(steps.join(" ")).toContain(`$${base}\\times${m}=`);
    const changed = content.replaceAll(`$${base}$`, "$803$");
    altered(
      boards,
      changed,
      tupleList(expected.map((row) => row.map((v) => (v / base) * 803))),
    );
  },
);

it.each(games.cases)(
  "certifies the optimum and a different answer if the bundles could be opened (case %#)",
  ({ content, parameters, answer, steps }) => {
    const [size, packs, singles, scoreA, scoreB, bonus = 0] = integers(content);
    const headStart = content.includes("처음에 나 모둠만") ? -bonus : bonus;
    const goal = content.includes("낮은 점수")
      ? "low"
      : content.includes("높은 점수")
        ? "high"
        : content.includes("가 모둠이 앞서")
          ? "A"
          : content.includes("나 모둠이 앞서")
            ? "B"
            : "gap";
    expect(parameters).toEqual({
      packs,
      singles,
      scoreA,
      scoreB,
      headStart,
      goal,
    });
    const total = packs * size + singles;
    function best(
      loose = false,
      head = headStart,
      testGoal = goal,
      a = scoreA,
      b = scoreB,
    ) {
      const trials = series(0, total).flatMap((k) => {
        if (!loose && k % 10 > singles) return [];
        const A = k * a + Math.max(0, head),
          B = (total - k) * b + Math.max(0, -head);
        if ((testGoal === "A" && A <= B) || (testGoal === "B" && A >= B))
          return [];
        return [
          {
            k,
            low: Math.min(A, B),
            high: Math.max(A, B),
            gap: Math.abs(A - B),
          },
        ];
      });
      return trials
        .filter(
          (t) =>
            !trials.some((other) =>
              testGoal === "low"
                ? other.low > t.low
                : testGoal === "high"
                  ? other.high < t.high
                  : other.gap < t.gap,
            ),
        )
        .map((t) => [t.k, total - t.k]);
    }
    const hits = best();
    expect(answer).toBe(tupleList(hits));
    expect(best(true)).not.toEqual(hits);
    if (bonus) expect(best(false, 0)).not.toEqual(hits);
    if (goal !== "gap") expect(best(false, headStart, "gap")).not.toEqual(hits);
    expect(best(false, headStart, goal, 999)).not.toEqual(hits);
    expect(best(false, headStart, goal, scoreA, 999)).not.toEqual(hits);
    for (const [a, b] of hits) {
      expect(a + b).toBe(total);
      expect(steps.join(" ")).toContain(`$(${a}, ${b})$에서`);
    }
    altered(
      games,
      content.replace(`$${scoreA}$점,`, "$999$점,"),
      tupleList(best(false, headStart, goal, 999)),
    );
  },
);

it("handles a new zero ones digit, and refuses impossible records or changed rules", () => {
  const original = offsets.cases[0].content;
  altered(
    offsets,
    original.replace(
      "바른 곱과 같았습니다",
      "바른 곱보다 컸고 차는 $30$이었습니다",
    ),
    numList([10, 23, 36, 49]),
  );
  expect(() =>
    offsets.solve(
      original.replace(
        "바른 곱과 같았습니다",
        "바른 곱과의 차는 $1$이었습니다",
      ),
    ),
  ).toThrow();
  expect(() =>
    offsets.solve(original.replace("큰 수를", "작은 수를")),
  ).toThrow();
  expect(() =>
    carries.solve(
      carries.cases[0].content.replace("천의 자리로", "만의 자리로"),
    ),
  ).toThrow();
  expect(() =>
    carries.solve(carries.cases[0].content.replace("\\square", "9")),
  ).toThrow();
  expect(() =>
    boards.solve(boards.cases[0].content.replace("$51$", "$64$")),
  ).toThrow();
  expect(() =>
    boards.solve(
      boards.cases[0].content.replace(
        "줄은 다시 쓸 수 있습니다",
        "줄은 다시 쓸 수 없습니다",
      ),
    ),
  ).toThrow();
  expect(() =>
    games.solve(
      games.cases[0].content.replace("풀 수 없습니다", "풀 수 있습니다"),
    ),
  ).toThrow();
});
