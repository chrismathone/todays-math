import { readFileSync } from "node:fs";
import katex from "katex";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import {
  m2DepthAnchors,
  m2DepthFamilies,
} from "@/lib/examStudy/families/reasoning/m2Depth";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

function family(key: string) {
  const found = m2DepthFamilies.find((f) => f.id === `reasoning-m2-${key}`);
  if (!found) throw new Error(`유형 누락 ${key}`);
  return found;
}
const springs = family("spring-loads");
const heat = family("thermometer");
const tails = family("matching-tails");
const copies = family("copied-systems");

const rulers = family("ruler-readings");
const dot = family("misplaced-dot");
const rotated = family("rotated-sum");
const same = family("same-solution");
const natural = family("natural-systems");

const terms: Record<string, string> = {
  "m2-04-06-c2": "일정하게 변하는 양",
  "m2-04-06-c6": "두 쌍의 값에서 식 구하기",
  "m2-01-03-c2": "순환소수를 분수로 나타내기 — 식 이용",
  "m2-01-03-c3": "순환소수를 분수로 나타내기 — 분모",
  "m2-01-03-c4": "순환소수를 분수로 나타내기 — 분자",
  "m2-03-04-c4": "해가 서로 같은 두 연립방정식",
  "m2-03-04-c2": "해의 조건이 주어진 경우",
  "m2-03-04-c5": "계수를 잘못 보고 푼 경우",
  "m2-03-04-c1": "해가 주어진 연립방정식",
};

/** Compare consecutive numeric sides of the equalities actually printed
 * in a worked solution. A symbolic side interrupts a run. No substitutions,
 * generated fields or teacher answer are supplied to the arithmetic parser. */
function checkArithmetic(steps: readonly string[]) {
  let comparisons = 0;
  for (const step of steps)
    for (const [, tex] of step.matchAll(/\$([^$\n]+)\$/g)) {
      let previous: number | undefined;
      for (const side of tex.split("=")) {
        const expression = side
          .replaceAll("\\times", "*")
          .replaceAll("\\div", "/")
          .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
          .replace(/(\d+)\^(\d+)/g, (_, base: string, exponent: string) =>
            String(Number(base) ** Number(exponent)),
          );
        if (!/^[\d()+*/-]+$/.test(expression)) {
          previous = undefined;
          continue;
        }
        const value = evaluatePrintedExpression(expression, {});
        if (previous !== undefined) {
          expect(value, tex).toBeCloseTo(previous, 10);
          comparisons++;
        }
        previous = value;
      }
    }
  return comparisons;
}

function values(text: string) {
  return [...text.matchAll(/-?\d+/g)].map((m) => Number(m[0]));
}

function slots(f: ReasoningFamily) {
  if (f === rotated) return /(?<=\{)\d+(?=\})/g;
  if (f === dot) return /(?<=\}\\dot\{)\d+(?=\})|(?<=분모는 \$)\d+/g;
  return f === tails ? /(?<=\^\{)\d+(?=\})/g : /\d+/g;
}

function printed(f: ReasoningFamily, text: string) {
  return [...text.matchAll(slots(f))].map((m) => Number(m[0]));
}

function change(
  f: ReasoningFamily,
  text: string,
  input: readonly (number | string)[],
) {
  let i = 0;
  const changed = text.replace(slots(f), () => String(input[i++]));
  if (input.length !== i) throw new Error("바꿀 조건의 수가 발문과 다릅니다.");
  return changed;
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : Math.abs(a);
}

