import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, response } from "../../lessons/shared";

const choose = (n: number, r: number): number =>
  r === 0 ? 1 : (choose(n - 1, r - 1) * n) / r;
const C = (n: number, r: number) => `{}_{${n}}\\mathrm{C}_{${r}}`;

/** 남학생을 자리 수에 맞추어 차례로 뽑는 식과 값 */
function draw(seats: readonly number[]) {
  let rest = seats.reduce((a, b) => a + b, 0);
  const parts: string[] = [];
  const values: number[] = [];
  for (const s of seats) {
    if (!s) continue;
    parts.push(C(rest, s));
    values.push(choose(rest, s));
    rest -= s;
  }
  return {
    text: `${parts.join("\\times ")}=${values.join("\\times ")}`,
    value: values.reduce((a, b) => a * b, 1),
  };
}

function make(sizes: readonly [number, number, number]) {
  const seats = sizes.map((s) => s - 1);
  const boys = seats.reduce((a, b) => a + b, 0);
  const kinds = new Set(sizes).size;
  const anchors = kinds === 3 ? 6 : kinds === 2 ? 3 : 1;
  const all = draw(seats);
  const total = anchors * all.value;
  const together = seats.flatMap((s, i) => {
    if (s < 2) return [];
    const rest = seats.map((t, j) => (i === j ? t - 2 : t));
    return [{ size: sizes[i], ...draw(rest) }];
  });
  const sum = together.reduce((a, b) => a + b.value, 0);
  const excluded = anchors * sum;
  const answer = `$${total - excluded}$`;
  const anchorReason =
    kinds === 3
      ? "세 여학생에게 서로 다른 인원을 정하는 방법은 $3\\times 2\\times 1=6$가지이다"
      : kinds === 2
        ? "인원이 하나만 다른 조에 들어갈 여학생을 정하는 방법은 $3$가지이다"
        : "세 조의 인원이 모두 같으므로 여학생에게 인원을 정하는 방법은 $1$가지이다";
  // 인원이 같은 조가 둘 이상이어도 여학생이 다르므로 따로 센다.
  const lines = [...new Set(together.map((t) => t.size))].map((size) => {
    const same = together.filter((t) => t.size === size);
    const { text, value } = same[0];
    const where =
      same.length > 1
        ? `인원이 $${size}$명인 조는 $${same.length}$개이고, 그 가운데 한 조에 함께 있으면 나머지 남학생을 나누는 방법은 각각`
        : `인원이 $${size}$명인 조에 함께 있으면 나머지 남학생을 나누는 방법은`;
    return `${where} $${text}${text.endsWith(`=${value}`) ? "" : `=${value}`}$가지이다.`;
  });
  return {
    parameters: { boys, sizes: [...sizes] },
    branch:
      kinds === 3
        ? "인원이 모두 다름"
        : kinds === 2
          ? "두 조의 인원이 같음"
          : "세 조의 인원이 같음",
    content: `서로 다른 남학생 $${boys}$명과 서로 다른 여학생 $3$명을 인원이 각각 $${sizes[0]}$명, $${sizes[1]}$명, $${sizes[2]}$명인 세 조로 나누려고 한다. 조에는 이름이 없고 모든 조에 여학생이 적어도 한 명 있다. 남학생 민수와 준호가 서로 다른 조에 있도록 나누는 경우의 수를 구하고, 인원이 같은 조가 있을 때 더 나누어야 하는지 설명하시오.`,
    ...response(
      answer,
      mark(
        `여학생이 $3$명이고 세 조에 적어도 한 명씩 있으므로 각 조의 여학생은 정확히 한 명이다. 여학생은 서로 다르므로 조의 이름이 없어도 세 조는 함께 있는 여학생으로 구별된다. 따라서 인원이 같은 조가 있어도 그 수의 계승으로 더 나누지 않는다.`,
        `각 조에 여학생이 정확히 한 명씩 있음을 밝혔다.`,
        `조에 번호를 붙여 센 뒤 여학생까지 함께 바뀐 배치를 묶어 중복을 없애도 된다.`,
        `여학생을 배치한 뒤에도 인원이 같은 조를 구별하지 못한다고 하였다.`,
      ),
      mark(
        `${anchorReason}. 각 조에 더 들어갈 남학생은 $${seats.join("$명, $")}$명이므로 남학생을 나누는 방법은 $${all.text}=${all.value}$가지이다. 곱의 법칙에 의해 전체는 $${anchors}\\times ${all.value}=${total}$가지이다.`,
        `조의 인원에서 여학생 한 명을 뺀 자리에 남학생을 조합으로 배정하였다.`,
        `남학생을 한 줄로 세운 뒤 같은 조 안의 순서를 나누어 구해도 된다.`,
        `여학생의 자리를 빼지 않고 조의 인원만큼 남학생을 뽑았다.`,
      ),
      mark(
        `민수와 준호가 같은 조에 있는 경우를 조의 인원에 따라 센다. ${lines.join(" ")} ${together.length > 1 ? "서로 다른 조에 함께 있는 경우는 동시에 일어나지 않으므로 합의 법칙과 곱의 법칙에 의해" : "여학생을 정하는 방법까지 곱하면"} $${anchors}\\times ${together.length > 1 ? `(${together.map((t) => t.value).join("+")})` : sum}=${excluded}$가지이다.`,
        `두 학생이 함께 있을 수 있는 조를 정하고 한 경우의 수를 바르게 구하였다.`,
        `처음부터 민수가 있는 조를 정하고 준호가 다른 두 조에 들어가는 경우를 더해도 된다.`,
        `두 학생이 함께 들어갈 자리가 없는 조까지 세거나 한 조만 세었다.`,
      ),
      mark(
        `전체에서 두 학생이 같은 조에 있는 경우를 빼면 $${total}-${excluded}=${total - excluded}$이다.`,
        `전체에서 같은 조에 있는 경우를 빼야 함을 밝혔다.`,
        `두 학생이 서로 다른 조에 있는 경우를 직접 더하여 확인해도 된다.`,
        `두 학생이 같은 조에 있는 경우의 수를 답으로 썼다.`,
      ),
      `따라서 조건에 맞게 나누는 경우의 수는 ${answer}이다.`,
    ),
  };
}

