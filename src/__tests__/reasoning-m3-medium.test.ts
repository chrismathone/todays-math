import katex from "katex";
import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import scripts from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m3MediumAnchors,
  m3MediumFamilies,
} from "@/lib/examStudy/families/reasoning/m3Medium";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { displayWidth } from "@/lib/math/displayWidth";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";

const [
  claim,
  single,
  returnRange,
  windowFamily,
  compass,
  decimalParts,
  markedDigits,
  nearestGap,
  fixedArea,
  optimalSum,
] = m3MediumFamilies;
const terms: Record<string, string> = {
  "m3-01-01-c1": "제곱근",
  "m3-01-01-c5": "제곱근의 개수",
  "m3-01-01-c8": "제곱근의 성질",
  "m3-01-01-c9": "제곱근의 대소 관계",
  "m3-01-01-c10": "$\\sqrt{a^2}$의 성질",
  "m3-01-02-c2": "무리수",
  "m3-01-02-c6": "소수의 분류",
  "m3-01-02-c8": "실수의 대소 관계",
  "m3-01-02-c10": "실수와 수직선",
  "m3-01-03-c1": "제곱근의 곱셈",
  "m3-01-03-c3": "근호가 있는 식의 변형",
  "m3-01-03-c4": "분모의 유리화",
  "m3-01-03-c5": "제곱근의 덧셈과 뺄셈",
  "m3-01-03-c6": "분배법칙",
};

