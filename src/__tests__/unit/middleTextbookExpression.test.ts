import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/elementary/rng";
import { M1_TEXTBOOK_EXPRESSION } from "@/lib/middle/m1TextbookExpression";
import {
  evalTex,
  sameFrac,
  type Env,
  type Frac,
} from "@/lib/middle/judge/texArith";

const marks = ["①", "②", "③", "④", "⑤"];
const math = (s: string) =>
  Array.from(s.matchAll(/\$([^$]+)\$/g), (m) => m[1]!);
const integer = (n: number): Frac => ({ n: BigInt(n), d: BigInt(1) });

// The existing judge uses unreduced BigInt fractions. Explicitly insert the
// implicit products of grade-7 algebra before feeding it the printed TeX.
function value(tex: string, env: Env = {}): Frac {
  const raw = tex.replace(/\\(?:left|right)/g, "").replace(/\s+/g, "");
  const tokens = raw.match(/\\(?:dfrac|times|div)|\d+|[a-z{}()^+\-]/g) ?? [];
  expect(tokens.join("")).toBe(raw);
  const explicit = tokens
    .map((token, i) => {
      const end = tokens[i - 1] ?? "";
      const adjacency =
        /^(?:\d+|[a-z})])$/.test(end) && /^(?:[a-z(]|\\dfrac)$/.test(token);
      return (adjacency ? "\\times " : "") + token;
    })
    .join("");
  const result = evalTex(explicit, env);
  if (!result) throw Error("Cannot evaluate " + tex + " as " + explicit);
  return result;
}
function sample(id: string, seed: number) {
  const entry = M1_TEXTBOOK_EXPRESSION.find((e) => e.rpmType === id)!;
  return entry.handler(createRng(seed));
}
function simpleAnswer(v: Frac) {
  let a = v.n < BigInt(0) ? -v.n : v.n,
    b = v.d < BigInt(0) ? -v.d : v.d;
  while (b) [a, b] = [b, a % b];
  const n = (v.n / a) * (v.d < BigInt(0) ? BigInt(-1) : BigInt(1));
  const d = (v.d < BigInt(0) ? -v.d : v.d) / a;
  return d === BigInt(1)
    ? String(n)
    : (n < 0 ? "-" : "") + "\\dfrac{" + (n < 0 ? -n : n) + "}{" + d + "}";
}
function dataLines(s: string) {
  return s.split("\n").slice(1);
}

describe("T2 expression families", () => {
  it("registers the textbook families and varies their seeded questions", () => {
    expect(M1_TEXTBOOK_EXPRESSION.map((e) => e.rpmType)).toEqual([
      "E01",
      "E02",
      "E03",
      "E04",
      "E05",
      "E06",
    ]);
    for (const entry of M1_TEXTBOOK_EXPRESSION) {
      expect(entry.key).toBe(
        "textbook-20261125|교과서 문자와 식|" + entry.rpmType,
      );
      const stems = new Set<string>();
      for (let seed = 0; seed < 180; seed++) {
        const p = sample(entry.rpmType, seed);
        expect(sample(entry.rpmType, seed)).toEqual(p);
        stems.add(p.content);
        expect(p.content + p.answer + p.solution).not.toMatch(
          /\+[-+]|--|(?<![0-9])1[xyz](?![a-z])|\\times\s*-/,
        );
      }
      expect(stems.size).toBeGreaterThan(105);
    }
  });
  it("evaluates the actual printed substitutions in order, including fractional and negative inputs", () => {
    const counts = new Set<number>(),
      results = new Set<string>();
    for (let seed = 0; seed < 650; seed++) {
      const p = sample("E01", seed);
      const vars = Object.fromEntries(
        math(p.content.split("\n")[0]!).map((s) => {
          const [k, v] = s.split("=");
          return [k, value(v!)];
        }),
      );
      const exprs = dataLines(p.content).map((s) => math(s)[0]!);
      counts.add(exprs.length);
      const answers = math(p.answer);
      expect(answers).toHaveLength(exprs.length);
      exprs.forEach((expr, i) => {
        const v = value(expr, vars);
        expect(answers[i]).toBe(simpleAnswer(v));
        const reduced = value(answers[i]!);
        expect(reduced.n < 0 ? -reduced.n : reduced.n).toBeLessThanOrEqual(
          BigInt(300),
        );
        expect(reduced.d).toBeLessThanOrEqual(BigInt(108));
        expect(reduced.n < 0 ? -reduced.n : reduced.n).toBeLessThanOrEqual(
          reduced.d * BigInt(125),
        );
        const [step, final] = math(p.solution)[i]!.split("=");
        expect(step).not.toBe(final);
        expect(sameFrac(value(step!, step === expr ? vars : {}), v)).toBe(true);
        expect(final).toBe(answers[i]);
        results.add(answers[i]!);
      });
    }
    expect(counts).toEqual(new Set([1, 2, 3, 4]));
    expect(results.has("0")).toBe(true);
    expect(
      [...results].filter((v) => v.includes("dfrac")).length,
    ).toBeGreaterThan(45);
  });
  it("shows the original expression when substitution already gives the reduced result", () => {
    // Public seed 20260987, variant 0, with the E01 key salt used by generateMiddleProblem.
    const p = sample("E01", 20260987 + 1804230335);
    expect(p.content).toBe(
      "$x=3$일 때 다음 식의 값을 구하시오.\n(1) $-2x^{2}$\n(2) $\\dfrac{2}{x}$\n(3) $x^{2}$",
    );
    expect(p.answer).toBe("(1) $-18$\n(2) $\\dfrac{2}{3}$\n(3) $9$");
    expect(math(p.solution)[1]).toBe("\\dfrac{2}{x}=\\dfrac{2}{3}");
  });
  it("preserves symbolic values and the requested direction in each notation exercise", () => {
    const directions = new Set<boolean>();
    for (let seed = 0; seed < 380; seed++) {
      const p = sample("E03", seed),
        restore = p.content.includes("드러내어");
      if (p.content.includes("등식")) {
        const truth = dataLines(p.content).map((s) => {
          const [left, right] = math(s)[0]!.split("=");
          return [
            [2, 3],
            [-3, 2],
            [5, -7],
          ].every(([x, y]) =>
            sameFrac(value(left!, point(x!, y!)), value(right!, point(x!, y!))),
          );
        });
        expect(p.answer.match(/[○×]/g)).toEqual(
          truth.map((t) => (t ? "○" : "×")),
        );
        continue;
      }
      directions.add(restore);
      const prompts = dataLines(p.content).map((s) => math(s)[0]!);
      expect(math(p.answer)).toHaveLength(prompts.length);
      expect(new Set(prompts).size).toBe(prompts.length);
      prompts.forEach((prompt, i) => {
        const answer = math(p.answer)[i]!;
        expect(restore ? answer : prompt).toMatch(/\\(?:times|div)/);
        expect(restore ? prompt : answer).not.toMatch(/\\(?:times|div)/);
        for (const [x, y, z] of [
          [2, 3, 5],
          [-3, 4, 2],
          [3, -2, 7],
          [5, 7, -2],
        ]) {
          const env = { x: integer(x!), y: integer(y!), z: integer(z!) };
          expect(sameFrac(value(prompt, env), value(answer, env))).toBe(true);
        }
      });
    }
    expect(directions.size).toBe(2);
  });
});

