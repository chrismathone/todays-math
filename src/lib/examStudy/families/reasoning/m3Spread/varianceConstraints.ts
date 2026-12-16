import assert from "node:assert/strict";
import type { ReasoningCase } from "../types";
import { fraction } from "../middle/shared";
import { layer, mark, prompt, samples } from "../m3Layers/shared";

const m = String.raw;
const totalOf = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0);

const frequencyQuestion = prompt(
  `점수 $#, #, #, #, #$점의 도수는 각각 $#, x, y, z, #$이고, $x, y, z$는 모두 양의 정수이다. 전체는 $#$명이고 평균과 유일한 최빈값은 모두 $#$점이다. 분산을 소수 첫째 자리에서 반올림하면 $#$이다. 세 도수 $x, y, z$와 반올림하기 전의 분산을 구하고, 가능한 답이 하나뿐인 까닭을 설명하시오.`,
);

function frequencyAnswer(x: number, y: number, z: number, variance: string) {
  return `세 도수는 $(x,y,z)=(${x},${y},${z})$이고 반올림하기 전 분산은 $${variance}$이다.`;
}

function checkFrequency(text: string, figure?: Record<string, unknown>) {
  const [a, b, c, d, e, left, right, size, mean, rounded] =
    frequencyQuestion.read(text, figure);
  const scores = [a, b, c, d, e];
  assert(
    c === mean && scores.every((score, i) => i === 0 || scores[i - 1] < score),
  );
  const matches = [];
  for (let x = 1; x < size - left - right; x++) {
    for (let y = 1; y < size - left - right - x; y++) {
      const z = size - left - right - x - y;
      if (y <= Math.max(left, right, x, z)) continue;
      const frequencies = [left, x, y, z, right];
      if (
        totalOf(scores.map((score, i) => score * frequencies[i])) !==
        size * mean
      )
        continue;
      const squared = totalOf(
        scores.map((score, i) => (score - mean) ** 2 * frequencies[i]),
      );
      if (
        size * (2 * rounded - 1) <= 2 * squared &&
        2 * squared < size * (2 * rounded + 1)
      ) {
        matches.push({ x, y, z, squared });
      }
    }
  }
  assert(matches.length === 1);
  const [{ x, y, z, squared }] = matches;
  const variance = fraction(squared, size);
  return {
    answer: frequencyAnswer(x, y, z, variance),
    facts: [[`z=x+${z - x}`], [`(${x},${y},${z})`, variance]],
  };
}

