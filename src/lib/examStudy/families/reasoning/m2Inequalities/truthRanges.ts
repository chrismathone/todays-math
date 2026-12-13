import type { ReasoningCase } from "../types";
import {
  advanced,
  factor,
  flip,
  less,
  mark,
  ratio,
  read,
  signed,
  solving,
  type Sign,
} from "./common";

// Number to be true, followed by four [a,s,comparison,b,t] rows for a(x+s) vs bx+t.
const sheets = [
  [
    3,
    [
      [5, 1, ">", 3, 6],
      [4, -2, "\\ge ", 8, 8],
      [2, -2, "\\ge ", 4, -11],
      [6, 1, "\\ge ", 2, -10],
    ],
  ],
  [
    1,
    [
      [3, 1, "<", 7, -5],
      [4, -2, ">", 6, -12],
      [7, -2, "\\le ", 3, -36],
      [4, 1, ">", 2, -1],
    ],
  ],
  [
    3,
    [
      [3, -2, "\\ge ", 5, -4],
      [8, 1, ">", 4, -6],
      [6, -2, "<", 4, -2],
      [2, 1, "\\le ", 6, -6],
    ],
  ],
  [
    1,
    [
      [6, -2, "<", 2, -24],
      [5, -2, "\\le ", 3, -8],
      [4, 1, "\\le ", 8, 16],
      [2, 1, "<", 4, -3],
    ],
  ],
  [
    3,
    [
      [4, -2, "<", 2, -7],
      [3, -2, "\\ge ", 7, -18],
      [4, 1, "\\le ", 6, -2],
      [7, 1, "\\ge ", 3, -11],
    ],
  ],
  [
    1,
    [
      [4, -1, ">", 8, 4],
      [3, 1, "<", 5, 4],
      [8, 1, "\\ge ", 4, 30],
      [4, -2, "\\le ", 2, -1],
    ],
  ],
  [
    3,
    [
      [3, 2, "\\le ", 5, 3],
      [6, -2, "<", 2, 6],
      [6, -2, "\\le ", 4, -17],
      [2, 1, "\\le ", 6, 12],
    ],
  ],
  [
    1,
    [
      [7, 1, ">", 3, 19],
      [4, 1, ">", 2, 2],
      [3, -2, "\\ge ", 7, 10],
      [4, -2, "\\ge ", 6, -14],
    ],
  ],
  [
    3,
    [
      [6, -2, "\\le ", 4, -9],
      [4, 1, "<", 8, 28],
      [2, 1, "\\le ", 4, 3],
      [7, -2, "<", 3, -26],
    ],
  ],
  [
    1,
    [
      [4, 1, "<", 8, 26],
      [3, -2, "\\ge ", 5, -4],
      [6, 1, "\\ge ", 2, 18],
      [4, -2, "<", 2, -19],
    ],
  ],
  [
    3,
    [
      [4, 1, "\\le ", 6, -7],
      [7, 1, ">", 3, -1],
      [4, -2, "\\le ", 2, -3],
      [3, -2, "\\ge ", 7, -28],
    ],
  ],
  [
    1,
    [
      [8, -2, "<", 4, -26],
      [6, 1, ">", 4, 14],
      [2, -2, ">", 6, -6],
      [3, 1, "\\le ", 5, 4],
    ],
  ],
] as const;

const intro = "다음 네 일차부등식을 생각한다";
const labels = ["(가)", "(나)", "(다)", "(라)"];
const ask = (count: number) =>
  `이 중 정확히 ${count === 3 ? "세 개" : "한 개"}가 참이 되는 $x$의 범위를 모두 구하고 그 이유를 설명하시오`;
const band = (l: string, r: string, left: boolean, right: boolean) =>
  l === r ? `$x=${l}$` : `$${l}${less(left)}x${less(right)}${r}$`;

