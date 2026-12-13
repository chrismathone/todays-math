import type { ReasoningCase } from "../types";
import {
  divide,
  fraction,
  list,
  mark,
  minus,
  n,
  plus,
  read,
  requireGivens,
  shares,
  sum,
  times,
  unitShare,
} from "./common";

type Schedule = readonly [
  size: number,
  first: number,
  second: number,
  third: number,
  fourth: number,
  fifth: number,
];
const events: readonly Schedule[] = [
  [12, 2, 6, 3, 4, 4],
  [18, 2, 9, 3, 6, 6],
  [24, 2, 8, 3, 6, 6],
  [24, 3, 6, 4, 8, 4],
  [30, 2, 5, 3, 6, 3],
  [30, 2, 6, 3, 5, 5],
  [36, 2, 6, 3, 3, 4],
  [24, 2, 4, 2, 8, 3],
  [24, 2, 8, 3, 4, 6],
  [24, 3, 6, 3, 8, 4],
  [36, 2, 4, 2, 9, 3],
  [36, 2, 6, 2, 9, 4],
  [24, 2, 4, 3, 3, 3],
  [24, 3, 8, 3, 8, 6],
  [30, 2, 6, 3, 3, 5],
  [36, 2, 4, 2, 4, 3],
];
const result = (least: number, overlap: number[]) =>
  `출전한 학생 ${n(least)}명, 둘째와 넷째 경기에 모두 출전한 학생 ${list(overlap, "명")}`;

