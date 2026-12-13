// @vitest-environment node
import { expect, it } from "vitest";
import { commonValues } from "@/lib/examStudy/families/reasoning/m2Systems/commonValues";
import { singleMatches } from "@/lib/examStudy/families/reasoning/m2Systems/singleMatches";
import { missingRow } from "@/lib/examStudy/families/reasoning/m2Systems/missingRow";
import { sharedMultiple } from "@/lib/examStudy/families/reasoning/m2Systems/sharedMultiple";
import { reversedCards } from "@/lib/examStudy/families/reasoning/m2Systems/reversedCards";
import { ageExchange } from "@/lib/examStudy/families/reasoning/m2Systems/ageExchange";
import { ticketDiscounts } from "@/lib/examStudy/families/reasoning/m2Systems/ticketDiscounts";
import { frameChanges } from "@/lib/examStudy/families/reasoning/m2Systems/frameChanges";
import { workShifts } from "@/lib/examStudy/families/reasoning/m2Systems/workShifts";
import { trackPause } from "@/lib/examStudy/families/reasoning/m2Systems/trackPause";

const tuples = (rows: number[][]) =>
  rows.map((r) => `$(${r.join(",")})$`).join(", ");
const signed = (n: number) => (n > 0 ? "+" + n : String(n));

it.each(commonValues.cases)(
  "자연수 표에서 같은 순서쌍을 빼고 두 우변을 함께 평행 이동한다 %#",
  ({ parameters, content, answer }) => {
    const { a, b, c, d, m, n, p, q } = parameters as Record<string, number>;
    function pairs(xOffset: number) {
      const found: number[][] = [];
      const first: number[][] = [],
        second: number[][] = [];
      for (let x = 1; x <= Math.max(m, n) + xOffset; x++)
        for (let y = 1; y <= Math.max(m, n); y++) {
          if (a * x + b * y === m + a * xOffset) first.push([x, y]);
          if (c * x + d * y === n + c * xOffset) second.push([x, y]);
        }
      for (const [x, y] of first)
        for (const [u, v] of second) {
          if (x === u && y === v) continue;
          const k = p * x + q * y;
          if (k === p * u + q * v) found.push([k, x, y, u, v]);
        }
      return tuples(found.sort(([k], [l]) => k - l));
    }
    expect(answer).toBe(pairs(0));
    const moved = content
      .replace(`=${m}$, (나)`, `=${m + a}$, (나)`)
      .replace(`=${n}$, (다)`, `=${n + c}$, (다)`);
    expect(commonValues.solve(moved)).toBe(pairs(1));
  },
);

it.each(singleMatches.cases)(
  "각 쌍의 소속을 직접 세어 한 식만 맞는 개수를 바꾼다 %#",
  ({ parameters, content, answer }) => {
    const { a, b, c, d, r, s, n } = parameters as Record<string, number>;
    const out: { k: number; only: number; both: number[][] }[] = [];
    // Beyond this point the first row alone has more than n+2 witnesses.
    for (let k = 1; k <= a * b * (n + 3); k++) {
      const bound = Math.max(k, r * k + s);
      let only = 0;
      const both: number[][] = [];
      for (let x = 1; x < bound; x++)
        for (let y = 1; y < bound; y++) {
          const one = a * x + b * y === k,
            two = c * x + d * y === r * k + s;
          if (one !== two) only++;
          if (one && two) both.push([k, x, y]);
        }
      out.push({ k, only, both });
    }
    function expected(size: number) {
      const rows = out.filter((z) => z.only === size);
      if (!rows.length) return "";
      return `$k$의 값은 ${rows.map((z) => `$${z.k}$`).join(", ")}, 공통해를 주는 $(k,x,y)$는 ${tuples(rows.flatMap((z) => z.both)) || "없음"}`;
    }
    expect(answer).toBe(expected(n));
    const more = content.replace(`$${n}$개이다`, `$${n + 1}$개이다`);
    if (expected(n + 1))
      expect(singleMatches.solve(more)).toBe(expected(n + 1));
    else expect(() => singleMatches.solve(more)).toThrow();
  },
);

