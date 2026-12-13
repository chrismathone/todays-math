import type { ReasoningCase } from "../types";
import {
  g,
  gramsOnPage,
  kg,
  kiloWork,
  mark,
  mass,
  measure,
  minus,
  n,
  plus,
  qty,
  read,
  times,
  weight,
} from "./common";

// The labels give gross masses. There is no stored tare, packet count or
// indication of which carton received the one packet of sugar.
const labels = [
  [2760, 3410, 350],
  [3130, 2560, 430],
  [2780, 4540, 240],
  [3320, 4960, 640],
  [4910, 2150, 760],
  [2560, 3730, 170],
  [3240, 2730, 510],
  [4870, 3650, 780],
  [5070, 3620, 450],
  [2590, 4140, 550],
  [4380, 2910, 470],
  [3740, 5260, 520],
  [2710, 4210, 500],
  [3150, 2650, 500],
  [4870, 3370, 500],
  [2420, 3920, 500],
] as const;

function choice(empty: number, extra: string, a: number, b: number) {
  return `빈 상자 ${g(empty)}, 설탕은 ${extra} 상자, 밀가루는 가 상자 ${n(a)}봉지와 나 상자 ${n(b)}봉지`;
}

function make([ga, na, sugar]: readonly [
  number,
  number,
  number,
]): ReasoningCase {
  const amounts = [ga, na];
  const name = ["가", "나"];
  const whole = amounts.map((x) => Math.floor(x / 1000));
  const rest = amounts.map((x) => x % 1000);
  const options = [0, 1].map((i) => {
    const other = 1 - i;
    const empty = rest[other],
      base = empty + sugar;
    const carry = base >= 1000;
    const tail = carry ? base - 1000 : base;
    const counts = [...whole];
    if (carry) counts[i]--;
    const possible = tail === rest[i];
    const add = carry
      ? `여기서 1000을 ${kg(1)}으로 바꾸면 ${minus(base, 1000)}이 남는다.`
      : `1000을 채우지 못하므로 ${base}이 그대로 남는다.`;
    const conclusion = possible
      ? `${name[i]} 상자에 남은 ${rest[i]}과 같다. ${carry ? `${kg(whole[i])} 중 ${kg(1)}은 빈 상자와 설탕으로 채웠으므로 밀가루는 ${minus(whole[i], 1)}봉지이다.` : `${kg(whole[i])}은 모두 밀가루 무게이므로 밀가루는 ${whole[i]}봉지이다.`}`
      : `${name[i]} 상자에 남은 ${rest[i]}과 다르다. 밀가루를 한 봉지씩 늘리거나 줄여도 남는 수 ${tail}은 바뀌지 않으므로 이 경우는 안 된다.`;
    const check = amounts.map((x, k) => {
      const packs = counts[k] * 1000;
      const sugarWork =
        i === k
          ? ` 여기에 설탕까지 더하면 ${plus(packs + empty, sugar)}이다.`
          : "";
      return `${name[k]} 상자의 밀가루는 ${times(1000, counts[k])}이고 빈 상자까지 합하면 ${plus(packs, empty)}이다.${sugarWork} 전체가 ${g(x)}으로 기록과 같다.`;
    });
    return {
      extra: name[i],
      empty,
      counts,
      possible,
      carry,
      answer: choice(empty, name[i], counts[0], counts[1]),
      proof: `설탕이 ${name[i]} 상자에 들어 있으면 ${name[other]} 상자에는 밀가루 ${whole[other]}봉지가 들어 있고 빈 상자 무게는 ${g(empty)}이다. ${name[i]} 상자에서 빈 상자와 설탕을 합하면 ${plus(empty, sugar)}이다. ${add} ${conclusion}`,
      check: `설탕을 ${name[i]} 상자에 넣은 경우를 확인한다. ${check.join(" ")}`,
    };
  });
  const valid = options.filter((x) => x.possible);
  const first = valid[0];
  const answer = valid.map((x) => x.answer).join(" 또는 ");
  const unique = valid.length === 1;
  const wrong = options.find((x) => !x.possible);
  return {
    parameters: { ga, na, sugar },
    branch: !unique
      ? "두 상자 모두 설탕을 담을 수 있음"
      : first.carry
        ? "설탕과 상자가 한 킬로그램을 넘김"
        : "설탕과 상자가 한 킬로그램을 채우지 못함",
    content: `가, 나 두 상자는 비었을 때 무게가 같고 각각 ${kg(1)}보다 가볍습니다. 두 상자에 ${kg(1)}짜리 밀가루 봉지를 나누어 담고 한 상자에만 ${g(sugar)}짜리 설탕 한 봉지를 더 넣었습니다. 전체 무게는 가 상자가 ${g(ga)}, 나 상자가 ${weight(na)}입니다. 빈 상자 무게, 설탕이 든 상자와 각 상자의 밀가루 봉지 수를 짝지어 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      `설탕이 없는 쪽에는 밀가루 봉지와 상자만 있다. 밀가루 한 봉지가 꼭 ${kg(1)}이고 빈 상자는 그보다 가벼우므로 ${kg(1)}씩 떼어 내고 남는 무게가 빈 상자의 무게이다.`,
      kiloWork([na]),
      `가 상자의 ${ga}에서 ${times(1000, whole[0])}을 빼면 ${minus(ga, whole[0] * 1000)}이다. 나 상자의 ${na}에서 ${times(1000, whole[1])}을 빼면 ${minus(na, whole[1] * 1000)}이다. 남은 두 수 모두 1000보다 작다.`,
      `어느 쪽에 설탕이 있는지 모르므로 두 경우를 나눈다. 빈 상자 두 개의 무게가 같으므로 설탕이 없는 쪽에서 찾은 빈 상자 무게에 설탕 ${g(sugar)}을 더해 다른 쪽의 기록과 비교한다.`,
      ...options.map((x) => x.proof),
      ...valid.map((x) => x.check),
      `${unique ? "한쪽만 두 기록에 맞고" : "어느 쪽에 설탕을 넣어도 두 기록에 맞고"} 설탕이 없는 쪽을 정할 때마다 빈 상자 무게와 밀가루 봉지 수가 하나로 정해진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `밀가루가 한 봉지에 ${g(1000)}이므로 설탕이 없으면 빈 상자 무게만 남음을 설명하고 가 상자에서 ${g(rest[0])}, 나 상자에서 ${g(rest[1])}을 찾는다.`,
        `나 상자 전체를 ${g(na)}으로 나타낸다.`,
        `가 상자의 ${g(ga)}을 ${weight(ga)}으로 바꾸어 두 상자의 킬로그램 부분과 그램 부분을 따로 읽는다.`,
        `설탕이 든 상자에서도 그램 부분이 반드시 빈 상자 무게라고 본다.`,
      ),
      mark(
        `설탕 ${g(sugar)}을 어느 쪽에 넣었는지 나누어 빈 상자와 설탕을 합한 뒤 ${g(1000)}을 떼어 낼 수 있는지 확인하고 두 기록에 맞는 ${valid.length}가지를 남긴다.`,
        `설탕이 ${first.extra} 상자에 있으면 빈 상자는 ${g(first.empty)}임을 설명한다.`,
        `두 전체 무게에서 따로 ${g(sugar)}을 빼 보고 남은 그램 부분이 다른 상자의 그램 부분과 같은 쪽을 고른다.`,
        wrong
          ? `설탕이 ${wrong.extra} 상자에 있을 때 그램 부분이 맞지 않는데도 그대로 받아들인다.`
          : `빈 상자와 설탕 ${g(sugar)}의 무게가 ${kg(1)}을 넘을 수 없다고 여겨 한 가지만 답한다.`,
      ),
      mark(
        `밀가루 봉지 수가 가 상자 ${first.counts[0]}봉지, 나 상자 ${first.counts[1]}봉지인 경우${unique ? "를" : "를 비롯한 두 가지를"} 전체 무게 ${g(ga)}, ${g(na)}으로 확인한다.`,
        `빈 상자가 ${g(first.empty)}일 때 가 상자의 밀가루 봉지 수 ${first.counts[0]}을 구한다.`,
        `두 전체 무게 ${g(ga)}, ${g(na)}에서 빈 상자 무게를 각각 빼고 설탕이 든 쪽에서만 설탕 무게도 뺀 뒤 밀가루 봉지를 한 봉지씩 덜어 0이 되는지 확인한다.`,
        first.carry
          ? `빈 상자와 설탕으로 채운 ${kg(1)}까지 밀가루 한 봉지로 센다.`
          : `설탕 봉지도 밀가루 한 봉지로 세어 ${first.extra} 상자의 밀가루를 한 봉지 더 많게 쓴다.`,
      ),
    ],
  };
}

