import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { exploreFamilies } from "@/lib/examStudy/families/reasoning/explore";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";

function family(id: string) {
  const match = exploreFamilies.find((f) => f.id === id);
  if (!match) throw new Error(`유형 누락 ${id}`);
  return match;
}
const numbers = family("reasoning-m1-digit-insertion");
const angles = family("reasoning-m1-missing-angles");
const games = family("reasoning-m2-stopped-game");
const booths = family("reasoning-m2-festival-booths");

function values(text: string) {
  return Array.from(text.matchAll(/-?\d+/g), (m) => Number(m[0]));
}
function replaceNumbers(text: string, nums: number[]) {
  let i = 0;
  const result = text.replace(/-?\d+/g, () => String(nums[i++]));
  if (i !== nums.length) throw new Error("수치 개수가 달라졌습니다.");
  return result;
}
function balanced(labels: (number | string)[]) {
  const counts = new Map<number | string, number>();
  for (const value of labels) counts.set(value, (counts.get(value) ?? 0) + 1);
  expect(
    Math.max(...counts.values()),
    JSON.stringify([...counts]),
  ).toBeLessThanOrEqual(labels.length / 2);
}
function frac(a: number, b: number) {
  let u = a,
    v = b;
  while (v) [u, v] = [v, u % v];
  return b === u ? String(a / u) : `\\frac{${a / u}}{${b / u}}`;
}
function variants(data: number[], index: number, distance = 3) {
  const result: number[][] = [];
  for (let d = 1; d <= distance; d++)
    for (const sign of [1, -1]) {
      const changed = data.slice();
      changed[index] += d * sign;
      if (changed[index] > 0) result.push(changed);
    }
  return result;
}
// A changed condition counts only with an independent, concrete answer
// satisfying all the other printed givens. Parse failures are never witnesses.
function witness(
  f: ReasoningFamily,
  content: string,
  changed: number[],
  expected: string,
) {
  const original = values(content);
  expect(original.filter((v, i) => v !== changed[i])).toHaveLength(1);
  const prompt = replaceNumbers(content, changed);
  expect(f.solve(prompt), prompt).toBe(expected);
  expect(expected).not.toBe(f.solve(content));
}

