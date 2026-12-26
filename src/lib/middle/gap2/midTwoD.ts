/** 중2-2. 경우의 수에서 기하의 성질까지. */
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
  named: Named[],
  figureSpec?: Record<string, unknown>,
): Built {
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
      difficulty: "응용",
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

const rad = (deg: number) => (deg * Math.PI) / 180;
const tanD = (deg: number) => Math.tan(rad(deg));
const angle = (a: string) => `\\angle ${a}`;
const degrees = (n: number | string) => `${n}^\\circ`;
function degreeTask(...args: Parameters<typeof numeric>): Built {
  const item = numeric(...args);
  const unit = (s: string) => s.slice(0, -1) + "^\\circ$";
  return {
    ...item,
    body: {
      ...item.body,
      answer: unit(item.body.answer),
      distractors: (item.body.distractors ?? []).map(unit),
    },
  };
}

type TrapData = {
  u: number;
  v: number;
  leg: number;
  kind: "분할" | "넓이" | "둘레";
};
export const TRAPEZOID_CATALOG = fixedCatalog<TrapData>(
  [
    { u: 30, v: 40, leg: 50, kind: "분할" },
    { u: 130, v: 312, leg: 338, kind: "넓이" },
    { u: 272, v: 510, leg: 578, kind: "둘레" },
  ],
  ({ u, v, leg: w, kind }) => {
    // 직교하는 대각선 위에서 O까지 거리가 u, v인 점을 좌우 한 쌍씩 놓는다.
    const s = u * Math.SQRT1_2,
      t = v * Math.SQRT1_2;
    const a: XY = [-s, s],
      b: XY = [s, s],
      c: XY = [t, -t],
      d: XY = [-t, -t];
    const scale = (u * v) / (w * w);
    const image = marked({
      pts: {
        A: a,
        B: b,
        C: c,
        D: d,
        O: [0, 0],
        E: [-(s + t) * scale, (t - s) * scale],
        F: [(s + t) / 2, (s - t) / 2],
      },
      segs: ["AB", "BC", "CD", "DA", "AC", "BD", "EF"],
      names: "ABCDEFO",
      sides: { A: 135, B: 45, C: 315, D: 225, E: 180, F: 0, O: 270 },
      rights: [
        ["A", "O", "B"],
        ["A", "E", "O"],
      ],
      size: 226,
    });
    const area = (u * v) / 2,
      pre: string[] = [];
    let info = "";
    if (kind === "분할") {
      info = `$${ol("AO")}=${u}$, $${ol("OD")}=${v}$, $${ol("AD")}=${w}$`;
      pre.push(`삼각형 $AOD$의 넓이는 $${u}\\times${v}\\div2=${area}$이다.`);
    } else if (kind === "넓이") {
      info = `삼각형 $AOD$의 넓이가 $${area}$이고 $${ol("BC")}=${w}$`;
    } else {
      info = `삼각형 $AOD$의 둘레가 $${u + v + w}$이고 $${ol("BC")}=${w}$, $${ol("OD")}-${ol("AO")}=${v - u}$`;
      pre.push(
        `$${ol("AD")}=${ol("BC")}=${w}$이므로 $${ol("AO")}+${ol("OD")}=${u + v + w}-${w}=${u + v}$이다.`,
        `두 수의 합과 차에서 $${ol("AO")}=${u}$, $${ol("OD")}=${v}$이므로 삼각형 $AOD$의 넓이는 $${u}\\times${v}\\div2=${area}$이다.`,
      );
    }
    const oe = (2 * area) / w,
      of = w / 2;
    return numeric(
      kind,
      "두 수선",
      oe + of,
      `$${ol("AB")}\\parallel${ol("DC")}$이고 $${ol("AD")}=${ol("BC")}$인 등변사다리꼴 $ABCD$의 두 대각선이 점 $O$에서 수직으로 만난다. 점 $O$를 지나고 $AD$에 수직인 직선이 두 변 $AD$, $BC$와 만나는 점을 각각 $E,F$라 하자. ${info}일 때 선분 $EF$의 길이를 구하시오.`,
      [
        ...pre,
        `밑변을 $AD$로 놓고 높이를 구하면 $${ol("OE")}=2\\times${area}\\div${w}=${oe}$이다.`,
        "등변사다리꼴의 두 밑각은 같고 $AD=BC$, $AB$는 공통이므로 삼각형 $BAD$와 $ABC$는 합동이다.",
        "두 밑각에서 같은 크기의 $\\angle ABD$, $\\angle BAC$를 각각 빼면 $\\angle OAD=\\angle OBC$이다. 또 $OA\\perp OB$, $AD\\perp OF$이므로 $\\angle BOF=\\angle OAD$이다.",
        "직각삼각형 $BOC$의 빗변의 중점을 $M$이라 하면 $OM=BM=CM$이므로 $\\angle BOM=\\angle OBM=\\angle BOF$이다.",
        "두 반직선 $OM$과 $OF$는 $OB$의 같은 쪽에서 같은 각을 이루므로 $M,F$는 일치한다.",
        `따라서 $${ol("OF")}=${w}\\div2=${of}$이고 $${ol("EF")}=${oe}+${of}=${oe + of}$이다.`,
      ],
      [
        { name: "양쪽 모두 빗변의 중점까지 길이로 봄", v: w },
        { name: "양쪽 모두 같은 높이라고 봄", v: 2 * oe },
        { name: "삼각형의 넓이를 밑변으로만 나눔", v: oe / 2 + of },
        { name: "교점에서 수선의 발까지의 길이만 답함", v: oe },
      ],
      image,
    );
  },
);

type BigRow = {
  form: "전체" | "겹침" | "차";
  w: number;
  h: number;
  tilt: number;
};
export const BIG_CATALOG = fixedCatalog<BigRow>(
  [
    { form: "전체", w: 16, h: 7, tilt: 2 },
    { form: "겹침", w: 12, h: 8, tilt: -3 },
    { form: "차", w: 18, h: 6, tilt: 3 },
  ],
  ({ form, w, h, tilt: k }) => {
    const p: Record<string, XY> = {
      A: [0, 0],
      B: [w, 0],
      C: [w + k, h],
      D: [k, h],
      E: [w / 2, 0],
      F: [k + w / 2, h],
      P: [w - k, -h],
      Q: [w + 2 * k, 2 * h],
    };
    const image = marked({
      pts: p,
      segs: ["AB", "BC", "CD", "DA", "DP", "AQ", "PB", "CQ", "EF", "AP"],
      names: "ABCDEFQP",
      sides: { A: 180, B: 0, C: 0, D: 135, E: 225, F: 90, Q: 45, P: 315 },
      size: 223,
    });
    const one = (w * h) / 4;
    const setup =
      "그림과 같이 평행사변형 $ABCD$의 두 변 $AB$, $DC$의 중점을 각각 $E,F$라 하자. 직선 $DE$와 $AF$가 직선 $BC$와 만나는 점을 각각 $P,Q$라 하자.";
    const ask =
      form === "차"
        ? `삼각형 $APQ$와 삼각형 $AEF$의 넓이의 차가 $${5 * one}$일 때 평행사변형 $ABCD$의 넓이를 구하시오.`
        : `평행사변형 $ABCD$의 넓이가 $${4 * one}$일 때 ${form === "전체" ? "삼각형 $APQ$의 넓이를" : "평행사변형 $ABCD$와 삼각형 $APQ$가 겹치는 부분의 넓이를"} 구하시오.`;
    const lines = [
      "$AE=EB$이고 $AD$와 $BP$는 평행하므로 엇각이 같아 두 삼각형 $AED,BEP$는 한 변과 양 끝각이 같아 합동이다.",
      "따라서 $AD=BP$이다. 마찬가지로 $DF=FC$이고 $AD$와 $CQ$가 평행하므로 두 삼각형 $DFA,CFQ$는 합동이고 $AD=CQ$이다.",
      "$AD=BC$이므로 $PB=BC=CQ$이다.",
      "삼각형 $APB,ABC,ACQ$는 밑변이 같고 높이도 같아서 각각 평행사변형의 넓이의 절반이다.",
    ];
    if (form === "차")
      lines.push(
        "사각형 $AEFD$는 마주 보는 한 쌍의 변이 평행하고 길이가 같아 평행사변형이다. 그 넓이는 원래 넓이의 절반이다.",
        "따라서 삼각형 $AEF$의 넓이는 원래의 $\\dfrac14$이다. 이 넓이를 $x$라 하면 삼각형 $APQ$의 넓이는 $6x$이다.",
        `$6x-x=${5 * one}$에서 $x=${one}$이므로 평행사변형의 넓이는 $4\\times${one}=${4 * one}$이다.`,
      );
    else {
      lines.push(
        `따라서 삼각형 $APQ$의 넓이는 $${4 * one}\\div2\\times3=${6 * one}$이다.`,
      );
      if (form === "겹침")
        lines.push(
          "삼각형 $APQ$에서 평행사변형 밖에 놓인 부분은 두 삼각형 $APB,CFQ$이다.",
          `삼각형 $CFQ$의 넓이는 합동인 삼각형 $DFA$의 넓이와 같고, 밑변 $DF$가 $DC$의 절반이므로 $${4 * one}\\div2\\div2=${one}$이다.`,
          `구하는 넓이는 $${6 * one}-${2 * one}-${one}=${3 * one}$이다.`,
        );
    }
    const values =
      form === "차"
        ? [6, 5, 2, 3]
        : form === "겹침"
          ? [4, 2, 5, 6]
          : [4, 5, 3, 2];
    const names =
      form === "차"
        ? [
            "큰 삼각형을 답함",
            "차이를 그대로 답함",
            "작은 평행사변형을 답함",
            "겹치는 넓이를 구함",
          ]
        : form === "겹침"
          ? [
              "밖의 APB만 뺌",
              "양쪽 모두 절반씩 뺌",
              "밖의 CFQ만 뺌",
              "APQ 전체를 구함",
            ]
          : [
              "원래 넓이로 답함",
              "CFQ를 더하지 않음",
              "겹치는 부분만 답함",
              "세 조각 중 하나만 셈",
            ];
    return numeric(
      form,
      "두 중점",
      (form === "차" ? 4 : form === "겹침" ? 3 : 6) * one,
      setup + " " + ask,
      lines,
      names.map((name, i) => ({ name, v: values[i] * one })),
      image,
    );
  },
);

type Extension = {
  beta: number;
  base: number;
  given: string;
  ask: string;
  target: number;
  work: string[];
  err: [string, number][];
};
export const PARALLEL_CATALOG = fixedCatalog<Extension>(
  [
    {
      beta: 33,
      base: 68,
      given: `$\\angle BDC=${degrees(33)}$`,
      ask: "DBE",
      target: 114,
      work: [
        "따라서 $\\angle BDE=\\angle BED=33^\\circ$이고 $\\angle DBE=180^\\circ-2\\times33^\\circ=114^\\circ$이다.",
      ],
      err: [
        ["밑각 하나만 뺌", 147],
        ["두 밑각의 합으로 답함", 66],
        ["두 대각선이 수직이라고 봄", 90],
        ["주어진 각의 여각을 구함", 57],
      ],
    },
    {
      beta: 41,
      base: 64,
      given: "$\\angle ADC=64^\\circ$, $\\angle ADB=23^\\circ$",
      ask: "BEC",
      target: 41,
      work: [
        "$\\angle BDE=64^\\circ-23^\\circ=41^\\circ$이다.",
        "그러므로 $\\angle BEC=\\angle BED=\\angle BDE=41^\\circ$이다.",
      ],
      err: [
        ["두 각을 더함", 87],
        ["꼭지각을 구함", 98],
        ["밑각을 대각선이 이등분한다고 봄", 32],
        ["각 ADB와 같다고 봄", 23],
      ],
    },
    {
      beta: 27,
      base: 58,
      given: "$\\angle DBE=126^\\circ$, $\\angle CBE=31^\\circ$",
      ask: "BCD",
      target: 58,
      work: [
        "따라서 $\\angle BEC=\\angle BED=(180^\\circ-126^\\circ)\\div2=27^\\circ$이다.",
        "삼각형 $CBE$에서 $\\angle BCD$는 외각이므로 $\\angle BCD=31^\\circ+27^\\circ=58^\\circ$이다.",
      ],
      err: [
        ["C의 이웃한 각으로 답함", 122],
        ["두 밑각의 합을 하나의 밑각으로 씀", 85],
        ["각 DBE를 이등분한 값에 CBE를 더함", 94],
        ["삼각형 DBE의 밑각만 답함", 27],
      ],
    },
  ],
  ({ beta, base, given, ask, target, work, err }) => {
    const s = 1 / tanD(beta),
      t = 1 / tanD(base),
      a = (s - t) / 2,
      c = (s + t) / 2;
    const image = marked(
      {
        pts: {
          A: [-a, 1],
          B: [a, 1],
          C: [c, 0],
          D: [-c, 0],
          E: [c + 2 * a, 0],
          O: [0, c / s],
        },
        segs: ["AB", "BC", "CD", "DA", "AC", "BD", "BE", "CE"],
        names: "ABCDE",
        sides: { A: 135, B: 90, C: 270, D: 225, E: 315 },
        size: 269,
      },
      "ABCDEO",
    );
    return degreeTask(
      ask,
      "등변사다리꼴",
      target,
      `등변사다리꼴 $ABCD$에서 $AB\\parallel DC$이고 $${ol("AD")}=${ol("BC")}$이다. 점 $B$를 지나고 대각선 $AC$와 평행한 직선이 변 $DC$의 연장선과 점 $E$에서 만난다. ${given}일 때 $${angle(ask)}$의 크기를 구하시오.`,
      [
        "$AB\\parallel CE$, $AC\\parallel BE$이므로 사각형 $ABEC$는 평행사변형이다.",
        "따라서 $\\overline{BE}=\\overline{AC}$이다.",
        "등변사다리꼴의 두 대각선의 길이가 같으므로 $\\overline{BD}=\\overline{AC}=\\overline{BE}$이다.",
        "그러므로 삼각형 $DBE$는 두 밑각 $\\angle BDE,\\angle BED$의 크기가 같은 이등변삼각형이다.",
        ...work,
      ],
      err.map(([name, v]) => ({ name, v })),
      image,
    );
  },
);

type Diamond = { wide: number; form: "한 각" | "비" | "역" };
export const RHOMBUS_CATALOG = fixedCatalog<Diamond>(
  [
    { wide: 74, form: "한 각" },
    { wide: 105, form: "비" },
    { wide: 78, form: "역" },
  ],
  ({ wide: a, form }) => {
    const b = 180 - a,
      x = 120 - a / 2,
      y = 30 + a / 2,
      d = Math.abs(x - y);
    const u = Math.cos(rad(a)),
      v = Math.sin(rad(a));
    const image = marked({
      pts: {
        A: [0, 0],
        B: [1, 0],
        C: [1 + u, v],
        D: [u, v],
        E: [0.5, Math.sin(rad(60))],
      },
      segs: ["AB", "BC", "CD", "DA", "AE", "BE", "DE", "CE"],
      names: "ABCDE",
      sides: { A: 225, B: 315, C: 45, D: 135, E: 270 },
      size: 248,
    });
    const reverse = form === "역";
    const data =
      form === "한 각"
        ? `$\\angle DAB=${degrees(a)}$일 때`
        : form === "비"
          ? "$\\angle DAB:\\angle ABC=7:5$일 때"
          : `$\\angle ADE$의 크기가 $\\angle BCE$의 크기보다 $${degrees(d)}$만큼 클 때`;
    const lines = [
      "마름모의 네 변의 길이는 같고, 정삼각형의 세 변의 길이도 같으므로 $\\overline{AD}=\\overline{AE}$, $\\overline{BC}=\\overline{BE}$이다.",
      "따라서 삼각형 $ADE$와 $BCE$는 각각 이등변삼각형이다.",
    ];
    if (form === "비")
      lines.push(
        "마름모의 이웃한 두 각의 합은 $180^\\circ$이므로 $\\angle DAB=180^\\circ\\times\\dfrac{7}{12}=105^\\circ$이다.",
      );
    if (reverse)
      lines.push(
        "$\\angle DAB=x$라 하면 $\\angle ABC=180^\\circ-x$이다.",
        "$\\angle DAE=x-60^\\circ$, $\\angle CBE=120^\\circ-x$이다.",
        "두 이등변삼각형의 밑각은 각각 $\\angle ADE=(240^\\circ-x)\\div2$, $\\angle BCE=(60^\\circ+x)\\div2$이다.",
        `두 각의 차에서 $90^\\circ-x=${degrees(d)}$이므로 $x=${degrees(a)}$이다.`,
      );
    else
      lines.push(
        `$\\angle ABC=180^\\circ-${degrees(a)}=${degrees(b)}$이다.`,
        `정삼각형의 한 각이 $60^\\circ$이므로 $\\angle DAE=${degrees(a - 60)}$, $\\angle CBE=${degrees(b - 60)}$이다.`,
        `따라서 $\\angle ADE=(180^\\circ-${degrees(a - 60)})\\div2=${degrees(x)}$이다.`,
        `같은 방법으로 $\\angle BCE=(180^\\circ-${degrees(b - 60)})\\div2=${degrees(y)}$이다.`,
        `따라서 두 각의 크기의 차는 $${degrees(Math.max(x, y))}-${degrees(Math.min(x, y))}=${degrees(d)}$이다.`,
      );
    const err: [string, number][] = reverse
      ? [
          ["두 각을 반대로 뺌", b],
          ["밑각의 차 대신 꼭지각의 차로 둠", 90 - d / 2],
          ["한 밑각만 변한다고 봄", 90 - 2 * d],
          ["정삼각형의 한 각에 차를 더함", 60 + d],
        ]
      : [
          ["두 꼭지각의 차를 그대로 씀", 2 * d],
          ["밑각에서 한 번 더 반으로 나눔", d / 2],
          ["두 꼭지각의 합을 구함", 60],
          ["두 이등변삼각형의 밑각의 합으로 답함", 150],
        ];
    return degreeTask(
      form,
      "마름모",
      reverse ? a : d,
      `마름모 $ABCD$ 안에 변 $AB$를 한 변으로 하는 정삼각형 $ABE$가 있다. ${data} ${reverse ? "$\\angle DAB$의 크기를" : "$\\angle ADE$와 $\\angle BCE$의 크기의 차를"} 구하시오.`,
      lines,
      err.map(([name, v]) => ({ name, v })),
      image,
    );
  },
);

export const GAP2_MID_TWO_D: TypeEntry[] = [
  midGapEntry(
    "중2",
    "등변사다리꼴, 여러 가지 사각형",
    "M2-147",
    "대각선이 직교하는 등변사다리꼴의 교점을 지나 한 옆변에 수직인 선분의 길이",
    TRAPEZOID_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "평행사변형의 성질",
    "M2-148",
    "평행사변형의 마주 보는 두 변의 중점을 지나 그은 두 직선으로 만든 큰 삼각형의 넓이",
    BIG_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "등변사다리꼴, 여러 가지 사각형",
    "M2-149",
    "등변사다리꼴에서 대각선에 평행한 직선으로 만든 삼각형의 각",
    PARALLEL_CATALOG.pick,
  ),
  midGapEntry(
    "중2",
    "직사각형, 마름모, 정사각형",
    "M2-150",
    "마름모 안쪽 정삼각형에서 생기는 두 이등변삼각형의 밑각 차",
    RHOMBUS_CATALOG.pick,
  ),
];
