import {
  add,
  family,
  F,
  fraction,
  list,
  mark,
  n,
  only,
  p,
  range,
  sub,
} from "./shared";

const names = ["가", "나", "다"];

export const sameDenominator = [
  family({
    key: "nearest-ticket-above-the-line",
    lesson: 4,
    difficulty: "심화하",
    title: "기준을 막 넘는 분수표",
    insight: "기준과 같은 분수를 제외하고 분자 차가 가장 작은 통과표를 고른다.",
    prerequisites: [p.copies, p.subtract],
    prompt: F`크기가 같은 네 장의 띠를 각각 똑같이 $@$칸으로 나누어 색칠했습니다. 색칠한 칸은 가, 나, 다 띠에서 각각 $@$칸, $@$칸, $@$칸이고, 기준 띠의 색칠한 부분은 $\frac{@}{@}$입니다. 기준보다 큰 것 중에서 가장 작은 색칠 부분을 골라 띠의 이름과 분수를 쓰고 기준과 몇 칸 차이가 나는지 설명하세요.`,
    editions: [
      [11, 3, 8, 6, 4, 11],
      [12, 10, 4, 7, 7, 12],
      [13, 9, 10, 4, 6, 13],
      [14, 5, 11, 8, 5, 14],
    ],
    answer: ([i, m, d, gap]) =>
      `${names[i]} 띠, ${fraction(m, d)}, ${n(gap)}칸`,
    explain([d, a, b, c, line]) {
      const sizes: number[] = [a, b, c];
      const candidates = sizes.filter((x) => x > line);
      const m = Math.min(...candidates);
      return [
        [sizes.indexOf(m), m, d, m - line],
        mark(
          `전체 크기와 분모 ${n(d)}가 모두 같아 한 칸의 크기가 같다. 따라서 각 띠의 분자를 칸 수 그대로 비교할 수 있다.`,
          "분모가 같고 한 칸의 크기도 같다고 했다.",
          "한 칸의 크기를 중심으로 분수를 해석할 수 있다.",
          "색칠한 부분의 크기를 분모만으로 판단했다.",
        ),
        mark(
          `가, 나, 다 띠의 분자는 ${list(sizes)}이다. 그중 기준 분자 ${n(line)}보다 큰 것은 ${list(candidates)}이고 기준과 같은 칸 수는 포함하지 않는다.`,
          "기준보다 큰 분자를 하나 이상 바르게 골랐다.",
          "같은 크기 칸을 기준 띠에 맞추고 남는 칸이 있는 것만 골라도 된다.",
          "기준과 같은 것도 골랐다.",
        ),
        mark(
          `남은 분자 중 가장 작은 것은 ${n(m)}이다. 이 띠는 ${names[sizes.indexOf(m)]} 띠이고 색칠한 부분은 ${fraction(m, d)}이다. 기준과의 차는 ${sub(m, line)}칸이다.`,
          "띠와 분수 또는 기준과의 차를 바르게 구했다.",
          "기준 위에 있는 각 띠의 초과 칸을 비교해도 된다.",
          "기준보다 큰 것 중 가장 큰 분수를 골랐다.",
        ),
      ];
    },
    solve([d, a, b, c, line, denominator]) {
      if (d !== denominator) throw Error("같은 분모가 필요합니다.");
      const ranked = [a, b, c]
        .map((m, i) => ({ m, i }))
        .sort((x, y) => x.m - y.m);
      const index = ranked.findIndex(({ m }) => m > line);
      const { m, i } = ranked[index];
      return [
        [i, m, d, m - line],
        [[n(d)], [n(line), n(m)], [fraction(m, d), sub(m, line)]],
      ];
    },
  }),
  family({
    key: "rank-after-one-blurred-mark",
    lesson: 4,
    difficulty: "심화하",
    title: "잘못 센 표시를 빼고 다시 비교",
    insight:
      "한 띠의 표시를 정정한 결과가 다른 띠와 같은 분수를 이루는지 판정한다.",
    prerequisites: [p.numer, p.subtract],
    prompt: F`크기가 같은 가, 나, 다 띠를 각각 똑같이 $@$칸으로 나누었습니다. 표시한 부분의 기록은 가가 $\frac{@}{@}$, 나가 $\frac{@}{@}$, 다가 $\frac{@}{@}$입니다. 가에서 표시하지 않은 $@$칸을 표시했다고 잘못 셌습니다. 고친 뒤 표시한 부분이 서로 같은 두 띠의 이름과 그 분수를 쓰고, 남은 띠와도 비교하세요.`,
    editions: [
      [10, 8, 10, 5, 10, 4, 10, 3],
      [11, 9, 11, 4, 11, 7, 11, 2],
      [12, 10, 12, 7, 12, 9, 12, 3],
      [13, 11, 13, 10, 13, 6, 13, 5],
    ],
    answer: ([partner, m, d, other]) =>
      `가와 ${names[partner]}, ${fraction(m, d)}, ${fraction(other, d)}보다 ${m > other ? "큼" : "작음"}`,
    explain([d, a, , b, , c, , error]) {
      const m = a - error;
      const partner = m === b ? 1 : 2;
      const other = partner === 1 ? c : b;
      return [
        [partner, m, d, other],
        mark(
          `잘못 센 칸도 띠의 일부이므로 분모 ${n(d)}는 그대로이다. 가에서 실제로 표시한 칸은 분자에서 잘못 센 칸을 뺀 ${sub(a, error)}칸이다.`,
          "표시 여부만 바뀌고 전체는 그대로임을 확인했다.",
          "실제 표시 칸과 잘못 센 칸을 구분해도 된다.",
          "잘못 센 칸을 분모에서도 뺐다.",
        ),
        mark(
          `한 칸의 크기가 같고 분모가 같으므로 분자가 같은 표시 부분은 크기도 같다. 가와 ${names[partner]}의 분자는 ${n(m)}으로 같아 공통 분수는 ${fraction(m, d)}이다.`,
          "같은 띠 두 장 또는 공통 분수를 맞혔다.",
          "두 띠의 표시 칸을 일대일로 짝지어도 된다.",
          "고치기 전 가의 분자를 사용했다.",
        ),
        mark(
          `남은 ${names[3 - partner]} 띠의 분수는 ${fraction(other, d)}이다. 그 분자 ${n(other)}가 ${n(m)}보다 ${other > m ? "크므로" : "작으므로"} 공통 분수는 남은 띠의 분수보다 ${m > other ? "크다" : "작다"}.`,
          "나머지 띠와의 큰 작음을 바르게 말했다.",
          "남은 띠와 한 칸씩 대응하여 남는 쪽을 찾아도 된다.",
          "분모가 같다는 이유만으로 세 분수가 모두 같다고 했다.",
        ),
      ];
    },
    solve([d, a, da, b, db, c, dc, error]) {
      if ([da, db, dc].some((x) => x !== d))
        throw Error("같은 분모가 필요합니다.");
      const values = [a - error, b, c];
      const partner = only([1, 2].filter((i) => values[i] === values[0]));
      return [
        [partner, values[0], d, values[3 - partner]],
        [
          [sub(a, error)],
          [fraction(values[0], d)],
          [fraction(values[3 - partner], d)],
        ],
      ];
    },
  }),
  family({
    key: "pass-both-days-with-one-badge",
    lesson: 4,
    difficulty: "심화중",
    title: "두 검사 날에 맞는 표시 수",
    insight:
      "첫날의 상한과 둘째 날의 새 기준에서 생기는 하한을 처음 표시 수로 맞춘다.",
    prerequisites: [p.copies, p.subtract],
    prompt: F`길이가 같은 여러 띠를 각각 똑같이 $@$칸으로 나누었습니다. 가 띠의 처음 표시한 부분은 기준 띠의 $\frac{@}{@}$보다 작습니다. 다음 날 가 띠에 빈칸 $@$개를 더 표시했고, 기준 띠는 표시를 모두 고쳐 $\frac{@}{@}$가 되었습니다. 다음 날 가의 표시 부분은 새 기준보다 큽니다. 가의 처음 표시가 적어도 한 칸이라면 가능한 처음 분수를 모두 구하고 이유를 설명하세요.`,
    editions: [
      [12, 8, 12, 3, 8, 12],
      [13, 9, 13, 4, 10, 13],
      [14, 10, 14, 4, 10, 14],
      [15, 11, 15, 5, 10, 15],
    ],
    answer: ([d, ...xs]) => xs.map((x) => fraction(x, d)).join(", "),
    explain([d, first, , inc, next]) {
      const min = next - inc + 1;
      const max = first - 1;
      const candidates = range(min, max);
      return [
        [d, ...candidates],
        mark(
          `띠의 길이와 분모가 같아 같은 크기의 칸을 센다. 첫날 가가 기준보다 작으려면 가의 분자가 ${n(first)}보다 작아야 하므로 최대 ${sub(first, 1)}이다.`,
          "첫날 기준과 같으면 안 된다고 판단했다.",
          "작은 것부터 첫날에 맞는 칸 수를 적어도 된다.",
          "첫날 기준과 같은 경우를 포함했다.",
        ),
        mark(
          `다음 날은 새 기준의 ${n(next)}칸보다 적어도 한 칸 더 많아야 한다. 가의 분자가 ${add(next, 1)} 이상이어야 하므로 추가한 ${n(inc)}칸을 되돌리면 처음 분자는 적어도 ${sub(next + 1, inc)}이다.`,
          "다음 날의 기준에 한 칸을 더하는 이유를 설명했다.",
          "처음 후보에 새로 표시한 칸을 실제로 더해 판정해도 된다.",
          "새 기준이 다음 날에만 쓰인다는 점을 놓쳤다.",
        ),
        mark(
          `처음 분자는 두 조건이 겹치는 ${list(candidates)}이다. 각 경우에 표시를 ${n(inc)}칸 더해도 전체 ${n(d)}칸 안에 든다. 처음 분수는 ${candidates.map((x) => fraction(x, d)).join(", ")}이다.`,
          "후보의 범위를 옳게 좁혔다.",
          "가능한 처음 칸에 새 표시를 더해 전체도 넘지 않는지 확인할 수 있다.",
          "한 날의 조건만 맞는 후보도 답에 넣었다.",
        ),
      ];
    },
    solve([d, first, df, inc, next, dn]) {
      if (df !== d || dn !== d) throw Error("같은 분모가 필요합니다.");
      const choices = range(1, d).filter(
        (x) => x < first && x + inc > next && x + inc <= d,
      );
      return [
        [d, ...choices],
        [[sub(first, 1)], [sub(next + 1, inc)], [list(choices)]],
      ];
    },
  }),
  family({
    key: "least-stamps-with-run-rule",
    lesson: 4,
    difficulty: "심화상",
    title: "묶음 도장으로 순서를 만들기",
    insight:
      "나가 가보다 큰 최소 묶음 수를 먼저 찾고, 그때 다에 필요한 최소 묶음과 더 큰 배정이 이길 수 없는 이유를 연결한다.",
    prerequisites: [p.copies, p.groups, p.subtract],
    prompt: F`길이가 같은 세 띠를 각각 똑같이 $@$칸으로 나누었습니다. 가는 $\frac{@}{@}$가 표시돼 있고, 나와 다는 각각 $@$칸, $@$칸이 표시돼 있습니다. 가는 그대로 둡니다. 나에는 한 번에 빈칸 $@$개씩, 다에는 한 번에 빈칸 $@$개씩 도장을 찍을 수 있습니다. 세 띠에서 표시한 부분의 분수가 가, 나, 다 순서로 커지게 하려 합니다. 도장을 찍는 전체 횟수를 가장 작게 할 때 나와 다의 분수와 전체 횟수를 구하고 이유를 설명하세요.`,
    editions: [
      [15, 5, 15, 2, 3, 2, 3],
      [16, 7, 16, 3, 4, 3, 2],
      [18, 8, 18, 2, 6, 3, 4],
      [20, 9, 20, 4, 6, 2, 3],
    ],
    answer: ([b, c, d, count]) =>
      `${fraction(b, d)}, ${fraction(c, d)}, ${n(count)}회`,
    explain([d, a, , b, c, stepB, stepC]) {
      const triesB = Math.floor((a - b) / stepB) + 1;
      const endB = b + triesB * stepB;
      const triesC = Math.floor((endB - c) / stepC) + 1;
      const endC = c + triesC * stepC;
      return [
        [endB, endC, d, triesB + triesC],
        mark(
          `분모 ${n(d)}가 같고 한 칸의 크기도 같으므로 분자가 가, 나, 다 순서로 커야 한다. 나에서 가능한 칸 수를 작은 것부터 쓰면 ${list(range(0, triesB).map((i) => b + i * stepB))}이다. 가의 ${n(a)}칸보다 처음 커지는 것은 ${n(endB)}칸으로 ${n(triesB)}회가 든다.`,
          "나의 분자가 가보다 반드시 커야 한다는 데까지 설명했다.",
          "가보다 한 칸 많은 수를 먼저 정해 나의 도장 묶음으로 닿을 수 있는지 살펴도 된다.",
          "나와 가의 크기가 같은 경우를 허용했다.",
        ),
        mark(
          `다의 분자는 나의 최소 ${n(endB)}보다 커야 한다. 다에서 가능한 칸 수는 처음부터 ${list(range(0, triesC).map((i) => c + i * stepC))}이다. 처음 조건에 맞는 것은 ${n(endC)}칸으로 ${n(triesC)}회가 든다. 두 띠 모두 전체 칸 수를 넘지 않는다.`,
          "다의 분자가 나보다 커야 한다고 했다.",
          "다의 처음 칸 수에 도장 한 번씩의 칸을 쌓아도 된다.",
          "다의 크기를 가와만 비교했다.",
        ),
        mark(
          `나에 한 번이라도 더 찍으면 나의 분자가 커져 다에 필요한 도장을 줄일 수 없다. 최솟값은 ${add(triesB, triesC)}회이며 이때 나와 다는 ${fraction(endB, d)}, ${fraction(endC, d)}이다.`,
          "전체 횟수 또는 두 분수를 정확히 구했다.",
          "한 띠씩 필요한 최소 횟수를 하한으로 두고 두 하한을 동시에 달성함을 보일 수 있다.",
          "나에서 도장을 덜 찍어도 세 분수의 순서가 맞는다고 했다.",
        ),
      ];
    },
    solve([d, a, da, b, c, stepB, stepC]) {
      if (da !== d) throw Error("같은 분모가 필요합니다.");
      const options = range(0, d).flatMap((i) =>
        range(0, d).flatMap((j) => {
          const endB = b + i * stepB,
            endC = c + j * stepC;
          return a < endB && endB < endC && endC <= d
            ? [{ i, j, endB, endC }]
            : [];
        }),
      );
      const min = Math.min(...options.map(({ i, j }) => i + j));
      const { i, j, endB, endC } = only(
        options.filter((o) => o.i + o.j === min),
      );
      return [
        [endB, endC, d, min],
        [
          [n(endB), n(i)],
          [n(endC), n(j)],
          [add(i, j), fraction(endB, d), fraction(endC, d)],
        ],
      ];
    },
  }),
];
