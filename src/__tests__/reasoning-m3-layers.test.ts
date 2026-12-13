import { describe, expect, it } from "vitest";
import concepts from "../../data/concept-blank/m3.json";
import lessons from "@/lib/textbook/scripts/m3.json";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { stableStringify } from "@/lib/examStudy/identity";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { reasoningJosa } from "@/lib/examStudy/families/reasoning/reasoningJosa";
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
        if (!("scoring" in rubric.criteria[0])) {
          throw new Error("revision 2 rubric expected");
        }
        rubric.criteria[0].scoring.partial[0].condition = "바뀐 부분 점수";
        for (const edit of [
          { parameters: { ...draft.parameters, answer: draft.answer } },
          { content: draft.content.replace(/\$[^$]+\$/, "") },
          { figureSpec: { version: 1 } },
          { answer: draft.answer + "." },
          { solution: c.steps.slice(1).join("\n") },
          { rubric },
        ])
          expect(source.verify({ ...draft, ...edit }).valid).toBe(false);
        for (const match of draft.content.matchAll(/\d+/g)) {
          const token = match[0],
            start = match.index!;
          const content =
            draft.content.slice(0, start) +
            (Number(token) + 1) +
            draft.content.slice(start + token.length);
          expect(source.verify({ ...draft, content }).valid, content).toBe(
            false,
          );
        }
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
        for (const [, span] of text.matchAll(
          /(\$[^$\n]+\$(?:과|와|으로|로))(?=도(?![가-힣]))/g,
        )) {
          expect(reasoningJosa(span)).toBe(span);
        }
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

