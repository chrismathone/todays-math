import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type Trace = readonly [
  scaleA: number,
  scaleB: number,
  higher: "가" | "나",
  gap: number,
  aTue: number,
  aWed: number,
  bTue: number,
  bWed: number,
];

// Signed cell counts encode only the directions shown on the two graphs.
// In every problem at least one comparison by cells alone is reversed in cm.
const traces: readonly Trace[] = [
  [4, 2, "가", 5, 1, 2, 6, 3],
  [3, 5, "나", 6, 5, 2, 4, -1],
  [2, 5, "가", 2, 4, -1, 2, 2],
  [5, 2, "나", 2, 2, -2, 3, -1],
  [2, 5, "가", 2, 2, 6, -1, 5],
  [4, 2, "나", 3, 1, -2, -2, -3],
  [3, 5, "가", 11, -2, 3, 1, 2],
  [2, 5, "나", 2, -2, -6, 1, -5],
  [2, 5, "가", 2, -4, 1, -3, 2],
  [5, 2, "나", 2, -4, 1, -5, -2],
  [3, 5, "가", 6, -5, -2, -4, 1],
  [3, 5, "나", 2, -4, -3, -3, -1],
];

const name = (difference: number) => (difference > 0 ? "가" : "나");
const change = (n: number) => (n > 0 ? "올라" : "내려");
const distance = Math.abs;
const status = (difference: number) =>
  difference === 0
    ? "두 수조의 물높이가 같"
    : `${name(difference)} 수조가 $${distance(difference)}$ cm 더 높`;

function day(
  dayName: string,
  previous: number,
  a: number,
  b: number,
  scaleA: number,
  scaleB: number,
) {
  const left = a * scaleA,
    right = b * scaleB;
  const gain = left - right;
  const different = left * right < 0;
  const large = Math.max(distance(left), distance(right));
  const small = Math.min(distance(left), distance(right));
  const amount = distance(gain);
  const now = previous + gain;
  check(gain !== 0);
  const relation = different
    ? `한쪽은 올라가고 다른 쪽은 내려가므로 두 변화를 더한 $${large}+${small}=${amount}$ cm만큼 ${name(gain)} 수조 쪽이 상대적으로 높아진다.`
    : `둘 다 ${left > 0 ? "올라갔으므로 더 많이 올라간" : "내려갔으므로 더 적게 내려간"} ${name(gain)} 수조 쪽이 $${large}-${small}=${amount}$ cm만큼 높아지는 셈이다.`;
  const past = distance(previous);
  const result =
    previous === 0
      ? `전날의 물높이가 같았으므로 ${status(now)}다.`
      : previous * gain > 0
        ? `전날에도 ${name(previous)} 수조가 더 높았으므로 차가 $${past}+${amount}=${distance(now)}$ cm로 벌어진다.`
        : past === amount
          ? `전날 ${name(previous)} 수조가 높았던 만큼을 따라잡으므로 차는 $${past}-${amount}=0$ cm이다.`
          : past > amount
            ? `전날의 차를 다 따라잡지 못하므로 ${name(previous)} 수조가 $${past}-${amount}=${distance(now)}$ cm 더 높다.`
            : `전날의 차 $${past}$ cm를 넘어서므로 이번에는 ${name(gain)} 수조가 $${amount}-${past}=${distance(now)}$ cm 더 높다.`;
  return {
    now,
    steps: [
      `${dayName}에 가 수조는 전날보다 $${distance(a)}\\times${scaleA}=${distance(left)}$ cm ${change(a)}갔고, 나 수조는 $${distance(b)}\\times${scaleB}=${distance(right)}$ cm ${change(b)}갔다.`,
      `${relation} ${result}`,
    ],
  };
}