const point = (x: number, y: number) => ({ x: integer(x), y: integer(y) });
function properties(expr: string) {
  // Recover coefficients by evaluating the page at points. This works even if
  // several terms were put over one denominator or reordered in the question.
  const f = (x: number, y = 0) => value(expr, point(x, y));
  const base = f(0),
    env = { a: f(1), b: f(-1), c: base, d: f(2), e: f(-2), y: f(0, 1) };
  const cube = value("\\dfrac{d-e-2(a-b)}{12}", env);
  const coefficients = [
    base,
    value("\\dfrac{a-b}{2}-k", { ...env, k: cube }),
    value("\\dfrac{a+b-2c}{2}", env),
    cube,
  ];
  const y = value("y-c", env);
  const degree = Math.max(
    ...coefficients.map((v, i) => (v.n ? i : 0)),
    y.n ? 1 : 0,
  );
  const count = coefficients.filter((c) => c.n).length + Number(Boolean(y.n));
  return {
    "항의 개수": integer(count),
    "다항식의 차수": integer(degree),
    "$x$의 계수": coefficients[1]!,
    "$x^{2}$의 계수": coefficients[2]!,
    "$y$의 계수": y,
    상수항: base,
  };
}
function propValue(label: string, props: ReturnType<typeof properties>) {
  const key = Object.keys(props).find((k) => label.includes(k));
  if (!key) throw Error("Unknown property " + label);
  return props[key as keyof typeof props];
}
describe("printed polynomial questions", () => {
  it("recovers requested coefficients, signed terms, degree and derived values from the printed polynomial", () => {
    for (let seed = 0; seed < 280; seed++) {
      const p = sample("E02", seed),
        expr = math(p.content)[0]!,
        props = properties(expr);
      if (p.content.includes("다음을 구하시오")) {
        const answers = p.answer.split("\n");
        dataLines(p.content).forEach((s, i) => {
          const spans = math(answers[i]!);
          if (s.includes("모든 항")) {
            expect(spans.length).toBe(Number(props["항의 개수"].n));
            for (const [x, y] of [
              [2, 3],
              [-3, 2],
              [4, -5],
              [1, 0],
              [0, 0],
            ]) {
              expect(
                sameFrac(
                  value(
                    spans.map((t) => "(" + t + ")").join("+"),
                    point(x!, y!),
                  ),
                  value(expr, point(x!, y!)),
                ),
              ).toBe(true);
            }
            for (const span of spans)
              expect(sameFrac(properties(span)["항의 개수"], integer(1))).toBe(
                true,
              );
          } else expect(spans).toEqual([simpleAnswer(propValue(s, props))]);
        });
      } else if (p.content.includes("의 차수를 구하시오"))
        expect(math(p.answer)).toEqual([simpleAnswer(props["다항식의 차수"])]);
      else {
        const assignments = [
          ...p.content.matchAll(/\$([abc])\$는 (.*?)(?:, |이다\.)/g),
        ];
        expect(assignments.length).toBeGreaterThanOrEqual(2);
        const env = Object.fromEntries(
          assignments.map((m) => [m[1], propValue(m[2]!, props)]),
        );
        expect(math(p.answer)).toEqual([
          simpleAnswer(value(math(p.content).at(-1)!, env)),
        ]);
      }
    }
  });
  it("recognizes the mathematical class of each printed option independently", () => {
    const pts = [
      [1, 1],
      [2, 1],
      [1, 2],
      [3, 2],
      [4, 1],
      [2, 3],
      [3, 4],
    ];
    for (let seed = 0; seed < 230; seed++) {
      const p = sample("E04", seed),
        lead = p.content.split("\n")[0]!,
        options = math(dataLines(p.content).join("\n"));
      expect(new Set(options).size).toBe(5);
      const yes = options.map((s) => {
        const f = (x: number, y: number) => value(s, point(x, y));
        const a = f(1, 1),
          b = f(2, 1),
          c = f(1, 2);
        const agrees = (rule: (x: number, y: number) => Frac) =>
          pts.every(([x, y]) => sameFrac(f(x!, y!), rule(x!, y!)));
        if (lead.includes("일차식"))
          return (
            (!sameFrac(a, b) || !sameFrac(a, c)) &&
            agrees((x, y) =>
              value("a+(x-1)(b-a)+(y-1)(c-a)", { ...point(x, y), a, b, c }),
            )
          );
        if (lead.includes("동류항")) {
          const target = math(lead)[0]!.endsWith("x") ? "x" : "y";
          return agrees((x, y) =>
            value("k" + target, { ...point(x, y), k: a }),
          );
        }
        return [0, 1, 2, 3].some((ex) =>
          [0, 1, 2, 3].some((ey) =>
            agrees((x, y) =>
              value(
                "k" +
                  (ex ? "x^{" + ex + "}" : "") +
                  (ey ? "y^{" + ey + "}" : ""),
                { ...point(x, y), k: a },
              ),
            ),
          ),
        );
      });
      const selected = yes.flatMap((v, i) => (v ? [marks[i]!] : []));
      expect(p.answer).toBe(
        lead.includes("고르시오")
          ? selected.join(", ")
          : "$" + selected.length + "$개",
      );
    }
  });
  it("checks every printed claim, including the value at the stated point", () => {
    for (let seed = 0; seed < 220; seed++) {
      const p = sample("E05", seed),
        expr = math(p.content)[0]!,
        props = properties(expr);
      const truth = dataLines(p.content).map((s) => {
        const spans = math(s);
        const v = s.includes("일 때")
          ? value(expr, { x: value(spans[0]!.split("=")[1]!) })
          : propValue(s, props);
        return sameFrac(value(spans.at(-1)!), v);
      });
      const yes = truth.flatMap((t, i) => (t ? [marks[i]!] : []));
      expect(yes.length).toBe(2);
      if (p.content.includes("고르시오")) expect(p.answer).toBe(yes.join(", "));
      else
        expect(p.answer.match(/[○×]/g)).toEqual(
          truth.map((t) => (t ? "○" : "×")),
        );
    }
  });
});

