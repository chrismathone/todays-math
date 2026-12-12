import { readFileSync } from "node:fs";
import { window } from "@/lib/examStudy/families/reasoning/g5Reach/window";
import { diagonals } from "@/lib/examStudy/families/reasoning/g5Reach/diagonals";
import { lockers } from "@/lib/examStudy/families/reasoning/g5Reach/lockers";
import { switches } from "@/lib/examStudy/families/reasoning/g5Reach/switches";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { scalar, sub } from "@/lib/examStudy/reinforcementMath";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g5ReachAnchors,
  g5ReachFamilies,
} from "@/lib/examStudy/families/reasoning/g5Reach";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { admissions } from "@/lib/examStudy/families/reasoning/g5Reach/admissions";
import { theatre } from "@/lib/examStudy/families/reasoning/g5Reach/theatre";
import { pebbles } from "@/lib/examStudy/families/reasoning/g5Reach/pebbles";
import { draw } from "@/lib/examStudy/families/reasoning/g5Reach/draw";

const ints = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const add = (values: number[]) => values.reduce((a, b) => a + b, 0);
const tuples = (s: string) =>
  Array.from(s.matchAll(/\$\(([\d, ]+)\)\$/g), (match) => ints(match[1]));
const powerSet = (values: number[]) =>
  values.reduce<number[][]>(
    (sets, value) => [...sets, ...sets.map((set) => [...set, value])],
    [[]],
  );
const lessons = ["e5-1-6-5", "e5-1-3-1", "e5-2-1-3", "e5-2-6-3"];

it("두 교재의 같은 차시에 실린 개념을 두 난도에서 실제로 공유한다", () => {
  const bank = JSON.parse(readFileSync("data/concept-blank/e5.json", "utf8"))
    .concepts as { id: string; section: string }[];
  const scripts = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e5.json", "utf8"),
  ) as { sectionKey: string; conceptIds: string[] }[];
  expect(Object.keys(g5ReachAnchors).sort()).toEqual(
    g5ReachFamilies.map((row) => row.id).sort(),
  );
  expect(g5ReachFamilies).toHaveLength(lessons.length * 2);
  for (const f of g5ReachFamilies) {
    expect(f.id).toMatch(/^reasoning-g5-reach-[a-z-]+$/);
    expect(f.grade).toBe("초5");
    const ids = g5ReachAnchors[f.id];
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const c = bank.find((c) => c.id === id)!;
      expect(c.section.split("::").at(-1)).toBe(f.section);
      expect(
        scripts.find((s) => s.sectionKey === c.section)?.conceptIds,
      ).toContain(id);
    }
  }
  for (const prefix of lessons) {
    const pair = g5ReachFamilies.filter((f) =>
      g5ReachAnchors[f.id].every((id) => id.startsWith(prefix + "-c")),
    );
    expect(pair.map((f) => f.difficulty).sort()).toEqual(["심화상", "심화중"]);
    expect(
      g5ReachAnchors[pair[0].id].some((id) =>
        g5ReachAnchors[pair[1].id].includes(id),
      ),
    ).toBe(true);
  }
});

// The production exact-number parser also handles nested TeX fractions.
// Turn decimal strings into whole-number quotients before any floating-point operation.
function checkRelations(tex: string) {
  const parts = tex
    .replace(/\\,\\mathrm\{cm\}(?:\^2)?/g, "")
    .replaceAll("\\div", "/")
    .replace(
      /(\d+)\.(\d+)/g,
      (_, whole: string, rest: string) =>
        `(${whole}${rest}/${10 ** rest.length})`,
    )
    .split(/([=<>])/);
  for (let i = 1; i < parts.length; i += 2) {
    const delta = sub(scalar(parts[i - 1]), scalar(parts[i + 1]));
    if (
      Math.sign(delta.n) !== (parts[i] === "=" ? 0 : parts[i] === "<" ? -1 : 1)
    )
      throw Error(tex);
  }
  return (parts.length - 1) / 2;
}

it("등호의 중간값과 서로 다른 분모 및 소수의 비교를 정확히 검사한다", () => {
  expect(() => checkRelations("12+3=14=15")).toThrow();
  expect(() => checkRelations("0.61<\\frac{3}{5}")).toThrow();
  expect(checkRelations("0.29=\\frac{29}{100}<\\frac{3}{10}")).toBe(2);
});

