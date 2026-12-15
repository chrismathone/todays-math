import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "원과 현";
const tex = String.raw;
const segment = (name: string) => tex`\overline{\mathrm{${name}}}`;

type Point = [number, number];

function equalChordsFigure() {
  // Both midpoints lie 75 units from O. The chord lines meet outside the disk.
  const radius = 100;
  const offset = Math.sqrt(radius ** 2 - 75 ** 2);
  const rise = (4 * offset) / 5;
  const run = (3 * offset) / 5;
  return {
    version: 2,
    points: {
      O: [0, 0],
      M: [-60, 45],
      N: [60, 45],
      H: [0, 45],
      A: [-60 - run, 45 - rise],
      B: [-60 + run, 45 + rise],
      C: [60 + run, 45 - rise],
      D: [60 - run, 45 + rise],
    },
    circles: { disk: { center: "O", radius } },
    segments: {
      AB: ["A", "B"],
      CD: ["C", "D"],
      OM: ["O", "M"],
      ON: ["O", "N"],
      OH: ["O", "H"],
      MN: ["M", "N"],
    },
    angles: {
      altitude: { vertex: "H", points: ["O", "N"], right: true, label: "" },
    },
    labels: { A: "A", B: "B", C: "C", D: "D", H: "H", M: "M", N: "N", O: "O" },
  };
}

function equalAreaFigure() {
  const points: Record<string, Point> = {
    O: [0, 0],
    A: [-80, 60],
    B: [80, 60],
    M: [0, 60],
    C: [96, -28],
    D: [0, -100],
    N: [48, -64],
  };
  return {
    version: 2,
    points,
    circles: { disk: { center: "O", radius: 100 } },
    segments: {
      AB: ["A", "B"],
      CD: ["C", "D"],
      OA: ["O", "A"],
      OB: ["O", "B"],
      OC: ["O", "C"],
      OD: ["O", "D"],
      OM: ["O", "M"],
      ON: ["O", "N"],
    },
    regions: {
      first: {
        boundary: [
          { seg: ["O", "A"] },
          { seg: ["A", "B"] },
          { seg: ["B", "O"] },
        ],
        fill: "#edf3fb",
      },
      second: {
        boundary: [
          { seg: ["O", "C"] },
          { seg: ["C", "D"] },
          { seg: ["D", "O"] },
        ],
        fill: "#edf3fb",
      },
    },
    angles: {
      atM: { vertex: "M", points: ["A", "O"], right: true, label: "" },
      atN: { vertex: "N", points: ["O", "C"], right: true, label: "" },
    },
    labels: { A: "A", B: "B", C: "C", D: "D", M: "M", N: "N", O: "O" },
  };
}

const equalChordsKey = stableStringify(equalChordsFigure());
const equalAreaKey = stableStringify(equalAreaFigure());

const altitudeModels = [
  { mh: 12, oh: 9, om: 15, half: 8, radius: 17 },
  { mh: 16, oh: 12, om: 20, half: 15, radius: 25 },
  { mh: 24, oh: 18, om: 30, half: 16, radius: 34 },
  { mh: 21, oh: 28, om: 35, half: 12, radius: 37 },
  { mh: 32, oh: 24, om: 40, half: 30, radius: 50 },
  { mh: 24, oh: 32, om: 40, half: 9, radius: 41 },
] as const;

const areaLegs = [
  [4, 3],
  [12, 5],
  [15, 8],
  [24, 7],
  [21, 20],
  [35, 12],
] as const;

