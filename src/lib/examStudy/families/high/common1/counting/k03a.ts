/**
 * HC10303 조합 — 기본 · 응용.
 *
 * 조합의 수 `{}_{n}\mathrm{C}_{r}`와 그 성질을 쓰고, 앞 차시의 순열의 수와 계승도 쓴다.
 * 조를 나누는 것(HC10304), 중복조합, 같은 것이 있는 순열의 식, 이항정리는 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { count, fresh, int, lines, need, picks, range } from "./check";
import {
  C,
  P,
  cEq,
  cT,
  fact,
  factEq,
  pEq,
  pT,
  placed,
  row,
  sumT,
  timesT,
  type At,
} from "./kit";
import {
  DIAGONAL,
  FACTORIAL,
  LINE_UP,
  PART_LINE,
  PERMUTATION,
  PRODUCT_RULE,
  QUAD_FACTOR,
  ROLES,
  SUM_RULE,
} from "./names";

/** 하나를 고를 때는 그 수만 쓴다. `{}_{5}\mathrm{C}_{2}=10`, `5` */
const cWays = (n: number, r: number) => (r === 1 ? `${n}` : cEq(n, r));
const pWays = (n: number, r: number) => (r === 1 ? `${n}` : pEq(n, r));
/** 두 무리의 사람. 앞 무리 a명은 `a1…`, 뒤 무리 b명은 `b1…` */
const crowd = (a: number, b: number) => [
  ...range(1, a).map((i) => `a${i}`),
  ...range(1, b).map((i) => `b${i}`),
];
const inA = (s: string) => s[0] === "a";
const ones = (xs: readonly string[]) => xs.filter(inA).length;