for (const f of g5ReachFamilies)
  describe(f.id, () => {
    it("모든 원문·교정본을 독립 검산하고 인쇄 수식, 조사와 중간 계산도 확인한다", () => {
      let comparisons = 0;
      for (const q of f.cases) {
        expect(f.solve(q.content)).toBe(q.answer);
        const { corrected, changes, insight } = proofreadReasoningCase(f, q);
        expect(changes).toEqual([]);
        expect(f.solve(corrected.content)).toBe(corrected.answer);
        expect(q.steps.length).toBeGreaterThanOrEqual(5);
        expect(q.steps.join("\n")).not.toMatch(
          /[?？]|(?:하자|보자|해요|하세요|입니다|습니다)\.|^[①-⑳]|단계/m,
        );
        const text = [
          q.content,
          q.answer,
          insight,
          ...q.steps,
          ...q.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(text.replace(/\$[^$\n]+\$/g, "")).not.toMatch(/[a-zA-Z$]/);
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|\$\$|방정식|연립|확률|조합식|미지수|음수|부등식|\\(?:sqrt|bmod)|최댓값|최솟값/,
        );
        for (const [, formula] of text.matchAll(/\$([^$\n]+)\$/g))
          comparisons += checkRelations(formula);
        for (const method of q.methods) {
          expect(new Set(Object.values(method)).size).toBe(4);
          expect(
            Object.values(method).every((line) => line.trim().length > 12),
          ).toBe(true);
        }
        for (const damaged of [
          q.content + " ",
          q.content.slice(1),
          q.content.replace(/\d+/, "999999"),
          q.content.replace(/\$[^$]+\$/, ""),
        ]) {
          expect(() => f.solve(damaged)).toThrow();
        }
        expect(() => f.solve(q.content, { version: 1 })).toThrow();
      }
      if (f === switches)
        expect(
          f.cases.every(
            (q) =>
              q.steps.filter((line) => line.startsWith("결과를 ")).length ===
              tuples(q.answer).length,
          ),
        ).toBe(true);
      else expect(comparisons).toBeGreaterThanOrEqual(f.cases.length * 3);
    });

    it("조건과 지면이 모두 다르고 한 주기 내내 연속 정답이나 연속 갈래가 없다", () => {
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      expect(
        new Set(f.cases.map((q) => q.content.replace(/[\s$]/g, ""))).size,
      ).toBe(n);
      expect(
        new Set(f.cases.map((q) => JSON.stringify(q.parameters))).size,
      ).toBe(n);
      for (const field of ["branch", "answer"] as const) {
        const values = f.cases.map((q) => q[field]);
        for (const value of new Set(values))
          expect(values.filter((v) => v === value).length).toBeLessThanOrEqual(
            n / 2,
          );
      }
      const family = createReasoningFamily(f);
      const cycle = span(1, n).map((i) => family.generate(-137, i));
      const branch = (text: string) =>
        f.cases.find((q) => q.content === text)!.branch;
      expect(new Set(cycle.map((d) => d.content)).size).toBe(n);
      for (const [i, draft] of cycle.entries()) {
        const next = cycle[(i + 1) % n];
        expect(draft.answer).not.toBe(next.answer);
        expect(branch(draft.content)).not.toBe(branch(next.content));
        expect(family.verify(draft).errors).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].errors.splice(0);
        for (const mutation of [
          { content: next.content },
          { answer: next.answer },
          { parameters: next.parameters },
          { solution: draft.solution.replace(/\d+/, "9999") },
          { difficultyBasis: [] },
          { rubric },
          { figureSpec: { version: 1 } },
        ])
          expect(family.verify({ ...draft, ...mutation }).valid).toBe(false);
      }
      const wrong = createReasoningFamily({
        ...f,
        cases: f.cases.map((q) => ({ ...q, answer: "오답" })),
      });
      expect(wrong.verify(wrong.generate(7, 1)).valid).toBe(false);
    });
  });

