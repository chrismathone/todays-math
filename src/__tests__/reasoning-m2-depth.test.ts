import { readFileSync } from "node:fs";
import katex from "katex";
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

const terms: Record<string, string> = {
  "m2-04-06-c2": "일정하게 변하는 양",
  "m2-04-06-c6": "두 쌍의 값에서 식 구하기",
  "m2-01-03-c2": "순환소수를 분수로 나타내기 — 식 이용",
  "m2-01-03-c3": "순환소수를 분수로 나타내기 — 분모",
  "m2-03-04-c5": "계수를 잘못 보고 푼 경우",
  "m2-03-04-c1": "해가 주어진 연립방정식",
};

function values(text: string) {
  return [...text.matchAll(/-?\d+/g)].map((m) => Number(m[0]));
}

function slots(f: ReasoningFamily) {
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
    expect(m2DepthFamilies.length).toBeGreaterThanOrEqual(4);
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

  for (const f of m2DepthFamilies) {
    it(`${f.title}의 전 문항에서 수학적 조건·답·채점 근거를 대조한다`, () => {
      const cases = f.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of ["content", "parameters", "answer", "methods"] as const)
        expect(new Set(cases.map((row) => JSON.stringify(row[key]))).size).toBe(
          cases.length,
        );
      const shapes = new Set<string>();
      for (const row of cases) {
        const given = printed(f, row.content);
        const scale = given.reduce(gcd);
        shapes.add(given.map((x) => x / scale).join(","));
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
          for (let delta = 1; delta <= 100 && !found; delta++)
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
