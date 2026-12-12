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
      "m1-01-05-c5": "최대공약수와 최소공배수의 관계",
      "m1-01-05-c6": "최대공약수 $G$로 두 수와 최소공배수 나타내기",
      "m1-02-04-c1": "두 수의 곱셈",
      "m1-02-04-c4": "세 수 이상의 곱의 부호",
    };
    expect(m1DepthFamilies.length).toBeGreaterThanOrEqual(4);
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
      for (const key of ["parameters", "content", "methods", "steps"] as const)
        expect(new Set(rows.map((row) => JSON.stringify(row[key]))).size).toBe(
          rows.length,
        );
      for (const key of ["answer", "branch"] as const)
        expect(maxFrequency(rows.map((row) => row[key]))).toBeLessThanOrEqual(
          rows.length / 2,
        );
      for (const row of rows) {
        expect(row.figureSpec).toBeUndefined();
        expect(f.solve(row.content), row.content).toBe(row.answer);
        expect(row.steps.length).toBeGreaterThanOrEqual(5);
        expect(row.steps.at(-1)).toContain(row.answer);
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
    const shapes = new Set<number>();
    for (const row of gap.cases) {
      const [g, l] = plainNumbers(row.content);
      expect(row.parameters).toEqual({ common: g, multiple: l });
      shapes.add(l / g);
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
      shapes.add([a / g, l / b, l / g].join(","));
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
      patterns.add(values.map((x) => (x < 0 ? "-" : "+")).join(""));
      const { best, minimum } = flips(values);
      expect(row.answer).toBe(`가장 큰 합 $${best}$, 최소 $${minimum}$회`);
      const negatives = values.filter((x) => x < 0).length;
      const smallest = Math.min(...values.map(Math.abs));
      const leaveNegative = values.includes(-smallest);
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
    for (const row of omitted.cases) {
      const [n, zero, count] = plainNumbers(row.content);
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
