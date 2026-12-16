import { stableStringify } from "../../../identity";
import { reasoningJosa } from "../reasoningJosa";
import { requireCondition } from "../foundations/shared";
import type { ReasoningFamily } from "../types";

type Figure = Record<string, unknown>;
type Coordinates = Record<string, [number, number]>;
type Segment = [string, string] | { points: [string, string]; dash: string };

export function diagram(
  coordinates: Coordinates,
  segments: Record<string, Segment>,
  labelPositions: Record<string, string>,
  angles: Record<string, unknown>,
): Figure {
  const horizontal = Math.max(...Object.values(coordinates).map(([x]) => x));
  const scale = Math.max(1, Math.floor(255 / horizontal));
  return {
    version: 2,
    style: { padding: 18, font_size: 16 },
    points: Object.fromEntries(
      Object.entries(coordinates).map(([label, [x, y]]) => [
        label,
        [x * scale, y * scale],
      ]),
    ),
    segments,
    labels: Object.fromEntries(
      Object.entries(labelPositions).map(([label, position]) => [
        label,
        { text: label, position },
      ]),
    ),
    angles,
  };
}

type Illustrated = Omit<ReasoningFamily, "solve" | "methodEvidence"> & {
  inspect(content: string): {
    figure: Figure;
    answer: string;
    methods: readonly (readonly string[])[];
  };
};

export function illustrated({
  inspect,
  ...source
}: Illustrated): ReasoningFamily {
  return {
    ...source,
    cases: source.cases.map((item) => ({
      ...item,
      content: reasoningJosa(item.content),
      answer: reasoningJosa(item.answer),
      steps: item.steps.map(reasoningJosa),
    })),
    solve(content, figure) {
      const result = inspect(content);
      requireCondition(
        stableStringify(figure) === stableStringify(result.figure),
      );
      return reasoningJosa(result.answer);
    },
    methodEvidence(content) {
      return inspect(content).methods;
    },
  };
}
