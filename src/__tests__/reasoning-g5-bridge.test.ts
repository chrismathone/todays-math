import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  g5BridgeAnchors,
  g5BridgeFamilies,
} from "@/lib/examStudy/families/reasoning/g5Bridge";
import { bookmarks } from "@/lib/examStudy/families/reasoning/g5Bridge/bookmarks";
import { bouquets } from "@/lib/examStudy/families/reasoning/g5Bridge/bouquets";
import { chestnuts } from "@/lib/examStudy/families/reasoning/g5Bridge/chestnuts";
import { cranes } from "@/lib/examStudy/families/reasoning/g5Bridge/cranes";
import { fractionGap } from "@/lib/examStudy/families/reasoning/g5Bridge/fractionGap";
import { panels } from "@/lib/examStudy/families/reasoning/g5Bridge/panels";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { reducedPairs } from "@/lib/examStudy/families/reasoning/g5Bridge/reducedPairs";
import { triangle } from "@/lib/examStudy/families/reasoning/g5Bridge/triangle";
import { tripleProducts } from "@/lib/examStudy/families/reasoning/g5Bridge/tripleProducts";
import { twoNumbers } from "@/lib/examStudy/families/reasoning/g5Bridge/twoNumbers";
import { twoReductions } from "@/lib/examStudy/families/reasoning/g5Bridge/twoReductions";
import { water } from "@/lib/examStudy/families/reasoning/g5Bridge/water";

const ints = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const seq = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const show = (rows: number[][]) =>
  rows.map((row) => `$(${row.join(", ")})$`).join(", ");

const rangeText = (value: string) => value.replace(/\$[^$\n]+\$/g, "");
function checkMath(text: string) {
  expect(bareNumbers(text)).toEqual([]);
  expect(josaFaults(text)).toEqual([]);
  expect(rangeText(text)).not.toMatch(/[a-zA-Z$]/);
  expect(text).not.toMatch(
    /undefined|NaN|Infinity|\$\$|\\\\[a-zA-Z]|소인수|방정식|연립|미지수|\\(?:sqrt|p?mod|bmod)|합동식|최댓값|최솟값/,
  );
  for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g)) {
    katex.renderToString(math, {
      strict: "error",
      throwOnError: true,
      trust: false,
    });
  }
}

it("교재 두 자료의 같은 차시에서 실제 개념만 연결한다", () => {
  const concepts = JSON.parse(
    readFileSync("data/concept-blank/e5.json", "utf8"),
  ).concepts as { id: string; section: string }[];
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e5.json", "utf8"),
  ) as { sectionKey: string; conceptIds: string[] }[];
  expect(Object.keys(g5BridgeAnchors).sort()).toEqual(
    g5BridgeFamilies.map((f) => f.id).sort(),
  );
  for (const f of g5BridgeFamilies) {
    const ids = g5BridgeAnchors[f.id];
    expect(f.grade).toBe("초5");
    expect(f.id).toMatch(/^reasoning-g5-bridge-[a-z-]+$/);
    expect([1, 2]).toContain(ids.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.section.split("::").at(-1)).toBe(f.section);
      expect(
        lessons.find((l) => l.sectionKey === concept.section)?.conceptIds,
      ).toContain(id);
    }
  }
  for (const [id, difficulty] of [
    ["e5-1-2-5-c1", "심화상"],
    ["e5-1-2-5-c2", "심화중"],
  ]) {
    expect(
      g5BridgeFamilies.filter(
        (f) =>
          f.difficulty === difficulty && g5BridgeAnchors[f.id].includes(id),
      ).length,
    ).toBeGreaterThanOrEqual(2);
  }
});

