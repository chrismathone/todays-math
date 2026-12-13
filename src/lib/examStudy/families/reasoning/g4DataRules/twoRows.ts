import type { ReasoningCase } from "../types";
import { check, family, mark, numbers, patterns, read, values } from "./common";

const sets = [
  [1, 6, [5, 8, 9, 10, 14, 15], "커진다", "커진다", "더 크게"],
  [8, 1, [3, 5, 9, 10, 11, 14], "커진다", "커진다", "더 작게"],
  [2, 7, [4, 6, 10, 12, 13, 17], "커진다", "커진다", "하나 차이"],
  [5, 18, [7, 9, 11, 14, 16, 17], "커진다", "작아진다", "더 크게"],
  [9, 18, [5, 10, 11, 13, 14, 16], "커진다", "작아진다", "더 작게"],
  [3, 16, [6, 8, 9, 12, 13, 14], "커진다", "작아진다", "하나 차이"],
  [12, 3, [4, 5, 7, 8, 10, 14], "작아진다", "커진다", "더 크게"],
  [12, 3, [5, 7, 8, 9, 10, 11], "작아진다", "커진다", "더 작게"],
  [16, 2, [5, 6, 8, 11, 12, 14], "작아진다", "커진다", "하나 차이"],
  [18, 8, [2, 4, 5, 6, 12, 15], "작아진다", "작아진다", "더 크게"],
  [9, 16, [5, 7, 8, 12, 13, 14], "작아진다", "작아진다", "더 작게"],
  [13, 18, [3, 7, 8, 10, 14, 16], "작아진다", "작아진다", "하나 차이"],
] as const;
const intro = "두 줄에 수를 세 개씩 놓는다. 각 줄의 첫 수는 이미 적혀 있다";
const instructions = "여섯 장 중에서 네 장을 골라 빈자리에 한 장씩 놓는다";
const repeat = "각 줄에서 이웃한 두 수의 차는 그 줄 어디에서나 같다";
const comparison = {
  "더 크게": "윗줄의 차가 아랫줄의 차보다 크다",
  "더 작게": "윗줄의 차가 아랫줄의 차보다 작다",
  "하나 차이": "두 줄에서 구한 차는 서로 $1$만큼 다르다",
};
const ask =
  "두 줄의 배열을 완성하는 방법을 모두 쓰고 빠짐없는 이유를 설명하시오";
const format = (top: number[], bottom: number[]) =>
  `윗줄 ${numbers(top)}, 아랫줄 ${numbers(bottom)}`;

