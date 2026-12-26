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

const medians = fixedCatalog(
  [
    { tag: "작은 삼각형", u: 12, lean: 2 },
    { tag: "대각선 너머", u: 15, lean: -3 },
    { tag: "두 넓이의 차", u: 8, lean: 4 },
  ],
  ({ tag, u, lean }) => {
    const A: XY = [lean, 8],
      B: XY = [0, 0],
      C: XY = [12, 0],
      D: XY = [12 + lean, 8],
      E = mix(A, B),
      F = mix(A, D);
    const diff = tag === "두 넓이의 차",
      rev = tag === "대각선 너머";
    const image = marked({
      pts: { A, B, C, D, E, F, P: mix(B, F, 2 / 3) },
      names: "ABCDEFP",
      segs: [
        "AB",
        "BC",
        "CD",
        "DA",
        "BF",
        "DE",
        "BD",
        ...(diff || rev ? ["PC"] : []),
      ],
      sides: { A: 135, B: 225, C: 315, D: 45, E: 180, F: 90, P: 90 },
      size: 244,
    });
    const given = diff
      ? `삼각형 $BCP$와 삼각형 $BEP$의 넓이의 차가 $${3 * u}$`
      : rev
        ? `삼각형 $BEP$의 넓이가 $${u}$`
        : `평행사변형 $ABCD$의 넓이가 $${12 * u}$`;
    const ask = diff ? "BDP" : rev ? "BCP" : "BEP",
      ans = diff ? 2 * u : rev ? 4 * u : u;
    return numeric(
      tag,
      "두 중선",
      ans,
      `평행사변형 $ABCD$에서 두 변 $AB, AD$의 중점을 각각 $E, F$라 하고 두 선분 $BF, DE$의 교점을 $P$라 하자. ${given}일 때 삼각형 $${ask}$의 넓이를 구하시오.`,
      [
        "삼각형 $ABD$에서 $BF, DE$는 두 중선이므로 $P$는 무게중심이다.",
        "삼각형 $ABD$의 넓이를 $6x$라 하면 세 삼각형 $PAB, PBD, PDA$의 넓이는 각각 $2x$이다.",
        "삼각형 $PAB$에서 $AE=EB$이고 높이가 같으므로 삼각형 $BEP$의 넓이는 $x$이다.",
        ...(diff || rev
          ? [
              "두 대각선의 교점은 $BD$의 중점이므로 $A$에서 이 점으로 그은 중선도 $P$를 지난다. 따라서 $A,P,C$는 한 직선 위에 있다.",
              "평행사변형의 넓이는 $12x$이다. 대각선 $AC$가 넓이를 반으로 나누므로 삼각형 $BCP$의 넓이는 삼각형 $ABC$에서 $PAB$를 뺀 $6x-2x=4x$이다.",
            ]
          : [
              "평행사변형의 대각선 $BD$가 넓이를 이등분하므로 전체의 넓이는 $12x$이다.",
            ]),
        diff
          ? `$4x-x=${3 * u}$에서 $x=${u}$이므로 구하는 넓이는 $2\\times${u}=${ans}$이다.`
          : rev
            ? `$x=${u}$이므로 구하는 넓이는 $4\\times${u}=${ans}$이다.`
            : `$12x=${12 * u}$에서 $x=${u}$이므로 답은 $${u}$이다.`,
      ],
      diff
        ? [["BEP 대신 PAB의 넓이를 빼서 차를 구함", 3 * u]]
        : rev
          ? [
              ["BEP를 PAB로 여김", 2 * u],
              ["평행사변형의 절반을 답함", 6 * u],
              ["삼각형 BCP를 ABD의 절반으로 봄", 3 * u],
              ["삼각형 BCP 대신 평행사변형 전체를 구함", 12 * u],
            ]
          : [
              ["평행사변형 전체를 여섯으로 나눔", 2 * u],
              ["ABP를 원래 삼각형의 절반으로 봄", 1.5 * u],
              ["BEP 대신 ABD의 절반으로 답함", 3 * u],
              ["삼각형 PAB의 넓이를 두 번 반으로 나눔", u / 2],
            ],
      image,
    );
  },
);

export const catalogs = [medians];
export const GAP2_MID_TWO_G: TypeEntry[] = [
  midGapEntry(
    "중2",
    "삼각형의 무게중심",
    "M2-164",
    "평행사변형에서 이웃한 두 변의 중점과 교점이 만드는 넓이",
    medians.pick,
  ),
];
