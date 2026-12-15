import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "원주각의 활용";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;
const angle = (name: string) => tex`\angle\mathrm{${name}}`;
const triangle = (name: string) => tex`\triangle\mathrm{${name}}`;

type Point = [number, number];
const radius = 100;
function pointOnCircle(degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [radius * Math.cos(radians), -radius * Math.sin(radians)];
}

function toward(a: Point, b: Point, distance: number): Point {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [
    a[0] + (distance * (b[0] - a[0])) / length,
    a[1] + (distance * (b[1] - a[1])) / length,
  ];
}

function parallelChordsFigure() {
  // A fixed drawing preserves parallelism but does not encode any sampled angle.
  return {
    version: 2,
    points: {
      O: [0, 0],
      A: pointOnCircle(207),
      B: pointOnCircle(333),
      C: pointOnCircle(401),
      D: pointOnCircle(499),
    },
    circles: { disk: { center: "O", radius } },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      AC: ["A", "C"],
      BD: ["B", "D"],
    },
    labels: { A: "A", B: "B", C: "C", D: "D" },
  };
}

function similarInteriorFigure() {
  const A = pointOnCircle(212);
  const B = pointOnCircle(332);
  const C = pointOnCircle(396);
  const D = pointOnCircle(480);
  // Preserve the reversed AA correspondence, with a scale outside the task domain.
  const scale = 0.59;
  const P = toward(A, B, scale * Math.hypot(C[0] - A[0], C[1] - A[1]));
  const Q = toward(A, C, scale * Math.hypot(B[0] - A[0], B[1] - A[1]));
  return {
    version: 2,
    points: { O: [0, 0], A, B, C, D, P, Q },
    circles: { disk: { center: "O", radius } },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      AC: ["A", "C"],
      AD: ["A", "D"],
      BD: ["B", "D"],
      PQ: ["P", "Q"],
    },
    labels: { A: "A", B: "B", C: "C", D: "D", P: "P", Q: "Q" },
  };
}

const parallelKey = stableStringify(parallelChordsFigure());
const similarityKey = stableStringify(similarInteriorFigure());

