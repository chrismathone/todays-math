import { mark, read, requireCondition, variants, written } from "./shared";

const compare = written({
  id: "reasoning-g4-foundation-place",
  grade: "초4",
  section: "1-1-7 수의 크기 비교",
  title: "아래 자리만 보고 고른 큰 수 바로잡기",
  difficulty: "기본",
  insight: "높은 자리부터 처음 달라지는 곳을 찾아 아래 자리의 영향을 설명한다.",
  cases: variants((i, thousands) => {
    const place = thousands ? 1000 : 10000;
    const prefix = thousands ? 23 + i : 2 + i;
    const digit = 1 + (i % 7);
    const lower = (prefix * 10 + digit) * place + place - 12 - i;
    const higher = (prefix * 10 + digit + 1) * place + 20 + i;
    const name = thousands ? "천" : "만";
    const boundary = `$${(prefix * 10 + digit + 1) * place}$`;
    const decide = `$${digit + 1}>${digit}$`;
    return {
      parameters: { lower, higher },
      branch: name,
      content: `두 수 $${lower}$, $${higher}$ 가운데 끝 세 자리만 보고 첫째 수가 더 크다고 하였다. 높은 자리부터 비교하여 처음 달라지는 자리와 그 자리의 두 숫자를 쓰시오. 아래 자리가 모두 $9$여도 첫째 수가 더 클 수 없는 까닭을 설명하고 큰 수를 쓰시오.`,
      answer: `$${higher}$`,
      steps: [
        `두 수 모두 여섯 자리 수이고 왼쪽에서 같은 부분은 $${prefix}$이다.`,
        `처음 다른 곳은 ${name}의 자리이다. 둘째 수와 첫째 수의 이 자리 숫자를 비교하면 ${decide}이다.`,
        `첫째 수에서 ${name}의 자리보다 아래를 모두 $9$로 채워도 $${(prefix * 10 + digit + 1) * place - 1}$이다.`,
        `둘째 수에서는 그 아래를 모두 $0$으로 바꾸어도 ${boundary}이다.`,
        `첫째 수를 가장 크게 바꾸어도 둘째 수의 가장 작은 값에 못 미치므로 큰 수는 $${higher}$이다.`,
      ],
      methods: [
        mark(
          `처음 다른 ${name}의 자리를 찾아 둘째 수부터 ${decide}로 비교했다.`,
          "처음 다른 자리 또는 그 자리의 숫자 비교 중 하나만 맞다.",
          "자릿값 표에서 같은 부분을 가린 뒤 비교해도 된다.",
          "끝 세 자리부터 비교했다.",
        ),
        mark(
          `아래 자리만 바꾼 첫째 수가 가질 수 있는 가장 큰 값 $${(prefix * 10 + digit + 1) * place - 1}$과 둘째 수가 가질 수 있는 가장 작은 값 ${boundary}을 비교했다.`,
          "아래 자리를 모두 바꾼 한쪽의 한계만 구했다.",
          "한 자리의 차이가 아래 자릿값을 모두 합친 것보다 큼을 보여도 된다.",
          "아래 자리에서 윗자리 한 단위만큼 채울 수 있다고 했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [a, b] = read(
      content,
      /^두 수 \$(\d{6})\$, \$(\d{6})\$ 가운데 끝 세 자리만 보고 첫째 수가 더 크다고 하였다\. 높은 자리부터 비교하여 처음 달라지는 자리와 그 자리의 두 숫자를 쓰시오\. 아래 자리가 모두 \$9\$여도 첫째 수가 더 클 수 없는 까닭을 설명하고 큰 수를 쓰시오\.$/,
    );
    const p = [...a].findIndex((x, j) => x !== b[j]);
    requireCondition(
      (p === 1 || p === 2) && a < b && a.slice(-3) > b.slice(-3),
    );
    return {
      answer: `$${b}$`,
      methods: [
        [p === 1 ? "만의 자리" : "천의 자리", `$${b[p]}>${a[p]}$`],
        [
          `$${a.slice(0, p + 1).padEnd(6, "9")}$`,
          `$${b.slice(0, p + 1).padEnd(6, "0")}$`,
        ],
      ],
    };
  },
});

const strip = written({
  id: "reasoning-g4-foundation-strip",
  grade: "초4",
  section: "2-1-2 진분수의 뺄셈",
  title: "처음 더 길었던 색 테이프가 더 많이 남을까",
  difficulty: "응용",
  insight: "같은 길이를 한 칸으로 보고 서로 다르게 잘라 낸 두 길이를 비교한다.",
  cases: variants((i, reverse) => {
    const d = 11 + i,
      red = 9 + i,
      blue = 7 + i,
      usedBlue = 2 + (i % 3);
    const usedRed = usedBlue + (reverse ? 4 : 1);
    const r = red - usedRed,
      b = blue - usedBlue;
    const f = (n: number) => `$\\frac{${n}}{${d}}$`;
    const redEq = `$${red}-${usedRed}=${r}$`,
      blueEq = `$${blue}-${usedBlue}=${b}$`;
    const diff = `$${Math.max(r, b)}-${Math.min(r, b)}=${Math.abs(r - b)}$`;
    const color = reverse ? "파란색" : "빨간색";
    return {
      parameters: { d, red, blue, usedRed, usedBlue },
      branch: reverse ? "reversed" : "kept",
      content: `빨간색과 파란색 테이프는 한 롤의 길이가 같다. 한 롤을 똑같이 $${d}$칸으로 나누었다. 빨간색은 한 롤의 ${f(red)}만큼에서 한 롤의 ${f(usedRed)}만큼을, 파란색은 한 롤의 ${f(blue)}만큼에서 한 롤의 ${f(usedBlue)}만큼을 잘라 냈다. 두 색이 각각 한 롤의 얼마만큼 남았는지 구하시오. 처음 더 길었던 빨간색이 더 많이 남았는지 같은 크기의 칸으로 설명하고, 더 많이 남은 색과 그 차를 분수로 쓰시오.`,
      answer: `빨간색은 한 롤의 ${f(r)}, 파란색은 한 롤의 ${f(b)}, 차는 ${f(Math.abs(r - b))}이며 ${color}이 더 남음`,
      steps: [
        `두 롤의 길이가 같고 한 칸도 모두 한 롤의 ${f(1)}이므로 칸 수끼리 뺄 수 있다.`,
        `빨간색은 ${redEq}칸, 곧 한 롤의 ${f(r)}만큼 남았다.`,
        `파란색은 ${blueEq}칸, 곧 한 롤의 ${f(b)}만큼 남았다.`,
        `남은 칸을 비교하면 ${color}이 더 많다. 처음의 길이뿐 아니라 잘라 낸 길이도 다르기 때문이다.`,
        `차는 ${diff}칸이므로 ${color}이 한 롤의 ${f(Math.abs(r - b))}만큼 더 남았다.`,
      ],
      methods: [
        mark(
          `한 칸의 크기를 유지해 빨간색 ${redEq}칸을 ${f(r)}, 파란색 ${blueEq}칸을 ${f(b)}로 나타냈다.`,
          "한 색의 남은 양만 맞거나 양쪽의 칸 수만 바르게 구했다.",
          "분모를 그대로 두고 각 색의 분자끼리 빼도 된다.",
          "분모도 함께 뺐다.",
        ),
        mark(
          `같은 크기의 칸 수를 비교하고 큰 쪽에서 작은 쪽을 빼서 ${diff}칸을 얻었다.`,
          "같은 단위로 비교했으나 차를 계산하지 못했다.",
          "처음 길이의 차와 잘라 낸 길이의 차를 비교해도 된다.",
          "처음 더 길었던 테이프가 언제나 더 많이 남는다고 했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [d, a, p, x, q, b, r, y, s] = read(
      content,
      /^빨간색과 파란색 테이프는 한 롤의 길이가 같다\. 한 롤을 똑같이 \$(\d{2})\$칸으로 나누었다\. 빨간색은 한 롤의 \$\\frac\{(\d{1,2})\}\{(\d{2})\}\$만큼에서 한 롤의 \$\\frac\{(\d{1,2})\}\{(\d{2})\}\$만큼을, 파란색은 한 롤의 \$\\frac\{(\d{1,2})\}\{(\d{2})\}\$만큼에서 한 롤의 \$\\frac\{(\d{1,2})\}\{(\d{2})\}\$만큼을 잘라 냈다\. 두 색이 각각 한 롤의 얼마만큼 남았는지 구하시오\. 처음 더 길었던 빨간색이 더 많이 남았는지 같은 크기의 칸으로 설명하고, 더 많이 남은 색과 그 차를 분수로 쓰시오\.$/,
    ).map(Number);
    requireCondition(
      [p, q, r, s].every((n) => n === d) &&
        d > a &&
        a > b &&
        a > x &&
        b > y &&
        x > 0 &&
        y > 0,
    );
    const left = Array(a).slice(x).length,
      right = Array(b).slice(y).length;
    const [lo, hi] = [left, right].sort((m, n) => m - n);
    requireCondition(lo < hi);
    const gap = Array(hi).slice(lo).length;
    return {
      answer: `빨간색은 한 롤의 $\\frac{${left}}{${d}}$, 파란색은 한 롤의 $\\frac{${right}}{${d}}$, 차는 $\\frac{${gap}}{${d}}$이며 ${left > right ? "빨간색" : "파란색"}이 더 남음`,
      methods: [
        [
          `$${a}-${x}=${left}$`,
          `$\\frac{${left}}{${d}}$`,
          `$${b}-${y}=${right}$`,
          `$\\frac{${right}}{${d}}$`,
        ],
        [`$${hi}-${lo}=${gap}$`],
      ],
    };
  },
});

const boxes = written({
  id: "reasoning-g4-foundation-boxes",
  grade: "초4",
  section: "1-3-7 나눗셈의 어림셈",
  title: "어림한 상자 수를 고치고 최대임을 보이기",
  difficulty: "심화하",
  insight:
    "어림값과 실제 몫을 구별하고 바로 다음 상자를 채울 수 없는 까닭까지 보인다.",
  cases: variants((i, tooHigh) => {
    const capacity = tooHigh ? 33 + (i % 2) : 46 + (i % 2);
    const boxes = 11 + i,
      remainder = tooHigh ? 2 + i : capacity - 3 - i;
    const amount = boxes * capacity + remainder;
    const guess = boxes + (tooHigh ? 1 : -1);
    const estimate = `$${capacity}\\times${guess}=${guess * capacity}$`;
    const enough = `$${capacity}\\times${boxes}=${boxes * capacity}$`;
    const next = `$${capacity}\\times${boxes + 1}=${(boxes + 1) * capacity}$`;
    const rest = `$${amount}-${boxes * capacity}=${remainder}$`;
    return {
      parameters: { capacity, amount, guess },
      branch: tooHigh ? "too-many" : "too-few",
      content: `색연필 $${amount}$자루를 한 상자에 $${capacity}$자루씩 가득 담는다. 민재는 $${guess}$상자를 채울 수 있을 것으로 어림했다. 어림한 수가 최대 상자 수보다 큰지 작은지 곱셈으로 판단하시오. 가득 채울 수 있는 상자 수와 남는 자루 수를 구하고, 한 상자 더 채우지 못하는 이유를 보이시오.`,
      answer: `$${boxes}$상자, $${remainder}$자루`,
      steps: [
        `어림한 $${guess}$상자를 채우려면 ${estimate}자루가 필요하다.`,
        tooHigh
          ? `필요한 수가 $${amount}$자루보다 많아 어림값이 크다. 한 상자를 줄여 확인한다.`
          : `그렇게 담고도 $${amount}-${guess * capacity}=${amount - guess * capacity}$자루가 남는다. 한 상자를 더 채울 수 있어 어림값이 작다.`,
        `$${boxes}$상자에는 ${enough}자루가 들어가므로 실제로 채울 수 있다.`,
        `남는 색연필은 ${rest}자루이다.`,
        `$${boxes + 1}$상자에는 ${next}자루가 필요해 가진 수를 넘는다. 따라서 최대 $${boxes}$상자이다.`,
      ],
      methods: [
        mark(
          `어림값에 필요한 수 ${estimate}을 구하고 어림한 상자 수가 ${tooHigh ? "큰" : "작은"} 이유를 밝혔다.`,
          "어림값의 곱만 확인했거나 올바른 비교 방법만 제시했다.",
          "어림한 만큼 담은 뒤 부족한 양이나 더 담을 수 있는 양을 따져도 된다.",
          "어림한 값을 실제 몫으로 확정했다.",
        ),
        mark(
          `다시 잡은 상자 수로 ${enough}, ${rest}을 차례로 계산했다.`,
          "조정한 곱과 남는 수 중 한 가지만 계산했다.",
          "세로셈으로 몫과 나머지를 구하고 곱셈으로 확인해도 된다.",
          "상자 수만 고치고 나머지는 처음 값을 썼다.",
        ),
        mark(
          `한 상자 더 채우는 데 필요한 ${next}자루가 가진 수를 넘는다고 밝혔다.`,
          "다음 상자 수를 시험했으나 비교를 마치지 못했다.",
          "남은 자루 수가 한 상자에 필요한 수보다 작음을 보여도 된다.",
          "상자를 채울 수 있다는 사실만으로 최대라고 했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [n, k, g] = read(
      content,
      /^색연필 \$(\d{3})\$자루를 한 상자에 \$(\d{2})\$자루씩 가득 담는다\. 민재는 \$(\d{2})\$상자를 채울 수 있을 것으로 어림했다\. 어림한 수가 최대 상자 수보다 큰지 작은지 곱셈으로 판단하시오\. 가득 채울 수 있는 상자 수와 남는 자루 수를 구하고, 한 상자 더 채우지 못하는 이유를 보이시오\.$/,
    ).map(Number);
    requireCondition(k > 0);
    let r = n,
      b = 0;
    while (r >= k) {
      r -= k;
      b++;
    }
    requireCondition(Math.abs(g - b) === 1);
    const filled = n - r;
    return {
      answer: `$${b}$상자, $${r}$자루`,
      methods: [
        [`$${k}\\times${g}=${filled + (g - b) * k}$`],
        [`$${k}\\times${b}=${filled}$`, `$${n}-${filled}=${r}$`],
        [`$${k}\\times${b + 1}=${filled + k}$`],
      ],
    };
  },
});

export const g4Foundations = [compare, strip, boxes];