describe("중2 심화상 서술형의 개념과 지면", () => {
  it("개념 ID·이름·소단원을 개념표와 교재의 실제 차시에 맞춘다", () => {
    const { concepts } = JSON.parse(
      readFileSync("data/concept-blank/m2.json", "utf8"),
    ) as {
      concepts: { id: string; section: string; term: string }[];
    };
    const scripts = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
    ) as {
      sectionKey: string;
      title: string;
      conceptIds: string[];
    }[];
    expect(m2DepthFamilies.length).toBeGreaterThanOrEqual(9);
    expect(Object.keys(m2DepthAnchors).sort()).toEqual(
      m2DepthFamilies.map((f) => f.id).sort(),
    );
    for (const f of m2DepthFamilies) {
      expect(f.id).toMatch(/^reasoning-m2-[a-z]+(?:-[a-z]+)*$/);
      expect(f.grade).toBe("중2");
      expect(f.difficulty).toBe("심화상");
      expect(f.insight.length).toBeGreaterThan(40);
      const ids = m2DepthAnchors[f.id];
      expect([1, 2]).toContain(ids.length);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        const c = concepts.find((concept) => concept.id === id);
        expect(c?.term).toBe(terms[id]);
        expect(c?.section.split("::").at(-1)).toBe(f.section);
        expect(
          scripts.find(
            (item) =>
              item.sectionKey === c?.section && item.title === f.section,
          )?.conceptIds,
        ).toContain(id);
      }
    }
  });

  it("같은 차시의 핵심 개념을 여러 방식으로 묻고 숫자만 바꾼 틀을 별도 유형으로 세지 않는다", () => {
    const shapes = new Set<string>();
    const grouped = new Map<string, string[]>();
    for (const f of m2DepthFamilies) {
      const ids = grouped.get(f.section) ?? [];
      ids.push(...m2DepthAnchors[f.id]);
      grouped.set(f.section, ids);
      const prompt = f.cases[0].content.replace(/\d+/g, "#");
      expect(shapes.has(prompt)).toBe(false);
      shapes.add(prompt);
    }
    expect(grouped.size).toBe(3);
    for (const ids of grouped.values()) {
      expect(ids.some((id) => ids.filter((k) => k === id).length >= 3)).toBe(
        true,
      );
    }
    const printed = m2DepthFamilies.flatMap((f) =>
      f.cases.map((c) => c.content),
    );
    expect(new Set(printed).size).toBe(printed.length);
    const answers = m2DepthFamilies.flatMap((f) =>
      f.cases.map((c) => c.answer),
    );
    expect(new Set(answers).size).toBe(answers.length);
  });

  for (const f of m2DepthFamilies) {
    it(`${f.title}의 전 문항에서 수학적 조건·답·채점 근거를 대조한다`, () => {
      const cases = f.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["content", "parameters", "answer", "methods"] as const)
        expect(new Set(cases.map((row) => JSON.stringify(row[key]))).size).toBe(
          cases.length,
        );
      for (const part of ["full", "partial", "alternative", "error"] as const) {
        const labels = cases.map((row) =>
          row.methods.map((m) => m[part]).join("\n"),
        );
        expect(new Set(labels).size, part).toBe(cases.length);
      }
      const shapes = new Set<string>();
      for (const row of cases) {
        const given = printed(f, row.content);
        // For the misplaced dot the first datum is a repeating decimal,
        // not an integer. Treat its place value as part of its magnitude.
        const shape = f === dot ? [given[0], 990, given[1]] : given;
        const scale = shape.reduce(gcd);
        shapes.add(shape.map((x) => x / scale).join(","));
        expect(Object.values(row.parameters)).toEqual(given);
        expect(row.branch).toBeTruthy();
        expect(
          cases.filter((z) => z.branch === row.branch).length * 2,
        ).toBeLessThanOrEqual(cases.length);
        expect(row.figureSpec).toBeUndefined();
        expect(f.solve(row.content), row.content).toBe(row.answer);
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
        for (const step of row.steps) {
          expect(step).not.toMatch(
            /[?？]|^\s*(?:\d|[①-⑳]|[가-힣]+ 단계|[문답]\s*[:.]|첫째|둘째|셋째)/,
          );
          expect(step).toMatch(/다\.$/);
        }
        expect(row.methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of row.methods) {
          const parts = Object.values(mark);
          expect(new Set(parts).size).toBe(4);
          for (const line of parts)
            expect(line.trim().length).toBeGreaterThan(16);
        }
      }
      expect(shapes.size).toBe(cases.length);
    });

    it(`${f.title}의 발문에서 한 글자라도 손상되거나 그림이 추가되면 거부한다`, () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const broken = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(broken);
          } catch {
            continue;
          }
          throw new Error(`수용한 훼손 발문 ${broken}`);
        }
        const numbers = printed(f, content);
        for (const bad of ["", "0", "01", "-3", "4.2", "99999999999999999"]) {
          const broken = change(f, content, [bad, ...numbers.slice(1)]);
          expect(() => f.solve(broken)).toThrow();
        }
        for (const broken of [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 답은 하나이다.",
        ])
          expect(() => f.solve(broken)).toThrow();
        expect(() => f.solve(content, { kind: "extra" })).toThrow();
      }
    });

    it(`${f.title}의 각 수치만 바꾸어도 다른 해가 실제로 가능하다`, () => {
      const missing: string[] = [];
      for (const { content, answer } of f.cases) {
        const given = printed(f, content);
        for (let index = 0; index < given.length; index++) {
          let found = false;
          for (
            let delta = 1;
            delta <= (f === rotated ? 998 : 100) && !found;
            delta++
          )
            for (const next of [given[index] + delta, given[index] - delta]) {
              if (next < 1) continue;
              const variant = given.slice();
              variant[index] = next;
              try {
                const other = f.solve(change(f, content, variant));
                if (other !== answer) {
                  found = true;
                  break;
                }
              } catch {
                // An invalid prompt is not a witness that a clue matters.
              }
            }
          if (!found) missing.push(`${given.join(",")} / ${index}`);
        }
      }
      expect(missing).toEqual([]);
    });
  }

  it("풀이에 인쇄된 사칙연산과 분수의 중간 등호까지 다시 계산하고 틀린 부호를 잡아낸다", () => {
    const rows = m2DepthFamilies.flatMap((f) => f.cases);
    const counts = rows.map((row) => checkArithmetic(row.steps));
    expect(Math.min(...counts)).toBeGreaterThan(0);
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(1000);
    expect(() => checkArithmetic(["$x=12-3\\times(-2)=6$"])).toThrow();
  });

  it("해설과 개별 채점 기준의 모든 수식을 KaTeX 엄격 모드로 읽고 교과 경계와 조사도 확인한다", () => {
    const formulas = new Set<string>();
    const faults = new Set<string>();
    for (const f of m2DepthFamilies)
      for (const row of f.cases) {
        const text = [
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(text).not.toMatch(
          /좌표평면|좌표기하|부등식|삼각형|닮음|경우의 수|확률|로봇|수조|이차방정식|이차함수|행렬|행렬식|모듈러|NaN|Infinity|undefined/,
        );
        expect(bareNumbers(text)).toEqual([]);
        for (const flaw of josaFaults(text)) faults.add(flaw);
        // A closing parenthesis on a numeric tuple does not change how
        // the last value is pronounced.
        const spoken = text.replace(
          /\$\([-0-9,]+,(-?\d+)\)\$/g,
          (_, last: string) => `$${last}$`,
        );
        for (const flaw of josaFaults(spoken)) faults.add(flaw);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
            formulas.add(tex);
            return "";
          }),
        ).not.toContain("$");
      }
    for (const tex of formulas)
      katex.renderToString(tex, { strict: "error", throwOnError: true });
    expect([...faults]).toEqual([]);
  });
});

