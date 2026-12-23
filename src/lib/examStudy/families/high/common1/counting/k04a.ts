/**
 * HC10304 조 나누기 — 기본 · 응용.
 *
 * 묶음마다 넣을 것을 조합으로 차례로 고르고, 크기가 같은 묶음끼리의 차례를 나누어 지운다. 이름이 있는 곳
 * (사람 · 방 · 차)에 배정하면 그 차례를 곱한다. 대진표는 결승에서 맞붙는 두 쪽으로 팀을 나누어 센다.
 * 원순열, 중복순열과 중복조합의 식, 같은 것이 있는 순열의 식은 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  brackets,
  count,
  fresh,
  int,
  kinds,
  lines,
  need,
  range,
  readBracket,
  splits,
  unnamed,
} from "./check";
import {
  C,
  P,
  cEq,
  cT,
  fact,
  pEq,
  pT,
  placed,
  row,
  startOf,
  type At,
} from "./kit";
import {
  PART,
  bracketOf,
  cWays,
  cv,
  groupWays,
  halves,
  insides,
  prodC,
  prodCT,
  strict,
  type Part,
} from "./k04kit";
import {
  COMBINATION,
  FACTORIAL,
  PERMUTATION,
  PRODUCT_RULE,
  SUM_RULE,
} from "./names";

const people = (n: number) => range(1, n).map((i) => `p${i}`);
/** 크기가 m인 묶음 k개 */
const same = (m: number, k: number) => Array.from({ length: k }, () => m);

