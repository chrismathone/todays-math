/**
 * HC10304 조 나누기 — 심화하 · 심화중.
 *
 * 인원을 나누는 방법으로 경우를 나누고, 경우마다 크기가 같은 묶음만 차례를 지운다. 조장 · 종목 · 남녀처럼 조를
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
import {
  C,
  P,
  cEq,
  cT,
  fact,
  pT,
  placed,
  row,
  startOf,
  sumT,
  type At,
} from "./kit";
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
  repeatDiv,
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
    title: "인원이 같은 조로 나누고 두 학생이 모두 조장이 되도록 조장 정하기",
    ability: "reasoning",
    plan: "두 학생이 모두 조장이면 서로 다른 조에 들어간다는 것을 읽고, 두 학생의 조는 그 학생으로 구별되므로 남은 조끼리만 차례를 지운 뒤 남은 조의 조장을 고른다.",
    why: "«모두 조장»에서 «서로 다른 조»를 읽어 내고, 조장이 정해진 조와 아직 이름이 없는 조를 갈라 지울 차례를 정해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `학생 $@$명을 $@$명씩 $@$개의 조로 나누고 조마다 조장을 한 명씩 정할 때, 두 학생 A, B가 모두 조장이 되는 경우의 수는?`,
    args: [
      [9, 3, 3, 1],
      [8, 2, 4, 2],
      [10, 2, 5, 3],
      [12, 4, 3, 4],
      [12, 3, 4, 5],
    ] as [n: number, m: number, k: number, at: At][],
    make(n: number, m: number, k: number, at: At) {
      const a = C(n - 2, m - 1);
      const b = C(n - m - 1, m - 1);
      const left = same(m, k - 2);
      const G = groupWays(left);
      const heads = m ** (k - 2);
      const v = a * b * G * heads;
      const W = groupWays(same(m, k));
      const restT =
        k === 3
          ? `남은 $${m}$명은 한 조가 되고, 그 조의 조장을 고르는 경우는 $${m}$가지이다`
          : `남은 $${n - 2 * m}$명을 $${m}$명씩 $${k - 2}$개의 조로 나누는 경우는 이 조들에 이름이 없으므로 $${prodCT(left)}\\div ${k - 2}!=${G}$가지이고, 이 조들의 조장을 고르는 경우는 $${Array(
              k - 2,
            )
              .fill(m)
              .join("\\times ")}=${heads}$가지이다`;
      const tail =
        k === 3
          ? `${a}\\times ${b}\\times ${m}`
          : `${a}\\times ${b}\\times ${G}\\times ${heads}`;
      return {
        branch: k === 3 ? "조장이 없는 조가 하나" : "조장이 없는 조가 둘 이상",
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          `한 조에는 조장이 한 명뿐이므로 A, B가 모두 조장이면 A, B는 서로 다른 조에 들어간다. A가 든 조와 B가 든 조는 그 조장으로 구별되므로 두 조의 차례는 지우지 않는다.`,
          `A와 같은 조가 될 ${many(m - 1)}명을 A, B를 뺀 $${n - 2}$명 가운데에서 고르는 경우는 $${cWays(n - 2, m - 1)}$가지이고, B와 같은 조가 될 ${many(m - 1)}명을 남은 $${n - m - 1}$명 가운데에서 고르는 경우는 $${cWays(n - m - 1, m - 1)}$가지이다.`,
          `${restT}.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${tail}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              v / 2,
              `A가 든 조와 B가 든 조를 바꾼 것을 같은 경우로 보아 $${v}\\div 2=${v / 2}$로 구했다.`,
            ],
            [
              v / heads,
              `A, B가 들지 않은 조의 조장을 고르는 경우를 곱하지 않아 $${v}\\div ${heads}=${v / heads}$로 구했다.`,
            ],
            [
              v / (k * (k - 1)),
              k === 3
                ? `조장이 정해진 A, B의 조까지 이름 없는 조로 보아 세 조의 차례를 모두 지워 $${v}\\div 3!=${v / 6}$으로 구했다.`
                : `조장이 정해진 A, B의 조까지 이름 없는 조로 보아, 남은 조끼리의 차례 $${k - 2}!$ 대신 $${k}$개 조의 차례 $${k}!$까지 지워 $${v}\\div (${k}\\times ${k - 1})=${v / (k * (k - 1))}$로 구했다.`,
            ],
            [
              v / (2 * heads),
              `A의 조와 B의 조를 바꾼 것을 같은 경우로 보고, 남은 조의 조장도 고르지 않아 $${v}\\div (2\\times ${heads})=${v / (2 * heads)}$로 구했다.`,
            ],
            [
              W * m ** k,
              `A, B에 대한 조건을 쓰지 않고 조로 나누어 조장을 정하는 모든 경우 $${W}\\times ${m ** k}=${W * m ** k}$를 골랐다.`,
            ],
            [
              C(n - 2, m - 1) ** 2 * G * heads,
              `B와 같은 조가 될 학생도 A, B를 뺀 $${n - 2}$명에서 다시 골라 $${a}\\times ${a}${k === 3 ? "" : `\\times ${G}`}\\times ${heads}=${C(n - 2, m - 1) ** 2 * G * heads}$로 구했다.`,
            ],
            [
              v * 2,
              `A, B가 이미 서로 다른 조의 조장인데 두 사람이 조를 맡는 차례 $2$를 더 곱해 $${v}\\times 2=${v * 2}$로 구했다.`,
            ],
            [
              W * heads,
              `A, B가 서로 다른 조에 든다는 것을 따지지 않고 조로 나누는 모든 경우 $${W}$가지에 나머지 조장을 고르는 $${heads}$가지만 곱해 $${W * heads}$로 구했다.`,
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
        N === M * K && M >= 2 && K >= 3 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      // 이름 없는 조: 남은 사람 가운데 맨 앞의 사람과 같은 조가 될 사람을 차례로 고른다.
      const blocks = (items: readonly string[]): string[][][] => {
        if (!items.length) return [[]];
        const [first, ...rest] = items;
        return picks(rest, M - 1).flatMap((g) =>
          blocks(rest.filter((x) => !g.includes(x))).map((r) => [
            [first, ...g],
            ...r,
          ]),
        );
      };
      // A = p1, B = p2. 조마다 조장을 한 명씩 고른 것 가운데 A, B가 모두 조장인 것을 센다.
      let total = 0;
      for (const g of blocks(people(N)))
        for (const heads of tuples(g))
          if (heads.includes("p1") && heads.includes("p2")) total++;
      return res(total);
    },
  }),
  spec({
    key: "events-for-players-apart",
    format: "객관식",
    difficulty: "심화하",
    title:
      "서로 다른 종목에 나누어 출전할 때 두 선수는 따로, 두 선수는 함께 나가기",
    ability: "reasoning",
    plan: "D, E가 나갈 종목을 고르고, 그 종목에 A나 B가 함께 나가는지로 경우를 나눈 뒤, 경우마다 남은 선수를 나머지 종목에 나눈다.",
    why: "A, B가 함께 D, E의 종목에 갈 수는 없음을 읽고 D, E의 종목에 누가 함께 가는지로 경우를 나누며, A, B가 모두 다른 종목에 갈 때는 A, B가 같은 종목인 경우를 걸러야 한다는 것을 판단해야 한다.",
    concepts: [3, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `선수 A, B, D, E를 포함한 선수 $@$명을 $@$명씩 나누어 서로 다른 종목 $@$개에 한 조씩 출전시킬 때, A와 B는 서로 다른 종목에 출전하고 D와 E는 같은 종목에 출전하는 경우의 수는?`,
    args: [
      [9, 3, 3, 5],
      [12, 4, 3, 4],
      [12, 3, 4, 3],
      [10, 5, 2, 2],
      [8, 4, 2, 1],
    ] as [n: number, m: number, k: number, at: At][],
    make(n: number, m: number, k: number, at: At) {
      /** 남은 n-m명을 나머지 k-1개 종목에 나누는 경우 */
      const W = prodC(same(m, k - 1));
      const WT = k === 2 ? "" : `${prodCT(same(m, k - 1))}=${W}`;
      /** D, E의 종목에 A(또는 B)가 함께 나가는 경우 */
      const c1 = C(n - 4, m - 3);
      const x = c1 * W;
      /** D, E의 종목에 A도 B도 없을 때: 남은 종목에서 A, B가 같은 종목인 경우를 뺀다. */
      const c2 = C(n - 4, m - 2);
      const ABr =
        k === 2 ? W : (k - 1) * C(n - m - 2, m - 2) * prodC(same(m, k - 2));
      const y = c2 * (W - ABr);
      const v = k * (2 * x + y);
      const fill1 =
        m === 3
          ? `그 종목은 D, E, A로 채워지고`
          : `그 종목의 나머지 ${many(m - 3)}명을 A, B, D, E가 아닌 $${n - 4}$명 가운데에서 고르는 $${cWays(n - 4, m - 3)}$가지이고`;
      const rest1 =
        k === 2
          ? `남은 $${m}$명은 나머지 한 종목에 나간다`
          : `남은 $${n - m}$명을 나머지 $${k - 1}$개 종목에 $${m}$명씩 나누는 경우는 종목마다 차례로 골라 $${WT}$가지이다`;
      const mateT = m === 3 ? `${n - m - 2}` : cT(n - m - 2, m - 2);
      const ABrT =
        k === 3
          ? `그 종목을 고르고 함께 나갈 ${many(m - 2)}명을 고르는 $2\\times ${mateT}=${ABr}$가지`
          : `그 종목을 고르고 함께 나갈 ${many(m - 2)}명을 고른 뒤 남은 $${n - 2 * m}$명을 나머지 $${k - 2}$개 종목에 나누는 $${k - 1}\\times ${mateT}\\times ${prodCT(same(m, k - 2))}=${ABr}$가지`;
      const xT = k === 2 || c1 === 1 ? `${x}` : `${c1}\\times ${W}=${x}`;
      return {
        branch: k === 2 ? "종목 두 개" : "종목 세 개 이상",
        ...(k === 2 && {
          why: "A, B가 함께 D, E의 종목에 갈 수는 없음을 읽고 D, E의 종목에 누가 함께 가는지로 경우를 나누며, 종목이 두 개뿐이라 A, B가 모두 D, E와 다른 종목에 가는 경우는 없다는 것을 판단해야 한다.",
        }),
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          `D, E가 함께 나갈 종목을 고르는 경우는 $${k}$가지이다. 그 종목에 A나 B가 함께 나가는지로 경우를 나눈다. A와 B는 서로 다른 종목에 나가므로 둘이 함께 그 종목에 나갈 수는 없다. 종목이 서로 다르므로 조의 차례를 지우지 않는다.`,
          `A가 D, E와 같은 종목에 나가면 ${fill1}, ${rest1}. B는 A와 다른 종목에 나가므로 조건을 만족한다. 이 경우는 $${xT}$가지이고, B가 D, E와 같은 종목에 나가는 경우도 같은 방법으로 $${x}$가지이다.`,
          k === 2
            ? `A, B가 모두 D, E와 다른 종목에 나가면 남은 한 종목에 A, B가 함께 나가게 되므로 이런 경우는 없다.`
            : `A, B가 모두 D, E와 다른 종목에 나가면, 그 종목의 나머지 ${many(m - 2)}명을 A, B, D, E가 아닌 $${n - 4}$명 가운데에서 고르는 $${cWays(n - 4, m - 2)}$가지이다. 남은 $${n - m}$명을 나머지 $${k - 1}$개 종목에 나누는 $${W}$가지 가운데 A, B가 같은 종목에 나가는 경우는 ${ABrT}이므로, 이 경우는 $${c2}\\times (${W}-${ABr})=${y}$가지이다.`,
          k === 2
            ? `따라서 구하는 경우의 수는 $${k}\\times (${x}+${x})=${v}$이다.`
            : `따라서 구하는 경우의 수는 $${k}\\times (${x}+${x}+${y})=${v}$이다.`,
        ],
        wrong: placed(
          v,
          strict(v, [
            [
              k * (x + y),
              `B가 D, E와 같은 종목에 나가는 경우를 빠뜨려 $${k}\\times ${y === 0 ? x : `(${x}+${y})`}=${k * (x + y)}$로 구했다.`,
            ],
            [
              2 * x + y,
              `D, E가 나갈 종목을 고르는 $${k}$가지를 곱하지 않아 $${k === 2 ? `${x}+${x}` : `${x}+${x}+${y}`}=${2 * x + y}$로 구했다.`,
            ],
            ...(k === 2
              ? []
              : [
                  [
                    k * y,
                    `A나 B가 D, E와 같은 종목에 나가는 경우를 빠뜨려 $${k}\\times ${y}=${k * y}$로 구했다.`,
                  ] as const,
                  [
                    k * (2 * x + c2 * W),
                    `A, B가 모두 D, E와 다른 종목일 때 A, B가 같은 종목에 나가는 경우를 빼지 않아 $${k}\\times (${x}+${x}+${c2 * W})=${k * (2 * x + c2 * W)}$로 구했다.`,
                  ] as const,
                ]),
            [
              k * C(n - 2, m - 2) * W,
              `A와 B에 대한 조건을 쓰지 않고 D, E가 같은 종목에 나가는 경우 $${k}\\times ${cT(n - 2, m - 2)}${k === 2 ? "" : `\\times ${W}`}=${k * C(n - 2, m - 2) * W}$를 골랐다.`,
            ],
            [
              v / fact(k),
              `종목이 서로 다른데도 조의 차례를 지워 $${v}\\div ${k}!=${v / fact(k)}$로 구했다.`,
            ],
            [
              v * 2,
              `D와 E를 같은 종목에 넣는 차례까지 구별해 $${v}\\times 2=${2 * v}$로 구했다.`,
            ],
            [
              prodC(same(m, k)) - k * C(n - 2, m - 2) * W,
              `D, E에 대한 조건을 쓰지 않고 A, B가 서로 다른 종목에 나가는 경우 $${prodC(same(m, k))}-${k}\\times ${C(n - 2, m - 2)}${k === 2 ? "" : `\\times ${W}`}=${prodC(same(m, k)) - k * C(n - 2, m - 2) * W}$를 골랐다.`,
            ],
            ...(m > 3
              ? [
                  [
                    k * (2 * C(n - 3, m - 3) * W + y),
                    `A가 D, E와 같은 종목에 나갈 때 그 종목의 나머지를 B까지 넣은 $${n - 3}$명에서 골라 $${k}\\times (${C(n - 3, m - 3) * W}+${C(n - 3, m - 3) * W}${k === 2 ? "" : `+${y}`})=${k * (2 * C(n - 3, m - 3) * W + y)}$로 구했다.`,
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
      need(
        N === M * K && M >= 3 && K >= 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      // A = p1, B = p2, D = p3, E = p4. A와 B는 다른 종목, D와 E는 같은 종목인 출전 방법을 센다.
      return res(
        count(
          splits(people(N), same(M, K)),
          (g) =>
            g.every((x) => !(x.includes("p1") && x.includes("p2"))) &&
            g.some((x) => x.includes("p3") && x.includes("p4")),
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
    plan: "상자마다 넣는 공의 개수를 나누는 방법을 큰 것부터 빠짐없이 찾고, 방법마다 개수가 같은 묶음만 차례를 지워 센 뒤 더한다.",
    why: "똑같은 상자는 이름 없는 묶음이라는 것과, 개수를 나누는 방법에 따라 지울 차례가 달라진다는 것을 판단해야 한다.",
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
          `상자가 똑같으므로 상자마다 넣는 공의 개수를 큰 것부터 쓴 세 수로 경우를 나눈다. 세 수는 ${pats.map(sizeT).join(", ")}이고, 세 수가 다르면 공을 나눈 방법도 다르므로 겹치지 않는다.`,
          `세 수마다 공을 그 개수의 묶음으로 나누는 경우는 ${pats.map((p) => `${sizeT(p)}이면 $${groupT(p)}$가지`).join(", ")}이다. 개수가 같은 묶음끼리는 서로 구별되지 않으므로 그 차례로 나누었다.`,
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
    plan: "받는 개수를 나누는 방법으로 경우를 나누어 이름 없는 묶음으로 나누는 경우를 모두 세고, 묶음을 학생에게 나누어 주는 차례를 곱한다.",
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
              `개수가 같은 묶음의 차례를 지우지 않아 묶음으로 나누는 경우를 $${sumT(named)}$가지로 보고, 학생에게 주는 $${k}!=${fact(k)}$을 곱해 $${S2}\\times ${fact(k)}=${S2 * fact(k)}$로 구했다.`,
              S2 * fact(k),
            ]
          : [
              `한 묶음에 넣을 사탕을 $1$개부터 $${n - 1}$개까지 모두 골라 더한 $${2 * S}$가지를 묶음으로 나누는 경우로 보고, 학생에게 주는 $2!=2$를 또 곱해 $${4 * S}$로 구했다.`,
              4 * S,
            ];
      /**
       * 학생마다 받을 개수를 먼저 정하는 풀이: 같은 개수를 받을 학생을 조합으로 고르는 경우 × 학생 차례로
       * 사탕을 고르는 경우. 같은 것이 있는 순열의 공식(k!÷(2!×2!))은 쓰지 않는다.
       */
      const who = (p: readonly number[]) => {
        const vals = [...new Set(p)].sort((x, y) => y - x);
        let rem = p.length;
        let w = 1;
        const said: string[] = [];
        for (const x of vals.slice(0, -1)) {
          const r = p.filter((y) => y === x).length;
          said.push(
            r === 1
              ? `$${x}$개를 받을 학생을 고르는 $${rem}$가지`
              : `$${x}$개씩 받을 학생 $${r}$명을 고르는 $${cT(rem, r)}=${C(rem, r)}$가지`,
          );
          w *= C(rem, r);
          rem -= r;
        }
        need(w === fact(k) / repeatDiv(p), "받을 학생을 고른 값이 다릅니다.");
        return {
          w,
          text: said.length > 1 ? `${said.join("와 ")}로 $${w}$가지` : said[0],
        };
      };
      /** 개수를 나누는 방법이 하나뿐일 때. «…이면, …이면» 이 겹치지 않게 쓴다. */
      const onlyOne = (p: readonly number[]) => {
        const big = p.filter((x) => x > 1);
        return big.length === 1
          ? `한 명만 $${big[0]}$개를 받으므로 그 학생을 고르는 $${p.length}$가지마다 학생 차례로 사탕을 고르는 $${prodCT(p)}=${prodC(p)}$가지`
          : `개수를 나누는 방법은 ${sizeT(p)}뿐이므로 ${who(p).text}마다 학생 차례로 사탕을 고르는 $${prodCT(p)}=${prodC(p)}$가지`;
      };
      const own = pats.map((p) => who(p).w * prodC(p));
      need(own.reduce((s, x) => s + x, 0) === v, "학생부터 센 값이 다릅니다.");
      /** 학생 두 명: 한 학생이 받을 사탕을 바로 고르는 풀이 */
      const direct = range(1, n - 1).map((j) => C(n, j));
      if (k === 2)
        need(
          direct.reduce((s, x) => s + x, 0) === v,
          "바로 고른 값이 다릅니다.",
        );
      const alt1 =
        k === 2
          ? startOf(
              `사탕마다 받을 학생을 고르는 방법이면, 곱의 법칙에 의하여 $2^{${n}}=${2 ** n}$가지이다. 한 학생이 받을 사탕을 바로 고르는 방법이면, 그 학생이 받는 개수는 $1$개부터 $${n - 1}$개까지이고 다른 학생은 나머지를 받으므로 개수마다 $${range(
                1,
                n - 1,
              )
                .map((j) => cT(n, j))
                .join(", ")}$가지이다.`,
              2 ** n,
            )
          : startOf(
              `학생마다 받을 사탕의 개수를 먼저 정하는 방법에서는, ${
                pats.length === 1
                  ? onlyOne(pats[0])
                  : pats
                      .map(
                        (p) =>
                          `${sizeT(p)}이면 ${who(p).text}마다 학생 차례로 사탕을 고르는 $${prodCT(p)}=${prodC(p)}$가지`,
                      )
                      .join(", ")
              }이다.${k === 3 ? ` 사탕마다 받을 학생을 고르는 방법이면, 곱의 법칙에 의하여 $3^{${n}}=${3 ** n}$가지이다.` : ""}`,
              own[0],
            );
      /** 학생 세 명: 전체에서 사탕을 받지 못한 학생이 있는 경우를 빼는 풀이 */
      const none2 = 3 * (2 ** n - 2);
      if (k === 3) need(3 ** n - 3 - none2 === v, "전체에서 뺀 값이 다릅니다.");
      const alt2 =
        k === 2
          ? `사탕마다 받을 학생을 고른 방법이면, 한 학생이 사탕을 모두 받는 $2$가지를 빼어 $2^{${n}}-2=${v}$이다. 한 학생이 받을 사탕을 바로 고른 방법이면 $${direct.join("+")}=${v}$이다.`
          : `학생마다 개수를 먼저 정한 방법이면, ${pats.length === 1 ? `$${who(pats[0]).w}\\times ${prodC(pats[0])}=${v}$이다.` : `$${pats.map((p) => `${who(p).w}\\times ${prodC(p)}`).join("+")}=${v}$이다.`}${k === 3 ? ` 사탕마다 받을 학생을 고른 방법이면, 한 명만 사탕을 받는 $3$가지와, 두 명만 받는 경우는 그 두 명을 고르는 $3$가지마다 $2^{${n}}-2=${2 ** n - 2}$가지로 $3\\times ${2 ** n - 2}=${none2}$가지를 빼어 $${3 ** n}-3-${none2}=${v}$이다.` : ""}`;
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
            `개수를 나누는 방법으로 경우를 나누었으나 묶음으로 나누는 경우의 수를 잘못 셌다.`,
            alt1,
            errT as [string, number],
            S,
          ),
          row(
            `학생은 서로 다르므로 $${k}$개의 묶음을 $${k}$명에게 한 묶음씩 주는 $${k}!=${fact(k)}$가지를 곱해 $${S}\\times ${fact(k)}=${v}$이다.`,
            `묶음을 학생에게 나누어 주는 단계를 썼으나 그 경우의 수를 잘못 셌다.`,
            [alt2, v],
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
      [3, 5],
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
            startOf(
              `남은 $${2 * b}$명을 나눌 때 그 가운데 한 명과 같은 조가 될 $${b - 1}$명을 고르는 $${cT(2 * b - 1, b - 1)}=${two}$가지로 세어도 $${C(n - 2, a - 2)}\\times ${two}=${case1}$가지이다. $${b}$명인 두 조를 첫째, 둘째로 구별해 센 뒤 끝에 $2$로 나누는 방법이면, 이 경우는 $${C(n - 2, a - 2)}\\times ${cT(2 * b, b)}=${2 * case1}$가지이다.`,
              2 * case1,
            ),
            [
              `A, B가 든 조의 나머지를 A, B를 빼지 않은 $${n}$명에서 골라 $${cT(n, a - 2)}\\times ${two}=${C(n, a - 2) * two}$가지로 보고, A, B가 $${b}$명인 조에 드는 $${case2}$가지를 더해 $${C(n, a - 2) * two}+${case2}=${C(n, a - 2) * two + case2}$로 구했다.`,
              C(n, a - 2) * two + case2,
            ],
            case1,
          ),
          row(
            `A, B가 $${b}$명인 조에 들어가면 그 조는 A, B로 다른 $${b}$명인 조와 구별된다. 그 조의 나머지 ${many(b - 2)}명을 고르는 $${cWays(n - 2, b - 2)}$가지, 남은 $${n - b}$명 가운데 $${a}$명인 조를 고르는 $${cEq(n - b, a)}$가지이므로 $${C(n - 2, b - 2)}\\times ${other}=${case2}$가지이다. 따라서 $${case1}+${case2}=${v}$이다.`,
            `A, B가 $${b}$명인 조에 들어가는 경우를 세려 했으나 경우의 수를 잘못 셌다.`,
            [
              `남은 $${n - b}$명 가운데 다른 $${b}$명인 조를 먼저 고르는 $${cT(n - b, b)}=${other}$가지로 세어도 같으므로 $${case1}+${case2}=${v}$이다. 두 조를 구별해 센 방법이면, A, B가 첫째와 둘째 $${b}$명인 조에 들어가는 경우가 $${case2}$가지씩이므로 $${2 * case1}+${case2}\\times 2=${2 * v}$가지이고, 두 조를 바꾼 것이 두 번씩 세어졌으므로 $${2 * v}\\div 2=${v}$이다.`,
              v,
            ],
            [
              `$${b}$명인 두 조를 구별해 센 $${2 * case1}+${case2}\\times 2=${2 * v}$를 끝까지 $2$로 나누지 않았다.`,
              2 * v,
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
                .join("+")}=${range(t, n - t)
                .map((k) => C(n, k))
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
    title:
      "카드를 두 장씩 묶을 때 합이 홀수인 묶음이나 짝수인 묶음이 정확히 두 개",
    ability: "reasoning",
    plan: "합이 홀수인 묶음은 홀수 카드와 짝수 카드 한 장씩, 합이 짝수인 묶음은 홀수끼리나 짝수끼리이므로, 남는 홀수 카드와 짝수 카드의 장수로 묶음의 구성을 정한 뒤 단계마다 센다.",
    why: "«정확히 두 개»에서 나머지 묶음의 구성을 끌어내고, 합이 짝수인 두 묶음이 홀수끼리 하나 · 짝수끼리 하나일 수밖에 없음을 장수로 밝혀야 한다.",
    concepts: [2, 1],
    pre: [FACTORIAL, PRODUCT_RULE],
    prompt: [
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드를 두 장씩 짝을 지어 묶을 때, 두 수의 합이 홀수인 묶음이 정확히 두 개인 경우의 수는?`,
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드를 두 장씩 짝을 지어 묶을 때, 두 수의 합이 짝수인 묶음이 정확히 두 개인 경우의 수는?`,
    ],
    args: [
      [8, false, 2],
      [12, false, 1],
      [6, true, 3],
      [10, true, 4],
      [12, true, 5],
    ] as [n: number, even: boolean, at: At][],
    make(n: number, even: boolean, at: At) {
      const h = n / 2;
      const all = pairWays(n);
      const pick = C(h, 2);
      /** 합이 홀수인 묶음이 정확히 j개인 경우의 수 */
      const mixed = (j: number) =>
        (h - j) % 2 || j > h
          ? 0
          : C(h, j) * C(h, j) * fact(j) * pairWays(h - j) * pairWays(h - j);
      // 묶음은 모두 h개이므로 합이 짝수인 묶음이 두 개이면 합이 홀수인 묶음은 h-2개이다.
      const v = even ? mixed(h - 2) : mixed(2);
      need(
        even
          ? v === pick * pick * fact(h - 2)
          : v === pick * pick * 2 * pairWays(h - 2) ** 2,
        "단계마다 센 값이 다릅니다.",
      );
      const rest = pairWays(h - 2);
      const named = prodC(same(2, (h - 2) / 2));
      const restT =
        h - 2 === 2
          ? `남은 홀수 카드 $2$장은 한 묶음이 되고, 짝수 카드도 같다`
          : `남은 홀수 카드 $${h - 2}$장을 두 장씩 묶는 경우는 묶음에 이름이 없으므로 $${prodCT(same(2, (h - 2) / 2))}\\div ${(h - 2) / 2}!=${rest}$가지이고, 짝수 카드도 같은 방법으로 $${rest}$가지이다`;
      const atLeast = range(0, h)
        .filter((j) => (even ? h - j >= 2 : j >= 2))
        .reduce((s, j) => s + mixed(j), 0);
      return {
        form: even ? 1 : 0,
        branch: even ? "합이 짝수인 묶음이 두 개" : "합이 홀수인 묶음이 두 개",
        slots: [n],
        answer: `$${v}$`,
        steps: even
          ? [
              `홀수 카드와 짝수 카드는 $${h}$장씩이다. 합이 짝수인 묶음은 홀수끼리이거나 짝수끼리이고, 나머지 묶음은 홀수 카드와 짝수 카드 한 장씩으로 이루어진다.`,
              `홀수끼리인 묶음이 $a$개, 짝수끼리인 묶음이 $b$개이면 한 장씩 묶이는 홀수 카드 $${h}-2a$장과 짝수 카드 $${h}-2b$장의 장수가 같아야 하므로 $a=b$이다. 따라서 합이 짝수인 두 묶음은 홀수끼리 하나, 짝수끼리 하나이다.`,
              `홀수끼리 묶일 두 장을 고르는 경우는 $${cEq(h, 2)}$가지, 짝수끼리 묶일 두 장을 고르는 경우도 $${pick}$가지이다.`,
              h - 2 === 1
                ? `남은 홀수 카드 한 장과 짝수 카드 한 장은 한 묶음이 된다. 따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${pick}\\times ${pick}=${v}$이다.`
                : `남은 홀수 카드 $${h - 2}$장은 짝수 카드와 한 장씩 묶이고, 묶음은 그 안의 홀수 카드로 구별되므로 작은 홀수 카드부터 차례로 짝수 카드를 고르는 $${h - 2}!=${fact(h - 2)}$가지이다. 따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${pick}\\times ${pick}\\times ${fact(h - 2)}=${v}$이다.`,
            ]
          : [
              `홀수 카드와 짝수 카드는 $${h}$장씩이다. 합이 홀수인 묶음은 홀수 카드 한 장과 짝수 카드 한 장으로 이루어지므로, 그런 묶음이 두 개이면 남은 홀수 카드 $${h - 2}$장은 홀수 카드끼리, 짝수 카드 $${h - 2}$장은 짝수 카드끼리 묶인다.`,
              `합이 홀수인 묶음에 들 홀수 카드 $2$장을 고르는 경우는 $${cEq(h, 2)}$가지, 짝수 카드 $2$장을 고르는 경우도 $${pick}$가지이다. 고른 네 장을 홀수 카드와 짝수 카드 한 장씩 두 묶음으로 짓는 경우는 작은 홀수 카드의 짝을 고르는 $2$가지이다.`,
              `${restT}.`,
              `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${rest > 1 ? `${pick}\\times ${pick}\\times 2\\times ${rest}\\times ${rest}` : `${pick}\\times ${pick}\\times 2`}=${v}$이다.`,
            ],
        wrong: placed(
          v,
          strict(
            v,
            even
              ? [
                  [
                    pick * fact(h - 2),
                    `짝수끼리 묶일 두 장을 고르는 경우를 빠뜨려 $${pick}\\times ${fact(h - 2)}=${pick * fact(h - 2)}$로 구했다.`,
                  ],
                  ...(h - 2 > 1
                    ? [
                        [
                          pick * pick,
                          `남은 홀수 카드와 짝수 카드를 한 장씩 묶는 경우를 곱하지 않아 $${pick}\\times ${pick}=${pick * pick}$으로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    2 * pick * fact(h - 2),
                    `홀수끼리 두 장을 고르는 경우와 짝수끼리 두 장을 고르는 경우를 곱하지 않고 더해 $(${pick}+${pick})\\times ${fact(h - 2)}=${2 * pick * fact(h - 2)}$로 구했다.`,
                  ],
                  ...(mixed(2) && mixed(2) !== v
                    ? [
                        [
                          mixed(2),
                          `구하는 것과 반대로 합이 홀수인 묶음이 정확히 두 개인 경우 $${mixed(2)}$를 골랐다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    v * 2,
                    `홀수끼리인 묶음과 짝수끼리인 묶음을 바꾸는 $2$를 더 곱해 $${v}\\times 2=${v * 2}$로 구했다.`,
                  ],
                  [
                    all,
                    `합에 대한 조건을 쓰지 않고 카드 $${n}$장을 두 장씩 묶는 경우 $${all}$을 골랐다.`,
                  ],
                  ...(atLeast !== v
                    ? [
                        [
                          atLeast,
                          `«정확히 두 개»를 «두 개 이상»으로 읽어 합이 짝수인 묶음이 네 개 이상인 경우까지 더해 $${atLeast}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  ...(h - 2 > 1
                    ? [
                        [
                          pick * pick * fact(h - 2) ** 2,
                          `남은 홀수 카드와 짝수 카드를 각각 한 줄로 늘어놓아 $${pick}\\times ${pick}\\times ${h - 2}!\\times ${h - 2}!=${pick * pick * fact(h - 2) ** 2}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                ]
              : [
                  [
                    v / 2,
                    `고른 네 장으로 두 묶음을 짓는 $2$가지를 곱하지 않아 $${v}\\div 2=${v / 2}$로 구했다.`,
                  ],
                  [
                    v / pick,
                    `짝수 카드 $2$장을 고르는 경우를 빠뜨려 $${v}\\div ${pick}=${v / pick}$로 구했다.`,
                  ],
                  ...(rest > 1
                    ? [
                        [
                          pick * pick * 2,
                          `남은 카드를 홀수끼리, 짝수끼리 묶는 경우를 곱하지 않아 $${pick}\\times ${pick}\\times 2=${pick * pick * 2}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
                  [
                    all,
                    `합에 대한 조건을 쓰지 않고 카드 $${n}$장을 두 장씩 묶는 경우 $${all}$을 골랐다.`,
                  ],
                  [
                    atLeast,
                    `«정확히 두 개»를 «두 개 이상»으로 읽어 합이 홀수인 묶음이 네 개 이상인 경우까지 더해 $${atLeast}$로 구했다.`,
                  ],
                  [
                    v * 2,
                    `합이 홀수인 두 묶음을 서로 바꾼 것을 다르게 세어 $${v}\\times 2=${v * 2}$로 구했다.`,
                  ],
                  ...(rest > 1
                    ? [
                        [
                          pick * pick * 2 * named * named,
                          `남은 카드를 두 장씩 묶을 때 묶음의 차례를 지우지 않아 $${pick}\\times ${pick}\\times 2\\times ${named}\\times ${named}=${pick * pick * 2 * named * named}$로 구했다.`,
                        ] as const,
                      ]
                    : []),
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
      // 합이 홀수(form 0) 또는 짝수(form 1)인 묶음이 정확히 두 개인 것을 센다.
      const want = form === 1 ? 0 : 1;
      return res(
        count(
          pairings(range(1, N)),
          (p) => p.filter(([a, b]) => (a + b) % 2 === want).length === 2,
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
          : `A, B가 든 조${pair ? "와 D, E가 든 조는" : "는"} 그 학생으로 다른 조와 구별되므로 차례를 지우지 않는다. ${pair ? "" : "D를 포함한 "}남은 $${n - (pair ? 2 : 1) * m}$명을 $${m}$명씩 $${restK}$개의 조로 나눌 때에만 차례를 지워 $${prodCT(same(m, restK))}\\div ${restK}!=${rest}$가지이다.`;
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
    plan: "조의 인원을 나누는 방법을 큰 것부터 빠짐없이 찾고, 방법마다 인원이 같은 조끼리만 차례를 지워 센 뒤 더한다.",
    why: "조의 수가 정해지지 않아 인원을 나누는 방법을 빠짐없이 찾아야 하고, 방법마다 지울 차례가 다르다는 것을 판단해야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: `학생 $@$명을 두 개 이상의 조로 나눌 때, 모든 조의 인원이 $@$명 이상인 경우의 수를 구하시오.`,
    args: [
      [6, 2],
      [7, 2],
      [11, 3],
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
            ? "인원이 같은 두 조로 나누는 방법이 있음"
            : "인원이 같은 두 조로 나누는 방법이 없음",
        slots: [n, t],
        answer: `$${v}$`,
        steps: [
          `조의 인원을 큰 것부터 쓴 수들로 경우를 나눈다. 조마다 $${t}$명 이상이고 조가 두 개 이상이 되도록 인원을 나누는 방법은 ${pats.map(sizeT).join(", ")}이다.`,
          `방법마다 ${pats.map((p) => `${sizeT(p)}이면 $${groupT(p)}$가지`).join(", ")}이다. 인원이 같은 조끼리는 서로 구별되지 않으므로 그 차례로 나누었다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([n, t]) {
      fresh();
      const [N, T] = [n, t].map(int);
      need(N >= 2 * T && T >= 2 && N <= 11, "조건이 알맞지 않습니다.");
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
          ? `두 쪽은 모양이 같아 서로 구별되지 않으므로 A가 든 쪽을 기준으로 한 번만 센다. ${caseT(a)}이다. 따라서 나누는 경우는 $${H}$가지이다.`
          : `두 쪽은 모양이 달라 서로 구별되므로 A가 어느 쪽에 들어가는지로 나눈다. ${caseT(a)}이고, ${caseT(b)}이다. 따라서 나누는 경우는 $${side(a)}+${side(b)}=${H}$가지이다.`;
      /** 전체에서 빼는 풀이: 모든 대진표에서 A, B가 같은 쪽에 든 대진표를 뺀다. */
      const allSplit = l === r ? C(n, a) / 2 : C(n, a);
      const T = allSplit * w;
      const sides = (l === r ? [a] : [a, b]).filter((s) => s >= 2);
      const S0 = sides.reduce((s, x) => s + C(n - 2, x - 2), 0);
      need(allSplit - S0 === H, "빼는 풀이의 값이 다릅니다.");
      const sameT = (s: number) =>
        s === 2
          ? `$2$개 팀의 쪽에 함께 들면 한 가지`
          : `$${s}$개 팀의 쪽에 함께 들면 나머지 ${s === 3 ? "한 " : `$${s - 2}$개 `}팀을 고르는 $${s === 3 ? `${n - 2}` : `${cT(n - 2, s - 2)}=${C(n - 2, s - 2)}`}$가지`;
      const allT =
        l === r
          ? `${cT(n, a)}\\div 2=${allSplit}`
          : a === n - 1 || b === n - 1
            ? `${n}`
            : `${cT(n, Math.min(a, b))}=${allSplit}`;
      const away1 = ` 전체에서 빼는 방법이면, 결승에서 맞붙는 두 쪽에 팀을 나누는 경우는 모두 $${allT}$가지이고, 쪽마다 팀을 넣는 방법을 곱한 대진표는 모두 $${allSplit}\\times ${w}=${T}$가지이다.`;
      const away2 = ` 전체에서 빼는 방법이면, A와 B가 같은 쪽에 드는 경우는 ${sides.length > 1 ? `${sides.map(sameT).join(", ")}이므로 $${sides.map((s) => C(n - 2, s - 2)).join("+")}=${S0}$가지이고` : `${sameT(sides[0])}이고`}, 쪽마다 팀을 넣는 방법을 곱하면 $${S0}\\times ${w}=${S0 * w}$가지이다. 따라서 $${T}-${S0 * w}=${v}$이다.`;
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
              ? startOf(
                  `두 쪽을 왼쪽, 오른쪽으로 구별해 A가 왼쪽인 경우와 오른쪽인 경우를 모두 세면 $${2 * H}$가지이고, 두 쪽의 좌우를 바꾼 것이 같으므로 $${2 * H}\\div 2=${H}$가지이다. 끝에 $2$로 나누는 방법이면 이 단계는 $${2 * H}$가지이다.${away1}`,
                  T,
                )
              : startOf(
                  `B가 어느 쪽에 들어가는지로 나누어 세어도 두 경우가 $${side(b)}$가지와 $${side(a)}$가지이므로 $${H}$가지이다.${away1}`,
                  T,
                ),
            l === r
              ? [
                  `모양이 같은 두 쪽을 구별해 센 $${2 * H}$가지를 끝까지 $2$로 나누지 않아 $${2 * H}\\times ${w}=${2 * H * w}$로 구했다.`,
                  2 * H * w,
                ]
              : [
                  `A가 $${a}$개 팀이 들어가는 쪽에 들어가는 경우만 세어 $${side(a)}$가지로 보고, 쪽 안의 방법 $${w}$가지를 곱해 $${side(a)}\\times ${w}=${side(a) * w}$로 구했다.`,
                  side(a) * w,
                ],
            H,
          ),
          row(
            `${insideT}이다. 따라서 곱의 법칙에 의하여 $${H}\\times ${w}=${v}$이다.`,
            `쪽마다 팀을 넣는 방법을 곱해야 함은 썼으나 그 경우의 수를 잘못 셌다.`,
            l === r
              ? [
                  `앞에서 왼쪽, 오른쪽을 구별해 센 $${2 * H}$가지에 쪽마다 넣는 방법 $${w}$가지를 곱한 뒤 좌우를 바꾼 것을 지워도 $${2 * H}\\times ${w}\\div 2=${v}$이다.${away2}`,
                  v,
                ]
              : [
                  `B가 든 쪽으로 나눈 두 경우마다 쪽 안의 방법 $${w}$가지를 곱해 더해도 $${side(b)}\\times ${w}+${side(a)}\\times ${w}=${v}$이다.${away2}`,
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
      /** 맞는 풀이가 거치는 값. 흔한 오류의 값이 이것과 같으면 채점자가 가를 수 없다. */
      const good = [boys, 2 * boys, girls, girls / 2, v, 2 * v];
      const one = C(2 * a - 1, a - 1);
      const errs: [number, string][] = [
        [
          P(2 * a, a) / 2,
          `남학생 한 조를 고를 때 차례까지 구별해 $${pT(2 * a, a)}\\div 2=${P(2 * a, a) / 2}$가지로 보고`,
        ],
        [
          one / 2,
          `남학생 한 명을 정해 같은 조가 될 남학생을 고르는 $${cT(2 * a - 1, a - 1)}=${one}$가지를 또 $2$로 나누어 $${one / 2}$가지로 보고`,
        ],
        [
          2 * a,
          `남학생을 $1$명과 $${2 * a - 1}$명으로 나누어 $${2 * a}$가지로 보고`,
        ],
      ];
      const [e, eT] = errs.find(
        ([x]) =>
          Number.isInteger(x) &&
          x !== one &&
          !good.includes(x) &&
          !good.includes(x * girls),
      )!;
      return {
        branch: a > b ? "남학생이 더 많음" : "남학생이 더 적거나 같음",
        slots: [2 * a, 2 * b],
        answer: `$${v}$`,
        steps: [
          `두 조의 남학생 수가 같으므로 조마다 남학생 $${a}$명, 여학생 수도 같으므로 조마다 여학생 $${b}$명이 들어간다.`,
          row(
            `남학생 $${2 * a}$명을 $${a}$명씩 두 조로 나누는 경우는 두 조를 바꾼 것이 같으므로 $${cT(2 * a, a)}\\div 2!=${boys}$가지이다.`,
            `남학생을 두 조로 나누는 단계를 썼으나 경우의 수를 잘못 셌다.`,
            startOf(
              `남학생 한 명을 정해 그 학생과 같은 조가 될 남학생 ${many(a - 1)}명을 고르는 $${cWays(2 * a - 1, a - 1)}$가지로 세어도 $${boys}$가지이다. 두 조를 첫째, 둘째로 구별해 센 뒤 끝에 $2$로 나누는 방법이면, 첫째 조에 들어갈 남학생을 고르는 $${cEq(2 * a, a)}$가지이다. 여학생부터 나누는 방법이면, 이 단계는 ${b === 1 ? `여학생 두 명을 두 조에 한 명씩 나누는 한 가지이다.` : `여학생을 두 조로 나누는 $${cT(2 * b, b)}\\div 2=${girls / 2}$가지이다.`}`,
              2 * boys,
            ),
            [
              `${eT}, 여학생을 넣는 $${girls}$가지를 곱해 $${e}\\times ${girls}=${e * girls}$로 구했다.`,
              e * girls,
            ],
            boys,
          ),
          row(
            `나눈 두 조는 남학생으로 서로 구별되므로, 여학생 $${2 * b}$명 가운데 한 조에 들어갈 $${b}$명을 고르는 $${cWays(2 * b, b)}$가지를 곱해 $${boys}\\times ${girls}=${v}$이다.`,
            `여학생을 두 조에 넣는 단계를 썼으나 경우의 수를 잘못 셌다.`,
            [
              `앞에서 정한 남학생과 같은 조가 될 여학생 ${many(b)}명을 고르는 $${cWays(2 * b, b)}$가지로 세어도 $${boys}\\times ${girls}=${v}$이다. 구별해 센 방법이면, 첫째 조에 들어갈 여학생을 고르는 $${girls}$가지를 곱한 $${2 * boys}\\times ${girls}=${2 * v}$가지에서 두 조를 바꾼 것이 두 번씩 세어졌으므로 $${2 * v}\\div 2=${v}$이다. 여학생부터 나누어도, ${b === 1 ? `여학생 두 명이 서로 다른 조가 되는 한 가지에 남학생을 두 조에 넣는 $${cEq(2 * a, a)}$가지를 곱해 $${v}$이다.` : `여학생을 두 조로 나누는 $${cT(2 * b, b)}\\div 2=${girls / 2}$가지에 여학생으로 구별된 두 조에 남학생을 넣는 $${cEq(2 * a, a)}$가지를 곱해 $${girls / 2}\\times ${2 * boys}=${v}$이다.`}`,
              v,
            ],
            [
              `두 조를 구별해 센 $${2 * boys}\\times ${girls}=${2 * v}$를 끝까지 $2$로 나누지 않았다.`,
              2 * v,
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
