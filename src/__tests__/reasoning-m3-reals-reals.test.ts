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
import { compareFrac, evalTex } from "@/lib/middle/judge/texArith";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";

const family = (id: string) =>
  m3RealsFamilies.find((f) => f.id === `reasoning-m3-${id}`)!;
const math = (text: string) =>
  [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const terms: Record<string, string> = {
  "m3-01-02-c2": "무리수",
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
    const [table, , , z, , , target] = math(c.content);
    const [p, q, x, y] = [...table.matchAll(/&(\d+(?:\.\d+)?)/g)].map((m) =>
      Number(m[1]),
    );
    const [, s1, ax, s2, by, tail] = /^z=(-?)(\d*)x([+-])(\d*)y([+-]\d+)$/.exec(
      z,
    )!;
    const a = (s1 ? -1 : 1) * Number(ax || 1),
      b = (s2 === "+" ? 1 : -1) * Number(by || 1),
      constant = +tail;
    const [, shift, offset] = /^z(?:([+-]\d+)x([+-]\d+))?$/.exec(target)!;
    const h = Number(shift || 0),
      d = Number(offset || 0);
    expect(c.parameters).toEqual({
      p,
      q,
      a,
      b,
      c: constant,
      ...(h ? { h, d } : {}),
    });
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
    const direct =
      (a + h) * millionth(p) + b * millionth(q) + (constant + d) * 1e6;
    expect(Math.abs(direct)).toBeGreaterThan(Math.abs(a + h) + Math.abs(b));
    // Distinct signs (possibly zero) must be compatible with the same
    // printed cells. Otherwise the exact roots add no information.
    const possibleSigns = new Set<number>();
    for (let i = Math.round(x * 100) - 5; i < Math.round(x * 100) + 5; i++)
      for (let j = Math.round(y * 100) - 5; j < Math.round(y * 100) + 5; j++)
        possibleSigns.add(
          Math.sign((a + h) * i + b * j + (constant + d) * 100),
        );
    expect(possibleSigns.size, c.content).toBeGreaterThan(1);
    if (h) {
      const samples = [
        ...c.steps
          .join(" ")
          .matchAll(
            /\$\(x,y\)=\(([\d.]+),([\d.]+)\)\$이면 \$[^=]+=(-?[\d.]+)\$/g,
          ),
      ];
      expect(samples.length).toBe(2);
      for (const [, i, j, result] of samples) {
        expect(Math.round(+i * 10)).toBe(Math.round(x * 10));
        expect(Math.round(+j * 10)).toBe(Math.round(y * 10));
        expect((a + h) * +i + b * +j + constant + d).toBeCloseTo(+result, 10);
      }
      expect(Number(samples[0][3]) * Number(samples[1][3])).toBeLessThan(0);
    }
    const center = Math.round(20 * (a * x + b * y + constant));
    const radius = Math.abs(a) + Math.abs(b);
    const left = a > 0 && b > 0 ? "\\le " : "<",
      right = a < 0 && b < 0 ? "\\le " : "<";
    expect(c.answer).toBe(
      `$${(center - radius) / 20}${left}z${right}${(center + radius) / 20}$, 실제로는 $${target}${direct > 0 ? ">" : "<"}0$`,
    );
    if (Math.abs(center) === radius)
      effects.add(c.answer.includes("\\le") ? "경계 포함" : "경계 제외");
    const printed = Math.round(20 * ((a + h) * x + b * y + constant + d));
    if (printed * direct < 0) effects.add("부호 역전");
    if (!printed) effects.add("영으로 보임");
    for (const variant of [
      z.replace("z=" + s1 + ax + "x", "z=" + (s1 ? "" : "-") + ax + "x"),
      z.replace(s2 + by + "y", (s2 === "+" ? "-" : "+") + by + "y"),
      z.replace(tail, String(-constant > 0 ? "+" : "") + -constant),
    ])
      expect(f.solve(c.content.replace(z, variant))).not.toBe(c.answer);
  }
  expect(effects.size).toBe(4);
});