export const k04a: readonly HighSpec[] = [
  spec({
    key: "books-into-unequal-bundles",
    format: "객관식",
    difficulty: "기본",
    title: "권수가 서로 다른 세 묶음으로 나누거나 나누어 주기",
    ability: "calculation",
    plan: "권수가 다른 묶음은 권수로 서로 구별되므로 묶음마다 넣을 책을 차례로 고르고, 사람에게 주면 세 묶음을 나누어 주는 차례를 곱한다.",
    why: "크기가 모두 다른 묶음은 차례를 지우지 않는다는 것과, 나누는 것과 나누어 주는 것이 다르다는 것을 가려야 한다.",
    concepts: [1, 3],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: [
      `서로 다른 책 $@$권을 $@$권, $@$권, $@$권의 세 묶음으로 나누는 경우의 수는?`,
      `서로 다른 책 $@$권을 $@$권, $@$권, $@$권의 세 묶음으로 나누어 세 사람에게 한 묶음씩 주는 경우의 수는?`,
    ],
    args: [
      [2, 3, 4, false, 1],
      [2, 3, 5, false, 2],
      [2, 4, 5, false, 3],
      [3, 4, 5, true, 4],
      [2, 3, 6, true, 5],
    ] as [a: number, b: number, c: number, give: boolean, at: At][],
    make(a: number, b: number, c: number, give: boolean, at: At) {
      const n = a + b + c;
      const X = C(n, a) * C(n - a, b);
      const v = give ? X * 6 : X;
      const sum = C(n, a) + C(n - a, b);
      const again = C(n, a) * C(n, b);
      const order = P(n, a) * P(n - a, b);
      return {
        form: give ? 1 : 0,
        branch: give ? "나누어 줌" : "나누기만 함",
        slots: [n, a, b, c],
        answer: `$${v}$`,
        steps: [
          `세 묶음의 권수가 모두 다르므로 묶음은 권수로 서로 구별되고, 묶음의 차례를 지울 필요가 없다.`,
          `$${a}$권인 묶음에 넣을 책을 고르는 경우는 $${cEq(n, a)}$가지이고, 남은 $${n - a}$권 가운데 $${b}$권인 묶음에 넣을 책을 고르는 경우는 $${cEq(n - a, b)}$가지이다. 남은 $${c}$권은 $${c}$권인 묶음이 된다.`,
          give
            ? `곱의 법칙에 의하여 세 묶음으로 나누는 경우는 $${C(n, a)}\\times ${C(n - a, b)}=${X}$가지이고, 세 묶음을 세 사람에게 한 묶음씩 주는 경우는 $3!=6$가지이므로 구하는 경우의 수는 $${X}\\times 6=${v}$이다.`
            : `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${C(n, a)}\\times ${C(n - a, b)}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(
            v,
            give
              ? [
                  [
                    X,
                    `세 묶음으로 나누기만 하고 세 사람에게 주는 $3!=6$을 곱하지 않아 $${X}$로 구했다.`,
                  ],
                  [
                    X / 6,
                    `권수가 모두 다른 묶음인데도 묶음의 차례를 지우려고 $${X}\\div 3!=${X / 6}$로 구하고, 세 사람에게 주는 $3!=6$은 곱하지 않았다.`,
                  ],
                  [
                    sum * 6,
                    `두 단계의 경우의 수를 곱하지 않고 더한 $${sum}$에 $3!=6$을 곱해 $${sum * 6}$으로 구했다.`,
                  ],
                  [
                    sum,
                    `두 단계의 경우의 수를 곱하지 않고 더하고, 세 사람에게 주는 $3!$도 곱하지 않아 $${C(n, a)}+${C(n - a, b)}=${sum}$으로 구했다.`,
                  ],
                  [
                    again * 6,
                    `$${b}$권인 묶음의 책을 남은 책이 아니라 처음 $${n}$권에서 다시 골라 $${cT(n, a)}\\times ${cT(n, b)}\\times 3!=${again * 6}$으로 구했다.`,
                  ],
                  [
                    X * 36,
                    `세 묶음으로 나눌 때에도 묶음을 늘어놓는 $3!=6$을 곱하고 나누어 줄 때 $3!=6$을 한 번 더 곱해 $${X}\\times 3!\\times 3!=${X * 36}$으로 구했다.`,
                  ],
                ]
              : [
                  [
                    X / 6,
                    `권수가 모두 다른 묶음인데도 묶음의 차례를 지우려고 $${X}\\div 3!=${X / 6}$로 구했다.`,
                  ],
                  [
                    sum,
                    `두 단계의 경우의 수를 곱하지 않고 더해 $${C(n, a)}+${C(n - a, b)}=${sum}$으로 구했다.`,
                  ],
                  [
                    again,
                    `$${b}$권인 묶음의 책을 남은 책이 아니라 처음 $${n}$권에서 다시 골라 $${cT(n, a)}\\times ${cT(n, b)}=${again}$으로 구했다.`,
                  ],
                  [
                    X * 6,
                    `나누기만 하면 되는데 세 묶음을 늘어놓는 $3!=6$을 곱해 $${X}\\times 3!=${X * 6}$으로 구했다.`,
                  ],
                  [
                    order,
                    `묶음 안의 책을 고르는 차례까지 구별해 $${pT(n, a)}\\times ${pT(n - a, b)}=${order}$로 구했다.`,
                  ],
                  [
                    again * C(n, c),
                    `세 묶음의 책을 모두 처음 $${n}$권에서 다시 골라 $${cT(n, a)}\\times ${cT(n, b)}\\times ${cT(n, c)}=${again * C(n, c)}$으로 구했다.`,
                  ],
                ],
          ),
          at,
        ),
      };
    },
    check([n, a, b, c], form) {
      fresh();
      const [N, A, B, Cn] = [n, a, b, c].map(int);
      need(
        N === A + B + Cn && A < B && B < Cn && A >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      const books = people(N);
      if (form === 0) return res(kinds(splits(books, [A, B, Cn]), unnamed));
      // 세 사람이 받는 권수의 차례를 모두 늘어놓고, 사람마다 받은 책이 같은 것을 하나로 센다.
      const given = lines([A, B, Cn]).flatMap((sizes) => splits(books, sizes));
      return res(kinds(given, (g) => g.map((x) => x.join(",")).join("|")));
    },
  }),
  spec({
    key: "students-into-teams-some-equal",
    format: "객관식",
    difficulty: "기본",
    title: "인원이 같은 두 조가 있는 세 조로 나누기",
    ability: "understanding",
    plan: "인원이 다른 조를 먼저 고르고, 인원이 같은 두 조로 나누는 경우는 두 조를 바꾼 것이 두 번씩 세어지므로 2!로 나눈다.",
    why: "인원이 같은 조만 서로 구별되지 않는다는 것을 판단해, 어느 조끼리의 차례를 지울지 정해야 한다.",
    concepts: [2, 3],
    pre: [COMBINATION, FACTORIAL],
    prompt: `학생 $@$명을 $@$명, $@$명, $@$명의 세 조로 나누는 경우의 수는?`,
    args: [
      [2, 4, 1],
      [3, 2, 2],
      [2, 3, 3],
      [3, 4, 5],
      [2, 5, 4],
    ] as [s: number, t: number, at: At][],
    make(s: number, t: number, at: At) {
      const n = 2 * s + t;
      const sizes = [s, s, t].sort((x, y) => x - y);
      const pick = C(n, t);
      const two = C(2 * s, s);
      const X = pick * two;
      const v = X / 2;
      return {
        branch:
          s < t ? "인원이 같은 두 조가 더 작음" : "인원이 같은 두 조가 더 큼",
        slots: [n, ...sizes],
        answer: `$${v}$`,
        steps: [
          `$${t}$명인 조는 하나뿐이어서 인원으로 다른 조와 구별되지만, $${s}$명인 두 조는 서로 구별되지 않는다.`,
          `$${t}$명인 조에 들어갈 학생을 고르는 경우는 $${cWays(n, t)}$가지이다.`,
          `남은 $${2 * s}$명을 $${s}$명씩 두 조로 나누면, 한 조를 고르는 $${cEq(2 * s, s)}$가지에서 두 조를 바꾼 것이 두 번씩 세어지므로 $${two}\\div 2!=${two / 2}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${pick}\\times ${two / 2}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              X,
              `인원이 같은 두 조를 구별해 $2!=2$로 나누지 않아 $${pick}\\times ${two}=${X}$로 구했다.`,
            ],
            [
              X / 6,
              `세 조의 인원이 모두 같지 않은데도 세 조의 차례를 지우려고 $${X}\\div 3!=${X / 6}$로 구했다.`,
            ],
            [
              pick + two / 2,
              `두 단계의 경우의 수를 곱하지 않고 더해 $${pick}+${two / 2}=${pick + two / 2}$로 구했다.`,
            ],
            [
              v * 6,
              `나누기만 하면 되는데 세 조를 늘어놓는 $3!=6$을 곱해 $${v}\\times 6=${v * 6}$으로 구했다.`,
            ],
            [
              X * 6,
              `인원이 같은 두 조를 구별해 $2!=2$로 나누지 않고, 나누기만 하면 되는데 세 조를 늘어놓는 $3!$까지 곱해 $${X}\\times 6=${X * 6}$으로 구했다.`,
            ],
            [
              (P(n, t) * P(2 * s, s)) / 2,
              `조 안의 학생을 고르는 차례까지 구별해 $${pT(n, t)}\\times ${pT(2 * s, s)}\\div 2!=${(P(n, t) * P(2 * s, s)) / 2}$로 구했다.`,
            ],
            [
              pick,
              `$${t}$명인 조에 들어갈 학생만 고르고 남은 $${2 * s}$명을 두 조로 나누는 경우를 곱하지 않아 $${pick}$으로 구했다.`,
            ],
            [
              two / 2,
              `남은 학생을 두 조로 나누는 경우만 세고 $${t}$명인 조에 들어갈 학생을 고르는 경우를 곱하지 않아 $${two / 2}$로 구했다.`,
            ],
          ]),
          at,
        ),
      };
    },
    check([n, a, b, c]) {
      fresh();
      const [N, A, B, Cn] = [n, a, b, c].map(int);
      const sizes = [A, B, Cn];
      need(
        N === A + B + Cn &&
          A <= B &&
          B <= Cn &&
          new Set(sizes).size === 2 &&
          N <= 10,
        "조건이 알맞지 않습니다.",
      );
      return res(kinds(splits(people(N), sizes), unnamed));
    },
  }),
  spec({
    key: "rooms-for-equal-groups",
    format: "단답형",
    difficulty: "기본",
    title: "인원이 같은 서로 다른 방에 나누어 배정하기",
    ability: "understanding",
    plan: "방이 서로 다르므로 첫째 방부터 들어갈 학생을 차례로 고르고, 마지막 방은 남은 학생으로 정한다.",
    why: "이름이 있는 방에 나누면 차례를 지우지 않는다는 것, 곧 조로 나눈 뒤 방에 배정하는 것과 같은 값이라는 것을 알아야 한다.",
    concepts: [3, 2],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `학생 $@$명을 서로 다른 방 $@$개에 $@$명씩 나누어 배정하는 경우의 수를 구하시오.`,
    args: [
      [6, 3, 2],
      [8, 2, 4],
      [10, 5, 2],
      [12, 6, 2],
      [4, 2, 2],
    ] as [n: number, m: number, k: number][],
    make(n: number, m: number, k: number) {
      const sizes = same(m, k);
      const v = prodC(sizes);
      return {
        branch: k === 2 ? "방 두 개" : "방 세 개 이상",
        slots: [n, k, m],
        answer: `$${v}$`,
        steps: [
          `방이 서로 다르므로 첫째 방에 들어갈 학생부터 차례로 고른다. 마지막 방에는 남은 $${m}$명이 들어간다.`,
          k === 2
            ? `첫째 방에 들어갈 학생을 고르는 경우는 $${cEq(n, m)}$가지이다.`
            : `방마다 들어갈 학생을 차례로 고르는 경우는 $${prodCT(sizes)}=${v}$가지이다.`,
          `학생을 $${m}$명씩 $${k}$개 조로 나누는 $${v}\\div ${k}!=${v / fact(k)}$가지에 조를 방에 배정하는 $${k}!$가지를 곱해도 같은 값이다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, k, m]) {
      fresh();
      const [N, K, M] = [n, k, m].map(int);
      need(
        N === K * M && K >= 2 && M >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      return res(splits(people(N), same(M, K)).length);
    },
  }),
  spec({
    key: "bracket-count-basic",
    format: "단답형",
    difficulty: "기본",
    title: "토너먼트 대진표를 만드는 경우의 수",
    ability: "understanding",
    plan: "결승에서 맞붙는 두 쪽에 들어갈 팀을 먼저 나누고, 쪽마다 팀을 넣는 방법을 곱한다.",
    why: "대진표의 두 쪽이 모양으로 구별되는지 판단해 나누는 수를 정하고, 쪽 안에서 팀을 넣는 방법을 세어야 한다.",
    concepts: [4, 2],
    pre: [COMBINATION, PRODUCT_RULE],
    figure: { only: "대진표의 모양", both: "팀의 수" },
    prompt: `그림과 같이 짜인 대진표에 서로 다른 $@$개 팀을 넣어 토너먼트 경기를 하려고 한다. 각 경기에서 맞붙는 두 쪽의 좌우만 바꾼 대진표는 같은 것으로 볼 때, 대진표를 만드는 경우의 수를 구하시오.`,
    args: [
      ["3", "1"],
      ["4", "1"],
      ["3", "3"],
      ["2", "1"],
      ["4", "4"],
    ] as [l: Part, r: Part][],
    make(l: Part, r: Part) {
      const h = halves(l, r);
      const i = insides(l, r);
      const v = h.ways * i.ways;
      return {
        branch: l === r ? "두 쪽의 모양이 같음" : "두 쪽의 모양이 다름",
        slots: [h.n],
        answer: `$${v}$`,
        steps: [
          `결승에서 맞붙는 두 쪽에 들어갈 팀을 먼저 나누고, 쪽마다 팀을 넣는 방법을 곱한다.`,
          h.text,
          i.text,
          i.ways > 1
            ? `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${[h.ways, PART[l].ways, PART[r].ways].filter((x) => x > 1).join("\\times ")}=${v}$이다.`
            : `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
        figure: bracketOf(l, r),
      };
    },
    check([n], _form, _choices, _graph, figure) {
      fresh();
      const N = int(n);
      const b = readBracket(figure);
      need(N === b.teams && N >= 3 && N <= 8, "조건이 알맞지 않습니다.");
      const all = brackets(
        b.tree,
        range(1, N).map((i) => `t${i}`),
      );
      return { answer: kinds(all, (x) => x.key), facts: [], drawn: b.drawn };
    },
  }),
  spec({
    key: "equal-teams-why-divide",
    format: "서술형",
    difficulty: "기본",
    title: "인원이 같은 조로 나눌 때 조의 차례를 지우는 까닭",
    ability: "understanding",
    plan: "조에 이름이 있다고 보고 차례로 골라 센 뒤, 조의 이름을 바꾼 것이 같은 경우이므로 조의 수의 계승으로 나눈다.",
    why: "이름 없는 조를 이름 있는 조처럼 세면 같은 경우가 몇 번 세어지는지 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, FACTORIAL],
    prompt: `학생 $@$명을 $@$명씩 $@$개의 조로 나누는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [6, 2, 3],
      [8, 4, 2],
      [9, 3, 3],
      [10, 2, 5],
      [12, 4, 3],
    ] as [n: number, m: number, k: number][],
    make(n: number, m: number, k: number) {
      const sizes = same(m, k);
      const X = prodC(sizes);
      const v = X / fact(k);
      const again = C(n, m) ** k;
      /** 한 학생을 정해 그 학생의 조부터 채우는 풀이: 남은 학생 가운데 한 명을 정해 같은 조가 될 m-1명을 고르기를 되풀이한다. */
      const fill = range(0, k - 2).map((i) => n - 1 - i * m);
      const fillV = fill.map((left) => C(left, m - 1));
      need(
        fillV.reduce((s, x) => s * x, 1) === v,
        "한 학생부터 채운 값이 다릅니다.",
      );
      const fillT =
        m === 2
          ? `${fillV.join("\\times ")}=${v}`
          : `${fill.map((left) => cT(left, m - 1)).join("\\times ")}=${fillV.join("\\times ")}=${v}`;
      return {
        branch: k === 2 ? "조 두 개" : "조 세 개 이상",
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          `조에 첫째, 둘째와 같은 이름이 있다고 보고 세고, 같은 방법으로 나눈 것이 몇 번씩 세어졌는지 생각한다.`,
          row(
            k === 2
              ? `조에 이름이 있다면 첫째 조에 들어갈 학생을 고르는 $${cEq(n, m)}$가지이고, 둘째 조는 남은 $${m}$명으로 정해진다.`
              : `조에 이름이 있다면 첫째 조부터 차례로 학생을 고르는 경우는 $${prodCT(sizes)}=${X}$가지이고, 마지막 조는 남은 $${m}$명으로 정해진다.`,
            `조에 이름을 붙여 차례로 고르는 방법을 썼으나 경우의 수를 잘못 셌다.`,
            startOf(
              `한 학생을 정해 그 학생의 조부터 채우는 방법이면, 정한 학생과 같은 조가 될 $${m - 1}$명을 나머지 $${n - 1}$명 가운데에서 고르는 $${cWays(n - 1, m - 1)}$가지이다.`,
              C(n - 1, m - 1),
            ),
            [
              `조마다 처음 $${n}$명에서 다시 골라 $(${cT(n, m)})^{${k}}=${again}$가지로 셌다.`,
              again,
            ],
            X,
          ),
          row(
            `그런데 조에는 이름이 없으므로, 조의 이름만 바꾼 $${k}!$가지가 모두 같은 방법으로 나눈 것이다. 따라서 나누는 경우는 모두 $${X}\\div ${k}!=${v}$가지이다.`,
            `조의 차례를 지워야 한다는 것은 썼으나 나누는 수를 잘못 정했다.`,
            [
              k === 2
                ? `한 학생부터 채운 방법이면, 남은 $${m}$명은 다른 조가 되므로 $${v}$가지이다. 정한 학생이 든 조는 그 학생으로 구별되므로 조의 차례를 지우는 나눗셈을 하지 않는다.`
                : `한 학생부터 채운 방법이면, 남은 학생 가운데 한 명을 정해 같은 조가 될 학생을 고르는 것을 되풀이하여 $${fillT}$가지이다. 정한 학생이 든 조는 그 학생으로 구별되므로 조의 차례를 지우는 나눗셈을 하지 않는다.`,
              v,
            ],
            [`조의 이름을 구별한 $${X}$를 그대로 답으로 썼다.`, X],
            v,
          ),
          `거꾸로 이름 없는 조로 나누는 경우 하나에 조의 이름을 붙이는 방법은 $${k}!$가지씩이므로, 이름을 붙여 센 $${X}$가지는 $${v}$가지의 $${k}!$배이다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, m, k]) {
      fresh();
      const [N, M, K] = [n, m, k].map(int);
      need(
        N === M * K && M >= 2 && K >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      const all = splits(people(N), same(M, K));
      const v = kinds(all, unnamed);
      return res(v, [all.length], [v]);
    },
  }),
  spec({
    key: "rooms-of-different-sizes",
    format: "서술형",
    difficulty: "기본",
    title: "크기가 다른 방과 같은 방에 나누어 들어가기",
    ability: "understanding",
    plan: "인원이 다른 방부터 들어갈 학생을 고르고, 인원이 같은 두 방도 서로 다른 방이므로 차례를 지우지 않고 고른다.",
    why: "인원이 같아도 이름이 있는 방은 구별된다는 것을 판단해 2!로 나누지 않아야 한다.",
    concepts: [3, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `서로 다른 방 세 개 가운데 한 방은 $@$인실이고, 나머지 두 방은 $@$인실이다. 학생 $@$명이 세 방에 빈자리 없이 나누어 들어가는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 3],
      [3, 2],
      [4, 3],
      [2, 4],
      [4, 2],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const n = a + 2 * b;
      const first = C(n, a);
      const two = C(2 * b, b);
      const v = first * two;
      return {
        branch: a > b ? "혼자 다른 방이 더 큼" : "혼자 다른 방이 더 작음",
        slots: [a, b, n],
        answer: `$${v}$`,
        steps: [
          `$${a}$인실에 들어갈 학생을 먼저 고르고, 남은 학생을 두 $${b}$인실에 나눈다.`,
          row(
            `$${a}$인실에 들어갈 학생을 고르는 경우는 $${cEq(n, a)}$가지이다.`,
            `$${a}$인실부터 고르는 방법을 썼으나 경우의 수를 잘못 셌다.`,
            startOf(
              `$${a}$인실에 들어가지 않을 학생 $${2 * b}$명을 고르는 $${cT(n, 2 * b)}=${first}$가지와 같다. 방은 어느 차례로 채워도 되므로, 한 $${b}$인실부터 채우면 그 방에 들어갈 학생을 고르는 $${cEq(n, b)}$가지이다.`,
              C(n, b),
            ),
            [
              `$${a}$인실에 들어갈 학생을 고르는 차례까지 구별해 $${pEq(n, a)}$가지로 보고, 두 $${b}$인실에 나누는 $${two}$가지를 곱해 $${P(n, a)}\\times ${two}=${P(n, a) * two}$로 구했다.`,
              P(n, a) * two,
            ],
            first,
          ),
          row(
            `남은 $${2 * b}$명 가운데 한 $${b}$인실에 들어갈 학생을 고르면 나머지는 다른 $${b}$인실에 들어간다. 두 방은 인원이 같아도 서로 다른 방이므로 $${cEq(2 * b, b)}$가지이고, 곱의 법칙에 의하여 $${first}\\times ${two}=${v}$이다.`,
            `두 $${b}$인실에 나누어 넣는 경우를 세려 했으나 경우의 수를 잘못 셌다.`,
            [
              `남은 $${2 * b}$명을 $${b}$명씩 두 조로 나누는 $${cT(2 * b, b)}\\div 2!=${two / 2}$가지에 두 조를 두 방에 배정하는 $2!$가지를 곱해도 $${two}$가지이므로 $${first}\\times ${two}=${v}$이다. $${b}$인실부터 채운 방법이면, 다른 $${b}$인실에 들어갈 학생을 남은 $${n - b}$명 가운데에서 고르는 $${cEq(n - b, b)}$가지를 곱해 $${C(n, b)}\\times ${C(n - b, b)}=${v}$이고, $${a}$인실에는 남은 학생이 들어간다.`,
              v,
            ],
            [
              `두 $${b}$인실의 인원이 같다고 방의 차례를 지워 $${first}\\times ${two}\\div 2!=${v / 2}$로 구했다.`,
              v / 2,
            ],
            v,
          ),
          `세 방은 모두 서로 다른 방이므로 어느 단계에서도 방의 차례를 지우는 나눗셈은 하지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, n]) {
      fresh();
      const [A, B, N] = [a, b, n].map(int);
      need(
        N === A + 2 * B && A !== B && A >= 2 && B >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      const all = splits(people(N), [A, B, B]);
      return res(all.length, [kinds(all, (g) => g[0].join(","))], [all.length]);
    },
  }),
  spec({
    key: "two-friends-same-or-apart",
    format: "객관식",
    difficulty: "응용",
    title: "두 학생이 같은 조나 다른 조에 들어가도록 인원이 같은 조로 나누기",
    ability: "understanding",
    plan: "두 학생이 같은 조이면 그 조의 나머지를 고른 뒤 남은 학생을 이름 없는 조로 나누고, 다른 조이면 나누는 모든 경우에서 같은 조인 경우를 뺀다.",
    why: "두 학생이 든 조는 다른 조와 구별되므로 남은 조끼리만 차례를 지운다는 것을 판단해야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: [
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, 두 학생 A, B가 같은 조에 들어가는 경우의 수는?`,
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, 두 학생 A, B가 서로 다른 조에 들어가는 경우의 수는?`,
    ],
    args: [
      [6, 2, 3, false, 1],
      [10, 5, 2, false, 2],
      [12, 4, 3, false, 3],
      [12, 6, 2, true, 4],
      [9, 3, 3, true, 5],
    ] as [n: number, m: number, k: number, apart: boolean, at: At][],
    make(n: number, m: number, k: number, apart: boolean, at: At) {
      const T = groupWays(same(m, k));
      const mates = C(n - 2, m - 2);
      const rest = k === 2 ? 1 : groupWays(same(m, k - 1));
      const s = mates * rest;
      const d = T - s;
      const v = apart ? d : s;
      const restT =
        k === 2
          ? `남은 $${m}$명은 다른 조가 된다`
          : `남은 $${n - m}$명을 $${m}$명씩 $${k - 1}$개의 조로 나누는 경우는 $${prodCT(same(m, k - 1))}\\div ${k - 1}!=${rest}$가지이다`;
      const mateT =
        m === 2
          ? `A, B 두 명이 한 조를 이루고`
          : m === 3
            ? `A, B와 같은 조가 될 한 명을 나머지 $${n - 2}$명 가운데에서 고르는 경우는 $${n - 2}$가지이고`
            : `A, B와 같은 조가 될 $${m - 2}$명을 나머지 $${n - 2}$명 가운데에서 고르는 경우는 $${cWays(n - 2, m - 2)}$가지이고`;
      const sameAll = s * fact(k - 1);
      return {
        form: apart ? 1 : 0,
        branch: apart ? "서로 다른 조" : "같은 조",
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          k === 2
            ? `A, B가 든 조를 먼저 정하면 나머지 학생이 다른 조가 된다.`
            : `A, B가 든 조는 다른 조와 구별되므로, 그 조를 먼저 정한 뒤 남은 조끼리만 차례를 지운다.`,
          `${mateT}, ${restT}. 그러므로 A, B가 같은 조에 들어가는 경우는 $${rest > 1 && mates > 1 ? `${mates}\\times ${rest}=` : ""}${s}$가지이다.`,
          ...(apart
            ? [
                `학생 $${n}$명을 $${m}$명씩 $${k}$개의 조로 나누는 경우는 모두 $${prodCT(same(m, k))}\\div ${k}!=${T}$가지이고, A, B는 같은 조이거나 다른 조이므로 구하는 경우의 수는 $${T}-${s}=${d}$이다.`,
              ]
            : [`따라서 구하는 경우의 수는 $${s}$이다.`]),
        ],
        wrong: placed(
          v,
          strict(
            v,
            apart
              ? [
                  [
                    T,
                    `A, B에 대한 조건을 쓰지 않고 나누는 모든 경우 $${T}$를 골랐다.`,
                  ],
                  [
                    s,
                    `구하는 것과 반대로 A, B가 같은 조인 경우 $${s}$를 골랐다.`,
                  ],
                  ...(rest > 1
                    ? [
                        [
                          T - mates,
                          `A, B가 같은 조인 경우를 그 조의 나머지를 고르는 $${mates}$가지로만 보고 $${T}-${mates}=${T - mates}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  ...(k > 2
                    ? [
                        [
                          T - sameAll,
                          `A, B가 같은 조인 경우를 셀 때 남은 조의 차례를 지우지 않아 $${sameAll}$가지로 보고 $${T}-${sameAll}=${T - sameAll}$으로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    d * 2,
                    `A가 든 조와 B가 든 조를 서로 바꾼 것을 다른 경우로 세어 $${d}\\times 2=${d * 2}$로 구했다.`,
                  ],
                  ...(k > 2
                    ? [
                        [
                          C(n - 2, m - 1),
                          `A와 같은 조가 될 $${m - 1}$명을 B를 빼고 고르는 $${cWays(n - 2, m - 1)}$가지만 세고 나머지 학생을 나누는 경우를 곱하지 않았다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    T - s * k,
                    `A, B가 같은 조인 경우를 셀 때 그 조가 $${k}$개 조 가운데 어느 조인지 $${k}$를 더 곱해 $${s * k}$가지로 보고 $${T}-${s * k}=${T - s * k}$로 구했다.`,
                  ],
                  [
                    d / 2,
                    `A가 든 조와 B가 든 조는 A, B로 구별되는데도 두 조를 바꾼 것이 같다고 보아 $${d}\\div 2=${d / 2}$로 구했다.`,
                  ],
                  [
                    T * fact(k) - s * fact(k),
                    `조의 차례를 지우지 않은 $${T * fact(k)}$가지에서 같은 조인 경우 $${s * fact(k)}$가지를 빼어 $${T * fact(k) - s * fact(k)}$로 구했다.`,
                  ],
                ]
              : [
                  [
                    T,
                    `A, B에 대한 조건을 쓰지 않고 나누는 모든 경우 $${T}$를 골랐다.`,
                  ],
                  [
                    d,
                    `구하는 것과 반대로 A, B가 다른 조인 경우 $${d}$를 골랐다.`,
                  ],
                  ...(rest > 1 && mates > 1
                    ? [
                        [
                          mates,
                          `A, B와 같은 조가 될 학생을 고르는 $${mates}$가지만 세고 남은 학생을 나누는 경우를 곱하지 않았다.`,
                        ] as const,
                      ]
                    : []),
                  ...(k > 2
                    ? [
                        [
                          sameAll,
                          `남은 학생을 조로 나눌 때 조의 차례를 지우지 않아 $${sameAll}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    s / k,
                    `A, B가 든 조도 다른 조와 바꿀 수 있다고 보아 같은 조인 경우를 $${k}$로 더 나누어 $${s}\\div ${k}=${s / k}$로 구했다.`,
                  ],
                  [
                    s * k,
                    `A, B가 든 조가 $${k}$개 조 가운데 어느 조인지를 골라 $${k}$를 더 곱해 $${s * k}$로 구했다.`,
                  ],
                  [
                    C(n - 1, m - 1) * rest,
                    `A와 같은 조가 될 $${m - 1}$명을 B를 따로 두지 않고 $${n - 1}$명에서 골라 $${cv(n - 1, m - 1)}${rest > 1 ? `\\times ${rest}` : ""}=${C(n - 1, m - 1) * rest}$로 구했다.`,
                  ],
                ],
          ),
          at,
        ),
      };
    },
    check([n, m, k], form) {
      fresh();
      const [N, M, K] = [n, m, k].map(int);
      need(
        N === M * K && M >= 2 && K >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      const all = splits(people(N), same(M, K));
      const together = (g: string[][]) =>
        g.some((x) => x.includes("p1") && x.includes("p2"));
      return res(
        kinds(
          all.filter((g) => together(g) === (form === 0)),
          unnamed,
        ),
      );
    },
  }),
  spec({
    key: "hand-out-with-two-equal-shares",
    format: "객관식",
    difficulty: "응용",
    title: "두 사람이 같은 개수를 받도록 세 사람에게 나누어 주기",
    ability: "understanding",
    plan: "받는 개수로 세 묶음을 만들되 개수가 같은 두 묶음은 차례를 지우고, 세 묶음을 세 사람에게 나누어 주는 차례를 곱한다.",
    why: "나눌 때는 같은 개수의 두 묶음을 구별하지 않지만 사람에게 줄 때는 구별된다는 것을 판단해야 한다.",
    concepts: [3, 2],
    pre: [COMBINATION, FACTORIAL],
    prompt: `서로 다른 공 $@$개를 세 사람에게 모두 나누어 줄 때, 한 사람은 $@$개를 받고 나머지 두 사람은 $@$개씩 받는 경우의 수는?`,
    args: [
      [1, 2, 1],
      [3, 2, 2],
      [1, 3, 3],
      [2, 3, 4],
      [4, 2, 5],
    ] as [a: number, b: number, at: At][],
    make(a: number, b: number, at: At) {
      const n = a + 2 * b;
      const first = C(n, a);
      const two = C(2 * b, b);
      const G = (first * two) / 2;
      const v = G * 6;
      const sum = first + two / 2;
      return {
        branch:
          a < b ? "혼자 다른 사람이 적게 받음" : "혼자 다른 사람이 많이 받음",
        slots: [n, a, b],
        answer: `$${v}$`,
        steps: [
          `공을 $${a}$개, $${b}$개, $${b}$개의 세 묶음으로 나눈 뒤 세 사람에게 한 묶음씩 준다.`,
          `$${a}$개인 묶음을 고르는 경우는 $${cWays(n, a)}$가지이고, 남은 $${2 * b}$개를 $${b}$개씩 두 묶음으로 나누는 경우는 두 묶음을 바꾼 것이 같으므로 $${cT(2 * b, b)}\\div 2!=${two / 2}$가지이다. 묶음으로 나누는 경우는 $${first}\\times ${two / 2}=${G}$가지이다.`,
          `세 묶음을 세 사람에게 한 묶음씩 주는 경우는 $3!=6$가지이므로 구하는 경우의 수는 $${G}\\times 6=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              G,
              `세 묶음으로 나누기만 하고 세 사람에게 주는 $3!=6$을 곱하지 않아 $${G}$로 구했다.`,
            ],
            [
              first * two,
              `$${a}$개를 받을 사람이 세 사람 가운데 누구인지 정하는 $3$가지를 곱하지 않고 $${first}\\times ${two}=${first * two}$로 구했다.`,
            ],
            [
              sum * 6,
              `묶음으로 나누는 두 단계를 곱하지 않고 더한 $${sum}$에 $3!=6$을 곱해 $${sum * 6}$으로 구했다.`,
            ],
            [
              v * 2,
              `$${b}$개씩인 두 묶음을 구별해 $2!=2$로 나누지 않고 $3!=6$을 곱해 $${first * two}\\times 6=${v * 2}$로 구했다.`,
            ],
            [
              (first * two) / 6,
              `세 묶음 모두의 차례를 지우려고 $${first * two}\\div 3!=${(first * two) / 6}$로 구하고 사람에게 주는 차례는 곱하지 않았다.`,
            ],
            [
              3 * first * two * two,
              `$${b}$개씩 받는 두 사람의 몫을 고를 때 둘째 사람의 몫도 남은 $${2 * b}$개에서 다시 골라 $3\\times ${first}\\times ${two}\\times ${two}=${3 * first * two * two}$로 구했다.`,
            ],
            [
              3 * first * C(n, b) * C(n, b),
              `세 사람의 몫을 모두 처음 $${n}$개에서 골라 $3\\times ${cv(n, a)}\\times ${cT(n, b)}\\times ${cT(n, b)}=${3 * first * C(n, b) * C(n, b)}$로 구했다.`,
            ],
            [
              v * 4,
              `$${b}$개씩인 두 묶음을 구별해 $2!=2$로 나누지 않고, 두 사람에게 주는 $2!=2$를 한 번 더 곱해 $${first * two}\\times 3\\times 2!\\times 2!=${v * 4}$로 구했다.`,
            ],
          ]),
          at,
        ),
      };
    },
    check([n, a, b]) {
      fresh();
      const [N, A, B] = [n, a, b].map(int);
      need(
        N === A + 2 * B && A !== B && A >= 1 && B >= 2 && N <= 10,
        "조건이 알맞지 않습니다.",
      );
      const balls = people(N);
      const given = [
        [A, B, B],
        [B, A, B],
        [B, B, A],
      ].flatMap((s) => splits(balls, s));
      return res(kinds(given, (g) => g.map((x) => x.join(",")).join("|")));
    },
  }),
  spec({
    key: "leaders-in-separate-groups",
    format: "단답형",
    difficulty: "응용",
    title: "반장이 모두 서로 다른 조에 들어가도록 나누기",
    ability: "understanding",
    plan: "반장이 조마다 한 명씩 있으므로 조를 반장으로 구별하고, 반장이 아닌 학생을 반장마다 나누어 붙인다.",
    why: "반장이 들어가 조가 서로 구별되면 조의 차례를 지우지 않는다는 것을 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: [
      `반장 $@$명을 포함한 학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, 반장이 모두 서로 다른 조에 들어가는 경우의 수를 구하시오.`,
      `반장 $@$명을 포함한 학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, 두 반장이 서로 다른 조에 들어가는 경우의 수를 구하시오.`,
    ],
    args: [
      [9, 3, 3],
      [8, 4, 2],
      [12, 4, 3],
      [10, 5, 2],
      [8, 2, 4],
    ] as [n: number, m: number, k: number][],
    make(n: number, m: number, k: number) {
      const sizes = same(m - 1, k);
      const v = prodC(sizes);
      return {
        form: k === 2 ? 1 : 0,
        branch: m === 2 ? "반장 한 명에 한 명씩" : "반장 한 명에 여러 명씩",
        slots: [k, n, m, k],
        answer: `$${v}$`,
        steps: [
          `반장 $${k}$명이 서로 다른 조에 들어가므로 조마다 반장이 한 명씩 있고, 조를 그 조의 반장으로 구별할 수 있다. 그래서 조의 차례를 지우지 않는다.`,
          `반장이 아닌 $${n - k}$명을 반장마다 ${m === 2 ? "한 " : `$${m - 1}$`}명씩 나누어 붙이면, 반장을 차례로 정해 함께할 학생을 고르는 경우는 $${prodCT(sizes)}=${v}$가지이다. 마지막 반장의 조는 남은 학생으로 정해진다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([lead, n, m, k]) {
      fresh();
      const [N, M, K, L] = [n, m, k, lead].map(int);
      need(
        N === M * K && L === K && M >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      const heads = people(L);
      return res(
        kinds(
          splits(people(N), same(M, K)).filter((g) =>
            g.every((x) => x.filter((p) => heads.includes(p)).length === 1),
          ),
          unnamed,
        ),
      );
    },
  }),
  spec({
    key: "choose-then-split-two-teams",
    format: "단답형",
    difficulty: "응용",
    title: "선수를 뽑아 인원이 같은 두 팀으로 나누어 시합하기",
    ability: "understanding",
    plan: "시합에 나갈 선수를 먼저 뽑고, 뽑은 선수를 인원이 같은 두 팀으로 나누되 두 팀을 바꾼 것은 같은 시합이므로 2!로 나눈다.",
    why: "뽑는 단계와 나누는 단계를 가르고, 맞붙는 두 팀에는 이름이 없다는 것을 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `선수 $@$명 가운데 $@$명을 뽑아 $@$명씩 두 팀으로 나누어 시합을 하는 경우의 수를 구하시오.`,
    args: [
      [12, 2],
      [10, 2],
      [9, 3],
      [11, 2],
      [11, 3],
    ] as [n: number, k: number][],
    make(n: number, k: number) {
      const pick = C(n, 2 * k);
      const two = C(2 * k, k) / 2;
      const v = pick * two;
      return {
        branch: k === 2 ? "두 명씩" : "세 명씩",
        slots: [n, 2 * k, k],
        answer: `$${v}$`,
        steps: [
          `시합에 나갈 $${2 * k}$명을 뽑는 경우는 $${cEq(n, 2 * k)}$가지이다.`,
          `뽑은 $${2 * k}$명을 $${k}$명씩 두 팀으로 나누면, 한 팀을 고르는 $${cT(2 * k, k)}=${2 * two}$가지에서 두 팀을 바꾼 것이 같은 시합이므로 $${2 * two}\\div 2!=${two}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${pick}\\times ${two}=${v}$이다.`,
        ],
      };
    },
    check([n, r, k]) {
      fresh();
      const [N, R, K] = [n, r, k].map(int);
      need(
        R === 2 * K && N > R && K >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      // 시합에 나가는 두 팀을 정하면 나머지는 나가지 않는 선수이다. 세 묶음에서 앞의 두 묶음만 이름을 지운다.
      const all = splits(people(N), [K, K, N - R]);
      return res(
        kinds(
          all,
          (g) => `${unnamed([g[0], g[1]])}/${[...g[2]].sort().join(",")}`,
        ),
      );
    },
  }),
  spec({
    key: "cars-with-one-driver-each",
    format: "서술형",
    difficulty: "응용",
    title: "차마다 운전할 사람이 한 명씩 타도록 나누어 타기",
    ability: "problem_solving",
    plan: "운전할 수 있는 사람을 차마다 한 명씩 먼저 배정하고, 나머지 사람을 차마다 정해진 인원이 되도록 나누어 태운다.",
    why: "차가 서로 달라 차례를 지우지 않는다는 것과, 운전할 사람의 배정과 나머지 사람의 배정을 곱한다는 것을 판단해야 한다.",
    concepts: [3, 1],
    pre: [PERMUTATION, COMBINATION],
    prompt: `운전할 수 있는 $@$명을 포함한 $@$명이 서로 다른 차 $@$대에 $@$명씩 나누어 탈 때, 차마다 운전할 수 있는 사람이 한 명씩 타는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [6, 2, 3],
      [8, 2, 4],
      [9, 3, 3],
      [6, 3, 2],
      [10, 2, 5],
    ] as [n: number, k: number, m: number][],
    make(n: number, k: number, m: number) {
      const drive = fact(k);
      const sizes = same(m - 1, k);
      const R = prodC(sizes);
      const v = drive * R;
      /** 전체에서 빼는 풀이(차 두 대): 모두 나누어 태우는 경우와 운전할 두 사람이 같은 차에 타는 경우 */
      const all2 = C(n, m);
      const both = 2 * C(n - 2, m - 2);
      if (k === 2) need(all2 - both === v, "빼는 풀이의 값이 다릅니다.");
      const takeAway =
        k === 2
          ? [
              ` 전체에서 빼는 방법이면, $${n}$명을 두 차에 $${m}$명씩 나누어 태우는 경우는 첫째 차에 탈 사람을 고르는 $${cEq(n, m)}$가지이다.`,
              ` 전체에서 빼는 방법이면, 앞에서 센 $${all2}$가지 가운데 운전할 수 있는 두 사람이 같은 차에 타는 경우는 그 차를 고르는 $2$가지마다 함께 탈 $${m - 2}$명을 고르는 $${cWays(n - 2, m - 2)}$가지이므로 $${all2}-2\\times ${C(n - 2, m - 2)}=${v}$이다.`,
            ]
          : ["", ""];
      return {
        branch: k === 2 ? "차 두 대" : "차 세 대",
        slots: [k, n, k, m],
        answer: `$${v}$`,
        steps: [
          `운전할 수 있는 사람이 $${k}$명이고 차도 $${k}$대이므로, 차마다 운전할 수 있는 사람이 한 명씩 탄다. 먼저 이들을 차에 배정하고 나머지 사람을 나누어 태운다.`,
          row(
            `운전할 수 있는 $${k}$명을 차 $${k}$대에 한 명씩 배정하는 경우는 $${k}!=${drive}$가지이다.`,
            `운전할 사람을 차마다 한 명씩 배정해야 함은 썼으나 경우의 수를 잘못 셌다.`,
            k === 2
              ? startOf(
                  `첫째 차에 탈 운전할 사람을 고르고, 다음 차에 탈 사람을 남은 사람에서 고르는 것을 되풀이하면 $${pEq(k, k)}$가지이다.${takeAway[0]}`,
                  all2,
                )
              : [
                  `첫째 차에 탈 운전할 사람을 고르고, 다음 차에 탈 사람을 남은 사람에서 고르는 것을 되풀이하면 $${pEq(k, k)}$가지이다.`,
                  P(k, k),
                ],
            [
              `운전할 수 있는 사람마다 탈 차를 골라 $${k}^{${k}}=${k ** k}$가지로 세어 한 차에 두 명 이상이 타는 경우까지 넣고, 나머지 사람을 태우는 $${R}$가지를 곱해 $${k ** k}\\times ${R}=${k ** k * R}$로 구했다.`,
              k ** k * R,
            ],
            drive,
          ),
          row(
            `운전할 수 없는 $${n - k}$명을 차마다 ${m === 2 ? "한 " : `$${m - 1}$`}명씩 나누어 태우면, 차가 서로 다르므로 첫째 차부터 차례로 골라 $${prodCT(sizes)}${sizes.length > 2 || m - 1 > 1 ? `=${R}` : ""}$가지이다. 곱의 법칙에 의하여 $${drive}\\times ${R}=${v}$이다.`,
            `남은 사람을 차에 나누어 태우는 경우를 세려 했으나 잘못 셌다.`,
            [
              `${
                m === 2
                  ? `운전할 수 없는 $${n - k}$명이 운전할 사람과 한 명씩 짝이 되도록 운전할 사람마다 차례로 짝을 고르면 $${pEq(k, k)}$가지이므로 $${drive}\\times ${R}=${v}$이다.`
                  : `남은 $${n - k}$명을 $${m - 1}$명씩 $${k}$개의 조로 나누는 $${R}\\div ${k}!=${R / drive}$가지에, 그 조들을 운전할 사람 $${k}$명에게 한 조씩 붙이는 $${k}!$가지를 곱해도 $${R}$가지이므로 $${drive}\\times ${R}=${v}$이다.`
              }${takeAway[1]}`,
              v,
            ],
            [
              `운전할 사람을 배정한 뒤에도 $${n}$명 전체를 차마다 $${m}$명씩 다시 나누어 $${prodCT(same(m, k))}=${prodC(same(m, k))}$가지로 보고, $${drive}\\times ${prodC(same(m, k))}=${drive * prodC(same(m, k))}$로 구했다.`,
              drive * prodC(same(m, k)),
            ],
            v,
          ),
          `차가 서로 다르므로 운전할 사람을 배정할 때와 나머지 사람을 태울 때 모두 차례를 지우는 나눗셈은 하지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([d, n, k, m]) {
      fresh();
      const [D, N, K, M] = [d, n, k, m].map(int);
      need(
        D === K && N === K * M && M >= 2 && N <= 10,
        "조건이 알맞지 않습니다.",
      );
      const drivers = people(D);
      const ok = splits(people(N), same(M, K)).filter((g) =>
        g.every((car) => car.filter((p) => drivers.includes(p)).length === 1),
      );
      return res(
        ok.length,
        [
          kinds(ok, (g) =>
            g.map((car) => car.find((p) => drivers.includes(p))).join(","),
          ),
        ],
        [ok.length],
      );
    },
  }),
  spec({
    key: "two-unequal-groups-apart",
    format: "서술형",
    difficulty: "응용",
    title: "인원이 다른 두 조에 두 학생이 따로 들어가기",
    ability: "reasoning",
    plan: "A가 어느 조에 들어가는지로 경우를 나누어, 경우마다 A와 같은 조가 될 학생을 고르고 두 경우를 더한다.",
    why: "인원이 다른 두 조는 서로 구별되므로 A가 어느 조인지에 따라 경우가 둘로 나뉜다는 것을 판단해야 한다.",
    concepts: [1, 3],
    pre: [COMBINATION, SUM_RULE],
    prompt: `학생 $@$명을 $@$명, $@$명의 두 조로 나눌 때, 두 학생 A, B가 서로 다른 조에 들어가는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 4],
      [3, 5],
      [4, 5],
      [3, 6],
      [4, 6],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const n = a + b;
      const c1 = C(n - 2, a - 1);
      const v = 2 * c1;
      return {
        branch:
          b - a === 1 ? "두 조의 인원 차가 1" : "두 조의 인원 차가 2 이상",
        slots: [n, a, b],
        answer: `$${v}$`,
        steps: [
          `두 조는 인원이 달라 서로 구별되므로, A가 $${a}$명인 조에 들어가는지 $${b}$명인 조에 들어가는지로 경우를 나눈다. 두 경우는 겹치지 않는다.`,
          row(
            `A가 $${a}$명인 조, B가 $${b}$명인 조에 들어가는 경우는 A, B를 뺀 $${n - 2}$명 가운데 A와 같은 조가 될 $${a - 1}$명을 고르는 $${cEq(n - 2, a - 1)}$가지이다.`,
            `A, B가 다른 조인 경우를 A가 들어가는 조로 나누었으나 경우의 수를 잘못 셌다.`,
            startOf(
              `B와 같은 조가 될 $${b - 1}$명을 고르는 $${cT(n - 2, b - 1)}=${c1}$가지로 세어도 같다. 전체에서 빼는 방법이면, 학생 $${n}$명을 $${a}$명, $${b}$명의 두 조로 나누는 경우는 $${a}$명인 조를 고르는 $${cEq(n, a)}$가지이다.`,
              C(n, a),
            ),
            [
              `A만 빼고 $${n - 1}$명 가운데 A와 같은 조가 될 $${a - 1}$명을 골라 $${cT(n - 1, a - 1)}=${C(n - 1, a - 1)}$가지로 보고, 둘째 경우도 같은 방법으로 $${C(n - 1, a - 1)}$가지로 세어 $${C(n - 1, a - 1)}\\times 2=${2 * C(n - 1, a - 1)}$로 구했다.`,
              2 * C(n - 1, a - 1),
            ],
            c1,
          ),
          row(
            `A가 $${b}$명인 조, B가 $${a}$명인 조에 들어가는 경우도 B와 같은 조가 될 $${a - 1}$명을 고르는 $${c1}$가지이다. 따라서 $${c1}+${c1}=${v}$이다.`,
            `두 경우를 나누어 더해야 함은 썼으나 둘째 경우를 잘못 셌다.`,
            [
              `A가 $${b}$명인 조에 들어가는 경우를 A와 같은 조가 될 $${b - 1}$명을 고르는 $${cT(n - 2, b - 1)}=${c1}$가지로 세어 더해도 $${c1}+${c1}=${v}$이다. 전체에서 빼는 방법이면, 앞에서 센 $${C(n, a)}$가지 가운데 A, B가 $${a}$명인 조에 함께 드는 $${cWays(n - 2, a - 2)}$가지와 $${b}$명인 조에 함께 드는 $${cWays(n - 2, b - 2)}$가지를 빼어 $${C(n, a)}-(${C(n - 2, a - 2)}+${C(n - 2, b - 2)})=${v}$이다.`,
              v,
            ],
            [`A가 $${a}$명인 조에 들어가는 경우만 세어 $${c1}$로 구했다.`, c1],
            v,
          ),
          `경우마다 인원이 적은 조의 나머지 학생을 고르면 두 조의 구성이 하나로 정해지므로 같은 경우가 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, a, b]) {
      fresh();
      const [N, A, B] = [n, a, b].map(int);
      need(
        N === A + B && A < B && A >= 3 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      const all = splits(people(N), [A, B]);
      const apart = all.filter(
        (g) => g[0].includes("p1") !== g[0].includes("p2"),
      );
      return res(
        apart.length,
        [count(apart, (g) => g[0].includes("p1"))],
        [apart.length],
      );
    },
  }),
];
