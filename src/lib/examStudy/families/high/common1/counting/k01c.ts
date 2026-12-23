/**
 * HC10301 경우의 수 — 심화상.
 *
 * 학생이 정할 것이 둘 이상이다: 무엇으로 경우를 나눌지, 그리고 경우마다 무엇이 바뀌는지.
 * 순열 · 조합의 수의 기호는 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  count,
  fresh,
  int,
  need,
  range,
  readTowns,
  tuples,
  walks,
} from "./check";
import {
  placed,
  row,
  rows,
  sumT,
  timesT,
  townFigure,
  type At,
  type Town,
} from "./kit";
import { AND_RULE, HOW, INEQUALITY, OR_RULE, OVERLAP } from "./names";

const DICE = range(1, 6);
const total = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
const list = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");
const ORD = ["", "첫째", "둘째", "셋째", "넷째", "다섯째"];

/** 앞자리부터 끝 숫자별 개수를 넘긴다. ok(i, j)는 앞 숫자 i 다음에 j가 올 수 있는지. */
function digitTables(
  d: number,
  n: number,
  ok: (i: number, j: number) => boolean,
  lead = false,
) {
  const digits = range(0, d);
  let t: number[] = digits.map((j) => (j || lead ? 1 : 0));
  const out = [t];
  for (let p = 2; p <= n; p++) {
    const prev = t;
    t = digits.map((j) => total(digits.map((i) => (ok(i, j) ? prev[i] : 0))));
    out.push(t);
  }
  return out;
}

/** 바닥(0번째)에서 j번째 계단까지 한 번에 1개부터 m개까지 오르는 방법의 수 */
function climbs(n: number, m: number) {
  const f = [1];
  for (let j = 1; j <= n; j++)
    f.push(
      total(
        range(1, m)
          .filter((s) => s <= j)
          .map((s) => f[j - s]),
      ),
    );
  return f;
}

/** 마을 그림에서 한 번 지난 마을을 다시 지나지 않는 길 전부(이름의 차례로) */
function paths(
  roads: readonly (readonly [string, string])[],
  from: string,
  to: string,
) {
  const near = (u: string) =>
    roads.flatMap(([a, b]) => (a === u ? [b] : b === u ? [a] : [])).sort();
  const out: string[][] = [];
  const go = (p: string[]) => {
    const at = p[p.length - 1];
    if (at === to) return void out.push(p);
    for (const w of near(at)) if (!p.includes(w)) go([...p, w]);
  };
  go([from]);
  return out;
}
const edgesOf = (p: readonly string[]) =>
  p.slice(1).map((u, i) => [p[i], u].sort().join("|"));

