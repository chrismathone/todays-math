import { describe, it, expect } from "vitest";
import { spreadFamily } from "@/lib/examStudy/families/reasoning/spread";
import { secantsFamily } from "@/lib/examStudy/families/reasoning/secants";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

describe("중3 산포도 · 해설이 제시하는 실제 자료로 역검산", () => {
  it.each(spreadFamily.cases)(
    "원자료와 가능한 쌍의 수, 후보의 탈락 근거를 검사한다 · $parameters",
    (entry) => {
      const [variance, range] = entry.content.match(/\d+/g)!.map(Number);
      const examples = entry.steps.filter((step) =>
        step.includes("다섯 자연수가 차례로"),
      );
      expect(examples.length).toBeGreaterThanOrEqual(1);
      const counts = new Set<number>();
      for (const example of examples) {
        const list = example
          .match(/다섯 자연수가 차례로 \$([\d,]+)\$/)![1]
          .split(",")
          .map(Number);
        expect(new Set(list).size).toBe(5);
        expect(list.every((n) => Number.isInteger(n) && n > 0)).toBe(true);
        expect(list).toEqual([...list].sort((a, b) => a - b));
        const mean = list.reduce((s, n) => s + n, 0) / list.length;
        expect(mean).toBe(list[2]);
        expect(list[4] - list[0]).toBe(range);
        expect(
          list.reduce((s, n) => s + (n - mean) ** 2, 0) / list.length,
        ).toBe(variance);
        const proof = entry.steps[entry.steps.indexOf(example) - 1];
        const pairs = [...proof.matchAll(/\$\((-?\d+),(-?\d+)\)\$/g)].map(
          (m) => [+m[1] + mean, +m[2] + mean],
        );
        const possible = list.flatMap((x) =>
          list
            .filter((y) => y > x && (y - x) ** 2 < variance)
            .map((y) => [x, y]),
        );
        expect(pairs).toEqual(possible);
        counts.add(possible.length);
      }
      expect(
        [...counts]
          .sort((a, b) => a - b)
          .map((n) => n + "쌍")
          .join(" 또는 "),
      ).toBe(entry.answer);
      const trials = entry.steps.filter(
        (s) => s.startsWith("$t=") && s.includes("$이면 $s^2="),
      );
      for (let t = 0; t <= range; t++) {
        if (
          (t + range) % 2 !== 0 ||
          3 * t > range - 3 ||
          2 * t * t > 10 * variance - range ** 2
        )
          continue;
        const line = trials.find((s) => s.startsWith(`$t=${t}$`))!;
        expect(line).toBeDefined();
        const s = Math.sqrt(10 * variance - range ** 2 - 2 * t * t);
        expect(line.endsWith("가능하다.")).toBe(
          Number.isInteger(s) && s > t && s + 2 * t < range,
        );
      }
      expect(() => spreadFamily.solve(entry.content, {})).toThrow();
    },
  );
});
describe("중3 원주각 · 원 밖과 안에서의 닮음, 원래 길이 검산", () => {
  it.each(secantsFamily.cases)(
    "보조선, 현의 길이, 넓이비를 실제 도면과 대조한다 · $parameters",
    (entry) => {
      const spec = entry.figureSpec!;
      const points = spec.points as Record<string, [number, number]>;
      const length = (a: string, b: string) =>
        Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
      const scale = length("P", "A") / Number(entry.parameters.a);
      const proof = entry.steps.join("\n");
      const check = entry.steps.find((s) => s.startsWith("이 값을 대입하면"))!;
      const values = [
        ...check.matchAll(/\\mathrm\{(PB|PD|AB|CD)\}=[^$]+?=(\d+)\$/g),
      ];
      expect(values.map((m) => m[1])).toEqual(["PB", "PD", "AB", "CD"]);
      for (const [, name, value] of values)
        expect(length(name[0], name[1]) / scale).toBeCloseTo(+value, 7);
      expect(proof).toContain("반직선");
      expect(proof).toContain("\\triangle PAC\\sim\\triangle PDB");
      expect(proof).toContain("맞꼭지각");
      expect(proof).toContain("높이의 비");
      const [p, q] = entry.answer.match(/\d+/g)!.map(Number);
      expect(Math.pow(length("A", "C") / length("B", "D"), 2)).toBeCloseTo(
        p / q,
        8,
      );
      const visible = proofreadReasoningCase(secantsFamily, entry).corrected;
      expect(
        visible.steps.some((s) => s.includes("\\overline{\\mathrm{BD}}")),
      ).toBe(true);
      expect(visible.steps.join("")).not.toMatch(/[?？]/);
      expect(() =>
        secantsFamily.solve(
          entry.content.replace("교점을", "길이는 알 수 없다. 교점을"),
          spec,
        ),
      ).toThrow();
      expect(() =>
        secantsFamily.solve(
          entry.content.replace("라 하자. ", "라 하자. 다른 조건을 붙인다. "),
          spec,
        ),
      ).toThrow();
    },
  );
});
