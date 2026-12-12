import { check, mark, read } from "../g4Medium/common";
import { numbers, range } from "../g4Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Order = readonly [
  bundle: number,
  copies: number,
  before: number,
  after: number,
  record: "남음" | "모자람",
  amount: number,
];
// The two signed changes refer to different things: selected pictures first,
// physical prints second. In the last four rows the record is a shortfall.
const orders: readonly Order[] = [
  [12, 2, 0, 5, "남음", 3],
  [15, 3, 4, 0, "남음", 6],
  [14, 4, -6, 7, "남음", 1],
  [18, 3, 7, -8, "남음", 13],
  [16, 2, -7, -6, "남음", 2],
  [22, 4, 8, 6, "남음", 14],
  [18, 4, 0, -3, "남음", 13],
  [24, 3, -9, 0, "남음", 21],
  [15, 6, 0, 8, "모자람", 10],
  [14, 2, -6, 5, "모자람", 1],
  [18, 3, 5, -4, "모자람", 16],
  [16, 4, 7, 0, "모자람", 12],
];

function undo(size: number, remainder: number, change: number) {
  const raw = remainder - change;
  if (raw < 0)
    return {
      value: raw + size,
      text: `남은 $${remainder}$장에서 $${change}$장을 뺄 수 없으므로 한 묶음을 풀면 $${size}+${remainder}-${change}=${raw + size}$장이 남는다.`,
    };
  if (raw >= size)
    return {
      value: raw - size,
      text: `$${remainder}+${-change}=${raw}$장으로 한 묶음이 더 생기므로 $${raw}-${size}=${raw - size}$장이 남는다.`,
    };
  return {
    value: raw,
    text: `$${remainder}${change > 0 ? "-" : "+"}${Math.abs(change)}=${raw}$장으로 한 묶음보다 적다.`,
  };
}