export const anchoredGroups = written({
  id: "reasoning-h1-counting-anchored-groups",
  grade: "공통수학1",
  section: "조 나누기",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["h1-03-01-c1", "h1-03-01-c2", "h1-03-03-c1"],
  title: "구성원으로 구별되는 조와 함께 있지 않는 두 사람",
  insight:
    "조에 이름이 없다는 말만 보고 나누지 않고, 조건 때문에 조가 구별되는지 먼저 판단해야 한다. 이어서 두 사람이 함께 있을 수 있는 조를 빠짐없이 나누어 빼야 한다.",
  cases: (
    [
      [2, 2, 3],
      [2, 3, 4],
      [3, 3, 3],
      [2, 3, 3],
      [2, 3, 5],
      [2, 2, 4],
      [3, 4, 5],
      [3, 3, 4],
    ] as const
  ).map((sizes) => make(sizes)),
  inspect(content) {
    const [boys, ...sizes] = read(
      content,
      /^서로 다른 남학생 \$(\d+)\$명과 서로 다른 여학생 \$3\$명을 인원이 각각 \$(\d)\$명, \$(\d)\$명, \$(\d)\$명인 세 조로 나누려고 한다\. 조에는 이름이 없고 모든 조에 여학생이 적어도 한 명 있다\. 남학생 민수와 준호가 서로 다른 조에 있도록 나누는 경우의 수를 구하고, 인원이 같은 조가 있을 때 더 나누어야 하는지 설명하시오\.$/,
    ).map(Number);
    const people = boys + 3;
    requireCondition(
      boys >= 2 && people <= 12 && sizes[0] + sizes[1] + sizes[2] === people,
    );
    const wanted = [...sizes].sort((a, b) => a - b).join();
    // 이름 없는 조로 나누는 방법을 하나씩 만든다. 0·1번이 민수와 준호이고
    // 마지막 세 사람이 여학생이다. 새 조는 앞 조가 모두 쓰인 다음에만 연다.
    let total = 0;
    let together = 0;
    const cell: number[] = [];
    const size = [0, 0, 0];
    const most = Math.max(...sizes);
    const place = (i: number, open: number) => {
      if (i === people) {
        if (open !== 3 || [...size].sort((a, b) => a - b).join() !== wanted)
          return;
        if (new Set(cell.slice(boys)).size !== 3) return;
        total++;
        if (cell[0] === cell[1]) together++;
        return;
      }
      for (let g = 0; g < Math.min(3, open + 1); g++) {
        if (size[g] === most) continue;
        size[g]++;
        cell[i] = g;
        place(i + 1, Math.max(open, g + 1));
        size[g]--;
      }
      cell.length = i;
    };
    place(0, 0);
    const answer = `$${total - together}$`;
    return proof(
      answer,
      "정확히 한 명",
      `=${total}$가지`,
      `=${together}$가지`,
      `$${total}-${together}=${total - together}$`,
    );
  },
});
