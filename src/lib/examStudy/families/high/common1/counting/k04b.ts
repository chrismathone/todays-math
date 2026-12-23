/**
 * HC10304 조 나누기 — 심화하 · 심화중.
 *
 * 인원의 짝으로 경우를 나누고, 경우마다 크기가 같은 묶음만 차례를 지운다. 조장 · 종목 · 남녀처럼 조를
 * 구별하게 하는 것이 있으면 차례를 지우지 않는다. 대진표는 결승에서 맞붙는 두 쪽으로 나누어 센다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  brackets,
  count,
  fresh,
  int,
  kinds,
  need,
  pairings,
  partitions,
  picks,
  range,
  readBracket,
  slotsOf,
  splits,
  subsets,
  tuples,
  unnamed,
} from "./check";
import { C, cEq, cT, fact, pEq, placed, row, sumT, type At } from "./kit";
import {
  PART,
  bracketOf,
  cWays,
  cv,
  groupT,
  groupWays,
  many,
  prodC,
  prodCT,
  sizePatterns,
  sizeT,
  strict,
  type Part,
} from "./k04kit";
import { COMBINATION, FACTORIAL, PRODUCT_RULE, SUM_RULE } from "./names";

const people = (n: number) => range(1, n).map((i) => `p${i}`);
const same = (m: number, k: number) => Array.from({ length: k }, () => m);
/** 2n명을 둘씩 짝 짓는 경우의 수 */
const pairWays = (n: number) => groupWays(same(2, n / 2));