for (const author of g5BridgeFamilies) {
  describe(author.id, () => {
    it("변형은 실제 조건이 다르고, 순환시 답과 갈래가 연달아 나오지 않는다", () => {
      const cases = author.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      expect(
        new Set(cases.map((q) => q.content.replace(/[\s$]/g, ""))).size,
      ).toBe(cases.length);
      expect(new Set(cases.map((q) => JSON.stringify(q.parameters))).size).toBe(
        cases.length,
      );
      for (const field of ["answer", "branch"] as const) {
        const values = cases.map((q) => q[field]);
        expect(new Set(values).size).toBeGreaterThanOrEqual(2);
        for (const value of new Set(values)) {
          expect(values.filter((v) => v === value).length).toBeLessThanOrEqual(
            values.length / 2,
          );
        }
      }
      const family = createReasoningFamily(author);
      const cycle = seq(cases.length).map((i) => family.generate(-17, i));
      for (const [i, draft] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        const branch = (text: string) =>
          cases.find((q) => q.content === text)!.branch;
        expect(draft.answer).not.toEqual(next.answer);
        expect(branch(draft.content)).not.toEqual(branch(next.content));
        expect(family.verify(draft).valid).toBe(true);
        const damaged = structuredClone(draft.rubric!);
        damaged.criteria[0].alternatives.length = 0;
        for (const edit of [
          { content: draft.content.replace(/\d+/, "0") },
          { answer: "답 없음" },
          { parameters: next.parameters },
          { solution: draft.solution.split("\n").slice(1).join("\n") },
          { rubric: damaged },
          { figureSpec: {} },
        ]) {
          expect(family.verify({ ...draft, ...edit }).valid).toBe(false);
        }
      }
    });

    it.each(author.cases)("지면 검산, 조판, 구조 손상 검사 %#", (q) => {
      expect(author.solve(q.content)).toBe(q.answer);
      const { corrected, insight } = proofreadReasoningCase(author, q);
      expect(corrected).toEqual(q);
      expect(q.steps.length).toBeGreaterThanOrEqual(6);
      expect(q.steps.at(-1)).toContain(q.answer);
      expect(q.steps.join("\n")).not.toMatch(
        /[?？]|하자\.|보자\.|봅시다|[가-힣]요\.|(?:합|입|됩|습|봅|랍|립|줍)니다\.|단계/,
      );
      for (const m of q.methods) expect(new Set(Object.values(m)).size).toBe(4);
      checkMath(
        [
          q.content,
          q.answer,
          ...q.steps,
          ...q.methods.flatMap(Object.values),
          insight,
        ].join("\n"),
      );
      expect(() => author.solve(q.content, {})).toThrow();
      for (const change of ["", "-2", "0", "99999999", "□"]) {
        expect(() => author.solve(q.content.replace(/\d+/, change))).toThrow();
      }
      for (const text of [
        q.content + "\n",
        q.content.slice(1),
        q.content + " 단, 하나는 뺀다.",
        q.content.replace(/\$[^$]+\$/, ""),
      ]) {
        expect(() => author.solve(text)).toThrow();
      }
    });
  });
}

it.each(bouquets.cases)(
  "양쪽 상자와 꽃다발 각각의 송이 수가 필요하다 %#",
  (q) => {
    const [r, t, red, yellow] = ints(q.content);
    expect(q.parameters).toEqual({
      roses: r,
      tulips: t,
      roseBox: red,
      tulipBox: yellow,
    });
    // Compare how many bouquets can be made from each actual number of boxes.
    const fits = (per: number, box: number) =>
      seq(red * yellow)
        .map((i) => (i * box) / per)
        .filter(Number.isInteger);
    const roses = fits(r, red),
      tulips = fits(t, yellow);
    const first = roses.find((k) => tulips.includes(k))!;
    const [count, x, y] = ints(q.answer);
    expect(count).toBe(first);
    expect([x * red, y * yellow]).toEqual([r * count, t * count]);
    expect(roses[0]).toBeLessThan(count);
    expect(tulips[0]).toBeLessThan(count);
    expect(tulips.find((k) => k % red === 0)).not.toBe(count);
    expect(roses.find((k) => k % yellow === 0)).not.toBe(count);
    expect(q.branch === "one-box-fits").toBe(red % r === 0 || yellow % t === 0);
  },
);

it.each(panels.cases)(
  "그림 사이와 양 끝의 빈 곳을 실제로 세어 첫 공통 길이를 찾는다 %#",
  (q) => {
    const [w, h, g] = ints(q.content);
    const margins = q.content.includes("끝에도");
    expect(q.parameters).toEqual({ upper: w, lower: h, gap: g, margins });
    function widths(tile: number, space: number, edges: boolean) {
      return seq(20).map((n) => tile * n + space * (n - 1 + Number(edges) * 2));
    }
    const first = widths(w, g, margins),
      second = widths(h, g, margins);
    const width = first.find((n) => second.includes(n))!;
    expect(ints(q.answer)).toEqual([
      width,
      first.indexOf(width) + 1,
      second.indexOf(width) + 1,
    ]);
    expect(Math.max(first[0], second[0])).toBeLessThan(width);
    expect(
      widths(w, 0, margins).find((n) => widths(h, 0, margins).includes(n)),
    ).not.toBe(width);
    expect(
      widths(w, g, !margins).find((n) => widths(h, g, !margins).includes(n)),
    ).not.toBe(width);
  },
);

