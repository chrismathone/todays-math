import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, wrongs4 } from "./midKit";
import { fig, ol, type XY } from "./midV";
import { midGapEntry } from "./shared";

function numeric(
  key: string,
  tag: string,
  answer: number,
  content: string,
  solution: string[],
  mistakes: [string, number][],
  figureSpec?: Record<string, unknown>,
  difficulty: "응용" | "심화하" = "심화하",
): Built {
  const named: Named[] = mistakes.map(([name, v]) => ({ name, v }));
  return {
    key,
    tag,
    answer,
    named,
    core: [named[0]!.name],
    body: {
      content,
      answer: M(answer),
      distractors: wrongs4(answer, named),
      solution: solution.join("\n"),
      difficulty,
      facts: { ans: answer },
      ...(figureSpec && { figureSpec }),
    },
  };
}

function marked(input: Parameters<typeof fig>[0], dots = input.names) {
  const spec = fig(input);
  const points = spec.points as Record<
    string,
    { x: number; y: number; dot?: boolean }
  >;
  for (const k of dots) points[k]!.dot = true;
  return spec;
}

const tri = (key: string) => `삼각형 $${key}$`;
const ratio = (key: string) => ol(key.slice(0, 2)) + ":" + ol(key.slice(2));
const mix = ([x, y]: XY, [u, v]: XY, t = 0.5): XY => [
  x + (u - x) * t,
  y + (v - y) * t,
];

const rhombi = fixedCatalog(
  [
    { b: 4, c: 2, h: 7, cos: 5, sin: 12, r: 13, tag: "합에서 한 조각 빼기" },
    { b: 7, c: 6, h: 6, cos: 3, sin: 4, r: 5, tag: "원래 넓이 복원" },
    { b: 7, c: 3, h: 6, cos: 3, sin: 4, r: 5, tag: "넓이의 차와 비" },
  ],
  ({ b, c, h, cos, sin, r, tag }) => {
    const E: XY = [(-b * cos - h * sin) / r, (b * sin - h * cos) / r],
      G: XY = [(c * cos + h * sin) / r, (c * sin - h * cos) / r];
    const image = marked({
      pts: {
        A: [0, 0],
        B: [-b, -h],
        C: [c, -h],
        D: [E[0] - b, E[1] - h],
        E,
        F: [G[0] + c, G[1] - h],
        G,
      },
      names: "ABCDEFG",
      segs: [
        "AB",
        "BC",
        "CA",
        "BD",
        "DE",
        "EA",
        "CF",
        "FG",
        "GA",
        "EB",
        "EC",
        "BG",
      ],
      size: 315,
      sides: { A: 90, B: 270, C: 270, D: 180, E: 135, F: 0, G: 45 },
    });
    const x = ((b + c) * h) / 2,
      y = ((b * b + h * h) * sin) / (2 * r),
      z = ((h * h - b * c) * sin + (b + c) * h * cos) / (2 * r),
      w = x + y - z;
    const setup =
      "삼각형 $ABC$의 두 변 $AB, AC$를 각각 한 변으로 하는 마름모 $ABDE, ACFG$를 그림과 같이 바깥쪽에 그렸다. $\\angle BAE=\\angle CAG$이다. ";
    const lines = [
      "$\\angle EAC$와 $\\angle BAG$는 각각 같은 크기의 $\\angle BAE$와 $\\angle CAG$에 $\\angle BAC$를 더한 각이다.",
      "$AE=AB$, $AC=AG$이므로 두 변과 끼인각이 각각 같은 두 삼각형 $EAC,BAG$는 합동이다.",
      "$AB\\parallel DE$이므로 밑변 $AB$를 공유하는 두 삼각형 $EAB,DAB$의 높이가 같아 넓이도 같다.",
      "사각형 $EBCA$를 두 방법으로 나누면 삼각형 $EBC$와 $EAC$의 넓이의 합은 삼각형 $EAB$와 $ABC$의 넓이의 합과 같다.",
    ];
    if (tag === "넓이의 차와 비")
      return numeric(
        tag,
        "합동과 넓이",
        2 * y,
        setup +
          `삼각형 $ABC$의 넓이는 $${x}$이고 삼각형 $DAB$와 $ABG$의 넓이의 비는 $17:12$이다. 삼각형 $EBC$의 넓이가 $${w}$일 때 마름모 $ABDE$의 넓이를 구하시오.`,
        [
          ...lines,
          "따라서 삼각형 $EBC$와 $ABC$의 넓이의 차는 삼각형 $DAB$와 $ABG$의 넓이의 차와 같다.",
          `$17-12=5$에 해당하는 넓이가 $${w}-${x}=${w - x}$이므로 삼각형 $DAB$의 넓이는 $${w - x}\\div5\\times17=${y}$이다.`,
          `대각선 $BE$가 마름모를 넓이가 같은 두 부분으로 나누므로 답은 $${y}\\times2=${2 * y}$이다.`,
        ],
        [["넓이의 차를 ABG의 넓이로 봄", (2 * (w - x) * 17) / 12]],
        image,
      );
    const reverse = tag === "원래 넓이 복원";
    return numeric(
      tag,
      "합동과 넓이",
      reverse ? x : w,
      setup +
        (reverse
          ? `마름모 $ABDE$의 넓이는 $${2 * y}$이고 두 삼각형 $EBC, ABG$의 넓이는 각각 $${w}, ${z}$이다. 삼각형 $ABC$의 넓이를 구하시오.`
          : `세 삼각형 $ABC, DAB, ABG$의 넓이가 차례로 $${x}, ${y}, ${z}$일 때 삼각형 $EBC$의 넓이를 구하시오.`),
      [
        ...lines,
        ...(reverse
          ? [
              `대각선 $BE$가 마름모의 넓이를 반으로 나누므로 삼각형 $EAB$의 넓이는 $${2 * y}\\div2=${y}$이다.`,
              `따라서 삼각형 $ABC$의 넓이는 $${w}+${z}-${y}=${x}$이다.`,
            ]
          : [`따라서 삼각형 $EBC$의 넓이는 $${x}+${y}-${z}=${w}$이다.`]),
      ],
      reverse
        ? [
            ["두 조각을 반대로 더하고 뺌", w + y - z],
            ["두 삼각형의 넓이만 더함", w + z],
            ["마름모 전체를 뺌", w + z - 2 * y],
            ["두 조각을 모두 뺌", w - y - z],
          ]
        : [
            ["두 조각을 반대로 더하고 뺌", x + z - y],
            ["삼각형 EAC를 빼지 않음", x + y],
            ["삼각형 DAB를 한 번 더 반으로 나눔", x + y / 2 - z],
            ["삼각형 EAC를 반만 뺌", x + y - z / 2],
          ],
      image,
    );
  },
);

export const catalogs = [rhombi];
export const GAP2_MID_TWO_E: TypeEntry[] = [
  midGapEntry(
    "중2",
    "평행선과 삼각형의 넓이",
    "M2-151",
    "두 마름모에서 합동과 평행선을 이용한 넓이 이동",
    rhombi.pick,
  ),
];
