import { describe, expect, it } from "vitest";
import concepts from "../../data/concept-blank/m3.json";
import lessons from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import {
  m3LayersFamilies as families,
  m3LayersAnchors as anchors,
} from "@/lib/examStudy/families/reasoning/m3Layers";
import * as middle3 from "@/lib/examStudy/families/reasoning/middle3";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";
import { displayWidth } from "@/lib/math/displayWidth";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";

const range = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const numbers = (s: string) => Array.from(s.matchAll(/\d+/g), (m) => +m[0]);
const sorted = (ns: Iterable<number>) => [...new Set(ns)].sort((a, b) => a - b);
const tuples = (rows: number[][]) =>
  rows.map((xs) => `$(${xs.join(",")})$`).join(", ");
const name = (slug: string) => `reasoning-m3-layers-${slug}`;
function family(slug: string) {
  const f = families.find((group) => group.id === name(slug));
  if (!f) throw Error(slug);
  return f;
}

it("실제 교재와 수업 대본에 함께 있는 개념만 해당 차시에 연결한다", () => {
  expect(Object.keys(anchors).sort()).toEqual(families.map((f) => f.id).sort());
  const initial = [
    ["presses", "03-03", "1", "2", "심화중"],
    ["three-zeros", "04-02", "3", "4", "심화상"],
    ["triangle-cut", "05-03", "1", "6", "심화상"],
    ["paired-samples", "07-01", "6", "7", "심화중"],
  ];
  for (const [slug, chapter, a, b, level] of initial) {
    expect(family(slug).difficulty).toBe(level);
    expect(anchors[name(slug)]).toEqual(
      [a, b].map((n) => `m3-${chapter}-c${n}`),
    );
  }
  for (const f of families) {
    expect(f.grade).toBe("중3");
    expect(f.id).toMatch(/^reasoning-m3-layers-[a-z-]+$/);
    expect([1, 2]).toContain(anchors[f.id].length);
    expect(new Set(anchors[f.id]).size).toBe(anchors[f.id].length);
    for (const id of anchors[f.id]) {
      const c = concepts.concepts.find((k) => k.id === id)!;
      expect(c.section.split("::").at(-1)).toBe(f.section);
      const lesson = lessons.find((s) => s.sectionKey === c.section)!;
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some(
          (d) =>
            d.role === "teacher" &&
            d.conceptIds.includes(id) &&
            d.markdown.includes(c.term),
        ),
      ).toBe(true);
    }
  }
});

it("기존 중삼 유형과 새 유형 사이에 수치만 다른 발문이나 같은 난도 근거를 허용하지 않는다", () => {
  const older: ReasoningFamily[] = Object.entries(middle3)
    .filter(([key]) => key !== "m3LayersFamilies")
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]));
  const shape = (text: string) =>
    text.replace(/\d+/g, "#").replace(/\s|\$/g, "");
  const prompts = new Set(
    older.flatMap((f) => f.cases.map((c) => shape(c.content))),
  );
  for (const key of ["id", "title", "insight"] as const) {
    const seen = new Set(older.map((f) => f[key]));
    for (const f of families) {
      expect(seen.has(f[key]), f[key]).toBe(false);
      seen.add(f[key]);
    }
  }
  for (const f of families) {
    for (const pattern of new Set(f.cases.map((c) => shape(c.content)))) {
      expect(prompts.has(pattern), pattern).toBe(false);
      prompts.add(pattern);
    }
  }
});