it("풀이에 인쇄된 수치 계산과 경계 비교를 분수의 교차곱으로 다시 확인한다", () => {
  // Read the displayed arithmetic, including intermediate links of
  // a=b=c, separately from the final answer and the family solver.
  const arithmetic = (s: string) => {
    const tex = s
      .trim()
      .replace(/f\((\d+)\)/g, "($1\\times($1-1)\\div 2)")
      .replace(/\\frac/g, "\\dfrac")
      .replace(
        /(\d+)\.(\d+)/g,
        (_, w: string, d: string) =>
          `\\dfrac{${w}${d}}{1${"0".repeat(d.length)}}`,
      )
      .replace(/\^2/g, "^{2}")
      .replace(/([\d)}])(?=\(|\\dfrac)/g, "$1\\times ");
    if (!/^[\d\s{}()+^-]+$/.test(tex.replace(/\\(?:times|div|dfrac)/g, "")))
      return null;
    const v = evalTex(tex);
    expect(v, tex).not.toBeNull();
    return v;
  };
  let links = 0;
  for (const f of m3RealsFamilies) {
    for (const c of f.cases)
      for (const formula of c.steps.flatMap(math)) {
        const parts = formula.split(/(=|<|>|\\le|\\ge)/);
        if (parts.length === 1) continue;
        for (let i = 1; i < parts.length; i += 2) {
          const l = arithmetic(parts[i - 1]),
            r = arithmetic(parts[i + 1]);
          if (!l || !r) continue;
          const cmp = compareFrac(l, r);
          const ok: Record<string, boolean> = {
            "=": cmp === 0,
            "<": cmp < 0,
            ">": cmp > 0,
            "\\le": cmp <= 0,
            "\\ge": cmp >= 0,
          };
          expect(ok[parts[i]], formula).toBe(true);
          links++;
        }
      }
  }
  expect(links).toBeGreaterThanOrEqual(1000);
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
    const valid: { x: number; tex: string; pair: string }[] = [];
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
            valid.push({
              x: i / j,
              tex: fraction(i, j),
              pair: `(${fraction(i * a, j * b)},${fraction(-i * c, j * d)})`,
            });
          if (negative !== negativeCount && signOk) witnesses.add("음수 개수");
          if (negative === negativeCount && !signOk) witnesses.add("처음 부호");
        } else if (integer1 && signOk && negative === negativeCount)
          witnesses.add("정수 중복");
      }
    expect(item.answer).toBe(
      list(valid.sort((l, r) => l.x - r.x).map((row) => row.tex)),
    );
    expect(valid.length).toBeGreaterThanOrEqual(2);
    const check = item.steps.find((line) =>
      line.includes("처음 두 수의 순서쌍"),
    )!;
    expect(math(check).filter((t) => t.startsWith("("))).toEqual(
      valid.map((t) => t.pair),
    );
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
    // A positive dilation preserves order and absolute values scale.
    const scaled = item.content.replace(
      /=(-?\d+)/g,
      (_, v: string) => `=${3 * Number(v)}`,
    );
    expect(f.cases.some((c) => c.content === scaled)).toBe(false);
    expect(f.solve(scaled)).toBe(
      item.answer.replace(/\d+/g, (v) => String(3 * Number(v))),
    );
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

