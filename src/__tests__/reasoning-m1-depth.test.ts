import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import {
  m1DepthAnchors,
  m1DepthFamilies,
} from "@/lib/examStudy/families/reasoning/m1Depth";

function family(name: string) {
  const match = m1DepthFamilies.find((f) => f.id === `reasoning-m1-${name}`);
  if (!match) throw new Error(`유형 누락 ${name}`);
  return match;
}

function plainNumbers(text: string) {
  return Array.from(text.matchAll(/\$(\d+)\$/g), (m) => Number(m[1]));
}

function replaceNumbers(text: string, values: number[]) {
  let i = 0;
  const changed = text.replace(/\$\d+\$/g, () => `$${values[i++]}$`);
  if (i !== values.length) throw new Error("발문 숫자 불일치");
  return changed;
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

function lcm(a: number, b: number) {
  return (a * b) / gcd(a, b);
}

function range(n: number) {
  return Array.from({ length: n }, (_, i) => i + 1);
}

function maxFrequency(xs: string[]) {
  const count = new Map<string, number>();
  for (const x of xs) count.set(x, (count.get(x) ?? 0) + 1);
  return Math.max(...count.values());
}

describe("중1 심화상 학년·개념·지면 규약", () => {
  it("독립된 전략마다 교재와 은행의 같은 소단원에 속한 핵심 개념만 연결한다", () => {
    const bank = JSON.parse(readFileSync("data/concept-blank/m1.json", "utf8"))
      .concepts as { id: string; section: string; term: string }[];
    const lessons = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m1.json", "utf8"),
    ) as {
      grade: string;
      sectionKey: string;
      title: string;
      conceptIds: string[];
    }[];
    const terms: Record<string, string> = {
      "m1-01-05-c4": "나머지가 있는 나눗셈의 활용",
      "m1-01-05-c5": "최대공약수와 최소공배수의 관계",
      "m1-01-05-c6": "최대공약수 $G$로 두 수와 최소공배수 나타내기",
      "m1-02-04-c1": "두 수의 곱셈",
      "m1-02-04-c4": "세 수 이상의 곱의 부호",
      "m1-02-05-c1": "역수",
      "m1-02-05-c4": "유리수의 나눗셈",
      "m1-03-03-c2": "동류항의 계산",
      "m1-03-03-c5": "괄호 풀기",
      "m1-03-03-c6": "일차식의 덧셈과 뺄셈",
      "m1-04-05-c7": "정비례와 반비례의 구별",
      "m1-04-05-c3": "반비례의 성질",
    };
    expect(m1DepthFamilies.length).toBeGreaterThanOrEqual(10);
    expect(Object.keys(m1DepthAnchors).sort()).toEqual(
      m1DepthFamilies.map((f) => f.id).sort(),
    );
    expect(new Set(m1DepthFamilies.map((f) => f.insight)).size).toBe(
      m1DepthFamilies.length,
    );
    for (const f of m1DepthFamilies) {
      expect(f.id).toMatch(/^reasoning-m1-[a-z0-9-]+$/);
      expect(f).toMatchObject({ grade: "중1", difficulty: "심화상" });
      const ids = m1DepthAnchors[f.id];
      expect([1, 2]).toContain(ids.length);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        const entry = bank.find((c) => c.id === id)!;
        expect(entry.term).toBe(terms[id]);
        expect(entry.section.split("::")[2]).toBe(f.section);
        const lesson = lessons.find((l) => l.sectionKey === entry.section)!;
        expect(lesson).toMatchObject({ grade: "중1", title: f.section });
        expect(lesson.conceptIds).toContain(id);
      }
    }
  });

  for (const f of m1DepthFamilies) {
    it(`${f.title}의 모든 사례를 지면만으로 풀고 갈래·채점 기준·답 분포를 대조한다`, () => {
      const rows = f.cases;
      expect(rows.length).toBeGreaterThanOrEqual(12);
      for (const key of [
        "parameters",
        "content",
        "answer",
        "methods",
        "steps",
      ] as const)
        expect(new Set(rows.map((row) => JSON.stringify(row[key]))).size).toBe(
          rows.length,
        );
      expect(maxFrequency(rows.map((row) => row.branch))).toBeLessThanOrEqual(
        rows.length / 2,
      );
      for (const row of rows) {
        expect(row.figureSpec).toBeUndefined();
        expect(f.solve(row.content), row.content).toBe(row.answer);
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
        expect(row.steps.every((step) => step.endsWith("."))).toBe(true);
        expect(row.steps.join("\n")).not.toMatch(
          /[?？]|단계|(?:^|\n)(?:\(?\d+[.)]|[①-⑳]|질문|답변|풀이|교사|학생)/,
        );
        expect(row.methods.length).toBeGreaterThanOrEqual(2);
        for (const m of row.methods) {
          expect(new Set(Object.values(m)).size).toBe(4);
          for (const value of Object.values(m))
            expect(value.trim().length).toBeGreaterThan(10);
        }
      }
    });

    it(`${f.title}의 모든 글자·구두점 훼손, 엉뚱한 그림과 덧붙인 조건을 거부한다`, () => {
      for (const row of f.cases) {
        const content = row.content;
        for (let i = 0; i < content.length; i++) {
          const damaged = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            f.solve(damaged);
          } catch {
            continue;
          }
          throw new Error(`훼손된 발문을 받아들임 ${damaged}`);
        }
        for (const damaged of [
          content.slice(1),
          content.slice(0, -1),
          content + "\n",
          content + " 단, 해는 하나이다.",
          content.replace(/\d+/, "0001"),
          content.replace(/\d+/, "9999999999"),
        ])
          expect(() => f.solve(damaged)).toThrow();
        expect(() => f.solve(content, { kind: "line" })).toThrow();
      }
    });
  }
  it("풀이와 채점 문구까지 모든 수식에 KaTeX strict와 조사 검사를 적용한다", () => {
    const formulas = new Set<string>();
    for (const f of m1DepthFamilies)
      for (const row of f.cases) {
        const all = [
          f.title,
          f.insight,
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(all).not.toMatch(
          /undefined|NaN|Infinity|좌표평면|루트|제곱근|경우의 수 공식|이차방정식|모듈러|연립방정식|순열|조합 공식|구슬|깜박|외각/,
        );
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all), all).toEqual([]);
        const rest = all.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
          formulas.add(tex);
          return "";
        });
        expect(rest).not.toMatch(/[$\\=]|[a-zA-Z]/);
      }
    for (const tex of formulas)
      katex.renderToString(tex, { throwOnError: true, strict: "error" });
  });
});