for (const f of families) {
  describe(f.title, () => {
    it("모든 조건과 답, 갈래, 순환 배치 및 변조 거부를 검증한다", () => {
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      for (const key of ["parameters", "content", "steps"] as const) {
        expect(new Set(f.cases.map((c) => stableStringify(c[key]))).size).toBe(
          n,
        );
      }
      for (const key of ["answer", "branch"] as const) {
        const counts = new Map<string, number>();
        for (const c of f.cases)
          counts.set(c[key], 1 + (counts.get(c[key]) ?? 0));
        expect(counts.size).toBeGreaterThanOrEqual(2);
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(n / 2);
      }
      const source = createReasoningFamily(f);
      const cycle = f.cases.map((_, i) => {
        const draft = source.generate(-7, i);
        const c = f.cases.find(
          (row) =>
            stableStringify(row.parameters) ===
            stableStringify(draft.parameters),
        )!;
        expect(draft.content).toBe(c.content);
        expect(verifyDraft(source, draft).errors, c.content).toEqual([]);
        const rubric = structuredClone(draft.rubric!);
        rubric.criteria[0].scoring.partial[0].condition = "바뀐 부분 점수";
        for (const edit of [
          { parameters: { ...draft.parameters, answer: draft.answer } },
          { content: draft.content.replace(/\d+/, (n) => String(+n + 1)) },
          { content: draft.content.replace(/\$[^$]+\$/, "") },
          { figureSpec: { version: 1 } },
          { answer: draft.answer + "." },
          { solution: c.steps.slice(1).join("\n") },
          { rubric },
        ])
          expect(source.verify({ ...draft, ...edit }).valid).toBe(false);
        for (const altered of [
          c.content + " 단서",
          c.content.replace(/\$[^$]+\$/, ""),
          c.content.replace(/\d+/, "9999999"),
          c.content.replace("설명하시오.", "쓰시오."),
        ])
          expect(() => f.solve(altered)).toThrow();
        expect(() => f.solve(c.content, {})).toThrow();
        return c;
      });
      expect(new Set(cycle).size).toBe(n);
      cycle.forEach((c, i) => {
        const next = cycle[(i + 1) % n];
        expect(next.branch).not.toBe(c.branch);
        expect(next.answer).not.toBe(c.answer);
      });
      const corrupt = createReasoningFamily({
        ...f,
        cases: f.cases.map((c) => ({ ...c, answer: "틀린 결론" })),
      });
      expect(corrupt.verify(corrupt.generate(0, 0)).valid).toBe(false);
    });

    it("원문과 교정본의 모든 답을 따로 풀고 수식, 조사, 지면과 해설 문체를 확인한다", () => {
      for (const c of f.cases) {
        // Includes the strict KaTeX render and all printed numerical links.
        const { corrected, changes, numericLinks } = proofreadReasoningCase(
          f,
          c,
        );
        expect(changes, c.content).toEqual([]);
        expect(numericLinks).toBeGreaterThan(0);
        expect(f.solve(c.content)).toBe(c.answer);
        expect(f.solve(corrected.content)).toBe(corrected.answer);
        expect(f.solve(c.content.replaceAll(" ", "\n"))).toBe(c.answer);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.steps.every((s) => s.endsWith("다."))).toBe(true);
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect(estimateSolutionPx(c.steps.join("\n")), c.content).toBeLessThan(
          JASEUP_MEASURED_PX.answerSolutionsFull,
        );
        expect(c.methods.length).toBeGreaterThanOrEqual(3);
        for (const m of c.methods) {
          expect(new Set(Object.values(m)).size).toBe(4);
          for (const s of Object.values(m))
            expect(displayWidth(s), s).toBeLessThan(120);
        }
        const text = [
          f.insight,
          f.title,
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap(Object.values),
        ].join("\n");
        expect(text).not.toMatch(
          /undefined|NaN|Infinity|\$\$|[?？①-⑳]|\d+\s*단계|(?:보자|하자|놓자|쓰자|합니다|해요)\.|판별식|근과 계수|이차부등식|좌표평면|미분|\\text/,
        );
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(text.replace(/\$[^$\n]+\$/g, "")).not.toMatch(/[$\\a-zA-Z\d]/);
        for (const [s] of text.matchAll(/\$[^$\n]+\$/g)) {
          expect(displayWidth(s), s).toBeLessThanOrEqual(52);
          expect(
            s.replace(
              /\\(?:overline|overrightarrow|overleftrightarrow)\{\\mathrm\{[A-Z]{2}\}\}/g,
              "",
            ),
          ).not.toMatch(/\\mathrm\{[A-Z]{2}\}/);
          expect(s.replace(/\\mathrm\{(?:[A-Z]+|cm|m|km)\}/g, "")).not.toMatch(
            /[A-Z]|\\mathrm/,
          );
        }
      }
    });
  });
}

