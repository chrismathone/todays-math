import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { lowerFamilies as allLowerFamilies } from "@/lib/examStudy/families/reasoning/lower";

// These parsers and independent checks cover the division and product tasks.
const lowerFamilies = allLowerFamilies.slice(0, 4);

const [bags, crossed, partial, endings] = lowerFamilies;
const numbers = (text: string) =>
  [...text.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const equation = (x: number, y: number) => `$${x}\\times${y}=${x * y}$`;

// A correct final answer must not mask a bad example or a mistyped carry.
function checkEquation(math: string) {
  if (!math.includes("=")) return;
  const [expression, result] = math.split("=");
  const product = /^(\d+)\\times(\d+)(?:\+(\d+))?$/.exec(expression);
  if (product) {
    expect(+product[1]! * +product[2]! + Number(product[3] ?? 0), math).toBe(
      +result,
    );
    return;
  }
  expect(expression).toMatch(/^\d+([+-])\d+(?:\1\d+)?$/);
  const terms = expression.match(/[+-]?\d+/g)!.map(Number);
  expect(
    terms.reduce((sum, term) => sum + term, 0),
    math,
  ).toBe(+result);
}

it("assigns the actual grade/section and both written levels", () => {
  const division = "2-2-3 나머지가 있는 (몇십몇)÷(몇)";
  const product = "1-3-2 (세 자리 수)×(두 자리 수)의 계산";
  expect(lowerFamilies.map((f) => [f.grade, f.section, f.difficulty])).toEqual([
    ["초3", division, "심화중"],
    ["초3", division, "심화상"],
    ["초4", product, "심화중"],
    ["초4", product, "심화상"],
  ]);
  expect(new Set(lowerFamilies.map((f) => f.id)).size).toBe(4);
});

for (const family of lowerFamilies) {
  describe(family.id, () => {
    it("varies the givens, reasoning branch and answers", () => {
      const { cases } = family;
      expect(family.id).toMatch(/^reasoning-g[34]-[a-z]+(?:-[a-z]+)*$/);
      expect(cases.length).toBeGreaterThanOrEqual(12);
      expect(new Set(cases.map((c) => c.branch)).size).toBeGreaterThanOrEqual(
        2,
      );
      expect(new Set(cases.map((c) => JSON.stringify(c.parameters))).size).toBe(
        cases.length,
      );
      for (const field of ["answer", "content", "steps", "methods"] as const) {
        expect(new Set(cases.map((c) => JSON.stringify(c[field]))).size).toBe(
          cases.length,
        );
      }
    });

    it.each(family.cases)(
      "solves the exact printed task and rejects damaged text (case %#)",
      (item) => {
        const { content, answer } = item;
        expect(item.figureSpec).toBeUndefined();
        expect(family.solve(content)).toBe(answer);
        expect(() => family.solve(content.replace(/\$\d+\$/, "□"))).toThrow();
        expect(() => family.solve(content.slice(0, -1))).toThrow();
        expect(() => family.solve(content + " 단, 1은 제외합니다.")).toThrow();
        expect(() => family.solve(content + "\n")).toThrow();
        expect(item.methods.length).toBeGreaterThanOrEqual(2);
        for (const mark of item.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const value of Object.values(mark))
            expect(value.length).toBeGreaterThan(10);
        }
        const text = [
          content,
          answer,
          ...item.steps,
          ...item.methods.flatMap(Object.values),
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|NaN|최소공배수|공약수|약수|배수|방정식|나머지 정리|증명|차을|차과|차이 정해진/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, math: string) => {
            checkEquation(math);
            katex.renderToString(math, { throwOnError: true, strict: "error" });
            return "";
          }),
        ).not.toContain("$");
      },
    );
  });
}

// Separate oracles below also require counterexamples with individual givens
// removed. A different arrangement with the same requested answer is not enough.
function pack(count: number, size: number) {
  let bags = 0;
  while (count >= size) {
    count -= size;
    bags++;
  }
  return { bags, left: count };
}