function make([count, rows]: (typeof sheets)[number]): ReasoningCase {
  const invert = count === 1;
  const printed: string[] = [],
    work: string[] = [];
  const rays = rows.map(([a, s, op, b, t], i) => {
    const m = a - b,
      n = t - a * s,
      label = labels[i];
    const side = m < 0 ? flip(op) : op;
    const end = ratio(n, m),
      closed = side.length > 1;
    const target: Sign = invert
      ? ({ "<": "\\ge ", ">": "\\le ", "\\le ": ">", "\\ge ": "<" } as const)[
          side
        ]
      : side;
    const ray = `$x${target}${end}$`;
    printed.push(`${label} $${a}(x${signed(s)})${op}${b}x${signed(t)}$`);
    work.push(
      `${label}에서 $${a}-${b}=${m}$, $${t}-${factor(a * s)}=${n}$이므로 $${m}x${op}${n}$이다. ${m < 0 ? "음수로 나누어 부등호를 뒤집으면" : "양수로 나누면"} $x${side}${end}$이다.${invert ? ` 따라서 거짓일 조건은 ${ray}이다.` : ""}`,
    );
    return {
      label,
      ray,
      end,
      value: n / m,
      lower: target === ">" || target === "\\ge ",
      closed: invert ? !closed : closed,
    };
  });
  const sorted = [...rays].sort((a, b) => a.value - b.value);
  const [l, r] = sorted.filter((x) => x.lower);
  const [u, v] = sorted.filter((x) => !x.lower);
  if (!(l.value <= u.value && u.value < r.value && r.value <= v.value))
    throw Error("네 경계의 순서를 확인하세요.");
  const explain = (a: typeof l, b: typeof l) => {
    const lead = `${a.label}의 ${a.ray}와 ${b.label}의 ${b.ray}`;
    if (a.value === b.value && !(a.closed && b.closed))
      return {
        range: "",
        line: `${lead}는 경계가 같지만 등호가 없는 조건이 있어 동시에 성립하지 않는다.`,
      };
    const range = band(a.end, b.end, a.closed, b.closed);
    return {
      range,
      line:
        a.value === b.value
          ? `${lead}는 같은 경계에서 모두 등호를 허용하므로 ${range} 하나만 가능하다.`
          : `${lead}를 동시에 만족하는 범위는 ${range}이다. 양 끝에서 각각 해당 조건이 등호를 허용할 때만 끝값을 포함한다.`,
    };
  };
  const first = explain(l, u),
    last = explain(r, v);
  const answer = [first.range, last.range].filter(Boolean).join(" 또는 ");
  const word = invert ? "거짓" : "참";
  return {
    parameters: { count, rows },
    branch:
      !first.range || !last.range
        ? "같은 경계 제외"
        : l.value === u.value || r.value === v.value
          ? "경계 한 점 포함"
          : "떨어진 두 구간",
    content: [intro, ...printed, ask(count)].join(". ") + ".",
    answer,
    steps: [
      invert
        ? "네 식 중 한 개만 참이라는 것은 세 개가 거짓이라는 뜻이다. 각 부등식을 푼 뒤 거짓이 되는 쪽으로 바꾸어 세되, 등호의 포함 여부도 바꾼다."
        : "먼저 네 부등식의 괄호를 풀고 미지수 항을 왼쪽으로 모은다. 경계값이 같아도 그 값에서 참이 되는지는 따로 확인해야 한다.",
      ...work,
      `이제 원래 부등식이 ${word}이 될 조건을 센다. 수직선에서 오른쪽으로 뻗는 두 범위는 ${l.label}의 ${l.ray}, ${r.label}의 ${r.ray}이다. 뒤의 조건을 만족하면 앞의 조건도 만족한다.`,
      `수직선에서 왼쪽으로 뻗는 두 범위는 ${u.label}의 ${u.ray}, ${v.label}의 ${v.ray}이다. 앞의 조건을 만족하면 뒤의 조건도 만족한다.`,
      `세 조건을 만족하려면 어느 한쪽의 두 조건이 모두 맞아야 한다. $${u.end}<${r.end}$이므로 ${u.label}와 ${r.label}의 조건은 동시에 맞을 수 없다. 따라서 네 조건이 모두 맞을 수도 없다.`,
      `왼쪽으로 뻗는 두 범위에 모두 들려면 더 좁은 ${u.label}의 조건이 맞아야 한다. 여기에 ${l.label}의 조건이 필요하다. ${first.line}`,
      `오른쪽으로 뻗는 두 범위에 모두 들려면 더 좁은 ${r.label}의 조건이 맞아야 한다. 여기에 ${v.label}의 조건이 필요하다. ${last.line}`,
      `두 경우에서 얻은 범위를 합치면 원래 부등식 중 정확히 ${invert ? "한 개" : "세 개"}가 참이 되는 범위는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `네 부등식을 정리하고 음수로 나눌 때 방향을 바꾸어 ${word}이 될 네 조건을 얻었다.`,
        `(가)에서 ${word}이 될 조건 ${rays[0].ray}를 구했다.`,
        `각 부등식에서 두 변이 같아지는 수와 그 양옆의 수를 대입해 ${word}인 방향과 등호를 판정했다.`,
        `${rays[0].label}에서 경계 $${rays[0].end}$의 포함 여부를 반대로 판정했다.`,
      ),
      mark(
        `같은 방향의 조건을 두 개씩 짝지어 ${r.label}와 ${u.label}가 각각 더 좁은 조건임을 설명했다.`,
        `${r.ray}를 만족하면 ${l.ray}도 만족함을 확인했다.`,
        `네 조건을 수직선에 따로 나타내고 $${u.end}$와 $${r.end}$를 기준으로 겹치는 개수를 비교했다.`,
        `${u.label}보다 ${v.label}의 조건이 더 좁다고 보았다.`,
      ),
      mark(
        `${u.label}와 ${r.label}의 조건은 양립할 수 없으므로 세 조건을 만족하는 경우가 두 묶음으로 나뉨을 밝혔다.`,
        `$${u.end}<${r.end}$에서 두 조건이 동시에 성립할 수 없음을 보였다.`,
        `하나만 제외하는 네 가지 선택을 나열하고 각 선택에서 나머지 세 조건의 공통 부분을 구했다.`,
        `${u.ray}와 ${r.ray}가 함께 성립한다고 판단했다.`,
      ),
      mark(
        `두 묶음의 공통 부분에서 경계값의 포함 여부를 따로 판정해 ${answer}를 얻었다.`,
        `경계 $${l.end}$에서 네 식 중 참인 식의 개수를 확인했다.`,
        `경계마다 원래 식의 참과 거짓을 직접 세고 이웃한 두 경계 사이에서는 개수가 변하지 않음을 설명했다.`,
        `경계 $${v.end}$에서 참인 개수를 그 바로 왼쪽이나 오른쪽과 같다고 근거 없이 가정했다.`,
      ),
    ],
  };
}

export const truthRanges = advanced({
  id: "reasoning-m2-inequalities-truth-ranges",
  section: solving,
  title: "네 부등식 중 정해진 개수만 참인 범위",
  insight:
    "같은 방향의 해를 비교해 가능한 묶음을 빠짐없이 찾아야 한다. 두 경계가 겹치면 그 점만 따로 답이 되거나 제외될 수 있다.",
  cases: sheets.map(make),
  solve(content, figure) {
    const row =
      /\((가|나|다|라)\) \$([2-9])\(x([+-][1-9]\d?)\)(<|>|\\le |\\ge )([2-9])x([+-][1-9]\d?)\$/;
    const parts = read(
      content,
      figure,
      intro,
      row,
      row,
      row,
      row,
      /이 중 정확히 (세 개|한 개)가 참이 되는 \$x\$의 범위를 모두 구하고 그 이유를 설명하시오/,
    );
    const wanted = parts[5][0] === "세 개" ? 3 : 1;
    // Test the original four comparisons at every crossing, and on each
    // intervening open interval. Each test uses one positive denominator.
    const checks = parts.slice(1, 5).map(([label, A, S, op, B, T], i) => {
      const [a, s, b, t] = [A, S, B, T].map(Number);
      if (a === b || label !== "가나다라"[i])
        throw Error("부등식의 순서와 일차항을 확인하세요.");
      const difference = (x: number, d: number) =>
        a * (x + s * d) - (b * x + t * d);
      const zero = difference(0, 1),
        slope = difference(1, 1) - zero;
      return {
        n: -zero * Math.sign(slope),
        d: Math.abs(slope),
        test: (x: number, d: number) => {
          const delta = difference(x, d);
          return op === "<"
            ? delta < 0
            : op === ">"
              ? delta > 0
              : op === "\\ge "
                ? delta >= 0
                : delta <= 0;
        },
      };
    });
    const good = (n: number, d: number) =>
      checks.filter((c) => c.test(n, d)).length === wanted;
    const points = checks
      .sort((a, b) => a.n * b.d - b.n * a.d)
      .filter((p, i, all) => !i || p.n * all[i - 1].d !== p.d * all[i - 1].n);
    const first = points[0],
      last = points.at(-1)!;
    if (good(first.n - first.d, first.d) || good(last.n + last.d, last.d))
      throw Error("유한한 범위가 필요합니다.");
    const hits = points.map((p) => good(p.n, p.d));
    const between = points.slice(1).map((p, i) => {
      const q = points[i];
      return good(p.n * q.d + q.n * p.d, 2 * p.d * q.d);
    });
    const ends = points.map((p) => ratio(p.n, p.d));
    const ranges: string[] = [];
    for (let i = 0; i < points.length; i++) {
      if (hits[i] && !between[i - 1] && !between[i])
        ranges.push(`$x=${ends[i]}$`);
      if (!between[i] || (hits[i] && between[i - 1])) continue;
      let j = i + 1;
      while (hits[j] && between[j]) j++;
      ranges.push(band(ends[i], ends[j], hits[i], hits[j]));
    }
    if (!ranges.length) throw Error("조건에 맞는 수가 없습니다.");
    return ranges.join(" 또는 ");
  },
});