it.each(admissions.cases)(
  "배지 양 끝과 모둠·배지 수 및 연속 조건을 따로 바꾼다 %#",
  (q) => {
    const [, a, b, size, badges] = ints(q.content);
    const from = q.content.includes("초과") ? "초과" : "이상",
      to = q.content.includes("미만") ? "미만" : "이하";
    expect(q.parameters).toEqual({ a, from, b, to, size, badges });
    const low = from === "초과" ? a + 1 : a,
      high = to === "미만" ? b - 1 : b;
    const solutions = (l: number, h: number, n: number, k: number) =>
      span(1, h).flatMap((first) => {
        const last = first + n - 1;
        const count = Math.max(0, Math.min(h, last) - Math.max(first, l) + 1);
        return count === k ? [[first, last]] : [];
      });
    const correct = solutions(low, high, size, badges);
    expect(tuples(q.answer)).toEqual(correct);
    for (const other of [
      solutions(low - 1, high, size, badges),
      solutions(low, high + 1, size, badges),
      solutions(low, high, size + 1, badges),
      solutions(low, high, size, badges - 1),
    ])
      expect(
        other.some(([s, t]) => !correct.some(([x, y]) => x === s && y === t)),
      ).toBe(true);
    const withHole =
      badges === size
        ? [...span(low, low + size - 2), high]
        : [...span(1, size - badges), ...span(low, low + badges - 1)];
    expect(withHole).toHaveLength(size);
    expect(withHole.filter((n) => n >= low && n <= high)).toHaveLength(badges);
    expect(withHole.at(-1)! - withHole[0]).toBeGreaterThanOrEqual(size);
    expect(() => admissions.solve(q.content.replace("연이어 ", ""))).toThrow();
    expect(
      admissions.solve(q.content.replace(`$${size}$명`, `$${size + 1}$명`)),
    ).not.toBe(q.answer);
  },
);

it.each(theatre.cases)(
  "실제 가능한 편성을 전수 비교하고 한 명씩 경계를 바꾸거나 같은 크기의 모둠을 허용한다 %#",
  (q) => {
    const [total, a, b] = ints(q.content);
    const from = q.content.includes("초과") ? "초과" : "이상",
      to = q.content.includes("미만") ? "미만" : "이하";
    const goal = q.content.includes("많이") ? "많이" : "적게";
    expect(q.parameters).toEqual({ a, from, b, to, total, goal });
    const low = from === "초과" ? a + 1 : a,
      high = to === "미만" ? b - 1 : b;
    const possibilities = (l: number, h: number) =>
      powerSet(span(l, h)).filter((group) => add(group) === total);
    const all = possibilities(low, high);
    const counts = new Set(all.map((row) => row.length));
    expect(counts.size).toBeGreaterThan(1);
    const best = goal === "많이" ? Math.max(...counts) : Math.min(...counts);
    expect(ints(q.answer)[0]).toBe(best);
    const correct = all.filter((row) => row.length === best);
    expect(correct.length).toBeGreaterThanOrEqual(2);
    expect(new Set(tuples(q.answer).map((row) => row.join()))).toEqual(
      new Set(correct.map((row) => row.join())),
    );
    for (const side of [low - 1, high + 1]) {
      const widened = possibilities(Math.min(low, side), Math.max(high, side));
      expect(
        widened.some((row) => row.includes(side) && row.length === best),
      ).toBe(true);
    }
    const unequal = span(0, best - 1).map(
      (i) => Math.floor(total / best) + Number(i < total % best),
    );
    expect(add(unequal)).toBe(total);
    expect(unequal.every((n) => low <= n && n <= high)).toBe(true);
    expect(new Set(unequal).size).toBeLessThan(best);
    expect(() =>
      theatre.solve(q.content.replace("달라야", "같아야")),
    ).toThrow();
    expect(
      theatre.solve(q.content.replace(goal, goal === "많이" ? "적게" : "많이")),
    ).not.toBe(q.answer);
    expect(
      theatre.solve(q.content.replace(`$${total}$`, `$${total + 1}$`)),
    ).not.toBe(q.answer);
  },
);