export const M3_CIRCLE_CHORD_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "equal-chord-midpoint-altitude",
    title: "길이가 같은 두 현의 중점과 수선",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "같은 현까지의 중심거리를 이용해 두 중점과 중심이 이루는 이등변삼각형을 찾고, 그 높이를 현까지의 거리로 연결한다.",
    make(rng) {
      const model = pick(rng, altitudeModels);
      const scale = intBetween(rng, 1, 6);
      const mh = model.mh * scale;
      const oh = model.oh * scale;
      const om = model.om * scale;
      const half = model.half * scale;
      const radius = model.radius * scale;
      return {
        parameters: { radius, mn: 2 * mh, oh },
        figureSpec: equalChordsFigure(),
        stem: tex`반지름이 $${radius}$인 원의 중심은 $\mathrm{O}$이다. 길이가 같은 두 현 $${segment("AB")}$, $${segment("CD")}$의 중점을 각각 $\mathrm{M}$, $\mathrm{N}$이라 한다. $\mathrm{O}$에서 선분 $${segment("MN")}$에 내린 수선의 발이 $\mathrm{H}$이다. $${segment("MN")}=${2 * mh}$, $${segment("OH")}=${oh}$일 때, $${segment("AB")}$의 길이는? 그림은 위치 관계를 나타낸 것이다.`,
        answer: 2 * half,
        distractors: [half, 2 * om, 2 * radius, 2 * oh],
        solution: tex`같은 원에서 길이가 같은 두 현은 중심에서 같은 거리에 있다. 두 현의 중점까지 이은 선분은 각각 그 현에 수직이므로 $${segment("OM")}=${segment("ON")}$이다.

삼각형 $\mathrm{OMN}$은 이등변삼각형이다. 꼭짓점 $\mathrm{O}$에서 밑변 $${segment("MN")}$에 내린 수선은 밑변을 이등분하므로 $${segment("MH")}=${2 * mh}\div2=${mh}$이다. 직각삼각형 $\mathrm{OHM}$에서 $${segment("OM")}^2=${oh}^2+${mh}^2=${om ** 2}$이므로 $${segment("OM")}=${om}$이다.

직각삼각형 $\mathrm{OMA}$에서 $${segment("OA")}=${radius}$이다. 따라서 $${segment("AM")}^2=${radius}^2-${om}^2=${half ** 2}$이므로 $${segment("AM")}=${half}$이다. $\mathrm{M}$은 현의 중점이므로 $${segment("AB")}=2\times${half}=${2 * half}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== equalChordsKey) return NaN;
      const [radius, mn, oh] = readNumbers(
        stem,
        /반지름이 \$(\d+)\$.*\\overline\{\\mathrm\{MN\}\}=(\d+)\$, \$\\overline\{\\mathrm\{OH\}\}=(\d+)\$/,
      );
      for (let half = 1; half < radius; half++) {
        if (4 * (radius ** 2 - half ** 2 - oh ** 2) === mn ** 2)
          return 2 * half;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "equal-area-chords-swap-legs",
    title: "넓이가 같은 두 삼각형이 정하는 현과 거리",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "같은 반지름에서 얻은 제곱의 합과 넓이에서 얻은 곱을 묶어, 서로 다른 두 현의 반쪽 길이와 수선 거리가 서로 바뀐다는 점을 밝힌다.",
    make(rng) {
      const [a, x] = pick(rng, areaLegs);
      const scale = intBetween(rng, 1, 6);
      const half = a * scale;
      const distance = x * scale;
      return {
        parameters: { ab: 2 * half, om: distance },
        figureSpec: equalAreaFigure(),
        stem: tex`중심이 $\mathrm{O}$인 한 원의 두 현 $${segment("AB")}$, $${segment("CD")}$의 길이는 서로 다르다. $\mathrm{O}$에서 두 현에 내린 수선의 발을 각각 $\mathrm{M}$, $\mathrm{N}$이라 한다. 삼각형 $\mathrm{OAB}$와 $\mathrm{OCD}$의 넓이는 서로 같다. $${segment("AB")}=${2 * half}$, $${segment("OM")}=${distance}$일 때, $${segment("CD")}+${segment("ON")}$의 값은? 그림은 위치 관계를 나타낸 것이다.`,
        answer: 2 * distance + half,
        distractors: [
          2 * half + distance,
          half + distance,
          2 * (half + distance),
          2 * distance,
        ],
        solution: tex`중심에서 내린 수선은 현을 이등분하므로 $${segment("AM")}=${half}$이다. $${segment("CN")}=b$, $${segment("ON")}=y$라 하자. 두 삼각형의 넓이는 각각 $\dfrac12\times${2 * half}\times${distance}=${half * distance}$와 $\dfrac12\times2b\times y=by$이므로 $by=${half * distance}$이다.

직각삼각형 $\mathrm{OMA}$와 $\mathrm{ONC}$의 빗변은 모두 반지름이므로 $b^2+y^2=${half}^2+${distance}^2$이다. 양쪽에 $2by=2\times${half}\times${distance}$를 더하면 $(b+y)^2=(${half}+${distance})^2$이다. 길이는 양수이므로 $b+y=${half + distance}$이다.

$y=${half + distance}-b$를 $by=${half * distance}$에 대입하면 $b(${half + distance}-b)=${half * distance}$이고, 정리하면 $(b-${half})(b-${distance})=0$이다. 두 현의 길이는 다르므로 $b=${half}$인 경우를 제외한다. 따라서 $b=${distance}$, $y=${half}$이고 $${segment("CD")}+${segment("ON")}=2\times${distance}+${half}=${2 * distance + half}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== equalAreaKey) return NaN;
      const [ab, om] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{OM\}\}=(\d+)\$/,
      );
      const radiusSquared = (ab / 2) ** 2 + om ** 2;
      const areaSquared = ((ab * om) / 2) ** 2;
      for (let height = 1; height ** 2 < radiusSquared; height++) {
        const halfSquared = radiusSquared - height ** 2;
        if (height === om || height ** 2 * halfSquared !== areaSquared)
          continue;
        return 2 * Math.sqrt(halfSquared) + height;
      }
      return NaN;
    },
  }),
];
