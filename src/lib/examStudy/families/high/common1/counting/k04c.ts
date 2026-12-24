/**
 * HC10304 조 나누기 — 심화상.
 *
 * 경우를 나누는 기준을 먼저 세우고(몇 명이 같은 조인가 · 어느 쪽에 드는가 · 여사건), 경우마다 서로 구별되는 조와
 * 구별되지 않는 조를 가려 센다.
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
  range,
  readBracket,
  slotsOf,
  splits,
  unnamed,
} from "./check";
import { C, P, cEq, cT, fact, pEq, placed, row, sumT, type At } from "./kit";
import {
  PART,
  bracketOf,
  cWays,
  groupT,
  many,
  groupWays,
  halves,
  insides,
  prodC,
  prodCT,
  sizePatterns,
  sizeT,
  strict,
  type Part,
} from "./k04kit";
import { COMBINATION, PERMUTATION, PRODUCT_RULE, SUM_RULE } from "./names";

const people = (n: number) => range(1, n).map((i) => `p${i}`);
const same = (m: number, k: number) => Array.from({ length: k }, () => m);
const pairWays = (n: number) => groupWays(same(2, n / 2));
/** `{}_{n}\mathrm{P}_{r}=…`, 하나를 고르면 그 수만 */
const pWays = (n: number, r: number) => (r === 1 ? `${n}` : pEq(n, r));
/** 2n명을 둘씩 짝 짓는 수를 «한 명을 정해 짝을 고르는» 식으로: `5\times 3=15` */
const pairChain = (n: number) => {
  const xs = range(1, n / 2)
    .map((i) => n - 2 * i + 1)
    .filter((x) => x > 1);
  return xs.length > 1
    ? `${xs.join("\\times ")}=${pairWays(n)}`
    : `${pairWays(n)}`;
};
const FRIENDS = "윤슬, 가온, 다올";

