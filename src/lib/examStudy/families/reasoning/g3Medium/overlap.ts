import type { ReasoningCase } from "../types";
import { frac, mark, read, third } from "./common";

type Facts = readonly [
  gaBlue: number,
  ga: number,
  naBlue: number,
  na: number,
  shared: number,
];

// Some strips rule out one colour at an end. On every strip a mixed middle
// would produce an additional fraction if the single-colour clue were lost.
const facts: readonly Facts[] = [
  [1, 5, 4, 7, 2],
  [5, 9, 2, 6, 3],
  [2, 8, 5, 10, 4],
  [7, 10, 1, 5, 3],
  [2, 5, 3, 7, 3],
  [3, 9, 2, 8, 4],
  [5, 6, 3, 8, 2],
  [3, 7, 7, 9, 3],
  [5, 7, 4, 9, 4],
  [7, 10, 5, 6, 3],
  [4, 6, 3, 8, 3],
  [6, 10, 6, 8, 4],
  [3, 6, 4, 7, 2],
  [3, 7, 5, 9, 3],
  [4, 9, 5, 10, 4],
  [2, 6, 3, 5, 2],
  [4, 8, 3, 6, 3],
  [4, 6, 5, 9, 2],
];

function make([gaBlue, ga, naBlue, na, shared]: Facts): ReasoningCase {
  const gaWhite = ga - gaBlue,
    naWhite = na - naBlue;
  const total = ga + na - shared;
  const together = gaBlue + naBlue;
  const canBlue = Math.min(gaBlue, naBlue) >= shared;
  const canWhite = Math.min(gaWhite, naWhite) >= shared;
  const answer = [
    ...(canBlue ? [frac(together - shared, total)] : []),
    ...(canWhite ? [frac(together, total)] : []),
  ].join(" 또는 ");
  const trial = (blue: boolean) => {
    const colour = blue ? "파란" : "흰";
    const left = blue ? gaBlue : gaWhite,
      right = blue ? naBlue : naWhite;
    if (left < shared || right < shared)
      return `겹친 칸이 모두 ${colour} 칸이라면 두 부분에 모두 ${colour} 칸이 적어도 $${shared}$칸 있어야 한다. 그런데 ${left < right ? "가" : "나"} 부분에는 $${Math.min(left, right)}$칸뿐이므로 이 경우는 불가능하다.`;
    const count = blue ? together - shared : together;
    return (
      `겹친 칸이 모두 ${colour} 칸이면 가에만 있는 ${colour} 칸은 $${left}-${shared}=${left - shared}$칸, 나에만 있는 ${colour} 칸은 $${right}-${shared}=${right - shared}$칸이다. ` +
      (blue
        ? `파란 칸도 겹친 만큼 한 번 빼므로 $${gaBlue}+${naBlue}=${together}$칸 중 $${together}-${shared}=${count}$칸을 센다.`
        : `파란 칸은 한 칸도 겹치지 않으므로 모두 $${gaBlue}+${naBlue}=${count}$칸이다.`) +
      ` 이때 전체에서 파란 부분은 ${frac(count, total)}이다.`
    );
  };
  const verify = (blue: boolean) => {
    const mid = blue ? shared : 0;
    return `겹친 부분에 파란 칸이 $${mid}$칸이면 왼쪽, 가운데, 오른쪽의 파란 칸 수는 차례로 $${gaBlue - mid}$칸, $${mid}$칸, $${naBlue - mid}$칸이다. 가 부분은 $${gaBlue - mid}+${mid}=${gaBlue}$칸, 나 부분은 $${mid}+${naBlue - mid}=${naBlue}$칸이 되어 두 분자와 맞는다.`;
  };
  return {
    parameters: { gaBlue, ga, naBlue, na, shared },
    branch:
      canBlue && canWhite
        ? "겹친 칸이 모두 파란색이거나 모두 흰색인 경우"
        : canBlue
          ? "흰 칸이 모자라 파란색으로 결정"
          : "파란 칸이 모자라 흰색으로 결정",
    content: `같은 크기의 파란 칸과 흰 칸이 한 줄로 이어진 띠가 있습니다. 왼쪽 끝부터 본 가 부분과 오른쪽 끝부터 본 나 부분이 띠 전체를 덮고, 두 부분은 $${shared}$칸만 겹칩니다. 겹친 칸은 모두 같은 색입니다. 파란 칸이 차지하는 부분은 가 부분의 ${frac(gaBlue, ga)}, 나 부분의 ${frac(naBlue, na)}입니다. 분수는 전체로 삼은 부분의 칸 수를 분모로, 그중 파란 칸 수를 분자로 씁니다. 띠 전체에서 파란 부분을 나타내는 분수를 모두 구하고, 빠짐없이 구한 이유를 써 보세요.`,
    answer,
    steps: [
      `두 분수의 전체가 서로 다르므로 먼저 각 부분의 칸 수를 읽는다. 가 부분은 $${ga}$칸 중 파란 칸이 $${gaBlue}$칸, 나 부분은 $${na}$칸 중 파란 칸이 $${naBlue}$칸이다.`,
      `두 부분의 칸 수를 더한 $${ga}+${na}=${ga + na}$칸에는 가운데 $${shared}$칸이 두 번씩 들어 있다. 한 번씩만 세면 띠 전체는 $${ga + na}-${shared}=${total}$칸이다.`,
      `가운데는 모두 파란 칸이거나 모두 흰 칸이다. 흰 칸 수는 가에서 $${ga}-${gaBlue}=${gaWhite}$칸, 나에서 $${na}-${naBlue}=${naWhite}$칸이다.`,
      trial(true),
      trial(false),
      `왼쪽에만 있는 $${ga}-${shared}=${ga - shared}$칸과 오른쪽에만 있는 $${na}-${shared}=${na - shared}$칸에 파란 칸을 놓고 나머지를 흰 칸으로 채워 확인한다.`,
      ...(canBlue ? [verify(true)] : []),
      ...(canWhite ? [verify(false)] : []),
      `따라서 가능한 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 부분의 전체와 파란 칸 수를 구별하고 겹친 $${shared}$칸을 한 번만 세어 분모 $${total}$을 정한다.`,
        `두 분모에서 가와 나의 칸 수 $${ga}$칸과 $${na}$칸을 읽는다.`,
        `가에만 있는 $${ga - shared}$칸, 가운데 $${shared}$칸, 나에만 있는 $${na - shared}$칸을 차례로 센다.`,
        `두 분모를 더한 $${ga + na}$을 그대로 전체 칸 수로 쓴다.`,
      ),
      mark(
        `두 부분에 파란 칸이 각각 $${gaBlue}$칸과 $${naBlue}$칸, 흰 칸이 $${gaWhite}$칸과 $${naWhite}$칸임을 이용하여 두 색 모두 따진다.`,
        `한 가지 색에 대해 양쪽 모두 $${shared}$칸씩 있는지 살핀다.`,
        `가운데 $${shared}$칸을 한 색으로 두고 양쪽 끝에 남은 자리만으로 두 기록을 만들 수 있는지 그려 본다.`,
        canBlue && canWhite
          ? "가운데가 어느 한 색일 때만 확인하고 다른 색도 가능함을 놓친다."
          : `한쪽에 $${shared}$칸보다 적게 있는 ${canBlue ? "흰" : "파란"} 칸을 가운데에 놓는다.`,
      ),
      mark(
        `겹쳐 센 파란 칸 수만큼 빼서 ${answer}을 얻고 각 부분의 기록을 다시 확인한다.`,
        `파란 칸 수를 합한 $${together}$칸에서 가운데의 파란 칸만 한 번 빼야 함을 안다.`,
        `각 경우 왼쪽, 가운데, 오른쪽에 놓은 파란 칸을 한 번씩 세어 $${total}$칸 중 몇 칸인지 쓴다.`,
        canBlue
          ? `가운데 파란 칸을 두 번 센 $${together}$칸을 그 경우의 분자로 쓴다.`
          : `겹친 칸이 모두 흰 칸인데도 파란 칸 수에서 $${shared}$를 뺀다.`,
      ),
    ],
  };
}

