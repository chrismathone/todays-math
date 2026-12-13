import type { ReasoningCase } from "../types";
import { check, equals, family, mark, numbers, read, values } from "./common";

const puzzles = [
  [[6, 8, 12, 16, 17, 18, 20], "+", "x+a", 10, "+", 8],
  [[8, 9, 11, 12, 13, 17, 20], "+", "x+a", 3, "-", 31],
  [[3, 4, 9, 18, 19, 22, 23], "+", "a-x", 30, "+", 4],
  [[3, 6, 8, 10, 11, 13, 24], "+", "a-x", 29, "-", 34],
  [[2, 5, 11, 14, 17, 19, 20], "+", "x-a", 1, "+", 2],
  [[5, 6, 15, 16, 17, 23, 24], "+", "x-a", 3, "-", 26],
  [[2, 6, 10, 11, 16, 20, 21], "-", "x+a", 8, "+", 3],
  [[4, 5, 6, 8, 11, 17, 20], "-", "x+a", 4, "-", 32],
  [[2, 5, 6, 8, 11, 12, 16], "-", "a-x", 18, "+", 1],
  [[5, 8, 14, 16, 18, 21, 23], "-", "a-x", 30, "-", 32],
  [[3, 5, 8, 12, 14, 17, 20], "-", "x-a", 2, "+", 7],
  [[3, 4, 8, 15, 17, 18, 20], "-", "x-a", 2, "-", 21],
] as const;
const intro = "서로 다른 네 장을 골라 네 빈칸에 한 장씩 넣는다";
const add = "첫 식에서는 더 작은 수를 먼저 쓴다";
const subtract = "첫 식에서는 더 큰 수에서 더 작은 수를 뺀다";
const ask =
  "두 등호가 모두 성립하도록 완성한 식과 세 식의 같은 값을 모두 쓰고 빠짐없는 이유를 설명하시오";
const middle = (x: string | number, form: string, a: number) =>
  form === "x+a" ? `${x}+${a}` : form === "a-x" ? `${a}-${x}` : `${x}-${a}`;

