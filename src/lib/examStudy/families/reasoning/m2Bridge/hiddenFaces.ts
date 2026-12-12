import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  fraction,
  gcd,
  mark,
  read,
  tuples,
} from "./common";

// These are the two probabilities on the page, not a chosen set of hidden numbers.
const games = [
  [8, "a,b,b,c,c,c", "x\\ge y", [29, 48], "배수", [1, 2]],
  [8, "a,b,b,c,c,c", "x>y", [5, 12], "차", [11, 48], 2],
  [8, "a,b,b,c,c,c", "x<y", [17, 48], "소수", [1, 3]],
  [9, "a,b,b,c,c,c", "x\\le y", [31, 54], "곱", [1, 9], 9],
  [8, "a,a,a,b,c,c", "x<y", [25, 48], "배수", [11, 24]],
  [8, "a,a,a,b,c,c", "x\\le y", [2, 3], "차", [1, 4], 1],
  [7, "a,a,a,b,c,c", "x>y", [1, 3], "소수", [3, 7]],
  [8, "a,a,a,b,c,c", "x\\ge y", [25, 48], "곱", [5, 8], 4],
  [9, "a,a,b,b,b,c", "x>y", [17, 54], "배수", [4, 9]],
  [9, "a,a,b,b,b,c", "x\\ge y", [11, 27], "차", [1, 6], 3],
  [8, "a,a,b,b,b,c", "x\\le y", [11, 16], "소수", [3, 8]],
  [8, "a,a,b,b,b,c", "x<y", [29, 48], "곱", [5, 16], 8],
] as const;
type Triple = readonly [number, number, number];
const play =
  "주사위를 한 번 던지고 회전판을 한 번 돌릴 때 주사위의 각 면과 회전판의 각 칸으로 이루어진 모든 쌍이 나올 가능성은 같다";
const label = "주사위에서 나온 수를 $x$, 회전판에서 나온 수를 $y$라 한다";
const ask = "세 수 $a,b,c$를 구하고 다른 답이 없음을 설명하시오";

