import katex from "katex";
import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import scripts from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { m3DepthFamilies } from "@/lib/examStudy/families/reasoning/m3Depth";
import { m3MediumFamilies } from "@/lib/examStudy/families/reasoning/m3Medium";
import {
  m3RealsAnchors,
  m3RealsFamilies,
} from "@/lib/examStudy/families/reasoning/m3Reals";
import { displayWidth } from "@/lib/math/displayWidth";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";

const family = (id: string) =>
  m3RealsFamilies.find((f) => f.id === `reasoning-m3-${id}`)!;
const math = (text: string) =>
  [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const terms: Record<string, string> = {
  "m3-01-02-c3": "실수",
  "m3-01-02-c4": "양의 실수",
  "m3-01-02-c5": "음의 실수",
  "m3-01-02-c7": "실수의 분류",
  "m3-01-02-c8": "실수의 대소 관계",
  "m3-01-02-c9": "제곱근표",
};

it("교재와 대본의 같은 차시에서 실제 용어를 확인하고 수치만 바뀐 발문을 막는다", () => {
  const registered = [...m3DepthFamilies, ...m3MediumFamilies];
  const lesson = scripts.find((t) => t.title === "무리수와 실수")!;
  const shape = (s: string) =>
    s
      .replace(/\d+(?:\.\d+)?/g, "#")
      .replace(/\$(은|는|과|와|이|가|을|를)(?![가-힣])/g, "$")
      .replace(/\s+/g, "");
  const seen = new Set(
    registered.flatMap((f) => f.cases.map((c) => shape(c.content))),
  );
  const ids = new Set(registered.map((f) => f.id));
  expect(Object.keys(m3RealsAnchors).sort()).toEqual(
    m3RealsFamilies.map((f) => f.id).sort(),
  );
  for (const f of m3RealsFamilies) {
    expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
    expect(ids.has(f.id)).toBe(false);
    ids.add(f.id);
    expect([f.grade, f.section]).toEqual([
      "중3",
      lesson.sectionKey.split("::").at(-1),
    ]);
    const anchors = m3RealsAnchors[f.id];
    expect([1, 2]).toContain(anchors.length);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const id of anchors) {
      expect(lesson.conceptIds).toContain(id);
      expect(terms[id]).toBeTruthy();
      expect(bank.concepts.find((t) => t.id === id)).toMatchObject({
        section: lesson.sectionKey,
        term: terms[id],
      });
    }
    for (const c of f.cases) {
      expect(seen.has(shape(c.content)), c.content).toBe(false);
      seen.add(shape(c.content));
    }
  }
});

