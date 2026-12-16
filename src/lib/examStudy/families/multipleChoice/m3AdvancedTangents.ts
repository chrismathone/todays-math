import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "원의 접선";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;
const angle = (name: string) => tex`\angle\mathrm{${name}}`;

const rootPairs = [
  [3, 6],
  [4, 6],
  [4, 8],
  [4, 12],
  [5, 10],
  [6, 12],
] as const;

const railCases: {
  d: number;
  e: number;
  length: number;
  a: number;
  b: number;
  alternate: number;
}[] = [];
for (let d = 6; d <= 31; d++) {
  for (let e = 2; e < d - 1; e++) {
    for (let length = e + 1; length < d; length++) {
      if (gcd(gcd(d, e), length) !== 1) continue;
      const a = (d * (length - e)) / (d + e);
      const b = length - a;
      if (!Number.isInteger(a) || Math.min(a, b - e) < 2) continue;
      if (a + d > 12 * Math.min(a, b - e, d, e)) continue;
      const alternate = (d * e * (length - e) * (d - length)) / (d - e) ** 2;
      if (Number.isInteger(alternate) && alternate !== a * b) {
        railCases.push({ d, e, length, a, b, alternate });
      }
    }
  }
}

function railFigure(a: number, b: number, d: number, e: number) {
  const scale = 220 / (a + d);
  const radius = Math.sqrt(a * b) * scale;
  return {
    version: 2,
    points: {
      O: [0, 0],
      A: [0, radius],
      B: [0, -radius],
      P: [a * scale, radius],
      Q: [(a + d) * scale, radius],
      R: [b * scale, -radius],
      S: [(b - e) * scale, -radius],
    },
    circles: { disk: { center: "O", radius } },
    segments: {
      AQ: ["A", "Q"],
      BR: ["B", "R"],
      PR: ["P", "R"],
      QS: ["Q", "S"],
      AB: ["A", "B"],
    },
    angles: {
      top: { vertex: "A", points: ["B", "Q"], right: true },
      bottom: { vertex: "B", points: ["A", "R"], right: true },
    },
    labels: { O: "O", A: "A", B: "B", P: "P", Q: "Q", R: "R", S: "S" },
  };
}

function sameFigure(
  figure: unknown,
  a: number,
  b: number,
  d: number,
  e: number,
) {
  try {
    return stableStringify(figure) === stableStringify(railFigure(a, b, d, e));
  } catch {
    return false;
  }
}