function make([
  n,
  faces,
  relation,
  p,
  rule,
  q,
  d,
]: (typeof games)[number]): ReasoningCase {
  const range = Array.from({ length: n }, (_, i) => i + 1);
  const weights = ["a", "b", "c"].map(
    (v) => faces.split(",").filter((f) => f === v).length,
  );
  const [i, j, k] = weights;
  const total = 6 * n,
    first = (total * p[0]) / p[1],
    second = (total * q[0]) / q[1];
  const firstOdds = fraction(p[0], p[1]),
    secondOdds = fraction(q[0], q[1]);
  const greater = relation === "x>y",
    atLeast = relation === "x\\ge y",
    less = relation === "x<y";
  const threshold = greater ? 6 : atLeast ? 0 : less ? total : total + 6;
  const sum = greater || atLeast ? first + threshold : threshold - first;
  const firstCount = greater
    ? "x-1"
    : atLeast
      ? "x"
      : less
        ? `${n}-x`
        : `${n}+1-x`;
  const side = greater
    ? "작은"
    : atLeast
      ? "작거나 같은"
      : less
        ? "큰"
        : "크거나 같은";
  const weighted = `${coefficient(i)}a+${coefficient(j)}b+${coefficient(k)}c`;
  const combined = greater ? "s-6" : atLeast ? "s" : `${threshold}-s`;
  const recover = greater
    ? `${first}+6=${sum}`
    : atLeast
      ? String(first)
      : `${threshold}-${first}=${sum}`;
  const offset = j + 2 * k,
    maxA = Math.floor((sum - offset) / 6);
  const bounds = `${coefficient(i)}a+${coefficient(j)}(a+1)+${coefficient(k)}(a+2)`;
  const groups: string[] = [],
    triples: Triple[] = [];
  for (let a = 1; a <= maxA; a++) {
    const rest = sum - i * a,
      maxB = Math.floor((rest - k) / (j + k));
    const computed: string[] = [];
    for (let b = a + 1; b <= maxB; b++) {
      const numerator = rest - j * b;
      const c = numerator / k;
      const calculation = `${rest}-${j}\\times${b}`;
      const work =
        k === 1
          ? `${calculation}=${c}`
          : `\\frac{${calculation}}{${k}}=${fraction(numerator, k)}`;
      const reason = !Number.isInteger(c)
        ? "자연수가 아니다."
        : c > n
          ? `$${n}$보다 크다.`
          : "가능하다.";
      computed.push(`$b=${b}$일 때 $c=${work}$이므로 ${reason}`);
      if (Number.isInteger(c) && c <= n) triples.push([a, b, c]);
    }
    const rangeB = maxB === a + 1 ? `b=${maxB}` : `${a + 1}\\le b\\le ${maxB}`;
    groups.push(
      `$a=${a}$이면 $${coefficient(j)}b+${coefficient(k)}c=${sum}-${i}\\times${a}=${rest}$이다. 따라서 $${j + k}b\\le ${rest}-${k}=${rest - k}$이고 $b>${a}$이므로 $${rangeB}$이다. ${computed.join(" ")}`,
    );
  }

  const event = {
    차: `두 수의 차가 $${d}$일`,
    곱: `두 수의 곱이 $${d}$의 배수일`,
    배수: "두 수 중 한 수가 다른 수의 배수일",
    소수: "두 수의 합이 소수일",
  }[rule];
  const note =
    rule === "배수"
      ? "두 수가 같은 경우도 배수인 경우에 포함한다"
      : rule === "소수"
        ? "여기서 소수는 양의 약수가 두 개인 자연수이다"
        : rule === "차"
          ? "두 수의 차는 큰 수에서 작은 수를 뺀 값이다"
          : "";
  const primes = [2, 3, 5, 7, 11, 13, 17].filter((v) => v <= 2 * n);
  const idea = {
    차: `차가 $${d}$이려면 $y=x-${d}$ 또는 $y=x+${d}$이다. 이 중 $1$부터 $${n}$까지에 속하는 값만 남긴다.`,
    곱: `$${d}=${d === 9 ? "3\\times3" : d === 4 ? "2\\times2" : "2\\times2\\times2"}$이므로 곱에 필요한 소인수 $${d === 9 ? 3 : 2}$가 모두 있어야 한다. $x$에 이미 들어 있는 만큼은 $x$와 $${d}$의 최대공약수로 구할 수 있다. 따라서 $${d}$을 이 최대공약수로 나눈 수가 $y$의 약수이면 필요한 소인수가 모두 채워지고, 그렇지 않으면 부족하다.`,
    배수: "$y$가 $x$의 약수인 경우와 배수인 경우를 모은다. $y=x$이면 두 경우에 모두 들어가므로 한 번만 센다.",
    소수: `두 수의 합은 $2$ 이상 $${2 * n}$ 이하이다. 이 범위에서 $2$와 $3$을 남기고 그보다 큰 수 중 $2$ 또는 $3$의 배수를 지우면 가능한 소수는 $${primes}$이다. 각 소수에서 $x$를 뺀 값 중 $1$부터 $${n}$까지인 수만 $y$가 될 수 있다.`,
  }[rule];
  const counts: number[] = [],
    lists: string[] = [];
  for (const x of range) {
    const gap = rule === "곱" ? d / gcd(x, d) : 1;
    const valid = range.filter((y) => {
      switch (rule) {
        case "차":
          return y === x - d || y === x + d;
        case "곱":
          return y % gap === 0;
        case "배수":
          return x % y === 0 || y % x === 0;
        case "소수":
          return primes.includes(x + y);
      }
    });
    counts[x] = valid.length;
    if (!triples.some((t) => t.includes(x))) continue;
    const detail =
      rule === "곱" ? `$${d}\\div${gcd(x, d)}=${gap}$의 배수인 ` : "";
    lists.push(
      `$x=${x}$일 때 ${detail}${valid.length ? `$y=${valid}$이므로 $${valid.length}$개` : "가능한 수가 없어 $0$개"}`,
    );
  }
  const expression = (nums: readonly number[]) =>
    nums.map((value, t) => `${weights[t]}\\times${value}`).join("+");
  const hits = triples.map((t) =>
    t.reduce((s, x, u) => s + weights[u] * counts[x], 0),
  );
  const index = hits.indexOf(second);
  if (index < 0 || hits.lastIndexOf(second) !== index)
    throw Error("두 확률에 맞는 세 수가 유일하지 않습니다.");
  const target = triples[index],
    miss = index === 0 ? 1 : 0;
  const answer = `$(a,b,c)=(${target})$`;
  const check = target.map((x) =>
    greater ? x - 1 : atLeast ? x : less ? n - x : n + 1 - x,
  );
  const lines = triples.map(
    (t, u) =>
      `$(${t})$일 때 $${expression(t.map((x) => counts[x]))}=${hits[u]}$가지`,
  );
  const condition = `$${relation}$일 확률은 $${firstOdds}$이고 ${event} 확률은 $${secondOdds}$이다`;
  return {
    parameters: {
      n,
      faces,
      relation,
      p,
      rule,
      q,
      ...(d === undefined ? {} : { d }),
    },
    branch: {
      차: "일정한 차를 만드는 양쪽 수",
      곱: "곱에 더 필요한 인수",
      배수: "약수와 배수의 중복",
      소수: "소수에서 거꾸로 찾은 수",
    }[rule],
    content: `회전판에는 $1$부터 $${n}$까지의 자연수가 한 칸에 하나씩, 각 수가 한 번씩만 적혀 있다. 이 중에서 $a<b<c$인 세 수를 골라 주사위의 여섯 면에 $${faces}$를 하나씩 적었다. ${play}. ${label}. ${condition}. ${note ? note + ". " : ""}${ask}.`,
    answer,
    steps: [
      `주사위에서 같은 수가 적힌 면이 여러 개이므로 숫자가 같아도 면이 다르면 따로 세어야 한다. 주사위의 한 면마다 회전판의 $${n}$칸을 짝지을 수 있어 같은 가능성을 가진 경우는 $6\\times${n}=${total}$가지이다. 따라서 두 확률에 해당하는 경우의 수는 각각 $${total}\\times${firstOdds}=${first}$, $${total}\\times${secondOdds}=${second}$이다.`,
      `먼저 $${relation}$인 경우를 세면 세 수 사이의 관계식을 얻을 수 있다. 주사위의 한 면에서 $x$가 정해지면 $x$${greater || less ? "보다" : "와 비교했을 때"} ${side} 회전판의 수는 $${firstCount}$개이다. 주사위의 여섯 면에 적힌 수의 합을 $s$라 하면 $a,b,c$가 각각 $${i}$번, $${j}$번, $${k}$번씩 적혀 있으므로 $s=${weighted}$이다.`,
      `여섯 면에서 나오는 경우의 수를 더하면 ${greater ? "각 면에서 하나씩 빼므로 " : atLeast ? "각 면에 적힌 수를 그대로 더하므로 " : `각 면마다 $${less ? n : n + 1}$에서 그 면의 수를 빼므로 $6\\times${less ? n : n + 1}-s=${threshold}-s$이다. 따라서 `}$${combined}=${first}$이다. 그러므로 $${weighted}=${recover}$이다.`,
      `$a$의 범위를 좁히기 위해 주어진 순서에서 $b,c$의 가장 작은 값을 이용한다. $b\\ge a+1$, $c\\ge a+2$에서 $${sum}\\ge ${bounds}=6a+${offset}$이다. $6a\\le ${sum}-${offset}=${sum - offset}$이므로 $1\\le a\\le ${maxA}$이다. 또 $c\\ge b+1$이므로 $${coefficient(j)}b+${coefficient(k)}c\\ge ${coefficient(j)}b+${coefficient(k)}(b+1)=${j + k}b+${k}$이다. 이 부등식으로 $b$의 범위를 정하고 식에서 $c$를 구한다.`,
      ...groups,
      `따라서 첫 확률에 맞는 $(a,b,c)$는 ${tuples(triples)}이다. 두 번째 확률로 이들을 구별하기 위해 주사위의 한 면마다 짝이 될 수 있는 회전판의 수를 찾는다. ${idea}`,
      `후보에 나타나는 수에 대하여 조사하면 ${lists.join(", ")}이다.`,
      `한 면에 맞는 회전판의 칸 수에 그 수가 쓰인 면의 개수를 곱하여 더한다. ${lines.join(", ")}이다. 이 중 $${second}$가지가 되는 후보는 $(${target})$뿐이다.`,
      `실제로 $1\\le ${target.join("<")}\\le ${n}$이고 이 세 수를 문제와 같이 적으면 $${relation}$인 경우는 $${expression(check)}=${first}$가지이다. 두 확률은 각각 $\\frac{${first}}{${total}}${gcd(first, total) === 1 ? "" : "=" + firstOdds}$, $\\frac{${second}}{${total}}${gcd(second, total) === 1 ? "" : "=" + secondOdds}$로 문제의 조건과 일치한다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `면과 칸의 쌍 $${total}$가지를 똑같이 가능한 경우로 보고 $${relation}$인 경우의 수로부터 $${weighted}=${sum}$을 이끌어 냈다.`,
        `$${relation}$인 경우가 $${first}$가지임을 계산했다.`,
        `회전판의 각 수에 대하여 부등식을 만족하는 면을 한 칸씩 표시한 뒤 면별 표시 수를 더하여 $${weighted}=${sum}$을 얻었다.`,
        `$a,b,c$가 나올 가능성이 같다고 보고 $3\\times${n}=${3 * n}$가지를 똑같이 가능한 경우로 셌다.`,
      ),
      mark(
        `크기 순서와 자연수 조건으로 $a\\le ${maxA}$임을 보이고 가능한 세 수의 묶음 $${triples.length}$개를 빠짐없이 찾았다.`,
        `$b\\ge a+1$과 $c\\ge a+2$를 이용하여 $a$의 범위를 $1$ 이상 $${maxA}$ 이하로 좁혔다.`,
        `$c$를 $${n}$부터 $3$까지 차례로 고정하고 그보다 작은 서로 다른 두 수를 넣어 같은 $${triples.length}$개를 얻었다.`,
        `첫 확률만 확인한 뒤 $(${triples[miss]})$도 답으로 남겼다.`,
      ),
      mark(
        `${event} 경우의 수를 모든 후보에서 비교하여 $(${target})$에서만 $${second}$가지임을 보이고 두 확률을 확인했다.`,
        `$(${target})$에서 두 번째 사건이 $${second}$가지가 됨을 확인했다.`,
        `두 번째 확률에서 출발하여 ${event} 경우가 $${second}$가지인 후보를 모은 뒤 첫 확률과 차례로 대조했다.`,
        `$(${triples[miss]})$에서 두 번째 사건은 $${hits[miss]}$가지인데도 $${second}$가지로 잘못 세었다.`,
      ),
    ],
  };
}

export const hiddenFaces = advanced({
  id: "reasoning-m2-bridge-hidden-faces",
  section: "확률의 뜻과 성질",
  title: "두 확률로 알아내는 주사위의 세 수",
  insight:
    "주사위의 세 수가 적힌 횟수가 서로 다르므로 주사위의 면과 회전판의 칸을 짝지어 같은 가능성을 가진 경우를 센다. 처음 주어진 확률을 면에 적힌 수의 합으로 바꿔 후보를 만들고 다른 사건에서 같은 수가 적힌 면의 개수를 다시 반영한다.",
  cases: games.map(make),
  solve(content, figure) {
    // Count the physical outcomes for each possible labelling. Do not infer an
    // equation in the hidden numbers or consult the author's candidate list.
    const grammar = [
      /회전판에는 \$1\$부터 \$([3-9]|1[0-2])\$까지의 자연수가 한 칸에 하나씩, 각 수가 한 번씩만 적혀 있다/,
      /이 중에서 \$a<b<c\$인 세 수를 골라 주사위의 여섯 면에 \$([abc](?:,[abc]){5})\$를 하나씩 적었다/,
      play,
      label,
      /\$(x>y|x<y|x\\le y|x\\ge y)\$일 확률은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$이고 (두 수의 차가 \$[1-9]\d?\$일|두 수의 곱이 \$[1-9]\d?\$의 배수일|두 수 중 한 수가 다른 수의 배수일|두 수의 합이 소수일) 확률은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$이다/,
    ];
    if (!content.includes("두 수의 곱이"))
      grammar.push(
        /(두 수가 같은 경우도 배수인 경우에 포함한다|여기서 소수는 양의 약수가 두 개인 자연수이다|두 수의 차는 큰 수에서 작은 수를 뺀 값이다)/,
      );
    const [[maximum], [symbols], , , [comparison, p, q, event, r, s], detail] =
      read(content, figure, ...grammar, ask);
    const n = Number(maximum),
      letters = symbols.split(",");
    const gap = event.startsWith("두 수의 차가"),
      product = event.startsWith("두 수의 곱이"),
      prime = event.includes("소수");
    const d = Number(event.match(/\d+/)?.[0]);
    if (
      new Set(letters).size !== 3 ||
      Number(p) >= Number(q) ||
      Number(r) >= Number(s) ||
      (gap && (d >= n || !detail[0]?.startsWith("두 수의 차는"))) ||
      (product && (d <= 1 || d > n * n)) ||
      (prime && !detail[0]?.startsWith("여기서 소수는")) ||
      (!gap && !product && !prime && !detail[0]?.startsWith("두 수가 같은"))
    )
      throw Error("면의 문자와 확률 조건을 확인하세요.");
    function accepts(x: number, y: number) {
      if (gap) return Math.abs(x - y) === d;
      if (product) return (x * y) % d === 0;
      if (!prime) return Number.isInteger(x / y) || Number.isInteger(y / x);
      for (let divisor = 2; divisor < x + y; divisor++)
        if ((x + y) % divisor === 0) return false;
      return true;
    }
    let answer: string | undefined;
    for (let a = 1; a <= n; a++)
      for (let b = a + 1; b <= n; b++)
        for (let c = b + 1; c <= n; c++) {
          let outcomes = 0,
            one = 0,
            two = 0;
          for (const f of letters)
            for (let y = 1; y <= n; y++) {
              const x = f === "a" ? a : f === "b" ? b : c;
              outcomes++;
              if (
                comparison === "x>y"
                  ? x > y
                  : comparison === "x<y"
                    ? x < y
                    : comparison === "x\\le y"
                      ? x <= y
                      : x >= y
              )
                one++;
              if (accepts(x, y)) two++;
            }
          if (
            one * Number(q) !== outcomes * Number(p) ||
            two * Number(s) !== outcomes * Number(r)
          )
            continue;
          if (answer) throw Error("두 확률에 맞는 세 수가 여러 가지입니다.");
          answer = `$(a,b,c)=(${a},${b},${c})$`;
        }
    if (!answer) throw Error("두 확률을 동시에 만족하는 세 수가 없습니다.");
    return answer;
  },
});
