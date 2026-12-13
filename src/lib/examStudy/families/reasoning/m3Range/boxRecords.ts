import type { ReasoningCase } from "../types";
import { quartiles } from "./boxConvention";
import { list, mark, pairs, questions, rangeFamily } from "./shared";

const centre = {
  median: "전체의 중앙값은 $#$이다.",
  gap: "가운데 두 값의 차는 $#$이다.",
  product: "가운데 두 값의 곱은 $#$이다.",
};
const prompt = questions(
  ["distinct", "repeat"],
  ["median", "gap", "product"],
  ["first", "sum"],
  (order, rule, read) => {
    const known =
      read === "first"
        ? "제$1$사분위수는"
        : "제$1$사분위수와 제$3$사분위수의 합은";
    const sorted =
      order === "distinct"
        ? "서로 다른 자연수 $8$개를 작은 값부터 나열했다."
        : "자연수 $8$개를 작은 값부터 나열했다. 같은 값이 있어도 된다.";
    return `${sorted} 최솟값과 최댓값은 각각 $#$, $#$이고 ${known} $#$이다. 상자그림을 그리면 상자의 길이는 $#$이다. ${centre[rule]} ${quartiles} 가능한 자료가 모두 몇 가지인지 구하고 그 이유를 설명하시오.`;
  },
);
const measurements = [
  [1, 18, 5, 10, 10],
  [2, 20, 21, 12, 9],
  [3, 16, 19, 6, 1],
  [3, 21, 6, 12, 7],
  [2, 22, 5, 13, 112],
  [2, 20, 22, 13, 84],
  [4, 10, 14, 3, 7],
  [6, 16, 8, 6, 12],
  [6, 20, 8, 11, 9],
  [5, 16, 21, 8, 5],
  [6, 22, 28, 11, 144],
  [1, 17, 2, 13, 30],
] as const;