function tank([
  scaleA,
  scaleB,
  higher,
  gap,
  aTue,
  aWed,
  bTue,
  bWed,
]: Trace): ReasoningCase {
  const initial = higher === "가" ? gap : -gap;
  const tue = day("화요일", initial, aTue, bTue, scaleA, scaleB);
  const wed = day("수요일", tue.now, aWed, bWed, scaleA, scaleB);
  const describe = (n: number) => `$${distance(n)}$칸 ${change(n)}`;
  const misleading = (aTue - bTue) * (aTue * scaleA - bTue * scaleB) < 0;
  const [cellA, cellB] = misleading ? [aTue, bTue] : [aWed, bWed];
  check((cellA - cellB) * (cellA * scaleA - cellB * scaleB) < 0);
  const branch =
    tue.now === 0
      ? "화요일에 같아짐"
      : wed.now === 0
        ? "수요일에 같아짐"
        : initial * tue.now < 0
          ? tue.now * wed.now < 0
            ? "두 번 뒤바뀜"
            : "화요일에 뒤바뀜"
          : tue.now * wed.now < 0
            ? "수요일에 뒤바뀜"
            : "높은 쪽이 그대로임";
  const answer = `화요일에는 ${status(tue.now)}고, 수요일에는 ${status(wed.now)}다.`;
  const startA = 50 + Math.max(initial, 0),
    startB = 50 + Math.max(-initial, 0);
  function example(
    label: string,
    start: number,
    first: number,
    second: number,
    scale: number,
  ) {
    const mid = start + first * scale;
    const end = mid + second * scale;
    check(mid > 0 && end > 0);
    return {
      mid,
      end,
      text: `${label} 수조는 화요일에 $${start}${first > 0 ? "+" : "-"}${distance(first) * scale}=${mid}$ cm, 수요일에 $${mid}${second > 0 ? "+" : "-"}${distance(second) * scale}=${end}$ cm이다.`,
    };
  }
  const sampleA = example("가", startA, aTue, aWed, scaleA);
  const sampleB = example("나", startB, bTue, bWed, scaleB);
  function difference(a: number, b: number) {
    return `$${Math.max(a, b)}-${Math.min(a, b)}=${distance(a - b)}$ cm`;
  }
  check(
    sampleA.mid - sampleB.mid === tue.now &&
      sampleA.end - sampleB.end === wed.now,
  );
  return {
    parameters: { scaleA, scaleB, higher, gap, aTue, aWed, bTue, bWed },
    branch,
    content: `두 수조의 물높이를 월요일부터 수요일까지 매일 같은 시각에 재어 꺾은선그래프를 따로 그렸다. 월요일에는 ${higher} 수조가 다른 수조보다 $${gap}$ cm 더 높았다.\n\n가 수조의 그래프는 세로 한 칸이 $${scaleA}$ cm이고 선은 월요일부터 ${describe(aTue)}간 뒤 ${describe(aWed)}갔다.\n나 수조의 그래프는 세로 한 칸이 $${scaleB}$ cm이고 선은 월요일부터 ${describe(bTue)}간 뒤 ${describe(bWed)}갔다.\n\n화요일과 수요일에 각각 어느 수조가 몇 cm 더 높은지 구하되, 같으면 같다고 쓰시오. 월요일의 두 물높이를 몰라도 비교할 수 있는 이유를 설명하시오.`,
    answer,
    steps: [
      `두 그래프는 한 칸의 크기가 다르므로 칸 수만으로 비교할 수 없다. 하루 동안 각각 몇 cm 변했는지를 구하면 월요일의 차 $${gap}$ cm에서 어느 쪽이 얼마나 더 높아지는지 알 수 있다.`,
      ...tue.steps,
      ...wed.steps,
      `실제로 두 수조 중 낮은 쪽의 물높이가 월요일에 $50$ cm였다고 하면 높은 쪽은 $50+${gap}=${50 + gap}$ cm이다. ${sampleA.text} ${sampleB.text}`,
      `이때 두 물높이의 차는 화요일에 ${difference(sampleA.mid, sampleB.mid)}, 수요일에 ${difference(sampleA.end, sampleB.end)}로 앞에서 구한 차와 같다. 월요일의 두 물높이를 똑같이 높이거나 낮추어도 매일 변한 양은 그대로여서 두 물높이의 차는 달라지지 않는다.`,
      `따라서 ${answer}`,
    ],
    methods: [
      mark(
        `서로 다른 한 칸의 크기 $${scaleA}$ cm와 $${scaleB}$ cm를 써서 이틀의 변화를 각각 구하고 오르내린 방향까지 구별한다.`,
        `화요일의 두 변화 $${distance(aTue * scaleA)}$ cm와 $${distance(bTue * scaleB)}$ cm만 바르게 읽는다.`,
        `한 칸이 $1$ cm인 모눈에 두 그래프를 옮겨 그려 각 날짜에 바뀐 높이를 읽는다.`,
        `${misleading ? "화요일" : "수요일"}에 변한 $${distance(cellA)}$칸과 $${distance(cellB)}$칸을 그대로 비교하여 실제로는 더 적게 변한 ${distance(cellA) > distance(cellB) ? "가" : "나"} 수조가 더 많이 변했다고 판단한다.`,
      ),
      mark(
        `월요일의 차 $${gap}$ cm에서 시작해 화요일 $${distance(tue.now)}$ cm, 수요일 $${distance(wed.now)}$ cm의 차와 높은 쪽을 설명하고 처음 두 높이가 함께 바뀌어도 차가 같음을 밝힌다.`,
        `월요일에 ${higher} 수조가 $${gap}$ cm 더 높았던 점을 고려하여 화요일의 비교까지 마친다.`,
        `월요일에 가 수조를 $${startA}$ cm, 나 수조를 $${startB}$ cm로 정해 두 기록을 완성하고 시작값을 함께 바꾸어도 되는 까닭을 설명한다.`,
        `월요일의 $${gap}$ cm 차를 무시하고 화요일에 변한 양만으로 두 물높이의 차를 구한다.`,
      ),
    ],
  };
}

