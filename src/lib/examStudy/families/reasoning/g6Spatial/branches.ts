import { printed } from "../g6Depth/print";
import { numbers, range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Bar = [total: number, post: number, limit: number];
const bars: Bar[] = [
  [8, 3, 4],
  [10, 4, 5],
  [10, 4, 7],
  [12, 5, 6],
  [14, 6, 8],
  [16, 7, 10],
  [10, 3, 4],
  [12, 4, 5],
  [14, 5, 6],
  [12, 4, 7],
  [16, 8, 8],
  [14, 5, 9],
];
function answerFor(count: number, pairs: number[][]) {
  return (
    `서로 다른 모양은 $${count}$가지이고 ` +
    (pairs.length
      ? `같은 모양이 되는 앞면과 뒷면의 번호는 ${pairs.map(([f, b]) => `$(${f}, ${b})$`).join(", ")}`
      : "같은 모양이 되는 두 선택은 없다")
  );
}
function branchCase([total, post, limit]: Bar): ReasoningCase {
  const length = total - 3,
    left = post - 1,
    right = length - post;
  const middle = left === right;
  const first = length - limit + 1;
  const pairs = middle
    ? range(first, limit).map((i) => [i, length + 1 - i])
    : [];
  const count = 2 * limit - pairs.length;
  const answer = answerFor(count, pairs);
  const work = middle
    ? [
        `두 수가 같으므로 위로 뻗은 부분을 세워 둔 채 그 부분을 중심으로 반 바퀴 돌리면 막대의 양 끝이 서로 바뀌면서도 두 덩어리가 포개진다. 이때 앞면은 뒷면으로, 뒷면은 앞면으로 간다.`,
        `왼쪽에서 센 번호는 돌리면 오른쪽에서 센 번호가 된다. 두 끝에서 같은 자리를 셀 때 그 자리를 두 번 세므로 번호의 합은 $${length}+1=${length + 1}$이다. 따라서 앞면과 짝이 되는 뒷면의 번호는 $${length + 1}$에서 앞면의 번호를 뺀 값이다.`,
        `뒷면도 $${limit}$번 이내여야 하므로 앞면은 $${length + 1}-${limit}=${first}$번부터 $${limit}$번까지이다. ${first > 1 ? `그보다 앞선 $${first - 1}$번도 짝이 $${length + 1}-${first - 1}=${limit + 1}$번이어서 범위 밖이고 더 앞선 번호의 짝은 그보다 더 뒤에 있다.` : "첫 번호부터 전부 짝이 있다."}`,
        `앞면 ${numbers(
          pairs.map(([f]) => f),
          "번",
        )}의 짝은 차례로 ${pairs.map(([f, b]) => `$${length + 1}-${f}=${b}$번`).join(", ")}이다. 가운데 $${post}$번도 앞면과 뒷면은 서로 다른 선택이므로 한 쌍이다.`,
        `각 쌍은 앞면 하나와 뒷면 하나로 이루어지고 반 바퀴를 더 돌리면 제자리로 돌아온다. 따라서 세 선택이 같은 모양인 경우는 없다. $${limit}-${first}+1=${limit - first}+1=${pairs.length}$쌍에서 하나씩 덜 세면 $${2 * limit}-${pairs.length}=${count}$가지이다.`,
      ]
    : [
        `두 수가 다르므로 왼쪽 끝을 오른쪽 끝에 맞추면 위로 뻗은 부분이 왼쪽에서 $${right}+1=${right + 1}$번째로 옮겨진다. 원래 $${post}$번째와 달라 두 덩어리가 포개지지 않는다.`,
        `특히 막대의 한 자리에 앞면으로 붙인 것과 뒷면으로 붙인 것을 맞추려면, 위로 뻗은 부분을 세워 둔 채 앞뒤를 바꾸어야 한다. 그러면 반드시 양 끝도 바뀌므로 이 두 모양도 다르다.`,
        `양 끝을 그대로 맞추는 경우에는 붙인 번호와 면이 모두 같아야 한다. 왼쪽 첫 자리부터 $${limit}$번째까지 각 자리에서 앞면과 뒷면 중 한 면을 골라 붙일 수 있으므로 $${2 * limit}$가지가 하나도 겹치지 않는다.`,
      ];
  return printed({
    parameters: { total, post, limit },
    branch: middle
      ? "양 끝을 바꾸면 앞뒤의 짝이 생김"
      : "양 끝을 바꾸면 기둥이 맞지 않음",
    content: `쌓기나무 $${total}$개 중 세 개를 남기고 나머지를 좌우로 한 줄로 붙여 막대를 만들었다. 막대의 왼쪽에서 $${post}$번째 쌓기나무 위에 두 개를 위로 곧게 이어 붙였다. 막대의 왼쪽 끝에서부터 $${limit}$개 중 하나를 골라 그 앞면이나 뒷면에 마지막 한 개를 붙인다. 맞닿는 면은 완전히 겹친다.\n\n통째로 돌려 꼭 포개지면 같은 모양이다. 서로 다른 모양은 몇 가지인지 구하고 이유를 설명하시오. 같은 모양이 되는 두 선택이 있으면 모두 짝지어 쓰시오.`,
    answer,
    steps: [
      `막대에는 $${total}-3=${length}$개가 있다. 위로 두 개, 앞이나 뒤로 한 개를 붙이면 $${length}+2+1=${length + 2}+1=${total}$개이다. 앞면과 뒷면에서 각각 $${limit}$곳을 고를 수 있어 돌리기 전의 선택은 $${limit}\\times2=${2 * limit}$가지이다.`,
      `위아래로 곧게 이은 것은 막대의 한 개까지 넣어 $1+2=3$개, 앞뒤로는 $1+1=2$개뿐이다. $${length}>3$이므로 가장 길게 곧은 줄은 원래 막대 하나뿐이다. 모양이 같으려면 먼저 이 줄끼리 맞아야 한다.`,
      `막대에서 두 개가 이어져 뻗은 곳도 하나뿐이므로 이 부분끼리 겹쳐야 한다. 막대의 왼쪽 끝끼리 맞추고 위로 뻗은 부분까지 맞추면 앞뒤가 정해진다. 이때는 같은 번호의 같은 면만 포개진다.`,
      `나머지 방법은 막대의 양 끝을 서로 바꾸어 맞추는 것이다. 두 개를 이어 붙인 자리의 왼쪽에는 $${post}-1=${left}$개, 오른쪽에는 $${length}-${post}=${right}$개가 있다.`,
      ...work,
      `막대와 위로 뻗은 부분을 맞추는 방법을 모두 따졌다. 따라서 ${answer}${middle ? "이다." : "."}`,
    ],
    methods: [
      {
        full: `막대의 길이가 쌓기나무 $${length}$개로 다른 방향의 세 개나 두 개보다 길어 이 줄과 두 개가 뻗은 자리가 각각 맞아야 함을 밝힌다.`,
        partial: `$${total}$개에서 따로 붙인 세 개를 빼서 막대의 길이를 구한다.`,
        alternative: `두 덩어리를 겹쳤다고 보고 $${length}$개가 곧게 놓인 자리를 따라간 뒤, 그 줄 밖에서 나란히 붙은 두 개를 찾아 위쪽까지 맞춘다.`,
        error: `위로 뻗은 쪽도 길이가 $${length}$개인 막대와 맞바꿀 수 있다고 한다.`,
      },
      {
        full: `$${post}$번째를 기준으로 양쪽의 수 $${left}$개와 $${right}$개를 비교해 막대의 양 끝을 바꾸어 맞추는 것이 ${middle ? "가능" : "불가능"}함을 설명한다.`,
        partial: `양 끝을 바꾸면 $${post}$번째가 $${right + 1}$번째로 간다는 것을 찾는다.`,
        alternative: `위로 두 개를 붙인 자리에서 막대 양 끝까지 한 칸씩 동시에 짚어 $${Math.min(left, right)}$칸 뒤 양 끝에 동시에 닿는지 확인한다.`,
        error: `막대를 따라 돌려 앞뒤만 바꿀 때 $${post}$번째에서 위로 뻗은 부분도 아래로 향하게 됨을 빠뜨린다.`,
      },
      {
        full: `왼쪽부터 $${limit}$곳의 두 면을 구분하고 겹치는 $${pairs.length}$쌍을 정확히 처리해 $${count}$가지를 구한다.`,
        partial: `같은 모양을 가리기 전 선택이 $${2 * limit}$가지임을 구한다.`,
        alternative: `앞면 $${limit}$가지를 먼저 두고 뒷면을 한 곳씩 돌려 맞춰 새 모양 $${limit - pairs.length}$가지만 더한다.`,
        error: middle
          ? `같은 모양 한 쌍에서 두 선택을 모두 빼서 $${2 * pairs.length}$개를 제외한다.`
          : `앞과 뒤를 무조건 같은 모양으로 보아 $${limit}$가지만 센다.`,
      },
    ],
  });
}

export const branches: ReasoningFamily = {
  id: "reasoning-g6-spatial-branches",
  grade: "초6",
  difficulty: "심화중",
  section: "2-3-6 여러 가지 모양 만들기",
  title: "막대에 마지막으로 붙이는 쌓기나무",
  insight:
    "붙인 개수로 유일하게 긴 줄을 찾아 맞추고 위로 뻗은 부분까지 겹칠 때 양 끝이 바뀔 수 있는지와 앞뒤가 함께 바뀌는지를 판단해야 한다.",
  cases: bars.map(branchCase),
  solve(content, figure) {
    const [total, post, k] = readPrompt(
      content,
      /^쌓기나무 \$([1-9]\d?)\$개 중 세 개를 남기고 나머지를 좌우로 한 줄로 붙여 막대를 만들었다\. 막대의 왼쪽에서 \$([1-9]\d?)\$번째 쌓기나무 위에 두 개를 위로 곧게 이어 붙였다\. 막대의 왼쪽 끝에서부터 \$([1-9]\d?)\$개 중 하나를 골라 그 앞면이나 뒷면에 마지막 한 개를 붙인다\. 맞닿는 면은 완전히 겹친다\.\n\n통째로 돌려 꼭 포개지면 같은 모양이다\. 서로 다른 모양은 몇 가지인지 구하고 이유를 설명하시오\. 같은 모양이 되는 두 선택이 있으면 모두 짝지어 쓰시오\.$/,
      figure,
    ).map(Number);
    const n = total - 3;
    if (n < 4 || post > n || k > n) throw Error("막대 밖에 붙일 수 없습니다.");
    // Read the four sides around every cross section. When looking along
    // the bar from the other end, both section order and winding reverse.
    const groups = new Map<string, number[]>();
    for (const side of [1, 3])
      for (let pos = 1; pos <= k; pos++) {
        const sections = range(1, n).map((j) => [
          j === post ? 2 : 0,
          side === 1 && j === pos ? 1 : 0,
          0,
          side === 3 && j === pos ? 1 : 0,
        ]);
        const readings: string[] = [];
        for (const reverse of [false, true])
          for (let start = 0; start < 4; start++) {
            const rows = reverse ? sections.slice().reverse() : sections;
            readings.push(
              rows
                .map((row) =>
                  range(0, 3)
                    .map((i) => row[(start + (reverse ? 4 - i : i)) % 4])
                    .join(""),
                )
                .join("."),
            );
          }
        const key = requireResults(readings).sort()[0];
        groups.set(key, [...(groups.get(key) ?? []), pos]);
      }
    const pairs = [...groups.values()]
      .filter((g) => g.length === 2)
      .sort(([a], [b]) => a - b);
    return answerFor(groups.size, pairs);
  },
};
