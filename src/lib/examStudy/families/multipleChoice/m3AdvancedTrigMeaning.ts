import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "삼각비의 뜻";
const triples = [
  [3, 4, 5],
  [5, 12, 13],
  [7, 24, 25],
  [8, 15, 17],
] as const;

const point = (name: string) => String.raw`\mathrm{${name}}`;
const segment = (name: string) => String.raw`\overline{${point(name)}}`;
const angle = (name: string) => String.raw`\angle${point(name)}`;
const tex = String.raw;

const rayCases = triples.flatMap(([p, q, r]) => {
  const cases = [];
  for (let scale = 1; scale <= 6; scale++) {
    const ab = r * scale;
    const altitude = p * scale;
    const foot = q * scale;
    for (let radius = altitude; radius <= 2 * ab; radius++) {
      const displacement = Math.sqrt(radius ** 2 - altitude ** 2);
      if (!Number.isInteger(displacement)) continue;
      const caps =
        displacement > 0 && displacement < foot
          ? [foot + displacement, foot + displacement - 1]
          : [foot + displacement];
      for (const cap of caps)
        cases.push({ p, r, ab, altitude, foot, radius, displacement, cap });
    }
  }
  return cases;
});

function raySolution(
  ab: number,
  p: number,
  r: number,
  altitude: number,
  foot: number,
  radius: number,
  displacement: number,
  cap: number,
) {
  const first = tex`점 $\mathrm{B}$에서 직선 $${tex`\overleftrightarrow{${point("AX")}}`}$에 내린 수선의 발을 $\mathrm{D}$라 하자. $${angle("BAX")}$가 예각이므로 $\mathrm{D}$는 반직선 $${tex`\overrightarrow{${point("AX")}}`}$ 위에 있고 $${angle("BAD")}=${angle("BAX")}$이다. 이 각의 맞은편 직각변은 $${segment("BD")}$이고 빗변은 $${segment("AB")}$이므로 $${segment("BD")}=${ab}\times\dfrac{${p}}{${r}}=${altitude}$이다. 피타고라스 정리에서 $${segment("AD")}=\sqrt{${ab}^2-${altitude}^2}=${foot}$이다.`;
  if (displacement === 0) {
    return tex`${first}

$${segment("BC")}=${radius}=${segment("BD")}$이다. $\mathrm{D}$를 제외한 반직선 위의 점에 대해서는 $\mathrm{B}$와 그 점을 잇는 선분이 직각삼각형의 빗변이어서 $${segment("BD")}$보다 길다. 따라서 $\mathrm{C}$는 $\mathrm{D}$와 같은 점이다.

그때 $0<${foot}\le ${cap}$이므로 조건을 만족하고, 가능한 길이는 $${segment("AC")}=${foot}$ 하나이다.`;
  }
  const near = foot - displacement;
  const far = foot + displacement;
  const explainNear =
    near > 0
      ? tex`$0<${near}\le ${cap}$이므로 이 길이는 가능하다.`
      : near === 0
        ? "이 경우에는 두 점 $\\mathrm{A}$와 $\\mathrm{C}$가 같아지므로 제외한다."
        : "이 위치는 반직선의 시작점 반대쪽이므로 제외한다.";
  const explainFar =
    far <= cap
      ? tex`$${far}\le ${cap}$이므로 이 길이는 가능하다.`
      : `$${far}>${cap}$이므로 이 길이는 제외한다.`;
  const hits = [near, far].filter((n) => 0 < n && n <= cap);
  const conclusion =
    hits.length === 1
      ? `가능한 길이는 $${hits[0]}$ 하나이다.`
      : `가능한 길이의 합은 $${near}+${far}=${near + far}$이다.`;
  return tex`${first}

$\mathrm{C}$가 $\mathrm{D}$와 다르므로 직각삼각형 $\mathrm{BDC}$에서 $${segment("DC")}=\sqrt{${radius}^2-${altitude}^2}=${displacement}$이다. 따라서 $\mathrm{C}$는 $\mathrm{D}$의 양쪽에서 이 거리만큼 떨어진 두 위치 중 하나이다.

$\mathrm{D}$에서 $\mathrm{A}$ 쪽으로 가면 $\mathrm{A}$로부터의 위치를 $${foot}-${displacement}=${near}$로 나타낼 수 있다. ${explainNear} 반대쪽의 길이는 $${foot}+${displacement}=${far}$이다. ${explainFar} ${conclusion}`;
}

