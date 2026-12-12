import { degrees as deg } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { angleGroup, degreeDiff, degreeSum } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";

const records = [
  ["T", "FE", 112, 74],
  ["T", "ED", 96, 34],
  ["F", "ED", 89, 25],
  ["TF", "E", 86, 30],
  ["TF", "D", 97, 29],
  ["TF", "ED", 106, 60],
  ["E", "TD", 24, 68],
  ["E", "FD", 23, 57],
  ["E", "TFD", 36, 50],
  ["TE", "D", 76, 20],
  ["FE", "D", 62, 24],
  ["TFE", "D", 82, 16],
] as const;
const label: Record<string, string> = {
  T: "접기 전 전체",
  F: "접은 뒤 전체",
  E: "한 겹인 부분",
  D: "두 겹인 부분",
};
const names = (tags: string) => [...tags].map((t) => label[t]).join(" 또는 ");
const report = (x: string, n: number) => `${names(x)}의 각도는 ${deg(n)}이다.`;
const possibilities = (pairs: number[][]) =>
  pairs
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(angleGroup)
    .join(", ");

function make([a, b, x, y]: (typeof records)[number]): ReasoningCase {
  const pairs: number[][] = [],
    work: string[] = [],
    checks: string[] = [];
  for (const left of a)
    for (const right of b) {
      const note: Record<string, number> = { [left]: x, [right]: y };
      const { T, F, E, D } = note;
      const start = `${label[left]}의 각도가 ${deg(x)}이고 ${label[right]}의 각도가 ${deg(y)}인 경우이다.`;
      let one = E,
        two = D,
        how: string;
      if (T && F) {
        two = T - F;
        one = F - two;
        how = `접기 전 전체에서 접은 뒤 전체를 빼면 두 겹인 부분은 ${degreeDiff(T, F)}이고 한 겹인 부분은 ${degreeDiff(F, two)}이다.`;
      } else if (T && E) {
        two = (T - E) / 2;
        how = `한 겹인 부분을 빼면 ${degreeDiff(T, E)}이다. 같은 크기의 두 각이 남으므로 두 겹인 부분은 $${T - E}^\\circ\\div2=${two}^\\circ$이다.`;
      } else if (T && D) {
        const twice = degreeSum(D, D);
        if (T <= 2 * D) {
          work.push(
            `${start} 두 겹인 부분만 펴도 ${twice}로 접기 전 전체인 ${deg(T)}보다 크므로 불가능하다.`,
          );
          continue;
        }
        one = T - 2 * D;
        how = `두 겹인 부분을 펴면 ${twice}이므로 한 겹인 부분은 ${degreeDiff(T, 2 * D)}이다.`;
      } else if (F && E) {
        two = F - E;
        how = `접은 뒤 전체에서 한 겹인 부분을 빼면 두 겹인 부분은 ${degreeDiff(F, E)}이다.`;
      } else if (F && D) {
        one = F - D;
        how = `접은 뒤 전체에서 두 겹인 부분을 빼면 한 겹인 부분은 ${degreeDiff(F, D)}이다.`;
      } else {
        how = `두 부분의 크기가 바로 주어졌다. 한 겹인 부분부터 쓰면 ${angleGroup([E, D])}이다.`;
      }
      check(one > 0 && two > 0 && Number.isInteger(two) && one + 2 * two < 180);
      pairs.push([one, two]);
      work.push(`${start} ${how}`);
      checks.push(
        `${angleGroup([one, two])}에서는 접은 뒤 전체가 ${degreeSum(one, two)}이고 접기 전 전체가 ${degreeSum(one + two, two)}이다.`,
      );
    }
  const answer = possibilities(pairs);
  const half = [...a].some((s) =>
    [...b].some((t) => s + t === "TE" || s + t === "ET"),
  );
  const [single, double] = pairs[0];
  return {
    parameters: {
      first: [...a].map((t) => label[t]),
      second: [...b].map((t) => label[t]),
      x,
      y,
    },
    branch: half
      ? "한 겹을 빼고 둘로 나누는 경우가 있음"
      : "두 겹을 한 번 또는 두 번 세어 복원",
    content: `부채 모양 종이를 꼭짓점을 지나는 선을 따라 작은 쪽이 큰 쪽 위에 포개지게 접었다. 한 겹인 부분과 두 겹인 부분이 하나씩 생겼다. 같은 꼭짓점에서 잰 두 기록이 있다.\n\n${report(a, x)} ${report(b, y)} 한 겹인 부분과 두 겹인 부분의 각도를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `접은 뒤에는 한 겹인 부분과 두 겹인 부분이 나란히 붙어 있다. 두 부분의 각도를 한 번씩 더하면 접은 뒤 전체의 각도가 된다.`,
      `종이를 펴면 두 겹인 부분에서 위에 있던 한 겹이 접은 선 너머로 돌아간다. 따라서 접기 전 전체는 접은 뒤 전체에 두 겹인 부분의 각도를 한 번 더한 것이다.`,
      `${deg(x)}로 기록한 곳은 ${a.length}가지, ${deg(y)}로 기록한 곳은 ${b.length}가지로 볼 수 있으므로 $${a.length}\\times${b.length}=${a.length * b.length}$가지를 살핀다.`,
      ...work,
      ...checks,
      `각 경우에 접기 전 전체의 한쪽 끝에서 두 겹인 부분만큼을 접으면 한 겹인 부분이 남고 두 기록이 모두 맞는다. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 겹인 부분을 펴면 같은 각 하나가 더 생긴다는 사실로 ${deg(x)}와 ${deg(y)}를 해석했다.`,
        `한 겹과 두 겹인 부분의 각도를 더하면 접은 뒤 전체가 된다고 설명했다.`,
        `접는 선을 기준으로 두 각을 먼저 그리고, 예를 들어 작은 각 ${deg(double)}를 큰 각 ${deg(single + double)}에서 빼서 한 겹인 부분을 찾았다.`,
        `접기 전에도 두 겹인 부분 ${deg(double)}를 한 번만 더해 전체를 구했다.`,
      ),
      mark(
        `기록이 가리킬 수 있는 ${a.length * b.length}가지를 나누어 ${pairs.length}가지 짝을 모두 확인했다.`,
        `${angleGroup(pairs[0])}에서 두 기록이 맞음을 보였다.`,
        `두 겹인 각의 크기와 한 겹인 각의 크기를 바꾸어 가며 ${deg(x)}가 ${names(a)}에, ${deg(y)}가 ${names(b)}에 맞는 짝을 모두 골랐다.`,
        `두 기록이 가리키는 곳을 한 가지로만 정해 ${angleGroup(pairs.at(-1)!)}를 빠뜨렸다.`,
      ),
    ],
  };
}

export const folds: ReasoningFamily = {
  id: "reasoning-g4-motion-folds",
  grade: "초4",
  section: "1-2-4 각의 크기를 어림하고 각도의 합과 차 계산하기",
  difficulty: "심화중",
  title: "종이를 접고 남긴 기록",
  insight:
    "종이를 펴면 한 부분의 각도를 한 번 더 세게 된다. 각 기록이 가리킬 수 있는 곳에 따라 같은 부분을 몇 번 더하거나 뺄지 가려야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [one, x, two, y] = read(
      content,
      /^부채 모양 종이를 꼭짓점을 지나는 선을 따라 작은 쪽이 큰 쪽 위에 포개지게 접었다\. 한 겹인 부분과 두 겹인 부분이 하나씩 생겼다\. 같은 꼭짓점에서 잰 두 기록이 있다\.\n\n([가-힣 ]{3,40})의 각도는 \$([1-9]\d{0,2})\^\\circ\$이다\. ([가-힣 ]{3,40})의 각도는 \$([1-9]\d{0,2})\^\\circ\$이다\. 한 겹인 부분과 두 겹인 부분의 각도를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오\.$/,
      figure,
    );
    const first = one.split(" 또는 "),
      second = two.split(" 또는 ");
    const all = [...first, ...second];
    check(
      new Set(all).size === all.length &&
        all.every((s) => Object.values(label).includes(s)) &&
        +x < 180 &&
        +y < 180,
    );
    // A whole-degree record for the original and single layer can leave
    // half a degree. Include those solutions in the search and refuse them.
    const out: number[][] = [];
    for (let wide = 2; wide < 360; wide += 2) {
      for (let folded = 1; folded * 2 < wide; folded++) {
        const d = folded / 2,
          e = wide / 2 - 2 * d;
        const visible: Record<string, number> = {
          "접기 전 전체": wide / 2,
          "접은 뒤 전체": wide / 2 - d,
          "한 겹인 부분": e,
          "두 겹인 부분": d,
        };
        if (
          !first.some((s) => visible[s] === +x) ||
          !second.some((s) => visible[s] === +y)
        )
          continue;
        check(Number.isInteger(d));
        out.push([e, d]);
      }
    }
    check(out.length);
    return possibilities(out);
  },
};
