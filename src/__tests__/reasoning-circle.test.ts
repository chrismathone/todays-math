import katex from "katex";
import { describe, expect, it } from "vitest";
import { circleFamilies } from "@/lib/examStudy/families/reasoning/circle";

const [feet, parallel] = circleFamilies;

function givens(text: string): number[] {
  return [...text.matchAll(/(\d+)°/g)].map((m) => Number(m[1]));
}

function replaceAngles(text: string, ...values: number[]) {
  let index = 0;
  return text.replace(/\d+°/g, () => `${values[index++]}°`);
}

// Positions are measured clockwise from A. Use the actual arc that avoids
// the vertex, even if it is longer than a semicircle.
function clockwise(start: number, end: number) {
  return (end - start + 360) % 360;
}

function angle(start: number, vertex: number, end: number) {
  const arc = clockwise(start, end);
  return (clockwise(start, vertex) < arc ? 360 - arc : arc) / 2;
}

describe("중3 원주각의 활용 서술형", () => {
  it("gives each printed problem its own conditions, answer and method marks", () => {
    expect(circleFamilies.map((f) => f.difficulty)).toEqual([
      "심화중",
      "심화상",
    ]);
    for (const family of circleFamilies) {
      expect(family).toMatchObject({ grade: "중3", section: "원주각의 활용" });
      expect(family.id).toMatch(/^reasoning-m3-[a-z-]+$/);
      const { cases } = family;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      expect(new Set(cases.map((c) => c.branch)).size).toBeGreaterThanOrEqual(
        2,
      );
      for (const items of [
        cases.map((c) => JSON.stringify(c.parameters)),
        cases.map((c) => c.content),
        cases.map((c) => c.answer),
        cases.map((c) => JSON.stringify(c.methods)),
      ])
        expect(new Set(items).size).toBe(cases.length);
      for (const c of cases) {
        expect(c.content).not.toMatch(/그림|보조선|좌표/);
        expect(c.content).toContain("시계 방향");
        expect(family.solve(c.content)).toBe(c.answer);
        expect(c.steps.at(-1)).toContain(c.answer);
        expect(c.methods.length).toBeGreaterThanOrEqual(2);
        for (const mark of c.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          expect(Object.values(mark).every((s) => s.trim().length > 0)).toBe(
            true,
          );
        }
        for (const text of [
          c.content,
          ...c.steps,
          ...c.methods.flatMap(Object.values),
        ]) {
          expect(text).not.toMatch(/NaN|undefined|Infinity/);
          expect(text.split("$").length % 2).toBe(1);
          for (const m of text.matchAll(/\$([^$]+)\$/g))
            katex.renderToString(m[1], { throwOnError: true });
        }
      }
    }
  });

  it("changes the answer when any single printed angle is varied, including at boundary cases", () => {
    for (const family of circleFamilies) {
      for (const { content, answer } of family.cases) {
        const values = givens(content);
        for (let j = 0; j < values.length; j++) {
          const changed = [...values];
          changed[j] += family === parallel ? 3 : 1;
          const question = replaceAngles(content, ...changed);
          expect(family.solve(question), question).not.toBe(answer);
        }
      }
    }
  });
});

