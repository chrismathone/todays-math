import katex from "katex";
import { describe, expect, it } from "vitest";
import { challengeFamilies } from "@/lib/examStudy/families/reasoning/challenge";
import { displayWidth } from "@/lib/math/displayWidth";
import { estimateSolutionPx, OVERFLOW_WIDTH_LIMIT } from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";
const [cyclic, tower, beads] = challengeFamilies;
const numbers = (text: string) => [...text.matchAll(/\d+/g)].map((m) => +m[0]);

function rejectEdits(
  solve: (content: string) => string,
  text: string,
  edits: [string, string][],
) {
  for (const [before, after] of edits) {
    expect(text).toContain(before);
    const changed = text.replace(before, after);
    expect(() => solve(changed), changed).toThrow();
  }
}

describe("중3 추론형 세 차시", () => {
  it("checks every printed prompt, all rubric fields, strict KaTeX and print estimates", () => {
    expect(
      challengeFamilies.map((f) => [f.grade, f.section, f.difficulty]),
    ).toEqual([
      ["중3", "원주각의 활용", "심화중"],
      ["중3", "삼각비의 활용", "심화중"],
      ["중3", "이차방정식의 활용", "심화상"],
    ]);
    for (const f of challengeFamilies) {
      expect(f.id).toMatch(/^reasoning-m3-[a-z-]+$/);
      expect(f.cases.length).toBeGreaterThanOrEqual(14);
      expect(new Set(f.cases.map((c) => c.branch)).size).toBeGreaterThanOrEqual(
        2,
      );
      for (const key of [
        "content",
        "parameters",
        "answer",
        "methods",
      ] as const) {
        expect(new Set(f.cases.map((c) => JSON.stringify(c[key]))).size).toBe(
          f.cases.length,
        );
      }
      for (const c of f.cases) {
        expect(c.figureSpec).toBeUndefined();
        expect(c.content).not.toContain("그림");
        expect(f.solve(c.content)).toBe(c.answer);
        expect(f.solve(c.content.replace(/\s+/g, " "))).toBe(c.answer);
        expect(() => f.solve(c.content + " 단, 정답은 하나이다.")).toThrow();
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        for (const step of c.steps) {
          expect(step).not.toMatch(
            /^\s*(?:\d+[.)]|[①-⑨])|[?？]|(?:하|잡|놓|쓰|내)자\./,
          );
        }
        expect(displayWidth(c.content)).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
        expect(estimateSolutionPx(c.steps.join("\n\n"))).toBeLessThan(
          JASEUP_MEASURED_PX.answerSolutionsFull,
        );
        for (const mark of c.methods) {
          const fields = Object.values(mark);
          expect(new Set(fields).size).toBe(4);
          expect(
            fields.every((s) => s.trim().length > 0 && displayWidth(s) < 100),
          ).toBe(true);
        }
        for (const text of [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap(Object.values),
        ]) {
          expect(text).not.toMatch(/undefined|NaN|Infinity|\b1x\b/);
          expect(text.split("$").length % 2).toBe(1);
          expect(text.replace(/\$[^$]+\$/g, "")).not.toMatch(/[A-Z∠]/);
          for (const m of text.matchAll(/\$([^$]+)\$/g)) {
            expect(m[1].replace(/\\mathrm\{[A-Z]+\}/g, "")).not.toMatch(
              /[A-Z]/,
            );
            expect(displayWidth(m[0])).toBeLessThanOrEqual(52);
            katex.renderToString(m[1], { throwOnError: true, strict: "error" });
          }
        }
      }
    }
  });
});

// Construct ABX with angles u and v at A and B. Extend AX through X to C
// and BX through X to D. The remaining angles a=CAD, b=DBC may be chosen
// independently in (0, AXB): the two new triangles then close on those rays.
// This also gives genuine noncyclic quadrilaterals for the omission tests.
function quadrilateral(u: number, v: number, a: number, b: number) {
  const axb = 180 - u - v;
  const acb = axb - b;
  if (Math.min(u, v, a, b, acb, axb - a) <= 0) throw new Error("퇴화한 사각형");
  const flags = {
    axb,
    gapA: Math.abs(a - u),
    gapB: Math.abs(b - v),
    cyclic: a === b,
    order: Math.sign(acb - b),
  };
  return { u, v, a, b, acb, flags };
}

