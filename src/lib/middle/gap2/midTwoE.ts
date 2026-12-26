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
    { b: 4, c: 6, h: 7, cos: 5, sin: 12, r: 13, tag: "합에서 한 조각 빼기" },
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
      "삼각형 $ABC$의 변 $AB$ 위에 마름모 $ABDE$를, 변 $AC$ 위에 마름모 $ACFG$를 각각 삼각형의 바깥쪽에 그렸다. 두 선분 $AB$와 $EC$는 양 끝점이 아닌 곳에서 만난다. $\\angle BAE=\\angle CAG$이다. ";
    const lines = [
      "$\\angle EAC$와 $\\angle BAG$는 각각 같은 크기의 $\\angle BAE$와 $\\angle CAG$에 $\\angle BAC$를 더한 각이다.",
      "$AE=AB$, $AC=AG$이므로 두 변과 끼인각이 각각 같은 두 삼각형 $EAC,BAG$는 합동이다.",
      "$AB\\parallel DE$이므로 밑변 $AB$를 공유하는 두 삼각형 $EAB,DAB$의 높이가 같아 넓이도 같다.",
      "두 선분 $AB$와 $EC$가 안쪽에서 만나므로 사각형 $EBCA$를 두 대각선 $AB, EC$로 각각 나눌 수 있다. 따라서 삼각형 $EBC$와 $EAC$의 넓이의 합은 삼각형 $EAB$와 $ABC$의 넓이의 합과 같다.",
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
            ["삼각형 EAB 대신 EAC를 뺌", w - z],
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

const pentagon = fixedCatalog(
  [
    { e: 4, f: 3, g: 6, h: 5, tag: "네 조각" },
    { e: 6, f: 4, g: 5, h: 4, tag: "밑변의 비" },
    { e: 3, f: 6, g: 4, h: 5, tag: "전체에서 한 조각" },
    { e: 5, f: 4, g: 7, h: 7, tag: "남은 밑변" },
  ],
  ({ e, f, g, h, tag }) => {
    // AB, BC, CD, DA를 각각 열 등분한 눈금. 평행사변형 넓이 200.
    const A: XY = [0, 10],
      B: XY = [15, 10],
      C: XY = [12, 0],
      D: XY = [-3, 0];
    const image = marked({
      pts: {
        A,
        B,
        C,
        D,
        E: mix(A, B, e / 10),
        F: mix(B, C, f / 10),
        G: mix(C, D, g / 10),
        H: mix(D, A, h / 10),
      },
      names: "ABCDEFGH",
      segs: [
        "AB",
        "BC",
        "CD",
        "DA",
        "HE",
        "EF",
        "FG",
        "DB",
        "DF",
        ...(tag === "남은 밑변" ? [] : ["AF"]),
      ],
      sides: { A: 135, B: 45, C: 315, D: 225, E: 90, F: 0, G: 270, H: 180 },
      size: 260,
    });
    const u = 100 - e * (10 - h),
      v = (10 - g) * (10 - f),
      w = f * 10,
      t = (10 - e) * f,
      ans = u + v + w - t;
    const lines = [
      (tag === "남은 밑변"
        ? "선분 $AF$를 그으면 다음과 같이 나눌 수 있다. "
        : "") +
        "삼각형 $ABD$는 대각선이 나눈 두 부분 중 하나이므로 넓이가 전체의 절반이다. 따라서 삼각형 $AHE$의 넓이는 전체의 절반에서 사각형 $DBEH$의 넓이를 뺀 값이다.",
      "삼각형 $ADF$는 평행사변형과 밑변과 높이가 같아 넓이가 전체의 절반이다.",
      "나머지 절반은 두 삼각형 $ABF, DCF$이므로 그 넓이의 합도 전체의 절반이다.",
      "따라서 삼각형 $CFG$의 넓이는 전체의 절반에서 삼각형 $ABF, DFG$의 넓이를 뺀 값이다.",
      "평행사변형에서 세 삼각형 $AHE, CFG, BEF$를 잘라 내면 오각형 $HEFGD$가 남는다.",
      "따라서 사각형 $DBEH$와 두 삼각형 $DFG, ABF$의 넓이의 합에서 삼각형 $BEF$의 넓이를 빼면 된다.",
    ];

    const setup =
      "평행사변형 $ABCD$의 네 변 $AB, BC, CD, DA$ 위에 점 $E,F,G,H$를 각각 잡았다. ";
    let data = `사각형 $DBEH$와 세 삼각형 $DFG, ABF, BEF$의 넓이가 차례로 $${u}, ${v}, ${w}, ${t}$`;
    if (tag === "밑변의 비") {
      data = `사각형 $DBEH$와 두 삼각형 $DFG, ABF$의 넓이가 차례로 $${u}, ${v}, ${w}$이고 $${ratio("AEEB")}=3:2$`;
      lines.push(
        `삼각형 $ABF$와 $BEF$의 높이가 같으므로 삼각형 $BEF$의 넓이는 $${w}\\times\\dfrac{2}{3+2}=${t}$이다.`,
      );
    }
    if (tag === "전체에서 한 조각") {
      data = `삼각형 $AHE, DFG, ABF, BEF$의 넓이가 차례로 $${100 - u}, ${v}, ${w}, ${t}$이고 평행사변형 $ABCD$의 넓이가 $200$`;
      lines.push(`사각형 $DBEH$의 넓이는 $200\\div2-${100 - u}=${u}$이다.`);
    }
    if (tag === "남은 밑변") {
      data = `평행사변형 $ABCD$의 넓이는 $200$이고 사각형 $DBEH$와 두 삼각형 $DCF, BEF$의 넓이가 차례로 $${u}, ${100 - w}, ${t}$이다. $${ratio("DGGC")}=3:7$`;
      lines.push(
        `삼각형 $ABF$의 넓이는 $200\\div2-${100 - w}=${w}$이다.`,
        `삼각형 $DFG$와 $DFC$는 $F$에서 직선 $DC$까지의 높이가 같아 삼각형 $DFG$의 넓이는 $${100 - w}\\times\\dfrac{3}{10}=${v}$이다.`,
      );
    }
    lines.push(`따라서 구하는 넓이는 $${u}+${v}+${w}-${t}=${ans}$이다.`);
    return numeric(
      tag,
      "오각형",
      ans,
      setup + data + "일 때 오각형 $HEFGD$의 넓이를 구하시오.",
      lines,
      [
        ["삼각형 BEF를 빼지 않음", u + v + w],
        ["ABF를 더하지 않음", u + v - t],
        ["BEF를 한 번 더 뺌", ans - t],
        ["DFG를 빼먹음", u + w - t],
      ],
      image,
    );
  },
);

const relay = fixedCatalog(
  [
    { a: 3, b: 2, f: 18, e: 42, tag: "바깥에서 안으로" },
    { a: 5, b: 2, f: 50, e: 75, tag: "안쪽에서 복원" },
    { a: 2, b: 1, f: 32, e: 64, tag: "끝 조각 두 개" },
    { a: 3, b: 1, f: 27, e: 45, tag: "비와 안쪽 길이" },
  ],
  ({ a, b, f, e, tag }) => {
    const n = a + b,
      k = a / n,
      total = (f + e) / k,
      h = (f * n * n) / (a * a);
    const A: XY = [4, 10],
      B: XY = [0, 0],
      C: XY = [13, 0];
    const image = marked({
      pts: {
        A,
        B,
        C,
        D: mix(A, B, k),
        E: mix(A, C, k),
        F: mix(A, C, f / total),
        G: mix(A, B, f / (f + e)),
        H: mix(A, C, h / total),
      },
      names: "ABCDEFGH",
      segs: ["AB", "BC", "CA", "DE", "EB", "FG", "DC", "GH"],
      sides: { A: 90, B: 225, C: 315, D: 180, G: 180, E: 0, F: 45, H: 45 },
      size: 256,
    });
    if (b === 1 && a === 3)
      return numeric(
        tag,
        "세 방향",
        24,
        `삼각형 $ABC$의 변 $AB$ 위에 $A,G,D,B$가 이 순서로, 변 $AC$ 위에 $A,F,H,E,C$가 이 순서로 놓여 있다. $DE\\parallel BC$, $FG\\parallel EB$, $GH\\parallel DC$이고 $${ratio("ADDB")}=3:1$이다. $G$는 선분 $AD$의 중점이고 $${ol("HF")}=21$일 때 선분 $EC$의 길이를 구하시오.`,
        [
          "$DE\\parallel BC$이므로 $AE:AC=AD:AB=3:4$이다.",
          "$G$가 $AD$의 중점이므로 $AG:AB=3:8$이고 $GH\\parallel DC$이므로 $AH:AC=AG:AD=1:2$이다.",
          "삼각형 $ABE$에서 $FG\\parallel EB$이므로 $AF:AE=AG:AB=3:8$이다.",
          "$AC$를 같은 길이로 $32$등분하면 $AE$는 $24$칸, $AH$는 $16$칸이고 $AF$는 $24\\times3\\div8=9$칸이다.",
          "$HF$는 $16-9=7$칸이므로 한 칸의 길이는 $21\\div7=3$이다.",
          "$EC$는 $32-24=8$칸이므로 $EC=8\\times3=24$이다.",
        ],
        [["AG와 AD의 비를 AG와 AB의 비로 봄", 42]],
        image,
      );
    const inverse = tag.includes("안쪽"),
      ends = tag === "끝 조각 두 개";
    const given = ends
      ? `${ol("EC")}=${total - f - e}, ${ol("FE")}=${e}`
      : inverse
        ? `${ol("AH")}=${h}`
        : `${ol("AF")}=${f}`;
    const content = `삼각형 $ABC$의 변 $AB$ 위에 $A,G,D,B$가 이 순서로, 변 $AC$ 위에 $A,F,H,E,C$가 이 순서로 놓여 있다. $DE\\parallel BC$, $FG\\parallel EB$, $GH\\parallel DC$이고 $${ratio("ADDB")}=${a}:${b}$, $${given}$일 때 선분 $HF$의 길이를 구하시오.`;
    const work = [
      `삼각형 $ABC$에서 $DE\\parallel BC$이므로 $AD:AB=AE:AC=${a}:${n}$이다.`,
      ...(ends
        ? [
            `$AE:EC=${a}:${b}$이므로 $AE=${total - f - e}\\times${a}\\div${b}=${f + e}$이고 $AF=${f + e}-${e}=${f}$이다.`,
          ]
        : []),
      "삼각형 $ABE$에서 $FG\\parallel EB$이므로 $AF:AE=AG:AB$이다.",
      "삼각형 $ADC$에서 $GH\\parallel DC$이므로 $AH:AC=AG:AD$이다.",
      `$AG=AF\\times\\dfrac{AB}{AE}$이므로 $AH=AF\\times\\dfrac{AB}{AD}\\times\\dfrac{AC}{AE}$이다.`,
      `따라서 $AH=AF\\times\\dfrac{${n}}{${a}}\\times\\dfrac{${n}}{${a}}$이다.`,
      inverse
        ? `$AF=${h}\\times\\dfrac{${a}}{${n}}\\times\\dfrac{${a}}{${n}}=${f}$이다.`
        : `$AH=${f}\\times\\dfrac{${n}}{${a}}\\times\\dfrac{${n}}{${a}}=${h}$이다.`,
      `그러므로 $HF=${h}-${f}=${h - f}$이다.`,
    ];
    return numeric(
      tag,
      "세 방향",
      h - f,
      content,
      work,
      [["비를 한 번만 적용함", inverse ? (h * b) / n : (f * b) / a]],
      image,
    );
  },
);

const paired = fixedCatalog(
  [
    { a: 12, b: 8, k: 1.25, tag: "교점까지" },
    { a: 16, b: 12, k: 1.25, tag: "밑변의 차" },
    { a: 14, b: 10, k: 1.5, tag: "선분 전체" },
    { a: 20, b: 12, k: 1.25, tag: "긴 쪽 조각" },
  ],
  ({ a, b, k, tag }) => {
    const n = a + b,
      w = k * n,
      x = a * k,
      y = b * k,
      rev = tag === "선분 전체",
      end = tag === "밑변의 차";
    const u = 0.55,
      v = Math.sqrt((w / a) ** 2 - u * u),
      B: XY = [-a * u, a * v],
      C: XY = [0, 0];
    const image = marked({
      pts: {
        A: [-a, 0],
        B,
        C,
        D: [b * (1 - u), b * v],
        E: [b, 0],
        X: mix(C, B, b / n),
      },
      segs: ["AE", "AB", "BC", "CD", "DE", "AD"],
      names: "ABCDEX",
      sides: { A: 225, B: 90, C: 270, D: 90, E: 315, X: rev ? 180 : 0 },
      size: 242,
      minW: 220,
    });

    if (a === 20)
      return numeric(
        tag,
        "교점과 넓이",
        27,
        `한 직선 위에 점 $A,C,E$가 이 순서로 있다. 직선 $AE$의 같은 쪽에 두 점 $B,D$가 있고 $\\triangle ABC\\sim\\triangle CDE$이다. 선분 $AD$와 $BC$의 교점을 $X$라 하자. $${ol("AC")}=20, ${ol("CE")}=12$이고 삼각형 $AXC$의 넓이가 $45$일 때 삼각형 $CXD$의 넓이를 구하시오.`,
        [
          "닮은 두 삼각형에서 $\\angle BAC=\\angle DCE$이므로 동위각이 같아 $AB\\parallel CD$이다.",
          "엇각이 같아 $\\angle BAX=\\angle CDX$, $\\angle ABX=\\angle DCX$이므로 삼각형 $ABX$와 $DCX$는 닮았다.",
          "$AX:XD=AB:CD=AC:CE=20:12=5:3$이다.",
          "삼각형 $AXC, DXC$는 밑변 $AX, XD$에 대한 높이가 같으므로 넓이의 비가 $5:3$이다.",
          "따라서 삼각형 $CXD$의 넓이는 $45\\times3\\div5=27$이다.",
        ],
        [["두 삼각형도 닮았다고 보아 비를 제곱함", 16.2]],
        image,
      );

    const given = `${ol("AC")}=${a}, ${end ? ol("AE") : ol("CE")}=${end ? n : b}, ${rev ? ol("BX") : ol("BC")}=${rev ? x : w}`;
    const ask = rev ? "BC" : end ? "CX" : "BX";
    return numeric(
      tag,
      "대응각과 교차선",
      rev ? w : end ? y : x,
      `한 직선 위에 점 $A,C,E$가 이 순서로 있다. 직선 $AE$의 같은 쪽에 두 점 $B,D$가 있고 $\\triangle ABC\\sim\\triangle CDE$이다. 선분 $AD$와 $BC$의 교점을 $X$라 하자. $${given}$일 때 선분 $${ask}$의 길이를 구하시오.`,
      [
        ...(end ? [`$CE=${n}-${a}=${b}$이다.`] : []),
        "닮은 두 삼각형의 대응각 $\\angle BAC$와 $\\angle DCE$가 같으므로 동위각이 같아 $AB\\parallel CD$이다.",
        "엇각이 같아 $\\angle BAX=\\angle CDX$, $\\angle ABX=\\angle DCX$이므로 두 삼각형 $ABX, DCX$는 닮았다.",
        `$BX:CX=AB:DC$이고 처음 닮음에서 $AB:DC=AC:CE=${a}:${b}$이다.`,
        rev
          ? `따라서 $BC=${x}\\times\\dfrac{${n}}{${a}}=${w}$이다.`
          : `$BC=BX+CX$이므로 $${ask}=${w}\\times\\dfrac{${end ? b : a}}{${n}}=${end ? y : x}$이다.`,
      ],
      rev
        ? [
            ["부분을 전체로 보고 나머지를 구함", (x * b) / n],
            ["대응비를 거꾸로 씀", (x * n) / b],
            ["두 부분을 같다고 봄", x * 2],
            ["삼각형 CDE의 DE를 답함", (w * b) / a],
          ]
        : [
            ["두 부분의 비를 바꿈", end ? x : y],
            ["교점이 중점이라고 봄", w / 2],
            [
              "전체 길이에 두 부분의 비를 곱함",
              end ? (w * b) / a : (w * a) / b,
            ],
            ["두 부분의 차를 답함", Math.abs(x - y)],
          ],
      image,
    );
  },
);

const cross = fixedCatalog(
  [
    { a: 4, b: 3, x: 5, y: 8, k: 1, given: "CD", ask: "CP" },
    { a: 7, b: 3, x: 7, y: 8, k: 1, given: "CP", ask: "PD" },
    { a: 5, b: 4, x: 5, y: 9, k: 1, given: "PD", ask: "CD" },
    { a: 3, b: 2, x: 7, y: 11, k: 1, given: "CD", ask: "PD" },
  ],
  ({ a, b, x, y, k, given, ask }) => {
    const z = (x * b) / (a + b);
    const lengths: Record<string, number> = {
      CP: y * k * (a + b),
      PD: x * b * k,
      CD: (y * (a + b) + x * b) * k,
    };
    const A: XY = [4, 13],
      B: XY = [0, 0],
      C: XY = [13, 0],
      D = mix(A, B, a / (a + b)),
      E = mix(A, C, x / (x + y));
    const image = marked({
      pts: { A, B, C, D, E, P: mix(C, D, y / (y + z)) },
      names: "ABCDEP",
      segs: ["AB", "BC", "CA", "CD", "BE"],
      sides: { A: 90, B: 225, C: 315, D: 180, E: 45, P: 270 },
      minW: 310,
      size: 240,
    });

    if (a === 3)
      return numeric(
        "역산",
        "교점에서 두 번째 변으로",
        21,
        `삼각형 $ABC$의 두 변 $AB, AC$ 위에 점 $D,E$를 각각 잡고 두 선분 $CD, BE$의 교점을 $P$라 하자. $${ratio("ADDB")}=3:2$, $${ol("CP")}=55$, $${ol("PD")}=14$, $${ol("AC")}=54$일 때 선분 $AE$의 길이를 구하시오.`,
        [
          "$D$를 지나 $BE$와 평행한 직선이 직선 $AC$와 만나는 점을 $F$라 하자.",
          "삼각형 $ABE$에서 $DF\\parallel BE$이므로 $AF:AE=AD:AB=3:5$이다. 따라서 점 $F$는 $A,E$ 사이에 있다.",
          "$AF:FE=3:2$이므로 $AE:FE=5:2$이다.",
          "삼각형 $CDF$에서 $PE\\parallel DF$이므로 $CE:EF=CP:PD=55:14$이다.",
          "$EF$가 $14$칸이면 $AE$는 $14\\times5\\div2=35$칸이다.",
          "$AE:EC=35:55=7:11$이므로 $AE=54\\times7\\div18=21$이다.",
        ],
        [["AD와 DB의 비가 그대로 AC에 옮겨 간다고 봄", (54 * 3) / 5]],
        image,
      );

    const g = lengths[given]!,
      ans = lengths[ask]!,
      rev = given !== "CD";
    return numeric(
      [a, b, x, y].join(":"),
      "두 분할점",
      ans,
      `삼각형 $ABC$의 두 변 $AB, AC$ 위에 점 $D,E$를 각각 잡고 두 선분 $CD, BE$의 교점을 $P$라 하자. $${ratio("ADDB")}=${a}:${b}$, $${ratio("AEEC")}=${x}:${y}$, $${ol(given)}=${g}$일 때 선분 $${ask}$의 길이를 구하시오.`,
      [
        "$D$를 지나 $BE$와 평행한 직선이 변 $AC$와 만나는 점을 $F$라 하자.",
        `$AC$를 길이가 같은 $${x + y}$개의 부분으로 나누면 $AE$는 $${x}$칸, $EC$는 $${y}$칸이다.`,
        `삼각형 $ABE$에서 $DF\\parallel BE$이므로 $AF:AE=AD:AB=${a}:${a + b}$이다.`,
        `$AF$는 $${x}\\times\\dfrac{${a}}{${a + b}}$칸이므로 $F$는 $A,E$ 사이에 있다.`,
        `따라서 $EF$는 $${x}\\times\\dfrac{${b}}{${a + b}}$칸이다.`,
        `삼각형 $CDF$에서 $PE\\parallel DF$이므로 $CP:PD=CE:EF=${y}:\\left(${x}\\times\\dfrac{${b}}{${a + b}}\\right)=${y * (a + b)}:${x * b}$이다.`,
        `따라서 $${ask}=${g}\\times\\dfrac{${ask === "CD" ? y * (a + b) + x * b : ask === "CP" ? y * (a + b) : x * b}}{${given === "CD" ? y * (a + b) + x * b : given === "CP" ? y * (a + b) : x * b}}=${ans}$이다.`,
      ],
      [
        [
          "교점이 중점이라고 봄",
          given === "CD" ? g / 2 : ask === "CD" ? 2 * g : g,
        ],
      ],
      image,
    );
  },
);

const outer = fixedCatalog(
  [
    [21, 14, 24 / 7],
    [15, 9, 10],
    [32, 20, 6],
    [40, 16, 5],
  ] as const,
  ([a, b, k]) => {
    const twice = 2 * k * (a - b);
    const c = Math.sqrt(
      a * a + b * b - 2 * Math.sqrt((a * b) ** 2 - twice ** 2),
    );
    const x = (a * a + c * c - b * b) / (2 * c),
      A: XY = [x, Math.sqrt(a * a - x * x)],
      B: XY = [0, 0],
      C: XY = [c, 0],
      D: XY = [(c * a) / (a - b), 0],
      E = mix(B, A, 1.36);
    const image = marked({
      pts: { A, B, C, D, E },
      names: "ABCDE",
      segs: ["BE", "BD", "AC", "AD"],
      sides: { A: 135, B: 225, C: 270, D: 315, E: 90 },
      size: 258,
    });
    const s = k * b,
      t = k * a,
      ans = t - s;

    if (a === 15) {
      const wrong: [string, number][] = [
        ["BD 대신 BC를 씀", 6],
        ["BD와 CD 대신 CD와 BC의 비를 씀", 13.5],
        ["BD와 CD 대신 BD와 BC의 비를 씀", 22.5],
        ["BD에 CD를 다시 더해 8 대 3으로 셈", 24],
      ];
      const item = numeric(
        "길이 복원",
        "외각과 넓이",
        15,
        `삼각형 $ABC$에서 변 $BA$를 $A$ 쪽으로 연장하여 점 $E$를 잡았다. $\\angle CAE$의 이등분선이 변 $BC$의 연장선과 점 $D$에서 만나고 점의 순서는 $B,C,D$이다. $${ol("AC")}=9$이고 두 삼각형 $ABC, ACD$의 넓이가 각각 $60, 90$일 때 선분 $AB$의 길이를 구하시오.`,
        [
          "삼각형 $ABD$의 넓이는 $60+90=150$이다.",
          "삼각형 $ABD, ACD$는 꼭짓점 $A$에서 직선 $BD$까지의 높이가 같아 $BD:CD=150:90=5:3$이다.",
          "외각의 이등분선의 성질에 따라 $AB:AC=BD:CD=5:3$이다.",
          "따라서 $AB=9\\times5\\div3=15$이다.",
        ],
        wrong,
        image,
        "응용",
      );
      item.body.distractors = wrong.map(([, v]) => M(v));
      return item;
    }

    return numeric(
      a + ":" + b,
      "외각과 넓이",
      ans,
      `삼각형 $ABC$에서 변 $BA$를 $A$ 쪽으로 연장하여 점 $E$를 잡았다. $\\angle CAE$의 이등분선이 변 $BC$의 연장선과 점 $D$에서 만나고 점의 순서는 $B,C,D$이다. $${ol("AB")}=${a}, ${ol("AC")}=${b}$이고 삼각형 $ACD$의 넓이가 $${s}$일 때 삼각형 $ABC$의 넓이를 구하시오.`,
      [
        `외각의 이등분선의 성질에 따라 $BD:CD=AB:AC=${a}:${b}$이다.`,
        "두 삼각형 $ABD, ACD$는 꼭짓점 $A$에서 직선 $BD$까지의 높이가 같아 넓이의 비도 밑변의 길이의 비와 같다.",
        `삼각형 $ABD$의 넓이는 $${s}\\times\\dfrac{${a}}{${b}}=${t}$이다.`,
        `삼각형 $ABD$에서 삼각형 $ACD$를 빼면 삼각형 $ABC$가 남으므로 답은 $${t}-${s}=${ans}$이다.`,
      ],
      [
        ["BD 대신 BC에 외분비를 적용함", t],
        ["나누어진 두 부분으로 보고 더함", t + s],
        ["두 넓이가 같다고 봄", s],
        ...(a === 21
          ? []
          : ([
              [
                "밑변의 차와 전체의 비를 거꾸로 적용해 ACD에 곱함",
                (s * (a - b)) / a,
              ],
            ] as [string, number][])),
      ],
      image,
      "응용",
    );
  },
);

const feet = fixedCatalog(
  [
    { a: 5, b: 9, t: 28, d: 54, ask: "EAB", base: "EC" },
    { a: 7, b: 4, t: 33, d: 24, ask: "AED", base: "EC" },
    { a: 6, b: 11, t: 34, d: 39, ask: "DEC", base: "BE" },
  ],
  ({ a, b, t, d, ask, base }) => {
    const n = a + b,
      u = (t * a) / n,
      v = t - u,
      h = (t * Math.tan((d * Math.PI) / 180)) / n;
    const A: XY = [0, h * a],
      C: XY = [t, 0];
    const image = marked({
      pts: { A, B: [0, 0], C, D: [t, h * b], E: [u, 0], F: mix(A, C, a / n) },
      names: "ABCDEF",
      segs: ["AB", "BC", "CD", "AC", "BD", "FE", "AE", "ED"],
      rights: [
        ["A", "B", "C"],
        ["B", "C", "D"],
      ],
      sides: { A: 90, B: 225, C: 315, D: 90, E: 270, F: 90 },
      size: 300,
    });
    const top = ask === "AED",
      rev = ask === "EAB",
      y = top ? 180 - 2 * d : rev ? 90 - d : d,
      x = base === "BE" ? u : v;
    return numeric(
      ask + base,
      "수선과 각",
      x + y,
      `선분 $BC$의 양 끝에서 같은 쪽으로 수선 $BA, CD$를 그었다. 두 선분 $AC, BD$의 교점을 $F$, 점 $F$에서 $BC$에 내린 수선의 발을 $E$라 하자. $${ratio("ABCD")}=${a}:${b}, ${ol("BC")}=${t}$이고 $\\angle ${rev ? "AED" : "AEB"}=${rev ? 180 - 2 * d : d}^\\circ$이다. 선분 $${base}$의 길이를 $x$라 하고 $\\angle ${ask}=y^\\circ$라 할 때 $x+y$의 값을 구하시오.`,
      [
        "$AB\\parallel FE\\parallel CD$이므로 엇각이 같고 맞꼭지각이 같아 삼각형 $ABF$와 $CDF$가 닮았다.",
        `$BF:FD=AB:CD=${a}:${b}$이고 삼각형 $BCD$에서 $FE\\parallel CD$이므로 $BE:EC=BF:FD$이다.`,
        `따라서 $x=${t}\\times\\dfrac{${base === "BE" ? a : b}}{${n}}=${x}$이다.`,
        "$AB:DC=BE:CE$이고 $\\angle ABE=\\angle DCE=90^\\circ$이므로 삼각형 $ABE$와 $DCE$는 닮았다.",
        "따라서 $\\angle AEB=\\angle DEC$이고 세 각 $\\angle AEB, \\angle AED, \\angle DEC$의 합은 $180^\\circ$이다.",
        ...(rev
          ? [
              `$\\angle AEB=(180^\\circ-${180 - 2 * d}^\\circ)\\div2=${d}^\\circ$이므로 $y=90-${d}=${y}$이다.`,
            ]
          : top
            ? [`$y=180-2\\times${d}=${y}$이다.`]
            : [`$y=${d}$이다.`]),
        `그러므로 $x+y=${x}+${y}=${x + y}$이다.`,
      ],
      [["밑변의 비를 거꾸로 씀", t - x + y]],
      image,
    );
  },
);

export const catalogs = [rhombi, pentagon, relay, paired, cross, outer, feet];
export const GAP2_MID_TWO_E: TypeEntry[] = [
  midGapEntry(
    "중2",
    "평행선과 삼각형의 넓이",
    "M2-151",
    "두 마름모에서 합동과 평행선을 이용한 넓이 이동",
    rhombi.pick,
  ),
  midGapEntry(
    "중2",
    "평행사변형의 성질",
    "M2-152",
    "평행사변형의 절반에서 공통 부분을 지워 남긴 오각형",
    pentagon.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형에서 평행선 사이의 선분의 길이의 비",
    "M2-153",
    "세 방향의 평행선으로 옮긴 비와 가운데 선분",
    relay.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형에서 평행선 사이의 선분의 길이의 비",
    "M2-154",
    "나란히 놓인 닮은 삼각형의 대응각과 교차선의 길이",
    paired.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형에서 평행선 사이의 선분의 길이의 비",
    "M2-155",
    "서로 다른 비로 나눈 두 변과 맞은편 꼭짓점을 이은 교점",
    cross.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형의 각의 이등분선",
    "M2-156",
    "외각의 이등분선이 만든 바깥 삼각형의 넓이로 원래 넓이 구하기",
    outer.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형에서 평행선 사이의 선분의 길이의 비",
    "M2-157",
    "세 수선과 교차선의 분할비에서 찾는 두 각",
    feet.pick,
  ),
];
