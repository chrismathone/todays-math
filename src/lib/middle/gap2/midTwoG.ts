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
              [
                "ABP를 ABD의 절반으로 본 뒤 BEP에 다시 절반을 적용하여 72÷2÷2로 셈",
                1.5 * u,
              ],
              ["BEP 대신 ABD의 절반으로 답함", 3 * u],
              ["PAB의 넓이 24를 두 번 반으로 나누어 24÷4로 셈", u / 2],
            ],
      image,
      !diff && !rev ? "응용" : "심화하",
    );
  },
);

const hyp = fixedCatalog(
  [
    { key: "5:12", a: 2, b: 4, tag: "직사각형" },
    { key: "1:2", a: 1, b: 2, tag: "삼등분" },
    { key: "2:5", a: 2, b: 5, tag: "두 제곱" },
    { key: "3:4", a: 7, b: 17, tag: "중점과 넓이" },
  ],
  ({ key, a, b, tag }) => {
    const A: XY = [0, 1],
      B: XY = [0, 0],
      C: XY = [1, 0],
      D = mix(A, C, a / (a + b)),
      mid = tag === "중점과 넓이",
      rect = tag === "직사각형";
    const image = marked({
      pts: {
        A,
        B,
        C,
        D,
        ...(mid ? { M: mix(A, C) } : {}),
        ...(rect ? { E: [0, D[1]] as XY, F: [D[0], 0] as XY } : {}),
      },
      names: mid ? "ABCDM" : rect ? "ABCDEF" : "ABCD",
      segs: [
        "AB",
        "BC",
        "CA",
        "BD",
        ...(mid ? ["BM"] : rect ? ["DE", "DF"] : []),
      ],
      rights: [
        ["A", "B", "C"],
        ...(rect
          ? ([
              ["A", "E", "D"],
              ["D", "F", "C"],
            ] as const)
          : []),
      ],
      sides: { A: 90, B: 225, C: 315, D: 45, E: 180, F: 270, M: 45 },
      size: 210,
    });
    const stem = `$\\angle ABC=90^\\circ$, $${ol("AB")}=${ol("BC")}$인 직각이등변삼각형 $ABC$의 빗변 $AC$ 위에 점 $D$가 있다. `;
    if (mid)
      return numeric(
        key,
        tag,
        120,
        stem +
          `선분 $AC$의 중점을 $M$이라 하자. 점 $D$는 점 $M$과 $A$ 사이에 있다. 삼각형 $ABC$의 넓이가 $576$이고 $${ol("BD")}=26$일 때 삼각형 $BDM$의 넓이를 구하시오.`,
        [
          "직각삼각형의 빗변의 중점은 외심이므로 $AM=BM=CM$이다. $AB=BC$이므로 중선 $BM$은 $AC$와 수직이다.",
          "삼각형 $ABC$의 넓이는 $AC\\times BM\\div2=BM^2$이므로 $BM^2=576$에서 $BM=24$이다.",
          "직각삼각형 $BDM$에서 $DM^2=26^2-24^2=100$이므로 $DM=10$이다.",
          "따라서 삼각형 $BDM$의 넓이는 $10\\times24\\div2=120$이다.",
        ],
        [
          ["넓이를 반으로 나누지 않음", 240],
          ["AD를 밑변으로 씀 (24−10)×24÷2", 168],
          ["삼각형 ABM을 구함", 288],
          ["삼각형 BCD를 구함 (24+10)×24÷2", 408],
        ],
        image,
        "응용",
      );
    if (rect)
      return numeric(
        key,
        tag,
        18,
        stem +
          `$D$에서 두 변 $AB, BC$에 내린 수선의 발을 각각 $E, F$라 하자. $${ol("BD")}^2=20$이고 직사각형 $BEDF$의 넓이가 $8$일 때 삼각형 $ABC$의 넓이를 구하시오.`,
        [
          "두 예각의 크기가 각각 $45^\\circ$이므로 삼각형 $AED, DFC$는 직각이등변삼각형이다. 따라서 $AE=DE$, $FC=DF$이다.",
          "직사각형의 마주 보는 두 변의 길이가 같으므로 $DF=BE$이다.",
          "직각삼각형 $BED$에서 $DE^2+DF^2=DE^2+BE^2=BD^2=20$이다.",
          "두 삼각형 $AED,DFC$의 넓이의 합은 $(DE^2+DF^2)\\div2=20\\div2=10$이다.",
          "가운데 직사각형의 넓이까지 더하면 $10+8=18$이다.",
        ],
        [
          ["직사각형을 뺌", 10],
          ["직사각형의 넓이까지 반으로 나눔", 14],
          ["직사각형만 답함", 8],
          ["두 삼각형에서 절반을 빠뜨림", 28],
        ],
        image,
        "응용",
      );
    const squared = tag === "두 제곱";
    const data = squared
      ? `${ol("AD")}^2=128, ${ol("DC")}^2=800`
      : `${ratio("ADDC")}=1:2, ${ol("BD")}^2=20`;
    return numeric(
      key,
      tag,
      squared ? 464 : 18,
      stem +
        `$${data}$일 때 ${squared ? "선분 $BD$의 길이의 제곱을" : "삼각형 $ABC$의 넓이를"} 구하시오.`,
      [
        "$D$에서 $AB$에 내린 수선의 발을 $E$라 하자. $DE\\parallel CB$이므로 삼각형 $AED$와 $ABC$는 닮았다.",
        "$AB=BC$이므로 $AE=ED$이다.",
        ...(squared
          ? [
              "직각삼각형 $AED$에서 $AD^2=2DE^2$이므로 $DE^2=128\\div2=64$이다.",
              "$D$에서 $BC$에 내린 수선의 발을 $F$라 하자. 삼각형 $DFC$도 직각이등변삼각형이므로 $DF^2=800\\div2=400$이다.",
              "사각형 $BEDF$는 직사각형이므로 $BE=DF$이다. 따라서 $BD^2=DE^2+BE^2=64+400=464$이다.",
            ]
          : [
              "$AE:EB=AD:DC=1:2$이므로 $ED=x$, $EB=2x$라 놓으면 $AB=3x$이다.",
              "직각삼각형 $BED$에서 $BD^2=(2x)^2+x^2=5x^2=20$이다.",
              "$x^2=4$이고 $x>0$이므로 $x=2$이다.",
              "$AB=BC=3\\times2=6$이므로 넓이는 $6\\times6\\div2=18$이다.",
            ]),
      ],
      squared
        ? [
            ["128과 800을 절반으로 나누기 전에 더함", 928],
            ["464에 넓이 공식을 적용해 다시 반으로 줄임", 232],
            ["두 제곱의 차를 씀", 336],
            [
              "D를 빗변의 중점으로 보아 두 직각변의 절반인 14를 제곱해 두 번 더함",
              392,
            ],
          ]
        : [["D를 빗변의 중점이라고 봄", 20]],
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
    { a: 12, b: 16, c: 20, ask: "BCE" },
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
      names: "ABCDE",
      segs: [
        "AB",
        "BC",
        "CD",
        "DA",
        "AC",
        "AE",
        "CE",
        ...(side || left ? [] : ["OE"]),
        ...(left || ask === "BCE" ? ["BE"] : ["DE"]),
      ],
      sides: {
        A: 135,
        B: 225,
        C: 315,
        D: 45,
        E: 90,
        O: ask === "BCE" ? 0 : 270,
      },
      size: 270,
    });
    const points = pic.points as Record<string, { x: number; y: number }>,
      scale = Math.abs(points.C.x - points.B.x) / b;
    Object.assign(pic, {
      circles: {
        outer: { center: "O", radius: R * scale },
        ...(side ? {} : { inner: { center: "I", radius: r * scale } }),
      },
    });

    const intro =
      "직선 $AD$를 기준으로 점 $B$와 반대쪽에 있는 삼각형 $ABC$의 외접원 위의 점 중 $AE=CE$인 점을 $E$라 하자.";
    const corner = [
      `직각삼각형 $ABC$의 외심을 $O$라 하자. $O$가 빗변 $AC$의 중점이므로 $AC=2\\times${R}=${c}$이다.`,
      "두 삼각형 $EAO,ECO$는 세 변이 각각 같아 합동이다. $\\angle AOE=\\angle COE=90^\\circ$이므로 삼각형 $ACE$는 직각이등변삼각형이다.",
      `따라서 삼각형 $ACE$의 넓이는 $AC\\times OE\\div2=${c}\\times${R}\\div2=${R * R}$이다.`,
    ];
    if (side)
      return numeric(
        ask,
        "두 대각선",
        35,
        "직사각형 $ABCD$에서 삼각형 $ABC$의 외접원의 반지름은 $13$이고 넓이는 $120$이다. " +
          intro +
          " 삼각형 $ADE$의 넓이가 $84$일 때 삼각형 $CDE$의 넓이를 구하시오.",
        [
          ...corner,
          "대각선 $AC$가 직사각형의 넓이를 반으로 나누므로 삼각형 $ACD$의 넓이도 $120$이다.",
          "사각형 $ACDE$를 두 대각선 $AD,CE$로 각각 나누면 삼각형 $ACD, ADE$의 넓이의 합은 삼각형 $ACE,CDE$의 넓이의 합과 같다.",
          "따라서 삼각형 $CDE$의 넓이는 $120+84-169=35$이다.",
        ],
        [["삼각형 ACE와 ABC의 넓이의 차만 답함", 49]],
        pic,
      );
    if (left)
      return numeric(
        ask,
        "두 넓이의 합",
        961,
        "직사각형 $ABCD$에서 삼각형 $ABC$의 외접원과 내접원의 반지름은 각각 $25,6$이다. " +
          intro +
          " 두 삼각형 $ABE, BCE$의 넓이의 합을 구하시오.",
        [
          ...corner,
          "내심과 각 접점을 이으면 직각이 생긴다. 꼭짓점과 내심을 이은 선분이 공통 빗변이고 한 예각도 같아 꼭짓점에서 두 접점까지의 길이는 같다.",
          "두 직각변 위의 접점과 내심, 점 $B$가 정사각형을 이루므로 $AB+BC=50+2\\times6=62$이다.",
          "내심을 세 꼭짓점과 이으면 높이가 $6$인 삼각형 세 개로 나뉘므로 삼각형 $ABC$의 넓이는 $6\\times(62+50)\\div2=336$이다.",
          "사각형 $ABCE$를 두 대각선 $BE,AC$로 각각 나누면 구하는 합은 삼각형 $ABC$와 삼각형 $ACE$의 넓이의 합과 같다.",
          "따라서 구하는 합은 $336+625=961$이다.",
        ],
        [["삼각형 ACE만 더함", 625]],
        pic,
      );

    const steps = [
      `삼각형 $ABC$의 외심을 $O$라 하자. 직각삼각형의 외심은 빗변의 중점이므로 $AC=2\\times${R}=${c}$이다.`,
      `내심에서 두 직각변에 내린 수선과 두 변이 정사각형을 이룬다. 각의 이등분선 양쪽의 직각삼각형이 합동이므로 같은 꼭짓점에서 두 접점까지의 길이는 같다. 따라서 $AB+BC=AC+2\\times${r}=${s}$이다.`,
      `내심과 세 꼭짓점을 이으면 세 삼각형의 높이는 모두 $${r}$이다. 넓이의 합은 $${r}\\times(${s}+${c})\\div2=${(a * b) / 2}$이다.`,
      `정사각형의 네 변을 각각 빗변으로 삼아 안쪽에 합동인 직각삼각형을 하나씩 그린다. 한 꼭짓점에 모인 두 예각의 합이 $90^\\circ$가 되도록 같은 방향으로 돌려 놓으면 두 직각변이 같은 반직선 위에 놓인다. 그 끝점 사이에 남는 네 선분은 길이가 모두 $BC-AB$이고 이웃한 두 선분이 수직이므로 가운데가 정사각형이다. 따라서 $(BC-AB)^2=${c}^2-4\\times${(a * b) / 2}=${d * d}$이다.`,
      `$BC>AB$이므로 $BC-AB=${d}$이다. 합과 차에서 $BC=(${s}+${d})\\div2=${b}$, $AB=${s}-${b}=${a}$이다.`,
      "$O,E$에서 $AD$에 내린 수선의 발을 각각 $M,H$라 하자. $O$를 지나 $AD$와 평행한 직선과 직선 $EH$의 교점을 $T$라 하자.",
      "세 점 $A,O,C$가 일직선 위에 있다. 두 삼각형 $EAO,ECO$는 세 변이 각각 같아 합동이므로 $\\angle AOE=90^\\circ$이다. $OM\\perp OT$이므로 $\\angle AOM=\\angle EOT$이다.",

      `빗변과 한 예각이 같아서 두 직각삼각형 $OMA, OTE$는 합동이다. $OM\\parallel TH$, $OT\\parallel MH$이므로 $OM=TH, OT=MH$이다. 따라서 $MH=OM=${a / 2}$이고 $ET=AM=${b / 2}$이다.`,
      `${top ? `높이는 $EH=ET-HT=${b / 2}-${a / 2}=${alt}$` : side ? `높이는 $HD=MD-MH=${b / 2}-${a / 2}=${alt}$` : left ? `높이는 $AH=AM+MH=${b / 2}+${a / 2}=${alt}$` : `높이는 $AB+EH=${a}+(${b / 2}-${a / 2})=${alt}$`}이다. 따라서 넓이는 $${base}\\times${alt}\\div2=${ans}$이다.`,
    ];
    return numeric(
      ask,
      "반지름과 합동",
      ans,
      `직사각형 $ABCD$에서 $${ol("BC")}>${ol("AB")}$이다. 삼각형 $ABC$의 외접원과 내접원의 반지름은 각각 $${R}, ${r}$이다. ${intro} 삼각형 $${ask}$의 넓이를 구하시오.`,
      steps,
      [
        [
          "두 직각변을 바꾸고 높이 차의 부호를 무시함",
          ((a + b - base) * alt) / 2,
        ],
      ],
      pic,
    );
  },
);

