import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { scalar, sub } from "@/lib/examStudy/reinforcementMath";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g5ReachAnchors,
  g5ReachFamilies,
} from "@/lib/examStudy/families/reasoning/g5Reach";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { lockers } from "@/lib/examStudy/families/reasoning/g5Reach/lockers";
import { switches } from "@/lib/examStudy/families/reasoning/g5Reach/switches";
import { sums } from "@/lib/examStudy/families/reasoning/g5Reach/sums";
import { notes } from "@/lib/examStudy/families/reasoning/g5Reach/notes";
import { matches } from "@/lib/examStudy/families/reasoning/g5Reach/matches";
import { flags } from "@/lib/examStudy/families/reasoning/g5Reach/flags";
import { window } from "@/lib/examStudy/families/reasoning/g5Reach/window";
import { diagonals } from "@/lib/examStudy/families/reasoning/g5Reach/diagonals";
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
const lessons = [
  "e5-1-3-1",
  "e5-1-4-3",
  "e5-1-4-5",
  "e5-1-6-5",
  "e5-2-1-3",
  "e5-2-6-3",
];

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
        // The shared reader does not infer a final sound for a parenthesized answer.
        expect(text).not.toMatch(
          /\$\([^$\n]*,[^$\n]*\)\$(?:으로|로|을|를|이|가|은|는|와|과)(?![가-힣])/,
        );
        expect(q.steps.every((line) => line.endsWith("다."))).toBe(true);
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
  "배지 양 끝과 어린이 수·어른의 순서·배지 수 및 연속 조건을 따로 바꾼다 %#",
  (q) => {
    const [a, b, children, adult, badges] = ints(q.content);
    const from = q.content.includes("초과") ? "초과" : "이상",
      to = q.content.includes("미만") ? "미만" : "이하";
    expect(q.parameters).toEqual({ a, from, b, to, children, adult, badges });
    const low = from === "초과" ? a + 1 : a,
      high = to === "미만" ? b - 1 : b;
    const solutions = (l: number, h: number, n: number, p: number, k: number) =>
      span(1, h).flatMap((first) => {
        const last = first + n;
        const overlap = Math.max(0, Math.min(h, last) - Math.max(first, l) + 1);
        const count =
          overlap -
          Number(first + p - 1 >= l && first + p - 1 <= h && p <= n + 1);
        return count === k ? [[first, last]] : [];
      });
    const correct = solutions(low, high, children, adult, badges);
    expect(tuples(q.answer)).toEqual(correct);
    const inside = correct.map(
      ([s]) => s + adult - 1 >= low && s + adult - 1 <= high,
    );
    expect(new Set(inside)).toEqual(new Set([true, false]));
    const introduces = (rows: number[][]) =>
      rows.some(([s, t]) => !correct.some(([x, y]) => x === s && y === t));
    for (const other of [
      solutions(low - 1, high, children, adult, badges),
      solutions(low, high + 1, children, adult, badges),
      solutions(low, high, children + 1, adult, badges),
      solutions(low, high, children, adult, badges - 1),
      solutions(low, high, children, children + 2, badges),
    ])
      expect(introduces(other)).toBe(true);
    const other = span(2, children).find((p) =>
      introduces(solutions(low, high, children, p, badges)),
    )!;
    const prompt = q.content.replace(`$${adult}$번째`, `$${other}$번째`);
    expect(tuples(admissions.solve(prompt))).toEqual(
      solutions(low, high, children, other, badges),
    );
    expect(admissions.solve(prompt)).not.toBe(q.answer);
    const [s, t] = correct[0];
    const withHole = span(s, t);
    if (s < low) withHole[0]--;
    else withHole[children]++;
    expect(
      withHole.filter((v, i) => i + 1 !== adult && v >= low && v <= high),
    ).toHaveLength(badges);
    expect(withHole.at(-1)! - withHole[0]).toBeGreaterThan(children);
    for (const bad of [
      q.content.replace("연이어 ", ""),
      q.content.replace("어린이에게만", "사람에게만"),
      q.content.replace(`$${adult}$번째`, `$${children + 2}$번째`),
    ])
      expect(() => admissions.solve(bad)).toThrow();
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
      switches.solve(q.content.replace("결과도 서로 다르다", "결과는 같다")),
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

const mathChunks = (s: string) =>
  Array.from(s.matchAll(/\$\(([^)]+)\)\$/g), ([, inner]) => ints(inner));
