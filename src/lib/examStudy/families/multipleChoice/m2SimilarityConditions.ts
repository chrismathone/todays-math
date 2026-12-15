import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

type Point = [number, number];
type Angle = { vertex: string; points: [string, string] };
type Diagram = {
  version: 2;
  points: Record<string, Point>;
  segments: Record<string, [string, string]>;
  angles: Record<string, Angle>;
  labels: Record<string, string>;
};

const section = "삼각형의 닮음 조건";
const seg = (name: string) => `\\overline{\\mathrm{${name}}}`;
const angle = (name: string) => `\\angle\\mathrm{${name}}`;
const triangle = (name: string) => `\\triangle\\mathrm{${name}}`;

function diagram(
  points: Diagram["points"],
  edges: string[],
  first: Angle,
  second: Angle,
): Diagram {
  return {
    version: 2,
    points,
    segments: Object.fromEntries(
      edges.map((name) => [name, [name[0], name[1]]]),
    ),
    angles: { first, second },
    labels: Object.fromEntries(Object.keys(points).map((name) => [name, name])),
  };
}

function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function close(a: number, b: number) {
  return Math.abs(a - b) < 1e-7;
}

function matchesEdges(
  figure: Record<string, unknown> | null,
  edges: string[],
  first: Angle,
  second: Angle,
): figure is Diagram {
  if (!figure || figure.version !== 2) return false;
  const spec = figure as Diagram;
  const names = new Set([...edges.join(""), first.vertex, second.vertex]);
  return (
    [...names].every(
      (name) =>
        spec.labels?.[name] === name &&
        spec.points?.[name]?.length === 2 &&
        spec.points[name].every(Number.isFinite),
    ) &&
    Object.keys(spec.segments ?? {}).length === edges.length &&
    edges.every(
      (name) =>
        spec.segments?.[name]?.[0] === name[0] &&
        spec.segments[name][1] === name[1],
    ) &&
    Object.keys(spec.angles ?? {}).length === 2 &&
    Object.entries({ first, second }).every(([name, mark]) => {
      const printed = spec.angles?.[name];
      return (
        printed?.vertex === mark.vertex &&
        printed.points?.length === 2 &&
        printed.points.every((point) => mark.points.includes(point)) &&
        !("right" in printed) &&
        !("arcs" in printed)
      );
    })
  );
}

function matchedAngles(points: Diagram["points"], a: Angle, b: Angle) {
  const cosine = ({ vertex, points: [start, end] }: Angle) => {
    const v = points[vertex];
    const p = points[start];
    const q = points[end];
    return (
      ((p[0] - v[0]) * (q[0] - v[0]) + (p[1] - v[1]) * (q[1] - v[1])) /
      (distance(p, v) * distance(q, v))
    );
  };
  return close(cosine(a), cosine(b));
}

function followsLengths(points: Diagram["points"], pairs: [string, number][]) {
  const lengths = pairs.map(
    ([side, length]) => distance(points[side[0]], points[side[1]]) / length,
  );
  return lengths[0] > 0 && lengths.every((length) => close(length, lengths[0]));
}

const crossEdges = ["AD", "BC", "AB", "DC"];
const crossA: Angle = { vertex: "A", points: ["O", "B"] };
const crossD: Angle = { vertex: "D", points: ["O", "C"] };
const sasEdges = ["AB", "AC", "BC", "FD", "FE", "DE"];

const includedA: Angle = { vertex: "A", points: ["B", "C"] };
const includedF: Angle = { vertex: "F", points: ["D", "E"] };