describe("탐구형 문항의 지면과 검증기", () => {
  it("두 학년의 네 차시와 난이도를 구별한다", () => {
    expect(exploreFamilies).toHaveLength(4);
    for (const [f, grade, difficulty, section] of [
      [numbers, "중1", "심화중", "일차방정식의 활용(수)"],
      [angles, "중1", "심화상", "삼각형의 내각과 외각"],
      [games, "중2", "심화중", "확률의 계산"],
      [booths, "중2", "심화상", "일차부등식의 활용(개수, 예금액, 유리한 방법)"],
    ] as const)
      expect(f).toMatchObject({ grade, difficulty, section });
  });

  for (const f of exploreFamilies) {
    it(`${f.title}의 조건·정답·채점 기준이 독립적이고 갈래가 한쪽에 몰리지 않는다`, () => {
      const { cases } = f;
      expect(cases.length).toBeGreaterThanOrEqual(14);
      balanced(cases.map((c) => c.branch));
      for (const key of [
        "parameters",
        "content",
        "answer",
        "steps",
        "methods",
      ] as const)
        expect(new Set(cases.map((c) => JSON.stringify(c[key]))).size).toBe(
          cases.length,
        );
      for (const c of cases) {
        expect(c.figureSpec).toBeUndefined();
        expect(c.content.split("\n\n").length).toBeGreaterThanOrEqual(2);
        expect(c.content.split("\n\n").length).toBeLessThanOrEqual(4);
        expect(f.solve(c.content), c.content).toBe(c.answer);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.join("\n")).toContain(c.answer);
        expect(c.steps.join("\n")).not.toMatch(
          /[?？]|^\s*(?:\d+[.)]|[①-⑳]|단계\s*\d)|(?:하자|보자)\./m,
        );
        expect(c.methods.length).toBeGreaterThanOrEqual(3);
        for (const m of c.methods) {
          expect(
            new Set([m.full, m.partial, m.alternative, m.error]).size,
          ).toBe(4);
          for (const field of Object.values(m))
            expect(field.trim().length).toBeGreaterThan(12);
        }
      }
    });
    it(`${f.title}에서 단위·기호·문구가 훼손되거나 그림이 끼면 거부한다`, () => {
      for (const { content } of f.cases) {
        for (let i = 0; i < content.length; i++) {
          const broken = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(broken);
          } catch {
            continue;
          }
          throw new Error(`훼손된 발문을 허용했습니다. ${broken}`);
        }
        for (const text of [
          content.replace(/-?\d+/, "0001"),
          content.replace(/-?\d+/, "9999999999999999"),
          content.slice(content.indexOf("\n\n") + 2),
          content + " 단, 정답은 하나이다.",
          content + "\n",
        ])
          expect(() => f.solve(text)).toThrow();
        expect(() => f.solve(content, { kind: "coordinate" })).toThrow();
      }
    });
  }

  it("발문부터 오답 기준까지 조사, 선분과 점의 표기, KaTeX 엄격 모드를 검사한다", () => {
    const formulas = new Set<string>();
    for (const f of exploreFamilies)
      for (const row of f.cases) {
        const text = [
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(text).not.toMatch(
          /구슬|카드|로봇|수조|점멸|좌표|기울기|피타고라스|이차함수|연립부등식|조건부확률|절댓값|NaN|undefined|Infinity/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(
          text.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
            formulas.add(tex);
            return "";
          }),
        ).not.toContain("$");
        if (f === angles) {
          expect(row.content).toContain("\\overline{\\mathrm{BC}}");
          expect(row.content).toContain("\\overline{\\mathrm{AD}}");
          expect(row.content).toContain("\\overline{\\mathrm{AE}}");
          expect(text.replace(/\\mathrm\{[ABCDE]+\}/g, "")).not.toMatch(
            /[ABCDE]/,
          );
          expect(text).not.toMatch(
            /\\(?:angle|triangle)(?! \\mathrm)|\\overline(?!\{\\mathrm)/,
          );
        }
      }
    for (const tex of formulas)
      katex.renderToString(tex, { throwOnError: true, strict: "error" });
  });
});

// Reverse the whole operation. Remove a digit arithmetically from each
// three-digit number and recover both the old number and the removed place.
const deletions = Array.from({ length: 900 }, (_, i) => {
  const result = i + 100;
  return [100, 10, 1].flatMap((base, place) => {
    const original = Math.floor(result / (base * 10)) * base + (result % base);
    if (original < 10) return [];
    const tens = Math.floor(original / 10),
      ones = original % 10;
    return [
      {
        result,
        original,
        digit: Math.floor(result / base) % 10,
        place,
        sum: tens + ones,
        gap: Math.abs(tens - ones),
      },
    ];
  });
})
  .flat()
  .sort((a, b) => a.original - b.original || a.place - b.place);

function digits(data: number[], sum: boolean) {
  const [value, digit, m, delta] = data;
  const valid = deletions.filter(
    (d) =>
      (sum ? d.sum : d.gap) === value &&
      d.digit === digit &&
      d.result - d.original * m === delta,
  );
  const answer = valid
    .map(
      (d) =>
        `$${d.original}\\to ${d.result}$(${["백", "십", "일"][d.place]}의 자리)`,
    )
    .join(", ");
  return { valid, answer };
}

