import {
  mark,
  only,
  read,
  requireCondition,
  variants,
  written,
} from "./shared";

const change = written({
  id: "reasoning-m1-foundation-change",
  grade: "중1",
  section: "유리수의 덧셈과 뺄셈",
  title: "음수에서 출발한 점수의 변화 방향",
  difficulty: "기본",
  insight:
    "나중 점수의 부호와 변화량의 부호를 구별하고 처음 점수에 더해 확인한다.",
  cases: variants((i, down) => {
    const start = -(i + 2),
      end = down ? start - i - 1 : i % 2 ? -1 : 3 + i,
      delta = end - start;
    const calc = `$${end}-(${start})=${end}+${-start}=${delta}$`;
    const check = `$${start}+${down ? `(${delta})` : delta}=${end}$`;
    return {
      parameters: { start, end },
      branch: down ? "decrease" : "increase",
      content: `게임 점수가 $${start}$점에서 $${end}$점으로 바뀌었다. 변화량은 나중 점수에서 처음 점수를 뺀 값이다. 처음 점수의 부호를 빼먹고 $${end}-${-start}$로 계산한 풀이에서 무엇이 잘못되었는지 설명하시오. 바른 변화량과 증가·감소 중 어느 쪽인지 구하고 처음 점수에 더해 확인하시오.`,
      answer: `변화량 $${delta}$점, ${down ? "감소" : "증가"}`,
      steps: [
        `처음 점수는 $${start}$점이다. 빼야 할 수의 부호까지 보아야 한다.`,
        `어떤 수를 빼는 것은 그 수와 부호가 반대인 수를 더하는 것과 같다. 따라서 $${start}$을 빼면 $${-start}$을 더하게 된다.`,
        `바른 변화량은 ${calc}이다.`,
        down
          ? `나중 점수의 절댓값이 더 커서 합은 음수이다. 점수는 $${-delta}$점 감소했다.`
          : end < 0
            ? `나중 점수도 음수이지만 처음보다 크다. 변화량이 양수이므로 점수는 $${delta}$점 증가했다.`
            : `두 양수를 더한 변화량은 양수이므로 점수는 $${delta}$점 증가했다.`,
        `처음 점수에 변화량을 더하면 ${check}으로 나중 점수와 일치한다.`,
      ],
      methods: [
        mark(
          `음수를 빼는 것과 양수를 더하는 것의 관계를 설명하고 ${calc}을 구했다.`,
          "바른 뺄셈식을 쓰거나 부호를 바꾸는 이유만 밝혔다.",
          "수직선에서 처음 위치를 기준으로 방향과 칸 수를 세어도 된다.",
          "음수를 뺄 때 뺄셈 기호만 남겼다.",
        ),
        mark(
          `변화량의 부호로 ${down ? "감소" : "증가"}를 판단하고 ${check}으로 확인했다.`,
          "방향을 판단하는 근거나 처음 점수에 더한 확인 중 하나만 맞다.",
          "나중 점수에서 변화량을 빼 처음 점수를 확인해도 된다.",
          "나중 점수의 부호만으로 방향을 정했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [start, end, a, b] = read(
      content,
      /^게임 점수가 \$(-\d{1,2})\$점에서 \$(-?\d{1,2})\$점으로 바뀌었다\. 변화량은 나중 점수에서 처음 점수를 뺀 값이다\. 처음 점수의 부호를 빼먹고 \$(-?\d{1,2})-(\d{1,2})\$(?:으)?로 계산한 풀이에서 무엇이 잘못되었는지 설명하시오\. 바른 변화량과 증가·감소 중 어느 쪽인지 구하고 처음 점수에 더해 확인하시오\.$/,
    ).map(Number);
    requireCondition(start < 0 && end === a && start === -b && end !== start);
    const move = only(
      Array.from({ length: 399 }, (_, i) => i - 199).filter(
        (n) => start + n === end,
      ),
    );
    const direction = end < start ? "감소" : "증가";
    return {
      answer: `변화량 $${move}$점, ${direction}`,
      methods: [
        [`$${end}-(${start})=${end}+${b}=${move}$`],
        [direction, `$${start}+${move < 0 ? `(${move})` : move}=${end}$`],
      ],
    };
  },
});

const points = written({
  id: "reasoning-m1-foundation-points",
  grade: "중1",
  section: "정비례 관계 y=ax의 그래프",
  title: "정비례 그래프에서 잘못 옮긴 한 점 찾기",
  difficulty: "응용",
  insight:
    "세 점 가운데 두 점이 결정하는 같은 비를 찾아 잘못 적힌 세로 좌표만 복원한다.",
  cases: variants((i, negative) => {
    const k = (i + 2) * (negative ? -1 : 1),
      xs = [2 + (i % 3), 5 + (i % 2), -(2 + (i % 4))];
    const bad = (i + Number(negative)) % 3,
      ys = xs.map((x, j) => k * x + (bad === j ? 1 : 0));
    const [p, q] = xs.map((_, j) => j).filter((j) => j !== bad);
    const ratio = (j: number) => `$\\frac{${ys[j]}}{${xs[j]}}=${k}$`;
    const formula = `$y=${k}x$`;
    const predict = `$${k}\\times${xs[bad] < 0 ? `(${xs[bad]})` : xs[bad]}=${k * xs[bad]}$`;
    const fixed = `$(${xs[bad]},${k * xs[bad]})$`;
    return {
      parameters: { xs, ys },
      branch: negative ? "negative" : "positive",
      content: `같은 정비례 그래프 위의 세 점을 차례로 ${xs.map((x, j) => `$(${x},${ys[j]})$`).join(", ")}로 옮겨 적었는데 한 점의 $y$좌표만 잘못되었다. 두 점에서 같은 비가 나오는 까닭과 그 값을 보이시오. 정비례 관계식을 구하고, 잘못 옮긴 점을 찾아 바르게 고친 좌표와 다른 점을 고칠 수 없는 까닭을 쓰시오.`,
      answer: `${formula}, $${bad + 1}$번째 점을 ${fixed}으로 고친다.`,
      steps: [
        "정비례 관계식은 $y=ax$이다. 세 점의 $x$좌표가 모두 영이 아니므로 바르게 적은 두 점에서는 $y$를 $x$로 나눈 값이 같은 $a$가 된다.",
        `$${p + 1}$번째 점에서는 ${ratio(p)}이고 $${q + 1}$번째 점에서는 ${ratio(q)}이다.`,
        `따라서 두 점에 맞는 관계식은 ${formula}이다.`,
        `$${bad + 1}$번째 점의 $x$좌표를 넣으면 ${predict}이다. 기록한 $${ys[bad]}$과 다르므로 이 점은 ${fixed}으로 고쳐야 한다.`,
        "다른 점을 고치면 비가 서로 다른 두 점이 그대로 남는다. 그러므로 고칠 점은 하나뿐이다.",
      ],
      methods: [
        mark(
          `정비례에서 비가 같은 이유와 ${ratio(p)}, ${ratio(q)}을 근거로 ${formula}을 세웠다.`,
          "비가 일정함을 설명하거나 한 점의 비만 바르게 구했다.",
          "두 점의 좌표를 같은 수만큼 곱하거나 나누어 관계를 확인해도 된다.",
          "모든 점에서 두 좌표의 차가 같다고 보았다.",
        ),
        mark(
          `나머지 점에서 ${predict}임을 보이고 다른 점을 고치면 서로 다른 비가 남는다고 설명했다.`,
          "고쳐야 할 세로 좌표를 계산하거나 다른 선택을 배제할 근거만 보였다.",
          "세 쌍을 모두 비교해 한 쌍만 정비례함을 보여도 된다.",
          "주어진 가로 좌표까지 바꾸었다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [a, b, c, d, e, f] = read(
      content,
      /^같은 정비례 그래프 위의 세 점을 차례로 \$\((-?\d+),(-?\d+)\)\$, \$\((-?\d+),(-?\d+)\)\$, \$\((-?\d+),(-?\d+)\)\$(?:으)?로 옮겨 적었는데 한 점의 \$y\$좌표만 잘못되었다\. 두 점에서 같은 비가 나오는 까닭과 그 값을 보이시오\. 정비례 관계식을 구하고, 잘못 옮긴 점을 찾아 바르게 고친 좌표와 다른 점을 고칠 수 없는 까닭을 쓰시오\.$/,
    ).map(Number);
    const x = [a, c, e],
      y = [b, d, f];
    requireCondition(x.every((v) => v !== 0) && new Set(x).size === 3);
    const [i, j] = only(
      [
        [0, 1],
        [0, 2],
        [1, 2],
      ].filter(([u, v]) => x[u] * y[v] === x[v] * y[u]),
    );
    const t = 3 - i - j,
      coefficient = y[j] / x[j],
      correct = (x[t] * y[i]) / x[i];
    requireCondition(
      Number.isSafeInteger(coefficient) &&
        coefficient !== 0 &&
        Number.isSafeInteger(correct),
    );
    const formula = `$y=${coefficient}x$`;
    return {
      answer: `${formula}, $${t + 1}$번째 점을 $(${x[t]},${correct})$으로 고친다.`,
      methods: [
        [
          `$\\frac{${y[i]}}{${x[i]}}=${coefficient}$`,
          `$\\frac{${y[j]}}{${x[j]}}=${coefficient}$`,
          formula,
        ],
        [`$${coefficient}\\times${x[t] < 0 ? `(${x[t]})` : x[t]}=${correct}$`],
      ],
    };
  },
});

const angles = written({
  id: "reasoning-m1-foundation-angles",
  grade: "중1",
  section: "다각형의 내각과 외각",
  title: "각의 합으로 원래 변의 수와 바뀐 변의 수 찾기",
  difficulty: "심화하",
  insight:
    "내각의 합과 외각의 합의 차를 풀고 한 외각의 변화와 변의 수의 관계를 연결한다.",
  cases: variants((i, twice) => {
    const sides = [6, 8, 10, 12, 18, 20, 24, 30][i],
      sum = (sides - 2) * 180,
      gap = sum - 360;
    const angle = 360 / sides,
      after = twice ? 2 * angle : angle / 2,
      next = 360 / after;
    const total = `$${gap}+360=${sum}$`,
      count = `$${sum}\\div180+2=${sides}$`;
    const before = `$360\\div${sides}=${angle}$`,
      later = `$${angle}${twice ? "\\times" : "\\div"}2=${after}$`;
    const check = `$${after}\\times${next}=360$`;
    return {
      parameters: { gap, twice },
      branch: twice ? "double" : "half",
      content: `첫 번째 정다각형의 내각의 합은 외각의 합보다 $${gap}^\\circ$ 크다. 두 번째 정다각형의 한 외각은 첫 번째 정다각형의 한 외각의 ${twice ? "두 배" : "절반"}이다. 각의 합을 이용해 첫 번째 도형의 변의 수를 구하고, 두 도형의 한 외각을 각각 구하시오. 두 번째 도형의 변의 수를 밝히고 외각의 합으로 확인하시오.`,
      answer: `변의 수는 차례로 $${sides}$개, $${next}$개이고 한 외각은 각각 $${angle}^\\circ$, $${after}^\\circ$이다.`,
      steps: [
        `각의 크기를 도 단위로 계산한다. 외각의 합은 $360^\\circ$이므로 첫 번째 도형의 내각의 합은 ${total}이다.`,
        `한 꼭짓점에서 대각선을 모두 그으면 삼각형의 수는 변의 수보다 두 개 적다. 삼각형의 내각의 합은 $180^\\circ$이므로 위에서 구한 합을 $180$으로 나누고 $2$를 더하면 변의 수는 ${count}개이다.`,
        `정다각형에서는 내각의 크기가 모두 같고 각 내각과 이웃한 외각의 합은 $180^\\circ$이다. 외각의 크기도 모두 같으므로 첫 번째 도형의 한 외각은 ${before}이다.`,
        `두 번째 도형의 한 외각은 ${later}이다.`,
        `외각의 합을 한 외각으로 나누면 두 번째 도형의 변의 수는 $360\\div${after}=${next}$개이다.`,
        `다시 곱하면 ${check}이므로 외각의 합과 일치한다.`,
      ],
      methods: [
        mark(
          `내각의 합 ${total}과 삼각형의 수를 이용해 변의 수 ${count}를 구했다.`,
          "내각의 합 또는 변의 수와 삼각형 수의 관계만 바르게 구했다.",
          "내각의 합을 변의 수에 대한 식으로 놓고 풀어도 된다.",
          "삼각형 수를 변의 수로 보았다.",
        ),
        mark(
          `외각이 같은 이유를 쓰고 두 외각 ${before}, ${later}을 구했다.`,
          "첫 번째 외각 또는 주어진 배수 관계만 바르게 적용했다.",
          "한 내각을 먼저 구해 일직선이 되는 각에서 빼도 된다.",
          "외각 하나의 크기와 외각 전체의 합을 혼동했다.",
        ),
        mark(
          `$360\\div${after}=${next}$로 구한 변의 수를 ${check}으로 확인했다.`,
          "변의 수를 구하는 식과 외각의 합 확인 중 한 가지만 맞다.",
          "외각의 합이 일정해 변의 수와 한 외각이 반비례함을 써도 된다.",
          "한 외각이 커지면 변의 수도 늘어난다고 했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [amount, kind] = read(
      content,
      /^첫 번째 정다각형의 내각의 합은 외각의 합보다 \$(\d{1,5})\^\\circ\$ 크다\. 두 번째 정다각형의 한 외각은 첫 번째 정다각형의 한 외각의 (두 배|절반)이다\. 각의 합을 이용해 첫 번째 도형의 변의 수를 구하고, 두 도형의 한 외각을 각각 구하시오\. 두 번째 도형의 변의 수를 밝히고 외각의 합으로 확인하시오\.$/,
    );
    const options = Array.from({ length: 120 }, (_, i) => i + 3);
    const n = only(options.filter((k) => 180 * k - 360 - 360 === +amount));
    const m = only(
      options.filter((k) => (kind === "두 배" ? 2 * k === n : k === 2 * n)),
    );
    const s = 180 * n - 360,
      a = 360 / n,
      b = 360 / m;
    return {
      answer: `변의 수는 차례로 $${n}$개, $${m}$개이고 한 외각은 각각 $${a}^\\circ$, $${b}^\\circ$이다.`,
      methods: [
        [`$${amount}+360=${s}$`, `$${s}\\div180+2=${n}$`],
        [
          `$360\\div${n}=${a}$`,
          `$${a}${kind === "두 배" ? "\\times" : "\\div"}2=${b}$`,
        ],
        [`$360\\div${b}=${m}$`, `$${b}\\times${m}=360$`],
      ],
    };
  },
});
export const m1Foundations = [change, points, angles];
