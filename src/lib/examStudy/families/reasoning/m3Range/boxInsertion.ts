import type { ReasoningCase } from "../types";
import { quartiles } from "./boxConvention";
import { mark, questions, rangeFamily } from "./shared";

const words = {
  same: "$#$이다",
  shorter: "$#$보다 작다",
  atLeast: "$#$ 이상이다",
};
const signs = { same: "=", shorter: "<", atLeast: "\\ge " };
const prompt = questions(
  ["six", "eight", "ten", "twelve"],
  ["same", "shorter", "atLeast"],
  ["find"],
  (size, rule) => {
    const data = Array({ six: 5, eight: 7, ten: 9, twelve: 11 }[size])
      .fill("$#$")
      .join(", ");
    return `자료 ${data}에 자연수 $x$를 하나 더 넣어 상자그림을 그리면 상자의 길이는 ${words[rule]}. 같은 값이 나와도 각각 센다. ${quartiles} 가능한 $x$를 모두 구하고 그 이유를 설명하시오.`;
  },
);
const inputs: readonly (readonly [readonly number[], number])[] = [
  [[3, 6, 11, 15, 19], 10],
  [[6, 8, 12, 16, 20], 11],
  [[3, 7, 9, 15, 18], 11],
  [[5, 8, 11, 17, 21, 24, 28], 16],
  [[3, 7, 11, 13, 15, 17, 22], 9],
  [[9, 15, 19, 24, 28, 32, 34], 17],
  [[2, 4, 6, 9, 13, 18, 21, 23, 27], 16],
  [[7, 9, 14, 16, 21, 25, 29, 31, 36], 19],
  [[5, 8, 11, 16, 20, 25, 27, 33, 38], 20],
  [[5, 10, 14, 19, 24, 28, 34, 39, 44, 47, 52], 29],
  [[3, 7, 13, 15, 18, 20, 22, 26, 28, 33, 38], 16],
  [[3, 5, 10, 13, 17, 19, 23, 26, 32, 36, 41], 21],
];

type Range = [number, number];
function display(segments: Range[]) {
  if (!segments.length) throw Error("조건에 맞는 자연수가 없습니다.");
  return segments
    .map(([l, h]) => {
      if (l === h) return `$x=${l}$`;
      if (h === Infinity) return `$x\\ge ${l}$`;
      return l === 1 ? `$x\\le ${h}$` : `$${l}\\le x\\le ${h}$`;
    })
    .join(" 또는 ");
}

