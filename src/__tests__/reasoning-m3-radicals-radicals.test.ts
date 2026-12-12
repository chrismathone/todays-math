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

// The common numeric particle checker skips radicals and ordered pairs.
// In both the closing brace is silent and the last number is read aloud.
function checkParticles(line: string) {
  for (const [, formula, p] of plain(line).matchAll(
    /\$([^$]+)\$(으로|로|은|는|이|가|을|를|과|와)(?![가-힣])/g,
  )) {
    const digits = /(?:\\sqrt\{(\d+)\}|,(-?\d+)\))$/.exec(formula);
    if (!digits) continue;
    const last = (digits[1] || digits[2]).at(-1)!;
    if (p === "로" || p === "으로")
      expect(p === "으로", line).toBe("036".includes(last));
    else expect("은이을과".includes(p), line).toBe(!"2459".includes(last));
  }
}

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
  for (const level of ["심화중", "심화상"] as const) {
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
          checkParticles(text);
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

it("합이 같은 근호의 모든 자연수 짝, 동합 반례, 절댓값의 부호를 원식에서 확인한다", () => {
  const family = at("equal-sums");
  const orientations = new Set<string>();
  for (const row of family.cases) {
    const [, original] = mathOf(row.content);
    const [p, q, r, s, a, b] =
      /^\\sqrt\{(\d*)x\+(\d*)y\}\+\\sqrt\{\|(\d*)x-(\d*)y\|\}=\\sqrt\{(\d+)\}\+\\sqrt\{(\d+)\}$/
        .exec(original)!
        .slice(1)
        .map((t) => Number(t || 1));
    expect(row.parameters).toEqual({ p, q, r, s, a, b });
    expect(Number.isInteger(Math.sqrt(a * b))).toBe(false);
    const equation = (
      x: number,
      y: number,
      [i, j, k, l, u, v] = [p, q, r, s, a, b],
    ) =>
      Math.abs(
        Math.sqrt(i * x + j * y) +
          Math.sqrt(Math.abs(k * x - l * y)) -
          Math.sqrt(u) -
          Math.sqrt(v),
      ) < 1e-10;
    const enumerate = (first: number, last: number) => {
      const pairs: number[][] = [];
      const bound = Math.ceil((Math.sqrt(first) + Math.sqrt(last)) ** 2);
      for (let x = 1; x <= bound; x++)
        for (let y = 1; y <= bound; y++) {
          if (equation(x, y, [p, q, r, s, first, last])) pairs.push([x, y]);
        }
      return pairs;
    };
    const pairs = enumerate(a, b);
    expect(mathOf(row.answer).map(nums)).toEqual(pairs);
    expect(pairs.length).toBeGreaterThanOrEqual(2);
    const example = row.steps.find(
      (t) => t.includes("반례") || t.includes("합만 같아서는"),
    )!;
    const [x, y, u, v] = plain(example)
      .match(/\(\d+,\d+\)/g)!
      .flatMap(nums);
    expect(u).toBe(p * x + q * y);
    expect(v).toBe(Math.abs(r * x - s * y));
    expect(u + v).toBe(a + b);
    expect(u * v).not.toBe(a * b);
    expect(equation(x, y)).toBe(false);
    for (const [x, y] of pairs) {
      orientations.add(
        `${p * x + q * y === a ? "작은 수" : "큰 수"} ${Math.sign(r * x - s * y)}`,
      );
    }
    // Removing either term in either linear form, or one root on the
    // right, loses a printed answer. Omitting |·| loses a negative z.
    for (let j = 0; j < 6; j++) {
      const change = [p, q, r, s, a, b];
      change[j] = 0;
      expect(pairs.some(([x, y]) => !equation(x, y, change))).toBe(true);
    }
    expect(pairs.some(([x, y]) => r * x < s * y)).toBe(true);
    // Removing integrality gives a solution right on z = 0.
    const scale = (Math.sqrt(a) + Math.sqrt(b)) ** 2 / (p * s + q * r);
    expect(Number.isInteger(s * scale)).toBe(false);
    expect(Math.sqrt((p * s + q * r) * scale)).toBeCloseTo(
      Math.sqrt(a) + Math.sqrt(b),
      10,
    );
    const shifted = row.content.replace(
      `=\\sqrt{${a}}+\\sqrt{${b}}`,
      `=\\sqrt{${2 * a}}+\\sqrt{${2 * b}}`,
    );
    const more = mathOf(family.solve(shifted)).map(nums);
    expect(more).toEqual(enumerate(2 * a, 2 * b));
    expect(more).not.toEqual(pairs);
  }
  expect(orientations.size).toBe(4);
});

it("대각선과 각 타일 내부의 교집합을 직접 검사해 길이·방향·장수·넓이의 필요성을 가린다", () => {
  const family = at("diagonal-tiles");
  const relations = new Set<string>();
  const counts = new Map<string, number>();
  // At time t the diagonal is at (mt, nt). The two open time intervals
  // must overlap: merely touching a corner must not count the tile.
  function countInside(m: number, n: number) {
    const key = `${m},${n}`;
    if (counts.has(key)) return counts.get(key)!;
    let total = 0;
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        if (i * n < (j + 1) * m && j * m < (i + 1) * n) total++;
      }
    counts.set(key, total);
    return total;
  }
  expect(countInside(6, 6)).toBe(6);
  expect(countInside(2, 3)).toBe(4);
  for (const row of family.cases) {
    const printed = mathOf(row.content);
    const area = Number(printed[0]),
      count = Number(printed.at(-1));
    const [scale, d] = lengthParts(printed.at(-2)!);
    const longer = row.content.includes("만큼 길다.");
    const k = longer ? scale : -scale;
    const a = Number(/가로 길이의 \$(\d+)\$배/.exec(row.content)?.[1] || 1);
    const b = Number(/세로 길이의 \$(\d+)\$배/.exec(row.content)?.[1] || 1);
    expect(row.parameters).toEqual({ area, a, b, k, d, count });
    const distance = k * Math.sqrt(d);
    const matches = (m: number, n: number) =>
      Math.abs((a * m - b * n) * Math.sqrt(area) - distance) < 1e-10;
    relations.add(
      `${a}/${b}/${Math.round(distance / Math.sqrt(area))}/${count}`,
    );
    const all = (num: number) => {
      const result: number[][] = [];
      for (let m = 1; m <= num; m++)
        for (let n = 1; n <= num; n++)
          if (countInside(m, n) === num) result.push([m, n]);
      return result;
    };
    const candidate = all(count);
    const answer = candidate.filter(([m, n]) => matches(m, n));
    expect(mathOf(row.answer).map(nums)).toEqual(answer);
    expect(answer.length).toBeGreaterThanOrEqual(2);
    const reverse = candidate.filter(
      ([m, n]) =>
        Math.abs((a * m - b * n) * Math.sqrt(area) + distance) < 1e-10,
    );
    expect(reverse.length, row.content).toBeGreaterThan(0);
    const swapped = row.content.replace(
      longer ? "길다." : "짧다.",
      longer ? "짧다." : "길다.",
    );
    expect(mathOf(family.solve(swapped)).map(nums)).toEqual(reverse);
    const [w, h] = candidate.find(
      ([m, n]) => (a * m - b * n) * k > 0 && !matches(m, n),
    )!;
    // Same diagonal count and sign become possible for a different
    // side length, or for a different magnitude of the length gap.
    const otherSide = distance / (a * w - b * h);
    expect(otherSide).toBeGreaterThan(0);
    expect(otherSide ** 2).not.toBeCloseTo(area, 8);
    expect((a * w - b * h) * Math.sqrt(area)).not.toBeCloseTo(distance, 8);
    const [m, n] = answer[0];
    let increment = 1;
    while (countInside(m + increment * b, n + increment * a) === count)
      increment++;
    expect(matches(m + increment * b, n + increment * a)).toBe(true);
    const next = countInside(m + increment * b, n + increment * a);
    const other = row.content.replace(`$${count}$장`, `$${next}$장`);
    expect(mathOf(family.solve(other)).map(nums)).toEqual(
      all(next).filter(([x, y]) => matches(x, y)),
    );
    expect(() =>
      family.solve(row.content.replace("내부를", "꼭짓점을")),
    ).toThrow();
  }
  expect(relations.size).toBe(family.cases.length);
});

