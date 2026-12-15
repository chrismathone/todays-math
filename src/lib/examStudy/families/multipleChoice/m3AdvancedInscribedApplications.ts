import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "원주각의 활용";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;
const angle = (name: string) => tex`\angle\mathrm{${name}}`;
const tri = (name: string) => tex`\triangle\mathrm{${name}}`;

type Point = [number, number];

function tangentIntersection(a: Point, b: Point, radius: number): Point {
  const scale = radius ** 2 / (radius ** 2 + a[0] * b[0] + a[1] * b[1]);
  return [(a[0] + b[0]) * scale, (a[1] + b[1]) * scale];
}

function tangentFigure(multiplier: number) {
  // Retain the tangent incidence and the ratio of the two exterior-vertex
  // arcs, but use a fixed non-integer reference for the inscribed angle.
  const radius = 100;
  const half = 12.5 * (multiplier + 1);
  const onCircle = (degrees: number): Point => {
    const radians = (degrees * Math.PI) / 180;
    return [radius * Math.cos(radians), -radius * Math.sin(radians)];
  };
  const A = onCircle(half);
  const B = onCircle(-half);
  const C = onCircle(25 - half);
  const D = onCircle(185);
  const P = tangentIntersection(A, B, radius);
  const U = tangentIntersection(A, C, radius);
  const V = tangentIntersection(B, C, radius);
  return {
    version: 2,
    points: { O: [0, 0], A, B, C, D, P, U, V },
    circles: { disk: { center: "O", radius } },
    segments: {
      PA: ["P", "A"],
      PB: ["P", "B"],
      UV: ["U", "V"],
      DC: ["D", "C"],
      DB: ["D", "B"],
      OA: ["O", "A"],
      OB: ["O", "B"],
      OC: ["O", "C"],
    },
    labels: { O: "O", A: "A", B: "B", C: "C", D: "D", P: "P", U: "U", V: "V" },
  };
}

function altitudeFigure() {
  const left = 118;
  const right = 82;
  const top = 155;
  const lower = (left * right) / top;
  const O: Point = [(right - left) / 2, (lower - top) / 2];
  return {
    version: 2,
    points: {
      O,
      A: [-left, 0],
      B: [0, -top],
      C: [right, 0],
      D: [0, lower],
      E: [0, 0],
      H: [0, -lower],
    },
    circles: { disk: { center: "O", radius: Math.hypot(O[0] + left, O[1]) } },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      AC: ["A", "C"],
      BD: ["B", "D"],
      CH: ["C", "H"],
      CD: ["C", "D"],
      AD: ["A", "D"],
    },
    angles: { altitudeFoot: { vertex: "E", points: ["B", "C"], right: true } },
    labels: { O: "O", A: "A", B: "B", C: "C", D: "D", E: "E", H: "H" },
  };
}

const tangentDoubleSpec = stableStringify(tangentFigure(2));
const tangentTripleSpec = stableStringify(tangentFigure(3));
const altitudeSpec = stableStringify(altitudeFigure());

const altitudeProfiles = [
  { ae: 6, ec: 8, he: 4 },
  { ae: 5, ec: 9, he: 3 },
  { ae: 8, ec: 10, he: 4 },
  { ae: 9, ec: 14, he: 6 },
  { ae: 8, ec: 15, he: 5 },
];

