/**
 * HC10222 부정방정식 — 기본.
 *
 * 판단 하나로 끝나는 것을 둔다. 정수 조건은 (일차식)(일차식)=(정수)로 고친 뒤 약수의 짝을 모두 보고(음의 약수 포함),
 * 자연수 조건으로 버리는 짝은 까닭을 쓴다. 실수 조건은 완전제곱식의 합이 0인 꼴로 고친다. 이차부등식 · 정수의 합동은
 * 쓰지 않는다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { sgn, slips } from "../systems/kit";
import {
  divisorsOf,
  lattice,
  numeric,
  onlyRealPoint,
  pairList,
  pairsOf,
  polyT,
  shift,
  timesT,
  xyz,
} from "./kit";

/** 약수 */
export const DIVISORS = "m1-01-02-c5";
/** 공통인수로 묶는 인수분해 */
export const COMMON = "m3-02-02-c3";
/** 완전제곱식 */
export const COMPLETE_SQ = "m3-02-02-c5";
/** 이차식의 인수분해 */
export const CROSS = "m3-02-02-c7";

/** 곱이 N이고 앞의 수가 작은 두 자연수의 짝(같은 것은 뺌) */
const lowPairs = (N: number) =>
  divisorsOf(N)
    .filter((d) => d * d < N)
    .map((d): [number, number] => [d, N / d]);
const isSquare = (N: number) => Number.isInteger(Math.sqrt(N));
const sumOf = (list: readonly number[]) => list.reduce((s, v) => s + v, 0);
/** 넓이가 둘레보다 c만큼 큰 가로 < 세로인 직사각형들의 둘레의 합. (x−s)(y−s)=M 꼴의 짝으로 */
const perimeters = (M: number, s: number) =>
  M >= 2 ? sumOf(lowPairs(M).map(([u, v]) => 2 * (u + v + 2 * s))) : NaN;