export const k01c: readonly HighSpec[] = [
  /* ── 심화상 객관식 ── */
  spec({
    key: "neighbouring-digits-close",
    format: "객관식",
    difficulty: "심화상",
    title: "이웃한 자리의 숫자의 차가 정해진 수 이하인 자연수",
    ability: "reasoning",
    plan: "앞자리부터 차례로, 그 자리까지 만든 수를 끝 숫자로 나누어 센 개수를 다음 자리로 넘긴다.",
    why: "끝 숫자로 경우를 나누어야 다음 자리에 올 숫자가 정해진다는 판단과, 맨 앞자리에 0이 올 수 없고 끝의 숫자는 이웃이 적다는 판단이 함께 필요하다.",
    concepts: [1, 3],
    pre: [OR_RULE, HOW],
    prompt: `$0$부터 $@$까지의 숫자 가운데에서 같은 숫자를 여러 번 써도 되도록 골라 $@$자리 자연수를 만들 때, 이웃한 두 자리의 숫자의 차가 $@$ 이하인 수의 개수는? (단, 두 숫자의 차는 큰 수에서 작은 수를 뺀 값이고, 두 숫자가 같으면 차는 $0$이다.)`,
    args: [
      [4, 3, 1, 1],
      [3, 4, 1, 2],
      [5, 3, 2, 3],
      [4, 4, 2, 4],
      [6, 4, 1, 5],
    ] as [d: number, n: number, k: number, at: At][],
    make(d: number, n: number, k: number, at: At) {
      need(k < d, "차의 조건이 쓰이지 않습니다.");
      const tables = digitTables(d, n, (i, j) => Math.abs(i - j) <= k);
      const v = total(tables[n - 1]);
      const lead = total(
        digitTables(d, n, (i, j) => Math.abs(i - j) <= k, true)[n - 1],
      );
      const up = total(
        digitTables(d, n, (i, j) => j - i >= 0 && j - i <= k)[n - 1],
      );
      const differ = total(
        digitTables(
          d,
          n,
          (i, j) => Math.abs(i - j) >= 1 && Math.abs(i - j) <= k,
        )[n - 1],
      );
      const strict = total(
        digitTables(d, n, (i, j) => Math.abs(i - j) < k)[n - 1],
      );
      const edges = d * (2 * k + 1) ** (n - 1);
      const early = total(tables[n - 2]);
      const all = d * (d + 1) ** (n - 1);
      const extra = total(
        digitTables(d, n + 1, (i, j) => Math.abs(i - j) <= k)[n],
      );
      return {
        branch: k === 1 ? "차가 1 이하" : "차가 2 이하",
        slots: [d, n, k],
        answer: `$${v}$`,
        steps: [
          `다음 자리에 올 수 있는 숫자는 바로 앞 자리의 숫자에 따라 정해지므로, 앞자리부터 차례로 그 자리까지 만든 것을 끝 숫자로 경우를 나누어 센다. 끝 숫자가 다르면 경우끼리 겹치지 않는다.`,
          `맨 앞자리에는 $0$이 올 수 없으므로 첫째 자리까지 끝 숫자가 $0$부터 $${d}$까지인 것은 차례로 ${list(tables[0])}개이다.`,
          `끝 숫자가 $j$인 것의 개수는 바로 앞 자리의 숫자가 $j$와의 차가 $${k}$ 이하인 것의 개수를 모두 더한 것이다. $0$이나 $${d}$처럼 끝에 있는 숫자는 앞에 올 수 있는 숫자가 적다.`,
          ...tables
            .slice(1)
            .map(
              (t, i) =>
                `${ORD[i + 2]} 자리까지 끝 숫자가 $0$부터 $${d}$까지인 것은 차례로 ${list(t)}개이다.`,
            ),
          `따라서 구하는 수의 개수는 $${sumT(tables[n - 1])}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              early,
              `${ORD[n - 1]} 자리까지 센 것을 답으로 써 $${early}$로 구했다.`,
            ],
            [
              strict,
              `차가 $${k}$인 경우를 빼고 $${k}$보다 작은 경우만 세어 $${strict}$로 구했다.`,
            ],
            [
              differ,
              `같은 숫자가 이웃하는 경우를 빼고 세어 $${differ}$로 구했다.`,
            ],
            [
              up,
              `다음 자리의 숫자가 앞 자리의 숫자보다 크거나 같은 경우만 세어 $${up}$로 구했다.`,
            ],
            [
              edges,
              `어느 숫자 다음에나 $${2 * k + 1}$개의 숫자가 올 수 있다고 보아 $${timesT([d, ...Array(n - 1).fill(2 * k + 1)])}=${edges}$로 구했다.`,
            ],
            [lead, `맨 앞자리에 $0$이 오는 것까지 세어 $${lead}$로 구했다.`],
            [
              all,
              `이웃한 숫자의 조건을 쓰지 않고 만들 수 있는 $${n}$자리 자연수 $${timesT([d, ...Array(n - 1).fill(d + 1)])}=${all}$개를 모두 세었다.`,
            ],
            [
              extra,
              `한 자리를 더 세어 $${n + 1}$자리 자연수의 개수 $${extra}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([d, n, k]) {
      fresh();
      const [D, N, K] = [d, n, k].map(int);
      need(
        D <= 6 && N >= 2 && N <= 5 && K >= 1 && K < D,
        "조건이 알맞지 않습니다.",
      );
      const nums = tuples(range(1, N).map((p) => range(p === 1 ? 1 : 0, D)));
      const v = count(nums, (t) =>
        t.every((x, i) => i === 0 || Math.abs(x - t[i - 1]) <= K),
      );
      return res(v);
    },
  }),
  spec({
    key: "stairs-step-or-skip",
    format: "객관식",
    difficulty: "심화상",
    title: "정한 계단을 밟거나 밟지 않고 오르는 방법",
    ability: "problem_solving",
    plan: "바닥에서 각 계단까지 오르는 방법의 수를 마지막 한 번의 걸음으로 나누어 차례로 구하고, 정한 계단을 밟는 방법은 그 계단에서 끊어 곱의 법칙으로 센다.",
    why: "마지막 걸음으로 경우를 나누어 아래 계단의 수를 더한다는 판단과, 정한 계단을 밟는 것과 밟지 않는 것을 나누어 세는 판단이 함께 필요하다.",
    concepts: [1, 2, 3],
    pre: [OR_RULE, AND_RULE, HOW],
    // 형식: 밟지 않음(0, 1) · 반드시 밟음(2, 3), 한 번에 두 개까지(짝) · 세 개까지(홀)
    prompt: [
      `계단 $@$개를 한 번에 $1$개 또는 $2$개씩 오를 때, 아래에서 $@$번째 계단은 밟지 않고 맨 위의 계단까지 오르는 방법의 수는? (단, 처음에는 바닥에 서 있고, 한 번에 오르는 계단의 개수를 차례로 늘어놓은 것이 다르면 다른 방법으로 본다.)`,
      `계단 $@$개를 한 번에 $1$개, $2$개 또는 $3$개씩 오를 때, 아래에서 $@$번째 계단은 밟지 않고 맨 위의 계단까지 오르는 방법의 수는? (단, 처음에는 바닥에 서 있고, 한 번에 오르는 계단의 개수를 차례로 늘어놓은 것이 다르면 다른 방법으로 본다.)`,
      `계단 $@$개를 한 번에 $1$개 또는 $2$개씩 오를 때, 아래에서 $@$번째 계단은 반드시 밟고 맨 위의 계단까지 오르는 방법의 수는? (단, 처음에는 바닥에 서 있고, 한 번에 오르는 계단의 개수를 차례로 늘어놓은 것이 다르면 다른 방법으로 본다.)`,
      `계단 $@$개를 한 번에 $1$개, $2$개 또는 $3$개씩 오를 때, 아래에서 $@$번째 계단은 반드시 밟고 맨 위의 계단까지 오르는 방법의 수는? (단, 처음에는 바닥에 서 있고, 한 번에 오르는 계단의 개수를 차례로 늘어놓은 것이 다르면 다른 방법으로 본다.)`,
    ],
    args: [
      [8, 2, 4, false, 1],
      [7, 3, 4, false, 2],
      [9, 3, 3, false, 3],
      [9, 2, 5, true, 4],
      [8, 3, 5, true, 5],
    ] as [n: number, m: number, k: number, must: boolean, at: At][],
    make(n: number, m: number, k: number, must: boolean, at: At) {
      need(k >= 2 && k <= n - 2, "정한 계단이 끝에 너무 가깝습니다.");
      const f = climbs(n, m);
      const through = f[k] * f[n - k];
      const v = must ? through : f[n] - through;
      const other = must ? f[n] - through : through;
      const f2 = climbs(n, 2);
      const two = must ? f2[k] * f2[n - k] : f2[n] - f2[k] * f2[n - k];
      const hop = f[k - 1] * f[n - k - 1];
      return {
        form: (must ? 2 : 0) + (m === 3 ? 1 : 0),
        branch: m === 2 ? "한 번에 두 개까지" : "한 번에 세 개까지",
        slots: [n, k],
        answer: `$${v}$`,
        steps: [
          `바닥을 $0$번째로 보고, 바닥에서 $j$번째 계단까지 오르는 방법의 수를 $j$가 작은 것부터 센다. $j$번째 계단에 오르는 마지막 한 걸음이 계단 몇 개인지로 경우를 나누면 겹치지 않으므로, 바로 아래 ${m === 2 ? "두" : "세"} 계단까지의 수를 더한다.`,
          `바닥에 서 있는 것은 아직 한 걸음도 오르지 않은 한 가지이므로 $0$번째의 수는 $1$이다. 아래에 ${m === 2 ? "두" : "세"} 계단이 다 있지 않은 ${m === 2 ? "$1$번째 계단은 바닥에서 한 걸음에 오르는 것뿐이므로 바닥의 수만" : "$1$번째, $2$번째 계단은 바닥까지 있는 것만"} 더한다.`,
          `따라서 $0$번째부터 $${n}$번째 계단까지 차례로 ${list(f)}가지이다.`,
          `$${k}$번째 계단을 밟는 방법은 바닥에서 $${k}$번째 계단까지 오른 뒤 거기서 맨 위까지 오르는 것이다. $${k}$번째 계단에서 맨 위까지 오르는 방법의 수는 계단 $${n - k}$개를 오르는 방법의 수와 같으므로 곱의 법칙에 의하여 $${f[k]}\\times ${f[n - k]}=${through}$이다.`,
          must
            ? `$${k}$번째 계단을 밟는 방법은 모두 이렇게 한 번씩 세어진다.`
            : `$${k}$번째 계단을 밟지 않는 방법은 모든 방법 가운데 $${k}$번째 계단을 밟는 방법을 뺀 것이므로 $${f[n]}-${through}=${v}$이다.`,
          `따라서 구하는 방법의 수는 $${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            must
              ? [
                  f[k] + f[n - k],
                  `$${k}$번째 계단까지 오르는 방법과 그 위를 오르는 방법의 수를 곱하지 않고 더해 $${f[k]}+${f[n - k]}=${f[k] + f[n - k]}$로 구했다.`,
                ]
              : [
                  f[n] - f[k] - f[n - k],
                  `$${k}$번째 계단을 밟는 방법의 수를 $${f[k]}\\times ${f[n - k]}$가 아니라 $${f[k]}+${f[n - k]}$로 구해 $${f[n]}-${f[k]}-${f[n - k]}=${f[n] - f[k] - f[n - k]}$로 구했다.`,
                ],
            [
              other,
              must
                ? `$${k}$번째 계단을 밟지 않는 방법의 수 $${f[n]}-${through}=${other}$를 답으로 썼다.`
                : `$${k}$번째 계단을 밟는 방법의 수 $${through}$를 답으로 썼다.`,
            ],
            [
              f[n],
              `$${k}$번째 계단의 조건을 쓰지 않고 모든 방법 $${f[n]}$가지를 답으로 썼다.`,
            ],
            [
              two,
              `한 번에 $1$개 또는 $2$개씩만 오른다고 보아 $${two}$로 구했다.`,
            ],
            [
              hop,
              `$${k}$번째 계단을 건너뛰는 것을 $${k - 1}$번째에서 $${k + 1}$번째로 가는 것만 보아 $${f[k - 1]}\\times ${f[n - k - 1]}=${hop}$으로 구했다.`,
            ],
            must
              ? [
                  f[k] * f[n - k + 1],
                  `$${k}$번째 계단에서 맨 위까지를 계단 $${n - k + 1}$개로 보아 $${f[k]}\\times ${f[n - k + 1]}=${f[k] * f[n - k + 1]}$로 구했다.`,
                ]
              : [
                  f[n] - f[k] * f[n - k + 1],
                  `$${k}$번째 계단에서 맨 위까지를 계단 $${n - k + 1}$개로 보아 $${f[n]}-${f[k]}\\times ${f[n - k + 1]}=${f[n] - f[k] * f[n - k + 1]}$로 구했다.`,
                ],
            must
              ? [
                  f[k - 1] * f[n - k],
                  `바닥에서 $${k}$번째 계단까지를 계단 $${k - 1}$개로 보아 $${f[k - 1]}\\times ${f[n - k]}=${f[k - 1] * f[n - k]}$로 구했다.`,
                ]
              : [
                  f[n] - f[k - 1] * f[n - k],
                  `바닥에서 $${k}$번째 계단까지를 계단 $${k - 1}$개로 보아 $${f[n]}-${f[k - 1]}\\times ${f[n - k]}=${f[n] - f[k - 1] * f[n - k]}$로 구했다.`,
                ],
          ],
          at,
        ),
      };
    },
    check([n, k], form) {
      fresh();
      const [N, K] = [n, k].map(int);
      const M = (form ?? 0) % 2 === 0 ? 2 : 3;
      need(
        N <= 12 && M >= 2 && M <= 3 && K >= 1 && K < N,
        "조건이 알맞지 않습니다.",
      );
      let stepOn = 0;
      let all = 0;
      const go = (at: number, seen: boolean) => {
        if (at === N) {
          all++;
          if (seen) stepOn++;
          return;
        }
        for (let s = 1; s <= M && at + s <= N; s++)
          go(at + s, seen || at + s === K);
      };
      go(0, false);
      return res((form ?? 0) >= 2 ? stepOn : all - stepOn, [all]);
    },
  }),

  /* ── 심화상 단답형 ── */
  spec({
    key: "triangles-from-whole-numbers",
    format: "단답형",
    difficulty: "심화상",
    title: "정해진 범위의 자연수를 세 변의 길이로 하는 삼각형",
    ability: "reasoning",
    plan: "가장 긴 변의 길이로 경우를 나누고, 그때마다 가운데 변의 길이로 다시 나누어 가장 짧은 변의 길이를 센다.",
    why: "삼각형이 되는 조건을 가장 긴 변 하나의 부등식으로 줄이는 판단과, 같은 수를 쓸 수 있는지에 따라 범위의 끝을 정하는 판단이 함께 필요하다.",
    concepts: [1, 3],
    pre: [OR_RULE, HOW, INEQUALITY],
    prompt: [
      `$1$부터 $@$까지의 자연수 가운데에서 서로 다른 세 수를 골라 세 변의 길이로 하는 삼각형을 만들 때, 만들 수 있는 삼각형의 개수를 구하시오. (단, 합동인 삼각형은 한 개로 센다.)`,
      `$1$부터 $@$까지의 자연수 가운데에서 같은 수를 여러 번 골라도 되도록 세 수를 골라 세 변의 길이로 하는 삼각형을 만들 때, 만들 수 있는 삼각형의 개수를 구하시오. (단, 합동인 삼각형은 한 개로 센다.)`,
    ],
    args: [
      [8, false],
      [7, false],
      [10, false],
      [6, true],
      [8, true],
    ] as [n: number, again: boolean][],
    make(n: number, again: boolean) {
      const cs = range(again ? 1 : 3, n);
      // 가장 긴 변 c, 가운데 변 b일 때 가장 짧은 변 a의 개수
      const per = cs.map((c) =>
        total(
          range(1, c).map((b) =>
            again
              ? b <= c
                ? Math.max(0, 2 * b - c)
                : 0
              : b < c
                ? Math.max(0, 2 * b - c - 1)
                : 0,
          ),
        ),
      );
      const v = total(per);
      return {
        form: again ? 1 : 0,
        branch: again ? "같은 수를 써도 됨" : "서로 다른 세 수",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `세 변의 길이를 작은 것부터 $a$, $b$, $c$라 하면 ${again ? "$a\\leq b\\leq c$" : "$a<b<c$"}이고, 가장 긴 변이 나머지 두 변의 길이의 합보다 작으면 삼각형이 되므로 조건은 $a+b>c$ 하나이다.`,
          `가장 긴 변의 길이 $c$로 경우를 나누고, $c$마다 가운데 변의 길이 $b$로 다시 나눈다. $a$, $b$, $c$ 가운데 하나라도 다르면 합동이 아니므로 경우끼리 겹치지 않는다.`,
          again
            ? `$c$, $b$를 정하면 $a$는 $c-b<a\\leq b$이므로 $2b-c$개이고, 이것이 $0$보다 크려면 $b>\\dfrac{c}{2}$이어야 한다.`
            : `$c$, $b$를 정하면 $a$는 $c-b<a<b$이므로 $2b-c-1$개이고, 이것이 $0$보다 크려면 $b>\\dfrac{c+1}{2}$이어야 한다.`,
          `$c$마다 $b$의 값에 따른 $a$의 개수를 더하면 $c=${cs[0]}$부터 $c=${n}$까지 차례로 ${list(per)}개이다.`,
          `따라서 구하는 삼각형의 개수는 $${sumT(per)}$이다.`,
        ],
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 3 && N <= 15, "범위가 알맞지 않습니다.");
      const xs = range(1, N);
      const sides = tuples([xs, xs, xs]).filter(([a, b, c]) =>
        form === 1 ? a <= b && b <= c : a < b && b < c,
      );
      return res(count(sides, ([a, b, c]) => a + b > c));
    },
  }),
  spec({
    key: "dice-largest-minus-smallest",
    format: "단답형",
    difficulty: "심화상",
    title: "주사위 눈의 가장 큰 수와 가장 작은 수의 차",
    ability: "reasoning",
    plan: "가장 작은 눈으로 경우를 나누고, 그때마다 양 끝의 눈이 모두 나오는 경우를 겹치는 것을 맞추어 센다.",
    why: "가장 작은 눈으로 경우를 나누는 판단과, 양 끝 눈이 «적어도 하나씩» 나오는 것을 빼고 더해 세는 판단이 함께 필요하다.",
    concepts: [1, 2],
    pre: [OR_RULE, AND_RULE, OVERLAP],
    prompt: `서로 다른 주사위 $@$개를 동시에 던질 때, 나오는 눈의 수 가운데 가장 큰 수와 가장 작은 수의 차가 $@$인 경우의 수를 구하시오.`,
    args: [
      [3, 2],
      [3, 3],
      [4, 2],
      [4, 3],
      [5, 2],
    ] as [n: number, d: number][],
    make(n: number, d: number) {
      // 차가 2 이상이어야 양 끝 눈이 모두 없는 경우가 생겨 다시 더하는 판단이 쓰인다.
      need(d >= 2, "차가 1이면 다시 더할 경우가 없습니다.");
      const [inR, noEnd, neither] = [(d + 1) ** n, d ** n, (d - 1) ** n];
      const per = inR - 2 * noEnd + neither;
      const ms = 6 - d;
      const v = per * ms;
      const pw = (b: number) => `${timesT(Array(n).fill(b))}=${b ** n}`;
      return {
        branch: n === 3 ? "주사위 세 개" : "주사위 네 개 이상",
        slots: [n, d],
        answer: `$${v}$`,
        steps: [
          `나온 눈의 수 가운데 가장 작은 수 $m$으로 경우를 나눈다. 가장 작은 수가 다르면 경우끼리 겹치지 않고, 가장 큰 수가 $m+${d}$이어야 하므로 $m$은 $1$부터 $${ms}$까지이다.`,
          `가장 작은 수가 $m$이고 가장 큰 수가 $m+${d}$인 것은, 모든 눈이 $m$부터 $m+${d}$까지의 $${d + 1}$가지 가운데 하나인 경우에서 $m$이 하나도 없는 경우와 $m+${d}$가 하나도 없는 경우를 뺀 것이다.`,
          `모든 눈이 $m$부터 $m+${d}$까지인 경우는 $${pw(d + 1)}$, $m$이 없는 경우와 $m+${d}$가 없는 경우는 각각 $${pw(d)}$이다. 두 경우에 함께 드는 것은 ${d === 2 ? `모든 눈이 $m+1$인 $1$가지` : `모든 눈이 $m+1$부터 $m+${d - 1}$까지인 $${pw(d - 1)}$가지`}이고, 두 번 뺐으므로 한 번 더한다.`,
          `따라서 $m$마다 $${inR}-${noEnd}-${noEnd}+${neither}=${per}$가지이고, $m$이 $${ms}$가지이므로 $${per}\\times ${ms}=${v}$이다.`,
          `구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, d]) {
      fresh();
      const [N, D] = [int(n), int(d)];
      need(N >= 2 && N <= 5 && D >= 1 && D <= 5, "조건이 알맞지 않습니다.");
      const all = tuples(range(1, N).map(() => DICE));
      return res(count(all, (t) => Math.max(...t) - Math.min(...t) === D));
    },
  }),

  /* ── 심화상 서술형 ── */
  spec({
    key: "round-trip-without-reused-road",
    format: "서술형",
    difficulty: "심화상",
    title: "갈 때 지난 길을 올 때 지나지 않는 왕복",
    ability: "problem_solving",
    plan: "갈 때의 길로 경우를 나누고, 그 길마다 갈 때 지난 길을 지운 그림에서 돌아오는 길을 센다.",
    why: "갈 때의 길에 따라 올 때 쓸 수 있는 길이 달라진다는 판단과, 갈 때의 길을 빠짐없이 늘어놓는 판단이 함께 필요하다.",
    concepts: [1, 2, 5],
    pre: [OR_RULE, AND_RULE, HOW],
    figure: { only: "마을 사이에 바로 이어진 길", both: "마을과 길의 수" },
    prompt: `그림과 같이 마을 $@$개 사이에 도로 $@$개가 있다. A에서 출발하여 @까지 갔다가 다시 A로 돌아오는 경우의 수를 구하고, 그 과정을 서술하시오. (단, 갈 때와 올 때 각각 같은 마을을 두 번 지나지 않고, 갈 때 지난 도로는 올 때 지나지 않는다. 갈 때 지난 마을을 올 때 다시 지나는 것은 된다.)`,
    args: [
      [
        [
          ["A", 0, 2],
          ["B", 4, 4],
          ["C", 4, 0],
          ["E", 4, 2],
          ["D", 8, 2],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["A", "E"],
          ["B", "E"],
          ["C", "E"],
          ["E", "D"],
          ["B", "D"],
          ["C", "D"],
        ],
      ],
      [
        [
          ["A", 0, 2],
          ["B", 4, 4],
          ["C", 4, 0],
          ["E", 4, 2],
          ["D", 8, 2],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["A", "E"],
          ["C", "E"],
          ["E", "D"],
          ["B", "D"],
          ["C", "D"],
        ],
      ],
      [
        [
          ["A", 0, 2],
          ["B", 3, 4],
          ["C", 3, 0],
          ["D", 6, 4],
          ["E", 6, 0],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "E"],
          ["D", "E"],
          ["B", "E"],
        ],
      ],
      [
        [
          ["A", 0, 2],
          ["B", 3, 4],
          ["C", 3, 0],
          ["E", 6, 4],
          ["F", 6, 0],
          ["D", 9, 2],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "E"],
          ["C", "F"],
          ["E", "D"],
          ["F", "D"],
          ["A", "F"],
          ["B", "F"],
          ["E", "F"],
        ],
      ],
      [
        [
          ["A", 0, 2],
          ["B", 3, 4],
          ["C", 3, 0],
          ["D", 6, 2],
          ["E", 9, 4],
          ["F", 9, 0],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "D"],
          ["C", "D"],
          ["D", "E"],
          ["D", "F"],
          ["E", "F"],
          ["B", "E"],
          ["C", "F"],
        ],
      ],
    ] as [towns: Town[], roads: [string, string][]][],
    make(towns: Town[], roads: [string, string][]) {
      const end = towns[towns.length - 1][0];
      const go = paths(roads, "A", end);
      const back = paths(roads, end, "A");
      const per = go.map((p) => {
        const used = new Set(edgesOf(p));
        return back.filter((q) => edgesOf(q).every((e) => !used.has(e))).length;
      });
      const v = total(per);
      // 쓰이지 않는 길이 있으면 그 길을 지워도 답이 같다.
      for (const [a, b] of roads) {
        const e = [a, b].sort().join("|");
        need(
          go.some(
            (p, i) =>
              per[i] > 0 &&
              (edgesOf(p).includes(e) ||
                back.some((q) => edgesOf(q).includes(e))),
          ),
          `${a}${b} 길이 쓰이지 않습니다.`,
        );
      }
      const g = go.length;
      const fewest = Math.min(...go.map((p) => p.length));
      const short = go.filter((p) => p.length === fewest).length;
      const swap = total(
        back.map((q) => {
          const used = new Set(edgesOf(q));
          return go.filter((p) => edgesOf(p).every((e) => !used.has(e))).length;
        }),
      );
      // 도로는 두 마을의 이름을 이어 적는다(예: 도로 AB). 경로는 지나는 마을을 화살표로 잇는다.
      const backT = go
        .map((p, i) => {
          const used = new Set(edgesOf(p));
          const ok = back.filter((q) => edgesOf(q).every((e) => !used.has(e)));
          return ok.length
            ? `${p.join("→")}이면 ${ok.map((q) => q.join("→")).join(", ")}의 $${per[i]}$가지`
            : `${p.join("→")}이면 없다`;
        })
        .join(", ");
      return {
        branch:
          towns.length > 5
            ? "마을이 여섯"
            : towns.length > 4
              ? "마을이 다섯"
              : "마을이 넷",
        slots: [towns.length, roads.length, end],
        answer: `$${v}$`,
        steps: [
          `갈 때와 올 때 각각 같은 마을을 두 번 지나지 않고, 갈 때 지난 도로는 올 때 지나지 않는다. 갈 때 지난 마을은 올 때 다시 지나도 된다. 올 때 쓸 수 있는 도로는 갈 때의 경로에 따라 달라지므로, 갈 때의 경로로 경우를 나눈다. 갈 때의 경로가 다르면 경우끼리 겹치지 않는다.`,
          `A에서 ${end}까지 같은 마을을 두 번 지나지 않고 가는 경로를 늘어놓으면 ${go.map((p) => p.join("→")).join(", ")}이다.`,
          `갈 때의 경로마다 그 경로가 지난 도로를 지나지 않고 ${end}에서 A로 돌아오는 경로를 늘어놓으면, 갈 때 ${backT}이다.`,
          ...rows(
            row(
              `A에서 ${end}까지 같은 마을을 두 번 지나지 않고 가는 경로는 $${g}$가지이다.`,
              `갈 때의 경로를 늘어놓았으나 하나 이상 빠뜨리거나 잘못 넣었다.`,
              [
                `A 다음에 가는 마을로 경우를 나누어 수형도로 세어도 갈 때의 경로는 $${g}$가지이다.`,
                g,
              ],
              [
                `지나는 마을이 가장 적은 경로만 세어 갈 때의 경로를 $${short}$가지로 구했다.`,
                short,
              ],
              g,
            ),
            row(
              `갈 때의 경로마다 돌아오는 경로는 차례로 ${list(per)}가지이므로 모두 $${sumT(per)}$가지이다.`,
              `갈 때의 경로마다 돌아오는 경로를 세었으나 지나지 못하는 도로를 잘못 처리했거나 하나 이상 잘못 세었다.`,
              [
                `올 때의 경로로 경우를 나누어, 그 경로가 지난 도로를 지나지 않는 갈 때의 경로를 세어 더해도 $${swap}$가지이다.`,
                swap,
              ],
              [
                `갈 때 지난 도로도 올 때 다시 지날 수 있다고 보아 $${g}\\times ${g}=${g * g}$가지로 구했다.`,
                g * g,
              ],
              v,
            ),
          ),
          `갈 때의 경로마다 올 때의 경로를 빠짐없이 세었고, 갈 때의 경로가 다른 경우는 서로 겹치지 않으므로 합의 법칙으로 더한다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
        figure: townFigure(towns, roads),
      };
    },
    check([n, m, end], _form, _choices, _graph, figure) {
      fresh();
      const { names, edges, drawn } = readTowns(figure);
      need(
        names.length === int(n) && edges.length === int(m),
        "마을이나 길의 수가 그림과 다릅니다.",
      );
      need(
        names.includes("A") && names.includes(end),
        "출발하거나 도착하는 마을이 그림에 없습니다.",
      );
      const go = walks(edges, "A", end);
      const back = walks(edges, end, "A");
      const roadsOf = (p: readonly string[]) =>
        p.slice(1).map((u, i) => [p[i], u].sort().join("|"));
      const v = go.reduce(
        (s, p) =>
          s +
          count(back, (q) => roadsOf(q).every((e) => !roadsOf(p).includes(e))),
        0,
      );
      return { answer: v, facts: [[go.length], [v]], drawn };
    },
  }),
  spec({
    key: "lattice-points-under-absolute-sum",
    format: "서술형",
    difficulty: "심화상",
    title: "절댓값의 합에 대한 부등식을 만족시키는 정수의 순서쌍",
    ability: "reasoning",
    plan: "$|y|$의 값으로 경우를 나누어 $x$의 개수를 세고, $y$의 부호로 두 배 하되 $y=0$은 한 번만 센다.",
    why: "$|y|$의 값으로 나누어 $x$의 범위를 정하는 판단과, 부호가 다른 두 값을 따로 세되 $0$은 한 번만 세는 판단이 함께 필요하다.",
    concepts: [1, 3],
    pre: [OR_RULE, INEQUALITY],
    prompt: [
      `부등식 $|x|+@|y|\\leq @$를 만족시키는 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.`,
      `부등식 $|x|+@|y|\\leq @$를 만족시키는 $0$이 아닌 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [2, 7, false],
      [3, 10, true],
      [2, 9, true],
      [3, 8, false],
      [2, 6, false],
    ] as [q: number, n: number, nz: boolean][],
    make(q: number, n: number, nz: boolean) {
      const lo = nz ? 1 : 0;
      const js = range(lo, n).filter((j) => n - q * j >= lo);
      const per = js.map((j) => (nz ? 2 * (n - q * j) : 2 * (n - q * j) + 1));
      const H = total(per);
      const v = nz ? 2 * H : 2 * H - per[0];
      // x의 값으로 나누어 y≥lo 인 것을 센 것
      const byX = total(
        range(-n, n)
          .filter((x) => !nz || x !== 0)
          .map(
            (x) => range(lo, n).filter((j) => Math.abs(x) + q * j <= n).length,
          ),
      );
      const half = nz
        ? total(js.map((j) => n - q * j))
        : total(js.map((j) => n - q * j + 1));
      const jMax = js[js.length - 1];
      return {
        form: nz ? 1 : 0,
        branch: nz ? "0이 아닌 정수" : "정수",
        slots: [q, n],
        answer: `$${v}$`,
        steps: [
          `$|y|$의 값으로 경우를 나눈다. $|y|$의 값이 다르면 순서쌍도 다르므로 경우끼리 겹치지 않는다. ${
            nz
              ? `$|x|\\geq 1$이므로 $${q}|y|\\leq ${n - 1}$이고, $|y|$는 $1$부터 $${jMax}$까지이다.`
              : `$|x|\\geq 0$이므로 $${q}|y|\\leq ${n}$이고, $|y|$는 $0$부터 $${jMax}$까지이다.`
          }`,
          ...rows(
            row(
              `$|y|=j$이면 $|x|\\leq ${n}-${q}j$이므로 $x$는 ${nz ? `$0$을 빼고 $-(${n}-${q}j)$부터 $${n}-${q}j$까지의 $2(${n}-${q}j)$개` : `$-(${n}-${q}j)$부터 $${n}-${q}j$까지의 $2(${n}-${q}j)+1$개`}이다. $j=${js[0]}$부터 차례로 ${list(per)}개이므로 $y\\geq ${lo}$인 순서쌍은 $${sumT(per)}$개이다.`,
              `$|y|$마다 $x$의 범위는 세웠으나 $x$의 개수를 잘못 셌다.`,
              [
                `$x$의 값으로 경우를 나누어 $y\\geq ${lo}$인 $y$를 세어 더해도 $${byX}$개이다.`,
                byX,
              ],
              [
                `$x$의 음수를 빠뜨려 $|y|$마다 ${nz ? `$${n}-${q}j$개` : `$${n}-${q}j+1$개`}로 세어 $${half}$개로 구했다.`,
                half,
              ],
              H,
            ),
            row(
              nz
                ? `$y$가 $j$인 것과 $-j$인 것은 $x$의 개수가 같으므로 $y<0$인 순서쌍도 $${H}$개이고, 모두 $${H}\\times 2=${v}$개이다.`
                : `$j\\geq 1$이면 $y$는 $j$, $-j$의 두 값이고 $x$의 개수가 같다. $j=0$이면 $y=0$ 하나뿐이므로 모두 $${H}\\times 2-${per[0]}=${v}$개이다.`,
              `$|y|$마다의 개수는 구했으나 $y$의 부호를 잘못 처리했다.`,
              nz
                ? [
                    `$x>0$, $y>0$인 것을 세어 네 배 해도 $${total(js.map((j) => n - q * j))}\\times 4=${4 * total(js.map((j) => n - q * j))}$개이다.`,
                    4 * total(js.map((j) => n - q * j)),
                  ]
                : [
                    `$y=0$인 $${per[0]}$개에 $y>0$인 $${H - per[0]}$개의 두 배를 더해도 $${per[0]}+${H - per[0]}\\times 2=${per[0] + 2 * (H - per[0])}$개이다.`,
                    per[0] + 2 * (H - per[0]),
                  ],
              nz
                ? [`$y$의 음수를 빠뜨려 $${H}$개로 구했다.`, H]
                : [
                    `$y=0$인 경우도 두 번 세어 $${H}\\times 2=${2 * H}$개로 구했다.`,
                    2 * H,
                  ],
              v,
            ),
          ),
          `$|y|$의 값마다 $x$를 빠짐없이 세었고, $y$의 부호가 다른 순서쌍은 겹치지 않는다.`,
          `따라서 구하는 순서쌍의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([q, n], form) {
      fresh();
      const [Q, N] = [int(q), int(n)];
      need(Q >= 2 && Q <= 4 && N >= 3 && N <= 15, "조건이 알맞지 않습니다.");
      const xs = range(-N, N).filter((x) => form !== 1 || x !== 0);
      const pairs = tuples([xs, xs]);
      const ok = (x: number, y: number) => Math.abs(x) + Q * Math.abs(y) <= N;
      const v = count(pairs, ([x, y]) => ok(x, y));
      const H = count(pairs, ([x, y]) => y >= (form === 1 ? 1 : 0) && ok(x, y));
      return { answer: v, facts: [[H], [v]] };
    },
  }),
];