it("각 인쇄기의 분량, 분당 장수의 합, 소요 시간, 자연수 조건을 하나씩 없애면 다른 종료 차가 생긴다", () => {
  const f = family("presses");
  for (const c of f.cases) {
    const [, sum, a, b, time] = numbers(c.content);
    expect(c.parameters).toEqual({ sum, a, b, time });
    const gap =
      Number(c.answer.match(/\d+/)![0]) *
      (c.answer.startsWith("가형") ? -1 : 1);
    const witnesses = new Set<string>(),
      actual: number[] = [];
    for (let x = 1; x <= 60; x++)
      for (let y = 1; y <= 60; y++) {
        const hours = a * y + b * x,
          delta = a * y - b * x;
        if (x + y === sum && hours === time * x * y)
          actual.push(delta / (x * y));
        if (hours === time * x * y && x + y !== sum && delta !== gap * x * y)
          witnesses.add("합");
        if (x + y !== sum) continue;
        if (hours !== time * x * y && delta !== gap * x * y)
          witnesses.add("시간");
        const otherA = x * (time * y - b),
          otherB = y * (time * x - a);
        if (
          otherA > 0 &&
          otherA % y === 0 &&
          otherA !== a * y &&
          otherA - b * x !== gap * x * y
        )
          witnesses.add("가");
        if (
          otherB > 0 &&
          otherB % x === 0 &&
          otherB !== b * x &&
          a * y - otherB !== gap * x * y
        )
          witnesses.add("나");
      }
    expect(actual).toEqual([gap]);
    expect(witnesses.size, c.content).toBe(4);
    expect(
      range(1, time * sum - 1).some((k) => {
        const l = time * sum - k;
        return (
          k % time !== 0 &&
          a * l + b * k === k * l &&
          time * (a * l - b * k) !== gap * k * l
        );
      }),
    ).toBe(true);
    const changed = c.content
      .replace(`$${a}$장을`, `$${2 * a}$장을`)
      .replace(`나형으로 $${b}$`, `나형으로 $${2 * b}$`)
      .replace(`모두 $${time}$`, `모두 $${2 * time}$`);
    expect(f.solve(changed)).toBe(
      c.answer.replace(/\d+/, String(2 * Math.abs(gap))),
    );
  }
});

it("두 식을 직접 대입해 찾은 영점 합집합을 대조하고 각 계수와 세 점 조건의 반례를 검사한다", () => {
  const f = family("three-zeros");
  function search(p: number, q: number, d: number) {
    const levels = new Map<number, Set<number>>();
    for (const x of range(-35, 48))
      for (const value of [p * x - x * x, q * x - d - x * x]) {
        // Keep complete levels. With p,q ≤ 24, d > 0, any root for
        // c ≥ -400 lies between -20 and 36. A clipped fourth root
        // would otherwise turn an excluded level into a false triple.
        if (value < -400) continue;
        const group = levels.get(value) ?? new Set<number>();
        group.add(x);
        levels.set(value, group);
      }
    return [...levels]
      .filter(([, set]) => set.size === 3)
      .sort(([i], [j]) => i - j)
      .map(([level, set]) => `$c=${level}$일 때 $(${sorted(set).join(",")})$`);
  }
  for (const c of f.cases) {
    const [, p, , q, d] = numbers(c.content);
    expect(c.parameters).toEqual({ p, q, d });
    // A contact is on an integral axis in this collection. A shared
    // root must solve (q-p)x=d. There are no other candidate levels.
    const shared = d / (q - p);
    expect([p / 2, q / 2, shared].every(Number.isInteger)).toBe(true);
    expect(Math.min(p * shared - shared ** 2, (q * q) / 4 - d)).toBeGreaterThan(
      -400,
    );
    expect(
      Number.isInteger(Math.sqrt(Math.abs((q * q) / 4 - d - (p * p) / 4))),
    ).toBe(true);
    const rows = search(p, q, d);
    expect(rows.join(", ")).toBe(c.answer);
    for (const i of range(0, 2)) {
      const changed = range(1, 80).some((k) => {
        const values = [p, q, d];
        values[i] = k;
        if (values[0] >= values[1] || values[1] > 24) return false;
        return search(values[0], values[1], values[2]).some(
          (record) => !rows.includes(record),
        );
      });
      expect(changed, `${i} ${c.content}`).toBe(true);
    }
    // At the higher vertex level either a lone contact or two contacts
    // remain. Removing the cardinality condition would admit this value.
    const threshold = Math.max((p * p) / 4, (q * q) / 4 - d);
    expect(rows.every((row) => !row.startsWith(`$c=${threshold}$`))).toBe(true);
    expect(() =>
      f.solve(c.content.replace("꼭 세 개", "적어도 세 개")),
    ).toThrow();
  }
});