for (const f of m3RealsFamilies)
  describe(f.title, () => {
    it("모든 조건을 순환시키며 이웃한 갈래와 답의 중복 및 쏠림을 검사한다", () => {
      expect(f.cases.length).toBeGreaterThanOrEqual(12);
      const adapter = createReasoningFamily(f);
      for (const key of ["branch", "answer"] as const) {
        const freq = new Map<string, number>();
        for (const c of f.cases) freq.set(c[key], 1 + (freq.get(c[key]) ?? 0));
        expect(Math.max(...freq.values()) * 2).toBeLessThanOrEqual(
          f.cases.length,
        );
      }
      const cycle = f.cases.map((_, i) => {
        const item = adapter.generate(-7, i);
        return f.cases.find(
          (c) =>
            JSON.stringify(c.parameters) === JSON.stringify(item.parameters),
        )!;
      });
      expect(new Set(cycle).size).toBe(f.cases.length);
      expect(new Set(cycle.map((c) => JSON.stringify(c.methods))).size).toBe(
        f.cases.length,
      );
      for (const [index, c] of cycle.entries()) {
        const next = cycle[(index + 1) % cycle.length];
        expect(c.branch).toMatch(/^[가-힣 ]+$/);
        expect(c.branch).not.toEqual(next.branch);
        expect(c.answer).not.toEqual(next.answer);
      }
    });

    it("원문을 전수 검산하고 한 글자 훼손과 본문 밖의 정보도 거부한다", () => {
      const adapter = createReasoningFamily(f);
      for (const [index, c] of f.cases.entries()) {
        expect(f.solve(c.content), c.content).toBe(c.answer);
        expect(f.solve(c.content.replace(/ /g, "\n"))).toBe(c.answer);
        for (let i = 0; i < c.content.length; i++) {
          const bad = c.content.slice(0, i) + "※" + c.content.slice(i + 1);
          try {
            f.solve(bad);
          } catch {
            continue;
          }
          throw Error(bad);
        }
        for (const bad of [
          c.content.slice(1),
          c.content + "\n",
          c.content + " 단, 영은 제외한다.",
          c.content.replace(/\d+/, "0001"),
          c.content.replace(/\d+/, "999999999"),
        ])
          expect(() => f.solve(bad), bad).toThrow();
        expect(() => f.solve(c.content, { version: 2 })).toThrow();
        const item = adapter.generate(0, index);
        const verified = verifyDraft(adapter, item);
        expect(verified.errors, item.content).toEqual([]);
        expect(verified.valid).toBe(true);
        expect(verified.checks).toEqual(
          expect.arrayContaining(["independent-solution", "native-rubric"]),
        );
        const rubric = structuredClone(item.rubric!);
        rubric.criteria[0].errors = ["근거가 다르다."];
        for (const mutation of [
          { content: item.content + "." },
          { parameters: { ...item.parameters, answer: c.answer } },
          { solution: item.solution.split("\n").slice(1).join("\n") },
          { answer: item.answer + "." },
          { rubric },
          { figureSpec: { version: 2 } },
          { difficultyBasis: ["대입"] },
        ])
          expect(adapter.verify({ ...item, ...mutation }).valid).toBe(false);
      }
      const corrupt = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "틀린 결론" })),
      });
      expect(corrupt.verify(corrupt.generate(0, 0)).valid).toBe(false);
    });

    it("평서형 풀이, 채점 근거, 수식과 지면 폭을 전수 검사한다", () => {
      const errors = new Set<string>();
      for (const c of f.cases) {
        expect(proofreadReasoningCase(f, c).changes).toEqual([]);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        const px = estimateSolutionPx(c.steps.join("\n\n"));
        if (px >= JASEUP_MEASURED_PX.answerSolutionsFull)
          errors.add(`풀이 ${px} / ${c.content}`);
        for (const step of c.steps) expect(step, step).toMatch(/다\.$/);
        for (const mark of c.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const field of Object.values(mark)) {
            if (field.length < 11 || displayWidth(field) >= 110)
              errors.add(`채점 ${field}`);
          }
        }
        for (const text of [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((m) => Object.values(m)),
        ]) {
          expect(text).not.toMatch(
            /undefined|NaN|Infinity|\$\$|[?？]|[①-⑳]|\d+\s*단계|\\\\[a-zA-Z]|(?:해보자|하자|보자|놓자|쓰자)\./,
          );
          expect(bareNumbers(text), text).toEqual([]);
          for (const err of josaFaults(text)) errors.add(`조사 ${err}`);
          expect(text.split("$").length % 2).toBe(1);
          expect(text.replace(/\$[^$]+\$/g, "")).not.toMatch(/[a-zA-Z]/);
          for (const tex of math(text)) {
            expect(tex.replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(/[A-Z]/);
            const w = displayWidth(`$${tex}$`);
            if (w > 52) errors.add(`수식 ${w} / ${tex}`);
            katex.renderToString(tex, {
              strict: "error",
              throwOnError: true,
              trust: false,
            });
          }
        }
      }
      expect([...errors]).toEqual([]);
    });
  });