export const tankLevelsFamily = medium({
  id: "reasoning-g4-tank-levels",
  section: "2-5-2 꺾은선그래프 내용 알아보기",
  title: "서로 다른 두 눈금에서 물높이 비교하기",
  insight:
    "한 칸의 크기가 다른 두 기록을 같은 단위로 바꾼 뒤, 시작 높이를 모르는 상태에서 두 물높이의 차만으로 높아지는 쪽을 추적해야 한다.",
  cases: traces.map(tank),
  solve(content, figure) {
    const [higher, gap, unitA, x, dx, y, dy, unitB, z, dz, w, dw] = read(
      content,
      /^두 수조의 물높이를 월요일부터 수요일까지 매일 같은 시각에 재어 꺾은선그래프를 따로 그렸다\. 월요일에는 (가|나) 수조가 다른 수조보다 \$([1-9]\d?)\$ cm 더 높았다\.\n\n가 수조의 그래프는 세로 한 칸이 \$([1-9])\$ cm이고 선은 월요일부터 \$([1-9])\$칸 (올라|내려)간 뒤 \$([1-9])\$칸 (올라|내려)갔다\.\n나 수조의 그래프는 세로 한 칸이 \$([1-9])\$ cm이고 선은 월요일부터 \$([1-9])\$칸 (올라|내려)간 뒤 \$([1-9])\$칸 (올라|내려)갔다\.\n\n화요일과 수요일에 각각 어느 수조가 몇 cm 더 높은지 구하되, 같으면 같다고 쓰시오\. 월요일의 두 물높이를 몰라도 비교할 수 있는 이유를 설명하시오\.$/,
      figure,
    );
    check(unitA !== unitB);
    // Set the lower tank high enough for every permitted fall. Follow each
    // independent trace in cm; this does not propagate a signed gap.
    function heights(start: number, unit: string, cells: string[]) {
      const values = [];
      for (const [count, direction] of [
        [cells[0], cells[1]],
        [cells[2], cells[3]],
      ]) {
        for (let i = 0; i < Number(count); i++)
          start += direction === "올라" ? +unit : -Number(unit);
        values.push(start);
      }
      return values;
    }
    const a = heights(200 + (higher === "가" ? +gap : 0), unitA, [
      x,
      dx,
      y,
      dy,
    ]);
    const b = heights(200 + (higher === "나" ? +gap : 0), unitB, [
      z,
      dz,
      w,
      dw,
    ]);
    function compare(i: number) {
      if (a[i] === b[i]) return "두 수조의 물높이가 같";
      const high = a[i] > b[i] ? "가" : "나";
      return `${high} 수조가 $${Math.max(a[i], b[i]) - Math.min(a[i], b[i])}$ cm 더 높`;
    }
    return `화요일에는 ${compare(0)}고, 수요일에는 ${compare(1)}다.`;
  },
});
