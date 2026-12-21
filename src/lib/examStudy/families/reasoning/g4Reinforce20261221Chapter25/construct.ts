import {
  day,
  graphFamily,
  mark,
  n,
  nums,
  prerequisite as p,
  proof,
  requireCondition,
  solution,
  sum,
  textFamily,
  weekly,
} from "./shared";

const usableScale = textFamily({
  key: "usable-scale",
  title: "모든 점을 맞춰 찍을 수 있는 세로 눈금",
  lesson: 3,
  difficulty: "심화하",
  insight:
    "눈금이 세로 범위를 덮는 조건과 모든 점을 눈금선 위에 찍는 조건을 함께 적용한다.",
  prerequisites: [p.tick, p.fromTicks],
  prompt:
    "월요일부터 수요일까지 뜨개 모임에서 완성한 받침 수는 차례로 $@$, $@$, $@$개이다. 세로가 $0$개에서 시작해 그 위로 여섯 칸인 모눈에 꺾은선그래프를 그린다. 세로 한 칸의 양은 $@$개, $@$개, $@$개 중 하나로 정하고 모든 점은 가로 눈금선 위에 찍어야 한다. 알맞은 한 칸의 양과 각 점이 $0$에서 몇 칸 위인지 쓰고 다른 눈금은 왜 맞지 않는지 설명하시오.",
  editions: [
    [8, 16, 12, 2, 3, 4],
    [15, 9, 18, 1, 3, 4],
    [20, 24, 12, 2, 4, 5],
    [30, 10, 20, 2, 5, 6],
  ],
  explain([a, b, c, ...choices]) {
    const values = [a, b, c],
      highest = Math.max(...values);
    const tall = choices.filter((s) => 6 * s >= highest);
    const step = tall.find((s) => values.every((h) => h % s === 0))!;
    const slots = values.map((h) => h / step);
    const wrong = tall.find((s) => s !== step)!;
    const off = values.find((h) => h % wrong !== 0)!;
    const below = Math.floor(off / wrong) * wrong;
    return solution(
      `한 칸 ${n(step)}개, 월·화·수 ${nums(slots)}칸 위`,
      "한 칸에 나타내는 수는 세로 전체에서 같다. 가장 많은 받침 수까지 그릴 수 있고 세 값 모두 눈금선 위에 놓이는 눈금이 필요하다.",
      mark(
        `가장 큰 자료는 ${n(highest)}개이다. 여섯 칸의 맨 위는 후보 순서로 ${choices.map((s) => n(`6\\times${s}=${6 * s}`)).join(", ")}개이다. ${nums(tall)}개 눈금만 이 높이까지 닿는다.`,
        "가장 큰 자료나 한 후보의 맨 위 값을 구했다.",
        "각 후보의 눈금을 여섯 칸까지 직접 써도 된다.",
        "자료 중 가장 작은 값까지 닿으면 된다고 했다.",
      ),
      mark(
        `한 칸이 ${n(wrong)}개이면 ${n(off)}개는 ${n(below)}개와 ${n(below + wrong)}개 눈금 사이에 놓인다. 한 칸 ${n(step)}개로 그릴 때에는 세 값이 모두 가로 눈금선에 놓인다.`,
        "높이는 충분하지만 한 값이 눈금선 사이에 놓이는 후보를 찾았다.",
        "허용된 눈금을 쓰고 각 자료 수가 목록에 있는지 확인해도 된다.",
        "맨 위가 가장 높으므로 모든 자료를 그릴 수 있다고 했다.",
      ),
      mark(
        `한 칸에 ${n(step)}개씩이므로 ${values.map((h, i) => n(`${h}\\div${step}=${slots[i]}`)).join(", ")}이다. 월, 화, 수요일의 세로줄에서 이 칸 수에 해당하는 가로 눈금과 만나는 곳에 점을 찍는다.`,
        "선택한 눈금으로 한 요일의 점 위치를 구했다.",
        "영부터 눈금을 하나씩 세어 자리마다 점을 표시해도 된다.",
        "받침 수를 세로 칸 수로 그대로 썼다.",
      ),
      `따라서 한 칸을 ${n(step)}개로 하고 세 점을 날짜 순서대로 잇는다.`,
    );
  },
  check([a, b, c, ...choices]) {
    const data = [a, b, c];
    const grids = choices.map((step) =>
      Array.from({ length: 7 }, (_, i) => i * step),
    );
    const good = grids.flatMap((g, i) =>
      data.every((h) => g.includes(h)) ? [i] : [],
    );
    const tall = choices.filter((s) => s * 6 >= Math.max(...data));
    requireCondition(good.length === 1 && tall.length === 2);
    const step = choices[good[0]],
      used = grids[good[0]];
    const slots = data.map((h) => used.indexOf(h));
    const wrong = choices.find((s) => s !== step && tall.includes(s))!;
    return proof(
      `한 칸 ${n(step)}개, 월·화·수 ${nums(slots)}칸 위`,
      [Math.max(...data), ...grids.map((g) => `=${g[6]}$`)],
      [wrong, step],
      slots.map((v) => `=${v}$`),
    );
  },
});