export const overlapFamily = third({
  id: "reasoning-g3-overlapping-fractions",
  title: "겹쳐 본 두 부분에서 띠 전체의 분수 찾기",
  section: "1-6-2 분수 알아보기(1)",
  insight:
    "분수마다 전체로 삼은 부분을 구분한다. 겹친 칸의 색에 따라 전체 칸 수와 파란 칸 수에서 따로 두 번 센 것을 바로잡는다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [k, a, n, b, m] = read(
      content,
      /^같은 크기의 파란 칸과 흰 칸이 한 줄로 이어진 띠가 있습니다\. 왼쪽 끝부터 본 가 부분과 오른쪽 끝부터 본 나 부분이 띠 전체를 덮고, 두 부분은 \$([1-9])\$칸만 겹칩니다\. 겹친 칸은 모두 같은 색입니다\. 파란 칸이 차지하는 부분은 가 부분의 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$, 나 부분의 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$입니다\. 분수는 전체로 삼은 부분의 칸 수를 분모로, 그중 파란 칸 수를 분자로 씁니다\. 띠 전체에서 파란 부분을 나타내는 분수를 모두 구하고, 빠짐없이 구한 이유를 써 보세요\.$/,
      figure,
    ).map(Number);
    if (k >= n || k >= m || a >= n || b >= m)
      throw new Error("올바른 두 부분을 만들 수 없습니다.");
    // Pick a solid middle block and try every blue count at either end.
    const results: number[] = [];
    for (const middle of [0, k]) {
      for (let left = 0; left <= n - k; left++) {
        if (left + middle !== a) continue;
        for (let right = 0; right <= m - k; right++) {
          if (right + middle === b) results.push(left + middle + right);
        }
      }
    }
    if (!results.length) throw new Error("같은 색으로 겹칠 수 없습니다.");
    return results
      .sort((x, y) => x - y)
      .map((x) => frac(x, n + (m - k)))
      .join(" 또는 ");
  },
});
