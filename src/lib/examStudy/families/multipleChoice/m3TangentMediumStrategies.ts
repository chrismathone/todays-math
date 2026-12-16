import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "원의 접선";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;

// P is shown at one position on AB. Both marked angles are exactly right.
const surveyFigure = {
  version: 2,
  points: {
    A: [-114, 0],
    H: [0, 0],
    P: [60, 0],
    B: [177, 0],
    O: [0, -100],
    T: [60, -100],
  },
  circles: { disk: { center: "O", radius: 60 } },
  segments: { AB: ["A", "B"], OH: ["O", "H"], OT: ["O", "T"], PT: ["P", "T"] },
  angles: {
    foot: { vertex: "H", points: ["P", "O"], right: true },
    contact: { vertex: "T", points: ["P", "O"], right: true },
  },
  labels: { A: "A", B: "B", H: "H", O: "O", P: "P", T: "T" },
};

const walkFigure = {
  version: 2,
  points: {
    O: [0, 0],
    B: [-200, 100],
    C: [75, 100],
    E: [-80, -60],
    F: [0, 100],
    G: [96, 28],
    M: [-48, 100],
  },
  circles: { disk: { center: "O", radius: 100 } },
  segments: {
    EB: ["E", "B"],
    BC: ["B", "C"],
    CG: ["C", "G"],
    OE: ["O", "E"],
    OF: ["O", "F"],
    OG: ["O", "G"],
  },
  angles: {
    first: { vertex: "E", points: ["B", "O"], right: true },
    middle: { vertex: "F", points: ["C", "O"], right: true },
    last: { vertex: "G", points: ["C", "O"], right: true },
  },
  labels: { O: "O", B: "B", C: "C", E: "E", F: "F", G: "G", M: "M" },
};

const surveySpec = stableStringify(surveyFigure);
const walkSpec = stableStringify(walkFigure);

const surveys = [
  { radius: 5, height: 13, near: 5, far: 16, minimum: 13, maximum: 20 },
  { radius: 8, height: 17, near: 8, far: 20, minimum: 17, maximum: 25 },
  { radius: 21, height: 29, near: 15, far: 21, minimum: 25, maximum: 29 },
  { radius: 7, height: 25, near: 7, far: 18, minimum: 25, maximum: 30 },
  { radius: 7, height: 25, near: 18, far: 32, minimum: 30, maximum: 40 },
];