const elapsedAlignment = textFamily({
  key: "elapsed-alignment",
  title: "출발 시각이 다른 관찰을 같은 가로 눈금에 놓기",
  lesson: 3,
  difficulty: "심화하",
  insight:
    "각 조의 시계 시각에서 자기 출발 시각을 빼 같은 경과 시간의 점끼리 처음으로 앞선 때를 읽는다.",
  prerequisites: [p.difference, p.line],
  prompt:
    "두 조가 서로 다른 시각에 투명 통에서 붓기 실험을 시작했다. 각 조는 시작할 때 한 번, 그 뒤 한 시간 간격으로 두 번 물높이를 쟀다. 가 조는 $@$시에 시작해 차례로 $@$, $@$, $@$ cm, 나 조는 $@$시에 시작해 차례로 $@$, $@$, $@$ cm를 기록했다. 두 자료를 같은 모눈에 그리되 가로에는 각각 시작한 뒤 지난 시간을 나타낸다. 기록한 점끼리 비교할 때 나 조가 처음 더 높은 점을 찍는 것은 시작한 뒤 몇 시간일 때인지 쓰고 물높이 차와 두 조가 각각 잰 시각도 구하시오.",
  editions: [
    [9, 8, 12, 16, 10, 4, 12, 20],
    [10, 12, 16, 20, 9, 8, 20, 24],
    [8, 16, 20, 24, 10, 20, 20, 28],
    [9, 12, 20, 24, 11, 8, 16, 32],
  ],
  explain([aTime, a0, a1, a2, bTime, b0, b1, b2]) {
    const a = [a0, a1, a2],
      b = [b0, b1, b2];
    const i = b.findIndex((value, j) => value > a[j]);
    const gap = b[i] - a[i];
    const answer = `시작 뒤 ${n(i)}시간, 나 조가 ${n(gap)} cm 높음, 가 조 ${n(aTime + i)}시, 나 조 ${n(bTime + i)}시`;
    return solution(
      answer,
      "두 조의 첫 점을 모두 지난 시간 영에 놓는다. 시계 시각이 서로 달라도 시작하고 같은 시간이 지났으면 같은 가로 눈금의 위치에서 비교한다.",
      mark(
        `가 조의 시각은 ${nums([aTime, aTime + 1, aTime + 2])}시, 나 조는 ${nums([bTime, bTime + 1, bTime + 2])}시이다. 각 조의 가로 눈금은 차례로 시작 뒤 ${nums([0, 1, 2])}시간에 해당한다.`,
        "각 조의 시작 시각을 지난 시간 영으로 맞췄다.",
        "각 시각에서 자기 조의 시작 시각을 빼 표로 맞추어도 된다.",
        "시계의 시각이 같은 점끼리 가로 눈금에 맞추었다.",
      ),
      mark(
        `같은 가로 눈금끼리 보면 가와 나의 물높이는 차례로 ${a.map((h, j) => `${n(h)} cm와 ${n(b[j])} cm`).join(", ")}이다. 나 조가 더 높은 첫 점은 시작 뒤 ${n(i)}시간이다.`,
        "지나간 시간이 같은 점의 값 한 쌍을 비교했다.",
        "가로 눈금마다 두 점 중 더 높은 점을 표시해도 된다.",
        "높이가 같은 경우도 나 조가 더 높다고 셌다.",
      ),
      mark(
        `그때 물높이 차는 ${n(`${b[i]}-${a[i]}=${gap}`)} cm이고, 시계 시각은 가 조 ${n(`${aTime}+${i}=${aTime + i}`)}시, 나 조 ${n(`${bTime}+${i}=${bTime + i}`)}시이다.`,
        "물높이 차 또는 두 조 중 한 조의 시각을 바르게 구했다.",
        "시계를 각각 시작 시각에서 지난 시간만큼 움직여도 된다.",
        "한 조의 시각을 다른 조에도 그대로 썼다.",
      ),
      `따라서 같은 실험 시간이 지난 뒤에 비교한 차는 ${n(gap)} cm이다.`,
    );
  },
  check([aTime, a0, a1, a2, bTime, b0, b1, b2]) {
    const a = [a0, a1, a2],
      b = [b0, b1, b2];
    const paired = a.map((h, elapsed) => ({
      gap: b[elapsed] - h,
      aClock: aTime + elapsed,
      bClock: bTime + elapsed,
    }));
    const i = paired.findIndex((row) => row.gap > 0);
    requireCondition(i >= 0 && aTime !== bTime);
    const { gap, aClock, bClock } = paired[i];
    return proof(
      `시작 뒤 ${n(i)}시간, 나 조가 ${n(gap)} cm 높음, 가 조 ${n(aClock)}시, 나 조 ${n(bClock)}시`,
      [nums(paired.map((r) => r.aClock)), nums(paired.map((r) => r.bClock))],
      [`시작 뒤 ${n(i)}시간`, n(a[i]), n(b[i])],
      [`=${gap}$`, `=${aClock}$`, `=${bClock}$`],
    );
  },
});