const gap = family("coprime-gap");
const crossed = family("crossed-divisors");
const neighbours = family("neighbour-signs");
const omitted = family("omitted-products");

describe("곱이 맞아도 충분하지 않은 이유", () => {
  it("두 무리의 최솟값을 따로 확인한다. 배수 조건, 곱 조건, 최소 조건을 각각 빼면 답이 바뀐다", () => {
    const shapes = new Set<string>();
    for (const row of gap.cases) {
      const [g, l] = plainNumbers(row.content);
      expect(row.parameters).toEqual({ common: g, multiple: l });
      const matches: number[][] = [],
        rejects: number[][] = [],
        outside: number[][] = [];
      for (let a = 1; a * a <= g * l; a++) {
        const b = (g * l) / a;
        if (!Number.isInteger(b)) continue;
        if (gcd(a, b) === g && lcm(a, b) === l) matches.push([a, b]);
        else if (a % g || b % g) outside.push([a, b]);
        else rejects.push([a, b]);
      }
      // Classify every candidate in increasing order of the smaller factor.
      // The entire sequence of genuine pairs and counterexamples must differ.
      shapes.add(
        [...matches, ...rejects]
          .sort(([a], [b]) => a - b)
          .map(([a, b]) => (gcd(a, b) === g ? "Y" : "N"))
          .join(""),
      );
      const difference = ([a, b]: number[]) => b - a;
      const closest = (pairs: number[][]) =>
        pairs.sort((a, b) => difference(a) - difference(b))[0];
      const [x, y] = closest(matches),
        [u, v] = closest(rejects);
      expect(row.answer).toBe(
        `조건에 맞는 쌍 $(${x},${y})$, 반례 $(${u},${v})$`,
      );
      expect(row.branch).toBe(
        y - x < v - u ? "closest-coprime" : "closest-shares-factor",
      );
      expect(matches.length).toBeGreaterThan(1);
      expect(rejects.length).toBeGreaterThan(1);
      expect(difference(closest(outside))).toBeLessThan(v - u);
      // Without the product requirement, (g,g) is a closer counterexample.
      expect(v - u).toBeGreaterThan(0);
      expect(l).not.toBe(g);
      for (const changed of [
        [1, l],
        [g, 4 * g],
      ]) {
        // A common divisor of 1 permits any original factor pair,
        // while the second change produces a new admissible and a new false pair.
        expect(gap.solve(replaceNumbers(row.content, changed))).not.toBe(
          row.answer,
        );
      }
    }
    expect(shapes.size).toBe(gap.cases.length);
  });

  it("생성 목록 밖의 제곱인 곱과 반례가 없는 조건을 구별한다", () => {
    const prompt = gap.cases[0].content;
    expect(gap.solve(replaceNumbers(prompt, [2, 72]))).toBe(
      "조건에 맞는 쌍 $(8,18)$, 반례 $(12,12)$",
    );
    expect(() => gap.solve(replaceNumbers(prompt, [3, 30]))).toThrow();
    expect(() => gap.solve(replaceNumbers(prompt, [4, 15]))).toThrow();
  });
});

describe("두 짝에서 얻은 서로 다른 제약", () => {
  it("최소공배수 이하를 전수 검사하고 공약수·공배수의 크기 조건을 따로 풀어 본다", () => {
    const shapes = new Set<string>();
    for (const row of crossed.cases) {
      const [a, g, b, l] = plainNumbers(row.content);
      expect(row.parameters).toEqual({ a, g, b, l });
      // Even renaming the primes must not repeat the same restrictions:
      // forbidden copies, required copies, and all independent choices.
      let remaining = l / g;
      const take = (p: number) => {
        let count = 0;
        while (remaining % p === 0) {
          remaining /= p;
          count++;
        }
        return count;
      };
      expect(a / g).toBeGreaterThan(1);
      expect(l / b).toBeGreaterThan(1);
      const forbidden = take(a / g),
        required = take(l / b);
      const free: number[] = [];
      for (let d = 2; d <= remaining; d++)
        if (remaining % d === 0) free.push(take(d));
      shapes.add([forbidden, required, ...free.sort()].join(","));
      const possible = range(l).filter(
        (n) => gcd(a, n) === g && lcm(b, n) === l,
      );
      expect(row.answer).toBe(`$${possible.join(",")}$`);
      expect(possible.length).toBeGreaterThan(1);
      expect(
        range(l).some((n) => n % g === 0 && gcd(a, n) > g && lcm(b, n) === l),
      ).toBe(true);
      expect(
        range(l).some((n) => l % n === 0 && gcd(a, n) === g && lcm(b, n) < l),
      ).toBe(true);
      // Vary each printed number alone, with a genuinely solvable alternative.
      for (const changed of [
        [g, g, b, l],
        [a, a, b, l],
        [a, g, l, l],
        [a, g, b, b],
      ])
        expect(crossed.solve(replaceNumbers(row.content, changed))).not.toBe(
          row.answer,
        );
    }
    expect(shapes.size).toBe(crossed.cases.length);
  });

  it("소수인 몫을 전제하지 않고 새 조건을 해결하며 불가능한 지면은 거부한다", () => {
    const prompt = crossed.cases[0].content;
    expect(crossed.solve(replaceNumbers(prompt, [24, 6, 9, 90]))).toBe(
      "$30,90$",
    );
    expect(() =>
      crossed.solve(replaceNumbers(prompt, [6, 3, 9, 18])),
    ).toThrow();
    expect(() =>
      crossed.solve(replaceNumbers(prompt, [8, 3, 5, 30])),
    ).toThrow();
  });
});