function prints([
  bundle,
  copies,
  before,
  after,
  record,
  amount,
]: Order): ReasoningCase {
  const final = record === "남음" ? amount : bundle - amount;
  const back = undo(bundle, final, after);
  const maximum = (bundle - 1) * copies;
  const trials = range(0, Math.floor((maximum - back.value) / bundle)).map(
    (i) => back.value + bundle * i,
  );
  const possible = trials
    .filter((x) => x % copies === 0)
    .map((x) => x / copies);
  const restore = possible.map((v) => undo(bundle, v, before));
  const matches = restore.map((r) => r.value).sort((a, b) => a - b);
  check(matches.length >= 2 && matches.every((x) => x >= 0 && x < bundle));
  const initial =
    before > 0
      ? `처음 고른 사진에 $${before}$장을 더 골라 넣고`
      : before < 0
        ? `처음 고른 사진에서 $${-before}$장을 빼고`
        : "처음 고른 사진을 그대로 두고";
  const later =
    after > 0
      ? `뽑은 사진에 다른 사진 $${after}$장을 더한 뒤 `
      : after < 0
        ? `뽑은 사진 중 $${-after}$장을 빼 둔 뒤 `
        : "";
  const result =
    record === "남음"
      ? `$${amount}$장이 남았다`
      : `한 묶음을 더 만들려면 $${amount}$장이 모자랐다`;
  const answer = matches.map((v) => `$${v}$장`).join(", ");
  const signed = (val: number) => `${val > 0 ? "+" : "-"}${Math.abs(val)}`;
  const checks = matches.map((r) => {
    const start = bundle + r,
      selected = start + before,
      printed = selected * copies,
      total = printed + after;
    check(total % bundle === final);
    return `처음에 $${bundle}+${r}=${start}$장을 고르면 ${before ? `뽑을 사진은 $${start}${signed(before)}=${selected}$장이다. ` : ""}$${selected}\\times${copies}=${printed}$장을 뽑${after ? `고 묶을 사진은 $${printed}${signed(after)}=${total}$장이다.` : "는다."} $${total}=${bundle}\\times${Math.floor(total / bundle)}+${final}$이므로 $${final}$장이 남는다.`;
  });
  const tooMany = trials.at(-1)! + bundle;
  return {
    parameters: { bundle, copies, before, after, record, amount },
    branch:
      before > 0
        ? "처음에 더 고른 수를 빼기"
        : before < 0
          ? "처음에 뺀 수를 더하기"
          : "뽑은 뒤의 변화만 되돌리기",
    content: `${initial} 사진마다 $${copies}$장씩 뽑았다. ${later}$${bundle}$장씩 최대한 묶었더니 ${result}.\n\n처음 고른 사진을 $${bundle}$장씩 최대한 묶으면 몇 장이 남을 수 있는지 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `처음 고른 사진이 몇 묶음인지 알 수 없지만 한 묶음에 든 $${bundle}$장을 각각 $${copies}$장씩 뽑으면 $${bundle}\\times${copies}=${bundle * copies}$장으로 꼭 $${copies}$묶음이 된다. 따라서 사진을 뽑기 직전에 온전한 묶음을 빼고 남는 수만 알아내면 된다.`,
      `${record === "남음" ? `마지막에 남은 수는 $${final}$장이다.` : `다음 묶음에 $${amount}$장이 모자라므로 마지막에 남은 수는 $${bundle}-${amount}=${final}$장이다.`} ${after ? `뽑은 뒤 ${after > 0 ? "더한" : "빼 둔"} $${Math.abs(after)}$장을 ${after > 0 ? "다시 빼서" : "다시 더해서"} 뽑은 직후의 나머지를 구한다. ${back.text}` : "이것이 바로 뽑은 직후의 나머지이다."}`,
      `뽑기 직전에 남은 사진은 $0$장부터 $${bundle}-1=${bundle - 1}$장까지이다. $${bundle}$장이면 한 묶음을 더 만들 수 있기 때문이다. 이 사진들만 따로 뽑은 수는 많아야 $${bundle - 1}\\times${copies}=${maximum}$장이다.`,
      `그 수를 $${bundle}$장씩 묶어도 $${back.value}$장이 남아야 한다. 따라서 $${back.value}$부터 $${bundle}$씩 더한 ${numbers(trials)}만 살피면 된다. 다음 수는 $${trials.at(-1)}+${bundle}=${tooMany}$로 $${maximum}$보다 크다.`,
      `사진마다 $${copies}$장씩 뽑았으므로 $${copies}$장씩 꼭 나누어지는 수만 가능하다. ${trials.map((n) => (n % copies === 0 ? `$${n}\\div${copies}=${n / copies}$이므로 $${n / copies}$장이 가능하다.` : `$${n}=${copies}\\times${Math.floor(n / copies)}+${n % copies}$이므로 $${n}$장은 제외한다.`)).join(" ")} 따라서 뽑기 직전의 나머지는 ${possible.map((n) => `$${n}$장`).join(", ")}이다.`,
      ...(before
        ? [
            `처음에 ${before > 0 ? "더 고른" : "뺀"} $${Math.abs(before)}$장을 ${before > 0 ? "빼면" : "더하면"} 처음 고른 수로 돌아간다. 한 묶음의 크기를 넘거나 모자라는지도 살핀다.`,
            ...restore.map(
              (r, i) => `나머지가 $${possible[i]}$장인 경우에는 ${r.text}`,
            ),
          ]
        : [
            "처음 고른 사진을 그대로 뽑았으므로 이 수들이 처음 고른 사진의 나머지이다.",
          ]),
      "각 나머지에 한 묶음을 붙여 실제로 처음 고른 사진 수를 만들고 확인한다.",
      ...checks,
      `모두 $${final}$장이 남는다. ${record === "모자람" ? `다음 묶음까지 $${bundle}-${final}=${amount}$장이 모자라므로 ` : "남은 장수가 "}기록과 맞는다. 따라서 처음 고른 사진을 묶고 남을 수 있는 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `사진 한 묶음이 뽑은 뒤 꼭 $${copies}$묶음이 됨을 보이고 뽑은 직후의 나머지 $${back.value}$장을 찾는다.`,
        `마지막에 묶고 남은 수가 $${final}$장임을 파악한다.`,
        `마지막에 한 묶음과 $${final}$장이 있었다고 놓고 마지막 변화를 되돌려 나머지를 구한 뒤 묶음 수가 달라도 같음을 설명한다.`,
        after
          ? `뽑은 뒤 ${after > 0 ? "더한" : "뺀"} $${Math.abs(after)}$장을 무시해 $${final}$장을 그대로 쓴다.`
          : `한 묶음마다 $${copies}$장씩만 더 생긴다고 본다.`,
      ),
      mark(
        `뽑기 전의 나머지가 $${bundle - 1}$장을 넘지 않아 뽑은 수가 $${maximum}$장까지임을 이용해 ${numbers(possible)}을 얻는다.`,
        `$${back.value}$장에 한 묶음을 더한 $${back.value + bundle}$장도 살펴야 함을 설명한다.`,
        `뽑기 전 $0$장부터 $${bundle - 1}$장까지 차례로 $${copies}$배 하여 묶은 뒤 나머지가 $${back.value}$장인 경우를 표시한다.`,
        `$${back.value}$장만 $${copies}$장씩 나누어 보고 온전한 묶음이 더 생긴 경우를 빠뜨린다.`,
      ),
      mark(
        `처음 고른 사진으로 되돌려 ${answer}을 구하고 나머지마다 실제 사진 수를 예로 들어 확인한다.`,
        `처음 $${bundle + matches[0]}$장을 골랐을 때만 원래 기록과 맞는지 확인한다.`,
        `처음 사진의 나머지마다 두 묶음을 붙이고 주어진 순서대로 뽑아 묶어 보아 가능한 수를 가려낸다.`,
        before
          ? `사진을 뽑기 전에 ${before > 0 ? "더한" : "뺀"} $${Math.abs(before)}$장의 변화를 뽑은 뒤의 장수에서 되돌린다.`
          : `처음 사진 수의 예인 $${bundle + matches[0]}$장 자체를 나머지라고 쓴다.`,
      ),
    ],
  };
}