export const M3_TANGENT_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "integer-sites-with-a-tangent-length-window",
    title: "접선 길이의 두 경계를 만족하는 관측점 세기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "접점의 직각과 중심에서 관측선에 내린 수선에 피타고라스 정리를 적용하여 접선 길이의 범위를 수선의 발 양쪽 거리로 바꾼다.",
    make(rng) {
      const base = pick(rng, surveys);
      const scale = intBetween(rng, 1, 5);
      const radius = base.radius * scale;
      const height = base.height * scale;
      const minimum = base.minimum * scale;
      const maximum = base.maximum * scale;
      const low = base.near * scale;
      const high = base.far * scale;
      const left = intBetween(rng, low + 2, high - 3);
      const right = high + intBetween(rng, 1, 4);
      const baseSquared = height ** 2 - radius ** 2;
      const leftCount = left - low + 1;
      const rightCount = high - low;
      const answer = leftCount + rightCount;
      return {
        parameters: { radius, height, minimum, maximum, left, right },
        figureSpec: structuredClone(surveyFigure),
        stem: tex`중심이 $\mathrm{O}$이고 반지름이 $${radius}$인 원이 있다. $\mathrm{O}$에서 직선 $\overleftrightarrow{\mathrm{AB}}$에 내린 수선의 발을 $\mathrm{H}$라 하고, $\mathrm{H}$는 $\mathrm{A}$와 $\mathrm{B}$ 사이에 있다. $${seg("OH")}=${height}$, $${seg("AH")}=${left}$, $${seg("HB")}=${right}$이다. 선분 $${seg("AB")}$ 위의 점 $\mathrm{P}$에서 원에 그은 접선의 접점을 $\mathrm{T}$라 한다. $${seg("HP")}$가 자연수이고 접선분 $${seg("PT")}$의 길이가 $${minimum}$ 이상 $${maximum}$ 미만인 점 $\mathrm{P}$는 몇 개인가? 그림은 위치 관계만 나타낸다.`,
        answer,
        distractors: [answer + 1, answer - 2, 2 * rightCount, rightCount],
        solution: tex`접점 $\mathrm{T}$에서 반지름 $${seg("OT")}$와 접선분 $${seg("PT")}$는 서로 수직이다. 직각삼각형 $\triangle\mathrm{OTP}$에서 $${seg("PT")}^2=${seg("OP")}^2-${radius}^2$이다. 또 직각삼각형 $\triangle\mathrm{OHP}$에서 $${seg("OP")}^2=${height}^2+${seg("HP")}^2$이다. 두 식을 합치면 $${seg("PT")}^2=${height}^2-${radius}^2+${seg("HP")}^2=${baseSquared}+${seg("HP")}^2$이다.

접선분의 길이가 $${minimum}$ 이상 $${maximum}$ 미만이려면 $${minimum}^2\leq ${baseSquared}+${seg("HP")}^2<${maximum}^2$이어야 한다. 정리하면 $${low ** 2}\leq ${seg("HP")}^2<${high ** 2}$이고, 거리는 음이 아니므로 $${low}\leq ${seg("HP")}<${high}$이다. 첫 경계는 포함하지만 둘째 경계는 포함하지 않는다.

$\mathrm{A}$ 쪽은 $${seg("AH")}=${left}$에서 끝나므로 가능한 거리는 $${low}$부터 $${left}$까지의 자연수로 $${leftCount}$가지이다. $\mathrm{B}$ 쪽은 $${seg("HB")}=${right}>${high}$이므로 $${low}$부터 $${high - 1}$까지 $${rightCount}$가지이다. 같은 거리라도 $\mathrm{H}$의 양쪽에 놓인 점은 서로 다르므로 조건을 만족하는 점은 $${leftCount}+${rightCount}=${answer}$개이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== surveySpec) return NaN;
      const [radius, height, left, right, minimum, maximum] = readNumbers(
        stem,
        /반지름이 \$(\d+)\$.*\\overline\{\\mathrm\{OH\}\}=(\d+).*\\overline\{\\mathrm\{AH\}\}=(\d+).*\\overline\{\\mathrm\{HB\}\}=(\d+).*길이가 \$(\d+)\$ 이상 \$(\d+)\$ 미만/,
      );
      let count = 0;
      for (let offset = -left; offset <= right; offset++) {
        const squared = offset ** 2 + height ** 2 - radius ** 2;
        if (offset !== 0 && squared >= minimum ** 2 && squared < maximum ** 2)
          count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "two-tangent-walks-locate-a-contact",
    title: "접선 길이 기록과 분할비로 접점까지의 거리 복원",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "한 외부 점에서 그은 두 접선의 길이가 같음을 두 점에 적용해 전체 경로를 한 변의 두 배로 바꾸고, 분할점과 접점의 거리를 구한다.",
    make(rng) {
      const [p, q] = pick(rng, [
        [2, 1],
        [3, 2],
        [4, 3],
        [5, 3],
      ] as const);
      const scale = intBetween(rng, 6, 11);
      const bm = p * scale;
      const mc = q * scale;
      const answer = intBetween(rng, 3, mc - 3);
      const bf = bm + answer;
      const cf = mc - answer;
      const first = bf + bm;
      const second = cf + mc;
      const bc = bm + mc;
      return {
        parameters: { p, q, first, second },
        figureSpec: structuredClone(walkFigure),
        stem: tex`중심이 $\mathrm{O}$인 원에 접하는 선분 $${seg("BC")}$의 접점을 $\mathrm{F}$라 한다. $\mathrm{B}$에서 그은 다른 접선의 접점은 $\mathrm{E}$이고, $\mathrm{C}$에서 그은 다른 접선의 접점은 $\mathrm{G}$이다. 선분 $${seg("BC")}$ 위의 점 $\mathrm{M}$은 $${seg("BM")}:${seg("MC")}=${p}:${q}$를 만족한다. $\mathrm{E}$에서 $\mathrm{B}$를 지나 $\mathrm{M}$까지 두 선분을 따라 잰 길이는 $${first}$이고, $\mathrm{M}$에서 $\mathrm{C}$를 지나 $\mathrm{G}$까지 두 선분을 따라 잰 길이는 $${second}$이다. 접점 $\mathrm{F}$와 점 $\mathrm{M}$ 사이의 거리는? 그림은 위치 관계만 나타낸다.`,
        answer,
        distractors: [mc, bf, bc, first],
        solution: tex`한 외부 점에서 같은 원에 그은 두 접선분의 길이는 같다. 따라서 $${seg("BE")}=${seg("BF")}$이고 $${seg("CG")}=${seg("CF")}$이다. 두 경로의 길이 합은 $${seg("EB")}+${seg("BM")}+${seg("MC")}+${seg("CG")}$이다. 점 $\mathrm{M}$과 접점 $\mathrm{F}$는 모두 선분 $${seg("BC")}$ 위에 있으므로 이 합은 $${seg("BF")}+${seg("BC")}+${seg("CF")}=2${seg("BC")}$이다.

따라서 $${seg("BC")}=(${first}+${second})\div2=${bc}$이다. $${seg("BM")}:${seg("MC")}=${p}:${q}$이므로 $${seg("BM")}=${bc}\times\dfrac{${p}}{${p + q}}=${bm}$이고 $${seg("MC")}=${bc}-${bm}=${mc}$이다.

첫 경로에서 $${seg("EB")}+${seg("BM")}=${first}$이므로 $${seg("BF")}=${seg("EB")}=${first}-${bm}=${bf}$이다. $${bf}>${bm}$이므로 선분 $${seg("BC")}$에서 $\mathrm{M}$은 $\mathrm{B}$와 $\mathrm{F}$ 사이에 있다. 따라서 $${seg("MF")}=${seg("BF")}-${seg("BM")}=${bf}-${bm}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== walkSpec) return NaN;
      const [p, q, first, second] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{MC\}\}=(\d+):(\d+).*잰 길이는 \$(\d+)\$이고.*잰 길이는 \$(\d+)\$/,
      );
      for (let scale = 1; scale < first; scale++) {
        const bf = first - p * scale;
        const cf = second - q * scale;
        if (bf > 0 && cf > 0 && bf + cf === (p + q) * scale) {
          return Math.abs(bf - p * scale);
        }
      }
      return NaN;
    },
  }),
];