describe("두 자리 수의 복원", () => {
  it("지우는 방향으로 모든 답을 검산하고 각 수치에 대해 다른 원래 수를 찾아낸다", () => {
    const splits: number[] = [],
      counts: number[] = [];
    for (const { content, answer, parameters, steps } of numbers.cases) {
      const sum = content.includes("합이");
      const data = values(content);
      const [value, digit, m, delta] = data;
      expect(parameters).toEqual({
        relation: sum ? "합" : "차",
        value,
        digit,
        multiplier: m,
        change: delta,
      });
      const result = digits(data, sum);
      expect(answer).toBe(result.answer);
      for (const { original, result: larger } of result.valid)
        expect(steps.join("\n")).toContain(
          `$${larger}-${m}\\times ${original}=${delta}$`,
        );
      counts.push(result.valid.length);
      const branches = (sum ? 1 : 2) * (digit === 0 ? 2 : 3);
      splits.push(branches);
      expect(result.valid.length).toBeLessThan(branches);
      expect(steps.filter((x) => x.startsWith("새 숫자가"))).toHaveLength(
        branches,
      );
      for (const i of data.keys()) {
        let counterexample: number[] | undefined;
        for (const d of deletions) {
          if (result.valid.some((x) => x.original === d.original)) continue;
          const multiplier = i === 2 ? (d.result - delta) / d.original : m;
          const change = d.result - multiplier * d.original;
          const clue = sum ? d.sum : d.gap;
          if (
            !Number.isInteger(multiplier) ||
            multiplier < 1 ||
            multiplier > 99 ||
            !clue ||
            !change ||
            Math.abs(change) > 999
          )
            continue;
          const changed = [clue, d.digit, multiplier, change];
          if (
            changed.every((x, j) => (j === i ? x !== data[j] : x === data[j]))
          ) {
            counterexample = changed;
            break;
          }
        }
        if (!counterexample)
          throw new Error(`수치 ${i} 없이도 답이 고정됩니다. ${content}`);
        witness(
          numbers,
          content,
          counterexample,
          digits(counterexample, sum).answer,
        );
      }
    }
    balanced(splits);
    balanced(counts);
  });

  it("같은 숫자가 붙어 결과가 같아도 쓴 자리는 구별하며 불가능한 수를 거른다", () => {
    const text = numbers.cases[0].content;
    const altered = replaceNumbers(text, [3, 1, 9, 4]);
    // 12 -> 112 is realized by putting 1 either before or after the first 1.
    expect(numbers.solve(altered)).toContain(
      "$12\\to 112$(백의 자리), $12\\to 112$(십의 자리)",
    );
    expect(() => numbers.solve(replaceNumbers(text, [19, 1, 9, 4]))).toThrow();
    expect(() => numbers.solve(replaceNumbers(text, [3, 10, 9, 4]))).toThrow();
  });
});

// Build both side triangles with interior angles L=ADB and R=AEC.
// The angle left between their rays is L+R-180. Enumerate all subdivisions
// of the rest of the apex in the exact common unit, including fractional angles.
function triangles([p, q, top, r, s]: number[]) {
  const scale = s ? r + s : 2;
  const rows: { b: number; c: number; side: number }[] = [];
  for (const [atD, atE] of [
    [p, q],
    [q, p],
  ])
    for (const left of [atD, 180 - atD])
      for (const right of [atE, 180 - atE]) {
        const gap = left + right - 180;
        if (gap <= 0 || gap >= top) continue;
        const outer = (top - gap) * scale;
        for (let u = 1; u < outer; u++) {
          const v = outer - u;
          if (s ? u * s !== v * r : Math.abs(u - v) !== r * scale) continue;
          const b = (180 - left) * scale - u,
            c = (180 - right) * scale - v;
          if (b > 0 && c > 0) rows.push({ b, c, side: atD });
        }
      }
  const pairs = rows
    .sort((a, b) => a.b - b.b)
    .map(({ b, c }) => `$(${frac(b, scale)},${frac(c, scale)})$`);
  return {
    pairs: [...new Set(pairs)],
    sides: new Set(rows.map((row) => row.side)),
  };
}

