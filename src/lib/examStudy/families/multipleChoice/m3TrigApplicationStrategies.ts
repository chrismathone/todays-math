import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "삼각비의 활용";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;
const squareCm = tex`\,\mathrm{cm}^2`;
const meters = tex`\,\mathrm{m}`;

// Each labelled vertex lies on a distinct side of the enclosing rectangle.
const frameFigure = {
  version: 2,
  points: {
    A: [100, 0],
    B: [340, -120],
    C: [300, -200],
    D: [60, -80],
    H: [340, 0],
    U: [60, 0],
    V: [340, -200],
    W: [60, -200],
  },
  segments: {
    AB: ["A", "B"],
    BC: ["B", "C"],
    CD: ["C", "D"],
    DA: ["D", "A"],
    UA: ["U", "A"],
    AH: ["A", "H"],
    HB: ["H", "B"],
    BV: ["B", "V"],
    VC: ["V", "C"],
    CW: ["C", "W"],
    WD: ["W", "D"],
    DU: ["D", "U"],
  },
  angles: { foot: { vertex: "H", points: ["A", "B"], right: true } },
  labels: { A: "A", B: "B", C: "C", D: "D", H: "H" },
};

// C is horizontally beyond B, and its projection onto AB lies inside AB.
const rampFigure = {
  version: 2,
  points: { A: [0, 0], B: [240, -130], C: [270, 0] },
  segments: { rail: ["A", "B"], floor: ["A", "C"] },
  labels: { A: "A", B: "B", C: "C" },
};

const frameSpec = stableStringify(frameFigure);
const rampSpec = stableStringify(rampFigure);

const rampProfiles = [
  { rise: 3, run: 4, slope: 5, ground: 40, reach: 7, cable: 25 },
  { rise: 4, run: 3, slope: 5, ground: 15, reach: 5, cable: 13 },
  { rise: 5, run: 12, slope: 13, ground: 39, reach: 8, cable: 17 },
  { rise: 8, run: 15, slope: 17, ground: 17, reach: 6, cable: 10 },
];

