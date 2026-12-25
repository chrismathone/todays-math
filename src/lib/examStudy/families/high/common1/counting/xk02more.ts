/**
 * HC10302 순열 — 확장 판의 새 구조, 둘째 묶음(2026-12-24 · 차시를 750 안팎으로 늘리는 일).
 *
 * `xk02extra.ts`의 열다섯과 같은 원칙을 따른다. 유형마다 «결정적인 판단»이 공개한 서른 유형 · 첫 묶음과 다르고,
 * 발문 틀(`form`)을 셋 이상 두어 계산의 길이 · 경우가 갈리게 한다. 한 유형은 열 문항까지.
 *
 * - 순열의 수 `{}_{n}\mathrm{P}_{r}`, 계승, 합의 법칙 · 곱의 법칙만 쓴다. 조합의 수 · 원순열 · 중복순열 · 같은 것이
 *   있는 순열은 쓰지 않는다.
 * - 서술형 채점 줄의 흔한 오류는 끝까지 이어져 다른 답이 나오고(`row`의 `final`), 맞는 다른 풀이는 뒤 기준에도 있다.
 * - 검산(check)은 발문의 수만 읽어 모두 늘어놓고 센다.
 */
import { res } from "../../check";
import { spec, type HighCase, type HighSpec, type Marked } from "../../spec";
import { grid, span, spread } from "../grid";
import { count, fresh, int, lines, need, range } from "./check";
import {
  P,
  fact,
  factEq,
  fallT,
  pEq,
  placed,
  row,
  rows,
  startOf,
  type At,
} from "./kit";
import {
  LINEAR,
  LINE_UP,
  PART_LINE,
  PRODUCT_RULE,
  QUAD_FACTOR,
  SUM_RULE,
} from "./names";
import { rubricFault, withAtTurn } from "./xkit";

/** 만들 수 없는 조건은 null(검사에서만 쓴다) */
const tryMake = (f: () => HighCase): HighCase | null => {
  try {
    return f();
  } catch {
    return null;
  }
};
/** 서술형의 풀이: 머리 · 채점 줄 · 사이 · 채점 줄 · 맺음 */
const twoRows = (
  head: string,
  first: Marked,
  middle: string,
  second: Marked,
  last: string,
): (string | Marked)[] => {
  const [a, b] = rows(first, second);
  return [head, a, middle, b, last];
};

/** 수 뒤의 «으로/로»: 끝자리가 0 · 3 · 6이면 «으로»(받침), 그 밖은 «로»(받침 없음 · ㄹ) */
const ro = (v: number) =>
  [0, 3, 6].includes(Math.abs(v) % 10) ? "으로" : "로";
/** 수 뒤의 «을/를»: 끝자리가 2 · 4 · 5 · 9이면 «를»(받침 없음), 그 밖은 «을» */
const eul = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "를" : "을";

/* ── 심화상 서술형: 두 줄 의자에서 이웃한 둘과 다른 학생 ─────────────────── */
// 결정적인 판단: 이웃한 두 의자가 어디에 있는지(끝 열 · 끝이 아닌 열 · 줄의 양 끝 · 그 밖)에 따라 그 두 의자가
// 쓰는 모서리 의자의 수, 두 의자와 이웃한 의자의 수, 남은 의자끼리의 이웃한 쌍의 수가 달라져 경우를 나누어야 한다.
// 공개한 «두 줄 사진»(앞줄 · 뒷줄에서 옆으로만 이웃)과 «줄 지어 놓인 의자»(이웃 쌍을 한 번 셈)와 달리, 짝이 차지한
// 자리가 남은 자리의 이웃 관계를 바꾸는지를 따져야 한다.

const GRID_HEAD =
  "의자가 가로로 $@$개씩 $2$줄로 놓여 있다. 학생 수가 의자 수와 같아 학생마다 의자 하나에 앉을 때,";
const NEAR = "앞뒤나 옆으로 바로 붙어 있는 두 의자를 이웃한 의자라 한다";
const GRID_FORMS = [
  `${GRID_HEAD} 학생 C와 D는 앞뒤로 이웃한 의자에 앉고 학생 A와 B는 이웃한 의자에 앉지 않는 경우의 수를 구하고, 그 과정을 서술하시오. (단, ${NEAR}.)`,
  `${GRID_HEAD} 학생 A와 B는 이웃한 의자에 앉고 학생 C는 모서리 의자에 앉는 경우의 수를 구하고, 그 과정을 서술하시오. (단, ${NEAR}. 또, 네 귀퉁이에 있는 의자를 모서리 의자라 한다.)`,
  `${GRID_HEAD} 학생 A와 B는 이웃한 의자에 앉고 학생 C는 A와도 B와도 이웃한 의자에 앉지 않는 경우의 수를 구하고, 그 과정을 서술하시오. (단, ${NEAR}.)`,
] as const;
const GRID_BRANCH = [
  "앞뒤 짝과 떨어진 둘",
  "이웃한 둘과 모서리",
  "이웃한 둘과 떨어진 한 명",
] as const;
/** 가로 k개씩 두 줄: 의자 N, C · D를 뺀 의자 M, 끝 열 · 끝이 아닌 열을 뺐을 때 남는 이웃한 쌍 E1 · E2 */
const gridParts = (k: number) => ({
  N: 2 * k,
  M: 2 * k - 2,
  E: 3 * k - 2,
  E1: 3 * k - 5,
  E2: 3 * k - 7,
});
const gridCore = (form: number, k: number) => {
  const { N, M, E1, E2 } = gridParts(k);
  if (form === 0)
    return 4 * (M * (M - 1) - 2 * E1) + 2 * (k - 2) * (M * (M - 1) - 2 * E2);
  if (form === 1) return 2 * 2 + 4 * 3 + (3 * k - 8) * 4;
  return 2 * (N - 4) + 4 * (N - 5) + (3 * k - 8) * (N - 6);
};
const gridValue = (form: number, k: number) =>
  form === 0
    ? gridCore(0, k) * fact(2 * k - 4)
    : 2 * gridCore(form, k) * fact(2 * k - 3);