it.each(pebbles.cases)(
  "뽑은 돌의 모든 부분집합과 한 개 부족한 실패 예를 확인한다 %#",
  (q) => {
    const [, last, target, need] = ints(q.content);
    expect(q.parameters).toEqual({ last, target, need });
    const all = span(1, last);
    const choices = all.flatMap((x) =>
      all.filter((y) => x < y && x + y === target).map((y) => [x, y]),
    );
    const alone = all.filter((x) => !choices.flat().includes(x));
    const [count] = ints(q.answer).slice(-1);
    expect(ints(q.answer).slice(0, -1)).toEqual(alone);
    const score = (set: number[]) =>
      choices.filter(([x, y]) => set.includes(x) && set.includes(y)).length;
    let smallExample = false;
    for (const subset of powerSet(all)) {
      if (subset.length === count - 1 && score(subset) < need)
        smallExample = true;
      if (subset.length >= count && score(subset) < need)
        throw Error(subset.join());
    }
    expect(smallExample).toBe(true);
    const witness = ints(
      q.steps
        .find((s) => s.startsWith("실제로 한 개 적은"))!
        .split("를 꺼내면")[0]
        .split("을 꺼내면")[0],
    ).slice(3);
    expect(witness).toHaveLength(count - 1);
    expect(new Set(witness).size).toBe(count - 1);
    expect(witness.every((x) => all.includes(x))).toBe(true);
    expect(score(witness)).toBe(need - 1);
    // Allowing replacement lets one keep drawing just the first stone.
    expect(score(Array(count).fill(1))).toBe(0);
    expect(() =>
      pebbles.solve(q.content.replace("다시 넣지 않는다", "다시 넣는다")),
    ).toThrow();
    expect(
      pebbles.solve(q.content.replace(`$${last}$번`, `$${last + 1}$번`)),
    ).not.toBe(q.answer);
    expect(
      pebbles.solve(
        q.content.replace(`$${target}$이면`, `$${target + 1}$이면`),
      ),
    ).not.toBe(q.answer);
    expect(
      pebbles.solve(q.content.replace(`$${need}$쌍`, `$${need - 1}$쌍`)),
    ).not.toBe(q.answer);
  },
);

// Cover every pair of cards which could cause a loss, independently of
// the endpoint argument in the proof and the kept-subset search in solve.
function coverLosses(
  blue: number[],
  yellow: number[],
  cap: number,
  min: number,
) {
  const wins = new Map<string, number[][]>();
  let best = Infinity;
  function visit(a: number[], b: number[]) {
    const dropped = blue.length + yellow.length - a.length - b.length;
    if (a.length < min || b.length < min || dropped > best) return;
    for (const x of a)
      for (const y of b)
        if (Math.abs(x - y) > cap) {
          visit(
            a.filter((n) => n !== x),
            b,
          );
          visit(
            a,
            b.filter((n) => n !== y),
          );
          return;
        }
    if (dropped < best) {
      best = dropped;
      wins.clear();
    }
    wins.set(`${a.join()}|${b.join()}`, [a, b]);
  }
  visit(blue, yellow);
  return { best, wins };
}

it.each(draw.cases)(
  "한 쌍이라도 실패하면 두 장 중 하나를 빼야 한다는 조건으로 모든 방법을 찾는다 %#",
  (q) => {
    const lines = q.content.split("\n");
    const left = ints(lines[1]),
      right = ints(lines[2]);
    const [bound] = ints(lines[3]),
      [minimum] = ints(lines[5]);
    const edge = lines[3].includes("이하") ? "이하" : "미만";
    const cap = bound - Number(edge === "미만");
    expect(q.parameters).toEqual({ left, right, bound, edge, minimum });
    const { best, wins } = coverLosses(left, right, cap, minimum);
    expect(wins.size).toBeGreaterThanOrEqual(2);
    expect(ints(q.answer)[0]).toBe(best);
    const rows = tuples(q.answer);
    expect(rows).toHaveLength(wins.size * 2);
    for (let i = 0; i < rows.length; i += 2) {
      const a = rows[i],
        b = rows[i + 1];
      expect(wins.has(`${a.join()}|${b.join()}`)).toBe(true);
      expect(Math.max(...a.flatMap((x) => b.map((y) => Math.abs(x - y))))).toBe(
        cap,
      );
    }
    expect(new Set([...wins.values()].map(([a]) => a.length)).size > 1).toBe(
      q.branch === "trade-between-boxes",
    );
    for (const altered of [
      coverLosses(left, right, cap, minimum - 1),
      coverLosses(left, right, cap - 1, minimum),
      coverLosses(left, right, cap + 1, minimum),
      ...left.map((x) =>
        coverLosses(
          left.filter((v) => v !== x),
          right,
          cap,
          minimum,
        ),
      ),
      ...right.map((y) =>
        coverLosses(
          left,
          right.filter((v) => v !== y),
          cap,
          minimum,
        ),
      ),
    ])
      expect(altered).not.toEqual({ best, wins });
    expect(
      draw.solve(q.content.replace(`$${minimum}$장씩`, `$${minimum - 1}$장씩`)),
    ).not.toBe(q.answer);
    expect(() =>
      draw.solve(q.content.replace("한 장씩 뽑아", "두 장씩 뽑아")),
    ).toThrow();
  },
);

