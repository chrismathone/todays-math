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
];