function makeGrid(form: number, k: number): HighCase {
  need(k >= 3, "가로로 세 개 이상이어야 합니다.");
  const { N, M, E, E1, E2 } = gridParts(k);
  const v = gridValue(form, k);
  const head = `의자는 $${N}$개이고, 이웃한 두 의자는 앞뒤로 $${k}$쌍, 옆으로 줄마다 $${k - 1}$쌍씩 $${2 * (k - 1)}$쌍이어서 모두 $${E}$쌍이다.`;
  const last = `따라서 구하는 경우의 수는 $${v}$이다.`;
  const pM = M * (M - 1);
  if (form === 0) {
    const f4 = fact(N - 4);
    const [D1, D2] = [pM - 2 * E1, pM - 2 * E2];
    const [G1, G2] = [4 * D1, 2 * (k - 2) * D2];
    const G1e = 4 * (pM - 2 * (E - 1));
    const G2e = 2 * (k - 2) * D1;
    const SE = 2 * E1 + (k - 2) * E2;
    const byA =
      k === 3
        ? `남은 의자 $4$개는 모두 네 귀퉁이여서 이웃한 의자가 $2$개씩이므로, A를 앉힌 뒤 B는 $1$가지씩이다. 그러므로 $2\\times 2\\times (4\\times 1)=${G1}$가지이다.`
        : `남은 의자 가운데 네 귀퉁이의 $4$개는 이웃한 의자가 $2$개, 나머지 $${2 * (k - 3)}$개는 $3$개이므로 A를 앉힌 뒤 B는 각각 $${M - 3}$가지, $${M - 4}$가지이다. 그러므로 $2\\times 2\\times (4\\times ${M - 3}+${2 * (k - 3)}\\times ${M - 4})=${G1}$가지이다.`;
    return {
      branch: GRID_BRANCH[0],
      form,
      slots: [k],
      answer: `$${v}$`,
      steps: twoRows(
        `${head} C와 D는 같은 열의 앞뒤 두 의자에 앉으므로, 그 열이 맨 왼쪽이나 맨 오른쪽 열인지 양 끝이 아닌 열인지로 나눈다. C, D가 앉은 의자가 든 이웃한 쌍은 남은 의자끼리의 쌍이 아니므로 뺀다.`,
        row(
          `C, D가 맨 왼쪽이나 맨 오른쪽 열에 앉으면 열을 고르는 $2$가지, C와 D의 앞뒤 차례 $2$가지이다. 이 열이 든 이웃한 쌍은 앞뒤 $1$쌍과 옆 $2$쌍이어서 남은 의자끼리의 이웃한 쌍은 $${E}-3=${E1}$쌍이다. A, B를 남은 $${M}$개 의자에 앉히는 $${pEq(M, 2)}$가지에서 이웃한 의자에 앉는 $2\\times ${E1}=${2 * E1}$가지를 빼면 $${D1}$가지이므로, 이 경우는 $2\\times 2\\times ${D1}=${G1}$가지이다.`,
          `C, D가 끝 열에 앉는 경우를 나누었으나 남은 의자에서 A, B가 이웃하지 않는 경우를 바르게 세지 못했다.`,
          // 검토(HC10302w 210 · 213 · 216): 기준 2가 허락한 «열마다 남는 쌍을 모두 더하는» 풀이의 앞 단계도 받는다.
          [
            `C, D가 맨 왼쪽이나 맨 오른쪽 열에 앉으면 열과 앞뒤 차례가 $2\\times 2$가지이다. ${byA} 또는 끝 열마다 남는 이웃한 쌍이 $${E1}$쌍임을 구해 열마다 남는 쌍의 합에 넣었다.`,
            G1,
          ],
          [
            `C와 D 사이의 쌍 하나만 빼어 남은 의자끼리의 이웃한 쌍을 $${E - 1}$쌍으로 세고 $2\\times 2\\times (${pM}-2\\times ${E - 1})=${G1e}$가지로 셌다.`,
            G1e,
          ],
          G1,
          (G1e + G2) * f4,
        ),
        `C, D가 양 끝이 아닌 열에 앉으면 남은 의자는 그 열의 왼쪽과 오른쪽으로 끊어진다.`,
        row(
          `이 경우는 열을 고르는 $${k - 2}$가지, 앞뒤 차례 $2$가지이다. 이 열이 든 이웃한 쌍은 앞뒤 $1$쌍과 옆 $4$쌍이어서 남은 의자끼리의 이웃한 쌍은 $${E}-5=${E2}$쌍이고, A, B는 $${pM}-2\\times ${E2}=${D2}$가지이므로 이 경우는 $${k - 2}\\times 2\\times ${D2}=${G2}$가지이다. 나머지 $${N - 4}$명을 남은 의자에 앉히는 $${factEq(N - 4)}$가지를 곱하면 $(${G1}+${G2})\\times ${f4}=${v}$이다.`,
          `C, D가 끝이 아닌 열에 앉는 경우를 세었으나 남은 의자끼리의 이웃한 쌍을 바르게 세지 못했거나, 두 경우를 더해 나머지 학생을 앉히는 경우와 곱하지 못했다.`,
          [
            `열마다 남는 이웃한 쌍을 모두 더하면 $2\\times ${E1}+${k - 2}\\times ${E2}=${SE}$쌍이다. C, D가 앉는 $${k}\\times 2$가지마다 A, B를 앉히는 $${pM}$가지에서 이웃한 경우를 빼면 $2\\times (${k}\\times ${pM}-2\\times ${SE})=${G1 + G2}$가지이고, 나머지 학생을 앉히면 $${G1 + G2}\\times ${f4}=${v}$이다.`,
            v,
          ],
          [
            `양 끝이 아닌 열에서도 남은 의자끼리의 이웃한 쌍을 $${E1}$쌍으로 보아 $(${G1}+${G2e})\\times ${f4}=${(G1 + G2e) * f4}$${ro((G1 + G2e) * f4)} 구했다.`,
            (G1 + G2e) * f4,
          ],
          v,
          (G1 + G2e) * f4,
        ),
        last,
      ),
    };
  }
  const f3 = fact(N - 3);
  const Y = gridCore(form, k);
  const pairs =
    form === 1
      ? row(
          `맨 왼쪽과 맨 오른쪽 열의 앞뒤 쌍 $2$개는 모서리 의자를 $2$개 써서 C는 $2$가지, 줄마다 양 끝의 옆 쌍 $4$개는 모서리 의자를 $1$개 써서 C는 $3$가지, 나머지 $${3 * k - 8}$쌍은 모서리 의자를 쓰지 않아 C는 $4$가지이다. 그러므로 A, B의 두 의자와 C의 의자를 정하는 경우는 $2\\times 2+4\\times 3+${3 * k - 8}\\times 4=${Y}$가지이다.`,
          `이웃한 두 의자가 모서리 의자를 쓰는지로 나누었으나 C가 앉을 수 있는 모서리 의자의 수를 바르게 세지 못했다.`,
          [
            `C를 먼저 모서리 의자 $4$개 가운데 하나에 앉히면, 그 의자가 든 이웃한 쌍 $2$개를 뺀 $${E - 2}$쌍 가운데 A, B의 두 의자를 고르므로 $4\\times ${E - 2}=${Y}$가지이다.`,
            Y,
          ],
          [
            `A, B가 모서리 의자에 앉을 수 있음을 생각하지 않아 C를 언제나 $4$가지로 세어 $${E}\\times 4=${4 * E}$가지로 셌다.`,
            4 * E,
          ],
          Y,
          2 * 4 * E * f3,
        )
      : row(
          `맨 왼쪽과 맨 오른쪽 열의 앞뒤 쌍 $2$개는 그 두 의자와 이웃한 의자가 $2$개, 줄마다 양 끝의 옆 쌍 $4$개는 $3$개, 나머지 $${3 * k - 8}$쌍은 $4$개이다. C는 A, B의 의자와 그 이웃한 의자를 뺀 곳에 앉으므로 A, B의 두 의자와 C의 의자를 정하는 경우는 $2\\times ${N - 4}+4\\times ${N - 5}+${3 * k - 8}\\times ${N - 6}=${Y}$가지이다.`,
          `이웃한 두 의자의 자리로 나누었으나 그 두 의자와 이웃한 의자의 수를 바르게 세지 못했다.`,
          [
            `이웃한 쌍 $${E}$개마다 C를 남은 $${N - 2}$개 의자에 앉히는 $${E}\\times ${N - 2}=${E * (N - 2)}$가지에서, C가 A나 B와 이웃한 $2\\times 2+4\\times 3+${3 * k - 8}\\times 4=${12 * k - 16}$가지를 빼면 $${Y}$가지이다.`,
            Y,
          ],
          [
            `어느 쌍이나 그 두 의자와 이웃한 의자가 $2$개라고 보아 $${E}\\times ${N - 4}=${E * (N - 4)}$가지로 셌다.`,
            E * (N - 4),
          ],
          Y,
          2 * E * (N - 4) * f3,
        );
  return {
    branch: GRID_BRANCH[form],
    form,
    slots: [k],
    answer: `$${v}$`,
    steps: twoRows(
      `${head} A, B가 앉는 이웃한 두 의자가 어디에 있는지에 따라 C가 앉을 수 있는 의자의 수가 달라지므로, 두 의자의 자리로 경우를 나눈다.`,
      pairs,
      `두 의자 안에서 A, B의 차례를 정하고, 나머지 $${N - 3}$명을 남은 의자에 앉힌다.`,
      row(
        `A, B의 차례는 $2$가지, 나머지 학생을 앉히는 경우는 $${factEq(N - 3)}$가지이므로 곱의 법칙에 의하여 $${Y}\\times 2\\times ${f3}=${v}$이다.`,
        `A, B의 차례와 나머지 학생을 앉히는 경우를 생각했으나 곱의 법칙으로 바르게 합치지 못했다.`,
        [
          `A의 의자를 먼저 정하고 B를 A와 이웃한 의자에 앉히면 이웃한 쌍마다 두 의자의 차례가 $2$가지씩 생기므로 A, B, C의 의자는 $2\\times ${Y}=${2 * Y}$가지이고, $${2 * Y}\\times ${f3}=${v}$이다.`,
          v,
        ],
        [
          `A, B의 차례를 생각하지 않아 $${Y}\\times ${f3}=${Y * f3}$${ro(Y * f3)} 구했다.`,
          Y * f3,
        ],
        v,
        Y * f3,
      ),
      last,
    ),
  };
}