export const basics22: readonly HighSpec[] = [
  spec({
    key: "coordinate-sum-from-two-squares",
    format: "객관식",
    difficulty: "기본",
    title: "완전제곱식 둘의 합이 0이 되는 두 실수의 합",
    ability: "calculation",
    plan: "x와 y에 대하여 각각 완전제곱식으로 묶어 두 제곱의 합이 0인 꼴로 고치고, 실수의 제곱은 0 이상이므로 각각 0으로 놓는다.",
    why: "실수의 제곱의 합이 0이면 각각이 0이라는 판단 하나로 x, y가 정해진다.",
    concepts: [4],
    pre: [COMPLETE_SQ],
    prompt: `두 실수 $x$, $y$가 $@=0$을 만족시킬 때, $x+y$의 값은?`,
    args: [
      [2, 3, 1, 4],
      [-1, 4, 2, 0],
      [-2, -3, 3, 0],
      [5, 2, 4, 1],
      [1, -4, 5, 3],
    ] as [a: number, b: number, k: number, under: number][],
    make(a: number, b: number, k: number, under: number) {
      need(
        a !== 0 &&
          b !== 0 &&
          Math.abs(a) !== Math.abs(b) &&
          a !== -3 * b &&
          b !== -3 * a,
        "오답이 겹칩니다.",
      );
      const S = a + b;
      const [px, py] = [shift("x", -a), shift("y", -b)];
      const ky = (t: string) => (k === 1 ? `(${t})^2` : `${k}(${t})^2`);
      const yGroup = polyT([
        [1, "y^2"],
        [-2 * b, "y"],
        [b * b, ""],
      ]);
      const wrongs: [number, string][] = [
        [
          -S,
          `완전제곱식으로 묶을 때 두 부호를 모두 반대로 써서 $x=${-a}$, $y=${-b}$로 보았다.`,
        ],
        [
          b - a,
          `$x$에 대한 완전제곱식의 부호를 반대로 써서 $x=${-a}$로 보았다.`,
        ],
        [
          a - b,
          `$y$에 대한 완전제곱식의 부호를 반대로 써서 $y=${-b}$로 보았다.`,
        ],
        [
          2 * S,
          `일차항의 계수를 반으로 나누지 않고 $(${shift("x", -2 * a)})^2+${ky(shift("y", -2 * b))}=0$으로 보아 $x=${2 * a}$, $y=${2 * b}$로 구했다.`,
        ],
      ];
      if (k !== 1)
        wrongs.push([
          a + k * b,
          `$y$가 든 항을 $${k}$로 묶지 않고 $${polyT([
            [k, "y^2"],
            [-2 * k * b, "y"],
          ])}$에서 $y=${k * b}$로 보았다.`,
        ]);
      return {
        branch: a * b > 0 ? "x, y의 부호가 같음" : "x, y의 부호가 다름",
        slots: [
          polyT([
            [1, "x^2"],
            [k, "y^2"],
            [-2 * a, "x"],
            [-2 * k * b, "y"],
            [a * a + k * b * b, ""],
          ]),
        ],
        answer: `$${S}$`,
        steps: [
          `좌변의 상수항 $${a * a + k * b * b}$를 $${a * a}+${k === 1 ? `${b * b}` : `${k}\\times ${b * b}`}$로 나누어 $x$, $y$에 대하여 각각 묶으면 $(${polyT(
            [
              [1, "x^2"],
              [-2 * a, "x"],
              [a * a, ""],
            ],
          )})+${k === 1 ? `(${yGroup})` : `${k}(${yGroup})`}=0$, 곧 $(${px})^2+${ky(py)}=0$이다.`,
          `$x$, $y$가 실수이므로 $(${px})^2\\geq 0$, $${ky(py)}\\geq 0$이고, 두 수의 합이 $0$이므로 $(${px})^2=0$, $(${py})^2=0$이다.`,
          `따라서 $x=${a}$, $y=${b}$이므로 $x+y=${S}$이다.`,
        ],
        wrong: slips(S, wrongs, under),
      };
    },
    check([s]) {
      const [x, y] = onlyRealPoint(numeric(`${s}=0`), 2);
      const [X, Y] = [Math.round(x), Math.round(y)];
      need(Math.abs(x - X) + Math.abs(y - Y) < 1e-9, "해가 정수가 아닙니다.");
      return res(X + Y, [eq("x", X), eq("y", Y)]);
    },
  }),
  spec({
    key: "sum-of-perimeters-when-area-exceeds-perimeter",
    format: "객관식",
    difficulty: "기본",
    title:
      "넓이의 수치가 둘레의 길이의 수치보다 정해진 만큼 큰 직사각형의 둘레의 길이의 합",
    ability: "problem_solving",
    plan: "넓이와 둘레의 길이의 관계를 xy-2x-2y=c로 세우고 (x-2)(y-2)=c+4로 고친 뒤, 두 인수가 모두 음수일 수 없음을 보이고 양의 약수의 짝으로 변의 길이를 모두 찾는다.",
    why: "변의 길이가 자연수라는 조건에서 x-2, y-2가 -1 이상이므로 음수의 짝을 버리는 판단 하나가 든다.",
    concepts: [3],
    pre: [COMMON, DIVISORS],
    prompt: `가로의 길이가 $x$, 세로의 길이가 $y$인 직사각형이 있다. $x$, $y$는 자연수이고 $x<y$이며, 이 직사각형의 넓이의 수치는 둘레의 길이의 수치보다 $@$만큼 크다. 이러한 직사각형의 둘레의 길이를 모두 더한 값은?`,
    args: [
      [8, 4],
      [12, 1],
      [6, 4],
      [14, 4],
      [32, 2],
    ] as [c: number, under: number][],
    make(c: number, under: number) {
      const N = c + 4;
      const list = lowPairs(N);
      need(
        list.length >= 2 && list.length <= 4,
        "직사각형이 둘에서 넷이 아닙니다.",
      );
      const rects = list.map(([u, v]) => [u + 2, v + 2]);
      const each = rects.map(([x, y]) => 2 * (x + y));
      const P = sumOf(each);
      const r = Math.sqrt(N);
      const wrongs: [number, string][] = [
        [P / 2, "둘레의 길이를 가로와 세로의 길이의 합으로 계산했다."],
        [
          2 * P + (isSquare(N) ? 4 * (r + 2) : 0),
          `$x<y$를 쓰지 않고 가로와 세로를 바꾼 직사각형${isSquare(N) ? "과 정사각형" : ""}도 따로 더했다.`,
        ],
        [
          perimeters(c, 2),
          `양변에 $4$를 더하지 않고 $(x-2)(y-2)=${c}$로 놓았다.`,
        ],
        [
          perimeters(c - 4, 2),
          `$xy-2x-2y=(x-2)(y-2)+4$로 보아 $(x-2)(y-2)=${c - 4}$로 놓았다.`,
        ],
        [
          perimeters(c + 1, 1),
          `식을 세울 때만 둘레의 길이를 $x+y$로 써서 $xy=x+y+${c}$, 곧 $(x-1)(y-1)=${c + 1}$로 놓고, 둘레의 길이의 합은 $2(x+y)$로 구했다.`,
        ],
      ];
      if (isSquare(N))
        wrongs.push([P + 4 * (r + 2), `$x=y=${r + 2}$인 정사각형도 더했다.`]);
      return {
        branch: isSquare(N)
          ? "두 인수가 같은 짝이 있음"
          : "두 인수가 같은 짝이 없음",
        slots: [c],
        answer: `$${P}$`,
        steps: [
          `직사각형의 넓이는 $xy$, 둘레의 길이는 $2(x+y)$이므로 $xy=2(x+y)+${c}$, 곧 $xy-2x-2y=${c}$이다.`,
          `$xy-2x-2y=(x-2)(y-2)-4$이므로 $(x-2)(y-2)=${N}$이다.`,
          `$x$, $y$는 자연수이므로 $x-2\\geq -1$, $y-2\\geq -1$이다. 곱 $${N}$이 양수이므로 두 수는 부호가 같고, 두 수가 모두 음수이면 둘 다 $-1$이어서 곱이 $1$이므로 $${N}$이 될 수 없다. 따라서 $x-2$, $y-2$는 모두 자연수이고, $x<y$이므로 $x-2<y-2$이다.`,
          `곱이 $${N}$이고 앞의 수가 작은 두 자연수의 짝은 ${list.map((p) => `$(${p[0]}, ${p[1]})$`).join(", ")}이므로${isSquare(N) ? `($x-2=y-2=${r}$이면 $x=y$이므로 뺀다)` : ""} 직사각형의 가로와 세로의 길이는 ${pairList(rects)}이다.`,
          `따라서 둘레의 길이의 합은 $${each.join("+")}=${P}$이다.`,
        ],
        wrong: slips(P, wrongs, under),
      };
    },
    check([s]) {
      const c = int(s);
      let P = 0;
      for (let x = 1; x <= 400; x++)
        for (let y = x + 1; y <= 800; y++)
          if (x * y === 2 * (x + y) + c) P += 2 * (x + y);
      return res(P, [c + 4]);
    },
  }),
  spec({
    key: "ways-to-pay-with-two-kinds",
    format: "단답형",
    difficulty: "기본",
    title: "두 가지 물건을 한 개 이상씩 사서 정한 금액을 쓰는 방법의 수",
    ability: "problem_solving",
    plan: "개수를 x, y로 놓아 일차방정식을 세우고, x가 1 이상이라는 것으로 y의 범위를 좁힌 뒤 y의 값을 차례로 넣어 x가 자연수인 것을 센다.",
    why: "미지수가 둘인 일차방정식의 자연수인 해는 한 문자의 범위를 먼저 좁히는 판단 하나로 센다.",
    concepts: [3],
    pre: [DIVISORS],
    prompt: `한 개에 $@$원인 연필과 한 개에 $@$원인 볼펜을 각각 한 개 이상 사서 모두 $@$원을 내려고 한다. 연필과 볼펜의 개수를 정하는 방법의 수를 구하시오.`,
    args: [
      [3, 5, 46],
      [4, 7, 61],
      [3, 8, 70],
      [4, 9, 75],
      [5, 9, 80],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const m = Math.floor((c - a) / b);
      need(b > a && m >= 3 && m <= 8, "넣어 볼 y가 셋에서 여덟이 아닙니다.");
      const ys = Array.from({ length: m }, (_, i) => i + 1);
      const rest = ys.map((y) => c - b * y);
      const ok = ys.filter((y) => (c - b * y) % a === 0);
      need(ok.length >= 1, "방법이 없습니다.");
      const sols = ok.map((y) => [(c - b * y) / a, y]);
      return {
        branch: ok.includes(m)
          ? "y의 끝값에서도 해가 나옴"
          : "y의 끝값에서는 해가 없음",
        slots: [a * 100, b * 100, c * 100],
        answer: `$${ok.length}$`,
        steps: [
          `연필을 $x$개, 볼펜을 $y$개 산다고 하면 $${a * 100}x+${b * 100}y=${c * 100}$, 곧 $${a}x+${b}y=${c}$이고, $x$, $y$는 자연수이다.`,
          `$x\\geq 1$이므로 $${b}y\\leq ${c}-${a}=${c - a}$이고, $y\\leq \\dfrac{${c - a}}{${b}}$이므로 $y$는 $1$부터 $${m}$까지의 자연수이다.`,
          `$y=${ys.join(", ")}$을 차례로 넣으면 $${a}x$의 값은 각각 $${rest.join(", ")}$이고, 이 가운데 $${a}$로 나누어떨어지는 것은 $${ok.map((y) => c - b * y).join(", ")}$이다.`,
          `이때의 순서쌍 $(x, y)$는 ${pairList(sols)}이다.`,
          `따라서 구하는 방법의 수는 $${ok.length}$이다.`,
        ],
      };
    },
    check([p, q, r]) {
      const [a, b, c] = [int(p), int(q), int(r)];
      let count = 0;
      for (let x = 1; a * x < c; x++)
        for (let y = 1; a * x + b * y <= c; y++)
          if (a * x + b * y === c) count++;
      return res(count, [Math.floor((c - a) / b)]);
    },
  }),
  spec({
    key: "count-integer-pairs-of-shifted-product",
    format: "단답형",
    difficulty: "기본",
    title: "(일차식)(일차식)=(정수)로 고쳐 세는 정수인 해의 개수",
    ability: "calculation",
    plan: "xy+ax+by를 (x+b)(y+a)-ab로 묶어 (x+b)(y+a)=N으로 고치고, 곱이 N인 두 정수의 짝을 음수의 짝까지 모두 센다.",
    why: "정수인 해이므로 음의 약수의 짝도 해가 된다는 판단 하나가 든다.",
    concepts: [1],
    pre: [COMMON, DIVISORS],
    prompt: `$@$를 만족시키는 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [2, -3, 1],
      [3, 1, 5],
      [-1, -2, 7],
      [4, -2, -6],
      [1, 3, -5],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      need(a !== 0 && b !== 0, "일차항이 빠집니다.");
      const N = c + a * b;
      const pairs = pairsOf(N);
      need(pairs.length <= 8, "약수의 짝이 여덟을 넘습니다.");
      const sols = pairs.map(([u, v]) => [u - b, v - a]);
      const left = polyT([
        [1, "xy"],
        [a, "x"],
        [b, "y"],
      ]);
      return {
        branch: N > 0 ? "곱이 양수" : "곱이 음수",
        slots: [`${left}=${c}`],
        answer: `$${pairs.length}$`,
        steps: [
          `$${left}=(${shift("x", b)})(${shift("y", a)})${sgn(-a * b)}$이므로 주어진 식은 $(${shift("x", b)})(${shift("y", a)})=${N}$이다.`,
          `$x$, $y$가 정수이므로 $${shift("x", b)}$, $${shift("y", a)}$도 정수이다. ${
            N > 0
              ? `곱이 $${N}$인 두 정수는 둘 다 양수인 짝과 둘 다 음수인 짝이 있으므로`
              : `곱이 $${N}$인 두 정수는 한쪽이 양수이고 다른 쪽이 음수이며, 양수가 앞에 오는 짝과 음수가 앞에 오는 짝이 모두 있으므로`
          } $(${shift("x", b)}, ${shift("y", a)})$는 ${pairList(pairs)}이다.`,
          `각각 $x$, $y$를 구하면 순서쌍 $(x, y)$는 ${pairList(sols)}이다.`,
          `따라서 구하는 순서쌍의 개수는 $${pairs.length}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = numeric(s);
      const N = f(0, 0) * -1 + (f(1, 0) - f(0, 0)) * (f(0, 1) - f(0, 0));
      return res(lattice(f, 60).length, [N]);
    },
  }),
  spec({
    key: "all-natural-pairs-of-shifted-product",
    format: "서술형",
    difficulty: "기본",
    title: "(일차식)(일차식)=(정수)로 고쳐 구하는 자연수인 해",
    ability: "reasoning",
    plan: "xy-ax-by를 (x-b)(y-a)-ab로 묶어 (x-b)(y-a)=N으로 고친 뒤, x, y가 자연수이므로 x-b, y-a의 가장 작은 값을 써서 음수의 짝 가운데 남는 것을 가린다.",
    why: "자연수 조건으로 x-b≥1-b, y-a≥1-a를 얻어 음의 약수의 짝을 하나씩 가리는 판단이 든다.",
    concepts: [1],
    pre: [COMMON, DIVISORS],
    prompt: `$@$를 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 4, -6],
      [2, 3, 4],
      [1, 2, 5],
      [4, 2, -5],
      [3, 3, -5],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      need(a >= 1 && b >= 2, "a는 자연수, b는 2 이상입니다.");
      const N = c + a * b;
      need(N > 0, "곱이 양수가 아닙니다.");
      const all = pairsOf(N);
      need(all.length <= 8, "약수의 짝이 여덟을 넘습니다.");
      const pos = all.filter(([u]) => u > 0);
      const neg = all.filter(([u, v]) => u < 0 && u >= 1 - b && v >= 1 - a);
      const dropped = all.filter(
        ([u, v]) => u < 0 && !(u >= 1 - b && v >= 1 - a),
      );
      const sols = [...pos, ...neg]
        .map(([u, v]) => [u + b, v + a])
        .sort((p, q) => p[0] - q[0]);
      const [X, Y] = [shift("x", -b), shift("y", -a)];
      const left = polyT([
        [1, "xy"],
        [-a, "x"],
        [-b, "y"],
      ]);
      const answer = pairList(sols);
      // 음수의 짝까지 넣은 잘못(남는 음수의 짝이 없을 때의 흔한 오류)
      const wrongNeg = dropped[0];
      need(c !== 0, "상수항이 0입니다.");
      /** 곱이 n이라고 놓았을 때 자연수 조건까지 지켜 얻는 순서쌍 — 상수항을 잘못 옮긴 오류의 끝 */
      const naturalOf = (n: number) =>
        pairsOf(n)
          .filter(([u, v]) => u >= 1 - b && v >= 1 - a)
          .map(([u, v]) => [u + b, v + a])
          .sort((p, q) => p[0] - q[0]);
      const listOr = (l: number[][]) =>
        l.length ? `${pairList(l)}로 구했다` : "없다고 했다";
      const posSols = pos
        .map(([u, v]) => [u + b, v + a])
        .sort((p, q) => p[0] - q[0]);
      const minusB = [...pos, ...neg]
        .map(([u, v]) => [u - b, v + a])
        .sort((p, q) => p[0] - q[0]);
      return {
        branch: neg.length
          ? "음수의 짝에서도 해가 나옴"
          : "음수의 짝은 모두 버림",
        slots: [`${left}=${c}`],
        answer,
        steps: [
          `좌변을 $x$로 묶으면 $x(${Y})${sgn(-b)}y$이고, $${-b}y=${-b}(${Y})${sgn(-a * b)}$이므로 $${left}=(${X})(${Y})${sgn(-a * b)}$이다.`,
          [
            `주어진 식은 $(${X})(${Y})${sgn(-a * b)}=${c}$, 곧 $(${X})(${Y})=${N}$이다.`,
            `$(${X})(${Y})$의 꼴로 묶었으나 상수항을 우변으로 옮기지 못했다.`,
            `$x=${b}$이면 $(${X})(${Y})=0$이라 $${N}$이 될 수 없으므로 $x\\neq ${b}$이다. 그래서 $y$에 대하여 풀어 $y=${a}+\\dfrac{${N}}{${X}}$로 나타내고 $${X}$가 $${N}$의 약수임을 보아도 된다.`,
            `양변에 $${a * b}$를 더하지 않고 $(${X})(${Y})=${c}$로 놓아 순서쌍을 ${listOr(naturalOf(c))}.`,
          ],
          [
            `$x$, $y$는 자연수이므로 $${X}\\geq ${1 - b}$, $${Y}\\geq ${1 - a}$이다. 곱 $${N}$이 양수이므로 두 수는 부호가 같고, 둘 다 양수인 짝은 이 조건을 늘 만족시킨다. ${
              a === 1 || b === 1
                ? `$${a === 1 ? Y : X}\\geq 0$이므로 두 수가 모두 음수인 짝은 없다.`
                : neg.length
                  ? `두 수가 모두 음수인 짝 가운데 이 조건을 만족시키는 것은 ${neg.map(([u, v]) => `$${X}=${u}$, $${Y}=${v}$`).join("와 ")}뿐이다.`
                  : `두 수가 모두 음수이면 $(${X})(${Y})\\leq ${timesT(b - 1, a - 1)}=${(b - 1) * (a - 1)}$이므로 곱이 $${N}$이 될 수 없다.`
            }`,
            "양수인 약수의 짝만 생각하고 음수인 짝은 따져 보지 않았다.",
            `$${X}$가 될 수 있는 값은 $${N}$의 약수 가운데 $${1 - b}$ 이상인 것이므로, 그 값을 하나씩 넣어 $${Y}$가 $${1 - a}$ 이상인지 보아도 된다.`,
            neg.length
              ? `두 수가 모두 음수인 짝에서는 $x$, $y$가 자연수가 될 수 없다고 보아 모두 버려 순서쌍을 ${pairList(posSols)}만 구했다.`
              : `음수인 짝까지 넣어 $(${wrongNeg[0] + b}, ${wrongNeg[1] + a})$도 답에 넣었다.`,
          ],
          [
            `따라서 $(${X}, ${Y})$는 ${pairList([...pos, ...neg])}이고, 순서쌍 $(x, y)$는 ${answer}로 모두 $${sols.length}$개이다.`,
            "순서쌍을 일부만 구했다.",
            `$x=(${X})+${b}$, $y=(${Y})+${a}$로 하나씩 구해도 된다.`,
            `$${X}=u$에서 $x=u-${b}$로 계산하고 자연수인 것만 남겨 순서쌍을 ${listOr(minusB.filter(([x, y]) => x >= 1 && y >= 1))}.`,
          ],
          `그러므로 구하는 순서쌍은 ${answer}이다.`,
        ],
      };
    },
    check([s]) {
      const f = numeric(s);
      const sols = lattice(f, 80, (x, y) => x >= 1 && y >= 1).sort(
        (p, q) => p[0] - q[0],
      );
      need(sols.length >= 2, "해가 둘보다 적습니다.");
      // y = a + N/(x-b) 꼴: 식의 계수를 다시 읽는다.
      const a = -(f(1, 0) - f(0, 0));
      const b = -(f(0, 1) - f(0, 0));
      const N = -f(0, 0) + a * b;
      return res(pairList(sols), [N], [1 - b, 1 - a], [sols.length]);
    },
  }),
  spec({
    key: "three-reals-from-sum-of-squares",
    format: "서술형",
    difficulty: "기본",
    title: "세 문자의 완전제곱식의 합이 0이 되는 세 실수",
    ability: "calculation",
    plan: "x, y, z에 대하여 각각 완전제곱식으로 묶어 세 제곱의 합이 0인 꼴로 고치고, 실수의 제곱은 0 이상이므로 각각 0으로 놓는다.",
    why: "상수항을 세 완전제곱식의 상수로 나누어 넣는 것과, 제곱의 합이 0이면 각각 0이라는 판단 하나가 든다.",
    concepts: [4],
    pre: [COMPLETE_SQ],
    prompt: `세 실수 $x$, $y$, $z$가 $@=0$을 만족시킬 때, $x+y+z$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -2, 3, 1, 1],
      [2, 1, -4, 2, 1],
      [-3, 2, 4, 3, 1],
      [1, -1, -2, 2, 2],
      [-2, 3, -4, 2, 3],
    ] as [a: number, b: number, c: number, k: number, m: number][],
    make(a: number, b: number, c: number, k: number, m: number) {
      need(a * b * c !== 0, "0인 값이 있습니다.");
      need(a + b + c !== 0, "부호를 모두 반대로 써도 x+y+z가 같아집니다.");
      need(b + c !== 0, "x만 구한 오류가 정답과 같아집니다.");
      const K = a * a + k * b * b + m * c * c;
      const S = a + b + c;
      const [px, py, pz] = [shift("x", -a), shift("y", -b), shift("z", -c)];
      const times = (n: number, t: string) =>
        n === 1 ? `(${t})^2` : `${n}(${t})^2`;
      const ky = times(k, py);
      const mz = times(m, pz);
      const group = (n: number, letter: string, v: number) => {
        const inner = polyT([
          [1, `${letter}^2`],
          [-2 * v, letter],
        ]);
        return n === 1 ? `(${inner})` : `${n}(${inner})`;
      };
      const con = (n: number, v: number) =>
        n === 1 ? `${v * v}` : `${n}\\times ${v * v}`;
      return {
        branch:
          k === 1 && m === 1
            ? "제곱의 계수가 모두 1"
            : "제곱의 계수가 1이 아닌 문자가 있음",
        slots: [xyz([1, k, m, 0, 0, 0, -2 * a, -2 * k * b, -2 * m * c, K])],
        answer: `$${S}$`,
        steps: [
          `좌변을 문자마다 모으면 $${group(1, "x", a)}+${group(k, "y", b)}+${group(m, "z", c)}+${K}=0$이다.`,
          [
            `상수항 $${K}$를 $${a * a}+${con(k, b)}+${con(m, c)}$로 나누어 넣으면 $(${px})^2+${ky}+${mz}=0$이다.`,
            "두 문자만 완전제곱식으로 묶고 나머지 문자는 묶지 못했다.",
            "$x$, $y$, $z$에 대한 완전제곱식을 하나씩 만든 뒤 남는 상수항이 $0$임을 확인해도 된다.",
            `$${polyT([
              [1, "x^2"],
              [-2 * a, "x"],
            ])}$를 $(${shift("x", a)})^2-${a * a}$으로 묶어 $x=${-a}$로 보고 $x+y+z=${S - 2 * a}$로 구했다.`,
          ],
          [
            `$x$, $y$, $z$가 실수이므로 $(${px})^2\\geq 0$, $${ky}\\geq 0$, $${mz}\\geq 0$이고, 세 수의 합이 $0$이므로 $(${px})^2=0$, $(${py})^2=0$, $(${pz})^2=0$이다.`,
            "제곱한 값이 $0$ 이상이라는 것을 쓰지 않고 각각이 $0$이라고 하였다.",
            "세 수 가운데 하나라도 양수이면 합이 양수가 되므로 모두 $0$이어야 한다고 설명해도 된다.",
            `세 제곱 가운데 $(${px})^2$만 $0$이면 된다고 보아 $x=${a}$로 정하고 $y$, $z$는 $0$으로 두어 $x+y+z=${a}$로 구했다.`,
          ],
          [
            `따라서 $x=${a}$, $y=${b}$, $z=${c}$이다.`,
            "세 값 가운데 일부만 구했다.",
            `$${px}=0$, $${py}=0$, $${pz}=0$을 각각 풀어도 된다.`,
            `$(${py})^2=0$에서 $y=${-b}$로 써서 $x+y+z=${S - 2 * b}$로 구했다.`,
          ],
          `그러므로 $x+y+z=${S}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = numeric(`${s}=0`);
      const [x, y, z] = onlyRealPoint(f, 3).map(
        (v) => Math.round(v * 1e9) / 1e9,
      );
      need([x, y, z].every(Number.isInteger), "해가 정수가 아닙니다.");
      return res(
        x + y + z,
        [f(0, 0, 0)],
        [0],
        [eq("x", x), eq("y", y), eq("z", z)],
      );
    },
  }),
];
