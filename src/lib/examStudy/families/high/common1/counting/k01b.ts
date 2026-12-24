/**
 * HC10301 경우의 수 — 심화하 · 심화중.
 *
 * 경우를 나누는 기준을 먼저 세우고, 나눈 경우가 겹치지 않고 빠짐이 없는 까닭을 적는다.
 * 전체에서 빼어 셀 때는 무엇과 무엇으로 나뉘는지 적는다(«여사건»은 확률의 낱말이라 쓰지 않는다).
 * 순열 · 조합의 수의 기호는 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  count,
  fresh,
  int,
  lines,
  naturals,
  need,
  range,
  readStreets,
  readTowns,
  tuples,
  walks,
} from "./check";
import {
  gridFigure,
  placed,
  prodT,
  row,
  sumT,
  timesT,
  townFigure,
  type At,
  type Town,
} from "./kit";
import type { Pt } from "../../plot";
import {
  ADD_OR_TIMES,
  AND_RULE,
  DISCRIMINANT,
  DIVISORS,
  FACTORIZE,
  HOW,
  LINEAR,
  OR_RULE,
  OVERLAP,
} from "./names";

const DICE = range(1, 6);
const powList = (b: number, n: number) =>
  timesT(Array.from({ length: n }, () => b));
/** `3\times 3\times 3=27` */
const powT = (b: number, n: number) => `${powList(b, n)}=${b ** n}`;
const smallPrimes = (m: number) => [2, 3, 5].filter((p) => m % p === 0);

/* ── 바둑판 길: 교차로마다 가장 짧은 길의 수를 더해 나간다 ── */
type Step = readonly [Pt, Pt];
const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
const cut = (missing: readonly Step[], a: Pt, b: Pt) =>
  missing.some(
    ([p, q]) => (same(p, a) && same(q, b)) || (same(p, b) && same(q, a)),
  );
/** from에서 각 교차로까지 오른쪽 · 위쪽으로만 가는 길의 수(to까지의 직사각형 안) */
function table(
  from: Pt,
  to: Pt,
  missing: readonly Step[],
  blocked: readonly Pt[] = [],
) {
  const t: number[][] = [];
  for (let y = from[1]; y <= to[1]; y++) {
    const r: number[] = [];
    for (let x = from[0]; x <= to[0]; x++) {
      if (x === from[0] && y === from[1]) r.push(1);
      else if (blocked.some((p) => same(p, [x, y]))) r.push(0);
      else {
        const left =
          x > from[0] && !cut(missing, [x - 1, y], [x, y])
            ? r[x - from[0] - 1]
            : 0;
        const down =
          y > from[1] && !cut(missing, [x, y - 1], [x, y])
            ? t[y - from[1] - 1][x - from[0]]
            : 0;
        r.push(left + down);
      }
    }
    t.push(r);
  }
  return t;
}
const corner = (t: number[][]) => t[t.length - 1][t[0].length - 1];
const tableT = (t: number[][]) =>
  t
    .map(
      (r, i) =>
        `${["첫째", "둘째", "셋째", "넷째", "다섯째"][i]} 줄은 $${r.join(", ")}$`,
    )
    .join(", ");

