import katex from "katex";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { middleFamilies } from "@/lib/examStudy/families/reasoning/middle";

function byId(id: string) {
  const family = middleFamilies.find((f) => f.id === id);
  if (!family) throw new Error(`유형 누락 ${id}`);
  return family;
}

const bags = byId("reasoning-g3-bag-sets");
const lights = byId("reasoning-g3-flash-intervals");
const robots = byId("reasoning-m2-robot-gaps");
const tank = byId("reasoning-m2-tank-levels");

function printed(text: string) {
  return Array.from(text.matchAll(/\$(\d+)\$/g), (m) => Number(m[1]));
}

function replaceValues(text: string, values: number[]) {
  let index = 0;
  const changed = text.replace(/\$\d+\$/g, () => `$${values[index++]}$`);
  expect(index).toBe(values.length);
  return changed;
}

function tuples(text: string) {
  return text.split(", ").map((item) => {
    expect(item).toMatch(/^\$\(\d+(,\d+)+\)\$$/);
    return item.slice(2, -2).split(",").map(Number);
  });
}

describe("중1·중2 추론형의 지면과 채점 기준", () => {
  it("요청한 소단원에서 학년별로 심화중과 심화상을 하나씩 제공한다", () => {
    expect(middleFamilies).toHaveLength(4);
    for (const [grade, section, medium, high] of [
      ["중1", "최대공약수와 최소공배수의 활용", bags, lights],
      ["중2", "일차함수의 활용(속력, 도형, 기타)", robots, tank],
    ] as const) {
      expect(medium).toMatchObject({ grade, section, difficulty: "심화중" });
      expect(high).toMatchObject({ grade, section, difficulty: "심화상" });
    }
  });

  for (const family of middleFamilies) {
    it(`${family.title}의 모든 조건과 정답이 구별되고 지면만으로 풀린다`, () => {
      const { cases } = family;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      expect(
        new Set(cases.map((row) => row.branch)).size,
      ).toBeGreaterThanOrEqual(2);
      const shapes = cases.map(({ content }) => {
        const values = printed(content);
        if (family === lights) values.sort((a, b) => a - b);
        const scale = values.reduce(gcd);
        return values.map((n) => n / scale).join(",");
      });
      expect(new Set(shapes).size).toBe(cases.length);
      for (const field of [
        "content",
        "parameters",
        "answer",
        "methods",
      ] as const)
        expect(
          new Set(cases.map((row) => JSON.stringify(row[field]))).size,
        ).toBe(cases.length);
      for (const row of cases) {
        expect(family.solve(row.content), row.content).toBe(row.answer);
        expect(row.steps.join(" ")).toContain(row.answer);
        expect(row.figureSpec).toBeUndefined();
        expect(row.methods.length).toBeGreaterThanOrEqual(2);
        for (const m of row.methods) {
          expect(
            new Set([m.full, m.partial, m.alternative, m.error]).size,
          ).toBe(4);
          for (const label of Object.values(m))
            expect(label.trim().length).toBeGreaterThan(10);
        }
      }
    });

    it(`${family.title}의 조건이 사라지거나 무관한 그림과 문장이 끼면 거부한다`, () => {
      for (const { content } of family.cases) {
        // Even punctuation must be literal. An unescaped full stop would
        // silently admit an arbitrary character in a supposedly strict parser.
        for (let i = 0; i < content.length; i++) {
          const damaged = content.slice(0, i) + "※" + content.slice(i + 1);
          try {
            family.solve(damaged);
          } catch {
            continue;
          }
          throw new Error(`훼손된 발문을 받아들였습니다. ${damaged}`);
        }
        for (const text of [
          content.slice(content.indexOf(". ") + 2),
          content.replace(/\$\d+\$/, "$0$"),
          content.replace(/\$\d+\$/, "$00001$"),
          content.replace(/\$\d+\$/, "$99999999999999999$"),
          content.slice(0, -1),
          content + " 단, 답은 하나이다.",
        ])
          expect(() => family.solve(text)).toThrow();
        expect(() => family.solve(content, { kind: "coordinate" })).toThrow();
      }
    });
  }

  // A parse failure is never evidence that a condition matters. Demand
  // another solvable problem differing only in that single printed value.
  for (const [family, radius] of [
    [bags, 100],
    [robots, 2],
    [tank, 1],
  ] as const) {
    it(`${family.title}의 수치를 하나씩 바꿔 나머지 조건을 만족하는 다른 해를 찾는다`, () => {
      const deltas = Array.from({ length: radius }, (_, i) => [
        i + 1,
        -i - 1,
      ]).flat();
      for (const { content, answer } of family.cases) {
        const values = printed(content);
        for (const i of values.keys()) {
          const effective = deltas.some((delta) => {
            const changed = values.slice();
            changed[i] += delta;
            if (changed[i] < 1) return false;
            const newText = replaceValues(content, changed);
            try {
              return family.solve(newText) !== answer;
            } catch {
              return false;
            }
          });
          expect(effective, `${content} / 수치 ${i}`).toBe(true);
        }
        if (content.includes("곧바로"))
          expect(
            family.solve(
              content.replace("곧바로", "$1$분 동안 물의 양을 그대로 둔 뒤"),
            ),
          ).not.toBe(answer);
      }
    });
  }

  it("풀이와 채점 기준까지 수식과 조사를 검사한다", () => {
    const expressions = new Set<string>();
    for (const f of middleFamilies)
      for (const row of f.cases) {
        const all = [
          row.content,
          row.answer,
          ...row.steps,
          ...row.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(all).not.toMatch(
          /좌표평면|피타고라스|이차함수|합동|모듈러|연립부등식|NaN|undefined|Infinity/,
        );
        expect(bareNumbers(all)).toEqual([]);
        expect(josaFaults(all)).toEqual([]);
        expect(
          all.replace(/\$([^$\n]+)\$/g, (_, tex: string) => {
            expressions.add(tex);
            return "";
          }),
        ).not.toContain("$");
      }
    for (const formula of expressions)
      katex.renderToString(formula, { throwOnError: true, strict: "error" });
  });
});

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

describe("중1 봉지와 세트", () => {
  it("세트 하나의 색별 봉지 수가 서로소인지 전수 검사하고, 최대 조건과 두 나머지를 하나씩 뺀다", () => {
    const orders = new Map<string, number>();
    for (const row of bags.cases) {
      const [white, black, small, large, sets] = printed(row.content);
      expect(row.parameters).toEqual({ white, black, small, large, sets });
      const feasible: number[] = [],
        exact: number[] = [],
        missingSmall: number[] = [],
        missingLarge: number[] = [];
      for (let size = 1; size <= Math.min(white, black); size++) {
        const a = Math.floor(white / size) / sets,
          b = Math.floor(black / size) / sets;
        if (!Number.isInteger(a) || !Number.isInteger(b)) continue;
        const remainders = [white % size, black % size];
        const hasSmall = remainders.includes(small),
          hasLarge = remainders.includes(large);
        if (hasSmall && hasLarge) feasible.push(size);
        if (gcd(a, b) !== 1) continue;
        if (hasSmall) missingLarge.push(size);
        if (hasLarge) missingSmall.push(size);
        if (hasSmall && hasLarge) exact.push(size);
      }
      expect(exact).toHaveLength(1);
      const [size] = exact;
      expect(printed(row.answer)).toEqual([size, white % size]);
      const order = `${white < black}/${white % size === small}`;
      orders.set(order, (orders.get(order) ?? 0) + 1);
      expect(size).toBeGreaterThan(large);
      expect(feasible.some((d) => d < size)).toBe(true);
      expect(missingLarge.length).toBeGreaterThan(1);
      expect(missingSmall.length).toBeGreaterThan(1);
      const swapped =
        gcd(white - (black % size), black - (white % size)) / sets;
      if (row.branch === "exactly-full") expect(swapped).toBe(large);
      else if (row.branch === "overflow") expect(swapped).toBeLessThan(large);
      else {
        expect(swapped).toBeGreaterThan(size);
        expect(Number.isInteger(swapped)).toBe(false);
      }
    }
    expect(orders.size).toBe(4);
    expect(Math.min(...orders.values())).toBeGreaterThanOrEqual(3);
  });

  it("인쇄 숫자가 달라지면 새로 풀고, 두 해이거나 해가 없으면 거부한다", () => {
    const page = bags.cases[0].content;
    expect(bags.solve(replaceValues(page, [23, 47, 1, 3, 2]))).toBe(
      "한 봉지에 $11$개, 남은 흰 구슬 $1$개",
    );
    expect(() => bags.solve(replaceValues(page, [31, 43, 1, 3, 2]))).toThrow();
    expect(() => bags.solve(replaceValues(page, [23, 47, 1, 3, 55]))).toThrow();
    expect(() => bags.solve(page.replace("최대 ", ""))).toThrow();
    expect(() =>
      bags.solve(page.replace("더 채울 수 없었다", "더 채울 수 있었다")),
    ).toThrow();
  });
});

function divisors(n: number) {
  return Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
}

// Compute exact LCMs on the remaining clocks, even when removing one
// measurement expands one or both of the individual periods' domains.
function periods(ab: number, ac: number, bc: number) {
  const matches = (x: number, y: number, first: number) =>
    !first || (x * y) / gcd(x, y) === first;
  const result: number[][] = [];
  for (const a of divisors(ab || ac))
    for (const b of divisors(ab || bc)) {
      if (!matches(a, b, ab)) continue;
      for (const c of divisors(ac || bc))
        if (matches(a, c, ac) && matches(b, c, bc)) result.push([a, b, c]);
    }
  return result;
}

describe("중1 조명 주기", () => {
  it("세 최소공배수를 만족하는 모든 주기를 대조하고 기록 하나씩의 필요성을 확인한다", () => {
    const counts = new Set<number>();
    for (const row of lights.cases) {
      const [ab, ac, bc] = printed(row.content);
      expect(row.parameters).toEqual({ ab, ac, bc });
      const actual = periods(ab, ac, bc);
      // Set just one pair time to the full cycle of the other two.
      const cycle = (ab * ac) / gcd(ab, ac);
      for (const [u, v, w] of [
        [cycle, ac, bc],
        [ab, cycle, bc],
        [ab, ac, cycle],
      ]) {
        const other = lights.solve(replaceValues(row.content, [u, v, w]));
        expect(other).not.toBe(row.answer);
        expect(tuples(other)).toEqual(periods(u, v, w));
      }
      expect(tuples(row.answer)).toEqual(actual);
      counts.add(actual.length);
      const fixed = [0, 1, 2].filter((i) =>
        actual.every((p) => p[i] === actual[0][i]),
      );
      expect(fixed.length).toBe(row.branch === "one-forced" ? 1 : 0);
      for (const relaxed of [
        periods(0, ac, bc),
        periods(ab, 0, bc),
        periods(ab, ac, 0),
      ])
        expect(relaxed.length).toBeGreaterThan(actual.length);
    }
    expect([...counts].sort()).toEqual([3, 4, 5, 7]);
  });

  it("처음이라는 조건을 요구하고, 생성 목록 밖의 유일해와 불가능한 세 기록을 구별한다", () => {
    const text = lights.cases[0].content;
    expect(lights.solve(replaceValues(text, [6, 10, 15]))).toBe("$(2,3,5)$");
    expect(() => lights.solve(replaceValues(text, [6, 10, 11]))).toThrow();
    expect(() => lights.solve(text.replace("처음으로 ", ""))).toThrow();
    expect(() =>
      lights.solve(text.replace("$B$와 $C$", "$A$와 $C$")),
    ).toThrow();
  });
});

describe("중2 두 로봇", () => {
  it("앞뒤를 가정하지 않고 속력과 처음 간격을 전수 탐색해 두 배제 조건을 따로 검사한다", () => {
    const orders = new Set<string>();
    let stopped = false,
      tied = false;
    for (const row of robots.cases) {
      const [change, before, after, first, end, last] = printed(row.content);
      const leader = row.content.match(/처음에는 \$(A|B)\$/)![1];
      expect(row.parameters).toEqual({
        leader,
        change,
        before,
        after,
        first,
        end,
        last,
      });
      const sign = leader === "A" ? -1 : 1;
      // dt * speed and dt * initial gap are integers: endpoints of B's
      // second leg are integral. Search that entire grid, including reversals.
      const dt = end - change;
      const maxTravel = dt * after + first + last;
      const maxOffset = (before * change + first) * dt + maxTravel * change;
      const found: number[][] = [];
      let reversed = false,
        wrongStart = false;
      for (let v = -maxTravel; v <= maxTravel; v++)
        for (let d = -maxOffset; d <= maxOffset; d++) {
          const x = d + v * change - before * change * dt;
          if (Math.abs(x) !== first * dt) continue;
          const y = d + v * end - (before * change + after * dt) * dt;
          if (Math.abs(y) !== last * dt) continue;
          if (v === 0 && d * sign > 0) stopped = true;
          if (d === 0 && v > 0) tied = true;
          if (v < 0 && d * sign > 0) reversed = true;
          if (v > 0 && d * sign < 0) wrongStart = true;
          if (v <= 0 || d * sign <= 0) continue;
          found.push([v / dt, Math.abs(d) / dt]);
          const order =
            x * d < 0
              ? "passed-before"
              : y * x < 0
                ? "passed-after"
                : "same-order";
          expect(row.branch).toBe(order);
          orders.add(order);
        }
      expect(found).toEqual([printed(row.answer)]);
      expect(reversed && wrongStart).toBe(true);
    }
    expect(stopped && tied).toBe(true);
    expect(orders.size).toBe(3);
  });

  it("분수인 속력도 정확히 계산하고, 시각 역전·여러 해·불가능한 기록을 거부한다", () => {
    const text = robots.cases.find(
      (row) => row.parameters.leader === "B",
    )!.content;
    expect(robots.solve(replaceValues(text, [3, 7, 4, 12, 7, 30]))).toBe(
      "$B$의 속력은 초속 $\\frac{17}{2}$ m, 처음 간격은 $\\frac{15}{2}$ m",
    );
    for (const values of [
      [3, 7, 4, 12, 3, 28],
      [3, 7, 7, 12, 7, 28],
      [3, 6, 8, 5, 5, 3],
      [3, 1, 10, 4, 5, 6],
    ])
      expect(() => robots.solve(replaceValues(text, values))).toThrow();
    expect(() =>
      robots.solve(text.replace("같은 방향", "반대 방향")),
    ).toThrow();
  });
});

describe("중2 수조의 변화", () => {
  it("제시한 두 그래프를 물의 양으로 되돌려 모든 관측을 오차 없이 확인한다", () => {
    const locations = new Set<string>();
    for (const row of tank.cases) {
      const [initial, hold, low, wide, high, narrow, time, seen] = printed(
        row.content.replace("곧바로", "$0$"),
      );
      expect(row.parameters).toEqual({
        initial,
        low,
        high,
        wide,
        narrow,
        hold,
        time,
        seen,
      });
      expect(row.branch).toBe(hold ? "flat-top" : "immediate-drain");
      locations.add(seen < low ? "below" : seen > high ? "above" : "inside");
      // The two known gaps fix a single maximum volume. With that
      // maximum, each side of the observation determines at most one
      // graph. Verify a witness on each side by forward interpolation.
      const graphs = tuples(row.answer);
      expect(graphs).toHaveLength(2);
      const sides = new Set<string>();
      for (const [top, empty] of graphs) {
        const drain = top + hold;
        expect(0 < top && drain < empty).toBe(true);
        expect(time < top || (drain < time && time < empty)).toBe(true);
        const peak =
          time < top
            ? initial + ((seen - initial) * top) / time
            : (seen * (empty - drain)) / (empty - time);
        expect(peak).toBeGreaterThan(Math.max(high, seen));
        sides.add(time < top ? "rising" : "falling");
        // Clear both denominators in the difference of the crossing
        // times to avoid rounding away a misplaced minute or litre.
        for (const [volume, duration] of [
          [low, wide],
          [high, narrow],
        ]) {
          const first = top * (volume - initial);
          const last = empty * peak - (empty - drain) * volume;
          expect(last * (peak - initial) - first * peak).toBe(
            duration * peak * (peak - initial),
          );
        }
      }
      expect(sides.size).toBe(2);
    }
    expect(locations.size).toBe(3);
  });

  it("순간적으로 가장 많을 때의 관측은 한 번만 세고 처음 양보다 적은 관측은 뺄 때만 인정한다", () => {
    const sharp = tank.cases.find(
      (row) => row.branch === "immediate-drain",
    )!.content;
    const flat = tank.cases.find((row) => row.branch === "flat-top")!.content;
    expect(tank.solve(replaceValues(sharp, [6, 18, 24, 24, 16, 15, 36]))).toBe(
      "$(15,45)$",
    );
    expect(tank.solve(replaceValues(flat, [6, 4, 18, 28, 24, 20, 45, 4]))).toBe(
      "$(25,47)$",
    );
    expect(
      tank.solve(replaceValues(flat, [18, 4, 18, 28, 24, 20, 12, 30])),
    ).toBe("$(18,34)$");
    expect(() =>
      tank.solve(replaceValues(flat, [6, 4, 18, 28, 24, 20, 16, 36])),
    ).toThrow();
  });

  it("시각이 경계에 닿아 속력이 성립하지 않는 해는 제외하고 잘못된 수량·대기는 거부한다", () => {
    const text = tank.cases.find((row) => row.branch === "flat-top")!.content;
    const changed = (time: number, seen = 30, hold = 4) =>
      replaceValues(text, [6, hold, 18, 28, 24, 20, time, seen]);
    expect(tank.solve(changed(12))).toBe("$(15,49)$");
    expect(tank.solve(changed(32))).toBe("$(25,47)$");
    expect(() => tank.solve(changed(44))).toThrow();
    expect(() => tank.solve(changed(24, 37))).toThrow();
    expect(() => tank.solve(changed(24, 30, 20))).toThrow();
    expect(() =>
      tank.solve(text.replace("각각 일정했다", "계속 달라졌다")),
    ).toThrow();
  });
});