describe("두 각의 차와 내접 조건", () => {
  it("constructs the triangles and exhibits a new answer after omitting each of five conditions", () => {
    for (const c of cyclic.cases) {
      const [axb, gapA, gapB] = numbers(c.content);
      const shorter = c.content.includes("짧다");
      expect(c.parameters).toEqual({ axb, gapA, gapB, shorter });
      const all = [];
      // Integral angle gaps force half-degree multiples. Sweep the angle
      // at A of ABX; the angle at B is then fixed by the triangle sum.
      for (let u = 0.5; u < 180 - axb; u += 0.5) {
        const v = 180 - axb - u;
        for (const a of [u - gapA, u + gapA]) {
          if (a > 0 && a < axb && Math.abs(v - a) === gapB)
            all.push(quadrilateral(u, v, a, a));
        }
      }
      const valid = all.filter((q) => q.flags.order === (shorter ? -1 : 1));
      const values = valid.map((q) => q.acb).sort((a, b) => a - b);
      expect(values).toEqual(numbers(c.answer));
      expect([2, 3]).toContain(values.length);
      for (const q of valid)
        expect(c.steps.join(" ")).toContain(`(${q.u}°, ${q.v}°)`);

      const { u, v, a, b, flags } = valid[0],
        e = 0.25;
      const witnesses = {
        order: all.find((q) => q.flags.order !== flags.order)!,
        cyclic: quadrilateral(u + e, v - e, a + e, b - e),
        axb: quadrilateral(u + e, v + e, a + e, b + e),
        gapA: quadrilateral(u + e, v - e, a - e, b - e),
        gapB: quadrilateral(u + e, v - e, a + e, b + e),
      };
      for (const [lost, alt] of Object.entries(witnesses)) {
        const keys = Object.keys(flags) as (keyof typeof flags)[];
        expect(keys.filter((key) => alt.flags[key] !== flags[key])).toEqual([
          lost,
        ]);
        expect(values).not.toContain(alt.acb);
      }
    }
  });

  it("detects reversed order, a wrong diagonal, missing cyclicity and degenerate angles", () => {
    const text = cyclic.cases[0].content;
    rejectEdits(cyclic.solve, text, [
      ["{B}$, $\\mathrm{C}", "{C}$, $\\mathrm{B}"],
      ["{CX}", "{DX}"],
      ["\\overline{\\mathrm{BX}}", "\\mathrm{BX}"],
      ["\\mathrm{A}", "A"],
      ["네 꼭짓점을 모두 지나는 원을 그릴 수 있다면 ", ""],
      ["{DBC}", "{BDC}"],
      ["{ACB}", "{ADB}"],
      ["73^\\circ", "0^\\circ"],
      ["73^\\circ", "180^\\circ"],
    ]);
    // At equal adjacent sides the strict test must drop x=38.
    const edge = text
      .replace("73^\\circ", "76^\\circ")
      .replace("30^\\circ", "8^\\circ")
      .replace("17^\\circ", "20^\\circ");
    expect(cyclic.solve(edge)).toBe("10°, 18°, 30°");
    expect(cyclic.solve(text.replace("30^\\circ", "29^\\circ"))).toBe(
      "13.5°, 25.5°",
    );
  });

  it("permits a diameter while excluding equal diagonal segments", () => {
    const right = cyclic.cases.find((c) => c.parameters.axb === 108)!;
    // Clockwise arcs 180, 82, 36, 62 give ∠ACB=90°. The fourth choice
    // x=54° would instead make ∠ACB=∠DBC and thus BX=CX.
    expect(right.answer).toBe("67°, 77°, 90°");
    expect(right.steps.join(" ")).toContain(
      "\\overline{\\mathrm{BX}}=\\overline{\\mathrm{CX}}",
    );
  });
});

type View = {
  ab: number;
  ah: number;
  bh: number;
  height: number;
  midpoint: "B" | "C";
};

