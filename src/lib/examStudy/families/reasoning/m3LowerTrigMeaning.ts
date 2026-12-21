import { stableStringify } from "../../identity";
import { mark, read, requireCondition } from "./foundations/shared";
import { response } from "./lessons/shared";
import { ratio } from "./m2Depth/shared";
import { angle, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningCase, ReasoningFamily } from "./types";

const tex = String.raw;
const section = "삼각비의 뜻";
const [B, C, D, E] = Array.from("BCDE", roman);
const [ab, ac, ad, bc, bd, cd, de] = [
  "AB",
  "AC",
  "AD",
  "BC",
  "BD",
  "CD",
  "DE",
].map(segment);
const BAC = angle("BAC");
const ABC = angle("ABC");
const ACB = angle("ACB");
const AED = angle("AED");
const ACD = angle("ACD");

const style = { padding: 14, font_size: 18 };
const triples = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
  [15, 8, 17],
  [7, 24, 25],
  [20, 21, 29],
] as const;

function parallelFigure(opposite: number, adjacent: number) {
  // Preserve the incidences and the leg order without drawing the true
  // dilation factor or the exact side lengths to scale.
  const height = opposite > adjacent ? 216 : 108;
  return {
    version: 2,
    style,
    points: {
      A: [0, 0],
      B: [180, -height],
      C: [180, 0],
      D: [80, (-height * 4) / 9],
      E: [80, 0],
    },
    labels: {
      A: { text: "A", dx: -13, dy: 10 },
      B: { text: "B", dx: 9, dy: -12 },
      C: { text: "C", dx: 12, dy: 12 },
      D: { text: "D", dx: -12, dy: -13 },
      E: { text: "E", dx: -1, dy: 13 },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      DE: ["D", "E"],
    },
    angles: {
      rightC: { vertex: "C", points: ["A", "B"], right: true, radius: 12 },
      rightE: { vertex: "E", points: ["A", "D"], right: true, radius: 12 },
    },
  };
}

function baseFigure(height: number, whole: number, inner: number) {
  const vertical = height > whole ? 198 : 117;
  const inside = inner * 2 === whole ? 91 : inner * 2 > whole ? 112 : 66;
  return {
    version: 2,
    style,
    points: { A: [0, -vertical], B: [inside, 0], C: [0, 0], D: [182, 0] },
    labels: {
      A: { text: "A", dx: -9, dy: -13 },
      B: { text: "B", dx: 0, dy: 13 },
      C: { text: "C", dx: -13, dy: 10 },
      D: { text: "D", dx: 14, dy: 6 },
    },
    segments: {
      AC: ["A", "C"],
      CD: ["C", "D"],
      AB: ["A", "B"],
      AD: ["A", "D"],
    },
    angles: {
      rightC: { vertex: "C", points: ["A", "D"], right: true, radius: 12 },
    },
  };
}

const sinA = tex`\sin\angle\mathrm{BAC}`;
const tanB = tex`\tan\angle\mathrm{ABC}`;

function parallelAnswer(opposite: number, hypotenuse: number, rest: number) {
  return `$${sinA}=${ratio(opposite, hypotenuse)}$, $${bd}=${rest}$`;
}

function baseAnswer(height: number, inner: number) {
  return `$${bc}=${inner}$, $${tanB}=${ratio(height, inner)}$`;
}

