import {
  mark,
  only,
  read,
  requireCondition,
  variants,
  written,
} from "./shared";

const range = written({
  id: "reasoning-g5-foundation-range",
  grade: "초5",
  section: "2-1-1 이상과 이하 알아보기",
  title: "두 체험의 키 조건을 함께 만족하는 기록",
  difficulty: "기본",
  insight: "이상과 이하에 경계가 포함됨을 이용해 두 조건의 공통 범위를 찾는다.",
  cases: variants((i, touch) => {
    const a = 112 + i * 3,
      c = a + 4 + (i % 3),
      b = c + (touch ? 0 : 2 + (i % 4)),
      d = b + 5;
    const lower = `$${c}>${a}$`,
      upper = `$${b}<${d}$`;
    const count = `$${b}-${c}+1=${b - c + 1}$`;
    const span = touch ? `$${c}$만 가능` : `$${c}$ 이상 $${b}$ 이하`;
    return {
      parameters: { a, b, c, d },
      branch: touch ? "endpoint" : "interval",
      content: `체험 신청서에 키를 센티미터 단위의 자연수로 적는다. 숲 체험은 $${a}$ 이상 $${b}$ 이하, 물 체험은 $${c}$ 이상 $${d}$ 이하일 때 신청할 수 있다. 둘 다 신청할 수 있는 가장 작은 수와 가장 큰 수를 골라 그 까닭을 설명하고, 양 끝의 수가 포함되는지 따져 가능한 수가 몇 개인지 쓰시오.`,
      answer: `${span}, $${b - c + 1}$개`,
      steps: [
        `두 체험에서 요구하는 가장 작은 수를 비교하면 ${lower}이다. 둘 다 신청하려면 적어도 $${c}$이어야 한다.`,
        `허용하는 가장 큰 수를 비교하면 ${upper}이다. 따라서 $${b}$보다 커서는 안 된다.`,
        "이상과 이하는 기준이 되는 수 자체를 포함한다.",
        touch
          ? `가장 작은 수와 가장 큰 수가 모두 $${c}$이므로 이 수를 한 번만 센다.`
          : `$${c}$부터 $${b}$까지 빠짐없이 세면 된다. 두 끝의 차에 시작하는 수 한 개를 더한다.`,
        `따라서 가능한 수는 ${count}개이다.`,
      ],
      methods: [
        mark(
          `${lower}와 ${upper}을 비교해 두 조건이 겹치는 양 끝을 골랐다.`,
          "한쪽 경계만 근거를 들어 골랐다.",
          "두 범위를 수직선에 표시해 겹치는 곳을 찾아도 된다.",
          "두 범위를 합쳐 가장 넓은 구간을 골랐다.",
        ),
        mark(
          `경계도 포함하고 같은 수는 한 번만 세어 ${count}개임을 보였다.`,
          "경계의 포함 여부를 설명했으나 개수 계산을 마치지 못했다.",
          "가능한 자연수를 겹치지 않게 모두 써서 세어도 된다.",
          "두 끝의 차만 개수로 썼다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [a, b, c, d] = read(
      content,
      /^체험 신청서에 키를 센티미터 단위의 자연수로 적는다\. 숲 체험은 \$(\d{3})\$ 이상 \$(\d{3})\$ 이하, 물 체험은 \$(\d{3})\$ 이상 \$(\d{3})\$ 이하일 때 신청할 수 있다\. 둘 다 신청할 수 있는 가장 작은 수와 가장 큰 수를 골라 그 까닭을 설명하고, 양 끝의 수가 포함되는지 따져 가능한 수가 몇 개인지 쓰시오\.$/,
    ).map(Number);
    const common: number[] = [];
    for (let x = 1; x <= 999; x++)
      if (a <= x && x <= b && c <= x && x <= d) common.push(x);
    requireCondition(c > a && d > b && common.length > 0);
    const first = common[0],
      last = common[common.length - 1];
    const span =
      common.length === 1
        ? `$${first}$만 가능`
        : `$${first}$ 이상 $${last}$ 이하`;
    return {
      answer: `${span}, $${common.length}$개`,
      methods: [
        [`$${first}>${a}$`, `$${last}<${d}$`],
        [`$${last}-${first}+1=${common.length}$`],
      ],
    };
  },
});

const average = written({
  id: "reasoning-g5-foundation-mean",
  grade: "초5",
  section: "2-6-1 평균 알아보기",
  title: "이용자 수가 영인 날과 휴관일 구별하기",
  difficulty: "응용",
  insight:
    "합계가 같아도 평균에 포함하는 날이 달라지면 결과가 달라짐을 설명한다.",
  cases: variants((i, open) => {
    const scale = 3 + i,
      first = 4 * scale - 2,
      second = 3 * scale,
      third = 5 * scale + 2;
    const total = first + second + third;
    const days = open ? 4 : 3,
      wrongDays = 7 - days;
    const sum = `$${first}+${second}+${third}=${total}$`;
    const mean = `$${total}\\div${days}=${total / days}$`;
    const wrong = `$${total}\\div${wrongDays}=${total / wrongDays}$`;
    return {
      parameters: { first, second, third, open },
      branch: open ? "empty" : "closed",
      content: `작은 도서관이 문을 연 첫 사흘의 이용자 수는 차례로 $${first}$명, $${second}$명, $${third}$명이다. 넷째 날은 ${open ? "문을 열었지만 이용자가 없었다" : "휴관했다"}. 한 학생은 네 날 중 문을 연 날의 하루 평균 이용자 수를 $${total / wrongDays}$명이라고 했다. 넷째 날을 어떻게 처리해야 하는지 설명하고, 학생이 합계는 맞게 구했지만 며칠로 잘못 나누었는지 밝혀 평균을 바로잡으시오.`,
      answer: `$${wrongDays}$일로 나눈 것을 $${days}$일로 고치면 하루 평균 $${total / days}$명`,
      steps: [
        open
          ? "넷째 날은 문을 연 날이다. 이용자 수가 $0$명이어도 평균을 구할 날에 포함한다."
          : "휴관일은 문을 열지 않았으므로 평균을 구할 날에서 제외한다. 문을 열고도 이용자가 없는 날과 다르다.",
        `첫 사흘의 합은 ${sum}명이다.`,
        `넷째 날에 더할 이용자가 없으므로 전체 이용자 수도 $${total}$명이다.`,
        `${wrong}이므로 학생은 $${wrongDays}$일로 나누었다. ${open ? "넷째 날이 빠졌다" : "휴관일까지 넣었다"}.`,
        `문을 연 날은 $${days}$일이므로 하루 평균은 ${mean}명이다.`,
      ],
      methods: [
        mark(
          `넷째 날을 ${open ? "포함" : "제외"}해야 하는 근거를 쓰고 합계 ${sum}명을 구했다.`,
          "넷째 날을 처리하는 근거나 올바른 합계 중 하나만 제시했다.",
          "날별로 문을 열었는지와 이용자 수를 표로 나누어도 된다.",
          "휴관한 날과 문을 열었지만 이용자가 없는 날을 같게 보았다.",
        ),
        mark(
          `학생의 계산 ${wrong}과 바르게 고친 ${mean}을 구분했다.`,
          "학생이 나눈 날수를 찾거나 올바른 평균식을 세웠다.",
          "학생이 구한 평균에 날수를 곱하여 합계와 비교해도 된다.",
          "합은 그대로인데도 나누는 날수를 바꾸지 않았다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [p, q, r, status, reported] = read(
      content,
      /^작은 도서관이 문을 연 첫 사흘의 이용자 수는 차례로 \$(\d{1,2})\$명, \$(\d{1,2})\$명, \$(\d{1,2})\$명이다\. 넷째 날은 (문을 열었지만 이용자가 없었다|휴관했다)\. 한 학생은 네 날 중 문을 연 날의 하루 평균 이용자 수를 \$(\d{1,2})\$명이라고 했다\. 넷째 날을 어떻게 처리해야 하는지 설명하고, 학생이 합계는 맞게 구했지만 며칠로 잘못 나누었는지 밝혀 평균을 바로잡으시오\.$/,
    );
    const visits = [+p, +q, +r];
    if (status !== "휴관했다") visits.push(0);
    const n = visits.length,
      total = visits.reduce((a, b) => a + b, 0);
    const incorrect = only(
      [3, 4].filter((k) => k !== n && k * Number(reported) === total),
    );
    const avg = only(
      Array.from({ length: 100 }, (_, i) => i).filter(
        (x) => visits.reduce((sum, v) => sum + v - x, 0) === 0,
      ),
    );
    return {
      answer: `$${incorrect}$일로 나눈 것을 $${n}$일로 고치면 하루 평균 $${avg}$명`,
      methods: [
        [`$${p}+${q}+${r}=${total}$`, n === 4 ? "포함" : "제외"],
        [
          `$${total}\\div${incorrect}=${reported}$`,
          `$${total}\\div${n}=${avg}$`,
        ],
      ],
    };
  },
});

const crossing = written({
  id: "reasoning-g5-foundation-crossing",
  grade: "초5",
  section: "1-6-2 1cm², 직사각형과 정사각형의 넓이",
  title: "겹친 두 띠를 한 번만 세어 남은 넓이 구하기",
  difficulty: "심화하",
  insight:
    "겹친 부분을 중복해 센 횟수를 따지고 색칠하지 않은 부분을 다른 방법으로 검산한다.",
  cases: variants((i, square) => {
    const w = 13 + 2 * i,
      h = 10 + i,
      x = 2 + (i % 4),
      y = square ? x : x + 1;
    const total = w * h,
      a = w * y,
      b = h * x,
      overlap = x * y,
      paint = a + b - overlap,
      blank = total - paint;
    const row = `$${w}\\times${y}=${a}$`,
      column = `$${h}\\times${x}=${b}$`;
    const common = `$${x}\\times${y}=${overlap}$`;
    const filled = `$${a}+${b}-${overlap}=${paint}$`;
    const check = `$${w - x}\\times${h - y}=${blank}$`;
    return {
      parameters: { w, h, x, y },
      branch: square ? "square" : "rectangle",
      content: `가로 $${w}$칸, 세로 $${h}$칸인 직사각형 모눈종이에서 서로 이웃한 가로 $${y}$줄을 왼쪽 끝부터 오른쪽 끝까지 칠했다. 이어서 서로 이웃한 세로 $${x}$열을 위에서 아래까지 칠했다. 한 칸의 넓이는 $1\\,\\mathrm{cm}^2$이다. 겹친 부분의 모양과 넓이를 밝히고 두 띠의 넓이를 그대로 더하면 안 되는 까닭을 설명하시오. 남은 흰 부분의 넓이를 구하고 흰 칸만 세어 확인하시오.`,
      answer: `겹친 부분은 ${x === y ? "정사각형" : "직사각형"} $${x * y}\\,\\mathrm{cm}^2$, 흰 부분은 $${blank}\\,\\mathrm{cm}^2$`,
      steps: [
        `전체는 $${w}\\times${h}=${total}$칸이다. 가로 띠는 ${row}칸, 세로 띠는 ${column}칸이다.`,
        `두 띠는 가로 $${x}$칸, 세로 $${y}$칸인 ${square ? "정사각형" : "직사각형"}에서 겹친다. 겹친 칸은 ${common}칸이므로 넓이는 $${overlap}\\,\\mathrm{cm}^2$이다.`,
        `두 띠의 칸 수를 더하면 겹친 칸을 두 번 센다. 그 칸 수를 한 번 빼야 하므로 칠한 부분은 ${filled}칸이다.`,
        `따라서 남은 흰 칸은 $${total}-${paint}=${blank}$개이다.`,
        `가로 띠를 뺀 $${h}-${y}=${h - y}$줄에만 흰 칸이 있다. 그 줄마다 세로 띠를 빼면 $${w}-${x}=${w - x}$칸씩 남는다.`,
        `다시 세어도 ${check}칸이므로 흰 부분의 넓이는 $${blank}\\,\\mathrm{cm}^2$이다.`,
      ],
      methods: [
        mark(
          `가로 띠 ${row}칸, 세로 띠 ${column}칸과 겹친 ${square ? "정사각형" : "직사각형"} ${common}칸을 구했다.`,
          "두 띠의 칸 수 또는 겹친 부분의 모양과 칸 수를 바르게 찾았다.",
          "가로와 세로의 순서를 바꿔 곱해도 된다.",
          "겹친 부분을 한 칸으로 보았다.",
        ),
        mark(
          `중복을 한 번 빼서 ${filled}칸을 얻고 전체에서 $${total}-${paint}=${blank}$칸을 구했다.`,
          "중복을 빼는 이유나 전체에서 남기는 계산 중 한쪽만 옳다.",
          "한 띠에 다른 띠에서 겹치지 않는 부분만 더해도 된다.",
          "겹친 칸을 두 번 다 뺐다.",
        ),
        mark(
          `흰 칸이 남는 줄 수와 줄마다 흰 칸 수를 구해 ${check}으로 확인했다.`,
          "남는 줄 수와 한 줄의 흰 칸 수 중 하나만 바르게 구했다.",
          "흰 칸이 있는 열을 기준으로 세어도 된다.",
          "흰 칸을 직접 세지 않고 칠한 칸 수만 다시 더했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [w, h, y, x] = read(
      content,
      /^가로 \$(\d{2})\$칸, 세로 \$(\d{2})\$칸인 직사각형 모눈종이에서 서로 이웃한 가로 \$(\d)\$줄을 왼쪽 끝부터 오른쪽 끝까지 칠했다\. 이어서 서로 이웃한 세로 \$(\d)\$열을 위에서 아래까지 칠했다\. 한 칸의 넓이는 \$1\\,\\mathrm\{cm\}\^2\$이다\. 겹친 부분의 모양과 넓이를 밝히고 두 띠의 넓이를 그대로 더하면 안 되는 까닭을 설명하시오\. 남은 흰 부분의 넓이를 구하고 흰 칸만 세어 확인하시오\.$/,
    ).map(Number);
    requireCondition(w > x && h > y && Math.min(x, y) > 0);
    let rows = 0,
      columns = 0,
      both = 0,
      blank = 0;
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++) {
        if (r < y) rows++;
        if (c < x) columns++;
        if (r < y && c < x) both++;
        if (r >= y && c >= x) blank++;
      }
    const painted = w * h - blank;
    return {
      answer: `겹친 부분은 ${x === y ? "정사각형" : "직사각형"} $${x * y}\\,\\mathrm{cm}^2$, 흰 부분은 $${blank}\\,\\mathrm{cm}^2$`,
      methods: [
        [
          `$${w}\\times${y}=${rows}$`,
          `$${h}\\times${x}=${columns}$`,
          `$${x}\\times${y}=${both}$`,
          x === y ? "정사각형" : "직사각형",
        ],
        [
          `$${rows}+${columns}-${both}=${painted}$`,
          `$${w * h}-${painted}=${blank}$`,
        ],
        [`$${w - x}\\times${h - y}=${blank}$`],
      ],
    };
  },
});
export const g5Foundations = [range, average, crossing];
