import katex from "katex";
import { describe, expect, it } from "vitest";
import bank from "../../data/concept-blank/m3.json";
import lessons from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { displayWidth } from "@/lib/math/displayWidth";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m3DepthFamilies } from "@/lib/examStudy/families/reasoning/m3Depth";
import { m3MediumFamilies } from "@/lib/examStudy/families/reasoning/m3Medium";
import {
  m3RootsAnchors,
  m3RootsFamilies,
} from "@/lib/examStudy/families/reasoning/m3Roots";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import type {
  ReasoningCase,
  ReasoningFamily,
} from "@/lib/examStudy/families/reasoning/types";

function family(name: string) {
  const found = m3RootsFamilies.find(
    (author) => author.id === `reasoning-m3-${name}`,
  );
  if (!found) throw new Error(name);
  return found;
}

const extra = family("extra-solution");
const bars = family("bar-length");
const totals = family("negative-total");
const counts = family("negative-counts");
const gaps = family("ordered-gaps");

const plain = (s: string) => s.replace(/\\mathrm\{([a-zA-Z])\}/g, "$1");
const numbers = (s: string) =>
  Array.from(s.matchAll(/-?\d+/g), (m) => Number(m[0]));
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const ascending = (a: number, b: number) => a - b;
const listed = (ns: number[]) => ns.map((n) => `$${n}$`).join(", ");
const tuples = (rows: number[][]) =>
  rows.map((row) => `$(${row.join(",")})$`).join(", ");
function replaceNumbers(content: string, ns: number[]) {
  let i = 0;
  const result = content.replace(/\d+/g, () => String(ns[i++]));
  if (i !== ns.length) throw new Error("수치 개수가 다릅니다.");
  return result;
}

// A rejected prompt is never evidence that a condition matters. Hold every
// other printed number fixed and look for an actual second solvable task.
function differs(
  f: ReasoningFamily,
  task: ReasoningCase,
  indices: number[],
  options: number[],
) {
  const ns = Array.from(task.content.matchAll(/\d+/g), (m) => Number(m[0]));
  const witness = options.some((value) => {
    const revised = ns.map((n, i) => (indices.includes(i) ? value : n));
    try {
      return f.solve(replaceNumbers(task.content, revised)) !== task.answer;
    } catch {
      return false;
    }
  });
  expect(witness, `${task.content} / ${indices}`).toBe(true);
}

it("교재와 대본에서 확인한 개념을 실제 차시에만 연결한다", () => {
  const lesson = lessons.find((l) => l.conceptIds.includes("m3-01-01-c2"))!;
  const terms: Record<string, string> = {
    "m3-01-01-c2": "근호",
    "m3-01-01-c3": "양의 제곱근",
    "m3-01-01-c4": "음의 제곱근",
    "m3-01-01-c6": "제곱근 $a$",
    "m3-01-01-c7": "$\\pm$",
  };
  expect(Object.keys(m3RootsAnchors).sort()).toEqual(
    m3RootsFamilies.map((f) => f.id).sort(),
  );
  for (const f of m3RootsFamilies) {
    expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
    expect(f.grade).toBe("중3");
    expect(f.section).toBe(lesson.sectionKey.split("::").at(-1));
    const ids = m3RootsAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(lesson.conceptIds).toContain(id);
      expect(terms[id]).toBeTruthy();
      expect(bank.concepts.find((c) => c.id === id)).toMatchObject({
        term: terms[id],
        section: lesson.sectionKey,
      });
    }
  }
  const middle = m3RootsFamilies.filter((f) => f.difficulty === "심화중");
  expect(middle.length).toBeGreaterThanOrEqual(5);
  expect(new Set(middle.flatMap((f) => m3RootsAnchors[f.id]))).toEqual(
    new Set(Object.keys(terms)),
  );
});

it("기존 심화중·심화상과 유형 이름, 발상, 발문이 겹치지 않는다", () => {
  const all = [...m3DepthFamilies, ...m3MediumFamilies, ...m3RootsFamilies];
  for (const key of ["id", "title", "insight"] as const)
    expect(new Set(all.map((f) => f[key])).size).toBe(all.length);
  const prompts = all.flatMap((f) =>
    f.cases.map((c) => plain(c.content).replace(/[\s$]/g, "")),
  );
  expect(new Set(prompts).size).toBe(prompts.length);
});