it.each(bags.cases)(
  "needs the difference, the extra bag test and the size bound (case %#)",
  (item) => {
    const [red, blue, difference] = numbers(item.content);
    const canFill = item.content.includes("더 채울 수 있습니다");
    expect(item.parameters).toEqual({ red, blue, difference, canFill });
    const trials = Array.from({ length: blue }, (_, i) => {
      const size = i + 1;
      const a = pack(red, size),
        b = pack(blue, size);
      return {
        size,
        total: a.bags + b.bags,
        gap: a.left - b.left === difference,
        extra: a.left + b.left - size,
      };
    });
    const allowed = trials.filter((p) => p.size <= 9);
    const fill = (p: (typeof trials)[number]) => p.extra >= 0 === canFill;
    const valid = allowed.filter((p) => p.gap && fill(p));
    expect(valid).toHaveLength(1);
    const { size, total, extra } = valid[0]!;
    expect(item.answer).toBe(`$${total}$봉지`);
    expect(item.branch).toBe(
      extra < 0 ? "short" : extra === 0 ? "exact" : "surplus",
    );
    expect(item.steps.join(" ")).toContain(`$${size}$개씩`);
    expect(allowed.some((p) => p.gap && p.total !== total)).toBe(true);
    expect(allowed.some((p) => fill(p) && p.total !== total)).toBe(true);
    expect(
      trials.some((p) => p.size > 9 && p.gap && fill(p) && p.total !== total),
    ).toBe(true);
    expect(
      allowed.some(
        (p) =>
          p.size > difference &&
          (red - blue - difference) % p.size === 0 &&
          !p.gap,
      ),
    ).toBe(true);
  },
);

function divisions(d: number) {
  const rows = [];
  for (let q = 0; q * d <= 99; q++) {
    for (let r = 0; r < d && d * q + r <= 99; r++) {
      rows.push({ q, r, value: d * q + r });
    }
  }
  return rows;
}

it.each(crossed.cases)(
  "needs both cross-links, the sum or difference and any printed digit bound (case %#)",
  (item) => {
    const [value, yellow, blue] = numbers(item.content);
    const sum = item.content.includes("합은");
    expect(item.parameters).toEqual({
      yellow,
      blue,
      relation: sum ? "합" : "차",
      value,
    });
    const trials = divisions(yellow).flatMap((y) =>
      divisions(blue).map((b) => ({
        y: y.value,
        b: b.value,
        checks: [
          y.q === b.r,
          y.r === b.q,
          (sum ? y.value + b.value : Math.abs(y.value - b.value)) === value,
          ...(sum ? [] : [y.value >= 10 && b.value >= 10]),
        ],
      })),
    );
    const valid = trials.filter((p) => p.checks.every(Boolean));
    expect(valid.length).toBeGreaterThanOrEqual(2);
    const answers = valid.map((p) => p.y);
    expect(numbers(item.answer)).toEqual(answers);
    if (!sum) {
      expect(valid.some((p) => p.y > p.b)).toBe(true);
      expect(valid.some((p) => p.y < p.b)).toBe(true);
    }
    for (const { y, b } of valid) {
      expect([y, b].every((n) => n > 10 && n % 10 !== 0)).toBe(true);
      expect(item.steps.at(-1)).toContain(`$(${y}, ${b})$`);
    }
    for (let i = 0; i < trials[0]!.checks.length; i++) {
      expect(
        trials.some(
          (p) =>
            !answers.includes(p.y) && p.checks.every((ok, j) => ok || i === j),
        ),
      ).toBe(true);
    }
  },
);