it("실제로 두 수를 나열하여 모든 이웃한 쌍의 합을 제곱하고 연속 한도를 바꾼 답까지 확인한다", () => {
  const family = at("neighbour-squares");
  const relations = new Set<string>();
  for (const row of family.cases) {
    const [first, second, limit, goal] = mathOf(row.content);
    const [c, d] = lengthParts(first.slice(2)),
      [cf, g] = lengthParts(second.replace(/^b=-?/, ""));
    const f = second.includes("-") ? -cf : cf;
    const [, r, op, mult, base] = /^(\d+)([+-])(\d*)\\sqrt\{(\d+)\}$/.exec(
      goal,
    )!;
    const h = Number(limit),
      total = +r,
      k = Number(mult || 1) * (op === "-" ? -1 : 1),
      s = +base;
    expect(row.parameters).toEqual({ c, d, f, g, h, total, k, s });
    const a = c * Math.sqrt(d),
      b = f * Math.sqrt(g),
      wanted = total + k * Math.sqrt(s);
    const aa = Math.round(a ** 2),
      bb = Math.round(b ** 2);
    relations.add(`${aa / bb}/${total / aa}/${(k ** 2 * s) / (aa * bb)}/${h}`);
    expect(Number.isInteger(Math.sqrt(aa * bb))).toBe(false);
    // Each positive integer contribution is at least this much.
    // The remaining parts are irrational multiples of the same root.
    const max = 1 + Math.floor(total / Math.min(4 * aa, 4 * bb, aa + bb));
    const within = new Set<string>(),
      five = new Set<string>();
    const rationalOnly = new Set<string>(),
      radicalOnly = new Set<string>();
    // No memoisation, pair-count equation, run composition or solution
    // helper. Form each actual word, evaluating its original real sum.
    function visit(
      i: number,
      j: number,
      last: number,
      run: number,
      peak: number,
      sum: number,
      ordinary: number,
    ) {
      const passes = Math.abs(sum - wanted) < 1e-9;
      if (passes && peak <= 5) five.add(`${i},${j}`);
      if (peak <= h) {
        if (passes) within.add(`${i},${j}`);
        else if (ordinary === total) rationalOnly.add(`${i},${j}`);
        else if (Math.abs(sum - ordinary - k * Math.sqrt(s)) < 1e-9)
          radicalOnly.add(`${i},${j}`);
      }
      if (i + j >= max || ordinary > total) return;
      for (const value of [a, b]) {
        const repeats = value === last ? run + 1 : 1;
        if (repeats > 5) continue;
        const pair = (last + value) ** 2;
        const part = last === value ? pair : (pair + (last - value) ** 2) / 2;
        visit(
          i + Number(value === a),
          j + Number(value === b),
          value,
          repeats,
          Math.max(peak, repeats),
          sum + pair,
          ordinary + Math.round(part),
        );
      }
    }
    visit(1, 0, a, 1, 1, 0, 0);
    visit(0, 1, b, 1, 1, 0, 0);
    const pairs = (keys: Set<string>) =>
      [...keys].map(nums).sort(([i, j], [p, q]) => i - p || j - q);
    expect(mathOf(row.answer).map(nums)).toEqual(pairs(within));
    for (const relaxed of [five, rationalOnly, radicalOnly])
      expect(
        [...relaxed].some((key) => !within.has(key)),
        row.content,
      ).toBe(true);
    const relaxed = row.content.replace(`$${h}$번`, "$5$번");
    expect(mathOf(family.solve(relaxed)).map(nums)).toEqual(pairs(five));
    const signChange = row.content.replace(
      goal,
      goal.replace(op, op === "-" ? "+" : "-"),
    );
    expect(() => family.solve(signChange)).toThrow();
    const switched = signChange.replace(
      /\\mathrm\{b\}=-?/,
      `\\mathrm{b}=${f > 0 ? "-" : ""}`,
    );
    expect(family.solve(switched)).toBe(row.answer);
    expect(() =>
      family.solve(row.content.replace("합을 제곱", "차를 제곱")),
    ).toThrow();
  }
  expect(relations.size).toBe(family.cases.length);
});