const latexFraction = (n: number, d: number) => `\\frac{${n}}{${d}}`;
function simple(n: number, d: number) {
  const g = span(1, Math.min(n, d))
    .filter((k) => n % k === 0 && d % k === 0)
    .at(-1)!;
  return [n / g, d / g];
}

// In common-denominator units the signed excess is (a*d+c*b-b*d)/(b*d).
// This derivation uses neither the minimum common denominator nor a search bound.
function gapPairs(cards: number[][], gap: number) {
  const answers: number[][] = [];
  for (const [i, [a, b]] of cards.entries())
    for (const [c, d] of cards.slice(i + 1)) {
      const excess = Math.abs(a * d + c * b - b * d);
      if (!excess || (gap * b * d) % excess) continue;
      const den = (gap * b * d) / excess;
      if (den % b || den % d) continue;
      answers.push([(a * den) / b, den, (c * den) / d, den]);
    }
  return answers;
}

it.each(sums.cases)(
  "두 분자의 합과 공통분모의 차로 세 짝을 독립 판정한다. $answer",
  (q) => {
    const [a, b, c, d, e, f, gap] = ints(q.content);
    expect(q.parameters).toEqual({
      numerators: [a, c, e],
      denominators: [b, d, f],
      gap,
    });
    const cards = [
      [a, b],
      [c, d],
      [e, f],
    ];
    const expected = gapPairs(cards, gap);
    expect(expected).toHaveLength(2);
    expect(mathChunks(q.answer)).toEqual(expected);
    const hasComplement = cards.some(([a, b], i) =>
      cards.slice(i + 1).some(([c, d]) => a * d + c * b === b * d),
    );
    expect(q.branch).toBe(
      hasComplement ? "equal-to-whole" : "between-multiples",
    );
    for (const [i, [n, m]] of cards.entries()) {
      expect(simple(n, m)).toEqual([n, m]);
      const remaining = cards.filter((_, j) => j !== i);
      expect(gapPairs(remaining, gap)).not.toEqual(expected);
      // With this card unknown, a different proper fraction can introduce a new solution.
      const witness = span(2, 9)
        .flatMap((y) => span(1, y - 1).map((x) => [x, y]))
        .find(([x, y]) => {
          if (simple(x, y)[0] !== x || cards.some(([u, v]) => x * v === u * y))
            return false;
          return gapPairs(
            cards.map((row, j) => (i === j ? [x, y] : row)),
            gap,
          ).some(([u, v, z, w]) => u * y === v * x || z * y === w * x);
        })!;
      const changed = q.content.replace(
        latexFraction(n, m),
        latexFraction(witness[0], witness[1]),
      );
      expect(mathChunks(sums.solve(changed))).toEqual(
        gapPairs(
          cards.map((row, j) => (i === j ? witness : row)),
          gap,
        ),
      );
      expect(sums.solve(changed)).not.toBe(q.answer);
    }
    const altered = q.content.replace(`$${gap}$이다.`, `$${2 * gap}$이다.`);
    expect(mathChunks(sums.solve(altered))).toEqual(gapPairs(cards, 2 * gap));
    expect(sums.solve(altered)).not.toBe(q.answer);
    for (const bad of [
      q.content.replace(latexFraction(a, b), latexFraction(c, d)),
      q.content.replace(latexFraction(a, b), latexFraction(2, 4)),
      q.content.replace(latexFraction(a, b), latexFraction(4, 3)),
      q.content.replace(`$${gap}$이다.`, "$0$이다."),
      q.content.replace("큰 수에서 작은 수", "작은 수에서 큰 수"),
      q.content.replace("약분하지 말고", "약분하여"),
    ])
      expect(() => sums.solve(bad)).toThrow();
  },
);

