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
  difficulty: "기본" | "응용" | "심화하" = "심화하",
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
    { tag: "한쪽 사다리꼴에서 역산", u: 9, from: "DBHF", to: "BGH", lean: 6 },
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
      size: 244,
    });
    Object.assign((image.labels as Record<string, unknown>).F!, {
      dx: 7,
      dy: -17,
    });
    const labels = image.labels as Record<string, unknown>;
    for (const key of "BCH")
      labels[key] = { text: key, position: "S", dx: 0.01, dy: 17 };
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
        "$F$가 $DE$의 중점이고 $FG\\parallel AE$이므로 삼각형 $ADE$에서 $G$는 $AD$의 중점이다. 따라서 $AG=GD=AB\\div4$이다.",
        ...(from !== "GDF"
          ? [
              "$BG:BA=3:4$이고 $GH\\parallel AC$이므로 $BH:BC=3:4$이다.",
              "밑변이 한 직선 위에 있고 높이가 같으므로 삼각형 $BGH, BAH$의 넓이의 비도, 삼각형 $BAH, BAC$의 넓이의 비도 $3:4$이다. 그러므로 삼각형 $ABC$의 넓이를 $16x$라 하면 삼각형 $BGH$의 넓이는 $9x$이다.",
            ]
          : ["삼각형 $ABC$의 넓이를 $16x$라 하자."]),
        ...(from !== "AGHC"
          ? [
              "$AD=DB$, $AE=EC$이므로 높이가 같은 두 삼각형씩 비교하면 삼각형 $ADE$의 넓이는 $ABE$의 절반, $ABE$의 넓이는 $ABC$의 절반이다.",
              "따라서 삼각형 $ADE$의 넓이는 $4x$이다. $GD=DA\\div2$, $DF=DE\\div2$이므로 같은 방법으로 삼각형 $GDF$의 넓이는 삼각형 $ADF$의 절반인 $x$이다.",
              ...(from === "GDF"
                ? [
                    "$BG:BA=BH:BC=3:4$이다. 높이가 같은 삼각형 $BGH, BAH$와 높이가 같은 삼각형 $BAH, BAC$의 넓이의 비가 각각 $3:4$이므로 삼각형 $BGH$의 넓이는 $9x$이다.",
                  ]
                : ["사각형 $DBHF$의 넓이는 $9x-x=8x$이다."]),
            ]
          : []),
        ...(to === "sum"
          ? [
              "사각형 $AGFE$의 넓이는 $4x-x=3x$이므로 두 사각형의 넓이의 합은 $3x+8x=11x$이다.",
            ]
          : []),
        ...(from === "AGHC" || to === "AGHC"
          ? [
              "삼각형 $ABC$와 삼각형 $BGH$의 넓이의 차는 사각형 $AGHC$의 넓이와 같은 $16x-9x=7x$이다.",
            ]
          : []),

        from === "GDF"
          ? `삼각형 $GDF$의 넓이가 $${known}$이므로 $x=${u}$이다.`
          : `$${parts[from]}x=${known}$이므로 $x=${u}$이다.`,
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