// Each move is its own inverse and the moves commute. Choosing every gap
// zero or one times therefore covers all possibilities, at minimum cost.
function flips(start: number[]) {
  let best = -Infinity,
    minimum = Infinity;
  for (let mask = 0; mask < 2 ** (start.length - 1); mask++) {
    let moves = 0;
    const state = start.slice();
    for (let i = 0; i + 1 < start.length; i++) {
      if (!(mask & (1 << i))) continue;
      state[i] *= -1;
      state[i + 1] *= -1;
      moves++;
    }
    const total = state.reduce((a, b) => a + b, 0);
    if (total > best || (total === best && moves < minimum)) {
      best = total;
      minimum = moves;
    }
  }
  return { best, minimum };
}

describe("이웃한 두 수의 부호 변화", () => {
  it("모든 틈의 사용 여부를 대조하고 어느 수를 빼거나 이웃 조건을 풀어도 답이 달라짐을 확인한다", () => {
    const patterns = new Set<string>();
    for (const row of neighbours.cases) {
      const list = row.content.split("$")[1];
      const values = list.split(",").map(Number);
      expect(row.parameters).toEqual({ values });
      const signs = values.map((x) => (x < 0 ? "-" : "+"));
      const { best, minimum } = flips(values);
      expect(row.answer).toBe(`가장 큰 합 $${best}$, 최소 $${minimum}$회`);
      const negatives = values.filter((x) => x < 0).length;
      const smallest = Math.min(...values.map(Math.abs));
      const leaveNegative = values.includes(-smallest);
      // Reversing the row is immaterial. For an odd number of negatives
      // the position which must stay negative is part of the task.
      const target = values.map(
        (v, i) =>
          signs[i] + (negatives % 2 && Math.abs(v) === smallest ? "-" : "+"),
      );
      patterns.add([target.join(","), target.reverse().join(",")].sort()[0]);
      const unbound =
        negatives % 2 === 0
          ? negatives / 2
          : (negatives + (leaveNegative ? -1 : 1)) / 2;
      expect(minimum).toBeGreaterThan(unbound);
      expect(row.branch).toBe(
        negatives % 2 === 0
          ? "all-positive"
          : leaveNegative
            ? "keep-smallest-negative"
            : "move-negative",
      );
      for (const i of values.keys()) {
        expect(flips(values.filter((_, j) => i !== j)).best).not.toBe(best);
        const changed = values.slice();
        changed[i] += 20 * Math.sign(changed[i]);
        expect(
          neighbours.solve(row.content.replace(list, changed.join(","))),
        ).not.toBe(row.answer);
      }
    }
    expect(patterns.size).toBe(neighbours.cases.length);
  });

  it("최댓값을 만드는 배열이 여러 개면 가장 빨리 도달한 것을 택하고 처음 배열도 허용한다", () => {
    const page = neighbours.cases[0].content;
    const replace = (s: string) => page.replace(page.split("$")[1], s);
    expect(neighbours.solve(replace("-1,2,3,1"))).toBe(
      "가장 큰 합 $5$, 최소 $0$회",
    );
    expect(neighbours.solve(replace("-3,2,-2,-1"))).toBe(
      "가장 큰 합 $6$, 최소 $2$회",
    );
    expect(() => neighbours.solve(replace("1,0,-2,-3"))).toThrow();
    expect(() => neighbours.solve(replace("1,2,,3,-4"))).toThrow();
  });
});

// Count same-sign pairs independently. An odd initial number of negatives
// leaves a negative result exactly when the two covered cards match.
function hiddenCounts(n: number, positive: boolean, recorded: number) {
  const pairs = (m: number) => (m * (m - 1)) / 2;
  return range(n + 1)
    .map((i) => i - 1)
    .filter((k) => {
      const equal = pairs(k) + pairs(n - k);
      const positiveCount = k % 2 === 0 ? equal : pairs(n) - equal;
      return (positive ? positiveCount : pairs(n) - positiveCount) === recorded;
    });
}

