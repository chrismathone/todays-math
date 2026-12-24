/**
 * HC10302 순열 — 기본 · 응용.
 *
 * 순열의 수 `{}_{n}\mathrm{P}_{r}`와 계승 `n!`을 쓴다. 조합의 수와 그 기호는 쓰지 않는다(HC10303부터).
 * 같은 것이 있는 순열의 식, 원순열, 중복순열의 기호는 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { count, fresh, int, lines, need, range } from "./check";
import {
  P,
  fact,
  factEq,
  fallT,
  pEq,
  pT,
  placed,
  row,
  rows,
  sumT,
  timesT,
  type At,
} from "./kit";
import {
  LINE_UP,
  PART_LINE,
  PERMUTATION,
  PRODUCT_RULE,
  QUAD_FACTOR,
  SUM_RULE,
} from "./names";

/** `$1$, $3$, $5$` */
const list = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");
/** 수를 자리의 숫자로 */
const digitsOf = (v: number) => `${v}`.split("").map(Number);
/** 사람을 이름표로: 앞 모둠 a명은 `a1…`, 뒤 모둠 b명은 `b1…` */
const people = (a: number, b: number) => [
  ...range(1, a).map((i) => `a${i}`),
  ...range(1, b).map((i) => `b${i}`),
];
const isA = (s: string) => s[0] === "a";
/** 자리의 차례(0부터) */
const ORD = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째"];