const repeatMeeting = textFamily({
  key: "repeat-meeting",
  title: "엇갈리며 자라는 두 예상 그래프의 같은 점",
  lesson: 3,
  difficulty: "심화중",
  insight:
    "변화가 번갈아 나타나는 자료와 같은 변화가 이어지는 자료를 같은 날짜에 찍고 교차와 관측점 일치를 구분한다.",
  prerequisites: [p.order, p.pattern, p.direction],
  prompt:
    "월요일 저녁 가 모둠은 종이별 $@$개, 나 모둠은 $@$개를 모았다. 가 모둠은 화요일부터 $@$개를 만드는 날과 만들지 않는 날을 번갈아 보내기로 했다. 나 모둠은 화요일부터 날마다 $@$개를 만들기로 했다. 계획대로라면 그날까지 모은 종이별 수를 월요일부터 토요일까지 저녁마다 점으로 찍을 때, 두 모둠의 점이 처음 겹치는 요일과 그때 각 모둠에 있는 종이별 수를 구하시오. 선분끼리 교차하더라도 찍은 점이 겹치는 때만 센다.",
  editions: [
    [12, 8, 6, 4],
    [14, 12, 4, 3],
    [16, 14, 5, 4],
    [20, 19, 7, 5],
  ],
  explain([a0, b0, make, rate]) {
    const a: number[] = [a0];
    const b: number[] = [b0];
    for (let i = 1; i <= 5; i++) {
      a.push(a[i - 1] + (i % 2 ? make : 0));
      b.push(b[i - 1] + rate);
    }
    const same = a.findIndex((value, i) => value === b[i]);
    return solution(
      `${day(same)}, 각각 ${n(a[same])}개`,
      "같은 요일의 두 점은 가로 위치가 같다. 모은 수까지 같을 때에만 두 점이 겹친다.",
      mark(
        `가 모둠은 화, 목, 토요일에만 ${n(make)}개씩 더하고 수, 금요일에는 그대로이다. 월요일부터 토요일 높이는 ${nums(a)}개이다.`,
        "가 모둠의 늘어나는 날과 그대로인 날을 구분했다.",
        "두 날을 한 묶음으로 표시하고 그래프를 그려도 된다.",
        "가 모둠도 날마다 같은 수를 더했다.",
      ),
      mark(
        `나 모둠은 날마다 ${n(rate)}개 더한다. 월요일부터의 높이는 ${nums(b)}개이다.`,
        "나 모둠의 변화를 하루 간격으로 적용했다.",
        "월요일 높이에서 같은 세로 칸 수만큼 계속 올라가도 된다.",
        "만든 개수만 점으로 찍어 모은 전체를 나타내지 않았다.",
      ),
      mark(
        `${day(same)} 전의 같은 요일끼리 비교하면 ${a
          .slice(0, same)
          .map((h, i) => n(`${h}${h > b[i] ? ">" : "<"}${b[i]}`))
          .join(
            ", ",
          )}이다. ${day(same)}에 ${n(`${a[same]}=${b[same]}`)}으로 처음 높이와 요일이 함께 같다.`,
        "같은 요일에서 두 값이 같은 곳을 한 곳 찾았다.",
        "점 두 개가 같은 높이에 있는 요일을 왼쪽부터 찾아도 된다.",
        "찍은 점 사이의 선분이 만나는 곳도 날짜로 세었다.",
      ),
      `따라서 계획대로라면 ${day(same)}에 두 모둠의 점이 처음 겹친다. 실제 점은 그날에 모은 수에 따라 달라질 수 있다.`,
    );
  },
  check([a0, b0, make, rate]) {
    const indices = Array.from({ length: 6 }, (_, i) => i);
    const a = indices.map((i) => a0 + Math.ceil(i / 2) * make);
    const b = indices.map((i) => b0 + i * rate);
    const same = indices.find((i) => a[i] === b[i]);
    requireCondition(same !== undefined && same >= 2);
    return proof(`${day(same)}, 각각 ${n(a[same])}개`, nums(a), nums(b), [
      day(same),
      n(`${a[same]}=${b[same]}`),
    ]);
  },
});