it("반례는 앞의 합만 자연수의 양의 제곱근인 경우로 한정하고 네 가지 참·거짓 조합을 전부 만든다", () => {
  const family = at("root-counterexamples");
  const structures = new Set<string>();
  const isRoot = (x: number, y: number) => {
    const square = (Math.sqrt(x) + Math.sqrt(y)) ** 2;
    const gap = Math.abs(square - Math.round(square));
    if (gap > 1e-9 && gap < 1e-6)
      throw Error("정수 판정의 오차 범위가 충분하지 않습니다.");
    return gap < 1e-9;
  };
  for (const row of family.cases) {
    const [, first, second] = mathOf(row.content);
    const terms = (s: string) =>
      [...s.matchAll(/\\sqrt\{(\d*)n([+-]\d+)?\}/g)].map(([, m, t]) => [
        Number(m || 1),
        Number(t || 0),
      ]);
    const [[l, zero], [same, d]] = terms(first),
      [[a, b], [c, e]] = terms(second);
    expect(zero).toBe(0);
    expect(l).toBe(same);
    expect(row.parameters).toEqual({ l, d, a, b, c, e });
    structures.add(`${d / l}/${a / c}/${b / a}/${e / c}`);
    const truth = new Set<string>();
    const premise: number[] = [],
      failures: number[] = [];
    // Beyond d², the square of this first sum lies strictly between
    // 4ln + 2d − 1 and 4ln + 2d: the missing part is
    // (√(ln+d)−√(ln))² = d²/(√(ln+d)+√(ln))² < 1.
    const range = span(1, d * d + 1);
    for (const n of range) {
      const left = isRoot(l * n, l * n + d),
        right = isRoot(a * n + b, c * n + e);
      truth.add(`${left}/${right}`);
      if (left) premise.push(n);
      if (left && !right) failures.push(n);
    }
    expect(truth.size).toBe(4);
    expect(nums(row.answer)).toEqual(failures);
    const shown = row.steps.filter((t) => plain(t).startsWith("$n="));
    expect(shown.map((t) => nums(t)[0])).toEqual(premise);
    for (const entry of shown) {
      const [n] = nums(entry);
      const [, , u] = mathOf(entry);
      expect(plain(entry)).toContain(`a=\\sqrt{${l * n}}+\\sqrt{${l * n + d}}`);
      if (failures.includes(n)) {
        expect(u).toContain(`\\frac{${a * n + b}}{${c * n + e}}`);
        const [lo, z, hi] = [...mathOf(entry)[3].matchAll(/(?:^|<)(\d+)/g)].map(
          (m) => +m[1],
        );
        expect(lo ** 2).toBeLessThan(z);
        expect(hi).toBe(lo + 1);
        expect(hi ** 2).toBeGreaterThan(z);
      } else expect(u).toContain(`b=\\sqrt{${a * n + b}}+\\sqrt{${c * n + e}}`);
    }
    // Deleting any explicit coefficient or translation changes the answer.
    for (const i of [0, 1, 2, 3, 4, 5]) {
      const givens = [l, d, a, b, c, e];
      if (givens[i] === (i % 2 ? 0 : 1)) continue;
      givens[i] = i % 2 ? 0 : 1;
      const [m, add, p, t, r, s] = givens;
      if (p + t <= 0 || r + s <= 0) continue;
      expect(
        range.filter(
          (n) => isRoot(m * n, m * n + add) && !isRoot(p * n + t, r * n + s),
        ),
      ).not.toEqual(failures);
    }
    // A nonintegral n can make the first squared sum the integer w.
    expect(
      span(d + 1, d + 150).some((w) => {
        const n = (w - d) ** 2 / (4 * l * w);
        return (
          n > 1 &&
          !Number.isInteger(n) &&
          isRoot(l * n, l * n + d) &&
          !isRoot(a * n + b, c * n + e)
        );
      }),
    ).toBe(true);
    const newQuestion = row.content.replace(
      /(\\mathrm\{n\})(?:\+\d+)?\}\$이다\./,
      `$1+${e + 1}}$이다.`,
    );
    expect(nums(family.solve(newQuestion))).toEqual(premise);
    expect(() => family.solve(row.content.replace("반례", "예"))).toThrow();
  }
  expect(structures.size).toBe(family.cases.length);
});