const fold = fixedCatalog(
  [
    { s: 16, t: 8, given: "중점" },
    { s: 18, t: 12, given: "AX" },
    { s: 50, t: 30, given: "BX" },
    { s: 32, t: 8, given: "사다리꼴" },
  ],
  ({ s, t, given }) => {
    const areaOnly = given === "AX",
      side = given === "중점",
      right = given === "사다리꼴",
      x = (s * s - t * t) / (2 * s),
      d = s - x - t,
      u = s - x,
      ans = areaOnly ? (u * s) / 2 : right ? (s * (u + d)) / 2 : s * s + t * t;
    const A: XY = [0, s],
      B: XY = [0, 0],
      C: XY = [s, 0],
      D: XY = [s, s],
      P: XY = [t, 0],
      X: XY = [0, x],
      Y: XY = [s, s - d];
    const image = marked({
      pts: { A, B, C, D, P, X, Y },
      names: "ABCDPXY",
      segs: [
        "AB",
        "BC",
        "CD",
        "DA",
        "XY",
        "XP",
        "YP",
        ["A", "P", { dash: "4 3" }],
      ],
      sides: { A: 135, B: 225, C: 315, D: 45, P: 270, X: 180, Y: 0 },
      size: 214,
    });
    const data = side
      ? `한 변의 길이가 $${s}$이고 점 $P$는 변 $BC$의 중점이다.`
      : right
        ? `$${ol("AX")}=17, ${ol("BX")}=15$이다.`
        : `$${ol(given)}=${given === "AX" ? u : x}, ${ol("BP")}=${t}$이다.`;
    const steps = side
      ? [`$P$는 중점이므로 $BP=${s}\\div2=${t}$이다.`]
      : right
        ? [
            "접는 선 $XY$는 $AP$의 수직이등분선이므로 $AX=PX=17$이고 $XY\\perp AP$이다. 또 $AB=17+15=32$이다.",
            "직각삼각형 $XBP$에서 $BP^2=17^2-15^2=64$이므로 $BP=8$이다.",
          ]
        : [
            "접는 선 $XY$는 $AP$의 수직이등분선이므로 $AX=PX$이고 $XY\\perp AP$이다. 직각삼각형 $XBP$에서 $AX^2=BX^2+BP^2$이다.",
            given === "AX"
              ? `$BX^2=${u}^2-${t}^2=${x * x}$이므로 $BX=${x}$이다.`
              : `$AX^2=${x}^2+${t}^2=${u * u}$이므로 $AX=${u}$이다.`,
            `$AB=${u}+${x}=${s}$이다.`,
          ];
    return numeric(
      given,
      "접는 선",
      ans,
      `정사각형 종이 $ABCD$를 꼭짓점 $A$가 변 $BC$ 위의 점 $P$에 포개지게 접었다. 접는 선이 두 변 $AB, CD$와 만나는 점을 각각 $X,Y$라 한다. ${data} ${areaOnly ? "삼각형 $XPY$의 넓이를" : right ? "사각형 $AXYD$의 넓이를" : `$${ol("XY")}^2$의 값을`} 구하시오.`,
      [
        ...steps,
        ...(areaOnly
          ? [
              "삼각형 $XPY$는 접기 전의 삼각형 $XAY$와 합동이다.",
              "밑변 $AX$에 대한 높이는 $AD$와 같으므로 넓이는 $13\\times18\\div2=117$이다.",
            ]
          : [
              "$X$에서 $CD$에 내린 수선의 발을 $H$라 하자. 사각형 $XBCH$는 직사각형이므로 $XH=AB$이다.",
              ...(side
                ? [
                    "접는 선 $XY$는 선분 $AP$의 수직이등분선이므로 $XY\\perp AP$이다.",
                  ]
                : []),
              "$AP$와 $XH$의 교점을 $Q$라 하자. $AB\\perp XH$, $XY\\perp AP$이므로 $\\angle BAP$와 $\\angle HXY$는 각각 $\\angle AQX$와 더해 $90^\\circ$이다.",
              "그러므로 $\\angle BAP=\\angle HXY$이다. $AB=XH$이고 그 양 끝각이 각각 같아 두 직각삼각형 $ABP,XHY$는 합동이다.",
              ...(right
                ? [
                    "따라서 $HY=BP=8$이다. $DH=AX$이므로 $DY=17-8=9$이다.",
                    "사다리꼴 $AXYD$의 높이는 $AD=32$이므로 넓이는 $(17+9)\\times32\\div2=416$이다.",
                  ]
                : [
                    `따라서 $HY=BP=${t}$이므로 $XY^2=XH^2+HY^2=${s}^2+${t}^2=${ans}$이다.`,
                  ]),
            ]),
      ],
      areaOnly
        ? [["AX 대신 BX를 사용함", 45]]
        : right
          ? [["사다리꼴 넓이에서 반을 빠뜨림", 2 * ans]]
          : [
              [
                side ? "접는 선을 변과 평행하다고 봄" : "높이 차 대신 PC를 씀",
                side ? s * s : s * s + (s - t) ** 2,
              ],
            ],
      image,
    );
  },
);