it.each(lockers.cases)(
  "줄 처음과 끝에서 방향을 돌리며 각 관찰을 따로 확인한다 %#",
  (q) => {
    const [, first, left, second, right, target] = ints(q.content);
    expect(q.parameters).toEqual({ first, left, second, right, target });
    const solutions: number[][] = [];
    const dropped = new Set<number>();
    let firstChoices = 0;
    for (const width of span(1, second + right)) {
      const one = span(1, width);
      const two = one.concat([...one].reverse());
      const cell = (n: number) => two[(n - 1) % two.length];
      const a = cell(first) === left,
        b = width - cell(second) + 1 === right;
      if (a && width >= right) firstChoices++;
      if (a && !b) dropped.add(1);
      if (!a && b) dropped.add(0);
      if (a && b) {
        const earlyRow = Math.ceil(first / width);
        expect(earlyRow % 2 === 1).toBe(q.branch === "before-an-odd-row");
        expect(cell(second) === right).toBe(false);
        solutions.push([width, Math.ceil(target / width), cell(target)]);
      }
    }
    expect(firstChoices).toBeGreaterThan(solutions.length);
    expect(dropped.size).toBe(2);
    expect(tuples(q.answer)).toEqual(solutions);
    expect(() =>
      lockers.solve(q.content.replace("오른쪽부터", "왼쪽부터")),
    ).toThrow();
    expect(() =>
      lockers.solve(q.content.replace("오른쪽에서", "왼쪽에서")),
    ).toThrow();
    expect(
      lockers.solve(q.content.replace(`$${target}$번`, `$${target + 1}$번`)),
    ).not.toBe(q.answer);
  },
);

const displayData = switches.cases.map((q) => {
  const [, last] = ints(q.content);
  const twice = tuples(q.content);
  const once = q.content.includes("한 번 누른 기록") ? twice.shift()! : null;
  return { q, last, once, twice };
});

it("숫자 이름과 관찰 순서를 바꾸어도 같은 단추 문제가 되지 않는다", () => {
  const patterns = new Set<string>();
  for (const { last, once, twice } of displayData) {
    const signatures: string[] = [];
    function rename(labels: number[]) {
      if (labels.length === last) {
        const pair = ([a, b]: number[]) => `${labels[a - 1]}:${labels[b - 1]}`;
        signatures.push(
          `${last}|${once ? pair(once) : ""}|${twice.map(pair).sort().join()}`,
        );
        return;
      }
      for (const v of span(1, last))
        if (!labels.includes(v)) rename([...labels, v]);
    }
    rename([]);
    patterns.add(signatures.sort()[0]);
  }
  expect(patterns.size).toBe(displayData.length);
});

it.each(displayData)(
  "기록, 자기 수 금지, 같은 결과 금지의 독립 반례와 각 화살표의 실제 경로 %#",
  ({ q, last, once, twice }) => {
    expect(q.parameters).toEqual({ last, once, twice });
    const rulesCount = twice.length + 2 + Number(Boolean(once));
    const missing = new Set<number>();
    const accepted: number[][] = [];
    // Include rows with repeated results and fixed points. Each relaxation
    // must admit a concrete counterexample that violates just that one rule.
    for (let digits = 0; digits < last ** last; digits++) {
      const row = span(1, last).map(
        (i) => (Math.floor(digits / last ** (last - i)) % last) + 1,
      );
      const out = (x: number) => row[x - 1];
      const constraints = [
        new Set(row).size === last,
        row.every((y, i) => y !== i + 1),
        ...(once ? [out(once[0]) === once[1]] : []),
        ...twice.map(([a, b]) => out(out(a)) === b),
      ];
      const first = constraints.indexOf(false);
      if (first < 0) accepted.push(row);
      else if (constraints.lastIndexOf(false) === first) missing.add(first);
    }
    expect(missing.size).toBe(rulesCount);
    expect(tuples(q.answer)).toEqual(accepted);
    const checks = q.steps.filter((line) => line.startsWith("결과를 "));
    for (const [i, row] of accepted.entries()) {
      expect(tuples(checks[i])).toEqual([row]);
      const chains = Array.from(
        checks[i].matchAll(/\$(\d(?:\\to\d)+)\$/g),
        (m) => ints(m[1]),
      );
      expect(chains).toEqual([
        ...(once ? [once] : []),
        ...twice.map(([x, y]) => [x, row[x - 1], y]),
      ]);
      for (const chain of chains) {
        for (let j = 1; j < chain.length; j++)
          expect(row[chain[j - 1] - 1]).toBe(chain[j]);
      }
    }
    expect(() =>
      switches.solve(q.content.replace("서로 다른 수로", "같은 수로")),
    ).toThrow();
    expect(() =>
      switches.solve(q.content.replace("두 번 연이어", "세 번 연이어")),
    ).toThrow();
    const shift = (x: number) => (x % last) + 1;
    const relabelled = q.content.replace(/\$\(\d, \d\)\$/g, (p) =>
      p.replace(/\d/g, (v) => String(shift(+v))),
    );
    const expected = accepted
      .map((row) => [row.at(-1)!, ...row.slice(0, -1)].map(shift))
      .sort();
    expect(tuples(switches.solve(relabelled))).toEqual(expected);
  },
);