it.each(partial.cases)(
  "relies on the two rows, card set, tens, carry and three-digit bound (case %#)",
  (item) => {
    const data = numbers(item.content);
    const [value, tens] = data.slice(4);
    const cards = data.slice(0, 4);
    const sum = item.content.includes("합은");
    expect(item.parameters).toEqual({
      cards,
      relation: sum ? "합" : "차",
      value,
      tens,
    });
    const answer = numbers(item.answer)[0]!;
    const valid = [];
    const missing = new Set<number>();
    const beforeTens = new Set<number>();
    for (let y = 12; y <= 98; y++) {
      const [t, u] = String(y).split("").map(Number);
      if (!u || t === u) continue;
      const listed = cards.includes(t) && cards.includes(u);
      for (let x = 10; x <= 999; x++) {
        const product = x * y;
        const firstRow = u * x,
          secondRow = (product - firstRow) / 10;
        const rowsMatch =
          (sum ? firstRow + secondRow : Math.abs(firstRow - secondRow)) ===
          value;
        const columnMatches = String(product).at(-2) === String(tens);
        if (listed && x >= 100 && rowsMatch) beforeTens.add(x);
        const flags = [listed, x >= 100, rowsMatch, columnMatches];
        if (flags.every(Boolean)) valid.push({ x, y });
        else if (product !== answer && flags.filter(Boolean).length === 3)
          missing.add(flags.indexOf(false));
      }
    }
    expect(valid).toHaveLength(1);
    expect(missing).toEqual(new Set([0, 1, 2, 3]));
    expect(beforeTens.size).toBeGreaterThanOrEqual(2);
    const { x, y } = valid[0]!;
    expect((x % 10) * (y % 10)).toBeGreaterThanOrEqual(10);
    expect(answer).toBe(x * y);
    expect(item.steps.at(-1)).toContain(equation(x, y));
  },
);

it.each(endings.cases)(
  "certifies the optimum against every three-by-two-digit product (case %#)",
  (item) => {
    const cards = numbers(item.content).slice(0, 6);
    const ending = item.content.match(/자리가 \$(\d\d)\$/)![1]!;
    const min = item.content.includes("가장 작은");
    const best = min ? Math.min : Math.max;
    expect(item.parameters).toEqual({
      cards,
      ending,
      goal: min ? "작은" : "큰",
    });
    const answer = numbers(item.answer)[0]!;
    const missing = new Set<number>();
    const valid: { x: number; y: number; product: number }[] = [];
    for (let x = 100; x <= 999; x++) {
      for (let y = 10; y <= 99; y++) {
        const product = x * y;
        const suffix = String(product).slice(-2);
        if (suffix[0] !== ending[0] && suffix[1] !== ending[1]) continue;
        const used = `${x}${y}`;
        const flags = [
          [...used].every((d) => cards.includes(Number(d))),
          new Set(used).size === 5,
          suffix[0] === ending[0],
          suffix[1] === ending[1],
        ];
        if (flags.every(Boolean)) valid.push({ x, y, product });
        else if (
          (min ? product < answer : product > answer) &&
          flags.filter(Boolean).length === 3
        ) {
          missing.add(flags.indexOf(false));
        }
      }
    }
    expect(missing).toEqual(new Set([0, 1, 2, 3]));
    expect(best(...valid.map((p) => p.product))).toBe(answer);
    expect(valid.filter((p) => p.product === answer)).toHaveLength(1);
    expect(
      new Set(valid.map((p) => [p.x % 10, p.y % 10].sort().join(""))).size,
    ).toBeGreaterThanOrEqual(2);
    const suffixPair = (p: (typeof valid)[number]) =>
      [p.x % 100, p.y].sort().join(",");
    const pairs = new Set(valid.map(suffixPair));
    expect(pairs.size).toBeGreaterThanOrEqual(2);
    for (const pair of pairs) {
      const group = valid.filter((p) => suffixPair(p) === pair);
      const optimum = best(...group.map((p) => p.product));
      const { x, y } = group.find((p) => p.product === optimum)!;
      expect(item.steps.at(-1)).toContain(equation(x, y));
    }
    if (cards.includes(0)) {
      expect(valid.some(({ x }) => x % 100 < 10)).toBe(true);
      expect(valid.some(({ x }) => x % 100 >= 10)).toBe(true);
    }
  },
);

