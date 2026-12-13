import { tuples } from "../middle/shared";
import { mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Years before today, multiplier, and the signed difference in the sum.
// The first assignment may put the younger cousin before or at birth.
const givens = [
  [2, 6, 2, 1],
  [3, 7, 2, 1],
  [5, 8, 3, -3],
  [4, 6, 3, -2],
  [3, 8, 2, 1],
  [6, 11, 2, -1],
  [3, 6, 3, 2],
  [3, 5, 4, 2],
  [5, 9, 2, 2],
  [5, 8, 3, -1],
  [6, 9, 3, -2],
  [4, 9, 2, 3],
] as const;

function make([
  near,
  far,
  multiple,
  offset,
]: (typeof givens)[number]): ReasoningCase {
  const shift = offset > 0 ? `+${offset}` : String(offset);
  const pairs: number[][] = [];
  const trials: string[] = [];
  for (const [sumDay, ratioDay] of [
    [near, far],
    [far, near],
  ]) {
    const then = sumDay + offset;
    const young = then + sumDay;
    const atRatio = young - ratioDay;
    trials.push(
      `$${sumDay}$년 전에 두 나이의 합에 관한 기록을 남겼다면 그날 형의 나이가 $a$살일 때 지금은 $(a+${sumDay})$살이다. 그날 두 나이의 합은 $(a+${sumDay}${shift})$살이므로 그중 형의 나이 $a$살을 빼면 동생의 나이는 $(a+${sumDay}${shift})-a=a-a+${sumDay}${shift}=${sumDay}${shift}=${then}$살이다.`,
      `따라서 지금 동생은 $${then}+${sumDay}=${young}$살이고 배수에 관한 기록이 있는 $${ratioDay}$년 전에는 $${young}-${ratioDay}=${atRatio}$살이 된다.`,
    );
    if (atRatio < 0) {
      trials.push(
        `나이가 $${atRatio}$살이라면 동생이 태어나기도 전이므로 그날 두 사람의 나이를 기록할 수 없다.`,
      );
      continue;
    }
    if (!atRatio) {
      trials.push(
        `형의 나이도 $${multiple}\\times0=0$살이 되어야 한다. 태어난 해가 다르므로 두 사람이 같은 날에 모두 $0$살일 수 없다.`,
      );
      continue;
    }
    const elder = multiple * atRatio;
    const gap = elder - atRatio;
    const old = young + gap;
    pairs.push([young, old]);
    trials.push(
      `$${ratioDay}$년 전 형은 $${multiple}\\times${atRatio}=${elder}$살이다. 두 사람 모두 해마다 한 살씩 늘어 나이 차는 $${elder}-${atRatio}=${gap}$살로 일정하다. 따라서 지금 형은 $${young}+${gap}=${old}$살이다.`,
      `지금 나이에서 $${ratioDay}$년을 거슬러 올라가면 동생은 $${young}-${ratioDay}=${atRatio}$살, 형은 $${old}-${ratioDay}=${elder}$살이므로 $${multiple}\\times${atRatio}=${elder}$에서 배수가 맞음을 알 수 있다. $${sumDay}$년 전 두 나이의 합은 $(${young}-${sumDay})+(${old}-${sumDay})=${then}+${old - sumDay}=${then + old - sumDay}$이고 $${old}${shift}=${old + offset}$이므로 두 기록이 모두 맞는다.`,
    );
  }
  const test = 2 * near + offset - far;
  const [young, old] = pairs[pairs.length - 1];
  const answer = tuples(pairs);
  return {
    parameters: { near, far, multiple, offset },
    branch:
      test < 0
        ? "태어나기 전"
        : test === 0
          ? "나이 차가 사라짐"
          : "두 시점 배정이 모두 가능",
    content: `태어난 해가 다른 두 사촌 형제의 생일이 오늘이다. $${near}$년 전과 $${far}$년 전 생일의 나이를 기록했다. 한 번은 형의 나이가 동생의 $${multiple}$배였고, 다른 한 번은 둘의 나이의 합이 지금 형의 나이보다 $${Math.abs(offset)}$살 ${offset > 0 ? "많았다" : "적었다"}. 지금 나이를 동생, 형 순서로 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "두 나이의 합을 지금 형의 나이와 비교했으므로, 합에서 당시 형의 나이만 빼면 그날 동생의 나이를 알 수 있다. 어느 해의 기록이 합을 말하는지에 따라 두 경우로 나뉜다.",
      ...trials,
      `각 경우에 동생의 나이가 정해지면 배수에 관한 기록으로 형의 나이도 하나로 정해진다. 따라서 가능한 나이의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `당시 형의 나이를 빼는 이유를 밝히고 합을 기록한 날의 동생 나이를 각각 $${near}${shift}=${near + offset}$살, $${far}${shift}=${far + offset}$살로 구했다.`,
        `합을 $${far}$년 전에 기록한 경우 지금 형의 나이가 그날보다 $${far}$살 많다는 점을 썼다.`,
        `지금 형의 나이를 $a$살로 놓고 $${far}$년 전의 합에서 $(a-${far})$살을 빼는 방법을 두 해에 모두 적용했다.`,
        `합에서 당시 나이 대신 지금 형의 나이를 빼고 그 차인 $${offset}$만 동생의 나이로 썼다.`,
      ),
      mark(
        `$${near}$년 전과 $${far}$년 전의 역할을 달리하여 배수를 적용할 때 동생의 나이를 각각 $${test}$살과 $${young - near}$살로 구하고 ${test < 0 ? "음수인 경우를 제외했다." : test === 0 ? "두 나이가 같아지는 경우를 제외했다." : "두 경우 모두 성립함을 보였다."}`,
        `동생의 지금 나이가 $${young}$살인 경우 $${near}$년 전의 나이 $${young - near}$살을 구했다.`,
        `두 기록 사이의 간격 $${far}-${near}=${far - near}$년을 합을 기록할 때의 동생 나이에 직접 더하거나 빼서 배수를 적용할 날의 나이를 구했다.`,
        `지금 동생의 나이 $${young}$살에 바로 $${multiple}$을 곱하여 지금 형이 $${multiple * young}$살이라고 했다.`,
      ),
      mark(
        `배수를 적용한 날의 나이 차가 그대로임을 이용하고, ${answer}에서 두 기록을 모두 확인했다.`,
        `$${near}$년 전 형의 나이가 $${(young - near) * multiple}$살인 경우를 찾았다.`,
        `배수를 적용한 날부터 지난 햇수만큼 두 사람의 나이를 각각 늘린 뒤, $${old}${shift}=${old + offset}$처럼 합을 다시 비교했다.`,
        `$${near}$년 전 형의 나이 $${old - near}$살에 $${far}$년을 더해 $${old - near + far}$살을 답에 넣었다.`,
      ),
    ],
  };
}