function noteAnswers(p: number, q: number, values: number[], proper = true) {
  const ns = [...values].sort((a, b) => a - b);
  const matches: number[][] = [];
  // Pick which two notes name the known fraction. Test the other pair by direct reduction.
  for (const pair of powerSet(ns)) {
    if (pair.length !== 2 || pair.some((n) => n % p)) continue;
    const [lo, hi] = pair.map((n) => (n / p) * q);
    const [a, b] = ns.filter((n) => !pair.includes(n));
    if (proper && (a >= lo || b >= hi)) continue;
    const [x, y] = simple(a, lo);
    const [z, t] = simple(b, hi);
    if (x === z && y === t) matches.push([x, y, lo, hi]);
  }
  return matches.sort((a, b) => a[2] - b[2] || a[3] - b[3]);
}
const noteTriples = (s: string) =>
  mathChunks(s).sort((a, b) => a[2] - b[2] || a[3] - b[3]);

it.each(notes.cases)(
  "분자 쪽지와 칠판의 분수 및 진분수 조건은 하나씩 모두 필요하다. $answer",
  (entry) => {
    const [p, q, ...ns] = ints(entry.content);
    expect(entry.parameters).toEqual({
      numerator: p,
      denominator: q,
      notes: ns,
    });
    const expected = noteAnswers(p, q, ns);
    expect(noteTriples(entry.answer)).toEqual(expected);
    expect(expected.length).toBe(
      { nonmultiples: 1, "known-larger": 2, "either-order": 3 }[
        entry.branch as "nonmultiples" | "known-larger" | "either-order"
      ],
    );
    expect(noteAnswers(p, q, ns, false)).toHaveLength(
      expected.length + (entry.branch === "known-larger" ? 2 : 1),
    );
    const displayed = ns.map((n) => `$${n}$`).join(", ");
    const wording = (nums: number[]) =>
      entry.content.replace(displayed, nums.map((n) => `$${n}$`).join(", "));
    expect(notes.solve(wording([...ns].reverse()))).toEqual(entry.answer);
    for (const i of ns.keys()) {
      const other = span(1, 99)
        .filter((n) => !ns.includes(n))
        .map((n) => ns.map((x, j) => (i === j ? n : x)))
        .find((alt) => noteAnswers(p, q, alt).length > 0)!;
      expect(noteTriples(notes.solve(wording(other)))).toEqual(
        noteAnswers(p, q, other),
      );
      expect(notes.solve(wording(other))).not.toBe(entry.answer);
      expect(() =>
        notes.solve(wording(ns.filter((_, j) => i !== j))),
      ).toThrow();
    }
    const bigger = span(q + 1, q + p).find((d) => simple(p, d)[0] === p)!;
    const altered = entry.content.replace(
      latexFraction(p, q),
      latexFraction(p, bigger),
    );
    expect(noteTriples(notes.solve(altered))).toEqual(
      noteAnswers(p, bigger, ns),
    );
    expect(notes.solve(altered)).not.toBe(entry.answer);
    for (const bad of [
      entry.content.replace(latexFraction(p, q), latexFraction(4, 4)),
      entry.content.replace("진분수이다", "가분수이다"),
      entry.content.replace("분자를", "분모를"),
      wording([ns[0], ns[0], ns[2], ns[3]]),
      wording([2, 3, 5, 7]),
    ])
      expect(() => notes.solve(bad)).toThrow();
  },
);

const thousand = (s: string) => Number(s.replace(".", "").padEnd(4, "0"));
const decimalsIn = (s: string) =>
  Array.from(s.matchAll(/\d\.\d+/g), (m) => thousand(m[0]));
const asDecimal = (n: number) => (n / 1000).toString();
const meetData = matches.cases.map((q) => {
  const fractions = Array.from(
    q.content.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g),
    (m) => [Number(m[1]), Number(m[2])],
  );
  const blue = fractions.map(([n, d]) => (n * 1000) / d);
  const white = decimalsIn(q.content);
  const ties = ints(q.content).at(-1)!;
  return { q, blue, white, ties, fractions };
});
const schedules = span(0, 255).map((code) =>
  span(0, 3).map((k) => Math.floor(code / 4 ** k) % 4),
);
const legal = schedules.filter((row) => new Set(row).size === 4);