describe("가린 카드 두 장과 남은 수의 곱", () => {
  it("같은 부호 두 장씩 고르는 방법을 세고, 카드 수·관찰한 부호·기록 수를 각각 바꾼 대안도 푼다", () => {
    const shapes = new Set<string>();
    for (const row of omitted.cases) {
      const [n, zero, count] = plainNumbers(row.content);
      // Swapping both signs or stating the complementary count cannot
      // turn an existing observation into a new problem.
      const otherCount = (n * (n - 1)) / 2 - count;
      shapes.add(`${n}/${Math.min(count, otherCount)}`);
      const positive = row.content.includes("기록 중 양수");
      expect(zero).toBe(0);
      expect(row.parameters).toEqual({
        cards: n,
        sign: positive ? "양수" : "음수",
        count,
      });
      const result = hiddenCounts(n, positive, count);
      const format = (ks: number[]) => ks.map((k) => `$${k}$장`).join(", ");
      expect(row.answer).toBe(format(result));
      const other = hiddenCounts(n, !positive, count);
      expect(other.length).toBeGreaterThan(0);
      expect(other).not.toEqual(result);
      expect(
        omitted.solve(
          row.content.replace(
            positive ? "기록 중 양수" : "기록 중 음수",
            positive ? "기록 중 음수" : "기록 중 양수",
          ),
        ),
      ).toBe(format(other));
      for (const pairs of [
        range(16)
          .filter((m) => m >= 5 && m !== n)
          .map((m) => [m, count]),
        range((n * (n - 1)) / 2)
          .filter((c) => c !== count)
          .map((c) => [n, c]),
      ]) {
        const witness = pairs.find(([m, c]) => {
          const values = hiddenCounts(m, positive, c);
          return values.length && format(values) !== row.answer;
        });
        expect(witness, row.content).toBeDefined();
        const [m, c] = witness!;
        expect(omitted.solve(replaceNumbers(row.content, [m, 0, c]))).toBe(
          format(hiddenCounts(m, positive, c)),
        );
      }
    }
    expect(shapes.size).toBe(omitted.cases.length);
  });
  it("원래 음수 개수가 네 가지인 지면과 불가능한 기록을 새로 판별한다", () => {
    const page = omitted.cases.find(
      (c) => c.parameters.sign === "양수",
    )!.content;
    expect(omitted.solve(replaceNumbers(page, [10, 0, 21]))).toBe(
      "$3$장, $4$장, $6$장, $7$장",
    );
    expect(() => omitted.solve(replaceNumbers(page, [10, 0, 22]))).toThrow();
    expect(() =>
      omitted.solve(page.replace("모든 방법", "한 가지 방법")),
    ).toThrow();
  });
});

const blocks = family("constant-blocks");
const chain = family("sum-chain");

type Term = [number, number];
function terms(page: string) {
  return Array.from(
    page.matchAll(/\$(-?\d*)x([+-]\d+)\$/g),
    ([, a, b]): Term => [a === "" ? 1 : a === "-" ? -1 : Number(a), Number(b)],
  );
}
function textOf([a, b]: Term) {
  return (
    (a === 1 ? "" : a === -1 ? "-" : a) + "x" + (b > 0 ? "+" : "") + (b || "")
  );
}
function changeTerm(page: string, index: number, term: Term) {
  let current = 0;
  return page.replace(/\$-?\d*x[+-]\d+\$/g, (match) =>
    current++ === index ? `$${textOf(term)}$` : match,
  );
}

describe("연속한 카드와 상수로 남는 식", () => {
  it("고르는 모든 부분을 열거한다. 연속 조건을 풀면 늘 추가 해가 생기고, 각 카드의 두 수치가 모두 필요하다", () => {
    const spans = new Set<string>();
    for (const row of blocks.cases) {
      const cards = terms(row.content);
      expect(row.parameters).toEqual({ cards });
      const actual = Array.from(
        row.answer.matchAll(
          /\$(\d+)\$번(?:부터 \$(\d+)\$번까지)? 선택 시 \$(-?\d+)\$/g,
        ),
        ([, a, b, v]) => [Number(a), Number(b ?? a), Number(v)],
      );
      const valid: number[][] = [];
      let extra = 0;
      for (let mask = 1; mask < 2 ** cards.length; mask++) {
        const selected = range(cards.length).filter(
          (i) => mask & (1 << (i - 1)),
        );
        const sign = (i: number) => (selected.includes(i + 1) ? -1 : 1);
        const x = cards.reduce((v, [a], i) => v + a * sign(i), 0);
        if (x) continue;
        const from = selected[0],
          to = selected[selected.length - 1];
        const value = cards.reduce((v, [, b], i) => v + b * sign(i), 0);
        if (to - from + 1 === selected.length) valid.push([from, to, value]);
        else extra++;
      }
      expect(extra).toBeGreaterThan(0);
      expect(actual).toEqual(valid.sort(([a, b], [c, d]) => a - c || b - d));
      expect(actual.length).toBeGreaterThan(1);
      const backwards = (p: number) => cards.length + 1 - p;
      const forward = actual.map(([a, b]) => `${a}-${b}`);
      const reverse = actual.map(([a, b]) => `${backwards(b)}-${backwards(a)}`);
      spans.add([forward.sort().join(","), reverse.sort().join(",")].sort()[0]);
      for (const [i, [a, b]] of cards.entries()) {
        expect(blocks.solve(changeTerm(row.content, i, [a, b + 11]))).not.toBe(
          row.answer,
        );
        // Replacing one coefficient by another changes the total balance.
        // Require a solvable replacement, not merely a parser failure.
        const changed = range(30)
          .map((x) => x - 15)
          .some((coefficient) => {
            if (!coefficient || coefficient === a) return false;
            try {
              return (
                blocks.solve(changeTerm(row.content, i, [coefficient, b])) !==
                row.answer
              );
            } catch {
              return false;
            }
          });
        expect(changed, `${row.content} / ${i}`).toBe(true);
      }
    }
    expect(spans.size).toBe(blocks.cases.length);
  });
  it("같은 상수라도 다른 선택은 모두 세고, 문자가 남는 경우와 잘못 쓴 식은 거부한다", () => {
    const page = blocks.cases[0].content;
    const replace = (list: string) =>
      page.replace(/\$.*?순서로/, () => list + " 순서로");
    expect(blocks.solve(replace("$2x+1$, $2x+1$"))).toBe(
      "$1$번 선택 시 $0$, $2$번 선택 시 $0$",
    );
    expect(() => blocks.solve(replace("$x+1$, $2x-2$"))).toThrow();
    expect(() => blocks.solve(replace("$1x+1$, $x+2$"))).toThrow();
    expect(() => blocks.solve(replace("$x+1$, $x+-2$"))).toThrow();
  });
});

