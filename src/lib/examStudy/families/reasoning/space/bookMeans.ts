import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, range, readPrompt, requireResults, tuples } from "./shared";

type Ends = "gap" | "sum" | "times";
type RecordLine = readonly [
  average: number,
  low: number,
  high: number,
  value: number,
];

function writeBooks(
  ends: Ends,
  [average, low, high, value]: RecordLine,
): ReasoningCase {
  const clue = {
    gap: `가장 많이 낸 반은 가장 적게 낸 반보다 $${value}$권 더 냈어요.`,
    sum: `가장 적게 낸 반과 가장 많이 낸 반이 합쳐서 $${value}$권을 냈어요.`,
    times: `가장 많이 낸 반은 가장 적게 낸 반의 $${value}$배만큼 책을 냈어요.`,
  }[ends];
  const rule = {
    gap: `가장 적은 권수에 $${value}$권을 더하면`,
    sum: `$${value}$권에서 가장 적은 권수를 빼면`,
    times: `가장 적은 권수의 $${value}$배를 구하면`,
  }[ends];
  const whole = Math.round(5 * average);
  const middle = 3 * low + 3 * high - whole;
  const small = 3 * low - middle;
  const large = 3 * high - middle;
  const first = small - (middle - 1);
  const left = range(first, Math.floor((small - 1) / 2)).map((x) => [
    x,
    small - x,
  ]);
  const trials = left.map(([x, y]) => {
    const most =
      ends === "gap" ? x + value : ends === "sum" ? value - x : x * value;
    const calculation =
      ends === "gap"
        ? `${x}+${value}`
        : ends === "sum"
          ? `${value}-${x}`
          : `${x}\\times${value}`;
    const second = large - most;
    let reason: string;
    if (second <= middle) {
      reason =
        second === middle
          ? `가운데 반과 똑같이 $${middle}$권이므로 조건에 맞지 않는다.`
          : `두 번째로 많이 낸 반이 가운데 반의 $${middle}$권보다 적게 냈으므로 조건에 맞지 않는다.`;
    } else if (second >= most) {
      reason =
        second === most
          ? `두 반이 모두 $${most}$권이므로 조건에 맞지 않는다.`
          : `$${second}>${most}$이므로 가장 많이 낸 반이 뒤바뀐다. 따라서 이 경우는 불가능하다.`;
    } else {
      reason = `$${middle}<${second}<${most}$이므로 다섯 반의 권수가 ${tuples([[x, y, middle, second, most]])}인 경우가 가능하다.`;
    }
    return {
      pair: [second, most],
      line: `처음 두 수가 ${tuples([[x, y]])}이면 가장 많이 낸 반은 $${calculation}=${most}$권, 그다음 반은 $${large}-${most}=${second}$권이다. ${reason}`,
    };
  });
  const right = trials.map((t) => t.pair);
  const fits = ([second, most]: number[]) => middle < second && second < most;
  const good = requireResults(right.filter(fits));
  const bad = right.find((pair) => !fits(pair))!;
  const sample = [...left[right.indexOf(good[0])], middle, ...good[0]];
  const answer = numbers(
    good.map(([second]) => second).sort((a, b) => a - b),
    "권",
  );

  return {
    parameters: { average, low, high, [ends]: value },
    branch: ends,
    content: `책 나눔 행사에 다섯 반이 책을 냈는데, 반마다 낸 책 수가 모두 달랐어요. 다섯 반의 평균은 $${average}$권이에요. 적게 낸 세 반은 평균 $${low}$권, 많이 낸 세 반은 평균 $${high}$권을 냈어요.\n\n${clue} 두 번째로 많이 낸 반은 몇 권을 냈을까요? 가능한 답을 모두 쓰고 다른 답이 없는 까닭을 설명하세요.`,
    answer,
    steps: [
      `평균에 반의 수를 곱하여 각 묶음의 합을 구한다. 다섯 반이 낸 책은 모두 $${average}\\times5=${whole}$권이다. 적게 낸 세 반은 $${low}\\times3=${3 * low}$권, 많이 낸 세 반은 $${high}\\times3=${3 * high}$권을 냈다.`,
      `책을 적게 낸 순서로 늘어놓으면 앞의 세 반과 뒤의 세 반에 가운데 반만 겹친다. 따라서 두 묶음의 합에서 다섯 반 전체의 합을 빼면 두 번 센 가운데 반의 책 $${3 * low}+${3 * high}-${whole}=${middle}$권이 남는다.`,
      `가운데 반을 빼면 앞의 두 반이 낸 책은 $${3 * low}-${middle}=${small}$권, 뒤의 두 반이 낸 책은 $${3 * high}-${middle}=${large}$권이다. 앞의 두 반은 모두 $${middle}$권보다 적게 냈다. 큰 쪽이 많아야 $${middle - 1}$권이므로 작은 쪽은 적어도 $${small}-${middle - 1}=${first}$권이다.`,
      `합이 $${small}$권으로 일정하므로 작은 쪽을 한 권씩 늘리면 큰 쪽은 한 권씩 줄어든다. 두 수가 같아지거나 순서가 바뀌기 전까지 짝지으면 ${tuples(left)}뿐이다.`,
      `${rule} 가장 많은 권수가 정해진다. 이 수를 $${large}$권에서 빼면 두 번째로 많은 권수가 된다. 이 값은 가운데 반의 $${middle}$권보다 크고 가장 많은 권수보다 작아야 한다.`,
      ...trials.map((t) => t.line),
      `남은 경우마다 세 반씩의 평균은 $(${small}+${middle})\\div3=${low}$권과 $(${middle}+${large})\\div3=${high}$권이고, 전체 평균도 $(${small}+${middle}+${large})\\div5=${average}$권으로 주어진 값과 일치한다.`,
      `앞의 두 수를 빠짐없이 짝지었고 양끝 반의 관계에 따라 뒤의 두 수는 한 가지로 정해진다. 따라서 두 번째로 많이 낸 반의 권수로 가능한 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `가운데 반을 두 번 센 이유를 밝히고 $${3 * low}+${3 * high}-${whole}=${middle}$권을 구했다.`,
        partial: `세 평균으로 합계 $${whole}$권, $${3 * low}$권, $${3 * high}$권을 구했다.`,
        alternative: `전체에서 양쪽 세 반을 각각 빼서 두 반씩의 합 $${small}$권과 $${large}$권을 구하고, 전체에서 두 합을 빼 가운데 반을 찾았다.`,
        error: `가운데 반이 낸 책 수를 다섯 반의 평균인 $${average}$권으로 정했다.`,
      },
      {
        full: `$${middle}$권 미만인 서로 다른 두 수로 $${small}$권을 만드는 $${left.length}$쌍을 빠짐없이 찾은 근거를 썼다.`,
        partial: `적게 낸 두 반의 합 $${small}$권에 맞는 예로 ${tuples([left[0]])} 같은 한 쌍을 찾았다.`,
        alternative: `많이 낸 두 반의 합 $${large}$권부터 나눠 보고, 가장 많은 권수에서 거꾸로 가장 적은 권수를 찾은 뒤 나머지 두 반과 순서를 확인했다.`,
        error: `$${first - 1}$권과 $${middle}$권도 적게 낸 두 반이 될 수 있다고 하여 가운데 반과 같은 수를 허용했다.`,
      },
      {
        full: `양끝 조건으로 많이 낸 두 반의 권수를 정하고 순서에 맞는 ${tuples(good)}만 남겨 답을 모두 설명했다.`,
        partial: `다섯 반의 권수를 ${tuples([sample])}처럼 한 가지라도 올바르게 복원했다.`,
        alternative: `두 번째로 많은 권수를 $${middle + 1}$권부터 늘려 보며 나머지 네 수를 복원하고, 가장 많은 권수 이상이 되면 멈췄다.`,
        error: `많이 낸 두 반의 합이 $${large}$권이라는 이유만으로 순서에 맞지 않는 ${tuples([bad])}까지 인정했다.`,
      },
    ],
  };
}

// Enumerate the lower triple itself, then split the balance of the upper
// triple. The five-class average and the two endpoints are checks, not inputs
// to the author's overlap calculation.
const solve: ReasoningFamily["solve"] = (content, figure) => {
  const [average, low, high, gap, sum, times] = readPrompt(
    content,
    /^책 나눔 행사에 다섯 반이 책을 냈는데, 반마다 낸 책 수가 모두 달랐어요\. 다섯 반의 평균은 \$([1-9]\d?(?:\.\d)?)\$권이에요\. 적게 낸 세 반은 평균 \$([1-9]\d?)\$권, 많이 낸 세 반은 평균 \$([1-9]\d?)\$권을 냈어요\.\n\n(?:가장 많이 낸 반은 가장 적게 낸 반보다 \$([1-9]\d?)\$권 더 냈어요|가장 적게 낸 반과 가장 많이 낸 반이 합쳐서 \$([1-9]\d{0,2})\$권을 냈어요|가장 많이 낸 반은 가장 적게 낸 반의 \$([1-9]\d?)\$배만큼 책을 냈어요)\. 두 번째로 많이 낸 반은 몇 권을 냈을까요\? 가능한 답을 모두 쓰고 다른 답이 없는 까닭을 설명하세요\.$/,
    figure,
  ).map(Number);
  const possible = new Set<number>();
  for (let a = 1; a < low; a++) {
    for (let b = a + 1; b < 3 * low - a - b; b++) {
      const c = 3 * low - a - b;
      for (let d = c + 1; d < 3 * high - c - d; d++) {
        const e = 3 * high - c - d;
        if ((a + b + c + d + e) / 5 !== average) continue;
        if (e - a === gap || e + a === sum || e / a === times) possible.add(d);
      }
    }
  }
  return numbers(
    requireResults([...possible]).sort((a, b) => a - b),
    "권",
  );
};

const records: Record<Ends, readonly RecordLine[]> = {
  gap: [
    [10.6, 7, 14, 13],
    [11.8, 7, 16, 17],
    [13.6, 9, 18, 23],
    [18.2, 13, 23, 20],
    [21.4, 17, 26, 22],
  ],
  sum: [
    [16.6, 13, 20, 37],
    [11.2, 7, 15, 27],
    [12.4, 9, 16, 21],
    [18.6, 14, 23, 40],
    [16.6, 11, 22, 39],
  ],
  times: [
    [15.2, 10, 20, 4],
    [18.6, 13, 24, 4],
    [20.6, 17, 24, 2],
    [24.6, 19, 30, 3],
    [25.6, 22, 29, 2],
    [31.2, 26, 36, 2],
  ],
};

export const bookMeans: ReasoningFamily = {
  id: "reasoning-g5-book-means",
  grade: "초5",
  section: "2-6-2 평균을 이용하여 문제해결하기",
  title: "다섯 반의 책 나눔 기록",
  difficulty: "심화중",
  insight:
    "두 묶음에 겹친 반의 권수를 되찾고, 양끝 반의 관계로 나머지 네 반을 짝지어 순서가 뒤집히거나 동점이 되는 경우를 가려낸다.",
  cases: (["gap", "sum", "times"] as const).flatMap((ends) =>
    records[ends].map((row) => writeBooks(ends, row)),
  ),
  solve,
};