function league(blue: number[], white: number[], draws: number) {
  return legal
    .filter(
      (row) =>
        row.every((j, i) => blue[i] >= white[j]) &&
        row.filter((j, i) => blue[i] === white[j]).length === draws,
    )
    .map((row) => row.join(""))
    .sort();
}
const orderedRivals = (answer: string, white: number[]) =>
  Array.from(answer.matchAll(/\$\(([^)]+)\)\$/g), (m) =>
    decimalsIn(m[1])
      .map((x) => white.indexOf(x))
      .join(""),
  ).sort();

it("대진은 기록을 순서만 바꾸거나 일괄 확대해 재사용하지 않는다", () => {
  expect(legal).toHaveLength(24);
  const patterns = meetData.map(({ blue, white }) =>
    blue
      .map((score) =>
        white.reduce((n, x) => n + (score > x ? 2 : score === x ? 1 : 0), 0),
      )
      .sort()
      .join(""),
  );
  expect(new Set(patterns).size).toBe(meetData.length);
});

it.each(meetData)(
  "경기마다 여덟 기록 및 승패와 출전 조건을 각각 바꿔 확인한다. $q.answer",
  ({ q, blue, white, ties, fractions }) => {
    expect(q.parameters).toEqual({
      fractions,
      white: white.map(asDecimal),
      ties,
    });
    const expected = league(blue, white, ties);
    expect(orderedRivals(q.answer, white)).toEqual(expected);
    const tieCount = (row: number[]) =>
      row.filter((j, i) => blue[i] === white[j]).length;
    const unbeaten = (row: number[]) =>
      row.every((j, i) => blue[i] >= white[j]);
    expect(legal.some((row) => tieCount(row) !== ties && unbeaten(row))).toBe(
      true,
    );
    expect(legal.some((row) => tieCount(row) === ties && !unbeaten(row))).toBe(
      true,
    );
    expect(
      schedules.some(
        (row) =>
          new Set(row).size < 4 && tieCount(row) === ties && unbeaten(row),
      ),
    ).toBe(true);

    const candidates = span(1, 99)
      .map((n) => n * 10)
      .concat(span(1, 39).map((n) => n * 25));
    for (const i of span(0, 7)) {
      const team = i < 4 ? blue : white;
      const score = candidates.find((n) => {
        if (team.includes(n) || (i < 4 && simple(n, 1000)[1] >= 100))
          return false;
        const altered = blue.concat(white);
        altered[i] = n;
        const rivals = league(altered.slice(0, 4), altered.slice(4), ties);
        return rivals.length && rivals.join() !== expected.join();
      })!;
      expect(score).toBeDefined();
      const [x, y] = simple(score, 1000);
      const [n, d] = fractions[i % 4];
      const from = i < 4 ? latexFraction(n, d) : asDecimal(white[i - 4]);
      const to = i < 4 ? latexFraction(x, y) : asDecimal(score);
      const changed = q.content.replace(`$${from}$`, `$${to}$`);
      const all = blue.concat(white);
      all[i] = score;
      const alternate = league(all.slice(0, 4), all.slice(4), ties);
      expect(orderedRivals(matches.solve(changed), all.slice(4))).toEqual(
        alternate,
      );
      expect(alternate).not.toEqual(expected);
      expect(() => matches.solve(q.content.replace(`$${from}$`, ""))).toThrow();
    }
    for (const bad of [
      q.content.replace("한 번도 지지 않았고", "한 번도 이기지 못했고"),
      q.content.replace("한 경기씩", "두 경기씩"),
      q.content.replace("더 멀리", "더 가까이"),
      q.content.replace(`$${ties}$경기`, "$0$경기"),
      q.content.replace(`$${asDecimal(white[0])}$`, `$${asDecimal(white[1])}$`),
      q.content.replace(/\\frac\{\d+\}\{\d+\}/, "\\frac{1}{3}"),
    ])
      expect(() => matches.solve(bad)).toThrow();
  },
);

const flagData = flags.cases.map((q) => {
  const items = q.content.split("\n\n")[1].split(", ");
  const points = items.map((s) =>
    s.includes("\\frac") ? ints(s) : s.slice(1, -1),
  );
  const values = points.map((x) =>
    typeof x === "string" ? thousand(x) : (x[0] * 1000) / x[1],
  );
  return { q, items, points, values };
});