for (const f of m3RootsFamilies) {
  describe(f.title, () => {
    it("발문 전수 독립 검산과 실제 출제 순환에서 정답과 풀이 갈래의 분포를 확인한다", () => {
      const adapter = createReasoningFamily(f);
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      for (const key of ["parameters", "content", "methods", "steps"] as const)
        expect(new Set(f.cases.map((c) => stableStringify(c[key]))).size).toBe(
          n,
        );
      for (const key of ["answer", "branch"] as const) {
        const freq = new Map<string, number>();
        for (const c of f.cases) freq.set(c[key], (freq.get(c[key]) ?? 0) + 1);
        expect(freq.size).toBeGreaterThanOrEqual(2);
        expect(Math.max(...freq.values())).toBeLessThanOrEqual(n / 2);
      }
      const cycle = f.cases.map((_, i) => {
        const draft = adapter.generate(-31, i);
        const row = f.cases.find((c) => c.content === draft.content)!;
        expect(f.solve(row.content), row.content).toBe(row.answer);
        expect(f.solve(row.content.replaceAll(" ", "\n"))).toBe(row.answer);
        expect(verifyDraft(adapter, draft).errors, draft.content).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].errors = ["다른 기준"];
        for (const edit of [
          { answer: row.answer + "." },
          { content: row.content + " 예외가 있다." },
          { parameters: { ...row.parameters, answer: row.answer } },
          { solution: row.steps.slice(1).join("\n") },
          { rubric },
          { figureSpec: { version: 1 } },
        ])
          expect(adapter.verify({ ...draft, ...edit }).valid).toBe(false);
        return row;
      });
      expect(new Set(cycle).size).toBe(n);
      for (const [i, c] of cycle.entries()) {
        expect(c.branch).toMatch(/^[가-힣 ]+$/);
        expect(c.branch).not.toBe(cycle[(i + 1) % n].branch);
        expect(c.answer).not.toBe(cycle[(i + 1) % n].answer);
      }
      const wrong = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "오답" })),
      });
      expect(wrong.verify(wrong.generate(0, 0)).valid).toBe(false);
    });

    it("기호·어절·숫자 한 자리씩 훼손하거나 별도 조건을 붙이면 거부한다", () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const broken = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(broken);
          } catch {
            continue;
          }
          throw new Error(broken);
        }
        for (const broken of [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 단, 한 경우만 구한다.",
          content.replace(/\d+/, "001"),
          content.replace(/\d+/, "99999999999999"),
          content.replace(/\$[^$]+\$/, ""),
        ])
          expect(() => f.solve(broken), broken).toThrow();
        expect(() => f.solve(content, { kind: "irrelevant" })).toThrow();
      }
    });

    it("지면 너비, 평서문과 조사, 단계별 다른 채점 근거 및 로만체 수식을 검증한다", () => {
      const formulas = new Set<string>();
      for (const row of f.cases) {
        expect(proofreadReasoningCase(f, row).changes).toEqual([]);
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
        expect(row.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(row.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect
          .soft(estimateSolutionPx(row.steps.join("\n\n")), row.content)
          .toBeLessThan(JASEUP_MEASURED_PX.answerSolutionsFull);
        expect(row.methods.length).toBeGreaterThanOrEqual(3);
        for (const step of row.steps) expect(step).toMatch(/다\.$/);
        for (const m of row.methods) {
          const fields = Object.values(m);
          expect(new Set(fields).size).toBe(4);
          for (const field of fields) {
            expect(field.length).toBeGreaterThan(10);
            expect.soft(displayWidth(field), field).toBeLessThan(110);
          }
        }
        const text = [
          f.insight,
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap(Object.values),
        ].join("\n");
        expect(text).not.toMatch(
          /NaN|undefined|Infinity|\$\$|[?？①-⑳]|\d+\s*단계|(?:보자|하자|놓자|쓰자|합니다|해요)\.|미분|판별식|로그|귀류법|등차수열|모듈러/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect.soft(josaFaults(text), row.content).toEqual([]);
        const words = text.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
          formulas.add(tex);
          return "";
        });
        expect(words).not.toMatch(/[$\\a-zA-Z]/);
      }
      for (const tex of formulas) {
        expect.soft(displayWidth(`$${tex}$`), tex).toBeLessThanOrEqual(52);
        expect(
          tex.replace(/\\mathrm\{[a-zA-Z]\}|\\[a-zA-Z]+/g, ""),
        ).not.toMatch(/[a-zA-Z]/);
        katex.renderToString(tex, {
          strict: "error",
          throwOnError: true,
          trust: false,
        });
      }
    });
  });
}