describe("용수철과 온도계", () => {
  it("추의 모든 배분에 대해 기록을 만족하는 서로 다른 용수철들이 반례가 되는지 검사한다", () => {
    for (const row of springs.cases) {
      const [a, b, l, c, d, m, n] = values(row.content);
      expect(row.parameters).toEqual({
        a,
        b,
        first: l,
        c,
        d,
        last: m,
        load: n,
      });
      const examples: number[][] = [];
      // Positive integer extensions are a subset of the allowed springs.
      // Distinct examples disprove every claim except the one we then prove.
      for (let i = 1; a * i < l; i++)
        for (let j = 1; a * i + b * j < l; j++) {
          const base = l - a * i - b * j;
          if (base + c * i + d * j === m) examples.push([base, i, j]);
        }
      expect(examples.length).toBeGreaterThanOrEqual(2);
      const survivors: number[][] = [];
      for (let x = 0; x <= n; x++) {
        const lengths = new Set(
          examples.map(([base, i, j]) => base + x * i + (n - x) * j),
        );
        if (lengths.size === 1) survivors.push([x, n - x, ...lengths]);
      }
      expect(survivors).toEqual([values(row.answer)]);
      const [[x, y, sum]] = survivors;
      // Identity of all three coefficients, including the unknown initial sum.
      const w1 = c - x,
        w2 = x - a;
      expect(w1 + w2).not.toBe(0);
      expect([w1 * a + w2 * c, w1 * b + w2 * d, w1 * l + w2 * m]).toEqual(
        [x, y, sum].map((z) => z * (w1 + w2)),
      );
      expect(row.branch).toBe(x < a ? "before" : x > c ? "after" : "between");
    }
  });

  it("양의 길이가 불가능한 두 기록과 정수 배분을 만들 수 없는 기록을 거부한다", () => {
    const text = springs.cases[0].content;
    for (const p of [
      [1, 1, 10, 2, 3, 9, 7],
      [1, 1, 10, 2, 2, 30, 4],
      [1, 1, 10, 3, 3, 20, 3],
    ])
      expect(() => springs.solve(change(springs, text, p))).toThrow();
    expect(springs.solve(change(springs, text, [2, 1, 10, 4, 3, 15, 5]))).toBe(
      "(가)에 $3$개, (나)에 $2$개, 길이의 합은 $\\frac{25}{2}$ mm",
    );
  });

  it("모든 자연수 후보와 구간 내 사분의 일 분 간격을 대조하고 양 끝 하나씩을 뺀다", () => {
    let nearestLoses = 0;
    const signs = new Set<number>();
    for (const row of heat.cases) {
      const [early, late, first, last, start, end] = values(row.content);
      expect(row.parameters).toEqual({ early, late, first, last, start, end });
      const span = late - early;
      const costs: number[] = [],
        leftOnly: number[] = [],
        rightOnly: number[] = [];
      const diff = (t: number) => first * span + (t - early) * (last - first);
      signs.add(Math.sign(diff(0)));
      // Beyond this point every sampled difference is already negative
      // and decreases further. Endpoint values bound all intermediate values.
      const limit =
        1 + Math.ceil(Math.max(diff(start), diff(end)) / (span * start));
      for (let k = 1; k <= limit; k++) {
        const magnitudes: number[] = [];
        for (let t = start; t <= end; t += 0.25)
          magnitudes.push(Math.abs(diff(t) - k * t * span) / span);
        leftOnly.push(magnitudes[0]);
        rightOnly.push(magnitudes.at(-1)!);
        costs.push(Math.max(...magnitudes));
      }
      const best = Math.min(...costs);
      expect(Math.min(...leftOnly)).toBeLessThan(best);
      expect(Math.min(...rightOnly)).toBeLessThan(best);
      const winners = costs.flatMap((cost, i) =>
        cost === best ? [i + 1] : [],
      );
      expect(values(row.answer)).toEqual([...winners, best]);
      const real = (diff(start) + diff(end)) / (span * (start + end));
      expect(row.branch).toBe(
        winners.length === 2 ? "both" : winners[0] < real ? "lower" : "upper",
      );
      if (!winners.includes(Math.round(real))) nearestLoses++;
    }
    expect(nearestLoses).toBeGreaterThanOrEqual(3);
    expect(signs.size).toBe(2);
  });

  it("두 관측에서 얻은 기울기가 분수인 새 문항도 풀고 시각 역전과 상수 기록은 거부한다", () => {
    const text = heat.cases[0].content;
    expect(heat.solve(change(heat, text, [1, 3, 5, 8, 2, 6]))).toBe(
      "$k=2$, 가장 큰 오차는 $\\frac{5}{2}$도",
    );
    for (const input of [
      [3, 1, 5, 8, 2, 6],
      [1, 3, 5, 5, 2, 6],
      [1, 3, 5, 8, 6, 2],
    ])
      expect(() => heat.solve(change(heat, text, input))).toThrow();
  });
});

