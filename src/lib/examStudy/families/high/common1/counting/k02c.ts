/**
 * HC10302 순열 — 심화상.
 *
 * 순열의 수와 계승만 쓴다. 조합의 수와 그 기호, 같은 것이 있는 순열의 식, 원순열은 쓰지 않는다.
 */
import { res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { count, fresh, int, lines, need, range } from "./check";
import {
  P,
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
import { LINE_UP, MULTIPLE, OVERLAP, PRODUCT_RULE, SUM_RULE } from "./names";

const list = (xs: readonly (number | string)[]) =>
  xs.map((x) => `$${x}$`).join(", ");
const ORD = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째"];
const toNum = (t: readonly number[]) => Number(t.join(""));
/** x개와 y개가 번갈아 설 수 있는 모양의 수 */
const alt = (x: number, y: number) =>
  Math.abs(x - y) > 1 ? 0 : x === y ? 2 : 1;
/** 0이 아닌 항만 더하는 식 */
const plus = (...xs: number[]) => {
  const nz = xs.filter((x) => x !== 0);
  return nz.length > 1 ? `(${nz.join("+")})` : `${nz[0] ?? 0}`;
};

export const k02c: readonly HighSpec[] = [
  spec({
    key: "consecutive-cards-not-adjacent",
    format: "객관식",
    difficulty: "심화상",
    title: "연속한 수가 적힌 카드끼리 이웃하는 조건",
    ability: "reasoning",
    plan: "이웃하는 경우를 묶어 세고, 두 조건이 함께 일어나는 경우는 세 장이 한 묶음이 되는 것뿐임을 보아 빼고 더한다.",
    why: "두 조건이 같은 카드 2를 함께 쓰므로, 함께 일어나는 경우의 묶음이 두 쌍을 따로 묶을 때와 다르다.",
    concepts: [4, 2],
    pre: [LINE_UP, OVERLAP],
    prompt: [
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드를 모두 한 줄로 늘어놓을 때, $1$과 $2$가 적힌 카드가 이웃하지 않고 $2$와 $3$이 적힌 카드도 이웃하지 않는 경우의 수는?`,
      `$1$부터 $@$까지의 자연수가 하나씩 적힌 카드를 모두 한 줄로 늘어놓을 때, $1$과 $2$가 적힌 카드는 이웃하고 $2$와 $3$이 적힌 카드는 이웃하지 않는 경우의 수는?`,
    ],
    args: [
      [7, 1, 1],
      [6, 1, 2],
      [5, 0, 3],
      [7, 0, 4],
      [6, 0, 5],
    ] as [n: number, form: 0 | 1, at: At][],
    make(n: number, form: 0 | 1, at: At) {
      const all = fact(n);
      const one = fact(n - 1);
      const two = fact(n - 2);
      const both = 2 * two;
      if (form === 0) {
        const v = all - 2 * (2 * one) + both;
        return {
          form,
          branch: "두 쌍 모두 이웃하지 않음",
          slots: [n],
          answer: `$${v}$`,
          steps: [
            `모든 경우 $${factEq(n)}$가지에서 $1$과 $2$가 이웃하는 경우와 $2$와 $3$이 이웃하는 경우를 빼고, 둘 다 일어나는 경우를 한 번 더한다.`,
            `$1$과 $2$가 이웃하는 경우는 두 장을 묶어 $${n - 1}$개를 늘어놓고 묶음 안의 차례 $2$가지를 곱한 $2\\times ${n - 1}!=${2 * one}$가지이고, $2$와 $3$이 이웃하는 경우도 $${2 * one}$가지이다.`,
            `둘 다 일어나면 $2$의 양옆에 $1$과 $3$이 있어야 하므로 세 장이 $1, 2, 3$ 또는 $3, 2, 1$의 차례로 붙은 한 묶음이 된다. 이 묶음과 나머지 카드, 모두 $${n - 2}$개를 늘어놓으므로 $2\\times ${n - 2}!=${both}$가지이다.`,
            `따라서 구하는 경우의 수는 $${all}-${2 * one}-${2 * one}+${both}=${v}$이다.`,
          ],
          wrong: placed(
            v,
            [
              [
                all - 4 * one + 4 * two,
                `둘 다 일어나는 경우를 두 쌍을 따로 묶은 것으로 보아 $2\\times 2\\times ${n - 2}!=${4 * two}$를 더해 $${all - 4 * one + 4 * two}$로 구했다.`,
              ],
              [
                all - 4 * one + two,
                `둘 다 일어나는 경우의 묶음 안의 차례를 빠뜨려 $${n - 2}!=${two}$를 더해 $${all - 4 * one + two}$로 구했다.`,
              ],
              [
                all - 2 * one,
                `$1$과 $2$의 조건만 생각하여 $${all}-${2 * one}=${all - 2 * one}$으로 구했다.`,
              ],
              [
                fact(n - 3) * P(n - 2, 3),
                `$1$, $2$, $3$이 적힌 카드가 서로 하나도 이웃하지 않아야 한다고 보아 $${fact(n - 3)}\\times ${pT(n - 2, 3)}=${fact(n - 3) * P(n - 2, 3)}$으로 구했다.`,
              ],
              [
                4 * one - both,
                `적어도 한 쌍이 이웃하는 경우의 수 $${4 * one}-${both}=${4 * one - both}$를 답으로 썼다.`,
              ],
              [
                all - 4 * one - both,
                `둘 다 일어나는 경우를 더하지 않고 한 번 더 빼어 $${all}-${4 * one}-${both}=${all - 4 * one - both}$로 구했다.`,
              ],
              [
                one * (n - 4),
                `$2$를 뺀 카드를 먼저 늘어놓고 $2$를 $1$, $3$의 옆이 아닌 틈에 넣을 때, $1$과 $3$이 서로 이웃하면 막히는 틈이 $3$개인 것을 생각하지 않고 막히는 틈을 늘 $4$개로 보아 $${n - 1}!\\times ${n - 4}=${one * (n - 4)}$로 구했다.`,
              ],
              [all, `조건을 쓰지 않고 $${n}!=${all}$로 구했다.`],
            ],
            at,
            all,
          ),
        };
      }
      const v = 2 * one - both;
      return {
        form,
        branch: "한 쌍은 이웃하고 한 쌍은 이웃하지 않음",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `$1$과 $2$가 이웃하는 경우 가운데 $2$와 $3$도 이웃하는 경우를 빼면 된다.`,
          `$1$과 $2$가 이웃하는 경우는 두 장을 묶어 $${n - 1}$개를 늘어놓고 묶음 안의 차례 $2$가지를 곱한 $2\\times ${n - 1}!=${2 * one}$가지이다.`,
          `이 가운데 $2$와 $3$도 이웃하면 $2$의 양옆에 $1$과 $3$이 있어야 하므로 세 장이 $1, 2, 3$ 또는 $3, 2, 1$의 차례로 붙은 한 묶음이 되고, $2\\times ${n - 2}!=${both}$가지이다.`,
          `따라서 구하는 경우의 수는 $${2 * one}-${both}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              2 * one,
              `$2$와 $3$의 조건을 쓰지 않아 $2\\times ${n - 1}!=${2 * one}$로 구했다.`,
            ],
            [
              2 * one - 4 * two,
              `빼는 경우를 두 쌍을 따로 묶은 것으로 보아 $${2 * one}-2\\times 2\\times ${n - 2}!=${2 * one - 4 * two}$로 구했다.`,
            ],
            [
              2 * two * (n - 3),
              `묶음의 양옆 모두에 $3$이 설 수 없다고 보아 $2\\times ${n - 2}!\\times ${n - 3}=${2 * two * (n - 3)}$으로 구했다.`,
            ],
            [
              2 * one - two,
              `빼는 경우의 묶음 안의 차례를 빠뜨려 $${2 * one}-${two}=${2 * one - two}$로 구했다.`,
            ],
            [both, `$2$와 $3$도 이웃하는 경우의 수 $${both}$를 답으로 썼다.`],
            [
              all - 2 * one,
              `모든 경우에서 $1$과 $2$가 이웃하는 경우를 빼어, $1$과 $2$가 이웃하지 않는 경우의 수 $${all}-${2 * one}=${all - 2 * one}$을 답으로 썼다.`,
            ],
            [
              all - 2 * one - (2 * one - both),
              `$1$과 $2$가 이웃하지 않고 $2$와 $3$이 이웃하는 경우를 빼어 $${all - 2 * one}-${2 * one - both}=${all - 4 * one + both}$로 구했다.`,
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
      need(N >= 5 && N <= 8, "조건이 알맞지 않습니다.");
      const all = lines(range(1, N));
      const near = (t: number[], x: number, y: number) =>
        Math.abs(t.indexOf(x) - t.indexOf(y)) === 1;
      const ok = (t: number[]) =>
        (form === 0 ? !near(t, 1, 2) : near(t, 1, 2)) && !near(t, 2, 3);
      return res(count(all, ok));
    },
  }),
  spec({
    key: "exactly-one-same-gender-neighbor",
    format: "객관식",
    difficulty: "심화상",
    title: "같은 성별끼리 이웃한 곳이 꼭 한 군데인 줄",
    ability: "reasoning",
    plan: "같은 성별끼리 이웃한 두 사람을 한 묶음으로 보면 나머지는 번갈아 서야 함을 보고, 묶음이 남학생인 경우와 여학생인 경우로 나누어 센다.",
    why: "묶음의 성별에 따라 번갈아 설 수 있는지와 그 모양의 수가 달라지고, 어느 두 사람이 묶음이 되는지도 세어야 한다.",
    concepts: [4, 2],
    pre: [LINE_UP, SUM_RULE],
    prompt: `남학생 $@$명과 여학생 $@$명이 한 줄로 설 때, 바로 이웃한 두 사람이 같은 성별인 곳이 정확히 한 군데인 경우의 수는?`,
    args: [
      [3, 2, 1],
      [3, 3, 2],
      [5, 3, 3],
      [4, 4, 4],
      [4, 3, 5],
    ] as [a: number, b: number, at: At][],
    make(a: number, b: number, at: At) {
      const people = fact(a) * fact(b);
      const pb = (a - 1) * alt(a - 1, b);
      const pg = (b - 1) * alt(a, b - 1);
      const v = people * (pb + pg);
      const shape = (x: number, y: number, xs: string, ys: string) =>
        alt(x, y) === 0
          ? `${x === 1 ? `${xs} 묶음 $1$개와` : `${xs} 묶음과 나머지 ${xs}을 합한 $${x}$개와`} ${ys} $${y}$명은 개수가 둘 이상 차이 나서 번갈아 설 수 없다`
          : alt(x, y) === 2
            ? `${xs} 쪽 $${x}$개와 ${ys} $${y}$명이 번갈아 서는 모양은 맨 앞이 어느 쪽인지에 따라 $2$가지`
            : `${xs} 쪽 $${x}$개와 ${ys} $${y}$명이 번갈아 서는 모양은 많은 쪽이 양 끝에 오는 $1$가지`;
      return {
        branch: pb && pg ? "묶음이 두 성별 모두 가능" : "묶음이 한 성별만 가능",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          `같은 성별끼리 이웃한 곳이 정확히 한 군데이면 그 두 사람을 한 묶음으로 볼 때 나머지는 남학생과 여학생이 번갈아 선다. 거꾸로 이렇게 서면 같은 성별끼리 이웃한 곳은 묶음 안의 한 군데뿐이다.`,
          `묶음이 남학생 둘이면 남학생 쪽은 묶음 $1$개와 남학생 $${a - 2}$명, 모두 $${a - 1}$개이다. ${shape(a - 1, b, "남학생", "여학생")}${alt(a - 1, b) ? `이고, 남학생 쪽 $${a - 1}$개 가운데 어느 것이 묶음인지 $${a - 1}$가지이므로 성별의 모양은 $${pb}$가지이다.` : "."}`,
          `묶음이 여학생 둘이면 여학생 쪽은 모두 $${b - 1}$개이다. ${shape(b - 1, a, "여학생", "남학생")}${alt(a, b - 1) ? `이고, 어느 것이 묶음인지 $${b - 1}$가지이므로 성별의 모양은 $${pg}$가지이다.` : "."}`,
          `성별의 모양마다 남학생을 세우는 $${a}!=${fact(a)}$가지, 여학생을 세우는 $${b}!=${fact(b)}$가지를 곱하므로 구하는 경우의 수는 $${plus(pb, pg)}\\times ${fact(a)}\\times ${fact(b)}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            ...(pb && pg
              ? ([
                  [
                    people * pb,
                    `묶음이 남학생인 경우만 세어 $${pb}\\times ${people}=${people * pb}$로 구했다.`,
                  ],
                  [
                    people * pg,
                    `묶음이 여학생인 경우만 세어 $${pg}\\times ${people}=${people * pg}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              (pb + pg) * fact(a),
              `여학생을 세우는 경우를 곱하지 않아 $${plus(pb, pg)}\\times ${fact(a)}=${(pb + pg) * fact(a)}$로 구했다.`,
            ],
            [
              (pb + pg) * fact(b),
              `남학생을 세우는 경우를 곱하지 않아 $${plus(pb, pg)}\\times ${fact(b)}=${(pb + pg) * fact(b)}$로 구했다.`,
            ],
            [
              people * (alt(a - 1, b) + alt(a, b - 1)),
              `어느 두 사람이 묶음이 되는지를 세지 않아 $${plus(alt(a - 1, b), alt(a, b - 1))}\\times ${people}=${people * (alt(a - 1, b) + alt(a, b - 1))}$로 구했다.`,
            ],
            ...(alt(a, b)
              ? ([
                  [
                    people * alt(a, b),
                    `같은 성별끼리 이웃한 곳이 없는 경우를 세어 $${people * alt(a, b)}$로 구했다.`,
                  ],
                  [
                    fact(a + b) - people * alt(a, b),
                    `같은 성별끼리 이웃한 곳이 있는 경우를 모두 세어 $${a + b}!-${people * alt(a, b)}=${fact(a + b) - people * alt(a, b)}$로 구했다.`,
                  ],
                  [
                    people * (pb + pg + alt(a, b)),
                    `같은 성별끼리 이웃한 곳이 없는 경우까지 더해 $${plus(pb, pg, alt(a, b))}\\times ${people}=${people * (pb + pg + alt(a, b))}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              2 * v,
              `묶음 안의 두 사람의 차례를 한 번 더 곱해 $2\\times ${v}=${2 * v}$로 구했다.`,
            ],
            [
              people * 2 * (a - 1 + b - 1),
              `번갈아 서는 모양을 개수와 상관없이 늘 $2$가지로 보아 $2\\times (${a - 1}+${b - 1})\\times ${people}=${people * 2 * (a + b - 2)}$로 구했다.`,
            ],
            [
              people * (a - 1 + b - 1),
              `묶음이 되는 쪽만 고르고 번갈아 서는 모양을 따지지 않아 $(${a - 1}+${b - 1})\\times ${people}=${people * (a + b - 2)}$로 구했다.`,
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
      const all = lines(range(1, A + B));
      const boy = (x: number) => x <= A;
      const ok = (t: number[]) =>
        count(range(1, t.length - 1), (i) => boy(t[i]) === boy(t[i - 1])) === 1;
      return res(count(all, ok));
    },
  }),
  spec({
    key: "kth-even-number",
    format: "단답형",
    difficulty: "심화상",
    title: "숫자를 모두 써서 만든 짝수를 작은 수부터 늘어놓을 때 k번째 수",
    ability: "reasoning",
    plan: "앞자리의 숫자마다 그 뒤로 만들 수 있는 짝수의 개수를 일의 자리의 짝수부터 정해 세고, 묶음을 차례로 넘겨 k번째 수가 든 묶음을 좁혀 간다.",
    why: "앞자리에 짝수를 쓰면 일의 자리에 올 수 있는 짝수가 줄어들어 묶음의 크기가 앞자리마다 다르다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `$1$부터 $@$까지의 자연수를 한 번씩 모두 써서 만든 자연수 가운데 짝수를 작은 수부터 차례로 늘어놓을 때, $@$번째 수를 구하시오.`,
    args: [
      [5, 20],
      [5, 37],
      [4, 9],
      [6, 150],
      [6, 300],
    ] as [n: number, k: number][],
    make(n: number, k: number) {
      /** 남은 숫자를 모두 늘어놓아 일의 자리가 짝수인 것의 개수 */
      const evensOf = (xs: readonly number[]) =>
        xs.filter((d) => d % 2 === 0).length;
      const f = (xs: readonly number[]) =>
        xs.length === 0 ? 1 : evensOf(xs) * fact(xs.length - 1);
      let avail = range(1, n);
      let kk = k;
      const head: number[] = [];
      const text: string[] = [];
      need(k <= f(avail), "그만큼 많은 짝수가 없습니다.");
      for (let i = 0; i < n; i++) {
        const sizes = avail.map((d) => {
          const rest = avail.filter((x) => x !== d);
          return rest.length === 0 ? (d % 2 === 0 ? 1 : 0) : f(rest);
        });
        let j = 0;
        let skipped = 0;
        while (kk > skipped + sizes[j]) {
          skipped += sizes[j];
          j++;
        }
        const d = avail[j];
        const lead =
          i === 0
            ? `맨 앞자리가`
            : `$${head.join("")}$으로 시작하고 ${ORD[i]} 자리가`;
        const inside =
          i === 0
            ? `맨 앞자리가 $${d}$인`
            : `$${[...head, d].join("")}$으로 시작하는`;
        const before = avail.slice(0, j);
        if (avail.length > 2) {
          const desc = avail
            .slice(0, j + 1)
            .map((x, t) => `$${x}$인 짝수는 $${sizes[t]}$개`)
            .join(", ");
          text.push(
            `${lead} ${desc}이므로 ${before.length ? `$${sumT(sizes.slice(0, j))}$개를 넘겨 ` : ""}구하는 수는 ${inside} 짝수 가운데 $${kk - skipped}$번째이다.`,
          );
        }
        kk -= skipped;
        head.push(d);
        avail = avail.filter((x) => x !== d);
        if (avail.length <= 2) {
          // 남은 두 자리는 일의 자리가 짝수가 되도록 정해진다.
          const evens = avail.filter((x) => x % 2 === 0);
          const odds = avail.filter((x) => x % 2 === 1);
          const ends = [...avail].sort((x, y) => x - y);
          const pick =
            avail.length === 2 && evens.length === 1
              ? [odds[0], evens[0]]
              : kk === 1
                ? ends
                : [ends[1], ends[0]];
          text.push(
            avail.length === 2 && evens.length === 1
              ? `남은 숫자 ${list(ends)} 가운데 짝수는 $${evens[0]}$뿐이므로 일의 자리는 $${evens[0]}$이다.`
              : `남은 숫자 ${list(ends)}는 모두 짝수이므로 작은 것부터 $${kk}$번째인 차례는 ${list(pick)}이다.`,
          );
          head.push(...pick);
          break;
        }
      }
      const v = toNum(head);
      return {
        branch: n === 6 ? "여섯 자리" : "다섯 자리 이하",
        slots: [n, k],
        answer: `$${v}$`,
        steps: [
          `짝수는 일의 자리가 짝수이다. 남은 숫자를 모두 늘어놓을 때 짝수의 개수는 일의 자리에 올 짝수의 개수에 나머지 자리를 늘어놓는 계승을 곱한 것이다.`,
          ...text,
          `따라서 구하는 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, k]) {
      fresh();
      const [N, K] = [int(n), int(k)];
      need(N >= 4 && N <= 7, "조건이 알맞지 않습니다.");
      const evens = lines(range(1, N))
        .map(toNum)
        .filter((x) => x % 2 === 0)
        .sort((x, y) => x - y);
      need(K >= 1 && K <= evens.length, "그만큼 많은 짝수가 없습니다.");
      return res(evens[K - 1], [count(evens, (x) => `${x}`[0] === "1")]);
    },
  }),
  spec({
    key: "digit-sum-distinct-digits",
    format: "단답형",
    difficulty: "심화상",
    title: "각 자리의 숫자의 합이 정해진 서로 다른 숫자의 자연수",
    ability: "problem_solving",
    plan: "합이 정해진 서로 다른 숫자의 묶음을 빠짐없이 찾고, 묶음에 0이 있는지에 따라 만들 수 있는 수의 개수를 순열로 센다.",
    why: "숫자의 묶음을 빠짐없이 찾는 것과 0이 맨 앞에 오는 것을 빼는 것을 함께 해야 한다.",
    concepts: [5, 2],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `각 자리의 숫자가 모두 다른 $@$자리 자연수 가운데 각 자리의 숫자의 합이 $@$인 것의 개수를 구하시오.`,
    args: [
      [3, 6],
      [3, 8],
      [3, 9],
      [4, 10],
      [4, 11],
    ] as [r: number, s: number][],
    make(r: number, s: number) {
      const sets: number[][] = [];
      const go = (from: number, cur: number[], sum: number) => {
        if (cur.length === r) {
          if (sum === s) sets.push([...cur]);
          return;
        }
        for (let d = from; d <= 9; d++) go(d + 1, [...cur, d], sum + d);
      };
      go(0, [], 0);
      const withZero = sets.filter((t) => t[0] === 0);
      const noZero = sets.filter((t) => t[0] !== 0);
      const z = (r - 1) * fact(r - 1);
      const w = fact(r);
      const v = withZero.length * z + noZero.length * w;
      const setT = (t: readonly number[]) => `$(${t.join(", ")})$`;
      return {
        branch: r === 3 ? "세 자리" : "네 자리",
        slots: [r, s],
        answer: `$${v}$`,
        steps: [
          `먼저 합이 $${s}$인 서로 다른 숫자 $${r}$개의 묶음을 가장 작은 수부터 차례로 찾는다. $0$이 든 묶음은 ${withZero.map(setT).join(", ")}의 $${withZero.length}$개, $0$이 없는 묶음은 ${noZero.map(setT).join(", ")}의 $${noZero.length}$개이다.`,
          `$0$이 없는 묶음 하나로 만드는 수는 $${factEq(r)}$개이다.`,
          `$0$이 든 묶음 하나로 만드는 수는 맨 앞자리에 $0$이 아닌 $${r - 1}$가지, 나머지 $${r - 1}$자리에 $${r - 1}!=${fact(r - 1)}$가지이므로 $${r - 1}\\times ${fact(r - 1)}=${z}$개이다.`,
          `묶음이 다르면 쓰는 숫자가 달라 같은 수가 생기지 않으므로 구하는 개수는 $${withZero.length}\\times ${z}+${noZero.length}\\times ${w}=${v}$이다.`,
        ],
      };
    },
    check([r, s]) {
      fresh();
      const [R, S] = [int(r), int(s)];
      need(R >= 3 && R <= 4 && S >= 3 && S <= 30, "조건이 알맞지 않습니다.");
      const all = lines(range(0, 9), R).filter(
        (t) => t[0] !== 0 && t.reduce((x, y) => x + y, 0) === S,
      );
      return res(all.length);
    },
  }),
  spec({
    key: "two-rows-photo",
    format: "서술형",
    difficulty: "심화상",
    title: "앞줄과 뒷줄로 서는 사진에서 자리 조건과 이웃 조건",
    ability: "problem_solving",
    plan: "B, C가 앞줄에서 이웃하는 경우와 뒷줄에서 이웃하는 경우로 나누고, 경우마다 A가 앞줄에 설 수 있는 자리를 센 뒤 나머지 사람을 곱한다.",
    why: "B, C가 어느 줄에 서는지에 따라 A가 앞줄에 설 수 있는 자리의 수가 달라진다.",
    concepts: [2, 4],
    pre: [SUM_RULE, PRODUCT_RULE],
    prompt: `학생 $@$명이 앞줄에 $@$명, 뒷줄에 나머지 학생이 저마다 한 줄로 서서 사진을 찍는다. 학생 A는 앞줄에 서고, 학생 B와 C는 같은 줄에서 서로 이웃하여 서는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [6, 3],
      [7, 3],
      [7, 4],
      [8, 5],
      [8, 3],
    ] as [n: number, p: number][],
    make(n: number, p: number) {
      const q = n - p;
      need(p >= 3, "앞줄에서 B와 C가 이웃하는 경우가 없습니다.");
      const rest = fact(n - 3);
      const front = 2 * (p - 1) * (p - 2);
      const back = 2 * (q - 1) * p;
      const v = (front + back) * rest;
      const inner = p - 3 === 1 ? `${p - 2}` : `${p - 2}\\times ${p - 3}`;
      return {
        branch: p > q ? "앞줄이 더 김" : "앞줄이 더 길지 않음",
        slots: [n, p],
        answer: `$${v}$`,
        steps: [
          `B와 C가 앞줄에서 이웃하는 경우와 뒷줄에서 이웃하는 경우로 나눈다. 두 경우는 겹치지 않고, B와 C가 같은 줄에서 이웃하는 경우는 이 둘뿐이다.`,
          row(
            p === 3
              ? `앞줄에서 이웃하면 앞줄 $3$자리에서 이웃한 두 자리가 $2$쌍, B와 C의 차례가 $2$가지이고, A는 앞줄의 남은 한 자리에 서므로 $2\\times 2=${front}$가지이다.`
              : `앞줄에서 이웃하면 앞줄 $${p}$자리에서 이웃한 두 자리가 $${p - 1}$쌍, B와 C의 차례가 $2$가지, A는 앞줄의 남은 $${p - 2}$자리 가운데 하나이므로 $${timesT([p - 1, 2, p - 2])}=${front}$가지이다.`,
            `앞줄에서 이웃하는 경우를 따로 세었으나 A가 설 자리를 바르게 세지 않았다.`,
            [
              p === 3
                ? `A의 자리를 먼저 정하면, A가 앞줄의 양 끝 가운데 하나에 설 때만 B, C가 남은 두 자리에 이웃하여 설 수 있으므로 A의 자리 $2$가지와 B와 C의 차례 $2$가지를 곱하여 $2\\times 2=${front}$가지이다.`
                : `A의 자리를 먼저 정하면, A가 앞줄의 양 끝 $2$자리 가운데 하나에 설 때 B, C가 이웃할 두 자리는 $${p - 2}$쌍, A가 끝이 아닌 $${p - 2}$자리 가운데 하나에 설 때는 $${p - 3}$쌍이다. B와 C의 차례 $2$가지를 곱하면 $(2\\times ${p - 2}+${inner})\\times 2=${front}$가지이다.`,
              front,
            ],
            [
              `A가 B, C가 선 자리에도 설 수 있다고 보아 A의 자리를 $${p}$가지로 세어 $${timesT([p - 1, 2, p])}=${2 * (p - 1) * p}$가지로 보았다.`,
              2 * (p - 1) * p,
            ],
            front,
          ),
          row(
            `뒷줄에서 이웃하면 뒷줄 $${q}$자리에서 이웃한 두 자리가 $${q - 1}$쌍, B와 C의 차례가 $2$가지, A는 앞줄 $${p}$자리 가운데 하나이므로 $${timesT([q - 1, 2, p])}=${back}$가지이다. 두 경우 모두 나머지 $${n - 3}$명을 남은 $${n - 3}$자리에 세우는 $${factEq(n - 3)}$가지를 곱하므로 $(${front}+${back})\\times ${rest}=${v}$이다.`,
            `두 줄의 경우를 더해 나머지 학생을 곱했으나 뒷줄에서 이웃하는 경우를 잘못 세었다.`,
            [
              `A, B, C의 자리를 먼저 모두 정하는 경우가 $${front}+${back}=${front + back}$가지이고, 그때마다 나머지 학생을 세우는 경우가 $${rest}$가지이므로 $${front + back}\\times ${rest}=${v}$이다.`,
              v,
            ],
            [
              `뒷줄에서 B와 C가 서는 차례를 곱하지 않아 뒷줄 경우를 $${q - 1}\\times ${p}=${(q - 1) * p}$가지로 세어 $(${front}+${(q - 1) * p})\\times ${rest}=${(front + (q - 1) * p) * rest}$로 구했다.`,
              (front + (q - 1) * p) * rest,
            ],
            v,
          ),
          `A, B, C의 자리와 나머지 학생의 자리가 하나라도 다르면 다르게 선 것이므로 겹쳐 센 것은 없다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, p]) {
      fresh();
      const [N, Pn] = [int(n), int(p)];
      need(Pn >= 2 && N - Pn >= 2 && N <= 8, "조건이 알맞지 않습니다.");
      // 자리 0..Pn-1은 앞줄, 그 뒤는 뒷줄. A, B, C는 1, 2, 3
      const all = lines(range(1, N));
      const row2 = (i: number) => (i < Pn ? 0 : 1);
      const ok = (t: number[]) => {
        const [a, b, c] = [t.indexOf(1), t.indexOf(2), t.indexOf(3)];
        return row2(a) === 0 && row2(b) === row2(c) && Math.abs(b - c) === 1;
      };
      const v = count(all, ok);
      const front = count(
        lines(range(1, Pn), 3),
        (t) => Math.abs(t[1] - t[2]) === 1,
      );
      return res(v, [front], [v]);
    },
  }),
  spec({
    key: "multiples-of-four-distinct-digits",
    format: "서술형",
    difficulty: "심화상",
    title: "0이 든 카드로 만든 4의 배수의 개수",
    ability: "reasoning",
    plan: "4의 배수는 끝의 두 자리로 정해지므로 끝의 두 자리를 모두 찾고, 그 안에 0이 있는지에 따라 맨 앞자리에 올 수 있는 숫자의 개수를 다르게 센다.",
    why: "끝의 두 자리를 빠짐없이 찾는 것과, 끝에 0을 썼는지에 따라 맨 앞자리의 경우가 달라지는 것을 함께 따져야 한다.",
    concepts: [5, 2],
    pre: [MULTIPLE, SUM_RULE],
    prompt: `$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데 $4$의 배수의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [5, 3],
      [8, 3],
      [7, 3],
      [4, 4],
      [6, 4],
    ] as [n: number, r: number][],
    make(n: number, r: number) {
      const ends: [number, number][] = [];
      for (let x = 0; x <= n; x++)
        for (let y = 0; y <= n; y++)
          if (x !== y && (10 * x + y) % 4 === 0) ends.push([x, y]);
      const e0 = ends.filter(([x, y]) => x === 0 || y === 0);
      const e1 = ends.filter(([x, y]) => x !== 0 && y !== 0);
      const mid = P(n - 2, r - 3);
      const v = (e0.length * (n - 1) + e1.length * (n - 2)) * mid;
      const endT = (t: readonly (readonly [number, number])[]) =>
        t.map(([x, y]) => `$${x}${y}$`).join(", ");
      // 일의 자리만 4의 배수로 본 잘못
      const fake = (x: number, y: number) => x !== y && y % 4 === 0;
      const f0 = ends.length;
      const wrongEnds: [number, number][] = [];
      for (let x = 0; x <= n; x++)
        for (let y = 0; y <= n; y++) if (fake(x, y)) wrongEnds.push([x, y]);
      const w0 = wrongEnds.filter(([x, y]) => x === 0 || y === 0).length;
      const w1 = wrongEnds.length - w0;
      const loose = ends.length * P(n - 1, r - 2);
      const lead = e1.length * mid;
      need(f0 === e0.length + e1.length, "끝의 두 자리를 셈이 맞지 않습니다.");
      const byUnits = [0, 2, 4, 6, 8]
        .filter((y) => y <= n)
        .map((y) => [y, ends.filter((t) => t[1] === y)] as const);
      return {
        branch: r === 3 ? "세 자리" : "네 자리",
        slots: [n, r],
        answer: `$${v}$`,
        steps: [
          `$100$이 $4$의 배수이므로 자연수가 $4$의 배수인지는 끝의 두 자리가 나타내는 수가 $4$의 배수인지로 정해진다. 끝의 두 자리를 먼저 정하고, 그 안에 $0$이 있는지로 경우를 나눈다.`,
          row(
            `끝의 두 자리에 서로 다른 숫자를 써서 $4$의 배수가 되는 것은 $0$이 든 ${endT(e0)}의 $${e0.length}$가지와 $0$이 없는 ${endT(e1)}의 $${e1.length}$가지이다.`,
            `끝의 두 자리를 찾았으나 빠뜨리거나 숫자가 겹치는 것을 넣었다.`,
            [
              `일의 자리의 숫자로 나누어 찾으면 ${byUnits.map(([y, t]) => `일의 자리가 $${y}$인 것은 ${t.length ? endT(t) : "없고"}`).join(", ")}이므로 $0$이 든 것 $${e0.length}$가지, $0$이 없는 것 $${e1.length}$가지이다.`,
              `${e0.length},${e1.length}`,
            ],
            [
              `일의 자리의 숫자만 $4$의 배수이면 된다고 보아 $0$이 든 것 $${w0}$가지, $0$이 없는 것 $${w1}$가지로 셌다.`,
              `${w0},${w1}`,
            ],
            `${e0.length},${e1.length}`,
          ),
          row(
            r === 3
              ? `끝의 두 자리에 $0$이 있으면 맨 앞자리는 남은 $${n - 1}$장 가운데 하나, 없으면 $0$을 뺀 $${n - 2}$장 가운데 하나이므로 $${e0.length}\\times ${n - 1}+${e1.length}\\times ${n - 2}=${v}$이다.`
              : `끝의 두 자리에 $0$이 있으면 맨 앞자리는 남은 $${n - 1}$장 가운데 하나, 없으면 $0$을 뺀 $${n - 2}$장 가운데 하나이고, ${r === 4 ? `가운데 한 자리에는 남은 $${n - 2}$장 가운데 한 장이 오므로` : `가운데 $${r - 3}$자리는 남은 $${n - 2}$장에서 $${pEq(n - 2, r - 3)}$가지이므로`} $(${e0.length}\\times ${n - 1}+${e1.length}\\times ${n - 2})\\times ${mid}=${v}$이다.`,
            `끝의 두 자리마다 앞의 자리를 세었으나 $0$이 맨 앞에 오는 경우를 잘못 처리하였다.`,
            [
              `맨 앞자리에 $0$이 와도 된다고 보고 센 $${ends.length}\\times ${pT(n - 1, r - 2)}=${loose}$가지에서 끝에 $0$이 없을 때 맨 앞자리가 $0$인 ${r === 3 ? `$${lead}$가지` : `$${e1.length}\\times ${mid}=${lead}$가지`}를 빼어 $${loose}-${lead}=${v}$이다.`,
              v,
            ],
            [
              `맨 앞자리에 $0$이 올 수 없는 것을 생각하지 않아 $${ends.length}\\times ${pT(n - 1, r - 2)}=${loose}$로 구했다.`,
              loose,
            ],
            v,
          ),
          `끝의 두 자리가 다르면 다른 수이므로 겹쳐 센 것이 없고, $4$의 배수는 모두 끝의 두 자리가 앞에서 찾은 것 가운데 하나이다.`,
          `따라서 구하는 $4$의 배수의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([n, r]) {
      fresh();
      const [N, R] = [int(n), int(r)];
      need(N >= 4 && N <= 8 && R >= 3 && R <= N, "조건이 알맞지 않습니다.");
      const all = lines(range(0, N), R).filter((t) => t[0] !== 0);
      const v = count(all, (t) => toNum(t) % 4 === 0);
      // 끝의 두 자리(0이 든 것, 없는 것)
      const ends = lines(range(0, N), 2).filter(
        ([x, y]) => (10 * x + y) % 4 === 0,
      );
      return res(
        v,
        [
          count(ends, ([x, y]) => x === 0 || y === 0),
          count(ends, ([x, y]) => x !== 0 && y !== 0),
        ],
        [v],
      );
    },
  }),
];
