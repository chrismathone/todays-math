import {
  add,
  divFloor,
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

const dozens = range(1, 9).map((k) => k * 10);
const plan = (a: number, b: number) => n(`(${a}, ${b})`);

export const tensFactorFamilies = [
  family({
    key: "pool-envelope-leftovers",
    lesson: 3,
    difficulty: "심화하",
    title: "봉투에 남은 낱장을 한데 모으면",
    insight:
      "봉투마다 남는 낱장을 몇십 봉투만큼 모은 후 별도 낱장을 더해 새 십 묶음과 나머지를 구한다.",
    prerequisites: [p.dozens, p.add, p.groups],
    prompt:
      "종이표가 봉투마다 $@$장씩 든 봉투가 $@$개 있다. 먼저 봉투마다 열 장씩 묶고 남는 낱장만 꺼낸다. 별도로 있던 낱장 $@$장과 꺼낸 낱장을 모두 모아서 다시 열 장씩 묶는다. 이때 새로 묶는 묶음 수와 끝에 남는 낱장 수를 구하고, 봉투에서 먼저 묶은 양을 왜 다시 세지 않는지 설명하시오.",
    editions: [
      [14, 20, 4],
      [23, 30, 15],
      [26, 20, 7],
      [38, 40, 22],
    ],
    answer: ([packs, left]) =>
      `새로 ${n(packs)}묶음을 만들고 낱장 ${n(left)}장이 남는다.`,
    explain([size, bags, added]) {
      const initial = divFloor(size, 10) * 10;
      const loose = size - initial;
      const pooled = loose * bags + added;
      const packs = divFloor(pooled, 10);
      return [
        [packs, pooled % 10],
        mark(
          `한 봉투에 있는 ${n(size)}장에서 먼저 묶는 양은 ${n(initial)}장이므로 낱장은 ${sub(size, initial)}장이다. 봉투 안에서 이미 묶은 ${n(initial)}장은 꺼내지 않아 새로 만드는 묶음에 들어가지 않는다.`,
          "봉투 하나의 낱장 수를 구했다.",
          "한 봉투의 장수를 십 묶음과 낱개로 나누어도 된다.",
          "이미 묶은 종이표도 낱장과 함께 모았다.",
        ),
        mark(
          `봉투 ${n(bags)}개는 봉투 열 개를 ${n(bags / 10)}번 모은 수이다. 낱장은 봉투 열 개분에 ${mul(loose, 10)}장씩 있어서 전체 ${mul(loose, bags)}장이다. 따로 있던 장수까지 합하면 ${add(loose * bags, added)}장이다.`,
          "봉투에서 꺼낸 낱장의 전체 수를 구했다.",
          "봉투 수를 십 묶음으로 보고 곱해도 된다.",
          "따로 있던 낱장도 봉투 수만큼 곱했다.",
        ),
        mark(
          `모은 ${n(pooled)}장 가운데 ${mul(10, packs)}장으로 열 장짜리 ${n(packs)}묶음을 만든다. 나머지는 ${sub(pooled, packs * 10)}장이다. 열 장이 안 되므로 더 묶을 수 없다.`,
          "새 묶음 수나 남는 낱장을 구했다.",
          "십의 묶음만큼 덜어 내며 낱장을 세어도 된다.",
          "낱장만 쓰지 않고 처음부터 묶인 수까지 답에 더했다.",
        ),
      ];
    },
    solve([size, bags, added]) {
      const loose = size * bags - divFloor(size, 10) * (10 * bags);
      const packs = divFloor(loose + added, 10);
      return [
        [packs, loose + added - packs * 10],
        [[sub(size, size - (size % 10))], [add(loose, added)], [n(packs)]],
      ];
    },
  }),
  family({
    key: "swapped-card-runs-one-reject",
    lesson: 3,
    difficulty: "심화하",
    title: "곱을 바꾸어도 검사용 줄 수는 다르다",
    insight:
      "곱의 순서를 바꾸면 처음 수는 같지만 검사에서 제외하는 수가 줄 수에 달려 있음을 이용한다.",
    prerequisites: [p.subtract, p.dozens],
    prompt:
      "가 인쇄기는 한 줄에 그림표 $@$장씩 $@$줄을 찍는다. 나 인쇄기는 이 두 수를 서로 바꾸어 한 줄의 장수와 줄 수로 쓴다. 두 기계에서 모두 줄마다 첫 장은 검사에 써서 빼 놓는다. 어느 기계의 쓸 수 있는 그림표가 더 많은지, 각각의 쓸 수 있는 장수와 그 차를 구하시오.",
    editions: [
      [24, 30],
      [37, 20],
      [46, 50],
      [58, 40],
    ],
    answer: ([a, b, gap]) =>
      `가는 ${n(a)}장, 나는 ${n(b)}장을 쓸 수 있어 ${a > b ? "가" : "나"}가 ${n(gap)}장 더 많다.`,
    explain([size, rows]) {
      const gross = size * rows;
      const a = gross - rows;
      const b = gross - size;
      return [
        [a, b, Math.abs(a - b)],
        mark(
          `한 줄의 장수와 줄 수를 서로 바꾸었으므로 두 기계가 처음 찍는 장수는 같다. 몇십을 곱할 때에는 몇 배의 값을 열 배 한다. 가의 전체는 ${mul(size, rows / 10)}의 값에 열을 곱한 ${mul(size * (rows / 10), 10)}장이다. 나도 ${mul(rows, size)}장이다.`,
          "두 기계의 처음 장수가 같음을 밝혔다.",
          "줄과 칸을 서로 바꾸어도 찍히는 칸은 같다고 설명해도 된다.",
          "두 곱은 순서가 달라 값도 다르다고 여겼다.",
        ),
        mark(
          `빠지는 장수는 한 줄에서 한 장씩이므로 줄의 개수이다. 가는 ${n(rows)}장 빼서 ${sub(gross, rows)}장, 나는 ${n(size)}장 빼서 ${sub(gross, size)}장이 남는다.`,
          "한 기계에서 쓸 수 있는 장수를 구했다.",
          "한 줄의 사용 가능량을 먼저 하나 줄여서 곱해도 된다.",
          "한 줄의 장수만큼을 검사분으로 뺐다.",
        ),
        mark(
          `처음 장수가 같으므로 줄이 더 적은 ${a > b ? "가" : "나"}가 검사에 덜 쓴다. 차는 줄 수의 차와 같은 ${sub(Math.max(rows, size), Math.min(rows, size))}장이다.`,
          "더 많이 쓸 수 있는 쪽을 골랐다.",
          "사용 가능한 두 양을 다시 빼도 된다.",
          "줄이 더 많은 곳이 한 줄씩 더 많이 남긴다고 생각했다.",
        ),
      ];
    },
    solve([size, rows]) {
      requireCondition(rows % 10 === 0 && size % 10 !== 0);
      const a = (size - 1) * rows;
      const b = (rows - 1) * size;
      return [
        [a, b, Math.abs(a - b)],
        [
          [mul(rows, size)],
          [sub(size * rows, rows), sub(size * rows, size)],
          [sub(Math.max(rows, size), Math.min(rows, size))],
        ],
      ];
    },
  }),
  family({
    key: "one-kiosk-tenfold-hall",
    lesson: 3,
    difficulty: "심화중",
    title: "작은 매장과 큰 매장의 묶음 수 복원",
    insight:
      "별도 준비분을 제외하고 작은 매장 몫 한 개와 큰 매장 몫 열 개를 한 짝으로 묶어 꾸러미 수를 찾는다.",
    prerequisites: [p.subtract, p.inverse, p.split],
    prompt:
      "안내띠는 꾸러미마다 $@$장이다. 작은 매장에는 두 꾸러미 이상 여덟 꾸러미 이하를 보내고 큰 매장에는 작은 매장에 보낸 꾸러미 수의 열 배를 보낸다. 따로 행사대에 놓을 $@$장까지 포함하면 모두 $@$장이다. 두 매장에 몇 꾸러미씩 보내는지와 두 매장에 보내는 장수를 각각 구하고 그 까닭을 설명하시오.",
    editions: [
      [12, 66, 594],
      [14, 54, 824],
      [23, 80, 1598],
      [31, 70, 1093],
    ],
    answer: ([k, small, large]) =>
      `작은 매장 ${n(k)}꾸러미 ${n(small)}장, 큰 매장 ${n(k * 10)}꾸러미 ${n(large)}장이다.`,
    explain([size, event, total]) {
      const shops = total - event;
      const pair = size * 11;
      const k = shops / pair;
      return [
        [k, size * k, size * (k * 10)],
        mark(
          `행사대에 놓을 양은 매장에 보낼 양이 아니다. 행사대 장수를 제외하면 두 매장의 몫은 ${sub(total, event)}장이다.`,
          "행사대 양을 빼야 한다고 판단했다.",
          "행사대 장수와 매장 장수를 나누어 기록해도 된다.",
          "행사대의 양도 매장에 보낸 수에 넣었다.",
        ),
        mark(
          `작은 매장에 꾸러미 하나를 보낼 때마다 큰 매장에 열 개를 짝지어 보낸다. 큰 매장의 한 짝 몫은 ${mul(size, 10)}장이고 작은 매장 몫까지 합한 한 짝은 ${add(size, size * 10)}장이다. ${mul(pair, k)}장이 매장 장수이므로 이 짝을 ${n(k)}개 만든다. 짝을 더하거나 빼면 총량도 그만큼 달라져 다른 짝 수는 맞지 않는다.`,
          "작은 몫 하나와 큰 몫 열 개가 한 짝인 이유를 설명했다.",
          "작은 매장 꾸러미의 후보마다 두 매장의 합을 계산해도 된다.",
          "한 짝의 총량을 작은 매장과 큰 매장에 똑같이 보냈다.",
        ),
        mark(
          `작은 곳에는 한 짝마다 한 꾸러미여서 ${n(k)}꾸러미, 큰 곳에는 한 짝마다 열 꾸러미여서 ${mul(10, k)}꾸러미를 보낸다. 장수는 ${mul(size, k)}장과 그 열 배인 ${mul(size * k, 10)}장이다.`,
          "한 매장의 꾸러미 수와 장수를 구했다.",
          "큰 매장 몫은 한 꾸러미 장수에 꾸러미 수를 바로 곱해도 된다.",
          "여러 짝이어도 큰 매장에 열 꾸러미만 보냈다.",
        ),
      ];
    },
    solve([size, event, total]) {
      const k = only(
        range(2, 8).filter((k) => size * k + size * (10 * k) + event === total),
      );
      return [
        [k, size * k, size * (10 * k)],
        [
          [sub(total, event)],
          [add(size, size * 10), n(k)],
          [mul(size, k), mul(size * k, 10)],
        ],
      ];
    },
  }),
  family({
    key: "ribbon-length-with-untouched-end",
    lesson: 3,
    difficulty: "심화중",
    title: "남겨 둘 끝 부분과 열 묶음 절단",
    insight:
      "센티미터와 밀리미터를 통일하고 남겨야 할 길이를 보존하면서 만들 수 있는 최대의 몇십 조각을 찾는다.",
    prerequisites: [p.mm, p.subtract, p.groups],
    prompt:
      "띠 하나의 길이는 $@$센티미터 $@$밀리미터이다. 이 띠를 길이 $@$밀리미터인 조각들로 자르되, 조각은 열 개씩 묶을 수 있게 몇십 개만 만들고, 한쪽 끝에 자르지 않은 부분을 $@$밀리미터 이상 남긴다. 가능한 조각을 가장 많이 자르면 몇 조각인지와 자르지 않고 남는 길이를 구하고, 열 조각을 더 만들 수 없는 까닭을 쓰시오.",
    editions: [
      [132, 4, 17, 100],
      [158, 2, 24, 80],
      [162, 5, 28, 100],
      [148, 5, 16, 160],
    ],
    answer: ([count, left]) =>
      `${n(count)}조각을 자를 수 있고 ${n(left)}밀리미터가 남는다.`,
    explain([cm, mm, piece, reserve]) {
      const total = cm * 10 + mm;
      const usable = total - reserve;
      const sets = divFloor(usable, piece * 10);
      const count = sets * 10;
      return [
        [count, total - count * piece],
        mark(
          `센티미터마다 십 밀리미터이다. 길이는 ${mul(cm, 10)}밀리미터에 ${n(mm)}밀리미터를 보탠 ${add(cm * 10, mm)}밀리미터이다. 남겨 둘 부분을 빼면 자르는 데 쓸 수 있는 길이는 ${sub(total, reserve)}밀리미터까지이다.`,
          "전체 띠의 길이를 밀리미터로 바꾸었다.",
          "센티미터 부분과 밀리미터 부분을 따로 기록해 합해도 된다.",
          "센티미터의 숫자를 바꾸지 않고 밀리미터와 더했다.",
        ),
        mark(
          `열 조각의 길이는 ${mul(piece, 10)}밀리미터이다. ${n(count)}개는 ${n(sets)}묶음이다. 조각 길이에 ${n(sets)}을 곱한 값의 열 배인 ${mul(piece, count)}밀리미터로 자를 수 있고, 열 개 더 만들어 ${n(count + 10)}개이면 ${mul(piece, count + 10)}밀리미터여서 ${n(usable)}밀리미터를 넘는다. 더 많은 묶음은 더 길이가 필요하다.`,
          "만들 수 있는 몇십 조각의 한 후보를 찾아 확인했다.",
          "열 조각의 길이를 반복해서 더하며 남은 길이를 확인해도 된다.",
          "조각을 하나씩 더해 몇십 개가 아닌 수를 골랐다.",
        ),
        mark(
          `띠를 실제로 자르는 길이만 빼면 ${sub(total, count * piece)}밀리미터가 남는다. 이 남은 길이는 ${n(reserve)}밀리미터 이상이다.`,
          "최대 조각 수에서 자르는 길이를 구했다.",
          "따로 떼 둔 부분과 그 밖의 남는 부분을 합쳐도 된다.",
          "남겨 둘 길이를 먼저 빼고 실제 남은 부분에서도 또 뺐다.",
        ),
      ];
    },
    solve([cm, mm, piece, reserve]) {
      const total = 10 * cm + mm;
      const count = Math.max(
        ...dozens.filter((count) => total - count * piece >= reserve),
      );
      requireCondition(Number.isFinite(count) && count < 90);
      return [
        [count, total - count * piece],
        [
          [sub(total, reserve)],
          [mul(piece, count), mul(piece, count + 10)],
          [sub(total, count * piece)],
        ],
      ];
    },
  }),
  family({
    key: "two-print-jobs-under-credit",
    lesson: 3,
    difficulty: "심화상",
    title: "두 인쇄 작업을 함께 하면서 최대 장수 만들기",
    insight:
      "몇십을 곱해 작업별 생산량을 맞추고 가 작업 횟수마다 남은 표로 나 작업을 최대한 배정해 전체를 비교한다.",
    prerequisites: [p.groups, p.add, p.hundreds],
    prompt:
      "가 작업은 한 번에 $@$장씩 $@$봉지를 만들고, 나 작업은 한 번에 $@$장씩 $@$봉지를 만든다. 가 작업 한 번에 작업표 $@$장, 나 작업 한 번에 작업표 $@$장이 필요하다. 작업표는 $@$장이 있으며 두 작업을 모두 한 번 이상 한다. 도합 가장 많은 종이를 만들려면 두 작업을 몇 번씩 해야 하는지와 그때의 전체 장수를 이유와 함께 쓰시오.",
    editions: [
      [30, 20, 18, 40, 2, 3, 11],
      [40, 20, 23, 30, 3, 2, 12],
      [30, 30, 24, 40, 3, 2, 13],
      [50, 20, 14, 30, 4, 2, 14],
    ],
    answer: ([a, b, total]) =>
      `가는 ${n(a)}번, 나는 ${n(b)}번 하여 ${n(total)}장을 만든다.`,
    explain([sizeA, countA, sizeB, countB, costA, costB, budget]) {
      const a = sizeA * countA;
      const b = sizeB * countB;
      const limit = divFloor(budget - costB, costA);
      const options = range(1, limit).map((x) => {
        const left = budget - x * costA;
        const y = divFloor(left, costB);
        return { x, y, total: x * a + y * b };
      });
      const best = only(
        options.filter(
          ({ total }) =>
            total === Math.max(...options.map((choice) => choice.total)),
        ),
      );
      return [
        [best.x, best.y, best.total],
        mark(
          `가의 한 번 생산량은 ${mul(sizeA, countA)}장이다. 두 수가 모두 몇십이므로 따로 십으로 읽어 구한 ${mul(sizeA / 10, countA / 10)}는 백 묶음의 수이다. 나의 한 번은 ${mul(sizeB, countB / 10)}의 열 배인 ${mul(sizeB, countB)}장이다.`,
          "한 작업에서 한 번의 생산량을 구했다.",
          "십 묶음 수로 계산해 낱장으로 고쳐도 된다.",
          "십으로 읽은 곱을 그대로 전체 낱장 수로 보았다.",
        ),
        mark(
          `나를 적어도 한 번 해야 하므로 작업표를 ${n(costB)}장 남긴다. 가를 ${n(limit)}번 하면 작업표를 ${mul(costA, limit)}장 쓰고 나를 할 표가 남지만, 한 번 더 하면 ${mul(costA, limit + 1)}장을 써서 나를 할 수 없다. 가의 각 횟수에서 나를 더 할수록 장수가 늘므로 남은 장수로 할 수 있는 가장 큰 나의 횟수만 비교하면 된다.`,
          "가가 할 수 있는 횟수의 위쪽 끝을 구했다.",
          "나를 먼저 정하고 가의 최대를 구해도 된다.",
          "나를 한 번도 하지 않는 경우를 넣었다.",
        ),
        mark(
          `${options.map(({ x, y }) => `가를 ${n(x)}번 하면 표는 ${sub(budget, x * costA)}장이고, 나를 ${n(y)}번 할 표 ${mul(costB, y)}장은 되지만 ${mul(costB, y + 1)}장은 되지 않는다. 한 번 생산량을 횟수만큼 모으면 ${mul(a, x)}장과 ${mul(b, y)}장을 더한 ${add(a * x, b * y)}장이다.`).join(" ")} 각 경우의 장수 중 ${n(best.total)}장이 가장 크다.`,
          "가능한 한 배정에서 나의 최대 횟수와 전체를 구했다.",
          "가능한 두 작업 횟수를 표에 빠짐없이 적어도 된다.",
          "표가 남더라도 나 작업을 더 하는 경우를 무시했다.",
        ),
      ];
    },
    solve([sizeA, countA, sizeB, countB, costA, costB, budget]) {
      const valid = range(1, budget).flatMap((a) =>
        range(1, budget)
          .filter((b) => a * costA + b * costB <= budget)
          .map((b) => ({ a, b, out: a * sizeA * countA + b * sizeB * countB })),
      );
      const best = only(
        valid.filter((v) => v.out === Math.max(...valid.map(({ out }) => out))),
      );
      return [
        [best.a, best.b, best.out],
        [
          [mul(sizeA, countA), mul(sizeB, countB)],
          [n(Math.max(...valid.map(({ a }) => a)))],
          [n(best.out)],
        ],
      ];
    },
  }),
  family({
    key: "two-shipping-lists-fixed-surplus",
    lesson: 3,
    difficulty: "심화상",
    title: "두 작업실의 출고 차를 지키는 주문",
    insight:
      "두 출고량의 배수 목록에 고정 차와 하한을 차례로 적용해 가능한 주문 쌍을 전부 복원한다.",
    prerequisites: [p.dozens, p.add, p.subtract],
    prompt:
      "가 작업실은 봉지마다 종이별 $@$개를, 나 작업실은 봉지마다 $@$개를 넣는다. 두 작업실은 각각 열 봉지부터 아흔 봉지까지의 몇십 봉지를 납품한다. 가의 종이별이 나보다 정확히 $@$개 더 많고, 가의 종이별은 $@$개 이상이어야 한다. 가능한 가와 나의 봉지 수 조합을 모두 쓰고 빠짐없이 찾은 방법을 설명하시오.",
    editions: [
      [12, 18, 60, 450],
      [24, 16, 80, 550],
      [15, 20, 50, 600],
      [20, 25, 50, 550],
    ],
    answer: (values) =>
      `가와 나의 봉지 수는 ${range(0, values.length / 2 - 1)
        .map((i) => plan(values[2 * i], values[2 * i + 1]))
        .join(", ")}이다.`,
    explain([a, b, gap, lower]) {
      const bQuantities = dozens.map((k) => b * k);
      const aOptions = dozens.filter((k) => a * k >= lower);
      const possible = aOptions.map((x) => ({
        x,
        needed: x * a - gap,
        y: 10 * (bQuantities.indexOf(x * a - gap) + 1),
      }));
      const solutions = possible.filter((c) => c.y > 0);
      return [
        solutions.flatMap(({ x, y }) => [x, y]),
        mark(
          `봉지가 열 개씩 늘어날 때 가는 ${mul(a, 10)}개씩, 나는 ${mul(b, 10)}개씩 늘어난다. 따라서 나에서 만들 수 있는 종이별 수를 작은 것부터 쓰면 ${list(bQuantities)}개이다.`,
          "한쪽에서 열 봉지당 늘어나는 수를 바르게 구했다.",
          "몇십을 몇 배의 열 배로 보아 가능한 곱을 구해도 된다.",
          "열 봉지마다 봉지 하나만큼 늘렸다고 계산했다.",
        ),
        mark(
          `가의 수가 ${n(lower)}개 이상이어야 하므로 봉지 수는 ${list(aOptions)}개이다. 이때 가의 종이별 수는 각각 ${list(aOptions.map((x) => x * a))}개이다. 이 수들에서 차이 ${n(gap)}개를 하나씩 빼면 나에 필요한 수는 그 순서대로 ${list(possible.map(({ needed }) => needed))}개이다.`,
          "가의 하한을 지키는 경우를 하나 이상 바르게 구했다.",
          "나에서 먼저 출발해 차를 더하고 하한에 맞는지 확인해도 된다.",
          "나의 종이별 수가 더 많도록 차를 더했다.",
        ),
        mark(
          `앞서 만든 나의 목록과 동시에 맞는 수는 ${list(solutions.map(({ needed }) => needed))}개이다. ${solutions.map(({ x, y, needed }) => `${n(needed)}개일 때 가는 ${n(x)}봉지, 나는 ${n(y)}봉지이다.`).join(" ")} 나의 목록에 없는 수를 만드는 봉지 수는 허용 범위 안에 없다.`,
          "맞는 조합을 하나 이상 구했다.",
          "가능한 가 봉지 수마다 나의 필요량이 어느 곱과 같은지 확인해도 된다.",
          "네모난 배열을 돌리듯 두 작업실 봉지 수를 바꾸어 같은 조합이라고 생각했다.",
        ),
      ];
    },
    solve([a, b, gap, lower]) {
      const pairs = dozens.flatMap((x) =>
        dozens
          .filter((y) => a * x >= lower && a * x === b * y + gap)
          .map((y) => [x, y]),
      );
      requireCondition(pairs.length > 0);
      return [
        pairs.flat(),
        [[n(b * 90)], [n(a * pairs[0][0] - gap)], [n(b * pairs[0][1])]],
      ];
    },
  }),
];