const bisectorAngles = {
  corner: { vertex: "C", points: ["A", "B"], right: true },
  first: { vertex: "A", points: ["C", "D"] },
  second: { vertex: "A", points: ["D", "B"] },
};

function drawnBisector(p: number, q: number) {
  const fullRise = (2 * p * q) / (q ** 2 - p ** 2);
  return {
    version: 2,
    points: {
      A: [0, 0],
      C: [100, 0],
      D: [100, (100 * p) / q],
      B: [100, 100 * fullRise],
    },
    segments: {
      AC: ["A", "C"],
      BC: ["B", "C"],
      AB: ["A", "B"],
      AD: ["A", "D"],
    },
    angles: bisectorAngles,
    labels: { A: "A", B: "B", C: "C", D: "D" },
  };
}

function checksBisector(
  figure: Record<string, unknown> | null,
  p: number,
  q: number,
) {
  try {
    return stableStringify(figure) === stableStringify(drawnBisector(p, q));
  } catch {
    return false;
  }
}

function bisectorSolution(
  p: number,
  q: number,
  r: number,
  scale: number,
  perimeter: number,
) {
  const ac = q * scale;
  const dc = p * scale;
  const ad = r * scale;
  return tex`직각삼각형 $\mathrm{ACD}$에서 $${angle("CAD")}$의 맞은편 변은 $${segment("CD")}$이고 빗변은 $${segment("AD")}$이다. 따라서 $${segment("CD")}=${ad}\times\dfrac{${p}}{${r}}=${dc}$이다. 피타고라스 정리에서 $${segment("AC")}=\sqrt{${ad}^2-${dc}^2}=${ac}$이다.

$\mathrm{D}$에서 $${segment("AB")}$에 내린 수선의 발을 $\mathrm{E}$라 한다. $${angle("DAB")}$와 $${angle("ABD")}$가 모두 예각이어서 $\mathrm{E}$는 $${segment("AB")}$의 양 끝점 사이에 있다. 두 직각삼각형 $\mathrm{ADE}$와 $\mathrm{ADC}$는 빗변 $${segment("AD")}$를 공유하고 이등분선으로 인해 $\mathrm{A}$에서의 예각이 같다. 따라서 두 삼각형은 합동이어서 $${segment("AE")}=${segment("AC")}=${ac}$이고 $${segment("DE")}=${segment("DC")}=${dc}$이다.

$${segment("BC")}=x$, $${segment("BE")}=y$라 한다. 직각삼각형 $\mathrm{BED}$와 $\mathrm{BCA}$는 $\mathrm{B}$에서 같은 예각을 가지므로 닮았다. 따라서 $y:x=${dc}:${ac}=${p}:${q}$이고 $y=\dfrac{${p}}{${q}}x$이다. 또 $${segment("BD")}=x-${dc}$이다. 삼각형 $\mathrm{BED}$에서 피타고라스 정리를 쓰면 $(x-${dc})^2=\left(\dfrac{${p}}{${q}}x\right)^2+${dc}^2$이다.

이 식을 전개하고 정리하면 $x^2-y^2=${2 * dc}x$이다. 즉 $(x-y)(x+y)=${2 * dc}x$이고 $x-y=\dfrac{${q - p}}{${q}}x$이다. $x>0$이므로 양변에서 $x$를 약분하여 $x+y=\dfrac{${2 * dc * q}}{${q - p}}=${(2 * dc * q) / (q - p)}$를 얻는다. 따라서 둘레는 $${ac}+x+(${ac}+y)=${2 * ac}+${(2 * dc * q) / (q - p)}=${perimeter}$이다.`;
}