describe("순환소수와 연립방정식", () => {
  it("두 시작점과 간격에서 최소 분모를 검증하고 어느 한 식만 남기면 더 큰 분모가 허용된다", () => {
    for (const row of tails.cases) {
      const [p, q, r, s] = printed(tails, row.content);
      expect(row.parameters).toEqual({ p, q, r, s });
      const g = gcd(p - q, r - s),
        initial = Math.min(q, s);
      const expected = 10 ** initial * (10 ** g - 1);
      expect(values(row.answer)).toEqual([expected, 1, expected]);
      const period = "0".repeat(g - 1) + "1";
      const sample = `0.${"0".repeat(initial)}${period.repeat(2)}`;
      expect(row.steps.join(" ").replace(/\\dot\{(\d)\}/g, "$1")).toContain(
        sample.slice(0, -g),
      );
      // Independent long division, retaining remainders at every shift.
      const remainder = [1];
      for (let i = 0; i < Math.max(p, r); i++)
        remainder.push((10 * remainder[i]) % expected);
      expect(remainder[p]).toBe(remainder[q]);
      expect(remainder[r]).toBe(remainder[s]);
      expect(remainder.indexOf(remainder[initial], initial + 1)).toBe(
        initial + g,
      );
      expect(
        remainder
          .slice(0, initial)
          .every((v, i) => remainder.lastIndexOf(v) === i),
      ).toBe(true);
      const power = (k: number) => BigInt(10) ** BigInt(k);
      const a = power(p) - power(q),
        b = power(r) - power(s);
      expect(a % b).not.toBe(BigInt(0));
      expect(b % a).not.toBe(BigInt(0));
      expect(a).toBeGreaterThan(BigInt(expected));
      expect(b).toBeGreaterThan(BigInt(expected));
      expect(row.branch).toBe(
        (q < s ? p : r) >= Math.max(q, s) ? "one-repeat" : "several-repeats",
      );
    }
  });

  it("한 간격이 다른 간격을 나누는 바깥 문제도 풀고 거꾸로 쓴 자릿수는 거부한다", () => {
    const text = tails.cases[0].content;
    expect(tails.solve(change(tails, text, [4, 1, 9, 3]))).toBe(
      "$N=9990$, 가장 작은 $x$는 $\\frac{1}{9990}$",
    );
    expect(() => tails.solve(change(tails, text, [3, 4, 7, 5]))).toThrow();
  });

  it("두 학생의 바르게 옮긴 식을 전부 조사하고 해가 없는 원래 식과 부호가 달라지는 해를 검산한다", () => {
    for (const row of copies.cases) {
      const [p, m, q, n, u, v, r, s] = values(row.content);
      expect(row.parameters).toEqual({ p, m, q, n, u, v, r, s });
      // A copied system must determine the pair the student reported.
      for (const [x, y] of [
        [u, v],
        [r, s],
      ])
        expect((m - p * y) * (n - q * x)).not.toBe(p * q * x * y);
      const outputs: string[] = [];
      // Every coefficient appears as a correctly copied one. For these
      // positive integral instances it is bounded by its row's right side.
      for (let a = 1; a <= m; a++)
        for (let b = 1; b <= n; b++) {
          const matches = (x: number, y: number) =>
            Number(a * x + p * y === m) + Number(q * x + b * y === n);
          if (matches(u, v) !== 1 || matches(r, s) !== 1) continue;
          const label = `$(a,b)=(${a},${b})$일 때`;
          const solutions: string[] = [];
          for (let x = -24; x <= 24; x++)
            for (let y = -24; y <= 24; y++)
              if (a * x + p * y === m && q * x + b * y === n)
                solutions.push(`$(x,y)=(${x},${y})$`);
          if (!solutions.length) {
            expect(p * q).toBe(a * b);
            expect(m * q).not.toBe(n * a);
          } else {
            expect(solutions.length).toBe(1);
            expect(p * q).not.toBe(a * b);
          }
          outputs.push(`${label} ${solutions[0] ?? "해 없음"}`);
        }
      expect(outputs).toHaveLength(2);
      expect(row.answer.split(", ").sort()).toEqual(outputs.sort());
      expect(row.branch).toBe(
        outputs.some((t) => t.includes("해 없음"))
          ? "inconsistent-original"
          : "two-solvable-originals",
      );
    }
  });

  it("같은 계수가 두 번 옳을 수 있으면 유한한 목록을 거부하고 범위 밖 유리수 계수도 다룬다", () => {
    const text = copies.cases[0].content;
    expect(copies.solve(change(copies, text, [2, 8, 3, 14, 1, 1, 3, 2]))).toBe(
      "$(a,b)=(6,\\frac{5}{2})$일 때 $(x,y)=(-\\frac{8}{9},\\frac{20}{3})$, $(a,b)=(\\frac{4}{3},11)$일 때 $(x,y)=(\\frac{90}{13},-\\frac{8}{13})$",
    );
    expect(() =>
      copies.solve(change(copies, text, [2, 8, 3, 14, 1, 3, 2, 2])),
    ).toThrow();
    expect(copies.solve(change(copies, text, [2, 8, 3, 14, 1, 1, 4, 2]))).toBe(
      "$(a,b)=(6,1)$일 때 해 없음, $(a,b)=(1,11)$일 때 $(x,y)=(12,-2)$",
    );
  });
});