it("두 열이 각각 필요한 보장 범위를 전수 대입으로 찾고 끝값에서의 등호를 뒤집어 본다", () => {
  const f = family("table-guarantee");
  const boundaryTypes = new Set<string>();
  for (const item of f.cases) {
    const [table, , , relation, , constraint] = math(item.content);
    const [r, s] = [...table.matchAll(/&(\d+)/g)].map((m) => Number(m[1]));
    const [p, q] = coefficients(relation),
      total = Number(relation.split("=")[1]);
    const k = Number(constraint.match(/\d+/)![0]);
    const [lo, hi] = [...constraint.matchAll(/<|\\le/g)].map((m) => m[0]);
    const lower = lo !== "<",
      upper = hi !== "<";
    expect(item.parameters).toEqual({ r, s, p, q, total, k, lower, upper });
    const possibilities: { a: number; b: number; conditions: boolean[] }[] = [];
    for (let a = 1; a <= 99; a++)
      for (let b = 1; b <= 99; b++) {
        const conditions = [
          Math.round(Math.sqrt(a)) === r,
          Math.round(Math.sqrt(b)) === s,
          p * a + q * b === total,
        ];
        if (conditions.filter(Boolean).length >= 2)
          possibilities.push({ a, b, conditions });
      }
    const limits = (skip = -1) => {
      const choices = possibilities.filter((t) =>
        t.conditions.every((ok, i) => ok || i === skip),
      );
      const ratios = choices.map((t) => Math.sqrt((k * k * t.b) / t.a));
      const l = Math.min(...ratios),
        h = Math.max(...ratios);
      return {
        l,
        h,
        count: ratios.length,
        answer: [
          lower ? Math.floor(l) : Math.ceil(l) - 1,
          upper ? Math.ceil(h) : Math.floor(h) + 1,
        ],
      };
    };
    const { answer, l, h, count } = limits();
    expect(count).toBeGreaterThanOrEqual(3);
    expect(math(item.answer)).toEqual([
      "u",
      String(answer[0]),
      "v",
      String(answer[1]),
    ]);
    for (const skipped of [0, 1, 2])
      expect(limits(skipped).answer, item.content).not.toEqual(answer);
    for (const [edge, value, closed] of [
      ["왼쪽", l, lower],
      ["오른쪽", h, upper],
    ] as const) {
      const changed = constraint.replace(
        /(?:<|\\le )/g,
        (old: string, index: number) => {
          const chosen =
            index < constraint.indexOf(String(k)) === (edge === "왼쪽");
          return chosen ? (old === "<" ? "\\le " : "<") : old;
        },
      );
      const other = f.solve(item.content.replace(constraint, () => changed));
      expect(other !== item.answer).toBe(Number.isInteger(value));
      if (Number.isInteger(value)) boundaryTypes.add(`${edge}-${closed}`);
    }
    const weighted = constraint.replace(String(k), String(k + 1));
    expect(f.solve(item.content.replace(constraint, () => weighted))).not.toBe(
      item.answer,
    );
    expect(() =>
      f.solve(item.content.replace("소수 첫째", "소수 둘째")),
    ).toThrow();
    expect(() => f.solve(item.content.replace("모든", "일부"))).toThrow();
  }
  expect(boundaryTypes.size).toBe(4);
});