// For each grid point, the third nearest of the four tells how far the flag must reach.
// No midpoint, endpoint deletion or guide to the optimal tick is needed.
function nearestThree(values: number[], spacing = 10) {
  const grid = span(0, 1000 / spacing).map((i) => i * spacing);
  const rows = grid.map((pos) => ({
    pos,
    radius: values.map((x) => Math.abs(x - pos)).sort((a, b) => a - b)[2],
  }));
  const radius = Math.min(...rows.map((row) => row.radius));
  const options = rows
    .filter((row) => row.radius === radius)
    .flatMap(({ pos }) => {
      const outside = values.filter((x) => Math.abs(x - pos) > radius);
      return (outside.length ? outside : values).map((x) => [x, pos]);
    })
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { radius, options };
}

function flagResult(answer: string) {
  const [radius, ...rest] = decimalsIn(answer);
  return {
    radius,
    options: rest.flatMap((n, i) => (i % 2 ? [] : [[n, rest[i + 1]]])),
  };
}

it("평행이동한 수직선에 같은 문제를 내지 않고 더 짧은 구간이 불리한 경우도 낸다", () => {
  const patterns = flagData.map(({ values }) => {
    const [a, b, c, d] = [...values].sort((x, y) => x - y);
    const gaps = [b - a, c - b, d - c];
    return [gaps.join(), gaps.reverse().join()].sort()[0];
  });
  expect(new Set(patterns).size).toBe(flagData.length);
  expect(
    flagData.some(({ values }) => {
      const [a, b, c, d] = [...values].sort((x, y) => x - y);
      const { options } = nearestThree(values);
      return options.every(([gone]) =>
        gone === a ? d - b > c - a : gone === d && c - a > d - b,
      );
    }),
  ).toBe(true);
});

it.each(flagData)(
  "세 번째로 가까운 표시로 모든 눈금과 삭제 후보 및 경계를 검사한다. $q.answer",
  ({ q, items, points, values }) => {
    expect(q.parameters).toEqual({ points });
    const expected = nearestThree(values);
    expect(flagResult(q.answer)).toEqual(expected);
    expect(nearestThree(values, 1).radius).toBeLessThan(expected.radius);
    const [a, b, c, d] = [...values].sort((x, y) => x - y);
    const inner = expected.options.some(
      ([removed]) => removed === b || removed === c,
    );
    expect(q.branch).toBe(
      inner
        ? "all-removals"
        : d - a > 2 * expected.radius
          ? "outer-span"
          : "no-tick",
    );
    for (const [removed, flag] of expected.options) {
      const distances = values
        .filter((v) => v !== removed)
        .map((v) => Math.abs(v - flag));
      expect(Math.max(...distances)).toBe(expected.radius);
      expect(flag % 10).toBe(0);
    }
    for (const [i, item] of items.entries()) {
      const replacement = span(1, 49)
        .map((n) => n * 20)
        .concat(span(1, 39).map((n) => n * 25))
        .find((x) => {
          if (values.includes(x)) return false;
          return (
            nearestThree(values.map((v, j) => (i === j ? x : v))).radius !==
            expected.radius
          );
        })!;
      expect(replacement).toBeDefined();
      const [n, m] = simple(replacement, 1000);
      const written = item.includes("\\frac")
        ? latexFraction(n, m)
        : asDecimal(replacement);
      const changed = q.content.replace(item, `$${written}$`);
      const alternate = nearestThree(
        values.map((v, j) => (i === j ? replacement : v)),
      );
      expect(flagResult(flags.solve(changed))).toEqual(alternate);
      expect(alternate.radius).not.toBe(expected.radius);
      expect(() => flags.solve(q.content.replace(item, ""))).toThrow();
    }
    const literal = items.find((item) => item.includes("."))!;
    const fr = items.find((item) => item.includes("\\frac"))!;
    const [n, m] = ints(fr);
    for (const bad of [
      q.content.replace("가장 먼", "가장 가까운"),
      q.content.replace("$0.01$", "$0.001$"),
      q.content.replace("하나를 지우고", "둘을 지우고"),
      q.content.replace(literal, `$${asDecimal((n * 1000) / m)}$`),
      q.content.replace(fr, "$\\frac{1}{3}$"),
      q.content.replace(literal, "$0.000$"),
    ])
      expect(() => flags.solve(bad)).toThrow();
  },
);