function observation({ ab, ah, bh, height, midpoint }: View) {
  // Reverse the observations from three ground lengths, by subtracting
  // the two Pythagorean identities. Reject a collapsed ground triangle.
  const ad = (ab * ab + ah * ah - bh * bh) / (2 * ab);
  const hd2 = ah * ah - ad * ad;
  if (hd2 <= 0) throw new Error("퇴화한 지면 삼각형");
  const ac = midpoint === "C" ? ab / 2 : 2 * ab;
  const ch = Math.sqrt(hd2 + (ac - ad) ** 2);
  if (Math.abs(ch - bh) < 1e-8) throw new Error("두 관측각이 같음");
  return {
    ab,
    midpoint,
    cosine: ad / ah,
    tanA: height / ah,
    tanB: height / bh,
    larger: ch < bh,
  };
}

function changedObservations(
  before: ReturnType<typeof observation>,
  after: ReturnType<typeof observation>,
) {
  const keys = Object.keys(before) as (keyof typeof before)[];
  return keys.filter((key) => {
    const a = before[key],
      b = after[key];
    return typeof a === "number" && typeof b === "number"
      ? Math.abs(a - b) > 1e-8
      : a !== b;
  });
}

describe("세 관측점과 탑", () => {
  it("recovers two heights and gives a separate physical counterexample to each observation", () => {
    for (const c of tower.cases) {
      const [ab, cn, cd, an, ad, bn, bd] = numbers(c.content);
      const midpoint = c.content.includes(
        "선분 $\\overline{\\mathrm{AB}}$의 중점",
      )
        ? "C"
        : "B";
      const larger = c.content.includes("\\mathrm{B}$에서보다 크다");
      expect(c.parameters).toEqual({
        ab,
        cosine: [cn, cd],
        tanA: [an, ad],
        tanB: [bn, bd],
        midpoint,
        larger,
      });
      const cosine = cn / cd,
        tanA = an / ad,
        tanB = bn / bd;
      const expected = { ab, midpoint, cosine, tanA, tanB, larger } as const;
      // AB > AH−BH bounds the height. The distance identity is quadratic
      // in the height, so finding two different roots also exhausts real roots.
      const views: View[] = [];
      for (let h = 1; h < ab / (1 / tanA - 1 / tanB); h++) {
        const ah = h / tanA,
          bh = h / tanB;
        if (ah + bh <= ab + 1e-8 || ah - bh >= ab - 1e-8) continue;
        const view = { ab, ah, bh, height: h, midpoint } as const;
        if (Math.abs(observation(view).cosine - cosine) < 1e-8)
          views.push(view);
      }
      expect(views).toHaveLength(2);
      const original = views.find((v) => observation(v).larger === larger)!;
      const other = views.find((v) => v !== original)!;
      expect(changedObservations(expected, observation(original))).toEqual([]);
      expect(c.answer).toBe(`${original.height} m`);

      const { ah, bh, height } = original;
      const scale = 1.001;
      const newA = ah * scale;
      const newB = Math.hypot(
        newA - ab * cosine,
        ab * Math.sqrt(1 - cosine * cosine),
      );
      const witnesses: Record<string, View> = {
        larger: other,
        midpoint: { ...other, midpoint: midpoint === "C" ? "B" : "C" },
        ab: {
          ab: 2 * ab,
          ah: 2 * ah,
          bh: 2 * bh,
          height: 2 * height,
          midpoint,
        },
        cosine: {
          ab,
          ah: newA,
          bh: bh * scale,
          height: height * scale,
          midpoint,
        },
        tanA: { ab, ah: newA, bh: newB, height: newB * tanB, midpoint },
        tanB: { ab, ah: newA, bh: newB, height: newA * tanA, midpoint },
      };
      for (const [lost, view] of Object.entries(witnesses)) {
        expect(
          changedObservations(expected, observation(view)),
          c.content,
        ).toEqual([lost]);
        expect(view.height).not.toBeCloseTo(height, 6);
      }
    }
  });

  it("follows the comparison and the midpoint independently and rejects impossible observations", () => {
    const text = tower.cases[0].content;
    expect(tower.solve(text.replace("크다", "작다"))).toBe("35 m");
    expect(
      tower.solve(
        text.replace(
          "선분 $\\overline{\\mathrm{AB}}$의 중점을 $\\mathrm{C}$라 하자",
          "$\\mathrm{B}$가 선분 $\\overline{\\mathrm{AC}}$의 중점이 되도록 $\\mathrm{C}$를 잡자",
        ),
      ),
    ).toBe("35 m");
    expect(tower.solve(text.replace("63 m", "126 m"))).toBe("30 m");
    rejectEdits(tower.solve, text, [
      ["수직으로", "비스듬하게"],
      ["BAH", "ABH"],
      ["탄젠트", "사인"],
      ["선분 $\\overline{\\mathrm{AB}}$의 중점", "직선 AB 위의 점"],
      ["{B}$에서보다", "{A}$에서보다"],
      ["{15}{17}", "{17}{17}"],
      ["{5}{17}", "{5}{0}"],
      ["{15}{17}", "{1}{17}"],
    ]);
  });

  it("distinguishes a repeated placement from two heights and a reversed midpoint", () => {
    const text = tower.cases[0].content;
    // BH/AH=4/5, cos A=3/5. H projects exactly onto B (one placement).
    const repeated = text
      .replace("{15}{17}", "{3}{5}")
      .replace("{5}{17}", "{2}{5}");
    expect(() => tower.solve(repeated)).toThrow();
    expect(tower.solve(repeated.replace("크다", "작다"))).toBe("42 m");
    const beyond = tower.cases.find((c) => c.parameters.ab === 30)!;
    expect(tower.solve(beyond.content)).toBe("100 m");
    expect(tower.solve(beyond.content.replace("크다", "작다"))).toBe("12 m");
  });
});