describe("밑변 위의 두 점과 두 예각", () => {
  it("밑변의 양 끝에 삼각형을 붙이는 방법으로 모든 배치와 각 조건의 필요성을 확인한다", () => {
    const counts: number[] = [],
      splits: number[] = [];
    for (const { parameters, content, answer, steps } of angles.cases) {
      const data = values(content),
        [p, q, apex, r, s] = data;
      expect(parameters).toEqual(
        s ? { p, q, apex, ratio: [r, s] } : { p, q, apex, difference: r },
      );
      const result = triangles(data);
      expect(answer).toBe(result.pairs.join(", "));
      expect(result.sides).toEqual(new Set([p, q]));
      const checked = steps.filter((line) => line.includes("$(x,y)=("));
      const shown: string[] = [];
      for (const line of checked) {
        const [x, y, u, v] = values(line);
        const b = x - u,
          c = y - v;
        expect(line).toContain(`$b=${x}-${u}=${b}$`);
        expect(line).toContain(`$c=${y}-${v}=${c}$`);
        if (b <= 0 || c <= 0) continue;
        expect(line).toContain(`$${u}+${180 - x - y}+${v}=${apex}$`);
        shown.push(`$(${b},${c})$`);
      }
      expect(shown.sort()).toEqual(result.pairs.slice().sort());
      // The angle list is a record with the labels erased.
      expect(
        angles.solve(replaceNumbers(content, [q, p, ...data.slice(2)])),
      ).toBe(answer);
      counts.push(result.pairs.length);
      splits.push(s ? 4 : 8);
      for (const i of data.keys()) {
        const changed = variants(data, i, 5).find((other) => {
          if (other[0] >= other[1] || other[1] >= 90) return false;
          return triangles(other).pairs.some((x) => !result.pairs.includes(x));
        });
        if (!changed) throw new Error(`각 조건 ${i}의 반례 누락. ${content}`);
        witness(angles, content, changed, triangles(changed).pairs.join(", "));
      }
    }
    balanced(counts);
    balanced(splits);
  });

  it("밑각 또는 바깥쪽 각이 정확히 0인 배치를 제외하고 잘못된 예각도 거부한다", () => {
    const row = angles.cases.find(
      (c) => values(c.content).join() === "45,55,90,10",
    )!;
    expect(row.answer).toBe("$(10,80)$, $(80,10)$");
    const explanation = row.steps.join("\n");
    expect(explanation).toContain("(10-10)\\div 2=0");
    expect(explanation).toContain("b=45-45=0");
    expect(explanation).toContain("c=45-45=0");
    expect(() =>
      angles.solve(replaceNumbers(row.content, [45, 90, 90, 10])),
    ).toThrow();
    expect(() =>
      angles.solve(replaceNumbers(row.content, [45, 55, 8, 10])),
    ).toThrow();
    const fractional = [45, 55, 91, 10];
    const answer = angles.solve(replaceNumbers(row.content, fractional));
    expect(answer).toContain("\\frac");
    expect(answer).toBe(triangles(fractional).pairs.join(", "));
  });
});

// Recursive probability tree. A leaf on turn k carries mass 1/2^k, while
// the student's equal-record rule assigns one count to every leaf.
function tree(data: number[], upper = true, lower = true, heads = 0.5) {
  const [score, limit, gain, loss, goal] = data;
  const lengths = new Set<number>(),
    winTurns = new Set<number>();
  const rounds = Array.from({ length: limit }, () => [0, 0, 0]);
  let leaves = 0,
    wins = 0,
    probability = 0;
  function visit(value: number, k: number, mass: number) {
    if (k === limit || (upper && value >= goal) || (lower && value <= 0)) {
      rounds[k - 1][value >= goal ? 0 : 1]++;
      leaves++;
      lengths.add(k);
      if (value >= goal) {
        probability += mass;
        wins++;
        winTurns.add(k);
      }
      return;
    }
    if (k > 0) rounds[k - 1][2]++;
    visit(value + gain, k + 1, mass * heads);
    visit(value - loss, k + 1, mass * (1 - heads));
  }
  visit(score, 0, 1);
  return { leaves, wins, probability, lengths, winTurns, rounds };
}

function evaluateGame(data: number[], record: boolean) {
  const game = tree(data),
    all = 2 ** data[1];
  const last = tree(data, false, false);
  const student = record
    ? frac(game.wins, game.leaves)
    : frac(last.wins, last.leaves);
  return {
    game,
    estimate: record ? game.wins / game.leaves : last.probability,
    answer: `수아의 값 $${student}$, 실제 확률 $${frac(game.probability * all, all)}$`,
  };
}

