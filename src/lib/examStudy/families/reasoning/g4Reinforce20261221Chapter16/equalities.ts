import { only, requireCondition } from "../foundations/shared";
import {
  add,
  chapterFamily,
  eq,
  list,
  m,
  mul,
  quotient,
  range,
  step,
  sub,
  times,
  worked,
} from "./shared";

const family = chapterFamily.bind(null, 5);
function signed(a: number, b: number, plus: boolean) {
  return `${a}${plus ? "+" : "-"}${b}`;
}

export const equalities = [
  family({
    key: "packets-and-loose",
    title: "묶음과 낱개로 같은 양을 식에 담기",
    difficulty: "심화하",
    insight:
      "두 가지 포장의 전체량을 곱과 낱개의 합으로 읽고, 두 포장이 같은 양임을 한 등호로 나타낸다.",
    prerequisites: ["e3-2-1-4-c3", "e3-1-1-3-c1"],
    prompt:
      "두 전시대의 연필 수는 같다. 왼쪽 전시대에는 $@$자루들이 봉투 $@$개와 낱개 $@$자루가 있다. 오른쪽 전시대에는 $@$자루들이 봉투 $@$개와 낱개 연필이 몇 자루 있다. 오른쪽 낱개 수를 구하고, 두 전시대의 포장과 낱개가 식에 드러나도록 등호가 있는 식 하나로 나타내시오.",
    editions: [
      [7, 4, 3, 6, 5],
      [8, 5, 4, 7, 6],
      [9, 4, 5, 8, 4],
      [6, 8, 2, 9, 5],
    ],
    derive([a, n, loose, b, k]) {
      const total = a * n + loose;
      const packing = b * k;
      const remainder = total - packing;
      const equality = m(`${mul(a, n)}+${loose}=${mul(b, k)}+${remainder}`);
      requireCondition(remainder > 0 && a !== b);
      return worked(
        `낱개 ${m(remainder)}자루, ${equality}`,
        step(
          `왼쪽 봉투에는 ${times(a, n)}자루가 들어 있다. 낱개까지 넣으면 왼쪽 전시대의 전체는 ${add(a * n, loose)}자루이다.`,
          "왼쪽 봉투 안의 연필 수를 올바르게 구했다.",
          "같은 수를 봉투 수만큼 더한 뒤 낱개를 더해도 된다.",
          "낱개도 한 봉투의 수처럼 봉투 수에 곱한다.",
          m(a * n),
          m(total),
        ),
        step(
          `오른쪽 봉투에 있는 연필은 ${times(b, k)}자루이다. 두 전시대 전체가 같아야 하므로 오른쪽 낱개는 ${sub(total, packing)}자루이다.`,
          "오른쪽 봉투에 들어 있는 연필 수를 바르게 구했다.",
          "오른쪽 봉투의 연필 수에서 하나씩 더해 왼쪽의 총수에 닿는지 확인할 수 있다.",
          "오른쪽 봉투의 양을 왼쪽 봉투의 양과만 비교한다.",
          m(packing),
          m(remainder),
        ),
        step(
          `왼쪽의 봉투와 낱개를 더한 값이 오른쪽에서 봉투와 낱개를 더한 값과 같으므로 ${equality}로 나타낸다. 실제로 오른쪽도 ${add(packing, remainder)}자루이다.`,
          "양쪽 양이 같다는 점을 설명했으나 한쪽의 봉투와 낱개를 식에 나타내지 않았다.",
          "두 식을 반대쪽 순서로 적어도 두 값이 같으므로 바른 등식이다.",
          "오른쪽에 낱개를 빼는 식을 쓰거나 결과만 이어 놓는다.",
          equality,
        ),
      );
    },
  }),
  family({
    key: "operation-signs",
    title: "등호를 지키는 두 계산 기호",
    difficulty: "심화하",
    insight:
      "양쪽에서 덧셈과 뺄셈이 만들 수 있는 값을 각각 비교하고, 공통인 값이 나오게 하는 기호를 정한다.",
    prerequisites: ["e3-1-1-2-c2", "e3-1-1-3-c1"],
    prompt:
      "$@$와 $@$ 사이의 기호 하나, $@$와 $@$ 사이의 기호 하나를 고른다. 두 자리 모두 더하기 또는 빼기 중 하나씩 쓰고, 주어진 수의 순서는 바꾸지 않는다. 앞의 두 수로 만든 식과 뒤의 두 수로 만든 식을 등호로 이으려면 두 자리에 무슨 기호를 써야 하는지, 가능한 식이 하나뿐인 까닭과 함께 쓰시오.",
    editions: [
      [35, 8, 49, 6],
      [28, 8, 15, 5],
      [56, 9, 39, 8],
      [38, 7, 36, 9],
    ],
    derive([a, b, c, d]) {
      const left = [
        { plus: true, value: a + b },
        { plus: false, value: a - b },
      ];
      const right = [
        { plus: true, value: c + d },
        { plus: false, value: c - d },
      ];
      const pair = only(
        left.flatMap((l) =>
          right.filter((r) => r.value === l.value).map((r) => [l, r] as const),
        ),
      );
      const [l, r] = pair;
      const equality = m(`${signed(a, b, l.plus)}=${signed(c, d, r.plus)}`);
      requireCondition(a > b && c > d && b > 0 && d > 0);
      return worked(
        equality,
        step(
          `왼쪽에서 두 수를 더하면 ${add(a, b)}이고 빼면 ${sub(a, b)}이다. 왼쪽 값은 이 둘 중 하나이다.`,
          "왼쪽의 덧셈과 뺄셈 중 하나를 바르게 계산했다.",
          "더하기와 빼기를 차례로 넣어 왼쪽 값의 표를 만들 수 있다.",
          "주어진 두 수의 순서를 뒤집어 뺀다.",
          m(a + b),
          m(a - b),
        ),
        step(
          `오른쪽에서는 더하면 ${add(c, d)}이고 빼면 ${sub(c, d)}이다. 오른쪽 값 역시 이 둘 중 하나이다.`,
          "오른쪽의 덧셈과 뺄셈 중 하나를 바르게 계산했다.",
          "오른쪽의 두 기호가 만드는 값을 수직선에서 찾아 비교해도 된다.",
          "왼쪽의 두 수를 오른쪽 계산에도 쓴다.",
          m(c + d),
          m(c - d),
        ),
        step(
          `두 쪽에 공통으로 나오는 값은 ${m(l.value)}뿐이다. 왼쪽에는 ${l.plus ? "더하기" : "빼기"}, 오른쪽에는 ${r.plus ? "더하기" : "빼기"}를 써서 ${equality}로 나타낸다. 다른 기호 짝은 양쪽 값이 서로 달라 등호를 이을 수 없다.`,
          "양쪽 공통값을 찾았으나 등식으로 나타내지 않았다.",
          "네 가지 기호 짝을 표로 비교해도 된다.",
          "두 쪽에 같은 기호를 쓰면 반드시 같다고 본다.",
          equality,
        ),
      );
    },
  }),
  family({
    key: "linked-equalities",
    title: "두 등식에서 가운데 꾸러미를 빼고 비교하기",
    difficulty: "심화중",
    insight:
      "가운데 꾸러미를 잇는 두 양의 관계를 방향까지 확인하여 양 끝 꾸러미의 차를 등호로 표현한다.",
    prerequisites: ["e3-1-1-2-c2", "e3-1-1-3-c1"],
    prompt:
      "파란 꾸러미 옆에 구슬 $@$개를 더 두면 노란 꾸러미 옆에 $@$개를 더 둔 것과 구슬 수가 같다. 초록 꾸러미 옆에 구슬 $@$개를 더 두면 노란 꾸러미 하나와 수가 같다. 파란 꾸러미와 초록 꾸러미 중 어느 쪽에 몇 개의 구슬을 더 두면 다른 쪽과 같아지는지 설명하고, 그 관계를 등호를 사용해 나타내시오. 꾸러미 속 구슬 수는 알 수 없다.",
    editions: [
      [9, 4, 2],
      [5, 9, 7],
      [13, 6, 11],
      [7, 5, 8],
    ],
    derive([a, b, c]) {
      const offset = b + c;
      const diff = Math.abs(offset - a);
      const less = a > offset ? "파란" : "초록";
      const more = a > offset ? "초록" : "파란";
      const equality = `${less} 꾸러미의 구슬 수 ${m(`+${diff}`)} ${m("=")} ${more} 꾸러미의 구슬 수`;
      requireCondition(diff > 0 && a > 0 && b > 0 && c > 0);
      return worked(
        `${less} 꾸러미에 ${m(diff)}개 더 놓는다. ${equality}`,
        step(
          `노란 꾸러미 하나는 초록 꾸러미에 ${m(c)}개를 더한 양과 같다. 첫 비교에서 노란 꾸러미 자리에 그 양을 대신 쓰면 초록 꾸러미에 ${add(c, b)}개를 더하는 쪽이 된다.`,
          "노란 꾸러미를 초록 꾸러미와 낱개로 대신할 수 있음을 찾았다.",
          "노란 꾸러미를 두 비교 양쪽에 공통인 고리로 표시해 관계를 따라가도 된다.",
          "노란 꾸러미와 초록 꾸러미가 그대로 같다고 본다.",
          m(c),
          m(offset),
        ),
        step(
          `파란 꾸러미에 ${m(a)}개를 더한 양과 초록 꾸러미에 ${m(offset)}개를 더한 양이 같다. 양쪽에서 ${m(Math.min(a, offset))}개씩 덜어 내면 ${less} 꾸러미 쪽에만 ${sub(Math.max(a, offset), Math.min(a, offset))}개가 남는다.`,
          "같은 수만큼 빼도 등호가 유지됨을 설명했다.",
          "각 꾸러미에 덧붙인 구슬 중 같은 수만큼 서로 하나씩 지워도 된다.",
          "낱개를 적게 더한 쪽에 차만큼 더해야 한다고 본다.",
          m(diff),
          less,
        ),
        step(
          `따라서 ${less} 꾸러미에 ${m(diff)}개를 더 놓아 ${more} 꾸러미와 양을 맞춘다. 등호로 ${equality}와 같이 나타낸다. 알려지지 않은 꾸러미 속 수를 정하지 않아도 두 양의 차는 정해진다.`,
          "어느 쪽에 몇 개를 더 놓을지 맞게 답했으나 등호를 사용하지 않았다.",
          "양쪽을 바꾼 등식도 같은 양을 나타낸다.",
          "꾸러미 자체의 구슬 수를 임의로 정한다.",
          equality,
        ),
      );
    },
  }),
  family({
    key: "transfer-and-add",
    title: "옮기고 더 주어 같은 수가 되는 두 진열대",
    difficulty: "심화중",
    insight:
      "한쪽에서 다른 쪽으로 옮기면 양쪽 차가 옮긴 양의 두 배만큼 줄어드는 점과 뒤에 배정한 양을 함께 반영한다.",
    prerequisites: ["e3-1-3-1-c7", "e3-1-1-3-c1"],
    prompt:
      "가 진열대에 수첩 $@$권, 나 진열대에 $@$권이 있다. 가에서 나로 수첩을 몇 권 옮긴 뒤 새 수첩 $@$권을 나에만 더 놓았더니 양쪽 수가 같아졌다. 몇 권을 옮겼는지 구하고, 두 진열대의 변화를 등호가 있는 식으로 나타내시오.",
    editions: [
      [48, 21, 5],
      [52, 23, 9],
      [45, 20, 9],
      [56, 25, 3],
    ],
    derive([a, b, extra]) {
      const move = (a - b - extra) / 2;
      const total = a - move;
      const equality = m(`${a}-${move}=${b}+${move}+${extra}`);
      requireCondition(
        Number.isInteger(move) && move > 0 && a > move && extra > 0,
      );
      return worked(
        `${m(move)}권, ${equality}`,
        step(
          `새 수첩은 나에만 가므로 먼저 그 ${m(extra)}권을 더했다고 생각해도 마지막 양은 같다. 그러면 나에는 ${add(b, extra)}권이 있고, 가가 ${sub(a, b + extra)}권 더 많다.`,
          "두 진열대의 처음 차나 추가 배정 후의 나 수를 구했다.",
          "처음 두 수의 차에서 새 수첩 수만큼 뺄 수 있다.",
          "새로 들어오는 수첩 수를 두 진열대 모두에 더한다.",
          m(b + extra),
          m(a - b - extra),
        ),
        step(
          `가에서 나로 한 권을 옮기면 가에서는 한 권이 줄고 나에서는 한 권이 늘어 차는 두 권 줄어든다. 차 ${m(a - b - extra)}권을 없애려면 ${quotient(a - b - extra, 2)}권을 옮겨야 한다.`,
          "옮긴 한 권이 양쪽 진열대에 모두 영향을 준다는 점을 썼다.",
          "두 진열대의 최종 전체 수를 반으로 나눠 가에서 옮긴 수를 구해도 된다.",
          "차만큼을 전부 옮긴다.",
          m(move),
        ),
        step(
          `가는 ${sub(a, move)}권, 나는 옮긴 것과 새 수첩을 합쳐 ${eq(`${b}+${move}+${extra}`, total)}권이다. 두 변화 뒤 값이 같아서 원래 순서대로 ${equality}로 나타낼 수 있다.`,
          "같아진 권수를 구했으나 두 변화가 모두 드러나는 등식은 쓰지 않았다.",
          "오른쪽 결과를 왼쪽에 써 등식의 양쪽을 맞바꿔도 된다.",
          "나에 더한 새 수첩을 등식에서 빠뜨린다.",
          equality,
        ),
      );
    },
  }),
  family({
    key: "one-digit-repair",
    title: "한 자리만 바꾸어 되살리는 등호",
    difficulty: "심화상",
    insight:
      "양쪽 모두에 있을 수 있는 오류를 각 고정된 다른 쪽의 값으로 역산하고, 한 자리 수정 조건으로 가능한 복원을 고른다.",
    prerequisites: ["e3-1-3-2-c1", "e4-1-1-6-c2"],
    prompt:
      "왼쪽에는 $@$에 $@$을 곱하는 식, 오른쪽에는 $@$에 $@$을 더하는 식이 있다. 왼쪽에서 곱해지는 두 자리 수 또는 오른쪽에서 더해지는 첫 번째 두 자리 수 중 한 수의 숫자 한 자리만 다른 숫자로 바꿀 수 있다. 바꾼 수도 두 자리 수이고, 다른 곳은 고치지 않는다. 양쪽 값을 같게 만드는 등식을 쓰고, 다른 바꿈이 통하지 않는 이유를 설명하시오.",
    editions: [
      [27, 3, 45, 18],
      [34, 4, 75, 21],
      [32, 3, 50, 36],
      [24, 3, 43, 24],
    ],
    derive([a, b, c, d]) {
      const leftValue = a * b,
        rightValue = c + d;
      const newLeft = rightValue / b,
        newRight = leftValue - d;
      const oneDigit = (before: number, after: number) =>
        Number.isInteger(after) &&
        after >= 10 &&
        after <= 99 &&
        [0, 1].filter((i) => String(before)[i] !== String(after)[i]).length ===
          1;
      const sides = [oneDigit(a, newLeft), oneDigit(c, newRight)];
      const useLeft =
        only(
          sides.map((allowed, i) => ({ allowed, i })).filter((s) => s.allowed),
        ).i === 0;
      const equality = m(
        `${mul(useLeft ? newLeft : a, b)}=${useLeft ? c : newRight}+${d}`,
      );
      requireCondition(
        leftValue !== rightValue &&
          a >= 10 &&
          c >= 10 &&
          a < 100 &&
          c < 100 &&
          b > 1,
      );
      const leftObservation = Number.isInteger(newLeft)
        ? `${quotient(rightValue, b)}이어서 곱해지는 수는 ${m(newLeft)}이어야 한다. ${sides[0] ? "한 자리만 바꾸어 만들 수 있다." : "허용된 한 자리 수정으로는 만들 수 없다."}`
        : `${m(rightValue)}를 ${m(b)}로 나누면 나머지가 ${m(rightValue % b)}이어서 자연수인 곱해지는 수가 없다.`;
      return worked(
        equality,
        step(
          `처음 왼쪽 값은 ${times(a, b)}, 오른쪽 값은 ${add(c, d)}이다. 이 두 값이 다르고 한쪽의 한 자리만 바꿀 수 있으므로 한쪽 값을 그대로 두고 다른 쪽을 그 값에 맞춘다.`,
          "처음 식의 한쪽 값을 알맞게 계산했다.",
          "두 값이 얼마나 다른지 구해 어떤 변화가 필요한지 알아볼 수 있다.",
          "양쪽에서 각각 한 자리씩 바꾸어도 된다고 본다.",
          m(leftValue),
          m(rightValue),
        ),
        step(
          `왼쪽을 고치는 경우 오른쪽 값 ${m(rightValue)}를 고정한다. ${leftObservation} 오른쪽을 고치는 경우 왼쪽 값이 ${m(leftValue)}이므로 오른쪽 첫 수는 ${sub(leftValue, d)}여야 한다. ${sides[1] ? "그 수는 주어진 오른쪽 첫 수와 한 자리만 다르다." : "그 수는 허용된 한 자리 수정으로 만들 수 없다."}`,
          "한쪽만 고칠 때 필요한 수를 바르게 찾았다.",
          "허용되는 숫자 수정으로 양쪽 값을 일치시키는 경우가 있는지 각 자리별로 확인해도 된다.",
          "값을 같게 만들 수 있는 수라면 바뀌는 자리의 개수와 관계없이 허용한다.",
          m(leftValue - d),
          m(rightValue),
        ),
        step(
          `계산에 필요한 수는 고치는 쪽마다 하나로 정해지고, 그중 한 자리 조건까지 맞는 쪽은 ${useLeft ? "왼쪽" : "오른쪽"}뿐이다. 따라서 ${equality}이다. ${useLeft ? times(newLeft, b) : add(newRight, d)}이므로 두 값은 ${m(useLeft ? rightValue : leftValue)}로 같다.`,
          "고칠 수 있는 쪽은 맞게 골랐으나 양쪽을 이은 등식이 빠졌다.",
          "허용한 자리에서 고치고 두 계산 결과를 다시 비교해도 된다.",
          "처음부터 틀렸던 양쪽 식을 그대로 등호로 잇는다.",
          equality,
        ),
      );
    },
  }),
  family({
    key: "three-display-stocks",
    title: "새 재고를 나누어 세 진열대의 양 맞추기",
    difficulty: "심화상",
    insight:
      "새 재고의 범위를 공통값의 범위로 바꾸고, 두 상자 단위가 동시에 맞는 값만 남겨 세 양을 등호로 잇는다.",
    prerequisites: ["e3-1-3-1-c7", "e3-2-2-3-c2"],
    prompt:
      "가, 나, 다 진열대에 블록이 차례로 $@$개, $@$개, $@$개 있다. 있던 블록은 옮기지 않고 세 진열대에 새 블록을 모두 합해 $@$개 이상 $@$개 이하로 더하여 개수를 같게 한다. 가에는 $@$개들이 상자, 나에는 $@$개들이 상자를 뜯지 않고 더하고, 다에는 낱개만 더한다. 각 진열대에 블록을 한 개 이상 더한다. 가와 나에 놓을 상자 수와 다에 놓을 낱개 수를 구하고, 세 양이 같음을 등호로 이어 나타내시오.",
    editions: [
      [8, 6, 19, 22, 65, 4, 6],
      [9, 10, 22, 26, 75, 3, 5],
      [11, 14, 29, 34, 77, 4, 7],
      [10, 15, 32, 85, 134, 5, 8],
    ],
    derive([a, b, c, minStock, maxStock, packA, packB]) {
      const initial = a + b + c;
      const minTotal = initial + minStock;
      const maxTotal = initial + maxStock;
      const low = Math.max(Math.ceil(minTotal / 3), Math.max(a, b, c) + 1);
      const high = Math.floor(maxTotal / 3);
      const candidates = range(low, high);
      const byA = candidates.filter((value) => (value - a) % packA === 0);
      const byB = candidates.filter((value) => (value - b) % packB === 0);
      const target = only(byA.filter((value) => byB.includes(value)));
      const stock = 3 * target - initial;
      const deltaA = target - a,
        deltaB = target - b,
        deltaC = target - c;
      const boxesA = deltaA / packA,
        boxesB = deltaB / packB;
      requireCondition(
        byA.length > 1 &&
          byB.length > 1 &&
          minStock <= stock &&
          stock <= maxStock,
      );
      const equality = m(
        `${a}+${mul(packA, boxesA)}=${b}+${mul(packB, boxesB)}=${c}+${deltaC}`,
      );
      return worked(
        `가 ${m(boxesA)}상자, 나 ${m(boxesB)}상자, 다 ${m(deltaC)}개. ${equality}`,
        step(
          `원래 블록은 모두 ${eq(`${a}+${b}+${c}`, initial)}개이다. 전체가 ${add(initial, minStock)}개 이상 ${add(initial, maxStock)}개 이하이고, 공통으로 맞출 개수의 세 배가 그 범위에 들어야 한다. 세 곳에 각각 한 개 이상 더해야 하므로 그 개수는 처음 가장 큰 ${m(Math.max(a, b, c))}보다 커야 한다. 따라서 공통값은 ${m(low)} 이상 ${m(high)} 이하이다.`,
          "최종 전체 개수의 범위를 맞게 찾았다.",
          "세 곳이 가질 같은 양을 작은 것부터 세 배 해 보고 범위를 정해도 된다.",
          "새로 더한 수의 범위만 셋으로 나누어 공통값으로 쓴다.",
          m(low),
          m(high),
        ),
        step(
          `가는 ${m(a)}개에서 ${m(packA)}개씩 보태므로 범위 안의 도착값은 ${list(byA)}이다. 나는 ${m(b)}개에서 ${m(packB)}개씩 보태므로 도착값은 ${list(byB)}이다. 두 목록에 공통인 값은 ${m(target)} 하나뿐이다. 다에는 낱개를 더할 수 있어 그 양에 맞출 수 있다.`,
          "가나 나의 도착값 목록 중 한 가지를 완성했다.",
          "범위 안의 공통값 후보마다 앞의 두 진열대가 받는 양이 상자 크기로 나누어떨어지는지 살펴도 된다.",
          "한 상자 단위로 만들 수 있는 값이면 두 곳 모두 그 값이 된다고 본다.",
          ...byA.map(m),
          ...byB.map(m),
          m(target),
        ),
        step(
          `가는 ${sub(target, a)}개를 더해 ${quotient(deltaA, packA)}상자, 나는 ${sub(target, b)}개를 더해 ${quotient(deltaB, packB)}상자가 필요하다. 다는 ${sub(target, c)}개를 낱개로 받는다. 추가량의 합 ${eq(`${deltaA}+${deltaB}+${deltaC}`, stock)}개는 허용 범위에 있고, ${equality}로 세 곳의 양이 같다.`,
          "세 곳의 추가량이나 등식 중 한 가지를 맞게 구했다.",
          "원래 양에서 상자씩 보태어 공통값까지의 횟수를 세어도 된다.",
          "추가한 블록의 양을 바로 등호로 잇는다.",
          m(stock),
          equality,
        ),
      );
    },
  }),
];
