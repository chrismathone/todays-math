import { advanced } from "../m1Bridge/advanced";
import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const signed = (value: number) => (value < 0 ? `${value}` : `+${value}`);
const linear = (coefficient: number, constant: number) =>
  `${coefficient === -1 ? "-" : coefficient}x${signed(constant)}`;

function make(
  t: number,
  h: number,
  a: number,
  gap: number,
  last: number,
): ReasoningCase {
  const u = t + 1;
  const v = t - 1;
  const b = a + 2 * gap;
  const forms = [
    linear(a, h - a * t),
    linear(b, h - b * t),
    linear(-1, h + gap + t),
  ];
  const atU = [h + a, h + b, h + gap - 1];
  const atV = [h - a, h - b, h + gap + 1];
  const base = h + gap;
  const changes = atU.map((value) => value - base);
  const options = changes.map((change) => linear(change, base - change * t));
  const readings = changes.map((change) => base - change);
  const answer = `$${options[last]}$`;
  return {
    parameters: { t, h, a, gap, last },
    branch:
      last === 0
        ? "마지막 기록에서 값이 같은 짝이 없음"
        : "마지막 기록에서 값이 같은 짝이 하나",
    content: `네 식을 가, 나, 다, 라라 한다. 가는 $${forms[0]}$, 나는 $${forms[1]}$, 다는 $${forms[2]}$이고, 라는 정수 계수와 정수 상수항을 가진 일차식이다. 라는 가, 나, 다 중 어느 식과도 모든 $x$에서 값이 같지는 않다. 같은 $x$를 넣어 값이 같은 두 식을 한 짝으로 센다. 순서만 바꾼 짝은 한 번만 세고, 세 식의 값이 모두 같으면 그중 두 식을 고른 세 짝을 모두 센다. $x=${t},\\ ${u},\\ ${v}$에서 각각 $2,\\ 1,\\ ${last}$짝을 셌을 때, 라의 식을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$x=${t}$에서 가와 나의 값은 모두 $${h}$이고, 다의 값은 $${base}$이다. 가와 나가 이미 한 짝이다. 라의 값이 $${h}$이면 가, 나, 라의 세 짝이 생기고, 두 값과 모두 다르면 기존 한 짝만 남는다. 두 짝을 만들려면 라는 다와만 값이 같아야 하므로 라의 값은 $${base}$이다.`,
      `$x=${u}$에서 가, 나, 다의 값은 각각 ${list(atU)}로 모두 다르다. 값이 같은 짝이 하나이므로 라의 값은 이 셋 중 하나이다.`,
      `라가 $mx+n$일 때 $x$가 $${t}$에서 $${u}$로 $1$만큼 커지면 식의 값은 $m$만큼 바뀐다. 따라서 가능한 계수는 ${changes.map((change, i) => `$${atU[i]}-${base}=${change}$`).join(", ")}이다. 각 계수에 대해 $x=${t}$에서 $${base}$가 되려면 상수항이 $${base}-m\\times(${t})$여야 한다. 가능한 식은 각각 $${options[0]}$, $${options[1]}$, $${options[2]}$이다.`,
      `마지막 후보 $${options[2]}$는 다와 계수 및 상수항이 각각 같아 어떤 $x$에서도 값이 같으므로 제외한다. $x=${v}$에서 가, 나, 다의 값은 각각 ${list(atV)}이고, 남은 두 후보의 값은 각각 ${list(readings.slice(0, 2))}이다. $${readings[0]}$은 어느 값과도 같지 않아 짝이 없고, $${readings[1]}$은 가의 값과만 같아 한 짝을 만든다.`,
      `따라서 라는 ${answer}이다. 이 식을 사용하면 $x=${t}$에서 가와 나, 다와 라가 각각 짝을 이루고 $x=${u}$에서 ${last === 0 ? "가" : "나"}와 라만 짝을 이룬다. $x=${v}$에서는 ${last === 0 ? "값이 같은 짝이 없다" : "가와 라만 짝을 이룬다"}.`,
    ],
    methods: [
      mark(
        `$x=${t}$에서 라가 가와 같으면 세 짝이 되고 다와 같으면 두 짝이 됨을 비교하여 라의 값 $${base}$를 정했다.`,
        `가와 나가 이미 값이 같은 한 짝임을 확인했다.`,
        "라가 취할 수 있는 세 경우를 실제 짝 이름으로 모두 적었다.",
        "가, 나, 라 세 식의 값이 같을 때 한 짝만 더 센다.",
      ),
      mark(
        `$x=${u}$에서 서로 다른 세 값 ${list(atU)}를 구하고 라의 값이 그중 하나여야 함을 설명했다.`,
        "가, 나, 다 중 두 식 이상의 값을 바르게 구했다.",
        "가, 나, 다 사이에 같은 값이 없어 라가 반드시 유일한 짝에 들어간다고 설명했다.",
        "라가 맞출 식이 앞선 기록과 같아야 한다고 생각해 다만 남겼다.",
      ),
      mark(
        `두 입력에서 식의 값이 달라지는 양으로 계수를 정하고 $x=${t}$의 값을 이용하여 세 후보 $${options[0]}$, $${options[1]}$, $${options[2]}$를 모두 구했다.`,
        "두 입력의 차가 $1$임을 이용해 한 후보의 계수를 바르게 구했다.",
        "알려진 식에 계수의 차에 해당하는 일차식을 더해 같은 두 대입값을 만드는 후보를 구했다.",
        "두 번째 기록에서 라가 될 수 있는 식을 가, 나, 다 자체로 제한했다.",
      ),
      mark(
        `다와 모든 입력에서 같은 후보를 제외하고, 남은 후보에서 $x=${v}$일 때 각각 짝이 $0$개와 $1$개임을 확인했다.`,
        "상수항과 계수가 같은 후보를 제외하거나, 남은 후보 중 하나의 마지막 짝 수를 바르게 계산했다.",
        "남은 각 후보와 알려진 세 식의 마지막 입력에서 좌변과 우변이 같은 쌍을 표시했다.",
        "마지막 기록에서 라의 값이 아닌, 처음 기록의 라의 값으로 비교했다.",
      ),
    ],
  };
}