it("compares all printed substitution results and preserves the requested ordering", () => {
  const modes = new Set<string>();
  for (let seed = 0; seed < 250; seed++) {
    const p = sample("E06", seed);
    const env = Object.fromEntries(
      math(p.content.split("\n")[0]!).map((s) => {
        const [k, v] = s.split("=");
        return [k, value(v!)];
      }),
    );
    const vals = dataLines(p.content).map((s) => value(math(s)[0]!, env));
    const keys = vals.map(simpleAnswer);
    if (p.content.includes("차례")) {
      modes.add("order");
      expect(new Set(keys).size).toBe(vals.length);
      const descending = vals
        .map((v, i) => ({ v, i }))
        .sort((a, b) => {
          const cross = a.v.n * b.v.d - b.v.n * a.v.d;
          return Number(cross * (a.v.d * b.v.d < 0 ? BigInt(1) : BigInt(-1)));
        });
      expect(p.answer).toBe(
        descending.map((r) => ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ"][r.i]).join(", "),
      );
    } else {
      modes.add("odd");
      const only = keys.flatMap((v, i) =>
        keys.filter((k) => k === v).length === 1 ? [marks[i]!] : [],
      );
      expect(new Set(keys).size).toBe(2);
      expect(only).toEqual([p.answer]);
    }
  }
  expect(modes.size).toBe(2);
});