export const printsFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-prints",
  grade: "초4",
  section: "1-3-6 몇십몇으로 나누기 (2)",
  title: "여러 장씩 뽑은 사진에서 처음의 나머지 되찾기",
  difficulty: "심화중",
  insight:
    "온전한 묶음은 여러 장씩 뽑아도 나머지에 영향을 주지 않는다. 낱장만 뽑아서도 새 묶음이 생길 수 있으므로 나머지의 범위를 써서 새 묶음 수를 빠짐없이 따진다.",
  cases: orders.map(prints),
  solve(content, figure) {
    const [plus, minus, count, gift, save, d, left, short, original] = read(
      content,
      /^(?:처음 고른 사진에 \$([1-9])\$장을 더 골라 넣고|처음 고른 사진에서 \$([1-9])\$장을 빼고|처음 고른 사진을 그대로 두고) 사진마다 \$([2-6])\$장씩 뽑았다\. (?:뽑은 사진에 다른 사진 \$([1-9])\$장을 더한 뒤 |뽑은 사진 중 \$([1-9])\$장을 빼 둔 뒤 )?\$([1-9]\d)\$장씩 최대한 묶었더니 (?:\$([1-9]\d?)\$장이 남았다|한 묶음을 더 만들려면 \$([1-9]\d?)\$장이 모자랐다)\.\n\n처음 고른 사진을 \$([1-9]\d)\$장씩 최대한 묶으면 몇 장이 남을 수 있는지 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    check(original === d && Number(left || short) < +d);
    // A full initial bundle adds exactly count full output bundles. Try
    // every residue with two extra bundles so that removals are always legal.
    const matches: string[] = [];
    for (let total = 2 * Number(d); total < 3 * Number(d); total++) {
      const selected = total + Number(plus || 0) - Number(minus || 0);
      let stack = 0;
      for (let n = 0; n < selected; n++) stack += Number(count);
      stack += Number(gift || 0);
      stack -= Number(save || 0);
      while (stack >= +d) stack -= Number(d);
      if (left ? stack === Number(left) : stack + Number(short) === +d)
        matches.push(`$${total % Number(d)}$장`);
    }
    check(matches.length);
    return matches.join(", ");
  },
};