const gridPairs = spec({
  key: "two-row-seats-pair-and-third",
  format: "서술형",
  difficulty: "심화상",
  title: "두 줄 의자에서 이웃한 둘과 다른 학생",
  ability: "reasoning",
  plan: "이웃한 두 의자가 끝 열 · 끝이 아닌 열 · 줄의 양 끝 · 그 밖 가운데 어디에 있는지로 경우를 나누어, 그때마다 다른 학생이 앉을 수 있는 의자나 남은 의자끼리의 이웃한 쌍을 센 뒤 곱의 법칙과 합의 법칙으로 합친다.",
  why: "짝이 차지한 두 의자의 자리에 따라 모서리 의자 · 이웃한 의자 · 남은 이웃 쌍의 수가 달라져, 한 가지 셈으로는 맞지 않는다.",
  concepts: [4, 3],
  pre: [LINE_UP, PRODUCT_RULE, SUM_RULE],
  prompt: GRID_FORMS,
  args: [],
  more: {
    domain:
      "가로 의자 k는 3~5, 두 줄. 발문 틀 셋(가로 여섯부터는 답이 천만을 넘어 셈이 길기만 하다)",
    when: "가로로 셋 이상이어야 끝 열과 끝이 아닌 열이 모두 있다.",
    branch:
      "앞뒤 짝과 떨어진 둘 / 이웃한 둘과 모서리 / 이웃한 둘과 떨어진 한 명",
    load: "의자 열 개 이하",
    each: () =>
      spread(grid([0, 1, 2], span(3, 5)), "two-row-seats-pair-and-third"),
    twin: (form, k) => [`${form},${k}`, `v:${gridValue(form, k)}`],
    audit: (form, k) => rubricFault(tryMake(() => makeGrid(form, k))),
    count: 9,
  },
  make: (form: number, k: number) => makeGrid(form, k),
  check([k], form) {
    fresh();
    const K = int(k);
    need(K >= 2 && K <= 6, "의자 수가 알맞지 않습니다.");
    const N = 2 * K;
    // 의자 s는 (Math.floor(s / K))줄의 (s % K)번째. A = s[0], B = s[1], C = s[2], D = s[3]
    const near = (s: number, t: number) =>
      (Math.floor(s / K) === Math.floor(t / K) &&
        Math.abs((s % K) - (t % K)) === 1) ||
      (s % K === t % K && s !== t);
    const corner = (s: number) => s % K === 0 || s % K === K - 1;
    if (form === 0) {
      const all = lines(range(0, N - 1), 4).filter(
        (s) => s[2] % K === s[3] % K && !near(s[0], s[1]),
      );
      const end = all.filter((s) => corner(s[2])).length;
      return res(all.length * fact(N - 4), [end], [all.length * fact(N - 4)]);
    }
    const ok =
      form === 1
        ? (s: readonly number[]) => near(s[0], s[1]) && corner(s[2])
        : (s: readonly number[]) =>
            near(s[0], s[1]) && !near(s[2], s[0]) && !near(s[2], s[1]);
    const all = count(lines(range(0, N - 1), 3), ok);
    return res(all * fact(N - 3), [all / 2], [all * fact(N - 3)]);
  },
});

/* ── 심화상 서술형: 뽑히지 않아도 되는 주자의 조건 ─────────────────────── */
// 결정적인 판단: 조건이 붙은 선수가 뽑히는지 안 뽑히는지로 먼저 나누고, 뽑히면 그 선수의 자리를 먼저 정한다.

const RELAY_HEAD =
  "선수 $@$명 가운데에서 $4$명을 뽑아 이어달리기의 $1$번부터 $4$번까지의 주자를 정하려고 한다. 이 선수 가운데 A와 B가 있다.";
const RELAY_FORMS = [
  `${RELAY_HEAD} A는 $1$번 주자로만, B는 $4$번 주자로만 달릴 수 있을 때, 주자를 정하는 경우의 수를 구하고, 그 과정을 서술하시오. (단, A나 B는 뽑히지 않을 수도 있다.)`,
  `${RELAY_HEAD} A는 B의 바로 앞 주자로만 달릴 수 있을 때, 주자를 정하는 경우의 수를 구하고, 그 과정을 서술하시오. (단, A는 뽑히지 않을 수도 있다.)`,
  `${RELAY_HEAD} A와 B는 함께 뽑히지 않고, A나 B가 뽑히면 $1$번이나 $4$번 주자로만 달릴 때, 주자를 정하는 경우의 수를 구하고, 그 과정을 서술하시오.`,
] as const;
const RELAY_BRANCH = [
  "A는 1번, B는 4번으로만",
  "A는 B의 바로 앞으로만",
  "A, B는 함께 뽑히지 않고 끝 주자로만",
] as const;
const relayValue = (form: number, n: number) =>
  [
    P(n - 2, 4) + 2 * P(n - 2, 3) + P(n - 2, 2),
    P(n - 1, 4) + 3 * P(n - 2, 2),
    P(n - 2, 4) + 4 * P(n - 2, 3),
  ][form];

function makeRelay(form: number, n: number): HighCase {
  const v = relayValue(form, n);
  const last = `따라서 주자를 정하는 경우의 수는 $${v}$이다.`;
  const [p4, p3, p2] = [P(n - 2, 4), P(n - 2, 3), P(n - 2, 2)];
  if (form === 0) {
    const Y = p4 + p3;
    const Z = p3 + p2;
    return {
      branch: RELAY_BRANCH[0],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: twoRows(
        `A가 뽑히는지로 먼저 나눈다. A가 뽑히면 $1$번 주자로 정해지고, B가 뽑히면 $4$번 주자로 정해진다.`,
        row(
          `A가 뽑히지 않을 때, B도 뽑히지 않으면 A, B를 뺀 $${n - 2}$명 가운데 $4$명을 늘어놓는 $${pEq(n - 2, 4)}$가지, B가 뽑히면 B는 $4$번이고 $1$ ~ $3$번에 $${n - 2}$명 가운데 $3$명을 늘어놓는 $${pEq(n - 2, 3)}$가지이므로 $${p4}+${p3}=${Y}$가지이다.`,
          `A가 뽑히지 않는 경우를 B가 뽑히는지로 나누었으나 그 수를 바르게 세지 못했다.`,
          [
            `A를 뺀 $${n - 1}$명 가운데 $4$명을 늘어놓는 $${pEq(n - 1, 4)}$가지에서 B가 $1$, $2$, $3$번 주자인 $3\\times ${p3}=${3 * p3}$가지를 빼면 $${P(n - 1, 4)}-${3 * p3}=${Y}$가지이다.`,
            Y,
          ],
          [
            `B의 조건을 쓰지 않아 A를 뺀 $${n - 1}$명 가운데 $4$명을 늘어놓는 $${pEq(n - 1, 4)}$가지로 셌다.`,
            P(n - 1, 4),
          ],
          Y,
          P(n - 1, 4) + Z,
        ),
        `A가 뽑히면 A는 $1$번 주자이고 $2$ ~ $4$번을 정하면 된다.`,
        row(
          `B가 뽑히지 않으면 $2$ ~ $4$번에 $${n - 2}$명 가운데 $3$명을 늘어놓는 $${p3}$가지, B가 뽑히면 B는 $4$번이고 $2$, $3$번에 $${pEq(n - 2, 2)}$가지이므로 $${p3}+${p2}=${Z}$가지이다. 두 경우는 겹치지 않으므로 $${Y}+${Z}=${v}$이다.`,
          `A가 뽑히는 경우를 나누었으나 그 수를 바르게 세지 못했거나 두 경우를 더하지 못했다.`,
          [
            `A가 $1$번이면 $2$, $3$번은 A, B를 뺀 $${n - 2}$명 가운데 $${pEq(n - 2, 2)}$가지, $4$번은 남은 $${n - 4}$명과 B 가운데 한 명인 $${n - 3}$가지이므로 $${p2}\\times ${n - 3}=${Z}$가지이고, $${Y}+${Z}=${v}$이다.`,
            v,
          ],
          [
            `A가 $1$번일 때 B의 조건을 쓰지 않아 $2$ ~ $4$번을 $${pEq(n - 1, 3)}$가지로 세어 $${Y}+${P(n - 1, 3)}=${Y + P(n - 1, 3)}$${ro(Y + P(n - 1, 3))} 구했다.`,
            Y + P(n - 1, 3),
          ],
          v,
          Y + P(n - 1, 3),
        ),
        last,
      ),
    };
  }
  if (form === 1) {
    const Y = P(n - 1, 4);
    const W = 3 * p2;
    return {
      branch: RELAY_BRANCH[1],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: twoRows(
        `A가 뽑히는지로 나눈다. A가 뽑히면 B도 뽑혀 A의 바로 다음 주자로 달린다.`,
        row(
          `A가 뽑히지 않으면 B에 대한 조건은 없으므로 A를 뺀 $${n - 1}$명 가운데 $4$명을 늘어놓는 $${pEq(n - 1, 4)}$가지이다.`,
          `A가 뽑히지 않는 경우를 따로 세었으나 그 수를 바르게 구하지 못했다.`,
          [
            `모든 경우 $${pEq(n, 4)}$가지에서 A가 뽑히는 경우 A의 순번 $4$가지와 나머지 순번의 $${pEq(n - 1, 3)}$가지로 $4\\times ${P(n - 1, 3)}=${4 * P(n - 1, 3)}$가지를 빼면 $${P(n, 4)}-${4 * P(n - 1, 3)}=${Y}$가지이다.`,
            Y,
          ],
          [`A를 뺄 때 B도 함께 빼어 $${pEq(n - 2, 4)}$가지로 셌다.`, p4],
          Y,
          p4 + W,
        ),
        `A가 뽑히면 A와 B는 연달아 달리고 A가 앞이다.`,
        row(
          `A, B가 달리는 두 순번은 ($1$, $2$), ($2$, $3$), ($3$, $4$)번의 $3$가지이고, 남은 두 순번에 A, B를 뺀 $${n - 2}$명 가운데 $${pEq(n - 2, 2)}$가지이므로 $3\\times ${p2}=${W}$가지이다. 두 경우는 겹치지 않으므로 $${Y}+${W}=${v}$이다.`,
          `A가 뽑히는 경우에 A, B의 순번을 정했으나 그 수를 바르게 세지 못했거나 두 경우를 더하지 못했다.`,
          [
            `A의 순번은 B가 바로 뒤에 올 수 있는 $1$, $2$, $3$번 가운데 하나여서 $3$가지이고, 그때마다 나머지 두 순번을 $${n - 2}\\times ${n - 3}=${p2}$가지로 정하므로 $${W}$가지이고, $${Y}+${W}=${v}$이다.`,
            v,
          ],
          [
            `A와 B의 차례를 바꾼 것도 세어 $2\\times 3\\times ${p2}=${2 * W}$가지로 세고 $${Y}+${2 * W}=${Y + 2 * W}$${ro(Y + 2 * W)} 구했다.`,
            Y + 2 * W,
          ],
          v,
          Y + 2 * W,
        ),
        last,
      ),
    };
  }
  const one = 4 * p3;
  return {
    branch: RELAY_BRANCH[2],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps: twoRows(
      `A와 B는 함께 뽑히지 않으므로 A, B가 모두 뽑히지 않는 경우와 둘 가운데 한 명만 뽑히는 경우로 나눈다.`,
      row(
        `A, B가 모두 뽑히지 않으면 나머지 $${n - 2}$명 가운데 $4$명을 늘어놓는 $${pEq(n - 2, 4)}$가지이다.`,
        `A, B가 모두 뽑히지 않는 경우를 따로 세었으나 그 수를 바르게 구하지 못했다.`,
        [
          `A, B를 뺀 $${n - 2}$명으로 $1$번부터 차례로 주자를 정하면 $${fallT(n - 2, 4)}=${p4}$가지이다.`,
          p4,
        ],
        [
          `A, B 가운데 한 명은 꼭 뽑아야 한다고 보아 이 경우를 $0$가지로 빠뜨렸다.`,
          0,
        ],
        p4,
        one,
      ),
      `A, B 가운데 한 명만 뽑히면 그 선수는 $1$번이나 $4$번 주자이다.`,
      row(
        `뽑힐 한 명은 A, B 가운데 $2$가지, 그 선수의 순번은 $1$번과 $4$번의 $2$가지, 나머지 세 순번에 A, B를 뺀 $${n - 2}$명 가운데 늘어놓는 $${pEq(n - 2, 3)}$가지이므로 $2\\times 2\\times ${p3}=${one}$가지이다. 두 경우는 겹치지 않으므로 $${p4}+${one}=${v}$이다.`,
        `한 명만 뽑히는 경우를 나누었으나 그 수를 바르게 세지 못했거나 두 경우를 더하지 못했다.`,
        [
          `A만 뽑히는 경우는 A의 순번 $2$가지와 나머지 $${p3}$가지로 $${2 * p3}$가지이고, B만 뽑히는 경우도 $${2 * p3}$가지이므로 $${2 * p3}+${2 * p3}=${one}$가지이고, $${p4}+${one}=${v}$이다.`,
          v,
        ],
        [
          `뽑힌 선수의 순번을 $1$번만 생각해 $2\\times ${p3}=${2 * p3}$가지로 세어 $${p4}+${2 * p3}=${p4 + 2 * p3}$${ro(p4 + 2 * p3)} 구했다.`,
          p4 + 2 * p3,
        ],
        v,
        p4 + 2 * p3,
      ),
      last,
    ),
  };
}