it("각 표의 양쪽 경계와 실제 근의 부호를 정수 제곱 비교로 다시 확인한다", () => {
  const f = family("rounded-signs");
  const effects = new Set<string>();
  for (const c of f.cases) {
    const [table, , , z] = math(c.content);
    const [p, q, x, y] = [...table.matchAll(/&(\d+(?:\.\d+)?)/g)].map((m) =>
      Number(m[1]),
    );
    const [, s1, ax, s2, by, tail] = /^z=(-?)(\d*)x([+-])(\d*)y([+-]\d+)$/.exec(
      z,
    )!;
    const a = (s1 ? -1 : 1) * Number(ax || 1),
      b = (s2 === "+" ? 1 : -1) * Number(by || 1),
      constant = +tail;
    expect(c.parameters).toEqual({ p, q, a, b, c: constant });
    for (const [row, cell] of [
      [p, x],
      [q, y],
    ]) {
      expect((20 * cell - 1) ** 2).toBeLessThanOrEqual(400 * row);
      expect((20 * cell + 1) ** 2).toBeGreaterThan(400 * row);
      const bad = c.content.replace(
        "&" + cell.toFixed(1),
        "&" + (cell + 0.1).toFixed(1),
      );
      expect(() => f.solve(bad)).toThrow();
    }
    // Enclose each true root between consecutive millionths by an
    // integer binary search. Even the closest case is strictly one-sided.
    const millionth = (n: number) => {
      let l = 0,
        r = 10000000;
      while (l + 1 < r) {
        const mid = Math.trunc((l + r) / 2);
        if (mid * mid <= n * 1e12) l = mid;
        else r = mid;
      }
      return l;
    };
    const direct = a * millionth(p) + b * millionth(q) + constant * 1e6;
    expect(Math.abs(direct)).toBeGreaterThan(Math.abs(a) + Math.abs(b));
    const center = Math.round(20 * (a * x + b * y + constant));
    const radius = Math.abs(a) + Math.abs(b);
    const left = a > 0 && b > 0 ? "\\le " : "<",
      right = a < 0 && b < 0 ? "\\le " : "<";
    expect(c.answer).toBe(
      `$${(center - radius) / 20}${left}z${right}${(center + radius) / 20}$, 실제로는 $z${direct > 0 ? ">" : "<"}0$`,
    );
    if (Math.abs(center) === radius)
      effects.add(c.answer.includes("\\le") ? "경계 포함" : "경계 제외");
    if (center * direct < 0) effects.add("부호 역전");
    if (!center) effects.add("영으로 보임");
    for (const variant of [
      z.replace("z=" + s1 + ax + "x", "z=" + (s1 ? "" : "-") + ax + "x"),
      z.replace(s2 + by + "y", (s2 === "+" ? "-" : "+") + by + "y"),
      z.replace(tail, String(-constant > 0 ? "+" : "") + -constant),
    ])
      expect(f.solve(c.content.replace(z, variant))).not.toBe(c.answer);
  }
  expect(effects.size).toBe(4);
});

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
function fraction(x: number, y: number) {
  const d = gcd(x, y);
  return y === d
    ? String(x / d)
    : `${x < 0 ? "-" : ""}\\frac{${Math.abs(x) / d}}{${y / d}}`;
}
const list = (items: readonly (string | number)[]) =>
  items.map((item) => `$${item}$`).join(", ");