it("re-solves new values outside the finite banks instead of looking up an item", () => {
  const edits = [
    [bags, "$39$", "$27$", "$6$봉지"],
    [crossed, "$45$", "$48$", "$14$, $27$"],
    [partial, "$525$", "$620$", "$4805$"],
    [endings, "$88$", "$48$", "$3248$"],
  ] as const;
  for (const [family, before, after, expected] of edits) {
    const changed = family.cases[0]!.content.replace(before, after);
    expect(family.cases.some((c) => c.content === changed)).toBe(false);
    expect(family.solve(changed)).toBe(expected);
  }
});

it("distinguishes an exact extra bag from one short and refuses ambiguous totals", () => {
  const sample = bags.cases.find(
    (c) => c.content.includes("$93$") && c.branch === "exact",
  )!;
  expect(bags.solve(sample.content)).toBe("$17$봉지");
  const short = sample.content.replace(
    "한데 모으면 한 봉지를 더 채울 수 있습니다",
    "한데 모아도 한 봉지를 채우기에는 모자랍니다",
  );
  expect(bags.solve(short)).toBe("$28$봉지");
  const first = bags.cases[0]!.content;
  expect(() =>
    bags.solve(first.replace("$39$", "$23$").replace("$13$", "$12$")),
  ).toThrow(/하나/);
  expect(() => bags.solve(first.replace("한 자리", "두 자리"))).toThrow();
});

it("counts distinct requested answers, not the number of arrangements", () => {
  // The two bag sizes 7 and 8 both give two single-colour bags.
  const sameTotal = bags.cases[1]!.content.replace("$46$", "$13$")
    .replace("$19$", "$11$")
    .replace("$3$", "$2$");
  expect(bags.solve(sameTotal)).toBe("$2$봉지");
  // 202 × 13 and 101 × 26 give the same product.
  const sameProduct = partial.cases[0]!.content.replace("$5$", "$6$")
    .replace("$525$", "$808$")
    .replace("$0$", "$2$");
  expect(partial.solve(sameProduct)).toBe("$2626$");
  const reversed = endings.cases[0]!.content.replace("가장 작은", "가장 큰");
  expect(endings.solve(reversed)).toBe("$20088$");
});

it("refuses a missing cross-link, impossible relation or invalid divisor", () => {
  const task = crossed.cases[0]!.content;
  expect(() =>
    crossed.solve(task.replace("나머지와 같고", "몫과 같고")),
  ).toThrow();
  expect(() => crossed.solve(task.replace("$45$", "$46$"))).toThrow();
  expect(() => crossed.solve(task.replace("$5$로", "$0$으로"))).toThrow();
});

it("rejects duplicate cards, two valid products, missing places and infeasible endings", () => {
  const p = partial.cases[0]!.content;
  expect(() => partial.solve(p.replace("$525$", "$500$"))).toThrow(/하나/);
  expect(() => partial.solve(p.replace("$2$", "$1$"))).toThrow(/카드/);
  expect(() => partial.solve(p.replace("십의 자리", "일의 자리"))).toThrow();
  const e = endings.cases[0]!.content;
  expect(() => endings.solve(e.replace("$88$", "$11$"))).toThrow();
  expect(() => endings.solve(e.replace("$0$", "$9$"))).toThrow(/카드/);
  expect(() => endings.solve(e.replace("한 번씩", "여러 번"))).toThrow();
  const leading = endings.cases.find((c) => c.content.includes("$04$"))!;
  expect(endings.solve(leading.content)).toBe("$5104$");
  expect(() => endings.solve(leading.content.replace("$04$", "$4$"))).toThrow();
});