// Build balanced runs of the two colours. In an open row, enumerate
// both choices of last colour independently of the pair count.
type Layout = "circle" | "small-first" | "large-first";

function* layouts(
  n: number,
  min: number,
  max: number,
  pairs: number | null,
  layout: Layout,
  includeNeighbours = false,
) {
  const open = layout !== "circle";
  const smallFirst = layout !== "large-first";
  for (let x = 1; 2 * x < n; x++) {
    const y = n - x;
    for (let blocks = 2; blocks <= n / min; blocks++) {
      if (!open && blocks % 2) continue;
      const redRuns = smallFirst
        ? Math.ceil(blocks / 2)
        : Math.floor(blocks / 2);
      const blueRuns = blocks - redRuns;
      if (
        x < min * redRuns ||
        x > max * redRuns ||
        y < min * blueRuns ||
        y > max * blueRuns
      )
        continue;
      if (
        pairs !== null &&
        x * y - (includeNeighbours ? 0 : blocks - Number(open)) !== pairs
      )
        continue;
      const size = (count: number, runs: number, i: number) =>
        Math.floor(count / runs) + Number(i < count % runs);
      let beads = "";
      for (let i = 0; i < blocks; i++) {
        const index = Math.floor(i / 2);
        beads +=
          (i % 2 === 0) === smallFirst
            ? "R".repeat(size(x, redRuns, index))
            : "B".repeat(size(y, blueRuns, index));
      }
      // Count unordered pairs directly, including the endpoint test.
      let count = 0;
      for (let i = 0; i < beads.length; i++)
        for (let j = i + 1; j < beads.length; j++) {
          if (beads[i] === beads[j]) continue;
          const neighbours =
            j === i + 1 || (!open && j - i === beads.length - 1);
          if (includeNeighbours || !neighbours) count++;
        }
      const runs = beads.match(/B+|R+/g)!.map((s) => s.length);
      expect(beads).toHaveLength(n);
      expect(beads[0]).toBe(smallFirst ? "R" : "B");
      expect(beads.match(/R/g)).toHaveLength(x);
      if (pairs !== null) expect(count).toBe(pairs);
      expect(Math.min(...runs)).toBeGreaterThanOrEqual(min);
      expect(Math.max(...runs)).toBeLessThanOrEqual(max);
      yield { x, y, count, runs, blueRuns, redRuns, beads };
    }
  }
}

