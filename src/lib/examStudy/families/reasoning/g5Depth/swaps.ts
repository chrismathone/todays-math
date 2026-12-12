import type { ReasoningCase } from "../types";
import { fifth, list, mark, read, requireList, range } from "./common";

const facts = [
  [2, 3, 38, 48, 5],
  [3, 2, 38, 63, 5],
  [2, 4, 42, 48, 3],
  [4, 2, 42, 51, 3],
  [2, 5, 38, 66, 7],
  [3, 4, 38, 66, 7],
  [4, 3, 38, 87, 14],
  [5, 2, 38, 87, 21],
  [2, 6, 38, 84, 22],
  [3, 5, 38, 78, 16],
  [5, 3, 38, 90, 4],
  [6, 2, 38, 90, 16],
];
function team(count: number, total: number, first: number) {
  const rest = total - first;
  const min = Math.floor(rest / (count - 1)),
    larger = rest % (count - 1);
  return [first, ...range(1, count - 1).map((i) => min + Number(i <= larger))];
}
function build([n, m, a, b, gap]: number[]): ReasoningCase {
  const before = n * a,
    other = m * b,
    total = before + other;
  const proof: string[] = [],
    valid: number[] = [];
  for (const reverse of [false, true]) {
    const highCount = reverse ? n : m,
      more = highCount * gap;
    const low = (total - more) / (n + m);
    const newA = low + Number(reverse) * gap,
      newB = low + Number(!reverse) * gap;
    const diff = newA * n - before;
    if (!Number.isInteger(low) || diff <= 0) throw Error("평균 역산 오류");
    proof.push(
      `바꾼 뒤 ${reverse ? "가" : "나"} 모둠의 평균이 더 크다고 하자. 그 모둠의 평균을 $${gap}$점 낮추면 두 평균이 같아진다. 평균은 합을 인원수로 나눈 값이므로 그 모둠의 합에서 $${highCount}$명에게 $${gap}$점씩 돌아갈 만큼 빼면 된다. 전체에서 $${highCount}\\times ${gap}=${more}$(점)을 빼면 남은 합은 $${total}-${more}=${total - more}$(점)이다.`,
      `두 평균이 같아진 상태에서 한 사람당 평균은 $${total - more}\\div ${n + m}=${low}$(점)이다. 뺀 점수를 되돌리면 가 모둠의 평균은 $${newA}$점, 나 모둠의 평균은 $${newB}$점이다. 가 모둠의 합은 $${n}\\times ${newA}=${n * newA}$(점)으로 $${n * newA}-${before}=${diff}$(점) 늘어나야 한다.`,
    );
    if (diff > 99) {
      proof.push(
        `서로 바꾼 두 사람의 점수 차는 아무리 커도 $100-1=99$(점)이다. $${diff}$점만큼 합을 늘릴 수 없으므로 이 경우는 불가능하다.`,
      );
      continue;
    }
    // Construct witnesses, not just necessary average constraints.
    const x = Math.max(1, other - 100 * (m - 1) - diff, before - 100 * (n - 1));
    const y = x + diff;
    const A = team(n, before, x),
      B = team(m, other, y);
    if ([...A, ...B].some((k) => k < 1 || k > 100))
      throw Error("불가능한 점수");
    valid.push(diff);
    proof.push(
      `실제로 처음 점수를 가 모둠은 ${list(A)}점, 나 모둠은 ${list(B)}점으로 정하면 합이 각각 $${before}$점과 $${other}$점이다. 첫 번째로 적은 $${x}$점과 $${y}$점을 바꾸면 합이 각각 $${before}+${diff}=${before + diff}$, $${other}-${diff}=${other - diff}$가 된다. $${before + diff}\\div ${n}=${newA}$, $${other - diff}\\div ${m}=${newB}$이므로 평균의 차도 $${gap}$점이다.`,
    );
  }
  const answer = valid.map((v) => `$${v}$점`).join(" 또는 ");
  return {
    parameters: { n, m, a, b, gap },
    branch: valid.length === 2 ? "can-pass" : "bound",
    content: `한 사람의 점수는 $1$점부터 $100$점까지의 자연수이고 여러 사람이 같은 점수를 받아도 된다. 가 모둠 $${n}$명의 평균은 $${a}$점이고 나 모둠 $${m}$명의 평균은 $${b}$점이다.\n\n두 모둠에서 한 명씩 골라 서로 모둠을 바꾸었더니 두 모둠의 평균 점수 차가 $${gap}$점이 되었다. 모둠을 바꾼 두 사람의 점수 차로 가능한 값을 모두 구하고 각 경우가 실제로 가능한지 보이시오.`,
    answer,
    steps: [
      `처음 두 모둠의 점수 합은 각각 $${n}\\times ${a}=${before}$, $${m}\\times ${b}=${other}$이다. 두 사람을 바꾸어도 전체 인원 $${n}+${m}=${n + m}$(명)과 전체 점수 $${before}+${other}=${total}$(점)은 변하지 않는다.`,
      `모둠을 바꿀 때 가 모둠에서는 한 사람의 점수를 빼고 다른 한 사람의 점수를 더한다. 따라서 가 모둠의 합이 늘거나 줄어든 만큼이 두 사람의 점수 차와 같다. 바꾼 뒤 어느 모둠의 평균이 더 큰지에 따라 나누어 살펴본다.`,
      ...proof,
      `바꾼 뒤의 평균은 서로 다르므로 한쪽이 더 큰 두 경우를 모두 확인하였다. 따라서 가능한 점수 차는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `전체 합 $${total}$점이 그대로이고 한 모둠의 합이 변한 만큼이 두 사람의 점수 차임을 설명한다.`,
        "두 모둠의 처음 합을 모두 구한다.",
        "각 모둠에 들어오고 나가는 두 점수를 표시하여 합이 한쪽에서 늘어난 만큼 다른 쪽에서 줄어듦을 보인다.",
        "인원수가 다른 두 모둠의 평균을 그대로 더해 전체 점수처럼 다룬다.",
      ),
      mark(
        `바꾼 뒤 평균이 더 높은 모둠을 바꾸어 가며 두 경우의 점수 차 후보를 모두 계산한다.`,
        "평균의 대소가 바뀌지 않는 경우만 계산한다.",
        "평균이 낮은 모둠의 각 점수에 같은 수를 더해 평균을 맞춘 뒤 계산한다.",
        "반드시 원래 평균이 높은 모둠의 평균이 더 높다고 가정한다.",
      ),
      mark(
        `허용된 범위의 점수로 ${answer}의 가능성을 실제로 확인하고 다른 경우의 가능 여부도 설명한다.`,
        "가능한 점수의 범위를 확인했으나 예를 구성하지 않는다.",
        "바꾸지 않는 학생들이 가져야 할 합을 계산하고 그 합을 가능한 점수로 나눈다.",
        "각 점수의 상한과 하한을 확인하지 않는다.",
      ),
    ],
  };
}
export const swapFamily = fifth({
  id: "reasoning-g5-switching-teams",
  section: "2-6-2 평균을 이용하여 문제해결하기",
  title: "인원이 다른 두 모둠에서 한 명씩 맞바꾸기",
  insight:
    "전체 합을 고정하고 평균의 대소를 두 방향으로 나누어 차이를 역산한 뒤 원래 점수가 가능한 학생 구성을 만들어야 한다.",
  cases: facts.map(build),
  solve(content, figure) {
    const [n, mA, m, mB, gap] = read(
      content,
      /^한 사람의 점수는 \$1\$점부터 \$100\$점까지의 자연수이고 여러 사람이 같은 점수를 받아도 된다\. 가 모둠 \$([2-9])\$명의 평균은 \$([1-9]\d?)\$점이고 나 모둠 \$([2-9])\$명의 평균은 \$([1-9]\d?)\$점이다\.\n\n두 모둠에서 한 명씩 골라 서로 모둠을 바꾸었더니 두 모둠의 평균 점수 차가 \$([1-9]\d?)\$점이 되었다\. 모둠을 바꾼 두 사람의 점수 차로 가능한 값을 모두 구하고 각 경우가 실제로 가능한지 보이시오\.$/,
      figure,
    ).map(Number);
    const hit = new Set<number>();
    for (let x = 1; x <= 100; x++)
      for (let y = 1; y <= 100; y++) {
        const a = n * mA - x,
          b = m * mB - y;
        if (a < n - 1 || a > 100 * (n - 1) || b < m - 1 || b > 100 * (m - 1))
          continue;
        if (Math.abs((a + y) * m - (b + x) * n) === gap * n * m)
          hit.add(Math.abs(x - y));
      }
    return requireList([...hit])
      .sort((a, b) => a - b)
      .map((x) => `$${x}$점`)
      .join(" 또는 ");
  },
});