function permutations(xs: number[]): number[][] {
  return xs.length === 0
    ? [[]]
    : xs.flatMap((x) =>
        permutations(xs.filter((y) => y !== x)).map((p) => [x, ...p]),
      );
}
const orders = permutations([2, 3, 4, 5]);
const minus = ([a, b]: Term, [c, d]: Term): Term => [a - c, b - d];

// Approach the middle from both ends independently. A match must be
// exact in both the x term and the constant, even at an excluded order.
function fitChains(known: Term[]) {
  const centers: Term[] = [];
  let cancelled = 0;
  for (const [p, q, r, s] of orders) {
    const left = minus(known[p], known[0]),
      right = minus(known[s], known[1]);
    const x = minus(known[q], left),
      y = minus(known[r], right);
    if (x[0] !== y[0] || x[1] !== y[1]) continue;
    if (!left[0] || !x[0] || !right[0]) cancelled++;
    else centers.push(x);
  }
  const result = new Map<string, number>();
  for (const center of centers.sort(([a, b], [c, d]) => a - c || b - d)) {
    const key = textOf(center);
    result.set(key, (result.get(key) ?? 0) + 1);
  }
  return {
    centers,
    cancelled,
    answer: [...result]
      .map(([term, n]) => `$${term}$일 때 $${n}$가지`)
      .join(", "),
  };
}

describe("이웃한 합 네 장의 순서", () => {
  it("모든 순서를 양 끝에서 검산한다. 일차식이어야 하는 칸과 지면에 남은 여섯 식이 모두 필요하다", () => {
    const shapes = new Set<string>();
    for (const row of chain.cases) {
      const known = terms(row.content);
      const [first, last, ...sums] = known;
      // Erase the order of the slips, reversal of the row and common
      // nonzero factors of all six expressions, including sign changes.
      const common = known.flat().map(Math.abs).reduce(gcd);
      const signatures = [common, -common].map((scale) => {
        const key = ([a, b]: Term) => `${a / scale},${b / scale}`;
        return JSON.stringify([
          [first, last].map(key).sort(),
          sums.map(key).sort(),
        ]);
      });
      shapes.add(signatures.sort()[0]);
      expect(row.parameters).toEqual({ first, last, sums });
      const { centers, cancelled, answer } = fitChains(known);
      expect(answer).toBe(row.answer);
      expect(cancelled).toBeGreaterThan(0);
      expect(centers.length + cancelled).toBe(4);
      expect(new Set(centers.map(textOf)).size < centers.length).toBe(
        row.branch === "repeated-center",
      );
      // Omit each of the six expressions in turn. For each order, the
      // alternating sum of the five remaining expressions fixes the missing
      // one. Require an actual different, solvable page as witness.
      for (const i of known.keys()) {
        const changed = orders.some(([p, , r]) => {
          const weights = known.map((_, j) => ([p, r, 1].includes(j) ? 1 : -1));
          const alternative = known.reduce<Term>(
            (sum, [a, b], j) => {
              const factor = i === j ? 0 : -weights[i] * weights[j];
              return [sum[0] + factor * a, sum[1] + factor * b];
            },
            [0, 0],
          );
          if (!alternative[0] || textOf(alternative) === textOf(known[i]))
            return false;
          const next = known.slice();
          next[i] = alternative;
          if (new Set(next.slice(2).map(textOf)).size !== 4) return false;
          const result = fitChains(next);
          if (!result.centers.length || result.answer === answer) return false;
          expect(chain.solve(changeTerm(row.content, i, alternative))).toBe(
            result.answer,
          );
          return true;
        });
        expect(changed, `${row.content} / ${i}`).toBe(true);
      }
    }
    expect(shapes.size).toBe(chain.cases.length);
  });
  it("같은 쪽지가 섞이면 배열을 중복해서 세지 않고, 한 칸이 반드시 상수면 거부한다", () => {
    const page = chain.cases[0].content;
    const withKnown = (values: Term[]) =>
      values.reduceRight((s, value, i) => changeTerm(s, i, value), page);
    const equal: Term[] = [
      [1, 2],
      [1, 2],
      ...[0, 1, 2, 3].map((): Term => [3, 4]),
    ];
    expect(chain.solve(withKnown(equal))).toBe("$x+2$일 때 $1$가지");
    // Alternating an expression and its negative leaves all four sums zero.
    const constantSlips = withKnown(equal).replaceAll("$3x+4$", "$0$");
    expect(chain.solve(constantSlips)).toBe("$x+2$일 때 $1$가지");
    expect(() => chain.solve(constantSlips.replace("$x+2$", "$0$"))).toThrow();
    expect(() => chain.solve(constantSlips.replace("$0$", "$+0$"))).toThrow();
    expect(() =>
      chain.solve(withKnown([[3, 2], [3, 2], ...equal.slice(2)])),
    ).toThrow();
    expect(() =>
      chain.solve(withKnown([[1, 2], [1, 3], ...equal.slice(2)])),
    ).toThrow();
  });
});

const missing = family("missing-columns");
const machines = family("machine-order");

function lostValues(text: string) {
  return Array.from(text.matchAll(/\$(\d+),(\d+)\$/g), ([, a, b]) => [
    Number(a),
    Number(b),
  ]).flat();
}

function replaceLists(text: string, [a, b, c, d]: number[]) {
  const lists = [`$${a},${b}$`, `$${c},${d}$`];
  return text.replace(/\$\d+,\d+\$/g, () => lists.shift()!);
}