export const k04b: readonly HighSpec[] = [
  spec({
    key: "groups-and-captains",
    format: "객관식",
    difficulty: "심화하",
    title: "인원이 같은 조로 나누고 조마다 조장 정하기",
    ability: "reasoning",
    plan: "먼저 이름 없는 조로 나누어 조의 차례를 지우고, 조마다 조장이 될 사람을 고르는 경우를 곱한다.",
    why: "조를 나눈 뒤 조장을 정하는 단계에서는 조가 이미 구성원으로 구별되므로 다시 나누지 않는다는 것을 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `학생 $@$명을 $@$명씩 $@$개의 조로 나누고, 조마다 조장을 한 명씩 정하는 경우의 수는?`,
    args: [
      [10, 5, 2, 1],
      [6, 2, 3, 2],
      [8, 4, 2, 3],
      [9, 3, 3, 4],
      [6, 3, 2, 5],
    ] as [n: number, m: number, k: number, at: At][],
    make(n: number, m: number, k: number, at: At) {
      const X = prodC(same(m, k));
      const W = X / fact(k);
      const heads = m ** k;
      const v = W * heads;
      return {
        branch: k === 2 ? "조 두 개" : "조 세 개",
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          `조로 나누는 단계와 조장을 정하는 단계로 나눈다.`,
          `$${m}$명씩 $${k}$개의 조로 나누는 경우는 조에 이름이 없으므로 $${prodCT(same(m, k))}\\div ${k}!=${W}$가지이다.`,
          `나눈 조는 구성원으로 서로 구별되므로, 조마다 조장을 $${m}$명 가운데 한 명씩 고르는 경우는 $${Array(k).fill(m).join("\\times ")}=${heads}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${W}\\times ${heads}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              X * heads,
              `조의 차례를 지우지 않아 $${X}\\times ${heads}=${X * heads}$로 구했다.`,
            ],
            [W, `조장을 정하는 경우를 곱하지 않아 $${W}$로 구했다.`],
            [
              W * m,
              `조장을 고르는 $${m}$가지를 한 번만 곱해 $${W}\\times ${m}=${W * m}$으로 구했다.`,
            ],
            [
              W * m * k,
              `조장을 고르는 경우를 조마다 곱하지 않고 더해 $${W}\\times (${Array(k).fill(m).join("+")})=${W * m * k}$로 구했다.`,
            ],
            [
              v / fact(k),
              `조장을 정한 뒤에도 조의 차례를 한 번 더 지워 $${v}\\div ${k}!=${v / fact(k)}$로 구했다.`,
            ],
            [
              W * C(n, k),
              `조장 $${k}$명을 조와 상관없이 전체 $${n}$명에서 뽑아 $${W}\\times ${cT(n, k)}=${W * C(n, k)}$로 구했다.`,
            ],
            ...(k ** m !== heads
              ? [
                  [
                    W * k ** m,
                    `조마다 조장을 고르는 경우를 $${m}^{${k}}$이 아니라 $${k}^{${m}}=${k ** m}$으로 계산해 $${W}\\times ${k ** m}=${W * k ** m}$으로 구했다.`,
                  ] as const,
                ]
              : []),
            ...(m > 2
              ? [
                  [
                    W * fact(m) ** k,
                    `조마다 조장을 고르지 않고 조 안의 학생을 한 줄로 세우는 경우의 수 $${m}!=${fact(m)}$을 곱해 $${W}\\times (${m}!)^{${k}}=${W * fact(m) ** k}$로 구했다.`,
                  ] as const,
                ]
              : []),
          ]),
          at,
        ),
      };
    },
    check([n, m, k]) {
      fresh();
      const [N, M, K] = [n, m, k].map(int);
      need(N === M * K && M >= 2 && N <= 10, "조건이 알맞지 않습니다.");
      const keys = new Set<string>();
      for (const g of splits(people(N), same(M, K)))
        for (const heads of tuples(g))
          keys.add(
            unnamed(
              g.map((x, i) => x.map((p) => (p === heads[i] ? `*${p}` : p))),
            ),
          );
      return res(keys.size);
    },
  }),
  spec({
    key: "events-for-players-apart",
    format: "객관식",
    difficulty: "심화하",
    title: "서로 다른 종목에 나누어 출전할 때 두 선수가 다른 종목에 나가기",
    ability: "reasoning",
    plan: "종목이 서로 다르므로 차례를 지우지 않고 모든 출전 방법을 센 뒤, 두 선수가 같은 종목에 나가는 경우를 종목마다 세어 뺀다.",
    why: "종목이 이름 있는 조라는 것과, 두 선수가 함께 나갈 종목을 고르는 경우까지 세어 빼야 한다는 것을 판단해야 한다.",
    concepts: [3, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `선수 $@$명을 $@$명씩 나누어 서로 다른 종목 $@$개에 한 조씩 출전시킬 때, 두 선수 A, B가 같은 종목에 출전하지 않는 경우의 수는?`,
    args: [
      [6, 2, 3, 1],
      [6, 3, 2, 2],
      [8, 4, 2, 3],
      [9, 3, 3, 4],
      [8, 2, 4, 5],
    ] as [n: number, m: number, k: number, at: At][],
    make(n: number, m: number, k: number, at: At) {
      const L = prodC(same(m, k));
      const mates = C(n - 2, m - 2);
      const rest = k === 2 ? 1 : prodC(same(m, k - 1));
      const one = mates * rest;
      const together = k * one;
      const v = L - together;
      const mateT =
        m === 2
          ? `A, B 두 명이 그 종목의 조를 이루고`
          : `그 종목의 나머지 ${many(m - 2)}명을 고르는 $${cWays(n - 2, m - 2)}$가지이고`;
      const restT =
        k === 2
          ? `남은 $${m}$명은 다른 종목에 나간다`
          : `남은 $${n - m}$명을 나머지 종목에 나누는 $${prodCT(same(m, k - 1))}=${rest}$가지이다`;
      return {
        branch: k === 2 ? "종목 두 개" : "종목 세 개 이상",
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          `종목이 서로 다르므로 조의 차례를 지우지 않는다. 모든 출전 방법은 종목마다 차례로 선수를 고르는 $${prodCT(same(m, k))}=${L}$가지이다.`,
          `A, B가 같은 종목에 나가는 경우는, 두 선수가 나갈 종목을 고르는 $${k}$가지마다 ${mateT}, ${restT}. 그러므로 $${k}\\times ${one}=${together}$가지이다.`,
          `A, B는 같은 종목에 나가거나 다른 종목에 나가므로, 구하는 경우의 수는 $${L}-${together}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [L, `A, B에 대한 조건을 쓰지 않고 $${L}$로 구했다.`],
            [
              together,
              `구하는 것과 반대로 A, B가 같은 종목에 나가는 경우 $${together}$를 골랐다.`,
            ],
            [
              L - one,
              `A, B가 함께 나갈 종목을 고르는 $${k}$가지를 곱하지 않아 $${L}-${one}=${L - one}$으로 구했다.`,
            ],
            [
              v / fact(k),
              `종목이 서로 다른데도 조의 차례를 지워 $${v}\\div ${k}!=${v / fact(k)}$로 구했다.`,
            ],
            ...(rest > 1
              ? [
                  [
                    L - k * mates,
                    `A, B가 같은 종목에 나가는 경우를 셀 때 남은 선수를 나머지 종목에 나누는 경우를 곱하지 않아 $${L}-${k * mates}=${L - k * mates}$로 구했다.`,
                  ] as const,
                ]
              : []),
            [
              L / 2,
              `A, B는 같은 종목이거나 다른 종목이므로 모든 출전 방법의 절반이라고 보아 $${L}\\div 2=${L / 2}$로 구했다.`,
            ],
            ...(k > 2
              ? [
                  [
                    v / 2,
                    `A가 나가는 종목과 B가 나가는 종목을 바꾼 것을 같은 경우로 보아 $${v}\\div 2=${v / 2}$로 구했다.`,
                  ] as const,
                ]
              : []),
            [
              v * fact(k),
              `조로 나눈 뒤 종목에 배정하는 $${k}!=${fact(k)}$을 차례를 지우지 않은 값에 또 곱해 $${v}\\times ${fact(k)}=${v * fact(k)}$로 구했다.`,
            ],
          ]),
          at,
        ),
      };
    },
    check([n, m, k]) {
      fresh();
      const [N, M, K] = [n, m, k].map(int);
      need(
        N === M * K && M >= 2 && K >= 2 && N <= 10,
        "조건이 알맞지 않습니다.",
      );
      return res(
        count(
          splits(people(N), same(M, K)),
          (g) => !g.some((x) => x.includes("p1") && x.includes("p2")),
        ),
      );
    },
  }),
  spec({
    key: "mixed-doubles-from-two-groups",
    format: "단답형",
    difficulty: "심화하",
    title: "남녀 선수를 뽑아 혼합 복식 두 팀으로 경기하기",
    ability: "reasoning",
    plan: "남자 두 명과 여자 두 명을 뽑은 뒤, 남녀 한 명씩으로 두 팀을 짓는 방법을 센다. 맞붙는 두 팀에는 이름이 없다.",
    why: "뽑는 단계와 짝 짓는 단계를 가르고, 짝 짓는 방법이 남자 한 명의 짝을 고르는 것으로 정해진다는 것을 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `남자 선수 $@$명과 여자 선수 $@$명 가운데 남자 $2$명과 여자 $2$명을 뽑아, 남녀 한 명씩으로 이루어진 두 팀을 만들어 혼합 복식 경기를 한 번 하는 경우의 수를 구하시오.`,
    args: [
      [4, 3],
      [5, 4],
      [6, 3],
      [3, 5],
      [6, 4],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const men = C(a, 2);
      const women = C(b, 2);
      const v = men * women * 2;
      return {
        branch: a > b ? "남자 선수가 더 많음" : "여자 선수가 더 많음",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `경기에 나갈 남자 $2$명을 뽑는 경우는 $${cEq(a, 2)}$가지, 여자 $2$명을 뽑는 경우는 $${cEq(b, 2)}$가지이다.`,
          `뽑은 남자 두 명 가운데 한 명의 짝이 될 여자를 고르면 나머지 두 명이 다른 팀이 되므로, 두 팀을 짓는 경우는 $2$가지이다. 맞붙는 두 팀에는 이름이 없으므로 두 팀의 차례는 세지 않는다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${men}\\times ${women}\\times 2=${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [a, b].map(int);
      need(
        A >= 2 && B >= 2 && A !== B && A + B <= 10,
        "조건이 알맞지 않습니다.",
      );
      const teams = range(1, A).flatMap((m) => range(1, B).map((w) => [m, w]));
      return res(
        count(picks(teams, 2), ([x, y]) => x[0] !== y[0] && x[1] !== y[1]),
      );
    },
  }),
  spec({
    key: "identical-boxes-three-nonempty",
    format: "단답형",
    difficulty: "심화하",
    title: "서로 다른 공을 똑같은 상자 세 개에 나누어 넣기",
    ability: "reasoning",
    plan: "상자마다 넣는 공의 개수의 짝을 큰 것부터 빠짐없이 찾고, 짝마다 개수가 같은 묶음만 차례를 지워 센 뒤 더한다.",
    why: "똑같은 상자는 이름 없는 묶음이라는 것과, 개수의 짝에 따라 지울 차례가 달라진다는 것을 판단해야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: [
      `서로 다른 공 $@$개를 똑같은 상자 $3$개에 빈 상자가 없도록 나누어 넣는 경우의 수를 구하시오.`,
      `서로 다른 공 $@$개를 똑같은 상자 $3$개에 상자마다 $2$개 이상씩 나누어 넣는 경우의 수를 구하시오.`,
    ],
    args: [
      [5, 1],
      [6, 1],
      [7, 1],
      [8, 2],
      [9, 2],
    ] as [n: number, min: number][],
    make(n: number, min: number) {
      const pats = sizePatterns(n, 3, min);
      const parts = pats.map(groupWays);
      const v = parts.reduce((s, x) => s + x, 0);
      return {
        form: min === 2 ? 1 : 0,
        branch: min === 2 ? "두 개 이상씩" : "빈 상자 없이",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `상자가 똑같으므로 상자마다 넣는 공의 개수를 큰 것부터 쓴 짝으로 경우를 나눈다. 짝은 ${pats.map(sizeT).join(", ")}이고, 짝이 다르면 다른 나눔이므로 겹치지 않는다.`,
          `짝마다 공을 그 개수의 묶음으로 나누는 경우는 ${pats.map((p) => `${sizeT(p)}이면 $${groupT(p)}$가지`).join(", ")}이다. 개수가 같은 묶음끼리는 서로 구별되지 않으므로 그 차례로 나누었다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      const min = form === 1 ? 2 : 1;
      need(N >= 5 && N <= 9, "조건이 알맞지 않습니다.");
      return res(
        count(
          partitions(people(N)),
          (p) => p.length === 3 && p.every((b) => b.length >= min),
        ),
      );
    },
  }),
  spec({
    key: "hand-out-so-everyone-gets",
    format: "서술형",
    difficulty: "심화하",
    title: "모든 학생이 한 개 이상 받도록 서로 다른 사탕 나누어 주기",
    ability: "problem_solving",
    plan: "받는 개수의 짝으로 경우를 나누어 이름 없는 묶음으로 나누는 경우를 모두 세고, 묶음을 학생에게 나누어 주는 차례를 곱한다.",
    why: "나누는 단계에서는 개수가 같은 묶음의 차례를 지우고, 나누어 주는 단계에서는 학생이 서로 다르므로 차례를 곱한다는 것을 판단해야 한다.",
    concepts: [3, 1],
    pre: [COMBINATION, FACTORIAL],
    prompt: `서로 다른 사탕 $@$개를 학생 $@$명에게 모두 나누어 줄 때, 모든 학생이 사탕을 한 개 이상 받는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 3],
      [5, 4],
      [6, 4],
      [5, 2],
      [7, 2],
    ] as [n: number, k: number][],
    make(n: number, k: number) {
      const pats = sizePatterns(n, k, 1);
      const parts = pats.map(groupWays);
      const S = parts.reduce((s, x) => s + x, 0);
      const v = S * fact(k);
      const named = pats.map(prodC);
      const S2 = named.reduce((s, x) => s + x, 0);
      const errT =
        S2 !== S
          ? [
              `개수가 같은 묶음의 차례를 지우지 않아 묶음으로 나누는 경우를 $${sumT(named)}$가지로 셌다.`,
              S2,
            ]
          : [
              `한 묶음에 넣을 사탕을 $1$개부터 $${n - 1}$개까지 모두 골라 더해, 두 묶음을 바꾼 것을 두 번 세어 $${2 * S}$가지로 셌다.`,
              2 * S,
            ];
      return {
        branch: k === 2 ? "학생 두 명" : "학생 세 명 이상",
        slots: [n, k],
        answer: `$${v}$`,
        steps: [
          `사탕을 빈 묶음 없이 $${k}$개의 묶음으로 나눈 뒤, 묶음을 학생에게 한 묶음씩 나누어 준다.`,
          row(
            pats.length === 1
              ? `묶음의 개수를 큰 것부터 쓰면 ${sizeT(pats[0])}뿐이고, 이때 $${groupT(pats[0])}$가지이므로 묶음으로 나누는 경우는 $${S}$가지이다.`
              : `묶음의 개수를 큰 것부터 쓰면 ${pats.map(sizeT).join(", ")}의 경우가 있고 서로 겹치지 않는다. 경우마다 ${pats.map((p) => `${sizeT(p)}이면 $${groupT(p)}$가지`).join(", ")}이므로 묶음으로 나누는 경우는 $${sumT(parts)}$가지이다.`,
            `개수의 짝으로 경우를 나누었으나 묶음으로 나누는 경우의 수를 잘못 셌다.`,
            [
              `개수의 짝마다 묶음에 이름을 붙여 센 $${named.join(", ")}$가지를, 개수가 같은 묶음끼리의 차례로 나누어 더해도 $${S}$가지이다.`,
              S,
            ],
            errT as [string, number],
            S,
          ),
          row(
            `학생은 서로 다르므로 $${k}$개의 묶음을 $${k}$명에게 한 묶음씩 주는 $${k}!=${fact(k)}$가지를 곱해 $${S}\\times ${fact(k)}=${v}$이다.`,
            `묶음을 학생에게 나누어 주는 단계를 썼으나 그 경우의 수를 잘못 셌다.`,
            [
              `첫째 학생부터 차례로 남은 묶음 가운데 받을 묶음을 고르면 $${pEq(k, k)}$가지이므로 $${S}\\times ${fact(k)}=${v}$이다.`,
              v,
            ],
            [
              `묶음을 학생에게 나누어 주는 경우를 곱하지 않아 $${S}$로 구했다.`,
              S,
            ],
            v,
          ),
          `학생마다 받는 사탕이 정해지면 묶음과 그 묶음을 받은 학생이 하나로 정해지므로, 같은 나누어 주기가 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, k]) {
      fresh();
      const [N, K] = [n, k].map(int);
      need(N > K && K >= 2 && N <= 7, "조건이 알맞지 않습니다.");
      const kids = range(0, K - 1);
      const ok = tuples(people(N).map(() => kids)).filter((t) =>
        kids.every((c) => t.includes(c)),
      );
      // 받은 학생을 지운 묶음으로 보면 이름 없는 나눔이다.
      const S = kinds(ok, (t) =>
        unnamed(kids.map((c) => people(N).filter((_, i) => t[i] === c))),
      );
      return res(ok.length, [S], [ok.length]);
    },
  }),
  spec({
    key: "pair-together-with-two-equal-groups",
    format: "서술형",
    difficulty: "심화하",
    title: "인원이 같은 두 조가 있을 때 두 학생이 같은 조에 들어가기",
    ability: "reasoning",
    plan: "두 학생이 인원이 다른 조에 들어가는지 인원이 같은 조 가운데 하나에 들어가는지로 경우를 나누고, 경우마다 남은 조끼리만 차례를 지운다.",
    why: "두 학생이 든 조는 다른 조와 구별되므로, 경우에 따라 차례를 지울 조가 달라진다는 것을 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `학생 $@$명을 $@$명, $@$명, $@$명의 세 조로 나눌 때, 두 학생 A, B가 같은 조에 들어가는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 4],
      [4, 3],
      [5, 3],
      [6, 3],
      [5, 4],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const n = a + 2 * b;
      const sizes = [a, b, b].sort((x, y) => x - y);
      const two = C(2 * b, b) / 2;
      const case1 = C(n - 2, a - 2) * two;
      const other = C(n - b, a);
      const case2 = C(n - 2, b - 2) * other;
      const v = case1 + case2;
      return {
        branch:
          case1 > case2
            ? "인원이 다른 조인 경우가 더 많음"
            : case1 < case2
              ? "인원이 같은 조인 경우가 더 많음"
              : "두 경우의 수가 같음",
        slots: [n, ...sizes],
        answer: `$${v}$`,
        steps: [
          `A, B가 $${a}$명인 조에 들어가는 경우와 $${b}$명인 조 가운데 하나에 들어가는 경우로 나눈다. 두 경우는 겹치지 않는다.`,
          row(
            `A, B가 $${a}$명인 조에 들어가면 그 조의 나머지 ${many(a - 2)}명을 고르는 $${cWays(n - 2, a - 2)}$가지이고, 남은 $${2 * b}$명을 $${b}$명씩 두 조로 나누는 $${cT(2 * b, b)}\\div 2!=${two}$가지이다. 이 경우는 $${C(n - 2, a - 2)}\\times ${two}=${case1}$가지이다.`,
            `A, B가 $${a}$명인 조에 들어가는 경우를 세려 했으나 경우의 수를 잘못 셌다.`,
            [
              `남은 $${2 * b}$명을 나눌 때 그 가운데 한 명과 같은 조가 될 $${b - 1}$명을 고르는 $${cT(2 * b - 1, b - 1)}=${two}$가지로 세어도 $${C(n - 2, a - 2)}\\times ${two}=${case1}$가지이다.`,
              case1,
            ],
            [
              `남은 $${2 * b}$명을 $${b}$명씩 두 조로 나눌 때 두 조를 구별해 $${C(n - 2, a - 2)}\\times ${2 * two}=${2 * case1}$가지로 셌다.`,
              2 * case1,
            ],
            case1,
          ),
          row(
            `A, B가 $${b}$명인 조에 들어가면 그 조는 A, B로 다른 $${b}$명인 조와 구별된다. 그 조의 나머지 ${many(b - 2)}명을 고르는 $${cWays(n - 2, b - 2)}$가지, 남은 $${n - b}$명 가운데 $${a}$명인 조를 고르는 $${cEq(n - b, a)}$가지이므로 $${C(n - 2, b - 2)}\\times ${other}=${case2}$가지이다. 따라서 $${case1}+${case2}=${v}$이다.`,
            `A, B가 $${b}$명인 조에 들어가는 경우를 세려 했으나 경우의 수를 잘못 셌다.`,
            [
              `남은 $${n - b}$명 가운데 다른 $${b}$명인 조를 먼저 고르는 $${cT(n - b, b)}=${other}$가지로 세어도 같으므로 $${case1}+${case2}=${v}$이다.`,
              v,
            ],
            [
              `A, B가 들어갈 $${b}$명인 조가 둘이라고 $2$를 곱해 $${case1}+2\\times ${case2}=${case1 + 2 * case2}$로 구했다.`,
              case1 + 2 * case2,
            ],
            v,
          ),
          `A, B가 든 조가 정해지면 남은 조 가운데 인원이 같은 것끼리만 서로 구별되지 않으므로, 차례를 지우는 것은 첫째 경우뿐이다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, x, y, z]) {
      fresh();
      const [N, ...sizes] = [n, x, y, z].map(int);
      need(
        N === sizes[0] + sizes[1] + sizes[2] &&
          new Set(sizes).size === 2 &&
          sizes.every((s) => s >= 3) &&
          N <= 13,
        "조건이 알맞지 않습니다.",
      );
      const lone = sizes.find(
        (s) => sizes.indexOf(s) === sizes.lastIndexOf(s),
      )!;
      const all = splits(people(N), sizes);
      const both = all.filter((g) =>
        g.some((x) => x.includes("p1") && x.includes("p2")),
      );
      const inLone = both.filter((g) =>
        g.some((x) => x.length === lone && x.includes("p1")),
      );
      return res(
        kinds(both, unnamed),
        [kinds(inLone, unnamed)],
        [kinds(both, unnamed)],
      );
    },
  }),
  spec({
    key: "two-groups-at-least-t",
    format: "객관식",
    difficulty: "심화중",
    title: "두 조의 인원이 모두 정한 수 이상이 되도록 나누기",
    ability: "reasoning",
    plan: "인원이 적은 쪽의 인원으로 경우를 나누어 더하고, 두 조의 인원이 같은 경우만 차례를 지운다. 방에 배정하면 차례를 지우지 않는다.",
    why: "인원의 범위를 빠짐없이 정하고, 인원이 같은 경우에만 두 조가 구별되지 않는다는 것을 판단해야 한다.",
    concepts: [1, 3],
    pre: [COMBINATION, SUM_RULE],
    prompt: [
      `학생 $@$명을 두 조로 나눌 때, 두 조의 인원이 모두 $@$명 이상인 경우의 수는?`,
      `학생 $@$명을 서로 다른 두 방에 나누어 배정할 때, 두 방의 인원이 모두 $@$명 이상인 경우의 수는?`,
    ],
    args: [
      [10, 3, false, 1],
      [11, 4, false, 2],
      [9, 2, false, 3],
      [10, 2, true, 4],
      [12, 5, true, 5],
    ] as [n: number, t: number, rooms: boolean, at: At][],
    make(n: number, t: number, rooms: boolean, at: At) {
      const ks = range(t, Math.floor(n / 2));
      const even = n % 2 === 0;
      const half = even ? C(n, n / 2) / 2 : 0;
      const parts = ks.map((k) => (even && 2 * k === n ? half : C(n, k)));
      const v0 = parts.reduce((s, x) => s + x, 0);
      const v1 = range(t, n - t).reduce((s, k) => s + C(n, k), 0);
      const v = rooms ? v1 : v0;
      const upto = ks.reduce((s, k) => s + C(n, k), 0);
      const caseT = ks
        .map((k) =>
          even && 2 * k === n
            ? `$${k}$명씩이면 $${cT(n, k)}\\div 2!=${half}$가지`
            : `$${k}$명과 $${n - k}$명이면 $${cEq(n, k)}$가지`,
        )
        .join(", ");
      return {
        form: rooms ? 1 : 0,
        branch: rooms ? "방에 배정" : "조로 나누기",
        slots: [n, t],
        answer: `$${v}$`,
        steps: rooms
          ? [
              `방이 서로 다르므로 첫째 방의 인원으로 경우를 나눈다. 두 방 모두 $${t}$명 이상이어야 하므로 첫째 방의 인원은 $${t}$명 이상 $${n - t}$명 이하이다.`,
              `첫째 방의 인원이 $k$명이면 그 방에 들어갈 학생을 고르는 $${cT(n, "k")}$가지이고, 나머지는 둘째 방에 들어간다.`,
              `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${range(t, n - t)
                .map((k) => cT(n, k))
                .join("+")}=${v1}$이다.`,
            ]
          : [
              `두 조에는 이름이 없으므로 인원이 적은 쪽의 인원으로 경우를 나눈다. 그 인원은 $${t}$명 이상 $${Math.floor(n / 2)}$명 이하이다.`,
              `${caseT}이다. 인원이 다른 두 조는 인원으로 구별되므로 차례를 지우지 않고, ${even ? "인원이 같은 두 조만 서로 바꾼 것이 같으므로 $2!=2$로 나누었다." : "인원이 같아지는 경우는 없다."}`,
              `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
            ],
        wrong: placed(
          v,
          strict(
            v,
            rooms
              ? [
                  [
                    v0,
                    `방이 서로 다른데도 두 조로 나누는 경우만 세어 $${v0}$으로 구했다.`,
                  ],
                  ...(even
                    ? [
                        [
                          v1 - half,
                          `두 방의 인원이 같은 경우를 $2!=2$로 나누어 $${v1}-${half}=${v1 - half}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    v1 + 2 * C(n, t - 1),
                    `한 방이 $${t - 1}$명인 경우까지 더해 $${v1}+2\\times ${C(n, t - 1)}=${v1 + 2 * C(n, t - 1)}$로 구했다.`,
                  ],
                  [
                    v1 - 2 * C(n, t),
                    `한 방이 $${t}$명인 경우를 빼고 $${t + 1}$명부터 세어 $${v1}-2\\times ${C(n, t)}=${v1 - 2 * C(n, t)}$로 구했다.`,
                  ],
                  [
                    upto,
                    `첫째 방의 인원을 $${t}$명부터 $${Math.floor(n / 2)}$명까지만 세어 $${upto}$로 구했다.`,
                  ],
                ]
              : [
                  [
                    v1,
                    `두 조에 이름이 없는데도 한 조의 인원을 $${t}$명부터 $${n - t}$명까지 모두 세어 $${v1}$로 구했다.`,
                  ],
                  ...(even
                    ? [
                        [
                          v0 + half,
                          `두 조의 인원이 같은 경우를 $2!=2$로 나누지 않아 $${v0}+${half}=${v0 + half}$로 구했다.`,
                        ] as const,
                        [
                          v0 - half,
                          `두 조의 인원이 같은 경우를 빠뜨려 $${v0}-${half}=${v0 - half}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    v0 + C(n, t - 1),
                    `한 조가 $${t - 1}$명인 경우까지 더해 $${v0}+${C(n, t - 1)}=${v0 + C(n, t - 1)}$로 구했다.`,
                  ],
                  [
                    v0 - C(n, t),
                    `한 조가 $${t}$명인 경우를 빼고 $${t + 1}$명부터 세어 $${v0}-${C(n, t)}=${v0 - C(n, t)}$로 구했다.`,
                  ],
                  [
                    C(n, t),
                    `한 조가 $${t}$명인 경우만 세어 $${cT(n, t)}=${C(n, t)}$로 구했다.`,
                  ],
                  [
                    2 ** (n - 1) - 1,
                    `인원에 대한 조건을 쓰지 않고 두 조로 나누는 경우를 모두 세어 $${2 ** (n - 1) - 1}$로 구했다.`,
                  ],
                ],
          ),
          at,
        ),
      };
    },
    check([n, t], form) {
      fresh();
      const [N, T] = [n, t].map(int);
      need(N >= 2 * T + 1 && T >= 2 && N <= 12, "조건이 알맞지 않습니다.");
      const ok = subsets(people(N)).filter(
        (s) => s.length >= T && N - s.length >= T,
      );
      if (form === 1) return res(ok.length);
      return res(
        kinds(ok, (s) => unnamed([s, people(N).filter((p) => !s.includes(p))])),
      );
    },
  }),
  spec({
    key: "card-pairs-sum-parity",
    format: "객관식",
    difficulty: "심화중",
    title: "카드를 두 장씩 묶을 때 모든 묶음의 합의 홀짝",
    ability: "reasoning",
    plan: "합이 홀수이면 홀수와 짝수가 짝이 되어야 하고, 합이 짝수이면 홀수끼리 · 짝수끼리 짝이 되어야 하므로, 그 짝 짓는 방법을 센다.",
    why: "합의 홀짝을 짝의 구성으로 바꾸고, 짝에 이름이 없을 때 차례를 어떻게 지우는지 판단해야 한다.",
    concepts: [2, 1],
    pre: [FACTORIAL, PRODUCT_RULE],
    prompt: [
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드를 두 장씩 짝을 지어 묶을 때, 모든 묶음에서 두 수의 합이 홀수인 경우의 수는?`,
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드를 두 장씩 짝을 지어 묶을 때, 모든 묶음에서 두 수의 합이 짝수인 경우의 수는?`,
    ],
    args: [
      [8, true, 1],
      [12, true, 2],
      [6, false, 3],
      [8, false, 4],
      [10, false, 5],
    ] as [n: number, even: boolean, at: At][],
    make(n: number, even: boolean, at: At) {
      const h = n / 2;
      const all = pairWays(n);
      const one = even ? pairWays(h) : 0;
      const v = even ? one * one : fact(h);
      return {
        form: even ? 1 : 0,
        branch: even ? "합이 짝수" : "합이 홀수",
        slots: [n],
        answer: `$${v}$`,
        steps: even
          ? [
              `두 수의 합이 짝수이려면 두 수가 모두 홀수이거나 모두 짝수여야 한다. 그러므로 홀수 카드 $${h}$장끼리, 짝수 카드 $${h}$장끼리 짝을 짓는다.`,
              `홀수 카드 $${h}$장을 두 장씩 묶는 경우는 묶음에 이름이 없으므로 $${prodCT(same(2, h / 2))}\\div ${h / 2}!=${one}$가지이고, 짝수 카드도 같은 방법으로 $${one}$가지이다.`,
              `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${one}\\times ${one}=${v}$이다.`,
            ]
          : [
              `두 수의 합이 홀수이려면 한 수는 홀수, 다른 수는 짝수여야 한다. 홀수 카드와 짝수 카드가 $${h}$장씩이므로 모든 묶음이 홀수 카드 한 장과 짝수 카드 한 장으로 이루어진다.`,
              `묶음은 그 안의 홀수 카드로 서로 구별되므로, 작은 홀수 카드부터 차례로 짝이 될 짝수 카드를 남은 것 가운데에서 고르면 $${h}!=${range(2, h).reverse().join("\\times ")}=${v}$가지이다.`,
              `따라서 구하는 경우의 수는 $${v}$이다.`,
            ],
        wrong: placed(
          v,
          strict(
            v,
            even
              ? [
                  [
                    one,
                    `홀수 카드끼리 짝 짓는 경우만 세고 짝수 카드를 짝 짓는 경우를 곱하지 않아 $${one}$으로 구했다.`,
                  ],
                  [
                    one + one,
                    `두 경우를 곱하지 않고 더해 $${one}+${one}=${one + one}$으로 구했다.`,
                  ],
                  [
                    prodC(same(2, h / 2)) ** 2,
                    `묶음의 차례를 지우지 않아 $${prodC(same(2, h / 2))}\\times ${prodC(same(2, h / 2))}=${prodC(same(2, h / 2)) ** 2}$로 구했다.`,
                  ],
                  [
                    all,
                    `합에 대한 조건을 쓰지 않고 카드 $${n}$장을 두 장씩 묶는 경우 $${all}$을 골랐다.`,
                  ],
                  [
                    fact(h),
                    `구하는 것과 반대로 홀수와 짝수를 짝 지어 합이 홀수가 되는 경우 $${fact(h)}$를 골랐다.`,
                  ],
                  [
                    v * 2,
                    `홀수 카드의 묶음과 짝수 카드의 묶음을 바꾸는 경우를 더 세어 $${v}\\times 2=${v * 2}$로 구했다.`,
                  ],
                ]
              : [
                  [
                    all,
                    `합에 대한 조건을 쓰지 않고 카드 $${n}$장을 두 장씩 묶는 경우 $${all}$을 골랐다.`,
                  ],
                  [
                    v * v,
                    `홀수 카드와 짝수 카드를 각각 한 줄로 늘어놓아 $${h}!\\times ${h}!=${v * v}$로 구했다.`,
                  ],
                  [
                    v * 2 ** h,
                    `묶음 안의 두 카드의 차례까지 세어 $${v}\\times 2^{${h}}=${v * 2 ** h}$로 구했다.`,
                  ],
                  [
                    v / h,
                    `묶음에 이름이 없다고 보고 첫 묶음을 고르는 $${h}$가지를 지워 $${v}\\div ${h}=${v / h}$로 구했다.`,
                  ],
                  [
                    h * h,
                    `홀수 카드마다 짝이 될 짝수 카드를 $${h}$가지씩 고를 수 있다고 보고 곱하지 않고 더해 $${h}\\times ${h}=${h * h}$로 구했다.`,
                  ],
                  [
                    v / 2,
                    `묶음 두 개를 바꾼 것이 같다고 보아 $${v}\\div 2=${v / 2}$로 구했다.`,
                  ],
                  ...((h * (h + 1)) / 2 !== v
                    ? [
                        [
                          (h * (h + 1)) / 2,
                          `홀수 카드를 차례로 짝 지을 때 경우의 수를 곱하지 않고 더해 $${range(1, h).reverse().join("+")}=${(h * (h + 1)) / 2}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    all - v,
                    `구하는 것과 반대로 합이 짝수인 묶음이 있는 경우 $${all}-${v}=${all - v}$를 골랐다.`,
                  ],
                ],
          ),
          at,
        ),
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N % 2 === 0 && N >= 6 && N <= 12, "조건이 알맞지 않습니다.");
      const want = form === 1 ? 0 : 1;
      return res(
        count(pairings(range(1, N)), (p) =>
          p.every(([a, b]) => (a + b) % 2 === want),
        ),
      );
    },
  }),
  spec({
    key: "pair-together-third-apart",
    format: "단답형",
    difficulty: "심화중",
    title: "두 학생은 같은 조, 정한 다른 학생은 그와 다른 조가 되도록 나누기",
    ability: "reasoning",
    plan: "조건이 걸린 학생이 든 조부터 채우되 그 조에 들어가면 안 되는 학생을 빼고 고르고, 그 조들은 서로 구별되므로 남은 학생의 조끼리만 차례를 지운다.",
    why: "조를 채울 때 빼야 할 학생을 가리고, 조건이 걸린 학생이 든 조와 그렇지 않은 조를 구별해 지울 차례를 정해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: [
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, A와 B는 같은 조에 들어가고 D는 A와 다른 조에 들어가는 경우의 수를 구하시오.`,
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, A와 B는 같은 조에 들어가고 D와 E는 A와 다른 한 조에 함께 들어가는 경우의 수를 구하시오.`,
    ],
    args: [
      [9, 3, 3, false],
      [12, 4, 3, false],
      [12, 3, 4, true],
      [9, 3, 3, true],
      [15, 5, 3, false],
    ] as [n: number, m: number, k: number, pair: boolean][],
    make(n: number, m: number, k: number, pair: boolean) {
      const mates = C(n - (pair ? 4 : 3), m - 2);
      const second = pair ? C(n - m - 2, m - 2) : 1;
      const restK = pair ? k - 2 : k - 1;
      const rest = restK <= 1 ? 1 : groupWays(same(m, restK));
      const v = mates * second * rest;
      const restT =
        restK <= 1
          ? `A, B가 든 조와 D, E가 든 조는 그 학생으로 서로 구별되므로 차례를 지우지 않고, 남은 $${m}$명이 마지막 조가 된다.`
          : `A, B가 든 조${pair ? "와 D, E가 든 조는" : "는"} 다른 조와 구별되므로, ${pair ? "" : "D를 포함한 "}남은 $${n - (pair ? 2 : 1) * m}$명을 $${m}$명씩 $${restK}$개의 조로 나누는 $${prodCT(same(m, restK))}\\div ${restK}!=${rest}$가지만 차례를 지운다.`;
      const factors = [mates, second, rest].filter((x) => x > 1);
      return {
        form: pair ? 1 : 0,
        branch: pair ? "두 쌍" : "한 쌍과 한 명",
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          pair
            ? `A, B가 든 조의 나머지 ${many(m - 2)}명은 D, E가 아닌 $${n - 4}$명 가운데에서 고르므로 $${cWays(n - 4, m - 2)}$가지이다. D, E가 든 조의 나머지 ${many(m - 2)}명은 남은 $${n - m - 2}$명 가운데에서 고르므로 $${cWays(n - m - 2, m - 2)}$가지이다.`
            : `A, B가 든 조의 나머지 ${many(m - 2)}명은 D가 아닌 $${n - 3}$명 가운데에서 고르므로 $${cWays(n - 3, m - 2)}$가지이다.`,
          restT,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${factors.join("\\times ")}=${v}$이다.`,
        ],
      };
    },
    check([n, m, k], form) {
      fresh();
      const [N, M, K] = [n, m, k].map(int);
      need(
        N === M * K && M >= 3 && K >= 3 && N <= 15,
        "조건이 알맞지 않습니다.",
      );
      const has = (x: string[], ...ps: string[]) =>
        ps.every((p) => x.includes(p));
      return res(
        kinds(
          splits(people(N), same(M, K)).filter((g) =>
            form === 1
              ? g.some((x) => has(x, "p1", "p2") && !x.includes("p3")) &&
                g.some((x) => has(x, "p3", "p4"))
              : g.some((x) => has(x, "p1", "p2") && !x.includes("p3")),
          ),
          unnamed,
        ),
      );
    },
  }),
  spec({
    key: "groups-of-at-least-t",
    format: "단답형",
    difficulty: "심화중",
    title: "모든 조의 인원이 정한 수 이상이 되도록 여러 조로 나누기",
    ability: "problem_solving",
    plan: "조의 인원의 짝을 큰 것부터 빠짐없이 찾고, 짝마다 인원이 같은 조끼리만 차례를 지워 센 뒤 더한다.",
    why: "조의 수가 정해지지 않아 인원의 짝을 빠짐없이 찾아야 하고, 짝마다 지울 차례가 다르다는 것을 판단해야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: `학생 $@$명을 두 개 이상의 조로 나눌 때, 모든 조의 인원이 $@$명 이상인 경우의 수를 구하시오.`,
    args: [
      [6, 2],
      [7, 2],
      [8, 3],
      [10, 3],
      [8, 2],
    ] as [n: number, t: number][],
    make(n: number, t: number) {
      const pats = sizePatterns(n, 0, t);
      const parts = pats.map(groupWays);
      const v = parts.reduce((s, x) => s + x, 0);
      return {
        branch:
          n % 2 === 0
            ? "인원이 같은 두 조로 나뉘는 짝이 있음"
            : "인원이 같은 두 조로 나뉘는 짝이 없음",
        slots: [n, t],
        answer: `$${v}$`,
        steps: [
          `조의 인원을 큰 것부터 쓴 짝으로 경우를 나눈다. 조마다 $${t}$명 이상이고 조가 두 개 이상인 짝은 ${pats.map(sizeT).join(", ")}이다.`,
          `짝마다 ${pats.map((p) => `${sizeT(p)}이면 $${groupT(p)}$가지`).join(", ")}이다. 인원이 같은 조끼리는 서로 구별되지 않으므로 그 차례로 나누었다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([n, t]) {
      fresh();
      const [N, T] = [n, t].map(int);
      need(N >= 2 * T && T >= 2 && N <= 10, "조건이 알맞지 않습니다.");
      return res(
        count(
          partitions(people(N)),
          (p) => p.length >= 2 && p.every((b) => b.length >= T),
        ),
      );
    },
  }),
  spec({
    key: "bracket-meet-only-in-final",
    format: "서술형",
    difficulty: "심화중",
    title: "두 팀이 결승에서만 만날 수 있는 대진표",
    ability: "reasoning",
    plan: "결승에서 맞붙는 두 쪽에 A와 B를 따로 넣어 팀을 나누고, 쪽마다 팀을 넣는 방법을 곱한다.",
    why: "결승에서만 만난다는 조건을 «두 팀이 다른 쪽»으로 바꾸고, 두 쪽의 모양이 같은지에 따라 나누는 경우를 다르게 세야 한다.",
    concepts: [4, 2],
    pre: [COMBINATION, SUM_RULE],
    figure: { only: "대진표의 모양", both: "팀의 수" },
    prompt: `그림과 같이 짜인 대진표에 A, B를 포함한 서로 다른 $@$개 팀을 넣어 토너먼트 경기를 하려고 한다. 각 경기에서 맞붙는 두 쪽의 좌우만 바꾼 대진표는 같은 것으로 볼 때, A와 B가 결승에서만 만날 수 있는 대진표의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      ["3", "1"],
      ["3", "2"],
      ["4u", "2"],
      ["4", "3"],
      ["4u", "4u"],
    ] as [l: Part, r: Part][],
    make(l: Part, r: Part) {
      const [a, b] = [PART[l].size, PART[r].size];
      const n = a + b;
      const w = PART[l].ways * PART[r].ways;
      const side = (s: number) => C(n - 2, s - 1);
      const H = l === r ? side(a) : side(a) + side(b);
      const v = H * w;
      const caseT = (s: number) =>
        s === 1
          ? `A가 한 팀만 들어가는 쪽에 들어가면 B와 나머지 팀이 모두 다른 쪽에 들어가므로 한 가지`
          : s - 1 === n - 2
            ? `A가 $${s}$개 팀이 들어가는 쪽에 들어가면 B만 다른 쪽에 들어가고 나머지 팀은 모두 A의 쪽에 들어가므로 한 가지`
            : `A가 $${s}$개 팀의 쪽에 들면 나머지 ${s === 2 ? "한 " : `$${s - 1}$개 `}팀을 A, B가 아닌 $${n - 2}$개 팀에서 고르는 $${s === 2 ? `${n - 2}` : `${cT(n - 2, s - 1)}=${C(n - 2, s - 1)}`}$가지`;
      const splitT =
        l === r
          ? `두 쪽은 모양이 같아 서로 구별되지 않으므로 A가 든 쪽을 기준으로 한 번만 센다. ${caseT(a)}이므로 나누는 경우는 $${H}$가지이다.`
          : `두 쪽은 모양이 달라 서로 구별되므로 A가 어느 쪽에 들어가는지로 나눈다. ${caseT(a)}, ${caseT(b)}이므로 나누는 경우는 $${side(a)}+${side(b)}=${H}$가지이다.`;
      const inside = [l, r]
        .filter((p) => PART[p].ways > 1)
        .map((p) => `$${PART[p].size}$개 팀이 들어간 쪽은 ${PART[p].how}`);
      const insideT =
        l === r
          ? `쪽마다 ${PART[l].how}이므로 두 쪽을 합하면 $${PART[l].ways}\\times ${PART[l].ways}=${w}$가지`
          : inside.length === 2
            ? `${inside.join(", ")}이므로 두 쪽을 합하면 $${PART[l].ways}\\times ${PART[r].ways}=${w}$가지`
            : inside.join(", ");
      return {
        branch: l === r ? "두 쪽의 모양이 같음" : "두 쪽의 모양이 다름",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `A와 B가 결승에서만 만날 수 있으려면 결승에서 맞붙는 두 쪽 가운데 서로 다른 쪽에 들어가야 한다. 같은 쪽에 들어가면 결승 전에 만날 수 있다.`,
          row(
            splitT,
            `A와 B를 다른 쪽에 넣어 팀을 나누었으나 나누는 경우의 수를 잘못 셌다.`,
            l === r
              ? [
                  `두 쪽을 왼쪽, 오른쪽으로 구별해 A가 왼쪽인 경우와 오른쪽인 경우를 모두 세면 $${2 * H}$가지이고, 두 쪽의 좌우를 바꾼 것이 같으므로 $${2 * H}\\div 2=${H}$가지이다.`,
                  H,
                ]
              : [
                  `B가 어느 쪽에 들어가는지로 나누어 세어도 두 경우가 $${side(b)}$가지와 $${side(a)}$가지이므로 $${H}$가지이다.`,
                  H,
                ],
            l === r
              ? [`모양이 같은 두 쪽을 구별해 $${2 * H}$가지로 셌다.`, 2 * H]
              : [
                  `A가 $${a}$개 팀이 들어가는 쪽에 들어가는 경우만 세어 $${side(a)}$가지로 셌다.`,
                  side(a),
                ],
            H,
          ),
          row(
            `${insideT}이다. 따라서 곱의 법칙에 의하여 $${H}\\times ${w}=${v}$이다.`,
            `쪽마다 팀을 넣는 방법을 곱해야 함은 썼으나 그 경우의 수를 잘못 셌다.`,
            l === r
              ? [
                  `앞에서 왼쪽, 오른쪽을 구별해 센 $${2 * H}$가지에 쪽마다 넣는 방법 $${w}$가지를 곱한 뒤 좌우를 바꾼 것을 지워도 $${2 * H}\\times ${w}\\div 2=${v}$이다.`,
                  v,
                ]
              : [
                  `B가 든 쪽으로 나눈 두 경우마다 쪽 안의 방법 $${w}$가지를 곱해 더해도 $${side(b)}\\times ${w}+${side(a)}\\times ${w}=${v}$이다.`,
                  v,
                ],
            [`쪽 안에서 팀을 넣는 방법을 곱하지 않아 $${H}$로 구했다.`, H],
            v,
          ),
          `A, B를 다른 쪽에 넣은 뒤 쪽 안의 자리를 정하면 대진표가 하나로 정해지므로, 같은 대진표가 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
        figure: bracketOf(l, r),
      };
    },
    check([n], _form, _choices, _graph, figure) {
      fresh();
      const N = int(n);
      const b = readBracket(figure);
      need(N === b.teams && N >= 4 && N <= 8, "조건이 알맞지 않습니다.");
      const teams = ["A", "B", ...range(3, N).map((i) => `t${i}`)];
      const ok = brackets(b.tree, teams).filter(({ order }) => {
        const at = slotsOf(b.tree, order);
        return at.get("A")!.path[0] !== at.get("B")!.path[0];
      });
      // A가 든 쪽의 모양과 그 쪽의 팀으로 나눔을 읽는다.
      const split = kinds(ok, ({ order }) => {
        const at = slotsOf(b.tree, order);
        const s = at.get("A")!.path[0];
        const mates = order.filter((t) => at.get(t)!.path[0] === s).sort();
        return `${JSON.stringify(b.tree === "팀" ? b.tree : b.tree[Number(s)])}:${mates.join(",")}`;
      });
      const v = kinds(ok, (x) => x.key);
      return { answer: v, facts: [[split], [v]], drawn: b.drawn };
    },
  }),
  spec({
    key: "two-groups-same-makeup",
    format: "서술형",
    difficulty: "심화중",
    title: "두 조의 남녀 구성이 같도록 나누기",
    ability: "reasoning",
    plan: "남학생을 반씩 두 조로 나누어 조를 구별한 뒤, 여학생을 반씩 두 조에 나누어 넣는다.",
    why: "남학생을 나눌 때만 두 조가 구별되지 않고, 그 뒤에는 조가 남학생으로 구별된다는 것을 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `남학생 $@$명과 여학생 $@$명을 인원이 같은 두 조로 나눌 때, 두 조의 남학생 수가 같고 여학생 수도 같은 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 2],
      [3, 2],
      [3, 4],
      [4, 1],
      [2, 1],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const boys = C(2 * a, a) / 2;
      const girls = C(2 * b, b);
      const v = boys * girls;
      return {
        branch: a > b ? "남학생이 더 많음" : "남학생이 더 적거나 같음",
        slots: [2 * a, 2 * b],
        answer: `$${v}$`,
        steps: [
          `두 조의 남학생 수가 같으므로 조마다 남학생 $${a}$명, 여학생 수도 같으므로 조마다 여학생 $${b}$명이 들어간다.`,
          row(
            `남학생 $${2 * a}$명을 $${a}$명씩 두 조로 나누는 경우는 두 조를 바꾼 것이 같으므로 $${cT(2 * a, a)}\\div 2!=${boys}$가지이다.`,
            `남학생을 두 조로 나누는 단계를 썼으나 경우의 수를 잘못 셌다.`,
            [
              `남학생 한 명을 정해 그 학생과 같은 조가 될 남학생 ${many(a - 1)}명을 고르는 $${cWays(2 * a - 1, a - 1)}$가지로 세어도 $${boys}$가지이다.`,
              boys,
            ],
            [
              `두 조를 구별해 $${cT(2 * a, a)}=${2 * boys}$가지로 셌다.`,
              2 * boys,
            ],
            boys,
          ),
          row(
            `나눈 두 조는 남학생으로 서로 구별되므로, 여학생 $${2 * b}$명 가운데 한 조에 들어갈 $${b}$명을 고르는 $${cWays(2 * b, b)}$가지를 곱해 $${boys}\\times ${girls}=${v}$이다.`,
            `여학생을 두 조에 넣는 단계를 썼으나 경우의 수를 잘못 셌다.`,
            [
              `앞에서 정한 남학생과 같은 조가 될 여학생 $${b}$명을 고르는 $${cWays(2 * b, b)}$가지로 세어도 $${boys}\\times ${girls}=${v}$이다.`,
              v,
            ],
            [
              `여학생을 나눌 때에도 두 조를 바꾼 것이 같다고 보아 $${boys}\\times ${girls}\\div 2=${v / 2}$로 구했다.`,
              v / 2,
            ],
            v,
          ),
          `처음부터 남녀를 함께 골라 한 조를 정하는 $${cT(2 * a, a)}\\times ${cv(2 * b, b)}=${2 * v}$가지로 세면 두 조를 바꾼 것이 두 번씩 세어지므로 $2$로 나누어도 같은 값이다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([x, y]) {
      fresh();
      const [B, G] = [x, y].map(int);
      need(
        B % 2 === 0 && G % 2 === 0 && B >= 2 && G >= 2 && B + G <= 14,
        "조건이 알맞지 않습니다.",
      );
      const boys = range(1, B).map((i) => `b${i}`);
      const girls = range(1, G).map((i) => `g${i}`);
      const half = (B + G) / 2;
      const ok = splits([...boys, ...girls], [half, half]).filter(
        ([g]) => g.filter((p) => p[0] === "b").length === B / 2,
      );
      const v = kinds(ok, unnamed);
      const boySplit = kinds(ok, ([g, h]) =>
        unnamed([g.filter((p) => p[0] === "b"), h.filter((p) => p[0] === "b")]),
      );
      return res(v, [boySplit], [v]);
    },
  }),
];