const contacts = fixedCatalog(
  [
    [3, 4, 5],
    [5, 12, 13],
    [9, 12, 15],

    [6, 8, 10],
  ] as const,
  ([u, v, w]) => {
    const t = u === 9 ? 5 : u === 6 ? 10 : w;
    const a = u * t,
      b = v * t,
      c = w * t,
      d = (u * u * t) / w,
      e = (v * v * t) / w,
      h = (u * v * t) / w,
      r = (u + v - w) / 2;
    const small = (u * r * t) / w,
      big = (v * r * t) / w,
      onBase = u === 6,
      ans = onBase ? small + big : big - small;
    const image = marked({
      pts: {
        A: [0, 0],
        B: [w, 0],
        C: [d / t, h / t],
        D: [d / t, 0],
        I: [(d - small) / t, small / t],
        J: [(d + big) / t, big / t],

        M: [d / t, small / t],
        N: [d / t, big / t],
        K: [(d - small) / t, 0],
        L: [(d + big) / t, 0],
      },
      names: onBase ? "ABCDKL" : "ABCDMN",
      segs: ["AB", "BC", "CA", "CD"],
      sides: { A: 225, B: 315, C: 90, D: 270, M: 180, N: 0, K: 270, L: 270 },
      rights: [["A", "C", "B"]],
      size: u === 5 ? 445 : 336,
    });
    if (u === 5)
      Object.assign((image.labels as Record<string, object>).M!, {
        dx: -15.5,
        dy: 0.01,
      });
    const points = image.points as Record<string, { x: number; y: number }>;
    const scale = (points.B!.x - points.A!.x) / c;
    Object.assign(image, {
      circles: {
        first: { center: "I", radius: small * scale },
        second: { center: "J", radius: big * scale },
      },
    });

    const data =
      u === 5
        ? `$${ratio("ACBC")}=5:12$, $${ol("AB")}=169$`
        : u === 9
          ? `$${ol("AD")}=27$, $${ol("BD")}=48$`
          : u === 3
            ? `$${ol("AC")}=15$, $${ol("AB")}=25$`
            : `$${ol("AC")}=60$, $${ol("BC")}=80$`;
    const where = onBase ? "빗변 $AB$" : "선분 $CD$",
      pair = onBase ? "KL" : "MN";
    return numeric(
      u + ":" + v,
      "공통 수선 위의 접점",
      ans,
      `$\\angle ACB=90^\\circ$인 삼각형 $ABC$의 꼭짓점 $C$에서 빗변 $AB$에 내린 수선의 발을 $D$라 하자. ${data}이다. 삼각형 $ACD$와 삼각형 $BCD$의 내접원이 ${where}에 닿는 점을 각각 $${pair[0]}, ${pair[1]}$이라 할 때 선분 $${pair}$의 길이를 구하시오.`,
      [
        ...(u === 5
          ? [
              "$AC=5x, BC=12x$로 놓으면 $25x^2+144x^2=169^2$이다.",
              "$x^2=169$이고 길이는 양수이므로 $x=13$이다. 따라서 $AC=65, BC=156$이다.",
            ]
          : u === 9
            ? []
            : u === 3
              ? ["피타고라스 정리로 $BC^2=25^2-15^2=400$이므로 $BC=20$이다."]
              : [
                  "피타고라스 정리에서 $AB^2=60^2+80^2$이다. 길이 $20$을 한 단위로 보면 $3^2+4^2=5^2$이므로 $AB=5\\times20=100$이다.",
                ]),
        ...(u === 9
          ? [
              "두 직각삼각형 $ACD, CBD$는 $\\angle ACD=\\angle CBD$이므로 닮았다. 따라서 $AD:CD=CD:BD$이다.",
              "$CD^2=27\\times48=1296$이므로 $CD=36$이다.",
              "피타고라스 정리에 따라 $AC^2=27^2+36^2=2025$, $BC^2=48^2+36^2=3600$이므로 $AC=45, BC=60$이다.",
            ]
          : [
              `직각을 하나씩 갖고 $\\angle A$가 같은 두 삼각형 $ACD, ABC$는 닮았다. $AD:AC=AC:AB$이므로 $AD=${a}^2\\div${c}=${d}$이다.`,
              `$BD=${c}-${d}=${e}$이고 $CD:BC=AC:AB$이므로 $CD=${b}\\times${a}\\div${c}=${h}$이다.`,
            ]),
        "내심에서 두 직각변에 반지름을 내리면 접점 둘과 내심, 직각 꼭짓점이 정사각형을 이룬다. 따라서 직각 꼭짓점에서 각 접점까지의 길이는 반지름과 같다.",
        "내심에서 두 접점으로 그은 반지름은 각각 변에 수직이다. 꼭짓점과 내심을 이은 선분이 공통 빗변이고 한 예각도 같으므로 두 직각삼각형은 합동이다. 따라서 한 꼭짓점에서 두 접점까지의 거리는 같다.",
        `두 직각변의 길이의 합에서 빗변의 길이를 빼면 반지름의 두 배가 남는다. 따라서 $D${pair[0]}=(${d}+${h}-${a})\\div2=${small}$이다.`,
        `마찬가지로 $D${pair[1]}=(${e}+${h}-${b})\\div2=${big}$이다.`,
        onBase
          ? "두 점은 $D$의 양쪽에 있으므로 $KL=12+16=28$이다."
          : `두 점은 $D$에서 같은 쪽에 있으므로 $MN=${big}-${small}=${ans}$이다.`,
      ],
      [
        [
          onBase ? "D에서 같은 쪽이라 보고 뺌" : "D의 양쪽이라 보고 더함",
          onBase ? big - small : small + big,
        ],
        ["지름을 반지름으로 착각함", 2 * ans],
        [onBase ? "DK만 답함" : "DM만 답함", small],
        [onBase ? "DL만 답함" : "DN만 답함", big],
      ],
      image,
    );
  },
);