it("계수 복원은 두 해와 우변에 모두 의존하며 원래 계수와 잘못 읽은 계수의 해를 구분한다", () => {
  const shapes = new Set<string>(),
    ratios = new Set<number>();
  for (const c of extra.cases) {
    const [rhs, u, v] = numbers(c.content);
    const sign = plain(c.content).includes("b+") ? "+" : "-";
    expect(c.parameters).toEqual({ sign, rhs, u, v });
    shapes.add([sign, Math.sign(rhs), Math.sign(u), Math.sign(v)].join());
    ratios.add(Math.min(Math.abs(u / v), Math.abs(v / u)));
    const hits: number[][] = [];
    // The printed divisions give integral coefficients. Twice b and twice
    // sqrt(a) are therefore integers, each bounded by 2 |rhs|.
    const radius = 2 * Math.abs(rhs);
    for (let b = -radius; b <= radius; b++)
      for (let r = 1; r <= radius; r++) {
        const full = sign === "+" ? b + r : b - r;
        const wrong = sign === "+" ? b - r : b + r;
        for (const [x, y] of [
          [u, v],
          [v, u],
        ])
          if (full * x === 2 * rhs && wrong * y === 2 * rhs)
            hits.push([(r * r) / 4, b / 2, x]);
      }
    expect(hits).toEqual([numbers(c.answer)]);
    const [a, b, x] = hits[0];
    const rejected = x === u ? v : u;
    const term = (sign === "+" ? 1 : -1) * Math.sqrt(a);
    expect((b + term) * x).toBe(rhs);
    expect((b + term) * rejected).not.toBe(rhs);
    expect((b - term) * rejected).toBe(rhs);
    const flipped = c.content.replace(
      `${sign}\\sqrt`,
      sign === "+" ? "-\\sqrt" : "+\\sqrt",
    );
    expect(numbers(extra.solve(flipped))).toEqual([a, b, rejected]);
    for (const i of [0, 1, 2]) differs(extra, c, [i], range(1, 9));
  }
  expect(shapes.size).toBe(12);
  expect(ratios.size).toBe(12);
  const text = extra.cases[0].content;
  expect(numbers(extra.solve(replaceNumbers(text, [24, 3, 6])))).toEqual([
    4, 6, 3,
  ]);
  expect(plain(extra.solve(replaceNumbers(text, [3, 1, 2])))).toBe(
    "$a=\\frac{9}{16}$, $b=\\frac{9}{4}$, $x=1$",
  );
  expect(() => extra.solve(replaceNumbers(text, [24, 3, 3]))).toThrow();
  expect(() => extra.solve(replaceNumbers(text, [24, 0, 1]))).toThrow();
});