const range = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i);
const numbers = (text: string) =>
  [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
const listed = (values: readonly number[]) =>
  values.map((n) => `$${n}$`).join(", ");

it("links exactly the lesson concepts present in both the bank and the textbook", () => {
  expect(Object.keys(m3MediumAnchors).sort()).toEqual(
    m3MediumFamilies.map((f) => f.id).sort(),
  );
  const masked = new Set<string>();
  for (const f of m3MediumFamilies) {
    expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
    expect([f.grade, f.difficulty]).toEqual(["중3", "심화중"]);
    const ids = m3MediumAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    const script = scripts.find(
      (s) => s.grade === f.grade && s.title === f.section,
    )!;
    for (const id of ids) {
      const concept = bank.concepts.find((e) => e.id === id)!;
      expect(concept.term).toBe(terms[id]);
      expect(concept.section).toBe(script.sectionKey);
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      expect(script.conceptIds).toContain(id);
    }
    for (const c of f.cases) {
      // A new number, decimal length, space or particle alone is not a variant.
      const shape = c.content
        .replace(/\d+(?:\.\d+)?/g, "#")
        .replace(/\$(은|는|과|와|이|가|을|를)(?![가-힣])/g, "$")
        .replace(/\s+/g, "");
      expect(masked.has(shape), c.content).toBe(false);
      masked.add(shape);
    }
  }
});

it("covers the three lessons with multiple approaches to a recurring concept in each", () => {
  const required: Record<string, number> = {
    "제곱근의 뜻과 성질": 3,
    "무리수와 실수": 3,
    "근호를 포함한 식의 계산": 2,
  };
  expect(new Set(m3MediumFamilies.map((f) => f.section))).toEqual(
    new Set(Object.keys(required)),
  );
  for (const [section, minimum] of Object.entries(required)) {
    const items = m3MediumFamilies.filter((f) => f.section === section);
    expect(new Set(items.map((f) => f.id)).size).toBeGreaterThanOrEqual(
      minimum,
    );
    expect(new Set(items.map((f) => f.insight)).size).toBe(items.length);
    const ids = items.flatMap((f) => m3MediumAnchors[f.id]);
    expect(new Set(ids).size).toBeLessThan(ids.length);
  }
});

for (const f of m3MediumFamilies) {
  describe(f.title, () => {
    it("balances each branch and answer even across the end of a cycle", () => {
      const adapter = createReasoningFamily(f);
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["branch", "answer"] as const) {
        const counts = new Map<string, number>();
        for (const c of f.cases)
          counts.set(c[key], (counts.get(c[key]) ?? 0) + 1);
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(
          f.cases.length / 2,
        );
      }
      const cycle = f.cases.map((_, i) => {
        const draft = adapter.generate(-7, i);
        return f.cases.find(
          (c) =>
            stableStringify(c.parameters) === stableStringify(draft.parameters),
        )!;
      });
      expect(new Set(cycle).size).toBe(f.cases.length);
      expect(new Set(cycle.map((c) => stableStringify(c.methods))).size).toBe(
        cycle.length,
      );
      for (const [i, c] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(c.branch).toMatch(/^[가-힣 ]+$/);
        expect(c.branch).not.toBe(next.branch);
        expect(c.answer).not.toBe(next.answer);
      }
    });
    it("re-solves every item, protects the whole draft, and rejects edits to printed conditions", () => {
      const adapter = createReasoningFamily(f);
      for (const [i, c] of f.cases.entries()) {
        expect(f.solve(c.content), c.content).toBe(c.answer);
        expect(f.solve(c.content.replace(/ /g, "\n")), c.content).toBe(
          c.answer,
        );
        expect(() => f.solve(c.content, { version: 1 })).toThrow();
        for (const invalid of [
          c.content.slice(1),
          c.content + " 단, 음수는 제외한다.",
          c.content.replace(/\d+/, "999999999"),
        ])
          expect(() => f.solve(invalid), invalid).toThrow();
        const draft = adapter.generate(0, i);
        const result = verifyDraft(adapter, draft);
        expect(result.errors, draft.content).toEqual([]);
        expect(result.valid).toBe(true);
        expect(result.checks).toEqual(
          expect.arrayContaining(["independent-solution", "native-rubric"]),
        );
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].errors = ["조건을 무시한다."];
        for (const mutation of [
          { content: draft.content.replace(/\d+/, "77") },
          { parameters: { ...draft.parameters, answer: draft.answer } },
          { answer: draft.answer + "." },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { rubric },
          { figureSpec: { version: 1 } },
        ])
          expect(adapter.verify({ ...draft, ...mutation }).valid).toBe(false);
      }
      const corrupt = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "잘못 쓴 답" })),
      });
      expect(corrupt.verify(corrupt.generate(0, 0)).valid).toBe(false);
    });
    it("prints complete declarative solutions, distinct marks and strict inline math", () => {
      for (const c of f.cases) {
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect(estimateSolutionPx(c.steps.join("\n\n"))).toBeLessThan(
          JASEUP_MEASURED_PX.answerSolutionsFull,
        );
        for (const step of c.steps) expect(step, step).toMatch(/다\.$/);
        for (const m of c.methods) {
          const fields = Object.values(m);
          expect(new Set(fields).size).toBe(4);
          for (const field of fields) {
            expect(field.trim()).not.toBe("");
            expect(displayWidth(field), field).toBeLessThan(110);
          }
        }
        for (const text of [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap(Object.values),
        ]) {
          expect(text).not.toMatch(
            /undefined|Infinity|NaN|\$\$|[?？]|[①-⑳]|\d+\s*단계|\\(?:lfloor|rfloor|lceil|rceil)|가우스|좌표평면|(?:보자|하자|놓자|쓰자)\./,
          );
          expect(josaFaults(text), text).toEqual([]);
          expect(bareNumbers(text), text).toEqual([]);
          expect(text.split("$").length % 2, text).toBe(1);
          expect(text.replace(/\$[^$]+\$/g, "")).not.toMatch(/[A-Za-z]/);
          for (const m of text.matchAll(/\$([^$]+)\$/g)) {
            expect(m[1].replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(
              /[A-Z]/,
            );
            expect(displayWidth(m[0]), m[0]).toBeLessThanOrEqual(52);
            katex.renderToString(m[1], {
              strict: "error",
              throwOnError: true,
              trust: false,
            });
          }
        }
      }
    });
  });
}

const formulas = (content: string) =>
  [...content.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);