const estimatesBetweenPoints = textFamily({
  key: "estimates-between-points",
  title: "가운데 관측을 포함한 시간별 예상",
  lesson: 3,
  difficulty: "심화중",
  insight:
    "두 그래프에서 같은 시각을 비교하되, 두 시간씩 따로 일정하다고 놓은 경우와 네 시간을 한 변화로 놓은 경우를 구별한다.",
  prerequisites: [p.change, p.pattern],
  prompt:
    "화분 받침에 고인 물의 양을 오전 아홉 시, 오전 열한 시, 오후 한 시에 재니 차례로 $@$, $@$, $@$ mL이었다. 가 모둠은 가운데 실측을 빼고 네 시간에 걸쳐 매시간 같은 양만큼 변했다고 가정했다. 나 모둠은 가운데 실측도 쓰고, 그 앞의 두 시간과 그 뒤의 두 시간 각각에서 매시간 같은 양만큼 변했다고 가정했다. 오전 열 시와 낮 열두 시의 두 예상값을 각각 구하고, 매 시각에 한 예상이 다른 예상보다 얼마나 높은지 설명하시오.",
  editions: [
    [12, 24, 20],
    [20, 12, 24],
    [12, 16, 28],
    [24, 28, 16],
  ],
  explain([first, mid, last]) {
    const whole = (last - first) / 4;
    const firstHalf = (mid - first) / 2,
      secondHalf = (last - mid) / 2;
    const a = [first + whole, first + 3 * whole];
    const b = [first + firstHalf, mid + secondHalf];
    const times = ["오전 열 시", "낮 열두 시"];
    const winner = (i: number) => (b[i] > a[i] ? "나" : "가");
    const gap = (i: number) => Math.abs(a[i] - b[i]);
    const line = (i: number) =>
      `${times[i]} 가 모둠 ${n(a[i])} mL·나 모둠 ${n(b[i])} mL·${winner(i)} 모둠이 ${n(gap(i))} mL 높음`;
    return solution(
      [line(0), line(1)].join(", "),
      "예상은 가정한 변화가 맞을 때의 값이다. 두 모둠이 어떤 두 점 사이에서 같은 양만큼 변한다고 보았는지 확인한다.",
      mark(
        `가 모둠은 네 시간 동안 ${n(Math.abs(last - first))} mL ${whole < 0 ? "줄었다" : "늘었다"}고 보고 한 시간에 ${n(`${Math.abs(last - first)}\\div4=${Math.abs(whole)}`)} mL씩 적용한다. 아홉 시에서 한 시간과 세 시간이 지난 값은 각각 ${a.map((value, i) => n(`${first}${whole > 0 ? "+" : "-"}${Math.abs(whole)}\\times${1 + i * 2}=${value}`)).join(", ")} mL이다.`,
        "네 시간의 전체 변화량을 구했다.",
        "아홉 시부터 같은 크기로 네 번 움직이면서 점을 표시해도 된다.",
        "측정 날짜의 수로 나누어 한 시간 변화를 구했다.",
      ),
      mark(
        `나 모둠은 아홉 시부터 열한 시까지 ${n(`${Math.abs(mid - first)}\\div2=${Math.abs(firstHalf)}`)} mL씩 ${firstHalf > 0 ? "올리고" : "내리고"}, 열한 시부터 한 시까지 ${n(`${Math.abs(last - mid)}\\div2=${Math.abs(secondHalf)}`)} mL씩 ${secondHalf > 0 ? "올린다" : "내린다"}. 각 구간 왼쪽 점에서 한 시간만큼 옮기면 각각 ${n(`${first}${firstHalf > 0 ? "+" : "-"}${Math.abs(firstHalf)}=${b[0]}`)} mL와 ${n(`${mid}${secondHalf > 0 ? "+" : "-"}${Math.abs(secondHalf)}=${b[1]}`)} mL이다.`,
        "두 시간 구간 중 하나에서 시간당 변화를 바르게 구했다.",
        "각 두 시간 구간 가운데에 양 끝값의 합을 반으로 나눈 높이를 찍어도 된다.",
        "두 구간 모두에서 첫 구간의 변화량을 사용했다.",
      ),
      mark(
        `오전 열 시는 ${n(`${Math.max(a[0], b[0])}-${Math.min(a[0], b[0])}=${gap(0)}`)} mL, 낮 열두 시는 ${n(`${Math.max(a[1], b[1])}-${Math.min(a[1], b[1])}=${gap(1)}`)} mL 차이이며, 두 때에 모두 ${winner(0)} 모둠의 예상이 더 높다.`,
        "한 시각에서 예상의 높고 낮음과 차를 바르게 구했다.",
        "같은 시각의 두 점 높이 차를 눈금으로 읽어도 된다.",
        "다른 시각의 두 예상값을 빼서 비교했다.",
      ),
      "가운데에서 실제로 잰 값을 쓰는지에 따라 같은 시각의 예상이 달라진다.",
    );
  },
  check([first, mid, last]) {
    const a = [(3 * first + last) / 4, (first + 3 * last) / 4];
    const b = [(first + mid) / 2, (mid + last) / 2];
    requireCondition(
      [...a, ...b].every(Number.isInteger) && a.every((v, i) => v !== b[i]),
    );
    const differences = a.map((v, i) => v - b[i]);
    const times = ["오전 열 시", "낮 열두 시"];
    return proof(
      times
        .map(
          (time, i) =>
            `${time} 가 모둠 ${n(a[i])} mL·나 모둠 ${n(b[i])} mL·${differences[i] > 0 ? "가" : "나"} 모둠이 ${n(Math.abs(differences[i]))} mL 높음`,
        )
        .join(", "),
      a.map((v) => `=${v}$`),
      b.map((v) => `=${v}$`),
      differences.map((d) => `=${Math.abs(d)}$`),
    );
  },
});

