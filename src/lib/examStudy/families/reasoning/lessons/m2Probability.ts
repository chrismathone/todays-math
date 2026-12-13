import {
  lesson,
  mark,
  only,
  proof,
  range,
  requireCondition,
  response,
} from "./shared";

function fraction(n: number, d: number) {
  requireCondition(0 <= n && n <= d && d > 0);
  let a = n,
    b = d;
  while (b) [a, b] = [b, a % b];
  return d === a ? String(n / a) : `\\frac{${n / a}}{${d / a}}`;
}

export const m2ProbabilityLessons = [
  lesson("m2-lesson-c-event", {
    title: "두 번 뽑은 수의 합이 정해지는 사건",
    difficulty: "기본",
    insight:
      "순서가 있는 두 결과를 구별하고 첫 수를 기준으로 가능한 둘째 수를 빠짐없이 정한다.",
    branches: ["첫 수의 최댓값이 제한됨", "첫 수의 최솟값이 제한됨"],
    prompt:
      "$1$부터 $@$까지 자연수가 한 번씩 적힌 카드에서 한 장을 뽑아 수를 적고 다시 넣어 섞은 뒤 한 장을 더 뽑는다. 두 수의 합이 $@$인 사건을 첫째 수별로 정리하여 경우의 수를 구하고 중복이나 빠짐이 없는 이유를 쓰시오.",
    givens: (i, b) => [i + 4, i + (b ? 7 : 4)],
    explain([n, s]) {
      const first = Math.max(1, s - n),
        last = Math.min(n, s - 1),
        count = last - first + 1;
      return response(
        `첫 수 $${first}$부터 $${last}$까지, $${count}$가지`,
        "한 결과는 처음 수와 다음 수를 순서대로 기록한 짝이다. 합이 주어진 수가 되는 모든 짝이 구하는 사건에 해당한다.",
        mark(
          `첫 수를 $x$라 하면 둘째 수는 $${s}-x$이다. 두 수 모두 $1$ 이상 $${n}$ 이하이어야 하므로 첫 수는 $${first}$부터 $${last}$까지 가능하다.`,
          "둘째 수를 첫 수로 나타냈다.",
          "합이 같은 짝을 표에서 표시해도 된다.",
          "뽑은 카드를 빼고 세었다.",
        ),
        `양 끝에서는 각각 $(${first},${s - first})$, $(${last},${s - last})$이고 첫 수가 하나 늘 때 둘째 수가 하나씩 준다.`,
        mark(
          `각 첫 수에 둘째 수가 하나씩 정해지고 첫 수가 다르면 다른 결과이므로 $${last}-${first}+1=${count}$가지이다.`,
          "양 끝의 짝만 찾았다.",
          "짝의 목록을 순서대로 모두 써도 된다.",
          "순서를 바꾼 두 결과를 하나로 셌다.",
        ),
        "이 범위를 벗어나면 두 수 중 하나가 카드에 없으므로 빠진 경우도 없다.",
      );
    },
    check([n, s]) {
      const cards = range(1, n);
      const rows = cards.flatMap((x) =>
        cards.filter((y) => x + y === s).map(() => x),
      );
      const lo = Math.min(...rows),
        hi = Math.max(...rows);
      return proof(
        `첫 수 $${lo}$부터 $${hi}$까지, $${rows.length}$가지`,
        [lo, hi, `$${s}-x$`],
        [`=${rows.length}$`, "다른 결과"],
      );
    },
  }),
  lesson("m2-lesson-c-alternatives", {
    title: "한 가지로 주문하거나 두 가지를 묶어 주문하기",
    difficulty: "응용",
    insight:
      "각 선택에서 가능한 짝의 수가 달라지는지 확인하고 겹치지 않는 주문 방식만 합친다.",
    branches: ["모든 짝을 허용", "한 종류만 음료 선택을 제한"],
    prompt: [
      "간식은 단품 $@$종류 중 하나만 고르거나, 빵 $@$종류 중 하나와 음료 $3$종류 중 하나를 묶어 고른다. 모든 빵에 모든 음료가 가능하다. 서로 다른 주문 수를 구하고 더하는 곳과 곱하는 곳의 이유를 쓰시오.",
      "간식은 단품 $@$종류 중 하나만 고르거나, 빵 $@$종류 중 하나와 음료 $3$종류 중 하나를 묶어 고른다. 한 종류의 빵에는 음료 한 종류만 가능하고 나머지 빵에는 모두 가능하다. 서로 다른 주문 수를 구하고 더하는 곳과 곱하는 곳의 이유를 쓰시오.",
    ],
    givens: (i) => [i + 3, i + 2],
    explain([a, b], limit) {
      const regular = b - Number(limit),
        pairs = regular * 3 + Number(limit);
      return response(
        `묶음 $${pairs}$가지, 전체 $${pairs + a}$가지`,
        limit
          ? "음료가 제한된 빵 하나를 따로 세어야 한다."
          : "모든 빵에서 음료 선택 수가 같다.",
        mark(
          `빵 $${regular}$종류에는 각각 음료 $3$종류가 가능하여 $${regular}\\times3=${regular * 3}$가지이다.`,
          "같은 수만큼 음료를 고르는 빵만 구별했다.",
          "빵을 행, 음료를 열로 한 표를 채워도 된다.",
          "빵 수와 음료 수를 더했다.",
        ),
        limit
          ? `제한된 빵의 한 가지를 더하면 묶음은 $${regular * 3}+1=${pairs}$가지이다.`
          : `따라서 묶음 주문은 모두 $${pairs}$가지이다.`,
        mark(
          `단품 주문과 묶음 주문은 함께 선택할 수 없고 서로 다른 주문이라 $${a}+${pairs}=${a + pairs}$가지이다.`,
          "단품을 별도로 세었다.",
          "가능한 주문 목록을 두 묶음으로 나누어 세어도 된다.",
          "단품 수도 묶음 수에 곱했다.",
        ),
        "짝을 모두 정하는 단계와 한 방식만 정하는 단계에 다른 계산을 사용했다.",
      );
    },
    check([a, b], limit) {
      const pairs = range(1, b).flatMap((n) =>
        range(1, 3).filter((d) => !limit || n !== b || d === 1),
      ).length;
      return proof(
        `묶음 $${pairs}$가지, 전체 $${a + pairs}$가지`,
        `=${pairs - Number(limit)}$`,
        [`$${a}+${pairs}=${a + pairs}$`, "함께 선택할 수 없고"],
      );
    },
  }),
  lesson("m2-lesson-c-row", {
    title: "두 자리의 순서만 정할 때와 끝까지 세울 때",
    difficulty: "응용",
    insight:
      "앞 순서가 정해진 뒤의 나머지 사람들을 서로 다른 순서로 놓는 경우를 따로 센다.",
    branches: [
      "첫 자리에 가능한 사람 수를 제시",
      "첫 자리에 설 수 없는 사람 수를 제시",
    ],
    prompt: [
      "서로 다른 $@$명 중 맨 앞에 설 수 있는 사람은 $@$명이고 나머지 자리에는 제한이 없다. 앞 두 자리만 정하는 경우와 모두 한 줄로 세우는 경우가 각각 몇 가지인지, 전체가 앞 두 자리만 정할 때의 몇 배인지 자리별 선택 수로 설명하시오.",
      "서로 다른 $@$명 중 $@$명은 맨 앞에 설 수 없고 나머지 자리에는 제한이 없다. 앞 두 자리만 정하는 경우와 모두 한 줄로 세우는 경우가 각각 몇 가지인지, 전체가 앞 두 자리만 정할 때의 몇 배인지 자리별 선택 수로 설명하시오.",
    ],
    givens(i, ban) {
      const n = 4 + (i % 4);
      return [n, ban ? 2 + Number(i >= 4) : n - Number(i >= 4)];
    },
    explain([n, count], ban) {
      const first = ban ? n - count : count,
        pairs = first * (n - 1),
        factors = range(1, n - 2).reverse(),
        m = factors.reduce((a, b) => a * b, 1);
      return response(
        `앞 두 자리 $${pairs}$가지, 전체 $${pairs * m}$가지, $${m}$배`,
        ban
          ? `첫 자리에 설 수 없는 사람을 빼면 $${n}-${count}=${first}$명이 가능하다.`
          : `첫 자리는 $${first}$명 중 누구나 가능하다.`,
        mark(
          `둘째 자리에는 첫 사람만 제외하므로 언제나 $${n - 1}$명이 가능하다. 앞 두 자리의 경우는 $${first}\\times${n - 1}=${pairs}$가지이다.`,
          "첫 자리의 수만 계산했다.",
          "가능한 두 자리의 순서쌍을 세어도 된다.",
          "앞 두 자리의 순서를 무시했다.",
        ),
        `이제 남은 $${n - 2}$명은 누구나 다음 자리에 설 수 있고 한 자리씩 정할 때마다 선택 수가 하나씩 줄어든다.`,
        mark(
          `남은 순서가 $${factors.join("\\times")}=${m}$가지라서 전부 세우는 경우는 $${pairs}\\times${m}=${pairs * m}$가지이다.`,
          "남은 사람 수만 구했다.",
          "남은 사람들을 기존 줄의 빈틈에 한 명씩 넣어도 된다.",
          "뒷자리를 정하는 방법을 더했다.",
        ),
        `앞 두 자리를 어떻게 정해도 뒤에 세우는 방법의 수가 같으므로 전체가 $${m}$배이다.`,
      );
    },
    check([n, count], ban) {
      const excluded = ban ? count : n - count;
      const pairs = range(1, n).flatMap((a) =>
        range(1, n).filter((b) => a !== b && a > excluded),
      ).length;
      const insert = (size: number) =>
        range(1, size).reduce((p, k) => p * k, 1);
      const all = insert(n) - excluded * insert(n - 1),
        m = all / pairs;
      return proof(
        `앞 두 자리 $${pairs}$가지, 전체 $${all}$가지, $${m}$배`,
        [n - 1, `=${pairs}$`],
        [`=${m}$`, `=${all}$`],
      );
    },
  }),

  lesson("m2-lesson-c-relative-frequency", {
    title: "두 번의 누적 기록으로 확률을 확정할 수 있을까",
    difficulty: "기본",
    insight:
      "시행을 누적한 상대도수의 변화와 장기적으로 가까워지는 값을 구별한다.",
    branches: ["새 기록에서 상대도수 증가", "새 기록에서 상대도수 감소"],
    prompt:
      "같은 조건으로 반복한 실험에서 처음 $100$회 중 성공은 $@$회였고 처음부터 누적 $200$회 중 성공은 $@$회였다. 두 상대도수의 변화와 마지막 값이 곧 성공 확률이라고 확정해도 되는지 설명하시오.",
    givens: (i, b) => [30 + i, 2 * (30 + i) + (b ? -10 : 10)],
    explain([a, b]) {
      const r = a / 100,
        s = b / 200;
      return response(
        `$${r}$에서 $${s}$로 ${r < s ? "증가" : "감소"}, 확률 확정 불가`,
        "상대도수는 그때까지의 성공 횟수를 그때까지의 시행 횟수로 나눈 값이다.",
        mark(
          `처음 기록은 $${a}\\div100=${r}$, 누적 기록은 $${b}\\div200=${s}$이다.`,
          "처음 기록만 구했다.",
          "두 기록을 같은 분모의 분수로 바꾸어도 된다.",
          "두 번째 기록에 처음 성공 횟수를 다시 더했다.",
        ),
        `두 상대도수를 비교하면 누적 상대도수가 ${r < s ? "커졌다" : "작아졌다"}.`,
        mark(
          "확률은 같은 조건으로 아주 많이 반복할 때 상대도수가 가까워지는 값이다. 유한한 두 기록만으로는 마지막 값이 그 확률과 같다고 확정할 수 없다.",
          "기록이 더 필요하다고만 했다.",
          "추가 시행의 결과가 다르면 상대도수가 달라짐을 예로 들어도 된다.",
          "마지막 상대도수를 정확한 확률이라고 했다.",
        ),
        "마지막 상대도수는 확률을 짐작하는 자료로 쓸 수 있다.",
      );
    },
    check([a, b]) {
      const next = b - a;
      requireCondition(next >= 0 && next <= 100);
      return proof(
        `$${(2 * a) / 200}$에서 $${(a + next) / 200}$로 ${next > a ? "증가" : "감소"}, 확률 확정 불가`,
        [`=${(2 * a) / 200}$`, `=${(a + next) / 200}$`],
        ["가까워지는 값", "확정할 수 없다"],
      );
    },
  }),
  lesson("m2-lesson-c-bounds", {
    title: "반드시 나오는 사건과 불가능한 사건의 경계",
    difficulty: "기본",
    insight:
      "모든 결과와 하나도 없는 경우를 구별하고, 전체에 대한 비가 가질 수 있는 범위로 기록을 검토한다.",
    branches: ["전체를 포함하는 경계", "어떤 결과도 포함하지 않는 경계"],
    prompt: [
      "$1$부터 $@$까지 자연수가 한 번씩 적힌 카드에서 한 장을 같은 가능성으로 뽑는다. $@$ 이하가 나올 확률을 $\\frac{@}{@}$로 적었다. 확률의 범위와 사건에 해당하는 경우의 수로 이 기록을 고치시오.",
      "$1$부터 $@$까지 자연수가 한 번씩 적힌 카드에서 한 장을 같은 가능성으로 뽑는다. $@$ 초과가 나올 확률을 $-\\frac{1}{@}$로 적었다. 확률의 범위와 사건에 해당하는 경우의 수로 이 기록을 고치시오.",
    ],
    givens(i, b) {
      const n = i + 4;
      return b ? [n, n, n] : [n, n, n + 1, n];
    },
    explain([n], over) {
      const count = over ? 0 : n;
      return response(
        `해당 $${count}$가지, 확률 $${over ? 0 : 1}$`,
        `전체 경우는 $${n}$가지이고 해당 경우의 수는 영 이상이며 전체보다 많을 수 없다.`,
        mark(
          `전체 경우의 수로 나누면 확률은 $0$ 이상 $1$ 이하이다. 제시된 값은 ${over ? "영보다 작아" : "분자가 분모보다 커서 일을 넘어"} 범위 밖이다.`,
          "범위만 썼다.",
          "가능한 분자를 모두 나열해도 된다.",
          "부호나 분모를 무시했다.",
        ),
        `가장 큰 수가 $${n}$이므로 ${over ? "이를 넘을 수 없다" : "모든 카드가 이를 넘지 않는다"}.`,
        mark(
          `해당 경우는 $${count}$가지이므로 확률은 $\\frac{${count}}{${n}}=${over ? 0 : 1}$이다.`,
          "해당 경우만 세었다.",
          "반대 사건을 기준으로 판단해도 된다.",
          "경계값을 잘못 포함했다.",
        ),
        over ? "불가능한 사건의 확률이다." : "반드시 일어나는 사건의 확률이다.",
      );
    },
    check([n, edge, x, y], over) {
      const count = range(1, n).filter((v) =>
        over ? v > edge : v <= edge,
      ).length;
      requireCondition(over ? x > 0 : x > y);
      return proof(
        `해당 $${count}$가지, 확률 $${count / n}$`,
        [0, 1, "범위 밖"],
        [count, `=${count / n}$`],
      );
    },
  }),
  lesson("m2-lesson-c-none", {
    title: "한 장 이상이 당첨인 사건의 반대",
    difficulty: "기본",
    insight:
      "적어도 한 장은 한 장만과 다르며 당첨이 하나도 없는 경우만 제외해야 한다.",
    branches: ["하나도 없는 확률을 제시", "적어도 하나인 확률을 제시"],
    prompt: [
      "두 장의 표를 받았을 때 둘 다 당첨되지 않을 확률이 $\\frac{@}{20}$이다. 적어도 한 장은 당첨될 확률을 구하고 두 장 모두 당첨인 경우를 어디에 넣었는지 설명하시오.",
      "두 장의 표를 받았을 때 적어도 한 장은 당첨될 확률이 $\\frac{@}{20}$이다. 하나도 당첨되지 않을 확률을 구하고 두 장 모두 당첨인 경우를 어디에 넣었는지 설명하시오.",
    ],
    givens: (i, b) => [b ? 11 + i : 2 + i],
    explain([a], none) {
      const k = 20 - a;
      return response(
        `${none ? "하나도 당첨되지 않을" : "적어도 한 장 당첨될"} 확률 $${fraction(k, 20)}$`,
        "당첨된 표의 수는 영 장, 한 장, 두 장 중 하나이다.",
        mark(
          "‘적어도 한 장 당첨’에는 한 장과 두 장 당첨이 모두 포함된다. 따라서 그 반대는 하나도 당첨되지 않는 경우뿐이다.",
          "두 장 당첨만 분류했다.",
          "각 표의 당첨 여부를 표로 나눠도 된다.",
          "한 장만 당첨되는 경우로 한정했다.",
        ),
        "두 사건은 서로 겹치지 않고 전체를 채우므로 두 확률의 합은 $1$이다.",
        mark(
          `구하는 확률은 $1-\\frac{${a}}{20}=\\frac{20-${a}}{20}=\\frac{${k}}{20}$이다.`,
          "두 확률의 합만 밝혔다.",
          "분모를 맞추고 빠진 분자를 찾아도 된다.",
          "두 표가 서로 영향을 주지 않는다고 가정해 확률을 곱했다.",
        ),
        `따라서 답을 기약분수로 나타내면 $${fraction(k, 20)}$이다.`,
      );
    },
    check([a], none) {
      const k = only(range(0, 20).filter((x) => x + a === 20));
      return proof(
        `${none ? "하나도 당첨되지 않을" : "적어도 한 장 당첨될"} 확률 $${fraction(k, 20)}$`,
        ["한 장과 두 장", "하나도 당첨되지 않는"],
        `=\\frac{${k}}{20}$`,
      );
    },
  }),
  lesson("m2-lesson-c-field", {
    title: "표적에서 길이 비와 맞을 확률 구별",
    difficulty: "응용",
    insight:
      "모든 점이 같은 가능성으로 선택될 때 가로 비만 쓰지 않고 해당 영역의 넓이를 계산한다.",
    branches: ["가운데 칸에 맞음", "가운데 바깥에 맞음"],
    prompt: [
      "가로 $@$, 세로 $@$인 직사각형 표적 가운데에 가로 $@$, 세로 $@$인 직사각형을 칠했다. 표적 안의 점 하나가 고르게 선택될 때 칠한 부분에 들어갈 확률을 가로의 비만으로 구해도 될지 설명하고 값을 구하시오.",
      "가로 $@$, 세로 $@$인 직사각형 표적 가운데에 가로 $@$, 세로 $@$인 직사각형을 칠했다. 표적 안의 점 하나가 고르게 선택될 때 칠하지 않은 부분에 들어갈 확률을 가로의 비만으로 구해도 될지 설명하고 값을 구하시오.",
    ],
    givens: (i) => [i + 6, i + 5, i + 2, i + 3],
    explain([w, h, a, b], outside) {
      const total = w * h,
        inside = a * b,
        n = outside ? total - inside : inside;
      return response(
        `가로 비만으로는 부족, 확률 $${fraction(n, total)}$`,
        "고르게 선택하므로 같은 넓이의 영역이면 선택될 가능성이 같다.",
        mark(
          `전체 넓이는 $${w}\\times${h}=${total}$이고 안쪽은 $${a}\\times${b}=${inside}$이다. 높이도 다르므로 가로 비만으로 넓이 비를 알 수 없다.`,
          "한 영역의 넓이만 계산했다.",
          "같은 크기의 단위 정사각형으로 나누어도 된다.",
          "둘레 비를 사용했다.",
        ),
        outside
          ? `칠하지 않은 넓이는 $${total}-${inside}=${n}$이다.`
          : `구하는 영역은 칠한 부분이므로 넓이가 $${inside}$이다.`,
        mark(
          `해당 넓이를 전체 넓이로 나누면 $\\frac{${n}}{${total}}$이다.`,
          "확률에서 분모만 찾았다.",
          "반대 영역의 넓이 비를 구해 전체에서 빼도 된다.",
          "안쪽을 분모로 두었다.",
        ),
        `약분하여 나타낸 확률은 $${fraction(n, total)}$이다.`,
      );
    },
    check([w, h, a, b], outside) {
      const border = 2 * w + (w - a) * b;
      requireCondition(h - b === 2);
      const n = outside ? border : w * h - border;
      return proof(
        `가로 비만으로는 부족, 확률 $${fraction(n, w * h)}$`,
        [`=${w * h}$`, `=${w * h - border}$`],
        `$\\frac{${n}}{${w * h}}$`,
      );
    },
  }),

  lesson("m2-lesson-c-or-and", {
    title: "한 번에 둘 중 하나와 두 번에 차례대로",
    difficulty: "응용",
    insight:
      "한 번에 함께 일어날 수 없는 사건과 서로 영향을 주지 않는 두 번의 시행을 구분한다.",
    branches: ["지정된 한 순서", "두 순서 모두 허용"],
    prompt: [
      "같은 넓이의 $@$칸 중 빨강은 $@$칸, 파랑은 $2$칸이고 나머지는 흰색인 돌림판이 있다. 각 칸은 같은 가능성으로 나오고 회전 결과는 서로 영향을 주지 않는다. 한 번에 빨강 또는 파랑일 확률과 두 번에 빨강 다음 파랑일 확률의 계산이 다른 이유와 값을 쓰시오.",
      "같은 넓이의 $@$칸 중 빨강은 $@$칸, 파랑은 $2$칸이고 나머지는 흰색인 돌림판이 있다. 각 칸은 같은 가능성으로 나오고 회전 결과는 서로 영향을 주지 않는다. 한 번에 빨강 또는 파랑일 확률과 두 번에 순서 없이 빨강과 파랑이 한 번씩일 확률의 계산이 다른 이유와 값을 쓰시오.",
    ],
    givens: (i) => [6 + i, 1 + i],
    explain([n, r], either) {
      const k = r * 2 * (either ? 2 : 1);
      return response(
        `한 번 $${fraction(r + 2, n)}$, 두 번 $${fraction(k, n * n)}$`,
        `빨강은 $\\frac{${r}}{${n}}$, 파랑은 $\\frac{2}{${n}}$의 확률로 나온다.`,
        mark(
          `한 번에 두 색이 함께 나올 수 없으므로 더해서 $\\frac{${r}}{${n}}+\\frac{2}{${n}}=\\frac{${r + 2}}{${n}}$이다.`,
          "한 색의 확률만 구했다.",
          "흰색 이외의 확률을 구해도 된다.",
          "한 번에 두 색이 모두 나온다고 생각했다.",
        ),
        "두 번 돌리면 첫 결과가 다음 결과에 영향을 주지 않는다.",
        mark(
          `빨강 다음 파랑의 확률은 곱해서 $\\frac{${r}}{${n}}\\times\\frac{2}{${n}}=\\frac{${2 * r}}{${n * n}}$이다. ${either ? `반대 순서도 같은 확률이고 겹치지 않아 두 경우를 더해 $\\frac{${k}}{${n * n}}$이다.` : "이 순서만 센다."}`,
          "한 순서의 두 색만 찾았다.",
          "두 회전을 행과 열로 나타낸 표에서 해당 칸을 세어도 된다.",
          "두 번의 확률을 무조건 더했다.",
        ),
        `따라서 각각 $${fraction(r + 2, n)}$와 $${fraction(k, n * n)}$이다.`,
      );
    },
    check([n, r], either) {
      const colors = range(1, n).map((t) =>
        t <= r ? "R" : t <= r + 2 ? "B" : "W",
      );
      const first = colors.filter((c) => c !== "W").length;
      const pairs = colors.flatMap((a) => colors.map((b) => a + b)),
        one = pairs.filter((x) => x === "RB").length,
        all = one + (either ? pairs.filter((x) => x === "BR").length : 0);
      return proof(
        `한 번 $${fraction(first, n)}$, 두 번 $${fraction(all, pairs.length)}$`,
        [`=\\frac{${first}}{${n}}$`, "함께 나올 수 없으므로"],
        [
          `=\\frac{${one}}{${pairs.length}}$`,
          either ? `$\\frac{${all}}{${pairs.length}}$` : "이 순서만",
        ],
      );
    },
  }),
  lesson("m2-lesson-c-restore", {
    title: "공을 돌려놓으면 두 번째 확률은 어떻게 바뀔까",
    difficulty: "응용",
    insight:
      "처음 빨간 공을 꺼냈을 때 같은 색의 수만 줄어드는 점을 이용해 두 번째 뽑기의 분자와 분모를 복원하고 두 방법을 비교한다.",
    branches: ["연이어 같은 색을 뽑기", "첫째와 다른 색을 뽑기"],
    prompt: [
      "빨간 공 $@$개와 파란 공 $@$개가 있다. 매번 잘 섞어 각 공을 같은 가능성으로 하나씩 두 번 뽑는다. 첫 공을 다시 넣을 때와 넣지 않을 때 두 번 모두 빨강일 확률을 각각 구하고 어느 쪽이 큰지 설명하시오.",
      "빨간 공 $@$개와 파란 공 $@$개가 있다. 매번 잘 섞어 각 공을 같은 가능성으로 하나씩 두 번 뽑는다. 첫 공을 다시 넣을 때와 넣지 않을 때 첫째는 빨강, 둘째는 파랑일 확률을 각각 구하고 어느 쪽이 큰지 설명하시오.",
    ],
    givens: (i) => [i + 2, i + 5],
    explain([r, b], other) {
      const n = r + b,
        second = other ? b : r,
        remain = other ? b : r - 1,
        withBack = fraction(r * second, n * n),
        without = fraction(r * remain, n * (n - 1)),
        larger = other ? "넣지 않을 때" : "다시 넣을 때";
      return response(
        `다시 넣으면 $${withBack}$, 넣지 않으면 $${without}$, ${larger}가 큼`,
        `처음에는 공이 $${r}+${b}=${n}$개이므로 빨강을 뽑을 확률은 $\\frac{${r}}{${n}}$이다.`,
        mark(
          `다시 넣으면 구성이 그대로여서 원하는 순서로 뽑을 확률은 $\\frac{${r}}{${n}}\\times\\frac{${second}}{${n}}=${withBack}$이다.`,
          "첫 확률만 구했다.",
          "같은 공도 두 번 뽑히는 순서쌍을 세어도 된다.",
          "다시 넣어도 분모를 줄였다.",
        ),
        `빨간 공을 다시 넣지 않으면 전체는 $${n}-1=${n - 1}$개이다. ${other ? `파란 공은 그대로 $${b}$개이다.` : `빨간 공은 $${r}-1=${remain}$개이다.`}`,
        mark(
          `따라서 넣지 않으면 $\\frac{${r}}{${n}}\\times\\frac{${remain}}{${n - 1}}=${without}$이다.`,
          "남은 공의 수만 맞게 구했다.",
          "같은 공을 두 번 쓰는 순서쌍을 제외해도 된다.",
          other ? "파란 공의 수도 줄였다." : "전체 공 수만 줄였다.",
        ),
        `둘째 확률을 통분할 때 분자는 각각 $${second}\\times${n - 1}=${second * (n - 1)}$, $${remain}\\times${n}=${remain * n}$이므로 ${other ? "뒤" : "앞"}의 분자가 더 크다.`,
        `처음에 빨강을 뽑을 확률은 두 방법에서 같으므로 ${larger}가 더 크다.`,
      );
    },
    check([r, b], other) {
      const balls = range(1, r + b);
      const pairs = balls.flatMap((x) => balls.map((y) => [x, y]));
      const distinct = pairs.filter(([x, y]) => x !== y);
      const hits = (list: number[][]) =>
        list.filter(([x, y]) => x <= r && (other ? y > r : y <= r)).length;
      const a = hits(pairs),
        c = hits(distinct),
        comparison = a * distinct.length - c * pairs.length;
      requireCondition(comparison !== 0);
      const first = fraction(a, pairs.length),
        second = fraction(c, distinct.length);
      return proof(
        `다시 넣으면 $${first}$, 넣지 않으면 $${second}$, ${comparison > 0 ? "다시 넣을 때" : "넣지 않을 때"}가 큼`,
        `=${first}$`,
        `=${second}$`,
      );
    },
  }),
  lesson("m2-lesson-c-retry", {
    title: "성공이 적어도 한 번일 때 여러 번 성공을 중복하지 않기",
    difficulty: "응용",
    insight:
      "한 번이라도 성공하는 사건을 반대로 세고 실패가 매번 이어지는 확률에만 곱셈을 적용한다.",
    branches: ["두 번 중 적어도 한 번", "세 번 중 적어도 한 번"],
    prompt:
      "같은 조건에서 한 번 성공할 확률이 $\\frac{1}{@}$인 도전을 $@$번 한다. 각 결과가 서로 영향을 주지 않을 때 적어도 한 번 성공할 확률을 구하고 한 번의 성공 확률을 횟수만큼 더하면 안 되는 이유를 쓰시오.",
    givens: (i, b) => [i + 2, b ? 3 : 2],
    explain([d, t]) {
      const miss = (d - 1) ** t,
        n = d ** t;
      return response(
        `적어도 한 번 성공할 확률 $${fraction(n - miss, n)}$`,
        "각 회의 성공 확률을 더하면 두 번 이상 성공한 결과가 중복된다.",
        mark(
          `반대 사건은 모두 실패하는 것이다. 한 번 실패할 확률은 $1-\\frac{1}{${d}}=\\frac{${d - 1}}{${d}}$이다.`,
          "한 번 실패할 확률만 썼다.",
          "성공과 실패를 나뭇가지로 나누어도 된다.",
          "한 번만 성공을 세었다.",
        ),
        "각 회가 서로 영향을 주지 않아 모두 실패할 확률은 각 실패 확률을 곱해 구한다.",
        mark(
          `모두 실패할 확률은 $${Array.from({ length: t }, () => `\\frac{${d - 1}}{${d}}`).join("\\times")}=\\frac{${miss}}{${n}}$이다.`,
          "곱할 확률만 나열했다.",
          "시행마다 실패에 해당하는 결과 수를 곱해도 된다.",
          "실패 확률을 더했다.",
        ),
        `따라서 $1-\\frac{${miss}}{${n}}=\\frac{${n - miss}}{${n}}=${fraction(n - miss, n)}$이다.`,
      );
    },
    check([d, t]) {
      let success = 0,
        total = 1;
      for (let i = 0; i < t; i++) {
        success = success * d + (total - success);
        total *= d;
      }
      return proof(
        `적어도 한 번 성공할 확률 $${fraction(success, total)}$`,
        ["모두 실패", `=\\frac{${d - 1}}{${d}}$`],
        `=\\frac{${total - success}}{${total}}$`,
      );
    },
  }),
  lesson("m2-lesson-c-one", {
    title: "정확히 한 사람만 성공할 조건",
    difficulty: "심화하",
    insight:
      "한 사람만 성공하는 두 경우는 서로 겹치지 않지만 각 경우 안에서는 다른 사람의 실패가 함께 필요하다.",
    branches: ["두 사람의 성공 가능성이 같음", "두 사람의 성공 가능성이 다름"],
    prompt:
      "두 사람이 한 번씩 시도하고 결과가 서로 영향을 주지 않는다. 민지와 준수의 성공 확률이 각각 $\\frac{1}{@}$, $\\frac{1}{@}$이다. 한 사람만 성공할 확률을 두 경우로 나누어 구하고, 민지만 성공할 확률을 두 배 해도 되는지 근거를 쓰시오.",
    givens: (i, b) => [i + 2, i + (b ? 4 : 2)],
    explain([a, b]) {
      const d = a * b,
        t = b - 1 + a - 1;
      return response(
        `한 사람만 성공할 확률 $${fraction(t, d)}$, 두 배 ${a === b ? "가능" : "불가"}`,
        `민지가 실패할 확률은 $1-\\frac{1}{${a}}=\\frac{${a - 1}}{${a}}$, 준수가 실패할 확률은 $1-\\frac{1}{${b}}=\\frac{${b - 1}}{${b}}$이다.`,
        mark(
          `결과가 서로 영향을 주지 않으므로 민지만 성공할 확률은 $\\frac{1}{${a}}\\times\\frac{${b - 1}}{${b}}=\\frac{${b - 1}}{${d}}$이다.`,
          "준수의 실패만 계산했다.",
          "성공과 실패의 네 조합을 표로 그려도 된다.",
          "민지의 성공만 고려했다.",
        ),
        mark(
          `준수만 성공할 확률은 $\\frac{${a - 1}}{${a}}\\times\\frac{1}{${b}}=\\frac{${a - 1}}{${d}}$이다.`,
          "두 경우를 구별했다.",
          "적어도 한 명일 확률에서 둘 다 성공을 빼도 된다.",
          "둘 다 성공한 경우를 더했다.",
        ),
        `분모가 같고 두 분자가 ${a === b ? "같으므로 민지만 성공할 확률을 두 배 해도 된다" : "다르므로 민지만 성공할 확률을 두 배 하면 안 된다"}.`,
        mark(
          `두 경우는 함께 일어날 수 없어서 더하면 $\\frac{${b - 1}}{${d}}+\\frac{${a - 1}}{${d}}=\\frac{${t}}{${d}}$이다.`,
          "두 경우의 합임을 밝혔다.",
          "전체에서 둘 다 성공과 둘 다 실패를 빼도 된다.",
          "두 경우를 다시 곱했다.",
        ),
        `구하는 확률은 $${fraction(t, d)}$이다.`,
      );
    },
    check([a, b]) {
      const outcomes = range(1, a).flatMap((x) =>
        range(1, b).map((y) => [x === 1, y === 1]),
      );
      const left = outcomes.filter(([x, y]) => x && !y).length,
        right = outcomes.filter(([x, y]) => !x && y).length,
        k = outcomes.filter(([x, y]) => x !== y).length,
        d = outcomes.length;
      return proof(
        `한 사람만 성공할 확률 $${fraction(k, d)}$, 두 배 ${k === 2 * left ? "가능" : "불가"}`,
        `=\\frac{${left}}{${d}}$`,
        `=\\frac{${right}}{${d}}$`,
        [`=\\frac{${k}}{${d}}$`, "함께 일어날 수 없어서"],
      );
    },
  }),
];