// Each member of the set is a witness failing exactly that one condition.
function missOne(flags: boolean[], witnesses: Set<number>) {
  if (flags.filter((v) => !v).length === 1) witnesses.add(flags.indexOf(false));
  return flags.every(Boolean);
}

it.each(twoNumbers.cases)(
  "상한과 서로 다름, 네 배수 조건을 각각 빼면 다른 짝이 생긴다 %#",
  (q) => {
    const [n, a, b, c, d] = ints(q.content);
    expect(q.parameters).toEqual({
      limit: n,
      sumA: a,
      sumB: b,
      gapA: c,
      gapB: d,
    });
    const relaxed = new Set<number>();
    const solutions: number[][] = [];
    for (let sum = 2; sum <= 4 * n; sum++) {
      for (let gap = 0; gap < sum; gap++) {
        const x = (sum - gap) / 2,
          y = (sum + gap) / 2;
        if (!Number.isInteger(x)) continue;
        if (
          missOne(
            [
              sum % a === 0,
              sum % b === 0,
              gap % c === 0,
              gap % d === 0,
              gap > 0,
              y <= n,
            ],
            relaxed,
          )
        )
          solutions.push([x, y]);
      }
    }
    expect(relaxed.size).toBe(6);
    expect(show(solutions.sort(([x, y], [u, v]) => x - u || y - v))).toBe(
      q.answer,
    );
    expect(q.branch === "remove-odd-sums").toBe(a % 2 === 1 && b % 2 === 1);
  },
);

it.each(tripleProducts.cases)(
  "각 쌍의 곱을 모두 검사해야 하며 같은 두 수나 두 조건 중 하나만으로는 답이 늘어난다 %#",
  (q) => {
    const [s, a, b] = ints(q.content);
    expect(q.parameters).toEqual({ total: s, a, b });
    const factors = new Set<number>(),
      products = new Set<number>();
    const answers: number[][] = [];
    for (let x = 1; x <= s; x++) {
      for (let y = x; y <= s; y++) {
        for (let z = y; z <= s; z++) {
          const numbers = [x * y, x * z, y * z];
          const distinct = x < y && y < z;
          const correctSum = x + y + z === s;
          if (
            missOne(
              [
                distinct,
                correctSum,
                ...[a, b].map((n) => numbers.every((v) => v % n === 0)),
              ],
              factors,
            )
          )
            answers.push([x, y, z]);
          if (distinct && correctSum)
            missOne(
              numbers.map((v) => v % a === 0 && v % b === 0),
              products,
            );
        }
      }
    }
    expect(factors.size).toBe(4);
    expect(products.size).toBe(3);
    expect(show(answers)).toBe(q.answer);
  },
);

it("목록 밖에 있는 지면 수치도 다시 풀고, 답이 없으면 거부한다", () => {
  const unseen = [
    [bouquets, "3", [30, 9, 20]],
    [panels, "4", [29, 6, 5]],
    [twoNumbers, "45", [6, 36, 13, 43]],
    [tripleProducts, "13", [3, 4, 6]],
    [chestnuts, "72", [9, 12]],
    [triangle, "22", [5]],
  ] as const;
  for (const [f, number, answer] of unseen) {
    const fresh = f.cases[0].content.replace(/\d+/, number);
    expect(f.cases.some((c) => c.content === fresh)).toBe(false);
    expect(ints(f.solve(fresh))).toEqual(answer);
  }
  expect(
    ints(cranes.solve(cranes.cases[0].content.replace("$17$", "$18$"))),
  ).toEqual([13, 8, 12, 16, 16, 36]);
  expect(
    bookmarks.solve(bookmarks.cases[0].content.replace("$6$", "$11$")),
  ).toBe("나 모둠 $7$명, 두 모둠의 평균 $8.5$개");
  expect(() =>
    twoNumbers.solve(twoNumbers.cases[0].content.replace(/\d+/, "10")),
  ).toThrow();
  expect(() =>
    tripleProducts.solve(tripleProducts.cases[0].content.replace(/\d+/, "14")),
  ).toThrow();
});