function make([
  cards,
  op,
  form,
  a,
  last,
  b,
]: (typeof puzzles)[number]): ReasoningCase {
  const plus = op === "+";
  const mid = cards.map((x) =>
    form === "x+a" ? x + a : form === "a-x" ? a - x : x - a,
  );
  const end = cards.map((y) => (last === "+" ? b + y : b - y));
  const links = mid.flatMap((value, i) => {
    const j = end.indexOf(value);
    if (j === -1) return [];
    const x = cards[i],
      y = cards[j];
    check(x !== y);
    const candidates = cards.filter((s) =>
      plus ? s + s < value : s + value <= cards[6],
    );
    // For every possible smaller card there is just one partner. Keep
    // disallowed repeats in the explanation until the final card check.
    const pairs = candidates.flatMap((s) => {
      const t = plus ? value - s : s + value;
      if (!cards.some((v) => v === t)) return [];
      const expression = plus ? `${s}+${t}` : `${t}-${s}`;
      const conflict = [s, t].find((v) => v === x || v === y);
      return [
        {
          s,
          t,
          conflict,
          expression,
          answer: `$${expression}=${middle(x, form, a)}=${b}${last}${y}=${value}$`,
        },
      ];
    });
    const needed = candidates.map((s) => (plus ? value - s : s + value));
    const limit = plus
      ? `두 배가 ${value}보다 작은`
      : `${value}을 더해도 ${cards[6]}을 넘지 않는`;
    const trials = candidates.length
      ? `작은 카드의 후보는 ${limit} ${numbers(candidates)}이다. 짝이 될 큰 수는 ${needed.length > 1 ? "차례로 " : ""}${numbers(needed)}이다.`
      : plus
        ? `가장 작은 두 수로도 $${cards[0]}+${cards[1]}=${cards[0] + cards[1]}>${value}$이므로 불가능하다.`
        : `가장 큰 차도 $${cards[6]}-${cards[0]}=${cards[6] - cards[0]}<${value}$이므로 불가능하다.`;
    const absent = needed.filter((t) => !cards.some((v) => v === t));
    const unavailable =
      absent.length && pairs.length
        ? ` ${numbers(absent)} 카드가 필요한 짝은 만들 수 없다.`
        : "";
    const allowed = pairs.filter((p) => !p.conflict);
    const reason = pairs.length
      ? pairs
          .map((p) =>
            p.conflict
              ? `$${p.expression}=${value}$은 ${p.conflict} 카드를 다시 쓰므로 제외한다.`
              : `$${p.expression}=${value}$은 네 장이 모두 다르므로 가능하다.`,
          )
          .join(" ")
      : "두 장이 모두 있는 짝이 없다.";
    return [
      {
        x,
        y,
        value,
        pairs,
        allowed,
        steps: [
          `$${middle(x, form, a)}=${b}${last}${y}=${value}$이므로 첫 식의 값도 ${value}이어야 한다.`,
          trials + unavailable + (candidates.length ? ` ${reason}` : ""),
        ],
      },
    ];
  });
  const good = links.flatMap((l) => l.allowed);
  const reused = links.flatMap((l) => l.pairs).find((p) => p.conflict);
  const empty = links.find((l) => !l.pairs.length);
  check(reused && empty && good.length === 2);
  const answer = good.map((p) => p.answer).join(", ");
  const common = numbers(links.map((l) => l.value));
  const puzzle = `$\\square${op}\\triangle=${middle("\\bigcirc", form, a)}=${b}${last}\\diamond$`;
  return {
    parameters: { cards, op, form, a, last, b },
    branch:
      form === "x+a"
        ? "가운데 식의 합"
        : form === "a-x"
          ? "가운데 식에서 빼는 수"
          : "가운데 식에서 빼기 전의 수",
    content: `수 카드는 ${numbers(cards)} 한 장씩이다. ${intro}. 완성할 식은 ${puzzle}이다. ${plus ? add : subtract}. ${ask}.`,
    answer,
    steps: [
      "두 등호가 모두 맞으려면 세 식의 값이 한꺼번에 같아야 한다. 빈칸이 하나씩인 가운데 식과 마지막 식부터 비교한다.",
      `가운데 식에 작은 카드부터 넣으면 $${middle(cards[0], form, a)}=${mid[0]}$부터 차례로 ${numbers(mid)}이다.`,
      `마지막 식에 같은 순서로 넣으면 $${b}${last}${cards[0]}=${end[0]}$부터 차례로 ${numbers(end)}이다.`,
      `두 목록에 모두 나오는 수는 ${common}이다. 각 목록에 한 번씩만 나오므로 그 값을 만들 두 카드는 정해진다.`,
      plus
        ? "첫 식에서 작은 카드를 정하면 필요한 큰 수는 같은 값에서 작은 수를 뺀 수이다. 두 수가 다르므로 작은 수를 두 번 더한 값은 합보다 작아야 한다."
        : "첫 식의 두 수 중 작은 카드를 정하면 필요한 큰 수는 작은 수에 차를 더한 수이다. 카드 중 가장 큰 수를 넘을 수 없다.",
      ...links.flatMap((l) => l.steps),
      `가능한 값과 카드의 중복을 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가운데 식과 마지막 식에 일곱 장을 따로 넣어 각각 ${mid[0]}과 ${end[0]}로 시작하는 값의 목록을 구했다.`,
        `가운데 식에 일곱 장을 넣은 값 ${numbers(mid)}를 구했다.`,
        `카드마다 가운데 식의 값을 구하고 ${b}을 이용해 마지막 식에 필요한 수를 거꾸로 찾았다.`,
        `카드 ${cards[0]}을 가운데 식에 넣어 나온 결과를 마지막 빈칸에 그대로 썼다.`,
      ),
      mark(
        `같은 값 ${common}을 빠짐없이 찾고 그때의 동그라미와 마름모 카드를 연결했다.`,
        `${links[0].value}에서 동그라미 ${links[0].x}, 마름모 ${links[0].y}임을 보였다.`,
        `일곱 장에서 서로 다른 두 장을 골라 뒤의 두 식이 맞는 ${links.length}가지 순서를 골랐다.`,
        `뒤 두 식의 공통값 중 ${links[0].value}만 검사했다.`,
      ),
      mark(
        `각 공통값에 맞는 두 카드의 ${plus ? "합을" : "차를"} 빠짐없이 대조하고 ${empty.value}은 두 카드로 만들 수 없음을 보였다.`,
        `$${good[0].expression}$으로 첫 식에서 필요한 값을 만드는 한 가지 짝을 찾았다.`,
        `카드 두 장을 고르는 모든 방법을 작은 수별로 나열하고 ${plus ? "합이" : "차가"} ${common} 중 하나인 짝을 표시했다.`,
        `${empty.value}에서 앞의 두 카드를 고를 수 있는지 확인하지 않았다.`,
      ),
      mark(
        `${reused.conflict} 카드를 두 번 쓰는 경우를 포함해 겹치는 짝을 빼고, 남은 두 가지에서 세 값이 같음을 검산했다.`,
        `$${reused.expression}$을 쓰면 ${reused.conflict} 카드가 겹침을 확인했다.`,
        `뒤의 두 장을 먼저 빼 놓고 남은 ${cards.length - 2}장에서 첫 식의 두 장을 찾아 세 값이 모두 같음을 확인했다.`,
        `${reused.conflict}을 두 번 써도 두 등호만 맞으면 된다고 보았다.`,
      ),
    ],
  };
}