export const M3_ADVANCED_TRIG_MEANING_MCQ = [
  nativeNumericChoice({
    key: "fixed-sine-and-circle-intersections-on-ray",
    title: "같은 예각에서 주어진 거리를 만족하는 위치의 합",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "기준각의 사인으로 수선의 길이를 복원하고, 피타고라스 정리로 생긴 두 위치를 반직선의 시작점과 길이 상한으로 판별한다.",
    make(rng) {
      const { p, r, ab, altitude, foot, radius, displacement, cap } = pick(
        rng,
        rayCases,
      );
      const trials = [...new Set([foot - displacement, foot + displacement])];
      const answer = trials
        .filter((n) => 0 < n && n <= cap)
        .reduce((a, b) => a + b, 0);
      const unrestricted = trials
        .filter((n) => n > 0)
        .reduce((a, b) => a + b, 0);
      const wrong = [
        ...new Set([
          unrestricted,
          foot,
          foot + displacement,
          Math.abs(foot - displacement),
          ab,
          answer + 1,
          answer + 2,
          answer + 3,
          answer + 4,
        ]),
      ].filter((n) => n !== answer);
      return {
        parameters: { p, r, ab, radius, cap },
        stem: tex`반직선 $\overrightarrow{\mathrm{AX}}$ 밖에 점 $\mathrm{B}$가 있다. $${angle("BAX")}$는 예각이고 $\sin${angle("BAX")}=\dfrac{${p}}{${r}}$, $${segment("AB")}=${ab}$이다. 이 반직선 위에서 $0<${segment("AC")}\le ${cap}$이고 $${segment("BC")}=${radius}$인 점 $\mathrm{C}$를 찾는다. 가능한 $${segment("AC")}$의 길이를 모두 더한 값은?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: raySolution(
          ab,
          p,
          r,
          altitude,
          foot,
          radius,
          displacement,
          cap,
        ),
      };
    },
    solve(stem) {
      const [p, r, ab, cap, radius] = readNumbers(
        stem,
        /\\sin\\angle\\mathrm\{BAX\}=\\dfrac\{(\d+)\}\{(\d+)\}.*\\overline\{\\mathrm\{AB\}\}=(\d+).*\\overline\{\\mathrm\{AC\}\}\\le (\d+).*\\overline\{\\mathrm\{BC\}\}=(\d+)/,
      );
      const projection = (ab * Math.sqrt(r ** 2 - p ** 2)) / r;
      let sum = 0;
      // Every generated solution is integral: the offset from the foot
      // has an integral square root. Evaluate the distances directly.
      for (let x = 1; x <= cap; x++) {
        if (ab ** 2 + x ** 2 - 2 * projection * x === radius ** 2) sum += x;
      }
      return sum || NaN;
    },
  }),
  nativeNumericChoice({
    key: "right-triangle-perimeter-from-bisected-angle-sine",
    title: "이등분선이 만드는 두 닮은 직각삼각형으로 둘레 구하기",
    grade: "중3",
    section,
    difficulty: "심화상",
    figure: "figure-v2",
    directSelectionOnly: true,
    basis:
      "이등분각의 사인으로 작은 직각삼각형을 정하고, 이등분선의 대칭과 닮음으로 옮긴 변의 비를 피타고라스 식에 연결한다.",
    make(rng) {
      const [p, q, r] = pick(rng, triples);
      const multiple = intBetween(rng, 1, 6);
      const scale = (q - p) * multiple;
      const ad = r * scale;
      const ac = q * scale;
      const answer = 2 * q ** 2 * multiple;
      const wrong = [
        ...new Set([
          4 * ac,
          2 * answer,
          (p + q + r) * scale,
          3 * ac,
          3 * answer,
        ]),
      ].filter((n) => n !== answer);
      return {
        parameters: { p, r, ad },
        figureSpec: drawnBisector(p, q),
        stem: tex`직각삼각형 $\mathrm{ABC}$에서 $${angle("ACB")}=90^{\circ}$이다. $${angle("BAC")}$의 이등분선이 변 $${segment("BC")}$와 만나는 점을 $\mathrm{D}$라 하자. $\sin${angle("CAD")}=\dfrac{${p}}{${r}}$이고 $${segment("AD")}=${ad}$일 때, 삼각형 $\mathrm{ABC}$의 둘레는?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: bisectorSolution(p, q, r, scale, answer),
      };
    },
    solve(stem, _choices, figure) {
      const [p, r, ad] = readNumbers(
        stem,
        /\\sin\\angle\\mathrm\{CAD\}=\\dfrac\{(\d+)\}\{(\d+)\}.*\\overline\{\\mathrm\{AD\}\}=(\d+)/,
      );
      const q = Math.sqrt(r ** 2 - p ** 2);
      if (!checksBisector(figure, p, q)) return NaN;
      const cd = (ad * p) / r;
      const ac = (ad * q) / r;
      // The angle-bisector theorem gives AB/AC=(BC-CD)/CD.
      // Substitute this in AB²=AC²+BC² and cancel the positive BC.
      return (2 * ac ** 2) / (ac - cd);
    },
  }),
];
