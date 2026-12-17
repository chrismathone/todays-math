import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { special } from "../m2Reach/common";

const pair = (u: number, v: number) => `$(${u},${v})$`;
const result = (h: number, pairs: string[]) =>
  `가장 작은 $h$는 $${h}$이고, 이때 가능한 순서쌍은 ${pairs.join(", ")}이다.`;

function make(a: number, b: number, c: number, s: number, gap: number) {
  const d = s * c + gap;
  const h = Math.ceil(gap / (s + 1));
  const low = Math.ceil((gap - h) / s);
  const candidates = range(low, h);
  const pairs = candidates.map((u) => pair(u, s * u - gap));
  const answer = result(h, pairs);
  return {
    parameters: { a, b, c, s, d },
    branch:
      pairs.length === 1 ? "최소 한도에서 한 쌍" : "최소 한도에서 여러 쌍",
    content: `연립방정식 $${a}x+${b}y=${c}$, $${s * a}x+${s * b}y=${d}$의 첫째 식과 둘째 식의 우변에 각각 정수 $u,v$를 더한다. $h$는 음이 아닌 정수이고 $u,v$의 절댓값은 각각 $h$ 이하이다. 바꾼 연립방정식의 실수 해가 무수히 많아지는 가장 작은 $h$를 구하고, 그때 가능한 순서쌍 $(u,v)$를 모두 구하시오.`,
    ...response(
      answer,
      "우변을 바꾸어도 두 식의 좌변 사이의 배율은 그대로이다.",
      mark(
        `둘째 식의 좌변은 첫째 식의 좌변을 $${s}$배 한 것이다. 바꾼 두 식이 같은 조건을 나타내려면 $${s}(${c}+u)=${d}+v$이어야 하므로 $${s}u-v=${gap}$이다. 이 관계가 성립하면 첫째 식을 만족하는 모든 실수 순서쌍이 둘째 식도 만족한다. 관계가 성립하지 않으면 두 식을 소거했을 때 좌변만 영이 되어 해가 없다.`,
        "둘째 식의 좌변이 첫째 식의 좌변의 몇 배인지 확인했다.",
        "바꾼 둘째 식에서 바꾼 첫째 식의 배수를 빼고 우변도 영이어야 한다고 설명해도 된다.",
        "두 우변의 값이 서로 같아야 한다고 보았다.",
      ),
      mark(
        `$u\\le h$이고 $-v\\le h$이므로 $${s}u-v\\le ${s + 1}h$이다. $h$가 $${h - 1}$ 이하이면 $${s + 1}h\\le ${(s + 1) * (h - 1)}$이어서 $${gap}$에 이를 수 없다. 따라서 $h$는 적어도 $${h}$이다.`,
        "주어진 한도에서 $u$의 항과 $-v$의 최대를 각각 구했다.",
        "주어진 한도에서 두 항이 가장 커지는 때는 $u=h$, $v=-h$일 때임을 설명해도 된다.",
        "한쪽 우변만 바꿀 수 있다고 보고 필요한 한도를 정했다.",
      ),
      mark(
        `$h=${h}$일 때 $v=${s}u-${gap}$가 $-${h}$ 이상이려면 $${s}u\\ge ${gap - h}$이므로 정수 $u$는 $${low}$ 이상이다. $u\\le ${h}$인 후보를 이 식에 대입해 $v$를 구하면 ${pairs.join(", ")}이다. 각 순서쌍의 두 정수는 모두 절댓값이 $${h}$ 이하이고 $${s}u-v=${gap}$을 만족한다. ${answer}`,
        "최소 한도 후보에서 두 우변이 비례하는 순서쌍을 적어도 하나 찾았다.",
        "정수 $u$를 $-h$부터 $h$까지 대입하여 $v$도 한도 안에 들어오는 경우를 모두 찾아도 된다.",
        "구한 $u$만 한도에 맞는지 확인하고 $v$의 조건은 빠뜨렸다.",
      ),
      `가능한 순서쌍이 있으므로 한도 $${h}$는 실제로 적용할 수 있다.`,
    ),
  };
}

export const boundedCorrections = written({
  id: "reasoning-m2-lower-special-bounded-corrections",
  grade: "중2",
  section: special,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 우변을 고칠 때 필요한 최소 한도",
  insight:
    "두 식의 배율을 반영해 두 보정량 사이의 관계를 얻는다. 각각의 보정량에 같은 한도를 적용해 최솟값을 가리고, 한도 안의 모든 정수 쌍을 확인한다.",
  prerequisites: ["m2-03-02-c3", "m2-02-01-c8", "m2-02-01-c10"],
  cases: [
    make(2, 3, 8, 2, 6),
    make(3, 2, 9, 2, 7),
    make(2, 5, 11, 2, 8),
    make(4, 3, 9, 2, 10),
    make(3, 5, 7, 3, 8),
    make(2, 7, 13, 2, 13),
    make(4, 5, 9, 3, 14),
    make(5, 2, 12, 3, 13),
  ],
  inspect(content) {
    const [a, b, c, A, B, d] = read(
      content,
      /^연립방정식 \$(\d+)x\+(\d+)y=(\d+)\$, \$(\d+)x\+(\d+)y=(\d+)\$의 첫째 식과 둘째 식의 우변에 각각 정수 \$u,v\$를 더한다\. \$h\$는 음이 아닌 정수이고 \$u,v\$의 절댓값은 각각 \$h\$ 이하이다\. 바꾼 연립방정식의 실수 해가 무수히 많아지는 가장 작은 \$h\$를 구하고, 그때 가능한 순서쌍 \$\(u,v\)\$를 모두 구하시오\.$/,
    ).map(Number);
    const s = A / a;
    const gap = d - s * c;
    requireCondition(
      [a, b, c, A, B, d].every((v) => v > 0 && v < 120) &&
        Number.isInteger(s) &&
        s > 1 &&
        B === s * b &&
        gap > 0,
    );
    for (const h of range(0, gap)) {
      const integers = range(-h, h);
      const pairs = integers.flatMap((u) =>
        integers
          .filter((v) => (c + u) * B === (d + v) * b)
          .map((v) => pair(u, v)),
      );
      if (pairs.length)
        return proof(
          result(h, pairs),
          [`$${s}(${c}+u)=${d}+v$`, `$${s}u-v=${gap}$`],
          [`$${s}u-v\\le ${s + 1}h$`, `$${s + 1}h\\le ${(s + 1) * (h - 1)}$`],
          [`$h=${h}$`, ...pairs],
        );
    }
    throw Error("한도 안에 우변을 맞출 수 없습니다.");
  },
});
