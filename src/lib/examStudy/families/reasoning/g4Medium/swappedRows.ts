import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type Place = "일" | "십";
type RecordPair = readonly [
  a: number,
  b: number,
  c: number,
  d: number,
  firstPlace: Place,
  secondPlace: Place,
  claim: "두 답의 합" | "두 답의 차" | "두 답 중 큰 값",
];

const records: readonly RecordPair[] = [
  [152, 34, 127, 53, "십", "십", "두 답의 합"],
  [131, 26, 222, 43, "일", "일", "두 답의 합"],
  [134, 36, 113, 62, "십", "일", "두 답의 합"],
  [162, 47, 221, 23, "일", "십", "두 답의 합"],
  [125, 34, 100, 65, "십", "십", "두 답의 차"],
  [121, 34, 162, 42, "일", "일", "두 답의 차"],
  [246, 25, 147, 47, "십", "일", "두 답의 차"],
  [231, 24, 127, 32, "일", "십", "두 답의 차"],
  [123, 47, 152, 35, "십", "십", "두 답 중 큰 값"],
  [240, 25, 160, 34, "일", "일", "두 답 중 큰 값"],
  [133, 21, 247, 52, "십", "일", "두 답 중 큰 값"],
  [156, 42, 132, 35, "일", "십", "두 답 중 큰 값"],
];

function split(name: string, left: number, right: number, slot: Place) {
  const units = right % 10;
  const tens = Math.floor(right / 10);
  const u = left * units;
  const t = left * tens;
  return {
    row: slot === "십" ? t : u,
    fixed: slot === "십" ? u : 10 * t,
    scale: slot === "십" ? 10 : 1,
    original: 10 * t + u,
    line: `${name}에서 $${left}\\times${units}=${u}$이고 $${left}\\times${tens}=${t}$이다. 십의 자리 줄의 값은 $${t}\\times10=${10 * t}$이므로 처음 답은 $${10 * t}+${u}=${10 * t + u}$이다.`,
  };
}

function swappedRows([
  a,
  b,
  c,
  d,
  firstPlace,
  secondPlace,
  claim,
]: RecordPair): ReasoningCase {
  const first = split("(가)", a, b, firstPlace);
  const second = split("(나)", c, d, secondPlace);
  const x = first.fixed + first.scale * second.row;
  const y = second.fixed + second.scale * first.row;
  check(
    first.row !== second.row && x !== y && first.original !== second.original,
  );
  function compare(p: number, q: number) {
    const high = Math.max(p, q),
      low = Math.min(p, q);
    if (claim === "두 답의 합")
      return { value: p + q, eq: `$${p}+${q}=${p + q}$` };
    if (claim === "두 답의 차")
      return { value: high - low, eq: `$${high}-${low}=${high - low}$` };
    return { value: high, eq: `$${high}>${low}$이므로 $${high}$` };
  }
  const before = compare(first.original, second.original);
  const after = compare(x, y);
  const same = before.value === after.value;
  const topic = claim === "두 답의 차" ? "두 답의 차는" : `${claim}은`;
  const object = claim === "두 답의 차" ? "두 답의 차를" : `${claim}을`;
  const placed = (row: number, place: Place) =>
    place === "일"
      ? `$${row}$을 그대로 더한다`
      : `$${row}\\times10=${row * 10}$을 더한다`;
  function difference(p: number, q: number) {
    return `$${Math.max(p, q)}-${Math.min(p, q)}=${Math.abs(p - q)}$`;
  }
  const why =
    firstPlace !== secondPlace
      ? `한쪽에서 십의 자리에 놓였던 수는 일의 자리로 가고, 다른 쪽에서 일의 자리에 놓였던 수는 십의 자리로 간다. (가)의 답은 ${difference(first.original, x)}만큼 ${x > first.original ? "늘고" : "줄고"}, (나)의 답은 ${difference(second.original, y)}만큼 ${y > second.original ? "늘어난다" : "줄어든다"}. 따라서 줄어든 양과 늘어난 양이 다르다.`
      : first.fixed === second.fixed
        ? `옮긴 두 줄은 자릿값이 그대로이고 옮기지 않은 두 줄의 값도 $${first.fixed}$으로 같다. 따라서 처음 두 답이 서로 자리를 바꾼다.`
        : `옮긴 두 줄은 자릿값이 그대로이므로 한쪽에서 늘어나는 만큼 다른 쪽에서 줄어든다. 두 답의 합은 그대로이지만, 남은 두 줄의 값이 $${first.fixed}$과 $${second.fixed}$으로 달라 두 답이 단순히 서로 바뀌는 것은 아니다.`;
  const answer = `(가)는 $${x}$, (나)는 $${y}$이고, 주장은 ${same ? "맞다" : "틀리다"}.`;
  return {
    parameters: { a, b, c, d, firstPlace, secondPlace, claim },
    branch: `${firstPlace}의 자리 줄과 ${secondPlace}의 자리 줄의 교환`,
    content: `(가) $${a}\\times${b}$, (나) $${c}\\times${d}$의 세로셈에서 일의 자리와 십의 자리 숫자로 각각 곱한 수를 두 줄에 썼다. 십의 자리 줄에는 끝에 $0$을 덧붙이지 않고 맨 오른쪽 숫자를 십의 자리에 맞추었다.\n\n(가)의 ${firstPlace}의 자리 줄과 (나)의 ${secondPlace}의 자리 줄에 적힌 수를 서로 바꾸고, 각 수의 맨 오른쪽 숫자를 새 자리부터 써서 더했다. 바꾼 뒤 (가)와 (나)의 답을 각각 구하고, “${topic} 그대로이다.”라는 주장이 맞는지 바꾸기 전과 뒤의 자릿값을 비교하여 설명하시오.`,
    answer,
    steps: [
      "줄에 적힌 숫자가 같아도 맨 오른쪽 숫자를 어느 자리에 쓰는지에 따라 더하는 값이 달라진다. 일의 자리부터 쓴 수는 그대로 더하고, 십의 자리부터 쓴 수는 $10$배 하여 더한다.",
      first.line,
      second.line,
      `맞바꾸는 수는 (가)의 ${firstPlace}의 자리 줄에 적힌 $${first.row}$과 (나)의 ${secondPlace}의 자리 줄에 적힌 $${second.row}$이다. (가)에서 옮기지 않는 줄의 값은 $${first.fixed}$이고 (나)에서는 $${second.fixed}$이다.`,
      `(가)에서는 ${firstPlace}의 자리부터 쓰므로 ${placed(second.row, firstPlace)}. 따라서 $${first.fixed}+${second.row * first.scale}=${x}$이다. (나)에서는 ${secondPlace}의 자리부터 쓰므로 ${placed(first.row, secondPlace)}. 따라서 $${second.fixed}+${first.row * second.scale}=${y}$이다.`,
      why,
      `실제로 ${topic} 바꾸기 전에는 ${before.eq}이고, 바꾼 뒤에는 ${after.eq}이다. 두 값이 ${same ? "같다" : "다르다"}.`,
      `따라서 ${answer}`,
    ],
    methods: [
      mark(
        `두 식에서 옮길 수 $${first.row}$과 $${second.row}$을 찾고, 그대로 남는 부분 곱 $${first.fixed}$과 $${second.fixed}$을 구한다.`,
        `(가)의 두 줄을 구별하여 $${first.row}$을 옮겨야 한다고 밝힌다.`,
        `두 식의 바른 곱에서 옮길 줄이 나타내던 값 $${first.row * first.scale}$과 $${second.row * second.scale}$을 각각 빼서 남는 부분을 알아낸다.`,
        `줄에 쓴 수를 바꾸는 대신 두 자리 수 $${b}$과 $${d}$의 해당 숫자만 바꾸어 다시 곱한다.`,
      ),
      mark(
        `새 자리에 따라 (가)에는 $${first.scale * second.row}$을, (나)에는 $${second.scale * first.row}$을 더하고 ${object} $${before.value}$과 $${after.value}$으로 비교한다.`,
        `새 줄의 자리를 맞춰 (가)의 답 $${x}$을 구하지만 ${topic} 비교하지 않는다.`,
        `각 세로셈에 두 줄을 다시 놓고 더한 뒤, 두 답에서 옮겨 온 줄의 값을 다시 빼 보며 자리와 비교 결과를 확인한다.`,
        firstPlace === secondPlace
          ? `두 줄이 같은 자리에 놓였다는 이유로 (가)의 답도 $${first.original}$으로 그대로라고 여긴다.`
          : `(나)의 줄이 원래 나타내던 값 $${second.row * second.scale}$을 새 자리에 맞추지 않고 (가)에 그대로 더한다.`,
      ),
    ],
  };
}