export const M3_ADVANCED_TANGENTS_MCQ = [
  nativeNumericChoice({
    key: "three-circles-on-one-tangent-fit-a-length",
    title: "연달아 접하는 세 원이 들어가는 반지름의 범위",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "접점에서의 수직과 외접한 중심 거리를 이용해 접점 사이의 길이를 구하고, 양끝 원이 겹치지 않는 조건과 접점 전체 길이의 상한을 함께 적용한다.",
    make(rng) {
      const [p, q] = pick(rng, rootPairs);
      const allowTouching = pick(rng, [true, false]);
      const left = p ** 2;
      const right = q ** 2;
      const sum = p + q;
      const k = Math.floor((p * q) / sum) + intBetween(rng, 1, 4);
      const exactUpper = pick(rng, [true, false]);
      const cap = (2 * k + Number(!exactUpper)) * sum;
      const lowerNumerator = (p * q) ** 2;
      const lowerDenominator = sum ** 2;
      const min = allowTouching
        ? Math.ceil(lowerNumerator / lowerDenominator)
        : Math.floor(lowerNumerator / lowerDenominator) + 1;
      const max = exactUpper ? k ** 2 : k ** 2 + k;
      const answer = max - min + 1;
      const cmp = allowTouching ? "\\ge" : ">";
      const separation = allowTouching
        ? "첫째 원과 셋째 원은 내부가 겹치지 않아야 하며 서로 접하는 것은 허용한다."
        : "첫째 원과 셋째 원은 접하는 것도 허용하지 않으며 서로 떨어져 있어야 한다.";
      const boundary = allowTouching ? "이상" : "초과";
      const below = (min - 1) * lowerDenominator;
      const first = min * lowerDenominator;
      const lowerReason = tex`$x=${min - 1}$이면 왼쪽은 $${below}${below === lowerNumerator ? "=" : "<"}${lowerNumerator}$이므로 조건에 맞지 않고, $x=${min}$이면 $${first}${first === lowerNumerator ? "=" : ">"}${lowerNumerator}$이므로 조건에 맞는다.`;
      const maxReason = exactUpper
        ? tex`$2\times ${sum}\sqrt{x}\le ${cap}$에서 $\sqrt{x}\le ${k}$이고 $x\le ${max}$이다.`
        : tex`$2\times ${sum}\sqrt{x}\le ${cap}$에서 $\sqrt{x}\le ${k}+\dfrac12$이다. 제곱하면 $x\le ${k ** 2 + k}+\dfrac14$이므로 자연수 $x$는 $${max}$ 이하이다.`;
      const wrong = [
        ...new Set([max, answer + 1, answer - 1, min, answer + 2, answer + 3]),
      ].filter((value) => value !== answer);
      return {
        parameters: { left, right, cap, allowTouching: Number(allowTouching) },
        stem: tex`첫째, 둘째, 셋째 원이 한 직선의 같은 쪽에 놓여 이 직선에 각각 $\mathrm{A},\mathrm{B},\mathrm{C}$에서 접한다. $\mathrm{B}$는 $\mathrm{A}$와 $\mathrm{C}$ 사이에 있다. 첫째 원은 둘째 원과, 둘째 원은 셋째 원과 각각 바깥쪽에서 접한다. 첫째 원의 반지름은 $${left}$, 셋째 원의 반지름은 $${right}$이다. ${separation} $${seg("AC")}\le ${cap}$일 때 둘째 원의 반지름으로 가능한 자연수는 몇 개인가?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`둘째 원의 반지름을 $x$라 하자. 반지름은 접점에서 공통접선에 수직이므로 첫째 원과 둘째 원의 중심을 잇는 선분을 빗변으로 하는 직각삼각형의 두 직각변 길이는 $${seg("AB")}$와 두 반지름의 차의 절댓값이다. 두 원은 바깥쪽에서 접하여 중심 사이의 거리가 $${left}+x$이므로 $${seg("AB")}^2=(${left}+x)^2-(${left}-x)^2=${4 * left}x$이다. 같은 이유로 $${seg("BC")}^2=(${right}+x)^2-(${right}-x)^2=${4 * right}x$이다. 반지름이 같은 두 원에서는 중심을 잇는 선분이 접선과 평행하여 중심 사이의 거리와 접점 사이의 거리가 같으므로 같은 식이 성립한다. 따라서 $${seg("AB")}=${2 * p}\sqrt{x}$, $${seg("BC")}=${2 * q}\sqrt{x}$이고 $\mathrm{B}$가 두 점 사이에 있어 $${seg("AC")}=${2 * sum}\sqrt{x}$이다.

첫째 원과 셋째 원의 중심 사이 거리의 제곱은 $${seg("AC")}^2+(${right}-${left})^2$이다. 두 중심 사이 거리가 두 반지름의 합 $${left + right}$ ${boundary}이어야 한다. 따라서 $${seg("AC")}^2 ${cmp}(${right}+${left})^2-(${right}-${left})^2=${4 * left * right}$이다. $${seg("AC")}=${2 * sum}\sqrt{x}$를 넣고 양변을 $4$로 나누면 $${lowerDenominator}x ${cmp}${lowerNumerator}$이다. ${lowerReason} 따라서 이 조건을 만족하는 가장 작은 자연수는 $${min}$이다.

또 ${maxReason} 따라서 $x$는 $${min}$부터 $${max}$까지다. 이 각각에 대해 $${seg("AB")}$와 $${seg("BC")}$를 위 길이대로 잡고 같은 쪽에 원을 놓으면 이웃한 두 원씩 바깥쪽에서 접하고 양끝 원과 $${seg("AC")}$의 조건도 성립한다. 그러므로 가능한 자연수는 $${max}-${min}+1=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [a, c, cap] = readNumbers(
        stem,
        /첫째 원의 반지름은 \$(\d+)\$, 셋째 원의 반지름은 \$(\d+)\$.*\\overline\{\\mathrm\{AC\}\}\\le (\d+)/,
      );
      const inclusive = stem.includes("접하는 것은 허용한다");
      let count = 0;
      for (let r = 1; ; r++) {
        const horizontalSquared = 4 * r * (a + c + 2 * Math.sqrt(a * c));
        if (horizontalSquared > cap ** 2) break;
        const gap = horizontalSquared + (c - a) ** 2 - (a + c) ** 2;
        if (gap > 0 || (gap === 0 && inclusive)) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "two-oblique-tangents-between-parallel-tangents",
    title: "두 접선의 엇갈린 길이로 원의 넓이 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    figure: "figure-v2",
    directSelectionOnly: true,
    choiceUnit: "\\pi",
    basis:
      "서로 평행한 두 접선과 비스듬한 접선이 만드는 각의 이등분선으로 닮음을 얻고, 두 접선에서 같은 반지름 제곱이 나오는 조건을 연결한다.",
    make(rng) {
      const base = pick(rng, railCases);
      const scale = intBetween(rng, 1, 4);
      const { d, e, length, a, b } = {
        d: base.d * scale,
        e: base.e * scale,
        length: base.length * scale,
        a: base.a * scale,
        b: base.b * scale,
      };
      const answer = a * b;
      const wrong = [
        ...new Set([
          base.alternate * scale ** 2,
          a ** 2 + b ** 2,
          (a + d) * b,
          2 * answer,
          4 * answer,
        ]),
      ].filter((n) => n !== answer);
      return {
        parameters: { d, e, length },
        figureSpec: railFigure(a, b, d, e),
        stem: tex`중심이 $\mathrm{O}$인 원에서 지름의 양 끝점 $\mathrm{A},\mathrm{B}$를 지나는 두 접선이 있다. $\mathrm{A}$에서의 접선 위에 $\mathrm{P},\mathrm{Q}$가 있고 $\mathrm{B}$에서의 접선 위에 $\mathrm{R},\mathrm{S}$가 있다. 네 점은 모두 직선 $\overleftrightarrow{\mathrm{AB}}$의 같은 쪽에 있으며, 직선 $\overleftrightarrow{\mathrm{PR}}$과 $\overleftrightarrow{\mathrm{QS}}$도 이 원에 접한다. $${seg("PQ")}=${d}$, $${seg("RS")}=${e}$, $${seg("PR")}=${length}$일 때, 원의 넓이는?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`원의 반지름을 $r$, $${seg("AP")}=u$, $${seg("BR")}=v$라 하고, 직선 $\overleftrightarrow{\mathrm{PR}}$의 접점을 $\mathrm{T}$라 하자. $\mathrm{T}$는 두 평행한 접선 사이에 있으므로 선분 $${seg("PR")}$ 위에 있다. 한 외부 점에서 그은 두 접선의 길이는 같으므로 $${seg("PT")}=u$, $${seg("RT")}=v$이다. 따라서 $u+v=${length}$이다.

접점의 반지름은 접선과 수직이다. 직각삼각형 $\mathrm{OAP}$와 $\mathrm{OTP}$는 빗변이 같고 반지름 길이가 같아 합동이므로 $\overrightarrow{\mathrm{PO}}$는 $${angle("APR")}$를 이등분한다. 같은 이유로 $\overrightarrow{\mathrm{RO}}$는 $${angle("PRB")}$를 이등분한다. $\mathrm{A}$와 $\mathrm{B}$에서의 접선은 평행하므로 두 각의 합은 $180^{\circ}$이고, 따라서 $\angle\mathrm{OPR}+\angle\mathrm{PRO}=90^{\circ}$이다. 그러므로 $\angle\mathrm{POR}=90^{\circ}$이다.

$\mathrm{P}$와 $\mathrm{R}$이 지름의 같은 쪽에 있으므로 $\angle\mathrm{AOP}+\angle\mathrm{BOR}=90^{\circ}$이다. 또 직각삼각형 $\mathrm{RBO}$에서 $\angle\mathrm{BRO}+\angle\mathrm{BOR}=90^{\circ}$이므로 $\angle\mathrm{AOP}=\angle\mathrm{BRO}$이다. 따라서 $\triangle\mathrm{OAP}\sim\triangle\mathrm{RBO}$이고 $u:r=r:v$에서 $uv=r^2$이다. 접선 $\overleftrightarrow{\mathrm{QS}}$에 대해서도 같은 논리로 $${seg("AQ")}\times ${seg("BS")}=r^2$이다.

$u<${length}<${d}=${seg("PQ")}$이므로 $\mathrm{Q}$는 $\mathrm{A}$에서 볼 때 $\mathrm{P}$보다 멀다. 따라서 $${seg("AQ")}=u+${d}$이다. 두 길이의 곱이 $uv$와 같으려면 $${seg("BS")}<v$이어야 한다. $\mathrm{R}$과 $\mathrm{S}$가 같은 쪽에 있으므로 $${seg("BS")}=v-${e}$이다. 이제 등식 $uv=(u+${d})(v-${e})$을 전개해 $${d}v-${e}u=${d * e}$를 얻는다. $v=${length}-u$를 대입하면 $${d + e}u=${d * (length - e)}$이므로 $u=${a}$, $v=${length}-${a}=${b}$이다. 원의 넓이는 $r^2\pi=${a}\times ${b}\pi=${answer}\pi$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [d, e, length] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{PQ\}\}=(\d+).*\\overline\{\\mathrm\{RS\}\}=(\d+).*\\overline\{\\mathrm\{PR\}\}=(\d+)/,
      );
      for (let a = 1; a < length; a++) {
        const b = length - a;
        if (b <= e) continue;
        const radiusSquared = a * b;
        const secondTangentLength = a + d + b - e;
        const offset = a + d - (b - e);
        if (secondTangentLength ** 2 !== offset ** 2 + 4 * radiusSquared)
          continue;
        return sameFigure(figure, a, b, d, e) ? radiusSquared : NaN;
      }
      return NaN;
    },
  }),
];
