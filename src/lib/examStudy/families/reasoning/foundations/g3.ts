import {
  mark,
  only,
  read,
  requireCondition,
  variants,
  written,
} from "./shared";

const rows = written({
  id: "reasoning-g3-foundation-rows",
  grade: "초3",
  section: "1-3-2 곱셈과 나눗셈의 관계",
  title: "단추 배열로 만든 나눗셈식이 겹치는 까닭",
  difficulty: "기본",
  insight: "한 줄의 개수와 줄 수의 역할을 바꾸어 두 식이 같은지 판단한다.",
  cases: variants((i, square) => {
    const lines = i + 2,
      width = square ? lines : ((i + 3) % 8) + 2;
    const total = lines * width;
    const product = `$${width}\\times${lines}=${total}$`;
    const byLine = `$${total}\\div${lines}=${width}$`;
    const byWidth = `$${total}\\div${width}=${lines}$`;
    const list = square ? byLine : `${byLine}, ${byWidth}`;
    return {
      parameters: { lines, width },
      branch: square ? "same" : "different",
      content: `단추를 한 줄에 $${width}$개씩 $${lines}$줄 놓았다. 전체 단추 수를 곱셈식으로 구하시오. 전체를 줄 수로 나눈 식과 한 줄의 단추 수로 나눈 식을 쓰고, 서로 다른 나눗셈식이 몇 개인지 까닭을 설명하시오.`,
      answer: `곱셈식 ${product}, 나눗셈식 ${list}, 서로 다른 식 ${square ? "한 개" : "두 개"}`,
      steps: [
        `한 줄에 $${width}$개씩 같은 수의 단추가 $${lines}$줄 있다.`,
        `전체 단추 수를 나타내는 곱셈식은 ${product}이다.`,
        `전체를 $${lines}$줄로 똑같이 나누면 한 줄의 개수를 구하는 식은 ${byLine}이다.`,
        `한 줄에 $${width}$개씩 묶으면 줄 수를 구하는 식은 ${byWidth}이다.`,
        square
          ? "줄 수와 한 줄의 개수가 같아 나누는 수와 몫을 바꾸어도 같은 식이다. 따라서 서로 다른 식은 한 개이다."
          : "줄 수와 한 줄의 개수가 달라 두 식의 나누는 수가 다르다. 따라서 서로 다른 식은 두 개이다.",
      ],
      methods: [
        mark(
          `전체를 구하는 ${product}과 줄 수로 나눈 ${byLine}을 연결했다.`,
          "곱셈식과 줄 수로 나눈 식 중 하나만 맞게 썼다.",
          "곱하는 순서를 바꾸어 전체를 구해도 된다.",
          "한 줄의 개수에 줄 수를 더했다.",
        ),
        mark(
          `한 줄의 개수로 나눈 ${byWidth}을 쓰고 나누는 수가 ${square ? "같아 식이 겹치는" : "달라 식이 다른"} 이유를 밝혔다.`,
          "한 줄의 개수로 나눈 식과 두 식의 비교 근거 중 하나만 맞다.",
          "단추 배열에서 가로와 세로의 개수를 짚어 비교해도 된다.",
          "나누어 보는 방법이 둘이면 식도 언제나 서로 다르다고 했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [a, b] = read(
      content,
      /^단추를 한 줄에 \$(\d)\$개씩 \$(\d)\$줄 놓았다\. 전체 단추 수를 곱셈식으로 구하시오\. 전체를 줄 수로 나눈 식과 한 줄의 단추 수로 나눈 식을 쓰고, 서로 다른 나눗셈식이 몇 개인지 까닭을 설명하시오\.$/,
    ).map(Number);
    requireCondition(a > 0 && b > 0);
    let total = 0;
    for (let row = 0; row < b; row++) total += a;
    const divisions = [b, a].map((d) => `$${total}\\div${d}=${total / d}$`);
    const distinct = [...new Set(divisions)];
    return {
      answer: `곱셈식 $${a}\\times${b}=${total}$, 나눗셈식 ${distinct.join(", ")}, 서로 다른 식 ${distinct.length === 1 ? "한 개" : "두 개"}`,
      methods: [[`$${a}\\times${b}=${total}$`, divisions[0]], [divisions[1]]],
    };
  },
});

const legend = written({
  id: "reasoning-g3-foundation-legend",
  grade: "초3",
  section: "2-6-2 그림그래프로 나타내기",
  title: "서로 다른 기준으로 센 별 고치기",
  difficulty: "응용",
  insight:
    "그림 수를 바로 비교할 수 없는 이유를 밝히고 실제 수량을 같은 기준으로 다시 나타낸다.",
  cases: variants((i, split) => {
    const base = 2 + (i % 4),
      red = 5 + i,
      blue = split ? 3 + i : 2 * (3 + i);
    const redUnit = split ? base : 2 * base,
      blueUnit = split ? 2 * base : base;
    const redTotal = red * redUnit,
      blueTotal = blue * blueUnit;
    const actual = `$${blue}\\times${blueUnit}=${blueTotal}$`;
    const stars = blueTotal / redUnit,
      count = `$${blueTotal}\\div${redUnit}=${stars}$`;
    const gap = Math.abs(blueTotal - redTotal);
    const diff = `$${Math.max(redTotal, blueTotal)}-${Math.min(redTotal, blueTotal)}=${gap}$`;
    const winner = blueTotal > redTotal ? "파랑" : "빨강";
    return {
      parameters: { red, redUnit, blue, blueUnit },
      branch: split ? "split" : "combine",
      content: `두 모둠이 모은 빈 병을 그림그래프로 나타내려고 별을 그렸다. 빨강 모둠은 별 하나에 $${redUnit}$병씩 별 $${red}$개, 파랑 모둠은 별 하나에 $${blueUnit}$병씩 별 $${blue}$개를 그렸다. 별 수만 비교하면 안 되는 까닭을 쓰시오. 두 모둠의 실제 병 수를 구하고, 빨강 모둠의 기준으로 파랑 모둠에 그릴 별 수와 어느 모둠이 몇 병 더 모았는지 설명하시오.`,
      answer: `빨강 $${redTotal}$병, 파랑 $${blueTotal}$병, 빨강 기준으로 파랑의 별 $${stars}$개, ${winner} 모둠이 $${gap}$병 더 많다.`,
      steps: [
        "별 하나가 나타내는 병 수가 다르므로 처음 그린 별 수만으로는 병 수를 비교할 수 없다.",
        `빨강 모둠이 모은 병은 $${red}\\times${redUnit}=${redTotal}$병이다.`,
        `파랑 모둠이 모은 병은 ${actual}병이다.`,
        `별 하나가 $${redUnit}$병을 나타내도록 맞추면 파랑 모둠에는 별을 ${count}개 그려야 한다.`,
        `실제 병 수에서 큰 수와 작은 수의 차는 ${diff}이므로 ${winner} 모둠이 $${gap}$병 더 모았다.`,
      ],
      methods: [
        mark(
          `별 하나의 값이 다름을 설명하고 빨강 $${red}\\times${redUnit}=${redTotal}$병, 파랑 ${actual}병을 구했다.`,
          "기준이 다른 점을 짚거나 한 모둠 이상의 실제 병 수를 구했다.",
          "별마다 해당 병 수를 써서 더해도 된다.",
          "별 하나가 나타내는 병 수를 두 모둠에 똑같이 적용했다.",
        ),
        mark(
          `빨강 기준으로 ${count}개를 구하고 실제 병 수의 차 ${diff}을 계산했다.`,
          "기준을 맞춘 별 수와 실제 병 수 차의 계산 중 하나만 맞다.",
          "별 수를 맞춘 다음 별 수의 차에 별 하나의 값을 곱해도 된다.",
          "바꾸기 전 별 수의 차를 병 수의 차로 썼다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [a, r, b, s] = read(
      content,
      /^두 모둠이 모은 빈 병을 그림그래프로 나타내려고 별을 그렸다\. 빨강 모둠은 별 하나에 \$(\d{1,2})\$병씩 별 \$(\d{1,2})\$개, 파랑 모둠은 별 하나에 \$(\d{1,2})\$병씩 별 \$(\d{1,2})\$개를 그렸다\. 별 수만 비교하면 안 되는 까닭을 쓰시오\. 두 모둠의 실제 병 수를 구하고, 빨강 모둠의 기준으로 파랑 모둠에 그릴 별 수와 어느 모둠이 몇 병 더 모았는지 설명하시오\.$/,
    ).map(Number);
    requireCondition(a !== b && Math.min(a, b, r, s) > 0);
    const total = (n: number, k: number) =>
      Array.from({ length: n }, () => k).reduce((v, w) => v + w, 0);
    const left = total(r, a),
      right = total(s, b);
    let needed = 0;
    for (let n = right; n > 0; n -= a) needed++;
    requireCondition(needed * a === right && needed !== r);
    const gap = Math.abs(needed - r) * a;
    const [hi, lo] = needed > r ? [right, left] : [left, right];
    return {
      answer: `빨강 $${left}$병, 파랑 $${right}$병, 빨강 기준으로 파랑의 별 $${needed}$개, ${needed > r ? "파랑" : "빨강"} 모둠이 $${gap}$병 더 많다.`,
      methods: [
        [`$${r}\\times${a}=${left}$`, `$${s}\\times${b}=${right}$`],
        [`$${right}\\div${a}=${needed}$`, `$${hi}-${lo}=${gap}$`],
      ],
    };
  },
});

const digits = written({
  id: "reasoning-g3-foundation-digits",
  grade: "초3",
  section: "1-1-1 받아올림이 없는, 한 번 있는 (세 자리 수)+(세 자리 수)",
  title: "합으로 지워진 두 자리 복원하기",
  difficulty: "심화하",
  insight:
    "합의 일의 자리로 받아올림을 판단한 뒤 그 결과를 십의 자리 조건에 이어 쓴다.",
  cases: variants((i, carry) => {
    const a = 2 + (i % 4),
      b = 1 + (i % 3),
      c = 1 + (i % 3),
      d = carry ? 6 + (i % 4) : 2 + (i % 3);
    const ones = carry ? 5 + (i % 5) : i % 5,
      tens = 1 + ((i + 1) % 4);
    const x = 100 * a + 10 * b + ones,
      y = 100 * c + 10 * tens + d,
      sum = x + y;
    const u = ones + d,
      t = b + tens + Number(carry);
    const upper = `$${d}+9=${d + 9}$`;
    const units = `$${u}-${d}=${ones}$`;
    const ten = `$${t}-${b}${carry ? "-1" : ""}=${tens}$`;
    const check = `$${x}+${y}=${sum}$`;
    return {
      parameters: { a, b, c, d, sum },
      branch: carry ? "carry" : "no-carry",
      content: `세 자리 수 두 개를 더한 합은 $${sum}$이다. 첫째 수는 백의 자리가 $${a}$, 십의 자리가 $${b}$이다. 둘째 수는 백의 자리가 $${c}$, 일의 자리가 $${d}$이다. 일의 자리에서 받아올리는지 밝히고, 빈 두 자리를 어떻게 정했는지 설명한 뒤 두 수를 구하여 합을 확인하시오.`,
      answer: `첫째 수 $${x}$, 둘째 수 $${y}$`,
      steps: [
        `첫째 수의 일의 자리는 $0$부터 $9$까지이므로 두 일의 자리 수의 합은 $${d}$부터 ${upper}까지이다.`,
        `이 범위에서 일의 자리가 $${sum % 10}$인 수는 $${u}$뿐이다. 따라서 십의 자리로 ${carry ? "$1$을 받아올린다" : "받아올리지 않는다"}.`,
        `둘째 수의 일의 자리가 $${d}$이므로 첫째 수의 일의 자리는 ${units}이다.`,
        `백의 자리끼리 더하면 $${a}+${c}=${a + c}$로 합의 백의 자리와 같다. 십의 자리에서 백의 자리로 받아올린 수는 없다.`,
        `합의 십의 자리에서 첫째 수의 십의 자리${carry ? "와 받아올린 $1$을" : "를"} 빼면 둘째 수의 십의 자리는 ${ten}이다.`,
        `첫째 수는 $${x}$, 둘째 수는 $${y}$이고 ${check}으로 주어진 합과 같다.`,
      ],
      methods: [
        mark(
          `일의 자리끼리 더한 수가 $${d}$부터 ${upper}까지임을 이용해 가능한 합 $${u}$와 받아올림 여부를 밝혔다.`,
          "가능한 합의 범위나 받아올림 판단의 근거 중 하나만 맞다.",
          "일의 자리 숫자를 하나씩 넣어도 된다.",
          "합의 일의 자리 숫자만 보고 받아올림 여부를 정했다.",
        ),
        mark(
          `백의 자리도 확인하고 빈 자리를 ${units}, ${ten}으로 찾았다.`,
          "두 자리 중 하나만 근거를 들어 찾았거나 백의 자리 확인만 빠졌다.",
          "한 수를 먼저 완성하고 합에서 빼도 된다.",
          "십의 자리를 구할 때 일의 자리에서 넘어온 수를 잘못 셌다.",
        ),
        mark(
          `복원한 두 수의 자리값을 맞춰 ${check}으로 확인했다.`,
          "두 수를 넣어 합을 확인하는 식은 세웠으나 계산을 마치지 못했다.",
          "합에서 한 수를 뺀 값과 다른 수를 대조해도 된다.",
          "구한 두 수를 원래 합에 대어 보지 않았다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [target, h, t, k, u] = read(
      content,
      /^세 자리 수 두 개를 더한 합은 \$(\d{3})\$이다\. 첫째 수는 백의 자리가 \$(\d)\$, 십의 자리가 \$(\d)\$이다\. 둘째 수는 백의 자리가 \$(\d)\$, 일의 자리가 \$(\d)\$이다\. 일의 자리에서 받아올리는지 밝히고, 빈 두 자리를 어떻게 정했는지 설명한 뒤 두 수를 구하여 합을 확인하시오\.$/,
    ).map(Number);
    const found: number[][] = [];
    for (let x = 0; x < 10; x++)
      for (let y = 0; y < 10; y++) {
        const first = Number(`${h}${t}${x}`),
          second = Number(`${k}${y}${u}`);
        if (first + second === target) found.push([first, second, x, y]);
      }
    const [first, second, x, y] = only(found);
    requireCondition(h > 0 && k > 0 && h + k === Math.floor(target / 100));
    const ten = Number(String(target)[1]);
    return {
      answer: `첫째 수 $${first}$, 둘째 수 $${second}$`,
      methods: [
        [`$${u}+9=${u + 9}$`, `$${u + x}$`],
        [
          `$${u + x}-${u}=${x}$`,
          `$${ten}-${t}${ten > t + y ? "-1" : ""}=${y}$`,
        ],
        [`$${first}+${second}=${target}$`],
      ],
    };
  },
});

export const g3Foundations = [rows, legend, digits];
