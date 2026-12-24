/**
 * HC10302 순열 — 심화하 · 심화중.
 *
 * 순열의 수와 계승만 쓴다. 조합의 수와 그 기호, 같은 것이 있는 순열의 식, 원순열은 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { count, fresh, int, kinds, lines, need, range } from "./check";
import {
  P,
  fact,
  factEq,
  fallT,
  pEq,
  pT,
  placed,
  row,
  startOf,
  sumT,
  timesT,
  type At,
} from "./kit";
import {
  LINE_UP,
  MULTIPLE,
  OVERLAP,
  PRODUCT_RULE,
  ROLES,
  SUM_RULE,
} from "./names";

const list = (xs: readonly (number | string)[]) =>
  xs.map((x) => `$${x}$`).join(", ");
const ORD = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째"];
const without = (xs: readonly number[], d: number) => xs.filter((x) => x !== d);
const toNum = (t: readonly number[]) => Number(t.join(""));

/** 0부터 n까지의 숫자로 만든 r자리 수 가운데 m보다 큰 수를 앞자리부터 견주어 센다. */
function above(n: number, r: number, m: number, digits = range(0, n)) {
  const ds = `${m}`.split("").map(Number);
  need(ds.length === r, "자리의 수가 다릅니다.");
  const parts: { head: number[]; bigger: number[]; each: number }[] = [];
  let avail = [...digits];
  let whole = true;
  for (let i = 0; i < r; i++) {
    const bigger = avail.filter((d) => d > ds[i] && !(i === 0 && d === 0));
    const each = P(avail.length - 1, r - i - 1);
    if (bigger.length) parts.push({ head: ds.slice(0, i), bigger, each });
    if (!avail.includes(ds[i]) || (i === 0 && ds[i] === 0)) {
      whole = false;
      break;
    }
    avail = without(avail, ds[i]);
  }
  const counts = parts.map((p) => p.bigger.length * p.each);
  return {
    parts,
    counts,
    v: counts.reduce((s, c) => s + c, 0),
    /** m 자신을 만들 수 있는가 */
    whole,
  };
}

