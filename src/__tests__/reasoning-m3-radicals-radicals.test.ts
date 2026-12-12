import katex from "katex";
import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import lessons from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3DepthFamilies } from "@/lib/examStudy/families/reasoning/m3Depth";
import { m3MediumFamilies } from "@/lib/examStudy/families/reasoning/m3Medium";
import {
  m3RadicalsFamilies as families,
  m3RadicalsAnchors as anchors,
} from "@/lib/examStudy/families/reasoning/m3Radicals";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { displayWidth } from "@/lib/math/displayWidth";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";

const plain = (s: string) => s.replace(/\\mathrm\{([A-Za-z]+)\}/g, "$1");
function mask(s: string) {
  return plain(s)
    .replace(/\d+/g, "#")
    .replace(/\$(은|는|을|를|이|가|과|와)(?![가-힣])/g, "$")
    .replace(/\s/g, "");
}

it("교재와 대본에 모두 있는 이 차시 개념만 쓰고 기존 유형과 발문 구조를 구별한다", () => {
  const old = [...m3DepthFamilies, ...m3MediumFamilies];
  const shapes = new Set(
    old.flatMap((f) => f.cases.map((c) => mask(c.content))),
  );
  const lesson = lessons.find((l) => l.conceptIds.includes("m3-01-03-c7"))!;
  const terms: Record<string, string> = {
    "m3-01-03-c1": "제곱근의 곱셈",
    "m3-01-03-c2": "제곱근의 나눗셈",
    "m3-01-03-c3": "근호가 있는 식의 변형",
    "m3-01-03-c4": "분모의 유리화",
    "m3-01-03-c5": "제곱근의 덧셈과 뺄셈",
    "m3-01-03-c6": "분배법칙",
    "m3-01-03-c7": "근호 안이 다른 덧셈",
  };
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  for (const key of ["id", "title", "insight"] as const) {
    const all = [...old, ...families];
    expect(new Set(all.map((f) => f[key])).size).toBe(all.length);
  }
  for (const level of ["심화중"] as const) {
    const section = families.filter((f) => f.difficulty === level);
    expect(section.length).toBeGreaterThanOrEqual(4);
    const linked = section.flatMap((f) => anchors[f.id]);
    for (const n of [1, 2, 6, 7]) expect(linked).toContain(`m3-01-03-c${n}`);
  }
  for (const f of families) {
    expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
    expect(f.grade).toBe("중3");
    expect(f.section).toBe(lesson.sectionKey.split("::").at(-1));
    expect([1, 2]).toContain(anchors[f.id].length);
    expect(new Set(anchors[f.id]).size).toBe(anchors[f.id].length);
    for (const id of anchors[f.id]) {
      expect(lesson.conceptIds).toContain(id);
      expect(bank.concepts.find((c) => c.id === id)).toMatchObject({
        term: terms[id],
        section: lesson.sectionKey,
      });
    }
    for (const row of f.cases) {
      expect(shapes.has(mask(row.content)), row.content).toBe(false);
      shapes.add(mask(row.content));
    }
  }
});