export const M3_INSCRIBED_ANGLE_MEDIUM_MCQ = [
  nativeNumericChoice({
    key: "parallel-chords-and-unseen-arc",
    title: "두 현의 평행으로 남은 호를 보는 원주각",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: "^\\circ",
    basis:
      "평행한 두 현의 엇각을 원주각으로 읽어 떨어진 두 호의 크기가 같음을 연결하고 남은 호의 각을 구한다.",
    make(rng) {
      const first = intBetween(rng, 22, 28);
      const second = intBetween(rng, 52, 60);
      const answer = 180 - 2 * first - second;
      return {
        parameters: { first, second },
        figureSpec: parallelChordsFigure(),
        stem: tex`한 원 위에 네 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서대로 놓여 있고 두 현 $${seg("AB")}$와 $${seg("CD")}$는 평행하다. $${angle("BAC")}=${first}^\circ$이고 $${angle("CBD")}=${second}^\circ$일 때, $${angle("ADB")}$의 크기는? 그림은 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [first, second, 180 - first - second, 2 * answer],
        solution: tex`두 현 $${seg("AB")}$와 $${seg("CD")}$가 평행하고 현 $${seg("AC")}$가 두 현을 가로지른다. $${angle("BAC")}$와 $${angle("DCA")}$는 엇각이므로 $${angle("DCA")}=${first}^\circ$이다. 두 원주각은 각각 호 $\mathrm{BC}$와 호 $\mathrm{DA}$를 보므로 이 두 호의 중심각은 모두 $2\times${first}^\circ=${2 * first}^\circ$이다.

또 $${angle("CBD")}$는 호 $\mathrm{CD}$를 보는 원주각이므로 이 호의 중심각은 $2\times${second}^\circ=${2 * second}^\circ$이다. 원 둘레의 네 호에 대응하는 중심각의 합은 $360^\circ$이다. 따라서 점 $\mathrm{D}$가 없는 호 $\mathrm{AB}$의 중심각은 $360^\circ-${2 * first}^\circ-${2 * first}^\circ-${2 * second}^\circ=${2 * answer}^\circ$이다.

$${angle("ADB")}$는 이 호를 보는 원주각이다. 중심각의 절반이므로 $${angle("ADB")}=${2 * answer}^\circ\div2=${answer}^\circ$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== parallelKey) return NaN;
      const [first, second] = readNumbers(
        stem,
        /\\angle\\mathrm\{BAC\}=(\d+)\^\\circ.*\\angle\\mathrm\{CBD\}=(\d+)\^\\circ/,
      );
      // In triangle BCD, CBD is given and BCD is supplementary to
      // the bottom base angle ABC. BDC sees the same arc as BAC.
      // Thus ABC = BAC + CBD, and ACB (which sees AB) follows.
      return 180 - first - (first + second);
    },
  }),
  nativeNumericChoice({
    key: "inscribed-angle-to-interior-similarity",
    title: "같은 호의 원주각으로 안쪽 삼각형의 길이 찾기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "같은 호의 원주각을 안쪽 꼭짓점의 각으로 옮겨 공통각과 함께 닮음을 판정하고 서로 바뀐 대응변을 짝짓는다.",
    make(rng) {
      const [acUnit, bcUnit] = pick(rng, [
        [4, 5],
        [5, 4],
        [3, 4],
        [4, 3],
        [5, 6],
        [6, 5],
        [5, 7],
        [7, 5],
      ]);
      const p = intBetween(rng, 2, 5);
      const q = 2 * p + intBetween(rng, 3, 5);
      const ap = acUnit * p;
      const ac = acUnit * q;
      const bc = bcUnit * q;
      const answer = bcUnit * p;
      return {
        parameters: { ap, ac, bc },
        figureSpec: similarInteriorFigure(),
        stem: tex`한 원 위에 네 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서대로 놓여 있다. 선분 $${seg("AB")}$의 내부에 점 $\mathrm{P}$, 선분 $${seg("AC")}$의 내부에 점 $\mathrm{Q}$가 있다. $${angle("APQ")}=${angle("ADB")}$이고 $${seg("AP")}=${ap}$, $${seg("AC")}=${ac}$, $${seg("BC")}=${bc}$일 때, $${seg("PQ")}$의 길이는? 그림은 길이에 비례하지 않는다.`,
        answer,
        distractors: [ap, bc, bcUnit * (q - p), bc + ap],
        solution: tex`점 $\mathrm{C}$와 점 $\mathrm{D}$는 현 $${seg("AB")}$의 같은 쪽에 있다. $${angle("ACB")}$와 $${angle("ADB")}$는 같은 호 $\mathrm{AB}$를 보는 원주각이므로 크기가 같다. 주어진 $${angle("APQ")}=${angle("ADB")}$을 이용하면 $${angle("APQ")}=${angle("ACB")}$이다.

또 $\mathrm{P}$는 선분 $${seg("AB")}$ 위에, $\mathrm{Q}$는 선분 $${seg("AC")}$ 위에 있으므로 $${angle("PAQ")}=${angle("CAB")}$이다. 두 각이 각각 같으므로 $${triangle("APQ")}$와 $${triangle("ACB")}$는 이 순서로 닮았다. 꼭짓점의 대응은 $\mathrm{A}$와 $\mathrm{A}$, $\mathrm{P}$와 $\mathrm{C}$, $\mathrm{Q}$와 $\mathrm{B}$이다.

따라서 대응변의 비는 $${seg("AP")}:${seg("AC")}=${seg("PQ")}:${seg("CB")}$이다. 길이를 대입하면 $${ap}:${ac}=${seg("PQ")}:${bc}$이므로 $${seg("PQ")}=\dfrac{${ap}\times${bc}}{${ac}}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== similarityKey) return NaN;
      const [ap, ac, bc] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AP\}\}=(\d+).*\\overline\{\\mathrm\{AC\}\}=(\d+).*\\overline\{\\mathrm\{BC\}\}=(\d+)/,
      );
      return (ap * bc) / ac;
    },
  }),
];
