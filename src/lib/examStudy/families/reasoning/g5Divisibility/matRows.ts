import { divisors, fifth, list, mark, range, read } from "../g5Depth/common";
import { cm } from "../g5Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

const data = [
  [4, 6, 2],
  [6, 9, 3],
  [8, 12, 2],
  [8, 20, 3],
  [6, 8, 3],
  [9, 12, 4],
  [6, 10, 3],
  [12, 20, 5],
  [10, 12, 4],
  [10, 14, 6],
  [8, 14, 4],
  [12, 15, 5],
] as const;
const result = (s: number, r: number, t: number, n: number) =>
  `한 변 ${cm(s)}, 가로로 놓은 줄 $${r}$줄, 세로로 놓은 줄 $${t}$줄, 모두 $${n}$장`;
function make([a, b, k]: (typeof data)[number]): ReasoningCase {
  const g = Math.max(...divisors(a).filter((x) => b % x === 0));
  const x = a / g,
    y = b / g;
  const L = g * x * y;
  const large = k > x;
  const X = L,
    Y = large ? 2 * L : L;
  const s = X + Y,
    r = X / a,
    t = Y / b;
  const h = s / b,
    v = s / a;
  const n = h * r + v * t;
  return {
    parameters: { a, b, k },
    branch: large
      ? "세로로 놓은 줄은 첫 공배수로 부족"
      : "두 방향 모두 첫 공배수가 가능",
    content: reasoningJosa(
      `두 변의 길이가 ${cm(a)}, ${cm(b)}인 같은 직사각형 타일로 정사각형을 빈틈이나 겹침 없이 채운다. 타일을 자르지 않고 왼쪽 끝부터 오른쪽 끝까지 한 줄씩 놓는다. 한 줄에서는 긴 변을 모두 가로로 놓거나 모두 세로로 놓는다. 두 종류의 줄이 각각 $${k}$줄 이상이어야 한다. 만들 수 있는 가장 작은 정사각형의 한 변의 길이, 두 종류의 줄 수와 전체 타일 수를 구하고 그 이유를 설명하시오.`,
    ),
    answer: result(s, r, t, n),
    steps: [
      `긴 변을 가로로 놓은 줄에서는 타일 한 장의 가로가 ${cm(b)}, 높이가 ${cm(a)}이다. 긴 변을 세로로 놓은 줄에서는 가로가 ${cm(a)}, 높이가 ${cm(b)}이다. 두 종류의 줄 모두 같은 가로 길이를 빈틈없이 채우므로 정사각형 한 변의 길이를 $\\mathrm{cm}$ 단위로 나타낸 수는 $${a}$와 $${b}$의 공배수이다.`,
      `가로로 놓은 줄의 높이를 모두 더하면 $${a}$의 배수가 되고, 세로로 놓은 줄의 높이를 모두 더하면 $${b}$의 배수가 된다. 두 높이의 합은 정사각형 한 변의 길이와 같다.`,
      `전체 높이는 $${b}$의 배수이다. 여기서 $${b}$의 배수인 세로로 놓은 줄의 높이 합을 빼면 남은 높이도 $${b}$의 배수이다. 따라서 가로로 놓은 줄의 높이 합은 $${a}$와 $${b}$의 공배수이다. 마찬가지로 전체에서 가로로 놓은 줄의 높이 합을 빼면 $${a}$의 배수가 남으므로 세로로 놓은 줄의 높이 합도 두 수의 공배수이다.`,
      `두 수를 공약수 $${g}$로 나누면 $${a}\\div${g}=${x}$, $${b}\\div${g}=${y}$이다. $${x}$의 약수는 ${list(divisors(x))}이고 $${y}$의 약수는 ${list(divisors(y))}이므로 공약수는 $1$뿐이다. 따라서 최소공배수는 $${g}\\times${x}\\times${y}=${L}$이다.`,
      `가로로 놓은 줄의 높이 합은 적어도 $${a}\\times${k}=${a * k}$이므로 이 조건을 만족하는 가장 작은 공배수는 $${L}$이다. 이때 $${L}\\div${a}=${r}$줄이다.`,
      `세로로 놓은 줄의 높이 합은 적어도 $${b}\\times${k}=${b * k}$이다. ${large ? `$${L}$로는 $${L}\\div${b}=${x}$줄밖에 되지 않아 부족하다. 그다음 공배수 $${L}\\times2=${Y}$이면` : `첫 공배수 $${L}$이면`} $${Y}\\div${b}=${t}$줄이 되어 조건에 맞는다.`,
      `따라서 한 변은 적어도 $${X}+${Y}=${s}$, 곧 ${cm(s)}이다. 이 길이를 만들려면 두 종류의 높이 합이 모두 각각의 최솟값이어야 하므로 줄 수가 $${r}$줄과 $${t}$줄로 정해진다.`,
      `실제로 가로로 놓으면 한 줄에 $${s}\\div${b}=${h}$장씩 $${r}$줄, 세로로 놓으면 한 줄에 $${s}\\div${a}=${v}$장씩 $${t}$줄을 놓을 수 있다. 전체 높이도 $${a}\\times${r}+${b}\\times${t}=${X}+${Y}=${s}$이므로 정사각형이 완성된다. 필요한 타일은 $${h}\\times${r}+${v}\\times${t}=${h * r}+${v * t}=${n}$장이다.`,
    ],
    methods: [
      mark(
        `가로 길이와 두 종류의 줄의 높이 합이 각각 $${a}$와 $${b}$의 공배수인 이유를 설명했다.`,
        "두 종류의 줄이 같은 가로 길이를 채우므로 가로 길이가 공배수임을 밝혔다.",
        "한 변이 될 수 있는 공배수를 작은 수부터 조사하며 각 높이의 나머지를 따져도 된다.",
        "정사각형의 가로 길이만 맞으면 세로 길이도 저절로 맞는다고 보았다.",
      ),
      mark(
        `최소공배수 $${L}$와 각 $${k}$줄 이상이라는 조건을 함께 써서 두 높이의 최솟값을 ${cm(X)}와 ${cm(Y)}로 정했다.`,
        `공약수로 나누어 최소공배수 $${L}$를 구했다.`,
        "각 줄을 한 줄씩 늘려 높이가 공배수가 되면서 줄 수를 만족하는 첫 경우를 찾아도 된다.",
        "최소공배수 하나를 정사각형의 한 변으로 답했다.",
      ),
      mark(
        `한 변이 ${cm(s)}인 정사각형을 $${r}$줄과 $${t}$줄로 완성하여 필요한 타일 $${n}$장을 구했다.`,
        `한 변이 적어도 ${cm(s)}임을 구했다.`,
        "줄별로 빈틈없이 채울 수 있음을 보인 뒤 정사각형의 넓이를 타일 한 장의 넓이로 나누어도 된다.",
        "서로 다른 두 줄의 한 줄당 타일 수를 같게 셌다.",
      ),
    ],
  };
}
export const matRows = fifth({
  id: "reasoning-g5-mat-rows",
  section: "1-2-6 최소공배수 구하는 방법",
  title: "두 방향의 타일로 채운 정사각형",
  insight:
    "전체에서 한쪽 줄의 높이를 빼서 두 방향의 높이가 각각 공배수임을 알아내고, 줄 수 제한까지 맞는 가장 작은 배치를 만든다.",
  cases: data.map(make),
  solve(content, figure) {
    const [a, b, k] = read(
      content,
      /^두 변의 길이가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$인 같은 직사각형 타일로 정사각형을 빈틈이나 겹침 없이 채운다\. 타일을 자르지 않고 왼쪽 끝부터 오른쪽 끝까지 한 줄씩 놓는다\. 한 줄에서는 긴 변을 모두 가로로 놓거나 모두 세로로 놓는다\. 두 종류의 줄이 각각 \$([1-9])\$줄 이상이어야 한다\. 만들 수 있는 가장 작은 정사각형의 한 변의 길이, 두 종류의 줄 수와 전체 타일 수를 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (a >= b) throw Error("긴 변과 짧은 변 확인");
    // Stack k identical copies of a rectangle ab by ab in each orientation for a feasible upper bound.
    for (let s = k * (a + b); s <= 2 * k * a * b; s++) {
      if (s % a || s % b) continue;
      const rows = range(k, Math.floor((s - k * b) / a)).filter(
        (i) => (s - i * a) % b === 0,
      );
      if (!rows.length) continue;
      if (rows.length !== 1) throw Error("줄 수 불확정");
      const r = rows[0];
      return result(s, r, (s - r * a) / b, (s * s) / (a * b));
    }
    throw Error("배치 없음");
  },
});
