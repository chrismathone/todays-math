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

const hyp = fixedCatalog(
  [
    [1, 2, 2],
    [3, 4, 2],
    [2, 5, 2],
    [5, 12, 2],
  ] as const,
  ([a, b, t]) => {
    const n = a + b,
      d = t * t * (a * a + b * b),
      w = n * t,
      ans = (w * w) / 2;
    const A: XY = [0, w],
      B: XY = [0, 0],
      C: XY = [w, 0];
    const image = marked({
      pts: { A, B, C, D: mix(A, C, a / n) },
      names: "ABCD",
      segs: ["AB", "BC", "CA", "BD"],
      sides: { A: 90, B: 225, C: 315, D: 45 },
      rights: [["A", "B", "C"]],
      size: 190,
    });
    const square = a === 3 || a === 5,
      value = square ? t * (a === 3 ? 5 : 13) : d;
    return numeric(
      a + ":" + b,
      "빗변의 분할",
      ans,
      `$\\angle ABC=90^\\circ$, $${ol("AB")}=${ol("BC")}$인 직각이등변삼각형 $ABC$의 빗변 $AC$ 위에 점 $D$가 있다. $${ratio("ADDC")}=${a}:${b}$, $${ol("BD")}${square ? "" : "^2"}=${value}$일 때 삼각형 $ABC$의 넓이를 구하시오.`,
      [
        "$D$에서 $AB$에 내린 수선의 발을 $E$라 하자. $DE\\parallel CB$이므로 삼각형 $AED$와 $ABC$는 닮았다.",
        `$AE:AB=ED:BC=AD:AC=${a}:${n}$이고 $AB=BC$이므로 $AE=ED$이다.`,
        `$AE:EB=${a}:${b}$이므로 $ED=${a === 1 ? "" : a}x$, $EB=${b}x$라 하면 $AB=${n}x$이다.`,
        `직각삼각형 $BED$에서 $BD^2=(${b}x)^2+(${a === 1 ? "" : a}x)^2=${a * a + b * b}x^2$이다.`,
        `$${a * a + b * b}x^2=${square ? value + "^2=" : ""}${d}$에서 $x^2=${t * t}$이고 $x>0$이므로 $x=${t}$이다.`,
        `$AB=BC=${n}\\times${t}=${w}$이므로 넓이는 $${w}\\times${w}\\div2=${ans}$이다.`,
      ],
      [
        ["D가 빗변의 중점이라고 봄", d],
        ["넓이에서 절반을 빠뜨림", w * w],
        ["BD를 한 직각변으로 봄", d / 2],
        ["삼각형 BED의 넓이를 구함", (a * b * t * t) / 2],
      ],
      image,
      "응용",
    );
  },
);