function tuplesIn(answer: string) {
  return [...answer.matchAll(/\$\((\d+(?:,\d+)+)\)\$/g)].map((m) =>
    m[1].split(",").map(Number),
  );
}

describe("두 자로 잰 띠의 길이", () => {
  it("가능한 모든 기울기에서 실제 길이와 두 오차를 대조하고 기록이 줄어든 경우도 포함한다", () => {
    let decreasing = false;
    for (const row of rulers.cases) {
      const [a, u, b, v, c, w, d, z] = values(row.content);
      expect(row.parameters).toEqual({ a, u, b, v, c, w, d, z });
      const times = [a, b, c, d],
        measures = [u, v, w, z];
      if (u > v || v > w || w > z) decreasing = true;
      // Some two times share a ruler, so the entire reduced slope grid
      // lies within these numerator/denominator bounds.
      const possible: number[][] = [];
      const range = Math.max(...measures) - Math.min(...measures);
      for (let den = 1; den <= d - a; den++)
        for (let num = 1; num <= range; num++) {
          if (gcd(num, den) !== 1) continue;
          const starts = measures.map(
            (height, i) => den * height - num * times[i],
          );
          const min = Math.min(...starts),
            max = Math.max(...starts);
          const doubleStart = min + max,
            doubleError = max - min;
          if (doubleStart <= 0 || doubleError === 0) continue;
          if (
            starts.some(
              (value) => Math.abs(2 * value - doubleStart) !== doubleError,
            )
          )
            continue;
          possible.push([
            doubleStart / (2 * den),
            num / den,
            doubleError / (2 * den),
          ]);
        }
      possible.sort((p, q) => p[1] - q[1]);
      expect(tuplesIn(row.answer)).toEqual(possible);
      const [s, m, e] = possible[0];
      const long = measures.filter(
        (height, i) => height === s + m * times[i] + e,
      ).length;
      expect(row.branch).toBe(
        possible.length === 2
          ? "two-rates"
          : long === 2
            ? "two-each"
            : "three-on-one",
      );
      // Without equal bias magnitudes, shift the true starting length and
      // compensate unequally on both rulers without changing a single record.
      expect(
        measures.every((reading, i) => {
          const bias = reading - (s + e / 2 + m * times[i]);
          return bias === e / 2 || bias === (-3 * e) / 2;
        }),
      ).toBe(true);
    }
    expect(decreasing).toBe(true);
  });

  it("분수인 길이와 기울기를 정확히 구하고 시각 중복·오차 소멸·감소만 가능한 기록은 거부한다", () => {
    const text = rulers.cases[0].content;
    expect(
      rulers.solve(change(rulers, text, [1, 22, 3, 24, 7, 30, 9, 34])),
    ).toBe("$(20,\\frac{3}{2},\\frac{1}{2})$");
    for (const input of [
      [1, 22, 3, 24, 3, 30, 9, 34],
      [1, 10, 2, 12, 3, 14, 4, 16],
      [1, 20, 2, 19, 3, 18, 4, 17],
    ])
      expect(() => rulers.solve(change(rulers, text, input))).toThrow();
  });
});