export const threeValues = family({
  id: "reasoning-g4-rules-three-values",
  section: equals,
  difficulty: "심화상",
  title: "네 장의 카드로 잇는 두 등호",
  insight:
    "뒤의 두 식에서 같은 값을 만드는 카드 짝을 모두 구하고, 그 값을 나머지 카드 두 장으로도 만들 수 있는지 확인해야 한다.",
  cases: puzzles.map(make),
  solve(content, figure) {
    const [[list], , [op, term, lastConstant, last], [order]] = read(
      content,
      figure,
      /수 카드는 ((?:\$[1-9]\d?\$, ){6}\$[1-9]\d?\$) 한 장씩이다/,
      intro,
      /완성할 식은 \$\\square([+-])\\triangle=(\\bigcirc[+-][1-9]\d?|[1-9]\d?-\\bigcirc)=([1-9]\d?)([+-])\\diamond\$이다/,
      /(첫 식에서는 더 작은 수를 먼저 쓴다|첫 식에서는 더 큰 수에서 더 작은 수를 뺀다)/,
      ask,
    );
    const cards = values(list).sort((a, b) => a - b);
    check(new Set(cards).size === 7 && order === (op === "+" ? add : subtract));
    const out: string[] = [];
    // Fill the four distinct slots directly and read both printed equalities.
    for (const x of cards) {
      const center = term.replace("\\bigcirc", String(x));
      const [m, n] = values(center);
      const target = center.includes("+") ? m + n : m - n;
      for (const p of cards)
        for (const q of cards) {
          if (p === x || q === x || (op === "+" ? p >= q : p <= q)) continue;
          const v = op === "+" ? p + q : p - q;
          if (v !== target) continue;
          for (const y of cards) {
            if (y === x || y === p || y === q) continue;
            if (v !== (last === "+" ? +lastConstant + y : +lastConstant - y))
              continue;
            out.push(
              `$${p}${op}${q}=${center}=${lastConstant}${last}${y}=${v}$`,
            );
          }
        }
    }
    check(out.length);
    return out.join(", ");
  },
});