// A positive direct proportion pairs the two sorted rows in the same
// direction. An inverse proportion pairs them in opposite directions.
// Search every integer completion up to the largest possible scale change.
function completeRows([a, b, c, d]: number[]) {
  const top = Math.max(a, b) * Math.max(c, d);
  const maxX = Math.floor(top / Math.min(c, d)),
    maxY = Math.floor(top / Math.min(a, b));
  const direct: string[] = [],
    inverse: string[] = [];
  for (let x = 1; x <= maxX; x++) {
    if (x === a || x === b) continue;
    const xs = [a, b, x].sort((p, q) => p - q);
    for (let y = 1; y <= maxY; y++) {
      if (y === c || y === d) continue;
      const ys = [c, d, y].sort((p, q) => p - q);
      const columns = xs.indexOf(x) !== ys.indexOf(y);
      if (columns && xs.every((v, i) => v * ys[0] === xs[0] * ys[i]))
        direct.push(`$(${x},${y})$`);
      ys.reverse();
      if (
        xs.indexOf(x) !== ys.indexOf(y) &&
        xs.every((v, i) => v * ys[i] === xs[0] * ys[0])
      )
        inverse.push(`$(${x},${y})$`);
    }
  }
  return `정비례 ${direct.join(", ") || "없음"}, 반비례 ${inverse.join(", ") || "없음"}`;
}

describe("비례 표에서 서로 다른 열의 두 빈칸", () => {
  it("두 줄을 크기순으로 다시 짝짓고, 자연수·서로 다른 입력·서로 다른 열의 조건을 따로 점검한다", () => {
    const shapes = new Set<string>();
    for (const row of missing.cases) {
      const values = lostValues(row.content);
      const [a, b, c, d] = values;
      expect(row.parameters).toEqual({ a, b, c, d });
      const unit = values.reduce(gcd);
      const xRow = [a / unit, b / unit].join(",");
      const yRow = [c / unit, d / unit].join(",");
      shapes.add([xRow, yRow].sort().join("/"));
      expect(row.answer).toBe(completeRows(values));
      // Removing the distinct-input rule permits (a,c), (a,c), (b,d),
      // losing x from the first and y from the second copy. Losing both
      // from one column instead admits (a,c), (b,d), (2b,2d).
      expect(a * d).toBe(b * c);
      expect(row.answer).not.toContain(`$(${a},${c})$`);
      // The same two numbers may still work as an inverse proportion.
      expect(row.answer.split("반비례")[0]).not.toContain(
        `$(${2 * b},${2 * d})$`,
      );
      // Positive rational completions beyond the integer answers.
      expect(
        [(a * a) / b, (b * b) / a, (c * c) / d, (d * d) / c].some(
          (v) => !Number.isInteger(v),
        ),
      ).toBe(true);
      for (const i of values.keys()) {
        const next = values.slice();
        next[i] = 1;
        const answer = missing.solve(replaceLists(row.content, next));
        expect(answer).not.toBe(row.answer);
      }
    }
    expect(shapes.size).toBe(missing.cases.length);
  });
  it("눈에 보이는 두 줄의 배수가 달라도 해결하고 입력 중복·해가 없는 기록을 거절한다", () => {
    const page = missing.cases[0].content;
    expect(missing.solve(replaceLists(page, [1, 3, 2, 4]))).toBe(
      "정비례 $(2,6)$, 반비례 $(6,12)$",
    );
    expect(missing.solve(replaceLists(page, [2, 3, 3, 7]))).toBe(
      "정비례 $(7,2)$, 반비례 없음",
    );
    expect(() => missing.solve(replaceLists(page, [1, 2, 3, 4]))).toThrow();
    expect(() => missing.solve(replaceLists(page, [2, 2, 3, 4]))).toThrow();
  });
});

function rational(n: number, d: number) {
  const g = gcd(n, d);
  return g === d ? String(n / d) : `\\frac{${n / g}}{${d / g}}`;
}

describe("두 비례 기계의 역할과 순서", () => {
  it("두 기계에 가능한 각 규칙과 통과 순서를 전수 계산한다. 같은 규칙까지 허용할 때 새 해가 있음을 확인한다", () => {
    const shapes = new Set<string>();
    for (const row of machines.cases) {
      const values = plainNumbers(row.content);
      const [test, a, b, start, observed] = values;
      expect(row.parameters).toEqual({ test, a, b, start, observed });
      const unit = values.reduce(gcd);
      shapes.add(
        [test, Math.min(a, b), Math.max(a, b), start, observed]
          .map((x) => x / unit)
          .join(","),
      );
      const valid: string[] = [];
      let sameType = 0;
      for (const da of [true, false])
        for (const db of [true, false]) {
          // Explicit combined conversion factors. Compare integer products,
          // including in the two cases where both machines use the same rule.
          const [ab, ba]: [Term, Term] = da
            ? db
              ? [
                  [a * b * start, test * test],
                  [a * b * start, test * test],
                ]
              : [
                  [test * test * b, a * start],
                  [a * b, start],
                ]
            : db
              ? [
                  [a * b, start],
                  [test * test * a, b * start],
                ]
              : [
                  [start * b, a],
                  [start * a, b],
                ];
          for (const abFirst of [da, !da]) {
            const [n, d] = abFirst ? ab : ba;
            if (n !== observed * d) continue;
            if (da === db) {
              sameType++;
              continue;
            }
            const [u, v] = abFirst ? ba : ab;
            valid.push(
              `정비례 ${da ? "가" : "나"}, ${abFirst ? "가 다음 나" : "나 다음 가"}, 반대 순서 $${rational(u, v)}$`,
            );
          }
        }
      expect(sameType).toBeGreaterThan(0);
      expect(valid.join(" / ")).toBe(row.answer);
      expect(valid.length).toBe(row.branch === "direct-first" ? 1 : 2);
      for (const i of values.keys()) {
        const effective = range(250).some((m) => {
          if (m === values[i]) return false;
          const next = values.slice();
          next[i] = m;
          try {
            return (
              machines.solve(replaceNumbers(row.content, next)) !== row.answer
            );
          } catch {
            return false;
          }
        });
        expect(effective, `${row.content} / ${i}`).toBe(true);
      }
    }
    expect(shapes.size).toBe(machines.cases.length);
  });

  it("입력을 그대로 내보내는 정비례 기계의 두 순서를 모두 인정하고 불가능한 기록은 거절한다", () => {
    const page = machines.cases[0].content;
    expect(machines.solve(replaceNumbers(page, [4, 4, 6, 3, 8]))).toBe(
      "정비례 가, 가 다음 나, 반대 순서 $8$ / 정비례 가, 나 다음 가, 반대 순서 $8$ / 정비례 나, 가 다음 나, 반대 순서 $" +
        rational(32, 9) +
        "$",
    );
    expect(() =>
      machines.solve(replaceNumbers(page, [4, 4, 6, 3, 9])),
    ).toThrow();
    expect(() => machines.solve(page.replace("한 번씩", "두 번씩"))).toThrow();
  });
});

