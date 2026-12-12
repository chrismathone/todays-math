import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  m2ContextAnchors,
  m2ContextFamilies,
} from "@/lib/examStudy/families/reasoning/m2Context";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { stableStringify } from "@/lib/examStudy/identity";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { evaluatePrintedExpression } from "@/lib/examStudy/legacyVerification";

const terms: Record<string, string> = {
  "m2-04-07-c1": "남은 거리",
  "m2-04-07-c2": "물의 양",
  "m2-04-07-c5": "움직이는 점과 도형의 넓이",
};

function family(name: string) {
  const found = m2ContextFamilies.find(
    (f) => f.id === "reasoning-m2-context-" + name,
  );
  if (!found) throw Error(name);
  return found;
}

// Verify numeric links in the printed work, including inequalities and
// adjacent links in a chain whose first member is symbolic.
function checkArithmetic(steps: readonly string[]) {
  let checked = 0;
  for (const [, math] of steps.join("\n").matchAll(/\$([^$\n]+)\$/g)) {
    const parts = math.split(/(=|<|>|\\le\b|\\ge\b|\\ne\b)/);
    let last: number | undefined;
    for (let i = 0; i < parts.length; i += 2) {
      const e = parts[i]
        .trim()
        .replaceAll("\\times", "*")
        .replaceAll("\\div", "/")
        .replace(/\\(?:d?frac)\{(\d+)\}\{(\d+)\}/g, "($1/$2)");
      if (!/^[\d ()+*/.-]+$/.test(e)) {
        last = undefined;
        continue;
      }
      const n = evaluatePrintedExpression(e, {});
      if (last !== undefined) {
        const op = parts[i - 1];
        if (op === "=") expect(n, math).toBeCloseTo(last, 9);
        if (op === "\\le") expect(last, math).toBeLessThanOrEqual(n);
        if (op === "\\ge") expect(last, math).toBeGreaterThanOrEqual(n);
        if (op === ">") expect(last, math).toBeGreaterThan(n);
        if (op === "<") expect(last, math).toBeLessThan(n);
        if (op === "\\ne") expect(last, math).not.toBe(n);
        checked++;
      }
      last = n;
    }
  }
  return checked;
}