function make([size, ...denominators]: Schedule): ReasoningCase {
  const counts = denominators.map((d) => size / d);
  const [a, b, c, d, e] = counts;
  const ends = a + e;
  const visits = sum(counts);
  const least = Math.max(ends, Math.ceil(visits / 2));
  const other = least - ends;
  const missed = 2 * least - visits;
  const overlap = other > 0 && missed === 1 ? [other - 1, other] : [other];
  const answer = result(least, overlap);
  const limit =
    other === 0
      ? `첫 경기와 마지막 경기에 나누어 출전하는 ${ends}명만으로도 ${times(2, ends)}자리까지 맡을 수 있다. 아직 이 인원으로 실제 배치할 수 있는지는 확인해야 한다.`
      : `${minus(least, 1)}명이 모두 두 번씩 뛰어도 ${times(2, least - 1)}자리로 ${visits}자리에 못 미친다. ${least}명이면 ${times(2, least)}자리까지 맡을 수 있다. 따라서 적어도 ${least}명이 필요하다.`;
  const restriction =
    other === 0
      ? `${least}명으로 배치하면 모두 첫 경기나 마지막 경기에 뛴다. 첫 경기에 뛴 학생은 둘째 경기에, 마지막 경기에 뛴 학생은 넷째 경기에 못 뛰므로 둘째와 넷째 경기에 모두 뛸 수 있는 학생은 ${minus(least, ends)}명이다.`
      : `${least}명 중 첫 경기에도 마지막 경기에도 나가지 않는 학생은 ${minus(least, ends)}명이다. 둘째와 넷째 경기에 모두 뛰는 학생은 첫 경기와 마지막 경기를 뛸 수 없으므로 이 ${other}명 안에 있다. 또 이 학생들이 두 번 뛰려면 이웃하지 않은 둘째와 넷째 경기에 뛰는 길밖에 없다.`;
  const proof = overlap.flatMap((p) => {
    // The first and last teams are disjoint. Assign unused people to
    // match three only, so they are never required in consecutive matches.
    const single = other - p,
      second = b - p,
      fourth = d - p;
    const freeFirst = a - fourth,
      freeLast = e - second;
    const need = c - single;
    const takeFirst = Math.min(freeFirst, need);
    const intro =
      other === 0
        ? `첫 경기에 ${a}명, 마지막 경기에 다른 ${e}명을 세운다.`
        : `첫 경기 ${a}명과 마지막 경기 ${e}명을 서로 다르게 뽑는다. 나머지 ${other}명 중 ${p}명을 둘째와 넷째 경기에 모두 배정한다. ${single ? `${minus(other, p)}명은 셋째 경기에만 배정한다.` : "이로써 나머지 학생을 모두 배정했다."}`;
    return [
      `${intro} 둘째 경기에 더 필요한 ${minus(b, p)}명은 마지막 경기의 ${e}명 중에서, 넷째 경기에 더 필요한 ${minus(d, p)}명은 첫 경기의 ${a}명 중에서 뽑는다.`,
      `셋째 경기에 더 나갈 수 있는 학생은 첫 경기 쪽에 ${minus(a, fourth)}명, 마지막 경기 쪽에 ${minus(e, second)}명이다. 모두 ${plus(freeFirst, freeLast)}명 중 ${minus(c, single)}명이 더 필요하므로 첫 경기 쪽에서 ${takeFirst}명, 마지막 경기 쪽에서 ${minus(need, takeFirst)}명을 뽑으면 된다.`,
      `이렇게 하면 둘째는 ${plus(p, second)}명, 넷째는 ${plus(p, fourth)}명이다. 셋째는 두 쪽에서 ${plus(takeFirst, need - takeFirst)}명${single ? `에 따로 뽑은 한 명을 보태어 ${plus(need, single)}명` : ""}이다. 첫 경기와 마지막 경기를 함께 뛰거나 연달아 두 경기를 뛴 학생은 없고 둘째와 넷째에 모두 뛴 학생은 ${p}명이다.`,
    ];
  });
  return {
    parameters: { size, denominators },
    branch:
      other === 0
        ? "첫 경기와 마지막 경기만으로 인원 결정"
        : missed === 1
          ? "한 명이 한 번 뛰어 두 가지 가능"
          : "모두 두 번씩 뛰어야 가능",
    content: `우리 반은 모두 ${size}명입니다. 다섯 경기의 출전 인원은 차례로 반 전체의 ${denominators.map((x) => fraction(1, x)).join(", ")}입니다. 같은 학생이 두 경기에 연달아 출전하거나 첫 경기와 마지막 경기에 모두 출전할 수는 없습니다. 적어도 몇 명이 필요하며, 그때 둘째와 넷째 경기에 모두 뛰는 학생 수는 몇 명이 될 수 있는지 빠짐없이 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `반 전체를 분모만큼의 모둠으로 똑같이 나누면 한 모둠의 학생 수가 그 경기의 출전 인원이다. 차례로 ${denominators.map((v) => divide(size, v) + "명").join(", ")}이다.`,
      `첫 경기와 마지막 경기에는 같은 학생이 나갈 수 없으므로 이 두 경기에만 서로 다른 ${plus(a, e)}명이 필요하다.`,
      `첫 경기와 마지막 경기도 이웃으로 보면 어느 경기에 나가든 양옆 두 경기에는 나갈 수 없다. 남은 두 경기 역시 서로 이웃하므로 그중 한 경기에만 나갈 수 있다. 따라서 한 학생은 많아야 두 번 뛴다.`,
      `둘째와 넷째에 필요한 자리는 ${plus(b, d)}자리이다. 셋째까지 ${plus(b + d, c)}자리이고 첫 경기와 마지막 경기까지 모두 ${plus(ends, b + c + d)}자리이다. ${limit}`,
      restriction,
      ...(other
        ? [
            missed === 0
              ? `모두 두 번씩 뛰어야 ${times(2, least)}자리가 채워진다. 따라서 이 ${other}명이 모두 둘째와 넷째에 뛴다.`
              : `모두 두 번씩 뛸 때보다 ${minus(2 * least, visits)}자리만 적다. 따라서 한 명만 한 번 뛰고 나머지는 두 번씩 뛴다. 한 번만 뛰는 학생이 이 ${other}명 안에 있으면 ${minus(other, 1)}명, 밖에 있으면 ${other}명이 둘째와 넷째에 모두 뛴다.`,
          ]
        : []),
      ...proof,
      `이 배치에는 첫 경기와 마지막 경기의 ${ends}명과 그 밖의 ${other}명, 모두 ${plus(ends, other)}명이 필요하고 반 전체 ${size}명을 넘지 않는다. 따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `단위분수만큼을 구해 다섯 경기의 인원 ${list(counts, "명")}과 필요한 자리 ${visits}개를 구한다.`,
        `반 전체 ${size}명을 첫 분모에 맞게 나누어 한 묶음 ${a}명을 구한다.`,
        `경기마다 한 묶음의 인원을 분모만큼 모으면 ${size}명이 되는지 곱셈으로 확인한다.`,
        `뒤 경기에서 이미 뛴 학생 수를 뺀 뒤의 인원을 새 전체로 삼는다.`,
      ),
      mark(
        `첫 경기와 마지막 경기의 ${ends}명이 달라야 하고 한 사람이 두 번까지만 뛰므로 적어도 ${least}명이 필요함을 설명한다.`,
        `첫 경기와 마지막 경기에 서로 다른 ${ends}명이 필요함을 설명한다.`,
        `셋째를 뛴 학생은 둘째와 넷째에 나갈 수 없다는 점과 첫 경기와 마지막 경기가 겹칠 수 없다는 점으로 가능한 두 경기씩의 짝을 모두 적어 인원의 한계를 보인다.`,
        `첫째, 셋째, 다섯째를 한 사람이 뛸 수 있다고 보고 세 자리를 맡긴다.`,
      ),
      mark(
        `첫 경기와 마지막 경기에 모두 빠진 ${other}명의 출전 횟수를 따져 두 경기에 함께 뛰는 인원 ${list(overlap, "명")}을 가려내고 가능한 경우마다 ${least}명으로 배치한다.`,
        `${least}명 중 첫 경기나 마지막 경기에 뛴 사람을 빼면 ${other}명이 남음을 보인다.`,
        `학생 ${least}명의 이름 옆에 참가할 경기를 적어 두 경기씩 맡긴 인원과 한 경기만 맡긴 인원을 구별하고 둘째와 넷째를 함께 맡는 모든 수를 확인한다.`,
        `둘째와 넷째에 모두 뛸 사람을 첫 경기의 ${a}명 중에서도 고른다.`,
      ),
    ],
  };
}