const solid = fixedCatalog(
  [
    { a: 13, b: 13, tag: "정사면체" },
    { a: 16, b: 10, tag: "마주 보는 모서리" },
    { a: 12, b: 20, tag: "길이의 비" },
    { a: 14, b: 18, tag: "한 면의 둘레" },
    { a: 18, b: 12, tag: "모서리의 합" },
  ],
  ({ a, b, tag }) => {
    const A: XY = [a * 0.08, a * 0.7],
      B: XY = [-b / 2, 0],
      C: XY = [b / 2, 1],
      D: XY = [0, -a * 0.28],
      dash = { dash: "4 3", stroke_width: 0.95 };
    const image = marked({
      pts: {
        A,
        B,
        C,
        D,
        E: mix(A, B),
        F: mix(B, D),
        G: mix(D, C),
        H: mix(C, A),
      },
      names: "ABCDEFGH",
      segs: [
        "AB",
        "BD",
        "DC",
        "CA",
        "AD",
        ["B", "C", dash],
        "EF",
        "GH",
        ["F", "G", dash],
        ["E", "H", dash],
      ],
      sides: { A: 90, B: 180, C: 0, D: 270, E: 135, F: 225, G: 315, H: 45 },
      size: 247,
    });
    let data = `사면체 $ABCD$에서 $${ol("AD")}=${a}, ${ol("BC")}=${b}$이다.`;
    const prep: string[] = [];
    if (tag === "정사면체")
      data = `모든 모서리의 길이가 $${a}$인 정사면체 $ABCD$가 있다.`;
    if (tag === "길이의 비") {
      data = `사면체 $ABCD$에서 두 모서리 $AD, BC$의 길이의 비가 $3:5$이고 $${ol("AD")}=${a}$이다.`;
      prep.push("$AD:BC=3:5$이므로 $BC=12\\times5\\div3=20$이다.");
    }
    if (tag === "한 면의 둘레") {
      data =
        "사면체 $ABCD$의 한 면 $ABD$의 세 변의 길이의 합은 $46$이고 $\\overline{AB}+\\overline{BD}=32$이다.";
      prep.push("$AD=46-32=14$이다.");
    }
    if (tag === "모서리의 합") {
      data =
        "사면체 $ABCD$의 여섯 모서리의 길이의 합은 $94$이고 $\\overline{AB}+\\overline{BD}+\\overline{DC}+\\overline{CA}=64$, $\\overline{BC}=12$이다.";
      prep.push("$AD=94-64-12=18$이다.");
    }

    const three = tag === "모서리의 합",
      rev = tag === "한 면의 둘레",
      reg = a === b;
    const ans = three ? a + b / 2 : rev ? b : a + b;
    const ask = three
      ? "세 선분 $EF, FG, GH$의 길이의 합"
      : rev
        ? "모서리 $BC$의 길이"
        : "사각형 $EFGH$의 둘레의 길이";
    const wrong: [string, number][] = three
      ? [
          ["두 변만 더함", 15],
          ["중점 연결에서 반으로 나누지 않음", 48],
          ["AD와 BC를 맞바꿈", 21],
          ["세 선분을 모두 AD의 절반으로 봄", 27],
        ]
      : rev
        ? [
            ["FG만 구함", 9],
            ["BC를 두 배로 구함", 36],
            ["둘레를 반으로 나누고 AD를 뺌", 2],
            ["둘레를 두 배로 하고 AD를 뺌", 50],
          ]
        : reg
          ? [["중점 연결 선분을 모서리 전체로 봄", 2 * ans]]
          : [
              ["중점 연결 선분을 모서리 전체로 봄", 2 * ans],
              ["두 변만 더함", ans / 2],
              ["AD에 평행한 두 선분만 반으로 나눔", a + 2 * b],
              ["BC에 평행한 두 선분만 반으로 나눔", 2 * a + b],
            ];
    return numeric(
      tag,
      "네 면의 중점",
      ans,
      data +
        ` 모서리 $AB, BD, DC, CA$의 중점을 차례로 $E,F,G,H$라 하자. ${rev ? "사각형 $EFGH$의 둘레의 길이는 $32$이다. " : ""}${ask}${three ? "을" : "를"} 구하시오.`,
      [
        ...prep,
        `삼각형 $ABD$와 $ACD$에서 두 변의 중점을 연결한 선분의 길이는 나머지 한 변의 길이의 절반이므로 $${ol("EF")}=${ol("HG")}=${ol("AD")}\\div2=${a / 2}$이다.`,
        `두 삼각형 $BDC, BAC$에서도 $${ol("FG")}=${ol("EH")}=${ol("BC")}\\div2${rev ? "" : "=" + b / 2}$이다.`,
        rev
          ? "따라서 둘레는 $2\\times7+\\overline{BC}=32$이므로 $\\overline{BC}=32-14=18$이다."
          : three
            ? "따라서 세 길이의 합은 $9+6+9=24$이다."
            : `따라서 둘레의 길이는 $(${a / 2}+${b / 2})\\times2=${ans}$이다.`,
      ],
      wrong,
      image,
      reg ? "기본" : "응용",
    );
  },
);
const price = fixedCatalog(
  [
    [15, 25, 20, 80],
    [20, 15, 25, 144],
    [25, 40, 30, 80],
    [30, 20, 40, 100],
  ] as const,
  ([a, b, r, k]) => {
    const cost = a * a * k,
      retail = (cost * (100 + r)) / 100,
      other = b * b * k;
    const percent = b === 40,
      bundle = a === 20;
    const answer = percent ? 25 : bundle ? 36000 : other;
    const end = percent
      ? "‘나’ 한 장을 $160000$원에 팔면 이익은 ‘나’ 한 장의 원가의 몇 퍼센트인지 구하시오."
      : bundle
        ? "‘가’ 한 장과 ‘나’ 한 장을 팔아 두 장의 원가 합의 $20\\%$만큼 이익을 얻으려 한다. ‘나’ 한 장은 몇 원에 팔아야 하는지 구하시오."
        : "‘나’ 한 장의 원가는 몇 원인지 구하시오.";
    const errors: [string, number][] = percent
      ? [
          ["판매가를 기준으로 이익을 나눔", 20],
          ["가의 이익률을 그대로 씀", 30],
          ["원가가 길이에 비례한다고 보아 나의 원가를 80000원으로 봄", 100],
          [
            "가의 판매가에 길이비를 곱한 104000원을 원가로 보고 판매가를 기준으로 나눔",
            35,
          ],
        ]
      : bundle
        ? [
            ["나에만 20퍼센트 이익을 붙임", 38880],
            ["가와 같은 이익률을 적용함", 40500],
            ["나의 원가를 답함", 32400],
            ["나의 원가를 길이비로 구함", 48960],
          ]
        : [
            ["길이비를 원가에 적용함", a * b * k],
            ["가의 판매가를 원가로 봄", (other * (100 + r)) / 100],
            ["판매가에 이익률을 곱해 뺌", (other * (10000 - r * r)) / 10000],
            ["판매가에 대각선의 비만 곱함", (a * b * k * (100 + r)) / 100],
          ];
    const content = `서로 닮은 직사각형 액자 덮개 ‘가’와 ‘나’의 대각선 길이는 각각 $${a}\\,\\mathrm{cm}$, $${b}\\,\\mathrm{cm}$이다. 한 장의 원가는 넓이에 정비례한다. ‘가’ 한 장에 원가의 $${r}\\%$만큼 이익을 붙여 $${retail}$원에 팔았다. ${end}`;
    return numeric(
      a + ":" + b,
      "이익과 원가",
      answer,
      content,
      [
        `‘가’의 원가를 $x$원이라 하면 $x+\\dfrac{${r}}{100}x=${retail}$이므로 $x=${retail}\\times\\dfrac{100}{${100 + r}}=${cost}$이다.`,
        `두 대각선은 서로 대응하므로 닮음비는 $${a}:${b}$이고 넓이의 비는 $${a * a}:${b * b}$이다.`,
        `원가의 비도 이와 같으므로 ‘나’의 원가는 $${cost}\\times\\dfrac{${b * b}}{${a * a}}=${other}$원이다.`,
        ...(percent
          ? [
              "‘나’의 이익은 $160000-128000=32000$원이다.",
              "원가를 기준으로 하면 $32000\\div128000\\times100=25$이므로 $25$퍼센트이다.",
            ]
          : bundle
            ? [
                "원가의 합은 $57600+32400=90000$원이다. 두 판매가의 합은 $90000\\times1.2=108000$원이어야 한다.",
                "따라서 ‘나’는 $108000-72000=36000$원에 팔아야 한다.",
              ]
            : []),
      ],
      errors,
      undefined,
      "응용",
    );
  },
);
const travel = fixedCatalog(
  [
    { n: 50000, d: 9, v: 15, t: 0, tag: "편도" },
    { n: 25000, d: 14, v: 6, t: 7, tag: "정지" },
    { n: 80000, d: 6, v: 24, t: 16, tag: "왕복" },
    { n: 40000, d: 7, v: 12, t: 9, tag: "두 구간" },
  ],
  ({ n, d, v, t, tag }) => {
    const km = (n * d) / 100000,
      one = (km * 60) / v,
      both = tag === "왕복",
      split = tag === "두 구간",
      wait = tag === "정지";
    const extra = both
        ? (km * 60) / t
        : split
          ? (t * n * 60) / (100000 * 18)
          : t,
      ans = Math.round(one + extra);
    const detail = both
      ? `돌아올 때는 같은 길을 시속 $${t}\\,\\mathrm{km}$로 달렸다. 왕복하는 데`
      : wait
        ? `도중에 $${t}$분간 멈추었다. 멈춘 시간까지 합해`
        : split
          ? `이어서 지도에서 길이가 $${t}\\,\\mathrm{cm}$인 둘째 구간은 시속 $18\\,\\mathrm{km}$로 달렸다. 두 구간을 모두 가는 데`
          : "이 도로를 가는 데";

    if (!t)
      return numeric(
        tag,
        "축척 역산",
        n,
        "자전거로 시속 $15\\,\\mathrm{km}$로 도로를 따라 달려 $18$분이 걸렸다. 지도에서 이 도로를 따라 잰 거리가 $9\\,\\mathrm{cm}$일 때 축척을 $\\dfrac{1}{n}$이라 하자. 자연수 $n$의 값을 구하시오.",
        [
          "$18$분은 $\\dfrac{18}{60}$시간이므로 실제 거리는 $15\\times\\dfrac{18}{60}=4.5\\,(\\mathrm{km})$이다.",
          "$4.5\\,\\mathrm{km}=450000\\,\\mathrm{cm}$이다.",
          "축척은 지도에서의 거리를 실제 거리로 나눈 값이다. $\\dfrac9{450000}=\\dfrac1{50000}$이므로 $n=50000$이다.",
        ],
        [["실제 거리를 미터까지만 바꿈", 500]],
        undefined,
        "응용",
      );
    const action = wait
      ? `도중에 $${t}$분간 쉬었고, 자전거로 달리는 동안의 속력은 시속 $${v}\\,\\mathrm{km}$였다. 멈춘 시간까지 합해`
      : `자전거로 그 구간을 시속 $${v}\\,\\mathrm{km}$로 달렸다. ${detail}`;
    return numeric(
      tag,
      "지도와 시간",
      ans,
      `축척이 $\\dfrac{1}{${n}}$인 지도에서 ${split ? "첫째 구간을 따라 잰" : "두 지점 사이의 도로를 따라 잰"} 거리는 $${d}\\,\\mathrm{cm}$이다. ${action} 몇 분이 걸렸는지 구하시오.`,
      [
        `지도에서 $1\\,\\mathrm{cm}$는 실제로 $${n}\\,\\mathrm{cm}$이므로 실제 거리는 $${d}\\times${n}=${d * n}\\,(\\mathrm{cm})$이다.`,
        `$1\\,\\mathrm{km}=100000\\,\\mathrm{cm}$이므로 $${d * n}\\div100000=${km}\\,(\\mathrm{km})$이다.`,
        `거리를 속력으로 나누면 시간이므로 ${both ? "갈 때" : split ? "첫째 구간에서" : "움직이는 데"} 걸린 시간은 $${km}\\div${v}\\times60=${one}$분이다.`,
        ...(both
          ? [`돌아오는 데 $${km}\\div${t}\\times60=${extra}$분이 걸린다.`]
          : split
            ? [
                `둘째 구간은 실제로 $${t}\\times${n}\\div100000=${(t * n) / 100000}\\,(\\mathrm{km})$이므로 $${(t * n) / 100000}\\div18\\times60=${extra}$분이 걸린다.`,
              ]
            : []),
        ...(t ? [`따라서 모두 $${one}+${extra}=${ans}$분이 걸렸다.`] : []),
      ],
      [
        [
          "센티미터를 킬로미터로 고칠 때 한 자리 덜 나눔",
          10 * one + (wait ? t : 10 * extra),
        ],
        [
          "한 시간은 100분이라고 봄",
          ((ans - (wait ? t : 0)) * 100) / 60 + (wait ? t : 0),
        ],
        ...(t
          ? ([["첫 구간의 이동 시간만 답함", one]] as [string, number][])
          : []),
      ],
      undefined,
      "응용",
    );
  },
);