it("근호의 두 끝을 따로 전수 검사하고 자연수 제한, 영과 나머지의 효과를 구별한다", () => {
  const differences = new Set<number>(),
    boundaries = new Set<string>();
  for (const c of bars.cases) {
    const line = plain(c.content);
    const [p, change, p2, change2] = numbers(line);
    const form = line.includes("\\frac")
      ? "quotient"
      : line.includes("-n")
        ? "difference"
        : "product";
    expect([p, change]).toEqual([p2, change2]);
    expect(c.parameters).toEqual({ form, p, change });
    differences.add(Math.abs(change));
    // The absolute difference of unequal nonnegative integral roots is at
    // least one, so neither root can exceed the difference of their squares.
    const bound = Math.max(p, change ** 2);
    const actual: number[] = [];
    let shortOnly = false,
      longOnly = false,
      relaxed = false;
    const radicand = (n: number) =>
      form === "product" ? p * n : form === "quotient" ? p / n : p - n;
    for (let n = 1; n <= bound; n++) {
      const value = radicand(n);
      const short = Number.isInteger(Math.sqrt(value) + change);
      const long = Number.isInteger(Math.sqrt(value + change));
      if (short && long) {
        actual.push(n);
        if (value === 0) boundaries.add("short");
        if (value + change === 0) boundaries.add("long");
      }
      if (short && !long && value + change >= 0) shortOnly = true;
      if (long && !short && value >= 0) longOnly = true;
    }
    for (let x = 0; x <= Math.abs(change); x++) {
      const n =
        form === "product"
          ? (x * x) / p
          : form === "quotient"
            ? p / (x * x)
            : p - x * x;
      if (!Number.isFinite(n) || (Number.isInteger(n) && n > 0)) continue;
      if (Number.isInteger(Math.sqrt(x * x + change))) relaxed = true;
    }
    expect(listed(actual)).toBe(c.answer);
    expect(shortOnly, c.content).toBe(true);
    expect(longOnly, c.content).toBe(true);
    expect(relaxed, c.content).toBe(true);
    differs(bars, c, [0, 2], form === "product" ? range(2, 9) : range(1, 300));
    differs(bars, c, [1, 3], range(1, 99));
    expect(() =>
      bars.solve(
        replaceNumbers(c.content, [
          p + 1,
          Math.abs(change),
          p,
          Math.abs(change),
        ]),
      ),
    ).toThrow();
    expect(() => bars.solve(replaceNumbers(c.content, [p, 2, p, 2]))).toThrow();
  }
  expect(boundaries).toEqual(new Set(["short", "long"]));
  expect(differences.size).toBe(bars.cases.length);
  expect(bars.solve(replaceNumbers(bars.cases[0].content, [2, 5, 2, 5]))).toBe(
    "$2$",
  );
});

it("음의 제곱근 하나가 두 후보를 가르고 그 조건을 빼면 실제로 다른 합이 된다", () => {
  const shapes = new Set<string>();
  for (const c of totals.cases) {
    const [, p0, q0, d0, s0] =
      /\$(\d*)x([+-]\d+)y=(-?\d+)\$이고 \$\1a\+\d+b=(\d+)\$/.exec(
        plain(c.content),
      )!;
    const p = +(p0 || 1),
      q = Number(q0),
      d = Number(d0),
      s = Number(s0);
    expect(c.parameters).toEqual({ p, q, linear: d, squares: s });
    shapes.add([p, q, s / (d * d)].join());
    const agrees = (x: number, y: number) => p * x + q * y === d;
    const squares = (x: number, y: number) =>
      p * x * x + Math.abs(q) * y * y === s;
    const radius = Math.ceil(Math.sqrt(s));
    const hits: number[][] = [];
    // A line and this equation in the two squares have at most two
    // common points: after substitution the leading coefficient is positive.
    for (let x = -radius; x <= radius; x++)
      for (let y = -radius; y <= radius; y++)
        if (agrees(x, y) && squares(x, y)) hits.push([x, y]);
    expect(hits).toHaveLength(2);
    const [[x, y], [wrong, other]] = hits;
    expect(x).toBeLessThan(0);
    expect(wrong).toBeGreaterThan(0);
    expect(-wrong - Math.abs(other)).not.toBe(x - Math.abs(y));
    expect(numbers(c.answer)).toEqual([y, x - Math.abs(y)]);
    expect(squares(x, -y) && !agrees(x, -y)).toBe(true);
    expect(agrees(x + q, y - p) && !squares(x + q, y - p)).toBe(true);
    const opposite = c.content.replace(
      q0 + "\\mathrm{y}",
      (q < 0 ? "+" : "-") + Math.abs(q) + "\\mathrm{y}",
    );
    expect(numbers(totals.solve(opposite))).toEqual([-y, x - Math.abs(y)]);
    const last = numbers(c.content).length - 1;
    differs(totals, c, [last], range(1, 999));
    differs(totals, c, [last - (p === 1 ? 2 : 3)], range(1, 99));
  }
  expect(shapes.size).toBe(totals.cases.length);
  const text = totals.cases[0].content;
  expect(numbers(totals.solve(replaceNumbers(text, [3, 12, 3, 84])))).toEqual([
    -1, -10,
  ]);
  expect(() => totals.solve(replaceNumbers(text, [3, 8, 3, 1]))).toThrow();
  expect(() => totals.solve(replaceNumbers(text, [3, 8, 2, 28]))).toThrow();
  expect(() => totals.solve(replaceNumbers(text, [3, 16, 3, 76]))).toThrow();
});