it("곱이 정해진 쌍을 분리하고 제시된 예에서 실제 정답을 세며 영을 여러 번 허용한 반례도 찾는다", () => {
  const f = family("product-pairs");
  for (const item of f.cases) {
    const [n, p, count] = math(item.content).slice(0, 3).map(Number);
    const positive = item.content.includes("중 양수는");
    const knownIrr = item.content.includes("무리수는");
    const same = item.content.includes("곱이 양의");
    const irr = item.content.includes("무리수가 되는");
    expect(item.parameters).toEqual({
      n,
      positive,
      p,
      knownIrr,
      count,
      same,
      irr,
    });
    // Group the actual nonzero positions by sign. Mark rational slots
    // first and count partners per position. No assumption about intermediate
    // products of two irrationals is needed for the extreme bounds.
    const extremes = (
      size: number,
      known: number,
      given: number,
      repeated = false,
    ) => {
      const totalI = knownIrr ? given : size - given;
      const rows: { x: number; low: number; high: number }[] = [];
      for (let zero = 0; zero <= (repeated ? size - known : 1); zero++) {
        const other = size - known - zero;
        for (let u = 0; u <= known; u++) {
          const v = size - zero - totalI - u;
          if (v < 0 || v > other) continue;
          const signs = [known, other],
            rat = [u, v];
          let required = 0,
            forbidden = 0;
          for (let j = 0; j < 2; j++) {
            const side = same ? j : 1 - j;
            const mixed = rat[j] * (signs[side] - rat[side]);
            const rational = (rat[j] * (rat[side] - (same ? 1 : 0))) / 2;
            required += irr ? mixed : rational;
            forbidden += irr ? rational : mixed;
          }
          const available = same
            ? (known * (known - 1) + other * (other - 1)) / 2
            : known * other;
          rows.push({
            x: known - u,
            low: required,
            high: available - forbidden,
          });
        }
      }
      const low = Math.min(...rows.map((t) => t.low)),
        high = Math.max(...rows.map((t) => t.high));
      const xs = (key: "low" | "high", v: number) =>
        list(
          [
            ...new Set(
              rows.filter((row) => row[key] === v).map((row) => row.x),
            ),
          ].sort((a, b) => a - b),
        );
      return {
        low,
        high,
        answer: `최소 $${low}$쌍일 때 $x$는 ${xs("low", low)}, 최대 $${high}$쌍일 때 $x$는 ${xs("high", high)}`,
      };
    };
    const { low, high, answer } = extremes(n, p, count);
    expect(item.answer).toBe(answer);
    expect(extremes(n, p, count, true).low).toBeLessThan(low);
    for (const [size, sign, amount] of [
      [n + 1, p, count],
      [n, p - 1, count],
      [n, p, count - 1],
    ]) {
      const other = extremes(size, sign, amount);
      expect(other.answer).not.toBe(answer);
      const next = [size, sign, amount];
      const printed = item.content.replace(/\d+/g, () => String(next.shift()));
      expect(f.solve(printed)).toBe(other.answer);
    }
    const samples = item.steps.filter((step) => step.includes("인 예는"));
    expect(samples).toHaveLength(2);
    for (const [index, sample] of samples.entries()) {
      const squares = math(sample.split("이다.")[0]).map((term) => {
        const [, sign, m, prime] = /^(-?)(\d*)(?:\\sqrt\{(\d+)\})?$/.exec(
          term,
        )!;
        return (sign ? -1 : 1) * Number(m || 1) ** 2 * Number(prime || 1);
      });
      expect(new Set(squares).size).toBe(n);
      expect(squares.length).toBe(n);
      const irrational = (sq: number) =>
        !Number.isInteger(Math.sqrt(Math.abs(sq)));
      const signOk = (sq: number) => (positive ? sq > 0 : sq < 0);
      expect(squares.filter(signOk)).toHaveLength(p);
      expect(squares.filter((sq) => irrational(sq) === knownIrr)).toHaveLength(
        count,
      );
      const x = squares.filter((sq) => irrational(sq) && signOk(sq)).length;
      expect(sample).toContain(`$x=${x}$`);
      const products = squares.flatMap((a, i) =>
        squares.slice(0, i).map((b) => a * b),
      );
      expect(
        products.filter(
          (sq) => (same ? sq > 0 : sq < 0) && irrational(sq) === irr,
        ),
      ).toHaveLength(index ? high : low);
    }
    expect(() => f.solve(item.content.replace("서로 다른 ", ""))).toThrow();
    expect(() =>
      f.solve(item.content.replace("순서 없이", "순서 있게")),
    ).toThrow();
  }
});

