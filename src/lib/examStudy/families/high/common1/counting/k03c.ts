/**
 * HC10303 조합 — 심화상.
 *
 * 조건을 «고르는 대상»으로 바꾸어 세거나(이웃하지 않는 수 · 지름 · 네 꼭짓점), 나머지 · 인원의 짝으로
 * 경우를 빠짐없이 나눈 뒤 조합의 수를 곱하고 더한다. 조를 나누는 것(HC10304)과 중복조합은 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { count, fresh, int, lines, need, picks, range } from "./check";
import { C, P, cEq, cT, fact, pEq, placed, row, sumT, type At } from "./kit";
import {
  DIAGONAL,
  INSCRIBED,
  NEIGHBORS,
  PRODUCT_RULE,
  SUM_RULE,
} from "./names";

const cWays = (n: number, r: number) => (r === 1 ? `${n}` : cEq(n, r));
/** 잘못된 풀이가 우연히 정답과 같아지는 조건값을 막는다. */
const strict = (v: number, slips: readonly (readonly [number, string])[]) => {
  const same = slips.find(([x]) => x === v);
  need(!same, `잘못된 풀이가 정답과 같습니다. ${same?.[1].slice(0, 50)}`);
  return slips as [number, string][];
};
/** 원 위에 같은 간격으로 놓인 n개의 점 */
const ring = (n: number) =>
  range(0, n - 1).map((i) => [
    Math.cos((2 * Math.PI * i) / n),
    Math.sin((2 * Math.PI * i) / n),
  ]);

