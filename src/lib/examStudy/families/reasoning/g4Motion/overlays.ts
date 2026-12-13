import { check, mark, read } from "../g4Medium/common";
import { only } from "../g4Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

// Two observations share a single plate. The four lengths on the sides
// of that plate are distinct even up to swapping or reversing both lists.
const rounds = [
  ["나다", "마가나라"],
  ["다마나", "마가라"],
  ["라가다", "나가마"],
  ["다라가나바", "나마"],
  ["라마가나", "바라다"],
  ["라다마나바", "마가"],
  ["마다가", "나마라바"],
  ["라바가마", "다가나"],
  ["나가", "다사바마나라"],
  ["사나마", "나바라가다"],
  ["바가", "다마라바사나"],
  ["가마라다", "마바사나"],
] as const;
const line = (s: string) => [...s].join("·");
const list = (orders: string[]) => orders.map(line).join(", ");

function side(a: string, b: string, label: string) {
  const [fixed, loose] = a.length >= b.length ? [a, b] : [b, a];
  if (!loose)
    return {
      orders: [fixed],
      reason: `${label}에 올 판은 ${line(fixed)}뿐이므로 순서가 정해져 있다.`,
    };
  check(loose.length === 1);
  const orders = Array.from(
    { length: fixed.length + 1 },
    (_, i) => fixed.slice(0, i) + loose + fixed.slice(i),
  );
  const where =
    fixed.length === 1 ? "앞이나 뒤" : "맨 앞, 이웃한 두 판 사이 또는 맨 뒤";
  return {
    orders,
    reason: `${label}에서는 ${line(fixed)}의 ${where}에 ${loose}를 넣을 수 있다. 들어갈 자리는 $${fixed.length}+1=${orders.length}$곳이므로 가능한 순서는 ${list(orders)}이다.`,
  };
}