function frequencyCase(
  left: number,
  right: number,
  middle: number,
  gap: number,
): ReasoningCase | undefined {
  const excess = 2 * (left - right);
  const size = middle + left + right;
  // Enforce y > z and y > the larger of the two known frequencies.
  const x = Math.min(
    Math.floor((middle - 2 * excess - 1) / 3),
    Math.floor((middle - excess - left - 1) / 2),
  );
  if (x < 2) return;
  const y = middle - 2 * x - excess;
  const z = x + excess;
  const squared = (candidate: number) =>
    gap ** 2 * (4 * (left + right) + 2 * candidate + excess);
  const rounded = Math.floor((2 * squared(x) + size) / (2 * size));
  const lower = size * (2 * rounded - 1);
  const upper = size * (2 * rounded + 1);
  const constant = 2 * squared(0);
  const coefficient = 4 * gap ** 2;
  const candidates = [];
  for (let candidate = 1; 2 * candidate + excess < middle; candidate++) {
    const twice = 2 * squared(candidate);
    if (lower <= twice && twice < upper) candidates.push(candidate);
  }
  // Rounding leaves multiple tables and the mode picks one.
  if (candidates[0] !== x || candidates.length < 2 || candidates.length > 3)
    return;

  const mean = 10 + left + gap;
  const scores = [-2, -1, 0, 1, 2].map((step) => mean + step * gap);
  const variance = fraction(squared(x), size);
  const answer = frequencyAnswer(x, y, z, variance);
  return {
    parameters: { scores, left, right, size, rounded },
    branch:
      2 * squared(x) === lower
        ? "반올림 하한 포함"
        : `반올림 구간에 정수 도수 ${candidates.length}가지`,
    content: frequencyQuestion.print(
      ...scores,
      left,
      right,
      size,
      mean,
      rounded,
    ),
    answer,
    steps: [
      m`평균이 $${mean}$점이므로 편차의 합은 $0$이다. 양 끝 점수의 편차까지 더하면 $-2\cdot${gap}\cdot${left}-${gap}x+${gap}z+2\cdot${gap}\cdot${right}=0$이다. 따라서 $z=x+${excess}$이다. 전체 도수에서 양 끝의 도수를 빼면 $x+y+z=${middle}$이므로 $y=${middle - excess}-2x$이다.`,
      m`편차의 제곱에 도수를 곱하여 더한 값은 $${gap}^2\{4(${left}+${right})+x+z\}=${squared(0)}+${2 * gap ** 2}x$이다. 분산은 이 값을 $${size}$로 나눈 값이다. 분산을 $v$라 하면 반올림하여 $${rounded}$가 되는 범위는 $${rounded - 0.5}\le v<${rounded + 0.5}$이다. 아래 경계는 반올림하면 $${rounded}$가 되고 위 경계는 $${rounded + 1}$이 되기 때문이다.`,
      m`분산 범위를 나타낸 부등식의 세 항에 자료의 개수를 곱한 뒤 두 배로 만들면 $${lower}\le${constant}+${coefficient}x<${upper}$이고, 정리하면 $${lower - constant}\le${coefficient}x<${upper - constant}$이다. 세 도수가 모두 양의 정수인 범위에서 이를 만족하는 $x$는 $${candidates.join(",")}$이다.`,
      m`가운데 점수가 유일한 최빈값이므로 특히 $y>z$이고 $y>${left}$이다. $y=${middle - excess}-2x$, $z=x+${excess}$를 대입하면 $3x<${middle - 2 * excess}$, $2x<${middle - excess - left}$이므로 $x\le${x}$여야 한다. 후보 중 가능한 값은 $x=${x}$뿐이다.`,
      m`이를 대입하면 $y=${y}$, $z=${z}$이고 $${y}$는 나머지 네 도수 $${left},${x},${z},${right}$보다 크다. 실제 분산은 $\frac{${squared(x)}}{${size}}=${variance}$이고 주어진 반올림 범위 안에 있다. ${answer}`,
    ],
    methods: [
      mark(
        `편차의 합과 전체 도수로 $z=x+${excess}$, $y=${middle - excess}-2x$를 얻고 분산의 반올림 범위에서 $x$의 후보를 좁힌다.`,
        "편차의 합 또는 전체 도수에서 세 미지수 사이의 올바른 관계를 하나 세운다.",
        "평균에 맞는 양의 정수 도수를 나열하여 편차 제곱의 합으로 반올림 조건을 확인한다.",
        "반올림한 값이 정확한 분산과 같다는 식을 세운다.",
      ),
      mark(
        `유일한 최빈값 조건에서 남는 도수 $(${x},${y},${z})$ 하나를 확인하고 정확한 분산 $${variance}$를 구한다.`,
        "최빈값 도수에 대한 엄격한 부등식을 적용하여 남는 후보를 찾는다.",
        "후보마다 가운데 도수를 양 끝 및 양옆 도수와 직접 비교하여 모두 판정한다.",
        "가운데 도수가 다른 도수와 같은 후보도 허용한다.",
      ),
    ],
  };
}

const frequencies: ReasoningCase[] = [];
for (let left = 2; left <= 5; left++)
  for (let right = 1; right < left; right++)
    // Keep frequency tables small enough to compare candidates by hand.
    for (let middle = 11; middle <= 22 - left - right; middle++)
      for (const gap of [1, 2]) {
        const candidate = frequencyCase(left, right, middle, gap);
        if (candidate) frequencies.push(candidate);
      }

