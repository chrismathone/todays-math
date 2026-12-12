import { fifth, mark, list, range, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";

const inputs = [
  [4, 6, 76],
  [6, 9, 113],
  [6, 8, 105],
  [8, 12, 153],
  [10, 15, 179],
  [9, 12, 185],
  [12, 15, 252],
  [10, 14, 252],
  [12, 18, 135],
  [14, 21, 197],
  [15, 20, 255],
  [16, 24, 198],
  [15, 18, 301],
  [18, 24, 368],
  [20, 30, 260],
  [16, 20, 377],
];
function make([a, b, n]: number[], i: number): ReasoningCase {
  const one = i % 2 === 0;
  const count = (d: number) => Math.floor(n / d);
  const multiples = range(1, a).map((j) => j * b);
  const l = multiples.find((k) => k % a === 0)!;
  const candidates = multiples.slice(0, l / b);
  const common = count(l),
    red = count(a),
    blue = count(b);
  const onlyRed = red - common,
    onlyBlue = blue - common;
  const single = onlyRed + onlyBlue,
    blank = n - single - common;
  const answer = `$${one ? single : blank}$장`;
  if (common < 2 || onlyRed <= 0 || onlyBlue <= 0)
    throw Error("중복과 단독 도장이 모두 필요합니다.");
  return {
    parameters: { a, b, n, one },
    branch: one ? "한 색만" : "도장 없음",
    content: `$1$번부터 $${n}$번까지 번호표가 한 장씩 있다. $${a}$의 배수 번호에는 빨간 도장을, $${b}$의 배수 번호에는 파란 도장을 하나씩 찍는다. 두 조건을 모두 만족하면 두 도장을 모두 찍는다.\n\n${one ? "도장이 한 개만 찍힌" : "도장이 하나도 찍히지 않은"} 번호표가 몇 장인지, 두 색이 겹치는 번호표를 어떻게 처리했는지와 함께 설명하세요.`,
    answer,
    steps: [
      `한 번호표에 두 색이 함께 찍힐 수 있으므로 먼저 한 색씩 세고, 겹치는 번호를 따로 찾는다. 도장의 개수와 도장을 찍은 번호표의 수는 다르다.`,
      `$${a}\\times${red}=${a * red}$이고 그다음 배수 $${a * (red + 1)}$은 $${n}$보다 크다. 빨간 도장이 찍힌 표는 $${red}$장이다. $${b}\\times${blue}=${b * blue}$이고 $${b * (blue + 1)}>${n}$이므로 파란 도장이 찍힌 표는 $${blue}$장이다.`,
      `두 색이 겹치려면 번호가 $${a}$와 $${b}$의 공배수여야 한다. $${b}$의 배수를 작은 것부터 쓰면 ${list(candidates)}이고 이 중 $${a}$로 나누어떨어지는 첫 수는 $${l}$이다.`,
      `공배수는 모두 최소공배수 $${l}$의 배수이다. $${n}$ 이하인 것은 ${list(range(1, common).map((t) => t * l))}뿐이므로 두 색이 함께 찍힌 표는 $${common}$장이다.`,
      `빨간색만 찍힌 표는 $${red}-${common}=${onlyRed}$장, 파란색만 찍힌 표는 $${blue}-${common}=${onlyBlue}$장이다. 따라서 한 색만 찍힌 표는 $${onlyRed}+${onlyBlue}=${single}$장이다.`,
      `한 색만 찍힌 표에 두 색이 함께 찍힌 표를 한 번 보태면 $${single}+${common}=${single + common}$장이다. 나머지 $${n}-${single + common}=${blank}$장에는 도장이 없다. 네 무리의 합은 $${onlyRed}+${onlyBlue}+${common}+${blank}=${n}$이므로 빠지거나 겹친 표가 없다. 따라서 구하는 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `색별 개수를 $${red}$장과 $${blue}$장으로 구하고 최소공배수 $${l}$로 겹치는 표 $${common}$장을 찾는다.`,
        "색별 개수만 바르게 구했다.",
        "두 색의 배수 목록에서 공통 번호를 직접 짝짓는다.",
        "최소공배수인 표 한 장만 겹친다고 센다.",
      ),
      mark(
        `빨간색만 $${onlyRed}$장, 파란색만 $${onlyBlue}$장으로 구분하여 ${one ? "두 무리를 더한다." : "두 색·한 색을 전체에서 뺀다."}`,
        "두 색 중 한쪽에서만 공배수인 표를 뺐다.",
        one
          ? "두 도장 수의 합에서 겹친 표 수의 두 배를 뺀다."
          : "빨간색 전체와 파란색만 있는 표를 전체에서 차례로 뺀다.",
        one
          ? "공배수인 표를 한 번만 빼서 두 색인 표까지 남긴다."
          : "빨간색과 파란색의 전체 개수를 모두 빼고 겹치는 표를 보충하지 않는다.",
      ),
    ],
  };
}
export const tickets = fifth({
  id: "reasoning-g5-stamp-counts",
  difficulty: "심화중",
  section: "1-2-5 공배수와 최소공배수",
  title: "두 색 도장이 겹치는 번호표",
  insight:
    "배수의 개수와 실제 번호표의 수를 구별하고, 한 색만 남기려는지 아무 색도 없는 표를 세려는지에 따라 겹치는 부분을 다르게 처리한다.",
  cases: inputs.map(make),
  solve(text, figure) {
    const [x, y, z, which] = read(
      text,
      /^\$1\$번부터 \$(\d+)\$번까지 번호표가 한 장씩 있다\. \$(\d+)\$의 배수 번호에는 빨간 도장을, \$(\d+)\$의 배수 번호에는 파란 도장을 하나씩 찍는다\. 두 조건을 모두 만족하면 두 도장을 모두 찍는다\.\n\n도장이 (한 개만 찍힌|하나도 찍히지 않은) 번호표가 몇 장인지, 두 색이 겹치는 번호표를 어떻게 처리했는지와 함께 설명하세요\.$/,
      figure,
    );
    const n = +x,
      a = +y,
      b = +z;
    if (!(a >= 2 && a < b && b < n && n <= 500)) throw Error("조건 범위");
    let tally = 0;
    for (let k = 1; k <= n; k++) {
      const marks = Number(k % a === 0) + Number(k % b === 0);
      if (marks === Number(which.startsWith("한"))) tally++;
    }
    return `$${tally}$장`;
  },
});