function semicircles(ds: readonly number[], one: boolean) {
  const n = ds.reduce((s, t) => s + t),
    names = "ABCDEF".slice(0, ds.length + 1),
    last = names.at(-1)!;
  let x = 0;
  const pts: Record<string, XY> = {
    A: [0, 0],
    O: [n / 2, 0],
    Z: [n / 2, n / 2],
  };
  ds.forEach((d, i) => {
    pts["U" + i] = [x + d / 2, 0];
    x += d;
    pts[names[i + 1]!] = [x, 0];
  });
  const image = marked({
    pts,
    names,
    segs: ["A" + last],
    size: 292,
    sides: Object.fromEntries([...names].map((k) => [k, 270])),
  });
  for (const key of names)
    (image.labels as Record<string, unknown>)[key] = {
      text: key,
      position: "S",
      dx: 0.01,
      dy: 17,
    };
  const circles: Record<string, unknown> = {},
    arcs: Record<string, unknown> = {};
  function half(key: string, center: string, start: string, end: string) {
    circles[key] = {
      center,
      radius: (146 * (pts[end]![0] - pts[start]![0])) / n,
      draw: false,
    };
    arcs["arc" + key] = { circle: key, from: end, to: start, dir: "ccw" };
    return { arc: { circle: key, from: end, to: start, dir: "ccw" } };
  }
  half("big", "O", "A", last);
  const small = ds.map((_, i) =>
    half("inner" + i, "U" + i, names[i]!, names[i + 1]!),
  );
  Object.assign(image, {
    circles,
    arcs,
    regions: {
      rest: {
        fill: "#dbe8f4",
        boundary: one
          ? [
              { arc: { circle: "inner3", from: "E", to: "D", dir: "ccw" } },
              { seg: ["D", "E"] },
            ]
          : [
              { arc: { circle: "big", from: "A", to: last, dir: "cw" } },
              ...small.reverse(),
            ],
      },
    },
  });
  return image;
}
const crescents = fixedCatalog(
  [
    { ds: [2, 5, 3, 6], k: 2, tag: "전체에서 빼기" },
    { ds: [3, 2, 6, 4], k: 2, tag: "작은 반원 기준" },
    { ds: [4, 2, 5, 7], k: 3, tag: "덜어 낸 넓이" },
    { ds: [3, 6, 2, 5, 4], k: 2, tag: "다섯 조각" },
  ],
  ({ ds, k, tag }) => {
    const names = "ABCDEF".slice(0, ds.length + 1),
      last = names.at(-1)!,
      n = ds.reduce((s, t) => s + t),
      sq = ds.map((d) => d * d),
      cut = sq.reduce((s, t) => s + t),
      left = n * n - cut;
    const part = tag === "작은 반원 기준",
      all = tag === "덜어 낸 넓이",
      base = part ? sq[0]! : all ? cut : n * n;
    const reverse = ds[0] === 2;
    const data = reverse
      ? "큰 반원에서 작은 반원들을 모두 뺀 부분의 넓이가"
      : part
        ? "선분 $AB$를 지름으로 하는 작은 반원 하나의 넓이가"
        : all
          ? "작은 반원들의 넓이의 합이"
          : "큰 반원의 넓이가";
    const keys = ds.map((_, i) => names.slice(i, i + 2));
    return numeric(
      ds.join(":"),
      "반원 여러 개",
      reverse ? 72 : left * k,
      `선분 $A${last}$를 점 $${names.slice(1, -1).split("").join(",")}$에서 차례로 나누었다. $${keys.map(ol).join(":")}=${ds.join(":")}$이다. 선분 $A${last}$ 및 각 조각을 지름으로 하는 반원을 모두 같은 쪽에 그렸다. ${data} $${reverse ? left * k : base * k}$일 때 ${reverse ? "선분 $DE$를 지름으로 하는 반원" : "큰 반원에서 작은 반원들을 모두 뺀 부분"}의 넓이를 구하시오.`,
      [
        `작은 반원들의 지름의 비가 $${ds.join(":")}$이므로 큰 반원의 지름은 같은 단위로 $${ds.join("+")}=${n}$에 해당한다.`,
        `반원은 서로 닮았으므로 넓이의 비는 지름의 비를 제곱한 것과 같다. 작은 반원들과 큰 반원의 넓이의 비는 $${sq.join(":")}:${n * n}$이다.`,
        `작은 반원들의 넓이의 합에 해당하는 수는 $${sq.join("+")}=${cut}$이고 남은 부분은 $${n * n}-${cut}=${left}$에 해당한다.`,
        reverse
          ? "구하는 넓이는 $364\\div182\\times36=72$이다."
          : `따라서 남은 넓이는 $${base * k}\\times\\dfrac{${left}}{${base}}=${left * k}$이다.`,
      ],
      [
        ...(reverse
          ? ([
              ["가장 작은 반원을 구함", 8],
              ["비례상수를 빠뜨림", 36],
              ["BC를 지름으로 하는 반원을 구함", 50],
              ["작은 반원 전체를 더함", 148],
            ] as [string, number][])
          : []),
        ds.length === 5
          ? ["작은 반원들의 넓이의 합을 답함", k * cut]
          : all
            ? ["CD를 지름으로 하는 반원을 한 번 더 뺌", k * (left - sq[2]!)]
            : ["가장 작은 조각을 빼지 않음", k * (left + Math.min(...sq))],
        all
          ? ["작은 반원들을 한 번 더 뺌", k * (n * n - 2 * cut)]
          : ["가장 큰 조각을 빼지 않음", k * (left + Math.max(...sq))],
        ["두 번째 조각을 두 번 뺌", k * (left - sq[1]!)],
        all
          ? ["두 번째 조각을 빼지 않음", k * (left + sq[1]!)]
          : ["작은 반원들을 두 번 뺌", k * (n * n - 2 * cut)],
      ],
      semicircles(ds, reverse),
      "응용",
    );
  },
);

