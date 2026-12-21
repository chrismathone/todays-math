import {
  add,
  div,
  family,
  l,
  list,
  mark,
  ml,
  mul,
  n,
  only,
  p,
  range,
  sub,
  volume,
} from "./shared";

const paired = (whole: number, small: number) => whole * 1000 + small;

export const capacityUnitFamilies = [
  family({
    key: "smallest-bottle-with-room",
    lesson: 2,
    difficulty: "심화하",
    title: "남는 자리를 가장 작게 하는 병",
    insight:
      "꼭 맞는 들이도 허용된다는 점을 적용하여 넘치는 후보를 빼고, 나머지 중 들이가 가장 작은 병을 결정한다.",
    prerequisites: [p.full, p.sameCup],
    prompt: String.raw`시럽 $\mathrm{mL}$ 표시가 붙은 계량컵에 $@\,\mathrm{mL}$가 있습니다. 가 병은 $@\,\mathrm{L}$, 나 병은 $@\,\mathrm{L}\ @\,\mathrm{mL}$, 다 병은 $@\,\mathrm{mL}$를 담을 수 있습니다. 시럽을 한 병에 전부 옮기려고 합니다. 넘치지 않는 병 중 들이가 가장 작은 병과 옮긴 뒤 비어 있는 양을 구하세요.`,
    editions: [
      [1200, 1, 1, 200, 1250],
      [1360, 1, 1, 480, 1390],
      [1980, 2, 1, 950, 2050],
      [2240, 2, 2, 300, 2180],
    ] as const,
    answer: ([name, room]: [string, number]) => `${name} 병, 빈 곳 ${ml(room)}`,
    explain([amount, a, b, c, d]) {
      const capacities = [a * 1000, paired(b, c), d];
      const best = Math.min(...capacities.filter((x) => x >= amount));
      const name = ["가", "나", "다"][capacities.indexOf(best)];
      return [
        [name, best - amount],
        mark(
          `${l(1)}가 ${ml(1000)}이므로 가는 ${mul(a, 1000)}밀리리터이고, 나는 ${n(`${b * 1000}+${c}=${capacities[1]}`)}밀리리터이다. 다는 ${ml(d)}로 이미 같은 단위에 있다.`,
          "리터가 붙은 두 후보 중 하나를 밀리리터로 바꾼다.",
          "시럽과 다의 표시를 리터와 밀리리터로 고쳐 세 후보를 맞춘다.",
          "나의 리터 부분을 밀리리터로 바꾸지 않고 나머지와 더한다.",
        ),
        mark(
          `시럽은 ${ml(amount)}이다. 이것보다 작은 병에는 담을 수 없고 꼭 같은 병은 사용할 수 있다. 사용할 수 있는 병의 들이는 ${capacities
            .filter((x) => x >= amount)
            .map(ml)
            .join(", ")}이다.`,
          "시럽보다 작은 병 한 개를 제외한다.",
          "각 병과 시럽을 비교해 모자라는 병에 표시한다.",
          "시럽과 들이가 같은 병을 제외한다.",
        ),
        mark(
          `쓸 수 있는 병 중 가장 작은 것은 ${ml(best)}인 ${name} 병이다. 들이에서 시럽 양을 빼면 빈 곳은 ${sub(best, amount)}밀리리터이다.`,
          "가장 작은 적합한 병만 고른다.",
          "쓸 수 있는 병마다 빈 곳을 계산하고 가장 작은 값을 고른다.",
          "쓸 수 없는 작은 병의 들이에서 차를 구한다.",
        ),
      ];
    },
    solve([amount, a, b, c, d]) {
      const choices = [a * 1000, b * 1000 + c, d];
      const room = only(
        range(0, Math.max(...choices) - amount)
          .filter((r) => choices.includes(amount + r))
          .slice(0, 1),
      );
      return [
        [["가", "나", "다"][choices.indexOf(amount + room)], room],
        [
          [mul(a, 1000), add(b * 1000, c)],
          [ml(amount)],
          [sub(amount + room, amount)],
        ],
      ];
    },
  }),
  family({
    key: "nearer-to-recipe-mark",
    lesson: 2,
    difficulty: "심화하",
    title: "조리표의 양에 더 가까운 두 눈금",
    insight:
      "한 눈금은 기준보다 작고 다른 눈금은 기준보다 크므로 각각의 차이를 구해 덜 보정해야 하는 눈금을 고른다.",
    prerequisites: [p.subtract],
    prompt: String.raw`조리표에는 물을 $@\,\mathrm{L}\ @\,\mathrm{mL}$ 준비하라고 적혀 있습니다. 가 계량통의 표시선은 $@\,\mathrm{mL}$, 나 계량통의 표시선은 $@\,\mathrm{mL}$입니다. 두 표시선 중 조리표의 양에 더 가까운 것은 어느 쪽인지, 그 표시선까지 물을 받으면 몇 밀리리터를 더 붓거나 덜어야 하는지 구하세요.`,
    editions: [
      [1, 180, 1100, 1300],
      [1, 380, 1200, 1440],
      [2, 120, 2025, 2220],
      [2, 260, 2090, 2350],
    ] as const,
    answer: ([name, gap]: [string, number]) =>
      `${name} 계량통에서 ${ml(gap)}를 ${name === "가" ? "더 붓기" : "덜기"}`,
    explain([whole, small, a, b]) {
      const target = paired(whole, small),
        low = target - a,
        high = b - target;
      return [
        [low < high ? "가" : "나", Math.min(low, high)],
        mark(
          `${l(1)}는 ${ml(1000)}이다. 조리표의 리터 부분을 밀리리터로 바꾼 뒤 ${ml(small)}를 더하면 ${n(`${whole * 1000}+${small}=${target}`)}밀리리터이다.`,
          "리터 부분을 밀리리터로 바꾼다.",
          "두 표시선을 리터와 밀리리터로 각각 바꾸어 조리표와 맞춘다.",
          "리터와 밀리리터 뒤에 적힌 수를 바로 더한다.",
        ),
        mark(
          `가의 표시선에는 ${sub(target, a)}밀리리터가 모자라고, 나의 표시선에는 ${sub(b, target)}밀리리터가 더 들어 있다.`,
          "모자라는 양과 넘는 양 중 하나를 바르게 구한다.",
          "수직으로 눈금을 표시하고 기준선과 두 표시선의 간격을 센다.",
          "두 표시선끼리의 차만 구한다.",
        ),
        mark(
          `${ml(Math.min(low, high))}가 ${ml(Math.max(low, high))}보다 작으므로 ${low < high ? "가가 더 가깝다. 가에서 모자란 물을 더 붓는다" : "나가 더 가깝다. 나에서 더 들어 있는 물을 덜어 낸다"}.`,
          "가까운 계량통을 고른다.",
          "한 쪽에서 필요한 보정량만큼 다른 쪽을 움직여 여전히 차이가 남는지 살핀다.",
          "더 가까운 곳을 찾은 뒤 물을 더하거나 덜어야 하는 방향을 바꾼다.",
        ),
      ];
    },
    solve([whole, small, a, b]) {
      const target = Number(`${whole}${String(small).padStart(3, "0")}`);
      const moves = range(1, b - a).flatMap((d) => [
        ...(a + d === target ? [["가", d] as const] : []),
        ...(b - d === target ? [["나", d] as const] : []),
      ]);
      const [name, gap] = moves[0];
      return [
        [name, gap],
        [
          [add(1000 * whole, small)],
          [sub(target, a), sub(b, target)],
          [ml(gap)],
        ],
      ];
    },
  }),
  family({
    key: "count-the-markings",
    lesson: 2,
    difficulty: "심화중",
    title: "리터 경계 사이에 그린 눈금 개수",
    insight:
      "눈금 사이의 간격과 눈금 자체의 개수를 구별하고, 양 끝이 들어가는 범위에서 리터로 적을 눈금과 나머지를 나눈다.",
    prerequisites: [p.inverse, p.add],
    prompt: String.raw`빈 통에 물을 $@\,\mathrm{mL}$ 넣은 높이에 첫 눈금을 긋습니다. 이후 물을 $@\,\mathrm{mL}$ 더 넣을 때마다 눈금 하나를 긋고, 마지막 눈금의 물은 $@\,\mathrm{L}\ @\,\mathrm{mL}$입니다. 첫 눈금과 마지막 눈금도 셉니다. 전체 눈금 수와 그중 밀리리터가 남지 않아 온전히 리터로만 적을 수 있는 눈금의 수를 구하세요.`,
    editions: [
      [800, 200, 2, 400],
      [750, 250, 2, 250],
      [900, 300, 3, 0],
      [500, 500, 4, 0],
    ] as const,
    answer: ([total, litres]: [number, number]) =>
      `전체 ${n(total)}개, 리터로만 적는 눈금 ${n(litres)}개`,
    explain([start, step, w, r]) {
      const end = paired(w, r),
        intervals = (end - start) / step;
      const marks = range(0, intervals).map((i) => start + i * step);
      const large = marks.filter((x) => x % 1000 === 0);
      return [
        [marks.length, large.length],
        mark(
          `마지막 눈금은 ${l(1)}가 ${ml(1000)}이므로 ${add(w * 1000, r)}밀리리터이다. 처음과 마지막 사이의 물의 양 차는 ${sub(end, start)}밀리리터이다.`,
          "마지막 눈금을 밀리리터로 고친다.",
          "처음 눈금부터 리터 경계를 지나 마지막 눈금까지 이어서 잰다.",
          "마지막 양 전부를 눈금 사이에 더 넣은 양으로 본다.",
        ),
        mark(
          `눈금 사이는 ${ml(step)}씩이므로 ${div(end - start, step)}칸이다. 처음 눈금까지 세면 ${add(intervals, 1)}개이다.`,
          "눈금 사이의 칸 수를 구한다.",
          "처음 눈금부터 마지막까지 하나씩 짚어 개수를 센다.",
          "칸을 센 수를 그대로 눈금 수로 쓴다.",
        ),
        mark(
          `첫 눈금부터 같은 수씩 늘려 쓰면 밀리리터로 ${list(marks)}이다. 이 중 ${large.map(ml).join(", ")}만 천 밀리리터씩 딱 묶을 수 있어 온전히 리터로 적는 눈금이 ${n(large.length)}개이다.`,
          "리터로만 적을 수 있는 눈금을 하나 이상 찾는다.",
          "범위 안의 천 밀리리터 단위 경계에 실제 눈금이 있는지 하나씩 확인한다.",
          "리터 숫자가 바뀔 때마다 정확히 리터를 채운 눈금으로 센다.",
        ),
      ];
    },
    solve([start, step, w, r]) {
      const end = w * 1000 + r;
      const marks = range(start, end).filter((x) => (x - start) % step === 0);
      const large = marks.filter((x) => Math.floor(x / 1000) * 1000 === x);
      return [
        [marks.length, large.length],
        [
          [sub(end, start)],
          [add(marks.length - 1, 1)],
          [n(large.length), list(marks)],
        ],
      ];
    },
  }),
  family({
    key: "one-misprinted-graduation",
    lesson: 2,
    difficulty: "심화중",
    title: "일정한 눈금에서 잘못 인쇄된 양",
    insight:
      "단위를 먼저 맞추고 세 칸의 간격을 보고 하나만 바꾸면 모든 간격이 같아지는 기록을 찾는다.",
    prerequisites: [p.subtract, p.add],
    prompt: String.raw`계량통의 이어진 네 눈금은 아래에서 위로 실제 물의 양이 같은 간격으로 늘어납니다. 적힌 값은 차례로 $@\,\mathrm{mL}$, $@\,\mathrm{L}\ @\,\mathrm{mL}$, $@\,\mathrm{mL}$, $@\,\mathrm{L}\ @\,\mathrm{mL}$입니다. 양 끝의 값은 맞고 가운데 두 값 중 딱 하나만 잘못 인쇄되었습니다. 잘못된 눈금이 아래에서 몇 번째인지, 그 눈금에 적어야 할 양을 리터와 밀리리터로 구하세요.`,
    editions: [
      [850, 1, 50, 1300, 1, 450],
      [950, 1, 200, 1390, 1, 700],
      [1100, 1, 510, 1900, 2, 300],
      [1200, 1, 700, 2210, 2, 700],
    ] as const,
    answer: ([position, value]: [number, number]) =>
      `아래에서 ${n(position)}번째, ${volume(value)}`,
    explain([start, wb, rb, c, wd, rd]) {
      const b = paired(wb, rb),
        end = paired(wd, rd),
        step = (end - start) / 3;
      const second = start + step,
        third = second + step;
      const position = b !== second ? 2 : 3;
      return [
        [position, position === 2 ? second : third],
        mark(
          `${l(1)}는 ${ml(1000)}이다. 리터 부분을 각각 밀리리터로 고쳐 합하면 적힌 네 값은 ${list([start, b, c, end])}밀리리터이다.`,
          "둘째나 넷째의 값 하나를 밀리리터로 정확히 바꾼다.",
          "네 값을 모두 리터와 밀리리터로 써서 같은 방식으로 읽는다.",
          "리터를 밀리리터와 같은 크기의 단위로 본다.",
        ),
        mark(
          `맞는 양 끝의 차는 ${sub(end, start)}밀리리터이다. 그 사이에 같은 크기의 칸이 세 개 있으므로 한 칸은 ${div(end - start, 3)}밀리리터이다.`,
          "양 끝의 차와 그 사이의 칸 수 중 하나를 구한다.",
          "양 끝 사이를 길이가 같은 세 부분으로 나눈다.",
          "눈금이 네 개라서 차를 넷으로 나눈다.",
        ),
        mark(
          `둘째에는 ${add(start, step)}, 셋째에는 ${add(second, step)}밀리리터가 적혀야 한다. 인쇄값과 비교하면 ${n(position)}번째만 다르다. 그 값은 ${volume(position === 2 ? second : third)}이다.`,
          "가운데 두 눈금의 올바른 값 중 하나를 구한다.",
          "위에서 아래로 간격만큼 빼며 인쇄값과 비교한다.",
          "잘못된 인쇄값을 출발점 삼아 그다음 값을 구한다.",
        ),
      ];
    },
    solve([a, wb, rb, c, wd, rd]) {
      const b = wb * 1000 + rb,
        d = wd * 1000 + rd;
      const [, pos, value] = only(
        range(1, d - a).flatMap((step) => {
          if (a + step * 3 !== d) return [];
          const expected = [a + step, a + 2 * step];
          const errors = [b, c].flatMap((printed, i) =>
            printed !== expected[i] ? [[step, i + 2, expected[i]]] : [],
          );
          return errors.length === 1 ? errors : [];
        }),
      );
      return [
        [pos, value],
        [[list([a, b, c, d])], [div(d - a, 3)], [n(pos), volume(value)]],
      ];
    },
  }),
  family({
    key: "two-exact-refilling-lines",
    lesson: 2,
    difficulty: "심화상",
    title: "두 계량컵으로 각각 꼭 채울 수 있는 눈금",
    insight:
      "두 컵의 온전한 횟수에서 나온 양을 한 단위로 나열하고, 열린 아래 경계와 닫힌 위 경계에 맞는 공통 눈금만 남긴다.",
    prerequisites: [p.sameCup, p.inverse, p.remainder],
    prompt: String.raw`가 계량컵의 들이는 $@\,\mathrm{mL}$, 나 계량컵의 들이는 $@\,\mathrm{mL}$입니다. 빈 통의 어느 눈금까지 가 컵만으로 물을 부어 꼭 채울 수 있고, 통을 비운 뒤 나 컵만으로도 그 눈금까지 꼭 채울 수 있어야 합니다. 컵은 매번 가득 채웁니다. 물의 양이 $@\,\mathrm{L}$보다 많고 $@\,\mathrm{L}$ 이하여야 할 때 가능한 눈금의 양을 밀리리터로 모두 구하세요.`,
    editions: [
      [300, 450, 1, 3],
      [400, 600, 1, 3],
      [250, 375, 2, 4],
      [350, 525, 2, 4],
    ] as const,
    answer: (values: number[]) => values.map(ml).join(", "),
    explain([a, b, low, high]) {
      const from = low * 1000,
        to = high * 1000;
      const candidates = range(
        Math.floor(from / b) + 1,
        Math.floor(to / b),
      ).map((k) => b * k);
      const good = candidates.filter((x) => x % a === 0);
      const smaller = range(Math.floor(from / a) + 1, Math.floor(to / a)).map(
        (k) => a * k,
      );
      return [
        good,
        mark(
          `${l(1)}가 ${ml(1000)}이므로 두 경계는 각각 ${mul(low, 1000)}, ${mul(high, 1000)}밀리리터이다. 물은 ${ml(from)}보다 많고 ${ml(to)}까지 가능하다. 아래 끝을 제외하고 위 끝은 포함한다.`,
          "리터로 주어진 경계 중 하나를 밀리리터로 바꾼다.",
          "온전한 횟수로 부은 양을 리터와 밀리리터로 고쳐 두 경계를 비교한다.",
          "양쪽 경계를 모두 포함하거나 모두 제외한다.",
        ),
        mark(
          `나 컵으로 ${ml(b)}씩 부어 처음 범위에 들어가는 양은 ${mul(b, Math.floor(from / b) + 1)}밀리리터이다. 계속 한 컵씩 더 부으며 위 경계를 넘기기 전까지 적으면 ${list(candidates)}밀리리터이다. 가 컵으로 ${ml(a)}씩 같은 방법으로 부으면 ${list(smaller)}밀리리터가 범위에 들어간다.`,
          "한 컵으로 만들 수 있는 범위 안의 양을 빠짐없이 찾는다.",
          "한 종류의 컵으로 부은 양만 늘려 가며 다른 컵으로 남김없이 나누어지는지 확인한다.",
          "한 컵을 절반만 쓰거나 두 종류를 섞어 붓는다.",
        ),
        mark(
          `같은 눈금에 각각 도달해야 하므로 두 목록에 함께 있는 ${list(good)}밀리리터를 고른다. 눈금마다 두 방법에서 모두 온전한 컵을 썼으므로 이 양들은 모두 가능하다.`,
          "두 목록에서 공통인 양을 하나 이상 찾는다.",
          "작은 물의 양부터 두 방법의 횟수를 한 쌍씩 찾아 모두 확인한다.",
          "두 목록 중 한쪽에만 있는 양도 가능하다고 한다.",
        ),
      ];
    },
    solve([a, b, low, high]) {
      const good = range(low * 1000 + 1, high * 1000).filter(
        (x) => x % a === 0 && x % b === 0,
      );
      const bTotals = range(low * 1000 + 1, high * 1000).filter(
        (x) => x % b === 0,
      );
      return [
        good,
        [[ml(low * 1000), ml(high * 1000)], [list(bTotals)], [list(good)]],
      ];
    },
  }),
  family({
    key: "three-scoop-recipe",
    lesson: 2,
    difficulty: "심화상",
    title: "세 번 부어 맞추는 목표 눈금",
    insight:
      "가장 큰 컵의 횟수로 나누어 후보를 좁힌 뒤 남은 두 컵으로 정확히 같은 양이 되는지를 따진다.",
    prerequisites: [p.sameCup, p.inverse, p.multiply],
    prompt: String.raw`가, 나, 다 계량컵의 들이는 차례로 $@\,\mathrm{mL}$, $@\,\mathrm{mL}$, $@\,\mathrm{L}$입니다. 빈 통에 물을 모두 세 번 부어 $@\,\mathrm{L}\ @\,\mathrm{mL}$를 만들려고 합니다. 매번 컵 한 개를 골라 가득 채우고, 같은 컵을 여러 번 써도 됩니다. 컵을 쓴 순서는 세지 않습니다. 가, 나, 다 컵을 쓴 횟수를 차례로 구하세요.`,
    editions: [
      [210, 410, 1, 1, 620],
      [240, 450, 1, 1, 900],
      [300, 520, 1, 1, 600],
      [270, 500, 1, 2, 270],
    ] as const,
    answer: (counts: number[]) => `가, 나, 다 차례로 ${list(counts)}번`,
    explain([a, b, c, w, r]) {
      const large = c * 1000,
        goal = paired(w, r);
      const largeCount = goal > large + 2 * b ? 2 : 1;
      const largeTotal = large * largeCount;
      const remain = goal - largeTotal;
      const smallCount = 3 - largeCount;
      const bCount = (remain - smallCount * a) / (b - a);
      const result = [smallCount - bCount, bCount, largeCount];
      const candidates = largeCount === 1 ? [a + a, a + b, b + b] : [a, b];
      const boundary =
        largeCount === 1
          ? `다 컵을 두 번 쓰고 나머지 한 번을 가장 작은 가 컵으로 부어도 ${add(large, large, a)}밀리리터라 목표를 넘는다. 세 번 쓰면 더 많다.`
          : `다 컵을 한 번만 쓰고 나머지를 모두 나 컵으로 부어도 ${add(large, b, b)}밀리리터라 모자란다. 다 컵을 세 번 쓰면 ${mul(large, 3)}밀리리터로 목표를 넘는다.`;
      const ways =
        largeCount === 1
          ? "두 번을 가와 가, 가와 나, 나와 나로"
          : "한 번을 가 또는 나로";
      return [
        result,
        mark(
          `다 컵은 ${ml(large)}, 목표는 ${add(w * 1000, r)}밀리리터이다. 다 컵을 안 쓰면 세 번 다 나 컵을 써도 ${mul(b, 3)}밀리리터뿐이라 부족하다.`,
          "다 컵과 목표량을 밀리리터로 바꾼다.",
          "작은 두 컵만으로 세 번 부어 만들 수 있는 최대값을 비교한다.",
          "가와 나 컵만 쓸 때 가 컵이 가장 많이 담긴다고 본다.",
        ),
        mark(
          `${boundary} 따라서 다 컵을 ${n(largeCount)}번 쓰고 나서 ${sub(goal, largeTotal)}밀리리터를 채워야 한다.`,
          "다 컵을 쓰는 횟수에서 불가능한 경우 하나를 제외한다.",
          "다 컵을 쓴 횟수를 영 번부터 세 번까지 나누고 가능한 쪽만 남긴다.",
          "다 컵만 부었을 때의 값을 보고 나머지에 부을 양을 빼먹는다.",
        ),
        mark(
          `남은 ${ways} 부으면 차례로 ${list(candidates)}밀리리터이다. 그중 ${ml(remain)}와 같은 것만 가능하므로 가, 나, 다의 횟수는 차례로 ${list(result)}번이다.`,
          "나머지 횟수로 만들 수 있는 값 가운데 맞는 양을 찾는다.",
          "남은 횟수만큼 가 컵을 쓰는 경우부터 한 번씩 나 컵으로 바꾸며 증가량을 확인한다.",
          "남은 횟수나 같은 컵을 여러 번 쓸 수 있다는 조건을 무시한다.",
        ),
      ];
    },
    solve([a, b, c, w, r]) {
      const goal = w * 1000 + r,
        large = c * 1000;
      const counts = only(
        range(0, 3).flatMap((x) =>
          range(0, 3 - x)
            .filter((y) => x * a + y * b + (3 - x - y) * large === goal)
            .map((y) => [x, y, 3 - x - y]),
        ),
      );
      const remain = goal - large * counts[2];
      return [
        counts,
        [
          [add(w * 1000, r), mul(b, 3)],
          [sub(goal, large * counts[2])],
          [list(counts), ml(remain)],
        ],
      ];
    },
  }),
];
