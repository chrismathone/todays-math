import { n } from "@/lib/elementary/format";
import { numbers, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Observation = readonly [
  unit: number,
  monday: number,
  tuesday: number,
  sum: number,
  lower: number,
  lowCount: number,
  upper: number,
  highCount: number,
  repeat: boolean,
];
const notes: readonly Observation[] = [
  [3, 24, 21, 30, 9, 0, 18, 1, false],
  [4, 12, 16, 40, 4, 0, 24, 1, true],
  [2, 4, 6, 18, 10, 1, 16, 0, false],
  [5, 25, 15, 50, 35, 1, 45, 0, true],
  [4, 12, 20, 40, 4, 0, 24, 2, false],
  [3, 21, 9, 30, 6, 0, 12, 2, true],
  [5, 25, 30, 50, 20, 2, 50, 0, false],
  [6, 12, 30, 36, 24, 2, 36, 0, true],
  [7, 49, 35, 63, 14, 1, 28, 1, false],
  [6, 30, 42, 48, 18, 1, 30, 1, true],
  [4, 28, 20, 36, 4, 1, 24, 2, false],
  [5, 20, 45, 50, 30, 2, 40, 1, true],
];

const joined = (a: number, b: number) => `$(${a},${b})$`;
const result = [
  "두 날 모두 틀린 경우",
  "수요일만 맞은 경우",
  "목요일만 맞은 경우",
  "두 날 모두 맞은 경우",
];
type Reading = { label: string; verdict: number };
const finalText = (pairs: Reading[]) =>
  `수요일과 목요일 순서로 칸 수를 짝지으면 ${pairs
    .map(({ label, verdict }, i) => {
      const ending = i === pairs.length - 1 ? "다." : "고, ";
      const claim = [
        "두 날 모두 틀렸",
        "수요일만 맞았",
        "목요일만 맞았",
        "두 날 모두 맞았",
      ][verdict];
      return `${label}에서는 ${claim}${ending}`;
    })
    .join("")}`;

function watch([
  unit,
  monday,
  tuesday,
  sum,
  lower,
  lowCount,
  upper,
  highCount,
  repeat,
]: Observation): ReasoningCase {
  const [m, t, total, lo, hi] = [monday, tuesday, sum, lower, upper].map(
    (v) => v / unit,
  );
  check(
    [m, t, total, lo, hi].every(Number.isInteger) &&
      lo < hi &&
      t !== lo &&
      t !== hi &&
      lo * 2 !== total &&
      hi * 2 !== total,
  );
  const delta = Math.abs(m - t);
  const rise = t > m;
  const move = (h: number) => (rise ? h + delta : h - delta);
  const expected = repeat ? [m, t] : [move(t), move(move(t))];
  const [wed, thu] = expected;
  const op = rise ? "+" : "-";
  const forecast = repeat
    ? `월요일과 화요일의 기록이 차례로 한 번 더 나타난다고 보았으므로 예상한 수요일과 목요일의 높이는 ${joined(wed, thu)}이다.`
    : `월요일에서 화요일까지 $${Math.max(m, t)}-${Math.min(m, t)}=${delta}$칸 ${rise ? "올라갔다" : "내려갔다"}. 같은 변화가 이어지면 수요일은 $${t}${op}${delta}=${wed}$칸, 목요일은 $${wed}${op}${delta}=${thu}$칸이므로 예상은 ${joined(wed, thu)}이다.`;

  // Walk a vertical level at a time. Only the first segment owns
  // Wednesday's point, even where the two segments reverse direction.
  const levels = (a: number, b: number) => {
    const all = range(Math.min(a, b), Math.max(a, b));
    return a <= b ? all : all.reverse();
  };
  const rows = range(0, total).map((x) => {
    const y = total - x;
    const front = levels(t, x);
    const back = levels(x, y).slice(1);
    const lines = (part: number[]) => [lo, hi].filter((h) => part.includes(h));
    const meet = (k: number) =>
      [...front, ...back].filter((h) => h === k).length;
    const c = meet(lo),
      d = meet(hi);
    const verdict = (x === wed ? 1 : 0) + (y === thu ? 2 : 0);
    return {
      x,
      y,
      front: lines(front),
      back: lines(back),
      c,
      d,
      verdict,
      label: joined(x, y),
      ok: c === lowCount && d === highCount,
    };
  });
  const groups: (typeof rows)[] = [];
  for (const r of rows) {
    const last = groups.at(-1);
    if (
      last &&
      last[0].front.join() === r.front.join() &&
      last[0].back.join() === r.back.join()
    )
      last.push(r);
    else groups.push([r]);
  }
  const describe = (part: number[], end: boolean) =>
    part.length === 0
      ? `두 선 모두 만나지 ${end ? "않는다" : "않고"}`
      : `${part.length === 2 ? "두 선을 모두" : part[0] === lo ? "낮은 선만" : "높은 선만"} ${end ? "만난다" : "만나고"}`;
  const cases = groups.map((group) => {
    const { front, back, c, d, ok } = group[0];
    const calculations = group
      .map(({ x, y }) => `$${total}-${x}=${y}$`)
      .join(", ");
    return `수요일이 ${numbers(group.map((r) => r.x))}칸이면 목요일은 ${group.length > 1 ? "차례로 " : ""}${calculations}칸이다. 화요일부터 수요일까지는 ${describe(front, false)} 수요일 점을 지난 뒤에는 ${describe(back, true)}. 따라서 만나는 곳은 차례로 ${n(c)}곳, ${n(d)}곳이므로 ${ok ? "가능하다" : "제외한다"}.`;
  });
  const good = rows.filter((r) => r.ok);
  const outcomes = new Set(good.map((r) => r.verdict));
  const answer = finalText(good);
  const sample = good[0];
  const failsLow = rows.find((r) => r.d === highCount && !r.ok)!;
  const failsHigh = rows.find((r) => r.c === lowCount && !r.ok)!;
  check(good.length > 1 && outcomes.size > 1 && failsLow && failsHigh);
  const badGuess = good.find((r) => r.verdict !== 3)!;
  const day = badGuess.x === wed ? "목요일" : "수요일";
  const past = repeat
    ? "월요일과 화요일의 수가 수요일과 목요일에 차례로 한 번 더 나타날"
    : "월요일에서 화요일까지 변한 방향과 양이 수요일과 목요일에도 하루씩 그대로 이어질";
  const crossings = (howMany: number, last: boolean) =>
    howMany === 0
      ? `만나지 ${last ? "않는다" : "않고"}`
      : `${howMany === 1 ? "한" : "두"} 곳에서 ${last ? "만난다" : "만나고"}`;
  return {
    parameters: {
      unit,
      monday,
      tuesday,
      sum,
      lower,
      lowCount,
      upper,
      highCount,
      repeat,
    },
    branch: outcomes.has(3)
      ? "두 날이 함께 맞거나 함께 틀림"
      : !outcomes.has(0)
        ? "한 날만 반드시 맞음"
        : outcomes.size === 3
          ? "어느 한 날만 맞거나 모두 틀림"
          : outcomes.has(1)
            ? "목요일은 반드시 틀림"
            : "수요일은 반드시 틀림",
    content: `월요일부터 목요일까지 아침마다 연못에서 본 새의 수를 꺾은선그래프로 그렸다. 가로 한 칸은 하루이고 세로는 $0$마리부터 한 칸에 ${n(unit)}마리이다. 모든 점은 가로 눈금선 위에 있다. 월요일은 ${n(monday)}마리, 화요일은 ${n(tuesday)}마리였고 수요일과 목요일의 수를 더하면 ${n(sum)}마리이다.\n\n화요일 점부터 목요일 점까지 이은 선은 ${n(lower)}마리 눈금선과는 ${crossings(lowCount, false)}, ${n(upper)}마리 눈금선과는 ${crossings(highCount, true)}. 같은 곳은 한 번만 센다.\n\n은우는 화요일에 ${past} 것으로 예상했다. 수요일과 목요일의 점이 $0$마리에서 위로 몇 칸인지 가능한 짝을 모두 구하시오. 각 짝에서 예상이 맞은 날을 쓰되, 맞은 날이 없으면 없다고 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `그날 본 새의 수를 한 칸이 나타내는 수로 나누면 각 요일의 세로줄에서 점을 찍을 높이를 알 수 있다. 월요일은 $${monday}\\div${unit}=${m}$칸, 화요일은 $${tuesday}\\div${unit}=${t}$칸이다. ${n(lower)}마리 눈금선은 $${lower}\\div${unit}=${lo}$칸의 낮은 선, ${n(upper)}마리 눈금선은 $${upper}\\div${unit}=${hi}$칸의 높은 선이다.`,
      `수요일과 목요일의 높이를 더하면 $${sum}\\div${unit}=${total}$칸이다. 어느 날에도 새의 수는 $0$마리보다 적을 수 없다. 따라서 수요일을 $0$칸부터 ${n(total)}칸까지 한 칸씩 높이고 목요일은 그만큼 낮추면 모든 짝이 나온다.`,
      `높이가 다른 두 점을 곧게 이은 선은 양 끝을 포함해 두 높이 사이의 눈금선을 한 번씩 만난다. 같은 높이의 두 점을 이으면 그 높이의 눈금선과 겹친다. 화요일은 ${n(t)}칸이라 두 눈금선 어디에도 놓이지 않는다. 수요일과 목요일이 모두 낮은 선 위에 있으면 합이 $${lo}+${lo}=${lo * 2}$칸, 모두 높은 선 위에 있으면 $${hi}+${hi}=${hi * 2}$칸으로 ${n(total)}칸과 다르다. 따라서 어느 부분도 두 눈금선 중 하나와 겹쳐 이어지지 않는다.`,
      `수요일 점이 눈금선에 닿으면 화요일부터 수요일까지 셀 때 이미 그곳을 센다. 그 뒤에는 수요일 점을 빼고 목요일 점까지 센다. 낮은 선과 만나는 곳이 ${n(lowCount)}곳, 높은 선과 만나는 곳이 ${n(highCount)}곳이어야 한다.`,
      ...cases,
      `실제 기록에 맞는 짝을 구했으므로 이제 예상과 대조할 수 있다. ${forecast}`,
      ...good.map(
        ({ x, y, label, verdict }) =>
          `${label}이면 수요일은 $${x}\\times${unit}=${x * unit}$마리, 목요일은 $${y}\\times${unit}=${y * unit}$마리이고 합은 $${x * unit}+${y * unit}=${sum}$마리이다. 예상한 높이 ${joined(wed, thu)} 중에서 같은 요일의 값과 비교하면 ${result[verdict]}이다.`,
      ),
      `각 짝대로 두 날의 점을 찍어 화요일부터 차례로 이으면 만나는 곳의 수와 두 날의 합이 모두 맞는다. 앞의 두 날만 보고 실제로 어느 짝이 나왔는지는 정할 수 없다.`,
      `따라서 ${answer}`,
    ],
    methods: [
      mark(
        `화요일의 ${n(t)}칸과 두 눈금선의 ${n(lo)}칸, ${n(hi)}칸을 찾고 이틀의 합 ${n(total)}칸으로 가능한 짝을 빠짐없이 만들었다.`,
        `${n(sum)}마리를 한 칸의 ${n(unit)}마리로 나누어 합이 ${n(total)}칸임을 구했다.`,
        `수요일에 본 수를 $0$마리부터 ${n(unit)}마리씩 늘리고 목요일에 남는 수와 짝지은 다음 두 날의 수를 각각 칸 수로 바꾸었다.`,
        `세로 한 칸이 ${n(unit)}마리인데 ${n(sum)}마리를 그대로 ${n(sum)}칸으로 보았다.`,
      ),
      mark(
        `수요일 점에서 만난 곳은 한 번만 세어 ${n(lower)}마리와 ${n(upper)}마리 눈금선에서 각각 ${n(lowCount)}곳, ${n(highCount)}곳이 되는 짝을 모두 찾았다.`,
        `${sample.label}인 경우를 그려 화요일의 ${n(t)}칸부터 두 눈금선과 만나는 곳의 수를 맞게 셌다.`,
        `목요일 점부터 거꾸로 이어 낮은 선과 만나는 곳이 ${n(lowCount)}곳인 짝을 고른 뒤 높은 선에서 ${n(highCount)}곳인지 확인했다.`,
        `${failsLow.label}인 경우 낮은 선에서 ${n(failsLow.c)}곳, ${failsHigh.label}인 경우 높은 선에서 ${n(failsHigh.d)}곳이어서 각각 한 조건만 맞는데도 둘 다 넣었다.`,
      ),
      mark(
        `예상한 높이는 ${joined(wed, thu)}이고 실제로 가능한 짝은 ${good.map((r) => r.label).join(", ")}이므로 요일별로 대조하여 맞은 날을 가렸다.`,
        `월요일과 화요일의 ${joined(m, t)}에서 수요일과 목요일의 예상 높이가 ${joined(wed, thu)}임을 구했다.`,
        `예상한 수요일 ${n(wed * unit)}마리, 목요일 ${n(thu * unit)}마리를 각각 실제로 가능한 수와 대조하여 ${sample.label}인 경우를 포함하여 모든 짝의 결과를 설명했다.`,
        `${badGuess.label}도 조건에 맞으므로 ${day} 예상은 틀릴 수 있는데도 앞선 두 날의 기록만 보고 반드시 맞는다고 했다.`,
      ),
    ],
  };
}

export const birds: ReasoningFamily = {
  id: "reasoning-g4-reach-birds",
  grade: "초4",
  difficulty: "심화상",
  section: "2-5-3 꺾은선그래프 그리기와 활용하기",
  title: "연못에서 본 새",
  insight:
    "두 날의 점이 놓일 높이를 짝지은 뒤 꺾은선이 눈금선을 지나는 곳과 끝에서 닿는 곳을 구분하여 예상이 맞을 수 있는 날을 가린다.",
  cases: notes.map(watch),
  solve(content, figure) {
    const [scale, mon, tue, total, low, one, high, two, rule] = read(
      content,
      /^월요일부터 목요일까지 아침마다 연못에서 본 새의 수를 꺾은선그래프로 그렸다\. 가로 한 칸은 하루이고 세로는 \$0\$마리부터 한 칸에 \$([2-9])\$마리이다\. 모든 점은 가로 눈금선 위에 있다\. 월요일은 \$([1-9]\d?)\$마리, 화요일은 \$([1-9]\d?)\$마리였고 수요일과 목요일의 수를 더하면 \$([1-9]\d?)\$마리이다\.\n\n화요일 점부터 목요일 점까지 이은 선은 \$([1-9]\d?)\$마리 눈금선과는 (만나지 않고|한 곳에서 만나고|두 곳에서 만나고), \$([1-9]\d?)\$마리 눈금선과는 (만나지 않는다|한 곳에서 만난다|두 곳에서 만난다)\. 같은 곳은 한 번만 센다\.\n\n은우는 화요일에 (월요일과 화요일의 수가 수요일과 목요일에 차례로 한 번 더 나타날|월요일에서 화요일까지 변한 방향과 양이 수요일과 목요일에도 하루씩 그대로 이어질) 것으로 예상했다\. 수요일과 목요일의 점이 \$0\$마리에서 위로 몇 칸인지 가능한 짝을 모두 구하시오\. 각 짝에서 예상이 맞은 날을 쓰되, 맞은 날이 없으면 없다고 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    const u = +scale;
    check(
      +low < +high &&
        [+mon, +tue, +total, +low, +high].every((x) => x % u === 0),
    );
    const count = (s: string) =>
      s.startsWith("한") ? 1 : s.startsWith("두") ? 2 : 0;
    // Count visits at the three observations and strict crossings
    // between observations separately, all in actual bird counts.
    function visits(values: number[], line: number) {
      let places = values.filter((n) => n === line).length;
      for (let i = 1; i < values.length; i++) {
        const a = values[i - 1],
          b = values[i];
        if (a === line && b === line) return Infinity;
        if (Math.min(a, b) < line && line < Math.max(a, b)) places++;
      }
      return places;
    }
    const repeat = rule.startsWith("월요일과");
    const change = +tue - +mon;
    const forecasts = repeat
      ? [+mon, +tue]
      : [+tue + change, +tue + change + change];
    check(forecasts.every((x) => x >= 0));
    const valid: Reading[] = [];
    for (let w = 0; w <= +total; w += u)
      for (let h = 0; h <= +total; h += u) {
        if (w + h !== +total) continue;
        const path = [+tue, w, h];
        if (
          visits(path, +low) !== count(one) ||
          visits(path, +high) !== count(two)
        )
          continue;
        valid.push({
          label: joined(w / u, h / u),
          verdict:
            w === forecasts[0]
              ? h === forecasts[1]
                ? 3
                : 1
              : h === forecasts[1]
                ? 2
                : 0,
        });
      }
    check(valid.length);
    return finalText(valid);
  },
};