describe("순환하는 숫자의 복원", () => {
  it("모든 두 자리 배열에서 차와 기약분모를 직접 구하고 각 조건을 하나씩 빼 본다", () => {
    for (const row of dot.cases) {
      const [digit, den] = printed(dot, row.content);
      expect(row.parameters).toEqual({ digit, den });
      const positive: number[][] = [],
        negative: number[][] = [];
      let onlyGap = 0,
        onlyDen = 0;
      for (let a = 0; a <= 9; a++)
        for (let b = 0; b <= 9; b++) {
          const x = 10 * a + b,
            y = 10 * a + b - a;
          // Use cross products of the two exact fractions, before any
          // cancellation. This includes tails of all zeroes and all nines.
          const dif = x * 90 - y * 99;
          const hasGap = Math.abs(dif) * 990 === 99 * 90 * digit;
          const hasDen = 90 / gcd(y, 90) === den;
          if (hasGap) onlyGap++;
          if (hasDen) onlyDen++;
          if (hasGap && hasDen) (dif > 0 ? positive : negative).push([a, b]);
        }
      const [xLarger, yLarger] = row.answer.split(", $y$가 클 때 ");
      expect(tuplesIn(xLarger)).toEqual(positive);
      expect(tuplesIn(yLarger)).toEqual(negative);
      expect(positive.map(([a, b]) => [9 - a, 9 - b]).reverse()).toEqual(
        negative,
      );
      expect(row.steps.some((s) => s.includes("$y'-x'=x-y$"))).toBe(true);
      expect(Math.min(positive.length, negative.length)).toBeGreaterThan(0);
      expect(Math.min(onlyGap, onlyDen)).toBeGreaterThan(
        positive.length + negative.length,
      );
      expect(row.branch).toBe(
        (
          {
            90: "already-reduced",
            45: "only-two",
            30: "only-three",
            15: "two-and-three",
          } as Record<number, string>
        )[den],
      );
    }
  });

  it("분모로 약분하는 수를 잘못 짐작한 반례와 주어진 차가 불가능한 분모를 구별한다", () => {
    const text = dot.cases[0].content;
    expect(dot.solve(change(dot, text, [5, 6]))).toBe(
      "$x$가 클 때 $(8,3)$, $y$가 클 때 $(1,6)$",
    );
    expect(dot.solve(change(dot, text, [1, 10]))).toBe(
      "$x$가 클 때 $(1,0)$, $y$가 클 때 $(8,9)$",
    );
    for (const input of [
      [10, 90],
      [1, 45],
      [2, 30],
      [4, 7],
    ])
      expect(() => dot.solve(change(dot, text, input))).toThrow();
  });

  it("세 숫자의 천 가지 전체 배열을 나열해 순환 부분의 합과 탈락 사유를 확인한다", () => {
    const shifts = new Set<number>();
    for (const row of rotated.cases) {
      const [num, den] = printed(rotated, row.content);
      expect(row.parameters).toEqual({ num, den });
      expect(gcd(num, den)).toBe(1);
      const found: number[][] = [];
      for (let a = 0; a <= 9; a++)
        for (let b = 0; b <= 9; b++)
          for (let c = 0; c <= 9; c++) {
            const first = Number(`${b}${c}${a}`) - b;
            const second = Number(`${c}${a}${b}`) - c;
            if ((first + second) * den === num * 990) found.push([a, b, c]);
          }
      expect(tuplesIn(row.answer)).toEqual(found);
      const n = (990 * num) / den;
      const t = n % 11;
      expect(t).toBeGreaterThanOrEqual(2);
      expect(t).toBeLessThanOrEqual(9);
      shifts.add(t);
      const other = [t, t - 11].find(
        (k) => !found.some(([, b, c]) => b - c === k),
      );
      if (other === undefined) expect(row.branch).toBe("both-differences");
      else {
        const a = ((n - 100 * other) / 11) % 19;
        expect(row.branch).toBe(
          a > 9 ? "large-remainder" : "other-digit-outside",
        );
      }
    }
    expect(shifts.size).toBeGreaterThanOrEqual(5);
  });

  it("받아올림 뒤 유한소수가 되는 합과 없는 합도 사례표 없이 구별한다", () => {
    const text = rotated.cases[0].content;
    expect(rotated.solve(change(rotated, text, [2, 1]))).toBe("$(9,9,9)$");
    expect(rotated.solve(change(rotated, text, [10, 11]))).toBe(
      "$(0,9,0)$, $(5,3,5)$",
    );
    expect(rotated.solve(change(rotated, text, [79, 110]))).toBe(
      "$(1,7,0)$, $(6,1,5)$",
    );
    for (const input of [
      [1, 1],
      [1, 7],
      [21, 10],
    ])
      expect(() => rotated.solve(change(rotated, text, input))).toThrow();
  });
});