export const k03c: readonly HighSpec[] = [
  spec({
    key: "no-two-consecutive-numbers",
    format: "객관식",
    difficulty: "심화상",
    title: "이웃한 두 자연수를 함께 고르지 않기",
    ability: "reasoning",
    plan: "고르지 않는 수를 먼저 늘어놓고, 그 사이와 양 끝의 자리 가운데 고른 수가 들어갈 자리를 조합으로 고른다.",
    why: "«이웃하지 않는다»를 «고르지 않는 수 사이의 서로 다른 자리에 들어간다»로 바꾸고, 자리의 개수를 바르게 세어야 한다.",
    concepts: [2, 1],
    pre: [NEIGHBORS, PRODUCT_RULE],
    prompt: `$1$부터 $@$까지의 자연수 가운데에서 어느 두 수도 연속하지 않도록 서로 다른 $@$개의 수를 고르는 경우의 수는?`,
    args: [
      [12, 4, 1],
      [11, 5, 2],
      [10, 4, 3],
      [13, 4, 4],
      [10, 3, 5],
    ] as [n: number, r: number, at: At][],
    make(n: number, r: number, at: At) {
      const room = n - r + 1;
      const v = C(room, r);
      const all = C(n, r);
      const pair = (n - 1) * C(n - 2, r - 2);
      return {
        branch:
          2 * r <= room
            ? "자리가 고를 수의 두 배 이상"
            : "자리가 고를 수의 두 배보다 적음",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `고르지 않는 수 $${n - r}$개를 작은 수부터 늘어놓으면 그 사이와 양 끝에 자리가 $${n - r}+1=${room}$개 생긴다.`,
          `고른 수는 서로 연속하지 않으므로 한 자리에 두 개가 들어갈 수 없다. 그러므로 고른 $${r}$개의 수는 이 $${room}$개의 자리 가운데 서로 다른 $${r}$개에 하나씩 들어가고, 거꾸로 서로 다른 자리 $${r}$개를 고르면 각 자리에 들어갈 수가 하나로 정해지며 그 수들은 서로 연속하지 않는다.`,
          `따라서 구하는 경우의 수는 자리 $${room}$개 가운데에서 $${r}$개를 고르는 $${cEq(room, r)}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              C(n - r, r),
              `양 끝의 자리 가운데 한쪽을 빠뜨려 자리를 $${n - r}$개로 보아 $${cEq(n - r, r)}$로 구했다.`,
            ],
            [
              C(n - r - 1, r),
              `양 끝의 자리를 모두 빠뜨려 자리를 $${n - r - 1}$개로 보아 $${cEq(n - r - 1, r)}$로 구했다.`,
            ],
            [
              all - pair,
              `연속한 두 수의 쌍 $${n - 1}$가지마다 나머지 $${r - 2}$개를 남은 $${n - 2}$개에서 골라 $${n - 1}\\times ${C(n - 2, r - 2)}=${pair}$가지를 빼어 $${all}-${pair}=${all - pair}$로 구했다. 연속한 쌍이 둘 이상인 경우가 여러 번 빠진다.`,
            ],
            ...(r === 3
              ? [
                  [
                    all - pair - (n - 2),
                    `연속한 두 수의 쌍 $${n - 1}$가지마다 나머지 한 수를 골라 $${pair}$가지를 빼고, 연속한 세 수 $${n - 2}$가지를 한 번 더 빼어 $${all}-${pair}-${n - 2}=${all - pair - (n - 2)}$로 구했다. 연속한 세 수는 이미 두 번 빠졌으므로 다시 더해야 한다.`,
                  ] as const,
                ]
              : []),
            [
              all - v,
              `구하는 것과 반대로 연속한 두 수가 들어 있는 경우의 수 $${all - v}$를 골랐다.`,
            ],
            [
              all - (n - 1),
              `연속한 두 수의 쌍의 개수 $${n - 1}$만 빼어 $${all}-${n - 1}=${all - (n - 1)}$로 구했다.`,
            ],
            [
              C(room + 1, r),
              `자리를 $${n - r}+2=${room + 1}$개로 세어 $${cEq(room + 1, r)}$로 구했다.`,
            ],
            [
              all,
              `연속하지 않는다는 조건을 쓰지 않고 $${cEq(n, r)}$로 구했다.`,
            ],
            [
              P(room, r),
              `자리를 고르는 차례까지 구별해 $${pEq(room, r)}$로 구했다.`,
            ],
          ]),
          at,
          all,
        ),
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(R >= 3 && N >= 2 * R && N <= 14, "조건이 알맞지 않습니다.");
      return res(
        count(picks(range(1, N), R), (t) =>
          t.every((x, i) => i === 0 || x - t[i - 1] > 1),
        ),
      );
    },
  }),
  spec({
    key: "right-triangles-in-regular-polygon",
    format: "객관식",
    difficulty: "심화상",
    title: "원에 내접하는 정다각형의 꼭짓점과 원의 중심으로 만드는 직각삼각형",
    ability: "reasoning",
    plan: "원에 내접하는 삼각형이 직각삼각형이 되는 것은 한 변이 지름일 때뿐이므로 지름과 나머지 한 꼭짓점을 고르고, 원의 중심이 꼭짓점이면 직각이 중심에 있어야 하는 것을 따로 센다.",
    why: "직각삼각형을 «지름 하나와 꼭짓점 하나»의 고르기로 바꾸고, 원의 중심이 꼭짓점인 경우를 나누어 직각이 놓일 자리를 판단해야 한다.",
    concepts: [5, 1],
    pre: [INSCRIBED, PRODUCT_RULE],
    prompt: [
      `원에 내접하는 정$@$각형의 꼭짓점과 원의 중심 가운데 세 점을 꼭짓점으로 하는 삼각형 가운데 직각삼각형의 개수는?`,
      `원에 내접하는 정$@$각형의 꼭짓점과 원의 중심 가운데 세 점을 꼭짓점으로 하는 삼각형 가운데 직각삼각형이 아닌 것의 개수는?`,
    ],
    args: [
      [24, true, 1],
      [8, false, 2],
      [12, false, 3],
      [16, false, 4],
      [20, false, 5],
    ] as [n: number, not: boolean, at: At][],
    make(n: number, not: boolean, at: At) {
      const m = n / 2;
      const right = m * (n - 2);
      /** 세 점을 고르는 경우, 그 가운데 삼각형이 되는 것, 직각삼각형 */
      const all = C(n + 1, 3);
      const tri = all - m;
      const rightAll = right + n;
      const v = not ? tri - rightAll : rightAll;
      if (n % 4 !== 0)
        throw Error(
          "중심에서 직각을 이루는 두 꼭짓점이 없으면 중심이 쓸모없는 조건이 됩니다.",
        );
      // 중심을 빼고 센 값이 답과 같으면 틀린 풀이로도 맞는다.
      need(
        !not || (v !== C(n, 3) && v !== C(n, 3) - right),
        "중심을 빼고 센 값이 답과 같습니다.",
      );
      /** 직각삼각형을 잘못 센 값, 어떻게 잘못 셌는지, 그 계산 */
      const wrongRight: [number, string, string][] = [
        [
          n * (n - 2),
          `지름의 한 끝이 될 꼭짓점을 $${n}$가지로 골라 지름 하나를 두 번 세어`,
          `$${n}\\times ${n - 2}=${n * (n - 2)}$`,
        ],
        [
          m * (m - 1),
          `셋째 꼭짓점을 지름으로 나뉜 두 반원 가운데 한쪽에서만 골라`,
          `$${m}\\times ${m - 1}=${m * (m - 1)}$`,
        ],
        [
          C(m, 2),
          `지름 두 개로 만들어지는 직사각형의 개수만 세어`,
          `$${cEq(m, 2)}$`,
        ],
        [n - 2, `지름 하나에 대해서만 셋째 꼭짓점을 골라`, `$${n - 2}$`],
      ];
      const q = n / 4;
      return {
        form: not ? 1 : 0,
        branch: not ? "직각삼각형이 아닌 것" : "중심을 꼭짓점으로 쓸 수 있음",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `${not ? "직각삼각형을 세어 전체 삼각형에서 뺀다. 직각삼각형은 " : ""}세 꼭짓점이 모두 정$${n}$각형의 꼭짓점인 경우와 원의 중심 O가 한 꼭짓점인 경우로 나누면 두 경우는 겹치지 않는다.`,
          `원에 내접하는 삼각형의 한 각이 직각이면 그 각이 마주 보는 호는 반원이므로 마주 보는 변은 지름이다. 거꾸로 한 변이 지름이면 그 변의 맞은편 각은 반원에 대한 원주각이므로 직각이다.`,
          `정$${n}$각형의 꼭짓점은 원 위에 같은 간격으로 놓이므로 꼭짓점마다 지름의 반대쪽 끝도 꼭짓점이고, 두 꼭짓점을 잇는 지름은 $${n}\\div 2=${m}$개이다.`,
          `지름 하나를 고르면 셋째 꼭짓점은 지름의 두 끝을 뺀 $${n - 2}$개 가운데 어느 것이어도 되고, 직각삼각형 하나에는 지름인 변이 하나뿐이므로 같은 직각삼각형이 두 번 세어지지 않는다. 세 꼭짓점이 모두 정다각형의 꼭짓점인 직각삼각형은 $${m}\\times ${n - 2}=${right}$개이다.`,
          `O가 꼭짓점이고 나머지 두 꼭짓점이 A, B이면 $\\overline{OA}=\\overline{OB}$이므로 삼각형 OAB는 이등변삼각형이고, 두 밑각은 크기가 같아 직각이 될 수 없다. 그러므로 직각은 O에 있어야 한다. 이웃한 두 꼭짓점과 O가 이루는 각은 $360^\\circ\\div ${n}=${360 / n}^\\circ$이므로 $\\angle AOB=90^\\circ$인 것은 A와 B 사이가 $${n}\\div 4=${q}$칸일 때이고, 이런 B는 A의 양쪽에 하나씩 있다. 꼭짓점 $${n}$개마다 $2$개씩 세면 한 삼각형이 A, B에서 두 번 세어지므로 $${n}\\times 2\\div 2=${n}$개이다.`,
          ...(not
            ? [
                `합의 법칙에 의하여 직각삼각형은 $${right}+${n}=${rightAll}$개이다.`,
                `점 $${n + 1}$개 가운데 세 점을 고르는 경우는 $${cEq(n + 1, 3)}$가지이다. 이 가운데 O와 한 지름의 두 끝을 고른 $${m}$가지는 세 점이 한 직선 위에 있어 삼각형이 되지 않으므로 삼각형은 $${all}-${m}=${tri}$개이다.`,
                `따라서 직각삼각형이 아닌 것은 $${tri}-${rightAll}=${v}$개이다.`,
              ]
            : [
                `따라서 합의 법칙에 의하여 직각삼각형의 개수는 $${right}+${n}=${v}$이다.`,
              ]),
        ],
        wrong: placed(
          v,
          strict(
            v,
            not
              ? [
                  [
                    all - rightAll,
                    `O와 한 지름의 두 끝처럼 한 직선 위에 있는 세 점을 빼지 않아 $${all}-${rightAll}=${all - rightAll}$로 구했다.`,
                  ],
                  [
                    tri - right,
                    `원의 중심을 꼭짓점으로 하는 직각삼각형을 빠뜨려 $${tri}-${right}=${tri - right}$로 구했다.`,
                  ],
                  [
                    all - right,
                    `한 직선 위에 있는 세 점을 빼지 않고 원의 중심을 꼭짓점으로 하는 직각삼각형도 빠뜨려 $${all}-${right}=${all - right}$로 구했다.`,
                  ],
                  [
                    tri - (right + 2 * n),
                    `중심에서 직각을 이루는 두 꼭짓점을 꼭짓점마다 양쪽으로 세고 두 번 센 것을 나누지 않아 직각삼각형을 $${right}+${2 * n}=${right + 2 * n}$개로 보고 $${tri}-${right + 2 * n}=${tri - (right + 2 * n)}$로 구했다.`,
                  ],
                  [
                    C(n, 3) - right,
                    `원의 중심을 꼭짓점으로 하는 삼각형을 모두 빠뜨려 $${C(n, 3)}-${right}=${C(n, 3) - right}$로 구했다.`,
                  ],
                  ...wrongRight.map(([w, how]): [number, string] => [
                    tri - (w + n),
                    `${how} 세 꼭짓점이 모두 정다각형의 꼭짓점인 직각삼각형을 $${w}$개로 보고, 중심을 꼭짓점으로 하는 $${n}$개를 더한 $${w + n}$개를 빼어 $${tri}-${w + n}=${tri - (w + n)}$로 구했다.`,
                  ]),
                  [tri, `직각삼각형을 빼지 않고 $${tri}$로 구했다.`],
                ]
              : [
                  [
                    right,
                    `원의 중심을 꼭짓점으로 하는 삼각형을 빠뜨려 $${m}\\times ${n - 2}=${right}$로 구했다.`,
                  ],
                  [
                    right + n / 2,
                    `중심에서 직각을 이루는 두 꼭짓점을 꼭짓점마다 한쪽만 보고 두 번 센 것으로 여겨 다시 나누어 $${n}\\div 2=${n / 2}$개로 세어 $${right}+${n / 2}=${right + n / 2}$로 구했다.`,
                  ],
                  [
                    right + 2 * n,
                    `중심에서 직각을 이루는 두 꼭짓점을 꼭짓점마다 양쪽으로 세고 두 번 센 것을 나누지 않아 $${right}+${2 * n}=${right + 2 * n}$으로 구했다.`,
                  ],
                  [
                    n * (n - 2) + 2 * n,
                    `지름의 한 끝이 될 꼭짓점을 $${n}$가지로 골라 지름 하나를 두 번 세고, 중심에서 직각을 이루는 두 꼭짓점도 꼭짓점마다 양쪽으로 세어 두 번 센 것을 나누지 않아 $${n * (n - 2)}+${2 * n}=${n * (n - 2) + 2 * n}$로 구했다.`,
                  ],
                  [
                    right + C(n, 2) - m,
                    `중심이 꼭짓점인 삼각형은 모두 직각삼각형이라고 보아 지름이 아닌 두 꼭짓점의 짝 $${C(n, 2)}-${m}=${C(n, 2) - m}$개를 더해 $${right}+${C(n, 2) - m}=${right + C(n, 2) - m}$로 구했다.`,
                  ],
                  ...wrongRight.map(([w, how]): [number, string] => [
                    w + n,
                    `${how} 세 꼭짓점이 모두 정다각형의 꼭짓점인 직각삼각형을 $${w}$개로 보고 중심을 꼭짓점으로 하는 $${n}$개를 더해 $${w}+${n}=${w + n}$으로 구했다.`,
                  ]),
                ],
          ),
          at,
          all,
        ),
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 6 && N <= 24, "조건이 알맞지 않습니다.");
      // 꼭짓점 0부터 N-1까지는 원 위에 같은 간격으로, 점 N은 원의 중심이다.
      const dots = [...ring(N), [0, 0]];
      const at = (t: number[], i: number) => {
        const a = dots[t[i]];
        const b = dots[t[(i + 1) % 3]];
        const c = dots[t[(i + 2) % 3]];
        return [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]];
      };
      const flat = (t: number[]) => {
        const [x1, y1, x2, y2] = at(t, 0);
        return Math.abs(x1 * y2 - y1 * x2) < 1e-9;
      };
      const isRight = (t: number[]) =>
        [0, 1, 2].some((i) => {
          const [x1, y1, x2, y2] = at(t, i);
          return Math.abs(x1 * x2 + y1 * y2) < 1e-9;
        });
      const tri = picks(range(0, N), 3).filter((t) => !flat(t));
      return res(count(tri, (t) => (form === 1 ? !isRight(t) : isRight(t))));
    },
  }),
  spec({
    key: "three-numbers-sum-multiple-of-three",
    format: "단답형",
    difficulty: "심화상",
    title: "고른 세 수의 합이 3의 배수인 경우",
    ability: "problem_solving",
    plan: "수를 3으로 나눈 나머지로 세 무리로 나누고, 세 수의 나머지의 합이 3의 배수가 되는 짝을 모두 찾아 무리마다 조합의 수를 곱하고 더한다.",
    why: "합의 조건을 나머지의 짝으로 바꾸어 빠짐없이 찾고, 범위의 양 끝 때문에 무리마다 개수가 달라지는 것을 세어야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `$@$ 이상 $@$ 이하의 자연수 가운데에서 서로 다른 세 수를 고를 때, 세 수의 합이 $3$의 배수인 경우의 수를 구하시오.`,
    args: [
      [3, 14],
      [4, 13],
      [2, 12],
      [5, 17],
      [6, 19],
    ] as [lo: number, hi: number][],
    make(lo: number, hi: number) {
      const nums = range(lo, hi);
      const [z, o, t] = [0, 1, 2].map((k) => nums.filter((x) => x % 3 === k));
      const [a, b, c] = [z.length, o.length, t.length];
      const parts = [C(a, 3), C(b, 3), C(c, 3), a * b * c];
      const v = parts.reduce((s, x) => s + x, 0);
      const list = (xs: number[]) =>
        xs.length > 3
          ? `$${xs[0]}$, $${xs[1]}$, $\\cdots$, $${xs[xs.length - 1]}$의 $${xs.length}$개`
          : `${xs.map((x) => `$${x}$`).join(", ")}의 $${xs.length}$개`;
      return {
        branch:
          a === b && b === c
            ? "세 무리의 개수가 같음"
            : "세 무리의 개수가 다름",
        slots: [lo, hi],
        answer: `$${v}$`,
        steps: [
          `$${lo}$ 이상 $${hi}$ 이하의 자연수를 $3$으로 나눈 나머지로 나누면 나머지가 $0$인 수는 ${list(z)}, $1$인 수는 ${list(o)}, $2$인 수는 ${list(t)}이다.`,
          `세 수의 합이 $3$의 배수인지는 세 수의 나머지의 합이 $3$의 배수인지로 정해진다. 세 나머지가 모두 같으면 그 합은 $0$, $3$, $6$ 가운데 하나이고, 모두 다르면 $0+1+2=3$이므로 이 두 가지는 $3$의 배수이다. 두 나머지만 같으면 그 합은 $1$, $2$, $4$, $5$ 가운데 하나이므로 $3$의 배수가 아니다. 따라서 세 나머지가 모두 $0$, 모두 $1$, 모두 $2$인 경우와 하나씩인 경우의 네 가지를 세면 되고, 나머지의 짝이 다르면 다른 고르기이므로 네 경우는 겹치지 않는다.`,
          `나머지가 모두 $0$인 경우는 $${cWays(a, 3)}$가지, 모두 $1$인 경우는 $${cWays(b, 3)}$가지, 모두 $2$인 경우는 $${cWays(c, 3)}$가지이다.`,
          `나머지가 $0$, $1$, $2$인 수를 하나씩 고르는 경우는 $${a}\\times ${b}\\times ${c}=${a * b * c}$가지이다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([lo, hi]) {
      fresh();
      const [L, H] = [int(lo), int(hi)];
      need(L >= 1 && H - L >= 6 && H <= 20, "조건이 알맞지 않습니다.");
      return res(
        count(picks(range(L, H), 3), (t) => (t[0] + t[1] + t[2]) % 3 === 0),
      );
    },
  }),
  spec({
    key: "every-team-represented",
    format: "단답형",
    difficulty: "심화상",
    title: "세 팀에서 모두 한 명 이상 뽑기",
    ability: "problem_solving",
    plan: "세 팀에서 뽑히는 인원의 짝을 모두 찾아 경우를 나누고, 경우마다 팀별 조합의 수를 곱해 더한다.",
    why: "«모든 팀에서 한 명 이상»을 인원의 짝으로 바꾸어 빠짐없이 나누고, 팀마다 인원이 달라 경우별로 따로 세어야 한다.",
    concepts: [2, 1],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `빨강 팀 $@$명, 파랑 팀 $@$명, 노랑 팀 $@$명 가운데에서 $@$명을 뽑을 때, 세 팀에서 모두 한 명 이상 뽑히는 경우의 수를 구하시오.`,
    args: [
      [3, 4, 5, 4],
      [2, 3, 4, 4],
      [2, 3, 4, 5],
      [3, 2, 6, 5],
      [4, 2, 5, 4],
    ] as [a: number, b: number, c: number, r: number][],
    make(a: number, b: number, c: number, r: number) {
      const sizes = [a, b, c];
      const names = ["빨강", "파랑", "노랑"];
      const splits: number[][] = [];
      for (const i of range(1, r))
        for (const j of range(1, r)) {
          const k = r - i - j;
          if (k >= 1) splits.push([i, j, k]);
        }
      const ok = splits.filter((s) => s.every((x, i) => x <= sizes[i]));
      const gone = splits.filter((s) => !s.every((x, i) => x <= sizes[i]));
      const ways = (s: number[]) =>
        s.reduce((p, x, i) => p * C(sizes[i], x), 1);
      const parts = ok.map(ways);
      const v = parts.reduce((s, x) => s + x, 0);
      const caseT = (s: number[]) => {
        const head = `$(${s.join(", ")})$인 경우는`;
        const whole = s.flatMap((x, i) => (x === sizes[i] ? [names[i]] : []));
        const left = s.flatMap((x, i) =>
          x === sizes[i] ? [] : [[sizes[i], x] as const],
        );
        const exprs = left.map(([n, x]) => (x === 1 ? `${n}` : cT(n, x)));
        const vals = left.map(([n, x]) => C(n, x));
        const named = left.some(([, x]) => x > 1);
        const calc =
          left.length === 1
            ? named
              ? `${exprs[0]}=${vals[0]}`
              : `${vals[0]}`
            : `${exprs.join("\\times ")}=${named ? `${vals.join("\\times ")}=` : ""}${ways(s)}`;
        return whole.length
          ? `${head} ${whole.join(", ")} 팀에서는 모두 뽑으므로 $${calc}$가지`
          : `${head} $${calc}$가지`;
      };
      return {
        branch: gone.length
          ? "팀의 인원이 모자란 짝이 있음"
          : "모든 짝이 가능함",
        slots: [a, b, c, r],
        answer: `$${v}$`,
        steps: [
          `세 팀에서 뽑히는 인원을 빨강, 파랑, 노랑의 순서로 쓰면, 모두 $1$명 이상이고 합이 $${r}$인 짝은 ${splits.map((s) => `$(${s.join(", ")})$`).join(", ")}이다. 인원의 짝이 다르면 다른 뽑기이므로 이 경우들은 겹치지 않는다.`,
          ...(gone.length
            ? [
                `이 가운데 ${gone
                  .map((s) => {
                    const i = s.findIndex((x, j) => x > sizes[j]);
                    return `$(${s.join(", ")})$인 경우는 ${names[i]} 팀이 $${sizes[i]}$명뿐이므로`;
                  })
                  .join(", ")} 일어나지 않는다.`,
              ]
            : []),
          `${ok.map(caseT).join(", ")}이다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([a, b, c, r]) {
      fresh();
      const [A, B, Cn, R] = [a, b, c, r].map(int);
      need(R >= 4 && A + B + Cn <= 13, "조건이 알맞지 않습니다.");
      const people = [
        ...range(1, A).map(() => 0),
        ...range(1, B).map(() => 1),
        ...range(1, Cn).map(() => 2),
      ].map((k, i) => ({ k, i }));
      return res(
        count(picks(people, R), (t) => new Set(t.map((x) => x.k)).size === 3),
      );
    },
  }),
  spec({
    key: "choose-and-seat-children-apart",
    format: "서술형",
    difficulty: "심화상",
    title: "뽑은 뒤 어린이끼리 이웃하지 않게 한 줄로 세우기",
    ability: "problem_solving",
    plan: "어른과 어린이를 조합으로 뽑은 뒤, 뽑은 어른을 먼저 세우고 그 사이와 양 끝의 자리에 어린이를 한 명씩 세운다.",
    why: "뽑는 단계와 세우는 단계를 가르고, «이웃하지 않는다»를 어른 사이의 자리를 고르는 일로 바꾸어야 한다.",
    concepts: [4, 2],
    pre: [NEIGHBORS, PRODUCT_RULE],
    prompt: `어른 $@$명과 어린이 $@$명 가운데에서 어른 $@$명과 어린이 $@$명을 뽑아 한 줄로 세울 때, 어린이끼리는 서로 이웃하지 않도록 세우는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 3, 2, 2],
      [5, 4, 3, 2],
      [6, 4, 2, 2],
      [5, 4, 3, 3],
      [7, 3, 3, 2],
    ] as [a: number, b: number, p: number, q: number][],
    make(a: number, b: number, p: number, q: number) {
      const X = C(a, p) * C(b, q);
      const Y = fact(p) * P(p + 1, q);
      const v = X * Y;
      const pickT = (n: number, k: number) => (k === n ? "1" : cT(n, k));
      return {
        branch: q === 3 ? "어린이 세 명" : "어린이 두 명",
        slots: [a, b, p, q],
        answer: `$${v}$`,
        steps: [
          `줄에 설 사람을 뽑는 단계와 뽑은 사람을 세우는 단계로 나눈다. 뽑을 때는 차례가 없으므로 조합으로 세고, 세울 때는 어린이가 이웃하지 않도록 어른을 먼저 세운 뒤 그 사이와 양 끝에 어린이를 세운다.`,
          row(
            `어른을 뽑는 경우는 $${cWays(a, p)}$가지, 어린이를 뽑는 경우는 $${cWays(b, q)}$가지이므로 뽑는 경우는 $${C(a, p)}\\times ${C(b, q)}=${X}$가지이다.`,
            `뽑는 단계를 조합으로 세었으나 어른이나 어린이를 뽑는 경우의 수를 잘못 셌다.`,
            [
              `뽑지 않을 어른 $${a - p}$명과 뽑지 않을 어린이 $${b - q}$명을 고르는 경우를 세어도 $${pickT(a, a - p)}\\times ${pickT(b, b - q)}=${X}$가지이다.`,
              X,
            ],
            [
              `어른과 어린이를 구별하지 않고 $${a + b}$명 가운데에서 $${p + q}$명을 뽑아 $${cT(a + b, p + q)}=${C(a + b, p + q)}$가지로 셌다.`,
              C(a + b, p + q),
            ],
            X,
          ),
          row(
            `뽑은 어른 $${p}$명을 한 줄로 세우는 경우는 $${p}!=${fact(p)}$가지이고, 그 사이와 양 끝의 자리 $${p + 1}$개 가운데 서로 다른 $${q}$개에 어린이를 한 명씩 세우는 경우는 $${pEq(p + 1, q)}$가지이다. 한 자리에 어린이가 한 명씩이므로 어린이끼리는 이웃하지 않고, 이렇게 세우지 않은 줄에서는 어린이 두 명이 이웃한다. 따라서 세우는 경우는 $${fact(p)}\\times ${P(p + 1, q)}=${Y}$가지이고, 곱의 법칙에 의하여 $${X}\\times ${Y}=${v}$이다.`,
            `어른을 먼저 세우고 그 사이에 어린이를 세운다는 것은 썼으나 세우는 경우의 수를 잘못 셌다.`,
            [
              `줄의 $${p + q}$자리 가운데 서로 이웃하지 않는 어린이의 자리 $${q}$개를 고르는 경우는 $${cT(p + 1, q)}=${C(p + 1, q)}$가지이고, 그 자리에 어린이를 세우는 $${q}!$가지와 나머지 자리에 어른을 세우는 $${p}!$가지를 곱하면 $${C(p + 1, q)}\\times ${fact(q)}\\times ${fact(p)}=${Y}$가지이므로 $${X}\\times ${Y}=${v}$이다.`,
              v,
            ],
            [
              `어린이가 들어갈 자리만 고르고 어린이를 세우는 순서는 세지 않아 $${fact(p)}\\times ${cT(p + 1, q)}=${fact(p) * C(p + 1, q)}$가지로 보고 $${X}\\times ${fact(p) * C(p + 1, q)}=${X * fact(p) * C(p + 1, q)}$로 구했다.`,
              X * fact(p) * C(p + 1, q),
            ],
            v,
          ),
          `뽑은 사람이 다르거나 선 순서가 다르면 다른 줄이므로, 두 단계를 곱한 것에서 같은 줄이 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, p, q]) {
      fresh();
      const [A, B, Pn, Q] = [a, b, p, q].map(int);
      need(
        Q >= 2 && Q <= Pn + 1 && A + B <= 10 && Pn + Q <= 6,
        "조건이 알맞지 않습니다.",
      );
      const adults = range(1, A).map((i) => `a${i}`);
      const kids = range(1, B).map((i) => `b${i}`);
      let picked = 0;
      let v = 0;
      for (const x of picks(adults, Pn))
        for (const y of picks(kids, Q)) {
          picked++;
          v += count(lines([...x, ...y]), (l) =>
            l.every(
              (s, i) => i === 0 || !(s[0] === "b" && l[i - 1][0] === "b"),
            ),
          );
        }
      return res(v, [picked], [v]);
    },
  }),
  spec({
    key: "diagonal-pairs-not-crossing",
    format: "서술형",
    difficulty: "심화상",
    title: "볼록다각형의 두 대각선이 내부에서 만나지 않는 경우",
    ability: "reasoning",
    plan: "대각선 두 개를 고르는 전체 경우에서, 내부에서 만나는 두 대각선의 짝을 그 끝점 네 개의 고르기로 바꾸어 센 것을 뺀다.",
    why: "만나는 짝을 «두 대각선»이 아니라 «네 꼭짓점»의 고르기로 바꾸어야 하고, 네 꼭짓점마다 만나는 짝이 하나뿐임을 판단해야 한다.",
    concepts: [5, 1],
    pre: [DIAGONAL, SUM_RULE],
    prompt: `볼록 $@$각형의 대각선 가운데 서로 다른 두 개를 고를 때, 고른 두 대각선이 다각형의 내부에서 만나지 않는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [[7], [8], [9], [12], [11]] as [n: number][],
    make(n: number) {
      const D = (n * (n - 3)) / 2;
      const pairs = C(D, 2);
      const meet = C(n, 4);
      const v = pairs - meet;
      const each = range(1, n - 3).map((i) => i * (n - 2 - i));
      const sum = each.reduce((s, x) => s + x, 0);
      need((n * sum) / 4 === meet, "대각선마다 센 수가 맞지 않습니다.");
      const share = n * C(n - 3, 2);
      need(share !== v, "끝점을 공유하는 짝이 답과 같습니다.");
      // 만나는 짝 대신 끝점을 공유하는 짝을 빼는 잘못된 풀이가 답과 같아지지 않게 한다.
      need(share !== meet, "끝점을 공유하는 짝과 만나는 짝의 수가 같습니다.");
      return {
        branch: n % 2 ? "꼭짓점이 홀수 개" : "꼭짓점이 짝수 개",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `고른 두 대각선은 내부에서 만나거나 만나지 않거나 둘 중 하나이므로, 대각선 두 개를 고르는 전체 경우에서 내부에서 만나는 경우를 뺀다.`,
          row(
            `꼭짓점마다 이웃하지 않는 꼭짓점 $${n - 3}$개와 대각선을 이루고, 대각선 하나는 두 끝점에서 한 번씩 세어지므로 대각선은 $${n}\\times ${n - 3}\\div 2=${D}$개이다. 두 개를 고르는 경우는 $${cEq(D, 2)}$가지이다.`,
            `대각선 두 개를 고르는 전체 경우를 세려 했으나 대각선의 개수를 잘못 셌다.`,
            [
              `두 꼭짓점을 잇는 선분 $${cT(n, 2)}=${C(n, 2)}$개에서 변 $${n}$개를 빼면 대각선은 $${D}$개이므로 두 개를 고르는 경우는 $${C(D, 2)}$가지이다.`,
              pairs,
            ],
            [
              `대각선의 개수를 $${n}\\times ${n - 3}=${n * (n - 3)}$으로 두 번 세어 $${cT(n * (n - 3), 2)}=${C(n * (n - 3), 2)}$가지로 셌다.`,
              C(n * (n - 3), 2),
            ],
            pairs,
          ),
          row(
            `볼록다각형의 네 꼭짓점을 고르면 그 네 점으로 볼록사각형이 하나 생기고, 네 점을 두 쌍으로 잇는 세 가지 방법 가운데 사각형의 두 대각선만 내부에서 만난다. 거꾸로 내부에서 만나는 두 대각선은 끝점이 네 개 모두 다르고 그 네 점으로 만든 사각형의 대각선이다. 그러므로 내부에서 만나는 짝은 네 꼭짓점의 고르기와 하나씩 짝지어져 $${cEq(n, 4)}$가지이고, 구하는 경우의 수는 $${pairs}-${meet}=${v}$이다.`,
            `내부에서 만나는 짝을 빼야 한다는 것은 썼으나 그 짝의 개수를 잘못 셌다.`,
            [
              `한 대각선의 한쪽에 꼭짓점이 $i$개, 다른 쪽에 $${n}-2-i$개 있으면 그 대각선과 내부에서 만나는 대각선은 $i\\times (${n}-2-i)$개이다. 꼭짓점 하나에서 그은 대각선 $${n - 3}$개에 대하여 이 수를 더하면 $${sumT(each)}$이고, 꼭짓점 $${n}$개에 대해 모두 더하면 대각선 하나를 두 끝점에서, 만나는 짝 하나를 두 대각선에서 세어 네 번씩 세므로 만나는 짝은 $${n}\\times ${sum}\\div 4=${meet}$가지이다. 따라서 $${pairs}-${meet}=${v}$이다.`,
              v,
            ],
            [
              `내부에서 만나지 않는 짝을 끝점을 공유하는 짝뿐이라고 보아 꼭짓점마다 그 꼭짓점에서 그은 대각선 두 개를 골라 $${n}\\times ${cT(n - 3, 2)}=${share}$가지로 셌다.`,
              share,
            ],
            v,
          ),
          `만나는 짝을 모두 뺐으므로 남은 것은 끝점을 공유하는 짝과 서로 떨어진 짝, 곧 내부에서 만나지 않는 짝뿐이다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n]) {
      fresh();
      const N = int(n);
      need(N >= 5 && N <= 12, "조건이 알맞지 않습니다.");
      const dots = ring(N);
      const near = (i: number, j: number) =>
        (j - i + N) % N === 1 || (i - j + N) % N === 1;
      const diagonals = picks(range(0, N - 1), 2).filter(
        ([i, j]) => !near(i, j),
      );
      const side = (a: number[], b: number[], c: number[]) =>
        Math.sign(
          (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
        );
      // 끝점을 공유하지 않는 두 대각선이 서로의 양쪽에 끝점을 두면 내부에서 만난다.
      const cross = ([i, j]: number[], [k, l]: number[]) =>
        new Set([i, j, k, l]).size === 4 &&
        side(dots[i], dots[j], dots[k]) * side(dots[i], dots[j], dots[l]) < 0 &&
        side(dots[k], dots[l], dots[i]) * side(dots[k], dots[l], dots[j]) < 0;
      const all = picks(diagonals, 2);
      const v = count(all, ([d, e]) => !cross(d, e));
      return res(v, [all.length], [v]);
    },
  }),
];