export const k02b: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "two-place-restrictions",
    format: "객관식",
    difficulty: "심화하",
    title: "두 사람이 설 수 없는 자리가 정해진 줄 세우기",
    ability: "reasoning",
    plan: "조건을 어기는 경우를 사람마다 세어 모든 경우에서 빼고, 두 사람이 함께 조건을 어기는 경우를 한 번 더한다.",
    why: "두 조건을 함께 어기는 경우가 두 번 빠지므로 한 번 더해 주어야 한다.",
    concepts: [2],
    pre: [LINE_UP, OVERLAP],
    prompt: [
      `학생 $@$명이 한 줄로 설 때, 이 가운데 두 학생 A, B에 대하여 A는 맨 앞에 서지 않고 B는 맨 뒤에 서지 않는 경우의 수는?`,
      `학생 $@$명이 한 줄로 설 때, 이 가운데 두 학생 A, B에 대하여 A는 맨 앞에 서지 않고 B는 맨 앞에도 맨 뒤에도 서지 않는 경우의 수는?`,
    ],
    args: [
      [4, 1, 1],
      [5, 0, 2],
      [6, 0, 3],
      [6, 1, 4],
      [7, 0, 5],
    ] as [n: number, form: 0 | 1, at: At][],
    make(n: number, form: 0 | 1, at: At) {
      const all = fact(n);
      const one = fact(n - 1);
      const two = fact(n - 2);
      const bEnds = form ? 2 : 1;
      const v = all - one - bEnds * one + two;
      const bText = form ? `맨 앞이나 맨 뒤에 서는` : `맨 뒤에 서는`;
      return {
        form,
        branch: form ? "B는 양 끝 모두 안 됨" : "A, B가 한 끝씩 안 됨",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `모든 경우는 $${factEq(n)}$가지이다. 여기서 A가 맨 앞에 서는 경우와 B가 ${bText} 경우를 빼면 된다.`,
          `A가 맨 앞에 서는 경우는 나머지 $${n - 1}$명을 세우는 $${n - 1}!=${one}$가지이고, B가 ${bText} 경우는 ${form ? `B가 설 끝을 정하는 $2$가지마다 나머지를 세우는 $${n - 1}!$가지이므로 $2\\times ${one}=${2 * one}$가지` : `$${n - 1}!=${one}$가지`}이다.`,
          `A가 맨 앞에 서고 B가 맨 뒤에 서는 경우는 두 경우에 모두 들어 두 번 빠졌으므로 한 번 더한다. 이 경우는 나머지 $${n - 2}$명을 세우는 $${n - 2}!=${two}$가지이다.${form ? ` A가 맨 앞에 서면 B는 맨 앞에 설 수 없으므로 이것뿐이다.` : ""}`,
          `따라서 구하는 경우의 수는 $${all}-${one}-${bEnds * one}+${two}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              all - one - bEnds * one,
              `두 조건을 함께 어기는 경우를 더하지 않아 $${all}-${one}-${bEnds * one}=${all - one - bEnds * one}$로 구했다.`,
            ],
            [
              all - one - bEnds * one - two,
              `두 조건을 함께 어기는 경우를 한 번 더 빼어 $${all}-${one}-${bEnds * one}-${two}=${all - one - bEnds * one - two}$로 구했다.`,
            ],
            [
              all - one,
              `A의 조건만 생각하여 $${all}-${one}=${all - one}$으로 구했다.`,
            ],
            [
              form ? (n - 1) * (n - 2) * two : (n - 1) * (n - 1) * two,
              form
                ? `A가 설 자리 $${n - 1}$가지와 B가 설 자리 $${n - 2}$가지를 따로 곱해 $${timesT([n - 1, n - 2, two])}=${(n - 1) * (n - 2) * two}$로 구했다.`
                : `A가 설 자리 $${n - 1}$가지와 B가 설 자리 $${n - 1}$가지를 따로 곱해 $${timesT([n - 1, n - 1, two])}=${(n - 1) * (n - 1) * two}$로 구했다.`,
            ],
            [
              (n - 2) * (n - 3) * two,
              `A와 B가 모두 양 끝에 설 수 없다고 보아 $${timesT([n - 2, n - 3, two])}=${(n - 2) * (n - 3) * two}$로 구했다.`,
            ],
            [
              all - two,
              `두 조건을 함께 어기는 경우만 빼어 $${all}-${two}=${all - two}$로 구했다.`,
            ],
            [all, `조건을 쓰지 않고 $${n}!=${all}$로 구했다.`],
            [two, `두 조건을 함께 어기는 경우의 수 $${two}$를 답으로 썼다.`],
            [
              one + bEnds * one - two,
              `조건을 어기는 경우의 수 $${one}+${bEnds * one}-${two}=${one + bEnds * one - two}$를 답으로 썼다.`,
            ],
          ],
          at,
          all,
        ),
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 4 && N <= 7, "조건이 알맞지 않습니다.");
      const all = lines(range(1, N));
      // A는 1, B는 2
      const ok = (t: number[]) =>
        t[0] !== 1 && t[N - 1] !== 2 && (form === 0 || t[0] !== 2);
      return res(count(all, ok));
    },
  }),
  spec({
    key: "adjacent-and-separated-pairs",
    format: "객관식",
    difficulty: "심화하",
    title: "두 쌍의 이웃하는 조건과 이웃하지 않는 조건",
    ability: "reasoning",
    plan: "이웃하는 쌍은 묶고, 이웃하지 않는 쌍은 나머지를 세운 뒤 그 사이와 양 끝에 넣거나, 이웃하는 경우를 빼고 겹친 경우를 더한다.",
    why: "조건마다 묶기, 사이에 넣기, 빼고 더하기 가운데 알맞은 방법을 골라야 한다.",
    concepts: [4],
    pre: [LINE_UP, OVERLAP],
    prompt: [
      `학생 $@$명이 한 줄로 설 때, 이 가운데 네 학생 A, B, C, D에 대하여 A와 B는 이웃하고 C와 D는 이웃하지 않는 경우의 수는?`,
      `학생 $@$명이 한 줄로 설 때, 이 가운데 네 학생 A, B, C, D에 대하여 A와 B가 이웃하지 않고 C와 D도 이웃하지 않는 경우의 수는?`,
    ],
    args: [
      [7, 1, 1],
      [5, 0, 2],
      [7, 0, 3],
      [6, 0, 4],
      [8, 1, 5],
    ] as [n: number, form: 0 | 1, at: At][],
    make(n: number, form: 0 | 1, at: At) {
      const all = fact(n);
      const one = fact(n - 1);
      const two = fact(n - 2);
      if (form === 0) {
        const units = fact(n - 3);
        const gaps = P(n - 2, 2);
        const v = 2 * units * gaps;
        return {
          form,
          branch: "한 쌍은 이웃하고 한 쌍은 이웃하지 않음",
          slots: [n],
          answer: `$${v}$`,
          steps: [
            `A와 B를 한 묶음으로 보고, 먼저 C, D를 뺀 묶음 $1$개와 나머지 학생 $${n - 4}$명, 모두 $${n - 3}$개를 한 줄로 세운다. 이 경우는 $${factEq(n - 3)}$가지이다.`,
            `묶음 안에서 A, B가 서는 차례가 $2$가지이다.`,
            `C와 D가 이웃하지 않으려면 세운 $${n - 3}$개의 사이와 양 끝, 모두 $${n - 2}$곳 가운데 서로 다른 곳에 한 명씩 서야 하므로 $${pEq(n - 2, 2)}$가지이다. C나 D는 A와 B 사이에 설 수 없으므로 A와 B가 이웃하는 것은 그대로이다.`,
            `따라서 곱의 법칙에 의하여 $${timesT([units, 2, gaps])}=${v}$이다.`,
          ],
          wrong: placed(
            v,
            [
              [
                units * gaps,
                `묶음 안에서 A, B의 차례를 곱하지 않아 $${units}\\times ${gaps}=${units * gaps}$로 구했다.`,
              ],
              ...(n - 4 >= 2
                ? ([
                    [
                      2 * units * P(n - 4, 2),
                      `C와 D가 양 끝에는 설 수 없다고 보아 $${timesT([units, 2])}\\times ${pT(n - 4, 2)}=${2 * units * P(n - 4, 2)}$로 구했다.`,
                    ],
                  ] as [number, string][])
                : []),
              [
                2 * units * (n - 2) ** 2,
                `C와 D가 같은 곳에 설 수도 있다고 보아 $${timesT([units, 2, n - 2, n - 2])}=${2 * units * (n - 2) ** 2}$로 구했다.`,
              ],
              [
                2 * one,
                `C와 D의 조건을 쓰지 않고 A와 B가 이웃하는 경우만 세어 $2\\times ${n - 1}!=${2 * one}$로 구했다.`,
              ],
              [
                4 * two,
                `C와 D도 이웃하는 경우를 세어 $2\\times 2\\times ${n - 2}!=${4 * two}$로 구했다.`,
              ],
              [
                all - 2 * one,
                `A와 B가 이웃하지 않는 경우를 세어 $${all}-${2 * one}=${all - 2 * one}$으로 구했다.`,
              ],
            ],
            at,
            all,
          ),
        };
      }
      const v = all - 4 * one + 4 * two;
      const strict = n >= 7 ? fact(n - 4) * P(n - 3, 4) : 0;
      return {
        form,
        branch: "두 쌍 모두 이웃하지 않음",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `모든 경우 $${factEq(n)}$가지에서 A와 B가 이웃하는 경우와 C와 D가 이웃하는 경우를 빼고, 두 쌍이 모두 이웃하는 경우를 한 번 더한다.`,
          `A와 B가 이웃하는 경우는 두 사람을 묶어 $${n - 1}$개를 세우고 묶음 안의 차례 $2$가지를 곱하므로 $2\\times ${n - 1}!=${2 * one}$가지이고, C와 D가 이웃하는 경우도 $${2 * one}$가지이다.`,
          `두 쌍이 모두 이웃하는 경우는 두 묶음과 나머지 학생, 모두 $${n - 2}$개를 세우고 묶음마다 차례 $2$가지를 곱하므로 $2\\times 2\\times ${n - 2}!=${4 * two}$가지이다. 이 경우는 앞의 두 경우에 모두 들어 두 번 빠졌다.`,
          `따라서 구하는 경우의 수는 $${all}-${2 * one}-${2 * one}+${4 * two}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              all - 4 * one + 2 * two,
              `두 쌍이 모두 이웃하는 경우의 묶음 안 차례를 한 쌍만 곱해 $${all}-${4 * one}+${2 * two}=${all - 4 * one + 2 * two}$로 구했다.`,
            ],
            [
              all - 2 * one,
              `A와 B의 조건만 생각하여 $${all}-${2 * one}=${all - 2 * one}$으로 구했다.`,
            ],
            [
              all - 4 * one + two,
              `두 쌍이 모두 이웃하는 경우의 묶음 안 차례를 곱하지 않아 $${all}-${4 * one}+${two}=${all - 4 * one + two}$로 구했다.`,
            ],
            ...(n >= 7
              ? ([
                  [
                    strict,
                    `네 학생 가운데 누구끼리도 이웃하지 않아야 한다고 보아 나머지 학생 사이와 양 끝에 네 학생을 세워 $${fact(n - 4)}\\times ${pT(n - 3, 4)}=${strict}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              all - 4 * two,
              `두 쌍이 모두 이웃하는 경우만 빼어 $${all}-${4 * two}=${all - 4 * two}$으로 구했다.`,
            ],
            [
              4 * two,
              `두 쌍이 모두 이웃하는 경우의 수 $${4 * two}$를 답으로 썼다.`,
            ],
            [
              all - (all - 4 * one + 4 * two),
              `적어도 한 쌍이 이웃하는 경우의 수 $${2 * one}+${2 * one}-${4 * two}=${all - v}$를 답으로 썼다.`,
            ],
            [
              all - 2 * one + 4 * two,
              `A와 B가 이웃하는 경우만 빼고 두 쌍이 모두 이웃하는 경우를 더해 $${all}-${2 * one}+${4 * two}=${all - 2 * one + 4 * two}$로 구했다.`,
            ],
            [all, `조건을 쓰지 않고 $${n}!=${all}$로 구했다.`],
          ],
          at,
          all,
        ),
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 5 && N <= 8, "조건이 알맞지 않습니다.");
      const all = lines(range(1, N));
      const near = (t: number[], x: number, y: number) =>
        Math.abs(t.indexOf(x) - t.indexOf(y)) === 1;
      // A, B, C, D는 1, 2, 3, 4
      const ok = (t: number[]) =>
        (form === 0 ? near(t, 1, 2) : !near(t, 1, 2)) && !near(t, 3, 4);
      return res(count(all, ok));
    },
  }),
  spec({
    key: "kth-number-with-zero",
    format: "단답형",
    difficulty: "심화하",
    title: "0이 든 카드로 만든 수를 작은 수부터 늘어놓을 때 k번째 수",
    ability: "reasoning",
    plan: "맨 앞자리부터 차례로, 그 자리의 숫자마다 만들어지는 수의 개수를 순열의 수로 구해 k번째 수가 든 묶음을 좁혀 간다.",
    why: "맨 앞자리에 0이 올 수 없는 것과 자리마다 묶음의 크기가 달라지는 것을 함께 따져야 한다.",
    concepts: [5],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만든 $@$자리 자연수를 작은 수부터 차례로 늘어놓을 때, $@$번째 수를 구하시오.`,
    args: [
      [4, 5, 50],
      [5, 4, 130],
      [5, 3, 57],
      [6, 3, 100],
      [4, 4, 62],
    ] as [n: number, r: number, k: number][],
    make(n: number, r: number, k: number) {
      need(k <= n * P(n, r - 1), "그만큼 많은 수가 없습니다.");
      let avail = range(0, n);
      let kk = k;
      const head: number[] = [];
      const text: string[] = [];
      for (let i = 0; i < r; i++) {
        const cand = avail.filter((d) => !(i === 0 && d === 0));
        const each = P(avail.length - 1, r - i - 1);
        const q = Math.floor((kk - 1) / each);
        const d = cand[q];
        const skip = cand.slice(0, q);
        const where =
          i === 0
            ? `맨 앞자리가`
            : `$${head.join("")}$으로 시작하고 ${ORD[i]} 자리가`;
        const inside =
          i === 0
            ? `맨 앞자리가 $${d}$인`
            : `$${[...head, d].join("")}$으로 시작하는`;
        if (each === 1) {
          text.push(
            `$${head.join("")}$으로 시작하는 수 가운데 ${ORD[i]} 자리의 숫자는 남은 숫자 ${list(cand)} 가운데 $${q + 1}$번째로 작은 $${d}$이다.`,
          );
        } else if (q === 0) {
          text.push(
            `${where} $${d}$인 수는 $${each}$개이므로 구하는 수는 ${inside} 수 가운데 $${kk}$번째이다.`,
          );
        } else {
          text.push(
            `${where} ${list(skip)}인 수는 ${q === 1 ? `$${each}$개` : `저마다 $${each}$개씩 모두 $${q}\\times ${each}=${q * each}$개`}이므로 구하는 수는 ${inside} 수 가운데 $${kk}-${q * each}=${kk - q * each}$번째이다.`,
          );
        }
        kk -= q * each;
        head.push(d);
        avail = without(avail, d);
        if (kk === 1 && i < r - 1) {
          const rest = [...avail].sort((x, y) => x - y).slice(0, r - i - 1);
          text.push(
            `${inside} 수 가운데 첫째 수는 남은 자리에 남은 숫자를 작은 것부터 놓은 수이므로 뒤의 자리는 ${list(rest)}이다.`,
          );
          head.push(...rest);
          break;
        }
      }
      const v = toNum(head);
      return {
        branch: r === n + 1 ? "카드를 모두 씀" : "카드를 일부만 씀",
        slots: [n, r, k],
        answer: `$${v}$`,
        steps: [
          `맨 앞자리에는 $0$이 올 수 없다. 맨 앞자리를 정하면 남은 자리는 남은 카드를 늘어놓으므로, 맨 앞자리의 숫자마다 만들 수 있는 수는 $${pEq(n, r - 1)}$개이다.`,
          ...text,
          `따라서 구하는 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, r, k]) {
      fresh();
      const [N, R, K] = [int(n), int(r), int(k)];
      need(N >= 3 && N <= 6 && R >= 3 && R <= N + 1, "조건이 알맞지 않습니다.");
      const all = lines(range(0, N), R)
        .filter((t) => t[0] !== 0)
        .map(toNum)
        .sort((x, y) => x - y);
      need(K >= 1 && K <= all.length, "그만큼 많은 수가 없습니다.");
      return res(all[K - 1], [count(all, (x) => `${x}`[0] === "1")]);
    },
  }),
  spec({
    key: "two-shelves-same-shelf",
    format: "단답형",
    difficulty: "심화하",
    title: "두 칸으로 된 책꽂이에서 두 권이 같은 칸에 꽂히는 경우",
    ability: "problem_solving",
    plan: "두 권이 위 칸에 꽂히는 경우와 아래 칸에 꽂히는 경우로 나누어 두 권의 자리를 순열로 세고, 나머지 책을 남은 자리에 꽂는 경우를 곱한다.",
    why: "칸마다 자리의 수가 달라 칸으로 경우를 나누어야 하고, 이웃하지 않는 조건은 이웃하는 자리를 빼야 한다.",
    concepts: [2, 4],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: [
      `위 칸에는 책을 꽂을 자리 $@$개가, 아래 칸에는 책을 꽂을 자리 $@$개가 저마다 한 줄로 놓인 책꽂이가 있다. 서로 다른 책 $@$권을 자리마다 한 권씩 꽂아 자리를 모두 채울 때, 정해진 두 권의 책이 같은 칸에 꽂히는 경우의 수를 구하시오.`,
      `위 칸에는 책을 꽂을 자리 $@$개가, 아래 칸에는 책을 꽂을 자리 $@$개가 저마다 한 줄로 놓인 책꽂이가 있다. 서로 다른 책 $@$권을 자리마다 한 권씩 꽂아 자리를 모두 채울 때, 정해진 두 권의 책이 같은 칸에 꽂히되 서로 이웃하지 않는 경우의 수를 구하시오.`,
    ],
    args: [
      [3, 3, 0],
      [2, 4, 0],
      [3, 4, 0],
      [3, 4, 1],
      [4, 4, 1],
    ] as [p: number, q: number, form: 0 | 1][],
    make(p: number, q: number, form: 0 | 1) {
      const pairs = (k: number) => (form ? P(k, 2) - 2 * (k - 1) : P(k, 2));
      const [up, down] = [pairs(p), pairs(q)];
      const rest = fact(p + q - 2);
      const v = (up + down) * rest;
      const line = (k: number, name: string, w: number) =>
        form
          ? `${name}에서 두 권을 꽂는 경우는 $${pT(k, 2)}=${P(k, 2)}$가지 가운데 이웃한 두 자리 $${k - 1}$쌍에 차례 $2$가지씩 꽂는 $${2 * (k - 1)}$가지를 빼어 $${P(k, 2)}-${2 * (k - 1)}=${w}$가지`
          : `${name}에서 두 권을 꽂는 경우는 $${pEq(k, 2)}$가지`;
      return {
        form,
        branch: form ? "같은 칸이되 이웃하지 않음" : "같은 칸",
        slots: [p, q, p + q],
        answer: `$${v}$`,
        steps: [
          `정해진 두 권이 위 칸에 꽂히는 경우와 아래 칸에 꽂히는 경우로 나눈다. 두 경우는 겹치지 않는다.`,
          `${line(p, "위 칸", up)}, ${line(q, "아래 칸", down)}이므로 두 권의 자리를 정하는 경우는 $${up}+${down}=${up + down}$가지이다.`,
          `두 권의 자리를 정한 뒤 나머지 $${p + q - 2}$권을 남은 $${p + q - 2}$자리에 꽂는 경우는 $${factEq(p + q - 2)}$가지이다.`,
          `따라서 구하는 경우의 수는 $${up + down}\\times ${rest}=${v}$이다.`,
        ],
      };
    },
    check([p, q, books], form) {
      fresh();
      const [Pn, Q] = [int(p), int(q)];
      need(Pn >= 2 && Q >= 2 && Pn + Q <= 8, "조건이 알맞지 않습니다.");
      need(int(books) === Pn + Q, "책의 권수가 자리의 수와 다릅니다.");
      // 자리 0..Pn-1은 위 칸, 그 뒤는 아래 칸. 정해진 두 권은 1, 2
      const all = lines(range(1, Pn + Q));
      const shelf = (i: number) => (i < Pn ? 0 : 1);
      const ok = (t: number[]) => {
        const [x, y] = [t.indexOf(1), t.indexOf(2)];
        if (shelf(x) !== shelf(y)) return false;
        return form === 0 || Math.abs(x - y) !== 1;
      };
      return res(count(all, ok), [lines(range(1, Pn + Q - 2)).length]);
    },
  }),
  spec({
    key: "exactly-k-between",
    format: "서술형",
    difficulty: "심화하",
    title: "두 사람 사이에 서는 사람 수가 정해진 범위인 줄 세우기",
    ability: "reasoning",
    plan: "사이에 서는 사람 수로 경우를 나누고, 경우마다 사이에 설 사람을 순서까지 정한 뒤 두 사람과 함께 한 묶음으로 보아 줄을 세운다.",
    why: "사이에 서는 사람 수로 경우를 나누는 것과, 경우마다 사이에 설 사람을 늘어놓은 뒤 묶음을 세우는 것을 함께 판단해야 한다.",
    concepts: [4, 1],
    pre: [LINE_UP, PRODUCT_RULE, SUM_RULE],
    prompt: `학생 $@$명이 한 줄로 설 때, 두 학생 A, B 사이에 다른 학생이 $1$명 이상 $@$명 이하 서는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [5, 2],
      [6, 2],
      [6, 3],
      [7, 2],
      [7, 3],
    ] as [n: number, k: number][],
    make(n: number, k: number) {
      const js = range(1, k);
      const cs = js.map((j) => P(n - 2, j) * fact(n - j - 1) * 2);
      const v = cs.reduce((s, c) => s + c, 0);
      const spots = js.map((j) => n - j - 1);
      const S = spots.reduce((s, c) => s + c, 0);
      const one = (m: number) => (m === 1 ? "한 " : `$${m}$`);
      const caseT = (j: number, c: number) =>
        `사이에 ${one(j)}명이면 사이에 세우는 $${j === 1 ? `${n - 2}` : pEq(n - 2, j)}$가지, 묶음과 나머지 ${one(n - j - 2)}명을 세우는 $${factEq(n - j - 1)}$가지, A와 B의 차례 $2$가지로 $${timesT([P(n - 2, j), fact(n - j - 1), 2])}=${c}$가지`;
      return {
        branch: k === 2 ? "경우 두 가지" : "경우 세 가지",
        slots: [n, k],
        answer: `$${v}$`,
        steps: [
          `A와 B 사이에 서는 학생 수로 경우를 나눈다. 그 수는 $1$부터 $${k}$까지이고, 수가 다르면 다른 줄이므로 경우는 서로 겹치지 않는다. 경우마다 사이에 설 학생을 순서까지 정한 뒤 A, 사이의 학생들, B를 한 묶음으로 보아 줄을 세운다.`,
          row(
            `${js.map((j, i) => caseT(j, cs[i]!)).join(", ")}이다.`,
            `사이의 학생 수로 경우를 나누었으나 한 경우의 수를 잘못 세었다.`,
            startOf(
              `A, B가 설 두 자리로 세는 방법이면, 사이에 ${js.map((j) => one(j) + "자리").join(", ")}가 있도록 두 자리를 고르는 것이 차례로 ${spots.map((s) => `$${s}$`).join(", ")}가지이므로 모두 $${sumT(spots)}$가지이다.`,
              S,
            ),
            [
              `A와 B의 차례를 곱하지 않아 경우마다 ${cs.map((c) => `$${c / 2}$`).join(", ")}가지로 셌다.`,
              cs.map((c) => c / 2).join(", "),
            ],
            cs.join(", "),
          ),
          row(
            `경우는 서로 겹치지 않으므로 합의 법칙에 의하여 $${sumT(cs)}$이다.`,
            `경우마다 바르게 세었으나 더하지 않았거나 한 경우를 빠뜨렸다.`,
            [
              `앞에서 고른 $${S}$가지마다 A와 B의 차례 $2$가지, 나머지 $${n - 2}$명을 남은 자리에 세우는 $${factEq(n - 2)}$가지를 곱해 $${S}\\times 2\\times ${fact(n - 2)}=${v}$이다.`,
              v,
            ],
            [
              `범위를 놓치고 사이에 $${k}$명이 서는 경우만 세어 $${cs[k - 1]}$로 구했다.`,
              cs[k - 1]!,
            ],
            v,
          ),
          `A와 B 사이에 다른 학생이 $1$명 이상 $${k}$명 이하 서는 줄은 모두 이렇게 한 번씩 세어진다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, k]) {
      fresh();
      const [N, K] = [int(n), int(k)];
      need(K >= 2 && K <= N - 2 && N <= 7, "조건이 알맞지 않습니다.");
      const all = lines(range(1, N));
      const gap = (t: readonly number[]) =>
        Math.abs(t.indexOf(1) - t.indexOf(2)) - 1;
      const v = count(all, (t) => gap(t) >= 1 && gap(t) <= K);
      return res(
        v,
        range(1, K).map((j) => count(all, (t) => gap(t) === j)),
        [v],
      );
    },
  }),
  spec({
    key: "even-numbers-with-zero",
    format: "서술형",
    difficulty: "심화하",
    title: "0이 든 카드로 만든 짝수의 개수",
    ability: "reasoning",
    plan: "일의 자리가 0인 경우와 0이 아닌 짝수인 경우로 나누고, 뒤의 경우에는 맨 앞자리에 0이 오지 않게 센다.",
    why: "일의 자리에 0을 쓰는지에 따라 맨 앞자리에 올 수 있는 숫자의 개수가 달라진다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데 짝수의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [4, 3],
      [5, 3],
      [6, 3],
      [5, 4],
      [6, 4],
    ] as [n: number, r: number][],
    make(n: number, r: number) {
      const evens = range(1, n).filter((d) => d % 2 === 0);
      const odds = range(1, n).filter((d) => d % 2 === 1);
      const e = evens.length;
      const zero = P(n, r - 1);
      const mid = P(n - 1, r - 2);
      const other = e * (n - 1) * mid;
      const v = zero + other;
      const total = n * P(n, r - 1);
      const odd = odds.length * (n - 1) * mid;
      return {
        branch: r === 3 ? "세 자리" : "네 자리",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `짝수는 일의 자리가 $0$ 또는 ${list(evens)}이다. 일의 자리가 $0$인 경우와 $0$이 아닌 짝수인 경우로 나누면 두 경우는 겹치지 않는다. 일의 자리에 $0$을 쓰면 남은 카드에 $0$이 없고, $0$이 아닌 짝수를 쓰면 남은 카드에 $0$이 있어 맨 앞자리에서 $0$을 빼야 하므로, 남은 카드에 $0$이 있는지가 두 경우에서 다르다.`,
          row(
            `일의 자리가 $0$이면 남은 $${n}$장은 모두 $0$이 아니므로 나머지 $${r - 1}$자리에 늘어놓는 경우는 $${pEq(n, r - 1)}$가지이다.`,
            `일의 자리가 $0$인 경우를 따로 세었으나 남은 카드의 장수를 잘못 세었다.`,
            startOf(
              `전체에서 홀수를 빼는 방법이면, 맨 앞자리에 $0$이 아닌 $${n}$가지, 나머지 $${r - 1}$자리에 남은 $${n}$장을 늘어놓는 $${pEq(n, r - 1)}$가지이므로 만들 수 있는 $${r}$자리 자연수는 모두 $${n}\\times ${P(n, r - 1)}=${total}$개이다.`,
              total,
            ),
            [
              `일의 자리가 $0$이어도 맨 앞자리에서 $0$을 빼야 한다고 보아 $${n - 1}\\times ${r === 3 ? n - 1 : pT(n - 1, r - 2)}=${(n - 1) * mid}$로 구했다.`,
              (n - 1) * mid,
            ],
            zero,
          ),
          row(
            `일의 자리가 ${list(evens)} 가운데 하나이면 $${e}$가지, 맨 앞자리는 $0$과 일의 자리의 숫자를 뺀 $${n - 1}$가지, ${r === 3 ? `가운데 자리에는 남은 $${n - 1}$장 가운데 한 장이 와 $${n - 1}$가지` : `가운데 $${r - 2}$자리는 남은 $${n - 1}$장에서 $${pEq(n - 1, r - 2)}$가지`}이므로 $${timesT([e, n - 1, mid])}=${other}$가지이고, 모두 $${zero}+${other}=${v}$이다.`,
            `일의 자리가 $0$이 아닌 짝수인 경우를 세었으나 맨 앞자리의 경우를 잘못 세었다.`,
            [
              `앞에서 센 $${total}$개 가운데 홀수는 일의 자리 $${odds.length}$가지, 맨 앞자리 $${n - 1}$가지, 가운데 $${mid}$가지로 $${timesT([odds.length, n - 1, mid])}=${odd}$개이므로 짝수는 $${total}-${odd}=${v}$개이다.`,
              v,
            ],
            [
              `일의 자리가 $0$이 아닌 짝수일 때 맨 앞자리에 $0$이 올 수 있다고 보아 $${zero}+${e}\\times ${pT(n, r - 1)}=${zero + e * P(n, r - 1)}$로 구했다.`,
              zero + e * P(n, r - 1),
            ],
            v,
          ),
          `짝수는 일의 자리가 $0$이거나 $0$이 아닌 짝수이므로 두 경우로 빠짐없이 나뉘었다.`,
          `따라서 구하는 짝수의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(N >= 3 && N <= 7 && R >= 3 && R <= N, "조건이 알맞지 않습니다.");
      const all = lines(range(0, N), R).filter((t) => t[0] !== 0);
      const v = count(all, (t) => t[R - 1] % 2 === 0);
      return res(v, [count(all, (t) => t[R - 1] === 0)], [v]);
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "numbers-greater-than-bound",
    format: "객관식",
    difficulty: "심화중",
    title: "0이 든 카드로 만든 수 가운데 주어진 수보다 큰 수",
    ability: "reasoning",
    plan: "주어진 수와 앞자리부터 견주어, 처음으로 더 큰 숫자가 오는 자리로 경우를 나누고 경우마다 남은 자리를 순열의 수로 센다.",
    why: "어느 자리에서 처음 커지는지로 경우를 나누고, 자리마다 남은 카드의 장수가 달라지는 것을 따라가야 한다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데 $@$보다 큰 수의 개수는?`,
    args: [
      [6, 3, 512, 1],
      [5, 4, 4102, 2],
      [5, 3, 240, 3],
      [4, 4, 2013, 4],
      [5, 4, 3204, 5],
    ] as [n: number, r: number, m: number, at: At][],
    make(n: number, r: number, m: number, at: At) {
      const { parts, counts, v, whole } = above(n, r, m);
      need(parts.length >= 3, "자리를 셋 이상 견주는 수가 아닙니다.");
      const total = n * P(n, r - 1);
      const noZero = above(n, r, m, range(1, n)).v;
      const loose = parts.reduce(
        (s, p) =>
          s +
          p.bigger.length *
            P(r - p.head.length + (n + 1 - r), r - p.head.length - 1),
        0,
      );
      const text = parts.map((p, i) => {
        const k = p.head.length;
        const r2 = r - k - 1;
        const lead =
          k === 0
            ? `맨 앞자리가`
            : `$${p.head.join("")}$으로 시작하고 ${ORD[k]} 자리가`;
        // 남은 자리가 하나면 순열의 기호 없이 남은 카드의 장수만 쓴다.
        const restT = r2 === 1 ? `${n - k}` : pT(n - k, r2);
        const each =
          r2 === 0
            ? `$${p.bigger.length}$개`
            : p.bigger.length === 1
              ? r2 === 1
                ? `$${counts[i]}$개`
                : `$${restT}=${counts[i]}$개`
              : `$${p.bigger.length}\\times ${restT}=${counts[i]}$개`;
        return `${lead} ${list(p.bigger)}인 수는 ${each}`;
      });
      return {
        branch: r === 3 ? "세 자리" : "네 자리",
        slots: [n, r, m],
        answer: `$${v}$`,
        steps: [
          `$${m}$보다 큰 수를 앞자리부터 견주어 처음으로 $${m}$의 숫자보다 큰 숫자가 오는 자리로 나눈다. 처음 커지는 자리가 다르면 겹치지 않는다.`,
          `${text.join(", ")}이다.`,
          `${whole ? `$${m}$과 끝까지 같은 수는 $${m}$ 자신이므로 세지 않는다.` : `$${m}$과 같은 숫자를 이어 쓸 수 없는 자리에서 견주기를 마친다.`}`,
          `따라서 구하는 수의 개수는 $${sumT(counts)}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              counts[0],
              `맨 앞자리가 더 큰 수만 세어 $${counts[0]}$으로 구했다.`,
            ],
            [
              v - counts[counts.length - 1],
              `마지막에 견주는 자리의 경우를 빠뜨려 $${sumT(counts.slice(0, -1))}$로 구했다.`,
            ],
            ...(whole
              ? ([
                  [v + 1, `$${m}$ 자신도 세어 $${v}+1=${v + 1}$로 구했다.`],
                  [
                    total - v - 1,
                    `$${m}$보다 작은 수를 세어 $${total}-${v}-1=${total - v - 1}$로 구했다.`,
                  ],
                ] as [number, string][])
              : ([
                  [
                    total - v,
                    `$${m}$보다 작은 수를 세어 $${total}-${v}=${total - v}$으로 구했다.`,
                  ],
                ] as [number, string][])),
            [
              noZero,
              `$0$이 적힌 카드를 쓰지 않는 수만 세어 $${noZero}$로 구했다.`,
            ],
            [
              loose,
              `자리마다 남은 카드의 장수를 한 장 많게 세어 $${loose}$로 구했다.`,
            ],
            [
              total,
              `$${m}$보다 크다는 조건을 쓰지 않고 $${n}\\times ${pT(n, r - 1)}=${total}$으로 구했다.`,
            ],
          ],
          at,
          total,
        ),
      };
    },
    check([n, r, m]) {
      fresh();
      const [N, R, M] = [int(n), int(r), int(m)];
      need(N >= 3 && N <= 7 && R >= 3 && R <= N, "조건이 알맞지 않습니다.");
      need(`${M}`.length === R, "자리의 수가 다릅니다.");
      const all = lines(range(0, N), R)
        .filter((t) => t[0] !== 0)
        .map(toNum);
      const lead = Math.floor(M / 10 ** (R - 1));
      return res(
        count(all, (x) => x > M),
        [count(all, (x) => Math.floor(x / 10 ** (R - 1)) > lead)],
      );
    },
  }),
  spec({
    key: "officers-with-conditions",
    format: "객관식",
    difficulty: "심화중",
    title: "조건이 둘인 임원 뽑기",
    ability: "reasoning",
    plan: "A가 회장이 아닌 경우를 먼저 세고, 그 가운데 B, C에 대한 조건을 어기는 경우를 역할마다 나누어 센 뒤 뺀다.",
    why: "뺄 경우를 셀 때에도 A가 회장이 되지 않는 조건을 함께 지켜야 한다.",
    concepts: [2, 1],
    pre: [ROLES, OVERLAP],
    prompt: [
      `학생 $@$명 가운데에서 회장, 부회장, 총무를 한 명씩 뽑을 때, 이 가운데 세 학생 A, B, C에 대하여 A는 회장이 되지 않고 B와 C는 함께 뽑히지 않는 경우의 수는? (단, 한 학생이 두 가지 이상의 역할을 맡지 않는다.)`,
      `학생 $@$명 가운데에서 회장, 부회장, 총무를 한 명씩 뽑을 때, 이 가운데 세 학생 A, B, C에 대하여 A는 회장이 되지 않고 B와 C 가운데 적어도 한 명은 뽑히는 경우의 수는? (단, 한 학생이 두 가지 이상의 역할을 맡지 않는다.)`,
    ],
    args: [
      [5, 0, 1],
      [6, 0, 2],
      [7, 0, 3],
      [6, 1, 4],
      [8, 1, 5],
    ] as [n: number, form: 0 | 1, at: At][],
    make(n: number, form: 0 | 1, at: At) {
      const all = P(n, 3);
      const aHead = P(n - 1, 2);
      const T = all - aHead;
      if (form === 0) {
        const bcLow = 2 * (n - 3);
        const bcHigh = 4 * (n - 2);
        const bc = bcLow + bcHigh;
        const v = T - bc;
        return {
          form,
          branch: "B와 C가 함께 뽑히지 않음",
          slots: [n],
          answer: `$${v}$`,
          steps: [
            `A가 회장이 되지 않는 경우는 모든 경우 $${pEq(n, 3)}$에서 A가 회장인 경우 $${pEq(n - 1, 2)}$를 뺀 $${all}-${aHead}=${T}$가지이다.`,
            `이 가운데 B와 C가 함께 뽑히는 경우를 뺀다. B, C가 맡는 역할로 나누면 B, C가 부회장과 총무를 맡는 경우와 B, C 가운데 한 명이 회장을 맡는 경우로 겹치지 않게 나뉜다.`,
            `B, C가 부회장과 총무를 맡으면 그 차례가 $2$가지, 회장은 A, B, C를 뺀 $${n - 3}$명 가운데 한 명이므로 $2\\times ${n - 3}=${bcLow}$가지이다.`,
            `B, C 가운데 한 명이 회장이면 회장이 $2$가지, 다른 한 명이 맡는 역할이 $2$가지, 남은 역할은 A를 포함한 $${n - 2}$명 가운데 한 명이므로 $${timesT([2, 2, n - 2])}=${bcHigh}$가지이다.`,
            `따라서 구하는 경우의 수는 $${T}-(${bcLow}+${bcHigh})=${v}$이다.`,
          ],
          wrong: placed(
            v,
            [
              [T, `B와 C의 조건을 쓰지 않아 $${T}$로 구했다.`],
              [
                T - 6 * (n - 2),
                `B와 C가 함께 뽑히는 경우를 A의 조건 없이 $${timesT([3, 2, n - 2])}=${6 * (n - 2)}$가지로 세어 $${T}-${6 * (n - 2)}=${T - 6 * (n - 2)}$로 구했다.`,
              ],
              [
                all - 6 * (n - 2),
                `A의 조건을 쓰지 않아 $${all}-${6 * (n - 2)}=${all - 6 * (n - 2)}$로 구했다.`,
              ],
              [
                T - bcHigh,
                `B, C 가운데 한 명이 회장인 경우만 빼어 $${T}-${bcHigh}=${T - bcHigh}$로 구했다.`,
              ],
              [
                T - bcLow,
                `B, C가 부회장과 총무를 맡는 경우만 빼어 $${T}-${bcLow}=${T - bcLow}$로 구했다.`,
              ],
              [bc, `B와 C가 함께 뽑히는 경우의 수 $${bc}$를 답으로 썼다.`],
              [
                all - aHead - bc - (n - 3),
                `B, C가 부회장과 총무를 맡는 경우를 차례 없이 한 번 더 빼어 $${T}-${bc}-${n - 3}=${T - bc - (n - 3)}$으로 구했다.`,
              ],
            ],
            at,
            all,
          ),
        };
      }
      const none = P(n - 2, 3) - P(n - 3, 2);
      const v = T - none;
      // A가 회장이 아니면서 B가 뽑히는 경우, B와 C가 함께 뽑히는 경우
      const xb = 3 * P(n - 1, 2) - 2 * (n - 2);
      const bc = 2 * (n - 3) + 4 * (n - 2);
      need(2 * xb - bc === v, "B, C로 나눈 셈이 맞지 않습니다.");
      return {
        form,
        branch: "B와 C 가운데 적어도 한 명",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `A가 회장이 되지 않는 경우는 모든 경우 $${pEq(n, 3)}$에서 A가 회장인 경우 $${pEq(n - 1, 2)}$를 뺀 $${all}-${aHead}=${T}$가지이다.`,
          `이 가운데 B와 C가 모두 뽑히지 않는 경우를 빼면 B와 C 가운데 적어도 한 명이 뽑히는 경우가 남는다.`,
          `B와 C를 뺀 $${n - 2}$명 가운데에서 세 역할을 뽑는 경우는 $${pEq(n - 2, 3)}$가지이고, 이 가운데 A가 회장인 경우는 $${pEq(n - 3, 2)}$가지이다.`,
          `그러므로 B와 C가 모두 뽑히지 않고 A가 회장이 아닌 경우는 $${P(n - 2, 3)}-${P(n - 3, 2)}=${none}$가지이다.`,
          `따라서 구하는 경우의 수는 $${T}-${none}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [T, `B와 C의 조건을 쓰지 않아 $${T}$로 구했다.`],
            [
              T - P(n - 2, 3),
              `B와 C가 뽑히지 않는 경우를 A의 조건 없이 $${P(n - 2, 3)}$가지로 세어 $${T}-${P(n - 2, 3)}=${T - P(n - 2, 3)}$으로 구했다.`,
            ],
            [
              all - P(n - 2, 3),
              `A의 조건을 쓰지 않아 $${all}-${P(n - 2, 3)}=${all - P(n - 2, 3)}$으로 구했다.`,
            ],
            [
              none,
              `B와 C가 모두 뽑히지 않는 경우의 수 $${none}$을 답으로 썼다.`,
            ],
            [
              2 * xb,
              `B가 뽑히는 경우 $${xb}$가지와 C가 뽑히는 경우 $${xb}$가지를 더하기만 하여 $${xb}+${xb}=${2 * xb}$로 구했다.`,
            ],
            [
              T - bc,
              `B와 C가 함께 뽑히는 경우를 빼어 $${T}-${bc}=${T - bc}$로 구했다.`,
            ],
            [xb, `C를 생각하지 않고 B가 뽑히는 경우만 세어 $${xb}$로 구했다.`],
            [bc, `B와 C가 함께 뽑히는 경우만 세어 $${bc}$로 구했다.`],
          ],
          at,
          all,
        ),
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 5 && N <= 8, "조건이 알맞지 않습니다.");
      // A, B, C는 1, 2, 3. [회장, 부회장, 총무]
      const all = lines(range(1, N), 3);
      const ok = (t: number[]) => {
        if (t[0] === 1) return false;
        const b = t.includes(2);
        const c = t.includes(3);
        return form === 0 ? !(b && c) : b || c;
      };
      return res(count(all, ok));
    },
  }),
  spec({
    key: "sum-of-all-numbers",
    format: "단답형",
    difficulty: "심화중",
    title: "숫자 카드로 만든 자연수의 총합",
    ability: "reasoning",
    plan: "자리마다 각 숫자가 몇 번씩 나오는지 순열의 수로 세고, 숫자의 합과 자릿값을 곱해 더한다.",
    why: "모든 수를 늘어놓지 않고 자리마다 숫자가 나오는 횟수로 합을 구해야 하고, 0이 있으면 맨 앞자리의 횟수가 다르다.",
    concepts: [5],
    pre: [PRODUCT_RULE, SUM_RULE],
    prompt: `$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수를 모두 더한 값을 구하시오.`,
    args: [
      [5, 3],
      [5, 4],
      [6, 4],
      [4, 3],
      [3, 3],
    ] as [n: number, r: number][],
    make(n: number, r: number) {
      const S = (n * (n + 1)) / 2;
      const ones = (k: number) => Number("1".repeat(k));
      const lead = P(n, r - 1);
      const other = (n - 1) * P(n - 1, r - 2);
      const top = lead * S * 10 ** (r - 1);
      const low = other * S * ones(r - 1);
      const v = top + low;
      return {
        branch: r === 3 ? "세 자리" : "네 자리",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `$0$은 합에 보태지 않으므로 $1$부터 $${n}$까지의 숫자가 자리마다 몇 번씩 나오는지 센다. 맨 앞자리에는 $0$이 올 수 없어 맨 앞자리와 다른 자리를 나누어 센다.`,
          `맨 앞자리에 숫자 하나를 놓으면 나머지 $${r - 1}$자리는 $0$을 포함한 남은 $${n}$장에서 늘어놓으므로, 맨 앞자리에는 $1$부터 $${n}$까지가 저마다 $${pEq(n, r - 1)}$번씩 나온다.`,
          r === 3
            ? `맨 앞자리가 아닌 한 자리에 $0$이 아닌 숫자 하나를 놓으면 맨 앞자리는 $0$과 그 숫자를 뺀 $${n - 1}$가지, 남은 한 자리에는 남은 $${n - 1}$장 가운데 한 장이 오므로 저마다 $${n - 1}\\times ${n - 1}=${other}$번씩 나온다.`
            : `맨 앞자리가 아닌 한 자리에 $0$이 아닌 숫자 하나를 놓으면 맨 앞자리는 $0$과 그 숫자를 뺀 $${n - 1}$가지, 남은 $${r - 2}$자리는 남은 $${n - 1}$장에서 $${pEq(n - 1, r - 2)}$가지이므로 저마다 $${n - 1}\\times ${P(n - 1, r - 2)}=${other}$번씩 나온다.`,
          `$1$부터 $${n}$까지의 합은 $${S}$이므로 모든 수의 합은 $${lead}\\times ${S}\\times ${10 ** (r - 1)}+${other}\\times ${S}\\times ${ones(r - 1)}=${top}+${low}=${v}$이다.`,
          `따라서 구하는 값은 $${v}$이다.`,
        ],
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(N >= 3 && N <= 6 && R >= 3 && R <= N, "조건이 알맞지 않습니다.");
      const all = lines(range(0, N), R)
        .filter((t) => t[0] !== 0)
        .map(toNum);
      // 맨 앞자리가 1인 수의 개수(맨 앞자리에 한 숫자가 나오는 횟수)
      return res(
        all.reduce((s, x) => s + x, 0),
        [count(all, (x) => `${x}`[0] === "1")],
      );
    },
  }),
  spec({
    key: "boys-at-ends-girls-apart",
    format: "단답형",
    difficulty: "심화중",
    title: "양 끝, 이웃, 정한 사람의 자리 조건이 함께 있는 줄 세우기",
    ability: "problem_solving",
    plan: "양 끝이 남학생이고 여학생끼리 이웃하지 않으므로 여학생은 남학생 사이에만 설 수 있음을 보고, 남학생을 A의 조건에 맞게 세운 뒤 그 사이에 여학생을 넣는다.",
    why: "세 조건을 함께 보면 여학생이 설 수 있는 곳이 남학생 사이로 좁혀지고, A의 조건은 남학생을 세울 때 처리해야 한다.",
    concepts: [4, 2],
    pre: [LINE_UP, PRODUCT_RULE],
    prompt: `남학생 $@$명과 여학생 $@$명이 한 줄로 설 때, 양 끝에는 남학생이 서고, 여학생끼리는 이웃하지 않으며, 남학생 가운데 한 명인 A는 양 끝에 서지 않는 경우의 수를 구하시오.`,
    args: [
      [7, 3],
      [5, 2],
      [6, 2],
      [6, 3],
      [7, 2],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const boys = (a - 2) * fact(a - 1);
      const girls = P(a - 1, b);
      const v = boys * girls;
      return {
        branch: b === 2 ? "여학생이 두 명" : "여학생이 세 명",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `양 끝이 남학생이고 여학생끼리 이웃하지 않으려면 여학생은 남학생 사이의 $${a - 1}$곳 가운데 서로 다른 곳에 한 명씩 서야 한다. 거꾸로 이렇게 서면 세 조건 가운데 앞의 두 조건이 모두 맞는다.`,
          `남학생 $${a}$명을 A가 양 끝에 오지 않게 세운다. A가 설 자리는 양 끝을 뺀 $${a - 2}$가지이고, 나머지 남학생 $${a - 1}$명을 세우는 경우가 $${a - 1}!=${fact(a - 1)}$가지이므로 ${a === 3 ? `남학생을 세우는 경우는 $${boys}$가지이다` : `$${a - 2}\\times ${fact(a - 1)}=${boys}$가지이다`}.`,
          `여학생 $${b}$명을 남학생 사이 $${a - 1}$곳에 세우는 경우는 $${pEq(a - 1, b)}$가지이다.`,
          `따라서 곱의 법칙에 의하여 $${boys}\\times ${girls}=${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      fresh();
      const [A, B] = [int(a), int(b)];
      need(
        A >= 3 && B >= 2 && B <= A - 1 && A + B <= 10,
        "조건이 알맞지 않습니다.",
      );
      // 남학생은 1..A (A는 1), 여학생은 A+1..A+B. 한 줄을 앞에서부터 한 명씩 세우며,
      // 그 자리에서 이미 어긋난 줄은 더 늘어놓지 않고 버린다(남는 줄은 조건에 맞는 줄 전부).
      const N = A + B;
      const boy = (x: number) => x <= A;
      const used = Array<boolean>(N + 1).fill(false);
      let last = 0;
      let found = 0;
      const go = (i: number) => {
        if (i === N) {
          found++;
          return;
        }
        for (let x = 1; x <= N; x++) {
          if (used[x]) continue;
          const end = i === 0 || i === N - 1;
          if (end && (!boy(x) || x === 1)) continue;
          if (i > 0 && !boy(x) && !boy(last)) continue;
          const before = last;
          used[x] = true;
          last = x;
          go(i + 1);
          used[x] = false;
          last = before;
        }
      };
      go(0);
      const boys = count(
        lines(range(1, A)),
        (t) => t[0] !== 1 && t[A - 1] !== 1,
      );
      return res(found, [boys]);
    },
  }),
  spec({
    key: "multiples-of-three-distinct-digits",
    format: "서술형",
    difficulty: "심화중",
    title: "0이 든 카드로 만든 세 자리 수와 3의 배수",
    ability: "reasoning",
    plan: "각 자리의 숫자의 합으로 3의 배수를 판정하므로 세 숫자의 묶음을 3으로 나눈 나머지로 찾고, 묶음에 0이 있는지에 따라 만들 수 있는 수의 개수를 다르게 센다.",
    why: "어느 세 숫자를 쓸지 정하는 것과 맨 앞자리에 0이 오는 것을 빼는 것을 함께 해야 한다.",
    concepts: [5, 2],
    pre: [MULTIPLE, SUM_RULE],
    prompt: [
      `$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드 세 장을 한 줄로 늘어놓아 만들 수 있는 세 자리 자연수 가운데 $3$의 배수의 개수를 구하고, 그 과정을 서술하시오.`,
      `$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드 세 장을 한 줄로 늘어놓아 만들 수 있는 세 자리 자연수 가운데 $3$의 배수가 아닌 수의 개수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [4, 0],
      [5, 0],
      [7, 0],
      [8, 1],
      [6, 1],
    ] as [n: number, form: 0 | 1][],
    make(n: number, form: 0 | 1) {
      const sets: number[][] = [];
      for (let x = 0; x <= n; x++)
        for (let y = x + 1; y <= n; y++)
          for (let z = y + 1; z <= n; z++)
            if ((x + y + z) % 3 === 0) sets.push([x, y, z]);
      const k0 = sets.filter((s) => s[0] === 0).length;
      const k1 = sets.length - k0;
      const m = 4 * k0 + 6 * k1;
      const total = n * P(n, 2);
      const v = form ? total - m : m;
      const setT = (s: readonly number[]) => `$(${s.join(", ")})$`;
      const unitsOnly = (s: readonly number[]) => s.every((d) => d % 3 === 0);
      const onlyR0 = sets.filter(unitsOnly);
      const r0 =
        4 * onlyR0.filter((s) => s[0] === 0).length +
        6 * onlyR0.filter((s) => s[0] !== 0).length;
      const classes = [0, 1, 2].map((c) =>
        range(0, n).filter((d) => d % 3 === c),
      );
      return {
        form,
        branch: form ? "3의 배수가 아닌 수" : "3의 배수",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `세 자리 수가 $3$의 배수인지는 각 자리의 숫자의 합이 $3$의 배수인지로 판정한다. 그러므로 먼저 합이 $3$의 배수인 서로 다른 세 숫자의 묶음을 찾는다.`,
          row(
            `$0$부터 $${n}$까지를 $3$으로 나눈 나머지로 나누면 ${classes.map((c, i) => `나머지가 $${i}$인 것은 ${list(c)}`).join(", ")}이다. 세 수의 합이 $3$의 배수인 묶음은 나머지가 모두 같거나 모두 다른 것이므로, $0$이 든 묶음은 ${sets
              .filter((s) => s[0] === 0)
              .map(setT)
              .join(", ")}의 $${k0}$개, $0$이 없는 묶음은 ${sets
              .filter((s) => s[0] !== 0)
              .map(setT)
              .join(", ")}의 $${k1}$개이다.`,
            `합이 $3$의 배수인 묶음을 찾았으나 빠뜨린 묶음이 있다.`,
            [
              `가장 작은 수가 무엇인지에 따라 경우를 나누어 차례로 늘어놓아도 $0$이 든 묶음 $${k0}$개, $0$이 없는 묶음 $${k1}$개이다.`,
              `${k0},${k1}`,
            ],
            [
              `세 수가 모두 $3$의 배수인 묶음만 찾아 ${onlyR0.length ? onlyR0.map(setT).join(", ") : "없다고"}${onlyR0.length ? `의 $${onlyR0.length}$개로` : ""} 보았다.`,
              `${onlyR0.filter((s) => s[0] === 0).length},${onlyR0.filter((s) => s[0] !== 0).length}`,
            ],
            `${k0},${k1}`,
          ),
          row(
            `$0$이 없는 묶음은 세 숫자를 늘어놓는 $3!=6$가지가 모두 세 자리 수이고, $0$이 든 묶음은 맨 앞자리에 $0$이 아닌 $2$가지, 나머지 두 자리에 $2$가지로 $4$가지이므로 $3$의 배수는 $${k1}\\times 6+${k0}\\times 4=${m}$개이다.${form ? ` 만들 수 있는 세 자리 자연수는 모두 $${n}\\times ${pT(n, 2)}=${total}$개이므로 $3$의 배수가 아닌 수는 $${total}-${m}=${v}$개이다.` : ""}`,
            `묶음마다 만들 수 있는 수를 세었으나 $0$이 든 묶음의 경우를 잘못 세었다.`,
            [
              form
                ? `묶음마다 $6$가지씩 늘어놓은 $${6 * sets.length}$가지에서 $0$이 맨 앞인 $${2 * k0}$가지를 빼면 $3$의 배수는 $${m}$개이고, $${total}-${m}=${v}$이다.`
                : `묶음마다 $6$가지씩 늘어놓은 $${6 * sets.length}$가지에서 $0$이 맨 앞인 $${2 * k0}$가지를 빼어 $${6 * sets.length}-${2 * k0}=${v}$이다.`,
              v,
            ],
            [
              form
                ? `$0$이 든 묶음도 $6$가지씩 세어 $3$의 배수를 $${6 * sets.length}$개로 보고 $${total}-${6 * sets.length}=${total - 6 * sets.length}$로 구했다.`
                : `$0$이 든 묶음도 $6$가지씩 세어 $${6 * sets.length}$로 구했다.`,
              form ? total - 6 * sets.length : 6 * sets.length,
            ],
            v,
          ),
          `묶음이 다르면 쓰는 숫자가 달라 같은 수가 두 번 세어지지 않는다.`,
          `따라서 구하는 수의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([n], form) {
      fresh();
      const N = int(n);
      need(N >= 3 && N <= 8, "조건이 알맞지 않습니다.");
      const all = lines(range(0, N), 3).filter((t) => t[0] !== 0);
      const three = (t: number[]) => (t[0] + t[1] + t[2]) % 3 === 0;
      const v = count(all, (t) => (form === 0 ? three(t) : !three(t)));
      // 합이 3의 배수인 숫자 묶음(0이 있는 것, 없는 것)
      const sets = lines(range(0, N), 3).filter(
        (t) => t[0] < t[1] && t[1] < t[2] && three(t),
      );
      return res(
        v,
        [count(sets, (t) => t[0] === 0), count(sets, (t) => t[0] !== 0)],
        [v],
      );
    },
  }),
  spec({
    key: "car-seats-parents-drive",
    format: "서술형",
    difficulty: "심화중",
    title: "운전석의 조건과 두 자녀의 자리 조건이 있는 차에 앉기",
    ability: "problem_solving",
    plan: "운전석에 앉을 부모를 먼저 정하고, 두 자녀 A, B의 자리를 조건에 맞게 정한 뒤 나머지 가족을 남은 자리에 앉힌다.",
    why: "운전석의 조건과 두 자녀의 자리 조건을 차례로 처리하고, 남은 사람과 자리의 수를 바르게 세어야 한다.",
    concepts: [2, 4],
    pre: [ROLES, PRODUCT_RULE],
    prompt: [
      `부모 $2$명과 자녀 $@$명이 앞줄에는 운전석과 조수석이 있고 뒷줄에는 자녀의 수만큼 자리가 한 줄로 놓인 차에 한 명씩 모두 앉으려고 한다. 운전석에는 부모 가운데 한 명이 앉고, 자녀 가운데 두 명 A, B는 뒷줄에서 서로 이웃하여 앉는 경우의 수를 구하고, 그 과정을 서술하시오.`,
      `부모 $2$명과 자녀 $@$명이 앞줄에는 운전석과 조수석이 있고 뒷줄에는 자녀의 수만큼 자리가 한 줄로 놓인 차에 한 명씩 모두 앉으려고 한다. 운전석에는 부모 가운데 한 명이 앉고, 자녀 가운데 두 명 A, B는 같은 줄에 앉지 않는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [3, 0],
      [4, 0],
      [5, 0],
      [3, 1],
      [4, 1],
    ] as [c: number, form: 0 | 1][],
    make(c: number, form: 0 | 1) {
      const rest = fact(c - 1);
      const place = form ? 2 * c : 2 * (c - 1);
      const head = 2 * place;
      const v = head * rest;
      return {
        form,
        branch: form ? "A, B가 다른 줄" : "A, B가 뒷줄에서 이웃",
        slots: [c],
        answer: `$${v}$`,
        steps: [
          `자리는 앞줄 $2$개와 뒷줄 $${c}$개, 모두 $${c + 2}$개이고 사람도 $${c + 2}$명이다. 운전석, A와 B의 자리, 나머지 사람의 자리의 차례로 정한다.`,
          form
            ? row(
                `운전석에 앉을 부모는 $2$가지이다. A, B가 같은 줄에 앉지 않으려면 앞줄에 남은 자리는 조수석뿐이므로 한 명은 조수석, 다른 한 명은 뒷줄에 앉아야 하고, 조수석에 앉을 자녀가 $2$가지, 다른 한 명이 앉을 뒷줄 자리가 $${c}$가지이다. 그러므로 여기까지 $${timesT([2, 2, c])}=${head}$가지이다.`,
                `A, B의 자리를 정했으나 운전석의 경우나 조수석에 앉을 자녀를 고르는 경우를 빠뜨렸다.`,
                [
                  `A, B 가운데 뒷줄에 앉는 자녀를 먼저 정하면 $2$가지, 그 자리가 $${c}$가지, 다른 자녀는 조수석에 앉고, 운전석의 부모가 $2$가지이므로 $${timesT([2, c, 2])}=${head}$가지이다.`,
                  head,
                ],
                [
                  `조수석에 앉을 자녀를 고르지 않아 $2\\times ${c}=${2 * c}$가지로 구했다.`,
                  2 * c,
                ],
                head,
              )
            : row(
                `운전석에 앉을 부모는 $2$가지이다. 뒷줄 $${c}$자리에서 이웃한 두 자리는 $${c - 1}$쌍이고 A, B가 앉는 차례가 $2$가지이므로 여기까지 $${timesT([2, c - 1, 2])}=${head}$가지이다.`,
                `A, B의 자리를 정했으나 운전석의 경우나 A, B의 차례를 빠뜨렸다.`,
                [
                  `A가 뒷줄의 끝 자리에 앉으면 B의 자리는 $1$가지, A가 끝이 아닌 ${c - 2 === 1 ? "한 자리" : `$${c - 2}$자리 가운데 하나`}에 앉으면 B의 자리는 $2$가지이므로 A, B의 자리는 $${2}+${2 * (c - 2)}=${2 * (c - 1)}$가지이고, 운전석의 부모 $2$가지를 곱해 $${head}$가지이다.`,
                  head,
                ],
                [
                  `A, B의 차례를 생각하지 않아 $2\\times ${c - 1}=${2 * (c - 1)}$가지로 구했다.`,
                  2 * (c - 1),
                ],
                head,
              ),
          row(
            `남은 $${c - 1}$명, 곧 운전하지 않는 부모 $1$명과 자녀 $${c - 2}$명을 남은 $${c - 1}$자리에 앉히는 경우는 $${factEq(c - 1)}$가지이므로 곱의 법칙에 의하여 $${head}\\times ${rest}=${v}$이다.`,
            `남은 사람을 앉히는 경우를 곱했으나 남은 사람의 수를 잘못 세었다.`,
            [
              `남은 자리를 앞에서부터 하나씩 채우면 $${fallT(c - 1, c - 1)}=${rest}$가지이므로 $${head}\\times ${rest}=${v}$이다.`,
              v,
            ],
            [
              `운전석에 앉은 부모까지 다시 세어 남은 사람을 $${c}$명으로 보고 $${head}\\times ${c}!=${head * fact(c)}$로 구했다.`,
              head * fact(c),
            ],
            v,
          ),
          `운전석의 부모, A와 B의 자리, 나머지 사람의 자리가 하나라도 다르면 다르게 앉은 것이므로 겹쳐 센 것은 없다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([c], form) {
      fresh();
      const Cn = int(c);
      need(Cn >= 3 && Cn <= 6, "조건이 알맞지 않습니다.");
      // 자리: 0 운전석, 1 조수석, 2.. 뒷줄. 사람: 1, 2 부모, 3 A, 4 B, 그 밖 자녀
      const all = lines(range(1, Cn + 2));
      const ok = (t: number[]) => {
        if (t[0] > 2) return false;
        const [a, b] = [t.indexOf(3), t.indexOf(4)];
        const back = (i: number) => i >= 2;
        if (form === 0) return back(a) && back(b) && Math.abs(a - b) === 1;
        return back(a) !== back(b);
      };
      const v = count(all, ok);
      // 운전석의 부모와 A, B의 자리를 정하는 경우
      const head = kinds(
        all.filter(ok),
        (t) => `${t[0]}|${t.indexOf(3)}|${t.indexOf(4)}`,
      );
      return res(v, [head], [v]);
    },
  }),
];