const distinct = (keys: unknown[]) =>
  expect(new Set(keys.map((k) => JSON.stringify(k))).size).toBe(keys.length);

it("카드·쪽지·도형의 크기나 순서만 바꿔 그대로 풀리는 구성을 반복하지 않는다", () => {
  // Ignore common scaling of all notes, even if the known fraction is changed.
  distinct(
    notes.cases.map((row) => {
      const ns = ints(row.content)
        .slice(2)
        .sort((a, b) => a - b);
      return ns.map((n) => simple(n, ns[0]));
    }),
  );
  // Ignore the order of the cards. Compare how many times each pair's first gap
  // would have to be taken, including direction and the impossible zero gap.
  distinct(
    sums.cases.map((row) => {
      const [a, b, c, d, e, f, gap] = ints(row.content);
      const cards = [
        [a, b],
        [c, d],
        [e, f],
      ];
      return cards
        .flatMap(([u, v], i) =>
          cards.slice(i + 1).map(([w, t]) => {
            const base = span(1, v * t).find(
              (n) => n % v === 0 && n % t === 0,
            )!;
            const excess = u * (base / v) + w * (base / t) - base;
            return excess
              ? [Math.sign(excess), ...simple(Math.abs(excess), gap)]
              : [0];
          }),
        )
        .sort();
    }),
  );
  // Moving the same length from one base to the other leaves the area unchanged.
  distinct(
    window.cases.map((row) => {
      const [a, b, rest, d] = lengths(row.content);
      return [simple(a + b, d), simple(rest, d * d)];
    }),
  );
  // Rescaling both lengths and swapping the two observations must not
  // give the same inverse problem, even with a different original sum.
  distinct(
    diagonals.cases.map((row) => {
      const [, a, x, b, y] = lengths(row.content);
      const measures = [
        [a, x],
        [b, y],
      ].sort(([i], [j]) => i - j);
      const unit = measures[0][0];
      return [
        row.branch,
        measures.map(([k, g]) => [simple(k, unit), simple(g, unit * unit)]),
      ];
    }),
  );
  // Label changes and swapping the boxes preserve the count of safe partners
  // for each card. Each exercise here even has its own list of such counts.
  distinct(
    draw.cases.map((row) => {
      const lines = row.content.split("\n");
      const left = ints(lines[1]),
        right = ints(lines[2]);
      const cap = ints(lines[3])[0] - Number(lines[3].includes("미만"));
      const counts = (a: number[], b: number[]) =>
        a.map((x) => b.filter((y) => Math.abs(x - y) <= cap).length).sort();
      return [counts(left, right), counts(right, left)].sort();
    }),
  );
});

it("번호를 거꾸로 붙이거나 경계를 평행이동해도 다른 추론 자료가 남는다", () => {
  distinct(
    pebbles.cases.map((row) => {
      const [, n, target, need] = ints(row.content);
      const pairs = span(1, n).filter(
        (i) => i < target - i && target - i <= n,
      ).length;
      return [n, pairs, need];
    }),
  );
  distinct(
    admissions.cases.map((row) => {
      const [a, b, n, p, k] = ints(row.content);
      const width =
        b -
        a +
        1 -
        Number(row.content.includes("초과")) -
        Number(row.content.includes("미만"));
      return [width, n, Math.min(p, n + 2 - p), k];
    }),
  );
  distinct(
    theatre.cases.map((row) => {
      const [total, a, b] = ints(row.content);
      const first = a + Number(row.content.includes("초과"));
      const last = b - Number(row.content.includes("미만"));
      const count = ints(row.answer)[0];
      return [row.branch, last - first, count, total - count * first];
    }),
  );
  distinct(
    lockers.cases.map((row) => {
      const [, first, left, , right] = ints(row.content);
      const widths = span(Math.max(left, right), first).filter((w) => {
        const offset = (first - 1) % w;
        return Math.floor((first - 1) / w) % 2
          ? w - offset === left
          : offset + 1 === left;
      });
      return [row.branch, widths, tuples(row.answer).map(([w]) => w)];
    }),
  );
});
