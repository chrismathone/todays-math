import {
  calculation,
  f,
  family,
  math,
  only,
  pair,
  range,
  requireCondition,
  result,
} from "./shared";

export const rates = [
  family({
    key: "nested-checked-batch",
    guide: [
      "싹이 잘 난 것으로 확인한 수는 검사한 봉투 안에서 구할 수 있다.",
      "확인된 봉투 수가 정해진 뒤에는 검사하지 않은 봉투도 포함한 처음 전체가 새 기준이다.",
    ],
    lesson: 3,
    level: 0,
    title: "검사한 묶음 안의 통과 비율",
    insight:
      "검사한 부분 안에서의 비율을 전체에 대한 비율로 연결하면 기준이 달라지는 것을 설명할 수 있다.",
    prerequisites: ["e5-2-2-2-c1", "e5-2-2-3-c2"],
    prompt: String.raw`씨앗 봉투 $@$개 중 $@$개를 검사했다. 검사한 봉투의 $\frac{@}{@}$만 싹이 잘 났고 검사하지 않은 봉투의 결과는 모른다. 검사하여 싹이 잘 난 것으로 확인한 봉투가 몇 개인지, 이 봉투들이 처음 전체에서 차지하는 비율은 얼마인지 구하시오. 비율은 기약분수로 쓰시오.`,
    editions: [
      [60, 24, 3, 4],
      [72, 30, 2, 3],
      [90, 42, 5, 7],
      [84, 36, 5, 6],
    ],
    solve([total, checked, top, bottom]) {
      const passed = (checked * top) / bottom,
        portion = f(passed, total);
      requireCondition(
        Number.isInteger(passed) && passed < checked && checked < total,
      );
      return result(
        `확인한 봉투 ${math(passed)}개, 전체에서의 비율 ${portion}`,
        [
          math(checked),
          `${f(top, bottom)}의 기준량은 검사한 ${math(checked)}개이다. 이 분수는 검사한 봉투를 ${math(bottom)}등분한 것 중 ${math(top)}부분을 뜻한다.`,
          "검사에 관한 분수의 기준량을 바르게 정한다.",
          "검사한 봉투와 검사하지 않은 봉투를 두 부분으로 표시한다.",
          "검사하지 않은 봉투도 검사 비율에 포함한다.",
        ],
        [
          math(passed),
          `검사한 ${math(checked)}개를 ${math(bottom)}으로 나누고 ${math(top)}을 곱하면 싹이 잘 난 것으로 확인한 봉투는 ${math(passed)}개이다 (${calculation`${checked}\div ${bottom}\times ${top}=${passed}`}).`,
          "검사한 수를 분모로 나누어 한 부분을 구한다.",
          "검사한 수에 주어진 분수를 곱한다.",
          "주어진 분수를 처음 전체 봉투 수에 곱한다.",
        ],
        [
          portion,
          `이제 처음 전체 ${math(total)}개를 기준으로 삼으므로 비율은 ${math(passed)}을 ${math(total)}으로 나눈 ${portion}이다.`,
          "확인한 수를 분자로 놓고 처음 전체를 분모로 놓는다.",
          "전체 중 검사한 비율에 검사한 것 중 통과 비율을 곱해 약분한다.",
          "검사한 봉투 안에서의 비율을 전체 비율로 다시 쓴다.",
        ],
      );
    },
  }),
  family({
    key: "rejected-controls",
    guide: [
      "온전한 조각 수가 비교하는 양이고, 온전하지 않은 조각도 넣어 센 전체가 기준량이다.",
      "가에서는 비교하는 양과 기준량이 모두 달라졌으며, 나에서는 기준량만 달라졌다.",
    ],
    lesson: 3,
    level: 0,
    title: "같은 수를 빼고 달라지는 검사 비율",
    insight:
      "빠진 물건이 비교하는 양에 들었는지에 따라 같은 기준량 감소라도 비율의 방향이 갈린다.",
    prerequisites: ["e6-1-4-2-c3", "e6-1-1-1-c2"],
    prompt:
      "유리 조각은 모두 $@$개이고 그중 온전한 것은 $@$개이다. 가 기록은 온전한 조각 $@$개를 빼고 다시 센 기록이다. 나 기록은 온전하지 않은 조각을 같은 수만큼 빼고 다시 센 기록이다. 각 기록에서 남은 전체에 대한 온전한 조각 수의 비율을 기약분수로 구하시오. 처음 비율보다 커지는 기록과 작아지는 기록을 설명하시오.",
    editions: [
      [24, 14, 4],
      [32, 18, 6],
      [30, 17, 5],
      [45, 28, 7],
    ],
    solve([total, whole, remove]) {
      const rest = total - remove;
      const original = f(whole, total),
        a = f(whole - remove, rest),
        b = f(whole, rest);
      requireCondition(remove > 0 && remove < Math.min(whole, total - whole));
      return result(
        `가 ${a}로 감소, 나 ${b}로 증가`,
        [
          math(rest),
          `처음 비율은 ${original}이다. 두 기록에서 뺀 조각 수는 같으므로 바뀐 기준량은 모두 ${math(rest)}개이다 (${calculation`${total}-${remove}=${rest}`}).`,
          "같은 수가 빠졌으므로 두 기준량이 같음을 밝힌다.",
          "전체에서 뺀 수를 공통으로 표시한 뒤 처음 비율도 함께 적는다.",
          "온전한 조각만 기준량으로 삼는다.",
        ],
        [
          a,
          `가에서는 온전한 조각이 ${math(whole - remove)}개 남아 비율이 ${a}이다. 온전하지 않은 조각 수는 그대로이고 전체는 줄어 온전하지 않은 조각의 비율은 커진다. 따라서 온전한 조각의 비율은 작아진다.`,
          "가 기록의 분자가 줄어드는 것을 밝힌다.",
          "가의 비율과 처음 비율을 통분하여 비교한다.",
          "기준량이 줄면 분자가 어떻게 바뀌어도 비율이 커진다고 한다.",
        ],
        [
          b,
          `나에서는 온전한 조각은 ${math(whole)}개 그대로이고 전체만 줄어 비율 ${b}는 처음보다 커진다.`,
          "나에서 온전한 수가 그대로임을 밝힌다.",
          "나의 비율과 처음 비율을 통분하여 비교한다.",
          "두 기록 모두 온전한 조각을 뺐다고 생각한다.",
        ],
      );
    },
  }),
  family({
    key: "equalized-library-crates",
    guide: [
      "가가 내놓는 표식 책 수만큼 나에서 표식 없는 책을 가져오므로 각 상자의 전체 권수는 그대로다.",
      "공통 비율을 만족하는 표식 책 수를 두 상자에서 각각 되찾으면 한쪽이 내놓는 권수를 확인할 수 있다.",
    ],
    lesson: 3,
    level: 1,
    title: "표식 책을 교환한 두 상자",
    insight:
      "서로 다른 기준량을 지닌 두 상자의 비율이 같아졌을 때 그 비율은 합친 비율과도 같음을 활용한다.",
    prerequisites: ["e6-1-4-2-c1", "e5-2-2-2-c1"],
    prompt:
      "가 상자에는 책 $@$권 중 표식 있는 책이 $@$권, 나 상자에는 책 $@$권 중 표식 있는 책이 $@$권 들어 있다. 가에서 표식 있는 책을 꺼내 나의 표식 없는 책과 같은 권수만큼 맞바꾸었더니 두 상자에서 각 상자 전체에 대한 표식 책의 비율이 같아졌다. 공통 비율을 기약분수로 쓰고 각각 몇 권씩 맞바꾸었는지 설명하시오.",
    editions: [
      [20, 13, 30, 7],
      [18, 12, 24, 9],
      [24, 17, 36, 8],
      [28, 20, 35, 7],
    ],
    solve([a, markedA, b, markedB]) {
      const total = a + b,
        marked = markedA + markedB;
      const newA = (a * marked) / total,
        newB = (b * marked) / total;
      const moved = markedA - newA,
        common = f(marked, total);
      requireCondition(
        Number.isInteger(newA) &&
          Number.isInteger(newB) &&
          moved > 0 &&
          b - markedB >= moved,
      );
      return result(
        `공통 비율 ${common}, 각각 ${math(moved)}권`,
        [
          common,
          `같은 수씩 교환해도 책은 모두 ${math(total)}권, 표식 책은 ${math(marked)}권이다. 두 상자가 각각 똑같은 몫의 표식 책을 가지면 합쳐서 보아도 그 몫은 같다. 따라서 공통 비율은 ${common}이다.`,
          "합친 표식 책 수나 합친 전체 권수를 구한다.",
          "각 상자에 전체 권수의 같은 분수만큼 표식 책이 있음을 종이띠로 나타낸다.",
          "처음 두 비율의 한가운데 값을 공통 비율로 정한다.",
        ],
        [
          pair(newA, newB),
          `교환 뒤에도 가는 ${math(a)}권, 나는 ${math(b)}권이다. 각 권수에서 ${common}만큼을 구하면 표식 책은 가, 나 순서로 ${pair(newA, newB)}권이 된다.`,
          "공통 비율을 한 상자의 전체 권수에 적용한다.",
          "공통 비율의 분모만큼 등분하고 두 상자의 표식 책을 각각 센다.",
          "두 상자에 표식 책이 같은 권수여야 한다고 본다.",
        ],
        [
          math(moved),
          `가에서 표식 책이 ${math(markedA)}권에서 ${math(newA)}권으로 줄었으므로 ${math(moved)}권씩 교환했다. 나에서도 표식 책이 ${math(markedB)}권에서 ${math(newB)}권으로 같은 수만큼 늘어 이 교환이 가능하다 (${calculation`${newB}-${markedB}=${moved}`}).`,
          "교환하기 전후의 차를 한 상자에서 구한다.",
          "나에서 늘어난 표식 책 수로 교환량을 구하고 가를 확인한다.",
          "교환 뒤의 표식 책 권수를 교환한 권수로 쓴다.",
        ],
      );
    },
  }),
  family({
    key: "target-pair-trays",
    guide: [
      "합친 전체 수를 기준으로 비율을 계산하므로, 판마다 목표에 해당하는 통과 수를 먼저 구한다.",
      "목표에 맞는 두 판을 찾은 뒤에야 합친 표본 수가 충분한지 따로 확인할 수 있다.",
    ],
    lesson: 3,
    level: 2,
    title: "기준 비율을 만드는 두 표본판",
    insight:
      "공통 목표 비율의 기대량과 실제의 차를 판별하고 서로 상쇄되는 두 판에서 별도의 전체 수 조건을 적용한다.",
    prerequisites: ["e6-1-4-1-c1", "e5-2-2-2-c1"],
    prompt: String.raw`가, 나, 다, 라 네 검사판에 표본이 있다. 전체 수와 통과한 수는 가 $(@, @)$, 나 $(@, @)$, 다 $(@, @)$, 라 $(@, @)$이다. 검사판 두 개를 통째로 합쳤을 때 합친 전체에 대한 통과 수의 비율이 $\frac{1}{@}$이고 표본 전체가 $@$개 이상이어야 한다. 두 판은 어느 것인지 구하고 두 조건을 모두 따져 설명하시오.`,
    editions: [
      [12, 9, 16, 5, 20, 6, 24, 16, 2, 35],
      [15, 8, 21, 6, 27, 6, 30, 11, 3, 45],
      [20, 9, 24, 5, 32, 4, 40, 11, 4, 55],
      [18, 10, 24, 6, 33, 7, 36, 14, 3, 52],
    ],
    solve([a, pa, b, pb, c, pc, d, pd, base, minimum]) {
      const sizes = [a, b, c, d],
        passed = [pa, pb, pc, pd],
        names = ["가", "나", "다", "라"];
      const deficits = sizes.map((size, i) => passed[i] - size / base);
      requireCondition(deficits.every((x) => Number.isInteger(x) && x !== 0));
      const balanced = range(0, 3).flatMap((i) =>
        range(i + 1, 3)
          .filter((j) => deficits[i] + deficits[j] === 0)
          .map((j) => ({ i, j, sum: sizes[i] + sizes[j] })),
      );
      requireCondition(balanced.some(({ sum }) => sum < minimum));
      const { i, j, sum } = only(balanced.filter(({ sum }) => sum >= minimum));
      const label = `${names[i]}와 ${names[j]}`,
        portion = f(1, base);
      const balances = balanced
        .map(({ i, j }) => `${names[i]}와 ${names[j]}`)
        .join(", ");
      const gaps = names
        .map(
          (name, k) =>
            `${name}는 ${math(Math.abs(deficits[k]))}개 ${deficits[k] > 0 ? "초과" : "부족"}`,
        )
        .join(", ");
      return result(
        `${label}, 합친 표본 ${math(sum)}개`,
        [
          gaps,
          `각 판에서 비율 ${portion}에 해당하는 수는 그 판의 전체를 ${math(base)}으로 나눈 양이다. 실제 통과 수와 비교하면 ${gaps}이다.`,
          "두 판 이상에서 목표에 비해 모자라거나 넘는 수를 구한다.",
          "각 판을 같은 수의 칸으로 나누어 목표 몫을 표시한다.",
          "네 판 모두에 같은 통과 수가 필요하다고 본다.",
        ],
        [
          balances,
          `두 판을 합치면 목표에 해당하는 수도 더해진다. 한 판의 초과량이 다른 판의 부족량과 같아야 하므로 비율 조건을 만족하는 쌍은 ${balances}이다.`,
          "초과와 부족이 상쇄되는 쌍을 하나 이상 쓴다.",
          "모든 두 판 조합에서 합친 통과 수를 합친 전체 수로 나눈다.",
          "두 판의 비율을 더해서 목표 비율과 비교한다.",
        ],
        [
          math(sum),
          `이 쌍들의 전체 수는 차례로 ${balanced.map(({ sum }) => math(sum)).join(", ")}개이다. ${math(minimum)}개 이상인 것은 ${label}뿐이며 합친 수는 ${math(sum)}개이다 (${calculation`${passed[i]}+${passed[j]}=${sum}\div ${base}`}).`,
          "비율에 맞는 쌍의 전체 수를 구한다.",
          "전체 수가 기준 이상인 쌍만 남기고 실제 비율을 다시 확인한다.",
          "비율 조건만 맞는 쌍도 최종 답에 넣는다.",
        ],
      );
    },
  }),
];