function make([near, far]: (typeof rounds)[number]): ReasoningCase {
  const second = [...far].reverse().join("");
  const shared = only([...near].filter((v) => far.includes(v)));
  const [a, b] = near.split(shared),
    [c, d] = second.split(shared);
  const small = side(a, c, `${shared} 앞`),
    large = side(b, d, `${shared} 뒤`);
  const orders = small.orders
    .flatMap((x) => large.orders.map((y) => x + shared + y))
    .sort();
  const answer = list(orders);
  const first = orders[0];
  return {
    parameters: { near, far },
    branch:
      small.orders.length === 1
        ? "큰 쪽에 끼우기"
        : large.orders.length === 1
          ? "작은 쪽에 끼우기"
          : "양쪽을 따로 정하기",
    content: `투명판마다 크기가 서로 다른 각을 하나씩 그렸다. 판을 두 번에 걸쳐 포갰다. 매번 꼭짓점과 한 변을 맞추고 각이 같은 쪽으로 벌어지게 했다. 다른 변의 순서는 첫 번째에는 맞춘 변에 가까운 쪽부터 ${line(near)}, 두 번째에는 먼 쪽부터 ${line(far)}였다.\n\n두 기록에 나온 판을 모두 모아 각이 작은 것부터 나열한 순서를 빠짐없이 쓰고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `꼭짓점과 한 변이 겹치면 다른 변이 맞춘 변에서 더 많이 벌어진 쪽의 각이 더 크다. 따라서 첫 번째 기록은 작은 각부터 읽은 ${line(near)} 순서이다.`,
      `두 번째에는 많이 벌어진 쪽부터 읽었다. ${line(far)}를 거꾸로 읽어야 작은 각부터 ${line(second)} 순서가 된다.`,
      `두 기록에 모두 있는 판은 ${shared}이다. 작은 각부터 놓으면 ${shared} 앞에는 ${line(a + c)}가, 뒤에는 ${line(b + d)}가 놓인다.`,
      small.reason,
      large.reason,
      `앞쪽을 어떻게 놓아도 뒤쪽의 순서에는 영향을 주지 않는다. 따라서 두 쪽의 순서를 하나씩 짝지어 가운데 ${shared}를 넣으면 $${small.orders.length}\\times${large.orders.length}=${orders.length}$가지이다.`,
      `예를 들어 ${line(first)}에서 첫 번째로 포갠 판들만 골라 읽으면 ${line(near)}이고, 두 번째로 포갠 판들만 뒤에서 읽으면 ${line(far)}이다. 나머지 순서도 각 기록 안의 앞뒤를 그대로 지킨다. 같은 변에서부터 그 순서대로 각을 조금씩 더 벌려 그리면 모두 만들 수 있다.`,
      `따라서 가능한 순서는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 번째 순서를 ${line(second)}로 뒤집은 이유를 다른 변의 벌어짐으로 설명하고 ${shared}보다 작은 각과 큰 각을 구별했다.`,
        `두 번째 기록을 작은 각부터 ${line(second)}로 바꾸었다.`,
        `큰 각부터 ${line([...near].reverse().join(""))}와 ${line(far)}를 비교해 ${shared}의 양쪽에 올 판을 정했다.`,
        `먼 쪽부터 읽은 ${line(far)}를 작은 각부터의 순서로 보았다.`,
      ),
      mark(
        `${shared} 앞의 ${small.orders.length}가지와 뒤의 ${large.orders.length}가지를 모두 짝지어 ${orders.length}가지가 되는 이유를 밝혔다.`,
        `${line(first)}가 두 기록에 맞음을 확인했으나 다른 순서를 모두 찾지 못했다.`,
        `${line(near)} 순서의 판들 사이와 양 끝에 나머지 판들을 하나씩 넣고, 뒤에서 읽은 순서가 ${line(far)}와 맞는 경우만 남겼다.`,
        `한 기록에 함께 나오지 않은 판의 앞뒤도 정해졌다고 보아 ${line(orders.at(-1)!)}를 빠뜨렸다.`,
      ),
    ],
  };
}

export const overlays: ReasoningFamily = {
  id: "reasoning-g4-motion-overlays",
  grade: "초4",
  section: "1-2-1 각의 크기 비교하기",
  difficulty: "심화중",
  title: "투명판에 그린 각",
  insight:
    "포갠 각을 읽는 방향을 통일하고, 한꺼번에 포갠 적이 없는 두 판도 앞뒤가 정해질 때와 순서를 바꿀 수 있을 때를 구별한다.",
  cases: rounds.map(make),
  solve(content, figure) {
    const [first, second] = read(
      content,
      /^투명판마다 크기가 서로 다른 각을 하나씩 그렸다\. 판을 두 번에 걸쳐 포갰다\. 매번 꼭짓점과 한 변을 맞추고 각이 같은 쪽으로 벌어지게 했다\. 다른 변의 순서는 첫 번째에는 맞춘 변에 가까운 쪽부터 ([가나다라마바사](?:·[가나다라마바사]){1,5}), 두 번째에는 먼 쪽부터 ([가나다라마바사](?:·[가나다라마바사]){1,5})였다\.\n\n두 기록에 나온 판을 모두 모아 각이 작은 것부터 나열한 순서를 빠짐없이 쓰고, 그 이유를 설명하시오\.$/,
      figure,
    );
    const a = first.split("·"),
      b = second.split("·");
    const names = new Set([...a, ...b]);
    check(
      names.size === a.length + b.length - 1 &&
        a.filter((v) => b.includes(v)).length === 1,
    );
    // Try the least remaining plate; respect both readings in their printed directions.
    const fits: string[] = [];
    function extend(row: string) {
      if (row.length === names.size) fits.push(row);
      for (const v of names) {
        if (row.includes(v)) continue;
        if (
          a.includes(v) &&
          a.slice(0, a.indexOf(v)).some((x) => !row.includes(x))
        )
          continue;
        if (
          b.includes(v) &&
          b.slice(b.indexOf(v) + 1).some((x) => !row.includes(x))
        )
          continue;
        extend(row + v);
      }
    }
    extend("");
    check(fits.length > 0);
    return list(fits.sort());
  },
};