it("음의 무리수 전체에서 성립하는 세 인수의 곱을 검사하고 조건별 반례를 만든다", () => {
  const f = family("negative-factors");
  const keys = new Set<string>();
  for (const item of f.cases) {
    const [, , equation, , inequality] = math(item.content);
    const [c, d] = coefficients(equation),
      total = +equation.split("=")[1];
    const [u, p, q] = [...inequality.matchAll(/(\d*)x/g)].map((m) =>
      Number(m[1] || 1),
    );
    const v = Number(inequality.match(/\+(\d+)/)![1]);
    expect(item.parameters).toEqual({ u, v, p, q, c, d, total });
    keys.add(
      `${fraction(c * p, Math.abs(d * q))},${Math.sign(d)},${fraction(total * u, c * p * v)}`,
    );
    const factors = (x: number, a: number, b: number) => [
      u * x + v,
      p * x + a,
      q * x + b,
    ];
    const prod = (values: number[]) => values.reduce((acc, k) => acc * k, 1);
    const valid = (a: number, b: number) => {
      const boundaries = [0, v / u, a / p, b / q]
        .filter((z) => z >= 0)
        .sort((x, y) => x - y);
      boundaries.push(boundaries.at(-1)! + 1);
      for (let i = 1; i < boundaries.length; i++) {
        const delta = boundaries[i] - boundaries[i - 1];
        if (delta < 1e-10) continue;
        // Strictly inside each nonempty interval with rational endpoints.
        const magnitude = boundaries[i - 1] + delta / Math.sqrt(2);
        if (prod(factors(-magnitude, a, b)) >= 0) return false;
      }
      return true;
    };
    const pairs: string[] = [];
    // If no other factor vanishes at -v/u the product has a simple
    // sign change there. Thus a or b has denominator dividing u, and
    // by the given equation a must be on the grid of step 1/(cu).
    const scale = c * u,
      limit = p * c * v + Math.abs(d) * q * v + Math.abs(total) * u;
    for (let j = -limit; j <= limit; j++) {
      const a = j / scale,
        b = (total - c * a) / d;
      if (!valid(a, b)) continue;
      pairs.push(`$(${a},${b})$`);
      expect(Math.abs(prod(factors(-v / u, a, b)))).toBeCloseTo(0, 10);
      expect(prod(factors(100 * Math.sqrt(2), a, b))).toBeGreaterThan(0);
      const negative = factors(-100 * Math.sqrt(2), a, b);
      for (let omit = 0; omit < 3; omit++)
        expect(prod(negative.filter((_, i) => i !== omit))).toBeGreaterThan(0);
    }
    expect(
      math(item.answer)
        .map((z) => `$${z}$`)
        .sort(),
    ).toEqual(pairs.sort());
    expect(valid((p * v) / u, -1000)).toBe(true);
    expect((c * p * v) / u - 1000 * d).not.toBe(total);
    // An irrational zero of a free factor is itself a forbidden input.
    const a = p * Math.sqrt(2);
    expect(Math.abs(prod(factors(-Math.sqrt(2), a, (total - c * a) / d)))).toBe(
      0,
    );
    expect(() =>
      f.solve(item.content.replace("음의 무리수", "음의 실수")),
    ).toThrow();
    expect(() => f.solve(item.content.replace("<0", "\\le 0"))).toThrow();
    // Replacing (x,a,b) by (3x,3a,3b) is a bijection preserving both
    // negativity and irrationality, and multiplies the product by 27.
    const scaled = item.content
      .replace(`=${total}$`, () => `=${3 * total}$`)
      .replace(`+${v})`, `+${3 * v})`);
    expect(f.cases.some((c) => c.content === scaled)).toBe(false);
    expect(f.solve(scaled)).toBe(
      item.answer.replace(/\d+/g, (v) => String(3 * Number(v))),
    );
  }
  expect(keys.size).toBe(f.cases.length);
});

it("자연수로 주어진 식의 값을 순회하여 제곱과 부호를 판정하고 각 조건을 뺀 반례를 구성한다", () => {
  const f = family("square-difference");
  const differences = new Set<number>();
  let zero = 0,
    mixed = 0;
  for (const item of f.cases) {
    const [, gap, condition, sum, expr] = math(item.content);
    const n = Number(gap.split("=")[1]);
    const [r, s] = sum.split("+").map((t) => Number(t.slice(0, -3) || 1));
    const [p, q] = expr.split("-").map((t) => Number(t.slice(0, -1) || 1));
    const positive = item.content.includes("양의 유리수");
    expect(condition).toBe(positive ? "y>0" : "x>0");
    expect(item.parameters).toEqual({ n, r, s, p, q, positive });
    differences.add(n);
    const d = r + s;
    const sign = (t: number) => (positive ? t > 0 : t < 0);
    const valid = (x: number, y: number) => sign(p * x - q * y);
    const natural = (x: number, y: number) =>
      Number.isInteger(r * x * x + s * y * y);
    const square = (num: number) => {
      const g = gcd(num, d);
      return [num / g, d / g].every((v) => Number.isInteger(Math.sqrt(v)));
    };
    let opposite = false,
      irrational = false;
    const choices: string[] = [];
    // m determines x²,y², testing both reduced squares rules out
    // irrational coordinates. For rational solutions, 2x,2y are
    // integers of the same parity. Hence x−y≥1 and x+y≤n.
    for (let m = d * n * n; m > r * n; m--) {
      const left = m + s * n,
        right = m - r * n;
      const tSign = p * p * left - q * q * right;
      if (!square(left) || !square(right)) {
        if (sign(tSign)) irrational = true; // Nonzero rational t would force both roots rational.
        continue;
      }
      const x = Math.sqrt(left / d),
        y = Math.sqrt(right / d);
      if (tSign === 0) {
        zero++;
        continue;
      }
      if (!sign(tSign)) {
        opposite = true;
        continue;
      }
      expect(x * x - y * y).toBe(n);
      expect(r * x * x + s * y * y).toBe(m);
      expect(valid(x, y)).toBe(true);
      choices.push(`(${fraction(2 * x, 2)},${fraction(2 * y, 2)})`);
      const otherX = positive ? x : -x,
        otherY = positive ? -y : y;
      expect(natural(otherX, otherY) && valid(otherX, otherY)).toBe(true);
      expect(otherX * otherX - otherY * otherY).toBe(n);
      expect(natural(2 * x, 2 * y) && valid(2 * x, 2 * y)).toBe(true);
      expect((2 * x) ** 2 - (2 * y) ** 2).not.toBe(n);
    }
    expect(choices.length).toBeGreaterThan(0);
    expect(list(choices)).toBe(item.answer);
    expect(choices.some((s) => s.includes("frac"))).toBe(d === 4);
    if (new Set(choices.map((s) => s.includes("frac"))).size === 2) mixed++;
    expect(irrational && opposite).toBe(true);
    // Without integrality of the weighted sum, take x−y=i/7 and
    // x+y=7n/i. Verify the new pair by integer arithmetic.
    let extra = false;
    for (let i = 1; i * i < 49 * n; i++) {
      const x = 49 * n + i * i,
        y = 49 * n - i * i,
        z = 14 * i;
      if (!valid(x, y) || (r * x * x + s * y * y) % (z * z) === 0) continue;
      expect(x * x - y * y).toBe(n * z * z);
      extra = true;
      break;
    }
    expect(extra).toBe(true);
    expect(
      f.solve(item.content.replace(condition, positive ? "x>0" : "y>0")),
    ).not.toBe(item.answer);
    expect(() => f.solve(item.content.replace("유리수", "무리수"))).toThrow();
  }
  expect(differences.size).toBe(f.cases.length);
  expect(zero).toBeGreaterThan(0);
  expect(mixed).toBeGreaterThan(0);
});