describe("두 색 구슬 배열", () => {
  it("constructs every admitted size and gives a new answer after removing each clue", () => {
    for (const c of beads.cases) {
      const [total, min, max, pairs] = numbers(c.content);
      const row = c.content.includes("한 줄로");
      const mode = row ? "small-first" : "circle";
      expect(c.parameters).toEqual({ total, min, max, pairs, row });
      const sizes = numbers(c.answer);
      const valid = [...layouts(total, min, max, pairs, mode)];
      expect(valid.map((v) => v.x)).toEqual(sizes);
      expect([2, 3]).toContain(sizes.length);
      for (const v of valid) {
        expect(v.redRuns - v.blueRuns).toBe(Number(row));
        expect(v.beads.at(-1) === v.beads[0]).toBe(row);
        expect(c.steps.join(" ")).toContain(`(${v.x}, ${v.blueRuns})`);
        expect(c.steps.at(-1)).toContain(
          `${v.x}\\times ${v.y}-2\\times ${v.blueRuns}=${pairs}`,
        );
      }
      const different = (v: { x: number }) => !sizes.includes(v.x);
      const short = [...layouts(total, 1, max, pairs, mode)].find(different)!;
      expect(Math.min(...short.runs)).toBeLessThan(min);
      const long = [...layouts(total, min, total, pairs, mode)].find(
        different,
      )!;
      expect(Math.max(...long.runs)).toBeGreaterThan(max);
      // Break the ring or move the first bead to the larger colour.
      expect(
        [...layouts(total, min, max, pairs, "large-first")].some(different),
      ).toBe(true);
      if (row)
        expect(
          [...layouts(total, min, max, pairs, "circle")].some(different),
        ).toBe(true);
      expect(
        [...layouts(total, min, max, pairs, mode, true)].some(different),
      ).toBe(true);
      let otherCount = false;
      for (const candidate of layouts(total, min, max, null, mode)) {
        if (different(candidate)) {
          expect(candidate.count).not.toBe(pairs);
          otherCount = true;
          break;
        }
      }
      expect(otherCount).toBe(true);
      let otherTotal = false;
      for (let n = total + 2; n < 2 * total && !otherTotal; n += 2)
        otherTotal = [...layouts(n, min, max, pairs, mode)].some(different);
      expect(otherTotal).toBe(true);
    }
  });

  it("uses the endpoints in a row and handles an odd number of colour changes in an edited row", () => {
    const row = beads.cases.find(
      (c) => c.parameters.row && c.parameters.total === 77,
    )!;
    expect(beads.solve(row.content)).toBe("34개, 35개");
    expect(row.steps.join(" ")).toContain("최소 38개");
    expect(row.steps.join(" ")).toContain("최대 42개");
    // R R B B B has 6 red-blue pairs and just one adjacent pair.
    const tiny = row.content
      .replace("77개", "5개")
      .replace("1440가지", "5가지");
    expect(beads.solve(tiny)).toBe("2개");
    rejectEdits(beads.solve, row.content, [
      ["맨 앞에는 더 적게 쓴 색의 구슬이 있다. ", ""],
      ["더 적게 쓴 색의 구슬이 있다", "더 많이 쓴 색의 구슬이 있다"],
      ["한 줄로", "두 줄로"],
    ]);
  });
  it("checks the two separate capacity failures and the realisable inclusive endpoints", () => {
    const text = beads.cases[1].content;
    expect(beads.solve(text)).toBe("25개, 26개");
    expect(beads.solve(text.replace("2개 이상", "1개 이상"))).toContain("27개");
    expect(beads.solve(text.replace("6개 이하", "7개 이하"))).toContain("24개");
    // Two runs, each meeting a different endpoint, with four eligible pairs.
    const tiny = text
      .replace("57개", "5개")
      .replace("6개 이하", "3개 이하")
      .replace("782가지", "4가지");
    expect(beads.solve(tiny)).toBe("2개");
    const large = beads.cases.find((c) => c.parameters.total === 105)!;
    expect(large.answer).toBe("46개, 47개");
    expect(large.steps.join(" ")).toContain("최소 52개");
    expect(large.steps.join(" ")).toContain("최대 56개");
    rejectEdits(beads.solve, text, [
      ["둥글게", "일렬로"],
      ["서로 이웃하지 않는 ", ""],
      ["파란 구슬 하나", "빨간 구슬 하나"],
      ["2개 이상", "7개 이상"],
      ["782가지", "813가지"],
      ["이하", "미만"],
    ]);
  });
});
