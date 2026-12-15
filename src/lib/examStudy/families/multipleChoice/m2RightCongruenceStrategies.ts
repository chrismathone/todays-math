import { intBetween } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "직각삼각형의 합동";
const cm = "\\,\\mathrm{cm}";
const point = (name: string) => `\\mathrm{${name}}`;
const segment = (name: string) => `\\overline{${point(name)}}`;
const angle = (name: string) => `\\angle${point(name)}`;
const triangle = (name: string) => `\\triangle${point(name)}`;

function parallelFigure(ah: number, bh: number, sameSide: boolean) {
  const scale = 6;
  const height = 90;
  return {
    version: 2,
    points: {
      A: [-ah * scale, height],
      H: [0, height],
      B: [bh * scale, height],
      P: [0, 0],
      K: [0, -height],
      C: [(sameSide ? bh : -bh) * scale, -height],
      D: [ah * scale, -height],
    },
    segments: {
      AB: ["A", "B"],
      lower: [sameSide ? "K" : "C", "D"],
      HK: ["H", "K"],
      AD: ["A", "D"],
      BP: ["B", "P"],
      CP: ["C", "P"],
    },
    angles: {
      atH: { vertex: "H", points: ["P", "A"], right: true },
      atK: { vertex: "K", points: ["P", "D"], right: true },
    },
    labels: { A: "A", H: "H", B: "B", P: "P", K: "K", C: "C", D: "D" },
  };
}

function isoscelesFigure(beta: number, outward: boolean) {
  const base = 200;
  const radians = ((90 - beta) * Math.PI) / 180;
  const along = base * Math.cos(radians);
  const px = along * Math.cos(radians);
  const py = along * Math.sin(radians);
  return {
    version: 2,
    points: {
      A: [0, 0],
      M: [base / 2, 0],
      B: [base, 0],
      P: [px, py],
      Q: [base - px, py],
      X: [base / 2, (base / 2) * Math.tan(radians)],
    },
    segments: {
      AB: ["A", "B"],
      left: ["A", outward ? "P" : "X"],
      right: ["B", outward ? "Q" : "X"],
      AQ: ["A", "Q"],
      BP: ["B", "P"],
      XM: ["X", "M"],
    },
    angles: {
      atP: { vertex: "P", points: ["A", "B"], right: true },
      atQ: { vertex: "Q", points: ["A", "B"], right: true },
    },
    labels: { A: "A", M: "M", B: "B", P: "P", Q: "Q", X: "X" },
  };
}