export const roundedVarianceFrequencies = layer({
  id: "reasoning-m3-spread-rounded-variance-frequencies",
  section: samples,
  title: "반올림한 분산과 유일한 최빈값으로 도수 복원",
  difficulty: "심화상",
  insight:
    "평균으로 미지 도수를 하나의 문자로 나타낸 뒤 반올림 구간과 유일한 최빈값의 엄격한 조건을 결합한다.",
  cases: frequencies,
  solve: (text, figure) => checkFrequency(text, figure).answer,
  methodEvidence: (text) => checkFrequency(text).facts,
});

const divisionQuestion = prompt(
  `점수가 $#, #, #, #, #, #, #, #$점인 여덟 사람을 네 사람씩 두 모둠으로 나눈다. 두 모둠의 평균이 같게 나누었을 때, 두 분산 중 더 큰 값이 가질 수 있는 최솟값을 구하고 그때의 두 모둠의 점수를 쓰시오. 두 모둠의 분산이 같으면 그 공통값을 사용하고, 두 모둠의 순서만 바뀐 것은 같은 나누기로 본다.`,
);

function divisionAnswer(first: number[], second: number[], variance: string) {
  return `최솟값은 $${variance}$이며, 이때 두 모둠의 점수는 각각 $(${first.join(",")})$, $(${second.join(",")})$이다.`;
}

function checkDivision(text: string, figure?: Record<string, unknown>) {
  const values = divisionQuestion.read(text, figure);
  assert(
    values.length === 8 &&
      values.every((value, i) => i === 0 || values[i - 1] < value),
  );
  const total = totalOf(values);
  assert(total % 8 === 0);
  const mean = total / 8;
  const partitions = [];
  for (let i = 1; i < 6; i++) {
    for (let j = i + 1; j < 7; j++) {
      for (let k = j + 1; k < 8; k++) {
        const indices = [0, i, j, k];
        const first = indices.map((index) => values[index]);
        if (2 * totalOf(first) !== total) continue;
        const second = values.filter((_, index) => !indices.includes(index));
        const squares = (group: number[]) =>
          totalOf(group.map((score) => (score - mean) ** 2));
        partitions.push({
          first,
          second,
          maximum: Math.max(squares(first), squares(second)),
        });
      }
    }
  }
  const minimum = Math.min(...partitions.map(({ maximum }) => maximum));
  const winners = partitions.filter(({ maximum }) => maximum === minimum);
  assert(winners.length === 1);
  const [{ first, second }] = winners;
  const variance = fraction(minimum, 4);
  return {
    answer: divisionAnswer(first, second, variance),
    facts: [[`평균 $${mean}$`], [variance, `(${first.join(",")})`]],
  };
}