export const k03a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "boys-and-girls-representatives",
    format: "객관식",
    difficulty: "기본",
    title: "남학생과 여학생 가운데 정해진 인원의 대표 뽑기",
    ability: "calculation",
    plan: "남학생 가운데에서 뽑는 것과 여학생 가운데에서 뽑는 것을 각각 조합의 수로 구하고 곱의 법칙으로 곱한다.",
    why: "대표는 뽑는 차례가 없으므로 조합이고, 두 무리에서 뽑는 일이 함께 일어나므로 곱하면 된다.",
    concepts: [1],
    pre: [PRODUCT_RULE, ROLES],
    prompt: `남학생 $@$명과 여학생 $@$명 가운데에서 남학생 $@$명과 여학생 $@$명을 대표로 뽑는 경우의 수는?`,
    args: [
      [8, 6, 3, 2, 1],
      [6, 4, 2, 1, 2],
      [7, 4, 2, 2, 3],
      [6, 5, 2, 1, 4],
      [9, 4, 3, 1, 5],
    ] as [a: number, b: number, p: number, q: number, at: At][],
    make(a: number, b: number, p: number, q: number, at: At) {
      const x = C(a, p);
      const y = C(b, q);
      const v = x * y;
      return {
        branch: q === 1 ? "여학생 한 명" : "여학생 두 명 이상",
        slots: [a, b, p, q],
        answer: `$${v}$`,
        steps: [
          `대표는 뽑는 차례가 없으므로 조합으로 센다.`,
          `남학생 $${a}$명 가운데에서 $${p}$명을 뽑는 경우는 $${cWays(a, p)}$가지, 여학생 $${b}$명 가운데에서 $${q}$명을 뽑는 경우는 $${cWays(b, q)}$가지이다.`,
          `두 일은 함께 일어나므로 곱의 법칙에 의하여 구하는 경우의 수는 $${x}\\times ${y}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              x + y,
              `곱의 법칙 대신 합의 법칙을 써서 $${x}+${y}=${x + y}$로 구했다.`,
            ],
            [
              C(a + b, p + q),
              `남학생과 여학생을 가리지 않고 $${a + b}$명 가운데에서 $${p + q}$명을 뽑아 $${cEq(a + b, p + q)}$로 구했다.`,
            ],
            [x, `여학생을 뽑는 경우를 곱하지 않아 $${x}$로 구했다.`],
            [
              C(a, q) * C(b, p),
              `남학생 가운데에서 $${q}$명, 여학생 가운데에서 $${p}$명을 뽑아 $${C(a, q)}\\times ${C(b, p)}=${C(a, q) * C(b, p)}$로 구했다.`,
            ],
            [
              P(a, p) * P(b, q),
              `뽑는 차례까지 구별해 남학생은 $${pWays(a, p)}$가지, 여학생은 $${pWays(b, q)}$가지로 보아 $${P(a, p)}\\times ${P(b, q)}=${P(a, p) * P(b, q)}$로 구했다.`,
            ],
            [y, `남학생을 뽑는 경우를 곱하지 않아 $${y}$로 구했다.`],
            [
              C(a + b, p) * y,
              `남학생 대표를 뽑을 때 여학생까지 후보로 넣어 $${C(a + b, p)}\\times ${y}=${C(a + b, p) * y}$로 구했다.`,
            ],
            [
              C(a + b, p) * C(a + b - p, q),
              `남학생 대표와 여학생 대표를 모두 전체 학생 가운데에서 차례로 뽑아 $${C(a + b, p)}\\times ${C(a + b - p, q)}=${C(a + b, p) * C(a + b - p, q)}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([a, b, p, q]) {
      fresh();
      const [A, B, Pn, Q] = [a, b, p, q].map(int);
      need(Pn < A && Q < B && A + B <= 14, "조건이 알맞지 않습니다.");
      const all = crowd(A, B);
      const v = count(picks(all, Pn + Q), (t) => ones(t) === Pn);
      return res(v, [picks(all.filter(inA), Pn).length]);
    },
  }),
  spec({
    key: "polygons-from-points-on-circle",
    format: "객관식",
    difficulty: "기본",
    title: "원 위의 점으로 만드는 삼각형이나 사각형의 개수",
    ability: "understanding",
    plan: "원 위의 어느 세 점도 한 직선 위에 있지 않으므로, 꼭짓점이 될 점을 고르는 조합의 수가 도형의 개수이다.",
    why: "원 위의 점을 고르면 도형이 하나씩 정해진다는 것만 보면 조합의 수로 바로 센다.",
    concepts: [5, 1],
    pre: [PART_LINE, PERMUTATION],
    prompt: [
      `원 위에 서로 다른 점 $@$개가 있다. 이 가운데 세 점을 꼭짓점으로 하는 삼각형의 개수는?`,
      `원 위에 서로 다른 점 $@$개가 있다. 이 가운데 네 점을 꼭짓점으로 하는 사각형의 개수는?`,
    ],
    args: [
      [12, 4, 1],
      [7, 3, 2],
      [9, 3, 3],
      [11, 4, 4],
      [13, 3, 5],
    ] as [n: number, k: number, at: At][],
    make(n: number, k: number, at: At) {
      const v = C(n, k);
      const shape = k === 3 ? "삼각형" : "사각형";
      const word = k === 3 ? "세" : "네";
      return {
        form: k === 3 ? 0 : 1,
        branch: shape,
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `원 위의 서로 다른 세 점은 한 직선 위에 있지 않으므로, 원 위의 점 가운데 ${word} 점을 고르면 그 점들을 원을 따라 차례로 이은 ${shape}이 하나 정해지고, 꼭짓점이 다른 ${shape}은 다른 ${shape}이다.`,
          `꼭짓점을 고르는 차례는 생각하지 않으므로 구하는 개수는 $${cEq(n, k)}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              P(n, k),
              `꼭짓점을 고르는 차례까지 구별해 $${pEq(n, k)}$로 구했다.`,
            ],
            [
              C(n, k) - n,
              `이웃한 ${word} 점으로는 ${shape}이 생기지 않는다고 보아 $${v}-${n}=${v - n}$으로 구했다.`,
            ],
            [
              C(n - 1, k - 1),
              `한 점을 정해 그 점을 꼭짓점으로 하는 ${shape}만 세어 $${cEq(n - 1, k - 1)}$로 구했다.`,
            ],
            [
              P(n, k) / k,
              `한 ${shape}이 꼭짓점을 고르는 차례 가운데 $${k}$가지로만 세어진다고 보아 $${pT(n, k)}\\div ${k}=${P(n, k) / k}$로 구했다.`,
            ],
            [
              C(n, k - 1),
              k === 3
                ? `두 점을 이은 선분의 개수를 세어 $${cEq(n, 2)}$로 구했다.`
                : `세 점을 골라 삼각형의 개수를 세어 $${cEq(n, 3)}$으로 구했다.`,
            ],
            [
              P(n, k) / 2,
              `한 ${shape}이 두 번씩 세어진다고 보아 $${pT(n, k)}\\div 2=${P(n, k) / 2}$로 구했다.`,
            ],
            [
              P(n, k) / (2 * k),
              `꼭짓점을 원을 따라 읽는 차례 가운데 출발점과 방향만 다른 $${2 * k}$가지가 같은 ${shape}이라고 보아 $${pT(n, k)}\\div ${2 * k}=${P(n, k) / (2 * k)}$로 구했다.`,
            ],
            [
              C(n, 2) * C(n - 2, k - 2),
              `두 점을 먼저 골라 한 변을 정하고 나머지 꼭짓점을 골라 $${C(n, 2)}\\times ${C(n - 2, k - 2)}=${C(n, 2) * C(n - 2, k - 2)}$로 구했다. 이렇게 하면 한 ${shape}이 변의 수만큼 여러 번 세어진다.`,
            ],
            ...(k === 3
              ? ([
                  [
                    C(n, 3) - n * (n - 4) - n,
                    `이웃한 두 점은 삼각형의 변이 될 수 없다고 보아 이웃한 두 점이 없는 세 점만 세어 $${C(n, 3)}-${n * (n - 4)}-${n}=${C(n, 3) - n * (n - 4) - n}$으로 구했다.`,
                  ],
                ] as const)
              : []),
          ],
          at,
        ),
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 6 && N <= 13, "조건이 알맞지 않습니다.");
      const k = form === 0 ? 3 : 4;
      // 원 위의 점은 어느 세 점도 한 직선 위에 있지 않으므로, 고른 점의 묶음마다 도형이 하나이다.
      const dots = range(0, N - 1).map((i) => [
        Math.cos((2 * Math.PI * i) / N),
        Math.sin((2 * Math.PI * i) / N),
      ]);
      const straight = (s: number[]) =>
        picks(s, 3).some(([i, j, l]) => {
          const [a, b, c] = [dots[i], dots[j], dots[l]];
          return (
            Math.abs(
              (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
            ) < 1e-9
          );
        });
      return res(count(picks(range(0, N - 1), k), (s) => !straight(s)));
    },
  }),
  spec({
    key: "combination-equation-for-n",
    format: "단답형",
    difficulty: "기본",
    title: "조합의 수에 대한 등식을 만족시키는 n",
    ability: "calculation",
    plan: "조합의 수를 n에 대한 식으로 나타내고 양변을 n으로 나누어 이차방정식을 푼 뒤, 조합의 수가 정의되는 범위로 근을 고른다.",
    why: "조합의 수의 식과 n이 될 수 있는 범위를 알면 이차방정식 하나로 끝난다.",
    concepts: [1],
    pre: [QUAD_FACTOR, PERMUTATION],
    prompt: `자연수 $n$에 대하여 ${"$"}{}_{n}\\mathrm{C}_{3}=@\\times {}_{n}\\mathrm{C}_{1}${"$"}이 성립할 때, $n$의 값을 구하시오.`,
    args: [[2], [5], [12], [15], [22]] as [a: number][],
    make(a: number) {
      // n(n-1)(n-2)/6 = a n, 곧 (n-1)(n-2)=6a, n^2-3n+(2-6a)=0
      const c = 6 * a - 2;
      const roots = range(-30, 30).filter((x) => x * x - 3 * x - c === 0);
      need(roots.length === 2, "근이 두 정수가 아닙니다.");
      const [m, N] = roots;
      need(N >= 3 && m < 0, "알맞은 근이 하나가 아닙니다.");
      return {
        branch: N % 2 ? "n이 홀수" : "n이 짝수",
        slots: [a],
        answer: `$${N}$`,
        steps: [
          `${"$"}{}_{n}\\mathrm{C}_{3}${"$"}이 정의되려면 $n\\geq 3$이어야 한다.`,
          `${"$"}{}_{n}\\mathrm{C}_{3}=\\dfrac{n(n-1)(n-2)}{6}${"$"}, ${"$"}{}_{n}\\mathrm{C}_{1}=n${"$"}이므로 $\\dfrac{n(n-1)(n-2)}{6}=${a}n$이다.`,
          `$n\\geq 3$이므로 양변을 $n$으로 나누고 $6$을 곱하면 $(n-1)(n-2)=${6 * a}$이고, 정리하면 $n^{2}-3n-${c}=0$, $(n-${N})(n+${-m})=0$이다.`,
          `$n=${N}$ 또는 $n=${m}$인데 $n\\geq 3$이므로 $n=${m}$은 알맞지 않다.`,
          `따라서 $n=${N}$이다.`,
        ],
      };
    },
    check([a]) {
      fresh();
      const A = int(a);
      const ok = range(3, 18).filter(
        (n) =>
          picks(range(1, n), 3).length === A * picks(range(1, n), 1).length,
      );
      need(ok.length === 1, "자연수 n이 하나가 아닙니다.");
      return res(ok[0], [6 * A]);
    },
  }),
  spec({
    key: "choose-most-souvenirs",
    format: "단답형",
    difficulty: "기본",
    title: "대부분을 고를 때 남길 것을 고르는 조합의 수",
    ability: "calculation",
    plan: "r개를 고르는 것은 고르지 않을 n−r개를 고르는 것과 같다는 조합의 수의 성질로 계산을 줄인다.",
    why: "조합의 수의 성질 하나로 큰 조합의 수를 작은 것으로 바꾸면 된다.",
    concepts: [3, 1],
    pre: [PERMUTATION, FACTORIAL],
    prompt: `서로 다른 기념품 $@$개 가운데에서 $@$개를 골라 상자에 담는 경우의 수를 구하시오.`,
    args: [
      [12, 10],
      [15, 13],
      [11, 8],
      [14, 11],
      [13, 10],
    ] as [n: number, r: number][],
    make(n: number, r: number) {
      const m = n - r;
      const v = C(n, r);
      return {
        branch: m === 2 ? "두 개를 남김" : "세 개를 남김",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `상자에 담을 기념품을 고르는 차례는 생각하지 않으므로 구하는 경우의 수는 $${cT(n, r)}$이다.`,
          `$${r}$개를 고르는 것은 상자에 담지 않을 $${m}$개를 고르는 것과 같으므로 $${cT(n, r)}=${cT(n, m)}$이다.`,
          `따라서 구하는 경우의 수는 $${cEq(n, r)}$이다.`,
        ],
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R < N && N - R <= 3 && N <= 16, "조건이 알맞지 않습니다.");
      return res(picks(range(1, N), R).length);
    },
  }),
  spec({
    key: "include-one-exclude-another",
    format: "서술형",
    difficulty: "기본",
    title: "한 사람은 반드시 뽑히고 다른 한 사람은 뽑히지 않는 경우",
    ability: "understanding",
    plan: "반드시 뽑히는 사람은 먼저 뽑아 두고 뽑히지 않는 사람은 후보에서 뺀 뒤, 남은 후보에서 남은 인원을 조합으로 뽑는다.",
    why: "조건이 걸린 두 사람을 먼저 처리하면 조합의 수 하나로 센다.",
    concepts: [2, 1],
    pre: [ROLES, PRODUCT_RULE],
    prompt: `학생 $@$명 가운데에서 봉사 활동에 나갈 학생 $@$명을 뽑을 때, 학생 A는 반드시 뽑히고 학생 B는 뽑히지 않는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [8, 3],
      [10, 4],
      [9, 3],
      [11, 4],
      [12, 5],
    ] as [n: number, r: number][],
    make(n: number, r: number) {
      const v = C(n - 2, r - 1);
      return {
        branch:
          r === 3
            ? "세 명을 뽑음"
            : r === 4
              ? "네 명을 뽑음"
              : "다섯 명을 뽑음",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `A는 반드시 뽑히므로 A를 먼저 뽑아 두고, B는 뽑히지 않으므로 B를 후보에서 뺀다. 이렇게 하면 A와 B에 대한 조건은 모두 지켜지고, 남은 일은 나머지 학생 가운데에서 나머지 인원을 뽑는 것뿐이다.`,
          row(
            `A를 뽑아 두었으므로 더 뽑을 학생은 $${r - 1}$명이고, 후보는 A와 B를 뺀 $${n - 2}$명이다.`,
            `A를 먼저 뽑아 둔다는 생각은 했으나 후보의 수나 더 뽑을 학생의 수를 잘못 세었다.`,
            [
              `전체 $${n}$명에서 이미 뽑힌 A와 뽑을 수 없는 B를 빼면 후보는 $${n - 2}$명이다.`,
              n - 2,
            ],
            [`B만 후보에서 빼고 A를 후보에 남겨 $${n - 1}$명으로 셌다.`, n - 1],
            n - 2,
          ),
          row(
            `뽑는 차례는 생각하지 않으므로 $${n - 2}$명 가운데에서 $${r - 1}$명을 뽑는 경우의 수는 $${cEq(n - 2, r - 1)}$이다.`,
            `후보와 인원을 바르게 정했으나 조합의 수를 잘못 계산했다.`,
            [
              `B가 뽑히지 않는 경우 $${cEq(n - 1, r)}$가지 가운데 A도 뽑히지 않는 경우 $${cEq(n - 2, r)}$가지를 빼어 $${C(n - 1, r)}-${C(n - 2, r)}=${v}$로 구했다.`,
              v,
            ],
            [
              `A를 먼저 뽑아 둔 것을 생각하지 않고 $${n - 2}$명 가운데에서 $${r}$명을 뽑아 $${cEq(n - 2, r)}$로 구했다.`,
              C(n - 2, r),
            ],
            v,
          ),
          `A가 들어 있고 B가 빠진 뽑기는 모두 이렇게 한 번씩 세어진다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R >= 3 && R < N && N <= 12, "조건이 알맞지 않습니다.");
      // 1이 A, 2가 B
      const all = picks(range(1, N), R);
      const v = count(all, (t) => t.includes(1) && !t.includes(2));
      return res(v, [N - 2], [v]);
    },
  }),
  spec({
    key: "polygon-diagonals",
    format: "서술형",
    difficulty: "기본",
    title: "꼭짓점 두 개를 고르는 조합으로 다각형의 대각선 세기",
    ability: "understanding",
    plan: "두 꼭짓점을 이은 선분은 변이거나 대각선이므로, 두 꼭짓점을 고르는 조합의 수에서 변의 개수를 뺀다.",
    why: "선분 하나가 두 꼭짓점의 조합 하나와 같다는 것을 보면 된다.",
    concepts: [5, 1],
    pre: [DIAGONAL, PERMUTATION],
    prompt: `$@$각형의 대각선의 개수를 조합의 수를 이용하여 구하고, 그 과정을 서술하시오.`,
    args: [[7], [9], [10], [12], [15]] as [n: number][],
    make(n: number) {
      const all = C(n, 2);
      const v = all - n;
      return {
        branch: n % 2 ? "꼭짓점이 홀수 개" : "꼭짓점이 짝수 개",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `두 꼭짓점을 이은 선분은 이웃한 두 꼭짓점을 이은 변이거나 이웃하지 않은 두 꼭짓점을 이은 대각선이다. 선분은 양 끝점을 고르면 하나 정해지고 고르는 차례와는 상관이 없으므로 조합으로 센다.`,
          row(
            `$${n}$개의 꼭짓점 가운데 두 개를 고르는 경우는 $${cEq(n, 2)}$가지이므로 두 꼭짓점을 이은 선분은 $${all}$개이다.`,
            `두 꼭짓점을 고르는 것으로 선분을 세었으나 조합의 수를 잘못 계산했다.`,
            [
              `한 꼭짓점에서 다른 꼭짓점으로 이은 선분은 $${n - 1}$개씩이고, 꼭짓점이 $${n}$개이면 $${n}\\times ${n - 1}=${n * (n - 1)}$인데 선분 하나가 양 끝점에서 두 번 세어지므로 $${n * (n - 1)}\\div 2=${all}$이다.`,
              all,
            ],
            [
              `두 꼭짓점을 고르는 차례까지 구별해 $${pEq(n, 2)}$로 셌다.`,
              P(n, 2),
            ],
            all,
          ),
          row(
            `이 가운데 변 $${n}$개를 빼면 대각선은 $${all}-${n}=${v}$개이다.`,
            `선분의 개수는 바르게 구했으나 변을 빼지 않았거나 잘못 뺐다.`,
            [
              `한 꼭짓점에서 그을 수 있는 대각선은 자기 자신과 이웃한 두 꼭짓점을 뺀 $${n - 3}$개이고, 꼭짓점이 $${n}$개이면 $${n}\\times ${n - 3}=${n * (n - 3)}$인데 대각선 하나가 두 번 세어지므로 $${n * (n - 3)}\\div 2=${v}$이다.`,
              v,
            ],
            [
              `한 꼭짓점에서 그은 대각선 $${n - 3}$개에 꼭짓점의 수를 곱하고 두 번 세어진 것을 나누지 않아 $${n * (n - 3)}$으로 구했다.`,
              n * (n - 3),
            ],
            v,
          ),
          `변이 아닌 선분은 모두 대각선이고 대각선은 모두 변이 아닌 선분이므로 빼는 것이 맞다.`,
          `따라서 대각선의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([n]) {
      fresh();
      const N = int(n);
      need(N >= 5 && N <= 16, "조건이 알맞지 않습니다.");
      const pairs = picks(range(0, N - 1), 2);
      const side = (p: number[]) =>
        (p[1] - p[0]) % N === 1 || (p[0] - p[1] + N) % N === 1;
      return res(
        count(pairs, (p) => !side(p)),
        [pairs.length],
        [count(pairs, (p) => !side(p))],
      );
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "club-at-least-one",
    format: "객관식",
    difficulty: "응용",
    title: "한 무리에서 적어도 한 명이 뽑히는 경우",
    ability: "understanding",
    plan: "전체에서 뽑는 경우에서 과학 동아리 회원이 한 명도 뽑히지 않는 경우를 뺀다.",
    why: "«적어도 한 명»은 하나도 없는 경우를 빼는 것이 간단하고, 한 명을 먼저 뽑아 두는 셈은 같은 뽑기를 여러 번 센다.",
    concepts: [2, 1],
    pre: [SUM_RULE, ROLES],
    prompt: `수학 동아리 회원 $@$명과 과학 동아리 회원 $@$명 가운데에서 $@$명을 뽑을 때, 과학 동아리 회원이 적어도 한 명 뽑히는 경우의 수는? (단, 두 동아리에 모두 든 회원은 없다.)`,
    args: [
      [5, 4, 3, 1],
      [6, 3, 3, 2],
      [7, 3, 3, 3],
      [6, 4, 4, 4],
      [7, 4, 4, 5],
    ] as [a: number, b: number, r: number, at: At][],
    make(a: number, b: number, r: number, at: At) {
      const all = C(a + b, r);
      const none = C(a, r);
      const v = all - none;
      const onlyB = r <= b ? C(b, r) : 0;
      return {
        branch: r === 3 ? "세 명을 뽑음" : "네 명을 뽑음",
        slots: [a, b, r],
        answer: `$${v}$`,
        steps: [
          `과학 동아리 회원이 적어도 한 명 뽑히는 경우는 전체 경우에서 과학 동아리 회원이 한 명도 뽑히지 않는 경우를 뺀 것이다.`,
          `전체 $${a + b}$명 가운데에서 $${r}$명을 뽑는 경우는 $${cEq(a + b, r)}$가지이다.`,
          `과학 동아리 회원이 한 명도 뽑히지 않으려면 수학 동아리 회원 $${a}$명 가운데에서 $${r}$명을 뽑아야 하므로 $${cEq(a, r)}$가지이다.`,
          `따라서 구하는 경우의 수는 $${all}-${none}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              b * C(a + b - 1, r - 1),
              `과학 동아리 회원 한 명을 먼저 뽑고 남은 $${a + b - 1}$명 가운데에서 $${r - 1}$명을 뽑아 $${b}\\times ${C(a + b - 1, r - 1)}=${b * C(a + b - 1, r - 1)}$로 구했다. 이렇게 하면 과학 동아리 회원이 두 명 이상인 뽑기가 여러 번 세어진다.`,
            ],
            [
              b * C(a, r - 1),
              `과학 동아리 회원이 꼭 한 명만 뽑히는 경우만 세어 $${b}\\times ${C(a, r - 1)}=${b * C(a, r - 1)}$로 구했다.`,
            ],
            [
              all,
              `과학 동아리 회원이 한 명도 없는 경우를 빼지 않아 $${cEq(a + b, r)}$로 구했다.`,
            ],
            [
              all - none - onlyB,
              `과학 동아리 회원만 뽑히는 경우까지 빼어 $${all}-${none}-${onlyB}=${all - none - onlyB}$로 구했다.`,
            ],
            [
              all - onlyB,
              `수학 동아리 회원이 적어도 한 명 뽑히는 경우를 구해 $${all}-${onlyB}=${all - onlyB}$로 구했다.`,
            ],
            [
              none,
              `과학 동아리 회원이 한 명도 뽑히지 않는 경우를 답으로 써서 $${none}$으로 구했다.`,
            ],
            [
              P(a + b, r) - P(a, r),
              `뽑는 차례까지 구별해 $${pT(a + b, r)}-${pT(a, r)}=${P(a + b, r) - P(a, r)}$로 구했다.`,
            ],
            ...(r <= b
              ? ([
                  [
                    onlyB,
                    `과학 동아리 회원만 뽑히는 경우를 구해 $${cWays(b, r)}$로 구했다.`,
                  ],
                ] as const)
              : []),
          ],
          at,
        ),
      };
    },
    check([a, b, r]) {
      fresh();
      const [A, B, R] = [a, b, r].map(int);
      need(R >= 2 && R <= A && A + B <= 12, "조건이 알맞지 않습니다.");
      const all = picks(crowd(A, B), R);
      return res(
        count(all, (t) => ones(t) < R),
        [all.length],
      );
    },
  }),
  spec({
    key: "pair-not-chosen-together",
    format: "객관식",
    difficulty: "응용",
    title: "두 사람이 함께 뽑히지는 않는 경우",
    ability: "understanding",
    plan: "전체 뽑기에서 두 사람이 함께 뽑히는 경우를 빼고, 함께 뽑히는 경우는 두 사람을 먼저 뽑아 두고 센다.",
    why: "«함께 뽑히지 않는다»는 둘 다 빠지는 경우와 한 명만 뽑히는 경우를 모두 포함하므로, 둘이 함께 뽑히는 경우를 빼는 것이 간단하다.",
    concepts: [2, 1],
    pre: [SUM_RULE, ROLES],
    prompt: `학생 $@$명 가운데에서 $@$명을 뽑을 때, 두 학생 A, B가 함께 뽑히지는 않는 경우의 수는?`,
    args: [
      [9, 3, 1],
      [8, 4, 2],
      [10, 3, 3],
      [9, 4, 4],
      [11, 3, 5],
    ] as [n: number, r: number, at: At][],
    make(n: number, r: number, at: At) {
      const all = C(n, r);
      const both = C(n - 2, r - 2);
      const v = all - both;
      const neither = C(n - 2, r);
      const one = 2 * C(n - 2, r - 1);
      return {
        branch: r === 3 ? "세 명을 뽑음" : "네 명을 뽑음",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `A, B가 함께 뽑히지 않는 경우는 둘 다 뽑히지 않거나 한 명만 뽑히는 경우이므로, 전체 경우에서 A, B가 함께 뽑히는 경우를 빼면 된다.`,
          `전체 $${n}$명 가운데에서 $${r}$명을 뽑는 경우는 $${cEq(n, r)}$가지이다.`,
          `A, B가 함께 뽑히는 경우는 A, B를 먼저 뽑아 두고 나머지 $${n - 2}$명 가운데에서 $${r - 2}$명을 뽑으므로 $${cWays(n - 2, r - 2)}$가지이다.`,
          `따라서 구하는 경우의 수는 $${all}-${both}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              neither,
              `A, B를 모두 후보에서 빼고 뽑아 $${cEq(n - 2, r)}$로 구했다.`,
            ],
            [
              one,
              `A, B 가운데 꼭 한 명만 뽑히는 경우만 세어 $${2}\\times ${C(n - 2, r - 1)}=${one}$로 구했다.`,
            ],
            [
              all,
              `A, B가 함께 뽑히는 경우를 빼지 않아 $${cEq(n, r)}$로 구했다.`,
            ],
            [
              neither + C(n - 2, r - 1),
              `A만 뽑히는 경우와 B만 뽑히는 경우를 한 번만 세어 $${neither}+${C(n - 2, r - 1)}=${neither + C(n - 2, r - 1)}$로 구했다.`,
            ],
            [
              all - C(n - 1, r - 1),
              `A가 뽑히는 경우를 모두 빼어 $${all}-${C(n - 1, r - 1)}=${all - C(n - 1, r - 1)}$로 구했다.`,
            ],
            [
              all - neither,
              `A, B 가운데 적어도 한 명이 뽑히는 경우를 구해 $${all}-${neither}=${all - neither}$로 구했다.`,
            ],
            [
              neither + 2 * C(n - 1, r - 1),
              `A만 뽑히는 경우를 B를 빼지 않고 $${cEq(n - 1, r - 1)}$가지로 세어 B만 뽑히는 경우와 함께 $${neither}+${2}\\times ${C(n - 1, r - 1)}=${neither + 2 * C(n - 1, r - 1)}$로 구했다.`,
            ],
            [
              2 * C(n - 1, r),
              `A가 빠지는 경우 $${C(n - 1, r)}$가지와 B가 빠지는 경우 $${C(n - 1, r)}$가지를 더해 $${C(n - 1, r)}+${C(n - 1, r)}=${2 * C(n - 1, r)}$로 구했다. 이렇게 하면 둘 다 빠지는 경우가 두 번 세어진다.`,
            ],
            [
              P(n, r) - P(n - 2, r - 2) * P(r, 2),
              `뽑는 차례까지 구별해, 전체 $${pT(n, r)}$가지에서 A, B가 $${r}$번의 차례 가운데 두 번에 뽑히는 $${P(r, 2)}\\times ${r === 3 ? n - 2 : pT(n - 2, r - 2)}$가지를 빼어 $${P(n, r) - P(n - 2, r - 2) * P(r, 2)}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R >= 3 && R < N && N <= 12, "조건이 알맞지 않습니다.");
      const all = picks(range(1, N), R);
      return res(
        count(all, (t) => !(t.includes(1) && t.includes(2))),
        [all.length],
      );
    },
  }),
  spec({
    key: "handshakes-except-partner",
    format: "단답형",
    difficulty: "응용",
    title: "부부끼리는 악수하지 않을 때 악수의 횟수",
    ability: "understanding",
    plan: "악수 한 번은 두 사람의 조합 하나이므로 두 사람을 고르는 조합의 수에서 부부인 두 사람의 조합을 뺀다.",
    why: "악수를 두 사람의 조합으로 보고, 빠지는 조합만 빼면 된다.",
    concepts: [2, 1],
    pre: [ROLES, SUM_RULE],
    prompt: `부부 $@$쌍이 모인 자리에서 부부가 아닌 두 사람은 서로 한 번씩 악수하고, 부부끼리는 악수하지 않았다. 악수한 횟수를 구하시오.`,
    args: [[4], [5], [6], [8], [10]] as [k: number][],
    make(k: number) {
      const n = 2 * k;
      const all = C(n, 2);
      const v = all - k;
      return {
        branch: k % 2 ? "부부가 홀수 쌍" : "부부가 짝수 쌍",
        slots: [k],
        answer: `$${v}$`,
        steps: [
          `모인 사람은 $${n}$명이고, 악수 한 번은 악수한 두 사람으로 정해지며 두 사람의 차례와는 상관이 없으므로 두 사람을 고르는 조합으로 센다.`,
          `$${n}$명 가운데 두 사람을 고르는 경우는 $${cEq(n, 2)}$가지이다.`,
          `이 가운데 부부인 두 사람을 고른 $${k}$가지는 악수하지 않았으므로 빼면 $${all}-${k}=${v}$이다.`,
          `따라서 악수한 횟수는 $${v}$이다.`,
        ],
      };
    },
    check([k]) {
      fresh();
      const K = int(k);
      need(K >= 2 && K <= 10, "조건이 알맞지 않습니다.");
      // 사람 2i와 2i+1이 부부이다.
      const pairs = picks(range(0, 2 * K - 1), 2);
      return res(
        count(pairs, ([x, y]) => Math.floor(x / 2) !== Math.floor(y / 2)),
        [pairs.length],
      );
    },
  }),
  spec({
    key: "officers-and-committee",
    format: "단답형",
    difficulty: "응용",
    title: "회장 · 부회장과 위원을 함께 뽑는 경우",
    ability: "understanding",
    plan: "자리가 서로 다른 회장과 부회장은 순열로, 자리가 같은 위원은 남은 학생 가운데에서 조합으로 뽑고 곱한다.",
    why: "같은 «뽑기»라도 자리가 다르면 순열, 같으면 조합이라는 것을 가려야 한다.",
    concepts: [4, 1],
    pre: [PERMUTATION, PRODUCT_RULE],
    prompt: `학생 $@$명 가운데에서 회장 $1$명, 부회장 $1$명을 뽑고, 남은 학생 가운데에서 위원 $@$명을 뽑는 경우의 수를 구하시오.`,
    args: [
      [6, 2],
      [8, 2],
      [8, 3],
      [6, 3],
      [9, 2],
    ] as [n: number, r: number][],
    make(n: number, r: number) {
      const head = P(n, 2);
      const rest = C(n - 2, r);
      const v = head * rest;
      return {
        branch: r === 2 ? "위원이 두 명" : "위원이 세 명",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `회장과 부회장은 맡는 자리가 서로 다르므로 누가 어느 자리를 맡는지까지 구별하여 $${pEq(n, 2)}$가지이다.`,
          `위원은 맡는 자리가 모두 같으므로 남은 $${n - 2}$명 가운데에서 $${r}$명을 뽑는 경우는 $${cEq(n - 2, r)}$가지이다.`,
          `두 일은 함께 일어나므로 곱의 법칙에 의하여 구하는 경우의 수는 $${head}\\times ${rest}=${v}$이다.`,
        ],
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R >= 2 && R <= N - 2 && N <= 9, "조건이 알맞지 않습니다.");
      let v = 0;
      for (const [x, y] of lines(range(1, N), 2))
        v += picks(
          range(1, N).filter((s) => s !== x && s !== y),
          R,
        ).length;
      return res(v, [lines(range(1, N), 2).length]);
    },
  }),
  spec({
    key: "parallelograms-from-two-line-families",
    format: "서술형",
    difficulty: "응용",
    title: "두 방향의 평행선으로 만들어지는 평행사변형",
    ability: "problem_solving",
    plan: "평행사변형 하나는 한 방향의 직선 두 개와 다른 방향의 직선 두 개로 정해지므로, 두 방향에서 각각 두 직선을 고르는 조합의 수를 곱한다.",
    why: "평행사변형을 «직선 네 개의 고르기»로 바꾸어 보는 것이 핵심이다.",
    concepts: [5, 1],
    pre: [PRODUCT_RULE, PART_LINE],
    prompt: `서로 평행한 직선 $@$개와, 이 직선들과 만나고 서로 평행한 직선 $@$개가 있다. 이 직선들로 만들어지는 평행사변형의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 3],
      [5, 4],
      [6, 3],
      [6, 5],
      [7, 4],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const x = C(a, 2);
      const y = C(b, 2);
      const v = x * y;
      const ladder = range(1, b - 1)
        .map((i) => b - i)
        .reverse();
      return {
        branch: b % 2 ? "둘째 방향이 홀수 개" : "둘째 방향이 짝수 개",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `두 방향의 직선은 서로 만나므로 첫째 방향의 직선 두 개와 둘째 방향의 직선 두 개를 고르면 마주 보는 두 쌍의 변이 각각 평행한 사각형, 곧 평행사변형이 하나 정해진다. 거꾸로 평행사변형 하나는 그 네 변이 놓인 네 직선으로 정해지므로, 평행사변형의 개수는 이렇게 직선을 고르는 경우의 수와 같다.`,
          row(
            `첫째 방향의 직선 $${a}$개 가운데 두 개를 고르는 경우는 $${cEq(a, 2)}$가지, 둘째 방향의 직선 $${b}$개 가운데 두 개를 고르는 경우는 $${cEq(b, 2)}$가지이다.`,
            `방향마다 두 직선을 고른다는 것은 썼으나 한쪽 방향의 조합의 수를 잘못 구했다.`,
            [
              `첫째 방향에서 한 직선과 짝이 될 다른 직선을 고르면 $${a}\\times ${a - 1}=${a * (a - 1)}$인데 같은 두 직선이 두 번 세어지므로 $${a * (a - 1)}\\div 2=${x}$가지이고, 둘째 방향도 같은 방법으로 $${b * (b - 1)}\\div 2=${y}$가지이다.`,
              `${x},${y}`,
            ],
            [
              `직선을 고르는 차례까지 구별해 $${pEq(a, 2)}$가지, $${pEq(b, 2)}$가지로 셌다.`,
              `${P(a, 2)},${P(b, 2)}`,
            ],
            `${x},${y}`,
          ),
          row(
            `두 방향에서 고르는 일은 함께 일어나므로 곱의 법칙에 의하여 $${x}\\times ${y}=${v}$이다.`,
            `방향마다 고르는 경우의 수는 구했으나 둘을 곱하지 않았다.`,
            [
              `둘째 방향의 직선에 차례로 번호를 붙여 아래쪽 변이 될 직선으로 나누면 위쪽 변이 될 직선은 $${ladder.join(", ")}$가지이므로 아래위 변을 고르는 것이 $${sumT(ladder)}$가지이고, 여기에 첫째 방향의 $${x}$가지를 곱해 $${y}\\times ${x}=${v}$이다.`,
              v,
            ],
            [
              `곱의 법칙 대신 합의 법칙을 써서 $${x}+${y}=${x + y}$로 구했다.`,
              x + y,
            ],
            v,
          ),
          `고른 네 직선이 다르면 평행사변형도 다르므로 같은 평행사변형이 두 번 세어지지 않는다.`,
          `따라서 평행사변형의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      need(A >= 3 && B >= 3 && A <= 8 && B <= 8, "조건이 알맞지 않습니다.");
      // 직선 네 개를 고른 것 가운데, 마주 보는 두 쌍이 각각 평행한 사각형을 만드는 것(두 방향에서 두 개씩)을 센다.
      // 한 방향에서 셋 이상을 고르면 그 직선들은 서로 만나지 않아 사각형이 생기지 않는다.
      const v = count(picks(crowd(A, B), 4), (t) => ones(t) === 2);
      return res(
        v,
        [picks(range(1, A), 2).length, picks(range(1, B), 2).length],
        [v],
      );
    },
  }),
  spec({
    key: "choose-performers-then-order",
    format: "서술형",
    difficulty: "응용",
    title: "공연할 사람을 뽑은 뒤 공연 순서를 정하는 경우",
    ability: "problem_solving",
    plan: "뽑는 일은 조합으로, 뽑은 사람의 공연 순서를 정하는 일은 계승으로 세고 곱의 법칙으로 곱한다.",
    why: "뽑기와 나열하기를 두 단계로 나누고 각 단계에 맞는 수를 써야 한다.",
    concepts: [4, 1],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: `가수 $@$명과 무용수 $@$명 가운데에서 가수 $@$명과 무용수 $@$명을 뽑아, 뽑은 사람이 한 명씩 차례로 공연하는 순서를 정하는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 3, 2, 1],
      [5, 3, 2, 2],
      [5, 4, 3, 1],
      [6, 3, 2, 1],
      [4, 5, 2, 2],
    ] as [a: number, b: number, p: number, q: number][],
    make(a: number, b: number, p: number, q: number) {
      const x = C(a, p) * C(b, q);
      const k = p + q;
      const v = x * fact(k);
      return {
        branch: q === 1 ? "무용수 한 명" : "무용수 두 명",
        slots: [a, b, p, q],
        answer: `$${v}$`,
        steps: [
          `공연할 사람을 뽑는 단계와 뽑은 사람의 공연 순서를 정하는 단계로 나눈다. 뽑을 때는 차례가 없으므로 조합으로, 순서를 정할 때는 차례가 있으므로 계승으로 센다.`,
          row(
            `가수를 뽑는 경우는 $${cWays(a, p)}$가지, 무용수를 뽑는 경우는 $${cWays(b, q)}$가지이므로 뽑는 경우는 $${C(a, p)}\\times ${C(b, q)}=${x}$가지이다.`,
            `가수와 무용수를 따로 뽑는다는 것은 썼으나 한쪽의 조합의 수를 잘못 구했다.`,
            [
              `가수는 뽑지 않을 $${a - p}$명을, 무용수는 뽑지 않을 $${b - q}$명을 고르는 것과 같으므로 $${C(a, a - p)}\\times ${C(b, b - q)}=${x}$가지이다.`,
              x,
            ],
            [
              `가수와 무용수를 가리지 않고 $${a + b}$명 가운데에서 $${k}$명을 뽑아 $${cEq(a + b, k)}$가지로 셌다.`,
              C(a + b, k),
            ],
            x,
          ),
          row(
            `뽑은 $${k}$명의 공연 순서를 정하는 경우는 $${factEq(k)}$가지이므로 곱의 법칙에 의하여 $${x}\\times ${fact(k)}=${v}$이다.`,
            `순서를 정하는 경우의 수는 구했으나 뽑는 경우의 수와 곱하지 않았다.`,
            [
              `공연 순서의 $${k}$자리 가운데 가수가 공연할 자리를 먼저 고르면 $${cEq(k, p)}$가지, 그 자리에 가수를 차례로 세우는 것이 $${pWays(a, p)}$가지, 남은 자리에 무용수를 세우는 것이 $${pWays(b, q)}$가지이므로 $${timesT([C(k, p), P(a, p), P(b, q)])}=${v}$이다.`,
              v,
            ],
            [
              `가수끼리와 무용수끼리의 순서만 정해 $${x}\\times ${fact(p)}\\times ${fact(q)}=${x * fact(p) * fact(q)}$로 구했다.`,
              x * fact(p) * fact(q),
            ],
            v,
          ),
          `뽑는 단계에서 고른 사람이 다르거나 순서가 다르면 공연 순서가 다르므로 두 단계를 곱하는 것이 맞다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, p, q]) {
      fresh();
      const [A, B, Pn, Q] = [a, b, p, q].map(int);
      need(
        Pn < A && Q < B && Pn + Q <= 4 && A + B <= 9,
        "조건이 알맞지 않습니다.",
      );
      const all = crowd(A, B);
      const v = count(lines(all, Pn + Q), (t) => ones(t) === Pn);
      return res(v, [count(picks(all, Pn + Q), (t) => ones(t) === Pn)], [v]);
    },
  }),
];
