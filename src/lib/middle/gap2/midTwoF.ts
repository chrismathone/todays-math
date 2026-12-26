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

const quarter = fixedCatalog(
  [
    { tag: "두 번 빼기", u: 9, from: "ABC", to: "sum", lean: 5 },
    { tag: "잘린 부분에서 복원", u: 7, from: "GDF", to: "AGHC", lean: 7 },
    { tag: "차에서 전체 찾기", u: 6, from: "AGHC", to: "ABC", lean: 3 },
    { tag: "한쪽 사다리꼴에서 역산", u: 11, from: "DBHF", to: "BGH", lean: 6 },
  ],
  ({ tag, u, from, to, lean }) => {
    const A: XY = [lean, 10],
      B: XY = [0, 0],
      C: XY = [14, 0],
      D = mix(A, B),
      E = mix(A, C);
    const image = marked({
      pts: { A, B, C, D, E, F: mix(D, E), G: mix(A, D), H: mix(B, C, 0.75) },
      names: "ABCDEFGH",
      segs: ["AB", "BC", "CA", "DE", "GH"],
      sides: { A: 90, B: 225, C: 315, D: 180, E: 0, F: 90, G: 180, H: 270 },
      size: 238,
    });
    const parts: Record<string, number> = {
      sum: 11,
      ABC: 16,
      BGH: 9,
      GDF: 1,
      DBHF: 8,
      AGHC: 7,
    };
    const name = (k: string) =>
      k === "sum"
        ? "두 사각형 $AGFE, DBHF$"
        : k.length === 3
          ? tri(k)
          : `사각형 $${k}$`;
    const known = parts[from]! * u,
      answer = parts[to]! * u;
    const given =
      from === "AGHC"
        ? `삼각형 $ABC$와 삼각형 $BGH$의 넓이의 차가 $${known}$`
        : `${name(from)}의 넓이가 $${known}$`;
    return numeric(
      tag,
      "세 중점",
      answer,
      `삼각형 $ABC$에서 두 변 $AB, AC$의 중점을 각각 $D,E$라 하고 선분 $DE$의 중점을 $F$라 하자. $F$를 지나 $AC$와 평행한 직선이 두 변 $AB, BC$와 만나는 점을 각각 $G,H$라 한다. ${given}일 때 ${name(to)}의 넓이${to === "sum" ? "의 합을" : "를"} 구하시오.`,
      [
        "$DE\\parallel BC$, $DE=BC\\div2$이고 삼각형 $ADE$에서 $F$는 $DE$의 중점이고 $FG\\parallel AE$이므로 $G$는 $AD$의 중점이다.",
        "$AG=GD=AB\\div4$이므로 $BG:BA=3:4$이다.",
        "삼각형 $BGH$와 $BAC$는 $GH\\parallel AC$이므로 밑변 $BG,BA$의 비도 각 밑변에 대한 높이의 비도 $3:4$이다. 넓이의 비는 $9:16$이다.",
        "삼각형 $GDF$와 $ABC$는 $DF\\parallel BC$, $GF\\parallel AC$이고 $GD:AB=1:4$이므로 넓이의 비가 $1:16$이다.",
        "따라서 삼각형 $ABC$의 넓이를 $16x$라 하면 삼각형 $BGH, GDF$의 넓이는 각각 $9x,x$이다.",
        "사각형 $DBHF$의 넓이는 $9x-x=8x$이고 사각형 $AGHC$의 넓이는 $16x-9x=7x$이다.",
        ...(to === "sum"
          ? [
              "삼각형 $ADE$의 넓이는 $4x$이므로 사각형 $AGFE$의 넓이는 $4x-x=3x$이다.",
            ]
          : []),
        `${parts[from] === 1 ? "" : parts[from]}x=${known}$이므로 $x=${u}$이다.`,
        `따라서 구하는 넓이는 $${parts[to]}\\times${u}=${answer}$이다.`,
      ],
      [
        [
          "넓이의 비에 길이의 비를 그대로 씀",
          to === "sum"
            ? (known * 3) / 4
            : from === "GDF"
              ? known
              : from === "AGHC"
                ? known * 4
                : (known * 3) / 2,
        ],
      ],
      image,
    );
  },
);

export const catalogs = [quarter];
export const GAP2_MID_TWO_F: TypeEntry[] = [
  midGapEntry(
    "중2",
    "삼각형의 두 변의 중점을 연결한 선분",
    "M2-158",
    "중점 연결선의 중점에서 평행선을 그어 나눈 넓이",
    quarter.pick,
  ),
];