it("requires both squares and the sign hypothesis, including a zero counterexample", () => {
  const grid = range(-36, 36).map((n) => n / 2);
  for (const c of claim.cases) {
    const [, xx, , yy, condition, form, , again] = formulas(c.content);
    const [, first, op, second] = /^(\d*)x([+-])(\d*)y$/.exec(form)!;
    const a = +(first || 1),
      b = (op === "+" ? 1 : -1) * +(second || 1);
    const positive = c.content.includes("최솟값");
    expect(form).toBe(again);
    expect(c.parameters).toEqual({
      squareX: +xx,
      squareY: +yy,
      condition,
      a,
      b,
      positive,
    });
    const options = grid
      .flatMap((x) =>
        grid.map((y) => ({
          x,
          y,
          value: a * x + b * y,
          flags: [
            x * x === +xx,
            y * y === +yy,
            (x + (condition[1] === "+" ? y : -y)) *
              (condition[3] === ">" ? 1 : -1) >
              0,
          ],
        })),
      )
      .sort((u, v) => (positive ? u.value - v.value : v.value - u.value));
    const legal = options.filter((p) => p.flags.every(Boolean));
    expect(legal).toHaveLength(2);
    const best = legal[0];
    expect(numbers(c.answer)).toEqual([best.value, best.x, best.y]);
    expect(c.answer.includes("옳지 않다")).toBe(
      legal.some((o) => (positive ? o.value <= 0 : o.value >= 0)),
    );
    if (best.value === 0) expect(c.branch).toBe("영이 되는 반례");
    // In each weakened problem a concrete pair improves the optimum.
    for (const lost of [0, 1, 2]) {
      const witness = options.find((p) =>
        p.flags.every((ok, i) => i === lost || ok),
      )!;
      expect(witness.flags[lost]).toBe(false);
      expect(witness.value, c.content).not.toBe(best.value);
    }
  }
  const text = claim.cases[0].content;
  expect(claim.solve(text.replace("$49$", "$25$"))).toBe(
    "최솟값은 $-1$이고 이때 $(x,y)=(5,-3)$이다. 주장은 옳지 않다",
  );
  expect(() => claim.solve(text.replace("x+2y", "x-2y"))).toThrow();
  expect(() => claim.solve(text.replace("양수", "음수"))).toThrow();
});

it("distinguishes one input from two and tests both denominator endpoints independently", () => {
  for (const c of single.cases) {
    const [, left, right, expr] = formulas(c.content);
    const l = Number(left.match(/x\+(\d+)/)![1]),
      r = Number(right.match(/(\d+)-x/)![1]);
    const factor = expr.includes("2x") ? 2 : 1,
      offset = Number(expr.match(/x([+-]\d+)/)?.[1] ?? 0);
    const leftDen = left.includes("frac"),
      rightDen = right.includes("frac");
    expect(c.parameters).toEqual({ l, r, factor, offset, leftDen, rightDen });
    const accepted = (lo: number, hi: number, ld: boolean, rd: boolean) =>
      range(0, 30).flatMap((t) => {
        const inputs = [
          ...new Set([t, -t].map((v) => (v - offset) / factor)),
        ].filter(
          (x) =>
            (ld ? x + lo > 0 : x + lo >= 0) && (rd ? hi - x > 0 : hi - x >= 0),
        );
        return inputs.length === 1 ? [t, inputs[0]] : [];
      });
    const expected = accepted(l, r, leftDen, rightDen);
    expect(numbers(c.answer)).toEqual(expected);
    expect(expected[0]).toBe(0);
    expect(expected.length).toBeGreaterThanOrEqual(4);
    for (const other of [
      accepted(19, r, false, rightDen),
      accepted(l, 19, leftDen, false),
      accepted(l, r, !leftDen, rightDen),
      accepted(l, r, leftDen, !rightDen),
      accepted(19, 19, false, false),
    ])
      expect(other).not.toEqual(expected);
    if (factor === 2)
      expect(expected.some((x) => !Number.isInteger(x))).toBe(true);
  }
  const text = single.cases[0].content;
  expect(single.solve(text.replace("5-x", "3-x"))).toBe("$(0,0)$");
  expect(() => single.solve(text.replace("x^2", "x"))).toThrow();
  expect(() => single.solve(text.replace("x+3", "x-3"))).toThrow();
});