export const k01b: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "dice-product-multiple-of-two-primes",
    format: "객관식",
    difficulty: "심화하",
    title: "주사위 눈의 곱이 두 소수의 곱의 배수인 경우",
    ability: "reasoning",
    plan: "곱이 두 소수의 곱의 배수가 아닌 경우를 두 소수 가운데 하나의 배수인 눈이 하나도 없는 경우로 바꾸고, 겹친 경우를 다시 더해 전체에서 뺀다.",
    why: "배수 조건을 눈의 조건으로 바꾸는 판단과 겹친 경우를 맞추는 판단이 함께 필요하다.",
    concepts: [1, 2],
    pre: [OVERLAP, AND_RULE, FACTORIZE],
    prompt: `서로 다른 주사위 $@$개를 동시에 던질 때, 나오는 눈의 수의 곱이 $@$의 배수인 경우의 수는?`,
    args: [
      [3, 15, 1],
      [2, 6, 2],
      [3, 10, 3],
      [3, 6, 4],
      [4, 6, 5],
    ] as [n: number, m: number, at: At][],
    make(n: number, m: number, at: At) {
      const [a, b] = smallPrimes(m);
      need(a * b === m, "두 소수의 곱이 아닙니다.");
      const notA = DICE.filter((x) => x % a);
      const notB = DICE.filter((x) => x % b);
      const neither = DICE.filter((x) => x % a && x % b);
      const total = 6 ** n;
      const [nA, nB, nN] = [
        notA.length ** n,
        notB.length ** n,
        neither.length ** n,
      ];
      const v = total - nA - nB + nN;
      const all = tuples(DICE.map(() => DICE).slice(0, n));
      const prod = (t: readonly number[]) => t.reduce((s, x) => s * x, 1);
      // 서로 다른 주사위인데 눈의 묶음만 센 것
      const bag = new Set(
        all.filter((t) => prod(t) % m === 0).map((t) => [...t].sort().join()),
      ).size;
      // a의 배수인 눈과 b의 배수인 눈이 서로 다른 주사위에서 나와야 한다고 본 것
      const apart = count(all, (t) =>
        t.some(
          (x, i) => x % a === 0 && t.some((y, j) => j !== i && y % b === 0),
        ),
      );
      const faceM = DICE.filter((x) => x % m === 0).length;
      const list = (xs: readonly number[]) =>
        xs.map((x) => `$${x}$`).join(", ");
      return {
        branch:
          n === 2 ? "주사위 두 개" : n === 3 ? "주사위 세 개" : "주사위 네 개",
        slots: [n, m],
        answer: `$${v}$`,
        steps: [
          `$${m}=${a}\\times ${b}$이고 $${a}$, $${b}$는 소수이므로, 눈의 수의 곱이 $${m}$의 배수인 것은 $${a}$의 배수인 눈과 $${b}$의 배수인 눈이 모두 적어도 하나씩 나오는 것이다.`,
          `따라서 곱이 $${m}$의 배수가 아닌 경우는 $${a}$의 배수인 눈이 하나도 없거나 $${b}$의 배수인 눈이 하나도 없는 경우이고, 이것을 모든 경우 $${powT(6, n)}$에서 뺀다.`,
          `$${a}$의 배수가 아닌 눈은 ${list(notA)}이므로 $${a}$의 배수인 눈이 하나도 없는 경우는 $${powT(notA.length, n)}$이다.`,
          `$${b}$의 배수가 아닌 눈은 ${list(notB)}이므로 $${b}$의 배수인 눈이 하나도 없는 경우는 $${powT(notB.length, n)}$이다.`,
          `두 경우에 함께 드는 것은 모든 눈이 ${list(neither)} 가운데 하나인 경우로 $${powT(neither.length, n)}$이고, 앞의 두 경우에서 두 번 뺐으므로 한 번 더한다.`,
          `따라서 구하는 경우의 수는 $${total}-${nA}-${nB}+${nN}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              total - nA - nB,
              `두 번 뺀 $${nN}$가지를 다시 더하지 않아 $${total}-${nA}-${nB}=${total - nA - nB}$로 구했다.`,
            ],
            [
              nA + nB - nN,
              `곱이 $${m}$의 배수가 아닌 경우의 수 $${nA}+${nB}-${nN}=${nA + nB - nN}$을 답으로 썼다.`,
            ],
            [
              total - nA,
              `$${a}$의 배수인 눈이 있는지만 보아 $${total}-${nA}=${total - nA}$로 구했다.`,
            ],
            [
              total - nB,
              `$${b}$의 배수인 눈이 있는지만 보아 $${total}-${nB}=${total - nB}$로 구했다.`,
            ],
            [
              total - nN,
              `$${a}$의 배수도 $${b}$의 배수도 아닌 눈만 나오는 경우만 빼어 $${total}-${nN}=${total - nN}$으로 구했다.`,
            ],
            ...(faceM
              ? ([
                  [
                    total - (6 - faceM) ** n,
                    `$${m}$의 배수인 눈이 적어도 하나 나와야 한다고 보아 $${total}-${(6 - faceM) ** n}=${total - (6 - faceM) ** n}$으로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              apart,
              `$${a}$의 배수인 눈과 $${b}$의 배수인 눈이 서로 다른 주사위에서 나와야 한다고 보아 $${apart}$가지로 구했다.`,
            ],
            [
              bag,
              `서로 다른 주사위인데 나온 눈의 수의 묶음만 세어 $${bag}$가지로 구했다.`,
            ],
          ],
          at,
          total,
        ),
      };
    },
    check([n, m]) {
      fresh();
      const [N, M] = [int(n), int(m)];
      need(N >= 2 && N <= 5, "주사위의 개수가 알맞지 않습니다.");
      const ps = [2, 3, 5].filter((p) => M % p === 0);
      need(ps.length === 2 && ps[0] * ps[1] === M, "두 소수의 곱이 아닙니다.");
      const all = tuples(range(1, N).map(() => DICE));
      const v = count(all, (t) => t.reduce((s, x) => s * x, 1) % M === 0);
      const noA = count(all, (t) => t.every((x) => x % ps[0]));
      const noB = count(all, (t) => t.every((x) => x % ps[1]));
      return res(v, [all.length, noA, noB]);
    },
  }),
  spec({
    key: "weighted-sum-natural-solutions",
    format: "객관식",
    difficulty: "심화하",
    title: "점수가 다른 세 종류의 카드로 정해진 합 만들기",
    ability: "reasoning",
    plan: "카드의 장수를 문자로 놓아 일차방정식의 자연수 해로 바꾸고, 점수가 가장 큰 카드의 장수로 경우를 나누어 남은 두 장수를 센다.",
    why: "어느 장수로 경우를 나눌지 정하고, 경우마다 남은 장수의 범위를 «적어도 한 장» 조건으로 다시 정해야 한다.",
    concepts: [1, 3],
    pre: [OR_RULE, LINEAR, HOW],
    prompt: `한 장에 $1$점, $@$점, $@$점인 세 종류의 카드가 종류마다 충분히 많이 있다. 세 종류의 카드를 저마다 적어도 한 장씩 골라 점수의 합이 $@$점이 되게 하는 방법의 수는? (단, 같은 종류의 카드끼리는 서로 구별하지 않고, 고르는 순서는 생각하지 않는다.)`,
    args: [
      [2, 3, 17, 1],
      [2, 5, 24, 2],
      [3, 5, 30, 3],
      [2, 3, 20, 4],
      [2, 4, 24, 5],
    ] as [p: number, q: number, n: number, at: At][],
    make(p: number, q: number, n: number, at: At) {
      const zs = range(1, n).filter((z) => n - q * z - 1 >= p);
      const per = zs.map((z) => Math.floor((n - q * z - 1) / p));
      const v = per.reduce((s, k) => s + k, 0);
      // x, y, z가 0이어도 된다고 본 것
      let nonneg = 0;
      for (let z = 0; q * z <= n; z++)
        for (let y = 0; q * z + p * y <= n; y++) nonneg++;
      // x가 0이어도 된다고 본 것
      const x0 = zs
        .concat(range(zs.length + 1, n).filter((z) => n - q * z >= p))
        .map((z) => Math.floor((n - q * z) / p))
        .reduce((s, k) => s + k, 0);
      // y를 0부터 센 것: z의 범위도 x≥1 만으로 정해져 넓어진다.
      const y0 = range(1, n)
        .filter((z) => n - q * z - 1 >= 0)
        .map((z) => Math.floor((n - q * z - 1) / p) + 1)
        .reduce((s, k) => s + k, 0);
      return {
        branch: n % 2 ? "점수의 합이 홀수" : "점수의 합이 짝수",
        slots: [p, q, n],
        answer: `$${v}$`,
        steps: [
          `$1$점, $${p}$점, $${q}$점인 카드의 장수를 각각 $x$, $y$, $z$라 하면 $x+${p}y+${q}z=${n}$이고, 종류마다 적어도 한 장씩 고르므로 $x$, $y$, $z$는 자연수이다. 고르는 방법의 수는 이 식을 만족시키는 순서쌍 $(x, y, z)$의 개수와 같다.`,
          `점수가 가장 큰 카드의 장수 $z$의 값으로 경우를 나눈다. $z$의 값이 다르면 순서쌍도 다르므로 경우끼리 겹치지 않는다.`,
          `$x\\geq 1$, $y\\geq 1$이므로 $${q}z\\leq ${n}-1-${p}=${n - 1 - p}$이고, $z$는 $1$부터 $${zs.length}$까지이다.`,
          `$z$를 정하면 $x=${n}-${q}z-${p}y\\geq 1$이므로 $${p}y\\leq ${n - 1}-${q}z$이다. ${zs.map((z, i) => `$z=${z}$이면 $${p}y\\leq ${n - 1 - q * z}$이므로 $y$는 $${per[i]}$개`).join(", ")}이고, $y$를 정하면 $x$는 하나로 정해진다.`,
          `따라서 구하는 방법의 수는 $${sumT(per)}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              nonneg,
              `한 장도 고르지 않는 종류가 있어도 된다고 보아 $x$, $y$, $z$를 $0$부터 세어 $${nonneg}$개로 구했다.`,
            ],
            [
              x0,
              `$1$점 카드는 고르지 않아도 된다고 보아 $z$마다 $${p}y\\leq ${n}-${q}z$로 세어 $${x0}$개로 구했다.`,
            ],
            [
              y0,
              `$${p}$점 카드는 고르지 않아도 된다고 보아 $y$를 $0$부터 세어 $${y0}$개로 구했다.`,
            ],
            [
              v + Math.floor((n - 1) / p),
              `$z$를 $0$부터 세어 $z=0$일 때의 $${Math.floor((n - 1) / p)}$개를 더해 $${v}+${Math.floor((n - 1) / p)}=${v + Math.floor((n - 1) / p)}$로 구했다.`,
            ],
            [
              v - per[per.length - 1],
              `$z=${zs.length}$인 경우를 빠뜨려 $${v}-${per[per.length - 1]}=${v - per[per.length - 1]}$로 구했다.`,
            ],
            [
              v - per[0],
              `$z=1$인 경우를 빠뜨려 $${v}-${per[0]}=${v - per[0]}$로 구했다.`,
            ],
            [per[0], `$z=1$인 경우만 세어 $${per[0]}$개로 구했다.`],
            [
              zs.length,
              `$z$의 값마다 순서쌍이 하나씩이라고 보아 $${zs.length}$개로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([p, q, n]) {
      fresh();
      const [P, Q, N] = [p, q, n].map(int);
      const xs = range(1, N);
      let v = 0;
      for (const y of xs) for (const z of xs) if (N - P * y - Q * z >= 1) v++;
      const zMax = Math.max(0, ...xs.filter((z) => N - P - Q * z >= 1));
      return res(v, [zMax]);
    },
  }),
  spec({
    key: "town-routes-without-revisit",
    format: "단답형",
    difficulty: "심화하",
    title: "같은 마을을 두 번 지나지 않고 가는 길",
    ability: "problem_solving",
    plan: "출발한 마을 다음에 가는 마을로 경우를 나누고, 경우마다 수형도로 갈 수 있는 길을 빠짐없이 늘어놓는다.",
    why: "갈 수 있는 길이 여러 갈래로 갈라져 수형도로 빠짐없이 늘어놓는 판단이 필요하다.",
    concepts: [1, 3, 5],
    pre: [HOW, OR_RULE],
    figure: { only: "마을 사이에 바로 이어진 길", both: "마을과 길의 수" },
    prompt: `그림과 같이 마을 $@$개 사이에 길 $@$개가 있다. A에서 출발하여 길을 따라 @까지 가는 경우의 수를 구하시오. (단, 한 번 지난 마을은 다시 지나지 않는다.)`,
    args: [
      [
        [
          ["A", 0, 2],
          ["B", 3, 4],
          ["C", 3, 0],
          ["D", 6, 2],
          ["E", 9, 2],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "D"],
          ["D", "E"],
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
          ["F", 9, 4],
          ["G", 9, 0],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "E"],
          ["D", "E"],
          ["D", "F"],
          ["E", "G"],
          ["F", "G"],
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
          ["G", 12, 2],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "D"],
          ["D", "E"],
          ["D", "F"],
          ["E", "F"],
          ["E", "G"],
          ["F", "G"],
          ["C", "F"],
        ],
      ],
      [
        [
          ["A", 0, 2],
          ["B", 3, 4],
          ["C", 3, 0],
          ["D", 6, 4],
          ["E", 6, 0],
          ["F", 9, 2],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "D"],
          ["C", "E"],
          ["B", "C"],
          ["D", "E"],
          ["D", "F"],
          ["E", "F"],
          ["B", "E"],
        ],
      ],
    ] as [towns: Town[], roads: [string, string][]][],
    make(towns: Town[], roads: [string, string][]) {
      const end = towns[towns.length - 1][0];
      const near = (u: string) =>
        roads.flatMap(([a, b]) => (a === u ? [b] : b === u ? [a] : []));
      const paths: string[][] = [];
      const go = (p: string[]) => {
        const at = p[p.length - 1];
        if (at === end) return void paths.push(p);
        for (const w of near(at).sort()) if (!p.includes(w)) go([...p, w]);
      };
      go(["A"]);
      // 쓰이지 않는 길이 있으면 그 길을 지워도 답이 같다.
      for (const [a, b] of roads)
        need(
          paths.some((p) =>
            p.some(
              (u, i) =>
                (u === a && p[i + 1] === b) || (u === b && p[i + 1] === a),
            ),
          ),
          `${a}${b} 길이 쓰이지 않습니다.`,
        );
      const firsts = [...new Set(paths.map((p) => p[1]))];
      const groups = firsts.map((f) => paths.filter((p) => p[1] === f));
      const v = paths.length;
      return {
        branch: towns.length > 5 ? "마을이 여섯 이상" : "마을이 다섯",
        slots: [towns.length, roads.length, end],
        answer: `$${v}$`,
        steps: [
          `A에서 처음 가는 마을로 경우를 나눈다. 처음 가는 마을이 다르면 길도 다르므로 경우끼리 겹치지 않는다.`,
          ...firsts.map(
            (f, i) =>
              `A 다음에 ${f}로 가는 길은 ${groups[i].map((p) => p.join("→")).join(", ")}의 $${groups[i].length}$가지이다.`,
          ),
          `따라서 구하는 경우의 수는 $${sumT(groups.map((g) => g.length))}$이다.`,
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
      return { answer: walks(edges, "A", end).length, facts: [], drawn };
    },
  }),
  spec({
    key: "square-or-cube-divisors",
    format: "단답형",
    difficulty: "심화하",
    title: "제곱수이거나 세제곱수인 약수의 개수",
    ability: "reasoning",
    plan: "제곱수인 약수와 세제곱수인 약수를 지수의 조건으로 각각 세고, 둘 다인 여섯제곱수를 한 번 뺀다.",
    why: "제곱수와 세제곱수를 지수의 조건으로 바꾸고 겹친 것을 맞추는 판단이 함께 필요하다.",
    concepts: [1, 2, 4],
    pre: [FACTORIZE, DIVISORS, OVERLAP],
    prompt: `$@$의 양의 약수 가운데 어떤 자연수의 제곱인 수이거나 어떤 자연수의 세제곱인 수의 개수를 구하시오. (단, $1=1^2=1^3$이다.)`,
    args: [[25920], [21600], [54000], [72000], [129600]] as [N: number][],
    make(N: number) {
      const f: [number, number][] = [];
      let r = N;
      for (let p = 2; p <= r; p++) {
        let e = 0;
        while (r % p === 0) {
          r /= p;
          e++;
        }
        if (e) f.push([p, e]);
      }
      const sq = f.map(([, e]) => Math.floor(e / 2) + 1);
      const cu = f.map(([, e]) => Math.floor(e / 3) + 1);
      const six = f.map(([, e]) => Math.floor(e / 6) + 1);
      const [S, Cb, Sx] = [sq, cu, six].map((xs) =>
        xs.reduce((s, x) => s * x, 1),
      );
      const v = S + Cb - Sx;
      const fT = f
        .map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`))
        .join("\\times ");
      const kind = (k: number) => (k === 2 ? "짝수" : `$${k}$의 배수`);
      const ex = (k: number, xs: number[]) => {
        const many = xs.filter((x) => x > 1);
        const only0 = f.filter((_, i) => xs[i] === 1).map(([p]) => `$${p}$`);
        const head = f
          .filter((_, i) => xs[i] > 1)
          .map(
            ([p, e]) =>
              `$${p}$의 지수는 $0$부터 $${e}$까지의 ${kind(k)}인 $${xs[f.findIndex(([q]) => q === p)]}$가지`,
          )
          .join(", ");
        const tail = only0.length
          ? `${head ? ", " : ""}${only0.join(", ")}의 지수는 $0$만 되므로`
          : "이므로";
        return `${head}${tail} ${many.length ? `$${prodT(many)}$` : "$1$"}`;
      };
      return {
        branch: f.some(([, e]) => e >= 6)
          ? "여섯제곱수가 $1$ 말고도 있음"
          : "여섯제곱수가 $1$뿐",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          `$${N}=${fT}$이다. 약수는 소인수마다 지수를 골라 만들고, 어떤 자연수의 제곱인 것은 지수가 모두 짝수인 것, 세제곱인 것은 지수가 모두 $3$의 배수인 것이다.`,
          `제곱수인 약수는 ${ex(2, sq)}개이다.`,
          `세제곱수인 약수는 ${ex(3, cu)}개이다.`,
          `둘 다인 약수는 지수가 모두 $6$의 배수인 것이다. ${ex(6, six)}개이고, 앞의 두 개수에 모두 들었으므로 한 번 뺀다.`,
          `따라서 구하는 개수는 $${S}+${Cb}-${Sx}=${v}$이다.`,
        ],
      };
    },
    check([n]) {
      fresh();
      const N = int(n);
      need(N <= 200000, "수가 너무 큽니다.");
      const ds = naturals(N, (d) => N % d === 0);
      const isPow = (d: number, k: number) => {
        const r = Math.round(d ** (1 / k));
        return [r - 1, r, r + 1].some((t) => t > 0 && t ** k === d);
      };
      const S = count(ds, (d) => isPow(d, 2));
      const Cb = count(ds, (d) => isPow(d, 3));
      return res(
        count(ds, (d) => isPow(d, 2) || isPow(d, 3)),
        [S, Cb],
      );
    },
  }),
  spec({
    key: "grid-shortest-with-missing-street",
    format: "서술형",
    difficulty: "심화하",
    title: "길 하나가 끊긴 바둑판 길에서 가장 짧은 길",
    ability: "problem_solving",
    plan: "각 교차로까지 가는 가장 짧은 길의 수를 왼쪽과 아래쪽 교차로의 수를 더해 차례로 구하되, 끊긴 길로는 더하지 않는다.",
    why: "가장 짧은 길이 오른쪽과 위쪽으로만 간다는 것을 판단하고, 끊긴 길을 더하는 차례에서 빼야 한다.",
    concepts: [1, 5],
    pre: [OR_RULE, HOW],
    figure: { only: "길의 모양과 끊긴 길의 자리", both: "출발점과 도착점" },
    prompt: `그림과 같이 가로 $@$칸, 세로 $@$칸의 바둑판 모양의 길에서 한 군데가 끊겨 있다. A 지점에서 B 지점까지 길을 따라 가장 짧은 거리로 가는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        4,
        3,
        [
          [1, 1],
          [2, 1],
        ],
      ],
      [
        3,
        3,
        [
          [1, 1],
          [1, 2],
        ],
      ],
      [
        4,
        2,
        [
          [2, 0],
          [2, 1],
        ],
      ],
      [
        3,
        2,
        [
          [1, 1],
          [2, 1],
        ],
      ],
      [
        5,
        2,
        [
          [2, 1],
          [2, 2],
        ],
      ],
    ] as [w: number, h: number, gone: [Pt, Pt]][],
    make(w: number, h: number, gone: [Pt, Pt]) {
      const A: Pt = [0, 0];
      const B: Pt = [w, h];
      const t = table(A, B, [gone]);
      const v = corner(t);
      const full = corner(table(A, B, []));
      const [s, e] = gone;
      const before = corner(table(A, s, []));
      const after = corner(table(e, B, []));
      // 끊긴 길의 양 끝 교차로를 모두 지날 수 없다고 본 것
      const both = corner(table(A, B, [], [s, e]));
      const across = s[1] === e[1] ? "가로" : "세로";
      // 끊긴 길의 끝 교차로 e까지 가는 길: 끊긴 길 쪽의 수를 더하지 않는다.
      const atE = t[e[1]][e[0]];
      const fullE = corner(table(A, e, []));
      const endT = across === "가로" ? "오른쪽 끝" : "위쪽 끝";
      const otherSide = across === "가로" ? "아래쪽" : "왼쪽";
      for (let y = 0; y <= h; y++)
        for (let x = 0; x <= w; x++) {
          for (const nb of [
            [x + 1, y],
            [x, y + 1],
          ] as Pt[])
            if (nb[0] <= w && nb[1] <= h && !cut([gone], [x, y], nb)) {
              const used =
                corner(table(A, [x, y], [gone])) * corner(table(nb, B, [gone]));
              need(used > 0, "쓰이지 않는 길이 있습니다.");
            }
        }
      return {
        branch: across === "가로" ? "가로 길이 끊김" : "세로 길이 끊김",
        slots: [w, h],
        answer: `$${v}$`,
        steps: [
          `가장 짧은 거리로 가려면 오른쪽으로 $${w}$칸, 위쪽으로 $${h}$칸만 가야 하므로, 어느 교차로에 이르는 길은 바로 왼쪽 교차로에서 오거나 바로 아래쪽 교차로에서 온다. 두 경우는 겹치지 않으므로 그 교차로까지 가는 길의 수는 두 교차로까지의 수를 더한 것이다.`,
          row(
            `끊긴 ${across} 길로는 올 수 없으므로, 끊긴 길의 ${endT} 교차로에는 끊긴 길 쪽의 수를 더하지 않고 바로 ${otherSide} 교차로에서 오는 수만 센다. 그 교차로까지 가는 길은 $${atE}$가지이다.`,
            `교차로마다 왼쪽과 아래쪽 교차로의 수를 더한다는 것은 썼으나 끊긴 길을 처리하지 못했다.`,
            [
              `끊긴 길의 ${endT} 교차로까지 가는 길을 A에서부터 직접 늘어놓으면 끊긴 길을 지나지 않는 것은 $${atE}$가지이다.`,
              atE,
            ],
            [
              `끊긴 길을 그대로 있다고 보아 끊긴 길의 ${endT} 교차로까지를 $${fullE}$가지로 셌다.`,
              fullE,
            ],
            atE,
          ),
          row(
            `A부터 아래쪽 줄에서 위쪽 줄로 교차로마다 차례로 구하면 ${tableT(t)}이다. 따라서 B까지 가는 가장 짧은 길은 $${v}$가지이다.`,
            `끊긴 길을 바르게 처리했으나 B까지 교차로의 수를 하나 이상 잘못 더했다.`,
            [
              `끊긴 길이 없을 때의 $${full}$가지에서 끊긴 길을 지나는 $${before}\\times ${after}=${before * after}$가지를 빼도 $${full}-${before * after}=${v}$이다.`,
              v,
            ],
            [
              `끊긴 길의 양 끝 교차로를 모두 지날 수 없는 곳으로 보아 $${both}$가지로 구했다.`,
              both,
            ],
            v,
          ),
          `끊긴 길을 지나는 길은 모두 빠졌고, 남은 길은 왼쪽에서 오는 것과 아래쪽에서 오는 것으로 나뉘어 한 번씩 세어졌다.`,
          `구하는 경우의 수는 $${v}$이다.`,
        ],
        figure: gridFigure(
          w,
          h,
          [gone],
          [
            ["A", 0, 0],
            ["B", w, h],
          ],
        ),
      };
    },
    check([w, h], _form, _choices, _graph, figure) {
      fresh();
      const streets = readStreets(figure);
      const [A, B] = [streets.place("A"), streets.place("B")];
      need(
        B[0] - A[0] === int(w) && B[1] - A[1] === int(h),
        "칸의 수가 그림과 다릅니다.",
      );
      const v = streets.shortest(A, B).length;
      // 직사각형 안에서 그림에 없는 단위 길을 찾고, 그 위쪽 · 오른쪽 끝 교차로까지의 길을 센다.
      const missing: Pt[] = [];
      for (let y = A[1]; y <= B[1]; y++)
        for (let x = A[0]; x <= B[0]; x++)
          for (const nb of [
            [x + 1, y],
            [x, y + 1],
          ] as Pt[])
            if (
              nb[0] <= B[0] &&
              nb[1] <= B[1] &&
              !streets.steps.has(`${x},${y}|${nb[0]},${nb[1]}`)
            )
              missing.push(nb);
      need(missing.length === 1, "끊긴 길이 한 군데가 아닙니다.");
      const atE = streets.shortest(A, missing[0]).length;
      return { answer: v, facts: [[atE], [v]], drawn: streets.drawn };
    },
  }),
  spec({
    key: "dice-coefficients-quadratic-roots",
    format: "서술형",
    difficulty: "심화하",
    title: "주사위 눈을 계수로 한 이차방정식의 근",
    ability: "reasoning",
    plan: "근의 조건을 판별식의 부등식으로 바꾸고, 한 문자의 값으로 경우를 나누어 다른 문자의 개수를 센다.",
    why: "근의 조건을 판별식으로 옮길 때 등호를 넣을지 판단하고, 주사위 눈의 범위로 개수를 잘라야 한다.",
    concepts: [1, 3],
    pre: [OR_RULE, DISCRIMINANT],
    prompt: `주사위를 두 번 던져 처음 나온 눈의 수를 $a$, 두 번째 나온 눈의 수를 $b$라 할 때, 이차방정식 $x^2+ax+@b=0$이 @ 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, "실근을 갖는"],
      [2, "서로 다른 두 실근을 갖는"],
      [3, "허근을 갖는"],
      [3, "실근을 갖는"],
      [4, "서로 다른 두 실근을 갖는"],
    ] as [c: number, kind: string][],
    make(c: number, kind: string) {
      const rel = kind.startsWith("허")
        ? "<"
        : kind.startsWith("서로")
          ? ">"
          : "\\geq";
      const okD = (d: number) =>
        rel === "<" ? d < 0 : rel === ">" ? d > 0 : d >= 0;
      const per = DICE.map(
        (a) => DICE.filter((b) => okD(a * a - 4 * c * b)).length,
      );
      const v = per.reduce((s, k) => s + k, 0);
      // 등호를 잘못 다룬 것
      const flip = (d: number) =>
        rel === "<" ? d <= 0 : rel === ">" ? d >= 0 : d > 0;
      const slip = DICE.map(
        (a) => DICE.filter((b) => flip(a * a - 4 * c * b)).length,
      ).reduce((s, k) => s + k, 0);
      // 판별식에서 b의 계수를 빠뜨린 것
      const loose = count(tuples([DICE, DICE]), ([a, b]) => okD(a * a - 4 * b));
      const byB = DICE.map(
        (b) => DICE.filter((a) => okD(a * a - 4 * c * b)).length,
      );
      const word =
        rel === "<"
          ? "허근을 가지려면"
          : rel === ">"
            ? "서로 다른 두 실근을 가지려면"
            : "실근을 가지려면";
      const bound =
        rel === "<"
          ? `b>\\dfrac{a^2}{${4 * c}}`
          : rel === ">"
            ? `b<\\dfrac{a^2}{${4 * c}}`
            : `b\\leq \\dfrac{a^2}{${4 * c}}`;
      const eqWord =
        rel === "\\geq"
          ? "중근도 실근이므로 등호를 넣는다"
          : rel === ">"
            ? "중근은 서로 다른 두 실근이 아니므로 등호를 넣지 않는다"
            : "중근은 실근이므로 등호를 넣지 않는다";
      return {
        branch:
          rel === "<" ? "허근" : rel === ">" ? "서로 다른 두 실근" : "실근",
        slots: [c, kind],
        answer: `$${v}$`,
        steps: [
          `판별식을 $D$라 하면 $D=a^2-4\\times ${c}b=a^2-${4 * c}b$이다.`,
          row(
            `${word} $D${rel}0$이어야 하고, ${eqWord}. 따라서 $${bound}$이고, $a$의 값으로 경우를 나누면 $a=1, 2, 3, 4, 5, 6$일 때 이것을 만족시키는 $b$의 개수는 차례로 ${per.map((k) => `$${k}$`).join(", ")}이다.`,
            `근의 조건에 맞는 부등식은 세웠으나 $a$의 값마다 $b$의 개수를 하나 이상 잘못 세었다.`,
            [
              `$b$의 값으로 경우를 나누어 $a^2${rel}${4 * c}b$인 $a$를 세어도 ${byB.map((k) => `$${k}$`).join(", ")}개로 모두 $${v}$가지이다.`,
              v,
            ],
            [
              rel === "\\geq"
                ? `중근은 실근이 아니라고 보아 $D>0$으로 세어 $${slip}$가지로 구했다.`
                : rel === ">"
                  ? `중근까지 넣어 $D\\geq 0$으로 세어 $${slip}$가지로 구했다.`
                  : `중근까지 넣어 $D\\leq 0$으로 세어 $${slip}$가지로 구했다.`,
              slip,
            ],
            v,
          ),
          row(
            `$a$의 값이 다르면 겹치지 않으므로 합의 법칙에 의하여 $${sumT(per)}$이다.`,
            `$a$의 값마다 $b$의 개수는 바르게 세었으나 더하지 못했다.`,
            [
              `$(a, b)$의 순서쌍 $36$개마다 $D$의 부호를 확인해 세어도 $${v}$가지이다.`,
              v,
            ],
            [
              `판별식에서 $b$의 계수 $${c}$를 빠뜨려 $a^2-4b$로 세어 $${loose}$가지로 구했다.`,
              loose,
            ],
            v,
          ),
          `$a$의 값마다 $b$를 빠짐없이 세었고 $a$의 값끼리는 겹치지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([c, kind]) {
      fresh();
      const C = int(c);
      const ok = (d: number) =>
        /^허근/.test(kind)
          ? d < 0
          : /^서로 다른 두 실근/.test(kind)
            ? d > 0
            : /^실근/.test(kind)
              ? d >= 0
              : null;
      need(ok(0) !== null, "근의 조건을 읽을 수 없습니다.");
      const v = count(
        tuples([DICE, DICE]),
        ([a, b]) => ok(a * a - 4 * C * b) === true,
      );
      const per = DICE.map((a) =>
        count(DICE, (b) => ok(a * a - 4 * C * b) === true),
      );
      return { answer: v, facts: [per, [v]] };
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "flags-on-square-of-towns",
    format: "객관식",
    difficulty: "심화중",
    title: "네모로 이어진 마을에 깃발 세우기",
    ability: "problem_solving",
    plan: "마주 보는 두 마을의 색이 같은 경우와 다른 경우로 나누어 남은 두 마을의 색을 세고, 더 있는 마을은 마지막에 곱한다.",
    why: "차례대로 곱하기만 하면 마지막 마을이 피할 색의 수가 앞의 선택에 따라 달라지므로, 경우를 나누는 기준을 찾아야 한다.",
    concepts: [1, 2, 5],
    pre: [AND_RULE, OR_RULE, ADD_OR_TIMES],
    figure: { only: "마을 사이에 바로 이어진 길", both: "마을의 수" },
    prompt: `그림과 같이 마을 $@$개 사이에 길 $@$개가 있다. 서로 다른 $@$가지 색 가운데에서 골라 마을마다 깃발을 하나씩 세우는데, 길로 바로 이어진 두 마을에는 서로 다른 색의 깃발을 세우는 경우의 수는? (단, 길로 바로 이어지지 않은 두 마을에는 같은 색의 깃발을 세워도 되고, 쓰지 않는 색이 있어도 된다.)`,
    // 덧붙는 마을은 네모의 마을 한 곳이나, 길로 이어진 두 곳에만 이어진다(어느 경우든 피할 색의 수가 정해진다).
    args: [
      [4, [], 1],
      [
        3,
        [
          ["E", ["B"], 7, -2],
          ["F", ["D"], -3, 6],
        ],
        2,
      ],
      [3, [["E", ["B"], 7, -2]], 3],
      [4, [["E", ["A", "B"], 2, -3]], 4],
      [
        5,
        [
          ["E", ["A", "B"], 2, -3],
          ["F", ["C", "D"], 2, 7],
        ],
        5,
      ],
    ] as [k: number, extras: [string, string[], number, number][], at: At][],
    make(k: number, extras: [string, string[], number, number][], at: At) {
      const towns: Town[] = [
        ["A", 0, 0],
        ["B", 4, 0],
        ["C", 4, 4],
        ["D", 0, 4],
      ];
      const roads: [string, string][] = [
        ["A", "B"],
        ["B", "C"],
        ["C", "D"],
        ["D", "A"],
      ];
      for (const [name, adj, x, y] of extras) {
        towns.push([name, x, y]);
        for (const u of adj) roads.push([u, name]);
      }
      const extra = extras.length > 0;
      const same = k * (k - 1) * (k - 1);
      const diff = k * (k - 1) * (k - 2) * (k - 2);
      const sq = same + diff;
      const es = extras.map(([, adj]) => k - adj.length);
      const e = es.reduce((s, x) => s * x, 1);
      const v = sq * e;
      const names = extras.map(([n]) => n).join(", ");
      const eT = es.length > 1 ? `${timesT(es)}=${e}` : `${e}`;
      const tail = extra
        ? `마지막으로 ${extras
            .map(
              ([n, adj], i) =>
                `${n}는 길로 이어진 ${adj.join(", ")}의 색을 피하므로${adj.length === 2 ? ` (${adj.join(", ")}의 색은 서로 다르다)` : ""} $${k}-${adj.length}=${es[i]}$가지`,
            )
            .join(
              ", ",
            )}씩이고, 곱의 법칙에 의하여 $${sq}\\times ${timesT(es)}=${v}$이다.`
        : `따라서 구하는 경우의 수는 $${same}+${diff}=${v}$이다.`;
      const times = (x: number) => (extra ? x * e : x);
      const timesTail = (x: number) =>
        extra ? `에 $${eT}$를 곱해 $${x * e}$` : "";
      const allDiff = k >= 4 ? k * (k - 1) * (k - 2) * (k - 3) : 0;
      return {
        branch: extra
          ? extras.some(([, adj]) => adj.length === 2)
            ? "세모가 붙은 네모"
            : "마을이 더 달린 네모"
          : "네모",
        slots: [towns.length, roads.length, k],
        answer: `$${v}$`,
        steps: [
          `A, B, C, D는 네모로 이어져 있어 A, B, C를 차례로 정하면 D가 피할 색의 수가 A와 C의 색이 같은지에 따라 달라진다. 그래서 길로 바로 이어지지 않은 A와 C의 색이 같은 경우와 다른 경우로 나눈다. 두 경우는 겹치지 않고 빠지는 경우도 없다.`,
          `A와 C의 색이 같으면 A는 $${k}$가지, C는 A와 같은 $1$가지, B와 D는 저마다 그 한 색만 피하여 $${k - 1}$가지씩이므로 $${k}\\times ${k - 1}\\times ${k - 1}=${same}$이다.`,
          `A와 C의 색이 다르면 A는 $${k}$가지, C는 $${k - 1}$가지, B와 D는 저마다 A, C의 두 색을 피하여 $${k - 2}$가지씩이므로 $${k}\\times ${k - 1}\\times ${k - 2}\\times ${k - 2}=${diff}$이다.`,
          extra
            ? `네 마을에 깃발을 세우는 경우는 $${same}+${diff}=${sq}$가지이다.`
            : `두 경우를 더한다.`,
          tail,
        ],
        wrong: placed(
          v,
          [
            [
              times(diff),
              `A와 C의 색이 같은 경우를 빠뜨려 $${diff}$${timesTail(diff)}로 구했다.`,
            ],
            [
              times(same),
              `A와 C의 색이 다른 경우를 빠뜨려 $${same}$${timesTail(same)}로 구했다.`,
            ],
            [
              times(same + k * (k - 1) ** 3),
              `A와 C의 색이 다른 경우에도 B와 D가 한 색만 피한다고 보아 $${same}+${k * (k - 1) ** 3}=${same + k * (k - 1) ** 3}$${timesTail(same + k * (k - 1) ** 3)}로 구했다.`,
            ],
            [
              times(sq + k * (k - 1)),
              `A와 C의 색이 같은 $${same}$가지와 B와 D의 색이 같은 $${same}$가지${allDiff ? `, 네 마을의 색이 모두 다른 $${allDiff}$가지` : ""}를 더하면서 두 쌍이 모두 같은 $${k * (k - 1)}$가지를 빼지 않아 $${[same, same, allDiff].filter((x) => x > 0).join("+")}=${sq + k * (k - 1)}$${timesTail(sq + k * (k - 1))}로 구했다.`,
            ],
            [
              times(k * (k - 1) ** 3),
              `D도 C의 색만 피하면 된다고 보아 $${k}\\times ${k - 1}\\times ${k - 1}\\times ${k - 1}=${k * (k - 1) ** 3}$${timesTail(k * (k - 1) ** 3)}로 구했다.`,
            ],
            [
              times(diff + k * (k - 1) * (k - 2)),
              `A와 C의 색이 같은 경우에 B와 D가 서로 달라야 한다고 보아 $${k}\\times ${k - 1}\\times ${k - 2}=${k * (k - 1) * (k - 2)}$를 더해 $${diff}+${k * (k - 1) * (k - 2)}=${diff + k * (k - 1) * (k - 2)}$${timesTail(diff + k * (k - 1) * (k - 2))}로 구했다.`,
            ],
            ...(allDiff
              ? ([
                  [
                    times(allDiff),
                    `네 마을의 색이 모두 달라야 한다고 보아 $${k}\\times ${k - 1}\\times ${k - 2}\\times ${k - 3}=${allDiff}$${timesTail(allDiff)}로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            ...(extra
              ? ([
                  [
                    sq,
                    `${names}에 깃발을 세우는 경우를 빠뜨려 $${sq}$로 구했다.`,
                  ],
                  [
                    sq * k ** es.length,
                    `${names}는 아무 색이나 고를 수 있다고 보아 $${sq}\\times ${timesT(es.map(() => k))}=${sq * k ** es.length}$로 구했다.`,
                  ],
                  [
                    sq + es.reduce((s, x) => s + x, 0),
                    `${names}의 가짓수를 곱하지 않고 더해 $${[sq, ...es].join("+")}=${sq + es.reduce((s, x) => s + x, 0)}$로 구했다.`,
                  ],
                ] as [number, string][])
              : ([
                  [
                    k ** 4,
                    `길로 이어진 마을의 색이 같아도 된다고 보아 $${powT(k, 4)}$로 구했다.`,
                  ],
                  [
                    k * (k - 1) ** 2,
                    `B와 D의 색을 한 번만 세어 $${k}\\times ${k - 1}\\times ${k - 1}=${k * (k - 1) ** 2}$로 구했다.`,
                  ],
                ] as [number, string][])),
          ],
          at,
        ),
        figure: townFigure(towns, roads),
      };
    },
    check([n, m, k], _form, _choices, _graph, figure) {
      fresh();
      const { names, edges, drawn } = readTowns(figure);
      need(
        names.length === int(n) && edges.length === int(m),
        "마을이나 길의 수가 그림과 다릅니다.",
      );
      const colors = range(1, int(k));
      const at = (u: string) => names.indexOf(u);
      const all = tuples(names.map(() => colors));
      const v = count(all, (c) =>
        edges.every(([a, b]) => c[at(a)] !== c[at(b)]),
      );
      return { answer: v, facts: [], drawn };
    },
  }),
  spec({
    key: "digit-sum-multiple-of-three",
    format: "객관식",
    difficulty: "심화중",
    title: "각 자리 숫자의 합이 3의 배수인 세 자리 자연수",
    ability: "reasoning",
    plan: "숫자를 3으로 나눈 나머지로 묶고, 백의 자리와 십의 자리의 나머지의 합에 따라 일의 자리에 올 수 있는 숫자의 개수를 곱해 더한다.",
    why: "숫자를 나머지로 묶는 판단과, 앞의 두 자리에 따라 일의 자리의 개수가 달라지는 것을 경우로 나누는 판단이 필요하다.",
    concepts: [1, 2],
    pre: [AND_RULE, OR_RULE, ADD_OR_TIMES],
    prompt: `$0$부터 $@$까지의 숫자 가운데에서 같은 숫자를 여러 번 써도 되도록 골라 세 자리 자연수를 만들 때, 각 자리의 숫자의 합이 $3$의 배수인 수의 개수는?`,
    args: [
      [5, 2],
      [4, 1],
      [6, 3],
      [7, 4],
      [8, 5],
    ] as [d: number, at: At][],
    make(d: number, at: At) {
      const digits = range(0, d);
      const cls = [0, 1, 2].map((r) => digits.filter((x) => x % 3 === r));
      const c = cls.map((x) => x.length);
      const cf = [c[0] - 1, c[1], c[2]];
      // 백의 자리와 십의 자리의 합의 나머지 s마다 그 짝의 수
      const pairsBy = [0, 1, 2].map((s) =>
        [0, 1, 2].reduce((t, r) => t + cf[r] * c[(s - r + 3) % 3], 0),
      );
      const need3 = (s: number) => c[(3 - s) % 3];
      const terms = [0, 1, 2].map((s) => pairsBy[s] * need3(s));
      const v = terms.reduce((s, x) => s + x, 0);
      const nums = range(100, 999).filter((x) =>
        String(x)
          .split("")
          .every((ch) => Number(ch) <= d),
      );
      const total = nums.length;
      // 백의 자리에 0이 오는 것까지 센 것: 000부터 세 자리를 모두 센다.
      const lead0 = count(
        tuples([digits, digits, digits]),
        ([x, y, z]) => (x + y + z) % 3 === 0,
      );
      const distinct = count(nums, (x) => {
        const s = String(x).split("");
        return (
          new Set(s).size === 3 &&
          s.reduce((t, ch) => t + Number(ch), 0) % 3 === 0
        );
      });
      const noZero = count(
        nums,
        (x) => !String(x).includes("0") && x % 3 === 0,
      );
      const sameRes = count(
        nums,
        (x) =>
          new Set(
            String(x)
              .split("")
              .map((ch) => Number(ch) % 3),
          ).size === 1,
      );
      const oneEach = count(
        nums,
        (x) =>
          new Set(
            String(x)
              .split("")
              .map((ch) => Number(ch) % 3),
          ).size === 3,
      );
      const listC = (r: number) =>
        `${cls[r].map((x) => `$${x}$`).join(", ")}의 $${c[r]}$개`;
      return {
        branch:
          c[0] === c[1] && c[1] === c[2]
            ? "나머지마다 숫자의 개수가 같음"
            : "나머지마다 숫자의 개수가 다름",
        slots: [d],
        answer: `$${v}$`,
        steps: [
          `각 자리의 숫자의 합이 $3$의 배수인지는 각 숫자를 $3$으로 나눈 나머지의 합으로 정해진다. 나머지가 $0$인 숫자는 ${listC(0)}, $1$인 숫자는 ${listC(1)}, $2$인 숫자는 ${listC(2)}이다. 백의 자리에는 $0$이 올 수 없으므로 나머지가 $0$인 숫자는 $${cf[0]}$개만 쓴다.`,
          `백의 자리와 십의 자리의 숫자를 정하면 두 숫자의 합을 $3$으로 나눈 나머지에 따라 일의 자리에 올 숫자의 나머지가 하나로 정해진다. 그래서 그 나머지가 $0$, $1$, $2$인 세 경우로 나눈다.`,
          `앞의 두 자리의 합의 나머지가 $0$인 짝은 $${cf[0]}\\times ${c[0]}+${cf[1]}\\times ${c[2]}+${cf[2]}\\times ${c[1]}=${pairsBy[0]}$가지이고, 일의 자리는 나머지가 $0$인 $${c[0]}$가지이다.`,
          `나머지가 $1$인 짝은 $${cf[0]}\\times ${c[1]}+${cf[1]}\\times ${c[0]}+${cf[2]}\\times ${c[2]}=${pairsBy[1]}$가지이고 일의 자리는 나머지가 $2$인 $${c[2]}$가지, 나머지가 $2$인 짝은 $${cf[0]}\\times ${c[2]}+${cf[1]}\\times ${c[1]}+${cf[2]}\\times ${c[0]}=${pairsBy[2]}$가지이고 일의 자리는 나머지가 $1$인 $${c[1]}$가지이다.`,
          `따라서 구하는 수의 개수는 $${pairsBy[0]}\\times ${c[0]}+${pairsBy[1]}\\times ${c[2]}+${pairsBy[2]}\\times ${c[1]}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              lead0,
              `백의 자리에도 $0$이 올 수 있다고 보아 백의 자리에서 나머지가 $0$인 숫자를 $${c[0]}$개로 세어 $${lead0}$개로 구했다.`,
            ],
            [
              total - v,
              `합이 $3$의 배수가 아닌 수의 개수 $${total}-${v}=${total - v}$를 답으로 썼다.`,
            ],
            [
              distinct,
              `서로 다른 숫자만 써야 한다고 보아 $${distinct}$개로 구했다.`,
            ],
            [noZero, `숫자 $0$을 쓰지 않는 수만 세어 $${noZero}$개로 구했다.`],
            // 2, 5의 배수처럼 일의 자리만 보고 가른 것. 답과 같아지면 넣지 않는다.
            ...(d * (d + 1) * c[0] !== v
              ? ([
                  [
                    d * (d + 1) * c[0],
                    `일의 자리의 숫자가 $3$의 배수이면 $3$의 배수라고 보아 $${prodT([d, d + 1, c[0]])}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              sameRes,
              `세 숫자의 나머지가 모두 같은 경우만 세어 $${sameRes}$개로 구했다.`,
            ],
            [
              oneEach,
              `세 숫자의 나머지가 모두 다른 경우만 세어 $${oneEach}$개로 구했다.`,
            ],
            [
              total,
              `합의 조건을 쓰지 않고 만들 수 있는 세 자리 자연수 $${total}$개를 모두 세었다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([d]) {
      fresh();
      const D = int(d);
      need(D >= 2 && D <= 9, "숫자의 범위가 알맞지 않습니다.");
      const nums = range(100, 999).filter((x) =>
        String(x)
          .split("")
          .every((ch) => Number(ch) <= D),
      );
      const v = count(
        nums,
        (x) =>
          String(x)
            .split("")
            .reduce((s, ch) => s + Number(ch), 0) %
            3 ===
          0,
      );
      return res(v, [count(range(1, D), (x) => x % 3 === 0)]);
    },
  }),
  spec({
    key: "exact-amount-with-limited-coins",
    format: "단답형",
    difficulty: "심화중",
    title: "개수가 정해진 동전으로 정해진 금액을 내는 방법",
    ability: "problem_solving",
    plan: "가장 큰 동전의 개수로 경우를 나누고, 남은 금액을 둘째 동전의 개수로 다시 나누어 셋째 동전의 개수가 가진 것을 넘지 않는지 본다.",
    why: "금액의 조건과 동전마다의 개수의 상한을 함께 맞추어야 하고, 경우마다 상한이 걸리는 자리가 다르다.",
    concepts: [1, 3, 4],
    pre: [HOW, OR_RULE, LINEAR],
    prompt: `$500$원짜리 동전 $@$개, $100$원짜리 동전 $@$개, $50$원짜리 동전 $@$개가 있다. 이 동전의 일부 또는 전부를 써서 $@$원을 지불하는 방법의 수를 구하시오. (단, 같은 종류의 동전끼리는 서로 구별하지 않는다.)`,
    args: [
      [1, 4, 9, 1000],
      [1, 7, 7, 1000],
      [2, 6, 9, 1500],
      [1, 8, 9, 1100],
      [2, 8, 9, 1500],
    ] as [a: number, b: number, c: number, X: number][],
    make(a: number, b: number, c: number, X: number) {
      const rows: string[] = [];
      let v = 0;
      const per: number[] = [];
      for (let i = 0; i <= a && 500 * i <= X; i++) {
        const R = X - 500 * i;
        const js = range(0, b).filter(
          (j) => 100 * j <= R && (R - 100 * j) / 50 <= c,
        );
        per.push(js.length);
        v += js.length;
        rows.push(
          js.length
            ? `$500$원짜리가 $${i}$개이면 남은 $${R}$원을 $100$원짜리 $j$개와 $50$원짜리로 낸다. $100j$는 남은 $${R}$원을 넘을 수 없고 $j$는 가진 $${b}$개를 넘을 수 없으므로 $j\\leq ${Math.min(b, Math.floor(R / 100))}$이다. 또 $50$원짜리가 $${c}$개 이하이려면 $100j\\geq ${R}-${50 * c}=${R - 50 * c}$이어야 하므로 $j$는 ${js.map((j) => `$${j}$`).join(", ")}의 $${js.length}$가지이다.`
            : `$500$원짜리가 $${i}$개이면 남은 $${R}$원은 $100$원짜리와 $50$원짜리를 모두 써도 $${100 * b}+${50 * c}=${100 * b + 50 * c}$원까지만 낼 수 있어 $0$가지이다.`,
        );
      }
      need(per.length >= 2, "경우가 하나뿐입니다.");
      return {
        branch: a === 1 ? "500원짜리가 한 개" : "500원짜리가 두 개",
        slots: [a, b, c, X],
        answer: `$${v}$`,
        steps: [
          `$500$원짜리의 개수로 경우를 나눈다. $500$원짜리의 개수가 다르면 지불하는 방법도 다르므로 경우끼리 겹치지 않는다.`,
          `$100$원짜리의 개수를 정하면 남은 금액을 $50$원짜리로 내야 하므로 $50$원짜리의 개수는 하나로 정해진다.`,
          rows.join(" "),
          `따라서 구하는 방법의 수는 $${sumT(per)}$이다.`,
        ],
      };
    },
    check([a, b, c, x]) {
      fresh();
      const [A, B, C, X] = [a, b, c, x].map(int);
      const ways = tuples([range(0, A), range(0, B), range(0, C)]);
      return res(
        count(ways, ([i, j, k]) => 500 * i + 100 * j + 50 * k === X),
        [],
      );
    },
  }),
  spec({
    key: "gifts-returned-to-owner",
    format: "단답형",
    difficulty: "심화중",
    title: "자기 선물을 받는 학생의 수가 정해진 교환",
    ability: "reasoning",
    plan: "아무도 자기 선물을 받지 않는 경우를 사람 수가 적은 경우부터 수형도로 세어 올리고, 자기 선물을 받는 학생을 먼저 정해 곱한다.",
    why: "아무도 자기 것을 받지 않는 경우를 수형도로 나누어 세는 판단과, 자기 것을 받는 학생을 고르는 판단이 함께 필요하다.",
    concepts: [1, 2, 3],
    pre: [HOW, AND_RULE, OR_RULE],
    prompt: [
      `학생 $@$명이 저마다 선물을 하나씩 가져와 모은 뒤 한 개씩 나누어 가질 때, 자기가 가져온 선물을 받는 학생이 한 명도 없는 경우의 수를 구하시오.`,
      `학생 $@$명이 저마다 선물을 하나씩 가져와 모은 뒤 한 개씩 나누어 가질 때, 자기가 가져온 선물을 받는 학생이 정확히 $@$명인 경우의 수를 구하시오.`,
    ],
    args: [
      [4, 0],
      [5, 0],
      [6, 1],
      [5, 1],
      [5, 2],
    ] as [n: number, k: number][],
    make(n: number, k: number) {
      const D = [1, 0, 1, 2, 9, 44];
      const m = n - k;
      const pick = k === 0 ? 1 : k === 1 ? n : (n * (n - 1)) / 2;
      const v = pick * D[m];
      const build = (t: number): string[] => {
        // 4명 이상을 세울 때만 2명의 값을 쓴다.
        const out = [
          t > 3
            ? `자기 선물을 받는 학생이 한 명도 없는 경우는 $2$명이면 서로 바꾸는 $1$가지, $3$명이면 차례로 돌려 받는 두 방향의 $2$가지이다.`
            : `$3$명이 아무도 자기 선물을 받지 않는 경우는 차례로 돌려 받는 두 방향의 $2$가지이다.`,
        ];
        for (let s = 4; s <= t; s++)
          out.push(
            `$${s}$명이면 한 학생이 받는 선물의 주인으로 경우를 나눈다(나머지 $${s - 1}$명 가운데 $${s - 1}$가지). 그 주인이 처음 학생의 선물을 받으면 남은 $${s - 2}$명은 $${D[s - 2]}$가지, 받지 않으면 처음 학생의 선물을 그 주인의 선물처럼 피하는 $${s - 1}$명의 경우와 같아 $${D[s - 1]}$가지이다. 따라서 $${s - 1}\\times (${D[s - 2]}+${D[s - 1]})=${D[s]}$가지이다.`,
          );
        return out;
      };
      const choose =
        k === 1
          ? `자기 선물을 받는 학생 $1$명을 고르는 경우는 $${n}$가지이고`
          : `자기 선물을 받는 학생 $2$명을 고르는 경우는 처음 학생과 짝짓는 $${n - 1}$가지, 그다음 학생과 짝짓는 $${n - 2}$가지와 같이 세어 $${range(
              1,
              n - 1,
            )
              .reverse()
              .join("+")}=${pick}$가지이고`;
      return {
        form: k === 0 ? 0 : 1,
        branch: k === 0 ? "아무도 받지 않음" : "몇 명만 받음",
        slots: k === 0 ? [n] : [n, k],
        answer: `$${v}$`,
        steps: [
          k === 0
            ? `학생 수가 적은 경우부터 차례로 센다. 한 학생이 받는 선물의 주인이 누구인지로 경우를 나누면 경우끼리 겹치지 않는다.`
            : `자기 선물을 받는 학생을 먼저 정하고, 나머지 $${m}$명은 아무도 자기 선물을 받지 않게 나누어 가진다.`,
          ...build(Math.max(m, 3)),
          k === 0
            ? `따라서 구하는 경우의 수는 $${v}$이다.`
            : `${choose}, 그 각각에 대하여 나머지 $${m}$명이 자기 선물을 받지 않는 경우가 $${D[m]}$가지이므로 $${pick}\\times ${D[m]}=${v}$이다.`,
        ],
      };
    },
    check(slots, form) {
      fresh();
      const n = int(slots[0]);
      const k = form === 0 ? 0 : int(slots[1]);
      need(n <= 7 && k < n, "학생 수가 알맞지 않습니다.");
      const all = lines(range(0, n - 1));
      const v = count(all, (t) => t.filter((x, i) => x === i).length === k);
      return res(v, []);
    },
  }),
  spec({
    key: "grid-avoid-point-with-missing-street",
    format: "서술형",
    difficulty: "심화중",
    title: "끊긴 길이 있는 바둑판 길에서 한 지점을 피해 가는 길",
    ability: "problem_solving",
    plan: "끊긴 길을 뺀 가장 짧은 길 전체에서, P를 지나는 길을 P까지의 길과 P부터의 길의 곱으로 구해 뺀다.",
    why: "끊긴 길을 처리하는 판단과, 전체에서 P를 지나는 길을 빼는 판단이 함께 필요하다.",
    concepts: [1, 2, 5],
    pre: [OR_RULE, AND_RULE, ADD_OR_TIMES],
    figure: { only: "길의 모양과 끊긴 길, P의 자리", both: "출발점과 도착점" },
    prompt: `그림과 같이 가로 $@$칸, 세로 $@$칸의 바둑판 모양의 길에서 한 군데가 끊겨 있다. A 지점에서 B 지점까지 길을 따라 가장 짧은 거리로 갈 때, P 지점을 지나지 않는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [
        4,
        3,
        [
          [0, 2],
          [1, 2],
        ],
        [2, 1],
      ],
      [
        5,
        2,
        [
          [2, 1],
          [2, 2],
        ],
        [1, 1],
      ],
      [
        5,
        3,
        [
          [3, 0],
          [3, 1],
        ],
        [2, 2],
      ],
      [
        3,
        3,
        [
          [2, 2],
          [2, 3],
        ],
        [1, 1],
      ],
      [
        4,
        2,
        [
          [3, 1],
          [4, 1],
        ],
        [2, 1],
      ],
    ] as [w: number, h: number, gone: [Pt, Pt], P: Pt][],
    make(w: number, h: number, gone: [Pt, Pt], P: Pt) {
      const A: Pt = [0, 0];
      const B: Pt = [w, h];
      const T = corner(table(A, B, [gone]));
      const toP = corner(table(A, P, [gone]));
      const fromP = corner(table(P, B, [gone]));
      const S = toP * fromP;
      const v = T - S;
      need(
        toP > 0 && fromP > 0 && v > 0,
        "P를 지나는 길이나 지나지 않는 길이 없습니다.",
      );
      const full = corner(table(A, B, []));
      const fullS = corner(table(A, P, [])) * corner(table(P, B, []));
      const direct = corner(table(A, B, [gone], [P]));
      need(direct === v, "두 방법의 값이 다릅니다.");
      // 모든 길이 전체 또는 P를 지나는 길의 수에 쓰인다.
      for (let y = 0; y <= h; y++)
        for (let x = 0; x <= w; x++)
          for (const nb of [
            [x + 1, y],
            [x, y + 1],
          ] as Pt[])
            if (nb[0] <= w && nb[1] <= h && !cut([gone], [x, y], nb))
              need(
                corner(table(A, [x, y], [gone])) *
                  corner(table(nb, B, [gone])) >
                  0,
                "쓰이지 않는 길이 있습니다.",
              );
      const inside = (lo: Pt, hi: Pt) =>
        gone.every(
          ([x, y]) => lo[0] <= x && x <= hi[0] && lo[1] <= y && y <= hi[1],
        );
      return {
        branch: inside(A, P)
          ? "끊긴 길이 P까지 가는 길에 있음"
          : inside(P, B)
            ? "끊긴 길이 P부터 가는 길에 있음"
            : "끊긴 길이 P를 지나는 길과 상관없음",
        slots: [w, h],
        answer: `$${v}$`,
        steps: [
          `가장 짧은 거리로 가려면 오른쪽과 위쪽으로만 가야 한다. 그러므로 어느 교차로에 이르는 길은 바로 왼쪽 교차로에서 오거나 바로 아래쪽 교차로에서 온다. 각 교차로까지 가는 길의 수는 그 두 교차로까지의 수를 더한 것이고, 끊긴 길 쪽의 수는 더하지 않는다.`,
          `A에서 B까지 가는 길은 P를 지나는 길과 지나지 않는 길로 나뉘고, 둘은 겹치지 않는다. 그러므로 A에서 B까지 가는 길 전체에서 P를 지나는 길을 빼어 구한다.`,
          row(
            `A가 있는 맨 아래쪽 줄부터 위쪽 줄로 차례로 구하면 ${tableT(table(A, B, [gone]))}이다. 따라서 A에서 B까지 가는 가장 짧은 길은 $${T}$가지이다.`,
            `교차로마다 더하는 방법은 썼으나 끊긴 길에서 더하지 말아야 할 수를 잘못 처리했다.`,
            [
              `끊긴 길이 없을 때의 $${full}$가지에서 끊긴 길을 지나는 $${full - T}$가지를 빼도 $${T}$가지이다.`,
              T,
            ],
            [
              `끊긴 길을 그대로 있다고 보아 A에서 B까지 $${full}$가지로 구했다.`,
              full,
            ],
            T,
          ),
          row(
            `A에서 P까지는 $${toP}$가지, P에서 B까지는 $${fromP}$가지이므로 P를 지나는 길은 곱의 법칙에 의하여 $${toP}\\times ${fromP}=${S}$가지이다.`,
            `A에서 P까지와 P에서 B까지의 수는 구했으나 P를 지나는 길의 수를 바르게 구하지 못했다.`,
            [
              `교차로 P를 지날 수 없는 곳으로 두고 처음부터 더해 가면 B에 $${v}$이 되므로 P를 지나는 길은 $${T}-${v}=${S}$가지이다.`,
              S,
            ],
            [
              `P까지의 길과 P부터의 길을 곱하지 않고 더해 $${toP}+${fromP}=${toP + fromP}$가지로 보았다.`,
              toP + fromP,
            ],
            S,
          ),
          row(
            `따라서 P를 지나지 않는 길은 $${T}-${S}=${v}$가지이다.`,
            `전체와 P를 지나는 길의 수는 구했으나 빼지 않았다.`,
            [`P를 $0$으로 두고 교차로마다 더해 B에 이르러도 $${v}$이다.`, v],
            [
              `끊긴 길을 그대로 둔 수로 계산해 $${full}-${fullS}=${full - fullS}$로 구했다.`,
              full - fullS,
            ],
            v,
          ),
          `구하는 경우의 수는 $${v}$이다.`,
        ],
        figure: gridFigure(
          w,
          h,
          [gone],
          [
            ["A", 0, 0],
            ["B", w, h],
            ["P", P[0], P[1]],
          ],
        ),
      };
    },
    check([w, h], _form, _choices, _graph, figure) {
      fresh();
      const streets = readStreets(figure);
      const [A, B, P] = ["A", "B", "P"].map((n) => streets.place(n));
      need(
        B[0] - A[0] === int(w) && B[1] - A[1] === int(h),
        "칸의 수가 그림과 다릅니다.",
      );
      const all = streets.shortest(A, B);
      const viaP = count(all, (path) =>
        path.some((q) => q[0] === P[0] && q[1] === P[1]),
      );
      const v = all.length - viaP;
      return {
        answer: v,
        facts: [[all.length], [viaP], [v]],
        drawn: streets.drawn,
      };
    },
  }),
  spec({
    key: "dice-middle-compared",
    format: "서술형",
    difficulty: "심화중",
    title: "가운데 주사위의 눈과 크기를 견주는 세 주사위",
    ability: "reasoning",
    plan: "가운데에 견주는 눈 b의 값으로 경우를 나누고, b마다 a와 c가 될 수 있는 눈의 개수를 따로 세어 곱한다.",
    why: "b로 경우를 나누면 a와 c가 서로 상관없어진다는 판단과, 등호가 있는지에 따라 개수를 달리 세는 판단이 필요하다.",
    concepts: [1, 2, 3],
    pre: [OR_RULE, AND_RULE, ADD_OR_TIMES],
    prompt: `서로 다른 세 개의 주사위를 던져 나온 눈의 수를 차례로 $a$, $b$, $c$라 할 때, $a@ b$이고 $b@ c$인 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      ["<", ">"],
      ["\\leq", "\\geq"],
      ["<", "\\geq"],
      ["<", "<"],
      ["\\leq", "\\leq"],
    ] as [r1: string, r2: string][],
    make(r1: string, r2: string) {
      const rel = (r: string, x: number, y: number) =>
        r === "<" ? x < y : r === ">" ? x > y : r === "\\leq" ? x <= y : x >= y;
      const ca = DICE.map((b) => count(DICE, (a) => rel(r1, a, b)));
      const cc = DICE.map((b) => count(DICE, (c) => rel(r2, b, c)));
      const prods = ca.map((x, i) => x * cc[i]);
      const v = prods.reduce((s, x) => s + x, 0);
      const swap = (r: string) =>
        r === "<" ? "\\leq" : r === "\\leq" ? "<" : r === ">" ? "\\geq" : ">";
      const ca2 = DICE.map((b) => count(DICE, (a) => rel(swap(r1), a, b)));
      const slipV = ca2.reduce((s, x, i) => s + x * cc[i], 0);
      const added = ca.reduce((s, x, i) => s + x + cc[i], 0);
      const word = (r: string) =>
        r === "<" || r === ">"
          ? "등호가 없으므로 같은 눈은 빼고"
          : "등호가 있으므로 같은 눈도 넣어";
      return {
        branch:
          r1 === "<" || r1 === ">"
            ? "앞의 부등호에 등호가 없음"
            : "앞의 부등호에 등호가 있음",
        slots: [r1, r2],
        answer: `$${v}$`,
        steps: [
          `$b$의 값으로 경우를 나눈다. $b$를 정하면 $a$의 조건과 $c$의 조건이 서로 상관없어지고, $b$의 값이 다르면 경우끼리 겹치지 않는다.`,
          row(
            `$a${r1} b$는 ${word(r1)} 세고, $b${r2} c$는 ${word(r2)} 센다. $b=1, 2, 3, 4, 5, 6$일 때 $a$의 개수는 차례로 ${ca.map((x) => `$${x}$`).join(", ")}, $c$의 개수는 ${cc.map((x) => `$${x}$`).join(", ")}이다.`,
            `$b$의 값으로 경우를 나누었으나 $a$나 $c$의 개수를 하나 이상 잘못 셌다.`,
            [
              `$b$마다 $(a, c)$의 순서쌍을 늘어놓아 세어도 ${prods.map((x) => `$${x}$`).join(", ")}개이다.`,
              v,
            ],
            [
              `${r1 === "<" || r1 === ">" ? `$a${r1} b$를 $a${swap(r1)} b$로 잘못 읽어` : `$a${r1} b$의 등호를 빠뜨려 $a${swap(r1)} b$로 읽고`} $a$의 개수를 ${ca2.map((x) => `$${x}$`).join(", ")}로 세어 $${slipV}$가지로 구했다.`,
              slipV,
            ],
            v,
          ),
          row(
            `$b$마다 $a$와 $c$는 따로 정하므로 곱의 법칙에 의하여 ${prods.map((x, i) => `$${ca[i]}\\times ${cc[i]}=${x}$`).join(", ")}이고, 합의 법칙에 의하여 $${sumT(prods)}$이다.`,
            `$b$마다의 경우의 수는 구했으나 더하는 과정에서 하나 이상 빠뜨렸다.`,
            [`$a$의 값으로 경우를 나누어 세어도 $${v}$가지이다.`, v],
            [
              `$b$마다 $a$의 개수와 $c$의 개수를 곱하지 않고 더해 $${added}$가지로 구했다.`,
              added,
            ],
            v,
          ),
          `빠진 $b$는 없고, 각 경우에서 $a$와 $c$의 짝을 모두 한 번씩 세었다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([r1, r2]) {
      fresh();
      const rel = (r: string, x: number, y: number) =>
        r === "<"
          ? x < y
          : r === ">"
            ? x > y
            : r === "\\leq"
              ? x <= y
              : r === "\\geq"
                ? x >= y
                : null;
      need(
        rel(r1, 1, 2) !== null && rel(r2, 1, 2) !== null,
        "부등호를 읽을 수 없습니다.",
      );
      const v = count(
        tuples([DICE, DICE, DICE]),
        ([a, b, c]) => rel(r1, a, b) === true && rel(r2, b, c) === true,
      );
      const ca = DICE.map((b) => count(DICE, (a) => rel(r1, a, b) === true));
      const cc = DICE.map((b) => count(DICE, (c) => rel(r2, b, c) === true));
      return { answer: v, facts: [[...ca, ...cc], [v]] };
    },
  }),
];
