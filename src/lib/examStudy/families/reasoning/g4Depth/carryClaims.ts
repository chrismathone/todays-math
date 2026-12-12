import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  multiplication,
  nonempty,
  numbers,
  range,
  read,
  times,
} from "./shared";

type Claim = readonly [
  first: string,
  second: string,
  column: 100 | 1000,
  always: boolean,
];

// A digit is missing from one of three positions. Among pairs summing to nine
// there are both true and false instances of each child's assertion.
const claims: readonly Claim[] = [
  ["1?8", "76", 100, false],
  ["8?6", "97", 100, true],
  ["2?3", "47", 1000, false],
  ["7?1", "27", 1000, true],
  ["15?", "45", 100, false],
  ["66?", "48", 100, true],
  ["85?", "94", 1000, false],
  ["12?", "82", 1000, true],
  ["485", "3?", 100, false],
  ["493", "7?", 100, true],
  ["189", "5?", 1000, false],
  ["271", "3?", 1000, true],
];

function make([first, second, column, always]: Claim): ReasoningCase {
  const place = column === 100 ? "백" : "천",
    next = column === 100 ? "천" : "만";
  const expression = `$${first}\\times${second}$`.replace("?", "\\square");
  const initial = Number(first.replace("?", "0")),
    factor = Number(second.replace("?", "0"));
  const units = factor % 10,
    tens = factor - units;
  const jump = first.at(1) === "?" ? 10 : first.endsWith("?") ? 1 : 0;
  const rise = jump ? jump * units : initial;
  const rows = range(0, 9).map((d) => {
    const one = initial * units + d * rise;
    const ten = initial * tens + d * jump * tens;
    const left = Math.floor(one / column) % 10,
      right = Math.floor(ten / column) % 10;
    const lower = (one % column) + (ten % column);
    return { d, one, ten, left, right, lower, fromBelow: lower >= column };
  });
  const nines = rows.filter((r) => r.left + r.right === 9);
  const hits = nines.filter((r) => r.fromBelow !== always);
  const fits = nines.find((r) => r.fromBelow === always);
  if (!fits || hits.length < 2)
    throw new Error("두 종류의 받아올림 사례가 필요합니다.");
  const answer = numbers(hits.map((r) => r.d));
  const sample = hits[0];
  const addition = always ? "반드시 1을 올린다" : "절대로 1을 올리지 않는다";
  return {
    parameters: { first, second, column, always },
    branch: always ? "false-carry" : "missed-carry",
    content: `${expression}의 두 부분 곱을 자리에 맞춰 더합니다. 한 학생이 “${place}의 자리에서 두 줄의 숫자만 더해 9가 되면 ${next}의 자리로 ${addition}.”라고 했습니다. 이 말이 틀렸음을 보여 주는 $\\square$ 안의 숫자를 모두 찾고 그 까닭을 설명하세요.`,
    answer,
    steps: [
      `두 숫자의 합이 9이면 그 자리에서 더할 수 있는 것은 아래 자리에서 올라오는 1뿐이다. 이 1이 있으면 $9+1=10$이 되고 없으면 그대로 9이다. 따라서 두 숫자의 합이 9인 경우를 먼저 모은 뒤 아래 자리의 계산을 살핀다.`,
      `빈칸을 0으로 놓으면 일의 자리 쪽 부분 곱은 ${times(initial, units)}, 몇십 쪽 부분 곱은 ${times(initial, tens)}이다. 몇십을 곱한 결과는 이미 끝에 0이 있으므로 그대로 자리를 맞춘다.`,
      jump
        ? `빈칸의 숫자가 1 커지면 앞의 수가 ${jump}만큼 커진다. 그러므로 두 줄은 각각 ${times(jump, units)}, ${times(jump, tens)}만큼씩 커진다.`
        : `빈칸의 숫자만 1씩 커지면 일의 자리 쪽은 ${initial}만큼씩 커진다. 몇십 쪽은 ${tens}을 곱한 줄이므로 ${initial * tens}으로 일정하다.`,
      `빈칸의 숫자가 0부터 9까지일 때 일의 자리 쪽의 수는 차례로 ${numbers(rows.map((r) => r.one))}이다.${jump ? ` 같은 순서로 몇십 쪽의 수는 ${numbers(rows.map((r) => r.ten))}이다.` : ""}`,
      `두 줄에서 ${place}의 자리 숫자끼리 더한 값은 차례로 ${rows.map(({ left, right }) => `$${left}+${right}=${left + right}$`).join(", ")}이다. 합이 9인 경우는 빈칸이 ${numbers(nines.map((r) => r.d))}일 때뿐이다.`,
      `${place}의 자리보다 아래에 있는 부분끼리 더해서 ${column}이 되거나 그보다 크면 ${place}의 자리로 1이 올라온다.`,
      ...nines.map(
        ({ d, one, ten, lower, fromBelow }) =>
          `빈칸이 ${d}이면 $${one % column}+${ten % column}=${lower}$${fromBelow ? `이므로 ${place}의 자리에는 1이 올라오고 $9+1=10$이 되어 ${next}의 자리로 1을 올린다.` : `으로 ${column}보다 작다. ${place}의 자리에는 올라오는 수가 없어 ${next}의 자리로 올리지 않는다.`}`,
      ),
      `빈칸이 ${fits.d}일 때는 학생의 말과 맞는다. 두 숫자의 합이 9인데도 ${next}의 자리로 ${always ? "올리지 않는" : "올리는"} 경우만 학생의 말과 다르다. 따라서 찾는 숫자는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `빈칸이 0일 때의 두 부분 곱 ${initial * units}, ${initial * tens}에서 시작해 1씩 바꿀 때 두 줄의 변화량 ${rise}, ${jump * tens}을 각각 구한다.`,
        partial: `${times(initial, units)}과 ${times(initial, tens)}을 구했지만 빈칸을 바꾼 경우를 잇지 못한다.`,
        alternative: `0부터 9까지 직접 넣어 세로셈을 하고 ${sample.one}과 ${sample.ten}처럼 몇십 쪽의 끝에 0을 써서 정렬한다.`,
        error: `${sample.ten}이 들어갈 줄을 ${sample.ten / 10}으로 놓고 두 줄의 일의 자리를 맞춘다.`,
      },
      {
        full: `${place}의 자리 숫자 두 개의 합이 9인 ${numbers(nines.map((r) => r.d))}을 모두 가려낸다.`,
        partial: `빈칸이 ${sample.d}이면 ${place}의 자리에서 $${sample.left}+${sample.right}=9$임을 찾는다.`,
        alternative: `한쪽 줄의 ${place}의 자리 숫자를 9에서 빼고 다른 쪽 숫자가 그 답과 같은지 대조한다.`,
        error: `${sample.d}을 넣어 얻은 곱의 ${place}의 자리 숫자만 보고 아래에서 올라오는 수를 따로 살피지 않는다.`,
      },
      {
        full: `아래 부분의 합을 ${column}과 비교해 ${answer}만 학생의 말과 어긋나는 까닭을 설명한다.`,
        partial: `${sample.d}에서 아래 부분의 합 ${sample.lower}을 구해 받아올림을 판단한다.`,
        alternative: `${numbers(nines.map((r) => r.d))} 각각에서 일의 자리부터 한 자리씩 더해 ${next}의 자리로 올리는 수를 기록한다.`,
        error: `${fits.d}에서 두 숫자의 합이 9라는 이유만으로 학생의 말이 틀렸다고 한다.`,
      },
    ],
  };
}

export const carryClaims: ReasoningFamily = {
  id: "reasoning-g4-carry-claims",
  grade: "초4",
  section: multiplication,
  title: "두 줄의 숫자만 보고 한 받아올림 예측",
  difficulty: "심화상",
  insight:
    "같은 자리 두 숫자의 합이 아홉인 경우에도 낮은 자리에서 시작된 받아올림이 이어지는지가 다르다. 주장이 맞는 경우와 틀리는 경우를 구분해야 한다.",
  cases: claims.map(make),
  solve(content, figure) {
    const [first, second, place, next, claim] = read(
      content,
      figure,
      /^\$([1-9](?:\d|\\square){2})\\times([1-9](?:\d|\\square))\$의 두 부분 곱을 자리에 맞춰 더합니다\. 한 학생이 “(백|천)의 자리에서 두 줄의 숫자만 더해 \$9\$가 되면 (천|만)의 자리로 (반드시 \$1\$을 올린다|절대로 \$1\$을 올리지 않는다)\.”라고 했습니다\. 이 말이 틀렸음을 보여 주는 \$\\square\$ 안의 숫자를 모두 찾고 그 까닭을 설명하세요\.$/,
    );
    if (
      (first + second).split("\\square").length !== 2 ||
      next !== (place === "백" ? "천" : "만")
    )
      throw new Error("빈칸이나 받아올림 자리를 확인하세요.");
    // Work up through the columns of an actual long addition. Do not use
    // the generator's increments or its lower-block sum shortcut.
    const found: number[] = [];
    for (let d = 0; d <= 9; d++) {
      const left = Number(first.replace("\\square", String(d)));
      const right = Number(second.replace("\\square", String(d)));
      let units = left * (right % 10),
        tens = left * right - units,
        carry = 0;
      for (let k = 1; k <= 1000; k *= 10) {
        const pair = (units % 10) + (tens % 10);
        carry = Math.floor((pair + carry) / 10);
        if (
          k === (place === "백" ? 100 : 1000) &&
          pair === 9 &&
          Boolean(carry) !== claim.startsWith("반드시")
        )
          found.push(d);
        units = Math.floor(units / 10);
        tens = Math.floor(tens / 10);
      }
    }
    return numbers(nonempty(found));
  },
};
