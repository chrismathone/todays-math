import type { ReasoningCase } from "../types";
import { mark, medium, read } from "./shared";

// Number of diagonals crossing the cut, then a separate observation
// that disambiguates the different factor pairs.
const givens = [
  [6, "한 꼭짓점", 4],
  [9, "한 꼭짓점", 5],
  [8, "한 꼭짓점", 8],
  [24, "한 꼭짓점", 9],
  [4, "끝점 공유", 4],
  [10, "끝점 공유", 10],
  [6, "끝점 공유", 10],
  [20, "끝점 공유", 14],
  [8, "조각의 차", 2],
  [12, "조각의 차", 1],
  [16, "조각의 차", 6],
  [15, "조각의 차", 2],
] as const;

const note = {
  "한 꼭짓점": "원래 다각형의 한 꼭짓점에서 그을 수 있는 대각선은",
  "끝점 공유": "빨간 대각선과 한 끝점을 공유하는 다른 대각선은 모두",
  "조각의 차":
    "빨간 대각선으로 나눈 두 다각형을 비교하면 한 꼭짓점에서 그을 수 있는 대각선 수의 차는",
};

function make([
  crossings,
  condition,
  observed,
]: (typeof givens)[number]): ReasoningCase {
  const pairs = [];
  const divisions: string[] = [];
  let stop = 1;
  while (stop * stop <= crossings) {
    const a = stop++,
      b = Math.floor(crossings / a);
    if (crossings % a) {
      divisions.push(`$${crossings}=${a}\\times ${b}+${crossings % a}$`);
      continue;
    }
    const n = a + b + 2;
    const value =
      condition === "한 꼭짓점"
        ? n - 3
        : condition === "끝점 공유"
          ? 2 * (n - 4)
          : b - a;
    pairs.push({ a, b, n, value, pair: `$(${a}, ${b})$` });
  }
  const good = pairs.filter((p) => p.value === observed),
    bad = pairs.find((p) => p.value !== observed);
  if (good.length !== 1 || !bad)
    throw new Error("추가 관찰로 후보 하나만 남아야 합니다.");
  const { a, b, n, pair } = good[0];
  const sum = a + b;
  const separation = condition === "조각의 차";
  const rule =
    condition === "한 꼭짓점"
      ? `한 꼭짓점에서는 자기 자신과 이웃한 두 점을 빼고 대각선을 그을 수 있다. 원래 꼭짓점 수는 $${observed}+3=${n}$이고, 두 끝점을 뺀 양쪽의 꼭짓점 수의 합은 $${n}-2=${sum}$이다.`
      : condition === "끝점 공유"
        ? `빨간 대각선의 두 끝점에서 그을 수 있는 다른 대각선 수는 같고, 양쪽에서 함께 세는 다른 대각선은 없다. 한 끝점마다 $${observed}\\div 2=${observed / 2}$개이다. 빨간 대각선 하나와 자기 자신, 이웃한 두 점까지 더하면 원래 꼭짓점 수는 $${observed / 2}+1+3=${n}$이다. 따라서 두 끝점을 뺀 양쪽의 합은 $${n}-2=${sum}$이다.`
        : `두 조각의 꼭짓점 수는 각 쪽의 꼭짓점 수에 빨간 대각선의 두 끝점을 더한 값이다. 한 꼭짓점에서 그을 수 있는 대각선 수는 여기에서 자기 자신과 이웃한 두 점을 뺀 값이다. 양쪽에 똑같이 $2$를 더하고 $3$을 빼므로 두 수의 차는 그대로 $${observed}$이다.`;
  const compare = pairs
    .map(({ a: x, b: y }) =>
      separation ? `$${y}-${x}=${y - x}$` : `$${x}+${y}=${x + y}$`,
    )
    .join(", ");
  const check =
    condition === "한 꼭짓점"
      ? `원래 다각형의 한 꼭짓점에서 그을 수 있는 대각선은 $${n}-3=${observed}$개이다.`
      : condition === "끝점 공유"
        ? `빨간 대각선과 한 끝점만 공유하는 다른 대각선도 $(${n}-3-1)\\times 2=${observed}$개이다.`
        : `두 조각의 한 꼭짓점에서 그을 수 있는 대각선은 각각 $${a + 2}-3=${a - 1}$개와 $${b + 2}-3=${b - 1}$개이므로 차는 $${b - 1}-${a - 1}=${observed}$개이다.`;
  const answer = `원래 $${n}$개, 두 조각은 각각 $${a + 2}$개와 $${b + 2}$개`;
  return {
    parameters: { crossings, condition, observed },
    branch: {
      "한 꼭짓점": "한 꼭짓점에서 전체 수 복원",
      "끝점 공유": "두 끝점에 닿는 대각선을 나눠 셈",
      "조각의 차": "조각이 나뉘어도 같은 차",
    }[condition],
    content: `볼록다각형에 대각선 하나를 빨간색으로 그었다. 빨간 대각선의 양 끝점을 제외한 부분과 만나는 다른 대각선은 $${crossings}$개이다. 같은 점에서 만나도 대각선마다 따로 센다. ${note[condition]} $${observed}$개이다.\n\n두 조각의 순서는 구별하지 않는다. 원래 다각형의 꼭짓점 수와 빨간 대각선으로 나눈 두 다각형의 꼭짓점 수를 구하고, 두 조건을 모두 만족하는 답이 하나뿐인 이유를 설명하시오.`,
    answer,
    steps: [
      `빨간 대각선의 두 끝점을 빼면 나머지 꼭짓점은 대각선의 양쪽으로 나뉜다. 두 끝점은 이웃하지 않으므로 양쪽에 꼭짓점이 적어도 하나씩 있다.`,
      `서로 다른 쪽에서 한 점씩 고르면 두 점은 이웃하지 않는다. 볼록다각형에서 두 점을 이은 선분은 다각형 안에 있으므로 빨간 대각선을 가로지른다. 같은 쪽의 두 점을 잇거나 빨간 대각선의 끝점에서 출발하면 안쪽에서 만나지 않는다.`,
      `한쪽의 각 꼭짓점에서 반대쪽 꼭짓점 수만큼씩 대각선을 그을 수 있고 이렇게 세면 중복이 없다. 따라서 두 쪽의 꼭짓점 수를 곱하면 $${crossings}$이다.`,
      `두 수가 모두 $${stop}$ 이상이면 $${stop}\\times ${stop}=${stop * stop}>${crossings}$이다. 작은 수는 $1$부터 $${stop - 1}$까지 확인하면 된다. ${divisions.length ? `${divisions.join(", ")}에서처럼 나누어떨어지지 않는 경우를 빼면` : "이 범위에서"} 가능한 짝은 ${pairs.map((p) => p.pair).join(", ")}이다.`,
      rule,
      `앞의 짝에서 차례로 ${separation ? "큰 수에서 작은 수를 빼면" : "두 수를 더하면"} ${compare}이다. 따라서 ${separation ? "차가" : "합이"} $${separation ? observed : sum}$인 ${pair}만 남는다.`,
      `두 끝점은 원래 다각형에서는 한 번씩, 나눈 두 조각에서는 각 조각에 모두 들어간다. 원래 꼭짓점은 $${a}+${b}+2=${n}$개이고 두 조각의 꼭짓점은 각각 $${a}+2=${a + 2}$개와 $${b}+2=${b + 2}$개이다.`,
      `실제로 한 꼭짓점에서 둘레를 따라 꼭짓점 $${a}$개를 건너뛰고 다음 꼭짓점과 이으면 반대쪽에는 $${n}-2-${a}=${b}$개가 남는다. 가로지르는 대각선은 $${a}\\times ${b}=${crossings}$개이다. ${check} 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `빨간 대각선의 양쪽에서 한 점씩 고르는 경우와 가로지르는 대각선이 하나씩 짝지어져 두 수의 곱이 $${crossings}$임을 설명했다.`,
        `두 끝점을 제외하고 서로 다른 쪽의 꼭짓점을 이어야 함을 보였다.`,
        `한쪽의 각 점마다 반대쪽에 연결할 점들을 표에 적어 총 $${crossings}$개가 되는 까닭을 밝혔다.`,
        `같은 점에서 만나는 여러 대각선을 한 개로 세어 $${crossings}$를 교점의 개수로 보았다.`,
      ),
      mark(
        `${note[condition]} $${observed}$개라는 조건으로 두 수의 ${separation ? "차가" : "합이"} $${separation ? observed : sum}$임을 구했다.`,
        `각 다각형에서 한 꼭짓점에 이을 수 없는 꼭짓점이 자신을 포함해 $3$개임을 밝혔다.`,
        `두 쪽의 점 수를 따로 적고, 빨간 대각선의 끝점에서 실제로 그을 수 있는 선만 세어 $${observed}$개 조건을 확인했다.`,
        condition === "끝점 공유"
          ? "빨간 대각선 자체를 끝점마다 한 번씩 더 셌다."
          : separation
            ? "두 조각의 꼭짓점 수의 차에서 다시 두 끝점을 뺐다."
            : "한 꼭짓점에서 자기 자신은 빼고 이웃한 두 점까지 대각선으로 이었다.",
      ),
      mark(
        `곱이 $${crossings}$인 모든 짝을 비교하고 ${pair}만 가능함을 보인 뒤 두 끝점을 양쪽에 포함해 검산했다.`,
        `곱이 맞는 ${pair}와 ${bad.pair}를 후보로 찾았다.`,
        `두 수의 ${separation ? "차" : "합"} 조건을 먼저 쓰고 한쪽 점 수를 하나씩 늘리면서 곱이 $${crossings}$이 되는 경우를 모두 조사했다.`,
        `${bad.pair}도 곱이 맞는다는 이유만으로 남겼다.`,
      ),
    ],
  };
}

export const crossingCut = medium({
  id: "reasoning-m1-crossing-cut",
  section: "다각형",
  title: "한 대각선을 가로지르는 선과 두 조각의 꼭짓점",
  insight:
    "교차하는 대각선을 양쪽의 꼭짓점 짝으로 바꾸고, 끝점에서 나온 대각선에 관한 정보로 가능한 짝을 가려낸다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [count, note, raw] = read(
      content,
      figure,
      /^볼록다각형에 대각선 하나를 빨간색으로 그었다\. 빨간 대각선의 양 끝점을 제외한 부분과 만나는 다른 대각선은 \$([1-9]\d?)\$개이다\. 같은 점에서 만나도 대각선마다 따로 센다\. (원래 다각형의 한 꼭짓점에서 그을 수 있는 대각선은|빨간 대각선과 한 끝점을 공유하는 다른 대각선은 모두|빨간 대각선으로 나눈 두 다각형을 비교하면 한 꼭짓점에서 그을 수 있는 대각선 수의 차는) \$([1-9]\d?)\$개이다\.\n\n두 조각의 순서는 구별하지 않는다\. 원래 다각형의 꼭짓점 수와 빨간 대각선으로 나눈 두 다각형의 꼭짓점 수를 구하고, 두 조건을 모두 만족하는 답이 하나뿐인 이유를 설명하시오\.$/,
    );
    const wanted = Number(count),
      value = Number(raw);
    const answers = [];
    // Every non-endpoint belongs to at least one crossing. Number the
    // vertices cyclically, fix one end at zero and use the shorter arc.
    const fromZero = (size: number) => {
      let total = 0;
      for (let i = 1; i < size; i++) if (i !== 1 && i !== size - 1) total++;
      return total;
    };
    for (let size = 4; size <= 2 * wanted + 2; size++) {
      if (note.startsWith("원래") && fromZero(size) !== value) continue;
      for (let end = 2; end * 2 <= size; end++) {
        const left = end + 1,
          right = size - end + 1;
        if (note.endsWith("차는") && fromZero(right) - fromZero(left) !== value)
          continue;
        let crossing = 0,
          sharing = 0;
        for (let a = 0; a < size && crossing <= wanted; a++)
          for (let b = a + 2; b < size; b++) {
            if (!a && (b === size - 1 || b === end)) continue;
            if (!a || a === end || b === end) sharing++;
            else if (a < end && b > end) crossing++;
          }
        if (crossing !== wanted || (note.endsWith("모두") && sharing !== value))
          continue;
        answers.push(
          `원래 $${size}$개, 두 조각은 각각 $${left}$개와 $${right}$개`,
        );
      }
    }
    if (answers.length !== 1)
      throw new Error("대각선 조건으로 두 조각이 결정되지 않습니다.");
    return answers[0];
  },
});