it("두 난도 모두 실수와 양수·음수·분류·제곱근표의 다섯 핵심 개념을 실제로 다룬다", () => {
  for (const difficulty of ["심화중", "심화상"]) {
    const group = m3RealsFamilies.filter((f) => f.difficulty === difficulty);
    expect(group.length).toBeGreaterThanOrEqual(5);
    const covers = new Set(group.flatMap((f) => m3RealsAnchors[f.id]));
    for (const id of [3, 4, 5, 7, 9])
      expect(covers.has(`m3-01-02-c${id}`)).toBe(true);
  }
});

it("끝값의 위치와 수의 종류, 임의의 수를 개선하는 방법과 음수에서의 반례를 원식으로 확인한다", () => {
  const f = family("domain-extremum");
  const locations = new Set<number>();
  const number = (s: string) => {
    const root = /^(\d*)\\sqrt\{(\d+)\}([+-]\d+)?$/.exec(s);
    if (root)
      return Number(root[1] || 1) * Math.sqrt(+root[2]) + Number(root[3] || 0);
    return Number(s);
  };
  const readValue = (s: string) => {
    const frac = /^\\frac\{(.+)\}\{(.+)\}$/.exec(
      s.replace(/\\sqrt\{(\d+)\}/g, "s$1!"),
    );
    const restore = (part: string) =>
      number(part.replace(/s(\d+)!/g, "\\sqrt{$1}"));
    return frac ? restore(frac[1]) / restore(frac[2]) : number(s);
  };
  for (const item of f.cases) {
    const formula = math(item.content)[1];
    const [, top, bottom] = /^\\frac\{(.+)\}\{(.+)\}$/.exec(formula)!;
    const reverse = top === "x";
    const expr = reverse ? bottom : top;
    const linear = (s: string) => {
      const [left, right] = s.split("x+");
      return [Number(left || 1), Number(right)];
    };
    let a: number, b: number, c: number;
    if (expr.startsWith("(")) {
      const terms = [...expr.matchAll(/\((.+?)\)/g)].map((m) => linear(m[1]));
      const [p, q] = terms[0],
        [u, v] = terms.at(-1)!;
      const d = terms.length === 1 ? Number(expr.split("-")[1]) : 0;
      expect(item.parameters).toEqual(
        d ? { form: "square", p, q, d } : { form: "product", p, q, u, v },
      );
      a = p * u;
      b = q * v - d;
      c = p * v + u * q;
    } else {
      const [left, right] = expr.split("x^2");
      const middle = right.split("x");
      a = Number(left || 1);
      b = Number(middle.at(-1));
      c =
        middle.length === 1
          ? 0
          : Number(middle[0].length === 1 ? middle[0] + "1" : middle[0]);
      expect(item.parameters).toEqual({
        form: reverse ? "inverse" : "sum",
        a,
        b,
        c,
      });
    }
    const value = (x: number) =>
      reverse ? x / (a * x * x + b + c * x) : (a * x * x + b + c * x) / x;
    const better = (x: number, y: number) =>
      reverse ? value(x) > value(y) : value(x) < value(y);
    const g = gcd(a, b);
    const rational = [a / g, b / g].every((t) =>
      Number.isInteger(Math.sqrt(t)),
    );
    const [point, y] = math(item.answer);
    const star = readValue(point.slice(2));
    locations.add(star);
    expect(star).toBeGreaterThan(0);
    expect(a * star * star).toBeCloseTo(b, 11);
    expect(value(star)).toBeCloseTo(readValue(y), 11);
    expect(item.answer.startsWith(rational ? "유리수" : "무리수")).toBe(true);
    expect(
      item.answer.endsWith(
        `${rational ? "무리수" : "유리수"}일 때는 ${reverse ? "최댓값" : "최솟값"}이 없다`,
      ),
    ).toBe(true);
    // -star has the same rationality as star. When the objective is
    // reciprocal, c²>4ab forces the denominator there to be negative.
    if (reverse) expect(c).toBeGreaterThan(2 * Math.sqrt(a * b));
    expect(better(-star, star)).toBe(true);
    const sides = new Set<number>();
    for (let p = 1; p <= 30; p++)
      for (let q = 1; q <= 10; q++) {
        const x = (p / q) * (rational ? Math.SQRT2 : 1);
        sides.add(Math.sign(x - star));
        const w = (x + (rational ? star : b / (a * x))) / 2;
        expect(better(star, w) && better(w, x)).toBe(true);
      }
    expect(sides).toEqual(new Set([-1, 1]));
    const changed = reverse ? "\\frac{x}{5x^2+14x+6}" : "\\frac{5x^2+14x+6}{x}";
    const recomputed = f.solve(item.content.replace(formula, changed));
    expect(recomputed).not.toBe(item.answer);
    expect(math(recomputed)).toEqual([
      "x=\\frac{\\sqrt{30}}{5}",
      reverse ? "\\frac{1}{2\\sqrt{30}+14}" : "2\\sqrt{30}+14",
    ]);
    expect(() => f.solve(item.content.replace("양의 ", ""))).toThrow();
    if (reverse)
      expect(() =>
        f.solve(item.content.replace(formula, "\\frac{x}{x^2-4x+4}")),
      ).toThrow();
  }
  expect(locations.size).toBe(f.cases.length);
});