// Check the actual printed intermediate equalities independently of both
// solution paths. This small grammar covers signed integers, halves, simple
// fractions and the worked linear expressions. It never executes page text.
function calculate(source: string, x: number): Term {
  let cursor = 0;
  function combine([a, b]: Term, op: string, [c, d]: Term): Term {
    const [p, q] =
      op === "+"
        ? [a * d + b * c, b * d]
        : op === "-"
          ? [a * d - b * c, b * d]
          : op === "*"
            ? [a * c, b * d]
            : [a * d, b * c];
    if (!q || !Number.isSafeInteger(p) || !Number.isSafeInteger(q))
      throw new Error(source);
    const unit = gcd(Math.abs(p), Math.abs(q)) * Math.sign(q);
    return [p / unit, q / unit];
  }
  function value(): Term {
    if (source[cursor] === "-") {
      cursor++;
      const [p, q] = value();
      return [-p, q];
    }
    if (source[cursor] === "(") {
      cursor++;
      const result = add();
      if (source[cursor++] !== ")") throw new Error(source);
      return result;
    }
    if (source[cursor] === "x") {
      cursor++;
      return [x, 1];
    }
    const literal = /^\d+(?:\.5)?/.exec(source.slice(cursor))?.[0];
    if (!literal) throw new Error(source);
    cursor += literal.length;
    return literal.includes(".")
      ? [Number(literal) * 2, 2]
      : [Number(literal), 1];
  }
  function multiply() {
    let result = value();
    while (source[cursor] === "*" || source[cursor] === "/")
      result = combine(result, source[cursor++], value());
    return result;
  }
  function add() {
    let result = multiply();
    while (source[cursor] === "+" || source[cursor] === "-")
      result = combine(result, source[cursor++], multiply());
    return result;
  }
  const result = add();
  if (cursor !== source.length)
    throw new Error("식의 끝에 계산하지 않은 항이 있습니다. " + source);
  return result;
}

it("해설 중간에 적힌 수의 계산과 일차식의 등식을 유리수로 다시 확인한다", () => {
  let checked = 0;
  for (const family of m1DepthFamilies)
    for (const row of family.cases)
      for (const step of row.steps)
        for (const [, tex] of step.matchAll(/\$([^$\n]*=[^$\n]*)\$/g)) {
          const parts = tex
            .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "($1/$2)")
            .replaceAll("\\times", "*")
            .replaceAll("\\div", "/")
            .replace(/([\d)])x/g, "$1*x")
            .split("=");
          if (parts[0] === "x") continue; // an assignment, not an identity
          const expressions = parts.filter((s) => /^[-x\d+*/().]+$/.test(s));
          if (expressions.length < 2) continue;
          for (const x of [-2, 3]) {
            const expected = calculate(expressions[0], x);
            for (const s of expressions.slice(1)) {
              const actual = calculate(s, x);
              expect(actual[0] * expected[1], step).toBe(
                expected[0] * actual[1],
              );
            }
          }
          checked++;
        }
  expect(checked).toBeGreaterThan(800);
});

const remainders = family("remainder-gaps");
const loop = family("quotient-loop");

function readTuples(answer: string) {
  return Array.from(answer.matchAll(/\$\((-?\d+(?:,-?\d+)+)\)\$/g), (m) =>
    m[1].split(",").map(Number),
  );
}

describe("나머지의 차가 일정한 세 수", () => {
  it("실제 나눗셈과 조정한 두 차의 공약수를 대조하고 각 조건을 하나씩 푼다", () => {
    const shapes = new Set<string>();
    let zero = false,
      last = false;
    for (const row of remainders.cases) {
      const values = plainNumbers(row.content);
      const [a, b, c, up, down] = values;
      expect(row.parameters).toEqual({ a, b, c, up, down });
      const x = Math.abs(a - b - up),
        y = Math.abs(c - b + down);
      const outcome: string[] = [];
      const both: number[][] = [];
      let onlyFirst = false,
        onlyLast = false,
        under = false,
        over = false;
      for (const n of range(Math.max(a, b, c))) {
        const [r, s, t] = [a, b, c].map((m) => m - n * Math.floor(m / n));
        if (r - s === up && s - t === down) {
          both.push([n, r, s, t]);
          if (t === 0) zero = true;
          if (r === n - 1) last = true;
        } else if (r - s === up) onlyFirst = true;
        else if (s - t === down) onlyLast = true;
        if (n <= up + down || x % n || y % n) continue;
        outcome.push(s < down ? "low" : s + up >= n ? "high" : "ok");
        if (s < down) under = true;
        if (s + up >= n) over = true;
      }
      shapes.add(outcome.join(","));
      expect(readTuples(row.answer)).toEqual(both);
      expect(both.length).toBeGreaterThan(1);
      expect(onlyFirst && onlyLast && (under || over)).toBe(true);
      expect(row.branch).toBe(
        under && over ? "both-ends" : under ? "negative" : "overflow",
      );
      for (const i of values.keys()) {
        const changed = range(100)
          .flatMap((m) => [m, -m])
          .some((delta) => {
            const next = values.slice();
            next[i] += delta;
            if (next[i] < 1) return false;
            try {
              return (
                remainders.solve(replaceNumbers(row.content, next)) !==
                row.answer
              );
            } catch {
              return false;
            }
          });
        expect(changed, `${row.content} / ${i}`).toBe(true);
      }
    }
    expect(shapes.size).toBe(remainders.cases.length);
    expect(zero && last).toBe(true);
  });
  it("한 차가 영인 경우, 해가 무한히 많은 경우와 해가 없는 경우를 구별한다", () => {
    const page = remainders.cases[0].content;
    expect(remainders.solve(replaceNumbers(page, [8, 6, 15, 2, 1]))).toBe(
      "$(5,3,1,0)$, $(10,8,6,5)$",
    );
    expect(() =>
      remainders.solve(replaceNumbers(page, [8, 6, 5, 2, 1])),
    ).toThrow(/무한/);
    expect(() =>
      remainders.solve(replaceNumbers(page, [12, 10, 19, 2, 1])),
    ).toThrow(/맞지/);
  });
});

