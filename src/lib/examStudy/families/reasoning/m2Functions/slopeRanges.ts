import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  factor,
  integerAnswers,
  list,
  mark,
  ratio,
  read,
  relation,
  signed,
  slopeSection,
} from "./common";

// A reading is [input, lower endpoint, upper endpoint, inclusion marks].
const readings = [
  [
    [-3, -6, 2, "()"],
    [-2, -1, 8, "(]"],
    [0, -4, 4, "()"],
  ],
  [
    [-3, -8, 2, "()"],
    [-2, 3, 10, "[)"],
    [1, 3, 12, "(]"],
  ],
  [
    [-2, -2, 1, "(]"],
    [-1, 0, 8, "[]"],
    [0, -5, 1, "[)"],
  ],
  [
    [2, -6, 3, "[]"],
    [3, -3, 6, "[)"],
    [5, -8, -2, "(]"],
  ],
  [
    [0, -2, 6, "[]"],
    [1, -3, 3, "(]"],
    [3, 2, 10, "()"],
  ],
  [
    [-5, 2, 11, "[)"],
    [-2, 2, 6, "(]"],
    [-1, -3, 5, "[)"],
  ],
  [
    [-4, -8, 2, "[)"],
    [-2, -8, -4, "(]"],
    [0, -5, 5, "(]"],
  ],
  [
    [-4, -5, 1, "[)"],
    [-3, 2, 11, "()"],
    [-1, 4, 11, "[)"],
  ],
  [
    [-3, 1, 11, "[)"],
    [-1, 2, 11, "()"],
    [1, -8, -1, "(]"],
  ],
  [
    [-2, -6, 5, "[)"],
    [0, 2, 7, "(]"],
    [1, -1, 6, "[]"],
  ],
  [
    [1, -6, 0, "[]"],
    [2, -1, 4, "[]"],
    [5, -4, 2, "[]"],
  ],
  [
    [-3, -3, 4, "()"],
    [-1, -2, 4, "[)"],
    [1, -9, 3, "[]"],
  ],
] as const;
const intro =
  "기울기가 정수인 일차함수 $y=f(x)$가 다음 세 조건을 모두 만족한다";
const ask = "가능한 기울기를 모두 구하고 그 이유를 설명하시오";

function range(
  low: number,
  high: number,
  left: boolean,
  right: boolean,
  variable: string,
) {
  return `${low}${relation(left)}${variable}${relation(right)}${high}`;
}