it("삼각형을 수직으로 잘라 남는 삼각형과 사다리꼴의 넓이를 대조하고 각 조건만 바꾼 다른 위치를 만든다", () => {
  const f = family("triangle-cut");
  function cuts(n: number, b: number, c: number, ratio: number) {
    const foot = (n * c) / (b + c),
      height = b * foot;
    const edge = (x: number) => Math.min(b * x, c * (n - x));
    const area = (x: number) =>
      x <= foot ? x * edge(x) : foot * height + (x - foot) * (height + edge(x));
    return [ratio, 1 - ratio].map((part) => {
      let low = 0,
        high = n;
      for (let i = 0; i < 60; i++) {
        const mid = (low + high) / 2;
        if (area(mid) < n * height * part) low = mid;
        else high = mid;
      }
      expect(area(high) / (n * height)).toBeCloseTo(part, 9);
      return [high, edge(high)];
    });
  }
  for (const c of f.cases) {
    const [n, p, q, s, t, u, v] = numbers(c.content);
    expect(c.parameters).toEqual({
      base: n,
      tanB: [p, q],
      tanC: [s, t],
      areas: [u, v],
    });
    const b = p / q,
      d = s / t,
      k = u / (u + v),
      values = cuts(n, b, d, k);
    values
      .flat()
      .forEach((x, i) => expect(x).toBeCloseTo(numbers(c.answer)[i], 8));
    expect(numbers(c.answer)).toHaveLength(4);
    for (const replacement of [
      cuts(n + 1, b, d, k),
      cuts(n, b + 1, d, k),
      cuts(n, b, d + 1, k),
      cuts(n, b, d, k / 2),
    ]) {
      expect(
        replacement
          .flat()
          .some((x, i) => Math.abs(x - values.flat()[i]) > 1e-6),
      ).toBe(true);
    }
    const twice = c.content.replace(`=${n}$`, `=${n * 2}$`);
    expect(f.solve(twice)).toBe(
      tuples(values.map((row) => row.map((x) => Math.round(2 * x)))),
    );
    expect(() => f.solve(c.content.replace("순서 없이 ", ""))).toThrow();
  }
});

it("두 자료의 각 표준편차와 전체 평균 및 표준편차를 원자료로 확인하고 하나씩 다른 실제 자료를 만든다", () => {
  const f = family("paired-samples");
  const avg = (values: number[]) =>
    values.reduce((a, b) => a + b, 0) / values.length;
  const sd = (values: number[]) =>
    Math.sqrt(avg(values.map((x) => (x - avg(values)) ** 2)));
  const facts = (row: number[]) => [
    sd(row.slice(0, 2)),
    sd(row.slice(2)),
    avg(row),
    sd(row),
  ];
  for (const c of f.cases) {
    const [a, b, m, s] = numbers(c.content);
    expect(c.parameters).toEqual({ a, b, mean: m, sd: s });
    const rows = range(m - 2 * s, m + 2 * s).flatMap((x) => {
      const y = 2 * m - x - a - b;
      const row = [x, x + 2 * a, y, y + 2 * b];
      return sd(row) === s ? [row] : [];
    });
    expect(c.answer.startsWith(tuples(rows) + "이고")).toBe(true);
    for (const row of rows) {
      expect(facts(row)).toEqual([a, b, m, s]);
      expect(c.answer.endsWith("있다.")).toBe(new Set(row).size < 4);
    }
    const alt = (p: number, q: number, mean: number, spread: number) => {
      const gap = Math.sqrt(spread * spread - (p * p + q * q) / 2);
      return [mean - gap - p, mean - gap + p, mean + gap - q, mean + gap + q];
    };
    [
      alt(a / 2, b, m, s),
      alt(a, b / 2, m, s),
      alt(a, b, m + 1, s),
      alt(a, b, m, s + 1),
    ].forEach((row, i) => {
      facts(row).forEach((v, j) => {
        if (i === j) expect(v).not.toBeCloseTo([a, b, m, s][j]);
        else expect(v).toBeCloseTo([a, b, m, s][j], 8);
      });
    });
    expect(
      f.solve(c.content.replace(`평균은 $${m}$`, `평균은 $${m + 1}$`)),
    ).toContain(tuples(rows.map((row) => row.map((x) => x + 1))));
  }
});
