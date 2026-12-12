import { printed } from "../g6Depth/print";
import { cm } from "../g6Depth/measures";
import { range, readPrompt, requireResults, tuples } from "../upper/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Sizes = [number, number, number];
type Design = [
  count: number,
  diameters: Sizes,
  steps: Sizes,
  outer: "빨강" | "노랑" | "초록",
];
const designs: Design[] = [
  [12, [7, 8, 11], [2, 3, 1], "빨강"],
  [18, [8, 13, 17], [4, 2, 1], "빨강"],
  [15, [18, 14, 10], [3, 1, 2], "빨강"],
  [15, [18, 12, 8], [1, 4, 2], "빨강"],
  [18, [20, 7, 5], [1, 2, 4], "노랑"],
  [21, [5, 4, 14], [1, 4, 2], "노랑"],
  [15, [4, 16, 11], [4, 1, 2], "노랑"],
  [18, [6, 18, 12], [4, 2, 1], "노랑"],
  [21, [13, 7, 15], [2, 3, 1], "초록"],
  [18, [13, 7, 17], [2, 3, 1], "초록"],
  [24, [10, 8, 6], [3, 1, 2], "초록"],
  [18, [13, 5, 15], [2, 3, 1], "초록"],
];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const add = (xs: number[]) =>
  xs.length === 1 ? cm(xs[0]) : cm(`${xs.join("+")}=${sum(xs)}`);
const names = ["가 판", "나 판", "다 판"];
const reply = (cost: number, rows: number[][]) =>
  `줄의 길이 ${cm(cost)}, 원의 개수는 가, 나, 다 순으로 ${tuples(rows)}`;