it.each(chestnuts.cases)(
  "처음과 나중의 약수 조건 및 새 봉지 수 비교를 하나씩 뺄 때의 반례 %#",
  (q) => {
    const [n, k] = ints(q.content);
    const more = q.content.includes("많았다");
    expect(q.parameters).toEqual({ total: n, taken: k, more });
    const relaxed = new Set<number>();
    const hits: number[] = [];
    for (let first = k + 1; first <= n; first++) {
      const final = first - k;
      if (
        missOne(
          [n % first === 0, n % final === 0, more ? k > final : k < final],
          relaxed,
        )
      )
        hits.push(first);
    }
    expect(relaxed.size).toBe(3);
    expect(ints(q.answer)).toEqual(hits);
    for (const first of hits) {
      const original = n / first;
      const added = n / (first - k) - original;
      expect(added * (first - k)).toBe(original * k);
      expect(added).not.toBe(original);
      expect(added > original).toBe(more);
    }
    const withTake = (take: number) =>
      seq(n).filter(
        (p) =>
          p > take &&
          !(n % p) &&
          !(n % (p - take)) &&
          (more ? take > p - take : take < p - take),
      );
    expect(
      seq(n).some((take) => withTake(take).some((x) => !hits.includes(x))),
    ).toBe(true);
    // Each old bag now leaves size - k chestnuts. Take that many old bags,
    // so k bags take everything removed, and the total may change on its own.
    expect(
      seq(2 * n).some((size) => {
        const oldBags = size - k;
        return (
          oldBags > 0 &&
          (more ? k > oldBags : k < oldBags) &&
          !hits.includes(size) &&
          oldBags * size !== n
        );
      }),
    ).toBe(true);
  },
);

it.each(triangle.cases)(
  "옮긴 밑변, 높이와 세 넓이의 실제 구성 및 선분 표기 %#",
  (q) => {
    const [whole, left, shift, gap] = ints(q.content.replaceAll("^2", ""));
    expect(q.parameters).toEqual({ whole, left, shift, gap });
    // For either order of the two new pieces the right and left areas
    // have changed by the same amount, so twice that amount is integral.
    function possible(
      total: number,
      initial: number,
      by: number,
      diff: number,
    ) {
      const answers: number[] = [];
      for (let gain2 = 1; gain2 < 2 * (total - initial); gain2++) {
        const right = total - initial - gain2 / 2;
        if (Math.abs(initial + gain2 / 2 - right) === diff)
          answers.push(gain2 / by);
      }
      return answers;
    }
    const heights = possible(whole, left, shift, gap);
    expect(ints(q.answer)).toEqual(heights);
    const data = [whole, left, shift, gap] as const;
    for (let k = 0; k < 4; k++) {
      const other = seq(60).flatMap((n) =>
        possible(
          k === 0 ? n : data[0],
          k === 1 ? n : data[1],
          k === 2 ? n : data[2],
          k === 3 ? n : data[3],
        ),
      );
      expect(
        other.some((h) => Number.isInteger(h) && !heights.includes(h)),
      ).toBe(true);
    }
    for (const h of heights) {
      const w = (2 * whole) / h,
        p = (2 * left) / h,
        r = p + shift;
      expect([w, p, r].every(Number.isInteger)).toBe(true);
      expect(p > 0 && p < r && r < w).toBe(true);
      expect((h * p) / 2).toBe(left);
      expect(Math.abs((r * h) / 2 - ((w - r) * h) / 2)).toBe(gap);
    }
    const text = [q.content, ...q.steps].join(" ");
    for (const line of ["AP", "AQ", "PQ"]) {
      expect(text).toContain(`$\\overline{\\mathrm{${line}}}$`);
      if (line !== "PQ") {
        expect(() =>
          triangle.solve(
            q.content.replace(`\\overline{\\mathrm{${line}}}`, line),
          ),
        ).toThrow();
      }
    }
    expect(() =>
      triangle.solve(q.content.replace("오른쪽으로", "왼쪽으로")),
    ).toThrow();
  },
);