it.each(missingRow.cases)(
  "가감법의 두 곱수와 모든 계수를 대조하고 연산을 뒤집는다 %#",
  ({ parameters, answer, content }) => {
    const { a, b, m, sign, h, r, t } = parameters as Record<string, number>;
    const matches = answer.match(
      /^\$\(u,v\)=\((\d+),(\d+)\)\$, \$(-?\d+)x([+-]\d+)y=(-?\d+)\$, \$\(x,y\)=\((\d+),(\d+)\)\$$/,
    )!;
    const [u, v, c, d, n, x, y] = matches.slice(1).map(Number);
    expect(a * x + b * y).toBe(m);
    expect(c * x + d * y).toBe(n);
    expect(u * m + sign * v * n).toBe(r);
    expect(u * a + sign * v * c).toBe(parameters.axis === "x" ? h : 0);
    expect(u * b + sign * v * d).toBe(parameters.axis === "y" ? h : 0);
    const possible: number[][] = [];
    for (let i = 2; i <= t - 2; i++) {
      const j = t - i;
      const coeff = [
        (parameters.axis === "x" ? h : 0) - a * i,
        (parameters.axis === "y" ? h : 0) - b * i,
        r - i * m,
      ];
      if (coeff[0] && coeff[1] && coeff.every((k) => k % j === 0))
        possible.push([i, j]);
    }
    expect(possible).toEqual([[u, v]]);
    const switched = content.replace(
      /두 식을 더한|첫 식에서 둘째 식을 뺀/,
      sign === 1 ? "첫 식에서 둘째 식을 뺀" : "두 식을 더한",
    );
    expect(missingRow.solve(switched)).toBe(
      `$(u,v)=(${u},${v})$, $${-c}x${signed(-d)}y=${-n}$, $(x,y)=(${x},${y})$`,
    );
  },
);

it("정수인 계수와 곱수 조건을 미지수에 잘못 적용하지 않는다", () => {
  const missing = missingRow.cases[0].content.replace("5x=10", "5x=12");
  expect(missingRow.solve(missing)).toBe(
    "$(u,v)=(7,2)$, $-8x-7y=-29$, $(x,y)=(\\frac{12}{5},\\frac{7}{5})$",
  );
  const shared = sharedMultiple.cases[0].content.replace("x-4y=-2", "x-4y=-1");
  expect(sharedMultiple.solve(shared)).toBe(
    "$t=15$, $(x,y)=(\\frac{29}{15},\\frac{11}{15})$",
  );
});

it.each(sharedMultiple.cases)(
  "더 작은 공통 배수를 모두 배제하고 두 우변의 부호를 바꾼다 %#",
  ({ parameters, content, answer }) => {
    const { a, b, m, c, d, n, p, q } = parameters as Record<string, number>;
    const [t, x, y] = answer.match(/-?\d+/g)!.map(Number);
    expect([a * x + b * y, c * x + d * y]).toEqual([m, n]);
    const canMake = (k: number, goal: number) => {
      // Eliminating v bounds |u| even if the two rows almost cancel.
      const limit = k * (p * Math.abs(d) + q * c);
      for (let u = -limit; u <= limit; u++) {
        const v = (k * p - a * u) / c;
        if (u && v && Number.isInteger(v) && u * b + v * d === k * goal) {
          expect(u * m + v * n).toBe(k * (p * x + goal * y));
          return true;
        }
      }
      return false;
    };
    for (let k = 1; k <= t; k++)
      expect(canMake(k, q) && canMake(k, -q)).toBe(k === t);
    const negated = content.replace(
      /=(-?\d+)\$/g,
      (_, value) => `=${-Number(value)}$`,
    );
    expect(sharedMultiple.solve(negated)).toBe(
      `$t=${t}$, $(x,y)=(${-x},${-y})$`,
    );
  },
);

it.each(reversedCards.cases)(
  "카드의 실제 앞뒷자리와 장수 조합을 조사하고 평균을 바꾼다 %#",
  ({ parameters, content, answer }) => {
    const { n, mean, d, rule } = parameters as Record<string, number>;
    const all = (avg: number) => {
      const rows: number[][] = [];
      for (let x = 12; x < 99; x++) {
        const y = Number(String(x).split("").reverse().join(""));
        if (
          y < 10 ||
          x === y ||
          (parameters.kind === "합" ? x + y : Math.abs(x - y)) !== d
        )
          continue;
        for (let k = 1; k < n; k++) {
          const fits = [
            k < n / 2,
            k > n / 2,
            k % 2 === 1,
            k % 2 === 0,
            k % 3 === 0,
            k % 3 === 1,
          ][rule];
          if (fits && x * (n - k) + y * k === n * avg) rows.push([x, k]);
        }
      }
      return tuples(rows);
    };
    expect(answer).toBe(all(mean));
    const changed = content.replace(
      `평균은 $${mean}$`,
      `평균은 $${mean + 0.5}$`,
    );
    if (all(mean + 0.5))
      expect(reversedCards.solve(changed)).toBe(all(mean + 0.5));
    else expect(() => reversedCards.solve(changed)).toThrow();
  },
);