function make([raw, t]: (typeof inputs)[number], index: number): ReasoningCase {
  const { b: rule, print } = prompt.at(index);
  const n = raw.length + 1,
    half = n / 2,
    paired = half % 2 === 0;
  const r = Math.ceil(half / 2),
    a = raw[r - 2],
    b = raw[r - 1 + Number(paired)];
  const c = raw[raw.length - r - Number(paired)],
    d = raw[raw.length - r + 1];
  const lower = raw[r - 1],
    upper = raw[raw.length - r],
    offset = paired ? upper - lower : 0;
  const height = (paired ? 2 : 1) * t - offset,
    left = c - height,
    right = b + height;
  const hasLeft = left >= a,
    hasRight = right <= d;
  if (height <= c - b || (!hasLeft && !hasRight))
    throw Error("상자의 길이 조건을 확인해야 합니다.");
  const intervals: Range[] = [];
  if (rule === "shorter") {
    intervals.push([hasLeft ? left + 1 : 1, hasRight ? right - 1 : Infinity]);
  } else {
    if (hasLeft) intervals.push([rule === "same" && left > a ? left : 1, left]);
    if (hasRight)
      intervals.push([right, rule === "same" && right < d ? right : Infinity]);
  }
  const answer = display(intervals),
    op = signs[rule];
  const reverse = { same: "=", shorter: ">", atLeast: "\\le " }[rule];
  const compare = (m: number) =>
    m === height ? "" : (m > height ? ">" : "<") + height;
  const strictBounds = [
    ...(hasLeft ? [`$x>${left}$에서 $x\\ge ${left}+1=${left + 1}$`] : []),
    ...(hasRight ? [`$x<${right}$에서 $x\\le ${right}-1=${right - 1}$`] : []),
  ];
  const parity = paired
    ? `각 끝에서 $${r}$번째와 $${r + 1}$번째 값의 평균을 구한다. 한 값만 넣으므로 원래 $${r}$번째 값은 그대로이거나 한 자리만 밀려 반드시 포함된다. 나머지 값을 작은 쪽은 $p$, 큰 쪽은 $q$라 한다.`
    : `각 끝에서 $${r}$번째 값을 읽는다. 작은 쪽의 값을 $p$, 큰 쪽의 값을 $q$라 한다.`;
  const condition = paired
    ? `상자의 길이 $w$는 두 사분위수의 차이므로 $2w=(${upper}+q)-(${lower}+p)$이다. 따라서 $2w=${upper}-${lower}+q-p=${offset}+q-p$이고 $w${op}${t}$에서 $q-p${op}2\\times ${t}-${offset}=${2 * t}-${offset}=${height}$이다.`
    : `상자의 길이는 제$3$사분위수에서 제$1$사분위수를 뺀 값이므로 조건은 $q-p${op}${height}$이다.`;
  const edges = [
    ...(hasLeft ? [`$x=${left}$에서 $q-p=${c}-${left}=${height}$`] : []),
    ...(hasRight ? [`$x=${right}$에서 $q-p=${right}-${b}=${height}$`] : []),
  ];
  return {
    parameters: { data: raw, [rule]: t },
    branch: paired
      ? "두 자리의 평균이 바뀌는 경우"
      : "가운데 한 자리가 바뀌는 경우",
    content: print(...raw, t),
    answer,
    steps: [
      `새 자료는 $${raw.length}+1=${n}$개이고 양쪽은 $${n}\\div 2=${half}$개씩이다. 사분위수의 자리가 어떻게 달라지는지 보려면 ${parity}`,
      `작은 쪽에서 ${paired ? `고정되는 값은 $${lower}$이다. ` : ""}$x\\le ${a}$이면 원래 $${r - 1}$번째 값이 한 자리 밀려 $p=${a}$이다. $${a}\\le x\\le ${b}$이면 $x$가 해당 자리에 들어가 $p=x$이고, $x\\ge ${b}$이면 $p=${b}$이다.`,
      `큰 쪽에서 ${paired ? `고정되는 값은 $${upper}$이다. ` : ""}$x\\ge ${d}$이면 큰 값부터 $${r - 1}$번째였던 값이 밀려 $q=${d}$이다. $${c}\\le x\\le ${d}$이면 $q=x$이고, $x\\le ${c}$이면 $q=${c}$이다. 같은 값끼리 자리를 바꿔도 결과는 같다.`,
      condition,
      `$${b}\\le x\\le ${c}$이면 $q-p=${c}-${b}=${c - b}<${height}$이므로 이 구간은 ${rule === "shorter" ? "모두 맞는다" : "모두 제외한다"}.`,
      `$x\\le ${b}$에서는 $q=${c}$이다. $x\\le ${a}$이면 $q-p=${c}-${a}=${c - a}${compare(c - a)}$이다. $${a}\\le x\\le ${b}$이면 $${c}-x${op}${height}$에서 $x${reverse}${c}-${height}=${left}$이다.${!hasLeft ? ` $${left}<${a}$이므로 이쪽은 ${rule === "shorter" ? "모두 맞는다" : "불가능하다"}.` : ""}`,
      `$x\\ge ${c}$에서는 $p=${b}$이다. $x\\ge ${d}$이면 $q-p=${d}-${b}=${d - b}${compare(d - b)}$이다. $${c}\\le x\\le ${d}$이면 $x-${b}${op}${height}$에서 $x${op}${height}+${b}=${right}$이다.${!hasRight ? ` $${right}>${d}$이므로 이쪽은 ${rule === "shorter" ? "모두 맞는다" : "불가능하다"}.` : ""}`,
      `${edges.join(", ")}이다. ${paired ? `이때 $w=(${offset}+${height})\\div 2=${offset + height}\\div 2=${t}$이다.` : `이때 상자의 길이는 $${t}$이다.`} ${rule === "shorter" ? `경곗값을 빼면 자연수 조건에 의해 ${strictBounds.join(", ")}이다.` : "경곗값도 조건에 맞는다."} 각 구간의 해를 모으면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `각 끝에서 ${paired ? `$${r}$번째와 $${r + 1}$번째 두 자리` : `$${r}$번째 한 자리`}를 찾아 $p,q$가 변하는 구간을 나누었다.`,
        `작은 쪽에 $${half}$개가 놓여 사분위수의 자리를 결정함을 밝혔다.`,
        `삽입한 자리마다 정렬한 뒤 정해진 두 사분위수를 직접 읽었다.`,
        `추가 전의 자료 수인 $${raw.length}$개를 기준으로 사분위수를 정했다.`,
      ),
      mark(
        `길이 조건을 $q-p${op}${height}$로 바꾸고 가운데 구간에서 $${c - b}$를 얻었다.`,
        `$${b}\\le x\\le ${c}$에서 두 사분위수가 일정함을 확인했다.`,
        `양 끝에서 사분위수를 각각 구하고 한쪽만 변할 때 상자 길이의 변화를 추적했다.`,
        paired
          ? `짝수 개의 중앙값을 구할 때 두 값의 합을 반으로 나누지 않았다.`
          : `최댓값과 최솟값의 차를 상자의 길이로 잘못 썼다.`,
      ),
      mark(
        `왼쪽의 $${left}$와 오른쪽의 $${right}$를 각각의 범위와 대조하고 해를 합쳤다.`,
        hasLeft
          ? `$x=${left}$에서 주어진 수와 상자 길이가 같음을 보였다.`
          : `$x=${right}$에서 주어진 수와 상자 길이가 같음을 보였다.`,
        `기존 최댓값까지 자연수를 직접 대입하고 그 이상에서는 두 사분위수가 변하지 않음을 보였다.`,
        rule === "shorter"
          ? `길이가 $${t}$인 경곗값까지 답에 넣었다.`
          : `길이가 $${t}$인 경곗값을 빠뜨렸다.`,
      ),
    ],
  };
}
export const boxInsertion = rangeFamily({
  id: "reasoning-m3-range-box-insertion",
  section: "상자그림",
  difficulty: "심화중",
  title: "자료에 더 넣은 한 개의 값",
  insight:
    "자료 하나가 들어가는 위치에 따라 어떤 사분위수가 변하는지 알아내고 길이가 일정해지는 구간까지 살펴야 한다.",
  cases: inputs.map(make),
  solve(content, figure) {
    const { b, values } = prompt.read(content, figure);
    const t = values[values.length - 1],
      numbers = values.slice(0, -1),
      end = Math.max(...numbers) + 1;
    function median(data: number[]) {
      return (
        (data[Math.floor((data.length - 1) / 2)] +
          data[Math.floor(data.length / 2)]) /
        2
      );
    }
    const spans: Range[] = [];
    // Past the largest reading the new entry is always last, so checking
    // one such value certifies the entire unbounded tail as well.
    for (let x = 1; x <= end; x++) {
      const data = [...numbers, x].sort((a, b) => a - b),
        k = data.length / 2;
      const width = median(data.slice(k)) - median(data.slice(0, k));
      if (b === "same" ? width !== t : b === "shorter" ? width >= t : width < t)
        continue;
      const prev = spans.at(-1);
      if (prev && prev[1] === x - 1) prev[1] = x;
      else spans.push([x, x]);
    }
    const tail = spans.at(-1);
    if (tail && tail[1] === end) tail[1] = Infinity;
    return display(spans);
  },
});