describe("해의 조건으로 연립방정식을 거꾸로 풀기", () => {
  it("공통인 해를 원래 두 식의 모든 항에 대입하고 예외에서만 첫 식 전체가 남는지 확인한다", () => {
    for (const row of same.cases) {
      const [p, q, m, r, h, d, c] = values(row.content);
      expect(row.parameters).toEqual({ p, q, m, r, h, d, c });
      const [x, y, a, k] = values(row.answer);
      expect(p * x + q * y).toBe(m);
      expect(x + h * y).toBe(d);
      expect(r * x + a * y).toBe(c);
      // Constant-free equations are independent and y is nonzero,
      // so the shared pair fixes a unique constant.
      expect(p * h).not.toBe(q);
      expect(y).not.toBe(0);
      expect(row.branch).toBe(
        k === -r
          ? "zero-row"
          : k < -r
            ? "negative-multiple"
            : "positive-multiple",
      );
      const satisfies = (key: number, u: number, v: number) =>
        p * u + q * v === m &&
        (key + r) * u + (h * key + a) * v === d * key + c;
      for (let offset = -12; offset <= 12; offset++) {
        const key = k + offset;
        expect(satisfies(key, x, y)).toBe(true);
        // All first-equation solutions lie along (x+qt,y-pt). The
        // coefficient of t is linear in the key with nonzero slope.
        expect((key + r) * q - (h * key + a) * p).toBe(
          offset === 0 ? 0 : (q - p * h) * offset,
        );
        for (const t of [-2, -1, 1, 2])
          expect(satisfies(key, x + q * t, y - p * t)).toBe(offset === 0);
      }
      // One observation of a unique pair by itself would leave other a's.
      expect(
        [a - 1, a + 1].some((z) => p * (h * (k + 1) + z) !== q * (k + 1 + r)),
      ).toBe(true);
    }
  });

  it("예외가 영이거나 분수인 경우를 풀고 상수가 정해지지 않는 조건은 거부한다", () => {
    const text = same.cases[0].content;
    expect(same.solve(change(same, text, [2, 3, 8, 4, 2, 5, 16]))).toBe(
      "공통인 해는 $(1,2)$이고 $a=6$이며, 해가 무수히 많은 경우는 오직 $k=0$일 때",
    );
    expect(same.solve(change(same, text, [2, 3, 8, 4, 3, 8, 11]))).toBe(
      "공통인 해는 $(0,\\frac{8}{3})$이고 $a=\\frac{33}{8}$이며, 해가 무수히 많은 경우는 오직 $k=\\frac{5}{4}$일 때",
    );
    for (const data of [
      [2, 4, 8, 4, 2, 4, 16],
      [2, 3, 8, 4, 2, 4, 16],
    ])
      expect(() => same.solve(change(same, text, data))).toThrow();
  });

  it("가능한 자연수 계수를 전수 조사하고 두 방향의 해 및 계수만 고정되는 경우를 검증한다", () => {
    let bothNegative = false;
    for (const row of natural.cases) {
      const [p, m, q, n, d] = printed(natural, row.content);
      expect(row.parameters).toEqual({ p, m, q, n, d });
      // From y <= x+d and x <= y+d, positive x,y imply the following
      // independent finite bounds on a,b. No factor enumeration is used.
      const results: number[][] = [];
      for (let a = 1; a <= m + p * (d + 1); a++)
        for (let b = 1; b <= n + q * (d + 1); b++) {
          const div = a * b - p * q;
          if (div <= 0) continue;
          const x = (m * b + p * n) / div,
            y = (n * a + q * m) / div;
          if (x % 1 || y % 1 || Math.abs(x - y) !== d) continue;
          expect(a * x - p * y).toBe(m);
          expect(b * y - q * x).toBe(n);
          results.push([x, y, a, b]);
        }
      results.sort(([a, b], [c, d]) => a - c || b - d);
      expect(tuplesIn(row.answer)).toEqual(results);
      expect(results.length).toBeGreaterThanOrEqual(2);
      const orders = new Set(results.map(([x, y]) => Math.sign(x - y)));
      expect(row.branch).toBe(
        m === p * d || n === q * d
          ? "forced-coefficient"
          : orders.size === 1
            ? "one-order"
            : "both-orders",
      );
      if (m < p * d && n < q * d) bothNegative = true;
      // Without the unsigned-gap condition x=y=1 always works.
      expect(results.some(([x, y]) => x === 1 && y === 1)).toBe(false);
    }
    expect(bothNegative).toBe(true);
  });

  it("두 방향 모두 곱이 영인 새 식과 자연수 해가 없는 식을 구별한다", () => {
    const page = natural.cases[0].content;
    expect(natural.solve(change(natural, page, [1, 1, 1, 1, 1]))).toBe(
      "$(1,2,3,1)$, $(2,1,1,3)$, $(2,3,2,1)$, $(3,2,1,2)$",
    );
    expect(() =>
      natural.solve(change(natural, page, [2, 2, 2, 2, 2])),
    ).toThrow();
  });
});