function quotientPage(text: string, initial: number, values: string[]) {
  const printed = [String(initial), ...values];
  return text.replace(/\$[^$]+\$/g, () => `$${printed.shift()}$`);
}

describe("지워진 몫과 정수의 배열", () => {
  it("가능한 몫의 순서를 전부 곱하고 나누어 검산하고 서로 다름·정수 제한을 따로 해제한다", () => {
    const magnitudes = new Set<string>();
    const slots = new Set<number>();
    for (const row of loop.cases) {
      const printed = Array.from(
        row.content.matchAll(/\$([^$]+)\$/g),
        (m) => m[1],
      );
      const first = Number(printed.shift());
      const ratios = printed.map((tex) =>
        calculate(tex.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "($1/$2)"), 1),
      );
      expect(row.parameters).toEqual({ first, ratios });
      const [num, den] = ratios.reduce<Term>(
        ([a, b], [c, d]) => [a * c, b * d],
        [1, 1],
      );
      const complete: Term[] = [...ratios, [den, num]];
      const key = new Set(
        complete.map(([a, b]) => Math.max(Math.abs(a / b), Math.abs(b / a))),
      );
      magnitudes.add([...key].sort().join(","));
      expect(
        row.answer.startsWith(
          `지워진 몫 $${num < 0 ? "-" : ""}${rational(den, Math.abs(num))}$`,
        ),
      ).toBe(true);
      const arrays: number[][] = [];
      let repeat = false,
        fractional = false,
        badMiddle = false;
      for (const order of permutations([0, 1, 2, 3])) {
        let p = first,
          q = 1;
        const line = [first];
        for (const i of order) {
          const [n, d] = complete[i];
          p *= d;
          q *= n;
          line.push(p / q);
        }
        expect(line.pop()).toBe(first);
        const distinct = new Set(line).size === 4;
        const integer = line.every(Number.isInteger);
        if (!integer && distinct) {
          fractional = true;
          if (Number.isInteger(line[1]) && Number.isInteger(line[3]))
            badMiddle = true;
        }
        if (integer && !distinct) repeat = true;
        if (!integer || !distinct) continue;
        slots.add(order.indexOf(3));
        arrays.push(line);
      }
      expect(repeat && fractional).toBe(true);
      expect(row.branch).toBe(
        badMiddle
          ? "middle-fraction"
          : arrays.length === 2
            ? "both-neighbours-forced"
            : "two-orientations",
      );
      expect(readTuples(row.answer)).toEqual(
        arrays.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]),
      );
      expect(loop.solve(quotientPage(row.content, -first, printed))).not.toBe(
        row.answer,
      );
      // A different valid observation in any single position must actually
      // change the missing quotient, not merely the text of the question.
      for (const i of printed.keys()) {
        const witness = range(9)
          .flatMap((n) => [
            String(n),
            String(-n),
            `\\frac{1}{${n}}`,
            `-\\frac{1}{${n}}`,
          ])
          .some((value) => {
            if (value === printed[i]) return false;
            const changed = printed.slice();
            changed[i] = value;
            try {
              return (
                loop
                  .solve(quotientPage(row.content, first, changed))
                  .split(",")[0] !== row.answer.split(",")[0]
              );
            } catch {
              return false;
            }
          });
        expect(witness, `${row.content} / ${i}`).toBe(true);
      }
    }
    expect(slots.size).toBe(4);
    expect(magnitudes.size).toBe(loop.cases.length);
  });

  it("같은 몫이 반복되거나 역수 두 쌍이 아닌 지면도 풀고 훼손된 분수는 거부한다", () => {
    const page = loop.cases[0].content;
    const half = "\\frac{1}{2}";
    expect(loop.solve(quotientPage(page, 1, [half, half, half]))).toBe(
      "지워진 몫 $8$, 배열 $(1,2,4,8)$",
    );
    const signed = loop.solve(
      quotientPage(page, 6, ["2", "3", "\\frac{1}{4}"]),
    );
    expect(signed).toContain("지워진 몫 $\\frac{2}{3}$");
    expect(readTuples(signed)).toContainEqual([6, 3, 1, 4]);
    for (const bad of [
      "0",
      "1",
      "\\frac{2}{4}",
      "\\frac{1}{0}",
      "\\frac{1}{3",
      "-0",
    ]) {
      expect(() =>
        loop.solve(quotientPage(page, 3, [half, bad, half])),
      ).toThrow();
    }
  });
});