function readParallel(content: string) {
  const [small, opposite, outer] = read(
    content,
    /^직각삼각형 \$\\mathrm\{ABC\}\$에서 \$\\angle\s*\\mathrm\{ACB\}=90\^\{\\circ\}\$이다\. 점 \$\\mathrm\{D\}\$는 선분 \$\\overline\{\\mathrm\{AB\}\}\$의 내부에, 점 \$\\mathrm\{E\}\$는 선분 \$\\overline\{\\mathrm\{AC\}\}\$의 내부에 있다\. \$\\overline\{\\mathrm\{DE\}\}\$와 \$\\overline\{\\mathrm\{BC\}\}\$는 서로 평행하다\. 세 선분 \$\\overline\{\\mathrm\{AD\}\}\$, \$\\overline\{\\mathrm\{DE\}\}\$, \$\\overline\{\\mathrm\{BC\}\}\$의 길이는 차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$이다\. \$\\sin\s*\\angle\s*\\mathrm\{BAC\}\$의 값과 \$\\overline\{\\mathrm\{BD\}\}\$의 길이를 구하고 그 이유를 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  requireCondition(small > opposite && opposite > 0 && outer > opposite);
  // Solve in Cartesian coordinates: the same ray starts at the origin,
  // so its point at the second height has a uniquely determined abscissa.
  const adjacent = Math.sqrt(small * small - opposite * opposite);
  const outerX = (adjacent * outer) / opposite;
  const full = Math.round(Math.hypot(outerX, outer));
  requireCondition(full * opposite === small * outer && full > small);
  return { small, opposite, adjacent, rest: full - small };
}

const legEnd = tex`두 직각변이 주어진 안쪽 삼각형에서 $${sinA}$을 먼저 구하고, $${bd}$의 길이도 구하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`;
const legPrompt = (along: number, up: number, outer: number) =>
  tex`직각삼각형 $${roman("ABC")}$에서 $${ACB}=90^{\circ}$이다. 점 $${D}$는 선분 $${ab}$의 내부에, 점 $${E}$는 선분 $${ac}$의 내부에 있다. $${de}$와 $${bc}$는 서로 평행하다. 안쪽의 직각변 $\overline{\mathrm{AE}}$, $${de}$와 바깥의 직각변 $${bc}$의 길이는 차례로 $${along}$, $${up}$, $${outer}$이다. ${legEnd}`;

function parallelLegCase(
  adjacent: number,
  opposite: number,
  hypotenuse: number,
  scale: number,
): ReasoningCase {
  const [along, up, small, outer, full] = [
    2 * adjacent,
    2 * opposite,
    2 * hypotenuse,
    scale * opposite,
    scale * hypotenuse,
  ];
  const rest = full - small;
  const usingLegs = tex`평행 조건으로 $${AED}=90^{\circ}$이다. 안쪽 두 직각변의 길이를 이용하면 $${ad}^2=${along}^2+${up}^2=${small ** 2}$이다. 빗변의 길이는 양수이므로 $${ad}=${small}$이고, $${sinA}=\frac{${up}}{${small}}=${ratio(up, small)}$이다.`;
  const remaining = tex`작은 삼각형과 큰 삼각형에서 같은 각의 사인이 같으므로 $\frac{${up}}{${small}}=\frac{${outer}}{${ab}}$이다. 따라서 $${ab}=${outer}\times\frac{${small}}{${up}}=${full}$이고 $${bd}=${full}-${small}=${rest}$이다.`;
  return {
    parameters: { along, up, outer, innerLegs: true },
    branch: "안쪽의 두 직각변으로 빗변을 구해 사인으로 옮김",
    figureSpec: parallelFigure(opposite, adjacent),
    content: legPrompt(along, up, outer),
    ...response(
      parallelAnswer(up, small, rest),
      "사인을 구하려면 기준각의 맞은편 변과 빗변을 같은 삼각형에서 찾아야 한다.",
      mark(
        usingLegs,
        "주어진 두 직각변으로 빗변을 구하거나 빗변을 써서 사인을 바르게 나타냈다.",
        "먼저 탄젠트로 두 직각변의 비를 나타낸 다음 피타고라스 정리로 한 단위에 해당하는 빗변을 찾았다.",
        "두 직각변 길이의 비를 그대로 사인으로 썼다.",
      ),
      "두 직각삼각형에서 꼭짓점이 같은 예각이므로 대응하는 변의 비가 같다.",
      mark(
        remaining,
        "사인을 큰 삼각형으로 옮겨 큰 빗변이나 빗변의 차를 구했다.",
        "두 평행한 직각변의 비에서 닮음비를 구해 빗변 길이의 차를 계산했다.",
        "두 빗변이 서로 대응한다는 이유만으로 그 길이가 같다고 보았다.",
      ),
      "구한 값들은 같은 예각과 평행한 두 단면의 위치를 모두 만족한다.",
    ),
  };
}

function readLegCase(content: string) {
  const [along, up, outer] = [...content.matchAll(/\$(\d+)\$/g)].map(([, n]) =>
    Number(n),
  );
  requireCondition(
    along > 0 &&
      up > 0 &&
      outer > up &&
      content === legPrompt(along, up, outer),
  );
  const small = Math.round(Math.hypot(along, up));
  const outerAlong = (along * outer) / up;
  const full = Math.round(Math.hypot(outerAlong, outer));
  requireCondition(
    small ** 2 === along ** 2 + up ** 2 &&
      Number.isInteger(outerAlong) &&
      full ** 2 === outerAlong ** 2 + outer ** 2,
  );
  return { along, up, small, full, rest: full - small };
}

const parallelCrossSection: ReasoningFamily = {
  id: "reasoning-m3-lower-trig-parallel-cross-section",
  grade: "중3",
  section,
  directSelectionOnly: true,
  geometryPoints: "ABCDE",
  title: "평행 단면에서 사인과 빗변의 남은 길이 구하기",
  difficulty: "심화하",
  insight:
    "평행한 두 선분이 만드는 닮은 직각삼각형에서 같은 예각의 사인을 옮기고, 그 비로 바깥 빗변의 남은 부분을 구한다.",
  cases: [
    ...triples.flatMap(([adjacent, opposite, hypotenuse]) =>
      [3, 4, 5, 6].map((scale) => {
        const small = hypotenuse * 2,
          inside = opposite * 2,
          outside = opposite * scale,
          full = hypotenuse * scale,
          rest = full - small;
        const sin = ratio(inside, small);
        return {
          parameters: { small, inside, outside },
          branch:
            opposite > adjacent
              ? "맞은편 직각변이 더 김"
              : "맞은편 직각변이 더 짧음",
          figureSpec: parallelFigure(opposite, adjacent),
          content: tex`직각삼각형 $${roman("ABC")}$에서 $${ACB}=90^{\circ}$이다. 점 $${D}$는 선분 $${ab}$의 내부에, 점 $${E}$는 선분 $${ac}$의 내부에 있다. $${de}$와 $${bc}$는 서로 평행하다. 세 선분 $${ad}$, $${de}$, $${bc}$의 길이는 차례로 $${small}$, $${inside}$, $${outside}$이다. $${sinA}$의 값과 $${bd}$의 길이를 구하고 그 이유를 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
          ...response(
            parallelAnswer(inside, small, rest),
            tex`$${de}$가 $${bc}$와 평행하고 $${bc}$가 $${ac}$에 수직이므로 $${AED}=90^{\circ}$이다.`,
            mark(
              tex`두 직각삼각형 $${roman("ADE")}$와 $${roman("ABC")}$는 $${BAC}$를 같은 예각으로 갖는다. 기준각의 맞은편은 안쪽에서 $${de}$, 바깥쪽에서 $${bc}$이고, 빗변은 각각 $${ad}$와 $${ab}$이다. 따라서 $${sinA}=\frac{${de}}{${ad}}=\frac{${inside}}{${small}}=${sin}$이다.`,
              tex`안쪽 삼각형이 직각임을 설명하고 기준각의 맞은편 변과 빗변을 바르게 찾았거나, 같은 예각의 사인을 정확히 계산했다.`,
              "두 직각과 공통인 예각을 찾아 두 직각삼각형의 닮음을 먼저 설명해도 된다.",
              tex`$${de}$를 맞은편 변으로 쓰고 빗변은 바깥쪽 삼각형의 것을 사용했다.`,
            ),
            tex`두 삼각형은 직각과 예각 하나가 각각 같으므로 닮았다. 같은 예각에 대한 사인이므로 $\frac{${bc}}{${ab}}=\frac{${inside}}{${small}}$이다.`,
            mark(
              tex`따라서 $${ab}=${outside}\times\frac{${small}}{${inside}}=${full}$이다. $${D}$는 $${ab}$의 내부에 있으므로 $${bd}=${ab}-${ad}=${full}-${small}=${rest}$이다.`,
              tex`대응하는 두 변의 비로 바깥 빗변 $${ab}$의 길이를 구했거나, 구한 바깥 빗변에서 안쪽 빗변을 바르게 뺐다.`,
              tex`닮음비 $${inside}:${outside}$로 안쪽 빗변을 늘린 다음 $${ad}$를 빼도 된다.`,
              tex`$${ab}$ 전체의 길이를 $${bd}$의 길이로 썼다.`,
            ),
            tex`구한 바깥 빗변의 길이는 $${ad}$보다 길고 $${outside}:${full}=${inside}:${small}$이므로 주어진 위치와 두 변의 비에도 맞는다.`,
          ),
        };
      }),
    ),
    ...triples.map(([adjacent, opposite, hypotenuse], index) =>
      parallelLegCase(adjacent, opposite, hypotenuse, 7 + (index % 4)),
    ),
  ],
  solve(content, figure) {
    if (content.endsWith(legEnd)) {
      const { along, up, small, rest } = readLegCase(content);
      requireCondition(
        stableStringify(figure) === stableStringify(parallelFigure(up, along)),
      );
      return parallelAnswer(up, small, rest);
    }
    const { opposite, adjacent, small, rest } = readParallel(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(parallelFigure(opposite, adjacent)),
    );
    return parallelAnswer(opposite, small, rest);
  },
  methodEvidence(content) {
    if (content.endsWith(legEnd)) {
      const { along, up, small, full, rest } = readLegCase(content);
      return [
        [tex`=${along}^2+${up}^2=${small ** 2}$`, `$${ad}=${small}$`],
        [`=${full}$`, `=${rest}$`],
      ];
    }
    const { opposite, small, rest } = readParallel(content);
    return [[ratio(opposite, small)], [`=${rest}$`]];
  },
};

function readBase(content: string) {
  const [height, hypotenuse, tail] = read(
    content,
    /^직각삼각형 \$\\mathrm\{ABC\}\$에서 \$\\angle\s*\\mathrm\{ACB\}=90\^\{\\circ\}\$이다\. 점 \$\\mathrm\{D\}\$는 반직선 \$\\overrightarrow\{\\mathrm\{CB\}\}\$ 위에 있고 점 \$\\mathrm\{B\}\$는 선분 \$\\overline\{\\mathrm\{CD\}\}\$의 내부에 있다\. 세 선분 \$\\overline\{\\mathrm\{AC\}\}\$, \$\\overline\{\\mathrm\{AD\}\}\$, \$\\overline\{\\mathrm\{BD\}\}\$의 길이는 차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$이다\. \$\\overline\{\\mathrm\{BC\}\}\$의 길이와 \$\\tan\s*\\angle\s*\\mathrm\{ABC\}\$의 값을 구하고 그 이유를 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  // The printed hypotenuse is a radius about A. Along the positive base
  // the distance to A strictly increases; check the integer contact point.
  const whole = Math.round(
    Math.sqrt((hypotenuse - height) * (hypotenuse + height)),
  );
  requireCondition(
    height > 0 &&
      hypotenuse > height &&
      tail > 0 &&
      whole > tail &&
      whole * whole + height * height === hypotenuse * hypotenuse,
  );
  return { height, whole, inner: whole - tail };
}

const extendedBase: ReasoningFamily = {
  id: "reasoning-m3-lower-trig-extended-base",
  grade: "중3",
  section,
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  title: "연장된 밑변에서 원래 직각삼각형의 탄젠트 구하기",
  difficulty: "심화하",
  insight:
    "연장한 삼각형의 빗변으로 전체 밑변을 구한 뒤, 기준각에 붙는 원래 밑변의 길이를 분리하여 탄젠트를 구한다.",
  cases: triples.flatMap(([base, rise, slant]) =>
    [1, 2, 3, 4].map((offset) => {
      const whole = 2 * base,
        height = 2 * rise,
        hypotenuse = 2 * slant,
        tail = Math.floor((whole * offset) / 5),
        inner = whole - tail;
      const tan = ratio(height, inner);
      const original = tex`\frac{${height}}{${inner}}`;
      return {
        parameters: { height, hypotenuse, tail },
        branch:
          inner * 2 === whole
            ? "안쪽 밑변과 연장한 부분이 같음"
            : inner * 2 > whole
              ? "안쪽 밑변이 더 김"
              : "연장한 부분이 더 김",
        figureSpec: baseFigure(height, whole, inner),
        content: tex`직각삼각형 $${roman("ABC")}$에서 $${ACB}=90^{\circ}$이다. 점 $${D}$는 반직선 $\overrightarrow{\mathrm{CB}}$ 위에 있고 점 $${B}$는 선분 $${cd}$의 내부에 있다. 세 선분 $${ac}$, $${ad}$, $${bd}$의 길이는 차례로 $${height}$, $${hypotenuse}$, $${tail}$이다. $${bc}$의 길이와 $${tanB}$의 값을 구하고 그 이유를 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
        ...response(
          baseAnswer(height, inner),
          tex`$${C}$, $${B}$, $${D}$가 차례로 한 직선 위에 있으므로 $${ACD}=90^{\circ}$이다. $${roman("ACD")}$의 빗변은 $${ad}$이다.`,
          mark(
            tex`직각삼각형 $${roman("ACD")}$에 피타고라스 정리를 적용하면 $${cd}^2=${hypotenuse}^2-${height}^2=${whole * whole}$이다. 선분의 길이는 양수이므로 $${cd}=\sqrt{${whole * whole}}=${whole}$이다.`,
            tex`$${ad}$가 바깥쪽 직각삼각형의 빗변임을 확인하고 피타고라스 정리로 $${cd}^2$을 바르게 나타냈다.`,
            tex`$${ac}^2+${cd}^2=${ad}^2$를 써서 $${cd}$의 길이를 검산해도 된다.`,
            tex`$${ad}$를 안쪽 삼각형의 빗변으로 사용했다.`,
          ),
          tex`$${B}$가 선분 $${cd}$의 내부에 있으므로 $${bc}=${cd}-${bd}=${whole}-${tail}=${inner}$이다.`,
          mark(
            tex`기준각 $${ABC}$는 안쪽 직각삼각형 $${roman("ABC")}$의 각이다. 그 맞은편 직각변은 $${ac}$이고 이 각에 붙은 직각변은 $${bc}$이다. 따라서 $${tanB}=\frac{${ac}}{${bc}}=${original}${tan === original ? "" : `=${tan}`}$이다.`,
            tex`주어진 점의 순서로 $${bc}$의 길이를 바르게 구했거나, 기준각의 맞은편 변과 붙은 직각변을 바르게 지정했다.`,
            tex`$${ABC}$에서 $${ac}:${bc}$를 먼저 적고 분수나 정수로 나타내도 된다.`,
            tex`$${cd}$ 전체를 기준각에 붙은 직각변으로 사용했다.`,
          ),
          tex`$${bc}+${bd}=${inner}+${tail}=${whole}$이므로 구한 밑변은 연장하기 전의 길이와 맞는다.`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { height, whole, inner } = readBase(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(baseFigure(height, whole, inner)),
    );
    return baseAnswer(height, inner);
  },
  methodEvidence(content) {
    const { height, whole, inner } = readBase(content);
    return [[`=${whole}$`], [ratio(height, inner)]];
  },
};

export const m3LowerTrigMeaning = [parallelCrossSection, extendedBase];