export const equalPairs = advanced({
  id: "reasoning-m1-phase2-equal-pairs",
  section: "방정식과 그 해",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3", "m1-03-02-c3"],
  title: "값이 같은 등식의 짝 수로 가려진 식 복원하기",
  insight:
    "이미 같은 값을 내는 두 식에 가려진 식을 붙일 때 짝이 몇 개 늘어나는지 판별한다. 세 입력에서 서로 다른 등식의 참인 개수를 연결해 후보를 만들고, 항등식인 후보와 기록을 어기는 후보를 가려야 한다.",
  cases: [-3, -1, 2, 4].flatMap((t) =>
    [17, 23].flatMap((h) =>
      [2, 3, 4].flatMap((gap) =>
        [0, 1].map((last) => make(t, h, gap + 2, gap, last)),
      ),
    ),
  ),
  solve(content, figure) {
    const captured = read(
      content,
      figure,
      /^네 식을 가, 나, 다, 라라 한다\. 가는 \$(\d+)x([+-]\d+)\$, 나는 \$(\d+)x([+-]\d+)\$, 다는 \$-x([+-]\d+)\$이고, 라는 정수 계수와 정수 상수항을 가진 일차식이다\. 라는 가, 나, 다 중 어느 식과도 모든 \$x\$에서 값이 같지는 않다\. 같은 \$x\$를 넣어 값이 같은 두 식을 한 짝으로 센다\. 순서만 바꾼 짝은 한 번만 세고, 세 식의 값이 모두 같으면 그중 두 식을 고른 세 짝을 모두 센다\. \$x=(-?\d+),\\ (-?\d+),\\ (-?\d+)\$에서 각각 \$2,\\ 1,\\ ([01])\$짝을 셌을 때, 라의 식을 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const [a, ac, b, bc, cc, t, u, v, last] = captured;
    const known = [
      [a, ac],
      [b, bc],
      [-1, cc],
    ];
    const found: string[] = [];
    if (t === u) throw Error("서로 다른 입력이 필요합니다.");
    // Known-only counts are 1 and 0, strictly less than the observed counts.
    // The hidden reading must therefore equal a known reading at both inputs.
    const knownAt = (x: number) => known.map(([m, n]) => m * x + n);
    const valuesT = knownAt(t);
    const valuesU = knownAt(u);
    if (new Set(valuesT).size !== 2 || new Set(valuesU).size !== 3)
      throw Error("기록과 주어진 식이 맞지 않습니다.");
    for (const first of new Set(valuesT)) {
      for (const second of valuesU) {
        const m = (second - first) / (u - t);
        const n = first - m * t;
        if (
          !m ||
          !Number.isInteger(m) ||
          known.some(([k, c]) => k === m && c === n)
        )
          continue;
        const matches = [t, u, v].map((x) => {
          const values = [...knownAt(x), m * x + n];
          return values.reduce(
            (total, value, i) =>
              total +
              values.slice(i + 1).filter((other) => other === value).length,
            0,
          );
        });
        if (matches[0] === 2 && matches[1] === 1 && matches[2] === last)
          found.push(`$${linear(m, n)}$`);
      }
    }
    if (found.length !== 1) throw Error("조건에 맞는 식이 하나가 아닙니다.");
    return found[0];
  },
});
