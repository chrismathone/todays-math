import { n } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  capacity,
  divide,
  mark,
  minus,
  only,
  plus,
  reach,
  read,
  times,
} from "./common";

type Recordings = readonly [
  firstRed: number,
  firstBlue: number,
  secondRed: number,
  secondBlue: number,
  vase: number,
  bottle: number,
];
const records: readonly Recordings[] = [
  [5, 1, 3, 4, 4, 5],
  [4, 4, 2, 9, 4, 6],
  [7, 3, 4, 7, 3, 7],
  [4, 2, 1, 7, 6, 8],
  [7, 1, 3, 6, 4, 9],
  [4, 2, 2, 7, 2, 7],
  [4, 3, 1, 7, 4, 8],
  [7, 1, 2, 3, 7, 4],
  [9, 4, 4, 7, 6, 3],
  [6, 3, 1, 7, 8, 4],
  [6, 2, 2, 5, 9, 3],
  [8, 3, 3, 5, 8, 6],
  [6, 2, 4, 5, 8, 9],
  [4, 1, 1, 5, 3, 8],
  [5, 4, 2, 6, 9, 2],
  [8, 2, 3, 4, 5, 4],
];

function result(vaseLarger: boolean, red: number, blue: number) {
  const pours = [
    red && `빨간 컵 ${n(red)}번`,
    blue && `파란 컵 ${n(blue)}번`,
  ].filter(Boolean);
  return `${vaseLarger ? "꽃병" : "물병"}, ${pours.join(" 또는 ")}`;
}