const outside = fixedCatalog(
  [
    { a: 16, b: 30, c: 34, ask: "ADE" },
    { a: 10, b: 24, c: 26, ask: "CDE" },
    { a: 14, b: 48, c: 50, ask: "ABE" },
    { a: 24, b: 70, c: 74, ask: "BCE" },
  ],
  ({ a, b, c, ask }) => {
    const r = (a + b - c) / 2,
      R = c / 2,
      s = a + b,
      d = b - a,
      h = s / 2;
    const A: XY = [0, a],
      B: XY = [0, 0],
      C: XY = [b, 0],
      D: XY = [b, a],
      O: XY = [b / 2, a / 2],
      E: XY = [h, h];
    const top = ask === "ADE",
      side = ask === "CDE",
      left = ask === "ABE",
      base = side || left ? a : b,
      alt = top || side ? d / 2 : h,
      ans = (base * alt) / 2;
    const pic = marked({
      pts: {
        A,
        B,
        C,
        D,
        E,
        O,
        I: [r, r],
        L: [b / 2, a / 2 + R],
        K: [b / 2, a / 2 - R],
        J: [b / 2 - R, a / 2],
        N: [b / 2 + R, a / 2],
      },
      names: "ABCDEO",
      segs: [
        "AB",
        "BC",
        "CD",
        "DA",
        "AC",
        "AE",
        "CE",
        "OE",
        ...(left || ask === "BCE" ? ["BE"] : ["DE"]),
      ],
      sides: { A: 135, B: 225, C: 315, D: 45, E: 90, O: 270 },
      size: 270,
    });
    const points = pic.points as Record<string, { x: number; y: number }>,
      scale = Math.abs(points.C.x - points.B.x) / b;
    Object.assign(pic, {
      circles: {
        outer: { center: "O", radius: R * scale },
        inner: { center: "I", radius: r * scale },
      },
    });
    const steps = [
      `직각삼각형 $ABC$의 외심 $O$는 빗변의 중점이므로 $AC=2\\times${R}=${c}$이다.`,
      `내접원의 접점까지 꼭짓점 하나에서 그은 두 선분의 길이는 같다. $B$에서 두 접점까지는 각각 반지름과 같으므로 $AB+BC=AC+2\\times${r}=${s}$이다.`,
      `피타고라스 정리에서 $AB^2+BC^2=${c}^2$이므로 $(BC-AB)^2=2\\times${c}^2-${s}^2=${d * d}$이다.`,
      `$BC>AB$이므로 $BC-AB=${d}$이다. 합과 차에서 $BC=(${s}+${d})\\div2=${b}$, $AB=${s}-${b}=${a}$이다.`,
      "$O,E$에서 $AD$에 내린 수선의 발을 각각 $M,H$라 하자. $O$를 지나 $AD$와 평행한 직선과 직선 $EH$의 교점을 $T$라 하자.",
      "세 점 $A,O,C$가 일직선 위에 있다. 두 이등변삼각형 $EAO,ECO$는 세 변이 각각 같아 합동이므로 $\\angle AOE=90^\\circ$이다. $OM\\perp OT$이므로 $\\angle AOM=\\angle EOT$이다.",
      `빗변 $OA,OE$의 길이와 한 예각이 같아 두 직각삼각형 $OMA, OTE$가 합동이다. 따라서 $MH=OM=${a / 2}$이고 $ET=AM=${b / 2}$이다.`,
      `${top ? `높이는 $EH=ET-HT=${b / 2}-${a / 2}=${alt}$` : side ? `높이는 $HD=MD-MH=${b / 2}-${a / 2}=${alt}$` : left ? `높이는 $AH=AM+MH=${b / 2}+${a / 2}=${alt}$` : `높이는 $AB+EH=${a}+(${b / 2}-${a / 2})=${alt}$`}이다.`,
      `따라서 넓이는 $${base}\\times${alt}\\div2=${ans}$이다.`,
    ];
    return numeric(
      ask,
      "반지름과 합동",
      ans,
      `직사각형 $ABCD$에서 $${ol("BC")}>${ol("AB")}$이다. 삼각형 $ABC$의 외접원과 내접원의 반지름은 각각 $${R}, ${r}$이다. 외심을 $O$라 하자. 외접원 위에서 직선 $AD$에 대하여 점 $B$의 반대쪽에 있고 $${ol("AE")}=${ol("CE")}$인 점을 $E$라 한다. 삼각형 $${ask}$의 넓이를 구하시오.`,
      steps,
      [["두 직각변을 바꿈", ((a + b - base) * alt) / 2]],
      pic,
    );
  },
);

export const catalogs = [medians, hyp, outside];
export const GAP2_MID_TWO_G: TypeEntry[] = [
  midGapEntry(
    "중2",
    "삼각형의 무게중심",
    "M2-164",
    "평행사변형에서 이웃한 두 변의 중점과 교점이 만드는 넓이",
    medians.pick,
  ),
  midGapEntry(
    "중2",
    "피타고라스 정리",
    "M2-165",
    "직각이등변삼각형에서 빗변의 분할점까지 길이로 넓이 복원",
    hyp.pick,
  ),
  midGapEntry(
    "중2",
    "피타고라스 정리의 활용",
    "M2-166",
    "두 원의 반지름으로 복원한 직사각형과 바깥 삼각형의 넓이",
    outside.pick,
  ),
];