const balls = fixedCatalog(
  [
    { a: 2, b: 3, x: 800, y: 2000, cash: 4000 },
    { a: 5, b: 6, x: 1500, y: 2700, cash: 13500 },
    { a: 5, b: 8, x: 750, y: 2400, cash: 24000 },
    { a: 4, b: 6, x: 800, y: 1500, cash: 12000 },
  ],
  ({ a, b, x, y, cash }) => {
    const n = cash / x,
      m = cash / y,
      u = n * a ** 3,
      v = m * b ** 3,
      ans = (100 * v) / u;

    if (a === 2)
      return numeric(
        "단가",
        "부피 차에서 가격",
        2000,
        "구 모양 구슬 ‘가’와 ‘나’의 지름은 각각 $2\\,\\mathrm{cm}$, $3\\,\\mathrm{cm}$이고 ‘가’ 한 개의 값은 $800$원이다. $4000$원을 남김없이 써서 ‘나’만 샀더니 같은 돈으로 ‘가’만 샀을 때보다 부피의 합이 $35\\%$ 더 컸다. ‘나’ 한 개는 몇 원인지 구하시오.",
        [
          "‘가’만 사면 $4000\\div800=5$(개)를 산다. 구는 모두 닮았으므로 한 개씩의 부피의 비는 $2^3:3^3=8:27$이다.",
          "‘가’ 한 개의 부피를 $8$로 놓으면 다섯 개의 부피는 $40$이다.",
          "‘나’만 산 부피는 같은 단위로 $40\\times\\dfrac{135}{100}=54$이므로 $54\\div27=2$(개)를 샀다.",
          "따라서 ‘나’ 한 개의 값은 $4000\\div2=2000$원이다.",
        ],
        [["가격도 지름에 비례한다고 봄", 1200]],
        undefined,
        "응용",
      );
    if (b === 8)
      return numeric(
        "혼합",
        "두 종류를 모두 구매",
        114,
        "구 모양 구슬 ‘가’와 ‘나’의 지름은 각각 $5\\,\\mathrm{cm}$, $8\\,\\mathrm{cm}$이고 한 개의 값은 각각 $750$원, $2400$원이다. $24000$원을 남김없이 써서 두 종류를 각각 한 개 이상 샀다. 산 구슬의 부피의 합은 같은 돈으로 ‘가’만 샀을 때의 몇 퍼센트인지 구하시오.",
        [
          "각각 $a,b$개를 샀다고 하면 $750a+2400b=24000$이다. 양변을 $150$으로 나누면 $5a+16b=160$이다.",
          "$16b=160-5a$는 $5$의 배수이다. $16$과 $5$는 서로소이므로 $b$는 $5$의 배수이다.",
          "$a,b$가 자연수이므로 $0<16b<160$에서 $0<b<10$이다. 따라서 $b=5$만 가능하고 $a=(160-80)\\div5=16$이다.",
          "구는 모두 닮았으므로 한 개씩의 부피의 비는 $5^3:8^3=125:512$이다.",
          "한 개씩의 부피를 각각 $125,512$로 놓으면 구입한 부피의 합은 $16\\times125+5\\times512=4560$이다.",
          "‘가’만 사면 $24000\\div750=32$(개)이고 부피의 합은 $32\\times125=4000$이다.",
          "따라서 $4560\\div4000\\times100=114$이므로 답은 $114$퍼센트이다.",
        ],
        [["지름을 제곱해 부피를 비교함", 90]],
        undefined,
        "응용",
      );

    return numeric(
      a + ":" + b,
      "같은 예산",
      ans,
      `속이 꽉 찬 구 모양 구슬 ‘가’와 ‘나’의 지름은 각각 $${a}\\,\\mathrm{cm}$, $${b}\\,\\mathrm{cm}$이고 한 개의 값은 각각 $${x}$원, $${y}$원이다. $${cash}$원으로 한 종류만 남는 돈 없이 사려고 한다. ‘나’만 살 때 구슬의 부피의 합은 ‘가’만 살 때 구슬의 부피의 합의 몇 퍼센트인지 구하시오.`,
      [
        `‘가’만 사면 $${cash}\\div${x}=${n}$(개), ‘나’만 사면 $${cash}\\div${y}=${m}$(개)를 산다.`,
        `두 구의 닮음비가 $${a}:${b}$이므로 한 개씩의 부피의 비는 $${a}^3:${b}^3=${a ** 3}:${b ** 3}$이다.`,
        `따라서 부피의 합의 비는 $(${n}\\times${a ** 3}):(${m}\\times${b ** 3})=${u}:${v}$이다.`,
        `‘가’만 살 때를 기준으로 하면 $${v}\\div${u}\\times100=${ans}$이므로 $${ans}$퍼센트이다.`,
      ],
      [
        ["부피에 지름의 제곱비를 적용함", (100 * m * b * b) / (n * a * a)],
        ["길이의 비로 셈", (100 * m * b) / (n * a)],
        ["개수만 비교함", (100 * m) / n],
        ["가격 차이를 무시하고 한 개씩 비교함", (100 * b ** 3) / a ** 3],
      ],
      undefined,
      "응용",
    );
  },
);