export const k02a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "relay-order-from-team",
    format: "객관식",
    difficulty: "기본",
    title: "선수 가운데 이어달리기 주자의 순서 정하기",
    ability: "calculation",
    plan: "1번 주자부터 차례로 남은 선수 가운데 한 명씩 정하는 것이 서로 다른 n개에서 r개를 택하는 순열임을 보고 순열의 수를 구한다.",
    why: "뽑는 것과 순서를 정하는 것을 한 번에 순열의 수로 세면 된다.",
    concepts: [1],
    pre: [LINE_UP, PART_LINE],
    prompt: `선수 $@$명 가운데에서 이어달리기에 나갈 $@$명을 뽑아 달리는 순서를 정하는 경우의 수는?`,
    args: [
      [5, 3, 1],
      [7, 3, 2],
      [6, 4, 3],
      [8, 3, 4],
      [7, 4, 5],
    ] as [n: number, r: number, at: At][],
    make(n: number, r: number, at: At) {
      const v = P(n, r);
      return {
        branch: r === 3 ? "주자가 세 명" : "주자가 네 명",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `$1$번 주자부터 차례로 정하면 $1$번 주자는 $${n}$명 가운데 한 명, $2$번 주자는 남은 $${n - 1}$명 가운데 한 명, …으로 정해진다.`,
          `한 선수는 한 번만 달리므로 이것은 서로 다른 $${n}$명 가운데 $${r}$명을 택하여 한 줄로 늘어놓는 순열이다.`,
          `따라서 구하는 경우의 수는 $${pEq(n, r)}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              fact(r),
              `뽑는 경우를 생각하지 않고 $${r}$명이 달리는 순서만 세어 $${factEq(r)}$로 구했다.`,
            ],
            [
              range(0, r - 1).reduce((s, i) => s + n - i, 0),
              `$1$번 주자부터 차례로 정하는 경우의 수를 곱하지 않고 더해 $${sumT(range(0, r - 1).map((i) => n - i))}$로 구했다.`,
            ],
            [
              n * r,
              `선수의 수와 뽑는 인원의 수를 곱해 $${n}\\times ${r}=${n * r}$로 구했다.`,
            ],
            [
              P(n, r - 1),
              `마지막 주자를 정하지 않아 $${pEq(n, r - 1)}$로 구했다.`,
            ],
            [
              n ** r,
              `한 선수가 여러 번 달릴 수 있다고 보아 $${timesT(Array(r).fill(n))}=${n ** r}$로 구했다.`,
            ],
            [
              r ** n,
              `선수마다 $${r}$개의 순서 가운데 하나를 고른다고 보아 $${r}^{${n}}=${r ** n}$으로 구했다.`,
            ],
            [fact(n), `$${n}$명 모두의 순서를 세어 $${factEq(n)}$로 구했다.`],
            [
              v * fact(r),
              `뽑은 순서와 달리는 순서를 따로 세어 $${v}\\times ${r}!=${v * fact(r)}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R >= 2 && R < N && N <= 9, "조건이 알맞지 않습니다.");
      return res(lines(range(1, N), R).length);
    },
  }),
  spec({
    key: "flag-signals-up-to-r",
    format: "객관식",
    difficulty: "기본",
    title: "개수가 정해지지 않은 깃발로 만드는 신호",
    ability: "understanding",
    plan: "다는 깃발의 개수로 경우를 나누어 경우마다 순열의 수를 구하고 합의 법칙으로 더한다.",
    why: "깃발의 개수가 다르면 다른 신호이므로 개수마다 순열의 수를 더하면 된다.",
    concepts: [1],
    pre: [SUM_RULE, PART_LINE],
    prompt: `서로 다른 색의 깃발 $@$개 가운데에서 $1$개 이상 $@$개 이하를 골라 깃대에 위에서부터 차례로 달아 신호를 만들 때, 만들 수 있는 신호의 개수는? (단, 같은 깃발을 두 번 달 수 없고, 매단 깃발이나 그 차례가 다르면 다른 신호이다.)`,
    args: [
      [3, 3, 1],
      [5, 2, 2],
      [6, 2, 3],
      [4, 3, 4],
      [5, 3, 5],
    ] as [n: number, r: number, at: At][],
    make(n: number, r: number, at: At) {
      const ks = range(1, r);
      const each = ks.map((k) => P(n, k));
      const v = each.reduce((s, x) => s + x, 0);
      const rep = ks.reduce((s, k) => s + n ** k, 0);
      const prod = each.reduce((s, x) => s * x, 1);
      return {
        branch: r === 2 ? "깃발이 두 개까지" : "깃발이 세 개까지",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `다는 깃발의 개수로 경우를 나눈다. 개수가 다르면 다른 신호이므로 이 경우들은 겹치지 않고, 개수는 $1$부터 $${r}$까지이므로 빠지는 신호도 없다.`,
          `깃발 $k$개로 만든 신호는 서로 다른 $${n}$개 가운데 $k$개를 택하여 한 줄로 늘어놓은 것이므로 ${ks.map((k) => `$${pEq(n, k)}$`).join(", ")}이다.`,
          `따라서 합의 법칙에 의하여 만들 수 있는 신호의 개수는 $${sumT(each)}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              P(n, r),
              `깃발을 $${r}$개 다는 경우만 세어 $${pEq(n, r)}$로 구했다.`,
            ],
            [
              v - n,
              `깃발을 $1$개 다는 것은 신호가 아니라고 보아 $${v}-${n}=${v - n}$으로 구했다.`,
            ],
            [
              v + 1,
              `깃발을 하나도 달지 않는 경우까지 더해 $${v}+1=${v + 1}$로 구했다.`,
            ],
            [
              rep,
              `같은 깃발을 두 번 달 수 있다고 보아 $${sumT(ks.map((k) => n ** k))}$로 구했다.`,
            ],
            [
              prod,
              `합의 법칙 대신 곱의 법칙을 써서 $${timesT(each)}=${prod}$로 구했다.`,
            ],
            [
              ks.reduce((s, k) => s + fact(k), 0),
              `깃발을 고르는 것을 생각하지 않고 매단 깃발의 차례만 세어 $${sumT(ks.map(fact))}$로 구했다.`,
            ],
            [
              v - P(n, r),
              `깃발을 $${r}$개 다는 경우를 빠뜨려 $${sumT(each.slice(0, -1))}$로 구했다.`,
            ],
            [
              r * P(n, r),
              `깃발의 개수가 $${r}$가지이므로 $${r}\\times ${pT(n, r)}=${r * P(n, r)}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R >= 2 && R <= N && N <= 8, "조건이 알맞지 않습니다.");
      const flags = range(1, N);
      const by = range(1, R).map((k) => lines(flags, k).length);
      return res(
        by.reduce((s, x) => s + x, 0),
        [by[R - 1]],
      );
    },
  }),
  spec({
    key: "permutation-equation-for-n",
    format: "단답형",
    difficulty: "기본",
    title: "순열의 수에 대한 등식을 만족시키는 n",
    ability: "calculation",
    plan: "순열의 수를 n에 대한 곱으로 나타내고, 양변을 n으로 나누어 이차방정식을 푼 뒤 순열의 수가 정의되는 범위로 근을 고른다.",
    why: "순열의 수를 식으로 바꾸고 n이 될 수 있는 범위를 기억하면 된다.",
    concepts: [3],
    pre: [QUAD_FACTOR],
    prompt: `자연수 $n$에 대하여 ${"$"}{}_{n}\\mathrm{P}_{3}=@\\times {}_{n}\\mathrm{P}_{2}+@\\times {}_{n}\\mathrm{P}_{1}${"$"}이 성립할 때, $n$의 값을 구하시오.`,
    args: [
      [2, 4],
      [2, 10],
      [3, 21],
      [4, 6],
      [2, 40],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      // (n-1)(n-2)=a(n-1)+b, 곧 n^2-(3+a)n+(2+a-b)=0
      const s = 3 + a;
      const c = 2 + a - b;
      const roots = range(-20, 30).filter((x) => x * x - s * x + c === 0);
      need(roots.length === 2, "근이 두 정수가 아닙니다.");
      const [m, N] = roots;
      need(N >= 3 && m < 3, "알맞은 근이 하나가 아닙니다.");
      const quad = c === 0 ? `n^{2}-${s}n=0` : `n^{2}-${s}n-${-c}=0`;
      const factored = m === 0 ? `n(n-${N})=0` : `(n-${N})(n+${-m})=0`;
      return {
        branch: m === 0 ? "다른 근이 0" : "다른 근이 음수",
        slots: [a, b],
        answer: `$${N}$`,
        steps: [
          `${"$"}{}_{n}\\mathrm{P}_{3}${"$"}이 정의되려면 $n\\geq 3$이어야 한다.`,
          `${"$"}{}_{n}\\mathrm{P}_{3}=n(n-1)(n-2)${"$"}, ${"$"}{}_{n}\\mathrm{P}_{2}=n(n-1)${"$"}, ${"$"}{}_{n}\\mathrm{P}_{1}=n${"$"}이므로 $n(n-1)(n-2)=${a === 1 ? "" : a}n(n-1)+${b}n$이다.`,
          `$n\\geq 3$이므로 양변을 $n$으로 나누면 $(n-1)(n-2)=${a === 1 ? "" : a}(n-1)+${b}$이고, 정리하면 $${quad}$, $${factored}$이다.`,
          `$n=${N}$ 또는 $n=${m}$인데 $n\\geq 3$이므로 $n=${m}$은 알맞지 않다.`,
          `따라서 $n=${N}$이다.`,
        ],
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      const ok = range(3, 14).filter((n) => {
        const xs = range(1, n);
        return (
          lines(xs, 3).length ===
          A * lines(xs, 2).length + B * lines(xs, 1).length
        );
      });
      need(ok.length === 1, "자연수 n이 하나가 아닙니다.");
      return res(ok[0]);
    },
  }),
  spec({
    key: "distinct-digit-numbers-with-zero",
    format: "단답형",
    difficulty: "기본",
    title: "0이 든 숫자 카드로 만드는 자연수의 개수",
    ability: "calculation",
    plan: "맨 앞자리에 0이 올 수 없으므로 맨 앞자리를 먼저 정하고, 나머지 자리는 남은 카드의 순열로 센다.",
    why: "맨 앞자리의 조건을 먼저 처리하고 나머지를 순열의 수로 세면 된다.",
    concepts: [5],
    pre: [PRODUCT_RULE, PART_LINE],
    prompt: `$0$부터 $@$까지의 정수가 하나씩 적힌 카드가 한 장씩 있다. 이 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수의 개수를 구하시오.`,
    args: [
      [4, 3],
      [5, 3],
      [4, 4],
      [6, 2],
      [5, 4],
    ] as [n: number, r: number][],
    make(n: number, r: number) {
      const rest = P(n, r - 1);
      const v = n * rest;
      return {
        branch: r === 2 ? "두 자리" : r === 3 ? "세 자리" : "네 자리",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `카드는 $0$부터 $${n}$까지 $${n + 1}$장이고, 맨 앞자리에는 $0$이 올 수 없으므로 맨 앞자리는 $1$부터 $${n}$까지의 $${n}$가지이다.`,
          r === 2
            ? `맨 앞자리를 정하면 남은 카드는 $0$을 포함하여 $${n}$장이고, 일의 자리에는 이 가운데 한 장이 오므로 $${n}$가지이다.`
            : `맨 앞자리를 정하면 남은 카드는 $0$을 포함하여 $${n}$장이고, 나머지 $${r - 1}$자리는 이 가운데 $${r - 1}$장을 택하여 늘어놓으므로 $${pEq(n, r - 1)}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 개수는 $${n}\\times ${rest}=${v}$이다.`,
        ],
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(N >= 2 && N <= 8 && R >= 2 && R <= N, "조건이 알맞지 않습니다.");
      const all = lines(range(0, N), R);
      // 맨 앞자리를 1로 정했을 때 나머지 자리를 채우는 경우
      const rest = count(all, (t) => t[0] === 1);
      return res(
        count(all, (t) => t[0] !== 0),
        [rest],
      );
    },
  }),
  spec({
    key: "bundle-neighbors",
    format: "서술형",
    difficulty: "기본",
    title: "정해진 사람들이 연달아 서는 줄 세우기",
    ability: "understanding",
    plan: "연달아 서야 하는 사람들을 한 묶음으로 보아 줄을 세우고, 묶음 안에서 서는 차례를 곱한다.",
    why: "묶음을 한 사람처럼 세운 뒤 묶음 안의 차례를 곱하면 된다.",
    concepts: [4, 3],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: [
      `학생 $@$명이 한 줄로 설 때, 정해진 학생 $@$명이 이웃하여 서는 경우의 수를 구하고, 그 과정을 서술하시오.`,
      `학생 $@$명이 한 줄로 설 때, 정해진 학생 $@$명이 모두 연달아 서는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [5, 2],
      [6, 2],
      [5, 3],
      [7, 3],
      [7, 2],
    ] as [n: number, k: number][],
    make(n: number, k: number) {
      const u = n - k + 1;
      const outer = fact(u);
      const inner = fact(k);
      const v = outer * inner;
      return {
        form: k === 2 ? 0 : 1,
        branch: k === 2 ? "묶음이 두 명" : "묶음이 세 명",
        slots: [n, k],
        answer: `$${v}$`,
        steps: [
          `정해진 학생 $${k}$명을 한 사람처럼 묶으면, 묶음 $1$개와 나머지 학생 $${n - k}$명, 모두 $${u}$개를 한 줄로 세우는 것과 같다. 정해진 학생이 ${k === 2 ? "이웃하여" : "연달아"} 서는 줄은 모두 이렇게 묶어 셀 수 있고, 한 줄이 두 번 세어지지 않는다.`,
          row(
            `묶음과 나머지 학생을 한 줄로 세우는 경우의 수는 $${factEq(u)}$이다.`,
            `묶음을 한 사람처럼 보았으나 세우는 대상의 개수를 잘못 세었다.`,
            [
              `묶음이 맨 앞에서부터 몇 번째에 오는지 정하면 $${u}$가지이고, 그때마다 나머지 학생 $${n - k}$명을 세우는 경우가 $${fact(n - k)}$가지이므로 $${u}\\times ${fact(n - k)}=${outer}$이다.`,
              outer,
            ],
            [
              `묶음을 빼고 나머지 학생 $${n - k}$명만 세워 $${fact(n - k)}$가지로 구했다.`,
              fact(n - k),
            ],
            outer,
          ),
          row(
            `묶음 안에서 $${k}$명이 서는 차례는 $${factEq(k)}$가지이므로 곱의 법칙에 의하여 $${outer}\\times ${inner}=${v}$이다.`,
            `묶음 안의 차례는 구했으나 앞에서 구한 경우의 수와 곱하지 않았다.`,
            [
              `정해진 학생이 설 연달아 놓인 $${k}$자리를 먼저 고르면 $${u}$가지, 그 자리에 정해진 학생을 세우는 것이 $${inner}$가지, 나머지 자리에 다른 학생을 세우는 것이 $${fact(n - k)}$가지이므로 $${timesT([u, inner, fact(n - k)])}=${v}$이다.`,
              v,
            ],
            [`묶음 안의 차례를 생각하지 않고 $${outer}$로 구했다.`, outer],
            v,
          ),
          `묶음 안의 차례가 다르면 다른 줄이므로 두 단계의 경우를 곱하는 것이 맞다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, k], form) {
      fresh();
      const [N, K] = [int(n), int(k)];
      need(K >= 2 && K < N && N <= 7, "조건이 알맞지 않습니다.");
      need((form === 0) === (K === 2), "발문의 꼴이 사람 수와 맞지 않습니다.");
      const all = lines(range(1, N));
      const together = (t: number[]) => {
        const at = range(1, K).map((p) => t.indexOf(p));
        return Math.max(...at) - Math.min(...at) === K - 1;
      };
      // 정해진 학생을 한 묶음으로 본 줄의 수
      const units = lines(range(1, N - K + 1)).length;
      return res(count(all, together), [units], [count(all, together)]);
    },
  }),
  spec({
    key: "odd-or-even-last-digit",
    format: "서술형",
    difficulty: "기본",
    title: "숫자 카드로 만든 자연수 가운데 홀수 또는 짝수",
    ability: "understanding",
    plan: "홀수와 짝수는 일의 자리로 정해지므로 일의 자리를 먼저 정하고 나머지 자리를 남은 카드의 순열로 센다.",
    why: "조건이 걸린 자리를 먼저 정하면 나머지는 순열의 수가 된다.",
    concepts: [5, 2],
    pre: [PRODUCT_RULE, PART_LINE],
    prompt: [
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드가 한 장씩 있다. 이 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데 홀수의 개수를 구하고, 그 과정을 서술하시오.`,
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드가 한 장씩 있다. 이 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데 짝수의 개수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [5, 3, false],
      [6, 3, true],
      [7, 3, false],
      [6, 4, false],
      [5, 4, true],
    ] as [n: number, r: number, even: boolean][],
    make(n: number, r: number, even: boolean) {
      const ends = range(1, n).filter((d) => (d % 2 === 0) === even);
      const e = ends.length;
      const rest = P(n - 1, r - 1);
      const v = e * rest;
      const word = even ? "짝수" : "홀수";
      return {
        form: even ? 1 : 0,
        branch: even ? "짝수" : "홀수",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `자연수가 ${word}인지는 일의 자리의 숫자로만 정해지므로 일의 자리부터 정한다. 일의 자리에는 ${word} ${list(ends)}가 적힌 카드 가운데 하나가 오므로 $${e}$가지이다.`,
          row(
            `일의 자리를 정한 뒤 남은 $${n - 1}$장 가운데 $${r - 1}$장을 택하여 나머지 자리에 늘어놓는 경우는 $${pEq(n - 1, r - 1)}$가지이다.`,
            `나머지 자리를 순열로 세었으나 남은 카드의 장수를 잘못 세었다.`,
            [
              `맨 앞자리부터 차례로 남은 카드에서 하나씩 고르면 $${fallT(n - 1, r - 1)}=${rest}$가지이다.`,
              rest,
            ],
            [
              `일의 자리에 쓴 카드도 다시 쓸 수 있다고 보아 $${pEq(n, r - 1)}$로 구했다.`,
              P(n, r - 1),
            ],
            rest,
          ),
          row(
            `곱의 법칙에 의하여 $${e}\\times ${rest}=${v}$이다.`,
            `두 단계의 경우를 곱했으나 일의 자리의 경우의 수를 잘못 세었다.`,
            [
              `일의 자리의 숫자로 경우를 나누면 ${list(ends)}인 경우가 저마다 $${rest}$가지이고 서로 겹치지 않으므로 합의 법칙에 의하여 $${sumT(Array(e).fill(rest))}$이다.`,
              v,
            ],
            [
              `${word}라는 조건을 쓰지 않고 $${r}$자리 자연수를 모두 세어 $${pEq(n, r)}$로 구했다.`,
              P(n, r),
            ],
            v,
          ),
          `일의 자리의 숫자가 다르면 다른 수이므로 같은 수를 두 번 세지 않았고, ${word}는 모두 일의 자리가 ${list(ends)} 가운데 하나이므로 빠진 것도 없다.`,
          `따라서 구하는 ${word}의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([n, r], form) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(N >= 3 && N <= 8 && R >= 2 && R < N, "조건이 알맞지 않습니다.");
      const even = form === 1;
      const all = lines(range(1, N), R);
      const ok = (t: number[]) => (t[R - 1] % 2 === 0) === even;
      const rest = count(all, (t) => t[R - 1] === (even ? 2 : 1));
      return res(count(all, ok), [rest], [count(all, ok)]);
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "alternate-two-groups",
    format: "객관식",
    difficulty: "응용",
    title: "두 모둠이 번갈아 서는 줄 세우기",
    ability: "reasoning",
    plan: "같은 모둠끼리 이웃하지 않으려면 두 모둠이 번갈아 서야 함을 보고, 맨 앞에 설 수 있는 모둠을 정한 뒤 모둠마다 순서를 곱한다.",
    why: "두 모둠의 인원이 같은지에 따라 맨 앞에 설 수 있는 모둠의 수가 달라진다.",
    concepts: [2, 4],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: `남학생 $@$명과 여학생 $@$명이 한 줄로 설 때, 남학생끼리 이웃하지 않고 여학생끼리도 이웃하지 않는 경우의 수는?`,
    args: [
      [3, 2, 1],
      [2, 2, 2],
      [4, 3, 3],
      [3, 3, 4],
      [4, 4, 5],
    ] as [a: number, b: number, at: At][],
    make(a: number, b: number, at: At) {
      const same = a === b;
      const base = fact(a) * fact(b);
      const v = same ? 2 * base : base;
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      const girlsOnly = fact(a) * P(a + 1, b);
      const boysOnly = fact(b) * P(b + 1, a);
      return {
        branch: same ? "두 모둠의 인원이 같음" : "두 모둠의 인원이 다름",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `같은 모둠끼리 이웃하지 않으려면 남학생과 여학생이 번갈아 서야 한다.`,
          same
            ? `인원이 같으므로 남학생이 맨 앞에 서는 줄과 여학생이 맨 앞에 서는 줄, $2$가지 모양이 있고 두 모양은 겹치지 않는다.`
            : `${a > b ? "남학생" : "여학생"}이 $${big}$명으로 ${a > b ? "여학생" : "남학생"} $${small}$명보다 한 명 많으므로 ${a > b ? "남학생" : "여학생"}이 맨 앞과 맨 뒤에 서는 모양 $1$가지뿐이다.`,
          same
            ? `모양마다 남학생의 순서가 $${factEq(a)}$가지, 여학생의 순서가 $${factEq(b)}$가지이다.`
            : `이 모양에서 남학생의 순서가 $${factEq(a)}$가지, 여학생의 순서가 $${factEq(b)}$가지이다.`,
          same
            ? `따라서 구하는 경우의 수는 $2\\times ${fact(a)}\\times ${fact(b)}=${v}$이다.`
            : `따라서 구하는 경우의 수는 $${fact(a)}\\times ${fact(b)}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            same
              ? [
                  base,
                  `맨 앞에 남학생이 서는 모양만 생각하여 $${fact(a)}\\times ${fact(b)}=${base}$로 구했다.`,
                ]
              : [
                  2 * base,
                  `맨 앞에 어느 모둠이 서도 된다고 보아 $2\\times ${fact(a)}\\times ${fact(b)}=${2 * base}$로 구했다.`,
                ],
            [
              fact(a) + fact(b),
              `두 모둠의 순서를 곱하지 않고 더해 $${fact(a)}+${fact(b)}=${fact(a) + fact(b)}$로 구했다.`,
            ],
            [
              2 * (fact(a) + fact(b)),
              `두 모둠의 순서를 더한 뒤 맨 앞에 설 모둠을 곱해 $2\\times (${fact(a)}+${fact(b)})=${2 * (fact(a) + fact(b))}$로 구했다.`,
            ],
            [
              girlsOnly,
              `여학생끼리 이웃하지 않는 것만 생각하여 남학생 사이와 양 끝 $${a + 1}$곳에 여학생을 세워 $${fact(a)}\\times ${pT(a + 1, b)}=${girlsOnly}$로 구했다.`,
            ],
            [
              fact(a + b),
              `조건을 쓰지 않고 $${a + b}$명을 모두 세워 $${a + b}!=${fact(a + b)}$로 구했다.`,
            ],
            [
              fact(a + b) - v,
              `조건을 만족시키지 않는 경우의 수 $${fact(a + b)}-${v}=${fact(a + b) - v}$를 답으로 썼다.`,
            ],
            [
              fact(a),
              `남학생의 순서만 세고 여학생의 순서를 곱하지 않아 $${a}!=${fact(a)}$로 구했다.`,
            ],
            [
              girlsOnly + boysOnly,
              `남학생끼리 이웃하지 않는 경우와 여학생끼리 이웃하지 않는 경우를 따로 세어 더해 $${boysOnly}+${girlsOnly}=${girlsOnly + boysOnly}$로 구했다.`,
            ],
          ],
          at,
          fact(a + b),
        ),
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      need(A >= 2 && B >= 2 && A + B <= 8, "조건이 알맞지 않습니다.");
      const all = lines(people(A, B));
      const ok = (t: string[]) =>
        t.every((s, i) => i === 0 || isA(s) !== isA(t[i - 1]));
      return res(count(all, ok));
    },
  }),
  spec({
    key: "gaps-not-adjacent",
    format: "객관식",
    difficulty: "응용",
    title: "어린이끼리 이웃하지 않게 서는 사진 찍기",
    ability: "understanding",
    plan: "어른을 먼저 세우고, 어른 사이와 양 끝의 자리에 어린이를 한 명씩 세운다.",
    why: "이웃하지 않아야 하는 사람은 나머지를 세운 뒤 그 사이와 양 끝에 넣는다.",
    concepts: [4],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: `어른 $@$명과 어린이 $@$명이 한 줄로 서서 사진을 찍을 때, 어린이끼리 이웃하지 않게 서는 경우의 수는?`,
    args: [
      [3, 4, 1],
      [4, 3, 2],
      [3, 2, 3],
      [4, 2, 4],
      [5, 3, 5],
    ] as [a: number, b: number, at: At][],
    make(a: number, b: number, at: At) {
      const v = fact(a) * P(a + 1, b);
      const inside = b <= a - 1 ? fact(a) * P(a - 1, b) : 0;
      return {
        branch: b === 2 ? "어린이가 두 명" : "어린이가 세 명",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `어른 $${a}$명을 먼저 한 줄로 세우는 경우는 $${factEq(a)}$가지이다.`,
          `어린이끼리 이웃하지 않으려면 어른 사이의 $${a - 1}$곳과 양 끝의 $2$곳, 모두 $${a + 1}$곳 가운데 서로 다른 곳에 한 명씩 서야 한다.`,
          `어린이 $${b}$명을 이 $${a + 1}$곳에 세우는 경우는 $${pEq(a + 1, b)}$가지이다.`,
          `따라서 곱의 법칙에 의하여 $${fact(a)}\\times ${P(a + 1, b)}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              P(a + 1, b),
              `어른을 세우는 경우를 곱하지 않아 $${pEq(a + 1, b)}$로 구했다.`,
            ],
            ...(b <= a - 1
              ? ([
                  [
                    inside,
                    `양 끝에는 어린이가 설 수 없다고 보아 $${fact(a)}\\times ${pT(a - 1, b)}=${inside}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            ...(a <= b + 1
              ? ([
                  [
                    fact(b) * P(b + 1, a),
                    `어린이를 먼저 세우고 그 사이와 양 끝에 어른을 세워 $${fact(b)}\\times ${pT(b + 1, a)}=${fact(b) * P(b + 1, a)}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              fact(a) * fact(b) * (a + 1),
              `어린이를 한데 묶어 $${a + 1}$곳 가운데 한 곳에 세운다고 보아 $${timesT([fact(a), fact(b), a + 1])}=${fact(a) * fact(b) * (a + 1)}$로 구했다.`,
            ],
            [
              fact(a) * fact(b),
              `어린이가 설 곳을 고르지 않고 어린이의 순서만 곱해 $${fact(a)}\\times ${fact(b)}=${fact(a) * fact(b)}$로 구했다.`,
            ],
            [
              fact(a) * (a + 1) ** b,
              `한 곳에 어린이가 둘 이상 설 수 있다고 보아 $${fact(a)}\\times ${a + 1}^{${b}}=${fact(a) * (a + 1) ** b}$로 구했다.`,
            ],
            [
              fact(a + b),
              `조건을 쓰지 않고 $${a + b}$명을 모두 세워 $${a + b}!=${fact(a + b)}$로 구했다.`,
            ],
            [
              fact(a + b) - v,
              `어린이끼리 이웃하는 줄이 있는 경우의 수 $${fact(a + b)}-${v}=${fact(a + b) - v}$를 답으로 썼다.`,
            ],
          ],
          at,
          fact(a + b),
        ),
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      need(
        A >= 2 && B >= 2 && B <= A + 1 && A + B <= 8,
        "조건이 알맞지 않습니다.",
      );
      const all = lines(people(A, B));
      const ok = (t: string[]) =>
        t.every((s, i) => i === 0 || isA(s) || isA(t[i - 1]));
      return res(count(all, ok));
    },
  }),
  spec({
    key: "rank-in-increasing-order",
    format: "단답형",
    difficulty: "응용",
    title: "작은 수부터 늘어놓을 때 주어진 수의 순서",
    ability: "reasoning",
    plan: "주어진 수보다 작은 수를 앞자리부터 같은 자리까지 같은 묶음으로 나누어 세고, 그 개수에 1을 더한다.",
    why: "앞자리부터 차례로 더 작은 숫자가 오는 묶음을 세어야 한다.",
    concepts: [5],
    pre: [SUM_RULE, LINE_UP],
    prompt: `$1$부터 $@$까지의 자연수를 한 번씩 모두 써서 만든 자연수를 작은 수부터 차례로 늘어놓을 때, $@$의 순서는 몇 번째인지 구하시오.`,
    args: [
      [4, 3142],
      [4, 2413],
      [5, 31524],
      [5, 24153],
      [5, 42315],
    ] as [n: number, x: number][],
    make(n: number, x: number) {
      const ds = digitsOf(x);
      need(
        ds.length === n && [...ds].sort().join("") === range(1, n).join(""),
        "모든 숫자를 한 번씩 쓴 수가 아닙니다.",
      );
      const parts: { head: number[]; less: number[]; each: number }[] = [];
      ds.forEach((d, i) => {
        const left = ds.slice(i);
        const less = left.filter((y) => y < d).sort();
        parts.push({ head: ds.slice(0, i), less, each: fact(n - i - 1) });
      });
      const counts = parts.map((p) => p.less.length * p.each);
      const v = counts.reduce((s, c) => s + c, 0) + 1;
      const text = parts
        .filter((p) => p.less.length)
        .map((p) => {
          const k = p.head.length;
          const lead =
            k === 0
              ? `맨 앞자리가`
              : `$${p.head.join("")}$으로 시작하고 ${ORD[k]} 자리가`;
          const r = n - k - 1;
          const cnt = p.less.length * fact(r);
          const how =
            r < 2
              ? `$${cnt}$개`
              : p.less.length === 1
                ? `$${r}!=${cnt}$개`
                : `$${p.less.length}\\times ${r}!=${cnt}$개`;
          return `${lead} ${list(p.less)}인 수는 ${how}`;
        });
      return {
        branch: n === 4 ? "네 자리" : "다섯 자리",
        slots: [n, x],
        answer: `$${v}$`,
        steps: [
          `$${x}$보다 작은 수를 맨 앞자리부터 차례로 견주어 센다. 앞자리부터 처음 달라지는 자리로 묶으면 묶음끼리는 겹치지 않는다.`,
          `${text.join(", ")}이다.`,
          `이 밖의 자리에서는 남은 숫자 가운데 더 작은 것이 없다.`,
          `따라서 $${x}$보다 작은 수는 $${sumT(counts)}$개이므로 $${x}$는 $${v}$번째 수이다.`,
        ],
      };
    },
    check([n, x]) {
      fresh();
      const N = int(n);
      const X = int(x);
      need(N >= 3 && N <= 6, "조건이 알맞지 않습니다.");
      const all = lines(range(1, N))
        .map((t) => Number(t.join("")))
        .sort((p, q) => p - q);
      const i = all.indexOf(X);
      need(i >= 0, "만들 수 있는 수가 아닙니다.");
      const lead = Math.floor(X / 10 ** (N - 1));
      return res(i + 1, [
        count(all, (y) => Math.floor(y / 10 ** (N - 1)) < lead),
      ]);
    },
  }),
  spec({
    key: "ends-from-group",
    format: "단답형",
    difficulty: "응용",
    title: "양 끝에 여학생이 서는 줄 세우기",
    ability: "understanding",
    plan: "조건이 걸린 양 끝 자리를 먼저 여학생으로 채우고, 가운데 자리는 남은 사람의 순서로 센다.",
    why: "조건이 있는 자리를 먼저 정하고 나머지를 한 줄로 세우면 된다.",
    concepts: [2],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: `남학생 $@$명과 여학생 $@$명이 한 줄로 설 때, 양 끝에 모두 여학생이 서는 경우의 수를 구하시오.`,
    args: [
      [3, 2],
      [3, 3],
      [4, 2],
      [5, 2],
      [4, 3],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const ends = P(b, 2);
      const mid = fact(a + b - 2);
      const v = ends * mid;
      return {
        branch: b === 2 ? "여학생이 모두 양 끝에" : "여학생 일부만 양 끝에",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `양 끝의 두 자리에 여학생 $${b}$명 가운데 $2$명을 택하여 세우는 경우는 $${pEq(b, 2)}$가지이다.`,
          `가운데의 $${a + b - 2}$자리에 남은 $${a + b - 2}$명을 세우는 경우는 $${factEq(a + b - 2)}$가지이다.`,
          `따라서 곱의 법칙에 의하여 $${ends}\\times ${mid}=${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      need(A >= 1 && B >= 2 && A + B <= 8, "조건이 알맞지 않습니다.");
      const all = lines(people(A, B));
      const girls = people(A, B).filter((s) => !isA(s));
      return res(
        count(all, (t) => !isA(t[0]) && !isA(t[t.length - 1])),
        [lines(girls, 2).length],
      );
    },
  }),
  spec({
    key: "at-least-one-end",
    format: "서술형",
    difficulty: "응용",
    title: "양 끝 가운데 적어도 한쪽에 시집을 꽂기",
    ability: "reasoning",
    plan: "모든 경우에서 양 끝이 모두 소설책인 경우를 빼어 적어도 한쪽 끝이 시집인 경우를 센다.",
    why: "«적어도»는 그렇지 않은 경우를 빼는 것이 간단하다.",
    concepts: [2],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: `서로 다른 소설책 $@$권과 서로 다른 시집 $@$권을 책꽂이에 한 줄로 꽂을 때, 양 끝 가운데 적어도 한쪽에 시집을 꽂는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 2],
      [4, 2],
      [3, 5],
      [5, 2],
      [4, 3],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const all = fact(a + b);
      const mid = fact(a + b - 2);
      const bad = P(a, 2) * mid;
      const v = all - bad;
      const left = b * fact(a + b - 1);
      const right = a * b * mid;
      // 소설책과 시집의 권수가 같으면 둘을 바꿔 읽어도 답이 같다.
      need(
        a !== b && all - P(b, 2) * mid !== v,
        "두 책의 권수가 같아 바꿔 읽어도 답이 나옵니다.",
      );
      return {
        branch: a > b ? "소설책이 더 많음" : "소설책이 많지 않음",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `책 $${a + b}$권을 한 줄로 꽂는 모든 경우는 $${factEq(a + b)}$가지이다.`,
          `양 끝 가운데 적어도 한쪽에 시집을 꽂는 경우가 아닌 것은 양 끝에 모두 소설책을 꽂는 경우이므로, 모든 경우에서 이것을 뺀다.`,
          row(
            `양 끝에 소설책 $${a}$권 가운데 $2$권을 택하여 꽂는 경우는 $${pEq(a, 2)}$가지이고, 가운데에 남은 $${a + b - 2}$권을 꽂는 경우는 $${a + b - 2}!=${mid}$가지이므로 양 끝에 모두 소설책을 꽂는 경우는 $${P(a, 2)}\\times ${mid}=${bad}$가지이다.`,
            `양 끝을 소설책으로 정하는 경우는 구했으나 가운데를 꽂는 경우를 잘못 세었다.`,
            [
              `왼쪽 끝이 시집인 경우를 $${b}\\times ${a + b - 1}!=${left}$가지로 바르게 세었다.`,
              "한쪽 끝의 경우",
            ],
            [
              `가운데에 꽂는 경우를 곱하지 않아 $${P(a, 2)}$가지로 구했다.`,
              P(a, 2),
            ],
            "한쪽 끝의 경우",
          ),
          row(
            `구하는 경우의 수는 $${all}-${bad}=${v}$이다.`,
            `모든 경우에서 빼는 방법을 썼으나 뺄셈의 대상이 바르지 않다.`,
            [
              `왼쪽 끝이 소설책이고 오른쪽 끝이 시집인 경우 $${timesT([a, b, mid])}=${right}$가지를 왼쪽 끝이 시집인 경우에 더했다. 두 경우는 겹치지 않으므로 $${left}+${right}=${v}$이다.`,
              v,
            ],
            [
              `양 끝이 모두 시집인 경우만 세어 $${P(b, 2)}\\times ${mid}=${P(b, 2) * mid}$로 구했다.`,
              P(b, 2) * mid,
            ],
            v,
          ),
          `따라서 양 끝 가운데 적어도 한쪽에 시집을 꽂는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      need(A >= 2 && B >= 2 && A + B <= 8, "조건이 알맞지 않습니다.");
      const all = lines(people(A, B));
      const bad = count(all, (t) => isA(t[0]) && isA(t[t.length - 1]));
      const v = count(all, (t) => !isA(t[0]) || !isA(t[t.length - 1]));
      return res(v, [bad], [v]);
    },
  }),
  spec({
    key: "twins-stand-together",
    format: "서술형",
    difficulty: "응용",
    title: "쌍둥이마다 이웃하여 서는 줄 세우기",
    ability: "reasoning",
    plan: "쌍둥이마다 두 사람을 한 묶음으로 보아 줄을 세우고, 묶음마다 안에서 서는 차례를 곱한다.",
    why: "묶음이 여럿이면 묶음마다 안의 차례를 모두 곱해야 한다.",
    concepts: [4],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: [
      `쌍둥이 $@$쌍이 한 줄로 설 때, 쌍둥이마다 두 사람이 서로 이웃하여 서는 경우의 수를 구하고, 그 과정을 서술하시오.`,
      `쌍둥이 $@$쌍과 쌍둥이가 아닌 학생 $@$명이 한 줄로 설 때, 쌍둥이마다 두 사람이 서로 이웃하여 서는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [2, 0],
      [3, 0],
      [2, 1],
      [2, 2],
      [3, 1],
    ] as [k: number, m: number][],
    make(k: number, m: number) {
      const u = k + m;
      const outer = fact(u);
      const inner = 2 ** k;
      const v = outer * inner;
      const what = m ? `묶음 $${k}$개와 학생 $${m}$명` : `묶음 $${k}$개`;
      return {
        form: m ? 1 : 0,
        branch: m ? "쌍둥이가 아닌 학생이 있음" : "쌍둥이만 섬",
        slots: m ? [k, m] : [k],
        answer: `$${v}$`,
        steps: [
          `쌍둥이마다 두 사람을 한 묶음으로 보면 ${m ? `${what}, 모두 $${u}$개` : what}를 한 줄로 세우는 것과 같다. 쌍둥이마다 이웃하여 서는 줄은 모두 이렇게 셀 수 있다.`,
          row(
            `${what}${m ? "을" : "를"} 한 줄로 세우는 경우는 $${factEq(u)}$가지이다.`,
            `묶음으로 보았으나 세우는 대상의 개수를 잘못 세었다.`,
            [
              `맨 앞부터 차례로 남은 것 가운데 하나씩 세우면 $${fallT(u, u)}=${outer}$가지이다.`,
              outer,
            ],
            [
              `쌍둥이를 묶지 않고 $${2 * k + m}$명을 모두 세워 $${2 * k + m}!=${fact(2 * k + m)}$로 구했다.`,
              fact(2 * k + m),
            ],
            outer,
          ),
          row(
            `묶음마다 두 사람이 서는 차례가 $2$가지씩이므로 묶음 $${k}$개의 차례는 $${timesT(Array(k).fill(2))}=${inner}$가지이고, 곱의 법칙에 의하여 $${outer}\\times ${inner}=${v}$이다.`,
            `묶음 안의 차례를 곱했으나 묶음의 개수만큼 곱하지 않았다.`,
            [
              `묶음 안의 차례를 먼저 정하면 $${inner}$가지이고, 그때마다 ${what}${m ? "을" : "를"} 세우는 것이 $${outer}$가지이므로 $${inner}\\times ${outer}=${v}$이다.`,
              v,
            ],
            [
              `묶음 안의 차례를 한 번만 곱해 $2\\times ${outer}=${2 * outer}$로 구했다.`,
              2 * outer,
            ],
            v,
          ),
          `묶음 안의 차례나 묶음의 순서가 다르면 다른 줄이므로 겹쳐 센 것은 없다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([k, m], form) {
      fresh();
      const K = int(k);
      const M = form === 1 ? int(m) : 0;
      need(K >= 2 && 2 * K + M <= 8, "조건이 알맞지 않습니다.");
      const kids = [
        ...range(1, K).flatMap((i) => [`t${i}x`, `t${i}y`]),
        ...range(1, M).map((i) => `s${i}`),
      ];
      const all = lines(kids);
      const ok = (t: string[]) =>
        range(1, K).every(
          (i) => Math.abs(t.indexOf(`t${i}x`) - t.indexOf(`t${i}y`)) === 1,
        );
      const v = count(all, ok);
      return res(v, [lines(range(1, K + M)).length], [v]);
    },
  }),
];
