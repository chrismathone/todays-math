import assert from "node:assert/strict";
import type { ReasoningCase } from "../types";
import { fraction } from "../middle/shared";
import { layer, mark, prompt, samples } from "../m3Layers/shared";

const m = String.raw;
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

const transferQuestion = prompt(
  m`점수 $#, #, #, #, #$점의 도수가 이 순서로 $#, #, #, #, #$이다. 한 점수만 잘못 적었고, 그 학생의 실제 점수도 앞의 다섯 점수 중 하나이다. 잘못을 고친 뒤 평균은 $\frac{#}{#}$점이고 유일한 최빈값은 $#$점이다. 잘못 적은 점수와 실제 점수를 각각 구하고 그 까닭을 설명하시오.`,
);

function transferAnswer(recorded: number, actual: number) {
  return `잘못 적은 점수는 $${recorded}$점이고 실제 점수는 $${actual}$점이다.`;
}

function checkTransfer(text: string, figure?: Record<string, unknown>) {
  const [s0, s1, s2, s3, s4, f0, f1, f2, f3, f4, numerator, denominator, mode] =
    transferQuestion.read(text, figure);
  const values = [s0, s1, s2, s3, s4];
  const before = [f0, f1, f2, f3, f4];
  assert(values.every((value, i) => i === 0 || values[i - 1] < value));
  const count = sum(before);
  const weighted = sum(values.map((value, i) => value * before[i]));
  const afterTotal = (count * numerator) / denominator;
  const modeIndex = values.indexOf(mode);
  assert(modeIndex >= 0);
  const winners: [number, number][] = [];
  for (const [from, recorded] of values.entries()) {
    for (const [to, actual] of values.entries()) {
      if (from === to || weighted - recorded + actual !== afterTotal) continue;
      const after = before.map(
        (f, i) => f - Number(i === from) + Number(i === to),
      );
      if (after.every((f, i) => i === modeIndex || f < after[modeIndex]))
        winners.push([recorded, actual]);
    }
  }
  assert(winners.length === 1);
  const [[recorded, actual]] = winners;
  return {
    answer: transferAnswer(recorded, actual),
    facts: [
      [`${afterTotal}-${weighted}=${actual - recorded}`],
      [`${actual}-${actual - recorded}=${recorded}`],
    ],
  };
}