export const M3_TRIG_APPLICATION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "empty-area-around-a-tilted-rectangle",
    title: "기울어진 직사각형 판과 가장 작은 틀 사이의 빈 넓이",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: squareCm,
    figure: "figure-v2",
    basis:
      "사인으로 구한 수직 길이와 피타고라스 정리로 구한 수평 길이를 써서, 직각으로 만나는 두 변의 가로·세로 몫을 각각 합한다.",
    make(rng) {
      const [p, r, q] = pick(rng, [
        [3, 4, 5],
        [4, 3, 5],
        [5, 12, 13],
        [8, 15, 17],
        [15, 8, 17],
      ] as const);
      const a = intBetween(rng, 6, 10);
      const b = intBetween(
        rng,
        2,
        Math.min(a - 1, Math.floor((p * a - 1) / r)),
      );
      const long = a * q;
      const short = b * q;
      const width = a * r + b * p;
      const height = a * p + b * r;
      const area = width * height;
      const answer = area - long * short;
      return {
        parameters: { p, q, long, short },
        figureSpec: structuredClone(frameFigure),
        stem: tex`직사각형 판 $\mathrm{ABCD}$에서 가장 낮은 꼭짓점은 $\mathrm{A}$이고, $\mathrm{B}$는 $\mathrm{A}$보다 오른쪽에, $\mathrm{D}$는 왼쪽에 있다. $\mathrm{A}$를 지나는 수평선에 $\mathrm{B}$에서 내린 수선의 발을 $\mathrm{H}$라 한다. $${seg("AB")}=${long}\,\mathrm{cm}$, $${seg("AD")}=${short}\,\mathrm{cm}$이고 $\sin\angle\mathrm{HAB}=\dfrac{${p}}{${q}}$이다. 판의 위치를 고정하고, 판 전체를 넣을 수 있는 가장 작은 직사각형 틀을 만든다. 틀의 변은 수평 또는 수직이다. 틀 안에서 판이 차지하지 않는 부분의 넓이는? 그림은 위치 관계를 나타내며 실제 길이 및 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [
          area,
          p * r * a ** 2,
          p * r * b ** 2,
          p * r * (a + b) ** 2,
        ],
        solution: tex`$\theta=\angle\mathrm{HAB}$라 하자. 직각삼각형 $\triangle\mathrm{AHB}$에서 $${seg("BH")}=${long}\times\dfrac{${p}}{${q}}=${a * p}$이다. 피타고라스 정리로 $${seg("AH")}^2=${long}^2-${a * p}^2=${(a * r) ** 2}$이므로 $${seg("AH")}=${a * r}$이다. 따라서 $\cos\theta=\dfrac{${seg("AH")}}{${seg("AB")}}=\dfrac{${r}}{${q}}$이다.

변 $${seg("AD")}$는 $${seg("AB")}$에 수직이고, 수직선은 수평선에 수직이다. 따라서 $${seg("AD")}$가 수직 방향과 이루는 예각은 $\theta$이다. $\mathrm{A}$에서 $\mathrm{D}$로 갈 때 왼쪽으로 간 거리는 $${short}\sin\theta=${b * p}$이고, 위로 간 거리는 $${short}\cos\theta=${b * r}$이다. $${seg("BC")}$도 $${seg("AD")}$와 길이와 방향이 같으므로 $\mathrm{B}$에서 $\mathrm{C}$로 갈 때의 두 거리도 같다.

가장 작은 틀은 왼쪽의 $\mathrm{D}$와 오른쪽의 $\mathrm{B}$, 아래의 $\mathrm{A}$와 위의 $\mathrm{C}$까지 닿는다. 따라서 가로는 $${a * r}+${b * p}=${width}$이고, 세로는 $${a * p}+${b * r}=${height}$이다. 틀의 넓이에서 판의 넓이를 빼면 $${width}\times${height}-${long}\times${short}=${answer}$이다. 따라서 빈 부분의 넓이는 $${answer}${squareCm}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== frameSpec) return NaN;
      const [long, short, p, q] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+).*\\overline\{\\mathrm\{AD\}\}=(\d+).*\\sin\\angle\\mathrm\{HAB\}=\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      const r = Math.sqrt(q ** 2 - p ** 2);
      const x = [0, long * r, long * r - short * p, -short * p];
      const y = [0, long * p, long * p + short * r, short * r];
      return (
        ((Math.max(...x) - Math.min(...x)) *
          (Math.max(...y) - Math.min(...y))) /
          q ** 2 -
        long * short
      );
    },
  }),
  nativeNumericChoice({
    key: "reachable-ramp-length-with-a-limited-cable",
    title: "케이블이 닿는 유한한 경사로 구간의 길이",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: meters,
    figure: "figure-v2",
    basis:
      "지면 고정점의 수선의 발을 기준으로 케이블이 닿는 양쪽 경계를 구한 뒤, 실제 경사로의 끝으로 제한한다.",
    make(rng) {
      const data = pick(rng, rampProfiles);
      const scale = intBetween(rng, 1, 8);
      const ground = data.ground * scale;
      const cable = data.cable * scale;
      const along = (ground * data.run) / data.slope;
      const height = (ground * data.rise) / data.slope;
      const reach = data.reach * scale;
      const extension = intBetween(
        rng,
        1,
        Math.min(reach - 1, Math.floor((height ** 2 - 1) / along)),
      );
      const rail = along + extension;
      const first = along - reach;
      const answer = rail - first;
      return {
        parameters: { run: data.run, slope: data.slope, ground, cable, rail },
        figureSpec: structuredClone(rampFigure),
        stem: tex`곧은 경사로 $${seg("AB")}$는 수평 바닥의 점 $\mathrm{A}$에서 오른쪽 위로 이어진다. $\mathrm{A}$의 오른쪽에 있는 바닥의 점 $\mathrm{C}$에 케이블의 한쪽 끝을 고정한다. 세 점 $\mathrm{A},\mathrm{B},\mathrm{C}$는 같은 수직 평면에 있다. $${seg("AC")}=${ground}${meters}$, $${seg("AB")}=${rail}${meters}$이고 $\cos\angle\mathrm{BAC}=\dfrac{${data.run}}{${data.slope}}$이다. 케이블은 필요한 만큼 잘라 곧게 펴서 연결할 수 있고, 최대 길이는 $${cable}${meters}$이다. 경사로 위에서 케이블의 다른 쪽 끝을 연결할 수 있는 구간의 길이는? 그림은 위치 관계를 나타내며 실제 길이 및 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [2 * reach, reach, along + reach, extension],
        solution: tex`점 $\mathrm{C}$에서 경사로를 잇는 직선에 내린 수선의 발을 $\mathrm{H}$라 한다. $\angle\mathrm{BAC}$가 예각이므로 $\mathrm{H}$는 $\mathrm{A}$에서 $\mathrm{B}$로 향하는 쪽에 있다. 직각삼각형 $\triangle\mathrm{AHC}$에서 $${seg("AH")}=${ground}\times\dfrac{${data.run}}{${data.slope}}=${along}$이다. $${along}<${rail}$이므로 $\mathrm{H}$는 경사로 안에 있으며, 피타고라스 정리로 $${seg("CH")}^2=${ground}^2-${along}^2=${height ** 2}$이다.

경사로 위의 점 $\mathrm{P}$에 케이블을 연결하려면 $${seg("CP")}\leq${cable}$이어야 한다. $${seg("CP")}^2=${seg("CH")}^2+${seg("HP")}^2$에서 $${seg("HP")}^2\leq${cable}^2-${height ** 2}=${reach ** 2}$이므로 $${seg("HP")}\leq${reach}$이다. 경사로를 연장한 직선에서 케이블이 닿는 범위는 $\mathrm{H}$ 양쪽으로 각각 $${reach}$만큼이다.

$\mathrm{A}$를 기준으로 케이블이 닿기 시작하는 곳까지의 거리는 $${along}-${reach}=${first}$이다. 반대쪽 경계까지의 거리는 $${along}+${reach}=${along + reach}$인데, 경사로는 $\mathrm{A}$에서 $${rail}$ 떨어진 $\mathrm{B}$에서 끝난다. $0<${first}<${rail}<${along + reach}$이므로 실제로 연결할 수 있는 구간은 처음 닿는 곳부터 $\mathrm{B}$까지이다. 따라서 구간의 길이는 $${rail}-${first}=${answer}$이므로 $${answer}${meters}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== rampSpec) return NaN;
      const [ground, rail, run, slope, cable] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AC\}\}=(\d+).*\\overline\{\\mathrm\{AB\}\}=(\d+).*\\cos\\angle\\mathrm\{BAC\}=\\dfrac\{(\d+)\}\{(\d+)\}.*최대 길이는 \$(\d+)/,
      );
      const constant = ground ** 2 - cable ** 2;
      const linear = (2 * ground * run) / slope;
      const discriminant = linear ** 2 - 4 * constant;
      if (discriminant < 0) return NaN;
      const root = Math.sqrt(discriminant);
      return (
        Math.min(rail, (linear + root) / 2) - Math.max(0, (linear - root) / 2)
      );
    },
  }),
];