export const M3_ADVANCED_INSCRIBED_APPLICATIONS_MCQ = [
  nativeNumericChoice({
    key: "three-tangents-vertex-ratio-and-inscribed-reading",
    title: "세 접선이 만든 각의 비와 한 원주각의 합으로 접선 각 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: "^\\circ",
    basis:
      "접점 반지름과 접선이 직각인 사각형, 선분 위의 점 순서, 같은 호의 중심각과 원주각을 이어 한 삼각형의 각의 비를 역으로 구한다.",
    make(rng) {
      const multiplier = pick(rng, [2, 3]);
      const x =
        multiplier === 2 ? intBetween(rng, 14, 22) : intBetween(rng, 10, 18);
      const atU = 2 * multiplier * x;
      const atV = 2 * x;
      const atP = 180 - atU - atV;
      const total = atP + x;
      const answer = 180 - atU;
      return {
        parameters: { multiplier, total },
        figureSpec: tangentFigure(multiplier),
        stem: tex`중심이 $\mathrm{O}$인 원 밖의 점 $\mathrm{P}$에서 원에 그은 두 접선의 접점을 $\mathrm{A},\mathrm{B}$라 한다. 짧은 호 $\mathrm{AB}$의 내부에 점 $\mathrm{C}$를 잡는다. $\mathrm{C}$에서의 접선은 선분 $${seg("PA")}$와 $${seg("PB")}$에 각각 $\mathrm{U},\mathrm{V}$에서 만나고 $\mathrm{C}$는 두 점 사이에 있다. 점 $\mathrm{D}$는 긴 호 $\mathrm{AB}$의 내부에 있다. $${angle("PUV")}$가 $${angle("PVU")}$의 $${multiplier}$배이고 $${angle("UPV")}+${angle("CDB")}=${total}^\circ$일 때, $${angle("AUC")}$의 크기를 구하시오. 그림은 위치 관계를 나타내며 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [x, atV, 180 - atV, 180 - x],
        solution: tex`$${angle("CDB")}=x^\circ$라 하자. $\mathrm{D}$는 긴 호 $\mathrm{AB}$ 위에 있으므로 이 각이 보는 호는 짧은 호 $\mathrm{AB}$ 안의 호 $\mathrm{CB}$이다. 원주각의 성질에 따라 $${angle("COB")}=2x^\circ$이다. 접점으로 그은 반지름 $${seg("OC")}$와 $${seg("OB")}$는 각각 접선에 수직이므로 사각형 $\mathrm{OCVB}$에서 $${angle("BVC")}+${angle("COB")}=180^\circ$이다. 또한 $\mathrm{V}$에서 $\mathrm{P}$와 $\mathrm{B}$는 서로 반대 방향에 있고 $\mathrm{C}$는 선분 $${seg("VU")}$ 위에 있으므로 $${angle("PVU")}+${angle("BVC")}=180^\circ$이다. 따라서 $${angle("PVU")}=${angle("COB")}=2x^\circ$이다.

$${angle("PUV")}$는 그 $${multiplier}$배이므로 $${2 * multiplier}x^\circ$이다. $${tri("PUV")}$의 내각의 합에서 $${angle("UPV")}=\bigl(180-${2 * (multiplier + 1)}x\bigr)^\circ$이다. 여기에 $${angle("CDB")}=x^\circ$를 더한 값이 $${total}^\circ$이므로 $180-${2 * multiplier + 1}x=${total}$이다. 따라서 $${2 * multiplier + 1}x=${180 - total}$에서 $x=${x}$이고 $${angle("PUV")}=${2 * multiplier}\times${x}^\circ=${atU}^\circ$이다.

점 $\mathrm{P},\mathrm{U},\mathrm{A}$는 이 순서로 놓이고, 반직선 $\overrightarrow{\mathrm{UC}}$와 $\overrightarrow{\mathrm{UV}}$의 방향은 같다. 따라서 $${angle("AUC")}$와 $${angle("PUV")}$의 합은 $180^\circ$이다. 구하는 각은 $${angle("AUC")}=(180-${atU})^\circ=${answer}^\circ$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [multiplier, total] = readNumbers(
        stem,
        /\\angle\\mathrm\{PUV\}\$가 \$\\angle\\mathrm\{PVU\}\$의 \$(\d+)\$배.*\\angle\\mathrm\{UPV\}\+\\angle\\mathrm\{CDB\}=(\d+)\^\\circ/,
      );
      if (
        stableStringify(figure) !==
        (multiplier === 2 ? tangentDoubleSpec : tangentTripleSpec)
      )
        return NaN;
      // Use arc CB as the unknown and subtract the two adjacent arcs
      // from the straight angle at the external tangents.
      const cb = (2 * (180 - total)) / (2 * multiplier + 1);
      const ac = multiplier * cb;
      return cb > 0 && ac + cb < 180 ? 180 - ac : NaN;
    },
  }),
  nativeNumericChoice({
    key: "orthocenter-reflection-and-crossing-chord-length",
    title: "수심의 대칭점을 찾아 현의 길이 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "같은 현을 보는 원주각으로 수심과 현의 끝점이 변에 대해 대칭임을 보이고, 교차하는 현에서 찾은 닮음과 이차방정식으로 길이를 결정한다.",
    make(rng) {
      const profile = pick(rng, altitudeProfiles);
      const scale = intBetween(rng, 1, 7);
      const ae = profile.ae * scale;
      const ec = profile.ec * scale;
      const he = profile.he * scale;
      const eb = (ae * ec) / he;
      const bh = eb - he;
      const answer = bh + 2 * he;
      return {
        parameters: { ae, ec, bh },
        figureSpec: altitudeFigure(),
        stem: tex`예각삼각형 $\mathrm{ABC}$의 외접원을 그린다. $\mathrm{B}$에서 변 $${seg("AC")}$에 내린 수선의 발은 $\mathrm{E}$이다. $\mathrm{C}$에서 변 $${seg("AB")}$에 내린 수선이 선분 $${seg("BE")}$와 만나는 점은 $\mathrm{H}$이다. 직선 $\overleftrightarrow{\mathrm{BE}}$가 외접원과 다시 만나는 점을 $\mathrm{D}$라 하면 네 점은 $\mathrm{B},\mathrm{H},\mathrm{E},\mathrm{D}$ 순서로 놓인다. $${seg("AE")}=${ae}$, $${seg("EC")}=${ec}$, $${seg("BH")}=${bh}$일 때, $${seg("BD")}$의 길이를 구하시오. 그림은 위치 관계를 나타내며 길이에 비례하지 않는다.`,
        answer,
        distractors: [he, 2 * he, bh + he, bh + 3 * he],
        solution: tex`$${angle("BAC")}=\alpha$라 하자. $\overleftrightarrow{\mathrm{CH}}$는 $${seg("AB")}$에 수직이고 $\mathrm{H}$가 삼각형 내부에 있으므로 $${angle("HCE")}=90^\circ-\alpha$이다. 또 $${tri("ABE")}$는 $\mathrm{E}$에서 직각이고 $\mathrm{B}$에서 $\mathrm{D}$로 향하는 방향과 $\mathrm{E}$로 향하는 방향이 같다. 따라서 $${angle("ABD")}=${angle("ABE")}=90^\circ-\alpha$이다. $${angle("ABD")}$와 $${angle("ACD")}$는 같은 호 $\mathrm{AD}$를 보는 원주각이므로 같다. $\mathrm{E}$는 변 $${seg("AC")}$ 위에 있어 $${angle("DCE")}=${angle("ACD")}=90^\circ-\alpha$이다.

$${tri("CHE")}$와 $${tri("CDE")}$는 $\mathrm{C}$에서의 각이 같고 $\mathrm{E}$에서 모두 직각이다. 두 각 사이의 변 $${seg("CE")}$도 공통이므로 두 삼각형은 합동이다. 따라서 $${seg("HE")}=${seg("ED")}$이다.

$${tri("AEB")}$와 $${tri("DEC")}$에서 $${angle("AEB")}$와 $${angle("DEC")}$는 맞꼭지각이다. 또 $${angle("EAB")}$와 $${angle("EDC")}$는 각각 $${angle("CAB")}$와 $${angle("BDC")}$이고, 두 원주각은 같은 호 $\mathrm{BC}$를 본다. 따라서 두 삼각형은 이 순서로 닮았다. 대응변의 비 $${seg("EA")}:${seg("ED")}=${seg("EB")}:${seg("EC")}$에서 $${seg("EA")}\times${seg("EC")}=${seg("EB")}\times${seg("ED")}$이다.

$${seg("HE")}=${seg("ED")}=t$라 하면 $${seg("EB")}=${seg("BH")}+${seg("HE")}=${bh}+t$이다. 닮음에서 얻은 식에 대입하면 $${ae}\times${ec}=t(${bh}+t)$이고, 전개해 이항하면 $t^2+${bh}t-${ae * ec}=0$이다. 인수분해하면 $(t-${he})(t+${eb})=0$이다. $t$는 양의 길이이므로 $t=${he}$만 가능하다. 따라서 $${seg("BD")}=${seg("BH")}+${seg("HE")}+${seg("ED")}=${bh}+${he}+${he}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== altitudeSpec) return NaN;
      const [ae, ec, bh] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AE\}\}=(\d+).*\\overline\{\\mathrm\{EC\}\}=(\d+).*\\overline\{\\mathrm\{BH\}\}=(\d+)/,
      );
      // In coordinates with E at the origin, the circle's equation on BD
      // has roots EB and -EH. Their difference is BD.
      return Math.sqrt(bh ** 2 + 4 * ae * ec);
    },
  }),
];