function lighting([count, diameters, steps, outer]: Design): ReasoningCase {
  const base = { 빨강: 1, 노랑: 2, 초록: 3 }[outer];
  const groups = (count - 3 * base) / 3;
  const boards = diameters.map((d, i) => {
    const diam = (j: number) => d + 2 * steps[i] * j;
    const start = range(0, base - 1).map(diam);
    const units = range(0, groups).map((j) => {
      const triple = [0, 1, 2].map((k) => diam(base + 3 * j + k));
      return { i, triple, size: sum(triple) };
    });
    return { start, units };
  });
  const ranked = boards.flatMap((b) => b.units).sort((a, b) => a.size - b.size);
  const cutoff = ranked[groups - 1].size;
  const locked = ranked.filter((x) => x.size < cutoff);
  const tied = ranked.filter((x) => x.size === cutoff);
  const take = groups - locked.length;
  const allocations = boards.map(
    (b) => b.units.filter((u) => u.size < cutoff).length,
  );
  const outcomes = range(0, 2 ** tied.length - 1)
    .flatMap((mask) => {
      const chosen = tied.filter((_, j) => (mask & (1 << j)) !== 0);
      if (chosen.length !== take) return [];
      const extra = allocations.map(
        (k, i) => k + Number(chosen.some((x) => x.i === i)),
      );
      const row = extra.map((n) => base + 3 * n);
      return [{ row, extra, where: chosen.map((x) => names[x.i]).join(", ") }];
    })
    .sort((a, b) => a.row[0] - b.row[0] || a.row[1] - b.row[1]);
  const rows = outcomes.map((o) => o.row);
  const first = boards.map((b) => sum(b.start));
  const chosen = ranked.slice(0, groups).map((u) => u.size);
  const total = sum(first) + sum(chosen),
    cost = (total * 314) / 100;
  const answer = reply(cost, rows);
  const possibilities = boards.map(({ start, units }, i) => {
    // Include the first excluded triple, enough to certify all later ones.
    const shown = units.slice(0, units.findIndex((u) => u.size > cutoff) + 1);
    return `${names[i]}은 반지름이 ${cm(steps[i])}씩 늘어나므로 지름이 ${cm(`${steps[i]}\\times2=${2 * steps[i]}`)}씩 늘어난다. ${base === 1 ? "첫 원의 지름은" : `처음 $${base}$개의 지름의 합은`} ${add(start)}이다. 그 뒤 세 개씩 묶어 지름을 더하면 안쪽부터 ${shown.map((u) => add(u.triple)).join(", ")} 순이다.`;
  });
  const places = tied.map((u) => names[u.i]).join(", ");
  const required = locked.length
    ? `지름의 합이 ${cm(cutoff)}보다 작은 $${locked.length}$묶음은 모두 고른다. 가, 나, 다 순으로 ${tuples([allocations])}묶음이다.`
    : `지름의 합이 ${cm(cutoff)}보다 작은 묶음은 없다.`;
  const choice =
    tied.length === 1
      ? `그다음 합이 ${cm(cutoff)}인 묶음은 ${places}에만 있으므로 이 묶음을 고른다.`
      : `합이 ${cm(cutoff)}인 묶음은 ${places}에 하나씩 있다. 이 중 $${groups}-${locked.length}=${take}$묶음을 고른다.`;
  const checks = outcomes.map(
    ({ row, extra, where }) =>
      `마지막에 ${where}에서 한 묶음${take === 1 ? "을" : "씩"} 고른 경우 가, 나, 다에 더한 묶음 수는 ${tuples([extra])}이다. 원의 개수는 차례로 ${extra.map((v) => `$${base}+3\\times${v}=${base + 3 * v}$개`).join(", ")}이다. $${row.join("+")}=${count}$이고 세 판 모두 처음 $${base}$개에 세 개씩 더해 바깥 원은 ${outer}이다.`,
  );
  const expensive = ranked.find((u) => u.size > cutoff)!.size;
  return printed({
    parameters: { count, diameters, steps, outer },
    branch:
      tied.length === 1
        ? "마지막 묶음이 한 가지"
        : take === 1
          ? "같은 합 중 한 묶음"
          : "같은 합 중 두 묶음",
    content: `전시판 가, 나, 다에 각각 중심이 같은 원을 안쪽부터 차례로 만든다. 가장 작은 원의 지름은 차례로 ${diameters.map(cm).join(", ")}이고 다음 원의 반지름은 바로 앞 원보다 가, 나, 다에서 각각 ${steps.map(cm).join(", ")}씩 길다. 각 원의 둘레에 빛나는 줄을 한 바퀴씩 감는다.\n\n각 판에서 안쪽부터 빨강, 노랑, 초록을 되풀이하며 세 판 모두 가장 바깥 원은 ${outer}이어야 한다. 세 판에 원을 모두 $${count}$개 만들 때 필요한 줄의 길이의 합이 가장 짧으면 몇 센티미터인지 구하시오. 이때 각 판에 만드는 원의 개수를 짝지어 모두 쓰고 그 까닭을 설명하시오. 원주율의 어림값으로 $3.14$를 사용한다.`,
    answer,
    steps: [
      `원주율이 일정하므로 각 원에 필요한 줄의 길이는 지름의 $3.14$배이다. 같은 수를 곱하기 전의 지름의 합이 가장 작아야 줄도 가장 짧아진다.`,
      `각 판에서 처음 ${outer}이 나올 때까지 원이 $${base}$개씩 필요하다. 그 뒤에는 원을 세 개 더 만들 때마다 같은 색으로 끝난다. 그러므로 세 판에서 처음 $${base}\\times3=${3 * base}$개가 필요하고 남은 원은 $${count}-${3 * base}=${count - 3 * base}$개, 곧 $${count - 3 * base}\\div3=${groups}$묶음이다.`,
      `지름은 반지름의 두 배이므로 반지름이 늘어난 길이의 두 배만큼 지름이 늘어난다. 각 판에서 처음에 필요한 원들의 지름을 더하고 그 뒤부터는 세 원씩 묶어 지름을 더한다.`,
      ...possibilities,
      `각 판에서 다음 묶음의 세 원은 바로 앞 묶음의 세 원보다 각각 더 크다. 따라서 지름의 합이 작은 묶음부터 고르면 한 판에서 앞 묶음을 건너뛰지 않는다. 이 순서로 고른 묶음은 실제로 만들 수 있다.`,
      `세 판에서 합이 작은 것부터 $${groups}$묶음의 지름을 더하면 ${add(chosen)}이다. ${required} ${choice}`,
      `${locked.length ? `이미 고른 ${cm(cutoff)} 미만의 묶음을 빼면 적어도 ${cm(cutoff)}인 묶음으로 채워야 하므로 합이 커진다. ` : ""}${cm(cutoff)}보다 큰 합 중 가장 작은 값은 ${cm(expensive)}이다. 이 묶음으로 바꾸어도 지름의 합이 ${cm(`${expensive}-${cutoff}=${expensive - cutoff}`)}만큼 커진다. ${tied.length === 1 ? "따라서 가장 짧은 배치는 한 가지이다." : `따라서 합이 같은 마지막 $${tied.length}$묶음에서 ${take === 1 ? "고를" : "뺄"} 한 묶음을 정하는 $${tied.length}$가지만 가능하다.`}`,
      ...checks,
      `처음에 필요한 원의 지름을 합하면 ${add(first)}이다. 모든 지름의 합은 ${cm(`${sum(first)}+${sum(chosen)}=${total}`)}이고 줄의 길이는 ${cm(`${total}\\times3.14=${cost}`)}이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${outer}으로 끝나려면 판마다 처음 $${base}$개에 세 개씩 더해야 하므로 전체에서 $${groups}$묶음을 더 고른다는 사실을 보인다.`,
        partial: `가 판에 둘 수 있는 원의 개수가 $${base}$개부터 세 개씩 늘어남을 밝힌다.`,
        alternative: `가장 바깥의 ${outer}부터 거꾸로 색을 읽어 세 색을 한 번씩 지울 때마다 각 판에 남는 원의 수를 조사한다.`,
        error: `세 판을 한 줄로 이어서 색을 반복하여 각 판이 ${outer}으로 끝나야 하는 조건을 놓친다.`,
      },
      {
        full: `판마다 지름이 ${steps.map((s) => cm(2 * s)).join(", ")}씩 늘어남을 구하고 줄의 길이 대신 세 원의 지름의 합을 비교하는 까닭을 설명한다.`,
        partial: `가 판에서 첫 추가 묶음의 지름의 합 ${cm(boards[0].units[0].size)}를 구한다.`,
        alternative: `세 원의 지름은 같은 간격으로 커지므로 각각 가운데 원의 지름을 세 배 하여 묶음별 합을 구한다.`,
        error: `가 판에서 지름도 반지름과 같이 ${cm(steps[0])}씩 늘어난다고 계산한다.`,
      },
      {
        full: `작은 묶음부터 고르면 앞 묶음이 이미 선택된 이유를 보이고 ${cm(cutoff)}인 묶음의 자리까지 비교하여 모든 배치를 구한다.`,
        partial: `가장 짧은 묶음부터 비교하여 추가할 지름의 합 ${cm(sum(chosen))}를 구한다.`,
        alternative: `$${groups}$묶음을 세 판에 나누는 방법을 모두 적어 각 경우의 지름의 합을 직접 비교한다.`,
        error: `${cm(expensive)}인 묶음이 ${cm(cutoff)}인 묶음을 대신해도 가장 짧다고 본다.`,
      },
      {
        full: `${tuples(rows)}에서 원의 총수와 바깥 색을 확인하고 모든 원의 지름 ${cm(total)}에 원주율의 어림값을 곱해 ${cm(cost)}를 구한다.`,
        partial: `${tuples([rows[0]])}인 배치가 원의 개수와 색 조건에 맞음을 확인한다.`,
        alternative: `각 판의 원주를 따로 계산한 뒤 합하여 ${cm(cost)}가 됨을 확인한다.`,
        error: `처음 $${3 * base}$개 원의 지름을 합친 ${cm(sum(first))}를 빠뜨리고 추가한 묶음만으로 줄의 길이를 계산한다.`,
      },
    ],
  });
}
export const lights: ReasoningFamily = {
  id: "reasoning-g6-reach-lights",
  grade: "초6",
  difficulty: "심화상",
  section: "2-5-1 원주와 원주율 알아보기",
  title: "세 전시판의 빛나는 원",
  insight:
    "세 색의 순서를 지키는 원의 묶음을 찾아 원주가 늘어나는 양을 비교해야 한다. 길이가 같은 묶음의 선택과 각 판에서 만들 수 있는 순서를 함께 확인한다.",
  cases: designs.map(lighting),
  solve(content, figure) {
    const [a, b, c, u, v, w, colour, amount] = readPrompt(
      content,
      /^전시판 가, 나, 다에 각각 중심이 같은 원을 안쪽부터 차례로 만든다\. 가장 작은 원의 지름은 차례로 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$이고 다음 원의 반지름은 바로 앞 원보다 가, 나, 다에서 각각 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$씩 길다\. 각 원의 둘레에 빛나는 줄을 한 바퀴씩 감는다\.\n\n각 판에서 안쪽부터 빨강, 노랑, 초록을 되풀이하며 세 판 모두 가장 바깥 원은 (빨강|노랑|초록)이어야 한다\. 세 판에 원을 모두 \$([1-9]\d?)\$개 만들 때 필요한 줄의 길이의 합이 가장 짧으면 몇 센티미터인지 구하시오\. 이때 각 판에 만드는 원의 개수를 짝지어 모두 쓰고 그 까닭을 설명하시오\. 원주율의 어림값으로 \$3\.14\$를 사용한다\.$/,
      figure,
    );
    const n = +amount,
      starts = [+a, +b, +c],
      gaps = [+u, +v, +w];
    const lengths = starts.map((first, i) => {
      const running = [0];
      let diameter = first;
      for (let k = 1; k <= n; k++) {
        running.push(running[k - 1] + 314 * diameter);
        diameter += 2 * gaps[i];
      }
      return running;
    });
    const rows: number[][] = [];
    let cost = Infinity;
    for (let i = 1; i < n; i++)
      for (let j = 1; j < n - i; j++) {
        const counts = [i, j, n - i - j];
        if (
          counts.some((k) => ["빨강", "노랑", "초록"][(k - 1) % 3] !== colour)
        )
          continue;
        const total = lengths[0][i] + lengths[1][j] + lengths[2][n - i - j];
        if (total < cost) {
          cost = total;
          rows.length = 0;
        }
        if (total === cost) rows.push(counts);
      }
    return reply(cost / 100, requireResults(rows));
  },
};
