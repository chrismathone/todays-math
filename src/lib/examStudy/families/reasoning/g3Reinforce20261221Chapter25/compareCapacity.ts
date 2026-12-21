import {
  add,
  div,
  family,
  list,
  mark,
  mul,
  n,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const capacityComparisonFamilies = [
  family({
    key: "two-full-jars",
    lesson: 1,
    difficulty: "심화하",
    title: "작은 통을 두 번 채울 수 있는 큰 통",
    insight:
      "한 통을 한 번 채우는 양과 두 번 채우는 양을 구별하여 같은 컵 수로 모자라는 양을 판단한다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "같은 컵으로 빈 가 통은 $@$번, 빈 나 통은 $@$번 부으면 가득 찹니다. 가득 찬 가 통의 물만으로 빈 나 통을 두 번 가득 채우려면 몇 컵 분량이 더 필요한지 구하세요. 매번 컵을 가득 채워 붓고, 나 통은 한 번 채운 뒤 비우고 다시 채웁니다.",
    editions: [
      [10, 6],
      [11, 7],
      [12, 8],
      [13, 9],
    ] as const,
    answer: (extra: number) => `${n(extra)}컵 분량`,
    explain([a, b]) {
      const needed = b * 2;
      const extra = needed - a;
      return [
        extra,
        mark(
          `나 통을 한 번 가득 채우는 데 같은 컵 ${n(b)}번 분량이 들어간다. 두 번이라면 두 몫을 모두 준비해야 한다.`,
          "나 통 한 번분을 바르게 읽는다.",
          "나 통을 비우고 다시 채우는 양을 같은 크기의 두 묶음으로 그린다.",
          "한 번과 두 번을 같은 양으로 본다.",
        ),
        mark(
          `나 통을 두 번 채우는 데 필요한 양은 ${mul(b, 2)}컵 분량이다. 가 통과 나 통을 잴 때 같은 크기의 컵을 썼으므로 이 수를 가 통 한 통분과 바로 비교할 수 있다.`,
          "두 번분을 구하는 곱셈 또는 덧셈을 세운다.",
          "나 통을 채울 때 부은 두 차례의 컵 수를 더한다.",
          "가 통의 컵 수를 두 배 한다.",
        ),
        mark(
          `가 통에는 ${n(a)}컵 분량이 있으므로 필요한 양에서 빼면 ${sub(needed, a)}컵 분량이 모자란다.`,
          "필요한 양이 가 통에 든 양보다 많다고 판단한다.",
          "한 번 채우고 가 통에 남은 양을 나중에 필요한 한 번분과 비교한다.",
          "두 통을 한 차례씩만 채울 때의 차를 답으로 쓴다.",
        ),
      ];
    },
    solve([a, b]) {
      const first = a - b;
      requireCondition(first > 0 && first < b);
      const extra = b - first;
      return [extra, [[b], [mul(b, 2)], [sub(b + b, a)]]];
    },
  }),
  family({
    key: "unfinished-test-proves-smaller",
    lesson: 1,
    difficulty: "심화하",
    title: "가득 차지 않은 기록으로 더 작은 병 찾기",
    insight:
      "채우기를 끝내지 않은 기록은 정확한 들이 대신 아래쪽 경계를 알려 준다. 그 경계를 넘는 들이표에 대해서는 같을 수 있는 반례를 든다.",
    prerequisites: [p.subtract],
    prompt:
      "크기가 같은 컵으로 빈 가 병에 물을 $@$컵 부었지만 가득 차지 않아 물이 더 필요했습니다. 빈 나, 다, 라 병은 차례로 $@$컵, $@$컵, $@$컵을 부으면 각각 꼭 찹니다. 이 기록만으로 가 병보다 들이가 작다고 확실히 알 수 있는 병을 모두 찾으세요. 나머지 병은 왜 더 작다고 확실히 말할 수 없는지도 설명하세요.",
    editions: [
      [7, 6, 9, 11],
      [8, 10, 8, 13],
      [9, 12, 13, 7],
      [10, 8, 10, 14],
    ] as const,
    answer: (bottles: string[]) =>
      bottles.map((name) => name + " 병").join(", "),
    explain([probe, b, c, d]) {
      const records = [b, c, d];
      const names = ["나", "다", "라"];
      const smaller = names.filter((_, i) => records[i] <= probe);
      const open = names.filter((_, i) => records[i] > probe);
      const examples = records.filter((x) => x > probe);
      const known = records.filter((x) => x <= probe);
      const gaps = known.map((value) => sub(probe, value));
      return [
        smaller,
        mark(
          `가 병에는 ${n(probe)}컵을 넣은 뒤에도 더 들어간다. 따라서 가의 정확한 들이는 모르지만 ${n(probe)}컵 분량보다 크다.`,
          "들이는 가득 찼을 때의 양이라고 설명한다.",
          "가 병의 기록을 같은 컵 수로 표시하고 그 뒤에 아직 채울 부분이 있음을 그린다.",
          "처음 부은 컵 수를 가의 들이와 같다고 본다.",
        ),
        mark(
          `${smaller.join(", ")} 병의 들이는 ${list(known)}컵이다. 가에 부은 ${n(probe)}컵에서 그만큼씩을 빼 보면 차례로 ${gaps.join(", ")}컵이다. 가에 이미 그 병을 채울 만큼의 물이 들어 있고 가는 아직 덜 찼으므로, 이 병들은 모두 가보다 작다.`,
          "가에 부은 양보다 작거나 같은 들이표를 찾는다.",
          "가에 들어 있는 물을 고른 병에 옮기면 가득 채울 수 있고 가는 원래 덜 차 있었음을 설명한다.",
          "정확히 같은 컵 수로 채운 병도 가와 같다고 본다.",
        ),
        mark(
          `남은 ${open.join(", ")} 병의 들이는 ${list(examples)}컵으로, 가에 부은 컵 수보다 많다. 가도 그 양을 담아 꼭 차는 병일 수 있다. 각 병이 가와 같은 들이일 가능성이 남으므로 더 작다고 단정할 수 없다.`,
          "남은 병의 들이가 가에 지금 들어 있는 물보다 많다는 점을 확인한다.",
          "각각의 남은 병과 가를 비교할 때 가에 물을 더 부어야 몇 컵에서 꼭 차는지 아직 모른다고 설명한다.",
          "남은 병이 가에 들어 있던 물보다 많이 담는다는 이유만으로 가보다 반드시 크다고 한다.",
        ),
      ];
    },
    solve([probe, b, c, d]) {
      const records = [b, c, d];
      const names = ["나", "다", "라"];
      const possible = range(probe + 1, Math.max(probe + 1, b, c, d) + 1);
      const smaller = records.filter((t) => possible.every((a) => t < a));
      const uncertain = records.filter((t) => possible.includes(t));
      return [
        names.filter((_, i) => smaller.includes(records[i])),
        [[probe], smaller.map((t) => sub(probe, t)), [list(uncertain)]],
      ];
    },
  }),
  family({
    key: "shared-jar-in-two-records",
    lesson: 1,
    difficulty: "심화중",
    title: "두 들이 기록에 함께 들어간 병",
    insight:
      "두 합계에서 이름이 같은 병의 양을 지우되, 공통 병의 들이를 몰라도 차이가 정해지는 까닭을 설명한다.",
    prerequisites: [p.subtract],
    prompt:
      "같은 컵으로 가 병과 나 병을 각각 가득 채우는 데 모두 $@$컵이 들었습니다. 나 병과 다 병을 각각 가득 채울 때에는 모두 $@$컵이 들었습니다. 각 기록에서 병은 처음에 비어 있었습니다. 가와 다 중 들이가 더 큰 병과 들이의 차를 구하고, 나 병의 들이를 몰라도 답을 정할 수 있는 까닭을 쓰세요.",
    editions: [
      [17, 13],
      [14, 19],
      [16, 22],
      [24, 17],
    ] as const,
    answer: ([larger, gap]: [string, number]) =>
      `${larger} 병, ${n(gap)}컵 분량`,
    explain([first, second]) {
      const larger = first > second ? "가" : "다";
      const gap = Math.abs(first - second);
      return [
        [larger, gap],
        mark(
          `${n(first)}컵에는 가와 나, ${n(second)}컵에는 나와 다를 가득 채운 양이 들어 있다. 두 기록 모두에 나 병 한 병분이 있다.`,
          "두 기록에 공통으로 있는 병을 찾는다.",
          "병 이름을 합계 밑에 적고 겹치는 나에 표시한다.",
          "두 기록의 나를 서로 다른 양으로 처리한다.",
        ),
        mark(
          `두 기록에서 나 병 한 병분을 똑같이 빼면 가와 다만 남는다. 똑같은 양을 빼도 두 양의 차는 ${sub(Math.max(first, second), Math.min(first, second))}컵으로 그대로이다.`,
          "두 기록에서 공통분을 각각 빼야 한다고 쓴다.",
          "두 막대에 길이가 같은 나 부분을 맞추어 놓고 남은 부분의 차를 비교한다.",
          "두 합계를 더해 두 병의 차라고 한다.",
        ),
        mark(
          `나를 제외해도 더 큰 합계에 들어 있던 ${larger} 병의 들이가 더 크다. 나 병의 들이가 얼마였든 같은 컵 ${n(gap)}번 분량만큼 차이 난다.`,
          "들이가 큰 병의 이름만 찾는다.",
          "나 병을 여러 컵 수로 가정해도 차이가 일정함을 공통 부분으로 정당화한다.",
          "가와 다의 들이가 각각 합계와 같다고 한다.",
        ),
      ];
    },
    solve([first, second]) {
      requireCondition(first !== second);
      const comparisons = range(1, Math.min(first, second) - 1).map((b) => {
        const a = first - b,
          c = second - b;
        return `${a > c ? "가" : "다"}:${Math.abs(a - c)}`;
      });
      const [name, gap] = only([...new Set(comparisons)]).split(":");
      return [
        [name, Number(gap)],
        [
          [first, second],
          [sub(Math.max(first, second), Math.min(first, second))],
          [Number(gap)],
        ],
      ];
    },
  }),
  family({
    key: "spill-and-shortfall",
    lesson: 1,
    difficulty: "심화중",
    title: "같은 물을 붓고 남은 양과 모자란 양",
    insight:
      "같은 물의 양이 두 통 사이의 기준에 놓인다. 기준 양에서 빼거나 더하는 방향을 먼저 정한 뒤 차이를 양쪽에서 모은다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "같은 컵으로 $@$컵씩 담아 둔 물 두 몫이 있습니다. 첫 몫은 빈 가 통을 가득 채우고 $@$컵 분량이 남았습니다. 둘째 몫은 빈 나 통에 다 부었지만 가득 채우려면 $@$컵 분량이 더 필요했습니다. 두 통의 들이를 가, 나 순서로 쓰고, 어느 통이 몇 컵 분량 더 큰지 구하세요.",
    editions: [
      [12, 3, 2],
      [13, 4, 3],
      [15, 2, 4],
      [17, 5, 3],
    ] as const,
    answer: ([a, b, gap]: [number, number, number]) =>
      `가 ${n(a)}컵, 나 ${n(b)}컵, 나가 ${n(gap)}컵 분량 더 큼`,
    explain([common, left, short]) {
      const a = common - left,
        b = common + short,
        gap = b - a;
      return [
        [a, b, gap],
        mark(
          `가 통은 가득 찼지만 남은 물이 있으므로 기준 양보다 작다. 실제로 가에 들어간 양은 ${sub(common, left)}컵이다.`,
          "남은 물은 가 통에 들어가지 않았다고 판단한다.",
          "기준 컵 수에서 남은 컵 수만큼 표시를 지운다.",
          "가에 들어가지 않고 남은 물을 더한다.",
        ),
        mark(
          `나 통에는 기준 양을 다 붓고도 빈 곳이 남았으므로 들이는 ${add(common, short)}컵이다.`,
          "나 통은 기준 양보다 크다고 판단한다.",
          "기준 양에 더 채울 몫을 이어 붙인다.",
          "나 통에서 아직 채우지 못한 양을 뺀다.",
        ),
        mark(
          `나의 들이에서 가의 들이를 빼면 ${sub(b, a)}컵이다. 가에서 기준까지의 ${n(left)}컵과 기준에서 나까지의 ${n(short)}컵을 더해도 같은 차가 나온다.`,
          "나 통의 들이가 더 크다고 쓴다.",
          "기준 양을 사이에 놓아 두 쪽의 차를 더한다.",
          "남은 컵 수와 모자란 컵 수를 서로 뺀다.",
        ),
      ];
    },
    solve([common, left, short]) {
      requireCondition(common > left && left > 0 && short > 0);
      const a = only(range(1, common).filter((x) => x + left === common));
      const b = only(
        range(common + 1, common + short).filter((x) => x - short === common),
      );
      return [
        [a, b, left + short],
        [[sub(common, left)], [add(common, short)], [left, short]],
      ];
    },
  }),
  family({
    key: "three-growing-capacities",
    lesson: 1,
    difficulty: "심화상",
    title: "한 줄씩 늘어나는 세 그릇의 들이",
    insight:
      "기준 그릇보다 더 큰 두 몫을 분리하여 세 그릇의 같은 부분을 찾은 뒤 차례로 돌려 놓는다.",
    prerequisites: [p.share, p.add, p.subtract],
    prompt:
      "세 빈 그릇 가, 나, 다를 같은 컵으로 채웁니다. 각각 가득 채우는 데 모두 $@$컵이 들었습니다. 나는 가보다 $@$컵 분량, 다는 나보다 $@$컵 분량 더 큽니다. 가, 나, 다의 들이를 차례로 구하고, 이 세 들이가 한 가지로 정해지는 까닭을 쓰세요.",
    editions: [
      [29, 2, 4],
      [34, 3, 4],
      [38, 3, 5],
      [46, 5, 3],
    ] as const,
    answer: (cups: number[]) => `가, 나, 다 차례로 ${list(cups)}컵`,
    explain([total, ab, bc]) {
      const ac = ab + bc,
        common = total - ab - ac,
        a = common / 3,
        b = a + ab,
        c = b + bc;
      return [
        [a, b, c],
        mark(
          `가의 들이를 기준으로 하면 나는 ${n(ab)}컵, 다는 ${add(ab, bc)}컵 더 크다. 다에는 나가 가보다 큰 부분도 들어 있다.`,
          "다와 가의 차를 구할 두 수를 고른다.",
          "가의 끝을 기준점으로 삼아 나의 끝과 다의 끝을 차례로 표시한다.",
          "다와 나의 차를 다와 가의 차로 읽는다.",
        ),
        mark(
          `전체에서 기준보다 큰 부분 두 곳을 빼면 ${n(`${total}-${ab}-${ac}=${common}`)}컵이다. 이는 가의 들이와 같은 양을 세 번 모은 것이므로 가의 들이는 ${div(common, 3)}컵이다.`,
          "기준과 같게 만들기 위해 뺄 두 부분을 모두 찾는다.",
          "나와 다에서 초과분을 잘라 세 줄의 길이를 같게 한 뒤 고르게 나눈다.",
          "처음 합계를 곧바로 셋으로 나눈다.",
        ),
        mark(
          `나의 들이는 ${add(a, ab)}컵이고 다의 들이는 ${add(b, bc)}컵이다. 다시 더하면 ${add(a, b, c)}컵이고 두 이웃 사이의 차도 맞는다. 가를 다르게 정하면 똑같은 세 몫의 합이 ${n(common)}컵일 수 없으므로 다른 답은 없다.`,
          "가의 들이에서 나와 다 중 하나를 바르게 복원한다.",
          "가의 컵 수를 한 번씩 늘려 전체 합이 세 컵씩 변함을 보이고 두 차를 확인한다.",
          "가에 두 차 중 하나만 더해서 다를 구한다.",
        ),
      ];
    },
    solve([total, ab, bc]) {
      const [a, b, c] = only(
        range(1, total)
          .map((x) => [x, x + ab, x + ab + bc] as const)
          .filter(([x, y, z]) => x + y + z === total),
      );
      return [
        [a, b, c],
        [[add(ab, bc)], [div(3 * a, 3)], [add(a, b, c)]],
      ];
    },
  }),
  family({
    key: "four-tags-two-tests",
    lesson: 1,
    difficulty: "심화상",
    title: "남는 들이표 한 장과 두 장의 시험 기록",
    insight:
      "두 병분을 합친 기록에서 가운데 병의 후보를 만들고, 차이 기록과 한 번씩만 쓰는 조건으로 최종 배치를 확정한다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "가, 나, 다 세 병의 들이표는 같은 컵 기준으로 $@$컵, $@$컵, $@$컵, $@$컵 중 서로 다른 세 장입니다. 한 장은 쓰지 않습니다. 가와 나를 각각 가득 채우니 합해서 $@$컵이 들었습니다. 다는 나보다 $@$컵 분량 더 큽니다. 가, 나, 다에 붙일 들이표와 쓰지 않을 들이표를 차례로 구하세요.",
    editions: [
      [4, 7, 10, 12, 14, 2],
      [5, 8, 11, 15, 16, 4],
      [6, 9, 12, 17, 18, 5],
      [7, 11, 15, 18, 22, 3],
    ] as const,
    answer: (cups: readonly number[]) =>
      `가, 나, 다, 남는 표 차례로 ${list(cups)}컵`,
    explain([w, x, y, z, sum, gap]) {
      const a = w,
        b = y,
        c = z;
      return [
        [a, b, c, x],
        mark(
          `합계가 ${n(sum)}컵인 짝을 찾는다. ${add(w, y)}컵이 되므로 가와 나는 ${n(w)}컵과 ${n(y)}컵을 나누어 써야 한다. ${add(x, x)}컵도 그 합이지만 같은 표 두 장을 쓸 수 없다. 나머지 표가 들어가면 짝이 될 값 ${sub(sum, z)}컵의 표가 없다.`,
          "합계가 맞는 서로 다른 두 들이표를 찾는다.",
          "각 표를 하나씩 골라 합까지 필요한 값의 표가 있는지 확인한다.",
          "같은 들이표를 두 병에 붙인다.",
        ),
        mark(
          `나가 ${n(w)}컵이면 다는 ${add(w, gap)}컵이어야 한다. 그 값은 남은 ${list([x, z])}컵 표 중 어느 것과도 같지 않으므로 이 배치는 불가능하다.`,
          "나가 작은 표를 쓸 때 다의 들이를 계산한다.",
          "다로 쓸 수 있는 두 표에서 작은 쪽 나의 들이를 빼어 차를 대조한다.",
          "합계 조건만 맞으면 두 배치가 다 된다고 한다.",
        ),
        mark(
          `나가 ${n(y)}컵이면 다는 ${add(y, gap)}컵이 되어 ${n(z)}컵 표를 붙일 수 있다. 가에는 짝인 ${n(w)}컵 표를 붙인다. 쓰고 남는 표는 ${n(x)}컵이다.`,
          "나와 다의 차가 맞는 배치를 하나 찾는다.",
          "다의 두 후보에서 주어진 차를 빼어 나가 될 표가 있는지 대조한다.",
          "합계에 들어 있던 표를 다시 다에 붙인다.",
        ),
      ];
    },
    solve([w, x, y, z, sum, gap]) {
      const tags = [w, x, y, z];
      const [a, b, c] = only(
        tags.flatMap((a) =>
          tags.flatMap((b) =>
            tags
              .filter(
                (c) =>
                  new Set([a, b, c]).size === 3 &&
                  a + b === sum &&
                  c - b === gap,
              )
              .map((c) => [a, b, c]),
          ),
        ),
      );
      const unused = only(tags.filter((value) => ![a, b, c].includes(value)));
      return [
        [a, b, c, unused],
        [[add(a, b)], [add(a, gap)], [add(b, gap), unused]],
      ];
    },
  }),
];