function make(rows: (typeof readings)[number]): ReasoningCase {
  const [[x, l, h, ends], [y], [z, min, max, tail]] = rows;
  const d = y - x,
    w = z - x;
  const bottom = min - h,
    top = max - l,
    closedLeft = tail[0] === "[" && ends[1] === "]",
    closedRight = tail[1] === "]" && ends[0] === "[";
  const candidates: number[] = [];
  for (let k = Math.ceil(bottom / w); k <= Math.floor(top / w); k++) {
    if (
      !k ||
      (k * w === bottom && !closedLeft) ||
      (k * w === top && !closedRight)
    )
      continue;
    candidates.push(k);
  }
  const steps = [
    `기울기를 $a$로 놓고 $t=f(${x})$로 둔다. 일차함수에서 $x$가 $1$만큼 증가할 때마다 함숫값이 $a$만큼 변한다.`,
    `$${y}-${factor(x)}=${d}$, $${z}-${factor(x)}=${w}$이므로 $f(${y})=t+${coefficient(d)}a$, $f(${z})=t+${w}a$이다.`,
    `처음과 마지막 함숫값의 차 $f(${z})-f(${x})=${w}a$를 이용한다. 작은 쪽 경계는 $${min}-${factor(h)}=${bottom}$이고 큰 쪽 경계는 $${max}-${factor(l)}=${top}$이다.`,
    `양쪽 함숫값이 해당 끝값을 모두 가질 수 있을 때만 등호를 붙인다. 따라서 $${range(bottom, top, closedLeft, closedRight, w + "a")}$이다.`,
    `일차함수의 기울기는 $0$이 될 수 없다. 각 변을 $${w}$로 나눈 뒤 $0$이 아닌 정수만 남기면 후보는 ${list(candidates)}이다.`,
    `처음 조건은 $${range(l, h, ends[0] === "[", ends[1] === "]", "t")}$이다. 나머지 두 조건의 각 변에서 각각 $${coefficient(d)}a$와 $${w}a$를 빼면 이 조건들도 $t$의 범위로 바꿀 수 있다. 세 범위에서 가장 큰 왼쪽 끝과 가장 작은 오른쪽 끝을 비교한다.`,
  ];
  const valid: number[] = [],
    bad: number[] = [];
  for (const a of candidates) {
    const bands = rows.map(([u, lo, hi, e]) => ({
      l: lo - (u - x) * a,
      h: hi - (u - x) * a,
      lc: e[0] === "[",
      hc: e[1] === "]",
    }));
    const low = Math.max(...bands.map((b) => b.l)),
      high = Math.min(...bands.map((b) => b.h));
    const left = bands.every((b) => b.l !== low || b.lc),
      right = bands.every((b) => b.h !== high || b.hc);
    const shifted = bands
      .slice(1)
      .map((b) => `$${range(b.l, b.h, b.lc, b.hc, "t")}$`)
      .join(", ");
    const lead = `$a=${a}$이면 나머지 두 조건은 ${shifted}이다.`;
    if (low > high || (low === high && !(left && right))) {
      steps.push(
        `${lead} $${low}${relation(left)}t$와 $t${relation(right)}${high}$를 동시에 만족할 수 없으므로 제외한다.`,
      );
      bad.push(a);
      continue;
    }
    const twice = left ? 2 * low : right ? 2 * high : 2 * low + 1;
    const values = rows.map(([u]) => ratio(twice + 2 * (u - x) * a, 2));
    const meet =
      low === high
        ? `$t=${low}$ 하나만 가능하다`
        : `세 범위가 겹치는 부분은 $${range(low, high, left, right, "t")}$이다`;
    steps.push(
      `${lead} ${meet}. $t=${values[0]}$일 때 세 함숫값은 차례로 ${list(values)}이다.`,
    );
    valid.push(a);
  }
  const answer = integerAnswers(valid);
  const example = valid[0];
  const shift = rows[1][1] - d * example;
  return {
    parameters: { rows },
    branch:
      valid[0] > 0
        ? "양수만 가능"
        : valid.at(-1)! < 0
          ? "음수만 가능"
          : "두 부호 모두 가능",
    content: `${intro}. ${rows.map(([u, lo, hi, e]) => `$${range(lo, hi, e[0] === "[", e[1] === "]", `f(${u})`)}$`).join(". ")}. ${ask}.`,
    answer,
    steps: [
      ...steps,
      `공통으로 가능한 $t$가 있으면 $f(x)=${x === 0 ? "ax" : `a(x${signed(-x)})`}+t$로 놓아 실제로 세 조건을 모두 만족시킬 수 있다.`,
      `처음과 마지막 조건에서 얻은 후보를 빠짐없이 확인했으므로 가능한 기울기는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$f(${x})=t$일 때 기울기를 이용해 두 함숫값을 $t+${coefficient(d)}a$, $t+${w}a$로 나타냈다.`,
        `$x$가 $${x}$에서 $${z}$까지 변할 때 함숫값이 $${w}a$만큼 변함을 구했다.`,
        `가운데 함숫값을 기준으로 처음과 마지막 함숫값을 각각 기울기와 가로 변화량을 이용해 구했다.`,
        `가로 변화량 $${w}$를 곱하지 않고 처음과 마지막 함숫값의 차를 기울기로 보았다.`,
      ),
      mark(
        `$${range(bottom, top, closedLeft, closedRight, w + "a")}$에서 $0$을 제외한 정수 후보 ${list(candidates)}를 구했다.`,
        `마지막 범위의 작은 끝에서 처음 범위의 큰 끝을 빼 $${bottom}$을 구했다.`,
        `처음 범위 $${range(l, h, ends[0] === "[", ends[1] === "]", "t")}$를 $${w}a$만큼 옮기면 마지막 범위와 겹쳐야 함을 이용했다.`,
        `두 범위의 작은 끝끼리 뺀 $${min - l}$을 차의 작은 끝으로 사용했다.`,
      ),
      mark(
        `각 후보를 세 조건에 적용하고 끝값의 포함 여부까지 확인하여 $a=${bad[0]}$ 등 불가능한 경우를 제외했다.`,
        `$a=${example}$에서 두 번째 조건을 $t$의 범위로 고치고 왼쪽 끝 $${shift}$을 찾았다.`,
        `각 후보에서 세 함숫값의 범위를 같은 입력값에 맞춰 수직선에 표시하고 공통 부분을 확인했다.`,
        `두 번째 조건을 확인하지 않아 $a=${bad[0]}$도 가능하다고 보았다.`,
      ),
      mark(
        `남은 기울기마다 가능한 함숫값을 제시하고 그 값들을 갖는 일차함수를 만들 수 있는 이유를 설명했다.`,
        `기울기가 $${example}$일 때 세 조건을 만족하는 함숫값의 예를 하나 적었다.`,
        `각 기울기에 맞는 $y$절편을 직접 골라 일차식에 $${x}$, $${y}$, $${z}$를 대입하여 검산했다.`,
        `기울기가 정수라는 이유로 함숫값도 모두 정수여야 한다고 단정했다.`,
      ),
    ],
  };
}

export const slopeRanges = advanced({
  id: "reasoning-m2-functions-slope-ranges",
  section: slopeSection,
  title: "세 함숫값의 범위에 맞는 정수 기울기",
  insight:
    "두 입력값으로 기울기 후보를 좁혀도 세 범위를 동시에 만족하는지는 알 수 없다. 한 함숫값을 기준으로 모든 범위를 옮겨 끝점의 포함 여부까지 비교해야 한다.",
  cases: readings.map(make),
  solve(content, figure) {
    const band =
      /\$(0|-?[1-9]\d?)(<|\\le )f\((0|-?[1-9]\d?)\)(<|\\le )(0|-?[1-9]\d?)\$/;
    const rows = read(content, figure, intro, band, band, band, ask)
      .slice(1, 4)
      .map(([lo, left, x, right, hi]) => ({
        x: Number(x),
        low: Number(lo),
        high: Number(hi),
        left,
        right,
      }));
    if (rows.some((r, i) => r.low >= r.high || (i > 0 && r.x <= rows[i - 1].x)))
      throw Error("입력의 순서와 범위를 확인하세요.");
    // For integer slopes, translating any band back to the middle input
    // preserves integral endpoints. A nonempty intersection therefore
    // contains an integer or a half-integer, even for strict endpoints.
    const bound =
      Math.max(...rows.map((r) => r.high)) -
      Math.min(...rows.map((r) => r.low));
    const middle = rows[1],
      valid: number[] = [];
    for (let k = -bound; k <= bound; k++) {
      if (!k) continue;
      for (let v = 2 * middle.low; v <= 2 * middle.high; v++) {
        if (
          rows.every((r) => {
            const y = v + 2 * k * (r.x - middle.x);
            return (
              y >= 2 * r.low + Number(r.left === "<") &&
              y <= 2 * r.high - Number(r.right === "<")
            );
          })
        ) {
          valid.push(k);
          break;
        }
      }
    }
    return integerAnswers(valid);
  },
});