it("기약분수를 하나씩 대입하여 어느 수가 정수인지와 부호가 하는 일을 검사한다", () => {
  const f = family("integer-slots");
  const parse = (expr: string) => {
    const [num, den] = expr.replaceAll(/[\\frac{}-]/g, "").split("x");
    return [+(num || 1), +(den || 1)];
  };
  const shapes = new Set<string>();
  for (const item of f.cases) {
    const [x, one, two, three, number] = math(item.content);
    expect(x).toBe("x");
    const [a, b] = parse(one),
      [c, d] = parse(two);
    const [, coeff, rs, rad] = /^(-?\d*)x([+-])\\sqrt\{(\d+)\}$/.exec(three)!;
    const k = coeff === "-" ? -1 : Number(coeff || 1),
      n = Number(rad);
    const positive = item.content.startsWith("양"),
      negativeCount = +number,
      radicalSign = rs === "+" ? 1 : -1;
    expect(item.parameters).toEqual({
      a,
      b,
      c,
      d,
      k,
      n,
      positive,
      negativeCount,
      radicalSign,
    });
    expect(Number.isInteger(Math.sqrt(n))).toBe(false);
    // For a reduced input i/j at least one integral value forces j|a or j|c.
    // Enumerate both signs well past the point where the surd changes sign.
    const valid: { x: number; tex: string }[] = [];
    const witnesses = new Set<string>();
    for (let j = 1; j <= Math.max(a, c); j++)
      for (let i = -20 * j; i <= 20 * j; i++) {
        if (!i || gcd(i, j) !== 1) continue;
        const integer1 = (i * a) % (j * b) === 0,
          integer2 = (i * c) % (j * d) === 0;
        const negative =
          Number(i < 0) +
          Number(i > 0) +
          Number((k * i) / j + radicalSign * Math.sqrt(n) < 0);
        const signOk = i > 0 === positive;
        if (integer1 !== integer2) {
          if (negative === negativeCount && signOk)
            valid.push({ x: i / j, tex: fraction(i, j) });
          if (negative !== negativeCount && signOk) witnesses.add("음수 개수");
          if (negative === negativeCount && !signOk) witnesses.add("처음 부호");
        } else if (integer1 && signOk && negative === negativeCount)
          witnesses.add("정수 중복");
      }
    expect(item.answer).toBe(
      list(valid.sort((l, r) => l.x - r.x).map((row) => row.tex)),
    );
    expect(valid.length).toBeGreaterThanOrEqual(2);
    expect(witnesses.size, item.content).toBe(3);
    const lo = Math.min(a * d, b * c),
      hi = Math.max(a * d, b * c);
    shapes.add(`${fraction(lo, hi)}:${valid.length}`);
    expect(() =>
      f.solve(item.content.replace("하나씩", "적어도 하나씩")),
    ).toThrow();
    expect(() =>
      f.solve(item.content.replace(`{${n}}$ 중`, "{9}$ 중")),
    ).toThrow();
    expect(
      f.solve(item.content.replace(`{${n}}$ 중`, "{251}$ 중")),
    ).not.toEqual(item.answer);
  }
  expect(shapes.size).toBe(f.cases.length);
});

function coefficients(expr: string) {
  const values = [0, 0, 0];
  for (const [, s, a, name] of expr.matchAll(/(-?)(\d*)([abc])/g))
    values["abc".indexOf(name)] = (s ? -1 : 1) * Number(a || 1);
  return values;
}

it("부호별 경계와 절댓값의 두 방향을 대조하고 각 순서와 세 등식을 하나씩 뺀 반례를 찾는다", () => {
  const f = family("sign-balance");
  const shapes = new Set<number>();
  for (const item of f.cases) {
    const [, s, t, w] = math(item.content);
    const [sum, total, value] = [s, t, w].map((z) => Number(z.split("=")[1]));
    const [p, q, r] = coefficients(w);
    expect(item.parameters).toEqual({ p, q, r, sum, total, value });
    shapes.add((p - q) / (r - q));
    // For a fixed sign pattern and choice of ±value, determinants of the
    // linear system are ±2 times a difference of two coefficients. Hence
    // all solutions occur on one of these integer grids, including ties.
    const divisors = new Set([
      1,
      2,
      3,
      4,
      5,
      ...[p - q, p - r, q - r].map((v) => 2 * Math.abs(v)),
    ]);
    const valid = new Map<number, string>();
    const missed = new Set<number>();
    for (const den of divisors) {
      const limit = total * den;
      for (let a = -limit; a <= limit; a++)
        for (let b = -limit; b <= limit; b++) {
          const last = limit - Math.abs(a) - Math.abs(b);
          // The sum or the absolute sum still holds after any single deletion.
          for (const c of [sum * den - a - b, last, -last]) {
            const checks = [
              a < b,
              b < c,
              a + b + c === sum * den,
              Math.abs(a) + Math.abs(b) + Math.abs(c) === limit,
              Math.abs(p * a + q * b + r * c) === value * den,
            ];
            const wrong = checks.indexOf(false);
            if (wrong === -1)
              valid.set(
                b / den,
                `$(${[a, b, c].map((v) => fraction(v, den)).join(",")})$`,
              );
            else if (checks.lastIndexOf(false) === wrong) missed.add(wrong);
          }
        }
    }
    expect([...missed].sort(), item.content).toEqual([0, 1, 2, 3, 4]);
    expect(
      [...valid]
        .sort(([l], [r]) => l - r)
        .map(([, triple]) => triple)
        .join(" 또는 "),
    ).toBe(item.answer);
    expect(() => f.solve(item.content.replace("a<b<c", "a\\le b<c"))).toThrow();
    expect(() => f.solve(item.content.replace("$|a|", "$a"))).toThrow();
  }
  expect(shapes.size).toBe(f.cases.length);
});