const relayChosen = spec({
  key: "relay-with-optional-runners",
  format: "서술형",
  difficulty: "심화상",
  title: "뽑히지 않아도 되는 주자의 조건",
  ability: "reasoning",
  plan: "조건이 붙은 선수가 뽑히는지로 먼저 나누고, 뽑히면 그 선수의 순번을 먼저 정한 뒤 나머지 순번을 순열로 세어 더한다.",
  why: "조건이 «뽑히면 이 순번»이어서 뽑히지 않는 경우까지 세어야 하고, 두 선수의 조건이 겹치는 경우를 다시 나누어야 한다.",
  concepts: [2, 1],
  pre: [PART_LINE, SUM_RULE, PRODUCT_RULE],
  prompt: RELAY_FORMS,
  args: [],
  more: {
    domain: "선수 n은 6~10. 발문 틀 셋",
    when: "A, B를 빼고도 네 명을 뽑을 수 있다(n-2가 4 이상).",
    branch:
      "A는 1번, B는 4번으로만 / A는 B의 바로 앞으로만 / A, B는 함께 뽑히지 않고 끝 주자로만",
    load: "선수 열 명 이하",
    each: () =>
      spread(grid([0, 1, 2], span(6, 10)), "relay-with-optional-runners"),
    twin: (form, n) => [`${form},${n}`, `v:${relayValue(form, n)}`],
    audit: (form, n) => rubricFault(tryMake(() => makeRelay(form, n))),
    count: 10,
  },
  make: (form: number, n: number) => makeRelay(form, n),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 6 && N <= 10, "선수 수가 알맞지 않습니다.");
    // 선수 0 = A, 1 = B. r[i]는 (i+1)번 주자
    const ok = [
      (r: readonly number[]) =>
        [0, -1].includes(r.indexOf(0)) && [3, -1].includes(r.indexOf(1)),
      (r: readonly number[]) =>
        r.indexOf(0) < 0 || r.indexOf(1) === r.indexOf(0) + 1,
      (r: readonly number[]) =>
        !(r.includes(0) && r.includes(1)) &&
        [0, 1].every((x) => !r.includes(x) || [0, 3].includes(r.indexOf(x))),
    ][form];
    const all = lines(range(0, N - 1), 4).filter(ok);
    // 첫 채점 줄의 값: A가 뽑히지 않는 경우(셋째 틀은 A도 B도 뽑히지 않는 경우)
    const first = all.filter(
      (r) => !r.includes(0) && (form < 2 || !r.includes(1)),
    ).length;
    return res(all.length, [first], [all.length]);
  },
});

/* ── 심화중 서술형: 잘못된 풀이 고치기 — 정해진 책을 넣어 꽂기 ─────────── */
// 결정적인 판단: «정해진 것을 넣는» 순열에서 그것의 자리를 r자리 가운데 정해야 하고, 여사건에서 무엇을 빼야 하는지
// (둘 다 넣는 경우는 빼지 않는다 · 빼는 것은 «둘 다»뿐이다)를 가린다. 풀이의 잘못을 찾아 고친다.

const FIX_HEAD =
  "서로 다른 책 $@$권 가운데 $@$권을 골라 책꽂이에 한 줄로 꽂으려고 한다. 이 책 가운데 A, B가 있다.";
const FIX_FORMS = [
  `${FIX_HEAD} A와 B를 모두 꽂는 경우의 수를 한 학생이 다음과 같이 구했다. «A와 B를 맨 앞의 두 자리에 차례로 꽂는 $2$가지에, 나머지 자리에 남은 책을 늘어놓는 경우의 수를 곱한다.» 이 풀이에서 잘못된 점을 밝히고, A와 B를 모두 꽂는 경우의 수를 바르게 구하는 과정을 서술하시오.`,
  `${FIX_HEAD} A와 B 가운데 적어도 한 권을 꽂는 경우의 수를 한 학생이 다음과 같이 구했다. «모든 경우의 수에서 A도 B도 꽂지 않는 경우의 수를 빼고, A와 B를 모두 꽂는 경우의 수를 한 번 더 뺀다.» 이 풀이에서 잘못된 점을 밝히고, A와 B 가운데 적어도 한 권을 꽂는 경우의 수를 바르게 구하는 과정을 서술하시오.`,
  `${FIX_HEAD} A는 꽂고 B는 꽂지 않는 경우의 수를 한 학생이 다음과 같이 구했다. «A를 꽂는 경우의 수에서 B를 꽂는 경우의 수를 뺀다.» 이 풀이에서 잘못된 점을 밝히고, A는 꽂고 B는 꽂지 않는 경우의 수를 바르게 구하는 과정을 서술하시오.`,
] as const;
const FIX_BRANCH = [
  "둘 다 꽂음 — 자리를 고르지 않음",
  "적어도 한 권 — 빼지 말 것을 뺌",
  "A만 꽂음 — 빼야 할 것을 잘못 고름",
] as const;
const fixValue = (form: number, n: number, r: number) =>
  [r * (r - 1) * P(n - 2, r - 2), P(n, r) - P(n - 2, r), r * P(n - 2, r - 1)][
    form
  ];

/** «k권 가운데 m권을 늘어놓는»(m = 1이면 «꽂는») — 남은 책을 모두 놓는다고 읽히지 않게(검토 HC10302w 158 등) */
const lay = (k: number, m: number, end = "는") =>
  `$${k}$권 가운데 $${m}$권을 ${m === 1 ? "꽂" : "늘어놓"}${end}`;