it.each(ageExchange.cases)(
  "남은 회원별 가능한 합을 쌓아 확인한 뒤 기준 연도를 옮긴다 %#",
  ({ parameters, answer, content }) => {
    const { m, a, n, b, lo, hi, mode, r, h, p, q } = parameters as Record<
      string,
      number
    >;
    function sums(count: number) {
      let totals = new Set([0]);
      for (let i = 0; i < count; i++) {
        const next = new Set<number>();
        for (const base of totals)
          for (let age = lo; age <= hi; age++) next.add(base + age);
        totals = next;
      }
      return totals;
    }
    const A = sums(m - 1),
      B = sums(n - 1),
      rows: number[][] = [];
    for (let x = lo; x <= hi; x++)
      for (let y = lo; y <= hi; y++) {
        if (!A.has(m * a - x) || !B.has(n * b - y)) continue;
        if ((Math.max(x, y) + h) * q !== (Math.min(x, y) + h) * p) continue;
        const left = (m * a - x + y) / m,
          right = (n * b - y + x) / n,
          combined = (m * a + n * b) / (m + n);
        const gap = [left - right, left - combined, right - combined][mode];
        if (Math.abs(Math.abs(gap) - r) < 1e-10) rows.push([x, y]);
      }
    expect(answer).toBe(tuples(rows));
    const older = content
      .replace(/\$(\d+)\$살/g, (_, z, offset) =>
        offset < content.indexOf("교환 직후")
          ? `$${Number(z) + 1}$살`
          : `$${z}$살`,
      )
      .replace(`$${Math.abs(h)}$년`, `$${Math.abs(h - 1)}$년`);
    expect(ageExchange.solve(older)).toBe(
      tuples(rows.map(([x, y]) => [x + 1, y + 1])),
    );
  },
);

it.each(ticketDiscounts.cases)(
  "정가와 할인받은 인원을 별도로 세고 세 가지 목표를 서로 바꾼다 %#",
  ({ parameters, content, answer }) => {
    const { n, k, a, b, l, r, mode, goal, total } = parameters as Record<
      string,
      number
    >;
    const c = mode % 2 === 1 ? (a * l) / 100 : l,
      d = mode >= 2 ? (b * r) / 100 : r;
    const choices: number[][] = [];
    for (let u = 0; u <= k; u++)
      for (let full = 0; full <= n - k; full++) {
        const v = k - u,
          regular = n - k - full;
        if ((!u && !full) || (!v && !regular)) continue;
        if ((a - c) * u + (b - d) * v + full * a + regular * b === total)
          choices.push([u + full, v + regular, u, v]);
      }
    expect(choices.length).toBeGreaterThan(1);
    const phrases = [
      "성인 수가 가장 적은",
      "성인 수가 가장 많은",
      "성인 수와 청소년 수의 차가 가장 작은",
    ];
    for (const [i, phrase] of phrases.entries()) {
      const values = choices.map(([x, y]) => [x, -x, Math.abs(x - y)][i]);
      const expected = tuples(
        choices.filter((_, j) => values[j] === Math.min(...values)),
      );
      if (i === goal) expect(expected).toBe(answer);
      expect(
        ticketDiscounts.solve(content.replace(phrases[goal], phrase)),
      ).toBe(expected);
    }
  },
);