it.each(bookmarks.cases)(
  "두 모둠의 인원 가중치와 한 사람의 양을 각각 확인한다 %#",
  (q) => {
    const [n, a, b, solo, target] = ints(q.content);
    expect(q.parameters).toEqual({
      firstCount: n,
      firstMean: a,
      secondMean: b,
      solo,
      combined: target,
    });
    const [m, avg] = ints(q.answer);
    expect(n).not.toBe(m);
    expect((a + b) / 2).not.toBe(avg);
    expect(solo === target).toBe(false);
    expect((n * a + m * b) / (n + m)).toBe(avg);
    expect((n * a + m * b + solo) / (n + m + 1)).toBe(target);
    expect(
      seq(80).filter(
        (size) => n * a + size * b + solo === target * (n + size + 1),
      ),
    ).toEqual([m]);
    // One change at a time: another count becomes possible. When a group's
    // mean is unspecified its total need only be a positive whole number.
    const alternative = m - 1;
    const newSize = m + target - a;
    const newCount = n + b - target;
    expect((newCount * a + newSize * b + solo) / (newCount + newSize + 1)).toBe(
      target,
    );
    expect(newSize).not.toBe(m);
    const otherSum = (n + alternative + 1) * target;
    const diff = b - target;
    for (const [first, second, bystander] of [
      [n * a + diff, alternative * b, solo],
      [n * a, alternative * b + diff, solo],
      [n * a, alternative * b, solo + diff],
    ])
      expect(first + second + bystander).toBe(otherSum);
    expect((n * a + alternative * b + solo) / (n + alternative + 1)).not.toBe(
      target,
    );
  },
);

// Rebuild all five leave-one-out sums. Missing averages need not be integers.
function restore(known: number[], gap: number) {
  const records: { erased: number; people: number[] }[] = [];
  for (let fifth = 4; fifth <= 4 * (Math.min(...known) + gap); fifth++) {
    const totals = [...known.map((n) => 4 * n), fifth];
    const total = totals.reduce((a, b) => a + b) / 4;
    if (!Number.isInteger(total)) continue;
    const people = totals.map((t) => total - t).sort((x, y) => x - y);
    if (people[4] - people[0] === gap)
      records.push({ erased: fifth / 4, people });
  }
  return records;
}

it.each(cranes.cases)(
  "지워진 평균의 양 끝 후보를 구성하고 남은 네 평균을 하나씩 완화한다 %#",
  (q) => {
    const [minimum, ...printed] = ints(q.content);
    const means = printed.slice(0, 4);
    const gap = printed[4];
    expect(q.parameters).toEqual({ minimum, means, gap });
    const candidates = restore(means, gap);
    expect(candidates).toHaveLength(2);
    // Removing the stated minimum must admit a second physically possible record.
    expect(candidates.every((row) => row.people[0] > 0)).toBe(true);
    expect(() => cranes.solve(q.content.replace(/\d+/, "1"))).toThrow();
    const possible = candidates.filter((row) => row.people[0] >= minimum);
    expect(possible).toHaveLength(1);
    const { erased, people } = possible[0];
    expect(ints(q.answer)).toEqual([erased, ...people]);
    expect(erased < means[0]).toBe(q.branch === "lost-smallest");
    const averages = people.map(
      (_, i) => people.filter((_, j) => j !== i).reduce((s, n) => s + n) / 4,
    );
    expect(averages).toEqual([...means, erased].sort((a, b) => b - a));
    for (let i = 0; i < means.length; i++) {
      const counterexample = seq(40).some((v) => {
        const another = means.map((n, j) => (i === j ? v : n));
        return (
          !averages.includes(v) &&
          restore(another, gap).some((row) => row.people[0] >= minimum)
        );
      });
      expect(counterexample).toBe(true);
    }
    expect(
      seq(gap + 8).some(
        (n) =>
          n !== gap &&
          restore(means, n).some((row) => row.people[0] >= minimum),
      ),
    ).toBe(true);
    expect(q.steps.join(" ")).not.toMatch(/=-\d/);
  },
);

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
it.each(twoReductions.cases)(
  "끝까지 약분해야 하며 순서와 두 약분을 실제 분수로 검산한다 %#",
  (q) => {
    const [n, d] = ints(q.content);
    const larger = q.content.includes("컸다");
    expect(q.parameters).toEqual({ top: n, bottom: d, larger });
    const common = gcd(n, d);
    const complete: number[][] = [];
    const relaxed = new Set<number>();
    for (const p of seq(common)) {
      for (const r of seq(common)) {
        if (common % (p * r)) continue;
        if (
          missOne(
            [p > 1, r > 1, p * r === common, larger ? p > r : p < r],
            relaxed,
          )
        ) {
          complete.push([p, r, n / p, d / p]);
        }
      }
    }
    // $1$ can only appear as the smaller of the two factors.
    expect(relaxed).toEqual(new Set([larger ? 1 : 0, 2, 3]));
    expect(ints(q.answer)).toEqual(complete.flat());
    for (const [a, b, x, y] of complete) {
      expect([a * x, a * y]).toEqual([n, d]);
      expect(gcd(x, y)).toBe(b);
      expect(gcd(x / b, y / b)).toBe(1);
    }
    // Keep both divisors and one of the original terms. Varying the other
    // by a multiple of the gcd changes the intermediate fraction.
    const [first, second, x, y] = complete[0];
    for (const [top, bottom] of [
      [common, d],
      [n, d + n],
    ]) {
      expect([top, bottom]).not.toEqual([n, d]);
      expect(gcd(top, bottom)).toBe(first * second);
      expect([top / first, bottom / first]).not.toEqual([x, y]);
      expect(complete).not.toContainEqual([
        first,
        second,
        top / first,
        bottom / first,
      ]);
    }
    expect(
      twoReductions.solve(
        q.content.replace(
          larger ? "컸다" : "작았다",
          larger ? "작았다" : "컸다",
        ),
      ),
    ).not.toEqual(q.answer);
  },
);

