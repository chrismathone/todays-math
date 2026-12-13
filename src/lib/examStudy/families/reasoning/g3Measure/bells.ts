import type { ReasoningCase } from "../types";
import { mark, measure, minus, n, plus, read, seconds, times } from "./common";

type Notes = readonly [first: number, fourth: number, secondBigger: boolean];
const bellsRung: readonly Notes[] = [
  [4, 46, true],
  [18, 57, false],
  [26, 38, false],
  [13, 31, false],
  [11, 26, true],
  [21, 42, true],
  [9, 33, true],
  [16, 43, false],
  [57, 0, true],
  [54, 0, false],
  [55, 4, false],
  [49, 34, true],
  [51, 21, true],
  [43, 16, false],
  [47, 23, true],
  [35, 23, true],
];

const choice = (gap: number, second: number, third: number) =>
  `간격 ${n(gap)}초일 때 둘째 ${n(second)}초, 셋째 ${n(third)}초`;

function make([first, fourth, secondBigger]: Notes): ReasoningCase {
  const wrap = first > fourth;
  const shortest = fourth + (wrap ? 60 : 0) - first;
  const unit = shortest / 3;
  const comparison = secondBigger ? "큽니다" : "작습니다";
  const tries = [unit, unit + 20, unit + 40].map((gap) => {
    const workings: string[] = [];
    let at = first;
    for (const name of ["둘째", "셋째", "넷째"]) {
      const next = at + gap;
      workings.push(
        `${name}는 ${plus(at, gap)}${next >= 60 ? `에서 한 바퀴를 빼면 ${minus(next, 60)}` : ""}이다.`,
      );
      at = next >= 60 ? next - 60 : next;
    }
    const second = (first + gap) % 60,
      third = (second + gap) % 60;
    const fits = second > third === secondBigger;
    const sign = second > third ? ">" : "<";
    return {
      gap,
      second,
      third,
      fits,
      work: `간격이 ${gap}초이면 ${workings.join(" ")} 넷째 눈금은 맞고 $${second}${sign}${third}$이므로 둘째와 셋째의 크기 관계는 조건에 ${fits ? "맞는다" : "맞지 않는다"}.`,
    };
  });
  const good = tries.filter((t) => t.fits);
  const bad = tries.find((t) => !t.fits)!;
  const answer = good
    .map((t) => choice(t.gap, t.second, t.third))
    .join(" 또는 ");
  const elapsed = good.map(
    (t) => `${t.gap}초씩 세 번이면 ${times(t.gap, 3)}초`,
  );
  return {
    parameters: { first, fourth, secondBigger },
    branch: `${wrap ? "끝 눈금이 작고" : "끝 눈금이 크고"} ${good.length === 1 ? "한 간격만 가능" : "두 간격이 가능"}`,
    content: `종이 같은 시간 간격으로 네 번 울렸습니다. 간격은 1분보다 짧습니다. 첫째와 넷째에 초침이 가리킨 눈금은 각각 ${first}초와 ${fourth}초입니다. 둘째에 가리킨 초의 수가 셋째보다 ${comparison}. 가능한 간격과 그때 둘째와 셋째에 가리킨 초의 수를 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      `종이 네 번 울리면 첫째와 둘째, 둘째와 셋째, 셋째와 넷째 사이에 같은 시간 간격이 ${minus(4, 1)}번 있다. 초침은 한 칸에 1초, 한 바퀴에 60초가 걸린다. 세 간격이 모두 60초보다 짧으므로 전체 시간은 ${times(60, 3)}초보다 짧다.`,
      `초침이 ${first}초 눈금에서 ${fourth}초 눈금으로 가려면 ${fourth === 0 ? `적어도 ${minus(60, first)}칸을 가야 한다` : wrap ? `먼저 0초 눈금까지 ${minus(60, first)}칸을 가고 ${fourth}칸을 더 가야 한다. 가장 적은 칸 수는 ${plus(60 - first, fourth)}이다` : `적어도 ${minus(fourth, first)}칸을 가야 한다`}.`,
      `같은 눈금에 다시 오려면 한 바퀴씩 더 돌아야 한다. 따라서 걸린 시간은 ${shortest}초, ${plus(shortest, 60)}초, ${plus(shortest + 60, 60)}초 중 하나이다. 한 바퀴를 더 돌면 ${plus(shortest + 120, 60)}초가 되어 180초보다 길다.`,
      `${times(unit, 3)}이므로 ${shortest}초를 똑같이 셋으로 나누면 한 번에 ${unit}초이다. 한 바퀴를 더 돌 때마다 ${times(20, 3)}이므로 세 간격에 20초씩 더해진다. 간격은 ${unit}초, ${plus(unit, 20)}초, ${plus(unit + 20, 20)}초로 모두 1분보다 짧다.`,
      `첫째 눈금 ${first}부터 같은 칸 수씩 더하고, 60이 되거나 60을 넘으면 60을 빼서 시계의 눈금을 읽는다. 이때 눈금은 초를 나타내는 수로 적는다.`,
      ...tries.map((t) => t.work),
      `첫째부터 넷째까지 걸린 시간을 다시 구하면 ${elapsed.join(", ")}이다. ${good.length === 1 ? "이 시간은" : "두 시간 모두"} 처음 구한 전체 시간에 들어가고 둘째와 셋째의 비교도 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 간격이 세 번이고 총시간은 180초보다 짧으므로 ${shortest}초에 한 바퀴씩 더해 ${shortest + 120}초까지만 가능함을 보인다.`,
        `첫째부터 넷째까지 간격이 세 번이고 처음 넷째 눈금에 닿기까지 ${shortest}초가 걸림을 구한다.`,
        `${first}초 눈금부터 한 칸씩 세어 세 바퀴를 돌기 전 ${fourth}초 눈금을 만나는 때만 적는다.`,
        `넷째가 ${fourth}초 눈금을 가리키므로 반드시 처음 그 눈금에 닿은 때라고 판단한다.`,
      ),
      mark(
        `전체 시간이 60초 늘 때 간격이 20초씩 늘어 ${unit}초, ${unit + 20}초, ${unit + 40}초만 가능함을 밝힌다.`,
        `가장 짧은 전체 시간 ${shortest}초가 한 간격 ${unit}초씩 세 번임을 보인다.`,
        `1초부터 59초까지 간격을 한 칸씩 늘리며 세 번 지난 뒤 ${fourth}초 눈금에 닿는 간격을 모두 고른다.`,
        `전체 시간이 60초 늘어날 때 각 간격도 60초씩 늘어난다고 본다.`,
      ),
      mark(
        `세 간격에서 둘째와 셋째를 비교하여 ${bad.gap}초를 제외하고 남는 ${good.length}가지의 넷째 눈금까지 확인한다.`,
        `간격이 ${good[0].gap}초일 때 둘째 ${good[0].second}초와 셋째 ${good[0].third}초를 구한다.`,
        `넷째 눈금 ${fourth}에서 각 간격만큼 거꾸로 세어 셋째와 둘째 눈금을 얻고 두 수를 비교한다.`,
        `${bad.gap}초인 경우 둘째 ${bad.second}초와 셋째 ${bad.third}초가 주어진 순서와 반대인 것을 놓친다.`,
      ),
    ],
  };
}
const pointer = String.raw`\$([0-9]|[1-5]\d)\$초`;
export const bells = measure({
  id: "reasoning-g3-measure-bells",
  section: seconds,
  difficulty: "심화상",
  title: "종이 네 번 울리는 동안",
  insight:
    "첫째와 넷째 초침 위치만으로는 한 바퀴를 몇 번 더 돌았는지 알 수 없다. 한 바퀴를 더 갈 때 같은 세 간격이 어떻게 바뀌는지 찾고 중간 두 눈금의 크기로 가려야 한다.",
  cases: bellsRung.map(make),
  solve(content, figure) {
    const [a, b, rule] = read(
      content,
      figure,
      new RegExp(
        String.raw`^종이 같은 시간 간격으로 네 번 울렸습니다\. 간격은 \$1\$분보다 짧습니다\. 첫째와 넷째에 초침이 가리킨 눈금은 각각 ${pointer}와 ${pointer}입니다\. 둘째에 가리킨 초의 수가 셋째보다 (큽니다|작습니다)\. 가능한 간격과 그때 둘째와 셋째에 가리킨 초의 수를 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    );
    const valid: string[] = [];
    for (let interval = 1; interval < 60; interval++) {
      const at = [Number(a)];
      while (at.length < 4) at.push((at.at(-1)! + interval) % 60);
      if (at[3] === Number(b) && at[1] > at[2] === (rule === "큽니다"))
        valid.push(choice(interval, at[1], at[2]));
    }
    if (!valid.length) throw Error("네 번의 종소리가 맞지 않습니다.");
    return valid.join(" 또는 ");
  },
});