export const birthdays = medium({
  id: "reasoning-m1-equations-birthdays",
  section: "일차방정식의 활용(나이, 과부족, 예금)",
  title: "두 사촌의 생일 기록",
  insight:
    "과거의 두 나이의 합과 현재 형의 나이를 비교해 당시 동생의 나이를 찾는다. 두 해에 기록을 배정할 때마다 배수와 나이 차가 모두 가능한지 확인한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [p, q, m, h, direction] = read(
      content,
      figure,
      /^태어난 해가 다른 두 사촌 형제의 생일이 오늘이다\. \$([1-9]\d?)\$년 전과 \$([1-9]\d?)\$년 전 생일의 나이를 기록했다\. 한 번은 형의 나이가 동생의 \$([2-9])\$배였고, 다른 한 번은 둘의 나이의 합이 지금 형의 나이보다 \$([1-9]\d?)\$살 (많았다|적었다)\. 지금 나이를 동생, 형 순서로 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const early = Number(q),
      late = Number(p),
      factor = Number(m);
    if (early <= late) throw Error("서로 다른 두 해를 확인해야 합니다.");
    const results: number[][] = [];
    // The current younger age cannot exceed two elapsed spans plus the
    // reported difference. The older age is below factor times the younger.
    for (let y = early; y <= 2 * early + Number(h); y++) {
      for (let o = y + 1; o < factor * y; o++) {
        for (const t of [early, late]) {
          const s = t === early ? late : early;
          if (o - t !== factor * (y - t)) continue;
          const sum = y - s + (o - s);
          if ((direction === "많았다" ? sum - o : o - sum) === Number(h))
            results.push([y, o]);
        }
      }
    }
    if (!results.length) throw Error("두 생일의 기록이 맞지 않습니다.");
    return tuples(results);
  },
});