function makeFix(form: number, n: number, r: number): HighCase {
  const v = fixValue(form, n, r);
  const both = r * (r - 1) * P(n - 2, r - 2);
  const last = `따라서 구하는 경우의 수는 $${v}$이다.`;
  if (form === 0) {
    const rest = P(n - 2, r - 2);
    return {
      branch: FIX_BRANCH[0],
      form,
      slots: [n, r],
      answer: `$${v}$`,
      steps: twoRows(
        `A와 B의 자리를 먼저 정하고, 나머지 자리에 남은 책을 늘어놓는다.`,
        row(
          `A와 B는 맨 앞의 두 자리에만 오는 것이 아니라 $${r}$자리 가운데 어느 두 자리에도 올 수 있다. A의 자리 $${r}$가지, B의 자리 $${r - 1}$가지이므로 A, B를 꽂는 경우는 $${r}\\times ${r - 1}=${r * (r - 1)}$가지이고, 풀이는 이것을 $2$가지로 센 것이 잘못이다.`,
          `풀이의 잘못을 밝혔으나 A, B를 꽂는 경우를 바르게 세지 못했다.`,
          // 검토(HC10302w 157 · 159 · 161 · 164): 기준 2가 허락한 «전체에서 빼는» 풀이의 앞 단계
          startOf(
            `전체에서 빼는 방법으로 세기로 하고, A와 B가 맨 앞의 두 자리에만 오는 것이 아님을 밝혔다.`,
            r * (r - 1),
          ),
          [`풀이처럼 A와 B가 맨 앞의 두 자리에 온다고 보아 $2$가지로 셌다.`, 2],
          r * (r - 1),
          2 * rest,
        ),
        `나머지 $${r - 2}$자리에는 A, B를 뺀 ${lay(n - 2, r - 2, "는다")}.`,
        row(
          `나머지 자리를 채우는 경우는 $${pEq(n - 2, r - 2)}$가지이므로 곱의 법칙에 의하여 $${r * (r - 1)}\\times ${rest}=${v}$이다.`,
          `나머지 자리를 채우는 경우를 생각했으나 바르게 세지 못했거나 곱의 법칙으로 합치지 못했다.`,
          [
            `모든 경우 $${pEq(n, r)}$가지에서 A를 꽂지 않는 $${P(n - 1, r)}$가지와 B를 꽂지 않는 $${P(n - 1, r)}$가지를 빼고, 두 번 빠진 A도 B도 꽂지 않는 $${P(n - 2, r)}$가지를 더해도 $${P(n, r)}-${P(n - 1, r)}-${P(n - 1, r)}+${P(n - 2, r)}=${v}$이다.`,
            v,
          ],
          [
            `나머지 자리에 A, B를 빼지 않은 ${lay(n, r - 2, "아")} $${r * (r - 1)}\\times ${P(n, r - 2)}=${r * (r - 1) * P(n, r - 2)}$${ro(r * (r - 1) * P(n, r - 2))} 구했다.`,
            r * (r - 1) * P(n, r - 2),
          ],
          v,
          r * (r - 1) * P(n, r - 2),
        ),
        last,
      ),
    };
  }
  if (form === 1) {
    const [T, Q] = [P(n, r), P(n - 2, r)];
    const only = r * P(n - 2, r - 1);
    return {
      branch: FIX_BRANCH[1],
      form,
      slots: [n, r],
      answer: `$${v}$`,
      steps: twoRows(
        `«적어도 한 권을 꽂는 경우»의 여사건은 «A도 B도 꽂지 않는 경우»이다.`,
        row(
          `A와 B를 모두 꽂는 경우도 적어도 한 권을 꽂는 경우에 들어가므로 빼면 안 되고, 풀이는 이것을 한 번 더 뺀 것이 잘못이다. 빼야 하는 것은 A도 B도 꽂지 않는 경우뿐이고, 그 수는 A, B를 뺀 $${n - 2}$권 가운데 $${r}$권을 늘어놓는 $${pEq(n - 2, r)}$가지이다.`,
          `풀이의 잘못을 밝혔으나 빼야 하는 경우의 수를 바르게 세지 못했다.`,
          startOf(
            `A만 꽂는 경우, B만 꽂는 경우, 둘 다 꽂는 경우로 나누어 바로 세기로 하고, 둘 다 꽂는 경우도 구하는 경우에 들어가므로 빼면 안 된다고 밝혔다.`,
            Q,
          ),
          [
            `풀이처럼 A와 B를 모두 꽂는 $${both}$가지도 빼야 한다고 보아 빼는 경우를 $${Q}+${both}=${Q + both}$가지로 셌다.`,
            Q + both,
          ],
          Q,
          T - Q - both,
        ),
        `모든 경우는 $${n}$권 가운데 $${r}$권을 늘어놓는 것이다.`,
        row(
          `모든 경우는 $${pEq(n, r)}$가지이므로 구하는 경우의 수는 $${T}-${Q}=${v}$이다.`,
          `모든 경우와 빼는 경우를 구했으나 바르게 빼지 못했다.`,
          [
            `A만 꽂는 경우는 A의 자리 $${r}$가지와 나머지 $${r - 1}$자리에 A, B를 뺀 ${lay(n - 2, r - 1)} $${P(n - 2, r - 1)}$가지로 $${only}$가지, B만 꽂는 경우도 $${only}$가지, 둘 다 꽂는 경우는 $${r}\\times ${r - 1}\\times ${P(n - 2, r - 2)}=${both}$가지이므로 $${only}+${only}+${both}=${v}$이다.`,
            v,
          ],
          [
            `A를 꽂지 않는 경우만 빼어 $${T}-${P(n - 1, r)}=${T - P(n - 1, r)}$${ro(T - P(n - 1, r))} 구했다.`,
            T - P(n - 1, r),
          ],
          v,
          T - P(n - 1, r),
        ),
        last,
      ),
    };
  }
  const X = r * P(n - 1, r - 1);
  return {
    branch: FIX_BRANCH[2],
    form,
    slots: [n, r],
    answer: `$${v}$`,
    steps: twoRows(
      `A를 꽂는 경우 가운데 B도 꽂는 경우를 빼면 된다.`,
      row(
        `A를 꽂는 경우에서 빼야 하는 것은 B를 꽂는 모든 경우가 아니라 A와 B를 모두 꽂는 경우이다. 풀이대로 하면 A를 꽂는 경우와 B를 꽂는 경우의 수가 같아 $0$이 되는 것도 잘못임을 보여 준다. A와 B를 모두 꽂는 경우는 두 책의 자리 $${pEq(r, 2)}$가지와 나머지 $${r - 2}$자리에 남은 ${lay(n - 2, r - 2)} $${pEq(n - 2, r - 2)}$가지로 $${r * (r - 1)}\\times ${P(n - 2, r - 2)}=${both}$가지이다.`,
        `풀이의 잘못을 밝혔으나 빼야 하는 경우의 수를 바르게 세지 못했다.`,
        startOf(
          `B를 처음부터 빼고 A와 나머지 $${n - 2}$권만으로 꽂는 경우를 바로 세기로 하고, 풀이가 B를 꽂는 모든 경우를 뺀 것이 잘못임을 밝혔다.`,
          both,
        ),
        [
          `풀이처럼 B를 꽂는 경우 $${r}\\times ${P(n - 1, r - 1)}=${X}$가지를 뺐다.`,
          X,
        ],
        both,
        0,
      ),
      `A를 꽂는 경우는 A의 자리를 정한 뒤 나머지 $${r - 1}$자리에 남은 ${lay(n - 1, r - 1, "는다")}.`,
      row(
        `A를 꽂는 경우는 A의 자리 $${r}$가지와 나머지 자리의 $${pEq(n - 1, r - 1)}$가지로 $${r}\\times ${P(n - 1, r - 1)}=${X}$가지이므로 구하는 경우의 수는 $${X}-${both}=${v}$이다.`,
        `A를 꽂는 경우와 빼는 경우를 구했으나 바르게 빼지 못했다.`,
        [
          `B를 빼고 생각하면 A의 자리 $${r}$가지, 나머지 $${r - 1}$자리에 A, B를 뺀 ${lay(n - 2, r - 1)} $${pEq(n - 2, r - 1)}$가지이므로 $${r}\\times ${P(n - 2, r - 1)}=${v}$이다.`,
          v,
        ],
        [
          `A의 자리를 생각하지 않아 $${pEq(n - 2, r - 1)}$${ro(P(n - 2, r - 1))} 구했다.`,
          P(n - 2, r - 1),
        ],
        v,
        P(n - 2, r - 1),
      ),
      last,
    ),
  };
}