function transferCase(
  tied: number,
  left: number,
  right: number,
  stepCount: number,
): ReasoningCase {
  const start = 5 + tied + left;
  const step = 2 + right;
  const values = Array.from({ length: 5 }, (_, i) => start + i * step);
  const before = [left, tied, tied, tied, right];
  const count = sum(before);
  const weighted = sum(values.map((value, i) => value * before[i]));
  const mode = values[2];
  const change = stepCount * step;
  const recorded = mode - change;
  const afterTotal = weighted + change;
  const answer = transferAnswer(recorded, mode);
  return {
    parameters: {
      values,
      frequencies: before,
      correctedTotal: afterTotal,
      mode,
    },
    branch:
      stepCount === 1
        ? "최빈값의 바로 아래 점수 정정"
        : "최빈값보다 두 눈금 낮은 점수 정정",
    content: transferQuestion.print(
      ...values,
      ...before,
      afterTotal,
      count,
      mode,
    ),
    answer,
    steps: [
      `점수 하나만 고치므로 자료의 개수는 변하지 않는다. 도수를 모두 더하면 $${before.join("+")}=${count}$명이다.`,
      m`고치기 전 점수의 합은 $${values.map((value, i) => m`${value}\cdot${before[i]}`).join("+")}=${weighted}$이다. 새 평균에 자료 수를 곱하면 고친 뒤의 합은 $\frac{${afterTotal}}{${count}}\cdot${count}=${afterTotal}$이다.`,
      `전체 합은 $${afterTotal}-${weighted}=${change}$점 늘었다. 고친 점수 하나만 합을 바꾸므로 실제 점수는 잘못 적은 점수보다 $${change}$점 높다.`,
      `처음에는 $${values.slice(1, 4).join(",")}$점이 도수 $${tied}$로 공동 최빈값이다. $${mode}$점의 도수를 늘리지 않으면 다른 공동 최빈값 둘을 도수 하나의 감소만으로 모두 없앨 수 없다. 따라서 실제 점수는 $${mode}$점이어야 한다.`,
      `그러므로 잘못 적은 점수는 $${mode}-${change}=${recorded}$점이다. 그 도수 하나를 $${mode}$점으로 옮기면 $${mode}$점의 도수가 $${tied + 1}$이 되어 가장 크고, 점수의 합도 $${afterTotal}$이 된다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `고치기 전후에 자료 수가 같음을 이용해 두 합을 구하고 $${afterTotal}-${weighted}=${change}$로 정정 폭을 구한다.`,
        "고치기 전 합 또는 고친 뒤 합을 도수와 평균을 이용하여 구한다.",
        "두 평균의 차에 자료의 개수를 곱해 한 점수가 달라진 양을 구한다.",
        "자료 한 개를 새로 추가한 것으로 계산한다.",
      ),
      mark(
        `공동 최빈값 중 경쟁하는 두 점수를 한 번에 없앨 수 없음을 근거로 실제 점수를 정하고 $${mode}-${change}=${recorded}$를 얻는다.`,
        "새로운 최빈값의 도수가 늘어야 함을 설명한다.",
        "합의 증가량에 맞는 이동 후보를 도수표에서 각각 시험하고 유일한 최빈값을 확인한다.",
        "평균의 증가량만 맞는 모든 이동을 답으로 고른다.",
      ),
    ],
  };
}

const transfers: ReasoningCase[] = [];
for (const tied of [3, 4])
  for (const left of [1, 2])
    for (const right of [1, 2])
      for (const steps of [1, 2])
        transfers.push(transferCase(tied, left, right, steps));

export const modalScoreTransfer = layer({
  id: "reasoning-m3-spread-modal-score-transfer",
  section: samples,
  title: "평균과 유일한 최빈값으로 한 점수의 정정 복원",
  difficulty: "심화중",
  insight:
    "정정 전후의 평균은 한 점수의 차만 고정하므로, 공동 최빈값의 도수가 어떻게 달라지는지 함께 판단한다.",
  cases: transfers,
  solve: (text, figure) => checkTransfer(text, figure).answer,
  methodEvidence: (text) => checkTransfer(text).facts,
});

const capQuestion = prompt(
  m`여섯 사람의 점수는 $#, #, #, #, #, #$점이다. 자연수 $k$를 정하고 $k$점보다 높은 점수만 모두 $k$점으로 낮췄다. 낮춘 뒤 평균이 $\frac{#}{6}$점일 때 $k$와 낮춘 뒤 점수의 분산을 각각 구하시오.`,
);

function capAnswer(cap: number, variance: string) {
  return `기준 점수는 $${cap}$점이고 낮춘 뒤 분산은 $${variance}$이다.`;
}

function checkCap(text: string, figure?: Record<string, unknown>) {
  const data = capQuestion.read(text, figure);
  const values = data.slice(0, -1);
  const total = data.at(-1)!;
  assert(
    values.length === 6 &&
      values.every((value, i) => i === 0 || values[i - 1] < value),
  );
  assert(total < sum(values));
  const matches = [];
  for (let cap = 1; cap < values[5]; cap++) {
    const changed = values.map((value) => Math.min(cap, value));
    if (sum(changed) === total) matches.push({ cap, changed });
  }
  assert(matches.length === 1);
  const [{ cap, changed }] = matches;
  const count = values.length;
  const scaleSquared = sum(
    changed.map((value) => (count * value - total) ** 2),
  );
  const variance = fraction(scaleSquared, count ** 3);
  const kept = changed.filter((value, i) => value === values[i]);
  return {
    answer: capAnswer(cap, variance),
    facts: [
      [`${sum(kept)}+${count - kept.length}k=${total}`],
      [`k=${cap}`, variance],
    ],
  };
}

function capCase(
  start: number,
  firstGap: number,
  middleGap: number,
  offset: number,
): ReasoningCase {
  const values = [start];
  for (const gap of [firstGap, 2, middleGap, firstGap + 1, 2])
    values.push(values.at(-1)! + gap);
  const cap = values[2] + offset;
  const kept = values.slice(0, 3);
  const keptSum = sum(kept);
  const changed = [...kept, cap, cap, cap];
  const total = sum(changed);
  const size = values.length;
  const squares = sum(changed.map((value) => value * value));
  const variance = fraction(size * squares - total * total, size * size);
  const low = values[2];
  const high = values[3];
  const highTotal = keptSum + 3 * high;
  const lowTotal = keptSum + 3 * low;
  const answer = capAnswer(cap, variance);
  return {
    parameters: { values, correctedTotal: total },
    branch: offset === 0 ? "기준이 관측값과 일치" : "기준이 두 관측값 사이",
    content: capQuestion.print(...values, total),
    answer,
    steps: [
      m`점수의 개수는 $6$이므로 고친 뒤 점수 합은 $6\cdot\frac{${total}}{6}=${total}$이다. 기준을 높이면 각 점수는 그대로이거나 커진다. 기준이 처음 자료의 최댓값보다 작을 때는 기준 이상인 점수가 하나 이상 있으므로, 기준을 한 점 올리면 전체 합이 반드시 늘어난다.`,
      m`기준이 $${low}$점이면 합이 $${keptSum}+3\cdot${low}=${lowTotal}$이고, $${high}$점이면 $${keptSum}+3\cdot${high}=${highTotal}$이다. $${lowTotal}\le${total}<${highTotal}$이므로 기준은 $${low}\le k<${high}$이다.`,
      `따라서 처음 세 점수는 남고 나머지 세 점수는 기준 점수로 바뀐다. 합을 식으로 적으면 $${keptSum}+3k=${total}$이고 $3k=${total - keptSum}$이므로 $k=${cap}$이다. 이 값은 앞서 찾은 범위를 만족한다.`,
      m`바뀐 점수는 $${changed.join(",")}$점이다. 점수 제곱의 합은 $${changed.map((value) => `${value}^2`).join("+")}=${squares}$이고 평균은 $\frac{${total}}{6}$이다. 분산은 편차의 제곱 평균이므로 전개하면 점수 제곱의 평균에서 평균의 제곱을 뺀 것과 같다.`,
      m`따라서 분산은 $\frac{${squares}}{6}-(\frac{${total}}{6})^2=\frac{${size * squares - total * total}}{36}=${variance}$이다. ${answer}`,
    ],
    methods: [
      mark(
        m`합이 기준에 따라 변하는 방향과 두 경계의 합을 비교해 $${low}\le k<${high}$를 얻고 $${keptSum}+3k=${total}$을 세운다.`,
        "목표 평균을 점수 합으로 바꾸거나 실제로 바뀌는 자료의 개수를 올바르게 찾는다.",
        "각 자연수 기준에서 줄어드는 점수의 합을 비교해 같은 일차식을 얻는다.",
        "기준 이하인 모든 자료도 기준 점수로 바꾼다.",
      ),
      mark(
        m`$k=${cap}$으로 바꾼 자료의 분산 $\frac{${squares}}{6}-(\frac{${total}}{6})^2=${variance}$를 구한다.`,
        "기준 점수와 바뀐 점수 목록을 바르게 구한다.",
        "변경 뒤 점수 각각에서 새 평균을 빼고 그 제곱의 평균을 구한다.",
        "바꾸기 전 평균을 사용해 편차를 계산한다.",
      ),
    ],
  };
}

const caps: ReasoningCase[] = [];
for (const start of [7, 8, 9])
  for (const firstGap of [1, 3])
    for (const middleGap of [2, 4])
      for (const offset of [0, 1])
        caps.push(capCase(start, firstGap, middleGap, offset));

export const varianceAfterScoreCap = layer({
  id: "reasoning-m3-spread-variance-after-score-cap",
  section: samples,
  title: "상한을 씌운 점수의 평균에서 기준과 분산 복원",
  difficulty: "심화중",
  insight:
    "새 평균으로 기준이 놓이는 구간과 실제로 낮춘 점수 개수를 정한 뒤 변경 뒤의 분산을 계산한다.",
  cases: caps,
  solve: (text, figure) => checkCap(text, figure).answer,
  methodEvidence: (text) => checkCap(text).facts,
});
