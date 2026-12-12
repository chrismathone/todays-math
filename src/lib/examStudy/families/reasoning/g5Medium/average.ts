import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";

// Head count, pencilled average and the two digits in the original record.
const data = [
  [9, 64, 46],
  [9, 75, 63],
  [12, 67, 37],
  [12, 70, 73],
  [18, 65, 57],
  [18, 59, 62],
  [15, 71, 27],
  [15, 60, 83],
  [21, 60, 18],
  [9, 58, 85],
  [6, 52, 35],
  [6, 61, 75],
  [21, 68, 29],
  [21, 57, 81],
  [27, 63, 39],
  [27, 66, 96],
];
function make([n, m, wrong]: number[]): ReasoningCase {
  const tens = Math.floor(wrong / 10),
    ones = wrong % 10;
  const right = ones * 10 + tens,
    delta = right - wrong,
    increase = delta > 0;
  const after = m + delta / n,
    sum = tens + ones,
    digitGap = Math.abs(ones - tens),
    small = Math.min(tens, ones),
    large = Math.max(tens, ones);
  const higher = increase ? "일의" : "십의",
    lower = increase ? "십의" : "일의";
  const answer = `$${wrong}$점에서 $${right}$점으로 고친다.`;
  if (
    !Number.isInteger(after) ||
    n * m - wrong < 0 ||
    n * m - wrong > 100 * (n - 1) ||
    ones * tens === 0 ||
    !delta
  )
    throw Error("기록 복원 조건");
  return {
    parameters: { n, m, after, sum },
    branch: increase ? "커진 평균" : "작아진 평균",
    content: `$${n}$명의 수학 점수의 평균이 처음에는 $${m}$점이었다. 한 사람의 점수에서 십의 자리 숫자와 일의 자리 숫자를 바꾸어 적은 것을 발견하고 그 점수만 바르게 고치니 평균이 $${after}$점이 되었다. 잘못 적은 점수와 실제 점수는 모두 두 자리 자연수이며, 그 두 자리 숫자의 합은 $${sum}$이다.\n\n몇 점으로 잘못 적었고 실제로는 몇 점이었는지 구하고, 다른 답이 없는 까닭을 설명하세요.`,
    answer,
    steps: [
      `평균은 점수의 합을 사람 수로 나눈 값이므로 평균에 사람 수를 곱하여 전체 합을 되찾는다. 처음에 적은 점수의 합은 $${m}\\times${n}=${n * m}$점이고, 고친 뒤의 합은 $${after}\\times${n}=${after * n}$점이다.`,
      `한 사람의 점수만 고쳤으므로 그 사람의 점수는 $${Math.max(n * m, n * after)}-${Math.min(n * m, n * after)}=${Math.abs(delta)}$점 ${increase ? "커졌다" : "작아졌다"}. 즉, 잘못 적은 점수의 ${higher} 자리 숫자가 ${lower} 자리 숫자보다 컸다.`,
      `두 자리 숫자가 $1$만큼 차이 날 때 큰 숫자를 십의 자리에 놓으면 십의 자리 값은 $10$만큼 커지고 일의 자리 값은 $1$만큼 작아진다. 이때 두 수의 차는 $10-1=9$이다. 숫자의 차가 몇 배가 되면 두 수의 차도 그만큼 늘어난다.`,
      `따라서 두 숫자의 차는 $${Math.abs(delta)}\\div9=${digitGap}$이다. 두 숫자의 합에서 그 차를 빼면 작은 숫자 두 개를 더한 값이 남는다. 작은 숫자는 $(${sum}-${digitGap})\\div2=${small}$이고 큰 숫자는 $${small}+${digitGap}=${large}$이다.`,
      `잘못 적은 점수에서는 큰 숫자 $${large}$이 ${higher} 자리에 있어야 하므로 $${wrong}$점이다. 자리를 바꾸면 $${right}$점이다. 두 숫자와 큰 숫자를 놓을 자리까지 정해졌으므로 다른 답은 없다.`,
      `실제로 $${n * m}-${wrong}+${right}=${after * n}$이고 $${after * n}\\div${n}=${after}$이므로 고친 뒤의 평균과 일치한다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `두 평균에서 전체 합을 구하고, 한 점수만 $${Math.abs(delta)}$점 ${increase ? "커졌음" : "작아졌음"}을 설명한다.`,
        "두 평균 중 하나를 전체 합으로 바꾸었다.",
        "평균의 차에 사람 수를 곱하여 점수의 변화를 구한다.",
        "평균의 변화량이 바꾼 한 점수의 변화량과 같다고 본다.",
      ),
      mark(
        `두 숫자의 차가 $${digitGap}$임을 밝히고 합 $${sum}$과 점수 변화의 방향을 함께 써서 두 점수를 구한다.`,
        "두 숫자를 구했으나 어느 쪽이 처음 적은 수인지 설명하지 않았다.",
        "합이 맞는 두 자리 수를 빠짐없이 나열하고 뒤집은 수와의 차를 조사한다.",
        "자릿값 차이를 계산할 때 일의 자리에서 변하는 양을 빠뜨린다.",
      ),
    ],
  };
}
export const average = fifth({
  id: "reasoning-g5-reversed-score",
  section: "2-6-2 평균을 이용하여 문제해결하기",
  difficulty: "심화중",
  title: "평균의 변화로 잘못 적은 점수 복원하기",
  insight:
    "여럿의 평균 차를 한 점수의 변화로 되돌리고, 자리를 바꾼 두 수의 차와 각 자리 숫자의 합을 연결한다.",
  cases: data.map(make),
  solve(text, figure) {
    const [n, m, h, s] = read(
      text,
      /^\$(\d+)\$명의 수학 점수의 평균이 처음에는 \$(\d+)\$점이었다\. 한 사람의 점수에서 십의 자리 숫자와 일의 자리 숫자를 바꾸어 적은 것을 발견하고 그 점수만 바르게 고치니 평균이 \$(\d+)\$점이 되었다\. 잘못 적은 점수와 실제 점수는 모두 두 자리 자연수이며, 그 두 자리 숫자의 합은 \$(\d+)\$이다\.\n\n몇 점으로 잘못 적었고 실제로는 몇 점이었는지 구하고, 다른 답이 없는 까닭을 설명하세요\.$/,
      figure,
    ).map(Number);
    const options: string[] = [];
    for (let old = 11; old <= 99; old++) {
      const [a, b] = String(old).split("").map(Number);
      if (b === 0 || a + b !== s) continue;
      const actual = Number(String(old).split("").reverse().join(""));
      if ((m * n - old + actual) / n === h && m !== h)
        options.push(`$${old}$점에서 $${actual}$점으로 고친다.`);
    }
    if (options.length !== 1) throw Error("평균과 점수 재확인");
    return options[0];
  },
});