for (const f of families)
  describe(f.title, () => {
    it("전수 독립 검산과 한 바퀴의 경계, 채점 근거 훼손을 확인한다", () => {
      const adapter = createReasoningFamily(f);
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      const source = new Map(
        f.cases.map((c) => [stableStringify(c.parameters), c]),
      );
      expect(source.size).toBe(n);
      expect(new Set(f.cases.map((c) => stableStringify(c.methods))).size).toBe(
        n,
      );
      for (const prop of ["branch", "answer"] as const) {
        const counts = new Map<string, number>();
        for (const c of f.cases)
          counts.set(c[prop], (counts.get(c[prop]) ?? 0) + 1);
        expect(counts.size).toBeGreaterThanOrEqual(2);
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(n / 2);
      }
      const cycle = f.cases.map((_, i) => {
        const draft = adapter.generate(-5, i);
        const row = source.get(stableStringify(draft.parameters))!;
        expect(row.content).toBe(draft.content);
        expect(f.solve(draft.content), row.content).toBe(row.answer);
        expect(verifyDraft(adapter, draft)).toMatchObject({
          valid: true,
          errors: [],
          checks: expect.arrayContaining([
            "independent-solution",
            "native-rubric",
          ]),
        });
        const altered = structuredClone(draft.rubric!);
        altered.criteria[0].errors.splice(0);
        for (const change of [
          { parameters: { ...draft.parameters, answer: draft.answer } },
          { figureSpec: {} },
          { answer: draft.answer + "." },
          { solution: row.steps.slice(1).join("\n") },
          { content: draft.content.replace(/\d+/, "999") },
          { rubric: altered },
        ])
          expect(adapter.verify({ ...draft, ...change }).valid).toBe(false);
        return row;
      });
      expect(new Set(cycle).size).toBe(n);
      for (const [i, row] of cycle.entries()) {
        const next = cycle[(i + 1) % n];
        expect(next.answer).not.toBe(row.answer);
        expect(next.branch).not.toBe(row.branch);
      }
      const corrupted = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "잘못된 답" })),
      });
      expect(corrupted.verify(corrupted.generate(0, 0)).valid).toBe(false);
    });

    it("기호, 범위, 어미를 한 글자씩 훼손하거나 그림을 덧붙일 수 없다", () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const changed = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(changed);
          } catch {
            continue;
          }
          throw Error(changed);
        }
        for (const bad of [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 단, 예외가 있다.",
          content.replace(/\d+/, "0002"),
          content.replace(/\d+/, "999999999"),
        ])
          expect(() => f.solve(bad)).toThrow();
        expect(() => f.solve(content, { kind: "foreign" })).toThrow();
      }
    });

    it("수식, 로만체, 조사, 문어체와 해설의 지면 폭을 점검한다", () => {
      const math = new Set<string>();
      const widths = new Set<string>();
      const tall: string[] = [];
      const longMarks: string[] = [];
      for (const c of f.cases) {
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        const height = estimateSolutionPx(c.steps.join("\n\n"));
        if (height >= JASEUP_MEASURED_PX.answerSolutionsFull)
          tall.push(`${Math.ceil(height)} ${c.content}`);
        for (const step of c.steps) expect(step).toMatch(/다\.$/);
        expect(c.methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of c.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const field of Object.values(mark)) {
            expect(field.length).toBeGreaterThan(10);
            if (displayWidth(field) >= 110) longMarks.push(field);
          }
        }
        for (const text of [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((m) => Object.values(m)),
        ]) {
          expect(text).not.toMatch(
            /undefined|Infinity|NaN|\$\$|[?？]|[①-⑳]|단계|(?:보자|하자|놓자|쓰자|합니다|해요)\.|선형독립|판별식|귀류법|미분|가우스/,
          );
          expect(josaFaults(text), text).toEqual([]);
          expect(bareNumbers(text), text).toEqual([]);
          const rest = text.replace(
            /\$([^$\n]+)\$/g,
            (formula, tex: string) => {
              math.add(tex);
              if (displayWidth(formula) > 52) widths.add(formula);
              return "";
            },
          );
          expect(rest, text).not.toMatch(/[$\\A-Za-z]/);
        }
      }
      for (const formula of math) {
        expect(
          formula.replace(/\\mathrm\{[A-Za-z]+\}|\\[a-zA-Z]+/g, ""),
        ).not.toMatch(/[A-Za-z]/);
        katex.renderToString(formula, {
          strict: "error",
          throwOnError: true,
          trust: false,
        });
      }
      expect.soft([...widths]).toEqual([]);
      expect.soft(longMarks).toEqual([]);
      expect.soft(tall).toEqual([]);
    });
  });