it.each(reducedPairs.cases)(
  "약분이 덜 된 분모, 분자 차, 기약분수의 분모 합이 모두 결정적이다 %#",
  (q) => {
    const [n, k, s] = ints(q.content);
    expect(q.parameters).toEqual({ denominator: n, gap: k, sum: s });
    const answers: number[][] = [];
    const relaxed = new Set<number>();
    let unfinished = false;
    const lower = (d: number, x: number) => d / gcd(d, x);
    for (let x = 1; x < n; x++) {
      for (let y = x + 1; y < n; y++) {
        const sum = lower(n, x) + lower(n, y);
        if (missOne([y - x === k, sum === s], relaxed)) answers.push([x, y]);
        if (y - x !== k || sum === s) continue;
        const stops = (t: number) =>
          seq(gcd(n, t))
            .filter((v) => v > 1 && !(n % v) && !(t % v))
            .map((v) => n / v);
        if (stops(x).some((v) => stops(y).includes(s - v))) unfinished = true;
      }
    }
    expect(unfinished).toBe(true);
    expect(relaxed.size).toBe(2);
    const [x, y] = answers[0];
    expect(lower(n, x + n) + lower(n, y + n)).toBe(s);
    expect(y + n - (x + n)).toBe(k);
    expect(answers).not.toContainEqual([x + n, y + n]);
    expect(show(answers)).toBe(q.answer);
    expect(answers.some(([x, y]) => lower(n, x) === lower(n, y))).toBe(
      q.branch === "equal-pair-possible",
    );
    // With the common denominator unspecified, another pair of numerators is possible.
    expect(
      seq(90).some(
        (d) =>
          d !== n &&
          seq(d - k - 1).some(
            (x) =>
              lower(d, x) + lower(d, x + k) === s &&
              !answers.some(([a]) => a === x),
          ),
      ),
    ).toBe(true);
    expect(() =>
      reducedPairs.solve(q.content.replace("기약분수", "분수")),
    ).toThrow();
  },
);