export const parcel = measure({
  id: "reasoning-g3-measure-parcel",
  section: mass,
  difficulty: "심화중",
  title: "빵집에 온 재료 상자",
  insight:
    "밀가루 봉지를 빼고 남는 무게가 어느 상자에서 빈 상자의 무게와 같은지 살피고, 설탕과 상자를 합쳐 킬로그램 단위가 달라지는 경우도 따진다.",
  cases: labels.map(make),
  solve(content, figure) {
    const [sugar, ga, na] = read(
      content,
      figure,
      new RegExp(
        String.raw`^가, 나 두 상자는 비었을 때 무게가 같고 각각 \$1\\,\\mathrm\{kg\}\$보다 가볍습니다\. 두 상자에 \$1\\,\\mathrm\{kg\}\$짜리 밀가루 봉지를 나누어 담고 한 상자에만 ${qty}짜리 설탕 한 봉지를 더 넣었습니다\. 전체 무게는 가 상자가 ${qty}, 나 상자가 ${qty}입니다\. 빈 상자 무게, 설탕이 든 상자와 각 상자의 밀가루 봉지 수를 짝지어 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    ).map(gramsOnPage);
    // Rebuild each complete load by independent packet counts. The two
    // inferred empty masses must agree and be strictly below one kilogram.
    const answers: string[] = [];
    for (const side of ["가", "나"]) {
      for (let a = 1; a * 1000 < ga; a++)
        for (let b = 1; b * 1000 < na; b++) {
          const x = ga - 1000 * a - (side === "가" ? sugar : 0);
          const y = na - 1000 * b - (side === "나" ? sugar : 0);
          if (x === y && x > 0 && x < 1000) answers.push(choice(x, side, a, b));
        }
    }
    if (!answers.length) throw Error("상자에 적힌 무게가 맞지 않습니다.");
    return answers.join(" 또는 ");
  },
});
