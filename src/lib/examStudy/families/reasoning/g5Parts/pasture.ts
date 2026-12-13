import { simplify } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import {
  fifth,
  mark,
  pairs,
  range,
  read,
  requireList,
} from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { expand, reduce } from "./common";

type Flock = [total: number, black: number, left: number, came: number];
const observations: Flock[] = [
  [9, 3, 7, 13],
  [12, 9, 10, 18],
  [15, 6, 12, 22],
  [18, 10, 14, 23],
  [21, 12, 17, 31],
  [24, 9, 21, 37],
  [15, 5, 8, 2],
  [21, 12, 16, 2],
  [25, 15, 13, 3],
  [27, 12, 20, 2],
  [28, 8, 17, 3],
  [35, 21, 19, 4],
];

function make([total, black, left, came]: Flock): ReasoningCase {
  const white = total - black;
  const stay = total - left;
  const now = stay + came;
  const [n, d] = simplify(black, total);
  const endBlack = (now / d) * n;
  const endWhite = now - endBlack;
  // Each small group can consist entirely of either colour, including at the endpoints.
  const byStay = stay < came;
  const limit = Math.min(stay, came);
  if (
    !Number.isInteger(endBlack) ||
    limit >= Math.min(black, white, endBlack, endWhite)
  )
    throw Error("한 무리의 두 끝을 모두 만들 수 있어야 합니다.");
  const rows = range(0, limit).map((i) => {
    const keptBlack = byStay ? stay - i : endBlack - i;
    const keptWhite = stay - keptBlack;
    const outBlack = black - keptBlack;
    const inWhite = endWhite - keptWhite;
    const intro = byStay
      ? `남은 흰 양이 $${i}$마리이면 남은 검은 양은 $${stay}-${i}=${keptBlack}$마리이다.`
      : `새로 온 검은 양이 $${i}$마리이면 처음부터 남은 검은 양은 $${endBlack}-${i}=${keptBlack}$마리이다.`;
    const tail = byStay
      ? `$${endWhite}-${i}=${inWhite}$`
      : `$${came}-${i}=${inWhite}$`;
    return {
      pair: [outBlack, inWhite],
      line: `${intro} 떠난 검은 양은 $${black}-${keptBlack}=${outBlack}$마리, 새로 온 흰 양은 ${tail}마리이다.`,
    };
  });
  const answer = pairs(rows.map((r) => r.pair));
  const [out, incoming] = rows[1].pair;
  const sample = black - out;
  return {
    parameters: { total, black, left, came },
    branch: byStay ? "resident-colours" : "arrival-colours",
    content: `목장에 검은 양과 흰 양이 모두 $${total}$마리 있었고 그중 검은 양은 $${black}$마리였다. $${left}$마리가 다른 목장으로 옮겨 가고 $${came}$마리가 새로 왔다. 여전히 두 색의 양만 있고, 전체 중 검은 양이 차지하는 부분을 분수로 나타내면 처음과 크기가 같다.\n\n(떠난 검은 양의 수, 새로 온 흰 양의 수)의 짝을 빠짐없이 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `검은 양이 차지하는 부분을 나타낼 때 분모는 그때의 전체 마릿수이다. 처음 흰 양은 $${total}-${black}=${white}$마리이고, 떠난 뒤 남은 양은 $${total}-${left}=${stay}$마리, 마지막에는 모두 $${stay}+${came}=${now}$마리이다.`,
      `처음 분수의 분모와 분자를 같은 수로 나누면 $${reduce(black, total)}$이다. $${d}\\times${now / d}=${now}$이므로 분모와 분자에 같은 수를 곱하면 $${expand([n, d], now)}$이다.`,
      `분모가 같을 때 크기가 같으려면 분자도 같아야 한다. 마지막 검은 양은 꼭 $${endBlack}$마리이고 흰 양은 $${now}-${endBlack}=${endWhite}$마리이다.`,
      byStay
        ? `남은 양은 처음에도 마지막에도 있었다. 두 무리에 모두 검은 양과 흰 양이 각각 $${stay}$마리보다 많으므로 남은 흰 양은 $0$마리부터 $${stay}$마리까지 어느 수라도 된다. 남은 양의 수를 색깔별로 빼면 처음 무리에서는 떠난 수가, 마지막 무리에서는 새로 온 수가 나온다.`
        : `새로 온 검은 양은 $0$마리부터 $${came}$마리까지이다. 마지막에는 두 색의 양이 각각 $${came}$마리보다 많으므로 어느 쪽에서든 새로 온 만큼 뺄 수 있다. 빼고 남은 수는 색깔마다 처음보다 적으므로 그만큼 남기고 나머지가 떠나는 것이 가능하다.`,
      ...rows.map((r) => r.line),
      `예를 들어 $(${out}, ${incoming})$이면 검은 양은 $${black}-${out}=${sample}$마리가 남고 $${came}-${incoming}=${came - incoming}$마리가 새로 와서 $${sample}+${came - incoming}=${endBlack}$마리가 된다. 따라서 마지막 분수는 $${fraction(endBlack, now)}$로 처음과 크기가 같다.`,
      `${byStay ? "남은 흰 양" : "새로 온 검은 양"}의 수를 정하면 두 수가 모두 정해지고 다른 수는 불가능하므로 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분모를 처음 $${total}$에서 마지막 $${now}$로 바꾸어도 같은 크기인 분수 $${fraction(endBlack, now)}$를 구한다.`,
        `마지막 전체 $${now}$마리와 처음의 분수 $${fraction(black, total)}$를 구한다.`,
        `처음 무리를 $${d}$마리 중 검은 양이 $${n}$마리씩인 묶음으로 보고, 같은 묶음 $${now / d}$개로 마지막 수를 찾는다.`,
        `전체가 $${total}$마리에서 $${now}$마리로 바뀌어도 검은 양이 그대로 $${black}$마리라고 본다.`,
      ),
      mark(
        `${byStay ? "남은 흰 양" : "새로 온 검은 양"}이 $0$마리일 때부터 $${limit}$마리일 때까지 각각 처음과 마지막의 색별 수를 맞춘다.`,
        `$(${out}, ${incoming})$처럼 조건에 맞는 한 짝을 찾고 검은 양이 $${endBlack}$마리가 됨을 보인다.`,
        `떠난 검은 양의 수를 $0$부터 $${black}$까지 바꾸어 떠난 흰 양이 $${white}$마리를 넘거나 색깔별로 새로 올 수 있는 마릿수가 맞지 않는 경우를 지운다.`,
        `${byStay ? `남은 양 $${stay}$마리가 모두 검은 양인 경우` : `새로 온 $${came}$마리가 모두 흰 양인 경우`}를 빠뜨린다.`,
      ),
    ],
  };
}

export const pasture = fifth({
  id: "reasoning-g5-parts-pasture",
  section: "1-4-1 크기가 같은 분수 알아보기",
  title: "목장의 양 떼",
  difficulty: "심화중",
  insight:
    "분모가 바뀐 뒤 같은 크기의 분수에서 색깔별 마릿수를 정하고, 처음과 마지막에 모두 있는 양을 구별해 이동한 수를 모두 찾는다.",
  cases: observations.map(make),
  solve(text, figure) {
    const [total, black, left, came] = read(
      text,
      /^목장에 검은 양과 흰 양이 모두 \$([1-9]\d?)\$마리 있었고 그중 검은 양은 \$([1-9]\d?)\$마리였다\. \$([1-9]\d?)\$마리가 다른 목장으로 옮겨 가고 \$([1-9]\d?)\$마리가 새로 왔다\. 여전히 두 색의 양만 있고, 전체 중 검은 양이 차지하는 부분을 분수로 나타내면 처음과 크기가 같다\.\n\n\(떠난 검은 양의 수, 새로 온 흰 양의 수\)의 짝을 빠짐없이 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (black >= total || left > total)
      throw Error("처음 양의 수와 맞지 않습니다.");
    const answers: number[][] = [];
    for (let out = 0; out <= Math.min(black, left); out++) {
      const remainingWhite = total - black - (left - out);
      if (remainingWhite < 0) continue;
      for (let arrivalWhite = 0; arrivalWhite <= came; arrivalWhite++) {
        const b = black - out + came - arrivalWhite;
        const w = remainingWhite + arrivalWhite;
        if (b * total === black * (b + w)) answers.push([out, arrivalWhite]);
      }
    }
    return pairs(requireList(answers));
  },
});