type Configuration = {
  integer: number;
  rational: number;
  iPairs: number;
  rPairs: number;
};
// First choose integer-distance classes. Assign each class as a whole to an
// existing or new rational-distance group. All possible maximum integer
// positions are obtained by putting the origin at a largest class.
function configurations(n: number) {
  const seen = new Map<string, Configuration>();
  const sizes: number[] = [];
  const pairs = (size: number) => (size * (size - 1)) / 2;
  function group(i: number, totals: number[], ip: number) {
    if (i === sizes.length) {
      const rPairs = totals.reduce((sum, t) => sum + pairs(t), 0);
      const row = {
        integer: sizes[0],
        rational: totals[0],
        iPairs: ip,
        rPairs,
      };
      seen.set(JSON.stringify(row), row);
      return;
    }
    for (let k = 0; k <= totals.length; k++) {
      const next = [...totals];
      next[k] = (next[k] ?? 0) + sizes[i];
      group(i + 1, next, ip + pairs(sizes[i]));
    }
  }
  function arrange(rest: number, max: number) {
    if (!rest) {
      group(0, [], 0);
      return;
    }
    for (let s = Math.min(rest, max); s > 0; s--) {
      sizes.push(s);
      arrange(rest - s, s);
      sizes.pop();
    }
  }
  arrange(n, n);
  return [...seen.values()];
}

