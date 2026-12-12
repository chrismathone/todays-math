import type { ReasoningCase, ReasoningFamily } from "./types";

/** Enumerate possible intercepts by trying the smaller positive integral
 * root. Test the printed upper line directly without factoring its height. */
function solveParabola(content: string): string {
  const m =
    /^이차함수 \$y=x\^2\+ax\+b\$의 그래프에서 \$x=(\d{1,2})\$일 때와 \$x=(\d{1,2})\$일 때의 \$y\$값이 같다\. 이 그래프와 \$x\$축이 만나는 두 점의 \$x\$좌표는 서로 다른 양의 정수이고, 직선 \$y=(\d{1,3})\$와 만나는 두 점의 \$x\$좌표도 모두 정수이다\. 가능한 \$b\$의 값을 모두 구하고, 빠진 값이 없음을 설명하시오\.$/.exec(
      content,
    );
  if (!m) throw new Error("이차함수 조건을 확인할 수 없습니다.");
  const p = Number(m[1]),
    q = Number(m[2]),
    h = Number(m[3]);
  if (p >= q || h <= 0) throw new Error("그래프 조건 오류");
  const a = (q * q - p * p) / (p - q);
  const results: number[] = [];
  for (let x = 1; 2 * x < -a; x++) {
    const b = -x * x - a * x;
    const discriminant = a * a - 4 * (b - h);
    const root = Math.sqrt(discriminant);
    if (
      root > 0 &&
      Number.isInteger((-a - root) / 2) &&
      Number.isInteger((-a + root) / 2)
    )
      results.push(b);
  }
  if (!results.length) throw new Error("조건을 만족하는 정수 없음");
  return results.map((n) => `$${n}$`).join(", ");
}

function parabolaCase(
  axis: number,
  height: number,
  offset: number,
): ReasoningCase {
  const p = axis - offset,
    q = axis + offset;
  const factors: string[] = [];
  const candidates: number[] = [];
  for (let d = 1; d * d < height; d++) {
    if (height % d) continue;
    const e = height / d;
    if ((e - d) % 2) continue;
    factors.push(`$(${d},${e})$`);
    candidates.push((e - d) / 2);
  }
  const valid = candidates.filter((k) => k < axis);
  if (!valid.length || valid.length === candidates.length)
    throw new Error("자연수 조건이 작용하지 않음");
  const values = valid.map((k) => axis * axis - k * k);
  const answer = values.map((n) => `$${n}$`).join(", ");
  return {
    parameters: { p, q, height },
    branch: candidates.includes(axis)
      ? "한 근이 0인 경우 배제"
      : valid.length === 1
        ? "한 값만 남음"
        : "여러 값이 남음",
    content: `이차함수 $y=x^2+ax+b$의 그래프에서 $x=${p}$일 때와 $x=${q}$일 때의 $y$값이 같다. 이 그래프와 $x$축이 만나는 두 점의 $x$좌표는 서로 다른 양의 정수이고, 직선 $y=${height}$와 만나는 두 점의 $x$좌표도 모두 정수이다. 가능한 $b$의 값을 모두 구하고, 빠진 값이 없음을 설명하시오.`,
    answer,
    steps: [
      `같은 높이에 있는 두 점은 축에 대하여 대칭이다. 축은 $x=(${p}+${q})/2=${axis}$이므로 $y=(x-${axis})^2+b-${axis ** 2}$이다.`,
      `$x$축과 만나는 두 점의 $x$좌표를 $${axis}-k$, $${axis}+k$라 놓으면 $k$는 $0<k<${axis}$인 정수이고 $b=${axis ** 2}-k^2$이다. 따라서 $y=(x-${axis})^2-k^2$이다.`,
      `마찬가지로 직선 $y=${height}$와 만나는 두 점의 $x$좌표를 $${axis}-l$, $${axis}+l$이라 하면 $l>k$인 정수 $l$에 대하여 $(l-k)(l+k)=${height}$이다.`,
      `$l-k$와 $l+k$는 앞의 수가 더 작은 두 양의 정수이며 둘 다 홀수이거나 둘 다 짝수이다. 곱이 $${height}$인 약수 쌍 중 이에 맞는 것은 ${factors.join(", ")}뿐이다. 반대로 이런 두 수의 합과 차를 각각 반으로 나누면 정수 $l$과 $k$를 얻는다.`,
      `두 수의 차를 반으로 나누어 얻은 $k$의 후보는 ${candidates.map((k) => `$${k}$`).join(", ")}이다. 이 중 $k<${axis}$인 값은 ${valid.map((k) => `$${k}$`).join(", ")}이다. 각 경우 두 높이의 교점 조건을 모두 만족하므로 가능한 $b$의 값은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `대칭축 $x=${axis}$를 찾고 $b=${axis ** 2}-k^2$와 $0<k<${axis}$를 얻는다.`,
        partial: "같은 높이라는 조건으로 축 또는 일차항의 계수를 구한다.",
        alternative:
          "같은 함숫값을 식으로 나타내어 일차항의 계수를 구하고, 양의 정수인 두 근의 합과 곱을 전개식에서 읽는다.",
        error: "작은 근이 0 이하인 경우도 허용함",
      },
      {
        full: `곱이 $${height}$인 두 인수의 홀짝과 크기를 따져 $k$의 모든 후보를 얻는다.`,
        partial: "두 높이에서 정수의 제곱 차가 생기는 이유를 설명한다.",
        alternative:
          "작은 양의 근을 가능한 범위에서 하나씩 대입해 다른 높이의 교점이 모두 정수인지 검사한다.",
        error: "두 인수의 합 또는 차가 홀수여도 정수인 교점을 얻는다고 판단함",
      },
      {
        full: `양의 정수 조건으로 $k$를 ${valid.map((k) => `$${k}$`).join(", ")}로 좁히고 남은 경우가 모두 가능함을 설명한다.`,
        partial:
          "양의 정수 조건을 이용하여 적어도 한 가지 불가능한 후보를 배제한다.",
        alternative:
          "각 후보의 두 높이에서 네 교점의 가로 좌표를 직접 확인한다.",
        error: "위쪽 두 교점도 반드시 양의 정수여야 한다고 가정함",
      },
    ],
  };
}

const parameters = [
  [7, 15, 3],
  [8, 21, 5],
  [5, 24, 2],
  [6, 45, 4],
  [10, 45, 3],
  [9, 48, 4],
  [11, 48, 7],
  [10, 63, 6],
  [7, 72, 6],
  [9, 80, 2],
  [10, 96, 3],
  [12, 96, 8],
  [9, 105, 2],
  [14, 120, 9],
  [11, 135, 5],
  [15, 144, 8],
  [17, 144, 6],
  [12, 160, 3],
  [5, 21, 3],
  [9, 39, 4],
] as const;

export const parabolaFamily: ReasoningFamily = {
  id: "reasoning-m3-parabola",
  grade: "중3",
  section: "이차함수 y=ax^2+bx+c의 그래프",
  title: "두 높이에서 만나는 포물선",
  difficulty: "심화중",
  insight:
    "축의 대칭성과 두 높이의 정수 조건을 연결하고, 가로 좌표가 $0$이거나 음수인 후보를 걸러야 한다.",
  cases: parameters.map(([a, h, d]) => parabolaCase(a, h, d)),
  solve: solveParabola,
};