export const catalogs = [quarter, solid, price, travel, crescents, balls];
export const GAP2_MID_TWO_F: TypeEntry[] = [
  midGapEntry(
    "중2",
    "삼각형의 두 변의 중점을 연결한 선분",
    "M2-158",
    "중점 연결선의 중점에서 평행선을 그어 나눈 넓이",
    quarter.pick,
  ),
  midGapEntry(
    "중2",
    "삼각형의 두 변의 중점을 연결한 선분",
    "M2-159",
    "사면체 네 모서리의 중점으로 만든 사각형의 둘레",
    solid.pick,
  ),
  midGapEntry(
    "중2",
    "닮은 도형의 넓이의 비와 부피의 비",
    "M2-160",
    "이익률과 대각선의 비로 닮은 제품의 원가 정하기",
    price.pick,
  ),
  midGapEntry(
    "중2",
    "닮은 도형",
    "M2-161",
    "축척으로 읽은 경로와 속력으로 소요 시간 구하기",
    travel.pick,
  ),
  midGapEntry(
    "중2",
    "닮은 도형의 넓이의 비와 부피의 비",
    "M2-162",
    "서로 다른 지름의 반원들을 덜어 낸 나머지 넓이",
    crescents.pick,
  ),
  midGapEntry(
    "중2",
    "닮은 도형의 넓이의 비와 부피의 비",
    "M2-163",
    "같은 예산으로 산 두 크기의 구슬의 부피 비교",
    balls.pick,
  ),
];