describe("동전 게임에서 친구 풀이 검토", () => {
  it("나뭇가지별 확률을 더해 검산하고 두 종료 규칙을 따로 제거해 반례를 확인한다", () => {
    const directions: number[] = [],
      turns: number[] = [],
      limits: number[] = [],
      lengths: number[] = [],
      probabilities: number[] = [];
    const quotes = games.cases.map(
      (c) => c.content.split("“")[1].split("”")[0],
    );
    for (const { content, answer, parameters, steps } of games.cases) {
      const data = values(content);
      const [start, limit, gain, loss, goal, zero] = data;
      const rule = content.split("“")[1].split("”")[0];
      const records = rule.includes("기록");
      expect(parameters).toEqual({ start, limit, gain, loss, goal, rule });
      expect(zero).toBe(0);
      const result = evaluateGame(data, records);
      const { game, estimate } = result;
      expect(answer).toBe(result.answer);
      expect(estimate).not.toBe(game.probability);
      expect(steps.at(-1)).toContain(
        estimate > game.probability ? "크다" : "작다",
      );
      expect(tree(data, false, true).probability).toBeLessThan(
        game.probability,
      );
      expect(tree(data, true, false).probability).toBeGreaterThan(
        game.probability,
      );
      expect(tree(data, true, true, 1 / 3).probability).toBeLessThan(
        game.probability,
      );
      const reported = steps
        .filter((line) => line.includes("이 차례에 통과한 기록"))
        .map((line) => values(line).slice(-3));
      expect(reported).toEqual(game.rounds);
      if (!records) {
        // The solution gives two actual paths where ignoring the first stop
        // reverses the decision: all heads then tails, and the opposite.
        const highTurn = Math.ceil((goal - start) / gain);
        const lowTurn = Math.ceil(start / loss);
        const high = start + gain * highTurn,
          low = start - loss * lowTurn;
        const endHigh = high - loss * (limit - highTurn),
          endLow = low + gain * (limit - lowTurn);
        expect(endHigh).toBeLessThan(goal);
        expect(endLow).toBeGreaterThanOrEqual(goal);
        expect(steps.at(-2)).toContain(
          `${high}-${loss}\\times ${limit - highTurn}=${endHigh}`,
        );
        expect(steps.at(-2)).toContain(
          `${low}+${gain}\\times ${limit - lowTurn}=${endLow}`,
        );
      }
      expect(game.lengths.size).toBeGreaterThan(1);
      directions.push(Math.sign(estimate - game.probability));
      probabilities.push(game.probability);
      limits.push(limit);
      turns.push(game.winTurns.size);
      lengths.push(game.lengths.size);
      const otherClaim = quotes.find((q) => q !== rule)!;
      const changedRule = content.replace(rule, otherClaim);
      expect(games.solve(changedRule)).toBe(
        evaluateGame(data, !records).answer,
      );
      expect(games.solve(changedRule)).not.toBe(answer);
      for (const i of [0, 1, 2, 3, 4]) {
        const alt = variants(data, i).find(
          (nums) =>
            nums[0] < nums[4] && tree(nums).probability !== game.probability,
        );
        if (!alt)
          throw new Error(`점수·횟수 조건 ${i}의 반례 누락. ${content}`);
        witness(games, content, alt, evaluateGame(alt, records).answer);
      }
    }
    expect(new Set(probabilities).size).toBe(games.cases.length);
    for (const metric of [directions, limits, turns, lengths]) balanced(metric);
  });

  it("기준에 정확히 닿는 경우와 마지막 한 번의 기회를 구별한다", () => {
    const text = games.cases[0].content;
    expect(games.solve(replaceNumbers(text, [1, 1, 2, 1, 3, 0]))).toBe(
      "수아의 값 $\\frac{1}{2}$, 실제 확률 $\\frac{1}{2}$",
    );
    expect(games.solve(replaceNumbers(text, [1, 1, 2, 1, 4, 0]))).toBe(
      "수아의 값 $0$, 실제 확률 $0$",
    );
    expect(() =>
      games.solve(replaceNumbers(text, [3, 1, 2, 1, 3, 0])),
    ).toThrow();
    expect(() =>
      games.solve(replaceNumbers(text, [1, 0, 2, 1, 3, 0])),
    ).toThrow();
  });
});