const through = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
function make(
  [min, max, known, width, t]: (typeof measurements)[number],
  i: number,
): ReasoningCase {
  const { a: order, b: rule, goal, print } = prompt.at(i);
  const first = goal === "first",
    strict = order === "distinct",
    step = Number(strict);
  const lt = strict ? "<" : "\\le ",
    gt = strict ? ">" : "\\ge ";
  const l = first ? 2 * known : known - width,
    r = first ? 2 * (known + width) : known + width;
  const summary = first
    ? `$p=${known}$이므로 $q=${known}+${width}=${known + width}$이다. 따라서 $2p=2\\times ${known}=${l}$, $2q=2\\times ${known + width}=${r}$이다.`
    : `$p+q=${known}$이다. 두 식을 빼고 더하면 $2p=${known}-${width}=${l}$, $2q=${known}+${width}=${r}$이다.`;
  const bs = through(min + step, Math.floor((l - step) / 2)),
    gs = through(Math.ceil((r + step) / 2), max - step);
  const cs = bs.map((b) => l - b),
    fs = gs.map((g) => r - g);
  const cMin = Math.min(...cs),
    fMax = Math.max(...fs),
    lo = cMin + step,
    hi = fMax - step;
  const middle: number[][] = [];
  const derivation: string[] = [];
  if (rule === "median") {
    const start = Math.max(lo, 2 * t - hi),
      end = t - step;
    derivation.push(
      `$(d+e)\\div 2=${t}$에서 $d+e=2\\times ${t}=${2 * t}$이다. $e\\le ${hi}$이므로 $d\\ge ${2 * t}-${hi}=${2 * t - hi}$이고, $d${lt}e$이므로 $2d${lt}${2 * t}$, $d${lt}${t}$이다.`,
    );
    const ds = through(start, end);
    for (const d of ds) middle.push([d, 2 * t - d]);
    derivation.push(
      `따라서 $${start}\\le d\\le ${end}$이고 $e=${2 * t}-d$는 차례로 ${ds.map((d) => `$${2 * t}-${d}=${2 * t - d}$`).join(", ")}이다.`,
    );
  } else if (rule === "gap") {
    const ds = through(lo, hi - t);
    for (const d of ds) middle.push([d, d + t]);
    derivation.push(
      `$e-d=${t}$이므로 $e=d+${t}$이다. $e\\le ${hi}$에서 $d\\le ${hi}-${t}=${hi - t}$이다. 따라서 $d$는 ${list(ds)}이고 $e$는 차례로 ${ds.map((d) => `$${d}+${t}=${d + t}$`).join(", ")}이다.`,
    );
  } else {
    const k = Math.floor(Math.sqrt(t - step));
    derivation.push(
      `$d${lt}e$이므로 $d^2${lt}de=${t}$이다. $${k}^2=${k * k}$, $${k + 1}^2=${(k + 1) ** 2}$을 비교하면 $${lo}\\le d\\le ${k}$이다.`,
    );
    const trials = through(lo, k).map((d) => {
      const e = Math.floor(t / d),
        rem = t % d;
      if (!rem && e <= hi) middle.push([d, e]);
      return `$${t}=${d}\\times ${e}${rem ? `+${rem}` : ""}$${e > hi && !rem ? `에서 $${e}>${hi}$` : ""}`;
    });
    derivation.push(
      `${trials.join(", ")}이다. 나머지가 없고 $e\\le ${hi}$인 경우만 남긴다.`,
    );
  }
  const totals: number[] = [];
  const counts = middle.map(([d, e]) => {
    const left = cs.filter((c) => c + step <= d),
      right = fs.filter((f) => e + step <= f);
    totals.push(left.length * right.length);
    return `$(d,e)=(${d},${e})$이면 $c${lt}${d}$에서 $c$는 ${list(left)}이고 $f${gt}${e}$에서 $f$는 ${list(right)}이다. 따라서 $${left.length}\\times ${right.length}=${left.length * right.length}$가지이다.`;
  });
  const [d0, e0] = middle[0];
  const example = [min, l - cMin, cMin, d0, e0, fMax, r - fMax, max];
  const sampleCheck =
    rule === "median"
      ? `$(${d0}+${e0})\\div 2=${d0 + e0}\\div 2=${t}$`
      : rule === "gap"
        ? `$${e0}-${d0}=${t}$`
        : `$${d0}\\times ${e0}=${t}$`;
  const total = totals.reduce((a, b) => a + b, 0),
    answer = `$${total}$가지`;
  const check = first
    ? `$p=${l}\\div 2=${known}$`
    : `$p+q=(${l}+${r})\\div 2=${l + r}\\div 2=${known}$`;
  return {
    parameters: { order, min, max, [goal]: known, width, [rule]: t },
    content: print(min, max, known, width, t),
    answer,
    branch: strict
      ? "이웃한 값이 모두 다른 자료"
      : "이웃한 값이 같아도 되는 자료",
    steps: [
      `사분위수를 구하는 자리를 표시하기 위해 자료를 작은 순서로 쓰면 $${min},b,c,d,e,f,g,${max}$이다. 각 절반은 $8\\div 2=4$개이므로 제$1$, 제$3$사분위수를 각각 $p,q$라 하면 $b+c=2p$, $f+g=2q$이다.`,
      `상자의 길이에서 $q-p=${width}$이다. ${summary}`,
      `$${min}${lt}b$이고 $b${lt}c$에서 $2b${lt}${l}$이므로 $b$는 ${list(bs)}이다. $c=${l}-b$는 차례로 ${bs.map((b) => `$${l}-${b}=${l - b}$`).join(", ")}이다.`,
      `$g${lt}${max}$이고 $g${gt}f$에서 $2g${gt}${r}$이므로 $g$는 ${list(gs)}이다. $f=${r}-g$는 차례로 ${gs.map((g) => `$${r}-${g}=${r - g}$`).join(", ")}이다.`,
      `$c$의 최솟값은 $${cMin}$, $f$의 최댓값은 $${fMax}$이다. $c${lt}d${lt}e${lt}f$이므로 ${strict ? `$d\\ge ${cMin}+1=${lo}$, $e\\le ${fMax}-1=${hi}$이다.` : `$d\\ge ${lo}$, $e\\le ${hi}$이다.`}`,
      ...derivation,
      ...counts,
      `각 선택에서 $b=${l}-c$, $g=${r}-f$가 하나씩 정해진다. 따라서 양쪽을 어떻게 짝지어도 정해진 순서와 양 끝값, 가운데 두 값의 조건을 지키며 서로 다른 자료가 된다.`,
      `실제로 ${check}이고 상자의 길이는 $(${r}-${l})\\div 2=${r - l}\\div 2=${width}$이다. 예를 들어 $${example.join(",")}$에서는 ${sampleCheck}이다. 가운데 두 값의 쌍이 서로 다르면 겹치지 않으므로 $${totals.join("+")}=${total}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `양쪽 사분위수에서 $b+c=${l}$, $f+g=${r}$를 얻고 양 끝의 조건으로 후보를 나누었다.`,
        `$q-p=${width}$와 $b+c=2p$를 세웠다.`,
        `자료 여덟 자리를 표시하고 왼쪽과 오른쪽 두 자리씩의 합을 상자의 길이로 연결했다.`,
        `사분위수를 두 자리의 합으로 놓고 평균을 취하지 않았다.`,
      ),
      mark(
        `$${lo}\\le d${lt}e\\le ${hi}$와 ${rule === "median" ? "중앙값" : rule === "gap" ? "차" : "곱"} 조건으로 ${pairs(middle)}만 남겼다.`,
        `$c$와 $f$의 범위로 $d\\ge ${lo}$임을 보였다.`,
        `바깥 두 쌍을 먼저 고른 뒤 그 사이에 들어갈 가운데 두 값을 조사했다.`,
        strict
          ? "같은 값이 이어지는 배치도 허용했다."
          : "같은 값이 이어질 수 있는 끝의 경우를 뺐다.",
      ),
      mark(
        `가운데 두 값마다 가능한 수 ${list(totals)}를 구하고 겹치지 않게 세었다.`,
        `${pairs([middle[0]])}에서 양쪽을 짝지어 $${totals[0]}$가지를 구했다.`,
        `양 끝과 사분위수를 지키는 자료를 작은 값부터 나열해 ${rule === "median" ? "중앙값이" : rule === "gap" ? "두 가운데 값의 차가" : "두 가운데 값의 곱이"} $${t}$인지 확인했다.`,
        `양쪽의 후보 수를 곱할 때 가운데 두 값과의 순서를 확인하지 않았다.`,
      ),
    ],
  };
}

export const boxRecords = rangeFamily({
  id: "reasoning-m3-range-box-records",
  section: "상자그림",
  title: "같은 상자 길이를 갖는 자료",
  difficulty: "심화상",
  insight:
    "사분위수로 정해지는 두 쌍의 합을 이용해 가운데 두 값의 범위를 좁혀야 한다. 가운데 값을 고를 때마다 양쪽의 선택 수가 달라진다.",
  cases: measurements.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      goal,
      values: [low, high, observed, width, t],
    } = prompt.read(content, figure);
    const step = a === "distinct" ? 1 : 0;
    if (high <= low) throw Error("최솟값과 최댓값의 순서를 확인해야 합니다.");
    const lower = goal === "first" ? observed : (observed - width) / 2,
      upper = lower + width;
    // At a cut just before a central entry, accumulate all outer pairs
    // whose average matches the corresponding printed quartile. These
    // counts avoid relying on the author's case split or trial divisors.
    const before = Array(high + 2).fill(0),
      after = Array(high + 2).fill(0);
    for (let u = low + step; u <= high - step; u++) {
      for (let v = u + step; v <= high - step; v++) {
        if ((u + v) / 2 === lower) before[v + step]++;
        if ((u + v) / 2 === upper) after[u - step]++;
      }
    }
    for (let x = low; x <= high; x++) before[x] += before[x - 1];
    for (let x = high; x >= low; x--) after[x] += after[x + 1];
    let n = 0;
    for (let d = low; d <= high; d++)
      for (let e = d + step; e <= high; e++) {
        const value =
          b === "gap" ? e - d : b === "product" ? d * e : (d + e) / 2;
        if (value === t) n += before[d] * after[e];
      }
    if (!n) throw Error("조건에 맞는 자료가 없습니다.");
    return `$${n}$가지`;
  },
});