const oneRefill = graphFamily({
  key: "one-refill",
  title: "한 번만 채워 두 기준을 모두 지키기",
  lesson: 3,
  difficulty: "심화상",
  insight:
    "그래프의 최저점으로 꼭 보탤 양을 구하고, 보태기 전의 하한과 보탠 뒤의 상한을 날짜별로 적용한다.",
  prerequisites: [p.change, p.direction, p.difference, p.pattern],
  chart: weekly(6, "L", 4, 40),
  prompt:
    "그림은 보충하지 않을 때 월요일부터 토요일까지 매일 저녁 물통에 남을 것으로 예상한 물의 양이다. 계획에 따라 화요일부터 금요일 중 한 날 저녁의 양을 잰 직후에만 한 번 보충할 수 있다. 보충하면 그 양만큼 그날 보충 직후와 이후 매일 저녁의 예상값이 높아진다. 저녁에 잴 때마다 $@$ L 이상이어야 하고 보충 직후와 이후 각 날의 저녁에는 $@$ L를 넘을 수 없다. 계획대로라면 물을 최소 몇 L 보충해야 하는지, 그 양으로 가능한 요일을 모두 구하고 까닭을 쓰시오.",
  editions: [
    [
      [16, 32],
      [24, 32, 20, 12, 8, 16],
    ],
    [
      [16, 28],
      [28, 16, 12, 20, 8, 16],
    ],
    [
      [20, 32],
      [24, 32, 28, 20, 12, 16],
    ],
    [
      [20, 32],
      [20, 28, 20, 8, 12, 20],
    ],
  ],
  explain([floor, cap], heights) {
    const firstLow = heights.findIndex((h) => h < floor);
    const lowest = Math.min(...heights),
      amount = floor - lowest;
    const early = heights.slice(1, firstLow).map((_, i) => {
      const start = i + 1;
      const peak = Math.max(...heights.slice(start));
      return { start, peak, after: peak + amount };
    });
    const valid = early.filter((r) => r.after <= cap);
    return solution(
      `${n(amount)} L, ${valid.map((r) => day(r.start)).join(", ")}에 보충`,
      `저녁 물의 양은 차례로 ${nums(heights)} L로 예상된다. 그날의 측정 뒤에 보충하므로 이미 기준 아래로 잰 날의 기록을 바꿀 수는 없다.`,
      mark(
        `처음 ${n(floor)} L보다 낮은 날은 ${day(firstLow)}이다. 보충은 그날 전이어야 하므로 ${early.map((r) => day(r.start)).join(", ")}만 살피면 된다.`,
        "처음으로 하한을 어기는 요일을 찾았다.",
        "보충 전 날짜를 왼쪽부터 표시하여 기록할 때의 하한을 검사해도 된다.",
        "처음 낮아진 날 저녁 측정이 끝난 뒤 보충해도 된다고 했다.",
      ),
      mark(
        `예상 최저값은 ${n(lowest)} L이다. 그날도 ${n(floor)} L 이상이 되려면 ${n(`${floor}-${lowest}=${amount}`)} L 이상 보태야 한다. 이만큼 앞서 보태면 최저값이 하한에 닿으므로 그 뒤 다른 저녁도 하한 이상이다.`,
        "그래프의 최저점과 하한을 찾아 비교했다.",
        "모든 날의 부족한 양을 비교해 가장 큰 부족량을 골라도 된다.",
        "처음 기준보다 부족해진 날의 부족량만 사용했다.",
      ),
      mark(
        `보충 직후부터의 가장 높은 값만 상한과 비교하면 된다. ${early.map(({ start, peak, after }) => `${day(start)}에 보충하면 가장 높은 값은 ${n(`${peak}+${amount}=${after}`)} L로 ${n(cap)} L를 ${after > cap ? "넘는다" : "넘지 않는다"}`).join(". ")}.`,
        "하나의 보충 후보에서 보충 이후 가장 큰 값을 검사했다.",
        "후보마다 보충 직후 점과 그 뒤 모든 점을 옮겨 상한을 확인해도 된다.",
        "보충하는 날만 상한과 비교했다.",
      ),
      `따라서 ${valid.map((r) => day(r.start)).join(", ")}에 ${n(amount)} L를 보충하면 두 기준을 모두 지키며, 그보다 적으면 최저점의 하한을 지킬 수 없다.`,
    );
  },
  check([floor, cap], heights) {
    const options: { offset: number; i: number }[] = [];
    for (let offset = 1; offset <= cap; offset++) {
      for (let i = 1; i <= 4; i++) {
        const closes = heights.map((h, j) => (j > i ? h + offset : h));
        if (
          closes.every((h) => h >= floor) &&
          closes.slice(i + 1).every((h) => h <= cap) &&
          heights[i] + offset <= cap
        ) {
          options.push({ offset, i });
        }
      }
    }
    const amount = options[0]?.offset;
    const earliestLow = heights.findIndex((h) => h < floor);
    const valid = options.filter((r) => r.offset === amount);
    requireCondition(
      valid.length === 1 && earliestLow > 1 && heights.every((h) => h <= cap),
    );
    return proof(
      `${n(amount)} L, ${valid.map(({ i }) => day(i)).join(", ")}에 보충`,
      day(earliestLow),
      [Math.min(...heights), `=${amount}$`],
      valid.flatMap(({ i }) => [
        day(i),
        `=${Math.max(...heights.slice(i)) + amount}$`,
      ]),
    );
  },
});