const offsets = fixedCatalog(
  [
    { u: 3, v: 4, s: 5, k: 15, tag: "네 수선" },
    { u: 3, v: 4, s: 5, k: 5, tag: "한 조각" },
    { u: 3, v: 4, s: 5, k: 20, tag: "두 조각의 차" },
    { u: 3, v: 4, s: 5, k: 10, tag: "두 대각선" },
  ],
  ({ u, v, s, k, tag }) => {
    const side = s * k,
      half = (u * v * k) / s,
      all = 4 * half,
      one = tag === "한 조각",
      diff = tag === "두 조각의 차",
      diag = tag === "네 수선",
      q = (v * v - u * u) / s,
      h = (2 * u * v) / s;
    const A: XY = [0, 0],
      B: XY = [s, 0],
      C: XY = [q + s, h],
      D: XY = [q, h];
    const P: XY = diag
      ? mix(A, C, 5 / 12)
      : [(q + s) / 2, h / 2 + (diff ? 8 / k : one ? -2 / k : 1 / k)];
    const foot = (a: XY, b: XY) =>
      mix(
        a,
        b,
        ((P[0] - a[0]) * (b[0] - a[0]) + (P[1] - a[1]) * (b[1] - a[1])) /
          (s * s),
      );
    const image = marked({
      pts: {
        A,
        B,
        C,
        D,
        P,
        E: foot(A, B),
        F: foot(B, C),
        G: foot(C, D),
        H: foot(D, A),
      },
      names: "ABCDEFGHP",
      segs: [
        "AB",
        "BC",
        "CD",
        "DA",
        "PE",
        "PF",
        "PG",
        "PH",
        ...(diag ? ["AC"] : one || diff ? ["PA", "PB"] : []),
        ...(diff ? ["PC", "PD"] : []),
      ],
      sides: {
        A: 225,
        B: 315,
        C: 45,
        D: 135,
        E: 270,
        F: 0,
        G: 90,
        H: 180,
        P: 45,
      },
      size: 320,
      rights: [
        ["P", "E", "A"],
        ["P", "F", "C"],
        ["P", "G", "C"],
        ["P", "H", "A"],
      ],
    });
    Object.assign((image.labels as Record<string, object>).P!, {
      dx: diff ? 15 : diag ? 13 : 19,
      dy: diff || diag ? -28 : -18,
    });
    const part = (side * (half - 2)) / 2,
      delta = side * 8,
      omit = one ? half - 2 : diff ? half - 8 : diag ? (all * 7) / 12 : 0,
      ans = all - omit;
    const given = one
      ? `삼각형 $PAB$의 넓이가 $${part}$이다. `
      : diff
        ? `삼각형 $PAB$의 넓이가 삼각형 $PCD$의 넓이보다 $${delta}$만큼 크다. `
        : "";
    const ask = diag
      ? "PE+PH"
      : one
        ? "PF+PG+PH"
        : diff
          ? "PE+PF+PH"
          : "PE+PF+PG+PH";
    return numeric(
      tag,
      "수선과 넓이",
      ans,
      `마름모 $ABCD$에서 ${tag === "두 대각선" ? `두 대각선의 길이의 합은 $140$이고 $${ol("BD")}=60$이다.` : one ? `$${ol("AB")}=25, ${ol("AC")}=40$이다.` : `$${ol("AC")}=${2 * v * k}, ${ol("BD")}=${2 * u * k}$이다.`} ${diag ? `대각선 $AC$ 위에 $${ol("AP")}=50$인 점 $P$를 잡는다.` : "마름모 안에 점 $P$를 잡는다."} 점 $P$에서 네 변 $AB, BC, CD, DA$에 내린 수선의 발을 각각 $E,F,G,H$라 한다. 네 수선의 발은 모두 각 변 위에 있다. ${given}$${ask.split("+").map(ol).join("+")}$의 값을 구하시오.`,
      [
        ...(tag === "두 대각선" ? ["$AC=140-60=80$이다."] : []),
        ...(one
          ? [
              "두 대각선은 서로를 수직이등분한다. 교점을 $O$라 하면 $AO=20$이다.",
              "직각삼각형 $AOB$에서 $BO^2=25^2-20^2=225$이므로 $BO=15$이고 $BD=30$이다.",
            ]
          : [
              `마름모의 두 대각선은 서로 수직이등분한다. 교점을 $O$라 하면 $AO=${v * k}$이고 $BO=${u * k}$이다.`,
              `직각삼각형 $AOB$에서 $AB^2=${v * k}^2+${u * k}^2=${side ** 2}$이고 $AB>0$이므로 $AB=${side}$이다.`,
            ]),
        `마름모의 넓이는 $${2 * v * k}\\times${2 * u * k}\\div2=${(all * side) / 2}$이다.`,

        ...(diag
          ? [
              "마름모의 높이는 $5400\\div75=72$이다. 점 $C$에서 직선 $AB$에 내린 수선의 발을 $T$라 하자.",
              "삼각형 $APE$와 $ACT$는 두 각의 크기가 같아 닮았다. $AP:AC=50:120=5:12$이므로 $PE=72\\times5\\div12=30$이다.",
              "대각선 $AC$가 $\\angle DAB$를 이등분하므로 $PE=PH$이다. 따라서 $PE+PH=30+30=60$이다.",
            ]
          : diff
            ? [
                "마주 보는 두 쌍의 변은 각각 평행하고 변의 길이가 모두 같으므로 두 쌍의 평행선 사이 거리는 각각 마름모의 넓이를 한 변의 길이로 나눈 값이다.",
                "$PE+PG=PF+PH=9600\\div100=96$이다.",
                "밑변의 길이가 같은 두 삼각형의 넓이의 차에서 $PE-PG=800\\times2\\div100=16$이다.",
                "따라서 $PE=(96+16)\\div2=56$이고 구하는 합은 $56+96=152$이다.",
              ]
            : [
                "점 $P$와 네 꼭짓점을 이으면 밑변의 길이가 같은 삼각형 네 개로 나뉜다.",
                `네 수선의 길이의 합을 $x$라 하면 네 삼각형의 넓이의 합은 $${side}x\\div2$이다.`,
                `따라서 $x=${(all * side) / 2}\\times2\\div${side}=${all}$이다.`,
                ...(one
                  ? [
                      "삼각형 $PAB$에서 $PE=125\\times2\\div25=10$이므로 답은 $48-10=38$이다.",
                    ]
                  : []),
              ]),
      ],
      [
        diag
          ? ["반대편 두 수선을 더함", 84]
          : ["모든 삼각형의 넓이에서 절반을 빠뜨림", ans / 2],
      ],
      image,
      diag || tag === "두 대각선" ? "응용" : "심화하",
    );
  },
);

export const catalogs = [medians, hyp, outside, fold, contacts, offsets];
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
  midGapEntry(
    "중2",
    "피타고라스 정리의 활용",
    "M2-167",
    "정사각형의 한 꼭짓점을 맞은편 변에 포갠 접는 선의 제곱",
    fold.pick,
  ),
  midGapEntry(
    "중2",
    "피타고라스 정리의 활용",
    "M2-168",
    "빗변에 내린 높이 양쪽 내접원이 공통변에 닿은 두 점의 거리",
    contacts.pick,
  ),
  midGapEntry(
    "중2",
    "피타고라스 정리의 활용",
    "M2-169",
    "마름모 안의 점에서 내린 수선 네 개의 길이의 합",
    offsets.pick,
  ),
];