it("counts the actual integers with squared comparisons and needs both count and sum", () => {
  for (const c of windowFamily.cases) {
    const [, expr, , amount, sum] = formulas(c.content);
    const [left, right] = expr.split("k");
    const p = Number(left.match(/\{(\d*)n/)![1] || 1);
    const q = Number(right.match(/\{(\d*)n/)![1] || 1);
    const d = Number(right.match(/\+(\d+)/)![1]);
    const leftClosed = left.includes("\\le"),
      rightClosed = right.includes("\\le");
    const count = Number(amount),
      total = Number(sum);
    expect(c.parameters).toEqual({
      p,
      q,
      d,
      leftClosed,
      rightClosed,
      count,
      total,
    });
    const matches = (n: number, l = leftClosed, r = rightClosed) => {
      const ks = [];
      for (let k = 1; k * k <= q * n + d; k++) {
        if (
          k * k < p * n ||
          (!l && k * k === p * n) ||
          (!r && k * k === q * n + d)
        )
          continue;
        ks.push(k);
      }
      return [ks.length === count, ks.reduce((s, k) => s + k, 0) === total];
    };
    const all = range(1, total * total);
    const ns = all.filter((n) => matches(n).every(Boolean));
    expect(c.answer).toBe(listed(ns));
    expect(matches(ns[0] + 0.25).every(Boolean)).toBe(true);
    for (const keep of [0, 1]) {
      expect(
        all.some((n) => !ns.includes(n) && matches(n)[keep]),
        c.content,
      ).toBe(true);
    }
    for (const [l, r] of [
      [!leftClosed, rightClosed],
      [leftClosed, !rightClosed],
    ]) {
      expect(
        all.filter((n) => matches(n, l, r).every(Boolean)),
        c.content,
      ).not.toEqual(ns);
    }
  }
  const text = windowFamily.cases[0].content;
  expect(windowFamily.solve(text.replace("n+25", "n+26"))).toBe("$9$, $10$");
  expect(() => windowFamily.solve(text.replace("$9$", "$8$"))).toThrow();
  expect(() => windowFamily.solve(text.replace("정확히", "적어도"))).toThrow();
});

it("checks compass constructions by comparing squared distances to integer marks", () => {
  for (const c of compass.cases) {
    const [a, b, m, n] = numbers(c.content);
    const near = c.content.includes("가까운");
    const shape = c.content.includes("직각삼각형")
      ? "직각삼각형"
      : c.content.includes("직사각형")
        ? "직사각형"
        : "정사각형";
    expect(c.parameters).toEqual({
      a,
      b,
      near,
      shape,
      lengths: n ? [m, n] : [m],
    });
    const s =
      shape === "정사각형"
        ? m
        : shape === "직사각형"
          ? m * m + n * n
          : m * m - n * n;
    expect(Number.isInteger(Math.sqrt(s))).toBe(false);
    // Without each printed dimension a different nonintegral radius
    // remains possible, keeping the centre and the near/far choice.
    const drawing = c.content
      .split("중심으로 하고 ")[1]
      .split("의 길이를 반지름")[0];
    for (const side of n ? [m, n] : [m]) {
      const alternative = range(1, 20).find((length) => {
        const u = side === m ? length : m;
        const v = side === n ? length : n;
        if (length === side || (shape === "직각삼각형" && u <= v)) return false;
        const radius =
          shape === "정사각형"
            ? Math.sqrt(u)
            : shape === "직사각형"
              ? Math.hypot(u, v)
              : Math.sqrt(u * u - v * v);
        return !Number.isInteger(radius);
      });
      expect(alternative).toBeDefined();
      const other = drawing.replace("$" + side + "$", "$" + alternative + "$");
      expect(compass.solve(c.content.replace(drawing, () => other))).not.toBe(
        c.answer,
      );
    }
    const direction = (near ? 1 : -1) * Math.sign(b - a);
    const position = (k: number) =>
      Math.sign(k - a) !== direction
        ? -direction
        : direction * Math.sign((k - a) ** 2 - s);
    const inside = (ref: number) =>
      range(-40, 40).filter((k) => (ref - k) * position(k) > 0);
    expect(c.answer).toBe(
      `$p=${a}${direction === 1 ? "+" : "-"}\\sqrt{${s}}$이고 정수는 $${inside(b).length}$개`,
    );
    expect(inside(b + 20 * Math.sign(b - a))).not.toHaveLength(
      inside(b).length,
    );
    const changed = c.content.replace(
      near ? "가까운" : "먼",
      near ? "먼" : "가까운",
    );
    expect(compass.solve(changed)).not.toBe(c.answer);
    expect(
      compass.solve(c.content.replace(`각각 $${a}$`, `각각 $${a + 1}$`)),
    ).not.toBe(c.answer);
    expect(c.steps.join(" ")).toContain("\\overline{\\mathrm{AP}}");
    expect(() =>
      compass.solve(c.content.replace("\\mathrm{B}", "B")),
    ).toThrow();
    expect(() =>
      compass.solve(c.content.replace("수직선이", "다른 원이")),
    ).toThrow();
  }
  const text = compass.cases[0].content;
  expect(compass.solve(text.replace("$17$", "$10$"))).toBe(
    "$p=-3+\\sqrt{10}$이고 정수는 $3$개",
  );
  expect(() => compass.solve(text.replace("$17$", "$16$"))).toThrow();
  expect(() => compass.solve(text.replace("$4$", "$-3$"))).toThrow();
  expect(() =>
    compass.solve(compass.cases[8].content.replace("$5$", "$1$")),
  ).toThrow();
});

function simpleSurd(text: string) {
  const m = /^(-?\d+)?([+-]?)\\sqrt\{(\d+)\}(-\d+)?$/.exec(text)!;
  const integer = Number(m[1] || m[4] || 0);
  const sign = m[2] === "-" ? -1 : 1;
  const d = Number(m[3]);
  return { integer, sign, d, value: integer + sign * Math.sqrt(d) };
}

it("reconstructs x from every printed pair and witnesses each lost decimal constraint", () => {
  for (const c of decimalParts.cases) {
    const [, , , equation] = formulas(c.content);
    const [left, right] = equation.split("=");
    const addA = left.includes("+a"),
      weight = Number(left.match(/[+-]\d+(?=b)/)![0]);
    const { integer, sign, d, value } = simpleSurd(right);
    expect(c.parameters).toEqual({ addA, weight, integer, sign, d });
    expect(Number.isInteger(Math.sqrt(d))).toBe(false);
    const solutions = [
      ...c.answer.matchAll(/\$\((\d+),\\frac\{(.+?)\}\{(\d+)\}\)\$/g),
    ].map(([, whole, rad, den]) => {
      const a = Number(whole),
        b = simpleSurd(rad).value / Number(den);
      const x = a + b;
      expect(x).toBeGreaterThan(0);
      expect(Math.trunc(x)).toBe(a);
      expect(x + (addA ? a : 0) + weight * b).toBeCloseTo(value, 12);
      return a;
    });
    // Solve for x with its putative integer part held fixed, then check
    // it is actually that part. Here |RHS|<10 and |weight|<10 force a<20.
    const input = (a: number) =>
      (value + (weight - Number(addA)) * a) / (1 + weight);
    expect(solutions).toEqual(
      range(0, 20).filter((a) => Math.trunc(input(a)) === a && input(a) > 0),
    );
    expect(solutions.length).toBeGreaterThanOrEqual(2);
    expect(c.answer).toContain("무리수");
    expect(Math.floor(input(-1))).toBe(-1);
    expect(input(0.5) - 0.5).toBeGreaterThan(0);
    expect(input(0.5) - 0.5).toBeLessThan(1);
    const next = solutions.at(-1)! + 1;
    expect(input(next)).toBeGreaterThan(0);
    expect(Math.floor(input(next))).not.toBe(next);
    expect(() =>
      decimalParts.solve(c.content.replace("소수 부분", "정수 부분")),
    ).toThrow();
    expect(() =>
      decimalParts.solve(c.content.replace(`{${d}}`, "{9}")),
    ).toThrow();
  }
  const text = decimalParts.cases[0].content;
  expect(
    decimalParts.solve(text.replace("3b", "2b").replace("{5}", "{3}")),
  ).toBe(
    "$(0,\\frac{\\sqrt{3}}{3})$, $(1,\\frac{\\sqrt{3}-1}{3})$이고 $x$는 모두 무리수",
  );
});

it("recovers the irrational part of two decimal strings and cancels it only at the stated multiplier", () => {
  for (const c of markedDigits.cases) {
    const [i, j, x, y, expression] = formulas(c.content).slice(-6);
    const pattern = c.content.includes("첫 자리만")
      ? "first"
      : c.content.includes("홀수 번째")
        ? "odd"
        : "exceptLast";
    const marked = [+i, +j],
      ordinary = [+x, +y];
    expect(c.parameters).toEqual({ pattern, marked, ordinary, expression });
    const bits = range(1, 18).flatMap((size) =>
      range(1, size).map((pos) =>
        Number(
          pattern === "first"
            ? pos === 1
            : pattern === "odd"
              ? size % 2 !== 0
              : pos !== size,
        ),
      ),
    );
    expect(bits.join("")).toContain(
      (pattern === "exceptLast" ? "1" : "0").repeat(14),
    );
    const scaleFirst = expression.startsWith("k");
    const sign = expression.includes("+") ? 1 : -1;
    const [k, ...fraction] = numbers(c.answer);
    const answer =
      fraction.length === 1
        ? fraction[0]
        : ((c.answer.includes("$-") ? -1 : 1) * fraction[0]) / fraction[1];
    const at = (v: number, [a, b]: number[]) =>
      (scaleFirst ? v * a : a) + sign * (scaleFirst ? b : v * b);
    expect(at(k, marked)).toBe(at(k, ordinary));
    expect(at(k, ordinary) / 9).toBe(answer);
    // Direct decimal expansions include the carrying / borrowing cases.
    const expand = (index: number) =>
      Number(
        "0." + bits.map((bit) => (bit ? marked : ordinary)[index]).join(""),
      );
    expect(at(k, [expand(0), expand(1)])).toBeCloseTo(answer, 12);
    for (const v of range(1, 9)) {
      if (v === k) continue;
      expect(at(v, marked)).not.toBe(at(v, ordinary));
    }
    // A periodic marking instead would work for every multiplier.
    const periodic = marked.map((v, index) => (10 * v + ordinary[index]) / 99);
    expect(at(k + 1, periodic) * 99).toBeCloseTo(
      at(
        k + 1,
        periodic.map((n) => Math.round(n * 99)),
      ),
      10,
    );
    for (const row of [ordinary, marked]) {
      for (const index of [0, 1]) {
        const changed = [...row];
        changed[index]++;
        expect(at(k, changed)).not.toBe(at(k, row));
      }
    }
    expect(() =>
      markedDigits.solve(c.content.replace("$3$자리", "$4$자리")),
    ).toThrow();
    expect(() =>
      markedDigits.solve(c.content.replace("나머지 자리", "모든 자리")),
    ).toThrow();
  }
  const text = markedDigits.cases[0].content;
  expect(markedDigits.solve(text.replace("$7$", "$5$"))).toBe(
    "$k=2$이고 식의 값은 $\\frac{13}{9}$",
  );
  expect(() => markedDigits.solve(text.replace("$7$", "$6$"))).toThrow();
});

it("compares all three gaps including ties, and needs every signed term for the result", () => {
  const orderOf = (rows: number[][]) => {
    const ordered = rows
      .map((r, i) => ({
        name: "abc"[i],
        value: r.reduce(
          (sum, n) => sum + Math.sign(n) * Math.sqrt(Math.abs(n)),
          0,
        ),
      }))
      .sort((a, b) => a.value - b.value);
    const pairs = ordered.flatMap((x, i) =>
      ordered.slice(i + 1).map((y) => ({
        pair: `$(${x.name},${y.name})$`,
        gap: y.value - x.value,
      })),
    );
    const min = Math.min(...pairs.map((x) => x.gap));
    const winners = pairs.filter((p) => Math.abs(p.gap - min) < 1e-9);
    return `$${ordered.map((r) => r.name).join("<")}$이고 차가 가장 작은 짝은 ${winners.map((o) => o.pair).join(", ")}`;
  };
  for (const c of nearestGap.cases) {
    const terms = formulas(c.content).map((f) =>
      [...f.matchAll(/([+-]?)\\sqrt\{(\d+)\}/g)].map(([, op, n]) =>
        op === "-" ? -Number(n) : Number(n),
      ),
    );
    expect(c.parameters).toEqual({ terms });
    expect(orderOf(terms)).toBe(c.answer);
    for (const [i, row] of terms.entries())
      for (const j of row.keys()) {
        const reduced = terms.map((r, index) =>
          index === i ? r.filter((_, k) => k !== j) : r,
        );
        expect(orderOf(reduced), c.content).not.toBe(c.answer);
      }
    expect(() => nearestGap.solve(c.content.replace("a=", "c="))).toThrow();
    expect(() => nearestGap.solve(c.content.replace("\\sqrt", "-"))).toThrow();
    expect(() =>
      nearestGap.solve(c.content.replace("차가 가장 작은", "차가 가장 큰")),
    ).toThrow();
  }
  const text = nearestGap.cases[0].content;
  expect(nearestGap.solve(text.replace("{12}", "{18}"))).toBe(
    "$a<b<c$이고 차가 가장 작은 짝은 $(a,b)$",
  );
  expect(() => nearestGap.solve(text.replace("{12}", "{8}"))).toThrow();
});

it("rebuilds the two rectangles and tests fixed and nonfixed expressions at independent widths", () => {
  for (const c of fixedArea.cases) {
    const [firstWidth, , secondWidth, height] = formulas(c.content);
    const width = (s: string) => {
      const [a, r = 1] = numbers(s);
      return [a, s.includes("+") ? r : -r];
    };
    const [a, first] = width(firstWidth),
      [b, second] = width(secondWidth);
    const [h] = numbers(height);
    expect(c.parameters).toEqual({ a, b, c: h, first, second });
    const [kSquared, total] = numbers(c.answer);
    const k = Math.sqrt(kSquared);
    const sign = c.answer.includes("u+v") ? 1 : -1;
    const evaluate = (x: number, side: number, op: number) => {
      const m =
        Math.sqrt(a) + Math.sign(first) * Math.sqrt(Math.abs(first)) * x;
      const n =
        Math.sqrt(b) + Math.sign(second) * Math.sqrt(Math.abs(second)) * x;
      expect(Math.min(m, n)).toBeGreaterThan(0);
      return m * side + op * n * Math.sqrt(h);
    };
    for (const x of [-0.25, 0, 1 / 3, Math.sqrt(0.5), 1])
      expect(evaluate(x, k, sign)).toBeCloseTo(total, 11);
    expect(evaluate(0, k, -sign)).not.toBeCloseTo(evaluate(1, k, -sign), 9);
    for (const alternative of [k / 2, k + 1]) {
      expect(evaluate(0, alternative, sign)).not.toBeCloseTo(
        evaluate(1, alternative, sign),
        9,
      );
    }
    // Omitting a starting width changes the fixed value. Omitting
    // a slope, height or direction admits a different cancellation.
    for (const alternate of [a + 1, a + 2])
      expect(
        k * Math.sqrt(alternate) + sign * Math.sqrt(b * h),
      ).not.toBeCloseTo(total, 9);
    expect(k * Math.sqrt(a) + sign * Math.sqrt((b + 1) * h)).not.toBeCloseTo(
      total,
      9,
    );
    for (const [d, e, r] of [
      [first * 2, second, h],
      [first, -second, h],
      [first, second * 2, h],
      [first, second, h + 1],
    ]) {
      const change =
        Math.sign(d) * Math.sqrt(Math.abs(d)) * k +
        sign * Math.sign(e) * Math.sqrt(Math.abs(e) * r);
      expect(change).not.toBeCloseTo(0, 9);
    }
    expect(() =>
      fixedArea.solve(c.content.replace("세로 길이는 고정하고 ", "")),
    ).toThrow();
    expect(() =>
      fixedArea.solve(c.content.replace("$u-v$", "$v-u$")),
    ).toThrow();
  }
  const text = fixedArea.cases[0].content;
  expect(fixedArea.solve(text.replace("+x", "-x"))).toBe(
    "$k=\\sqrt{6}$이고 $u+v=18$",
  );
  expect(fixedArea.solve(text.replace("{24}", "{54}"))).toBe(
    "$k=\\sqrt{6}$이고 $u-v=12$",
  );
});

it("enumerates positive pairs before rationalizing and checks both extremes of each equation", () => {
  const relations = new Set<string>();
  for (const c of optimalSum.cases) {
    const [, , equation] = formulas(c.content);
    const [lhs, rhs] = equation.split("=");
    const [l, r] = lhs.split("+");
    const a = numbers(l).at(-1)!,
      b = numbers(r).at(-1)!,
      d = numbers(rhs).at(-1)!;
    const p = Number(l.match(/\{(\d*)x\}/)![1] || 1),
      q = Number(r.match(/\{(\d*)y\}/)![1] || 1);
    const numerator = rhs.startsWith("\\frac") ? numbers(rhs)[0] : null;
    const minimum = c.content.includes("최솟값");
    expect(c.parameters).toEqual({ p, a, q, b, numerator, c: d, minimum });
    const left = p / Math.sqrt(a),
      right = q / Math.sqrt(b);
    const target = numerator === null ? Math.sqrt(d) : numerator / Math.sqrt(d);
    // Distinct tradeoffs even after ignoring any change to the right side.
    const key = (left / right).toFixed(9);
    expect(relations.has(key)).toBe(false);
    relations.add(key);
    const pairs: number[][] = [];
    for (let x = 1; x * left < target; x++)
      for (let y = 1; y * right < target; y++) {
        if (Math.abs(x * left + y * right - target) < 1e-10)
          pairs.push([x, y, x + y]);
      }
    expect(pairs.length).toBeGreaterThanOrEqual(2);
    pairs.sort((s, t) => (minimum ? s[2] - t[2] : t[2] - s[2]));
    expect(numbers(c.answer)).toEqual(pairs[0]);
    const [x, y, sum] = pairs[0];
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(2);
    expect(
      numbers(
        optimalSum.solve(
          c.content.replace(
            minimum ? "최솟값" : "최댓값",
            minimum ? "최댓값" : "최솟값",
          ),
        ),
      ),
    ).toEqual(pairs.at(-1));
    // Relaxing the integer restriction admits a better positive pair
    // arbitrarily close to the preferred axis, already at a half-unit.
    const relaxed = [
      0.5 + (target - left / 2) / right,
      0.5 + (target - right / 2) / left,
    ];
    expect(relaxed.some((v) => (minimum ? v < sum : v > sum))).toBe(true);
    for (const modified of [
      left * x,
      right * y,
      (left * x) / 2 + right * y,
      left * x + (right * y) / 2,
    ]) {
      expect(modified).not.toBeCloseTo(target, 9);
    }
    expect(() =>
      optimalSum.solve(c.content.replace("자연수", "실수")),
    ).toThrow();
    expect(() =>
      optimalSum.solve(c.content.replace("}+\\frac", "}-\\frac")),
    ).toThrow();
  }
  const text = optimalSum.cases[0].content;
  expect(optimalSum.solve(text.replace("=\\sqrt{2}", "=\\sqrt{8}"))).toBe(
    "$(x,y)=(3,14)$이고 $x+y$의 최솟값은 $17$",
  );
  expect(() => optimalSum.solve(text.replace("{72}", "{32}"))).toThrow();
  expect(() => optimalSum.solve(text.replace("{32}", "{33}"))).toThrow();
});

it("checks every endpoint and both neighbouring sides against two actual applications", () => {
  for (const c of returnRange.cases) {
    const [, expr] = formulas(c.content);
    const [prefix] = expr.split("\\sqrt");
    const b = Number(prefix.slice(0, -1) || 0);
    const plus = !prefix.endsWith("-");
    const a = -Number(expr.match(/u([+-]\d+)/)?.[1] || 0) || 0;
    const comparison = c.content.includes("보다 크다")
      ? "크다"
      : c.content.includes("보다 작다")
        ? "작다"
        : "다르다";
    expect(c.parameters).toEqual({ a, b, plus, comparison });
    const calculate = (x: number) => b + (plus ? 1 : -1) * Math.abs(x - a);
    const order = (x: number, y: number) =>
      comparison === "다르다" ? y !== x : comparison === "크다" ? y > x : y < x;
    const intervals = formulas(c.answer).map((text) => {
      const [, lo, l, h, hi] =
        /^(-?\d+(?:\.5)?)(<|\\le )x(<|\\le )(-?\d+(?:\.5)?)$/.exec(text)!;
      return { lo: Number(lo), hi: Number(hi), l: l !== "<", h: h !== "<" };
    });
    expect(intervals.length).toBe(comparison === "다르다" ? 2 : 1);
    const allowed = (x: number) =>
      intervals.some(
        ({ lo, hi, l, h }) => (l ? lo <= x : lo < x) && (h ? hi >= x : hi > x),
      );
    const midpoint = (a + b) / 2;
    expect(calculate(midpoint)).toBe(midpoint);
    expect(allowed(midpoint)).toBe(false);
    expect(calculate(a)).toBe(b);
    expect(calculate(b)).toBe(a);
    expect(allowed(a) || allowed(b)).toBe(true);
    const probes = range(-80, 80).map((i) => i / 4);
    for (const t of [a, b, midpoint]) probes.push(t - 1 / 1024, t + 1 / 1024);
    const alteredSign = (x: number) => b - (plus ? 1 : -1) * Math.abs(x - a);
    for (const x of probes) {
      const y = calculate(x);
      expect(allowed(x), c.content).toBe(order(x, y) && calculate(y) === x);
      if (allowed(x)) {
        expect(calculate(y)).toBe(x);
        expect(x + y).toBe(a + b);
        expect(
          order(x, alteredSign(x)) && alteredSign(alteredSign(x)) === x,
        ).toBe(false);
      }
    }
    expect(
      probes.some(
        (x) => order(x, calculate(x)) && calculate(calculate(x)) !== x,
      ),
    ).toBe(true);
    expect(() =>
      returnRange.solve(c.content.replace("다시 $x$", "다시 $y$")),
    ).toThrow();
    expect(() => returnRange.solve(c.content.replace("^2", "^3"))).toThrow();
  }
  const text = returnRange.cases[0].content;
  expect(returnRange.solve(text.replace("u-8", "u-11"))).toBe("$2\\le x<6.5$");
  expect(returnRange.solve(text.replace("보다 크다", "와 다르다"))).toBe(
    "$2\\le x<5$ 또는 $5<x\\le 8$",
  );
  expect(() => returnRange.solve(text.replace("u-8", "u-2"))).toThrow();
});