it("유리수가 되는 두 근호식의 대칭과 분모를 확인하고 한 조건만 만족하는 반례를 구한다", () => {
  const f = family("rational-product");
  for (const item of f.cases) {
    const [, linear, product] = math(item.content);
    const [, op, scale, rad] = /x([+-])(\d*)\\sqrt\{(\d+)\}/.exec(linear)!;
    const k = (op === "+" ? 1 : -1) * Number(scale || 1),
      n = +rad;
    const [[a, b], [c, d]] = [...product.matchAll(/(\d*)x([+-]\d+)?/g)].map(
      (m) => [Number(m[1] || 1), Number(m[2] || 0)],
    );
    expect(item.parameters).toEqual({ a, b, c, d, k, n });
    // Products at the conjugate inputs coincide only at the midpoint
    // of their two rational zeroes. Check both by the original factors.
    const u = -(b / a + d / c) / 2;
    const value = (x: number) => (a * x + b) * (c * x + d);
    const v = value(u - k * Math.sqrt(n));
    expect(value(u + k * Math.sqrt(n))).toBeCloseTo(v, 10);
    const den = 2 * a * c;
    const printedU = fraction(Math.round(u * den), den);
    const printedV = fraction(Math.round(v * den * den), den * den);
    const classify = (x: number) =>
      Math.abs(x - Math.round(x)) < 1e-10 ? "정수" : "정수가 아닌 유리수";
    expect(math(item.answer)).toEqual([
      `x=${printedU}${k > 0 ? "-" : "+"}${scale}\\sqrt{${n}}`,
      `u=${printedU}`,
      `v=${printedV}`,
    ]);
    expect(item.answer.replace(/\$[^$]+\$(?:은|는)?/g, "")).toBe(
      `,  ${classify(u)},  ${classify(v)}`,
    );
    // x=-b/a gives rational product alone. Moving the centre by a
    // rational step keeps u rational and destroys product rationality.
    expect(Math.abs(value(-b / a))).toBe(0);
    expect(Number.isInteger(Math.sqrt(n))).toBe(false);
    for (let j = -2 * den; j <= 2 * den; j++) {
      const t = u + j / den;
      expect(
        Math.abs(value(t - k * Math.sqrt(n)) - value(t + k * Math.sqrt(n))) <
          1e-9,
      ).toBe(j === 0);
    }
    const changed = item.content.replace(linear, () =>
      linear.replace(op, op === "+" ? "-" : "+"),
    );
    expect(f.solve(changed)).not.toBe(item.answer);
    expect(() => f.solve(item.content.replace(`{${n}}`, "{4}"))).toThrow();
    expect(() =>
      f.solve(item.content.replace("함께 유리수", "함께 무리수")),
    ).toThrow();
  }
});