// Coordinates below are doubled so the four half-diagonals stay integral.
function polygon(vertices: number[][]) {
  return (
    Math.abs(
      vertices.reduce((s, [x, y], i) => {
        const [u, v] = vertices[(i + 1) % vertices.length];
        return s + x * v - u * y;
      }, 0),
    ) / 8
  );
}
function diamondArea(x: number, y: number) {
  expect(Math.min(x, y)).toBeGreaterThan(0);
  return polygon([
    [-x, 0],
    [0, y],
    [x, 0],
    [0, -y],
  ]);
}
const lengths = (text: string) => ints(text.replaceAll("^2", ""));

for (const [f, lines] of [
  [window, ["PQ", "RS"]],
  [diagonals, ["AC", "BD"]],
] as const) {
  it(`${f.id}의 길이와 단위를 원문에서도 정확하게 표기한다`, () => {
    for (const q of f.cases) {
      const text = [
        q.content,
        q.answer,
        ...q.steps,
        ...q.methods.flatMap((m) => Object.values(m)),
      ].join(" ");
      expect(
        text
          .replace(/\\overline\{\\mathrm\{[A-Z]{2}\}\}/g, "")
          .replaceAll("\\mathrm{cm}", ""),
      ).not.toMatch(/[A-Z]|cm/);
      for (const name of lines) {
        const line = `\\overline{\\mathrm{${name}}}`;
        expect(q.content).toContain(line);
        for (const invalid of [
          name,
          `\\mathrm{${name}}`,
          `\\overline{${name}}`,
        ])
          expect(() => f.solve(q.content.replace(line, invalid))).toThrow();
      }
      expect(() => f.solve(q.content.replace("\\mathrm{cm}", "cm"))).toThrow();
      expect(() => f.solve(q.content.replace("^2", ""))).toThrow();
    }
  });
}