function make([
  firstRed,
  firstBlue,
  secondRed,
  secondBlue,
  vase,
  bottle,
]: Recordings): ReasoningCase {
  const red = firstRed - secondRed;
  const blue = secondBlue - firstBlue;
  const useBlue = vase % red === 0;
  const [known, other] = useBlue
    ? ["파란 컵", "빨간 컵"]
    : ["빨간 컵", "파란 컵"];
  const [group, swap] = useBlue ? [blue, red] : [red, blue];
  const [from, to] = useBlue ? ["꽃병", "물병"] : ["물병", "꽃병"];
  const [turns, given] = useBlue ? [vase, bottle] : [bottle, vase];
  const batches = turns / swap;
  const converted = batches * group;
  const greater = converted > given;
  const [big, small] = greater ? [converted, given] : [given, converted];
  const diff = big - small;
  const [largeName, smallName] = greater ? [from, to] : [to, from];
  const expanded = diff * swap;
  const limit = Math.floor(expanded / group);
  const both = limit * group === expanded;
  const alternative = both ? limit : 0;
  const answer = result(
    largeName === "꽃병",
    useBlue ? alternative : diff,
    useBlue ? diff : alternative,
  );
  const test =
    limit === 0
      ? `한 곳에 한 번씩만 부어도 ${times(1, group)}번이 필요해 ${expanded}번으로는 부족하다. 따라서 ${other} 한 번이 이미 차이보다 크다.`
      : `한 곳에 ${other}으로 ${limit}번씩 부으면 모두 ${times(limit, group)}번으로 부족하고, ${limit + 1}번씩이면 ${times(limit + 1, group)}번으로 너무 많다. 그 사이에 온전히 부을 수 있는 횟수는 없으므로 ${other}으로는 안 된다.`;
  return {
    parameters: { firstRed, firstBlue, secondRed, secondBlue, vase, bottle },
    branch: both
      ? "두 컵 모두 가능"
      : useBlue
        ? "파란 컵만 가능"
        : "빨간 컵만 가능",
    content: `그릇은 모두 비어 있고 매번 컵을 가득 채워 물을 남김없이 붓습니다. 같은 양동이가 처음에는 빨간 컵 ${firstRed}번과 파란 컵 ${firstBlue}번으로, 비운 뒤에는 빨간 컵 ${secondRed}번과 파란 컵 ${secondBlue}번으로 꼭 찼습니다. 꽃병은 빨간 컵 ${vase}번으로, 물병은 파란 컵 ${bottle}번으로 꼭 찼습니다. 들이가 더 큰 병을 찾으세요. 두 병의 들이 차만큼 한 가지 컵으로만 부을 때 가능한 컵의 색과 횟수를 모두 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `다른 컵으로 부은 횟수만으로는 들이를 비교할 수 없다. 양동이를 두 번 가득 채운 물의 양이 같으므로 양쪽에서 같은 컵으로 같은 횟수만큼 덜어 내면 남은 양도 같다.`,
      `양쪽에서 빨간 컵 ${secondRed}번과 파란 컵 ${firstBlue}번만큼씩을 덜어 낸다. 처음에는 빨간 컵만 ${minus(firstRed, secondRed)}번, 나중에는 파란 컵만 ${minus(secondBlue, firstBlue)}번 부을 양이 남는다. 따라서 빨간 컵 ${red}번과 파란 컵 ${blue}번은 물의 양이 같다.`,
      `${from}에 부은 ${other} ${turns}번을 ${swap}번씩 묶으면 ${divide(turns, swap)}묶음이다. 한 묶음은 ${known} ${group}번과 같으므로 ${from}은 ${known}으로 ${times(group, batches)}번 부으면 꼭 찬다.`,
      `${to}은 ${known}으로 ${given}번 부으면 꼭 찬다. 같은 컵으로 ${largeName}에 ${big}번, ${smallName}에 ${small}번 부으므로 ${largeName}의 들이가 더 크고 차이는 ${minus(big, small)}번 부을 양이다.`,
      ...(both
        ? [
            `차이인 ${known} ${diff}번을 ${group}번씩 묶으면 ${divide(diff, group)}묶음이다. 한 묶음이 ${other} ${swap}번과 같으므로 ${other}으로도 ${times(swap, diff / group)}번 부으면 된다.`,
            `실제로 ${other} ${limit}번을 ${swap}번씩 ${divide(limit, swap)}묶음으로 바꾸면 ${known} ${times(group, limit / swap)}번이 되므로 두 가지 방법으로 부은 양이 같다.`,
          ]
        : [
            `차이를 ${other}만으로 잴 수 있는지 알려면 ${known} ${group}번씩 묶을 수 있게 차이만큼의 물을 여러 곳에 담아 보면 된다. 차이만큼씩 ${group}곳에 담으면 모두 ${known} ${times(diff, group)}번이다. ${group}번씩 ${divide(diff * group, group)}묶음이므로 ${other}으로는 모두 ${times(swap, diff)}번이다.`,
            `${other}으로도 차이만큼 정확히 부을 수 있다면 ${expanded}번을 ${group}곳에 똑같이 나눌 수 있어야 한다. ${test}`,
          ]),
      `${smallName}을 가득 채운 물을 ${largeName}에 옮기고 ${known}으로 ${diff}번 더 부으면 ${plus(small, diff)}번 부은 양으로 ${largeName}이 꼭 찬다. 같은 컵으로 한 번이라도 더 붓거나 덜 부으면 양이 달라진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 기록에서 빨간 컵 ${secondRed}번과 파란 컵 ${firstBlue}번을 함께 빼서 빨간 컵 ${red}번과 파란 컵 ${blue}번의 양이 같음을 보인다.`,
        `두 기록을 비교하여 빨간 컵을 부은 횟수의 차가 ${red}번임을 구한다.`,
        `두 기록을 색깔별로 한 칸에 한 컵씩 그려 같은 색끼리 지운 뒤 빨강 ${red}칸과 파랑 ${blue}칸이 같은 양을 나타냄을 보인다.`,
        `색을 가리지 않고 양동이에 부은 횟수의 합 ${firstRed + firstBlue}번과 ${secondRed + secondBlue}번만 비교한다.`,
      ),
      mark(
        `${from}을 ${known} ${converted}번으로 바꾸어 ${to}의 ${given}번과 비교하고 차이가 ${diff}번임을 보인다.`,
        `${from}에 부은 ${turns}번에서 ${swap}번씩 ${batches}묶음을 찾는다.`,
        `${known}으로 ${small}번씩 양쪽에 붓고 한쪽만 ${diff}번 더 부어야 ${big}번이 되는 것을 보인다.`,
        `서로 다른 컵을 쓴 채 ${vase}번과 ${bottle}번 중 많이 부은 병의 들이가 더 크다고 정한다.`,
      ),
      mark(
        both
          ? `차이인 ${known} ${diff}번을 ${group}번씩 묶고 ${other} ${limit}번으로 바꾸어 검산한다.`
          : `차이만큼씩 ${group}곳에 모으면 ${other} ${expanded}번이므로 한 곳에 ${limit}번씩으로는 부족하고 ${limit + 1}번씩으로는 넘침을 보인다.`,
        both
          ? `차이 안에 ${known}으로 ${group}번씩 묶은 것이 ${diff / group}묶음 있음을 찾는다.`
          : `차이만큼씩 ${group}곳에 담은 물의 양을 ${known} ${diff * group}번으로 구한다.`,
        `${other}으로 한 번씩 더 부은 양을 각각 ${group}묶음씩 모아 ${known}으로 바꾸고, ${diff * group}번과 같아지는지 또는 건너뛰는지 확인한다.`,
        both
          ? `${known}으로 ${diff}번이면 된다는 것만 적고 ${other}으로 ${limit}번 붓는 방법을 빠뜨린다.`
          : `${other}으로 ${limit + 1}번 부으면 조금 넘는다는 것을 무시하고 답에 넣는다.`,
      ),
    ],
  };
}

export const cups = reach({
  id: "reasoning-g3-reach-cups",
  section: capacity,
  title: "양동이와 두 병",
  difficulty: "심화중",
  insight:
    "두 기록에서 같은 물의 양을 덜어 내야 서로 바꿀 수 있는 컵의 횟수가 드러난다. 한 가지 컵으로 차이를 구한 뒤 다른 컵만으로도 그 양을 정확히 만들 수 있는지 확인해야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [r1, b1, r2, b2, vase, bottle] = read(
      content,
      figure,
      /^그릇은 모두 비어 있고 매번 컵을 가득 채워 물을 남김없이 붓습니다\. 같은 양동이가 처음에는 빨간 컵 \$([1-9])\$번과 파란 컵 \$([1-9])\$번으로, 비운 뒤에는 빨간 컵 \$([1-9])\$번과 파란 컵 \$([1-9])\$번으로 꼭 찼습니다\. 꽃병은 빨간 컵 \$([1-9])\$번으로, 물병은 파란 컵 \$([1-9])\$번으로 꼭 찼습니다\. 들이가 더 큰 병을 찾으세요\. 두 병의 들이 차만큼 한 가지 컵으로만 부을 때 가능한 컵의 색과 횟수를 모두 구하고, 그 이유를 써 보세요\.$/,
    ).map(Number);
    if (r1 === r2 || b1 === b2)
      throw new Error("두 기록이 컵의 크기를 정해 주지 않습니다.");
    // Search in a common small unit. With one-digit records the two
    // nonzero count changes (swapped) always give a witness within 1..8
    // when the records agree. Evaluate the two FULL records independently.
    const answers = new Set<string>();
    for (let r = 1; r <= 8; r++)
      for (let b = 1; b <= 8; b++) {
        if (r1 * r + b1 * b !== r2 * r + b2 * b) continue;
        const a = vase * r,
          z = bottle * b;
        if (a === z) continue;
        const count = (size: number) => {
          for (let extra = 1; extra <= Math.max(a, z); extra++)
            if (Math.min(a, z) + extra * size === Math.max(a, z)) return extra;
          return 0;
        };
        const red = count(r),
          blue = count(b);
        if (red || blue) answers.add(result(a > z, red, blue));
      }
    return only([...answers]);
  },
});
