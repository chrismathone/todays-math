import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  angle,
  degrees,
  only,
  point,
  quadrilateralAngles,
  range,
  read,
} from "./shared";

type RecordClue = readonly [
  marks: readonly number[],
  counts: readonly number[],
];
const readings: readonly RecordClue[] = [
  [[40, 10, 60, 10, 80], [1]],
  [[110, 160, 130, 120, 160], [4]],
  [[70, 40, 40, 60, 130], [2]],
  [[50, 140, 140, 110, 120], [3]],
  [
    [20, 30, 80, 110, 20],
    [1, 2],
  ],
  [
    [120, 20, 70, 20, 130],
    [3, 4],
  ],
  [
    [130, 70, 50, 140, 70],
    [1, 3],
  ],
  [
    [130, 30, 30, 60, 70],
    [2, 4],
  ],
  [
    [130, 160, 120, 160, 110],
    [1, 4],
  ],
  [
    [140, 70, 40, 130, 160],
    [2, 3],
  ],
  [
    [50, 150, 60, 70, 30],
    [0, 1, 2],
  ],
  [
    [50, 110, 110, 130, 140],
    [3, 4, 5],
  ],
  [
    [50, 20, 60, 70, 20],
    [0, 1],
  ],
  [
    [140, 130, 140, 80, 150],
    [4, 5],
  ],
  [
    [150, 80, 60, 160, 30],
    [1, 2, 3],
  ],
  [
    [120, 100, 60, 120, 140],
    [2, 3, 4],
  ],
];

const positions = ["DAP", "PAB", "ABC", "BCD", "CDA"].map(angle);
const names = (indices: number[]) =>
  indices.map((i) => positions[i]).join(", ");
const sum = (angles: readonly number[]) => angles.reduce((s, x) => s + x, 0);
const addition = (angles: readonly number[]) =>
  `$${angles.join("^\\circ+")}^\\circ=${sum(angles)}^\\circ$`;
const flip = (value: number) =>
  `$180^\\circ-${value}^\\circ=${180 - value}^\\circ$`;