describe("중2 · 일차함수의 활용 · 지문형 서술", () => {
  it("교재의 두 원본에서 같은 차시와 개념을 읽고 수치를 지운 발문까지 구별한다", () => {
    const { concepts } = JSON.parse(
      readFileSync("data/concept-blank/m2.json", "utf8"),
    ) as { concepts: { id: string; term: string; section: string }[] };
    const scripts = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
    ) as { sectionKey: string; title: string; conceptIds: string[] }[];
    const shapes = new Set<string>();
    expect(Object.keys(m2ContextAnchors).sort()).toEqual(
      m2ContextFamilies.map((f) => f.id).sort(),
    );
    for (const level of ["심화중", "심화상"]) {
      const group = m2ContextFamilies.filter((f) => f.difficulty === level);
      expect(group.length).toBeGreaterThanOrEqual(4);
      expect(new Set(group.flatMap((f) => m2ContextAnchors[f.id]))).toEqual(
        new Set(Object.keys(terms)),
      );
    }
    for (const f of m2ContextFamilies) {
      expect(f.grade).toBe("중2");
      expect(f.id).toMatch(/^reasoning-m2-context-[a-z]+(?:-[a-z]+)*$/);
      expect(m2ContextAnchors[f.id]).toHaveLength(1);
      const [id] = m2ContextAnchors[f.id];
      const source = concepts.find((c) => c.id === id)!;
      expect(source.term).toBe(terms[id]);
      expect(source.section.split("::").at(-1)).toBe(f.section);
      expect(
        scripts.find(
          (s) => s.sectionKey === source.section && s.title === f.section,
        )?.conceptIds,
      ).toContain(id);
      for (const row of f.cases) {
        const shape = row.content.replace(/\s/g, "").replace(/\d+/g, "#");
        expect(shapes.has(shape), row.content).toBe(false);
        shapes.add(shape);
      }
    }
  });
  for (const f of m2ContextFamilies) {
    it(
      f.title +
        " · 모든 원문과 교정본을 각각 재풀이하고 해설과 채점 기준을 검사한다",
      () => {
        const rows = f.cases;
        expect(rows.length).toBeGreaterThanOrEqual(12);
        expect(
          new Set(rows.map((q) => stableStringify(q.parameters))).size,
        ).toBe(rows.length);
        for (const key of [
          "full",
          "partial",
          "alternative",
          "error",
        ] as const) {
          expect(
            new Set(
              rows.map((q) => stableStringify(q.methods.map((m) => m[key]))),
            ).size,
            key,
          ).toBe(rows.length);
        }
        for (const q of rows) {
          expect(q.figureSpec).toBeUndefined();
          expect(q.branch).toMatch(/^[가-힣 ]+$/);
          for (const key of ["answer", "branch"] as const)
            expect(
              rows.filter((r) => r[key] === q[key]).length,
              q[key],
            ).toBeLessThanOrEqual(rows.length / 2);
          expect(Object.keys(q.parameters).join(",")).not.toMatch(
            /solution|answer|branch|seed|variant|hint|steps|index|result/i,
          );
          expect(f.solve(q.content), q.content).toBe(q.answer);
          const report = proofreadReasoningCase(f, q);
          expect(f.solve(report.corrected.content)).toBe(
            report.corrected.answer,
          );
          expect(report.changes, q.content).toEqual([]);
          const text = [
            q.content,
            q.answer,
            ...q.steps,
            f.insight,
            ...q.methods.flatMap((m) => Object.values(m)),
          ].join("\n");
          expect(text).not.toMatch(
            /NaN|undefined|Infinity|좌표|모눈|그래프|그림|이차방정식|미분|등차수열|행렬|벡터|\\mathit|\\text\{|[?？]/,
          );
          expect(text.replace(/\$[^$\n]*\$/g, "")).not.toMatch(
            /[$\\=<>a-zA-Z\d]/,
          );
          for (const [, tex] of text.matchAll(/\$([^$\n]+)\$/g)) {
            const bare = tex.replace(/\\mathrm\{(?:m|L)\}/g, "");
            expect(bare.replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(
              /[A-Z]/,
            );
            expect(bare).not.toMatch(
              /(?<!\\overline\{)\\mathrm\{[A-Z]{2}\}|\\mathrm\{[a-z]+\}/,
            );
          }
          expect(q.content).toMatch(/설명하시오\.$/);
          expect(q.steps.length).toBeGreaterThanOrEqual(7);
          expect(q.steps.at(-1)).toContain(q.answer);
          for (const line of q.steps) {
            expect(line).toMatch(/다\.$/);
            expect(line).not.toMatch(
              /단계|하자|보자|까요|해요|입니다|하시오|^[①-⑳]/,
            );
          }
          expect(checkArithmetic(q.steps)).toBeGreaterThanOrEqual(4);
          for (const m of q.methods) {
            expect(new Set(Object.values(m)).size).toBe(4);
            for (const line of Object.values(m))
              expect(line.length).toBeGreaterThan(12);
          }
        }
      },
    );
    it(f.title + " · 순환 경계, 단서 삭제, 정답과 지면 훼손을 확인한다", () => {
      const adapter = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => adapter.generate(-5, i));
      const branch = (content: string) =>
        f.cases.find((c) => c.content === content)!.branch;
      expect(new Set(cycle.map((q) => q.content)).size).toBe(f.cases.length);
      for (const [i, item] of cycle.entries()) {
        const next = cycle[(i + 1) % cycle.length];
        expect(branch(next.content)).not.toBe(branch(item.content));
        expect(next.answer).not.toBe(item.answer);
        expect(verifyDraft(adapter, item)).toMatchObject({
          valid: true,
          checks: ["independent-solution", "native-rubric"],
        });
        const sentences = item.content.slice(0, -1).split(". ");
        for (let j = 0; j < sentences.length; j++)
          expect(() =>
            f.solve(sentences.toSpliced(j, 1).join(". ") + "."),
          ).toThrow();
        expect(() => f.solve(item.content, {})).toThrow();
        expect(() => f.solve(item.content + " ")).toThrow();
        expect(() => f.solve(item.content.replace(/\d+/, "000"))).toThrow();
        for (const patch of [
          {
            content: item.content.replace(/\d+/, (v) => String(Number(v) + 1)),
          },
          { solution: item.solution.slice(1) },
          { answer: next.answer },
          { parameters: next.parameters },
          { figureSpec: {} },
          { rubric: undefined },
          { difficultyBasis: [] },
        ])
          expect(adapter.verify({ ...item, ...patch }).valid).toBe(false);
      }
      const damaged = createReasoningFamily({
        ...f,
        cases: f.cases.map((q) => ({ ...q, answer: "없음" })),
      });
      expect(damaged.verify(damaged.generate(0, 0)).valid).toBe(false);
    });
  }
});

// A different *solvable* statement, not a parse error, is a counterexample
// to dropping a datum. It need not be among the authored cases.
function necessaryNumbers(
  name: string,
  skip: (n: number, index: number) => boolean = () => false,
) {
  const f = family(name);
  for (const row of f.cases) {
    const numbers = [...row.content.matchAll(/\d+/g)];
    for (const [i, m] of numbers.entries()) {
      const n = Number(m[0]);
      if (skip(n, i)) continue;
      const alternatives = new Set([
        n + 1,
        n - 1,
        n + 2,
        n - 2,
        n + 10,
        n - 10,
        n + 100,
        n - 100,
        2 * n,
        ...Array.from({ length: 24 }, (_, i) => i + 1),
      ]);
      const changed = [...alternatives].some((value) => {
        if (value <= 0 || value === n) return false;
        const other =
          row.content.slice(0, m.index) +
          value +
          row.content.slice(m.index + m[0].length);
        try {
          return f.solve(other) !== row.answer;
        } catch {
          return false;
        }
      });
      expect.soft(changed, `${i} · ${m[0]} · ${row.content}`).toBe(true);
    }
  }
}

describe("남은 거리와 물의 양 · 심화중", () => {
  it("첫 기록 시각과 도착 경계를 확인하고, 기록에 관한 세 단서 중 무엇을 빼도 다른 보행이 존재한다", () => {
    const f = family("distance-log");
    for (const row of f.cases) {
      const { mode, clue } = row.parameters;
      const { gap, offset, middle, amount, total } = row.parameters as Record<
        string,
        number
      >;
      const [length, ...clock] = row.answer.match(/\d+/g)!.map(Number);
      const duration = clock[0] / (clock[1] ?? 1),
        speed = length / duration;
      const list: number[] = [];
      for (let t = gap * offset; t < duration; t += gap)
        list.push(length - speed * t);
      const n = list.length;
      const observed = (xs: number[]) => [
        xs.reduce((x, y) => x + y, 0),
        mode === "양끝"
          ? xs[0] + xs.at(-1)!
          : mode === "가운데"
            ? xs[(xs.length - 1) / 2]
            : xs[xs.length / 2 - 1] + xs[xs.length / 2],
        clue === "차"
          ? xs[0] - xs.at(-1)!
          : clue === "배수"
            ? xs[0] / xs.at(-1)!
            : xs.at(-2)! + xs.at(-1)!,
      ];
      const given = [total, middle, amount];
      expect(observed(list)).toEqual(given);
      expect(list.at(-1)).toBeGreaterThan(0);
      expect(list.at(-1)).toBeLessThanOrEqual(gap * speed);
      const timings = [
        `출발 순간부터 $${gap}$분 간격으로`,
        `출발 순간은 빼고 그 뒤 $${gap}$분마다`,
      ];
      expect(
        f.solve(row.content.replace(timings[offset], timings[1 - offset])),
      ).not.toBe(row.answer);
      // With two observations left, try other admissible list lengths. The
      // two unknowns are the last distance and the distance per interval.
      for (const omit of [0, 1, 2]) {
        let witness = false;
        for (let size = 3; size <= n + 3 && !witness; size++) {
          if (omit !== 1 && mode !== "양끝" && (size - n) % 2 !== 0) continue;
          const equations = [
            [size, (size * (size - 1)) / 2, total],
            [2, size - 1, mode === "가운데" ? 2 * middle : middle],
            clue === "차"
              ? [0, size - 1, amount]
              : clue === "배수"
                ? [1 - amount, size - 1, 0]
                : [2, 1, amount],
          ];
          const [[a, b, c], [d, e, f]] = equations.toSpliced(omit, 1);
          const det = a * e - b * d;
          const candidates = det
            ? [(a * f - c * d) / det]
            : [(2 * total) / size / size, (2 * total) / size / (size + 1)];
          for (const stride of candidates) {
            const left = (c - b * stride) / a;
            if (!(left > 0 && left <= stride + 1e-7)) continue;
            const values = Array.from(
              { length: size },
              (_, i) => left + (size - 1 - i) * stride,
            );
            const result = observed(values);
            if (
              result.every(
                (x, i) => Math.abs(x - given[i]) < 1e-7 === (i !== omit),
              ) &&
              (Math.abs(stride - gap * speed) > 1e-7 ||
                Math.abs(values[0] + offset * stride - length) > 1e-7)
            )
              witness = true;
          }
        }
        expect(witness, `${omit} · ${row.content}`).toBe(true);
      }
    }
    necessaryNumbers("distance-log", (_, i) => i !== 0);
  });

  it("두 통의 모든 경계와 사이의 양을 실제로 옮겨 본다. 양 끝의 허용 여부와 순서 조건을 바꾸면 답도 달라진다", () => {
    const water = family("water-orders");
    for (const q of water.cases) {
      const { rate, first, last, small, big, limit } = q.parameters as Record<
        string,
        number
      >;
      const { action, empty, full, request } = q.parameters;
      const singleton = q.answer.match(/^\$x=(\d+)\$$/);
      const ranges = singleton
        ? [["", "", singleton[1], "", "", singleton[1]]]
        : [
            ...q.answer.matchAll(
              /(?:(\d+)\\,\\mathrm\{L\}\$ 통 먼저 \$)?(\d+)(\\le |<)x(\\le |<)(\d+)/g,
            ),
          ];
      expect(ranges).toHaveLength(request === "모두" ? 1 : 2);
      for (let step = 0; step <= 4 * limit; step++) {
        const x = step / 4;
        const orders = [small, big].filter((bucket) => {
          const direction = action === "급수" ? 1 : -1;
          const levels = [
            x,
            x + direction * rate * first,
            x + direction * (rate * first - bucket),
            x + direction * (rate * last - bucket),
            x + direction * (rate * last - small - big),
          ];
          return levels.every(
            (y) => (empty ? y >= 0 : y > 0) && (full ? y <= limit : y < limit),
          );
        });
        const actual = ranges
          .filter(
            ([, , lo, l, r, hi]) =>
              (l === "<" ? x > Number(lo) : x >= Number(lo)) &&
              (r === "<" ? x < Number(hi) : x <= Number(hi)),
          )
          .map(([, name]) => Number(name ?? 0));
        expect(actual, `${q.content} · ${x}`).toEqual(
          request === "모두"
            ? orders.length === 2
              ? [0]
              : []
            : orders.length === 1
              ? orders
              : [],
        );
      }
      for (const change of [
        q.content.replace(/0(\\le |<)y/, empty ? "0<y" : "0\\le y"),
        q.content.replace(/y(\\le |<)/, full ? "y<" : "y\\le "),
        q.content.replace(
          /(두 순서|한 가지 순서).*$/,
          water.cases
            .find((r) => r.parameters.request !== request)!
            .content.split(". ")
            .at(-1)!,
        ),
      ]) {
        if (singleton && change.includes("두 순서 모두"))
          expect(() => water.solve(change)).toThrow();
        else expect(water.solve(change)).not.toBe(q.answer);
      }
    }
    necessaryNumbers("water-orders", (n) => n === 0);
  });
});

describe("두 점의 이동과 넓이 · 심화중", () => {
  it("세 조각을 매번 직접 작은 순서로 놓고, 한 순간의 제외와 관찰의 양 끝을 확인한다", () => {
    let starts = 0,
      ends = 0,
      identical = 0;
    for (const q of family("three-areas").cases) {
      const { base, h, p, u, v } = q.parameters as Record<string, number>;
      const start =
        q.parameters.q === "같음" ? p : base - Number(q.parameters.q);
      const times = [...q.answer.matchAll(/t=(\d+)/g)].map(([, n]) =>
        Number(n),
      );
      const intervals = [...q.answer.matchAll(/(\d+)<t<(\d+)/g)].map(
        ([, a, b]) => [Number(a), Number(b)],
      );
      const middle = Number(q.answer.match(/가운데 넓이 \$(\d+)\$/)![1]);
      let t = 0;
      for (; ; t += 0.25) {
        const one = p + u * t,
          two = start + v * t;
        const areas = [one, two - one, base - two]
          .map((w) => (w * h) / 2)
          .sort((a, b) => a - b);
        const listed =
          times.includes(t) || intervals.some(([a, b]) => a < t && t < b);
        const equalGap = areas[2] - areas[1] === areas[1] - areas[0];
        const matches =
          t > 0 && areas[0] > 0 && areas[0] !== areas[1] && equalGap;
        expect(listed, `${q.content} · ${t}`).toBe(matches);
        if (matches) expect(middle).toBe(areas[1]);
        if (t === 0 && equalGap && areas[0] > 0) starts++;
        if (areas[0] === areas[2]) identical++;
        if (t > 0 && areas[0] <= 0) {
          expect(areas[0]).toBe(0);
          if (equalGap) ends++;
          break;
        }
        expect(t).toBeLessThan(2 * base);
      }
      // All equal-gap roots in these runs are on whole seconds,
      // unless the equal-gap equation holds on an entire interval.
      const from = [p, start - p, base - start];
      const change = [u, v - u, -v];
      for (const [i, slope] of change.entries())
        if (slope)
          expect(Number.isInteger((base - 3 * from[i]) / (3 * slope))).toBe(
            true,
          );
      expect(times.every((x) => x < t)).toBe(true);
      expect(intervals.every(([, b]) => b <= t)).toBe(true);
    }
    expect(Math.min(starts, ends, identical)).toBeGreaterThan(0);
    necessaryNumbers("three-areas");
  });

  it("사다리꼴에서 두 모서리의 넓이를 빼서 검산한다. 같은 넓이가 두 번이면 다른 점도 가능하다", () => {
    for (const q of family("fixed-point").cases) {
      const { a, b, h, offset, one, two } = q.parameters as Record<
        string,
        number
      >;
      const { end, mode } = q.parameters;
      const left = end === "B" ? offset : a,
        right = end === "B" ? b : offset;
      const p = end === "B" ? a : 0,
        r = end === "B" ? 0 : b;
      const pTime = mode === "P" ? one : Math.abs(p - left) / one;
      const qTime = mode === "Q" ? two : Math.abs(r - right) / two;
      const stop = Math.min(pTime, qTime),
        finish = Math.max(pTime, qTime);
      const area = (x: number, t: number) => {
        const ap = left + (p - left) * Math.min(1, t / pTime);
        const dq = right + (r - right) * Math.min(1, t / qTime);
        return ((ap + dq) * h - ap * x - dq * (h - x)) / 2;
      };
      const [m, s, same, different] = q.answer.match(/\d+/g)!.map(Number);
      expect([same, different]).toEqual([stop, finish - stop]);
      let other = 0;
      for (let x = 0.5; x < h; x += 0.5) {
        const begin = area(x, 0),
          atStop = area(x, stop),
          last = area(x, finish);
        expect(atStop).not.toBe(last);
        if (x === m) {
          for (let t = 0; t <= finish; t += 0.5)
            expect(Math.abs(area(x, t) - s) < 1e-7).toBe(t <= stop);
        } else {
          expect(begin).not.toBe(atStop);
          if ((begin - atStop) * (last - atStop) > 0) {
            const common =
              atStop +
              (Math.sign(last - atStop) *
                Math.min(Math.abs(begin - atStop), Math.abs(last - atStop))) /
                2;
            const t1 = (stop * (common - begin)) / (atStop - begin);
            const t2 =
              stop + ((finish - stop) * (common - atStop)) / (last - atStop);
            expect(t1 < stop && stop < t2 && t2 < finish).toBe(true);
            expect(area(x, t1)).toBeCloseTo(area(x, t2), 9);
            other++;
          }
        }
      }
      expect(other).toBeGreaterThan(0);
    }
    necessaryNumbers("fixed-point");
  });
});

describe("어림값과 넘친 물 · 심화상", () => {
  it("각 시간에 속력을 바꾸어 두 어림값을 재현한다. 두 기록의 기준을 따로 바꾸고 열리거나 닫힌 양 끝도 확인한다", () => {
    const f = family("rounded-distance");
    const numeral = String.raw`(?:\d+|\\frac\{\d+\}\{\d+\})`;
    const format = new RegExp(
      String.raw`^\$(${numeral})(\\le |<)t(?:(\\le |<)(${numeral}))?\$$`,
    );
    for (const q of f.cases) {
      const { a, b, x, y, firstUnit, lastUnit } = q.parameters as Record<
        string,
        number
      >;
      const { one, two } = q.parameters;
      const [, start, left, right, finish] = q.answer.match(format)!;
      const fraction = (tex: string) => {
        const [n, d = 1] = tex.match(/\d+/g)!.map(Number);
        return [n, d];
      };
      const [lo, ld] = fraction(start),
        [hi, hd] = finish ? fraction(finish) : [Infinity, 1];
      const times = Array.from({ length: 4 * (b + 60) }, (_, i) => [i, 4]);
      for (const [n, d] of [
        [lo, ld],
        [hi, hd],
      ])
        if (Number.isFinite(n))
          for (const offset of [-1, 0, 1])
            times.push([100 * n + offset, 100 * d]);
      times.push([10000, 1]);
      const round = (op: unknown) =>
        op === "반올림" ? Math.round : op === "올림" ? Math.ceil : Math.floor;
      for (const [n, d] of times) {
        const inAnswer =
          (left === "<" ? n * ld > lo * d : n * ld >= lo * d) &&
          (right === "<" ? n * hd < hi * d : n * hd <= hi * d);
        const early = n - d * a,
          late = n - d * b;
        // Use v * early * late / d as the trial quantity. Changes to either
        // rounded display now occur at integer boundaries, including ties.
        const ends = [-2, -1, 0, 1, 2]
          .flatMap((j) => [
            (x + (j * firstUnit) / 2) * late,
            (y + (j * lastUnit) / 2) * early,
          ])
          .sort((l, r) => l - r);
        const possible =
          late > 0 &&
          ends.some((v, i) =>
            [v, (v + (ends[i + 1] ?? v)) / 2].some(
              (s) =>
                s > 0 &&
                round(one)(s / (late * firstUnit)) * firstUnit === x &&
                round(two)(s / (early * lastUnit)) * lastUnit === y,
            ),
          );
        expect(possible, `${q.content} · ${n}/${d}`).toBe(inAnswer);
      }
      for (const match of q.content.matchAll(/반올림|버림|올림/g)) {
        const changed = ["반올림", "버림", "올림"].some((mode) => {
          if (mode === match[0]) return false;
          try {
            return (
              f.solve(
                q.content.slice(0, match.index) +
                  mode +
                  q.content.slice(match.index + match[0].length),
              ) !== q.answer
            );
          } catch {
            return false;
          }
        });
        expect.soft(changed, q.content).toBe(true);
      }
    }
    necessaryNumbers("rounded-distance");
  });

  it("매분 실제로 두 수조를 채우고 그릇만 비웠을 때의 양을 확인한다. 사이에 빠진 다른 해가 없는지도 조사한다", () => {
    const f = family("overflow");
    const excluded = new Set<string>();
    for (const q of f.cases) {
      const { total, capA, capB, initialA, initialB, a, b, k, d } =
        q.parameters as Record<string, number>;
      // Test each initial amount independently even when both were
      // expressed together as empty tanks or the same number of litres.
      for (const which of ["가", "나"]) {
        const cap = which === "가" ? capA : capB;
        const witness = Array.from(
          { length: Math.min(cap, 100) },
          (_, i) => i,
        ).some((level) => {
          const a = which === "가" ? level : initialA,
            b = which === "나" ? level : initialB;
          const lines = q.content.split(". ");
          lines[1] = `처음 물의 양은 가에 $${a}\\,\\mathrm{L}$, 나에 $${b}\\,\\mathrm{L}$이다`;
          try {
            return f.solve(lines.join(". ")) !== q.answer;
          } catch {
            return false;
          }
        });
        expect.soft(witness, which + q.content).toBe(true);
      }
      const ranges = q.answer.split(" 또는 ").map((part) => {
        expect(part).toMatch(/^\$(?:x=\d+|\d+\\le x\\le \d+)\$$/);
        const [lo, hi = lo] = part.match(/\d+/g)!.map(Number);
        return [lo, hi];
      });
      for (const clock of [a, b])
        for (const space of [capA - initialA, capB - initialB])
          expect(space % clock).toBe(0);
      let last = 0;
      for (let step = 0; step <= 2 * total; step++) {
        const x = step / 2;
        let first = initialA,
          second = initialB,
          collected = 0,
          before = 0;
        for (let t = 1; t <= b; t++) {
          first += x;
          second += total - x;
          collected += Math.max(0, first - capA) + Math.max(0, second - capB);
          first = Math.min(first, capA);
          second = Math.min(second, capB);
          if (t === a) {
            before = collected;
            collected = 0;
          }
        }
        const error = collected - k * before - d;
        const listed = ranges.some(([lo, hi]) => lo <= x && x <= hi);
        if (!error && (x === 0 || x === total)) {
          excluded.add(x === 0 ? "가" : "나");
          expect(q.steps.join(" ")).toContain(
            "한쪽에 물이 들어가지 않으므로 제외한다",
          );
        }
        expect(listed, `${q.content} · ${x}`).toBe(
          x > 0 && x < total && error === 0,
        );
        // Each half-unit interval has constant slope since the two
        // capacities at either clock correspond to whole-unit rates.
        expect(last * error).toBeGreaterThanOrEqual(0);
        last = error;
      }
    }
    expect(excluded).toEqual(new Set(["가", "나"]));
    necessaryNumbers("overflow");
  });
});

describe("삼각형에서 쓸고 간 넓이 · 심화상", () => {
  it("두 관측을 만족하는 초당 넓이를 직접 구성하고, 관측을 하나만 쓰면 최적의 넓이나 시각이 달라진다", () => {
    const f = family("sweep");
    for (const q of f.cases) {
      const { base, h, d, window } = q.parameters as Record<string, number>;
      const { first, last, goal } = q.parameters;
      const [value] = q.answer.match(/\d+/g)!.map(Number);
      const starts = [...q.answer.matchAll(/t=(\d+)/g)].map(([, n]) =>
        Number(n),
      );
      const ranges = [...q.answer.matchAll(/(\d+)\\le t\\le (\d+)/g)].map(
        ([, a, b]) => [Number(a), Number(b)],
      );
      const scale = d;
      const fit = (r: unknown, x: number, y: number) => {
        const [kind, n, m, s] = r as [string, number, number, number?];
        const area =
          kind === "양쪽"
            ? n * (x + y)
            : kind === "앞변"
              ? d * x + n * y
              : kind === "뒷변"
                ? n * x + d * y
                : n * x + m * y;
        return area === (s ?? m) * scale;
      };
      const total = (base * h) / 2;
      let unique = 0,
        withoutFirst = false,
        withoutLast = false;
      for (let x = 1; x < total; x++)
        for (let y = 1; x + y < total; y++) {
          const z = total - x - y;
          const one = fit(first, x, y),
            two = fit(last, y, z);
          if (!one && !two) continue;
          const timeline = [x, y, z].flatMap(
            (v) => Array(4 * d).fill(v) as number[],
          );
          const sums = [0];
          for (const part of timeline) sums.push(sums.at(-1)! + part);
          const samples = sums.slice(4 * window).map((n, i) => n - sums[i]);
          const extreme =
            goal === "최댓값" ? Math.max(...samples) : Math.min(...samples);
          const actual = samples.flatMap((n, i) =>
            n === extreme ? [i / 4] : [],
          );
          const printed = samples.flatMap((_, i) =>
            starts.includes(i / 4) ||
            ranges.some(([a, b]) => 4 * a <= i && i <= 4 * b)
              ? [i / 4]
              : [],
          );
          if (one && two) {
            expect(extreme).toBe(value * 4 * scale);
            expect(actual).toEqual(printed);
            unique++;
          } else if (
            extreme !== value * 4 * scale ||
            String(printed) !== String(actual)
          ) {
            if (two) withoutFirst = true;
            if (one) withoutLast = true;
          }
        }
      expect
        .soft([unique, withoutFirst, withoutLast], q.content)
        .toEqual([1, true, true]);
      expect(
        f.solve(
          q.content.replace(
            String(goal),
            goal === "최댓값" ? "최솟값" : "최댓값",
          ),
        ),
      ).not.toBe(q.answer);
    }
    necessaryNumbers("sweep");
  });
});

describe("네 선수의 결승선 기록 · 심화상", () => {
  it("거리의 여섯 가지 순서와 가능한 코스에서 실제 도착 시각을 계산한다. 거리 하나나 마지막 부등호만 바뀌어도 다른 답을 얻는다", () => {
    const f = family("race");
    let equality = 0;
    for (const row of f.cases) {
      const { who, op, kind, gaps } = row.parameters;
      const { number, given } = row.parameters as Record<string, number>;
      const distances = gaps as readonly number[];
      const cap = distances[2];
      const matches: string[] = [];
      let missesDirect = false,
        missesBound = false;
      for (const p of distances)
        for (const q of distances) {
          if (q === p) continue;
          const r = distances.find((x) => x !== p && x !== q)!;
          // A possible length satisfies (u+v-number)*d=u*v. Verify that
          // integer lengths through cap² cover all possibilities here.
          const [u, v] = who === "가" ? [p, q] : [q, r];
          if (u + v > number) expect((u * v) % (u + v - number)).toBe(0);
          for (let d = cap + 1; d <= cap * cap; d++) {
            // Normalize the first finish to one time unit, then reconstruct
            // each speed from the distance run by the preceding finish.
            const second = d - p,
              t2 = d / second;
            const third = (d - q) / t2,
              t3 = d / third;
            const fourth = (d - r) / t3;
            const x = d - third,
              y = d - fourth * t2,
              z = d - fourth;
            const observed: Record<string, number> = {
              선두합: p + x + z,
              둘째합: q + y,
              셋째합: x + q,
              꼴찌합: z + y + r,
              첫구간: fourth * (t2 - 1),
              둘째구간: fourth * (t3 - t2),
              처음끝: fourth * (t3 - 1),
              선두차: third - fourth,
            };
            const direct = Math.abs((who === "가" ? x : y) - number) < 1e-7;
            const extra = observed[String(kind)] - given;
            const allowed = op === "<" ? extra < -1e-7 : extra > 1e-7;
            if (!direct && allowed) missesDirect = true;
            if (direct && !allowed) missesBound = true;
            if (direct && Math.abs(extra) < 1e-7) equality++;
            if (direct && allowed) {
              expect(
                d > second && second > third && third > fourth && fourth > 0,
              ).toBe(true);
              matches.push(`$(d,p,q,r)=(${d},${p},${q},${r})$`);
            }
          }
        }
      expect(matches.join(" 또는 ")).toBe(row.answer);
      expect([missesDirect, missesBound]).toEqual([true, true]);
      expect(
        f.solve(row.content.replace(/작다|크다/, op === "<" ? "크다" : "작다")),
      ).not.toBe(row.answer);
    }
    expect(equality).toBeGreaterThan(0);
    necessaryNumbers("race");
  });
});