export const M2_RIGHT_CONGRUENCE_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "right-congruence-parallel-opposite-rays",
    title: "평행선 사이 두 직각삼각형의 대응으로 선분 길이 복원",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: cm,
    basis:
      "평행선의 엇각과 같은 빗변에서 수선 길이를 얻고, 다른 직각삼각형의 합동으로 옮긴 길이를 점의 순서에 맞게 더하거나 뺀다.",
    make(rng) {
      const bh = intBetween(rng, 8, 15);
      const ah = bh + intBetween(rng, 5, 13);
      const sameSide = intBetween(rng, 0, 1) === 1;
      const ab = ah + bh;
      const answer = sameSide ? ah - bh : ah + bh;
      return {
        parameters: { ab, bh, sameSide },
        figureSpec: parallelFigure(ah, bh, sameSide),
        stem: `그림에서 평행한 두 직선 위에 점 $${point("A")},${point("H")},${point("B")}$와 점 $${sameSide ? point("K") + "," + point("C") : point("C") + "," + point("K")},${point("D")}$가 각각 적힌 순서대로 놓여 있다. 선분 $${segment("AD")}$와 $${segment("HK")}$는 점 $${point("P")}$에서 만나고, $${segment("HK")}$는 두 평행선에 수직이다. $${segment("AP")}=${segment("DP")}$이고 $${angle("BPH")}=${angle("CPK")}$이다. $${segment("AB")}=${ab}${cm}$, $${segment("BH")}=${bh}${cm}$일 때 $${segment("CD")}$의 길이는?`,
        answer,
        distractors: [sameSide ? ab : ah - bh, ah, ab + bh, ab + 2 * bh],
        solution: `$${triangle("AHP")}$와 $${triangle("DKP")}$는 각각 $${point("H")}$와 $${point("K")}$에서 직각이다. 직각의 맞은편에 있는 빗변은 $${segment("AP")}$와 $${segment("DP")}$이고, 두 빗변의 길이는 주어진 조건에 따라 같다. 평행한 두 직선에 $${segment("AD")}$가 가로질러 있으므로 엇각인 $${angle("HAP")}$와 $${angle("KDP")}$의 크기도 같다. 빗변과 한 예각이 각각 같으므로 두 직각삼각형은 합동이다. 대응하는 변의 길이는 같아서 $${segment("PH")}=${segment("PK")}$이고, $${segment("KD")}=${segment("AH")}=${ab}-${bh}=${ah}${cm}$이다.\n\n이제 $${triangle("BHP")}$와 $${triangle("CKP")}$에서 $${angle("BHP")}=${angle("CKP")}=90^\\circ$이고, 주어진 조건에서 $${angle("BPH")}=${angle("CPK")}$이다. 두 각 사이의 변 $${segment("HP")}$와 $${segment("KP")}$의 길이도 같으므로 두 삼각형은 한 변과 그 양 끝 각에 의해 합동이다. 따라서 $${segment("CK")}=${segment("BH")}=${bh}${cm}$이다.\n\n${sameSide ? `점 $${point("C")}$는 $${point("K")}$와 $${point("D")}$ 사이에 있으므로 $${segment("CD")}=${segment("KD")}-${segment("KC")}=${ah}-${bh}=${answer}${cm}$이다.` : `점 $${point("K")}$는 $${point("C")}$와 $${point("D")}$ 사이에 있으므로 $${segment("CD")}=${segment("CK")}+${segment("KD")}=${bh}+${ah}=${answer}${cm}$이다.`}`,
      };
    },
    solve(stem, _choices, figure) {
      if (
        !stem.includes(
          `$${segment("AP")}=${segment("DP")}$이고 $${angle("BPH")}=${angle("CPK")}$`,
        )
      )
        return NaN;
      const [ab, bh] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+)\\,\\mathrm\{cm\}\$, \$\\overline\{\\mathrm\{BH\}\}=(\d+)\\,\\mathrm\{cm\}/,
      );
      const sameSide = stem.includes(
        `$${point("K")},${point("C")},${point("D")}$`,
      );
      if (
        !sameSide &&
        !stem.includes(`$${point("C")},${point("K")},${point("D")}$`)
      )
        return NaN;
      const d = ab - bh;
      if (
        stableStringify(figure) !==
        stableStringify(parallelFigure(d, bh, sameSide))
      )
        return NaN;
      const c = sameSide ? bh : -bh;
      return Math.abs(d - c);
    },
  }),
  nativeNumericChoice({
    key: "right-congruence-crossed-legs-isosceles-extension",
    title: "공통 빗변과 엇갈린 직각변으로 이등변삼각형의 각 찾기",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: "^\\circ",
    basis:
      "공통 빗변과 엇갈리게 주어진 직각변에서 대응각을 찾고, 이등변삼각형의 중점과 반직선 방향을 이용해 구하는 각을 판별한다.",
    make(rng) {
      const outward = intBetween(rng, 0, 1) === 1;
      const beta = outward ? intBetween(rng, 58, 68) : intBetween(rng, 22, 33);
      const alpha = 90 - beta;
      const vertex = 180 - 2 * alpha;
      const answer = outward ? 180 - beta : beta;
      const aOrder = outward ? "A,X,P" : "A,P,X";
      const bOrder = outward ? "B,X,Q" : "B,Q,X";
      return {
        parameters: { beta, outward },
        figureSpec: isoscelesFigure(beta, outward),
        stem: `그림에서 점 $${point("P")},${point("Q")}$는 직선 $\\overleftrightarrow{${point("AB")}}$의 같은 쪽에 있다. $${angle("APB")}=${angle("BQA")}=90^\\circ$이고 $${segment("AP")}=${segment("BQ")}$이다. 반직선 $\\overrightarrow{${point("AP")}}$와 $\\overrightarrow{${point("BQ")}}$의 교점을 $${point("X")}$라 한다. 두 반직선 위의 점은 각각 $${aOrder.split(",").map(point).join(",")}$와 $${bOrder.split(",").map(point).join(",")}$의 순서로 놓여 있다. $${point("M")}$이 선분 $${segment("AB")}$의 중점이고 $${angle("ABP")}=${beta}^\\circ$일 때, $${angle("QXM")}$의 크기는?`,
        answer,
        distractors: [outward ? beta : 180 - beta, alpha, 90 + beta, 90],
        solution: `$${triangle("APB")}$와 $${triangle("BQA")}$에서 직각은 각각 $${point("P")}$와 $${point("Q")}$에 있고, 직각의 맞은편 변은 모두 $${segment("AB")}$이다. 공통인 빗변과 한 직각변 $${segment("AP")}$, $${segment("BQ")}$의 길이가 각각 같으므로 두 직각삼각형은 합동이다. 이에 따라 꼭짓점 $${point("A")}$와 $${point("B")}$, $${point("P")}$와 $${point("Q")}$, $${point("B")}$와 $${point("A")}$가 차례로 대응하므로 $${angle("PAB")}=${angle("QBA")}$이다. $${triangle("APB")}$에서 $${angle("PAB")}=90^\\circ-${beta}^\\circ=${alpha}^\\circ$이다.\n\n$${point("X")}$는 두 반직선 위에 있으므로 $${angle("XAB")}=${angle("XBA")}=${alpha}^\\circ$이다. 밑각이 같은 $${triangle("XAB")}$는 $${segment("XA")}=${segment("XB")}$인 이등변삼각형이다. $${point("M")}$은 밑변의 중점이므로 $${segment("AM")}=${segment("BM")}$이고 $${segment("XM")}$은 공통이다. 따라서 $${triangle("XAM")}$과 $${triangle("XBM")}$은 세 변의 길이가 각각 같아 합동이고, $${segment("XM")}$은 꼭짓각을 이등분한다. $${angle("AXB")}=180^\\circ-2\\times${alpha}^\\circ=${vertex}^\\circ$이므로 $${angle("BXM")}=${vertex}^\\circ\\div2=${beta}^\\circ$이다.\n\n${outward ? `점 $${point("X")}$가 $${point("B")}$와 $${point("Q")}$ 사이에 있어 반직선 $\\overrightarrow{${point("XB")}}$와 $\\overrightarrow{${point("XQ")}}$는 서로 반대 방향이다. 따라서 $${angle("QXM")}=180^\\circ-${beta}^\\circ=${answer}^\\circ$이다.` : `점 $${point("Q")}$가 $${point("B")}$와 $${point("X")}$ 사이에 있어 반직선 $\\overrightarrow{${point("XB")}}$와 $\\overrightarrow{${point("XQ")}}$는 같은 반직선이다. 따라서 $${angle("QXM")}=${angle("BXM")}=${answer}^\\circ$이다.`}`,
      };
    },
    solve(stem, _choices, figure) {
      if (
        !stem.includes(
          `$${angle("APB")}=${angle("BQA")}=90^\\circ$이고 $${segment("AP")}=${segment("BQ")}$`,
        )
      )
        return NaN;
      const [beta] = readNumbers(stem, /\\angle\\mathrm\{ABP\}=(\d+)\^\\circ/);
      const outward = stem.includes("$\\mathrm{B},\\mathrm{X},\\mathrm{Q}$");
      const intersectsBeforeQ = beta > 45;
      if (
        outward !== intersectsBeforeQ ||
        (!outward && !stem.includes("$\\mathrm{B},\\mathrm{Q},\\mathrm{X}$"))
      )
        return NaN;
      if (
        stableStringify(figure) !==
        stableStringify(isoscelesFigure(beta, outward))
      )
        return NaN;
      const baseAngle = 90 - beta;
      const half = (180 - baseAngle - baseAngle) / 2;
      return outward ? 180 - half : half;
    },
  }),
];