function make([marks, counts]: RecordClue): ReasoningCase {
  const all = range(0, 4),
    raw = sum(marks);
  const countNames = ["", "한", "두", "세", "네", "다섯"];
  const allowed =
    (counts.includes(0) ? "없거나 " : "") +
    counts
      .filter(Boolean)
      .map((k) => `${countNames[k]} 곳`)
      .join(" 또는 ");
  const pairs = all.flatMap((i) => all.slice(i + 1).map((j) => [i, j]));
  const pairWork = counts.some((k) => k === 2 || k === 3)
    ? [
        `두 곳의 합을 찾을 때는 각 기록을 뒤의 기록과만 짝지으면 겹치거나 빠지는 짝이 없다. 같은 각도가 여러 번 나와도 적힌 곳을 구별한다.`,
        ...all.slice(0, -1).map(
          (i) =>
            `${positions[i]}부터 뒤의 기록과 차례로 더하면 ${marks
              .slice(i + 1)
              .map((v) => addition([marks[i], v]))
              .join(", ")}이다.`,
        ),
      ]
    : [];
  const work: string[] = [];
  const trials: number[][] = [];
  for (const k of counts) {
    if (k === 0 || k === 5) {
      const total = k === 0 ? raw : 900 - raw;
      const first =
        k === 0
          ? `잘못 읽은 곳이 없으면 원래 합도 ${degrees(raw)}이다.`
          : `다섯 곳 모두 반대로 읽었다면 $180^\\circ\\times5=900^\\circ$에서 적은 합을 빼야 하므로 바른 합은 $900^\\circ-${raw}^\\circ=${total}^\\circ$이다.`;
      work.push(
        `${first} ${total === 360 ? "합은 맞으므로 두 조각을 확인할 경우로 남긴다." : "네 각의 합과 달라서 제외한다."}`,
      );
      if (total === 360) trials.push(k ? all : []);
      continue;
    }
    const extra = 180 * k;
    const target = (raw + extra - 360) / 2;
    const complement = k > 2;
    const required = complement ? raw - target : target;
    const start = `반대로 읽은 곳이 ${k}곳이면 $180^\\circ\\times${k}=${extra}^\\circ$를 보탠다. $${raw}^\\circ+${extra}^\\circ=${raw + extra}^\\circ$, $${raw + extra}^\\circ-360^\\circ=${2 * target}^\\circ$이므로 잘못 적은 각도의 합은 $${2 * target}^\\circ\\div2=${target}^\\circ$이다.`;
    if (target >= raw) {
      work.push(
        `${start} 바르게 적은 곳도 남아야 하므로 잘못 적은 합이 전체 기록의 합보다 작아야 한다. 이 경우는 제외한다.`,
      );
      continue;
    }
    const fewer = complement ? 5 - k : k;
    const focus = complement
      ? `바르게 적은 ${fewer}곳의 합 $${raw}^\\circ-${target}^\\circ=${required}^\\circ$를 찾는다. `
      : "";
    const sets = fewer === 1 ? all.map((i) => [i]) : pairs;
    const matches = sets.filter(
      (group) => sum(group.map((i) => marks[i])) === required,
    );
    work.push(
      `${start} ${focus}${matches.length ? `이 값에 맞는 ${fewer}곳은 ${matches.map(names).join(" 또는 ")}이다.` : `이 값에 맞는 ${fewer}곳은 없다.`}`,
    );
    for (const group of matches)
      trials.push(complement ? all.filter((i) => !group.includes(i)) : group);
  }
  const corrected = trials.map((wrong) => {
    const values = marks.map((m, i) => (wrong.includes(i) ? 180 - m : m));
    const A = values[0] + values[1];
    const how = wrong.length
      ? `${names(wrong)}에서 반대로 읽었다면`
      : "모두 바르게 읽었다면";
    const changes = wrong
      .filter((i) => i < 2)
      .map((i) => flip(marks[i]))
      .join(", ");
    const result =
      A < 180
        ? `${degrees(180)}보다 작으므로 ${angle("DAB")}가 될 수 있다.`
        : A === 180
          ? "두 변이 일직선이 되어 제외한다."
          : `${degrees(180)}보다 커서 ${angle("DAB")}가 될 수 없으므로 제외한다.`;
    return {
      wrong,
      values,
      A,
      reason: `${how} ${changes ? `${changes}이므로 ` : ""}처음 두 각의 합은 ${addition(values.slice(0, 2))}이다. ${result}`,
    };
  });
  const fits = only(corrected.filter((row) => row.A < 180));
  const invalid = corrected.find((row) => row.A >= 180)!;
  const answer = fits.wrong
    .map((i) => `${positions[i]} ${degrees(fits.values[i])}`)
    .join(", ");
  const first = fits.wrong[0];
  const evidence =
    counts.length === 1
      ? `반대쪽 눈금을 읽은 곳이 ${counts[0]}곳일 때`
      : "주어진 각각의 개수에서";
  return {
    parameters: { marks, counts },
    branch:
      counts.length === 1
        ? "fixed-count"
        : counts.includes(0) || counts.includes(5)
          ? "whole-list"
          : "several-counts",
    content: `네 각이 모두 ${degrees(180)}보다 작은 사각형 ${point("ABCD")} 안에 점 ${point("P")}를 찍고 점 ${point("A")}와 이었습니다. ${positions.join(", ")}의 크기를 차례로 재어 ${marks.map(degrees).join(", ")}로 적었습니다. 각도기의 반대쪽 눈금을 읽은 곳은 ${allowed}입니다. 그 밖의 기록은 정확합니다. 같은 눈금에 적힌 두 각도의 합은 ${degrees(180)}입니다. 잘못 읽은 각과 그 각의 실제 크기를 모두 구하고 까닭을 설명하세요.`,
    answer,
    steps: [
      `앞의 두 각을 합하면 ${angle("DAB")}가 된다. 다섯 기록을 바르게 고친 합은 사각형의 네 각의 합인 ${degrees(360)}이어야 한다. 또 앞의 두 각의 합은 반드시 ${degrees(180)}보다 작아야 한다.`,
      `기록한 합은 ${addition(marks)}이다. 반대로 읽은 곳에서는 적힌 각과 바른 각의 합이 ${degrees(180)}이다. 예를 들어 ${positions[0]}에서 반대쪽 눈금은 ${flip(marks[0])}이다.`,
      `기록한 합에 잘못 읽은 곳마다 ${degrees(180)}를 한 번씩 보태면 그곳에는 바른 각 하나와 잘못 적은 각 두 개가 모인다. 따라서 여기서 바른 각 전체의 합 ${degrees(360)}를 빼고 둘로 똑같이 나누면 잘못 적은 각들의 합이 나온다.`,
      ...pairWork,
      ...work,
      ...corrected.map((t) => t.reason),
      `남은 경우에 눈금을 바꿔 읽으면 ${fits.wrong.map((i) => `${positions[i]}에서는 ${flip(marks[i])}`).join(", ")}이다. 바른 네 각은 ${addition([fits.A, ...fits.values.slice(2)])}이고 잘못 읽은 곳도 ${fits.wrong.length}곳으로 기록과 맞는다.`,
      `따라서 잘못 읽은 각과 그 실제 크기는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `다섯 기록의 바른 합이 ${degrees(360)}인 이유와 ${angle("DAB")}가 ${degrees(180)}보다 작아야 하는 이유를 함께 설명한다.`,
        partial: `기록한 합 ${degrees(raw)}와 사각형의 네 각의 합 ${degrees(360)}를 비교한다.`,
        alternative: `${angle("ABC")}, ${angle("BCD")}, ${angle("CDA")}의 바른 합을 ${degrees(360)}에서 빼면 처음 두 각의 바른 합이 되어야 함을 이용한다.`,
        error: `${angle("DAP")}와 ${angle("PAB")}를 별개의 꼭짓점에 있는 두 각으로 센다.`,
      },
      {
        full: `${evidence} 합에 맞는 모든 조합을 구하고 ${names(fits.wrong)}을 고칠 경우가 포함됨을 보인다.`,
        partial: `${positions[first]}의 반대쪽 눈금이 ${degrees(fits.values[first])}임을 찾는다.`,
        alternative: `각 기록 아래에 반대편의 각도를 적고 ${evidence} 바꾸어 읽을 곳을 빠짐없이 골라 다섯 각을 다시 더한다.`,
        error: `적힌 합 ${degrees(raw)}에서 반대로 읽은 한 곳마다 ${degrees(180)}를 무조건 빼려고 한다.`,
      },
      {
        full: `처음 두 각의 합이 ${degrees(invalid.A)}인 경우를 제외하고 ${degrees(fits.A)}인 경우에 바꾼 각과 전체 합을 확인한다.`,
        partial: `${names(fits.wrong)}에서 눈금을 바꾸어 합이 ${degrees(360)}임을 확인하지만 처음 두 각을 합해 살피지 않는다.`,
        alternative: `세 각 ${fits.values.slice(2).map(degrees).join(", ")}을 먼저 고른 다음 나머지 각 ${degrees(fits.A)}를 앞의 두 눈금으로 만들 수 있는지 확인한다.`,
        error: `다섯 각의 합만 맞으면 처음 두 각의 합이 ${degrees(invalid.A)}여도 된다고 본다.`,
      },
    ],
  };
}

export const protractor: ReasoningFamily = {
  id: "reasoning-g4-protractor-records",
  grade: "초4",
  section: quadrilateralAngles,
  title: "두 눈금이 섞인 사각형의 측정 기록",
  difficulty: "심화상",
  insight:
    "네 각의 합을 맞추는 눈금 선택이 여럿이다. 한 꼭짓점을 나누어 잰 두 각이 다시 사각형의 한 각이 되는지도 확인해야 한다.",
  cases: readings.map(make),
  solve(content, figure) {
    const [list, zero, words] = read(
      content,
      figure,
      /^네 각이 모두 \$180\^\\circ\$보다 작은 사각형 \$\\mathrm\{ABCD\}\$ 안에 점 \$\\mathrm\{P\}\$를 찍고 점 \$\\mathrm\{A\}\$와 이었습니다\. \$\\angle\\mathrm\{DAP\}\$, \$\\angle\\mathrm\{PAB\}\$, \$\\angle\\mathrm\{ABC\}\$, \$\\angle\\mathrm\{BCD\}\$, \$\\angle\\mathrm\{CDA\}\$의 크기를 차례로 재어 ((?:\$[1-9]\d{0,2}\^\\circ\$, ){4}\$[1-9]\d{0,2}\^\\circ\$)로 적었습니다\. 각도기의 반대쪽 눈금을 읽은 곳은 (없거나 )?((?:한|두|세|네|다섯) 곳(?: 또는 (?:한|두|세|네|다섯) 곳){0,2})입니다\. 그 밖의 기록은 정확합니다\. 같은 눈금에 적힌 두 각도의 합은 \$180\^\\circ\$입니다\. 잘못 읽은 각과 그 각의 실제 크기를 모두 구하고 까닭을 설명하세요\.$/,
    );
    const marks = list.match(/\d+/g)!.map(Number);
    if (marks.some((m) => m >= 180 || m === 90))
      throw new Error("두 눈금을 구별할 수 없는 기록입니다.");
    const permitted = words
      .split(" 또는 ")
      .map((part) =>
        ["", "한 곳", "두 곳", "세 곳", "네 곳", "다섯 곳"].indexOf(part),
      );
    if (zero) permitted.unshift(0);
    if (permitted.some((v, i) => i && v <= permitted[i - 1]))
      throw new Error("잘못 읽은 곳의 수를 확인하세요.");
    // Actually turn each of the five readings around or leave it unchanged.
    const results: string[] = [];
    for (let bits = 0; bits < 32; bits++) {
      const [a, b, c, d, e] = marks.map((value, i) =>
        bits & (1 << i) ? 180 - value : value,
      );
      const changed = [a, b, c, d, e].flatMap((v, i) =>
        v === marks[i] ? [] : [`${positions[i]} ${degrees(v)}`],
      );
      if (
        permitted.includes(changed.length) &&
        a + b < 180 &&
        a + b + c + d + e === 360
      ) {
        results.push(
          changed.length ? changed.join(", ") : "잘못 읽은 각이 없다",
        );
      }
    }
    return only(results);
  },
};