export const matches = shares({
  id: "reasoning-g3-shares-matches",
  section: unitShare,
  difficulty: "심화상",
  title: "운동회의 다섯 경기",
  insight:
    "경기마다 필요한 한 묶음의 크기를 찾고 서로 다른 학생이 필요한 두 경기와 한 학생이 뛸 수 있는 횟수를 함께 살펴야 한다. 그 인원으로 가능한 배치도 보여야 한다.",
  cases: events.map(make),
  solve(content, figure) {
    const [size, ...ds] = read(
      content,
      figure,
      /^우리 반은 모두 \$([1-9]\d?)\$명입니다\. 다섯 경기의 출전 인원은 차례로 반 전체의 \$\\frac\{1\}\{([2-9])\}\$, \$\\frac\{1\}\{([2-9])\}\$, \$\\frac\{1\}\{([2-9])\}\$, \$\\frac\{1\}\{([2-9])\}\$, \$\\frac\{1\}\{([2-9])\}\$입니다\. 같은 학생이 두 경기에 연달아 출전하거나 첫 경기와 마지막 경기에 모두 출전할 수는 없습니다\. 적어도 몇 명이 필요하며, 그때 둘째와 넷째 경기에 모두 뛰는 학생 수는 몇 명이 될 수 있는지 빠짐없이 구하고 이유를 설명하세요\.$/,
    ).map(Number);
    requireGivens(ds.every((x) => size % x === 0));
    const [a, b, c, d, e] = ds.map((x) => size / x);
    // Enumerate disjoint sets of people for the five allowed pairs.
    // For each fixed set of four pair counts, every extra 3+5 pair
    // replaces two remaining singles and strictly improves the total.
    let best = size + 1;
    const overlap = new Set<number>();
    for (let ac = 0; ac <= Math.min(a, c); ac++)
      for (let ad = 0; ad <= Math.min(a - ac, d); ad++)
        for (let bd = 0; bd <= Math.min(b, d - ad); bd++)
          for (let be = 0; be <= Math.min(b - bd, e); be++) {
            const ce = Math.min(c - ac, e - be);
            const singles =
              a -
              ac -
              ad +
              (b - bd - be) +
              (c - ac - ce) +
              (d - ad - bd) +
              (e - be - ce);
            const pupils = singles + ac + ad + bd + be + ce;
            if (pupils < best) {
              best = pupils;
              overlap.clear();
            }
            if (pupils === best) overlap.add(bd);
          }
    requireGivens(best <= size);
    return result(
      best,
      [...overlap].sort((a, b) => a - b),
    );
  },
});
