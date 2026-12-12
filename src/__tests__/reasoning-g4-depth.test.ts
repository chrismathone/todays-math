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
const splits = get("split-angles");
const protractor = get("protractor-records");
const labels = get("shape-labels");
const paper = get("restore-rectangle");
const books = get("repacking-bounds");
const graphs = get("missing-bar");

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
    "e4-1-3-6-c1": "나머지",
    "e4-1-3-6-c2": "나머지의 범위",
    "e4-1-5-2-c1": "눈금 한 칸",
    "e4-1-5-2-c2": "칸 수로 수량 되짚기",
    "e4-2-4-7-c2": "직사각형의 성질",
    "e4-2-4-7-c3": "정사각형의 성질",
    "e4-2-4-7-c4": "여러 가지 사각형의 관계",
    "e4-1-2-6-c1": "사각형의 네 각의 크기의 합",
    "e4-1-2-6-c2": "사각형 각의 합이 되는 까닭",
    "e4-1-3-2-c1": "부분 곱",
    "e4-1-3-2-c2": "세 자리 수에 $24$를 곱할 때 부분 곱 합치기",
  };
  const ids = g4DepthFamilies.map((f) => f.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBeGreaterThanOrEqual(10);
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
      // Replacing every number cannot turn two generated tasks into one.
      const forms = cs.map((c) =>
        c.content
          .replace(/\d+/g, "#")
          .replace(/\$[을를] /g, "$ ")
          .replace(/(?:큰|작은) 수를/g, "바꾼 수를")
          .replace(/직사각형|마름모/g, "도형"),
      );
      expect(new Set(forms).size, family.id).toBe(cs.length);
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
        expect(text).not.toMatch(/\.[^\s”]|[ \t]{2,}|\s+$/m);
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, formula: string) => {
            if (!rendered.has(formula)) {
              katex.renderToString(formula, {
                throwOnError: true,
                strict: "error",
              });
              expect(formula.replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(
                /[A-Z]/,
              );
              if (formula.includes("\\angle"))
                expect(formula).toMatch(/^\\angle\\mathrm\{[A-Z]{3}\}$/);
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
    const [a, b, ...observed] = integers(content);
    const amount = observed.at(-1) ?? 0;
    const above = observed.length === 2 ? observed[0] : 0;
    const tensChange = content.includes(`$${a}$ 큰 수를,`) ? a : -a;
    const onesChange = content.includes(`$${b}$ 큰 수를 잘못`) ? b : -b;
    const sign = content.includes("컸고")
      ? 1
      : content.includes("작았고")
        ? -1
        : 0;
    const strict = content.includes("보다 작았습니다");
    const relative = content.includes("배였습니다");
    const sameOrGap = content.includes("곱과 같거나");
    const rule = relative
      ? content.includes("늘어난 양이")
        ? "늘어난 양"
        : content.includes("줄어든 양이")
          ? "줄어든 양"
          : "큰 변화"
      : sameOrGap
        ? "같거나 차"
        : amount === 0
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
    expect(parameters).toEqual({
      tensChange,
      onesChange,
      rule,
      amount,
      ...(above ? { above } : {}),
    });
    const values = series(10, 99);
    function work(
      x: number,
      t: number,
      u: number,
      dropDirection = false,
      allowBoundary = false,
      allowLower = false,
    ) {
      return values.filter((y) => {
        const ones = y % 10;
        if (relative) {
          const gain = Math.max(0, t) * (y - ones) + Math.max(0, u) * ones;
          const loss = Math.max(0, -t) * (y - ones) + Math.max(0, -u) * ones;
          const largerGain = gain > loss && gain / loss === amount;
          const largerLoss = loss > gain && loss / gain === amount;
          if (dropDirection || rule === "큰 변화")
            return largerGain || largerLoss;
          return rule === "늘어난 양" ? largerGain : largerLoss;
        }
        const obtained = (x + t) * (y - ones) + (x + u) * ones;
        const correct = x * y;
        const gap = Math.abs(correct - obtained);
        if (sameOrGap) return gap === 0 || gap === amount;
        if (above && (allowLower ? gap < above : gap <= above)) return false;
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
    if (sign || (relative && rule !== "큰 변화"))
      expect(work(100, tensChange, onesChange, true).length).toBeGreaterThan(
        hits.length,
      );
    if (strict)
      expect(
        work(100, tensChange, onesChange, false, true).length,
      ).toBeGreaterThan(hits.length);
    if (above)
      expect(
        work(100, tensChange, onesChange, false, false, true).length,
      ).toBeGreaterThan(hits.length);
    const difference = hits.map(
      (y) => tensChange * (y - (y % 10)) + onesChange * (y % 10),
    );
    if (
      rule === "큰 변화" ||
      rule === "차" ||
      rule === "차 미만" ||
      sameOrGap
    ) {
      expect(Math.min(...difference)).toBeLessThan(0);
      expect(Math.max(...difference)).toBeGreaterThan(0);
    }
    if (sameOrGap) expect(difference).toContain(0);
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
      onlyDifference: content.includes("높다는 것만 압니다"),
    });
    const total = packs * size + singles;
    function best(
      loose = false,
      head = headStart,
      testGoal = goal,
      a = scoreA,
      b = scoreB,
      common = 0,
    ) {
      const trials = series(0, total).flatMap((k) => {
        if (!loose && k % 10 > singles) return [];
        const A = k * a + Math.max(0, head) + common,
          B = (total - k) * b + Math.max(0, -head) + common;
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
    if (parameters.onlyDifference)
      expect(best(false, headStart, goal, scoreA, scoreB, 237)).toEqual(hits);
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
  const multiplied = offsets.cases[1].content;
  altered(
    offsets,
    multiplied.replace("$2$배였습니다", "$3$배였습니다"),
    numList([12, 24, 36, 48]),
  );
  expect(() =>
    offsets.solve(multiplied.replace("$2$배였습니다", "$1$배였습니다")),
  ).toThrow();
  const bounded = offsets.cases[9].content;
  expect(() =>
    offsets.solve(bounded.replace("$4$보다 크고", "$13$보다 크고")),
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

const anglePairs = (pairs: number[][]) =>
  pairs
    .sort((a, b) => a[0] - b[0])
    .map(([p, q]) => `$(${p}^\\circ, ${q}^\\circ)$`)
    .join(", ");

it.each(splits.cases)(
  "assembles the triangles and looks for a different pair after removing each angle, relation, order or classification (case %#)",
  ({ content, answer, parameters }) => {
    const [, b, d, c, value] = integers(content);
    const ordered = content.includes("차례로");
    const relation = content.includes("차는")
      ? "gap"
      : content.includes("배입니다")
        ? "times"
        : "one";
    const selection = content.includes("모두 예각")
      ? "acute"
      : content.includes("하나는 둔각")
        ? "obtuse"
        : "any";
    expect(parameters).toEqual({
      b,
      c,
      d,
      ordered,
      relation,
      value,
      selection,
    });
    function assemble(skip = "") {
      const pairs = new Set<string>();
      for (let x = 1; x <= 178; x++)
        for (let y = 1; y < 180 - x; y++) {
          const relationMatches =
            relation === "gap"
              ? Math.abs(x - y) === value
              : relation === "times"
                ? x === value * y || y === value * x
                : x === value || y === value;
          if (!relationMatches && skip !== "relation") continue;
          const B = skip === "b" ? 360 - x - y - c - d : b;
          const D = skip === "d" ? 360 - x - y - c - b : d;
          if (Math.min(B, D) <= 0 || Math.max(B, D) >= 180) continue;
          for (let i = 0; i < (ordered && skip !== "order" ? 1 : 2); i++) {
            const p = 180 - x - (i ? D : B),
              q = 180 - y - (i ? B : D);
            if (p <= 0 || q <= 0 || p + q >= 180) continue;
            if (skip !== "c" && p + q !== c) continue;
            if (
              skip !== "selection" &&
              ((selection === "acute" && (p >= 90 || q >= 90)) ||
                (selection === "obtuse" && p <= 90 && q <= 90))
            )
              continue;
            pairs.add(`${p},${q}`);
          }
        }
      return pairs;
    }
    const actual = assemble();
    const rows = Array.from(actual, integers);
    expect(answer).toBe(anglePairs(rows));
    for (const key of [
      "b",
      "d",
      "c",
      "relation",
      ...(ordered ? ["order"] : []),
      ...(selection === "any" ? [] : ["selection"]),
    ])
      expect(
        [...assemble(key)].some((pair) => !actual.has(pair)),
        key,
      ).toBe(true);
    if (ordered) {
      altered(
        splits,
        content.replace(
          `$${b}^\\circ$와 $${d}^\\circ$`,
          `$${d}^\\circ$와 $${b}^\\circ$`,
        ),
        anglePairs(rows.map(([p, q]) => [q, p])),
      );
    }
  },
);

const places = ["DAP", "PAB", "ABC", "BCD", "CDA"];
const correctedAnswer = (indices: number[], values: number[]) =>
  indices
    .map((i) => `$\\angle\\mathrm{${places[i]}}$ $${values[i]}^\\circ$`)
    .join(", ");
it.each(protractor.cases)(
  "requires all five measured numbers, the misread count, the sum and the original unsplit corner (case %#)",
  ({ content, answer, parameters }) => {
    const marks = integers(content).slice(1, 6);
    const countLine = content.split("읽은 곳은 ")[1].split("입니다")[0];
    const counts = [
      "없거나",
      "한 곳",
      "두 곳",
      "세 곳",
      "네 곳",
      "다섯 곳",
    ].flatMap((term, i) => (countLine.includes(term) ? [i] : []));
    expect(parameters).toEqual({ marks, counts });
    const trials: {
      indices: number[];
      values: number[];
      total: number;
      tests: boolean[];
    }[] = [];
    function correct(i: number, values: number[], indices: number[]) {
      if (i === 5) {
        const total = values.reduce((a, b) => a + b, 0);
        trials.push({
          indices,
          values,
          total,
          tests: [
            counts.includes(indices.length),
            total === 360,
            values[0] + values[1] < 180,
          ],
        });
        return;
      }
      correct(i + 1, [...values, marks[i]], indices);
      correct(i + 1, [...values, 180 - marks[i]], [...indices, i]);
    }
    correct(0, [], []);
    const fits = trials.filter((row) => row.tests.every(Boolean));
    expect(fits).toHaveLength(1);
    const result = fits[0];
    expect(answer).toBe(correctedAnswer(result.indices, result.values));
    for (let j = 0; j < 3; j++)
      expect(
        trials.some((row) => row.tests.every((ok, i) => ok === (i !== j))),
      ).toBe(true);
    for (const j of marks.keys()) {
      // Let just that missing measurement complete a valid quadrilateral.
      expect(
        trials.some(({ indices, values, total, tests }) => {
          const replacement = values[j] + 360 - total;
          if (
            !tests[0] ||
            replacement <= 0 ||
            replacement >= 180 ||
            replacement === 90 ||
            replacement === values[j]
          )
            return false;
          const copy = values.slice();
          copy[j] = replacement;
          return (
            copy[0] + copy[1] < 180 && correctedAnswer(indices, copy) !== answer
          );
        }),
        `제외한 기록 ${j}`,
      ).toBe(true);
    }
    const swapped = [0, 1, 3, 4, 2];
    const list = (order: number[]) =>
      order.map((i) => `$${marks[i]}^\\circ$`).join(", ");
    const rotated = content.replace(list([0, 1, 2, 3, 4]), list(swapped));
    const moved = swapped.flatMap((i, j) =>
      result.indices.includes(i) ? [j] : [],
    );
    altered(
      protractor,
      rotated,
      correctedAnswer(
        moved,
        swapped.map((i) => result.values[i]),
      ),
    );
  },
);

it("rejects non-roman or substituted angles, missing order and self-contradictory readings", () => {
  const diagonal = splits.cases[0].content;
  for (const bad of [
    diagonal.replace("\\mathrm{ABC}", "ABC"),
    diagonal.replace("\\mathrm{ACD}", "\\mathrm{ADC}"),
    diagonal.replace("차례로 ", ""),
    diagonal.replace("39^", "179^"),
  ])
    expect(() => splits.solve(bad)).toThrow();
  const record = protractor.cases[0].content;
  for (const bad of [
    record.replace("DAP", "DPA"),
    record.replace("$40^", "$90^"),
    record.replace("한 곳", "한 곳 또는 한 곳"),
    record.replace("$80^", "$85^"),
  ])
    expect(() => protractor.solve(bad)).toThrow();
});

it.each(labels.cases)(
  "classifies all four disjoint shape counts and witnesses every discarded label constraint (case %#)",
  ({ content, answer, parameters }) => {
    const [shapes, tags, amount, value] = integers(content);
    const clue = content.includes("직사각형 이름표는")
      ? "rectangles"
      : content.includes("마름모 이름표가 붙지")
        ? "without-rhombus"
        : content.includes("직사각형 이름표가")
          ? "more-rectangles"
          : content.includes("마름모 이름표 수는")
            ? "times-squares"
            : "difference";
    const relation = content.includes("두 수의 차는")
      ? "gap"
      : content.includes("중 하나는")
        ? "either"
        : "multiple";
    expect(parameters).toEqual({ shapes, tags, amount, value, clue, relation });
    const answers: number[][] = [],
      beforeTagCount = new Set<number>(),
      missing = new Set<number>();
    // Bound only the counterexamples. Every full solution must already have
    // at most 'shapes' objects; missing the total permits larger populations.
    for (let s = 0; s <= 40; s++)
      for (let r = 0; r <= 40 - s; r++)
        for (let d = 0; d <= 40 - s - r; d++) {
          const labels = 3 * s + r + d;
          for (let u = 0; u <= 40 - s - r - d; u++) {
            const matchesClue =
              clue === "rectangles"
                ? s + r === amount
                : clue === "without-rhombus"
                  ? r + u === amount
                  : clue === "more-rectangles"
                    ? r - d === amount
                    : clue === "times-squares"
                      ? d === (amount - 1) * s
                      : Math.abs(r - d) === amount;
            const one = r + d;
            const compare =
              relation === "gap"
                ? Math.abs(u - one) === value
                : relation === "either"
                  ? u === value || one === value
                  : u !== one && Math.max(u, one) === Math.min(u, one) * value;
            const flags = [
              s + r + d + u === shapes,
              labels === tags,
              matchesClue,
              compare,
            ];
            if (flags[0] && flags[1] && compare) beforeTagCount.add(s);
            if (flags.every(Boolean)) answers.push([s, r, d, u]);
            else if (flags.filter(Boolean).length === 3)
              missing.add(flags.indexOf(false));
          }
        }
    expect(answers.length).toBeGreaterThan(0);
    expect(beforeTagCount.size).toBe(2);
    expect(missing).toEqual(new Set([0, 1, 2, 3]));
    expect(answer).toBe(tupleList(answers));
    if (clue !== "difference") {
      const clause = content.split(". ")[2];
      const changed = content.replace(
        clause,
        clause.replace(/직사각형|마름모/g, (name) =>
          name === "마름모" ? "직사각형" : "마름모",
        ),
      );
      altered(
        labels,
        changed,
        tupleList(answers.map(([s, r, d, u]) => [s, d, r, u])),
      );
    }
  },
);

it.each(paper.cases)(
  "enumerates all square reattachments, auditing the forward cuts, length labels and each missing condition (case %#)",
  ({ content, answer, parameters, steps }) => {
    const printed = integers(content);
    const [cuts] = printed,
      [width, height] = printed.slice(-2);
    const times = printed.length === 4 ? printed[1] : undefined;
    const guide = content.includes("처음에는 가로")
      ? "가로"
      : content.includes("처음에는 세로")
        ? "세로"
        : content.includes("남은 직사각형의 긴 변")
          ? "긴 변"
          : "짧은 변";
    const fromLast = guide.endsWith("변");
    const rule = content.includes("왼쪽에서 자른 것은")
      ? "left"
      : content.includes("바로 앞에서")
        ? "equal"
        : content.includes("횟수가 같습니다")
          ? "balanced"
          : content.includes("과 다른 쪽에서")
            ? "other"
            : content.includes("고르는 방법")
              ? "one-pair"
              : "two-sizes";
    expect(parameters).toEqual({
      width,
      height,
      cuts,
      ...(times ? { times } : {}),
      guide,
      rule,
    });
    for (const name of ["QC", "PC", "AB", "BC"])
      expect(content).toContain(`$\\overline{\\mathrm{${name}}}$`);
    expect(content).not.toMatch(/\$\\mathrm\{[A-Z]{2}\}\$/);
    function reconstruct(w: number, h: number, n = cuts, skip = "") {
      const rows: number[][] = [];
      for (let mask = 0; mask < 2 ** n; mask++) {
        const left = series(0, n - 1).map((i) => Boolean(mask & (1 << i)));
        if (skip !== "guide" && !fromLast && left[0] !== (guide === "가로"))
          continue;
        const sides: number[] = [];
        let a = w,
          b = h;
        for (const toLeft of [...left].reverse()) {
          sides.unshift(toLeft ? b : a);
          if (toLeft) a += b;
          else b += a;
        }
        if (
          skip !== "guide" &&
          fromLast &&
          sides[n - 1] !== (guide === "긴 변" ? Math.max(w, h) : Math.min(w, h))
        )
          continue;
        const same = sides.filter((v, i) => v === sides[i - 1]).length;
        const pairs = sides.flatMap((v, i) =>
          sides.slice(i + 1).filter((t) => t === v),
        );
        const keep =
          rule === "left"
            ? left.filter(Boolean).length === times
            : rule === "equal"
              ? same === times
              : rule === "one-pair"
                ? pairs.length === 1
                : rule === "two-sizes"
                  ? new Set(sides).size === 2
                  : rule === "other"
                    ? left.filter((l) => l !== left[fromLast ? n - 1 : 0])
                        .length === 1
                    : left.filter(Boolean).length * 2 === n;
        if (skip !== "rule" && !keep) continue;
        rows.push([a, b]);
        for (let i = 0; i < n; i++) {
          expect(a > b).toBe(left[i]);
          expect(a).not.toBe(b);
          expect(Math.min(a, b)).toBe(sides[i]);
          if (left[i]) a -= sides[i];
          else b -= sides[i];
        }
        expect([a, b]).toEqual([w, h]);
      }
      return rows.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    }
    const valid = reconstruct(width, height);
    expect(valid).toHaveLength(cuts - 1);
    expect(answer).toBe(tupleList(valid));
    for (const other of [
      reconstruct(width, height, cuts, "guide"),
      reconstruct(width, height, cuts, "rule"),
      reconstruct(width, height, cuts + 2),
      reconstruct(width + 1, height),
      reconstruct(width, height + 1),
    ])
      expect(
        other.some(
          (row) => !valid.some((v) => row.toString() === v.toString()),
        ),
      ).toBe(true);
    for (const row of valid)
      expect(steps.join(" ")).toContain(`${tupleList([row])}에서 잘라`);
    const longer = content.replace(`$${width}\\,`, "$17\\,");
    altered(paper, longer, tupleList(reconstruct(17, height)));
  },
);

it("rejects alterations to class membership, sides and cutting order", () => {
  const tag = labels.cases[0].content;
  expect(() =>
    labels.solve(tag.replace("종류마다 한 장씩", "한 종류만")),
  ).toThrow();
  expect(() => labels.solve(tag.replace("$14$장", "$60$장"))).toThrow();
  const ending = paper.cases[2].content;
  expect(() => paper.solve(ending.replace("$6\\,", "$11\\,"))).toThrow();
  const sheet = paper.cases[0].content;
  for (const bad of [
    sheet.replace("짧은 변", "긴 변"),
    sheet.replace("시계 방향", "시계 반대 방향"),
    sheet.replace("QC", "CP"),
    sheet.replace("\\overline{\\mathrm{PC}}", "\\mathrm{PC}"),
    sheet.replace("모두 $2$번", "모두 $4$번"),
  ])
    expect(() => paper.solve(bad)).toThrow();
});

it.each(books.cases)(
  "finds every possible total by whole repackings and tests every independent report (case %#)",
  ({ content, answer, steps, parameters }) => {
    const [size, left, add, remove] = integers(content);
    const [, dropText, gainText] = content.split("꽉 채운 상자 수가 ");
    const kind = (part: string) =>
      part.split(".")[0].includes("같았습니다")
        ? "same"
        : part.split(".")[0].includes("꼭 한")
          ? "one"
          : part.split(".")[0].includes("꼭 두")
            ? "two"
            : part.split(".")[0].includes("적어도")
              ? "overOne"
              : "grows";
    const drop = kind(dropText),
      gain = kind(gainText);
    expect(parameters).toEqual({ size, left, add, remove, drop, gain });
    const matches = (rule: string, n: number) =>
      rule === "grows"
        ? n > 0
        : rule === "overOne"
          ? n > 1
          : n === ["same", "one", "two"].indexOf(rule);
    function partition(d: number, r: number, plus: number, minus: number) {
      const list: number[] = [];
      const missing = new Set<number>();
      // After a block of d times either new size the difference in quotients
      // grows by at least one. Three complete blocks exclude every exact clue.
      const end = 3 * d * (d + plus);
      for (let total = 1; total <= end; total++) {
        const q = (total - (total % d)) / d;
        const big = (total - (total % (d + plus))) / (d + plus);
        const small = (total - (total % (d - minus))) / (d - minus);
        const checks = [
          total % d === r,
          matches(drop, q - big),
          matches(gain, small - q),
        ];
        if (checks.every(Boolean)) list.push(total);
        else if (checks.filter(Boolean).length === 2)
          missing.add(checks.indexOf(false));
      }
      return { list, missing };
    }
    const { list, missing } = partition(size, left, add, remove);
    const written = (totals: number[]) =>
      totals.map((n) => `$${n}$권`).join(", ");
    expect(list.length).toBeGreaterThanOrEqual(2);
    expect(written(list)).toBe(answer);
    expect(missing).toEqual(new Set([0, 1, 2]));
    expect(
      series(1, size - 11).some(
        (v) =>
          size - v >= 11 &&
          partition(size, left, add, v).list.some((t) => !list.includes(t)),
      ),
    ).toBe(true);
    expect(
      series(1, 99 - size).some((v) =>
        partition(size, left, v, remove).list.some((t) => !list.includes(t)),
      ),
    ).toBe(true);
    expect(
      series(Math.max(left + 1, remove + 11), 50).some((d) =>
        partition(d, left, add, remove).list.some((t) => !list.includes(t)),
      ),
    ).toBe(true);
    for (const total of list) {
      for (const d of [size, size + add, size - remove]) {
        expect(steps.join(" ")).toContain(
          `$${d}\\times${Math.floor(total / d)}+${total % d}=${total}$`,
        );
      }
    }
    const other = series(1, size - 1).find(
      (r) => r !== left && partition(size, r, add, remove).list.length,
    )!;
    altered(
      books,
      content.replace(`$${left}$권이 남았습니다`, `$${other}$권이 남았습니다`),
      written(partition(size, other, add, remove).list),
    );
  },
);

it.each(graphs.cases)(
  "checks the two scale choices against actual book conservation and supplies a counterexample for each missing bar (case %#)",
  ({ content, answer, parameters }) => {
    const [books, , a, b, c, d, e] = integers(content);
    const fullFirst = content.includes("옮기기 전의 가, 나, 다 반");
    const clue = content.includes("꺼내지는")
      ? "notFromC"
      : content.includes("넣지는")
        ? "notToC"
        : content.includes("가 반의 책 수는")
          ? "changesA"
          : content.includes("나 반의 책 수는")
            ? "changesB"
            : content.includes("다 반의 책 수는")
              ? "changesC"
              : null;
    expect(parameters).toEqual({
      full: [a, b, c],
      partial: [d, e],
      books,
      fullFirst,
      clue,
    });
    const original = tuples(answer);
    type Candidate = { row: number[]; clueOk: boolean; grid: boolean };
    function possible(
      [a, b, c, d, e, m]: number[],
      witness = false,
    ): Candidate[] {
      if (a * e === b * d) return [];
      const out: Candidate[] = [];
      for (let u = 1; u <= (d + e) * m; u++) {
        // Test all positive scales on the second graph whose first bar is
        // within one transfer of the first visible bar on the complete graph.
        const start = Math.max(1, Math.ceil((a * u - m) / d));
        for (let v = start; v * d <= a * u + m; v++) {
          const h = (a + b + c) * u - (d + e) * v;
          if (h < 0) continue;
          const before = [a * u, b * u, c * u],
            after = [d * v, e * v, h];
          const net = after.map(
            (x, i) => (x - before[i]) * (fullFirst ? 1 : -1),
          );
          if (!net.includes(0) || !net.includes(m) || !net.includes(-m))
            continue;
          const clueOk =
            clue === "notFromC"
              ? net[2] >= 0
              : clue === "notToC"
                ? net[2] <= 0
                : clue
                  ? net[["changesA", "changesB", "changesC"].indexOf(clue)] !==
                    0
                  : true;
          const row = fullFirst ? [u, v, h / v] : [v, u, h / v];
          if (
            !witness ||
            (clueOk &&
              h % v === 0 &&
              !original.some((r) => r.join() === row.join()))
          )
            out.push({ row, clueOk, grid: h % v === 0 });
        }
      }
      return out;
    }
    const printed = [a, b, c, d, e, books];
    const trials = possible(printed);
    const legal = trials
      .filter((z) => z.grid && z.clueOk)
      .map((z) => z.row)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    expect(tupleList(legal)).toBe(answer);
    expect(legal).toHaveLength(clue ? 1 : 2);
    expect(trials.some((t) => t.clueOk && !t.grid)).toBe(true);
    if (clue) expect(trials.some((t) => !t.clueOk && t.grid)).toBe(true);
    for (const i of printed.keys())
      expect(
        series(1, 18).some(
          (value) =>
            possible(
              printed.map((v, j) => (i === j ? value : v)),
              true,
            ).length > 0,
        ),
        `빈 조건 ${i}`,
      ).toBe(true);
    altered(
      graphs,
      content.replace(`책 $${books}$권`, `책 $${2 * books}$권`),
      tupleList(legal.map(([u, v, h]) => [2 * u, 2 * v, h])),
    );
  },
);

it("rejects impossible initial remainders, unbounded reports and corrupted axes", () => {
  const original = books.cases[0].content;
  expect(() => books.solve(original.replace("$17$", "$41$"))).toThrow();
  expect(() =>
    books.solve(
      original
        .replace("처음과 같았습니다", "처음보다 적어도 두 상자 줄었습니다")
        .replace("꼭 한 상자", "적어도 두 상자"),
    ),
  ).toThrow();
  const graph = graphs.cases[0].content;
  expect(() =>
    graphs.solve(graph.replace("옮긴 뒤의 가, 나 반", "옮기기 전의 가, 나 반")),
  ).toThrow();
  expect(() =>
    graphs.solve(graph.replace("끝은 눈금에 맞습니다", "끝은 눈금 사이입니다")),
  ).toThrow();
  expect(() =>
    graphs.solve(graph.replace("$3$칸, $7$칸", "$6$칸, $8$칸")),
  ).toThrow();
});