// Assign a capacity to every individual booth. Switching improves the smallest
// capacities first, while the worst draw removes the largest ones first.
function festival([n, p, q, r, s, h]: number[], change: boolean) {
  const sites = [
    [p, q],
    [r, s],
  ].map(([a, b]) =>
    Array.from({ length: n + 1 }, (_, craft) => {
      const seats = Array.from({ length: n }, (_, i) =>
        i < craft ? a : b,
      ).sort((x, y) => x - y);
      if (change) seats.fill(Math.max(a, b), 0, h);
      else seats.splice(n - h, h);
      return seats.reduce((total, x) => total + x, 0);
    }),
  );
  const guaranteed = sites[0].map((count, x) => Math.min(count, sites[1][x]));
  const largest = Math.max(...guaranteed);
  const choices = guaranteed.flatMap((v, x) => (v === largest ? [x] : []));
  const answer = `최대 $${largest}$명, 처음 공예 부스 ${choices.map((x) => `$${x}$개`).join(" 또는 ")}`;
  return { answer, sites, largest, choices, guaranteed };
}

describe("장소를 모를 때 보장하는 축제 인원", () => {
  it("모든 배정을 실제 자리 수로 검산하고 각 수치·장소·변경 규칙이 필수인지 확인한다", () => {
    const counts: number[] = [],
      candidates: number[] = [],
      maxima: number[] = [];
    for (const { content, parameters, answer, steps } of booths.cases) {
      const change = content.includes("바꿀 수 있어.");
      const data = values(content);
      const [n, p, q, r, s, h] = data;
      expect(parameters).toEqual({
        n,
        p,
        q,
        r,
        s,
        h,
        rule: change ? "변경" : "제외",
      });
      const result = festival(data, change);
      expect(answer).toBe(result.answer);
      const checked = steps.filter((line) => line.startsWith("처음 공예 $"));
      expect(checked.map((line) => values(line)[0])).toEqual(
        expect.arrayContaining(result.choices),
      );
      for (const line of checked) {
        const [x] = values(line);
        const capacities = Array.from(
          line.matchAll(/=(\d+)\$명을 받는다/g),
          (m) => Number(m[1]),
        );
        expect(capacities).toEqual(result.sites.map((site) => site[x]));
      }
      counts.push(result.choices.length);
      candidates.push(checked.length);
      maxima.push(result.largest);
      for (const site of result.sites)
        expect(Math.max(...site)).toBeGreaterThan(result.largest);
      const bounds = result.guaranteed.filter((_, i) => i < h || i > n - h);
      expect(Math.max(...bounds)).toBeLessThan(result.largest);
      expect(festival([n, p, q, r, s, 0], change).largest).not.toBe(
        result.largest,
      );
      const other = booths.cases.find(
        (row) =>
          row.branch !==
          (change ? "venue-first-change" : "uncontrolled-removal"),
      )!;
      const otherRule = replaceNumbers(other.content, data);
      expect(booths.solve(otherRule)).toBe(festival(data, !change).answer);
      expect(booths.solve(otherRule)).not.toBe(answer);
      for (const i of data.keys()) {
        const alt = variants(data, i, 1).find(
          (nums) => festival(nums, change).answer !== answer,
        );
        if (!alt) throw new Error(`부스 조건 ${i}의 반례 누락. ${content}`);
        witness(booths, content, alt, festival(alt, change).answer);
      }
    }
    balanced(counts);
    balanced(candidates);
    expect(new Set(maxima).size).toBe(booths.cases.length);
  });

  it("이웃한 두 후보의 인원이 다르거나 한 종류를 모두 바꾸는 경계도 독립적으로 푼다", () => {
    for (const data of [
      [37, 10, 4, 5, 15, 4],
      [29, 14, 8, 4, 11, 2],
      [5, 3, 2, 1, 8, 4],
      [5, 6, 3, 6, 3, 1],
    ]) {
      for (const change of [true, false]) {
        const row = booths.cases.find(
          (row) => row.content.includes("바꿀 수 있어.") === change,
        )!;
        const text = replaceNumbers(row.content, data);
        expect(booths.solve(text)).toBe(festival(data, change).answer);
      }
    }
    expect(() =>
      booths.solve(replaceNumbers(booths.cases[0].content, [5, 3, 2, 1, 8, 6])),
    ).toThrow();
  });
});