export const M2_SIMILARITY_CONDITION_MCQ = [
  nativeNumericChoice({
    key: "crossed-triangles-aa-whole-diagonal-to-segment",
    title: "맞꼭지각과 호 표시로 찾는 두 삼각형의 대응",
    grade: "중2",
    section,
    difficulty: "심화하",
    figure: "figure-v2",
    basis:
      "맞꼭지각과 호 표시에서 대응 순서를 정하고, 대각선 전체에서 알고 있는 부분을 빼 대응변의 길이 비를 구한다.",
    make(rng) {
      const a = intBetween(rng, 5, 9);
      const b = a + intBetween(rng, 2, 4);
      const small = intBetween(rng, 3, 5);
      const large = small + intBetween(rng, 1, 2);
      const oa = a * small;
      const ob = b * small;
      const od = a * large;
      const oc = b * large;
      const scale = 145 / oc;
      const draw = (x: number, y: number): Point => [x * scale, y * scale];
      return {
        parameters: { oa, ob, ad: oa + od },
        figureSpec: diagram(
          {
            A: draw(-0.8 * oa, -0.6 * oa),
            B: draw(0.8 * ob, -0.6 * ob),
            C: draw(-0.8 * oc, 0.6 * oc),
            D: draw(0.8 * od, 0.6 * od),
            O: [0, 0],
          },
          crossEdges,
          crossA,
          crossD,
        ),
        stem: `그림에서 선분 $${seg("AD")}$와 $${seg("BC")}$가 점 $\\mathrm{O}$에서 만난다. 같은 호 표시가 있는 두 각의 크기는 같다. $${seg("AD")}=${oa + od}$, $${seg("AO")}=${oa}$, $${seg("BO")}=${ob}$일 때, $${seg("CO")}$의 길이는?`,
        answer: oc,
        distractors: [ob, oc - 1, oc + 1, ob + oc],
        solution: `맞꼭지각이므로 $${angle("AOB")}=${angle("DOC")}$이고, 호 표시에서 $${angle("OAB")}=${angle("ODC")}$이다. 따라서 $${triangle("AOB")}\\sim${triangle("DOC")}$ ($\\mathrm{AA}$ 닮음)이다. $${seg("DO")}=${oa + od}-${oa}=${od}$이고, $${seg("AO")}:${seg("DO")}=${seg("BO")}:${seg("CO")}$이다. 따라서 $${seg("CO")}=${ob}\\times\\dfrac{${od}}{${oa}}=${oc}$이다.`,
      };
    },
    solve(stem, _, spec) {
      const [ad, ao, bo] = readNumbers(
        stem,
        /\mathrm\{AD\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AO\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BO\}\}=(\d+)\$/,
      );
      if (!matchesEdges(spec, crossEdges, crossA, crossD)) return NaN;
      const { points } = spec;
      const { A, B, C, D, O } = points;
      if (
        !matchedAngles(points, crossA, crossD) ||
        !close(distance(A, O) + distance(D, O), distance(A, D)) ||
        !close(distance(B, O) + distance(C, O), distance(B, C)) ||
        !followsLengths(points, [
          ["AD", ad],
          ["AO", ao],
          ["BO", bo],
        ])
      )
        return NaN;
      const od = ad - ao;
      return (od * bo) / ao;
    },
  }),
  nativeNumericChoice({
    key: "included-angle-sas-rotated-labels-and-missing-opposite-side",
    title: "끼인각의 호 표시와 두 변의 비로 맞은편 변 찾기",
    grade: "중2",
    section,
    difficulty: "심화하",
    figure: "figure-v2",
    basis:
      "호 표시가 있는 각의 양옆에 있는 변을 각각 짝지어 SAS 닮음을 판정하고, 그 각의 맞은편 변을 구한다.",
    make(rng) {
      const [a, b, c] = pick(rng, [
        [5, 6, 8],
        [5, 7, 9],
        [7, 8, 11],
        [8, 10, 13],
        [6, 9, 11],
        [7, 10, 12],
      ]);
      const k = intBetween(rng, 2, 5);
      const m = k + intBetween(rng, 1, 3);
      const swap = intBetween(rng, 0, 1) === 1;
      const [bName, cName] = swap ? ["E", "D"] : ["D", "E"];
      const along = (a * a + b * b - c * c) / (2 * a);
      const height = Math.sqrt(b * b - along * along);
      const pixel = 145 / (m * c);
      const answer = c * m;
      return {
        parameters: {
          ab: a * k,
          ac: b * k,
          bc: c * k,
          fd: (swap ? b : a) * m,
          fe: (swap ? a : b) * m,
        },
        figureSpec: diagram(
          {
            A: [0, 0],
            B: [a * k * pixel, 0],
            C: [along * k * pixel, -height * k * pixel],
            F: [315, 18],
            [bName]: [315 - a * m * pixel, 18],
            [cName]: [315 - along * m * pixel, 18 - height * m * pixel],
          },
          sasEdges,
          includedA,
          includedF,
        ),
        stem: `그림에서 같은 호 표시가 있는 두 각의 크기는 같다. $${seg("AB")}=${a * k}$, $${seg("AC")}=${b * k}$, $${seg("BC")}=${c * k}$, $${seg("FD")}=${(swap ? b : a) * m}$, $${seg("FE")}=${(swap ? a : b) * m}$이다. $${seg("DE")}$의 길이는?`,
        answer,
        distractors: [c * k, answer - 1, answer + 1, answer + (a + b) * m],
        solution: `그림에서 $${angle("BAC")}=${angle("DFE")}$이다. 이 각을 끼는 변을 짝지으면 $${seg("AB")}:${seg("F" + bName)}=${a * k}:${a * m}=${k}:${m}$이고, $${seg("AC")}:${seg("F" + cName)}=${b * k}:${b * m}=${k}:${m}$이다. 따라서 $${triangle("ABC")}\\sim${triangle("F" + bName + cName)}$ ($\\mathrm{SAS}$ 닮음)이다. 표시된 각의 맞은편인 $${seg("BC")}$와 $${seg("DE")}$가 대응하므로 $${seg("DE")}=${c * k}\\times\\dfrac{${m}}{${k}}=${answer}$이다.`,
      };
    },
    solve(stem, _, spec) {
      const lengths = [
        ...stem.matchAll(/\\overline\{\\mathrm\{(AB|AC|BC|FD|FE)\}\}=(\d+)/g),
      ].map(([, side, value]): [string, number] => [side, Number(value)]);
      const sides = new Map(lengths);
      const [ab, ac, bc, fd, fe] = ["AB", "AC", "BC", "FD", "FE"].map((side) =>
        sides.get(side)!,
      );
      if (lengths.length !== 5 || ![ab, ac, bc, fd, fe].every((x) => x > 0))
        return NaN;
      const second = [fd, fe];
      const candidates = second.filter(
        (side, i) => side * ac === second[1 - i] * ab,
      );
      if (candidates.length !== 1) return NaN;
      if (!matchesEdges(spec, sasEdges, includedA, includedF)) return NaN;
      const { points } = spec;
      if (
        !matchedAngles(points, includedA, includedF) ||
        !followsLengths(points, lengths)
      )
        return NaN;
      return (bc * candidates[0]) / ab;
    },
  }),
];