const fixIncluded = spec({
  key: "fix-solution-books-with-given",
  format: "서술형",
  difficulty: "심화중",
  title: "잘못된 풀이 고치기 — 정해진 책을 넣어 꽂기",
  ability: "reasoning",
  plan: "풀이가 빠뜨리거나 잘못 뺀 경우를 찾고, 정해진 책의 자리를 r자리 가운데 정하거나 여사건에서 빼야 할 것만 빼어 바르게 센다.",
  why: "정해진 책의 자리를 고르는 단계와 여사건의 대상을 가려야 풀이의 잘못이 보이고, 바로 세는 방법과 빼는 방법이 모두 쓰인다.",
  concepts: [2, 1],
  pre: [PART_LINE, SUM_RULE, PRODUCT_RULE],
  prompt: FIX_FORMS,
  args: [],
  more: {
    domain: "책 n은 5~8, 꽂는 권수 r은 3~5, r은 n-2 이하. 발문 틀 셋",
    when: "r이 3 이상이어야 맨 앞 두 자리 말고도 자리가 있고, n-2가 r 이상이어야 A도 B도 꽂지 않는 경우가 있다.",
    branch: "둘 다 꽂음 / 적어도 한 권 / A만 꽂음",
    load: "책 여덟 권 이하",
    each: () =>
      spread(
        grid([0, 1, 2], span(5, 8), span(3, 5)),
        "fix-solution-books-with-given",
      ),
    // 검토(HC10302w 157 · 163 · 164): 조건을 달리 읽은 수(둘 다 꽂음 · 둘 다 안 꽂음 · A만 · 적어도 한 권 ·
    // 적어도 한 권은 안 꽂음 · A를 꽂음) 가운데 정답과 같은 것이 없어야 한다. n = 2r 이면 둘 다 꽂음과 둘 다 안 꽂음이 같다.
    test: (form, n, r) =>
      (r > n - 2 && "A도 B도 꽂지 않는 경우가 없음") ||
      ([
        fixValue(0, n, r),
        P(n - 2, r),
        fixValue(2, n, r),
        fixValue(1, n, r),
        P(n, r) - fixValue(0, n, r),
        r * P(n - 1, r - 1),
      ].filter((x) => x === fixValue(form, n, r)).length > 1 &&
        "조건을 달리 읽은 수가 정답과 같음"),
    twin: (form, n, r) => [`${form},${n},${r}`, `v:${fixValue(form, n, r)}`],
    // 검토(HC10302w 62 · 157, 64 · 164, 63 · 162): 카드 유형(numbers-using-given-cards)과 세는 식이 같은 조건은 한쪽만.
    same: (form, n, r) =>
      form === 0
        ? [`ab-both:${n},${r}`]
        : form === 2
          ? [`ab-only:${n},${r}`]
          : [],
    audit: (form, n, r) => rubricFault(tryMake(() => makeFix(form, n, r))),
    count: 10,
  },
  make: (form: number, n: number, r: number) => makeFix(form, n, r),
  check([n, r], form) {
    fresh();
    const [N, R] = [int(n), int(r)];
    need(N >= 4 && N <= 9 && R >= 2 && R <= N, "책 수가 알맞지 않습니다.");
    const ok = [
      (s: readonly number[]) => s.includes(0) && s.includes(1),
      (s: readonly number[]) => s.includes(0) || s.includes(1),
      (s: readonly number[]) => s.includes(0) && !s.includes(1),
    ][form];
    const all = count(lines(range(0, N - 1), R), ok);
    // 첫 채점 줄의 값: A, B의 자리 / A도 B도 꽂지 않는 경우 / A와 B를 모두 꽂는 경우
    const first = [
      () => lines(range(1, R), 2).length,
      () =>
        count(
          lines(range(0, N - 1), R),
          (s) => !s.includes(0) && !s.includes(1),
        ),
      () =>
        count(lines(range(0, N - 1), R), (s) => s.includes(0) && s.includes(1)),
    ][form]();
    return res(all, [first], [all]);
  },
});

/* ── 응용 객관식: 빈칸이 남는 주차장 ──────────────────────────────────── */
// 결정적인 판단: 칸이 차보다 많아 빈칸이 남으므로, 차를 늘어놓는 것이 아니라 «차마다 칸을 고르는» 순열로 세고,
// 빈칸은 서로 구별되지 않으므로 빈칸끼리의 차례를 세지 않는다(빈칸 묶음은 하나로 본다).

const PARK_HEAD =
  "주차 칸 $@$개가 한 줄로 있는 주차장에 서로 다른 차 $@$대를 한 칸에 한 대씩 세울 때,";
const PARK_FORMS = [
  `${PARK_HEAD} 빈칸이 모두 이웃하여 한 덩어리를 이루는 경우의 수는?`,
  `${PARK_HEAD} 두 차 A, B가 이웃한 칸에 서는 경우의 수는?`,
  `${PARK_HEAD} 양 끝의 두 칸 가운데 적어도 한 칸이 비는 경우의 수는?`,
] as const;
const PARK_BRANCH = [
  "빈칸이 한 덩어리",
  "두 차가 이웃",
  "양 끝 가운데 빈칸",
] as const;
const parkValue = (form: number, n: number, m: number) =>
  [
    fact(m + 1),
    2 * (n - 1) * P(n - 2, m - 2),
    P(n, m) - m * (m - 1) * P(n - 2, m - 2),
  ][form];