it("거리 두 조건을 따로 풀어 보고 모든 묶음과 실제 좌표 예에서 정수·유리수·무리수를 센다", () => {
  const f = family("distance-groups");
  const data = new Map<number, Configuration[]>();
  const keys = new Set<string>();
  const types = (i: number, r: number, n: number): Record<string, number> => ({
    정수: i,
    유리수: r,
    무리수: n - r,
    "정수가 아닌 유리수": r - i,
  });
  for (const item of f.cases) {
    const [n, a, b] = math(item.content).map(Number);
    const [, one, two, ask] =
      /거리가 (.+?)인 쌍은 .+?쌍이고 (.+?)인 쌍은 .+?그때 (.+?)인 좌표/.exec(
        item.content,
      )!;
    expect(item.parameters).toEqual({ n, one, a, two, b, ask });
    if (!data.has(n)) data.set(n, configurations(n));
    const pairs = (n * (n - 1)) / 2;
    const candidates = (drop = -1) => {
      const rows = data.get(n)!.filter((row) => {
        const metrics = types(row.iPairs, row.rPairs, pairs);
        return (
          (drop === 0 || metrics[one] === a) &&
          (drop === 1 || metrics[two] === b)
        );
      });
      const largest = Math.max(...rows.map((row) => row.integer));
      const winners = rows.filter((row) => row.integer === largest);
      const possible = [
        ...new Set(winners.map((row) => types(largest, row.rational, n)[ask])),
      ].sort((x, y) => x - y);
      return {
        largest,
        winners,
        possible,
        answer: `정수 좌표는 최대 $${largest}$개, ${ask}인 좌표는 ${list(possible)}개`,
      };
    };
    const { answer, winners, possible, largest } = candidates();
    expect(answer).toBe(item.answer);
    expect(candidates(0).answer).not.toBe(answer);
    expect(candidates(1).answer).not.toBe(answer);
    keys.add([n, winners[0].iPairs, winners[0].rPairs].join("/"));
    const results: number[] = [];
    for (const example of item.steps.filter((step) =>
      step.includes("정한 예는"),
    )) {
      const points = math(example.split("정한 예는 ")[1].split("이다.")[0]).map(
        (value) => {
          const [, , offset] = /^(?:(\\sqrt\{2\})\+)?(\d+(?:\.\d)?)$/.exec(
            value,
          )!;
          return {
            rad: value.includes("sqrt"),
            tenths: Math.round(Number(offset) * 10),
          };
        },
      );
      expect(points).toHaveLength(n);
      expect(new Set(points.map((t) => JSON.stringify(t))).size).toBe(n);
      const rr = points.filter((t) => !t.rad);
      expect(rr.filter((t) => t.tenths % 10 === 0)).toHaveLength(largest);
      const differences = points.flatMap((a, i) =>
        points
          .slice(0, i)
          .map((b) => (a.rad === b.rad ? a.tenths - b.tenths : null)),
      );
      const rational = differences.filter((v): v is number => v !== null);
      const counts = types(
        rational.filter((t) => t % 10 === 0).length,
        rational.length,
        pairs,
      );
      expect(counts[one]).toBe(a);
      expect(counts[two]).toBe(b);
      results.push(types(largest, rr.length, n)[ask]);
    }
    expect(results.sort((x, y) => x - y)).toEqual(possible);
    for (const kind of ["유리수", "정수가 아닌 유리수", "무리수"]) {
      if (kind === ask) continue;
      const printed = item.content.replace(
        `그때 ${ask}인 좌표`,
        `그때 ${kind}인 좌표`,
      );
      const values = [
        ...new Set(winners.map((t) => types(largest, t.rational, n)[kind])),
      ].sort((x, y) => x - y);
      expect(f.solve(printed)).toBe(
        `정수 좌표는 최대 $${largest}$개, ${kind}인 좌표는 ${list(values)}개`,
      );
    }
    expect(() => f.solve(item.content.replace("최대", "최소"))).toThrow();
  }
  expect(keys.size).toBe(f.cases.length);
});