it.each(window.cases)(
  "두 방향의 창을 좌표로 구성하고 네 수와 수직 조건의 독립 반례를 찾는다 %#",
  (q) => {
    const [upper, lower, rest, known] = lengths(q.content);
    expect(q.parameters).toEqual({ upper, lower, known, rest });
    const base = upper + lower;
    const fits = tuples(q.answer);
    const possible: number[][] = [];
    for (const h of span(1, 4 * rest)) {
      for (const w of span(1, Math.floor(base / 2))) {
        if (h !== known && w !== known) continue;
        const total = polygon([
          [-upper, h],
          [upper, h],
          [lower, -h],
          [-lower, -h],
        ]);
        if (total - diamondArea(w, h) === rest) possible.push([h, w]);
      }
    }
    expect(new Set(fits.map((a) => a.join()))).toEqual(
      new Set(possible.map((a) => a.join())),
    );
    for (const [, width] of fits) expect(width).toBeLessThan(upper);
    expect(Math.sign(base * known - 2 * rest)).toBe(
      q.branch === "both-directions" ? 1 : q.branch === "zero-area" ? 0 : -1,
    );
    // Keeping the horizontal diagonal fixed gives a different attainable height
    // after changing just one base or the area of the paper left over.
    for (const [top, bottom, left, d] of [
      [upper + 1, lower, rest, known],
      [upper, lower + 1, rest, known],
      [upper, lower, rest + 1, known],
      [upper, lower, rest, known - 1],
    ]) {
      const h = (2 * left) / (top + bottom - d);
      expect(fits).not.toContainEqual([h, d]);
      expect(Math.min(top, bottom)).toBeGreaterThan(d);
      expect(
        polygon([
          [-top, h],
          [top, h],
          [bottom, -h],
          [-bottom, -h],
        ]) - diamondArea(d, h),
      ).toBeCloseTo(left, 10);
    }
    // Without perpendicularity the segment between the bases may be tilted.
    // A 7-24-25 direction and its perpendicular still fit inside the paper.
    const unit = (2 * rest) / (24 * base - 25 * known);
    const x = 7 * unit,
      h = 24 * unit;
    const u = (24 * known) / 25,
      v = (7 * known) / 25;
    expect(x * u - h * v).toBeCloseTo(0, 10);
    expect(Math.hypot(u, v)).toBeCloseTo(known, 10);
    expect(Math.max(x, u)).toBeLessThan(upper);
    expect(v).toBeLessThan(h);
    expect(
      polygon([
        [-upper, h],
        [upper, h],
        [lower, -h],
        [-lower, -h],
      ]) -
        polygon([
          [x, h],
          [u, -v],
          [-x, -h],
          [-u, v],
        ]),
    ).toBeCloseTo(rest, 10);
    expect(
      fits.some(
        ([p, r]) => Math.abs(p - Math.hypot(x, h)) < 1e-8 && r === known,
      ),
    ).toBe(false);
    expect(() =>
      window.solve(q.content.replace("수직이다", "평행하다")),
    ).toThrow();
    expect(
      window.solve(q.content.replace(`$${rest}\\,`, `$${rest + 1}\\,`)),
    ).not.toBe(q.answer);
  },
);

it.each(diagonals.cases)(
  "각 기록만으로 남는 두 배치, 줄인 길이·넓이 차·합을 각각 바꾼 배치까지 확인한다 %#",
  (q) => {
    const [sum, first, firstGap, second, secondGap] = lengths(q.content);
    const direction = q.content.includes("둘째 그림은 가로") ? "가로" : "세로";
    const sign = direction === "가로" ? 1 : -1;
    expect(q.parameters).toEqual({
      sum,
      first,
      firstGap,
      direction,
      second,
      secondGap,
    });
    const change = (x: number, y: number, k: number) =>
      Math.abs(diamondArea(x, y) - diamondArea(x - k, y + k));
    const all = span(1, sum - 1).map((x) => [x, sum - x]);
    const a = all.filter(
      ([x, y]) => x > first && change(x, y, first) === firstGap,
    );
    const b = all.filter(
      ([x, y]) =>
        x > sign * second &&
        y + sign * second > 0 &&
        change(x, y, sign * second) === secondGap,
    );
    expect(a).toHaveLength(2);
    expect(b).toHaveLength(2);
    const matches = a.filter((row) => b.includes(row));
    expect(matches).toEqual([lengths(q.answer)]);
    const [x, y] = matches[0];
    expect(change(x + 1, y + 1, first)).toBe(firstGap);
    expect(change(x + 1, y + 1, sign * second)).toBe(secondGap);
    expect(
      diagonals.solve(q.content.replace(`$${sum}\\,`, `$${sum + 2}\\,`)),
    ).toBe(`가로 $${x + 1}\\,\\mathrm{cm}$, 세로 $${y + 1}\\,\\mathrm{cm}$`);
    const [p, r] = b.find((row) => row[0] !== x)!;
    const [u, v] = a.find((row) => row[0] !== x)!;
    expect(change(p, r, first)).not.toBe(firstGap);
    expect(change(u, v, sign * second)).not.toBe(secondGap);
    expect(
      span(1, p - 1).some((k) => k !== first && change(p, r, k) === firstGap),
    ).toBe(true);
    expect(
      span(1, (sign > 0 ? u : v) - 1).some(
        (k) => k !== second && change(u, v, sign * k) === secondGap,
      ),
    ).toBe(true);
    expect(() =>
      diagonals.solve(q.content.replace("그만큼 늘려", "그만큼 줄여")),
    ).toThrow();
  },
);
