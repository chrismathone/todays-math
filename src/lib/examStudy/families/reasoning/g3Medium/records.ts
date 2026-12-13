import type { ReasoningCase } from "../types";
import { circle, cm, mark, range, read, third } from "./common";

type Facts = readonly [
  records: readonly [number, number, number],
  diameters: 1 | 2,
];
const facts: readonly Facts[] = [
  [[4, 8, 16], 1],
  [[18, 6, 6], 1],
  [[6, 10, 6], 1],
  [[14, 8, 8], 1],
  [[12, 6, 8], 1],
  [[16, 10, 8], 1],
  [[18, 6, 12], 1],
  [[10, 20, 14], 1],
  [[4, 8, 2], 2],
  [[16, 6, 12], 2],
  [[6, 6, 16], 2],
  [[10, 14, 10], 2],
  [[6, 8, 4], 2],
  [[18, 16, 8], 2],
  [[18, 14, 28], 2],
  [[20, 12, 10], 2],
];
const labels = ["(가)", "(나)", "(다)"];
const readings = (values: readonly number[]) =>
  values.map((x, i) => `${labels[i]} ${cm(x)}`).join(", ");

function make([records, diameters]: Facts): ReasoningCase {
  const one = diameters === 1;
  const kind = one ? "지름" : "반지름";
  const trials = labels.map((name, only) => {
    const measured = records.map((_, i) => (one ? i === only : i !== only));
    const radii = records.map((value, i) => (measured[i] ? value / 2 : value));
    const pair = labels.filter(
      (_, i) => radii.indexOf(radii[i]) !== radii.lastIndexOf(radii[i]),
    );
    const ok = pair.length === 2;
    const matching = pair.join("와 ");
    const outcome = ok
      ? `${matching}만 반지름이 같으므로 조건에 맞는다.`
      : pair.length === 0
        ? "세 원의 크기가 모두 다르므로 제외한다."
        : "세 원의 크기가 모두 같으므로 제외한다.";
    return {
      name,
      measured,
      radii,
      ok,
      matching,
      step: `${name}에만 ${kind}을 적었다면 반지름은 차례로 ${radii.map((x) => cm(x)).join(", ")}이다. ${outcome}`,
    };
  });
  const possible = trials.filter((t) => t.ok);
  const rejected = trials.find((t) => !t.ok)!;
  const answer = possible.map((t) => readings(t.radii)).join(" 또는 ");
  const check = possible.map((t) => {
    const doubles = t.radii.flatMap((value, i) =>
      t.measured[i]
        ? [`${labels[i]}의 지름은 ${cm(`${value}\\times2=${value * 2}`)}`]
        : [],
    );
    const same = labels.filter((_, i) => !t.measured[i]).join("와 ");
    return `${t.name}에만 ${kind}을 적은 경우를 확인하면 ${doubles.join(", ")}이다. ${same}의 반지름을 그대로 적으면 세 기록이 모두 맞는다.`;
  });
  return {
    parameters: { records, diameters },
    branch: `${one ? "지름 한 개" : "지름 두 개"}로 ${possible.length === 2 ? "가능한 두 짝 찾기" : new Set(records).size < 3 ? "같은 길이의 기록 확인" : "두 배 관계로 크기가 같은 원 찾기"}`,
    content: `세 원 (가), (나), (다)에서 반지름이나 지름을 하나씩 재어 길이만 적었습니다. 기록은 ${readings(records)}입니다. 지름을 적은 기록은 $${diameters}$개입니다. 세 원 중에서 두 원만 크기가 같습니다. 세 원의 반지름으로 가능한 길이를 (가), (나), (다) 순서로 모두 구하고, 각 경우에 두 원만 크기가 같은 이유를 써 보세요.`,
    answer,
    steps: [
      "크기가 같은 원은 반지름이 같다. 기록에 지름이 섞여 있으므로 세 길이를 그대로 비교하지 않고 모두 반지름으로 바꾸어 비교한다.",
      `반지름을 적었다면 적힌 길이를 그대로 쓴다. 지름은 반지름의 두 배이므로 지름을 적었다면 반지름은 ${records.map((value, i) => `${labels[i]}에서 ${cm(`${value}\\div2=${value / 2}`)}`).join(", ")}이다.`,
      `${one ? "지름을 적은 기록이 하나이므로 그 하나" : "세 기록 중 두 개가 지름이므로 나머지 반지름 하나"}를 정하면 다른 두 기록의 종류도 정해진다. 그 하나를 (가), (나), (다)에서 한 번씩 고르면 빠짐이 없다.`,
      ...trials.map((t) => t.step),
      ...check,
      `따라서 가능한 반지름의 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `지름을 반으로 나누면 반지름이 됨을 이용해 세 기록을 지름으로 읽었을 때의 길이 ${records.map((v) => cm(v / 2)).join(", ")}를 구한다.`,
        `${cm(records[0])}가 지름일 때 반지름은 ${cm(records[0] / 2)}임을 구한다.`,
        `세 길이를 모두 지름으로 맞추기 위해 반지름으로 적은 기록만 두 배로 늘린다.`,
        `${cm(records[0])}가 지름일 때도 반지름을 같은 길이로 둔다.`,
      ),
      mark(
        `${kind}을 적은 한 곳을 바꿔 가며 세 경우를 모두 따지고 ${rejected.name}에만 ${kind}을 적은 경우를 이유와 함께 제외한다.`,
        `${possible[0].name}에만 ${kind}을 적는 경우에 세 반지름을 바르게 구한다.`,
        `두 기록의 길이가 같거나 하나가 다른 하나의 두 배인 짝만 찾은 뒤 지름을 적은 기록이 $${diameters}$개가 되도록 나머지 기록의 종류를 정한다.`,
        `지름의 개수만 맞추고 ${rejected.name}에만 ${kind}을 적어도 된다고 판단한다.`,
      ),
      mark(
        `각 경우에 같은 크기의 두 원이 ${possible.map((t) => t.matching).join(" 또는 ")}임을 보이고 구한 길이가 원래 기록과 맞는지 확인한다.`,
        `${possible[0].matching}의 반지름이 같은 한 가지 경우를 확인한다.`,
        `구한 반지름을 종이띠로 표시해 길이가 같은 두 개를 포개고 지름을 적은 곳에서만 두 개를 이어 각 기록과 비교한다.`,
        `${possible[0].name}에만 ${kind}을 적었다고 하면서 반지름을 다시 확인할 때는 세 기록을 모두 지름으로 읽는다.`,
      ),
    ],
  };
}
export const recordsFamily = third({
  id: "reasoning-g3-circle-records",
  title: "지름과 반지름이 섞인 세 원의 기록",
  section: circle,
  insight:
    "길이만 보고 원의 크기를 판단할 수 없다. 지름을 적은 횟수와 크기가 같은 원의 수를 함께 이용해 가능한 기록의 뜻을 가려낸다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [a, b, c, k] = read(
      content,
      /^세 원 \(가\), \(나\), \(다\)에서 반지름이나 지름을 하나씩 재어 길이만 적었습니다\. 기록은 \(가\) \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \(나\) \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \(다\) \$([1-9]\d?)\\,\\mathrm\{cm\}\$입니다\. 지름을 적은 기록은 \$([12])\$개입니다\. 세 원 중에서 두 원만 크기가 같습니다\. 세 원의 반지름으로 가능한 길이를 \(가\), \(나\), \(다\) 순서로 모두 구하고, 각 경우에 두 원만 크기가 같은 이유를 써 보세요\.$/,
      figure,
    ).map(Number);
    // Search possible diameters directly, imposing both conditions only
    // after combining the three independent measurements.
    const recorded = [a, b, c];
    const sizes = recorded.map((value) =>
      range(1, 2 * value).filter((d) => d === value || d / 2 === value),
    );
    const options: number[][] = [];
    for (const x of sizes[0])
      for (const y of sizes[1])
        for (const z of sizes[2]) {
          const actual = [x, y, z];
          if (actual.filter((v, i) => v === recorded[i]).length !== k) continue;
          if ([x === y, y === z, x === z].filter(Boolean).length !== 1)
            continue;
          options.push(actual);
        }
    if (!options.length)
      throw new Error("두 원만 크기가 같은 경우가 없습니다.");
    // In the two-diameter prompts the exceptional entry is the radius.
    if (k === 2) options.reverse();
    return options
      .map((values) => readings(values.map((d) => d / 2)))
      .join(" 또는 ");
  },
});