function divisionCase(
  a: number,
  bGap: number,
  cGap: number,
  dGap: number,
): ReasoningCase {
  const b = a + bGap;
  const c = a + b + cGap;
  const d = a + b + c + dGap;
  const mean = d + 5 + a;
  const fromDeviations = (deviations: number[]) =>
    deviations.map((value) => mean + value);
  const values = fromDeviations([-d, -c, -b, -a, a, b, c, d]);
  const first = fromDeviations(dGap ? [-d, -a, a, d] : [-d, a, b, c]);
  const second = values.filter((value) => !first.includes(value));
  const pairedMinimum = fraction(d * d + a * a, 2);
  const sumSquares = a * a + b * b + c * c;
  const variance = dGap ? pairedMinimum : fraction(d * d + sumSquares, 4);
  const answer = divisionAnswer(first, second, variance);
  const branchStep = dGap
    ? `$${d}>${a}+${b}+${c}$이므로 가장 큰 편차의 절댓값도 작은 세 편차로 지울 수 없다. 가능한 나누기는 위의 두 쌍씩 묶는 경우뿐이므로 그중 최솟값 $${pairedMinimum}$이 답이다.`
    : m`$${d}=${a}+${b}+${c}$이므로 부호가 반대인 작은 편차 세 개를 모두 쓰면 상쇄된다. 따라서 쌍으로 묶지 않는 나누기는 편차가 $(-${d},${a},${b},${c})$인 모둠과 그 부호를 모두 바꾼 모둠뿐이다. 두 분산은 $\frac{${d}^2+${sumSquares}}{4}=${variance}$로 같다. $${d}^2>${a}^2+${b}^2+${c}^2=${sumSquares}$이므로 이 값은 $\frac{${d}^2}{2}$보다 작다. 따라서 두 쌍씩 묶을 때의 최솟값 $${pairedMinimum}$보다도 작다.`;

  return {
    parameters: { values },
    branch: dGap
      ? "반대 편차 쌍으로만 분할 가능"
      : "세 편차의 합이 최대 편차와 같아 추가 분할 가능",
    content: divisionQuestion.print(...values),
    answer,
    steps: [
      `전체 점수는 평균 $${mean}$을 중심으로 대칭이므로 두 모둠의 평균이 같다면 각각 $${mean}$이다. 따라서 각 모둠에서 편차의 합을 $0$으로 만들어야 한다. 편차는 절댓값이 $${a},${b},${c},${d}$인 양수와 음수 한 개씩이다.`,
      `한 모둠에 함께 속하는, 부호가 반대인 편차를 쌍으로 지운다. 남은 편차들의 절댓값은 서로 다르다. $${b}>${a}$이고 $${c}>${a}+${b}$이므로, 남은 편차가 있고 가장 큰 절댓값이 $${d}$보다 작다면 나머지 편차로 가장 큰 편차를 지울 수 없다. 따라서 두 쌍이 모두 지워지거나, 절댓값이 $${d}$인 편차가 남아야 한다.`,
      m`두 쌍씩 묶을 때 $${d}$와 $-${d}$가 든 모둠은 다른 모둠보다 분산이 크다. 실제로 $\frac{${d}^2}{2}>\frac{${b}^2+${c}^2}{2}$이고 다른 모둠의 분산은 오른쪽 값 이하이다. 따라서 큰 쪽 분산을 줄이려면 $${d}$의 쌍에 절댓값이 가장 작은 $${a}$의 쌍을 붙여야 하고, 그때 큰 쪽 분산은 $\frac{${d}^2+${a}^2}{2}=${pairedMinimum}$이다.`,
      branchStep,
      `편차에 평균 $${mean}$을 다시 더해 점수로 바꾼다. ${answer}`,
    ],
    methods: [
      mark(
        `공통 평균 $${mean}$을 구하고, 서로 반대인 편차를 지운 뒤 남은 최대 편차의 절댓값과 나머지 합을 비교해 가능한 분할을 모두 판정한다.`,
        "두 모둠의 공통 평균을 구해 각 모둠의 편차의 합이 $0$임을 설명한다.",
        "가장 낮은 점수가 든 모둠의 나머지 세 점수를 같은 합에 맞춰 빠짐없이 찾는다.",
        "같은 평균이라는 조건을 만족하지 않는 분할을 포함한다.",
      ),
      mark(
        `가능한 분할에서 두 분산 중 큰 값을 비교하여 최솟값 $${variance}$와 모둠 $(${first.join(",")})$ 및 $(${second.join(",")})$을 구한다.`,
        "가능한 한 분할에서 두 모둠의 분산을 각각 올바르게 구한다.",
        "공통 평균이므로 편차 제곱의 합을 비교한 뒤 $4$로 나누어 최솟값을 구한다.",
        "두 분산 중 작은 값이나 전체 분산을 최소화한다.",
      ),
    ],
  };
}

const divisions: ReasoningCase[] = [];
for (const a of [1, 2, 3])
  for (const bGap of [2, 3])
    for (const cGap of [2, 3])
      for (const dGap of [0, 1])
        divisions.push(divisionCase(a, bGap, cGap, dGap));

export const minimaxGroupVariance = layer({
  id: "reasoning-m3-spread-minimax-group-variance",
  section: samples,
  title: "같은 평균으로 나눈 두 모둠의 더 큰 분산 최소화",
  difficulty: "심화상",
  insight:
    "편차의 합이 $0$인 모든 분할을 절댓값과 부호로 판정하고 각 분할의 큰 쪽 분산을 비교한다.",
  cases: divisions,
  solve: (text, figure) => checkDivision(text, figure).answer,
  methodEvidence: (text) => checkDivision(text).facts,
});