function crossingAnswer(first: number, last: number) {
  return `가장 빠르면 ${n(first)}일째, 가장 늦으면 ${n(last)}일째`;
}

const thresholdWindow = textFamily({
  key: "threshold-window",
  title: "같은 마지막 점에서 달라지는 첫 기준 도달일",
  lesson: 3,
  difficulty: "심화상",
  insight:
    "마지막 높이를 지키면서 증가량을 앞날 또는 뒷날에 몰아 두 경계 그래프를 만들고 그 밖의 도달일을 배제한다.",
  prerequisites: [p.change, p.total, p.pattern],
  prompt:
    "관찰을 시작한 날 벽돌 모형은 $@$개였다. 다음 날을 첫째 날로 하여 나흘 동안 매일 $@$개 이상 $@$개 이하의 벽돌 모형을 보탠다. 매일 보탠 수는 자연수이고 넷째 날 저녁에 벽돌 모형이 모두 $@$개가 된다. 시작한 날과 각 날 저녁 수를 점으로 찍어 잇는다. 벽돌 모형이 처음 $@$개 이상이 되는 저녁은 가장 빠르면 며칠째, 가장 늦으면 며칠째인지 각각 가능한 점의 높이를 예로 들어 설명하시오.",
  editions: [
    [8, 1, 3, 16, 13],
    [10, 1, 4, 20, 14],
    [6, 1, 3, 14, 12],
    [10, 1, 4, 22, 21],
  ],
  explain([first, low, high, finish, goal]) {
    const surplus = finish - first - 4 * low;
    let left = surplus;
    const early = Array.from({ length: 4 }, () => {
      const extra = Math.min(high - low, left);
      left -= extra;
      return low + extra;
    });
    const late = [...early].reverse();
    const levels = (adds: number[]) =>
      adds.map((_, i) => first + sum(adds.slice(0, i + 1)));
    const top = levels(early),
      bottom = levels(late);
    const soon = top.findIndex((h) => h >= goal) + 1,
      end = bottom.findIndex((h) => h >= goal) + 1;
    return solution(
      crossingAnswer(soon, end),
      `먼저 날마다 최소 ${n(low)}개씩 더하기로 하면 나흘에 ${n(4 * low)}개가 늘어난다. 최종 증가량은 ${n(`${finish}-${first}=${finish - first}`)}개이므로 여기에 더 배치할 양은 ${n(`${finish - first}-${4 * low}=${surplus}`)}개이다.`,
      mark(
        `한 날에 최소량보다 더 둘 수 있는 양은 최대 ${n(`${high}-${low}=${high - low}`)}개이다. 남는 양을 앞날부터 가능한 만큼 두면 하루 증가량은 ${nums(early)}개, 뒷날부터 두면 ${nums(late)}개이다. 두 경우 모두 마지막 저녁에는 ${n(finish)}개가 된다.`,
        "나흘치 최소량을 먼저 정했거나 남은 양을 구했다.",
        "더하는 수의 가능한 짝을 나열해 앞쪽과 뒤쪽에 큰 수가 오는 예를 만들어도 된다.",
        "매일 가장 많이 더하여 마지막 날의 수가 달라졌다.",
      ),
      mark(
        `앞날부터 더 두는 경우 저녁의 높이는 차례로 ${nums(top)}개이다. 남는 양을 뒤에서 앞으로 옮길 수 있는 만큼 이미 앞에 놓았으므로 어느 경우도 같은 날까지의 합을 더 크게 할 수 없다. 이 그래프에서는 ${n(soon)}일째 저녁에 처음 ${n(goal)}개 이상이다.`,
        "가장 이르게 도달하는 실제 예를 하나 구했다.",
        "앞날까지 더할 수 있는 최대량과 남겨 둘 최소량을 비교해도 된다.",
        "마지막 날에 필요한 수를 남기지 않고 첫날에 몰아 넣었다.",
      ),
      mark(
        `뒷날부터 더 두는 경우의 높이는 ${nums(bottom)}개이다. 남는 양을 먼저 뒤에 모두 놓았으므로 어느 경우도 같은 날까지의 합을 더 작게 할 수 없다. 이 그래프에서도 ${n(end)}일째 저녁에는 ${n(goal)}개 이상이 된다.`,
        "가장 늦게 도달하는 실제 예를 하나 구했다.",
        "뒤의 날들에 더할 수 있는 최대량을 마지막 값에서 빼 하한을 구해도 된다.",
        "마지막 기록을 맞출 수 없는 낮은 점을 예로 들었다.",
      ),
      `따라서 처음 기준 이상이 되는 저녁은 가장 빠르면 ${n(soon)}일째이고 가장 늦으면 ${n(end)}일째이다.`,
    );
  },
  check([first, low, high, finish, goal]) {
    const totals: number[][] = [];
    for (let a = low; a <= high; a++) {
      for (let b = low; b <= high; b++) {
        for (let c = low; c <= high; c++) {
          const d = finish - first - a - b - c;
          if (low <= d && d <= high)
            totals.push([first + a, first + a + b, finish - d, finish]);
        }
      }
    }
    requireCondition(totals.length > 1 && first < goal && goal <= finish);
    const all = totals.map((series) => series.findIndex((h) => h >= goal) + 1);
    const soon = Math.min(...all),
      end = Math.max(...all);
    const top = Array.from({ length: 4 }, (_, i) =>
      Math.max(...totals.map((v) => v[i])),
    );
    const bottom = Array.from({ length: 4 }, (_, i) =>
      Math.min(...totals.map((v) => v[i])),
    );
    requireCondition(
      soon < end &&
        totals.some((v) => v.every((h, i) => h === top[i])) &&
        totals.some((v) => v.every((h, i) => h === bottom[i])),
    );
    return proof(
      crossingAnswer(soon, end),
      [`=${high - low}$`, finish],
      [nums(top), `${n(soon)}일째`],
      [nums(bottom), `${n(end)}일째`],
    );
  },
});

export const constructFamilies = [
  usableScale,
  elapsedAlignment,
  repeatMeeting,
  estimatesBetweenPoints,
  oneRefill,
  thresholdWindow,
];