it("각 인쇄기의 분량, 분당 장수의 합이나 차, 걸린 시간, 자연수 조건마다 다른 종료 차를 확인한다", () => {
  const f = family("presses");
  for (const c of f.cases) {
    const [, given, a, b, time] = numbers(c.content);
    const sum = c.content.includes("자연수");
    expect(c.parameters).toEqual(
      sum ? { sum: given, a, b, time } : { difference: given, a, b, time },
    );
    const gap =
      Number(c.answer.match(/\d+/)![0]) *
      (c.answer.startsWith("가형") ? -1 : 1);
    const witnesses = new Set<string>(),
      actual: number[] = [];
    for (let x = 1; x <= 60; x++)
      for (let y = 1; y <= 60; y++) {
        const hours = a * y + b * x,
          delta = a * y - b * x;
        const relation = sum ? x + y : x - y;
        if (relation <= 0) continue;
        if (relation === given && hours === time * x * y)
          actual.push(delta / (x * y));
        if (
          hours === time * x * y &&
          relation !== given &&
          delta !== gap * x * y
        )
          witnesses.add(sum ? "합" : "차");
        if (relation !== given) continue;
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
    if (sum)
      expect(
        range(1, time * given - 1).some((k) => {
          const l = time * given - k;
          return (
            k % time !== 0 &&
            a * l + b * k === k * l &&
            time * (a * l - b * k) !== gap * k * l
          );
        }),
      ).toBe(true);
    else expect(() => f.solve(c.content.replace("많다.", "적다."))).toThrow();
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
    // Doubling the roots of both polynomials scales the common level by four.
    const scaled = c.content
      .replace(`-${p}x`, `-${2 * p}x`)
      .replace(`-${q}x+c+${d}`, `-${2 * q}x+c+${4 * d}`);
    expect(f.solve(scaled)).toBe(
      rows
        .map((row) =>
          row.replace(/(c=)?(-?\d+)/g, (_, level, v) =>
            level ? `c=${4 * Number(v)}` : String(2 * Number(v)),
          ),
        )
        .join(", "),
    );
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
    expect(f.solve(c.content.replace(`$${u}:${v}$`, `$${v}:${u}$`))).toBe(
      c.answer,
    );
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

it("실제 비행 시각에서 두 공의 높이를 비교하고 시간의 양 끝과 네 단서를 확인한다", () => {
  const f = family("air-time");
  for (const c of f.cases) {
    const [, , speed, , , height, gap, overlap] = numbers(c.content);
    expect(c.parameters).toEqual({ speed, height, gap, overlap });
    const redSpeeds = range(1, 200).filter((v) =>
      range(1, 40).some(
        (x) =>
          v * x - 5 * x * x === height &&
          v * (x + gap) - 5 * (x + gap) ** 2 === height,
      ),
    );
    expect(redSpeeds).toHaveLength(1);
    const [red] = redSpeeds;
    const [lo, hi] = Array.from(c.answer.matchAll(/-?\d+/g), (m) => +m[0]);
    const whole = c.answer.includes("\\le");
    // On these flights all crossings are integral, so each half-second
    // block lies on just one side of each threshold for the sampled d.
    const above = (v: number, t: number) => t * (v - 5 * t) >= height;
    for (const i of range(-80, 80)) {
      const d = i / 2;
      let duration = 0;
      for (let t = 0.25; t < 40; t += 0.5)
        if (above(red, t) && above(speed, t - d)) duration += 0.5;
      expect(duration === overlap).toBe(
        d === lo || d === hi || (whole && lo < d && d < hi),
      );
    }
    if (height * 4 <= 999) {
      const scaled = c.content
        .replace(`(${speed}t`, `(${speed * 2}t`)
        .replace(`높이 $${height}`, `높이 $${4 * height}`)
        .replace(`차는 $${gap}`, `차는 $${gap * 2}`)
        .replace(`시간은 $${overlap}`, `시간은 $${overlap * 2}`);
      expect(f.solve(scaled)).toBe(
        whole
          ? `$${2 * lo}\\le d\\le ${2 * hi}$`
          : `$d=${2 * lo}$ 또는 $d=${2 * hi}$`,
      );
    }
    // Alter one datum at a time. Construct a launch giving exactly the
    // specified overlap, then check the two heights at its four endpoints.
    for (const [v, h, g, l] of [
      [speed + 5, height, gap, overlap],
      [speed, height - 5, gap, overlap],
      [speed, height, gap + 1, overlap],
      [speed, height, gap, overlap / 2],
    ]) {
      const a = (Math.sqrt(g * g + (4 * h) / 5) - g) / 2,
        b = a + g,
        s = (v + Math.sqrt(v * v - 20 * h)) / 10,
        r = v / 5 - s;
      const vr = 5 * (a + b);
      for (const t of [a, b]) expect(t * (vr - 5 * t)).toBeCloseTo(h);
      for (const t of [r, s]) expect(t * (v - 5 * t)).toBeCloseTo(h);
      const trials = [a + l - s, b - l - r];
      for (const d of trials)
        expect(Math.min(b, s + d) - Math.max(a, r + d)).toBeCloseTo(l);
      expect(
        trials.some(
          (d) =>
            d < lo - 1e-8 ||
            d > hi + 1e-8 ||
            (!whole && Math.min(Math.abs(lo - d), Math.abs(hi - d)) > 1e-8),
        ),
      ).toBe(true);
    }
    expect(() =>
      f.solve(c.content.replace("모두 이 높이 이상", "하나만 이 높이 이상")),
    ).toThrow();
  }
});

it("꼭짓점과 절편의 부호, 절댓값의 두 방향을 모두 복원하고 단서별로 다른 계수를 만든다", () => {
  const f = family("vertex-readings");
  function candidates(
    p: number,
    q: number,
    x: number,
    k: number,
    opposite = true,
  ) {
    return [k, 1 / k]
      .map((factor) => {
        const multiplier = opposite ? -factor : factor;
        const a = (q * (multiplier - 1)) / ((x - p) ** 2 - multiplier * p * p);
        return [a, -2 * p * a, q + p * p * a];
      })
      .filter(([a]) => Number.isFinite(a))
      .sort(([a], [b]) => a - b);
  }
  for (const c of f.cases) {
    const [, p, q, x, k] = numbers(c.content);
    const opposite = c.content.includes("서로 반대이다");
    expect(c.parameters).toEqual({ vertex: [p, q], x, k, opposite });
    const rows = candidates(p, q, x, k, opposite).map((row) =>
      row.map(Math.round),
    );
    expect(c.answer).toBe(tuples(rows));
    for (const [a, b, z] of rows) {
      const v = a * x * x + b * x + z;
      expect(a * p * p + b * p + z).toBe(q);
      expect(2 * p * a + b).toBe(0);
      expect(v * z !== 0 && v * z < 0 === opposite).toBe(true);
      expect(Math.max(Math.abs(v), Math.abs(z))).toBe(
        k * Math.min(Math.abs(v), Math.abs(z)),
      );
    }
    for (const [i, j, t, r, sign] of [
      [p + 2, q, x, k, Number(opposite)],
      [p, q + 1, x, k, Number(opposite)],
      [p, q, x + 3 === 2 * p ? x + 4 : x + 3, k, Number(opposite)],
      [p, q, x, k + 1, Number(opposite)],
      [p, q, x, k, Number(!opposite)],
    ]) {
      // If a shifted point has the same height by symmetry, shift it again.
      const axis = t === 2 * i ? i + 1 : i;
      const alt = candidates(axis, j, t, r, !!sign);
      expect(
        alt.some(([a, b, z]) => {
          const value = a * t * t + b * t + z;
          return (
            value * z < 0 === !!sign &&
            Math.abs(
              Math.max(Math.abs(value), Math.abs(z)) -
                r * Math.min(Math.abs(value), Math.abs(z)),
            ) < 1e-6 &&
            rows.every(
              ([u, v, w]) =>
                Math.abs(u - a) + Math.abs(v - b) + Math.abs(w - z) > 1e-6,
            )
          );
        }),
      ).toBe(true);
    }
    const doubled = c.content.replace(`$(${p},${q})$`, `$(${p},${2 * q})$`);
    expect(f.solve(doubled)).toBe(
      tuples(rows.map((row) => row.map((v) => 2 * v))),
    );
  }
});

it("두 대각선의 중점에서 실제 재는 거리와 넓이를 대조하고 하나씩 다른 평행사변형을 만든다", () => {
  const f = family("parallelogram");
  const measures = (a: number, b: number, s: number) => [
    2 * (a + b),
    a * b * s,
    ((a + b) * s) / 2,
  ];
  for (const c of f.cases) {
    const [perimeter, area, distance] = numbers(c.content);
    expect(c.parameters).toEqual({ perimeter, area, distance });
    const [a, b] = numbers(c.answer),
      sum = a + b,
      product = a * b,
      sine = area / product;
    expect(sine).toBeGreaterThan(0);
    expect(sine).toBeLessThanOrEqual(1);
    expect(measures(a, b, sine)).toEqual([perimeter, area, distance]);
    expect(c.answer.includes("마름모이지만")).toBe(a === b);
    expect(c.answer.includes("직사각형이지만")).toBe(product === area);
    if (area * 4 <= 999) {
      const similar = c.content
        .replace(`둘레는 $${perimeter}$`, `둘레는 $${2 * perimeter}$`)
        .replace(`넓이는 $${area}$`, `넓이는 $${4 * area}$`)
        .replace(`합은 $${distance}$`, `합은 $${2 * distance}$`);
      const result = f.solve(similar);
      expect(numbers(result)).toEqual([2 * a, 2 * b]);
      expect(result.split("이고")[1]).toBe(c.answer.split("이고")[1]);
    }
    // Increase the sum and product together, vary only the product, and
    // finally trade product for sine with both perimeter and area fixed.
    const edge = sum - Math.sqrt(sum * sum - 2 * product);
    const shorter = a === b ? a - 0.5 : sum / 2,
      longer = sum - shorter;
    const altSine = area / (shorter * longer);
    expect(altSine).toBeLessThanOrEqual(1);
    [
      measures(edge, 2 * sum - edge, sine / 2),
      measures(shorter, longer, sine),
      measures(shorter, longer, altSine),
    ].forEach((facts, i) => {
      facts.forEach((v, j) => {
        if (i === j) expect(v).not.toBeCloseTo([perimeter, area, distance][j]);
        else expect(v).toBeCloseTo([perimeter, area, distance][j], 8);
      });
    });
    // Dropping the midpoint lets the same distance sum occur away from
    // the centre of the other shape, at this fraction along a diagonal.
    const fraction = distance / (sum * altSine);
    expect(fraction).toBeGreaterThan(0);
    expect(fraction).toBeLessThan(1);
    expect(fraction).not.toBeCloseTo(0.5, 9);
    expect(() =>
      f.solve(c.content.replace("두 대각선의 교점", "임의의 점")),
    ).toThrow();
  }
});

it("기준 이상인 개수의 상한과 가능한 최솟값을 실제 정수 자료로 검사하고 각 단서를 뺀 반례를 만든다", () => {
  const f = family("upper-count");
  // The least sum of squares at a fixed sum occurs at adjacent integers:
  // replacing x,y with x+1,y-1 saves 2(y-x-1) whenever y-x>1.
  const least = (n: number, sum: number) => {
    const q = Math.floor(sum / n),
      r = sum - n * q;
    return (n - r) * q * q + r * (q + 1) ** 2;
  };
  for (const c of f.cases) {
    const [n, m, v, bound] = numbers(c.content);
    expect(c.parameters).toEqual({ n, mean: m, variance: v, lower: bound });
    const t = bound - m,
      ss = n * v;
    const k = range(1, n - 1)
      .filter((i) => i * t * t + least(n - i, -i * t) <= ss)
      .at(-1)!;
    const msize = n - k;
    expect(
      (k - 1) * t * t + (t + 1) ** 2 + least(msize, -k * t - 1),
    ).toBeGreaterThan(ss);
    const witnesses: number[][] = [];
    function fill(row: number[], sum: number, squares: number) {
      const left = msize - row.length;
      if (!left) {
        if (!sum && !squares) witnesses.push([...row, ...Array(k).fill(t)]);
        return;
      }
      if (least(left, sum) > squares) return;
      const start = row.at(-1) ?? -Math.floor(Math.sqrt(squares));
      for (let x = start; x < t && left * x <= sum; x++)
        fill([...row, x], sum - x, squares - x * x);
    }
    fill([], -k * t, ss - k * t * t);
    const minima = sorted(witnesses.map((row) => row[0] + m));
    expect(numbers(c.answer)).toEqual([k, ...minima]);
    for (const row of witnesses) {
      expect(row).toHaveLength(n);
      expect(row.reduce((a, b) => a + b, 0)).toBe(0);
      expect(row.reduce((a, b) => a + b * b, 0)).toBe(ss);
      expect(row.filter((d) => d >= t)).toHaveLength(k);
    }
    const w = witnesses[0];
    // Remove n, the mean, the variance, and the threshold in turn.
    expect([...w, ...w].filter((d) => d >= t)).toHaveLength(2 * k);
    expect(w.map((d) => d + t - w[0]).filter((d) => d >= t)).toHaveLength(n);
    const different = [-(n - 1) * t, ...Array<number>(n - 1).fill(t)];
    expect(different.reduce((a, b) => a + b, 0)).toBe(0);
    expect(different.filter((d) => d >= t).length).toBeGreaterThan(k);
    expect(w.filter((d) => d >= t + 1)).toHaveLength(0);
    // Reflect three smaller entries around their own mean to retain
    // both moments but introduce a previously impossible fractional min.
    const extra = witnesses.some((row) => {
      for (let i = 0; i < msize - 2; i++)
        for (let j = i + 1; j < msize - 1; j++)
          for (let l = j + 1; l < msize; l++) {
            const centre = (row[i] + row[j] + row[l]) / 3;
            const alt = row.map((x, h) =>
              [i, j, l].includes(h) ? 2 * centre - x : x,
            );
            if (
              Number.isInteger(Math.min(...alt)) ||
              alt.filter((d) => d >= t).length !== k
            )
              continue;
            expect(alt.reduce((a, b) => a + b, 0)).toBeCloseTo(0);
            expect(alt.reduce((a, b) => a + b * b, 0)).toBeCloseTo(ss);
            return true;
          }
      return false;
    });
    expect(extra).toBe(true);
    const shifted = c.content
      .replace(`평균은 $${m}$`, `평균은 $${m + 1}$`)
      .replace(`$${bound}$ 이상`, `$${bound + 1}$ 이상`);
    expect(numbers(f.solve(shifted))).toEqual([k, ...minima.map((x) => x + 1)]);
  }
});

it("홀수와 짝수 두 쌍을 원래 네 수로 세고 합, 두 곱, 각 연속 조건을 없앤 반례를 찾는다", () => {
  const f = family("neighbour-pairs");
  // Negative consecutive odds also work. Here their product is 3,
  // the even product is 80 and their sum is 14.
  const example = f.cases[0].content
    .replace(/합이 \$\d+\$/, "합이 $14$")
    .replace(/\$\d+\$배/, "$2$배")
    .replace(/더하면 \$\d+\$/, "더하면 $163$");
  expect(f.solve(example)).toBe("$(-3,8)$");
  for (const c of f.cases) {
    const [total, w, score] = numbers(c.content);
    expect(c.parameters).toEqual({ total, w, score });
    const values: number[][] = [];
    const lost = new Set<string>();
    const test = (a: number, b: number, i: number, j: number) => {
      const valid = a * (a + i) + w * b * (b + j) === score;
      const fullSum = 2 * a + i + 2 * b + j === total;
      if (valid && fullSum && i === 2 && j === 2) values.push([a, b]);
      if (valid && !fullSum && i === 2 && j === 2) lost.add("합");
      if (!valid && fullSum && i === 2 && j === 2) lost.add("곱");
      if (valid && fullSum && i !== 2) lost.add("홀수의 차");
      if (valid && fullSum && j !== 2) lost.add("짝수의 차");
    };
    // Both adjacent products are nonnegative except (-1)×1, so this
    // window contains every solution to the original conditions.
    for (let a = -41; a <= 41; a += 2)
      for (let b = -40; b <= 40; b += 2) test(a, b, 2, 2);
    expect(c.answer).toBe(tuples(values.sort((a, b) => a[1] - b[1])));
    for (let a = -99; a < 100; a += 2)
      for (let gap = 6; gap < 96; gap += 4) {
        const b = (total - gap - 2) / 2 - a;
        if (b % 2 === 0) {
          test(a, b, gap, 2);
          test(a, b, 2, gap);
        }
      }
    expect(lost.size, c.content).toBe(4);
    // Keeping -1,1 for the odd pair and the fixed sum forces a different
    // positive multiplier and hence a different pair of minima.
    const b = total / 2 - 1,
      other = (score + 1) / (b * (b + 2));
    expect(b % 2).toBe(0);
    expect(other).not.toBe(w);
    expect(-1 + other * b * (b + 2)).toBeCloseTo(score);
    expect(() =>
      f.solve(c.content.replace("연속하는 두 홀수", "서로 다른 두 홀수")),
    ).toThrow();
  }
});

it("세 계수의 절댓값과 방향, 축 위치, 함숫값을 하나씩 바꾸어 가능한 그래프를 다시 찾는다", () => {
  const f = family("coefficient-signs");
  function trials(ms: number[], up: boolean, left: boolean, value: number) {
    const rows: number[][] = [];
    for (const x of ms)
      for (const y of ms)
        for (const z of ms) {
          if (new Set([x, y, z]).size !== 3) continue;
          const a = up ? x : -x,
            b = up === left ? y : -y;
          for (const k of [z, -z])
            if (a - b + k === value) rows.push([a, b, k]);
        }
    return rows.sort(([a, b], [d, e]) => a - d || b - e);
  }
  for (const c of f.cases) {
    const [r, s, t] = numbers(c.content).slice(1, 4),
      magnitudes = [r, s, t];
    const value = +c.content.match(/함숫값은 \$(-?\d+)\$/)![1],
      up = c.content.includes("아래로");
    expect(c.parameters).toEqual({ magnitudes, up, value });
    const full = trials(magnitudes, up, true, value);
    expect(c.answer).toBe(tuples(full));
    expect(trials(magnitudes, !up, true, value).length).toBeGreaterThan(0);
    expect(trials(magnitudes, up, false, value).length).toBeGreaterThan(0);
    expect(
      range(-40, 40).some(
        (y) => y !== value && trials(magnitudes, up, true, y).length,
      ),
    ).toBe(true);
    for (const i of range(0, 2)) {
      const alternative = range(1, 60).find(
        (n) =>
          !magnitudes.includes(n) &&
          trials(
            magnitudes.map((x, j) => (i === j ? n : x)),
            up,
            true,
            value,
          ).length,
      );
      expect(alternative).toBeDefined();
      const changed = c.content.replace(
        `$${magnitudes[i]}$`,
        `$${alternative}$`,
      );
      expect(f.solve(changed)).not.toBe(c.answer);
    }
    const reversed = c.content.replace(
      `$${r}$, $${s}$, $${t}$`,
      `$${t}$, $${s}$, $${r}$`,
    );
    expect(f.solve(reversed)).toBe(c.answer);
    expect(() => f.solve(c.content.replace("왼쪽", "오른쪽"))).toThrow();
  }
});

it("둘로 갈린 각의 양쪽 배치에서 실제 높이와 밑변의 비 및 전체 넓이를 검산한다", () => {
  const f = family("split-angle");
  const sine = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
  function shapes(p: number, q: number, gap: number, a: number, b: number) {
    return [
      [a, b],
      [b, a],
    ]
      .flatMap(([left, right]) => {
        const rate = (p * sine(right)) / (q * sine(left));
        if (rate < 1 + 1e-8) return [];
        const y = gap / (rate - 1),
          x = gap + y;
        const height = x * sine(left),
          other = y * sine(right);
        expect(height / other).toBeCloseTo(p / q);
        expect(x - y).toBeCloseTo(gap);
        const area = (x * y * sine(180 - left - right)) / 2;
        const cevi = (2 * area) / (height + other);
        const projection = x * sine(90 - left);
        const base = Math.hypot(
          projection - y * sine(90 - right),
          height + other,
        );
        expect(Math.hypot(height, projection - cevi) / base).toBeCloseTo(
          p / (p + q),
        );
        return [[x, y, area / Math.sqrt(3)]];
      })
      .sort(([a], [b]) => a - b);
  }
  for (const c of f.cases) {
    const [p, q, a, b, difference] = numbers(c.content);
    expect(c.parameters).toEqual({ p, q, difference });
    const rows = shapes(p, q, difference, a, b);
    expect(c.answer).toBe(
      rows
        .map(
          ([x, y, z]) =>
            `$(${Math.round(x)},${Math.round(y)},${Math.round(z)}\\sqrt{3})$`,
        )
        .join(", "),
    );
    const similar = c.content.replace(
      `$${difference}$만큼`,
      `$${difference * 2}$만큼`,
    );
    expect(f.solve(similar)).toBe(
      rows
        .map(
          ([x, y, z]) =>
            `$(${Math.round(2 * x)},${Math.round(2 * y)},${Math.round(4 * z)}\\sqrt{3})$`,
        )
        .join(", "),
    );
    for (const alt of [
      shapes(p + 1, q, difference, a, b),
      shapes(p, q + 1, difference, a, b),
      shapes(p, q, difference + 1, a, b),
      shapes(p, q, difference, 45, b),
      shapes(p, q, difference, a, 60),
    ]) {
      expect(
        alt.some((row) =>
          rows.every((original) =>
            row.some((x, j) => Math.abs(x - original[j]) > 1e-7),
          ),
        ),
      ).toBe(true);
    }
    expect(() => f.solve(c.content.replace("순서 없이 ", ""))).toThrow();
  }
});

it("같은 자리의 합을 실제 자료로 검산하고 원래와 바뀐 자료의 평균과 표준편차 각각의 영향을 확인한다", () => {
  const f = family("changed-values");
  const summary = (xs: number[]) => {
    const avg = xs.reduce((a, b) => a + b, 0) / xs.length;
    return [
      avg,
      Math.sqrt(xs.reduce((s, x) => s + (x - avg) ** 2, 0) / xs.length),
    ];
  };
  function check(m: number, r: number, n: number, t: number) {
    const data = [m - r * Math.sqrt(2), m, m, m + r * Math.sqrt(2)];
    return [-t / r, t / r].flatMap((a) => {
      if (a === 1) return [];
      const p = (n - a * m) / (1 - a),
        transformed = data.map((x) => a * (x - p) + p);
      [...summary(data), ...summary(transformed)].forEach((v, i) =>
        expect(v).toBeCloseTo([m, r, n, t][i]),
      );
      const s = summary(data.map((x, i) => x + transformed[i]))[1];
      return [[a, p, s]];
    });
  }
  for (const c of f.cases) {
    const [mean, sd, newMean, newSd] = numbers(c.content);
    expect(c.parameters).toEqual({ mean, sd, newMean, newSd });
    const values = [mean, sd, newMean, newSd] as const;
    const rows = check(...values);
    expect(c.answer).toBe(tuples(rows.map((row) => row.map(Math.round))));
    const shifted = c.content
      .replace(`평균이 $${mean}$`, `평균이 $${mean + 1}$`)
      .replace(`평균은 $${newMean}$`, `평균은 $${newMean + 1}$`);
    expect(f.solve(shifted)).toBe(
      tuples(rows.map(([a, p, s]) => [a, p + 1, s].map(Math.round))),
    );
    for (const i of range(0, 3)) {
      const [m, r, n, t] = values.map((x, j) => x + Number(i === j));
      const alt = check(m, r, n, t);
      expect(
        alt.some((row) =>
          rows.every((original) =>
            row.some((x, j) => Math.abs(x - original[j]) > 1e-7),
          ),
        ),
      ).toBe(true);
    }
    expect(() =>
      f.solve(c.content.replace("같은 자리끼리", "서로 다른 자리끼리")),
    ).toThrow();
  }
});

it("네 차시 모두 심화중과 심화상을 두 유형씩 제공한다", () => {
  expect(families).toHaveLength(16);
  for (const chapter of ["03-03", "04-02", "05-03", "07-01"]) {
    const groups = families.filter((f) =>
      anchors[f.id].every((id) => id.startsWith(`m3-${chapter}-c`)),
    );
    expect(groups).toHaveLength(4);
    for (const level of ["심화중", "심화상"]) {
      const matching = groups.filter((f) => f.difficulty === level);
      expect(matching).toHaveLength(2);
      expect(matching.flatMap((f) => f.cases).length).toBeGreaterThanOrEqual(
        24,
      );
    }
  }
});

it("종이의 두 방향을 따로 재어 실수 시각을 찾고 가로, 세로, 속력, 시간 차와 양수 조건의 영향을 확인한다", () => {
  const f = family("moving-sheets");
  function photos(w: number, h: number, gap: number, speed = 1) {
    const span = (length: number, t: number) =>
      Math.max(0, length - Math.abs(length - speed * t));
    const area = (t: number) => span(w, t) * span(h, t);
    const peak = Math.min(w, h) / speed;
    let low = Math.max(0, peak - gap),
      high = Math.min(peak, 2 * peak - gap);
    expect(area(low)).toBeLessThan(area(low + gap));
    expect(area(high)).toBeGreaterThan(area(high + gap));
    // The two positive areas move in opposite directions on this interval.
    for (let i = 0; i < 60; i++) {
      const mid = (low + high) / 2;
      if (area(mid) < area(mid + gap)) low = mid;
      else high = mid;
    }
    expect(area(high)).toBeCloseTo(area(high + gap), 8);
    expect(area(high)).toBeGreaterThan(0);
    expect(area(2 * peak)).toBe(0);
    expect(area(2 * peak + gap)).toBe(0);
    return [high, high + gap, area(high)];
  }
  for (const c of f.cases) {
    const [width, height, speed, gap] = numbers(c.content);
    expect(c.parameters).toEqual({ width, height, gap });
    const row = photos(width, height, gap, speed);
    const [x, y, area] = row.map(Math.round);
    expect(numbers(c.answer)).toEqual([x, y, area, 2]);
    row.forEach((v, i) => expect(v).toBeCloseTo([x, y, area][i], 8));
    for (const alt of [
      photos(width + 1, height, gap),
      photos(width, width + 1, gap),
      photos(width, height, gap / 2),
      photos(width, height, gap, speed / 2),
    ])
      expect(alt.some((v, i) => Math.abs(v - row[i]) > 1e-6)).toBe(true);
    const doubled = c.content
      .replace(`가로 $${width}`, `가로 $${2 * width}`)
      .replace(`세로 $${height}`, `세로 $${2 * height}`)
      .replace(`$${gap}$초`, `$${2 * gap}$초`);
    expect(numbers(f.solve(doubled))).toEqual([2 * x, 2 * y, 4 * area, 2]);
    expect(() => f.solve(c.content.replace("같은 양수인", "같은"))).toThrow();
  }
});

it("함숫값의 순위를 실수 구간 양 끝과 내부에서 세며 다섯 단서 및 동점 처리마다 반례가 있다", () => {
  const f = family("ranked-inputs");
  function matches(
    n: number,
    r: number,
    l: number,
    s: number,
    g: number,
    k: number,
    once = false,
  ) {
    const heights = range(1, n).map((x) => (x - k / 2) ** 2);
    const all = once ? [...new Set(heights)] : heights;
    return (
      all.filter((y) => y < heights[r - 1]).length === l &&
      all.filter((y) => y > heights[s - 1]).length === g
    );
  }
  for (const c of f.cases) {
    const [, , n, r, less, s, greater] = numbers(c.content);
    expect(c.parameters).toEqual({ n, r, less, s, greater });
    const [lo, hi] = numbers(c.answer),
      [p, q] = c.answer.split("k");
    const inAnswer = (k: number) =>
      hi === undefined
        ? k === lo
        : (k > lo || (k === lo && p.includes("\\le"))) &&
          (k < hi || (k === hi && q.includes("\\le")));
    // Comparisons can change only at integer sums of two input values.
    const probes = [-1000, ...range(0, 8 * (n + 3)).map((i) => i / 4), 1000];
    for (const k of probes)
      expect(matches(n, r, less, s, greater, k)).toBe(inAnswer(k));
    const outside = probes.filter((k) => !inAnswer(k));
    const values = [n, r, less, s, greater];
    for (const i of range(0, 4)) {
      expect(
        range(1, n + 3).some((z) => {
          const [size, a, u, b, v] = values.map((x, j) => (i === j ? z : x));
          return (
            a <= size &&
            b <= size &&
            a !== b &&
            outside.some((k) => matches(size, a, u, b, v, k))
          );
        }),
        c.content,
      ).toBe(true);
    }
    expect(outside.some((k) => matches(n, r, less, s, greater, k, true))).toBe(
      true,
    );
    // Reflect the domain around its centre. The ranks stay the same,
    // while k becomes 2(n+1)-k, including reversed strict endpoints.
    const mirror = c.content
      .replace(`$x=${r}$일 때보다 작은`, `$x=${n + 1 - r}$일 때보다 작은`)
      .replace(`$x=${s}$일 때보다 큰`, `$x=${n + 1 - s}$일 때보다 큰`);
    const total = 2 * (n + 1);
    const expected =
      hi === undefined
        ? `$k=${total - lo}$`
        : `$${total - hi}${q.includes("\\le") ? "\\le " : "<"}k${p.includes("\\le") ? "\\le " : "<"}${total - lo}$`;
    expect(f.solve(mirror)).toBe(expected);
    expect(() =>
      f.solve(c.content.replace("나온 횟수만큼", "한 번만")),
    ).toThrow();
  }
});

it("교점을 따라 두 대각선을 나눈 모든 경우와 각도, 길이, 세 넓이 및 중점 조건의 반례를 대조한다", () => {
  const f = family("cross-areas");
  const measures = (
    sine: number,
    a: number,
    b: number,
    x: number,
    y: number,
  ) => [
    sine,
    a,
    (sine * a * b) / 2,
    (sine * x * y) / 2,
    (sine * (a - x) * (b - y)) / 2,
  ];
  for (const c of f.cases) {
    const [angle, ac, total, small, big] = numbers(c.content);
    expect(c.parameters).toEqual({ ac, total, areas: [small, big] });
    const sin = Math.sin((angle * Math.PI) / 180);
    const bd = Math.round((2 * total) / (ac * sin));
    expect(sin).toBeCloseTo(0.5);
    const rows: number[][] = [];
    for (const x of range(1, ac - 1))
      for (const y of range(1, bd - 1)) {
        const [, , whole, p, q] = measures(0.5, ac, bd, x, y);
        if (
          whole === total &&
          Math.min(p, q) === small &&
          Math.max(p, q) === big &&
          2 * x < ac
        )
          rows.push([x, y]);
      }
    expect(c.answer).toBe(tuples(rows));
    const [x, y] = rows[0];
    const facts = measures(0.5, ac, bd, x, y);
    // For a fixed order of the areas x/ac and y/bd have both sum
    // and product fixed. They can only interchange. Reversing both
    // diagonals then exhausts the other order, including any real cuts.
    const all = [
      [x, y],
      [(ac * y) / bd, (bd * x) / ac],
      [ac - x, bd - y],
      [ac - (ac * y) / bd, bd - (bd * x) / ac],
    ];
    expect(all.flat().every(Number.isInteger)).toBe(true);
    for (const [u, v] of all) {
      const [, , , p, q] = measures(0.5, ac, bd, u, v);
      expect(sorted([p, q])).toEqual([small, big]);
      expect(rows.some(([i, j]) => i === u && j === v)).toBe(2 * u < ac);
    }
    expect(all.some(([u]) => 2 * u >= ac)).toBe(true);
    // Move the cut a little toward A and preserve either or both
    // opposite areas with new lengths on the other diagonal.
    const u = (x * (1 + y / bd)) / 2,
      bo = (x * y) / u,
      od = ((ac - x) * (bd - y)) / (ac - u);
    expect(bo).toBeLessThan(bd);
    expect(od).toBeLessThan(bd);
    const alternatives = [
      [1, ac, bd / 2, x, y / 2],
      [0.5, 11 * ac, bd / 11, 11 * x, y / 11],
      [0.5, ac, bo + od, u, bo],
      [0.5, ac, bd, u, bd - od],
      [0.5, ac, bd, u, bo],
    ];
    alternatives.forEach(([s, a, b, r, t], i) => {
      expect(r > 0 && 2 * r < a && t > 0 && t < b).toBe(true);
      expect(rows.some(([h, k]) => h === r && k === t)).toBe(false);
      measures(s, a, b, r, t).forEach((v, j) => {
        if (i === j) expect(v).not.toBeCloseTo(facts[j], 8);
        else expect(v).toBeCloseTo(facts[j], 8);
      });
    });
    expect(
      f.solve(
        c.content.replace(`$${small}$, $${big}$`, `$${big}$, $${small}$`),
      ),
    ).toBe(c.answer);
    // The total and both component areas stay fixed if we stretch
    // one diagonal by two and shrink the other by the same factor.
    expect(f.solve(c.content.replace(`=${ac}$`, `=${2 * ac}$`))).toBe(
      tuples(rows.map(([x, y]) => [2 * x, y / 2])),
    );
    expect(() => f.solve(c.content.replace("<", "\\le "))).toThrow();
  }
});

it("두 경기의 모든 짝을 원자료와 편차로 다시 살펴 동률까지 확인하고 점수 하나씩을 바꿔 본다", () => {
  const f = family("second-spread");
  // Use all five-place choices in numeric order, without using the
  // author's neighbouring exchanges or the solver's moment formula.
  const orders: number[][] = [];
  for (let code = 0; code < 5 ** 5; code++) {
    const order = range(0, 4).map((i) => Math.floor(code / 5 ** (4 - i)) % 5);
    if (new Set(order).size === 5) orders.push(order);
  }
  expect(orders).toHaveLength(120);
  function inspect(a: number[], b: number[]) {
    const grouped = new Map<number, number[][]>();
    for (const order of orders) {
      const row = order.map((i) => b[i]),
        totals = row.map((v, i) => v + a[i]);
      const mean = totals.reduce((sum, v) => sum + v, 0) / 5;
      const squares = totals.map((v) => (v - mean) ** 2);
      const key = Math.round(5 * squares.reduce((sum, x) => sum + x, 0));
      const matches = grouped.get(key) ?? [];
      matches.push(row);
      grouped.set(key, matches);
    }
    const [low, second] = sorted(grouped.keys());
    return {
      minimum: grouped.get(low)!,
      spread: Math.sqrt(second) / 5,
      rows: grouped.get(second)!,
    };
  }
  for (const c of f.cases) {
    const values = numbers(c.content),
      first = values.slice(0, 5),
      second = values.slice(5);
    expect(c.parameters).toEqual({ first, second });
    const { minimum, spread, rows } = inspect(first, second);
    expect(minimum).toEqual([[...second].reverse()]);
    expect(c.answer).toBe(
      `표준편차는 $${spread}$점이고 가능한 나열은 ${tuples(rows)}이다.`,
    );
    expect(rows).not.toEqual(minimum);
    for (const i of range(0, 9)) {
      const changed = values.map((v, j) => (i === j ? v + 90 : v));
      const alt = inspect(
        sorted(changed.slice(0, 5)),
        sorted(changed.slice(5)),
      );
      expect(alt.spread).toBeGreaterThan(spread);
    }
    const doubled = c.content.replace(/\d+/g, (n) => String(2 * Number(n)));
    expect(numbers(f.solve(doubled))).toEqual(
      numbers(c.answer).map((x) => 2 * x),
    );
    expect(() => f.solve(c.content.replace("두 번째", "첫 번째"))).toThrow();
  }
});