it.each(frameChanges.cases)(
  "네 변의 길이를 직접 계산하고 반대쪽 극값을 구한다 %#",
  ({ parameters, answer, content }) => {
    const { direction, perimeter, changed, q, mode, max } =
      parameters as Record<string, number>;
    const hits: string[] = [];
    for (let k = 5; k <= 45; k++)
      for (let x = 1; x < perimeter / 2; x++) {
        const y = perimeter / 2 - x;
        if ((x * k) % 100 || (y * q) % 100) continue;
        const X = x + (direction * x * k) / 100,
          Y = y - (direction * y * q) / 100;
        if (2 * (X + Y) !== changed) continue;
        const before = direction === 1 ? x < y : x > y,
          after = direction === 1 ? X > Y : X < Y;
        if ([before, after, before && after][mode])
          hits.push(
            `$k=${k}$, 가로 $${x}\\,\\mathrm{cm}$, 세로 $${y}\\,\\mathrm{cm}$`,
          );
      }
    expect(hits.length).toBeGreaterThan(1);
    expect(answer).toBe(max ? hits.at(-1) : hits[0]);
    const other = content.replace(
      max ? "최댓값" : "최솟값",
      max ? "최솟값" : "최댓값",
    );
    expect(frameChanges.solve(other)).toBe(max ? hits[0] : hits.at(-1));
  },
);

it.each(workShifts.cases)(
  "정수인 단독 일수로 두 기록과 새 일의 양을 대조하고 모든 기간을 두 배로 한다 %#",
  ({ parameters, answer, content }) => {
    const { a, b, h, k, p, q, mode, t } = parameters as Record<string, number>;
    function checkDurations(scale: number) {
      const rows: number[][] = [];
      for (const extra of [0, 1]) {
        // The solo time is q(aB-bA)/(pB-bq), so the magnitude of the
        // numerator bounds every positive integer possibility before scaling.
        const A = h + (extra === 0 ? k : 0),
          B = h + (extra === 1 ? k : 0);
        const limit = scale * q * Math.abs(a * B - b * A);
        for (let x = 1; x <= limit; x++)
          for (let y = 1; y <= limit; y++) {
            if (
              scale * q * (a * y + b * x) !== p * x * y ||
              scale * (A * y + B * x) !== x * y
            )
              continue;
            const early = mode < 2 ? (mode === 0 ? y : x) : x + y;
            const late = mode < 2 ? x + y : mode === 2 ? y : x;
            const start = scale * t;
            const days = start + (x * y - early * start) / late;
            expect(days).toBeGreaterThan(start);
            expect(early * start + late * (days - start)).toBeCloseTo(
              x * y,
              10,
            );
            rows.push([x, y, days]);
          }
      }
      return tuples(rows);
    }
    expect(answer).toBe(checkDurations(1));
    const twice = content.replace(
      /\$(\d+)\$일/g,
      (_, d) => `$${Number(d) * 2}$일`,
    );
    // Doubling may make previously fractional solo times integral.
    expect(workShifts.solve(twice)).toBe(checkDurations(2));
  },
);

it.each(trackPause.cases)(
  "반 분씩 실제 위치를 따라가며 정지 직전·재출발 순간의 만남과 경계를 확인한다 %#",
  ({ parameters, answer, content }) => {
    const { length, t, h, start, rest, n, test, limit } = parameters as Record<
      string,
      number
    >;
    const trials: number[][] = [];
    for (let j = 2; j <= n + 1; j++) {
      const [sum, diff] = parameters.same
        ? [length / t, (length * j) / h]
        : [(length * j) / h, length / t];
      const x = (sum + diff) / 2,
        y = sum - x;
      expect(x).toBeGreaterThan(y);
      // Half-minute increments are sufficient for these fixtures. Also
      // assert the lead cannot cross a lap boundary between consecutive ticks.
      let a = 0,
        b = 0;
      for (let tick = 1; tick <= 60; tick++) {
        if (tick <= 2 * start || tick > 2 * (start + rest)) a += x;
        b += y;
        if (a % (2 * length) === b % (2 * length)) {
          trials.push([j, x, y, tick / 2]);
          break;
        }
        expect(a - b).toBeGreaterThan(0);
        expect(a - b).toBeLessThan(2 * length);
      }
    }
    expect(trials).toHaveLength(n);
    expect(trials.some((row) => row[3] === limit)).toBe(true);
    const marks = ["이상", "이하", "초과"];
    for (const [i, mark] of marks.entries()) {
      const hits = trials.filter(
        ([, , , time]) => [time >= limit, time <= limit, time > limit][i],
      );
      if (i === test) expect(tuples(hits)).toBe(answer);
      const changed = content.replace(
        `분 ${marks[test]} 걸렸다`,
        `분 ${mark} 걸렸다`,
      );
      if (hits.length) expect(trackPause.solve(changed)).toBe(tuples(hits));
      else expect(() => trackPause.solve(changed)).toThrow();
    }
  },
);