function makeParking(form: number, n: number, m: number, pick: At): HighCase {
  const e = n - m;
  const v = parkValue(form, n, m);
  const all = P(n, m);
  const [fm, f1] = [fact(m), fact(m + 1)];
  const rest = P(n - 2, m - 2);
  const ends = m * (m - 1) * rest;
  const steps = [
    [
      `빈칸 $${e}$개는 서로 구별되지 않으므로, 이웃한 빈칸 $${e}$개를 한 덩어리로 보면 차 $${m}$대와 빈칸 덩어리 하나를 한 줄로 늘어놓는 것과 같다.`,
      `서로 다른 $${m + 1}$개를 한 줄로 늘어놓는 경우는 $${factEq(m + 1)}$가지이다.`,
      `빈칸 덩어리 안에서는 차례가 생기지 않으므로 구하는 경우의 수는 $${f1}$이다.`,
    ],
    [
      `이웃한 두 칸은 $${n - 1}$쌍이고, 그 두 칸에 A, B를 세우는 차례가 $2$가지이다.`,
      ...(m === 2
        ? [
            `세우는 차는 A, B 두 대이므로 구하는 경우의 수는 $${n - 1}\\times 2=${v}$이다.`,
          ]
        : [
            `남은 $${n - 2}$칸 가운데 나머지 차 $${m - 2}$대의 칸을 차례로 정하는 경우는 $${pEq(n - 2, m - 2)}$가지이다.`,
            `따라서 구하는 경우의 수는 $${n - 1}\\times 2\\times ${rest}=${v}$이다.`,
          ]),
    ],
    [
      `모든 경우는 차마다 칸을 차례로 정하는 것이므로 $${pEq(n, m)}$가지이다.`,
      m === 2
        ? `양 끝의 두 칸이 모두 차는 경우는 그 두 칸에 두 차를 세우는 $2\\times 1=${ends}$가지이고, 이때 다른 칸은 모두 빈다.`
        : `양 끝의 두 칸이 모두 차는 경우는 그 두 칸에 세울 차를 정하는 $${m}\\times ${m - 1}$가지와 나머지 차의 칸을 정하는 $${pEq(n - 2, m - 2)}$가지로 $${ends}$가지이다.`,
      `따라서 구하는 경우의 수는 $${all}-${ends}=${v}$이다.`,
    ],
  ][form];
  const slips = [
    [
      [
        fm,
        `빈칸 덩어리를 빼고 차 $${m}$대만 늘어놓아 $${factEq(m)}$${ro(fm)} 구했다.`,
      ],
      [
        m + 1,
        `빈칸 덩어리가 들어갈 자리만 세어 $${m + 1}$${eul(m + 1)} 답으로 썼다.`,
      ],
      [
        2 * fm,
        `빈칸이 맨 왼쪽이나 맨 오른쪽에만 모일 수 있다고 보아 $2\\times ${fm}=${2 * fm}$${ro(2 * fm)} 구했다.`,
      ],
      [
        (m - 1) * fm,
        `빈칸 덩어리가 차와 차 사이에만 들어간다고 보아 $${m - 1}\\times ${fm}=${(m - 1) * fm}$${ro((m - 1) * fm)} 구했다.`,
      ],
      [
        f1 * fact(e),
        `빈칸끼리도 차례가 있다고 보아 빈칸 덩어리 안의 차례 $${factEq(e)}$가지를 곱해 $${f1}\\times ${fact(e)}=${f1 * fact(e)}$${ro(f1 * fact(e))} 구했다.`,
      ],
      [all, `빈칸의 조건을 쓰지 않아 $${pEq(n, m)}$${ro(all)} 구했다.`],
      [
        2 * f1,
        `빈칸 덩어리의 앞뒤를 바꾸는 $2$가지를 곱해 $2\\times ${f1}=${2 * f1}$${ro(2 * f1)} 구했다.`,
      ],
      [
        (n - 1) * fm,
        `빈칸 덩어리가 들어갈 자리를 칸의 수에서 하나 뺀 $${n - 1}$가지로 세어 $${n - 1}\\times ${fm}=${(n - 1) * fm}$${ro((n - 1) * fm)} 구했다.`,
      ],
    ],
    [
      [
        (n - 1) * rest,
        `A, B의 차례를 생각하지 않아 $${n - 1}\\times ${rest}=${(n - 1) * rest}$${ro((n - 1) * rest)} 구했다.`,
      ],
      [
        2 * (n - 1),
        `A, B를 세우는 경우만 세어 $${n - 1}\\times 2=${2 * (n - 1)}$${ro(2 * (n - 1))} 구했다.`,
      ],
      [
        2 * fact(m - 1),
        `빈칸이 없는 것처럼 A, B를 한 묶음으로 보고 ${m === 2 ? "묶음 하나만 놓는 $1$가지에" : `묶음과 나머지 차를 늘어놓는 $${factEq(m - 1)}$가지에`} 묶음 안의 차례 $2$를 곱해 $${fact(m - 1)}\\times 2=${2 * fact(m - 1)}$${ro(2 * fact(m - 1))} 구했다.`,
      ],
      [
        2 * n * rest,
        `이웃한 두 칸을 $${n}$쌍으로 세어 $${n}\\times 2\\times ${rest}=${2 * n * rest}$${ro(2 * n * rest)} 구했다.`,
      ],
      [
        2 * (n - 1) * P(n - 1, m - 2),
        `A, B의 두 칸을 한 칸으로 보아 남은 칸을 $${n - 1}$개로 세어 $${n - 1}\\times 2\\times ${P(n - 1, m - 2)}=${2 * (n - 1) * P(n - 1, m - 2)}$${ro(2 * (n - 1) * P(n - 1, m - 2))} 구했다.`,
      ],
      [all, `A, B의 조건을 쓰지 않아 $${pEq(n, m)}$${ro(all)} 구했다.`],
      [
        all - v,
        `A, B가 이웃하지 않는 경우를 세어 $${all}-${v}=${all - v}$${ro(all - v)} 구했다.`,
      ],
      [
        2 * (n - 2) * rest,
        `한쪽 끝의 쌍 하나를 빠뜨려 이웃한 두 칸을 $${n - 2}$쌍으로 세어 $${n - 2}\\times 2\\times ${rest}=${2 * (n - 2) * rest}$${ro(2 * (n - 2) * rest)} 구했다.`,
      ],
    ],
    [
      [
        ends,
        `양 끝의 두 칸이 모두 차는 경우의 수 $${ends}$${eul(ends)} 답으로 썼다.`,
      ],
      [all, `양 끝의 조건을 쓰지 않아 $${pEq(n, m)}$${ro(all)} 구했다.`],
      [
        2 * P(n - 1, m),
        `왼쪽 끝이 비는 경우 $${P(n - 1, m)}$가지와 오른쪽 끝이 비는 경우 $${P(n - 1, m)}$가지를 겹치는 경우를 빼지 않고 더해 $${P(n - 1, m)}+${P(n - 1, m)}=${2 * P(n - 1, m)}$${ro(2 * P(n - 1, m))} 구했다.`,
      ],
      [
        2 * P(n - 1, m) - 2 * P(n - 2, m),
        `왼쪽 끝이 비는 경우와 오른쪽 끝이 비는 경우를 더한 $${P(n - 1, m)}+${P(n - 1, m)}=${2 * P(n - 1, m)}$가지에서 두 끝이 모두 비는 경우 $${P(n - 2, m)}$가지를 두 번 빼어 $${2 * P(n - 1, m)}-2\\times ${P(n - 2, m)}=${2 * P(n - 1, m) - 2 * P(n - 2, m)}$${ro(2 * P(n - 1, m) - 2 * P(n - 2, m))} 구했다.`,
      ],
      [
        P(n - 2, m),
        `두 끝이 모두 비는 경우만 세어 $${pEq(n - 2, m)}$${ro(P(n - 2, m))} 구했다.`,
      ],
      [
        all - m * (m - 1),
        `양 끝이 모두 차는 경우를 그 두 칸의 차만 정한 $${m}\\times ${m - 1}=${m * (m - 1)}$가지로 세어 $${all}-${m * (m - 1)}=${all - m * (m - 1)}$${ro(all - m * (m - 1))} 구했다.`,
      ],
      [
        P(n - 1, m),
        `한쪽 끝을 비워 두고 나머지 $${n - 1}$칸에 세우는 경우만 세어 $${pEq(n - 1, m)}$${ro(P(n - 1, m))} 구했다.`,
      ],
      [
        all - P(n - 2, m),
        `두 끝이 모두 비는 경우를 빼어 $${all}-${P(n - 2, m)}=${all - P(n - 2, m)}$${ro(all - P(n - 2, m))} 구했다.`,
      ],
    ],
  ][form] as [number, string][];
  return {
    branch: PARK_BRANCH[form],
    form,
    slots: [n, m],
    answer: `$${v}$`,
    steps,
    wrong: placed(v, slips, pick, all),
  };
}

const parking = spec({
  key: "parking-with-empty-spaces",
  format: "객관식",
  difficulty: "응용",
  title: "빈칸이 남는 주차장",
  ability: "understanding",
  idle: {
    slots: [0],
    why: "빈칸이 한 덩어리이면 차 m대와 빈칸 덩어리 하나를 늘어놓는 (m+1)!가지라 칸의 수와 관계없다 — 이 틀은 그것을 알아보는 문항이다(다른 두 틀은 칸의 수가 답을 바꾼다).",
  },
  plan: "칸이 차보다 많으므로 차마다 칸을 차례로 정하는 순열로 세고, 빈칸끼리는 구별하지 않는다. 조건이 붙은 칸이나 차부터 정하고, «적어도»는 모두 차는 경우를 뺀다.",
  why: "차를 늘어놓는 것과 칸을 고르는 것이 다르고, 빈칸이 구별되지 않음을 알아야 덩어리 안의 차례를 곱하지 않는다.",
  concepts: [2, 1],
  pre: [PRODUCT_RULE, SUM_RULE],
  prompt: PARK_FORMS,
  args: [],
  more: {
    domain: "칸 n은 5~8, 차 m은 2 이상 n-2 이하. 발문 틀 셋",
    when: "빈칸이 둘 이상이어야 «한 덩어리»가 조건이 되고, 차가 둘 이상이어야 두 차의 이웃과 양 끝이 모두 차는 경우가 있다.",
    branch: "빈칸이 한 덩어리 / 두 차가 이웃 / 양 끝 가운데 빈칸",
    load: "칸 여덟 개 이하",
    each: () =>
      withAtTurn(
        spread(
          grid([0, 1, 2], span(5, 8), span(2, 6)),
          "parking-with-empty-spaces",
        ),
      ),
    test: (form, n, m) =>
      (m > n - 2 && "빈칸이 하나 이하") ||
      (form === 0 && m < 3 && "보기가 모자람") ||
      // 검토(HC10302w 49): 조건을 거꾸로 읽은 수가 정답과 같으면 거꾸로 읽은 학생이 가려지지 않는다.
      (2 * parkValue(form, n, m) === P(n, m) &&
        "거꾸로 읽은 수가 정답과 같음") ||
      (form === 2 &&
        n === 2 * m &&
        "두 끝이 모두 차는 수와 모두 비는 수가 같음"),
    twin: (form, n, m) => [`${form},${n},${m}`, `v:${parkValue(form, n, m)}`],
    count: 10,
  },
  make: (form: number, n: number, m: number, pick: At) =>
    makeParking(form, n, m, pick),
  check([n, m], form) {
    fresh();
    const [N, M] = [int(n), int(m)];
    need(
      N >= 3 && N <= 9 && M >= 2 && M < N,
      "칸이나 차의 수가 알맞지 않습니다.",
    );
    // s[i]는 차 i가 선 칸(차 0 = A, 1 = B)
    const ok = [
      (s: readonly number[]) => {
        const empty = range(0, N - 1).filter((c) => !s.includes(c));
        return empty[empty.length - 1] - empty[0] === empty.length - 1;
      },
      (s: readonly number[]) => Math.abs(s[0] - s[1]) === 1,
      (s: readonly number[]) => !s.includes(0) || !s.includes(N - 1),
    ][form];
    return res(count(lines(range(0, N - 1), M), ok));
  },
});

/* ── 심화중 단답형: 두 경우의 수의 관계로 사람 수 구하기 ────────────────── */
// 결정적인 판단: 두 경우의 수를 순열의 수와 계승으로 나타낸 뒤 공통인 인수로 나누어 n에 대한 방정식(일차 · 이차)을
// 세우고, 자연수 조건(n ≥ r 등)으로 근을 가린다.