export const swappedRowsFamily = medium({
  id: "reasoning-g4-swapped-rows",
  section: "1-3-2 (세 자리 수)×(두 자리 수)의 계산",
  title: "두 세로셈에서 맞바꾼 줄의 값",
  insight:
    "한 자리 숫자로 곱해 쓴 수와 그 줄이 나타내는 값을 구별하고, 같은 자리끼리 바꿀 때와 다른 자리로 옮길 때의 변화를 비교해야 한다.",
  cases: records.map(swappedRows),
  solve(content, figure) {
    const [a, b, c, d, placeA, placeB, claim] = read(
      content,
      /^\(가\) \$([1-9]\d{2})\\times([1-9][1-9])\$, \(나\) \$([1-9]\d{2})\\times([1-9][1-9])\$의 세로셈에서 일의 자리와 십의 자리 숫자로 각각 곱한 수를 두 줄에 썼다\. 십의 자리 줄에는 끝에 \$0\$을 덧붙이지 않고 맨 오른쪽 숫자를 십의 자리에 맞추었다\.\n\n\(가\)의 (십|일)의 자리 줄과 \(나\)의 (십|일)의 자리 줄에 적힌 수를 서로 바꾸고, 각 수의 맨 오른쪽 숫자를 새 자리부터 써서 더했다\. 바꾼 뒤 \(가\)와 \(나\)의 답을 각각 구하고, “(두 답의 합은|두 답의 차는|두 답 중 큰 값은) 그대로이다\.”라는 주장이 맞는지 바꾸기 전과 뒤의 자릿값을 비교하여 설명하시오\.$/,
      figure,
    );
    // Start with complete products. Replace each vacated contribution by
    // applying the signed difference of the two row strings in its column.
    const p = +a * +b;
    const q = +c * +d;
    const change =
      +c * Number(d[placeB === "일" ? 1 : 0]) -
      +a * Number(b[placeA === "일" ? 1 : 0]);
    check(change !== 0);
    const first = p + change * (placeA === "일" ? 1 : 10);
    const second = q - change * (placeB === "일" ? 1 : 10);
    const stays =
      claim === "두 답의 합은"
        ? first - p === q - second
        : claim === "두 답의 차는"
          ? Math.abs(p - q) === Math.abs(first - second)
          : Math.max(p, q) === Math.max(first, second);
    return `(가)는 $${first}$, (나)는 $${second}$이고, 주장은 ${stays ? "맞다" : "틀리다"}.`;
  },
});