function make([
  a,
  b,
  cards,
  upper,
  lower,
  rule,
]: (typeof sets)[number]): ReasoningCase {
  function row(name: string, start: number, direction: string) {
    const up = direction === "커진다";
    const bound = up ? Math.max(...cards) : Math.min(...cards);
    const span = Math.abs(start - bound),
      limit = Math.floor(span / 2);
    const possible = cards.filter((v) =>
      up ? v > start && v <= start + limit : v < start && v >= start - limit,
    );
    const tests = possible.map((middle) => {
      const diff = Math.abs(middle - start);
      const end = up ? middle + diff : middle - diff;
      const ok = cards.some((n) => n === end);
      return {
        diff,
        end,
        middle,
        ok,
        row: [start, middle, end],
        step: `가운데 수가 ${middle}이면 차는 $${Math.max(middle, start)}-${Math.min(middle, start)}=${diff}$이다. 끝에 놓을 수는 $${middle}${up ? "+" : "-"}${diff}=${end}$이다. 이 카드가 ${ok ? "있어 가능하다" : "없어 제외한다"}.`,
      };
    });
    const good = tests.filter((t) => t.ok);
    check(good.length >= 2);
    const steps = [
      `${name}은 ${start}에서 시작하여 ${direction}. 마지막 카드가 아무리 ${up ? "커도" : "작아도"} ${bound}이므로 처음과 끝의 차는 최대 $${Math.max(start, bound)}-${Math.min(start, bound)}=${span}$이다.`,
      `$${limit}\\times2=${limit * 2}$이고 $${limit + 1}\\times2=${(limit + 1) * 2}>${span}$이므로 ${name}에서 이웃한 수의 차는 커도 ${limit}이다. 따라서 가운데에 놓을 후보는 ${numbers(possible)}이다.`,
      ...tests.map((t) => t.step),
    ];
    return {
      good,
      steps,
      criterion: mark(
        `${name}의 가운데와 끝을 확인해 가능한 배열 ${good.map((t) => numbers(t.row)).join(" 또는 ")}을 빠짐없이 구했다.`,
        `${name}의 이웃한 수의 차가 커도 ${limit}임을 보였다.`,
        `${name}에서 ${start}과 끝 카드 사이에 똑같은 간격으로 들어갈 카드가 있는지 하나씩 확인했다.`,
        `${name}에서 ${start} 다음에 놓을 카드만 보고 같은 간격으로 한 번 더 갈 수 있는지 확인하지 않았다.`,
      ),
    };
  }
  const top = row("윗줄", a, upper),
    bottom = row("아랫줄", b, lower);
  const pairs = top.good.flatMap((t) =>
    bottom.good.map((l) => {
      const x = t.diff,
        y = l.diff;
      const matches =
        rule === "더 크게"
          ? x > y
          : rule === "더 작게"
            ? x < y
            : Math.abs(x - y) === 1;
      const common = [t.middle, t.end].find(
        (n) => n === l.middle || n === l.end,
      );
      const label = `윗줄의 차가 ${x}, 아랫줄의 차가 ${y}`;
      const why = !matches
        ? "두 줄의 차에 관한 조건에 맞지 않는다"
        : common
          ? `${common} 카드가 두 줄에 모두 필요해 불가능하다`
          : "두 줄의 차에 관한 조건이 맞고 쓰는 카드 네 장도 모두 다르다";
      return {
        matches,
        common,
        label,
        answer: format(t.row, l.row),
        step: `${label}이면 ${why}.`,
      };
    }),
  );
  const conflict = pairs.find((p) => p.matches && p.common);
  const mismatch = pairs.find((p) => !p.matches && !p.common);
  const kept = pairs.filter((p) => p.matches && !p.common);
  check(conflict && mismatch && kept.length === 2);
  const answer = kept.map((p) => p.answer).join(" 또는 ");
  return {
    parameters: { a, b, cards, upper, lower, rule },
    branch: rule,
    content: `${intro}. 윗줄은 $${a}$에서 시작해 오른쪽으로 ${upper}. 아랫줄은 $${b}$에서 시작해 오른쪽으로 ${lower}. 수 카드는 ${numbers(cards)} 한 장씩이다. ${instructions}. ${repeat}. ${comparison[rule]}. ${ask}.`,
    answer,
    steps: [
      "각 줄은 같은 방향으로 두 번 똑같이 변한다. 따라서 처음과 끝의 차는 이웃한 두 수의 차의 두 배이다.",
      ...top.steps,
      ...bottom.steps,
      `윗줄의 배열마다 아랫줄의 배열을 모두 짝지으면 $${top.good.length}\\times${bottom.good.length}=${pairs.length}$가지이다. 각 짝에서 두 차를 비교하고 같은 카드가 두 번 쓰이지 않는지 살핀다.`,
      ...pairs.map((p) => p.step),
      `따라서 가능한 배열은 ${answer}이다.`,
    ],
    methods: [
      top.criterion,
      bottom.criterion,
      mark(
        `두 줄을 짝지은 ${pairs.length}가지에서 ‘${comparison[rule]}’에 맞는 짝을 모두 골랐다.`,
        `${mismatch.label}인 경우가 조건에 맞지 않음을 보였다.`,
        `윗줄의 차 ${numbers(top.good.map((t) => t.diff))}에 대해 아랫줄에서 허용되는 차를 구하여 ${pairs.filter((p) => p.matches).length}가지 짝을 찾았다.`,
        `${mismatch.label}인 경우 두 줄의 차에 관한 조건을 무시했다.`,
      ),
      mark(
        `${conflict.common} 카드를 겹쳐 쓰는 경우를 제외하고 ${kept.length}가지 모두 네 장이 서로 다름을 확인했다.`,
        `${conflict.label}인 경우 ${conflict.common} 카드가 겹침을 찾았다.`,
        `윗줄에 쓴 두 카드를 먼저 치우고 ${numbers(cards)} 중 남은 네 장으로 만들 수 있는 아랫줄을 모두 찾았다.`,
        `${conflict.common} 카드를 두 번 쓸 수 있다고 보았다.`,
      ),
    ],
  };
}

export const twoRows = family({
  id: "reasoning-g4-rules-two-rows",
  section: patterns,
  difficulty: "심화상",
  title: "여섯 장의 카드로 완성하는 두 줄의 수 배열",
  insight:
    "각 줄에서 같은 변화가 끝까지 이어지는지 확인하고 두 규칙이 함께 맞아도 한 카드를 두 번 쓰게 되는 경우를 제외한다.",
  cases: sets.map(make),
  solve(content, figure) {
    const [, , [a, u], [b, l], [list], , , [test]] = read(
      content,
      figure,
      ...intro.split(". "),
      /윗줄은 \$([1-9]\d?)\$에서 시작해 오른쪽으로 (커진다|작아진다)/,
      /아랫줄은 \$([1-9]\d?)\$에서 시작해 오른쪽으로 (커진다|작아진다)/,
      /수 카드는 ((?:\$[1-9]\d?\$, ){5}\$[1-9]\d?\$) 한 장씩이다/,
      instructions,
      repeat,
      /(윗줄의 차가 아랫줄의 차보다 크다|윗줄의 차가 아랫줄의 차보다 작다|두 줄에서 구한 차는 서로 \$1\$만큼 다르다)/,
      ask,
    );
    const cards = values(list).sort((x, y) => x - y);
    check(new Set(cards).size === 6);
    const out: string[] = [];
    // Deal four different cards first, then check the two full rows.
    for (const x of cards)
      for (const y of cards)
        for (const z of cards)
          for (const w of cards) {
            if (new Set([x, y, z, w]).size !== 4) continue;
            if (y - x !== x - Number(a) || w - z !== z - Number(b)) continue;
            if (y > x !== (u === "커진다") || w > z !== (l === "커진다"))
              continue;
            const top = Math.abs(y - x),
              bottom = Math.abs(w - z);
            if (
              test === comparison["더 크게"]
                ? top > bottom
                : test === comparison["더 작게"]
                  ? top < bottom
                  : Math.abs(top - bottom) === 1
            )
              out.push(format([+a, x, y], [+b, z, w]));
          }
    check(out.length);
    return out.join(" 또는 ");
  },
});