describe("두 수선의 발", () => {
  it("checks all placements via the third foot on BC and the angles of ABX", () => {
    const rejected = new Set<string>();
    for (const { parameters, branch, content, answer } of feet.cases) {
      const [abc, acb, acute] = givens(content);
      expect(parameters).toEqual({ abc, acb, acute });
      const b = 2 * acb;
      const c = 360 - 2 * abc;
      // If F is the foot on BC, D,E,F are collinear (Simson line). The
      // circle with diameter CP gives the acute angle between EF and BC
      // as |90° − ∠ACP|. The arc AP avoiding C is twice ∠ACP.
      const positions = [180 - 2 * acute, 180 + 2 * acute];
      const valid = positions.filter((p) => b < p && p < c);
      expect(valid).toHaveLength(1);
      const [p] = valid;
      expect(angle(0, b, c)).toBe(abc);
      expect(angle(0, c, b)).toBe(acb);
      expect(Math.abs(90 - angle(0, c, p))).toBe(acute);
      expect(answer).toBe(`${180 - angle(p, 0, b) - abc}°`);
      expect(branch).toBe(angle(0, b, p) > 90 ? "d-past-b" : "e-past-c");

      // Removing the circular order makes the second P a real alternative.
      // AP and BC then meet outside the circle. Check the external secants
      // by half the difference of the far and near arcs.
      expect(content).toContain("두 직선 AP, BC의 교점");
      const other = positions.find((v) => v !== p)!;
      expect(other < b || other > c).toBe(true);
      expect(Math.abs(90 - angle(0, c, other))).toBe(acute);
      const external =
        other < b
          ? Math.abs(clockwise(c, 0) - clockwise(other, b)) / 2
          : Math.abs(clockwise(0, b) - clockwise(c, other)) / 2;
      expect(external).toBeGreaterThan(0); // not parallel
      expect(`${external}°`).not.toBe(answer);
      rejected.add(other < b ? "before B" : "after C");
    }
    expect(rejected).toEqual(new Set(["before B", "after C"]));
  });

  it("rejects missing, changed and contradictory clauses, no solution, and two solutions", () => {
    const text = feet.cases[0].content;
    for (const broken of [
      text.replace("B, P, C", "P, B, C"),
      text.replace("직선 AB, AC", "선분 AB, AC"),
      text.replace("직선 AP, BC", "현 AP, BC"),
      text.replace("수선의 발", "중점"),
      text.replace("DE, BC", "DE, AC"),
      text.replace("∠AXB", "∠AXC"),
      text.replace("시계 방향", "반시계 방향"),
      text + " 단, D는 B와 일치한다.",
      replaceAngles(text, 0, 65, 20),
      replaceAngles(text, 92, 88, 20),
      replaceAngles(text, 45, 65, 0),
      replaceAngles(text, 45, 65, 90),
      replaceAngles(text, 60, 60, 30), // P would be B or C
      replaceAngles(text, 60, 60, 31), // both outside the arc
      replaceAngles(text, 60, 60, 29), // both strictly inside
    ])
      expect(() => feet.solve(broken), broken).toThrow();
    expect(feet.solve(replaceAngles(text, 46, 75, 22))).toBe("97°");
    expect(feet.solve(replaceAngles(text, 38, 65, 25))).toBe("92°"); // reject P=B
    expect(feet.solve(replaceAngles(text, 70, 47, 20))).toBe("87°"); // reject P=C
  });
});

function inspect(b: number, c: number, p: number, q: number) {
  const triangle = (v: number) => {
    const angles = [angle(p, v, q), angle(v, p, q), angle(v, q, p)];
    return new Set(angles).size < 3;
  };
  const onPQ = (v: number) => clockwise(p, v) < clockwise(p, q);
  return {
    p,
    q,
    crosses: onPQ(b) !== onPQ(c),
    parallel: angle(0, p, q) === angle(0, q, p),
    bpq: triangle(b),
    cpq: triangle(c),
    target: angle(p, b, c),
  };
}

// Independently *construct* the placements. Neither B nor C is on the
// symmetry axis. For V=B or C, start at V and take equal steps to one end
// R of the chord and then to its reflection -R. Thus 3R = V up to full
// turns, giving exactly three possible R before labelling the endpoints.
function placements(b: number, c: number) {
  const result = [];
  for (const v of [b, c]) {
    for (const turns of [0, 1, 2]) {
      const r = (v + 360 * turns) / 3;
      const p = Math.min(r, 360 - r);
      const q = 360 - p;
      if (new Set([0, b, c, p, q]).size !== 5) continue;
      const shape = inspect(b, c, p, q);
      expect(shape.parallel).toBe(true);
      expect(v === b ? shape.bpq : shape.cpq).toBe(true);
      result.push(shape);
    }
  }
  return result;
}