it.each(fractionGap.cases)(
  "분모별 진분수 범위와 두 뺄셈 방향을 각각 조사한다 %#",
  (q) => {
    const [a, b, p, d] = ints(q.content);
    expect(q.parameters).toEqual({ first: a, second: b, part: p, whole: d });
    const unit = seq(a * b * d).find((v) => !(v % a || v % b || v % d))!;
    const gap = p * (unit / d);
    const accepted: number[][] = [];
    const witnesses = new Set<number>();
    const directions = new Set<boolean>();
    for (let x = 1; x < 2 * a; x++) {
      for (let y = 1; y < 2 * b; y++) {
        const u = x * (unit / a),
          v = y * (unit / b);
        if (!missOne([x < a, y < b, Math.abs(u - v) === gap], witnesses))
          continue;
        directions.add(u > v);
        expect(Math.min(u, v) + gap).toBe(Math.max(u, v));
        accepted.push([x, y]);
      }
    }
    expect(witnesses.size).toBe(3);
    expect(directions.size).toBe(2);
    expect(show(accepted)).toBe(q.answer);
    // Doubling just one denominator (and the matching numerator) preserves
    // both fractions, but changes the requested pair at its largest coordinate.
    for (const i of [0, 1]) {
      const largest = Math.max(...accepted.map((pair) => pair[i]));
      const [x, y] = accepted.find((pair) => pair[i] === largest)!;
      const left = i ? a : a * 2,
        right = i ? b * 2 : b;
      const u = i ? x : x * 2,
        v = i ? y * 2 : y;
      expect(Math.abs(u * right - v * left) * d).toBe(p * left * right);
      expect(accepted).not.toContainEqual([u, v]);
    }
    expect(q.branch === "zero-and-one").toBe((p * a) % d === 0);
    expect(() =>
      fractionGap.solve(q.content.replace("큰 분수에서", "첫째 분수에서")),
    ).toThrow();
  },
);

it.each(water.cases)(
  "모든 순서에서 넘침·부족·도착량, 횟수와 각 분수의 단독 반례를 찾는다 %#",
  (q) => {
    const values = ints(q.content);
    const [turns] = values.splice(8, 1);
    const amounts = [0, 2, 4, 6, 8].map((i) => [values[i], values[i + 1]]);
    const [capacity, start, fill, drain, end] = amounts;
    expect(q.parameters).toEqual({ turns, capacity, start, fill, drain, end });
    const base = amounts
      .map(([, den]) => den)
      .reduce((a, b) => (a * b) / gcd(a, b));
    const [cap, s, a, b, e] = amounts.map(([x, y]) => (x * base) / y);
    const accepted: string[] = [];
    const relaxed = new Set<number>();
    const all = seq(2 ** turns).map((i) =>
      (i - 1).toString(2).padStart(turns, "0"),
    );
    const trace = (path: string, first: number, add: number, take: number) => {
      const levels = [first];
      for (const bit of path)
        levels.push(levels.at(-1)! + (bit === "0" ? add : -take));
      return levels;
    };
    for (const path of all) {
      const levels = trace(path, s, a, b);
      if (
        missOne(
          [
            Math.min(...levels) >= 0,
            Math.max(...levels) <= cap,
            levels.at(-1) === e,
          ],
          relaxed,
        )
      ) {
        accepted.push(
          [...path].map((bit) => (bit === "0" ? "붓기" : "덜기")).join(" → "),
        );
      }
    }
    expect(accepted.join(" 또는 ")).toBe(q.answer);
    expect(relaxed.size).toBe(3);
    // Reach the same target in a different number of moves, staying in the tank.
    let reached = new Set([s]);
    const lengths = [];
    for (let i = 1; i <= 40; i++) {
      reached = new Set(
        [...reached]
          .flatMap((level) => [level + a, level - b])
          .filter((v) => v >= 0 && v <= cap),
      );
      if (reached.has(e)) lengths.push(i);
    }
    expect(lengths).toContain(turns);
    expect(lengths.length).toBeGreaterThan(1);
    // A different number of additions can hit the same end level if only
    // one amount is free. Keep a common integer scale for each hypothetical path.
    const changed = new Set<number>();
    for (const path of all) {
      const plus = path.split("0").length - 1,
        minus = turns - plus;
      if (s + plus * a - minus * b === e) continue;
      const alternatives = [
        [1, e - plus * a + minus * b, a, b],
        [plus, s * plus, e - s + minus * b, b * plus],
        [minus, s * minus, a * minus, s - e + plus * a],
      ];
      for (const [
        index,
        [scale, initial, added, taken],
      ] of alternatives.entries()) {
        if (!scale || Math.min(added, taken) <= 0) continue;
        const levels = trace(path, initial, added, taken);
        if (
          levels.every((v) => v >= 0 && v <= scale * cap) &&
          levels.at(-1) === scale * e
        )
          changed.add(index);
      }
    }
    expect(changed.size).toBe(3);
    expect(() => water.solve(q.content.replace("\\mathrm{L}", "L"))).toThrow();
  },
);

