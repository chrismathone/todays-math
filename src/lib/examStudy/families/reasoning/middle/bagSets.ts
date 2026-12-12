import { eulReul, eunNeun, iGa, waGwa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { gcd, readPrompt } from "./shared";

// White beads, black beads, the two unlabelled remainders, maximum sets.
// Keep both assignments open. Even the correct one allows a smaller bag if
// the sets only have to be possible, without the word "maximum".
// The order of the two stocks never fixes the order of the remainders.
const records = [
  [81, 115, 1, 3, 2],
  [257, 110, 2, 5, 3],
  [104, 82, 2, 4, 2],
  [127, 326, 1, 2, 2],
  [386, 272, 2, 8, 3],
  [212, 154, 2, 4, 2],
  [256, 361, 1, 4, 2],
  [211, 298, 1, 4, 3],
  [249, 306, 6, 9, 3],
  [210, 163, 2, 3, 2],
  [449, 325, 1, 5, 4],
  [241, 409, 1, 9, 4],
  [134, 97, 1, 2, 2],
  [223, 271, 1, 7, 3],
  [376, 229, 1, 4, 3],
  [393, 451, 1, 3, 3],
] as const;

function make([
  white,
  black,
  small,
  large,
  sets,
]: (typeof records)[number]): ReasoningCase {
  const choices = [small, large].map((w) => {
    const b = w === small ? large : small;
    const x = white - w,
      y = black - b;
    const common = gcd(x, y),
      size = common / sets;
    const intro = `흰 구슬이 $${w}$개, 검은 구슬이 $${b}$개 남았다면 봉지에 담은 수는 각각 $${white}-${w}=${x}$, $${black}-${b}=${y}$이고 두 수의 최대공약수는 $${common}$이다.`;
    const possible = Number.isInteger(size) && size > large;
    return { w, x, y, common, size, intro, possible };
  });
  const good = choices.find((c) => c.possible);
  const bad = choices.find((c) => !c.possible);
  if (!good || !bad) throw new Error("봉지 크기가 하나로 정해져야 합니다.");
  const { w, x, y, size, common } = good;
  const counts = `$${x / size}$봉지와 $${y / size}$봉지`;
  const smaller = Array.from({ length: size - 1 }, (_, i) => i + 1).find(
    (d) => d > large && size % d === 0,
  );
  if (!smaller)
    throw new Error("최대 조건을 빼면 가능한 다른 봉지 크기가 있어야 합니다.");
  const fractional = !Number.isInteger(bad.size);
  const rejection = fractional
    ? `$${bad.common}$${eunNeun(bad.common)} $${sets}$의 배수가 아니므로 봉지 하나에 든 구슬 수가 자연수가 될 수 없다.`
    : `한 봉지에 $${bad.common}\\div${sets}=${bad.size}$개씩 담으면 남은 $${large}$개로 한 봉지를 더 채울 수 있어 모순이다.`;
  const answer = `한 봉지에 $${size}$개, 남은 흰 구슬 $${w}$개`;
  return {
    parameters: { white, black, small, large, sets },
    branch: fractional
      ? "indivisible"
      : bad.size === large
        ? "exactly-full"
        : "overflow",
    content: `흰 구슬 $${white}$개와 검은 구슬 $${black}$개를 색이 섞이지 않게 봉지마다 같은 개수씩 담았다. 한 색은 $${small}$개, 다른 색은 $${large}$개가 남아 어느 색도 한 봉지를 더 채울 수 없었다. 가득 찬 봉지를 뜯지 않고 모두 써서 선물 세트를 만든다. 세트마다 흰 구슬 봉지 수가 같고 검은 구슬 봉지 수도 같게 하면 최대 $${sets}$세트가 된다. 한 봉지에 담은 구슬 수와 남은 흰 구슬 수를 구하고 답이 하나뿐인 이유를 설명하시오.`,
    answer,
    steps: [
      `세트 수는 흰 구슬 봉지 수와 검은 구슬 봉지 수의 공약수다. 최대 $${sets}$세트까지 만들 수 있으므로 두 봉지 수의 최대공약수는 $${sets}$이다.`,
      `색별 봉지 수에 한 봉지의 구슬 수를 곱하면 봉지에 담긴 색별 구슬 수가 된다. 이때 최대공약수에도 같은 수가 곱해지므로, 봉지에 담긴 두 색의 구슬 수의 최대공약수는 한 봉지에 든 구슬 수의 $${sets}$배다.`,
      `${bad.intro} ${rejection}`,
      `${good.intro} 한 봉지에 $${common}\\div${sets}=${size}$개씩 담으면 두 색 모두 남은 수가 $${size}$보다 작다.`,
      `실제로 가득 찬 봉지는 흰 구슬 $${x}\\div${size}=${x / size}$봉지, 검은 구슬 $${y}\\div${size}=${y / size}$봉지이고 두 봉지 수의 최대공약수는 $${sets}$이다. 남은 수를 두 색에 배정하는 방법은 이 두 가지뿐이므로 정답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `최대 $${sets}$세트를 색별 봉지 수의 최대공약수로 해석하고, 담은 구슬 수의 최대공약수가 한 봉지 크기의 $${sets}$배임을 보였다.`,
        partial: `두 색의 봉지 수의 최대공약수가 $${sets}$임을 밝혔다.`,
        alternative: `한 세트에 들어갈 흰 구슬 $${x / sets}$개와 검은 구슬 $${y / sets}$개를 따져, 두 수의 최대공약수보다 작게 담으면 각 세트를 더 나눌 수 있음을 보였다.`,
        error: `$${white}$개와 $${black}$개에서 남은 구슬을 빼지 않고 두 수의 최대공약수를 사용했다.`,
      },
      {
        full: `흰 구슬이 $${bad.w}$개 남으면 최대공약수가 $${bad.common}$임을 구하고 이 경우를 제외했다. ${rejection}`,
        partial: `흰 구슬이 $${bad.w}$개 남는 경우 봉지에 담긴 구슬 수 $${bad.x}$${waGwa(bad.x)} $${bad.y}$${eulReul(bad.y)} 구했다.`,
        alternative: fractional
          ? `$${bad.x}$개와 $${bad.y}$개를 색별로 $${sets}$세트에 똑같이 나눌 수 없음을 확인했다.`
          : `$${large}$보다 큰 공약수 중에서 두 봉지 수의 최대공약수가 $${sets}$${iGa(sets)} 되는 수가 없음을 빠짐없이 확인했다.`,
        error: fractional
          ? `$${bad.common}\\div${sets}$의 몫을 반올림해 봉지 크기로 삼았다.`
          : `한 봉지에 $${bad.size}$개씩 담는데도 $${large}$개가 남을 수 있다고 보았다.`,
      },
      {
        full: `$${x}$${waGwa(x)} $${y}$의 최대공약수 $${common}$에서 봉지 크기를 구하고 남은 수와 최대 세트 수를 모두 확인했다.`,
        partial: `흰 구슬이 $${w}$개 남을 때 담긴 구슬 수의 최대공약수 $${common}$${eulReul(common)} 구했다.`,
        alternative: `$${large}$보다 큰 공약수로 나눈 봉지 수를 비교해 ${counts}일 때만 최대 $${sets}$세트임을 보였다.`,
        error: `한 봉지에 $${smaller}$개씩 담아도 $${sets}$세트가 된다고만 하고, 최대 $${common / smaller}$세트까지 만들 수 있음을 놓쳤다.`,
      },
    ],
  };
}

export const bagSets: ReasoningFamily = {
  id: "reasoning-m1-bag-sets",
  grade: "중1",
  section: "최대공약수와 최소공배수의 활용",
  title: "남은 구슬의 색과 한 봉지의 구슬 수",
  difficulty: "심화중",
  insight:
    "남은 수를 두 색에 배정하는 두 가지 경우에 최대 세트 수를 적용하고, 봉지 크기가 자연수이며 나머지보다 커야 한다는 성질로 한쪽을 제외한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [white, black, a, b, sets] = readPrompt(
      content,
      figure,
      /^흰 구슬 \$(\d+)\$개와 검은 구슬 \$(\d+)\$개를 색이 섞이지 않게 봉지마다 같은 개수씩 담았다\. 한 색은 \$(\d+)\$개, 다른 색은 \$(\d+)\$개가 남아 어느 색도 한 봉지를 더 채울 수 없었다\. 가득 찬 봉지를 뜯지 않고 모두 써서 선물 세트를 만든다\. 세트마다 흰 구슬 봉지 수가 같고 검은 구슬 봉지 수도 같게 하면 최대 \$(\d+)\$세트가 된다\. 한 봉지에 담은 구슬 수와 남은 흰 구슬 수를 구하고 답이 하나뿐인 이유를 설명하시오\.$/,
    ).map(Number);
    if (a === b) throw new Error("서로 다른 두 나머지가 필요합니다.");
    // Pack every possible bag size, then try making sets from most to fewest.
    const answers: string[] = [];
    for (let size = 1; size <= Math.min(white, black); size++) {
      const w = white % size,
        k = black % size;
      if (!((w === a && k === b) || (w === b && k === a))) continue;
      const first = Math.floor(white / size),
        second = Math.floor(black / size);
      let count = Math.min(first, second);
      while (first % count || second % count) count--;
      if (count === sets)
        answers.push(`한 봉지에 $${size}$개, 남은 흰 구슬 $${w}$개`);
    }
    if (answers.length !== 1)
      throw new Error("봉지 크기가 하나로 정해지지 않습니다.");
    return answers[0];
  },
};