export const k04c: readonly HighSpec[] = [
  spec({
    key: "three-friends-in-groups",
    format: "객관식",
    difficulty: "심화상",
    title: "인원이 다른 조가 섞일 때 세 학생이 들어가는 조에 따라 나누기",
    ability: "reasoning",
    plan: "인원이 하나뿐인 조와 인원이 같은 두 조를 가르고, 세 학생이 든 조는 그 학생으로 구별된다는 것을 써서 세 학생이 어느 조에 드는지로 경우를 나누거나 전체에서 뺀다.",
    why: "인원이 같은 두 조가 세 학생 때문에 구별되는지 아닌지를 경우마다 판단하고, 두 명이 든 조가 어느 인원의 조인지로 경우를 나누어야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: [
      `학생 $@$명을 $@$명, $@$명, $@$명의 세 조로 나눌 때, 세 학생 ${FRIENDS}이 모두 서로 다른 조에 들어가는 경우의 수는?`,
      `학생 $@$명을 $@$명, $@$명, $@$명의 세 조로 나눌 때, 세 학생 ${FRIENDS} 가운데 적어도 두 명이 같은 조에 들어가는 경우의 수는?`,
      `학생 $@$명을 $@$명, $@$명, $@$명의 세 조로 나눌 때, 세 학생 ${FRIENDS} 가운데 두 명만 같은 조에 들어가는 경우의 수는?`,
    ],
    args: [
      [4, 3, 1, 1],
      [3, 4, 1, 2],
      [2, 5, 2, 3],
      [6, 3, 2, 4],
      [2, 4, 2, 5],
    ] as [a: number, b: number, form: 0 | 1 | 2, at: At][],
    make(a: number, b: number, form: 0 | 1 | 2, at: At) {
      const n = a + 2 * b;
      const sizes = [a, b, b].sort((x, y) => x - y);
      const half = C(2 * b, b) / 2;
      const T = C(n, a) * half;
      // 모두 서로 다른 조: 혼자 다른 인원의 조에 들 학생 3가지, 그 조의 나머지, 다음 학생의 조의 나머지
      const x0 = C(n - 3, a - 1);
      const y0 = C(n - a - 2, b - 1);
      const f0 = 3 * x0 * y0;
      // 두 명만 같은 조: 두 명이 a명인 조(경우 1) 또는 b명인 조(경우 2)
      const c1a = a >= 2 ? C(n - 3, a - 2) : 0;
      const c1b = C(n - a - 1, b - 1);
      const case1 = 3 * c1a * c1b;
      const c2 = C(n - 3, b - 2);
      const c2a = C(n - b - 1, a - 1);
      const c2b = C(n - b - 1, b - 1);
      const case2 = 3 * c2 * (c2a + c2b);
      const f2 = case1 + case2;
      // 세 명이 모두 같은 조
      const fAll =
        (a >= 3 ? C(n - 3, a - 3) * half : 0) +
        (b >= 3 ? C(n - 3, b - 3) * C(n - b, a) : 0);
      need(f0 + f2 + fAll === T, "경우를 모두 더한 값이 전체와 다릅니다.");
      const f1 = T - f0;
      const v = [f0, f1, f2][form];
      /** «적어도 두 명»은 해설이 전체에서 빼므로 경우를 나누지 않는다. */
      const why =
        form === 1
          ? "«적어도 두 명»을 전체에서 세 학생이 모두 서로 다른 조인 경우를 빼는 것으로 바꾸고, 인원이 같은 두 조가 전체를 셀 때는 구별되지 않지만 세 학생이 따로 들면 구별된다는 것을 판단해야 한다."
          : undefined;
      const common = `인원이 $${a}$명인 조는 하나뿐이어서 다른 조와 구별되지만, $${b}$명인 두 조는 그 안에 든 학생으로만 구별된다.`;
      const zeroT = `$${a}$명인 조에 들어갈 학생을 세 학생 가운데 고르는 경우는 $3$가지이고, 그 조의 나머지 ${many(a - 1)}명을 세 학생이 아닌 $${n - 3}$명 가운데에서 고르는 경우는 $${cWays(n - 3, a - 1)}$가지이다. 남은 두 학생 가운데 한 명이 든 $${b}$명인 조의 나머지 ${many(b - 1)}명을 남은 $${n - a - 2}$명 가운데에서 고르는 경우는 $${cWays(n - a - 2, b - 1)}$가지이고, 나머지 학생은 마지막 조가 된다.`;
      const steps =
        form === 0
          ? [
              `${common} 세 학생이 모두 서로 다른 조에 들어가면 조마다 한 명씩 들어가므로, $${b}$명인 두 조도 그 안의 학생으로 구별되어 차례를 지우지 않는다.`,
              zeroT,
              `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $3\\times ${x0}\\times ${y0}=${f0}$이다.`,
            ]
          : form === 1
            ? [
                `${common} 세 학생 가운데 적어도 두 명이 같은 조에 들어가는 경우는 학생을 나누는 모든 경우에서 세 학생이 모두 서로 다른 조에 들어가는 경우를 뺀 것이다.`,
                `학생을 나누는 모든 경우는 $${a}$명인 조를 고르는 $${cEq(n, a)}$가지에, 남은 $${2 * b}$명을 $${b}$명씩 두 조로 나누는 $${cT(2 * b, b)}\\div 2!=${half}$가지를 곱한 $${C(n, a)}\\times ${half}=${T}$가지이다.`,
                `세 학생이 모두 서로 다른 조에 들어가면 $${b}$명인 두 조도 그 안의 학생으로 구별된다. ${zeroT} 그러므로 $3\\times ${x0}\\times ${y0}=${f0}$가지이다.`,
                `따라서 구하는 경우의 수는 $${T}-${f0}=${f1}$이다.`,
              ]
            : [
                `${common} 두 명만 같은 조이면 세 학생은 두 조에 들어가므로, 두 명이 든 조가 $${a}$명인 조인지 $${b}$명인 조인지로 경우를 나눈다. 어느 경우든 같은 조에 들어갈 두 명을 고르는 경우는 $3$가지이다.`,
                `두 명이 $${a}$명인 조에 들면, ${a === 2 ? "그 조는 두 명으로 채워지고" : `그 조의 나머지 ${many(a - 2)}명을 세 학생이 아닌 $${n - 3}$명 가운데에서 고르는 $${cWays(n - 3, a - 2)}$가지이고`}, 나머지 한 명이 든 $${b}$명인 조의 나머지 ${many(b - 1)}명을 남은 $${n - a - 1}$명 가운데에서 고르는 $${cWays(n - a - 1, b - 1)}$가지이다. 남은 학생은 마지막 조가 되므로 이 경우는 $${a === 2 ? `3\\times ${c1b}` : `3\\times ${c1a}\\times ${c1b}`}=${case1}$가지이다.`,
                `두 명이 $${b}$명인 조에 들면 그 조는 두 명으로 다른 $${b}$명인 조와 구별된다. 그 조의 나머지 ${many(b - 2)}명을 고르는 $${cWays(n - 3, b - 2)}$가지마다, 나머지 한 명이 $${a}$명인 조에 들면 그 조의 나머지 ${many(a - 1)}명을 남은 $${n - b - 1}$명 가운데에서 고르는 $${cWays(n - b - 1, a - 1)}$가지, 다른 $${b}$명인 조에 들면 그 조의 나머지 ${many(b - 1)}명을 고르는 $${cWays(n - b - 1, b - 1)}$가지이다. 이 경우는 $3\\times ${c2}\\times (${c2a}+${c2b})=${case2}$가지이다.`,
                `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${case1}+${case2}=${f2}$이다.`,
              ];
      const slips: (readonly [number, string])[] =
        form === 0
          ? [
              [
                f0 / 3,
                `$${a}$명인 조에 들어갈 학생을 세 학생 가운데 고르는 $3$가지를 곱하지 않아 $${x0}\\times ${y0}=${f0 / 3}$으로 구했다.`,
              ],
              [
                f0 / 2,
                `$${b}$명인 두 조가 인원이 같다고 세 학생이 든 뒤에도 $2!=2$로 나누어 $${f0}\\div 2=${f0 / 2}$로 구했다.`,
              ],
              [
                f0 / 6,
                `$${a}$명인 조에 들 학생을 고르는 $3$가지를 곱하지 않고, $${b}$명인 두 조도 $2!=2$로 나누어 $${f0}\\div 6=${f0 / 6}$으로 구했다.`,
              ],
              [
                3 * x0 * C(n - 3, b - 1),
                `$${b}$명인 조의 나머지도 세 학생이 아닌 $${n - 3}$명에서 다시 골라 $3\\times ${x0}\\times ${C(n - 3, b - 1)}=${3 * x0 * C(n - 3, b - 1)}$로 구했다.`,
              ],
              [
                f0 * 2,
                `남은 두 학생을 $${b}$명인 두 조에 넣는 차례 $2$를 더 곱해 $${f0}\\times 2=${f0 * 2}$로 구했다.`,
              ],
              [
                T,
                `세 학생에 대한 조건을 쓰지 않고 학생을 나누는 모든 경우 $${T}$를 골랐다.`,
              ],
              [
                T - f0,
                `구하는 것과 반대로 적어도 두 명이 같은 조인 경우 $${T}-${f0}=${T - f0}$을 골랐다.`,
              ],
            ]
          : form === 1
            ? [
                [
                  f0,
                  `구하는 것과 반대로 세 학생이 모두 서로 다른 조인 경우 $${f0}$을 골랐다.`,
                ],
                [
                  f2,
                  `«적어도 두 명»을 «두 명만»으로 읽어 세 학생이 모두 같은 조인 $${fAll}$가지를 빼고 $${f2}$로 구했다.`,
                ],
                [
                  fAll,
                  `세 학생이 모두 같은 조인 경우만 세어 $${fAll}$로 구했다.`,
                ],
                [
                  T,
                  `세 학생에 대한 조건을 쓰지 않고 학생을 나누는 모든 경우 $${T}$를 골랐다.`,
                ],
                [
                  T - f0 / 2,
                  `세 학생이 모두 서로 다른 조인 경우를 셀 때 $${b}$명인 두 조를 $2!=2$로 나누어 $${T}-${f0 / 2}=${T - f0 / 2}$로 구했다.`,
                ],
                [
                  T - f0 / 3,
                  `세 학생이 모두 서로 다른 조인 경우를 셀 때 $${a}$명인 조에 들 학생을 고르는 $3$가지를 곱하지 않아 $${T}-${f0 / 3}=${T - f0 / 3}$으로 구했다.`,
                ],
                [
                  2 * T - f0,
                  `학생을 나누는 모든 경우를 셀 때 $${b}$명인 두 조를 구별해 $${2 * T}$가지로 보고 $${2 * T}-${f0}=${2 * T - f0}$으로 구했다.`,
                ],
              ]
            : [
                [
                  case1,
                  `두 명이 $${a}$명인 조에 드는 경우만 세어 $${case1}$로 구했다.`,
                ],
                [
                  case2,
                  `두 명이 $${b}$명인 조에 드는 경우만 세어 $${case2}$로 구했다.`,
                ],
                [
                  f2 / 3,
                  `같은 조에 들어갈 두 명을 고르는 $3$가지를 곱하지 않아 $${f2}\\div 3=${f2 / 3}$으로 구했다.`,
                ],
                [
                  case1 + 3 * c2 * c2a,
                  `두 명이 $${b}$명인 조에 들 때 나머지 한 명이 다른 $${b}$명인 조에 드는 경우를 빠뜨려 $${case1}+${3 * c2 * c2a}=${case1 + 3 * c2 * c2a}$로 구했다.`,
                ],
                [
                  T - f0,
                  `«두 명만»을 «적어도 두 명»으로 읽어 세 학생이 모두 같은 조인 $${fAll}$가지까지 넣어 $${v}+${fAll}=${T - f0}$으로 구했다.`,
                ],
                [
                  T,
                  `세 학생에 대한 조건을 쓰지 않고 학생을 나누는 모든 경우 $${T}$를 골랐다.`,
                ],
                [
                  case1 + 2 * case2,
                  `두 명이 들 $${b}$명인 조가 둘이라고 $2$를 더 곱해 $${case1}+2\\times ${case2}=${case1 + 2 * case2}$로 구했다.`,
                ],
                [
                  f2 * 2,
                  `두 명이 든 조와 나머지 한 명이 든 조를 바꾸는 $2$를 곱해 $${f2}\\times 2=${f2 * 2}$로 구했다.`,
                ],
              ];
      return {
        form,
        branch: ["모두 다른 조", "적어도 두 명이 같은 조", "두 명만 같은 조"][
          form
        ],
        ...(why && { why }),
        slots: [n, ...sizes],
        answer: `$${v}$`,
        steps,
        wrong: placed(v, strict(v, slips), at),
      };
    },
    check([n, x, y, z], form) {
      fresh();
      const [N, ...sizes] = [n, x, y, z].map(int);
      need(
        N === sizes[0] + sizes[1] + sizes[2] &&
          new Set(sizes).size === 2 &&
          N <= 12,
        "조건이 알맞지 않습니다.",
      );
      // 세 학생 p1, p2, p3이 든 조의 개수: 모두 다른 조 3, 적어도 두 명이 같은 조 2 이하, 두 명만 같은 조 2
      const ok = (g: string[][]) => {
        const c = g.filter((x) =>
          ["p1", "p2", "p3"].some((p) => x.includes(p)),
        ).length;
        return form === 0 ? c === 3 : form === 1 ? c <= 2 : c === 2;
      };
      return res(kinds(splits(people(N), sizes).filter(ok), unnamed));
    },
  }),
  spec({
    key: "bracket-strong-teams-not-paired",
    format: "객관식",
    difficulty: "심화상",
    title: "세 팀 가운데 어느 두 팀도 바로 맞붙지 않는 대진표",
    ability: "problem_solving",
    plan: "모든 대진표의 수에서, 세 팀 가운데 두 팀이 바로 맞붙는 두 자리에 함께 든 대진표를 짝마다 세어 뺀다. 한 팀은 한 자리에만 들어가므로 세 짝의 경우는 겹치지 않는다.",
    why: "여사건으로 바꾸고, 두 팀이 바로 맞붙는 자리가 어느 쪽에 있는지로 경우를 나누며, 세 짝의 경우가 겹치지 않음을 밝혀야 한다.",
    concepts: [4, 1],
    pre: [COMBINATION, SUM_RULE],
    figure: { only: "대진표의 모양", both: "팀의 수" },
    prompt: [
      `그림과 같이 짜인 대진표에 A, B, D를 포함한 서로 다른 $@$개 팀을 넣어 토너먼트 경기를 하려고 한다. 각 경기에서 맞붙는 두 쪽의 좌우만 바꾼 대진표는 같은 것으로 볼 때, A, B, D 가운데 어느 두 팀도 바로 맞붙도록 짜인 두 자리에 함께 들어가지 않는 대진표의 수는?`,
      `그림과 같이 짜인 대진표에 A, B, D, E를 포함한 서로 다른 $@$개 팀을 넣어 토너먼트 경기를 하려고 한다. 각 경기에서 맞붙는 두 쪽의 좌우만 바꾼 대진표는 같은 것으로 볼 때, A, B, D, E 가운데 어느 두 팀도 바로 맞붙도록 짜인 두 자리에 함께 들어가지 않는 대진표의 수는?`,
    ],
    args: [
      ["3", "2", false, 1],
      ["4", "2", false, 2],
      ["3", "3", true, 3],
      ["4", "4", false, 4],
      ["4u", "3", false, 5],
    ] as [l: Part, r: Part, four: boolean, at: At][],
    make(l: Part, r: Part, four: boolean, at: At) {
      const h = halves(l, r);
      const i = insides(l, r);
      const T = h.ways * i.ways;
      const n = h.n;
      if (four) {
        need(
          l === "3" && r === "3",
          "네 팀 조건은 세 팀씩 두 쪽인 대진표에만 씁니다.",
        );
        const byes = C(4, 2);
        const v = byes * 2 * 2;
        return {
          form: 1,
          branch: "네 팀",
          slots: [n],
          answer: `$${v}$`,
          steps: [
            `바로 맞붙도록 짜인 두 자리의 묶음은 쪽마다 하나씩 두 묶음이고, 나머지 두 자리는 쪽마다 하나씩인 부전승 자리이다.`,
            `A, B, D, E 가운데 두 팀이 한 묶음에 함께 들 수 없으므로 두 묶음에는 이 네 팀이 한 팀씩만 들어갈 수 있다. 그러므로 네 팀 가운데 두 팀은 부전승 자리 두 곳에 들어가고, 남은 두 팀은 두 묶음에 한 팀씩 들어간다.`,
            `두 쪽은 모양이 같아 서로 구별되지 않으므로, 부전승 자리에 들어갈 두 팀을 고르는 $${cEq(4, 2)}$가지마다 두 쪽을 그 팀으로 부를 수 있다.`,
            `A, B, D, E 가운데 남은 두 팀이 두 묶음에 한 팀씩 들어가는 경우는 $2$가지이고, A, B, D, E가 아닌 두 팀이 두 묶음의 남은 자리에 한 팀씩 들어가는 경우도 $2$가지이다.`,
            `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${byes}\\times 2\\times 2=${v}$이다.`,
          ],
          wrong: placed(
            v,
            strict(v, [
              [T, `네 팀에 대한 조건을 쓰지 않고 모든 대진표 $${T}$를 골랐다.`],
              [
                byes * 2,
                `네 팀이 아닌 두 팀을 두 묶음에 넣는 $2$가지를 곱하지 않아 $${byes}\\times 2=${byes * 2}$로 구했다.`,
              ],
              [
                v * 2,
                `모양이 같은 두 쪽을 구별해 $${v}\\times 2=${v * 2}$로 구했다.`,
              ],
              [
                byes,
                `부전승 자리에 들어갈 두 팀을 고르는 $${byes}$가지만 셌다.`,
              ],
              [
                C(6, 2) * 2 * 2,
                `부전승 자리에 들어갈 두 팀을 네 팀이 아닌 팀까지 넣은 $6$개 팀에서 골라 $${cT(6, 2)}\\times 2\\times 2=${C(6, 2) * 4}$으로 구했다.`,
              ],
            ]),
            at,
          ),
          figure: bracketOf(l, r),
        };
      }
      const within: Record<Part, number> = {
        "1": 0,
        "2": 1,
        "3": 1,
        "4": 1,
        "4u": 2,
      };
      const withinT: Record<Part, string> = {
        "1": "",
        "2": "",
        "3": "",
        "4": "",
        "4u": "그 쪽의 남은 두 팀 가운데 나중에 경기에 나서는 팀을 고르는 $2$가지",
      };
      const sides = (l === r ? [l] : [l, r]).filter((p) => within[p] > 0);
      const parts = sides.map((p) => {
        const other = p === l ? r : l;
        const s = PART[p].size;
        const pick = C(n - 2, s - 2);
        const ways = pick * within[p] * PART[other].ways;
        const bits = [
          s === 2
            ? `그 쪽은 A, B로 채워지고`
            : `그 쪽의 나머지 ${s === 3 ? "한 " : `$${s - 2}$개 `}팀을 A, B가 아닌 $${n - 2}$개 팀에서 고르는 $${cWays(n - 2, s - 2)}$가지`,
          withinT[p],
          PART[other].ways > 1
            ? `${l === r ? "다른 쪽" : `$${PART[other].size}$개 팀이 들어간 쪽`}에 팀을 넣는 $${PART[other].ways}$가지`
            : "",
        ].filter(Boolean);
        const factors = [pick, within[p], PART[other].ways].filter(
          (x) => x > 1,
        );
        return {
          ways,
          text: `A, B가 $${s}$개 팀이 들어간 쪽의 바로 맞붙는 두 자리에 들어가면 ${bits.join(", ")}${factors.length > 1 ? `이므로 $${factors.join("\\times ")}=${ways}$가지이다` : "이다"}`,
        };
      });
      const M = parts.reduce((s, x) => s + x.ways, 0);
      const v = T - 3 * M;
      const bare = sides.reduce((s, p) => s + C(n - 2, PART[p].size - 2), 0);
      return {
        form: 0,
        branch: l === r ? "두 쪽의 모양이 같음" : "두 쪽의 모양이 다름",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `모든 대진표의 수에서 A, B, D 가운데 두 팀이 바로 맞붙는 두 자리에 함께 든 대진표의 수를 뺀다.`,
          `${h.text} ${i.text} 그러므로 모든 대진표는 $${[h.ways, PART[l].ways, PART[r].ways].filter((x) => x > 1).join("\\times ")}=${T}$가지이다.`,
          `A, B가 바로 맞붙는 두 자리에 함께 드는 대진표를 바로 맞붙는 자리가 있는 쪽으로 나누어 센다.${l === r ? " 두 쪽은 모양이 같아 서로 구별되지 않으므로 A, B가 든 쪽을 기준으로 한 번만 센다." : ""} ${parts.map((x) => x.text).join(". ")}. 그러므로 A, B가 함께 드는 대진표는 $${parts.length > 1 ? `${parts.map((x) => x.ways).join("+")}=` : ""}${M}$가지이다.`,
          `A, D가 함께 드는 경우와 B, D가 함께 드는 경우도 같은 방법으로 $${M}$가지씩이다. 한 팀은 한 자리에만 들어가므로 두 짝이 동시에 바로 맞붙는 자리에 들 수 없어, 세 경우는 겹치지 않는다.`,
          `따라서 구하는 경우의 수는 $${T}-3\\times ${M}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [T, `세 팀에 대한 조건을 쓰지 않고 모든 대진표 $${T}$를 골랐다.`],
            [
              T - M,
              `A, B가 함께 드는 경우만 빼어 $${T}-${M}=${T - M}$으로 구했다.`,
            ],
            [
              3 * M,
              `구하는 것과 반대로 두 팀이 바로 맞붙는 자리에 함께 든 대진표 $3\\times ${M}=${3 * M}$을 골랐다.`,
            ],
            ...(T - 6 * M > 0
              ? [
                  [
                    T - 6 * M,
                    `A, B와 B, A처럼 자리를 바꾼 것을 다른 짝으로 세어 $${T}-6\\times ${M}=${T - 6 * M}$으로 구했다.`,
                  ] as const,
                ]
              : []),
            ...(bare !== M
              ? [
                  [
                    T - 3 * bare,
                    `A, B가 함께 드는 대진표를 셀 때 남은 팀을 쪽 안에 넣는 방법을 곱하지 않아 $${bare}$가지로 보고 $${T}-3\\times ${bare}=${T - 3 * bare}$로 구했다.`,
                  ] as const,
                ]
              : []),
            ...(v % 2 === 0
              ? [
                  [
                    v / 2,
                    `조건에 맞는 대진표를 구한 뒤 결승의 좌우를 바꾼 것을 한 번 더 지워 $${v}\\div 2=${v / 2}$로 구했다.`,
                  ] as const,
                ]
              : []),
            ...(l !== r && T / 2 - 3 * M > 0
              ? [
                  [
                    T / 2 - 3 * M,
                    `결승에서 맞붙는 두 쪽의 모양이 다른데도 두 쪽을 바꾼 것이 같다고 보아 모든 대진표를 $${T}\\div 2=${T / 2}$가지로 세고 $${T / 2}-3\\times ${M}=${T / 2 - 3 * M}$으로 구했다.`,
                  ] as const,
                ]
              : []),
            ...(parts.length > 1
              ? [
                  [
                    T - 3 * parts[0].ways,
                    `A, B가 바로 맞붙는 자리를 $${PART[sides[0]].size}$개 팀이 들어간 쪽에서만 세어 $${T}-3\\times ${parts[0].ways}=${T - 3 * parts[0].ways}$으로 구했다.`,
                  ] as const,
                  [
                    T - 3 * parts[1].ways,
                    `A, B가 바로 맞붙는 자리를 $${PART[sides[1]].size}$개 팀이 들어간 쪽에서만 세어 $${T}-3\\times ${parts[1].ways}=${T - 3 * parts[1].ways}$으로 구했다.`,
                  ] as const,
                ]
              : []),
          ]),
          at,
        ),
        figure: bracketOf(l, r),
      };
    },
    check([n], form, _choices, _graph, figure) {
      fresh();
      const N = int(n);
      const b = readBracket(figure);
      need(N === b.teams && N >= 5 && N <= 8, "조건이 알맞지 않습니다.");
      const strong = form === 1 ? ["A", "B", "D", "E"] : ["A", "B", "D"];
      const teams = [
        ...strong,
        ...range(strong.length + 1, N).map((i) => `t${i}`),
      ];
      const paired = (at: ReturnType<typeof slotsOf>, x: string, y: string) => {
        const [px, py] = [at.get(x)!.path, at.get(y)!.path];
        return (
          px.length === py.length &&
          px !== py &&
          px.slice(0, -1) === py.slice(0, -1)
        );
      };
      const ok = brackets(b.tree, teams).filter(({ order }) => {
        const at = slotsOf(b.tree, order);
        return !strong.some((x, j) =>
          strong.slice(j + 1).some((y) => paired(at, x, y)),
        );
      });
      return { answer: kinds(ok, (x) => x.key), facts: [], drawn: b.drawn };
    },
  }),
  spec({
    key: "identical-boxes-two-balls-apart",
    format: "단답형",
    difficulty: "심화상",
    title: "똑같은 상자에 나누어 넣을 때 두 공이 다른 상자에 들어가기",
    ability: "problem_solving",
    plan: "나누는 모든 경우에서 두 공이 같은 상자에 든 경우를 뺀다. 두 공이 같은 상자에 들면 두 공을 한 덩어리로 보아 공이 하나 적을 때 나누는 경우로 센다.",
    why: "여사건으로 바꾸고, 같은 상자에 든 두 공을 한 덩어리로 묶어 세는 방법과 개수를 나누는 방법으로 경우를 나누는 방법을 함께 써야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: `두 공 A, B를 포함한 서로 다른 공 $@$개를 똑같은 상자 $@$개에 빈 상자가 없도록 나누어 넣을 때, A와 B가 서로 다른 상자에 들어가는 경우의 수를 구하시오.`,
    args: [
      [5, 3],
      [6, 3],
      [7, 3],
      [6, 4],
      [7, 4],
    ] as [n: number, k: number][],
    make(n: number, k: number) {
      const all = sizePatterns(n, k, 1);
      const allW = all.map(groupWays);
      const S = allW.reduce((s, x) => s + x, 0);
      const tog = sizePatterns(n - 1, k, 1);
      const togW = tog.map(groupWays);
      const S1 = togW.reduce((s, x) => s + x, 0);
      const v = S - S1;
      const caseT = (pats: number[][]) =>
        pats.map((p) => `${sizeT(p)}이면 $${groupT(p)}$가지`).join(", ");
      return {
        branch: k === 3 ? "상자 세 개" : "상자 네 개",
        slots: [n, k],
        answer: `$${v}$`,
        steps: [
          `나누는 모든 경우에서 A와 B가 같은 상자에 든 경우를 뺀다. 상자가 똑같으므로 상자마다 넣는 공의 개수를 큰 것부터 쓴 수들로 경우를 나누고, 개수가 같은 묶음끼리의 차례는 나누어 지운다.`,
          `나누는 모든 경우에서 개수를 나누는 방법은 ${all.map(sizeT).join(", ")}이고, ${caseT(all)}이므로 모두 $${sumT(allW)}$가지이다.`,
          `A와 B가 같은 상자에 들면 두 공을 한 덩어리로 보아 $${n - 1}$개를 상자 $${k}$개에 나누는 것과 같다. ${tog.length === 1 ? `개수를 나누는 방법은 ${sizeT(tog[0])}뿐이고, 이때 $${groupT(tog[0])}$가지이다.` : `개수를 나누는 방법은 ${tog.map(sizeT).join(", ")}이고, ${caseT(tog)}이므로 $${sumT(togW)}$가지이다.`}`,
          `A와 B는 같은 상자에 들거나 다른 상자에 들므로, 구하는 경우의 수는 $${S}-${S1}=${v}$이다.`,
        ],
      };
    },
    check([n, k]) {
      fresh();
      const [N, K] = [n, k].map(int);
      need(N > K && K >= 3 && N <= 7, "조건이 알맞지 않습니다.");
      return res(
        count(
          partitions(people(N)),
          (p) =>
            p.length === K &&
            !p.some((b) => b.includes("p1") && b.includes("p2")),
        ),
      );
    },
  }),
  spec({
    key: "couples-into-pairs",
    format: "단답형",
    difficulty: "심화상",
    title: "부부를 두 명씩 짝 지을 때 부부끼리 짝이 되지 않기",
    ability: "problem_solving",
    plan: "모든 묶음을 짝이 된 부부가 정확히 몇 쌍인지로 나누고, 적은 쌍부터 차례로 «어느 부부도 짝이 되지 않는 경우»를 전체에서 빼어 구한다.",
    why: "짝이 된 부부가 정확히 몇 쌍인 경우를 «그 부부를 고르고 나머지는 어느 부부도 짝이 되지 않음»으로 바꾸고, 한 쌍만 빼고 모두 짝인 경우는 없다는 것을 밝혀야 한다.",
    concepts: [2, 1],
    pre: [PRODUCT_RULE, SUM_RULE],
    prompt: [
      `부부 $@$쌍을 두 명씩 짝을 지어 묶을 때, 어느 부부도 짝이 되지 않는 경우의 수를 구하시오.`,
      `부부 $@$쌍을 두 명씩 짝을 지어 묶을 때, 정확히 한 쌍의 부부만 짝이 되는 경우의 수를 구하시오.`,
    ],
    args: [
      [3, false],
      [4, false],
      [5, false],
      [4, true],
      [5, true],
    ] as [n: number, one: boolean][],
    make(n: number, one: boolean) {
      // a[j]: 부부 j쌍에서 어느 부부도 짝이 되지 않는 경우. 짝이 된 부부가 정확히 i쌍인 경우를 전체에서 뺀다.
      const a = [1, 0];
      for (let j = 2; j <= n; j++)
        a[j] =
          pairWays(2 * j) -
          range(1, j).reduce((s, i) => s + C(j, i) * a[j - i], 0);
      const top = one ? n - 1 : n;
      const v = one ? n * a[n - 1] : a[n];
      const ladder = range(2, top).map((j) => {
        const kept = range(1, j)
          .reverse()
          .filter((i) => i !== j - 1);
        const parts = kept.map((i) =>
          i === j
            ? `모든 부부가 짝인 경우 $1$가지`
            : `부부 $${i}$쌍만 짝인 경우 $${i === 1 ? `${j}` : cT(j, i)}\\times ${a[j - i]}=${C(j, i) * a[j - i]}$가지`,
        );
        const minus = kept.map((i) => C(j, i) * a[j - i]);
        return `부부가 $${j}$쌍이면 모두 $${pairChain(2 * j)}$가지이다. 이 가운데 부부 $${j - 1}$쌍만 짝인 경우는 남은 두 사람이 부부여서 없고, ${parts.join(", ")}이므로, 어느 부부도 짝이 되지 않는 경우는 $${pairWays(2 * j)}-${minus.join("-")}=${a[j]}$가지이다.`;
      });
      return {
        form: one ? 1 : 0,
        branch: one ? "한 쌍만 짝" : "어느 부부도 짝이 아님",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `부부 몇 쌍을 두 명씩 묶는 모든 경우를 짝이 된 부부가 정확히 몇 쌍인지로 나누면 겹치지 않고 빠짐없다. 부부 $i$쌍만 짝이면 그 $i$쌍을 고른 뒤 남은 부부끼리는 어느 부부도 짝이 되지 않게 묶어야 하므로, 적은 쌍부터 차례로 «어느 부부도 짝이 되지 않는 경우»를 구한다. 부부가 $1$쌍이면 그런 경우가 없다. 사람을 두 명씩 묶는 모든 경우는 한 사람의 짝을 고르고, 남은 사람 가운데 한 명의 짝을 고르는 것을 차례로 하여 고를 수 있는 사람의 수를 곱한다. 정한 사람이 든 묶음은 그 사람으로 구별되므로 묶음의 차례를 지우지 않는다.`,
          ...ladder,
          one
            ? `짝이 되는 한 쌍의 부부를 고르는 $${n}$가지마다 남은 부부 $${n - 1}$쌍에서 어느 부부도 짝이 되지 않게 묶는 $${a[n - 1]}$가지이므로, 구하는 경우의 수는 $${n}\\times ${a[n - 1]}=${v}$이다.`
            : `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 3 && N <= 5, "조건이 알맞지 않습니다.");
      const who = range(1, 2 * N);
      const couple = (x: number, y: number) =>
        Math.ceil(x / 2) === Math.ceil(y / 2);
      const want = form === 1 ? 1 : 0;
      return res(
        count(
          pairings(who),
          (p) => count(p, ([x, y]) => couple(x, y)) === want,
        ),
      );
    },
  }),
  spec({
    key: "girl-in-every-group",
    format: "서술형",
    difficulty: "심화상",
    title: "모든 조에 여학생이 들어가도록 인원이 같은 조로 나누기",
    ability: "problem_solving",
    plan: "나누는 모든 경우에서 남학생만으로 된 조가 있는 경우를 뺀다. 남학생이 두 조를 채울 만큼 많지 않으므로 그런 조는 하나뿐이다.",
    why: "여사건으로 바꾸는 판단과, 남학생만으로 된 조가 둘 이상일 수 없음을 확인해 겹치는 경우가 없음을 밝혀야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `남학생 $@$명과 여학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, 모든 조에 여학생이 한 명 이상 들어가는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 5, 3, 3],
      [5, 7, 4, 3],
      [6, 6, 4, 3],
      [6, 4, 5, 2],
      [7, 3, 5, 2],
    ] as [b: number, g: number, m: number, k: number][],
    make(b: number, g: number, m: number, k: number) {
      const n = b + g;
      const T = groupWays(same(m, k));
      const X = prodC(same(m, k));
      const rest = k === 2 ? 1 : groupWays(same(m, k - 1));
      const B = C(b, m) * rest;
      const v = T - B;
      const restT =
        k === 2
          ? `나머지 $${m}$명은 다른 조가 된다`
          : `나머지 $${n - m}$명을 $${m}$명씩 $${k - 1}$개의 조로 나누는 $${prodCT(same(m, k - 1))}\\div ${k - 1}!=${rest}$가지이다`;
      // 여학생 수로 경우를 나누어 바로 세는 풀이: 여학생이 든 조는 그 여학생으로 구별되므로 남학생은 차례를 지우지 않고 넣는다.
      const direct = sizePatterns(g, k, 1)
        .filter((p) => p.every((x) => x <= m))
        .map((p) => {
          const q = p.map((x) => m - x).filter((x) => x > 0);
          const gw = groupWays(p);
          const bw = prodC(q);
          const s = prodCT(q);
          const boysT =
            q.length === 1
              ? `남학생은 모두 남은 한 조에 들어가므로 $${gw}$가지`
              : `여학생으로 구별된 조에 남학생을 넣는 $${/^\d+$/.test(s) ? s : `${s}=${bw}`}$가지이므로 $${gw}\\times ${bw}=${gw * bw}$가지`;
          return {
            w: gw * bw,
            text: `${sizeT(p)}이면 여학생을 그 수대로 나누는 $${groupT(p)}$가지마다 ${boysT}`,
            p,
          };
        });
      need(
        direct.reduce((s, x) => s + x.w, 0) === v,
        "여학생 수로 센 값이 다릅니다.",
      );
      const direct1 = `여학생 수로 경우를 나누어 바로 세는 방법이면, 조마다 든 여학생 수를 큰 것부터 쓰면 ${direct.map((x) => sizeT(x.p)).join(", ")}${direct.length === 1 ? "뿐이고" : "의 경우가 있고"}, 여학생이 든 조는 그 여학생으로 서로 구별된다.`;
      const direct2 = `여학생 수로 나눈 방법에서는, ${direct.map((x) => x.text).join(", ")}이다. ${direct.length > 1 ? `따라서 $${direct.map((x) => x.w).join("+")}=${v}$이다.` : `따라서 구하는 경우의 수는 $${v}$이다.`}`;
      // 한 학생을 정해 그와 같은 조가 될 학생을 고르는 것을 되풀이하면 조의 차례가 생기지 않는다.
      const oneSteps = range(0, k - 2).map(
        (i) => [n - i * m - 1, m - 1] as const,
      );
      const oneW = oneSteps.reduce((s, [a, c]) => s * C(a, c), 1);
      need(oneW === T, "한 학생을 정해 센 값이 다릅니다.");
      const one =
        k === 2
          ? `한 학생을 정해 세는 방법이면, 그 학생과 같은 조가 될 ${many(m - 1)}명을 나머지 $${n - 1}$명 가운데에서 고르는 $${cWays(n - 1, m - 1)}$가지이고 남은 학생은 다른 조가 된다.`
          : `한 학생을 정해 세는 방법이면, 그 학생과 같은 조가 될 ${many(m - 1)}명을 나머지 $${n - 1}$명 가운데에서 고르고, 남은 학생 가운데 한 명을 정해 같은 방법으로 고르는 것을 되풀이하므로 $${oneSteps.map(([a, c]) => cT(a, c)).join("\\times ")}=${T}$가지이다. 정한 학생이 든 조는 그 학생으로 구별되므로 조의 차례를 지우지 않는다.`;
      /** 조를 구별해 센 뒤 끝에 k!로 나누는 방법: 남학생만으로 된 조가 있는 경우 */
      const Bd = k * C(b, m) * prodC(same(m, k - 1));
      need((X - Bd) / fact(k) === v, "구별해 센 값이 다릅니다.");
      const named = `조를 구별해 센 뒤 끝에 $${k}!=${fact(k)}$로 나누는 방법이면 이 단계는 $${prodCT(same(m, k))}=${X}$가지이다.`;
      return {
        branch: k === 2 ? "조 두 개" : "조 세 개",
        slots: [b, g, m, k],
        answer: `$${v}$`,
        steps: [
          `나누는 모든 경우에서 남학생만으로 된 조가 있는 경우를 뺀다. 남학생이 $${b}$명이라 $${m}$명인 조를 둘 채울 수 없으므로, 남학생만으로 된 조는 있어도 하나뿐이다.`,
          row(
            `학생 $${n}$명을 $${m}$명씩 $${k}$개의 조로 나누는 경우는 조에 이름이 없으므로 $${prodCT(same(m, k))}\\div ${k}!=${T}$가지이다.`,
            `나누는 모든 경우를 세려 했으나 경우의 수를 잘못 셌다.`,
            [`${one} ${named} ${direct1}`, T],
            [
              `조의 차례를 지우지 않고 센 $${X}$가지에서 남학생만으로 된 조가 있는 경우 $${Bd}$가지를 빼고, 끝까지 $${k}!=${fact(k)}$로 나누지 않아 $${X}-${Bd}=${X - Bd}$로 구했다.`,
              X - Bd,
            ],
            T,
          ),
          row(
            `남학생만으로 된 조는 남학생 $${b}$명 가운데 $${m}$명을 고르는 $${cWays(b, m)}$가지이고, ${restT}. 그러므로 남학생만으로 된 조가 있는 경우는 $${B}$가지이고, 구하는 경우의 수는 $${T}-${B}=${v}$이다.`,
            `남학생만으로 된 조가 있는 경우를 빼려 했으나 그 수를 잘못 셌다.`,
            [
              `${
                b > m
                  ? `남학생만으로 된 조에 들지 않을 남학생 ${many(b - m)}명을 고르는 $${cWays(b, b - m)}$가지로 세어도 남학생만으로 된 조가 있는 경우는 $${B}$가지이므로 $${T}-${B}=${v}$이다.`
                  : `남학생만으로 된 조는 남학생 전부이므로 $${B}$가지이고 $${T}-${B}=${v}$이다.`
              } 조를 구별해 센 방법이면 남학생만으로 된 조가 있는 경우는 그 조를 고르는 $${k}$가지마다 $${k === 2 ? cT(b, m) : `${cT(b, m)}\\times ${prodCT(same(m, k - 1))}`}$가지로 $${Bd}$가지이므로 $(${X}-${Bd})\\div ${fact(k)}=${v}$이다. ${direct2}`,
              v,
            ],
            [
              `남학생만으로 된 조가 $${k}$개 조 가운데 어느 조인지 $${k}$를 곱해 $${k * B}$가지로 보고 $${T}-${k * B}=${T - k * B}$로 구했다.`,
              T - k * B,
            ],
            v,
          ),
          `남학생만으로 된 조가 하나뿐이므로 그런 경우를 셀 때 같은 경우가 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([b, g, m, k]) {
      fresh();
      const [Bn, G, M, K] = [b, g, m, k].map(int);
      const N = Bn + G;
      need(
        N === M * K && Bn < 2 * M && Bn >= M && G >= K && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      const boys = range(1, Bn).map((i) => `b${i}`);
      const all = splits(
        [...boys, ...range(1, G).map((i) => `g${i}`)],
        same(M, K),
      );
      const T = kinds(all, unnamed);
      const ok = all.filter((s) => s.every((x) => x.some((p) => p[0] === "g")));
      return res(kinds(ok, unnamed), [T], [kinds(ok, unnamed)]);
    },
  }),
  spec({
    key: "exactly-one-boy-pair",
    format: "서술형",
    difficulty: "심화상",
    title: "두 명씩 짝 지을 때 남학생끼리의 짝이 정확히 하나",
    ability: "problem_solving",
    plan: "남학생끼리의 짝이 하나뿐이면 나머지 남학생은 모두 여학생과 짝이 되므로, 남학생끼리의 짝 · 남학생과 여학생의 짝 · 여학생끼리의 짝을 차례로 정한다.",
    why: "«정확히 하나»에서 나머지 남학생의 짝이 여학생으로 정해진다는 것을 끌어내고, 단계마다 구별되는 짝과 구별되지 않는 짝을 가려야 한다.",
    concepts: [2, 1],
    pre: [PERMUTATION, COMBINATION],
    prompt: `남학생 $@$명과 여학생 $@$명을 두 명씩 짝을 지어 묶을 때, 남학생끼리 짝이 된 것이 정확히 하나인 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 6],
      [3, 9],
      [3, 7],
      [5, 7],
      [4, 8],
    ] as [b: number, g: number][],
    make(b: number, g: number) {
      const pairB = C(b, 2);
      const mix = P(g, b - 2);
      const first = pairB * mix;
      const left = g - b + 2;
      const W = pairWays(left);
      const v = first * W;
      const named = prodC(same(2, left / 2));
      return {
        branch: b === 3 ? "남학생 세 명" : "남학생 네 명 이상",
        slots: [b, g],
        answer: `$${v}$`,
        steps: [
          b === 3
            ? `남학생끼리의 짝이 하나뿐이므로 그 짝에 들지 않은 남학생 한 명은 남학생과 짝이 될 수 없어 여학생과 짝이 된다. 남은 여학생은 여학생끼리 짝이 된다.`
            : `남학생끼리의 짝이 하나뿐이므로 그 짝에 들지 않은 남학생 $${b - 2}$명은 남학생과 짝이 될 수 없어 모두 여학생과 짝이 된다. 남은 여학생은 여학생끼리 짝이 된다.`,
          row(
            `남학생끼리 짝이 될 두 명을 고르는 $${cWays(b, 2)}$가지마다, 남은 남학생 ${b === 3 ? "한 명이 짝이 될 여학생을 고르는" : `$${b - 2}$명이 차례로 짝이 될 여학생을 고르는`} $${pWays(g, b - 2)}$가지이므로 $${pairB}\\times ${mix}=${first}$가지이다.`,
            `남학생끼리의 짝과 남학생과 여학생의 짝을 정하는 단계를 썼으나 경우의 수를 잘못 셌다.`,
            [
              b === 3
                ? `여학생과 짝이 될 남학생 한 명을 고르는 $3$가지, 그 남학생과 짝이 될 여학생을 고르는 $${g}$가지로 세어도 $3\\times ${g}=${first}$가지이다.`
                : `남학생과 짝이 될 여학생 $${b - 2}$명을 먼저 고르는 $${cT(g, b - 2)}=${C(g, b - 2)}$가지에, 그 여학생들을 남은 남학생 $${b - 2}$명과 짝 짓는 $${b - 2}!$가지를 곱해도 $${pairB}\\times ${C(g, b - 2)}\\times ${fact(b - 2)}=${first}$가지이다.`,
              first,
            ],
            [
              `남학생끼리 짝이 될 두 명을 고르는 경우를 빠뜨려 $${mix}$가지로 보고, 남은 여학생을 짝 짓는 $${W}$가지를 곱해 $${mix}\\times ${W}=${mix * W}$로 구했다.`,
              mix * W,
            ],
            first,
          ),
          row(
            `남은 여학생 $${left}$명을 두 명씩 짝 짓는 경우는 짝에 이름이 없으므로 $${prodCT(same(2, left / 2))}\\div ${left / 2}!=${W}$가지이다. 곱의 법칙에 의하여 $${first}\\times ${W}=${v}$이다.`,
            `남은 여학생을 짝 짓는 경우를 세려 했으나 경우의 수를 잘못 셌다.`,
            [
              `남은 여학생 가운데 한 명을 정해 그 짝을 고르는 것을 되풀이하면 $${pairChain(left)}$가지이므로 $${first}\\times ${W}=${v}$이다.`,
              v,
            ],
            [
              `여학생끼리의 짝의 차례를 지우지 않아 $${first}\\times ${named}=${first * named}$로 구했다.`,
              first * named,
            ],
            v,
          ),
          `남학생끼리의 짝, 남학생과 여학생의 짝, 여학생끼리의 짝이 차례로 정해지면 묶는 방법이 하나로 정해지므로, 같은 묶음이 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([b, g]) {
      fresh();
      const [Bn, G] = [b, g].map(int);
      need(
        G > Bn && Bn >= 3 && (Bn + G) % 2 === 0 && Bn + G <= 12,
        "조건이 알맞지 않습니다.",
      );
      const who = [
        ...range(1, Bn).map((i) => `b${i}`),
        ...range(1, G).map((i) => `g${i}`),
      ];
      const boyPairs = (p: string[][]) =>
        count(p, ([x, y]) => x[0] === "b" && y[0] === "b");
      const ok = pairings(who).filter((p) => boyPairs(p) === 1);
      // 남학생끼리의 짝과 남학생과 여학생의 짝만 읽은 것
      const first = kinds(ok, (p) =>
        p
          .filter(([x, y]) => x[0] === "b" || y[0] === "b")
          .map((x) => x.join(","))
          .sort()
          .join("|"),
      );
      return res(ok.length, [first], [ok.length]);
    },
  }),
];