const mathOf = (s: string) =>
  [...plain(s).matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const nums = (s: string) => [...s.matchAll(/-?\d+/g)].map((m) => Number(m[0]));
function span(lo: number, hi: number) {
  return Array.from({ length: hi - lo + 1 }, (_, i) => i + lo);
}

// Use the original positive square roots, never the author's transformed
// inequality. Guard the small band used only to absorb rounding at equality.
function compare(a: number, op: string, b: number) {
  const dx = a - b;
  if (Math.abs(dx) < 1e-10) return op === "\\ge" || op === "\\le";
  return op === ">" || op === "\\ge" ? dx > 0 : dx < 0;
}

function unpackIntervals(s: string) {
  return mathOf(s).flatMap((part) => {
    const [a, b] = nums(part);
    return span(a, b ?? a);
  });
}

function at(ending: string) {
  const f = families.find((f) => f.id === `reasoning-m3-${ending}`);
  if (!f) throw Error(ending);
  return f;
}

it("원래 합과 잘못 바꾼 합을 정수마다 비교하고 등호, 근호 안의 영과 범위 밖을 구별한다", () => {
  const family = at("sum-boundary");
  const ratios = new Set<number>();
  const boundaries = new Set<string>();
  for (const c of family.cases) {
    const [expr] = mathOf(c.content);
    const [, a, shift, k, b, op, t] =
      /^\\sqrt\{(\d*)x([+-]\d+)?\}\+\\sqrt\{(\d+)-(\d*)x\}(.+?)\\sqrt\{(\d+)\}$/.exec(
        expr,
      )!;
    expect(a).toBe(b);
    const p = Number(a || 1),
      h = Number(shift || 0);
    expect(c.parameters).toEqual({ p, h, k: +k, sign: op, t: +t });
    ratios.add(+t / (+k + h));
    const all = span(-99, 99);
    const [real, wrong] = c.answer.split("이고 잘못 바꾸면 ");
    const good: number[] = [],
      bad: number[] = [],
      equal: number[] = [];
    for (const x of all) {
      const u = p * x + h,
        v = +k - p * x;
      if (u < 0 || v < 0) continue;
      const lhs = Math.sqrt(u) + Math.sqrt(v);
      if (compare(lhs, op, Math.sqrt(+t))) good.push(x);
      if (compare(Math.sqrt(u + v), op, Math.sqrt(+t))) bad.push(x);
      if (Math.abs(lhs - Math.sqrt(+t)) < 1e-10) equal.push(x);
      if (!u || !v) expect(good.includes(x)).toBe(bad.includes(x));
    }
    expect(unpackIntervals(real)).toEqual(good);
    expect(unpackIntervals(wrong)).toEqual(bad);
    expect(good).not.toEqual(bad);
    // Removing integrality includes genuine fractional solutions.
    expect(
      all.some((j) => {
        const x = j + 0.5,
          u = p * x + h,
          v = +k - p * x;
        return (
          u >= 0 &&
          v >= 0 &&
          compare(Math.sqrt(u) + Math.sqrt(v), op, Math.sqrt(+t))
        );
      }),
    ).toBe(true);
    if (equal.length) {
      boundaries.add(op);
      const other = (
        { ">": "\\ge", "<": "\\le", "\\ge": ">", "\\le": "<" } as Record<
          string,
          string
        >
      )[op];
      const swapped = family.solve(c.content.replace(op, other));
      const second = unpackIntervals(swapped.split("이고 잘못 바꾸면 ")[0]);
      expect(
        all.filter((i) => good.includes(i) !== second.includes(i)),
      ).toEqual(equal);
    }
    // Removing either summand, while keeping the other, changes the set.
    for (const side of [0, 1])
      expect(
        all.filter((x) => {
          const u = p * x + h,
            v = +k - p * x;
          return (
            u >= 0 &&
            v >= 0 &&
            compare(Math.sqrt(side ? u : v), op, Math.sqrt(+t))
          );
        }),
      ).not.toEqual(good);
  }
  expect(boundaries.size).toBe(4);
  expect(ratios.size).toBe(family.cases.length);
  expect(() =>
    family.solve(family.cases[0].content.replace("15-", "15+")),
  ).toThrow();
});

it("끈은 온전한 조각을 하나씩 놓아 세고, 각 조건을 빼면 실제 반례가 생긴다", () => {
  const family = at("offcuts");
  const ratios = new Set<number>();
  const ties = new Set<string>();
  for (const row of family.cases) {
    const [one, two, , , test] = mathOf(row.content);
    const [a] = nums(one);
    const [m, b] = two.startsWith("\\sqrt") ? [1, ...nums(two)] : nums(two);
    const [, q, sign, mult] = /^(\d+)r(.+?)(\d*)\\sqrt n$/.exec(test)!;
    const p = Number(mult || 1),
      B = m * m * b;
    expect(row.parameters).toEqual({ a, m, b, q: +q, sign, p });
    ratios.add(B / a);
    const second = (n: number) => {
      let count = 0;
      while ((count + 1) ** 2 * n <= B) count++;
      const r = m * Math.sqrt(b) - count * Math.sqrt(n);
      return { count, accept: compare(+q * r, sign, p * Math.sqrt(n)) };
    };
    const possible: number[][] = [];
    const missing = [false, false, false];
    for (let n = 1; n <= a; n++) {
      let x = 1;
      while (x * x * n < a) x++;
      const first = x * x * n === a;
      const { count, accept } = second(n);
      if (first && accept) possible.push([n, count]);
      if (first && !accept) missing[0] = true;
      if (!first && accept) missing[1] = true;
      if (first && +q * +q * B === (+q * count + p) ** 2 * n) {
        ties.add(sign);
        expect(accept).toBe(sign.length > 1);
      }
    }
    for (let x = 2; x <= 100; x++) {
      if (a % (x * x) === 0) continue;
      // Length √a/x gives x full pieces even for nonintegral n.
      const y = Math.floor(m * Math.sqrt(b / a) * x + 1e-11);
      if (
        compare(
          +q * (m * Math.sqrt(b) - (y * Math.sqrt(a)) / x),
          sign,
          (p * Math.sqrt(a)) / x,
        )
      )
        missing[2] = true;
    }
    expect(missing, row.content).toEqual([true, true, true]);
    expect(mathOf(row.answer).map(nums)).toEqual(possible);
    expect(possible.length).toBeGreaterThanOrEqual(2);
    const flipped = (
      { ">": "\\le", "<": "\\ge", "\\ge": "<", "\\le": ">" } as Record<
        string,
        string
      >
    )[sign];
    const other = family.solve(row.content.replace(sign, flipped));
    const remaining = mathOf(other).map((s) => nums(s)[0]);
    expect(remaining).toEqual(
      span(1, a).filter(
        (n) => Number.isInteger(Math.sqrt(a / n)) && !second(n).accept,
      ),
    );
  }
  expect(ties.size).toBe(4);
  expect(ratios.size).toBe(family.cases.length);
});

function positiveTerm(expression: string) {
  if (!expression.includes("\\sqrt")) return Number(expression);
  const [, k, r] = /^(\d*)\\sqrt\{(\d+)\}$/.exec(expression)!;
  return Number(k || 1) * Math.sqrt(+r);
}
const lengthParts = (expression: string) => {
  if (!expression.includes("\\sqrt")) return [Number(expression), 1];
  return expression.startsWith("\\sqrt")
    ? [1, ...nums(expression)]
    : nums(expression);
};

it("실제 외곽 길이를 양쪽 배치에서 직접 재며 맞댄 변, 길이, 증가량을 따로 바꾼다", () => {
  const family = at("joined-square");
  const shapes = new Set<number>();
  for (const row of family.cases) {
    const [width, height, gain] = mathOf(row.content);
    const [w, u] = lengthParts(width),
      [h, v] = lengthParts(height),
      [k, t] = lengthParts(gain);
    const whole = row.content.includes("전부");
    expect(row.parameters).toEqual({ w, u, h, v, k, t, whole });
    const a = positiveTerm(width),
      b = positiveTerm(height),
      d = positiveTerm(gain);
    shapes.add(Math.max(w * w * u, h * h * v) / Math.min(w * w * u, h * h * v));
    // Only the exposed parts of the two contacting edges contribute.
    // The outer length is strictly increasing (slope at least 2).
    function assemble(
      width: number,
      height: number,
      add: number,
      full: boolean,
    ) {
      return [width, height].map((side, i) => {
        let left = 0,
          right = add;
        const edge = (x: number) => {
          const overlap = Math.min(x, side) * (full ? 1 : 0.5);
          return (
            3 * x +
            (x - overlap) +
            (side - overlap) +
            side +
            2 * (i ? width : height)
          );
        };
        const target = 2 * (width + height) + add;
        for (let j = 0; j < 65; j++) {
          const m = (left + right) / 2;
          if (edge(m) > target) right = m;
          else left = m;
        }
        expect(edge(left)).toBeCloseTo(target, 10);
        return width * height + left * left;
      });
    }
    const computed = assemble(a, b, d, whole);
    const printed = mathOf(row.answer).map((s) =>
      s
        .split("+")
        .map(positiveTerm)
        .reduce((x, y) => x + y),
    );
    expect(printed.length).toBe(2);
    expect(printed[0]).not.toBeCloseTo(printed[1], 8);
    for (const i of [0, 1]) expect(printed[i]).toBeCloseTo(computed[i], 9);
    for (const alternative of [
      assemble(a + 1, b, d, whole),
      assemble(a, b + 1, d, whole),
      assemble(a, b, d + 1, whole),
      assemble(a, b, d, !whole),
    ])
      for (const i of [0, 1])
        expect(alternative[i]).not.toBeCloseTo(printed[i], 8);
    expect(
      family.solve(
        row.content.replace(whole ? "전부" : "절반", whole ? "절반" : "전부"),
      ),
    ).not.toBe(row.answer);
    expect(() =>
      family.solve(row.content.replace("짧은 쪽", "긴 쪽")),
    ).toThrow();
  }
  expect(shapes.size).toBe(family.cases.length);
});

function readNumber(expr: string) {
  const [a, b = 1] = nums(expr);
  return expr.startsWith("-\\frac") ? -a / b : a / b;
}

it("분수의 두 항을 따로 계산해 유리수 후보의 분자와 분모를 전수 대입한다", () => {
  const family = at("rational-quotient");
  const structures = new Set<string>();
  const counts = new Set<number>();
  for (const row of family.cases) {
    const [, equation] = mathOf(row.content);
    const [p, q, r, s] = [...equation.matchAll(/\\sqrt\{(\d+)\}/g)].map(
      (m) => +m[1],
    );
    const [a, b] = [...equation.matchAll(/x([+-]\d+)?/g)].map((m) =>
      Number(m[1] || 0),
    );
    const operators = [...equation.matchAll(/\}([+-])/g)].map((m) => m[1]);
    const left = operators[0],
      right = operators[1];
    expect(row.parameters).toEqual({ a, p, op: left, q, r, sign: right, b, s });
    structures.add(`${a - b}/${((left === right ? 1 : -1) * q * r) / (p * s)}`);
    const raw = (x: number, values = [a, p, q, r, b, s]) => {
      const [h, u, v, w, j, z] = values;
      return (
        ((x + h) * Math.sqrt(u) + (left === "+" ? 1 : -1) * Math.sqrt(v)) /
        (Math.sqrt(w) + (right === "+" ? 1 : -1) * (x + j) * Math.sqrt(z))
      );
    };
    // The rational part gives y=(x+a)√(p/r), so its denominator
    // divides √(r/p). The other part bounds |(x+a)(x+b)| by 10.
    expect(Number.isInteger(Math.sqrt(r / p))).toBe(true);
    expect(Math.sqrt(r / p)).toBeLessThanOrEqual(6);
    expect(Math.sqrt((q * r) / (p * s))).toBeLessThanOrEqual(10);
    expect(Math.max(Math.abs(a), Math.abs(b))).toBeLessThanOrEqual(10);
    const matches: number[][] = [];
    for (const x of span(-24, 24)) {
      const value = raw(x);
      for (let den = 1; den <= 6; den++)
        if (Math.abs(den * value - Math.round(den * value)) < 1e-10) {
          matches.push([x, Math.round(den * value) / den]);
          break;
        }
    }
    counts.add(matches.length);
    const printed = mathOf(row.answer).map((s) =>
      s.slice(1, -1).split(",").map(readNumber),
    );
    expect(printed).toEqual(matches);
    for (const [x, y] of matches) {
      expect(raw(x)).toBeCloseTo(y, 10);
      for (const index of span(0, 5)) {
        const changed = [a, p, q, r, b, s];
        changed[index]++;
        expect(raw(x, changed)).not.toBeCloseTo(y, 8);
      }
    }
    // Dropping x's integer requirement allows y = 0 via an irrational x.
    const nonInteger = -a + (left === "+" ? -1 : 1) * Math.sqrt(q / p);
    expect(Number.isInteger(nonInteger)).toBe(false);
    expect(raw(nonInteger)).toBeCloseTo(0, 8);
    // A translation changes every x but no y. This new prompt was never generated.
    const alt = row.content.replace(
      /(?:\(\\mathrm\{x\}([+-]\d+)\)|\\mathrm\{x\})(?=\\sqrt)/g,
      (_, s) => {
        const d = Number(s || 0) + 2;
        return d ? `(\\mathrm{x}${d > 0 ? "+" : ""}${d})` : "\\mathrm{x}";
      },
    );
    const shifted = mathOf(family.solve(alt)).map((s) =>
      s.slice(1, -1).split(",").map(readNumber),
    );
    expect(shifted).toEqual(matches.map(([x, y]) => [x - 2, y]));
  }
  expect(counts).toEqual(new Set([1, 2]));
  expect(structures.size).toBe(family.cases.length);
});