describe("접선에 평행한 현과 두 이등변삼각형 후보", () => {
  it("reconstructs every solution and exercises both orders and every split of the answers", () => {
    const splits = new Set<string>();
    for (const { content, parameters, answer, steps } of parallel.cases) {
      const [acb, abc] = givens(content);
      expect(parameters).toEqual({ acb, abc });
      const b = 2 * acb;
      const c = 360 - 2 * abc;
      const valid = placements(b, c).filter((r) => r.crosses);
      const values = valid.map((r) => r.target).sort((a, b) => a - b);
      expect(new Set(values).size).toBe(valid.length);
      expect(answer).toBe(values.map((n) => `${n}°`).join(", "));
      const [first] = valid;
      const order = first.p < b ? "A, P, B, Q, C" : "A, B, P, C, Q";
      expect(steps.join(" ")).toContain(order);
      expect(valid.every((r) => r.p < b === first.p < b)).toBe(true);
      splits.add(
        [
          order,
          valid.filter((r) => r.bpq).length,
          valid.filter((r) => r.cpq).length,
        ].join("/"),
      );
    }
    expect(splits).toEqual(
      new Set(
        ["A, B, P, C, Q", "A, P, B, Q, C"].flatMap((order) =>
          ["/1/1", "/1/2", "/2/1"].map((s) => order + s),
        ),
      ),
    );
  });

  it("matches the named arcs and the four base angles in the explanation at every feasible position", () => {
    for (const { content, steps } of parallel.cases) {
      const [acb, abc] = givens(content);
      const b = 2 * acb;
      const c = 360 - 2 * abc;
      const pairs = steps.filter((s) => s.includes("를 보면 ∠"));
      expect(pairs).toHaveLength(2);
      for (const { p, q, target } of placements(b, c).filter(
        (r) => r.crosses,
      )) {
        const position: Record<string, number> = {
          A: 0,
          B: b,
          C: c,
          P: p,
          Q: q,
        };
        const value = (term: string) =>
          term === "x" ? angle(0, p, q) : Number(term);
        expect(angle(p, q, c)).toBe(target);
        for (const step of pairs) {
          const arcs = step.match(/호 ([A-Z]+), ([A-Z]+)를 보면/)!.slice(1);
          const angles = [
            ...step.matchAll(/∠([A-Z]{3})=\((x|\d+)([+−])(x|\d+)\)°/g),
          ];
          expect(angles).toHaveLength(2);
          angles.forEach(([, label, left, op, right], i) => {
            const [a, v, z] = label.split("").map((name) => position[name]);
            const arc = arcs[i].split("").map((name) => position[name]);
            const size = clockwise(arc[0], arc.at(-1)!);
            if (arc.length === 3)
              expect(clockwise(arc[0], arc[1])).toBeLessThan(size);
            expect(angle(a, v, z)).toBe(size / 2);
            expect(size / 2).toBe(
              value(left) + (op === "+" ? 1 : -1) * value(right),
            );
          });
        }
      }
    }
  });

  it("finds extra answers when crossing, parallelism, the isosceles condition or P/Q order is dropped", () => {
    for (const { content, answer } of parallel.cases) {
      const [acb, abc] = givens(content);
      const b = 2 * acb;
      const c = 360 - 2 * abc;
      const answers = givens(answer);
      const all = placements(b, c);
      expect(all.some((r) => !r.crosses && !answers.includes(r.target))).toBe(
        true,
      );

      // Centre the new chord on B instead of A.
      const tilted = inspect(b, c, b - 1, b + 1);
      expect(tilted).toMatchObject({
        crosses: true,
        parallel: false,
        bpq: true,
      });
      expect(answers).not.toContain(tilted.target);
      // Slide the parallel chord strictly inside the admissible interval.
      const p = 2 * Math.min(abc, acb) + 1;
      const slid = inspect(b, c, p, 360 - p);
      expect(slid).toMatchObject({
        crosses: true,
        parallel: true,
        bpq: false,
        cpq: false,
      });
      expect(answers).not.toContain(slid.target);
      const swapped = all
        .filter((r) => r.crosses)
        .map((r) => inspect(b, c, r.q, r.p));
      expect(swapped.some((r) => !answers.includes(r.target))).toBe(true);
    }
  });

  it("rejects altered givens, disjoint chords and infinite families and accepts unseen fractional thirds", () => {
    const text = parallel.cases[0].content;
    for (const broken of [
      text.replace("B를 C보다", "C를 B보다"),
      text.replace(", P를 Q보다 먼저", " 먼저"),
      text.replace("점 A에서의 접선", "점 B에서의 접선"),
      text.replace("원 안에서", "원 밖에서"),
      text.replace("적어도 하나", "모두"),
      text.replace("∠PBC", "∠QBC"),
      text.replace("12°", "12.5°"),
      text + " 단, AB=AC이다.",
      replaceAngles(text, 0, 60),
      replaceAngles(text, 91, 90),
      replaceAngles(text, 90, 60),
      replaceAngles(text, 60, 90),
      replaceAngles(text, 45, 45),
      replaceAngles(text, 46, 52),
    ])
      expect(() => parallel.solve(broken), broken).toThrow();
    expect(parallel.solve(replaceAngles(text, 25, 58))).toBe("211/3°, 244/3°");
  });
});
