import { range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const starts = [
  ["위", "왼쪽", "오른쪽", "위"],
  ["아래", "위", "위", "아래"],
  ["오른쪽", "왼쪽", "오른쪽", "위"],
  ["위", "오른쪽", "오른쪽", "아래"],
  ["왼쪽", "오른쪽", "왼쪽", "아래"],
  ["오른쪽", "오른쪽", "아래", "아래"],
  ["왼쪽", "왼쪽", "위", "아래"],
  ["오른쪽", "아래", "위", "아래"],
  ["왼쪽", "오른쪽", "오른쪽", "왼쪽"],
  ["아래", "왼쪽", "아래", "아래"],
  ["오른쪽", "오른쪽", "오른쪽", "왼쪽"],
  ["오른쪽", "오른쪽", "아래", "오른쪽"],
];
const order = ["첫째", "둘째", "셋째", "넷째"];
const times = (counts: number[]) => counts.map((n) => `$${n}$번`).join(", ");
const report = (turns: number, counts: number[]) =>
  `가장 적은 차례 수는 $${turns}$차례, 각 화살표를 돌린 횟수는 왼쪽부터 ${times(counts)}`;
const total = (xs: number[]) => xs.reduce((n, v) => n + v, 0);
const add = (xs: number[]) =>
  xs
    .slice(1)
    .map((v, i) => {
      const from = total(xs.slice(0, i + 1));
      return `$${from}+${v}=${from + v}$`;
    })
    .join(", ");
const cycle = ["위", "오른쪽", "아래", "왼쪽"];
const toward = (s: string) => s + (s.endsWith("쪽") ? "으로" : "로");
function make(directions: string[]): ReasoningCase {
  const base = directions.map((s) => (4 - cycle.indexOf(s)) % 4);
  const least = total(base);
  const names = [...new Set(directions)];
  const intro = names
    .map((s) => {
      const k = base[directions.indexOf(s)];
      if (!k) return "처음부터 위를 가리키면 한 번도 돌리지 않아도 된다.";
      if (k === 1)
        return "왼쪽을 가리키는 화살표는 한 번만 돌려도 위를 가리킨다.";
      const path = range(1, k).map((n) => cycle[(cycle.indexOf(s) + n) % 4]);
      return `${s}에서 시작하면 차례로 ${path.map(toward).join(", ")} 돌아 ${k}번 만에 위를 가리킨다.`;
    })
    .join(" ");
  // Total quarter turns increase by full revolutions. For a trial number
  // of rounds a single arrow may be selected at most once per round.
  const trials: string[] = [],
    candidates: number[] = [];
  let rounds = 0,
    counts: number[] = [];
  for (let t = 1; t <= 12; t++) {
    const goal = 3 * t;
    if (goal < least || (goal - least) % 4 !== 0) continue;
    candidates.push(t);
    const caps = base.map((k) => k + 4 * Math.floor((t - k) / 4));
    check(caps.every((v) => v >= 0));
    const lists = names
      .map((s) => {
        const i = directions.indexOf(s);
        const moves = range(0, (caps[i] - base[i]) / 4).map(
          (j) => base[i] + j * 4,
        );
        const additions = moves.map((n) => `$${n}+4=${n + 4}$`).join(", ");
        return `${s}에서 시작한 화살표를 ${base[i]}번 돌린 뒤 한 바퀴씩 더 돌리면 횟수는 ${additions}이다. 마지막 수는 ${t}보다 크므로 많아야 ${caps[i]}번이다.`;
      })
      .join(" ");
    const limit = total(caps);
    const why =
      limit < goal
        ? `필요한 ${goal}번보다 $${goal}-${limit}=${goal - limit}$번 모자란다. 따라서 ${t}차례로는 끝낼 수 없다.`
        : `필요한 ${goal}번과 같다. 하나라도 덜 돌리면 합이 모자라므로 네 개 모두 이 횟수만큼 돌려야 한다.`;
    trials.push(
      `${t}차례라면 각 화살표를 ${t}번까지만 돌릴 수 있다. ${lists}`,
      `왼쪽부터 많아야 ${times(caps)}이다. 합은 ${add(caps)}이므로 ${why}`,
    );
    if (limit === goal) {
      rounds = t;
      counts = caps;
      break;
    }
    check(limit < goal);
  }
  check(rounds > 0);
  const sum = 3 * rounds;
  const possible = range(0, (sum - least) / 4).map((i) => least + i * 4);
  const increments = possible
    .slice(1)
    .map((n) => `$${n - 4}+4=${n}$`)
    .join(", ");
  const groups = range(1, rounds)
    .map((n) => `$3\\times${n}=${3 * n}$`)
    .join(", ");
  const common = candidates.map((n) => `$${3 * n}$번인 $${n}$차례`).join(", ");
  const left = counts.map((n) => rounds - n);
  const pass = left.map((k) => `$${rounds}-${rounds - k}=${k}$`).join(", ");
  const omit = left.flatMap((k, i) =>
    Array.from({ length: k }, () => order[i]),
  );
  check(omit.length === rounds);
  const prove = names.map((name) => {
    const i = directions.indexOf(name),
      k = left[i];
    const same = directions.flatMap((d, j) => (d === name ? [order[j]] : []));
    const calculated = `왼쪽에서 ${same.join("·")} 화살표는 ${same.length > 1 ? "각각 " : ""}$${rounds}-${k}=${counts[i]}$번 돌아간다.`;
    if (counts[i] === base[i])
      return `${calculated} 처음 방향이 ${directions[i]}이므로 이만큼 돌면 위를 가리킨다.`;
    const loops = range(0, (counts[i] - base[i]) / 4 - 1)
      .map((j) => `$${counts[i] - 4 * j}-4=${counts[i] - 4 * j - 4}$`)
      .join(", ");
    return `${calculated} 온전한 한 바퀴씩 빼면 ${loops}이므로 ${directions[i]}에서 ${base[i]}번 돌린 것과 같아 위를 가리킨다.`;
  });
  const answer = report(rounds, counts);
  const bonus = counts.findIndex((n, i) => n > base[i]);
  const wrong = left.findIndex((n, i) => n !== counts[i]);
  return {
    parameters: { directions },
    branch:
      candidates.length === 1
        ? "합이 처음 맞을 때 끝낼 수 있음"
        : "합이 처음 맞아도 따로 세면 횟수가 모자람",
    content: `화살표 네 개가 가리키는 방향은 왼쪽부터 ${directions.join(", ")} 순이다. 한 차례에 화살표 세 개를 골라 각각의 중심을 고정하고 시계 방향으로 $90^\\circ$씩 돌린다. 다음 차례에는 같은 화살표를 다시 골라도 된다.\n\n모두 위를 가리키게 하려면 적어도 몇 차례가 필요한지 구하시오. 그때 각 화살표를 돌린 횟수를 왼쪽부터 쓰고 이유를 설명하시오.`,
    answer,
    steps: [
      `시계 방향으로 $90^\\circ$씩 돌리면 위, 오른쪽, 아래, 왼쪽, 위 순으로 바뀐다. 두 번이면 $90^\\circ+90^\\circ=180^\\circ$로 반 바퀴이므로 화살표가 반대쪽을 가리킨다. 같은 중심에서 반 바퀴를 더 돌리면 $180^\\circ+180^\\circ=360^\\circ$로 한 바퀴가 되어 처음 방향으로 돌아온다.`,
      `${intro} 따라서 각각 꼭 필요한 횟수는 왼쪽부터 ${times(base)}이다.`,
      `네 개를 따로 세어 더하면 ${add(base)}이므로 적어도 ${least}번 돌아가야 한다. 위를 가리킨 뒤 다시 위를 가리키려면 네 번씩 더 돌아야 한다. 어느 화살표에 한 바퀴를 더해도 합은 $4$씩 늘어난다.`,
      `가능한 합을 작은 수부터 늘려 가며 세 개씩 묶이는 때를 찾는다. ${least}번에서 한 바퀴씩 늘리면 ${increments}이다. 한편 한 차례에 꼭 세 개를 돌리므로 같은 범위에서 차례 수에 따라 합을 구하면 ${groups}이다.`,
      `여기까지 두 목록에서 같은 합이 나오는 경우는 ${common}뿐이다. 한 차례에 같은 화살표를 두 번 돌릴 수 없으므로 각각 몇 번까지 돌릴 수 있는지도 확인해야 한다.`,
      ...trials,
      `실제로 매번 세 개를 고르려면 나머지 하나만 쉬게 하면 된다. 왼쪽부터 쉬는 횟수는 ${pass}이다. 합은 ${add(left)}이므로 ${rounds}차례에 하나씩 쉴 수 있다.`,
      `왼쪽부터 첫째, 둘째, 셋째, 넷째 화살표라고 할 때 ${omit.join("·")} 순서로 한 차례에 하나씩 쉬게 하고 다른 세 개를 돌린다.`,
      ...prove,
      `더 적은 차례로는 끝낼 수 없고 이 순서대로 돌리면 모두 위를 가리킨다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${directions.join("·")}에서 위로 가기 위한 횟수 ${times(base)}과 한 바퀴에 더해지는 네 번을 이용해 가능한 합을 찾았다.`,
        `왼쪽부터 처음 위를 가리키기까지 필요한 ${times(base)}을 구했다.`,
        `각 화살표가 ${directions.join("·")}에서 출발해 위를 가리키는 횟수를 한 차례씩 적어 다음 수와의 차가 항상 네 번임을 보였다.`,
        `처음 방향이 ${directions[bonus]}인 ${order[bonus]} 화살표는 ${base[bonus]}번만 돌릴 수 있다고 보고 ${counts[bonus]}번도 됨을 놓쳤다.`,
      ),
      mark(
        `${least}번부터 가능한 합과 세 개씩 돌린 합을 비교하고 ${rounds}차례에서 ${times(counts)}로만 합이 맞는 이유를 설명했다.`,
        `세 개씩 돌리면 합이 맞을 수 있는 ${common}를 골랐다.`,
        `한 차례부터 ${rounds}차례까지 ${directions.join("·")}에 맞는 각각의 횟수를 표에 쓰고 네 수의 합이 그 차례 수의 세 배가 되는 줄을 모두 찾았다.`,
        candidates.length > 1
          ? `합이 ${3 * candidates[0]}번으로 맞는다고 해서 ${directions.join("·")}에서 ${candidates[0]}차례에 끝낼 수 있다고 했다.`
          : `왼쪽부터 ${times(base)}만 돌린 합 ${least}번에 맞추려고 마지막 차례에 세 개보다 적게 골라도 된다고 했다.`,
      ),
      mark(
        `${omit.join("·")}처럼 하나씩 쉬게 하는 순서를 만들고 ${times(counts)}을 돌리면 모두 위가 됨을 보였다.`,
        `${rounds}차례에서 왼쪽부터 ${times(left)} 쉬어야 한다고 계산했다.`,
        `${times(counts)}이 되도록 한 차례에 세 칸씩 표시한 표를 만들고 네 화살표의 마지막 방향을 직접 확인했다.`,
        `${order[wrong]} 화살표가 쉬는 횟수인 ${left[wrong]}번을 돌린 횟수로 잘못 읽어 ${counts[wrong]}번과 구별하지 못했다.`,
      ),
    ],
  };
}
export const arrows: ReasoningFamily = {
  id: "reasoning-g4-motion-arrows",
  grade: "초4",
  section: "1-4-4 평면도형 돌리기",
  difficulty: "심화상",
  title: "한 줄에 놓인 화살표",
  insight:
    "한 바퀴를 더 돌아도 가리키는 방향은 같다. 네 화살표를 돌린 횟수의 합과 하나씩 돌릴 수 있는 횟수를 함께 살피고, 매번 하나만 쉬게 하는 순서를 만든다.",
  cases: starts.map(make),
  solve(content, figure) {
    const [raw] = read(
      content,
      /^화살표 네 개가 가리키는 방향은 왼쪽부터 ((?:(?:위|아래|왼쪽|오른쪽), ){3}(?:위|아래|왼쪽|오른쪽)) 순이다\. 한 차례에 화살표 세 개를 골라 각각의 중심을 고정하고 시계 방향으로 \$90\^\\circ\$씩 돌린다\. 다음 차례에는 같은 화살표를 다시 골라도 된다\.\n\n모두 위를 가리키게 하려면 적어도 몇 차례가 필요한지 구하시오\. 그때 각 화살표를 돌린 횟수를 왼쪽부터 쓰고 이유를 설명하시오\.$/,
      figure,
    );
    // Direct simulation. At the same depth, identical selection counts
    // give identical directions regardless of earlier omissions.
    const next: Record<string, string> = {
      위: "오른쪽",
      오른쪽: "아래",
      아래: "왼쪽",
      왼쪽: "위",
    };
    let states = [{ facing: raw.split(", "), totals: [0, 0, 0, 0] }];
    for (let depth = 0; depth < 4 ** 4; depth++) {
      const solved = states.filter((s) => s.facing.every((d) => d === "위"));
      if (solved.length) {
        check(solved.length === 1);
        return report(depth, solved[0].totals);
      }
      const reached = new Set<string>();
      states = states.flatMap(({ facing, totals }) =>
        range(0, 3).flatMap((rest) => {
          const updated = totals.map((n, i) => (i === rest ? n : n + 1));
          const key = updated.join(",");
          if (reached.has(key)) return [];
          reached.add(key);
          return [
            {
              facing: facing.map((d, i) => (i === rest ? d : next[d])),
              totals: updated,
            },
          ];
        }),
      );
    }
    throw Error("모두 위를 가리킬 수 없는 화살표이다.");
  },
};