it("새 분수도 목록을 참조하지 않고 지면 조건에서 푼다", () => {
  expect(
    ints(
      twoReductions.solve(
        twoReductions.cases[0].content.replace("{24}", "{12}"),
      ),
    ),
  ).toEqual([4, 3, 3, 9, 6, 2, 2, 6]);
  expect(
    ints(
      reducedPairs.solve(reducedPairs.cases[0].content.replace("$24$", "$28$")),
    ),
  ).toEqual([2, 14, 14, 26]);
  expect(
    ints(
      fractionGap.solve(fractionGap.cases[0].content.replace("$6$", "$12$")),
    ),
  ).toEqual([4, 6, 8, 3]);
  expect(
    water.solve(water.cases[0].content.replace("{3}{4}", "{7}{12}")),
  ).toEqual("붓기 → 덜기 → 붓기 → 붓기");
});

it("두 난도별 목표와 실제 차시별 중복 활용을 지킨다", () => {
  const ids = new Set(g5BridgeFamilies.map((f) => f.id));
  expect(ids.size).toBe(g5BridgeFamilies.length);
  expect(
    new Set(g5BridgeFamilies.map((f) => f.section)).size,
  ).toBeGreaterThanOrEqual(6);
  for (const difficulty of ["심화중", "심화상"]) {
    const atLevel = g5BridgeFamilies.filter((f) => f.difficulty === difficulty);
    expect(atLevel.length).toBeGreaterThanOrEqual(5);
    const anchors = new Set(atLevel.flatMap((f) => g5BridgeAnchors[f.id]));
    for (const id of ["e5-1-4-2-c1", "e5-1-5-3-c1", "e5-2-6-2-c1"])
      expect(anchors.has(id)).toBe(true);
  }
});

// Check each adjacent relation on the printed page independently of solve.
// Keeping integer numerators and denominators also checks unreduced fractions.
function exact(expr: string): [number, number] {
  if (/^\d+$/.test(expr)) return [Number(expr), 1];
  for (const ops of ["+-", "*/"]) {
    let depth = 0;
    for (let i = expr.length - 1; i > 0; i--) {
      const op = expr[i];
      if (op === ")") depth++;
      if (op === "(") depth--;
      if (depth || !ops.includes(op)) continue;
      const [a, b] = exact(expr.slice(0, i));
      const [c, d] = exact(expr.slice(i + 1));
      if (op === "+") return [a * d + b * c, b * d];
      if (op === "-" && a * d >= b * c) return [a * d - b * c, b * d];
      if (op === "*") return [a * c, b * d];
      if (op === "/" && c) return [a * d, b * c];
      throw Error(expr);
    }
  }
  if (expr.startsWith("(") && expr.endsWith(")"))
    return exact(expr.slice(1, -1));
  throw Error(expr);
}

function checkRelations(tex: string) {
  const parts = tex
    .replace(/\\,\\mathrm\{(?:cm|L)\}(?:\^2)?/g, "")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
    .replaceAll("\\times", "*")
    .replaceAll("\\div", "/")
    .replaceAll(" ", "")
    .split(/([=<>])/);
  for (let i = 1; i < parts.length; i += 2) {
    const [a, b] = exact(parts[i - 1]);
    const [c, d] = exact(parts[i + 1]);
    const sign = parts[i] === "=" ? 0 : parts[i] === ">" ? 1 : -1;
    expect(Math.sign(a * d - c * b), tex).toBe(sign);
  }
  return (parts.length - 1) / 2;
}

it("마지막 답이 맞아도 계산 중간의 등호와 부등호까지 분수 그대로 검산한다", () => {
  let total = 0;
  for (const author of g5BridgeFamilies) {
    for (const q of author.cases) {
      const text = [
        ...q.steps,
        ...q.methods.flatMap((m) => [m.full, m.partial, m.alternative]),
      ].join("\n");
      for (const [, expr] of text.matchAll(/\$([^$\n]+)\$/g))
        total += checkRelations(expr);
    }
  }
  expect(total).toBeGreaterThan(3000);
  expect(() => checkRelations("2+4=7=6")).toThrow();
  expect(() =>
    checkRelations("\\frac{1}{3}-\\frac{1}{4}=\\frac{1}{7}"),
  ).toThrow();
  expect(() => checkRelations("1<2<2")).toThrow();
});