const BACK_FORMS = [
  "학생 $n$명이 한 줄로 설 때, 두 학생 A, B가 이웃하지 않는 경우의 수가 A, B가 이웃하는 경우의 수의 $@$배이다. $n$의 값을 구하시오.",
  "학생 $n$명 가운데 $@$명을 뽑아 한 줄로 세울 때, 학생 A가 뽑히지 않는 경우의 수가 A가 뽑히는 경우의 수의 $@$배이다. $n$의 값을 구하시오.",
  "학생 $n$명 가운데 $@$명을 뽑아 한 줄로 세울 때, 두 학생 A, B가 모두 뽑히지 않는 경우의 수가 A, B가 모두 뽑히는 경우의 수의 $@$배이다. $n$의 값을 구하시오.",
] as const;
const BACK_BRANCH = [
  "이웃의 비 — 일차",
  "한 사람이 뽑히는지의 비 — 일차",
  "두 사람이 뽑히는지의 비 — 이차",
] as const;
/** 발문의 수(첫째 틀은 [t], 나머지는 [r, t])에서 n. 없으면 0 */
const backValue = (form: number, r: number, t: number) => {
  if (form === 0) return 2 * t + 2;
  if (form === 1) return r * (t + 1);
  // (n-r)(n-r-1) = t r(r-1) 의 자연수 근
  for (let x = 1; x <= 20; x++)
    if (x * (x - 1) === t * r * (r - 1)) return r + x;
  return 0;
};

function makeBack(form: number, r: number, t: number): HighCase {
  const n = backValue(form, r, t);
  need(n > 0 && n <= 12, "n이 알맞은 자연수로 정해지지 않습니다.");
  if (form === 0) {
    return {
      branch: BACK_BRANCH[0],
      form,
      slots: [t],
      answer: `$${n}$`,
      steps: [
        `A, B를 한 묶음으로 보면 이웃하는 경우의 수는 묶음과 나머지 $(n-2)$명을 세우는 $(n-1)!$에 묶음 안의 차례 $2$를 곱한 $2\\times (n-1)!$이다.`,
        `이웃하지 않는 경우의 수는 $n!-2\\times (n-1)!=(n-2)\\times (n-1)!$이다.`,
        `$(n-2)\\times (n-1)!=${t}\\times 2\\times (n-1)!$에서 $(n-1)!>0$이므로 양변을 나누면 $n-2=${2 * t}$이다.`,
        `따라서 $n=${n}$이다.`,
      ],
    };
  }
  if (form === 1) {
    const [Pr, Pk] = [nP(1, r), nP(1, r - 1)];
    return {
      branch: BACK_BRANCH[1],
      form,
      slots: [r, t],
      answer: `$${n}$`,
      steps: [
        `A가 뽑히지 않으면 나머지 $(n-1)$명 가운데 $${r}$명을 뽑아 세우므로 $${Pr}$가지이다.`,
        `A가 뽑히면 A의 자리 $${r}$가지와 나머지 $${r - 1}$자리에 $(n-1)$명 가운데 늘어놓는 $${Pk}$가지이므로 $${r}\\times ${Pk}$가지이다.`,
        `$${Pr}=${Pk}\\times (n-${r})$이므로 $${Pk}\\times (n-${r})=${t}\\times ${r}\\times ${Pk}$에서 양변을 $${Pk}$${ro(r - 1)} 나누면 $n-${r}=${t * r}$이다.`,
        `따라서 $n=${n}$이다.`,
      ],
    };
  }
  const q = t * r * (r - 1);
  const x = n - r;
  const both =
    r === 2
      ? `A, B가 모두 뽑히면 두 자리에 A, B를 세우는 $2\\times 1=2$가지이다.`
      : `A, B가 모두 뽑히면 A, B의 자리를 정하는 $${r}\\times ${r - 1}$가지와 나머지 $${r - 2}$자리에 $(n-2)$명 가운데 늘어놓는 $${nP(2, r - 2)}$가지이므로 $${r * (r - 1)}\\times ${nP(2, r - 2)}$가지이다.`;
  const none =
    r === 2
      ? `A, B가 모두 뽑히지 않으면 $(n-2)$명 가운데 $2$명을 늘어놓으므로 $${nP(2, 2)}=(n-2)(n-3)$가지이다.`
      : `A, B가 모두 뽑히지 않으면 $(n-2)$명 가운데 $${r}$명을 늘어놓으므로 $${nP(2, r)}=${nP(2, r - 2)}\\times (n-${r})(n-${r + 1})$가지이다.`;
  const equation =
    r === 2
      ? `$(n-2)(n-3)=${t}\\times 2$에서 $n-2=x$로 놓으면 $x(x-1)=${q}$, 곧 $x^{2}-x-${q}=0$이다.`
      : `$${nP(2, r - 2)}\\times (n-${r})(n-${r + 1})=${t}\\times ${r * (r - 1)}\\times ${nP(2, r - 2)}$에서 양변을 $${nP(2, r - 2)}$${ro(r - 2)} 나누고 $n-${r}=x$로 놓으면 $x(x-1)=${q}$, 곧 $x^{2}-x-${q}=0$이다.`;
  return {
    branch: BACK_BRANCH[2],
    form,
    slots: [r, t],
    answer: `$${n}$`,
    steps: [
      both,
      none,
      equation,
      `$(x-${x})(x+${x - 1})=0$이고 $x=n-${r}$는 자연수이므로 $x=${x}$이다.`,
      `따라서 $n=${n}$이다.`,
    ],
  };
}
/** `{}_{n-d}\mathrm{P}_{k}`(수식 안의 글) */
const nP = (d: number, k: number) => `{}_{n-${d}}\\mathrm{P}_{${k}}`;

const backCount = spec({
  key: "people-count-from-ratio",
  format: "단답형",
  difficulty: "심화중",
  title: "두 경우의 수의 관계로 사람 수 구하기",
  ability: "reasoning",
  plan: "두 경우의 수를 순열의 수와 계승으로 나타내고, 공통인 인수로 나누어 n에 대한 일차 · 이차방정식을 세운 뒤 자연수 조건으로 근을 가린다.",
  why: "두 경우의 수에 같은 인수가 들어 있음을 보아야 방정식이 간단해지고, 이차방정식의 음수 근을 버려야 한다.",
  concepts: [2, 1],
  pre: [LINEAR, QUAD_FACTOR, PRODUCT_RULE],
  prompt: BACK_FORMS,
  args: [],
  more: {
    domain:
      "배수 t는 2 이상(«1배»는 쓰지 않는다). 첫째 틀은 t가 2~5(n은 6~12), 둘째 틀은 뽑는 수 r이 2~4, 셋째 틀은 r이 2~4 · t가 10 이하 가운데 n이 자연수로 정해지고 12 이하인 것",
    when: "셋째 틀은 x(x-1) = t r(r-1)이 자연수 근을 가져야 한다. 답 n이 같은 문항은 하나만 둔다.",
    branch:
      "이웃의 비 — 일차 / 한 사람이 뽑히는지의 비 — 일차 / 두 사람이 뽑히는지의 비 — 이차",
    load: "n이 열둘 이하",
    each: () =>
      spread(
        grid([0, 1, 2], span(2, 4), span(2, 10)),
        "people-count-from-ratio",
      ),
    test: (form, r, t) =>
      (form === 0 && r !== 2 && "첫째 틀은 r을 쓰지 않음") ||
      ((backValue(form, r, t) === 0 || backValue(form, r, t) > 12) &&
        "n이 정해지지 않음"),
    twin: (form, r, t) => [`${form},${r},${t}`, `v:${backValue(form, r, t)}`],
    count: 7,
  },
  make: (form: number, r: number, t: number) => makeBack(form, r, t),
  check(slots, form) {
    fresh();
    const nums = slots.map(int);
    const [r, t] = form === 0 ? [0, nums[0]] : nums;
    need(t >= 1 && t <= 10, "배수가 알맞지 않습니다.");
    const hits: number[] = [];
    for (let N = 2; N <= 13; N++) {
      if (form === 0) {
        // A, B의 자리만 늘어놓아도 나머지 학생을 세우는 수는 같다.
        const pairs = lines(range(0, N - 1), 2);
        const near = count(pairs, (s) => Math.abs(s[0] - s[1]) === 1);
        if (near > 0 && pairs.length - near === t * near) hits.push(N);
        continue;
      }
      if (N < r || N > 12) continue;
      const all = lines(range(0, N - 1), r);
      const yes =
        form === 1
          ? count(all, (s) => s.includes(0))
          : count(all, (s) => s.includes(0) && s.includes(1));
      const no =
        form === 1
          ? count(all, (s) => !s.includes(0))
          : count(all, (s) => !s.includes(0) && !s.includes(1));
      if (yes > 0 && no === t * yes) hits.push(N);
    }
    need(hits.length === 1, "n이 하나로 정해지지 않습니다.");
    return res(hits[0]);
  },
});

export const xk02More: readonly HighSpec[] = [
  gridPairs,
  relayChosen,
  fixIncluded,
  parking,
  backCount,
];