it("두 줄의 모든 음수 개수를 직접 대입하고 한 줄의 선택을 막은 결과 및 정수 조건과 대조한다", () => {
  const equations = new Set<string>();
  for (const c of counts.cases) {
    const [top, topSquare, bottom, bottomSquare, target] = numbers(c.content);
    expect(c.parameters).toEqual({
      top,
      topSquare,
      bottom,
      bottomSquare,
      target,
    });
    const a = Math.sqrt(topSquare),
      b = Math.sqrt(bottomSquare);
    const hits: number[][] = [];
    for (let i = 0; i <= top; i++)
      for (let j = 0; j <= bottom; j++) {
        if (a * (top - 2 * i) + b * (bottom - 2 * j) === target)
          hits.push([i, j]);
      }
    expect(hits.length).toBeGreaterThanOrEqual(2);
    equations.add([a, b, (a * top + b * bottom - target) / 2].join());
    const sums = hits.map(([i, j]) => i + j).sort(ascending);
    expect(new Set(sums).size).toBe(sums.length);
    expect(listed(sums)).toBe(c.answer);
    for (const [index, size] of [top, bottom].entries()) {
      for (const fixed of [0, size])
        expect(hits.filter((h) => h[index] === fixed).length).toBeLessThan(
          sums.length,
        );
    }
    // A point strictly between consecutive attainable totals would
    // satisfy the sum but would use nonintegral numbers of cells.
    const [[i, j], [u, v]] = hits;
    const m = i + (u - i) / (2 * b),
      n = j + (v - j) / (2 * b);
    expect(a * (top - 2 * m) + b * (bottom - 2 * n)).toBeCloseTo(target, 12);
    expect(Number.isInteger(m + n)).toBe(false);
    for (const idx of [0, 2]) differs(counts, c, [idx], range(1, 19));
    for (const idx of [1, 3])
      differs(
        counts,
        c,
        [idx],
        range(1, 9).map((k) => k * k),
      );
    differs(counts, c, [4], range(1, 50));
  }
  expect(equations.size).toBe(counts.cases.length);
  const text = counts.cases[0].content;
  expect(counts.solve(replaceNumbers(text, [3, 4, 2, 9, 0]))).toBe("$2$, $3$");
  expect(() => counts.solve(replaceNumbers(text, [3, 4, 2, 9, 1]))).toThrow();
  expect(() => counts.solve(replaceNumbers(text, [3, 4, 2, 8, 1]))).toThrow();
});

it("반대 부호인 두 수의 자리와 한 수의 부호를 실제로 정렬하고 같아진 간격의 영을 제외한다", () => {
  const ratios = new Set<number>();
  let equal = false;
  for (const c of gaps.cases) {
    const [width, left, right] = numbers(c.content);
    expect(c.parameters).toEqual({ width, left, right });
    ratios.add(left / right);
    const fits = (r: number, s: number) => {
      const [a, b, d] = [-r, r, s].sort(ascending);
      return d - a === width && (b - a) * right === (d - b) * left;
    };
    // Both gaps are integral in this corpus. Distances from the first
    // point are integers, so its opposite and the third are on a half grid.
    const actual: number[][] = [],
      relaxed: number[][] = [];
    for (let i = 1; i <= width; i++)
      for (let j = 1; j <= 2 * width; j++) {
        const r = i / 2,
          s = j / 2;
        if (fits(r, s)) actual.push([-r, r, s].sort(ascending));
        if (fits(r, -s)) relaxed.push([-r, r, -s].sort(ascending));
      }
    expect(tuples(actual)).toBe(c.answer);
    expect(relaxed.length).toBeGreaterThan(0);
    expect(relaxed.every((row) => row[1] < 0)).toBe(true);
    expect(actual.every((row) => row[1] > 0)).toBe(true);
    expect(actual.length).toBe(left > right ? 2 : 1);
    expect(fits(width / 2, 0)).toBe(left === right);
    if (left === right) equal = true;
    for (const i of [0, 1, 2]) differs(gaps, c, [i], range(1, 6));
  }
  expect(equal).toBe(true);
  expect(ratios.size).toBe(gaps.cases.length);
  const text = gaps.cases[0].content;
  expect(gaps.solve(replaceNumbers(text, [9, 2, 1]))).toBe(
    "$(-3,3,6)$, $(-\\frac{9}{2},\\frac{3}{2},\\frac{9}{2})$",
  );
  expect(() => gaps.solve(replaceNumbers(text, [9, 2, 0]))).toThrow();
});
