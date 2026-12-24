/**
 * HC10304 조 나누기 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 30유형과 풀이의 첫 판단이 다른 구조만 둔다. 조건은 `more`로 고른다. 답 · 오답 · 채점 줄의 값은
 * `counting/kit.ts` · `counting/k04kit.ts`의 도구로 실제로 계산하고, 검산은 `counting/check.ts`로 발문의 수만 읽어
 * 사람마다 조를 붙인 것을 늘어놓아 센다(공식을 쓰지 않는다).
 *
 * 공개한 판과 같게: 원순열, 중복순열과 중복조합의 식, 같은 것이 있는 순열의 식은 쓰지 않는다. 사람은 A, B, D, E,
 * F로 부르고 C는 조합의 기호와 헷갈려 쓰지 않는다. 부부마다 두 사람이 어느 조에 드는지 고르는 $2$가지씩은 곱의
 * 법칙으로 곱한다.
 */
import { res } from "../check";
import { seat } from "../more";
import { more, spec, type HighSpec } from "../spec";
import {
  count,
  fresh,
  int,
  kinds,
  lines,
  need,
  pairings,
  partitions,
  picks,
  range,
  splits,
  subsets,
  unnamed,
} from "./counting/check";
import { C, cEq, cT, fact, placed, row, startOf, sumT, type At } from "./counting/kit";
import {
  cv,
  cWays,
  groupT,
  groupWays,
  many,
  prodC,
  prodCT,
  sizePatterns,
  sizeT,
} from "./counting/k04kit";
import { COMBINATION, FACTORIAL, PRODUCT_RULE, SUM_RULE } from "./counting/names";
import { grid, span, spread } from "./grid";

const people = (n: number) => range(1, n).map((i) => `p${i}`);
/** 크기가 m인 묶음 k개 */
const same = (m: number, k: number) => Array.from({ length: k }, () => m);
/** 객관식: 조건마다 정답 자리 다섯을 모두 후보로 낸다(`x303.ts`와 같음). */
const withAt = <T extends readonly unknown[]>(list: readonly T[], salt: string) =>
  spread(list, salt).flatMap((args) => {
    const s = seat(args);
    return [0, 1, 2, 3, 4].map((i) => [...args, ((s + i) % 5) + 1] as [...T, number]);
  });
/** 잘못된 풀이의 값이 정답과 같으면 그 오답을 쓰지 않는다. */
const keep = (v: number, slips: readonly (readonly [number, string])[]) =>
  slips.filter(([x]) => x !== v);
/** 잘못된 풀이의 값이 정답이나 맞는 풀이의 중간값과 같으면 그 오답을 쓰지 않는다. */
const keepMid = (v: number, mids: readonly number[], slips: readonly (readonly [number, string])[]) =>
  keep(v, slips).filter(([x]) => !mids.includes(x));
/** 채점 줄의 흔한 오류의 값이 정답이나 맞는 풀이의 중간값과 같으면 그 조건을 쓰지 않는다. */
const apart = (facts: readonly number[], errors: readonly number[]) => {
  for (const e of errors)
    need(!facts.includes(e), `흔한 오류의 값 ${e}가 맞는 풀이의 값과 같습니다.`);
};
/** 둘씩 짝 짓는 경우의 수 */
const pairWays = (n: number) => groupWays(same(2, n / 2));
/** 사람이 든 조 */
const groupOf = (g: readonly (readonly string[])[], x: string) => g.find((t) => t.includes(x))!;
/** 사람을 m명씩 이름 없는 조로 나눈 것 전부. 남은 사람 가운데 첫 사람의 조를 먼저 정해 같은 나눔을 한 번만 낸다. */
const equalGroups = (items: readonly string[], m: number): string[][][] => {
  if (!items.length) return [[]];
  const [x, ...rest] = items;
  const out: string[][][] = [];
  for (const g of picks(rest, m - 1)) {
    const left = rest.filter((y) => !g.includes(y));
    for (const r of equalGroups(left, m)) out.push([[x, ...g], ...r]);
  }
  return out;
};
/** 인원이 같은 조끼리의 차례를 지운 식(조가 하나뿐이면 한 가지) */
const groupEq = (sizes: readonly number[]) => (sizes.length <= 1 ? "1" : groupT(sizes));

export const x304Extra: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "choose-three-teams-some-equal",
    format: "객관식",
    difficulty: "기본",
    title: "학생을 뽑은 뒤 인원이 같은 두 조가 있는 세 조로 나누기",
    ability: "understanding",
    plan: "조에 들 학생을 먼저 뽑고, 뽑힌 학생을 세 조로 나눈다. 인원이 같은 두 조끼리의 차례만 2!로 지운다.",
    why: "뽑지 않는 학생이 있으므로 뽑기와 나누기의 두 단계로 나누고, 어느 조끼리 구별되지 않는지 가려야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, FACTORIAL],
    prompt: `학생 $@$명 가운데에서 $@$명을 뽑아 $@$명, $@$명, $@$명의 세 조로 나누는 경우의 수는?`,
    args: [],
    more: more<[number, number, number, At]>({
      domain: "인원이 같은 두 조 2~3명, 다른 한 조 2~5명(조에 드는 학생 9명 이하), 학생은 그보다 1~3명 많고 11명 이하",
      when: "뽑지 않는 학생이 있다. 세 조 가운데 꼭 두 조의 인원이 같다.",
      branch: "인원이 같은 두 조가 더 작음 / 더 큼",
      load: "학생 11명 이하",
      each: () =>
        withAt(
          grid(span(2, 3), span(2, 5), span(1, 3))
            .filter(([s, t, d]) => s !== t && 2 * s + t <= 9 && 2 * s + t + d <= 11)
            .map(([s, t, d]) => [2 * s + t + d, s, t] as [number, number, number]),
          "choose-three-teams-some-equal",
        ) as [number, number, number, At][],
      twin: (n, s, t) => `${n},${s},${t}`,
      same: (n, s, t) => [`chooseteams:${n},${s},${t}`],
      // 검토 6 ~ 11: 같은 판단의 묶음은 다섯까지 — 두 갈래로 절반을 지키면 넷이다.
      count: 4,
    }),
    make(n: number, s: number, t: number, at: At) {
      const r = 2 * s + t;
      const sizes = [s, s, t].sort((x, y) => x - y);
      const pick = C(n, r);
      const first = C(r, t);
      const two = C(2 * s, s);
      const G = (first * two) / 2;
      const v = pick * G;
      const X = pick * first * two;
      return {
        branch: s < t ? "인원이 같은 두 조가 더 작음" : "인원이 같은 두 조가 더 큼",
        slots: [n, r, ...sizes],
        answer: `$${v}$`,
        steps: [
          `조에 드는 학생은 $${r}$명뿐이므로, 먼저 조에 들 학생 $${r}$명을 뽑고 뽑힌 학생을 세 조로 나눈다.`,
          `학생 $${n}$명 가운데에서 $${r}$명을 뽑는 경우는 $${cWays(n, r)}$가지이다.`,
          `뽑힌 $${r}$명 가운데에서 $${t}$명인 조에 들 학생을 고르는 경우는 $${cWays(r, t)}$가지이다. 남은 $${2 * s}$명을 $${s}$명씩 두 조로 나누면, 인원이 같은 두 조는 서로 구별되지 않아 두 조를 바꾼 것이 두 번씩 세어지므로 $${cT(2 * s, s)}\\div 2!=${two}\\div 2=${two / 2}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${pick}\\times ${first}\\times ${two / 2}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          keepMid(v, [pick, first, two, two / 2], [
            [X, `인원이 같은 두 조를 구별해 $2!=2$로 나누지 않아 $${pick}\\times ${first}\\times ${two}=${X}$로 구했다.`],
            [G, `조에 들 학생을 뽑는 경우를 곱하지 않아 $${first}\\times ${two / 2}=${G}$로 구했다.`],
            [X / 6, `세 조의 인원이 모두 같지 않은데도 세 조의 차례를 지우려고 $${pick}\\times ${first}\\times ${two}\\div 3!=${X / 6}$로 구했다.`],
            [v * 6, `나누기만 하면 되는데 세 조를 늘어놓는 $3!=6$을 곱해 $${v}\\times 6=${v * 6}$으로 구했다.`],
            [pick + G, `뽑는 경우와 나누는 경우를 곱하지 않고 더해 $${pick}+${first}\\times ${two / 2}=${pick + G}$로 구했다.`],
            [
              3 * v,
              `세 조 가운데 인원이 같은 두 조를 고르는 $3$가지를 더 곱해 $${v}\\times 3=${3 * v}$으로 구했다.`,
            ],
            [
              (pick * C(n, t) * two) / 2,
              `$${t}$명인 조에 들 학생을 뽑힌 $${r}$명이 아니라 학생 $${n}$명 가운데에서 골라 $${pick}\\times ${C(n, t)}\\times ${two / 2}=${(pick * C(n, t) * two) / 2}$로 구했다.`,
            ],
            [
              pick * first,
              `$${t}$명인 조에 들 학생만 고르고 남은 $${2 * s}$명을 두 조로 나누는 경우를 곱하지 않아 $${pick}\\times ${first}=${pick * first}$로 구했다.`,
            ],
          ]),
          at,
        ),
      };
    },
    check([n, r, a, b, c]) {
      fresh();
      const [N, R, A, B, Cn] = [n, r, a, b, c].map(int);
      const sizes = [A, B, Cn];
      need(
        R === A + B + Cn && A <= B && B <= Cn && new Set(sizes).size === 2 && R < N && N <= 11,
        "조건이 알맞지 않습니다.",
      );
      const chosen = picks(people(N), R);
      let v = 0;
      for (const g of chosen) v += kinds(splits(g, sizes), unnamed);
      return res(v, [chosen.length]);
    },
  }),
  spec({
    key: "split-then-leaders",
    format: "단답형",
    difficulty: "기본",
    title: "두 조로 나눈 뒤 조마다 조장 뽑기",
    ability: "understanding",
    plan: "두 조로 나누는 경우를 세고(인원이 같으면 2!로 나눈다), 조마다 그 조의 학생 가운데에서 조장을 뽑는 경우를 곱한다.",
    why: "두 조의 인원이 같은지에 따라 나누는 수가 달라지고, 조장의 후보는 그 조의 학생뿐이라는 것을 가려야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `학생 $@$명을 $@$명, $@$명의 두 조로 나눈 뒤, 조마다 그 조의 학생 가운데에서 조장을 한 명씩 뽑는 경우의 수를 구하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "작은 조 2~6명, 큰 조는 그 이상(학생 6~12명)",
      when: "조마다 두 명 이상이다.",
      branch: "두 조의 인원이 같음 / 다름",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 10)).filter(([a, b]) => a <= b && a + b >= 6 && a + b <= 12),
          "split-then-leaders",
        ),
      twin: (a, b) => `${a},${b}`,
      same: (a, b) => [`leads2:${a},${b}`],
      count: 6,
    }),
    make(a: number, b: number) {
      const n = a + b;
      const first = C(n, a);
      const G = a === b ? first / 2 : first;
      const v = G * a * b;
      return {
        branch: a === b ? "두 조의 인원이 같음" : "두 조의 인원이 다름",
        slots: [n, a, b],
        answer: `$${v}$`,
        steps: [
          a === b
            ? `두 조의 인원이 같아 두 조는 서로 구별되지 않는다. 한 조에 들 학생을 고르는 $${cEq(n, a)}$가지에서 두 조를 바꾼 것이 두 번씩 세어지므로, 두 조로 나누는 경우는 $${first}\\div 2!=${G}$가지이다.`
            : `$${a}$명인 조와 $${b}$명인 조는 인원으로 구별되므로, $${a}$명인 조에 들 학생을 고르면 두 조가 정해진다. 그 경우는 $${cWays(n, a)}$가지이다.`,
          a === b
            ? `조장은 그 조의 학생 가운데에서 뽑으므로 두 조에서 각각 $${a}$가지이다.`
            : `조장은 그 조의 학생 가운데에서 뽑으므로 $${a}$명인 조에서 $${a}$가지, $${b}$명인 조에서 $${b}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${G}\\times ${a}\\times ${b}=${v}$이다.`,
        ],
      };
    },
    check([n, a, b]) {
      fresh();
      const [N, A, B] = [n, a, b].map(int);
      need(N === A + B && A <= B && A >= 2 && N <= 12, "조건이 알맞지 않습니다.");
      const all = splits(people(N), [A, B]);
      const led: string[] = [];
      for (const g of all)
        for (const x of g[0]) for (const y of g[1]) led.push(`${unnamed(g)}|${[x, y].sort().join(",")}`);
      return res(new Set(led).size, [kinds(all, unnamed)]);
    },
  }),
  spec({
    key: "tasks-with-one-restriction",
    format: "서술형",
    difficulty: "기본",
    title: "정해진 수만큼 일을 맡길 때 한 사람이 한 일을 맡지 않는 경우",
    ability: "understanding",
    plan: "사람마다 맡을 일을 차례로 고르는 모든 경우에서, 청소를 A가 맡는 경우를 빼어 구한다.",
    why: "사람은 서로 구별되므로 나누지 않고, «맡지 않는다»는 전체에서 빼거나 청소를 맡는 사람으로 나누어 센다.",
    concepts: [3, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `청소를 포함한 서로 다른 일 $@$가지를 세 사람 A, B, D에게 A는 $@$가지, B는 $@$가지, D는 $@$가지씩 맡기려고 한다. 청소를 A가 맡지 않는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number, number]>({
      domain: "사람마다 2~5가지(일 9가지 이하)",
      when: "사람마다 두 가지 이상 맡는다. B와 D를 바꾼 것은 같은 문항으로 본다.",
      branch: "세 사람이 맡는 일의 수가 같음 / 다름",
      load: "일 9가지 이하",
      each: () =>
        spread(
          grid(span(2, 5), span(2, 5), span(2, 5)).filter(([a, b, d]) => a + b + d <= 9 && b <= d),
          "tasks-with-one-restriction",
        ),
      twin: (a, b, d) => `${a},${b},${d}`,
      same: (a, b, d) => [`chore:${a},${b},${d}`],
      count: 4,
    }),
    make(a: number, b: number, d: number) {
      const n = a + b + d;
      const T = C(n, a) * C(n - a, b);
      const X = C(n - 1, a - 1) * C(n - a, b);
      const v = T - X;
      const y1 = C(n - 1, b - 1) * C(n - b, a);
      const y2 = C(n - 1, d - 1) * C(n - d, a);
      need(y1 + y2 === v, "청소를 맡는 사람으로 나눈 값이 다릅니다.");
      need(C(n - 1, a) * C(n - a, b) === v, "A가 맡을 일을 바로 고른 값이 다릅니다.");
      const e1 = T * 6;
      const e2 = T - C(n - 1, a - 1);
      apart([T, X, v, y1, y2], [e1, e2]);
      return {
        branch: a === b && b === d ? "세 사람이 맡는 일의 수가 같음" : "세 사람이 맡는 일의 수가 다름",
        slots: [n, a, b, d],
        answer: `$${v}$`,
        steps: [
          `사람은 서로 구별되고 사람마다 맡는 일의 수가 정해져 있으므로, A, B 순서로 맡을 일을 고르면 D가 맡을 일은 남은 것으로 정해진다. 청소를 A가 맡지 않는 경우는 모든 경우에서 청소를 A가 맡는 경우를 빼어 구한다.`,
          row(
            `세 사람에게 일을 맡기는 경우는 A가 맡을 $${a}$가지를 $${n}$가지 가운데에서 고르고 B가 맡을 $${b}$가지를 남은 $${n - a}$가지 가운데에서 골라 $${cT(n, a)}\\times ${cv(n - a, b)}=${C(n, a)}\\times ${C(n - a, b)}=${T}$가지이다.`,
            `A, B 순서로 맡을 일을 고르면 된다는 것은 밝혔으나 모든 경우의 수를 구하지 않았거나 잘못 셌다.`,
            startOf(
              `청소를 맡는 사람으로 나누는 방법이면, 청소를 B가 맡는 경우는 B가 맡을 나머지 일 ${many(b - 1)}가지를 청소가 아닌 $${n - 1}$가지 가운데에서 고르고 A가 맡을 $${a}$가지를 남은 $${n - b}$가지 가운데에서 골라 $${cv(n - 1, b - 1)}\\times ${cv(n - b, a)}=${y1}$가지이다. A가 맡을 일을 바로 고르는 방법이면, A가 맡을 $${a}$가지를 청소가 아닌 $${n - 1}$가지 가운데에서 고르는 $${cWays(n - 1, a)}$가지이다.`,
              y1,
            ),
            [
              `사람마다 맡는 일의 수가 정해져 있는데도 세 사람에게 나누어 주는 $3!=6$을 더 곱해 $${T}\\times 6=${e1}$으로 구했다.`,
              e1,
            ],
            T,
          ),
          row(
            `이 가운데 청소를 A가 맡는 경우는 A가 맡을 나머지 일 ${many(a - 1)}가지를 청소가 아닌 $${n - 1}$가지 가운데에서 고르고 B가 맡을 $${b}$가지를 남은 $${n - a}$가지 가운데에서 골라 $${cv(n - 1, a - 1)}\\times ${cv(n - a, b)}=${X}$가지이다. 따라서 구하는 경우의 수는 $${T}-${X}=${v}$이다.`,
            `청소를 A가 맡는 경우를 빼야 한다는 것은 밝혔으나 그 경우의 수를 구하지 않았거나 잘못 셌다.`,
            [
              `청소를 D가 맡는 경우도 같은 방법으로 $${cv(n - 1, d - 1)}\\times ${cv(n - d, a)}=${y2}$가지이므로, 구하는 경우의 수는 $${y1}+${y2}=${v}$이다. A가 맡을 일을 바로 고른 방법이면, B가 맡을 $${b}$가지를 남은 $${n - a}$가지 가운데에서 골라 곱한 $${C(n - 1, a)}\\times ${cv(n - a, b)}=${v}$이다.`,
              v,
            ],
            [
              `청소를 A가 맡는 경우를 A가 맡을 나머지 일만 고르는 $${C(n - 1, a - 1)}$가지로 세어 $${T}-${C(n - 1, a - 1)}=${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `청소는 A, B, D 가운데 한 사람만 맡으므로 청소를 A가 맡는 경우와 맡지 않는 경우는 겹치지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, a, b, d]) {
      fresh();
      const [N, A, B, D] = [n, a, b, d].map(int);
      need(N === A + B + D && A >= 2 && B >= 2 && D >= 2 && N <= 9, "조건이 알맞지 않습니다.");
      // 일 1이 청소이다. 첫째 묶음이 A, 둘째가 B, 셋째가 D이다.
      const all = splits(range(1, N), [A, B, D]);
      const X = count(all, (g) => g[0].includes(1));
      return res(all.length - X, [all.length], [X, all.length - X]);
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "choose-teams-rivals-apart",
    format: "객관식",
    difficulty: "응용",
    title: "선수를 뽑아 두 팀으로 나눌 때 두 선수가 서로 다른 팀에 드는 경우",
    ability: "reasoning",
    plan: "A, B를 먼저 뽑아 두고 나머지 선수를 더 뽑은 뒤, 더 뽑은 선수 가운데 A와 같은 팀에 들 선수를 고른다.",
    why: "인원이 같은 두 팀이지만 A가 든 팀과 B가 든 팀으로 이미 구별되므로 2!로 나누지 않는다는 판단이 핵심이다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `선수 $@$명 가운데에서 $@$명을 뽑아 $@$명씩 두 팀으로 나누려고 한다. 선수 A와 B가 모두 뽑히고 서로 다른 팀에 드는 경우의 수는?`,
    args: [],
    more: more<[number, number, At]>({
      domain: "한 팀 2~4명, 선수는 뽑는 수보다 많고 12명 이하",
      when: "뽑지 않는 선수가 있다.",
      branch: "두 명씩 / 세 명 이상씩",
      load: "선수 12명 이하",
      each: () =>
        withAt(
          grid(span(5, 12), span(2, 4)).filter(([n, k]) => n > 2 * k),
          "choose-teams-rivals-apart",
        ) as [number, number, At][],
      twin: (n, k) => `${n},${k}`,
      same: (n, k) => [`rivals:${n},${k}`],
      // 검토 33 ~ 38: 같은 판단의 묶음은 다섯까지 — 두 갈래로 절반을 지키면 넷이다.
      count: 4,
    }),
    make(n: number, k: number, at: At) {
      const r = 2 * k;
      const x = C(n - 2, r - 2);
      const y = C(r - 2, k - 1);
      const v = x * y;
      const all = (C(n, r) * C(r, k)) / 2;
      const mixed = (x * C(r, k)) / 2;
      return {
        branch: k === 2 ? "두 명씩" : "세 명 이상씩",
        slots: [n, r, k],
        answer: `$${v}$`,
        steps: [
          `A와 B가 모두 뽑혀야 하므로 A, B를 먼저 뽑아 두고 나머지 $${n - 2}$명 가운데에서 $${r - 2}$명을 더 뽑는다. 그 경우는 $${cWays(n - 2, r - 2)}$가지이다.`,
          `A와 B는 서로 다른 팀에 들므로 두 팀은 A가 든 팀과 B가 든 팀으로 구별된다. 더 뽑은 $${r - 2}$명 가운데에서 A와 같은 팀에 들 ${many(k - 1)}명을 고르면 나머지는 B의 팀이 되므로 $${cWays(r - 2, k - 1)}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${x}\\times ${y}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          keepMid(v, [x, y], [
            [
              v / 2,
              `두 팀의 인원이 같으므로 두 팀을 바꾼 것이 두 번씩 세어진다고 보아 $${v}\\div 2=${v / 2}$로 구했다.`,
            ],
            [
              all,
              `A와 B가 뽑히는지와 서로 다른 팀에 드는지를 따지지 않고 $${cT(n, r)}\\times ${cT(r, k)}\\div 2!=${all}$로 구했다.`,
            ],
            [
              mixed,
              `A, B와 함께 뽑을 선수를 고른 뒤 $${r}$명을 두 팀으로 나누는 경우를 모두 세어 $${x}\\times ${cT(r, k)}\\div 2!=${mixed}$로 구했다.`,
            ],
            [
              C(n - 2, k - 1),
              `더 뽑을 선수를 따로 고르지 않고, A와 같은 팀이 될 ${many(k - 1)}명을 A, B가 아닌 $${n - 2}$명 가운데에서 바로 골라 $${cWays(n - 2, k - 1)}$가지로 구했다.`,
            ],
            [
              v / fact(k),
              `두 팀 안의 선수끼리도 차례를 지워야 한다고 보아 $${v}\\div ${k}!=${v / fact(k)}$로 구했다.`,
            ],
            [
              x + y,
              `더 뽑을 선수를 고르는 경우와 A와 같은 팀이 될 선수를 고르는 경우를 곱하지 않고 더해 $${x}+${y}=${x + y}$로 구했다.`,
            ],
            [
              C(n, r) * y,
              `A, B를 먼저 뽑아 두지 않고 선수 $${n}$명 가운데에서 $${r}$명을 뽑은 뒤 A와 같은 팀이 될 선수를 골라 $${cT(n, r)}\\times ${y}=${C(n, r) * y}$로 구했다.`,
            ],
            ...(k >= 3
              ? ([
                  [
                    x * C(r - 2, k - 2),
                    `A와 B가 같은 팀에 드는 경우를 세어 $${x}\\times ${cv(r - 2, k - 2)}=${x * C(r - 2, k - 2)}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [2 * v, `A가 든 팀과 B가 든 팀을 또 바꾸어 $${v}\\times 2=${2 * v}$로 구했다.`],
          ]),
          at,
        ),
      };
    },
    check([n, r, k]) {
      fresh();
      const [N, R, K] = [n, r, k].map(int);
      need(R === 2 * K && K >= 2 && R < N && N <= 12, "조건이 알맞지 않습니다.");
      const chosen = picks(people(N), R).filter((g) => g.includes("p1") && g.includes("p2"));
      let v = 0;
      for (const g of chosen)
        v += kinds(
          splits(g, [K, K]).filter((t) => groupOf(t, "p1") !== groupOf(t, "p2")),
          unnamed,
        );
      return res(v, [chosen.length]);
    },
  }),
  spec({
    key: "fixed-member-in-some-equal-groups",
    format: "단답형",
    difficulty: "응용",
    title: "인원이 같은 두 조가 있는 세 조로 나눌 때 한 학생이 정한 인원의 조에 드는 경우",
    ability: "reasoning",
    plan: "A가 드는 조의 나머지 학생을 먼저 고르고, 남은 학생을 남은 조로 나눈다. A가 든 조는 A로 구별되므로 남은 조끼리만 비교한다.",
    why: "A가 인원이 다른 조에 들면 남은 두 조가 같은 인원이라 2!로 나누고, A가 인원이 같은 조에 들면 남은 두 조의 인원이 달라 나누지 않는다.",
    concepts: [2, 1],
    pre: [COMBINATION, FACTORIAL],
    prompt: `학생 $@$명을 $@$명, $@$명, $@$명의 세 조로 나눌 때, 학생 A가 $@$명인 조에 드는 경우의 수를 구하시오.`,
    args: [],
    more: more<[number, number, boolean]>({
      domain: "혼자 다른 조 2~7명, 같은 두 조 2~4명(학생 11명 이하), A가 드는 조",
      when: "혼자 다른 조의 인원이 두 조와 다르고 두 명 이상이다.",
      branch: "A가 인원이 다른 조에 듦 / 인원이 같은 두 조 가운데 하나에 듦",
      load: "학생 11명 이하",
      each: () =>
        spread(
          grid(span(2, 7), span(2, 4), [true, false]).filter(([a, b]) => a !== b && a + 2 * b <= 11),
          "fixed-member-in-some-equal-groups",
        ),
      twin: (a, b, one) => `${a},${b},${one}`,
      same: (a, b, one) => [`fixone:${a},${b},${one}`],
      count: 6,
    }),
    make(a: number, b: number, one: boolean) {
      const n = a + 2 * b;
      const sizes = [a, b, b].sort((x, y) => x - y);
      const s = one ? a : b;
      const first = C(n - 1, s - 1);
      const rest = one ? C(2 * b, b) / 2 : C(n - b, a);
      const v = first * rest;
      return {
        branch: one ? "A가 인원이 다른 조에 듦" : "A가 인원이 같은 두 조 가운데 하나에 듦",
        slots: [n, ...sizes, s],
        answer: `$${v}$`,
        steps: [
          `A가 든 $${s}$명인 조의 나머지 ${many(s - 1)}명을 A가 아닌 $${n - 1}$명 가운데에서 고르는 경우는 $${cWays(n - 1, s - 1)}$가지이다.`,
          one
            ? `남은 $${2 * b}$명을 $${b}$명씩 두 조로 나누면, 두 조는 인원이 같아 서로 구별되지 않으므로 $${cT(2 * b, b)}\\div 2!=${rest}$가지이다.`
            : `A가 든 조는 A로 다른 조와 구별된다. 남은 $${n - b}$명을 $${a}$명인 조와 $${b}$명인 조로 나누면 두 조는 인원으로 구별되므로 $${cWays(n - b, a)}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${first}\\times ${rest}=${v}$이다.`,
        ],
      };
    },
    check([n, x, y, z, s]) {
      fresh();
      const [N, X, Y, Z, S] = [n, x, y, z, s].map(int);
      const sizes = [X, Y, Z];
      need(
        N === X + Y + Z && X <= Y && Y <= Z && new Set(sizes).size === 2 && sizes.includes(S) && N <= 11,
        "조건이 알맞지 않습니다.",
      );
      const ok = splits(people(N), sizes).filter((g) => groupOf(g, "p1").length === S);
      return res(kinds(ok, unnamed));
    },
  }),
  spec({
    key: "friends-same-named-room",
    format: "서술형",
    difficulty: "응용",
    title: "서로 다른 방에 배정할 때 두 학생이 같은 방에 드는 경우",
    ability: "reasoning",
    plan: "방은 서로 다르므로 나누지 않고, A와 B가 함께 드는 방이 어느 방인지로 경우를 나누어 더한다.",
    why: "인원이 같은 두 방도 서로 다른 방이라 차례를 지우지 않는다는 것과, 두 사람이 드는 방으로 경우를 나누는 것을 함께 판단해야 한다.",
    concepts: [3, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `서로 다른 방 세 개가 있다. 한 방은 $@$인실이고 나머지 두 방은 $@$인실이다. 학생 $@$명을 세 방에 빈자리 없이 배정할 때, 학생 A와 B가 같은 방에 배정되는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "혼자 다른 방 2~6인실, 같은 두 방 2~4인실(학생 10명 이하)",
      when: "혼자 다른 방의 인원이 두 방과 다르다. 모든 방에 두 명 이상 든다.",
      branch: "혼자 다른 방이 더 작음 / 더 큼",
      load: "학생 10명 이하",
      each: () =>
        spread(
          grid(span(2, 6), span(2, 4)).filter(([p, q]) => p !== q && p + 2 * q <= 10),
          "friends-same-named-room",
        ),
      twin: (p, q) => `${p},${q}`,
      same: (p, q) => [`roomtog:${p},${q}`],
      count: 4,
    }),
    make(p: number, q: number) {
      const n = p + 2 * q;
      const u = C(n - 2, p - 2) * C(n - p, q);
      const w1 = C(n - 2, q - 2) * C(n - q, p);
      const w = 2 * w1;
      const v = u + w;
      const T = C(n, p) * C(n - p, q);
      const Y1 = 4 * C(n - 2, p - 1) * C(n - p - 1, q - 1);
      const Y2 = 2 * C(n - 2, q - 1) * C(n - q - 1, p);
      need(T - Y1 - Y2 === v, "빼는 풀이의 값이 다릅니다.");
      apart([u, w1, w, v, T, Y1, Y2], [u / 2, u + w1]);
      const inP =
        p === 2
          ? `A와 B가 $2$인실에 드는 경우는 그 방이 가득 차므로, 남은 $${n - 2}$명 가운데에서 $${q}$인실 한 방에 들 $${q}$명을 고르면 나머지는 다른 $${q}$인실에 들어 $${cWays(n - 2, q)}$가지이다.`
          : `A와 B가 $${p}$인실에 드는 경우는 그 방에 함께 들 ${many(p - 2)}명을 남은 $${n - 2}$명 가운데에서 고르고, 남은 $${n - p}$명 가운데에서 $${q}$인실 한 방에 들 $${q}$명을 골라 $${cv(n - 2, p - 2)}\\times ${cv(n - p, q)}=${u}$가지이다.`;
      const inQ =
        q === 2
          ? `A와 B가 $2$인실 한 방에 드는 경우는 그 방이 가득 차므로, 남은 $${n - 2}$명 가운데에서 $${p}$인실에 들 $${p}$명을 고르면 나머지는 다른 $2$인실에 들어 $${cWays(n - 2, p)}$가지이고`
          : `A와 B가 $${q}$인실 한 방에 드는 경우는 그 방에 함께 들 ${many(q - 2)}명을 남은 $${n - 2}$명 가운데에서 고르고, 남은 $${n - q}$명 가운데에서 $${p}$인실에 들 $${p}$명을 골라 $${cv(n - 2, q - 2)}\\times ${cv(n - q, p)}=${w1}$가지이고`;
      return {
        branch: p < q ? "혼자 다른 방이 더 작음" : "혼자 다른 방이 더 큼",
        slots: [p, q, n],
        answer: `$${v}$`,
        steps: [
          `방은 서로 다르므로 방마다 들어갈 학생을 고르면 되고, 인원이 같은 두 방도 차례를 지우지 않는다. A와 B가 함께 드는 방으로 경우를 나눈다.`,
          row(
            inP,
            `A와 B가 함께 드는 방으로 경우를 나누어야 한다는 것은 밝혔으나 $${p}$인실에 드는 경우의 수를 구하지 않았거나 잘못 셌다.`,
            startOf(
              `전체에서 빼는 방법이면, 세 방에 배정하는 경우는 모두 $${cT(n, p)}\\times ${cv(n - p, q)}=${T}$가지이다.`,
              T,
            ),
            [
              `$${q}$인실 두 방이 서로 구별되지 않는다고 보아 $${p}$인실에 드는 경우를 $${u}\\div 2!=${u / 2}$로 셌다.`,
              u / 2,
            ],
            u,
          ),
          row(
            `${inQ}, $${q}$인실은 두 방이므로 $${w1}\\times 2=${w}$가지이다. 따라서 구하는 경우의 수는 $${u}+${w}=${v}$이다.`,
            `$${q}$인실에 드는 경우도 세어야 한다는 것은 밝혔으나 그 경우의 수를 구하지 않았거나 잘못 셌다.`,
            [
              `A와 B가 서로 다른 방에 드는 경우는, 한 명이 $${p}$인실에 들고 다른 한 명이 $${q}$인실에 드는 경우가 $${p}$인실에 드는 사람 $2$가지와 $${q}$인실 $2$가지를 곱해 $4\\times ${cv(n - 2, p - 1)}\\times ${cv(n - p - 1, q - 1)}=${Y1}$가지, 두 사람이 서로 다른 $${q}$인실에 드는 경우가 $2\\times ${cv(n - 2, q - 1)}\\times ${cv(n - q - 1, p)}=${Y2}$가지이다. 따라서 구하는 경우의 수는 $${T}-(${Y1}+${Y2})=${v}$이다.`,
              v,
            ],
            [`$${q}$인실이 두 방인 것을 빠뜨려 $${u}+${w1}=${u + w1}$로 구했다.`, u + w1],
            v,
          ),
          `A와 B가 함께 드는 방은 하나뿐이므로 방으로 나눈 경우는 서로 겹치지 않고, 남은 학생을 방마다 고르면 배정이 하나로 정해진다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([p, q, n]) {
      fresh();
      const [Pn, Q, N] = [p, q, n].map(int);
      need(Pn >= 2 && Q >= 2 && Pn !== Q && N === Pn + 2 * Q && N <= 10, "조건이 알맞지 않습니다.");
      // 방은 서로 다르므로 이름 있는 묶음 그대로 센다. 첫째 묶음이 혼자 다른 방이다.
      const all = splits(people(N), [Pn, Q, Q]);
      const tog = all.filter((g) => groupOf(g, "p1") === groupOf(g, "p2"));
      return res(tog.length, [count(tog, (g) => g[0].includes("p1"))], [tog.length]);
    },
  }),

  /* ── 심화하 ── */
  // 검토(난이도): three-friends-equal-groups 는 응용으로 옮겼다. 고르는 차례를 지키려고 자리는 그대로 둔다.
  spec({
    key: "three-friends-equal-groups",
    format: "객관식",
    difficulty: "응용",
    title: "인원이 같은 조로 나눌 때 세 학생이 모두 다른 조 · 모두 같은 조에 드는 경우",
    ability: "reasoning",
    plan: "세 학생이 모두 다른 조에 들면 그 조들이 세 학생으로 구별되어 나누지 않고, 모두 같은 조에 들면 남은 조끼리만 차례를 지운다.",
    why: "인원이 같은 조라도 조건이 조를 구별해 주는지에 따라 나누는 수가 달라지는 것을 두 경우로 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, FACTORIAL],
    prompt: [
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, 세 학생 A, B, D가 모두 서로 다른 조에 드는 경우의 수는?`,
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눌 때, 세 학생 A, B, D가 모두 같은 조에 드는 경우의 수는?`,
    ],
    args: [],
    more: more<[number, number, boolean, At]>({
      domain: "조 3~5개, 조마다 2~4명(학생 12명 이하), 모두 다른 조 / 모두 같은 조",
      when: "모두 다른 조는 세 학생이 들지 않는 조가 있다(조 넷 · 다섯). 조가 셋이면 반장 셋이 서로 다른 조에 드는 공개한 셈과 같다(검토 65 — 공개 [12,4,3]). 모두 같은 조는 조 셋 · 넷이고 조마다 세 명 이상이다.",
      branch: "모두 다른 조 / 모두 같은 조",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(2, 4), [3, 4, 5], [false, true]).filter(
            ([m, k, tog]) => m * k <= 12 && (tog ? m >= 3 && k <= 4 : k >= 4),
          ),
          "three-friends-equal-groups",
        ) as [number, number, boolean, At][],
      twin: (m, k, tog) => `${m},${k},${tog}`,
      same: (m, k, tog) => [`friends3eq:${m},${k},${tog}`, ...(!tog && k === 3 ? [`lead:${m},3`] : [])],
      count: 6,
    }),
    make(m: number, k: number, tog: boolean, at: At) {
      const n = m * k;
      const T = groupWays(same(m, k));
      if (!tog) {
        // A, B, D의 조를 차례로 채우고(남은 학생은 한 묶음), 세 학생이 들지 않는 조가 둘이면 그 두 조의 차례를 지운다.
        const fill = k === 3 ? [m - 1, m - 1, m - 1] : [m - 1, m - 1, m - 1, m * (k - 3)];
        const named = prodC(fill);
        const restW = k <= 4 ? 1 : groupWays(same(m, k - 3));
        const v = named * restW;
        const allTog = m >= 3 ? C(n - 3, m - 3) * groupWays(same(m, k - 1)) : 0;
        const toLast =
          k === 3
            ? ""
            : k === 4
              ? ` 남은 $${m}$명은 넷째 조가 된다.`
              : ` 남은 $${m * (k - 3)}$명을 $${m}$명씩 $${k - 3}$개의 조로 나누면, 이 조들에는 A, B, D가 들지 않아 서로 구별되지 않으므로 $${groupT(same(m, k - 3))}$가지이다.`;
        return {
          branch: "모두 다른 조",
          form: 0,
          slots: [n, m, k],
          answer: `$${v}$`,
          steps: [
            `A, B, D가 모두 서로 다른 조에 들면 그 세 조는 A의 조, B의 조, D의 조로 구별되므로 인원이 같아도 조의 차례를 지울 필요가 없다.${k === 5 ? " 세 학생이 들지 않는 두 조는 그렇지 않다." : ""}`,
            `A, B, D가 아닌 $${n - 3}$명 가운데에서 A의 조, B의 조, D의 조에 들 학생을 ${many(m - 1)}명씩 차례로 고른다.${toLast}`,
            k === 5
              ? `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${prodCT(fill)}\\times ${restW}=${v}$이다.`
              : `따라서 구하는 경우의 수는 $${prodCT(fill)}=${v}$이다.`,
          ],
          wrong: placed(
            v,
            keep(v, [
              [v / 6, `세 조의 인원이 같아 서로 구별되지 않는다고 보아 $${v}\\div 3!=${v / 6}$로 구했다.`],
              ...(C(n - 3, 3 * (m - 1)) > 1
                ? ([
                    [
                      C(n - 3, 3 * (m - 1)),
                      `A, B, D의 조에 들 학생 $${3 * (m - 1)}$명을 한꺼번에 고르기만 하고 세 조에 나누지 않아 $${cWays(n - 3, 3 * (m - 1))}$가지로 구했다.`,
                    ],
                  ] as [number, string][])
                : []),
              [T, `세 학생의 조건을 쓰지 않고 학생을 $${m}$명씩 나누는 경우를 모두 세어 $${groupT(same(m, k))}$로 구했다.`],
              [v * 6, `A, B, D를 세 조에 배정하는 $3!=6$을 더 곱해 $${v}\\times 6=${v * 6}$으로 구했다.`],
              ...(allTog
                ? ([
                    [
                      T - allTog,
                      `세 학생이 모두 같은 조에 드는 경우만 빼어 $${T}-${allTog}=${T - allTog}$으로 구했다.`,
                    ],
                  ] as [number, string][])
                : []),
              [
                C(n - 3, m - 1) ** 2,
                `B의 조에 들 학생도 A, B, D가 아닌 $${n - 3}$명 모두에서 다시 고르고, D의 조에 들 학생을 고르는 경우${k === 5 ? "와 남은 학생을 두 조로 나누는 경우" : ""}는 곱하지 않아 $${cv(n - 3, m - 1)}\\times ${cv(n - 3, m - 1)}=${C(n - 3, m - 1) ** 2}$으로 구했다.`,
              ],
              ...(k === 5
                ? ([
                    [
                      named * prodC(same(m, k - 3)),
                      `세 학생이 들지 않는 두 조의 차례를 지우지 않아 $${prodCT(fill)}\\times ${cv(2 * m, m)}=${named * prodC(same(m, k - 3))}$으로 구했다.`,
                    ],
                  ] as [number, string][])
                : []),
            ]),
            at,
          ),
        };
      }
      const first = C(n - 3, m - 3);
      const rest = groupWays(same(m, k - 1));
      const named = prodC(same(m, k - 1));
      const v = first * rest;
      return {
        branch: "모두 같은 조",
        form: 1,
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          m === 3
            ? `A, B, D가 같은 조에 들면 그 조는 세 학생으로 가득 찬다.`
            : `A, B, D가 같은 조에 들면 그 조에 함께 들 ${many(m - 3)}명을 나머지 $${n - 3}$명 가운데에서 고르는 경우는 $${cWays(n - 3, m - 3)}$가지이다.`,
          `남은 $${n - m}$명을 $${m}$명씩 $${k - 1}$개의 조로 나누면, 이 조들은 인원이 같고 서로 구별되지 않으므로 $${groupT(same(m, k - 1))}$가지이다.`,
          `따라서 구하는 경우의 수는 ${first === 1 ? `$${v}$` : `$${first}\\times ${rest}=${v}$`}이다.`,
        ],
        wrong: placed(
          v,
          keepMid(v, [first, rest], [
            [
              first * named,
              `남은 학생을 조로 나눌 때 조의 차례를 지우지 않아 ${first === 1 ? `$${named}$` : `$${first}\\times ${named}=${first * named}$`}로 구했다.`,
            ],
            [v * k, `세 학생이 들 조를 $${k}$개 가운데에서 고른다고 보아 $${v}\\times ${k}=${v * k}$로 구했다.`],
            [T, `세 학생의 조건을 쓰지 않고 학생을 $${m}$명씩 나누는 경우를 모두 세어 $${T}$로 구했다.`],
            [T - v, `세 학생이 모두 같은 조에 드는 경우를 전체에서 빼어 $${T}-${v}=${T - v}$로 구했다.`],
            [
              v / fact(k - 1),
              `남은 조의 차례를 지운 뒤에도 남은 조끼리 차례가 남았다고 보아 $${k - 1}!=${fact(k - 1)}$로 한 번 더 나누어 $${v}\\div ${fact(k - 1)}=${v / fact(k - 1)}$로 구했다.`,
            ],
            [
              v / k,
              `세 학생이 든 조까지 이름 없는 조로 보아, 남은 조를 나눈 경우를 $${k - 1}!=${fact(k - 1)}$이 아니라 $${k}!=${fact(k)}$로 나누어 $${v}\\div ${k}=${v / k}$로 구했다.`,
            ],
            [
              C(n, m) * rest,
              `세 학생의 조를 고를 때 세 학생을 빼지 않고 $${n}$명 가운데에서 $${m}$명을 골라 $${C(n, m)}\\times ${rest}=${C(n, m) * rest}$로 구했다.`,
            ],
          ]),
          at,
        ),
      };
    },
    check([n, m, k], form) {
      fresh();
      const [N, M, K] = [n, m, k].map(int);
      need(N === M * K && M >= 2 && K >= 3 && K <= 5 && N <= 12, "조건이 알맞지 않습니다.");
      const ok = splits(people(N), same(M, K)).filter((g) => {
        const set = new Set(["p1", "p2", "p3"].map((x) => groupOf(g, x)));
        return form === 0 ? set.size === 3 : set.size === 1;
      });
      return res(kinds(ok, unnamed));
    },
  }),
  spec({
    key: "groups-all-different-sizes",
    format: "단답형",
    difficulty: "심화하",
    title: "인원이 모두 다른 세 조로 나누는 경우",
    ability: "reasoning",
    plan: "세 조의 인원의 짝을 모두 찾고, 인원이 모두 다르면 조가 인원으로 구별되므로 나누지 않고 차례로 고른 수를 더한다.",
    why: "인원의 짝으로 경우를 나누는 판단과, 인원이 모두 달라 차례를 지울 것이 없다는 판단을 함께 해야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: `학생 $@$명을 인원이 모두 다른 세 조로 나누는 경우의 수를 구하시오. (단, 조마다 적어도 $@$명이 든다.)`,
    args: [],
    more: more<[number, number]>({
      domain: "학생 8~12명, 조마다 한 명 이상 / 두 명 이상",
      when: "인원의 짝이 둘 이상이다.",
      branch: "한 명 이상씩 / 두 명 이상씩",
      load: "학생 12명 이하(한 명 이상씩은 10명 이하)",
      each: () =>
        spread(
          grid(span(8, 12), [1, 2]).filter(
            ([n, min]) =>
              sizePatterns(n, 3, min).filter((p) => new Set(p).size === 3).length >= 2 &&
              (min === 2 || n <= 10),
          ),
          "groups-all-different-sizes",
        ),
      twin: (n, min) => `${n},${min}`,
      same: (n, min) => [`distinct3:${n},${min}`],
      count: 4,
    }),
    make(n: number, min: number) {
      const pats = sizePatterns(n, 3, min).filter((p) => new Set(p).size === 3);
      const parts = pats.map(prodC);
      const v = parts.reduce((s, x) => s + x, 0);
      return {
        branch: min === 1 ? "한 명 이상씩" : "두 명 이상씩",
        slots: [n, min],
        answer: `$${v}$`,
        steps: [
          `세 조의 인원이 모두 다르면 세 조는 인원으로 서로 구별되므로, 조의 차례를 지울 필요가 없다. 먼저 인원의 짝을 모두 찾는다.`,
          `$${n}$을 $${min}$ 이상이고 서로 다른 세 자연수의 합으로 나타내면, 큰 것부터 ${pats.map(sizeT).join(", ")}이다.`,
          `경우마다 큰 조부터 차례로 학생을 고르면 ${pats.map((p, i) => `${sizeT(p)}일 때 $${prodCT(p)}=${parts[i]}$가지`).join(", ")}이다.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
      };
    },
    check([n, min]) {
      fresh();
      const [N, M] = [n, min].map(int);
      need(N <= 12 && M >= 1 && M <= 2 && (M === 2 || N <= 10), "조건이 알맞지 않습니다.");
      // 사람마다 조를 붙인 것을 모두 늘어놓고, 세 조의 인원이 모두 다르고 M명 이상인 것을 센다.
      // 인원이 모두 다른 나눔 하나는 조의 이름을 붙이는 3! 가지로 나타난다.
      let named = 0;
      for (const a of range(M, N))
        for (const b of range(M, N - a - M)) {
          const c = N - a - b;
          if (new Set([a, b, c]).size === 3 && c >= M) named += splits(people(N), [a, b, c]).length;
        }
      return res(named / 6);
    },
  }),
  spec({
    key: "leaders-with-pair-apart",
    format: "서술형",
    difficulty: "심화하",
    title: "반장이 서로 다른 조에 들 때 두 학생이 서로 다른 조에 드는 경우",
    ability: "reasoning",
    plan: "조가 반장으로 구별되므로 나머지 학생을 반장의 조에 배정하는 것으로 세고, 그 가운데 E와 F가 같은 조에 드는 경우를 뺀다.",
    why: "반장이 조를 구별해 주어 나누지 않는다는 판단과, «다른 조»를 전체에서 빼거나 두 사람의 조를 먼저 정해 세는 판단이 필요하다.",
    concepts: [2, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `반장 $@$명을 포함한 학생 $@$명을 $@$명씩 $@$개의 조로 나누려고 한다. 반장은 모두 서로 다른 조에 들고, 반장이 아닌 두 학생 E와 F는 서로 다른 조에 드는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "조 2~3개, 조마다 3~6명(학생 8~12명)",
      when: "조마다 반장 말고 두 명 이상이 든다. 학생 6명은 답이 너무 작아 뺀다.",
      branch: "조 두 개 / 세 개",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(3, 6), [2, 3]).filter(([m, k]) => m * k >= 8 && m * k <= 12),
          "leaders-with-pair-apart",
        ),
      twin: (m, k) => `${m},${k}`,
      same: (m, k) => [`leadpair:${m},${k}`],
      count: 4,
    }),
    make(m: number, k: number) {
      const n = m * k;
      const fill = same(m - 1, k);
      const T = prodC(fill);
      const restV = prodC(same(m - 1, k - 1));
      const X = k * C(n - k - 2, m - 3) * restV;
      const v = T - X;
      const sides = [m - 2, m - 2, ...same(m - 1, k - 2)];
      const Fv = prodC(sides);
      need(k * (k - 1) * Fv === v, "두 사람의 조를 먼저 정한 값이 다릅니다.");
      const e1 = T / fact(k);
      const e2 = T - X / k;
      apart([T, X, v, k * (k - 1), Fv], [e1, e2]);
      const restT = k === 2 ? "" : `, 남은 $${n - k - m + 1}$명을 다른 반장의 조에 배정하는 $${prodCT(same(m - 1, k - 1))}=${restV}$가지`;
      const togT =
        m === 3
          ? `E와 F가 같은 조에 드는 경우는 두 사람이 들 반장의 조를 고르는 $${k}$가지이고 그 조는 가득 차므로${k === 2 ? " 남은 학생은 다른 조에 들어" : `${restT}를 곱해`}`
          : `E와 F가 같은 조에 드는 경우는 두 사람이 들 반장의 조를 고르는 $${k}$가지, 그 조에 더 들 ${many(m - 3)}명을 남은 $${n - k - 2}$명 가운데에서 고르는 $${cWays(n - k - 2, m - 3)}$가지${restT}를 곱해`;
      return {
        branch: k === 2 ? "조 두 개" : "조 세 개",
        slots: [k, n, m, k],
        answer: `$${v}$`,
        steps: [
          `반장은 서로 다른 조에 들므로 조는 각각 반장으로 구별된다. 따라서 반장이 아닌 학생을 반장의 조에 배정하는 것으로 세면 되고, 조의 차례를 지울 필요가 없다. E와 F가 서로 다른 조에 드는 경우는 모든 경우에서 E와 F가 같은 조에 드는 경우를 빼어 구한다.`,
          row(
            `반장이 아닌 학생 $${n - k}$명을 반장의 조마다 $${m - 1}$명씩 배정하는 경우는 $${prodCT(fill)}=${T}$가지이다.`,
            `조가 반장으로 구별되어 나머지 학생을 반장의 조에 배정하면 된다는 것은 밝혔으나 그 경우의 수를 구하지 않았거나 잘못 셌다.`,
            startOf(
              `두 사람의 조를 먼저 정하는 방법이면, E가 들 반장의 조를 고르는 경우는 $${k}$가지, F가 들 다른 반장의 조를 고르는 경우는 $${k - 1}$가지이다.`,
              k * (k - 1),
            ),
            [`반장이 든 조도 서로 구별되지 않는다고 보아 $${T}\\div ${k}!=${e1}$로 구했다.`, e1],
            T,
          ),
          row(
            `${togT} $${X}$가지이다. 따라서 구하는 경우의 수는 $${T}-${X}=${v}$이다.`,
            `E와 F가 같은 조에 드는 경우를 빼야 한다는 것은 밝혔으나 그 경우의 수를 구하지 않았거나 잘못 셌다.`,
            [
              `그다음 남은 $${n - k - 2}$명 가운데에서 E의 조와 F의 조에 더 들 학생을 ${many(m - 2)}명씩${k === 3 ? `, 남은 반장의 조에 들 학생을 $${m - 1}$명` : ""} 차례로 고르면 ${prodCT(sides) === `${Fv}` ? `$${Fv}$` : `$${prodCT(sides)}=${Fv}$`}가지이므로, 구하는 경우의 수는 ${k === 2 ? `$2\\times ${Fv}=${v}$` : `$${k}\\times ${k - 1}\\times ${Fv}=${v}$`}이다.`,
              v,
            ],
            [
              `E와 F가 같은 조에 드는 경우를 셀 때 그 조를 고르는 $${k}$가지를 곱하지 않아 $${T}-${X / k}=${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `반장이 든 조마다 나머지 학생을 고르면 조의 구성이 하나로 정해지므로 같은 경우가 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([l, n, m, k]) {
      fresh();
      const [L, N, M, K] = [l, n, m, k].map(int);
      need(L === K && N === M * K && M >= 3 && K >= 2 && N <= 12, "조건이 알맞지 않습니다.");
      // 반장은 r1, r2, …, E는 e, F는 f이다.
      const who = [
        ...range(1, K).map((i) => `r${i}`),
        "e",
        "f",
        ...range(1, N - K - 2).map((i) => `p${i}`),
      ];
      const led = splits(who, same(M, K)).filter((g) =>
        g.every((t) => t.filter((x) => x[0] === "r").length === 1),
      );
      const all = kinds(led, unnamed);
      const v = kinds(
        led.filter((g) => groupOf(g, "e") !== groupOf(g, "f")),
        unnamed,
      );
      return res(v, [all], [v]);
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "every-group-mixed",
    format: "객관식",
    difficulty: "심화중",
    title: "세 조 모두에 남학생과 여학생이 적어도 한 명씩 드는 경우",
    ability: "reasoning",
    plan: "남학생을 세 조에 나누는 인원으로 경우를 나눈다. 남학생을 이름 없는 세 조로 나눈 뒤에는 조가 남학생으로 구별되므로 여학생은 조마다 배정한다.",
    why: "남학생의 인원이 같은 조끼리만 차례를 지우고, 남학생이 든 뒤의 조는 서로 구별된다는 두 판단을 경우마다 해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, SUM_RULE],
    prompt: `남학생 $@$명과 여학생 $@$명을 $@$명씩 세 조로 나눌 때, 모든 조에 남학생과 여학생이 적어도 한 명씩 드는 경우의 수는?`,
    args: [],
    more: more<[number, number, At]>({
      domain: "조마다 3~5명, 남학생 3명부터 여학생과 같은 수까지",
      when: "«남학생이 적어도 한 명» · «여학생이 적어도 한 명»이 모두 답을 가른다 — 남학생 · 여학생 모두 한 조 인원보다 두 명 이상 많다(검토 85 ~ 87: 남학생이 그보다 적으면 남학생이 조마다 드는 것만으로 여학생도 조마다 들어 한 조건이 쓰이지 않는다). 그런 조건은 (6, 6, 4명씩) · (7, 8, 5명씩) 둘뿐이고, 새 구조는 답이 같은 문항의 상한(전체의 3분의 1)과 갈래 절반 때문에 넷부터 고를 수 있어 늘리지 않는다. 남녀를 바꾼 것은 같은 문항으로 본다.",
      branch: "남학생을 나누는 인원이 두 가지 / 세 가지",
      load: "학생 15명 이하",
      each: () =>
        withAt(
          grid(span(3, 7), [3, 4, 5]).filter(([b, m]) => b <= 3 * m - b && b >= m + 2 && 3 * m - b >= m + 2),
          "every-group-mixed",
        ) as [number, number, At][],
      twin: (b, m) => `${b},${m}`,
      // 여학생 조건이 쓰이지 않는 조건이면 «모든 조에 남학생이 든다»만 남아, 남녀를 바꾼 girl-in-every-group 과 같은 셈이다(검토 142 · 86).
      same: (b, m) => [`mixed3:${b},${m}`, ...(b <= m + 1 ? [`girlall:${3 * m - b},${b},${m},3`] : [])],
      count: 0,
    }),
    make(b: number, m: number, at: At) {
      const g = 3 * m - b;
      const n = 3 * m;
      const pats = sizePatterns(b, 3, 1).filter((p) => p.every((x) => x <= m - 1));
      const boys = pats.map(groupWays);
      const girls = pats.map((p) => prodC(p.map((x) => m - x)));
      const parts = pats.map((_, i) => boys[i] * girls[i]);
      const v = parts.reduce((s, x) => s + x, 0);
      const T = groupWays(same(m, 3));
      const named = pats.map((p, i) => prodC(p) * girls[i]).reduce((s, x) => s + x, 0);
      const boyOnly = boys.reduce((s, x) => s + x, 0);
      const girlOnly = girls.reduce((s, x) => s + x, 0);
      const added = boyOnly + girlOnly;
      // 남학생이 든 뒤에도 인원이 같은 조끼리는 구별되지 않는다고 보아 여학생 배정에서 또 나눈 값
      // 인원이 같은 조끼리의 차례 수(예: (2, 1, 1)이면 2!)
      const div = (p: readonly number[]) => prodC(p) / groupWays(p);
      const twice = pats.map((p, i) => (boys[i] * girls[i]) / div(p));
      const twiceV = twice.reduce((s, x) => s + x, 0);
      // 여학생만 조마다 드는 경우(남학생은 없어도 된다)
      const gp = sizePatterns(g, 3, 1).filter((p) => p.every((x) => x <= m));
      const girlParts = gp.map((p) => groupWays(p) * prodC(p.map((x) => m - x)));
      const onlyGirls = girlParts.reduce((s, x) => s + x, 0);
      const caseT = (p: readonly number[], i: number) =>
        `남학생이 ${sizeT(p)}로 나뉘면, 남학생을 나누는 경우는 $${groupEq(p)}$가지이고, 이때 세 조는 든 남학생으로 서로 구별되므로 여학생을 조마다 ${p.map((x) => `$${m - x}$명`).join(", ")}씩 배정하는 경우는 $${prodCT(p.map((x) => m - x))}=${girls[i]}$가지이다. 곱하면 $${boys[i]}\\times ${girls[i]}=${parts[i]}$가지이다.`;
      return {
        branch: pats.length === 2 ? "남학생을 나누는 인원이 두 가지" : "남학생을 나누는 인원이 세 가지",
        slots: [b, g, m],
        answer: `$${v}$`,
        steps: [
          `조마다 남학생과 여학생이 적어도 한 명씩 들므로 한 조의 남학생은 $1$명 이상 $${m - 1}$명 이하이다. 남학생 $${b}$명을 세 조에 나누는 인원을 큰 것부터 쓰면 ${pats.map(sizeT).join(", ")}${pats.length === 1 ? "뿐이다" : "이다"}.`,
          ...pats.map(caseT),
          pats.length === 1
            ? `따라서 구하는 경우의 수는 $${v}$이다.`
            : `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(parts)}$이다.`,
        ],
        wrong: placed(
          v,
          keep(v, [
            [
              named,
              `남학생을 나눌 때 인원이 같은 조의 차례를 지우지 않아 ${pats.length === 1 ? `$${prodC(pats[0])}\\times ${girls[0]}=${named}$` : `$${pats.map((p, i) => `${prodC(p)}\\times ${girls[i]}`).join("+")}=${named}$`}로 구했다.`,
            ],
            [v / 6, `세 조가 서로 구별되지 않는다고 보아 마지막에 $3!=6$으로 한 번 더 나누어 $${v}\\div 6=${v / 6}$로 구했다.`],
            [T, `조건을 쓰지 않고 학생 $${n}$명을 $${m}$명씩 세 조로 나누는 경우를 모두 세어 $${groupT(same(m, 3))}$로 구했다.`],
            [v * 6, `나누기만 하면 되는데 세 조를 늘어놓는 $3!=6$을 곱해 $${v}\\times 6=${v * 6}$으로 구했다.`],
            [
              onlyGirls,
              `모든 조에 여학생이 드는 것만 따지고 남학생은 따지지 않아, 여학생을 나누는 인원 ${gp.map(sizeT).join(", ")}마다 센 것을 더해 ${girlParts.length > 1 ? `$${sumT(girlParts)}$` : `$${onlyGirls}$`}로 구했다.`,
            ],
            // 경우가 하나뿐이면 이 두 값은 풀이의 중간값이라 쓰지 않는다.
            ...(pats.length > 1
              ? ([
                  [
                    boyOnly,
                    `남학생을 세 조로 나누는 경우만 세고 여학생을 배정하는 경우를 곱하지 않아 $${sumT(boys)}$로 구했다.`,
                  ],
                  [
                    girlOnly,
                    `여학생을 조마다 배정하는 경우만 세고 남학생을 나누는 경우를 곱하지 않아 $${sumT(girls)}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              twiceV,
              `남학생이 든 뒤에도 남학생 수가 같은 조끼리는 구별되지 않는다고 보아 여학생을 배정할 때 한 번 더 나누어 $${pats.map((p, i) => (div(p) === 1 ? `${boys[i]}\\times ${girls[i]}` : `${boys[i]}\\times ${girls[i]}\\div ${div(p)}`)).join("+")}=${twiceV}$로 구했다.`,
            ],
            [
              added,
              `남학생을 나누는 경우와 여학생을 배정하는 경우를 곱하지 않고 더해 $${pats.map((_, i) => `${boys[i]}+${girls[i]}`).join("+")}=${added}$로 구했다.`,
            ],
          ]),
          at,
        ),
      };
    },
    check([b, g, m]) {
      fresh();
      const [B, G, M] = [b, g, m].map(int);
      need(B + G === 3 * M && B >= 3 && G >= 3 && M >= 3 && B + G <= 15, "조건이 알맞지 않습니다.");
      const who = [...range(1, B).map((i) => `a${i}`), ...range(1, G).map((i) => `b${i}`)];
      const ok = equalGroups(who, M).filter((t) =>
        t.every((x) => x.some((y) => y[0] === "a") && x.some((y) => y[0] === "b")),
      );
      return res(ok.length);
    },
  }),
  spec({
    key: "pair-together-in-twos-and-threes",
    format: "단답형",
    difficulty: "심화중",
    title: "두 명 또는 세 명인 조로 나눌 때 두 학생이 같은 조에 드는 경우",
    ability: "reasoning",
    plan: "조의 인원의 짝을 모두 찾고, 경우마다 A, B가 드는 조의 인원으로 다시 나눈다. A, B의 조는 두 사람으로 구별되므로 남은 조끼리만 차례를 지운다.",
    why: "조의 인원의 짝과 A, B가 드는 조의 인원으로 두 번 경우를 나누고, 경우마다 지울 차례가 다르다는 것을 판단해야 한다.",
    concepts: [1, 2],
    pre: [COMBINATION, SUM_RULE],
    prompt: `학생 $@$명을 두 명 또는 세 명으로 이루어진 조 몇 개로 나눌 때, 학생 A와 B가 같은 조에 드는 경우의 수를 구하시오.`,
    args: [],
    more: more<[number]>({
      domain: "학생 6~10명",
      when: "두 명 또는 세 명인 조로 나눌 수 있다. 학생 5명은 (3, 2) 하나뿐이고 A, B가 드는 조로 나누어도 $3+1$가지라 뺀다(검토 100).",
      branch: "학생이 짝수(두 명인 조만으로 나누는 방법이 있음) / 홀수",
      load: "학생 10명 이하",
      each: () => spread(span(6, 10).map((n) => [n] as [number]), "pair-together-in-twos-and-threes"),
      twin: (n) => `${n}`,
      same: (n) => [`twothree:${n}`],
      count: 4,
    }),
    make(n: number) {
      const pats = sizePatterns(n, 0, 2).filter((p) => p.every((x) => x <= 3));
      const cases: { w: number; text: string }[] = [];
      for (const p of pats)
        for (const s of [...new Set(p)].sort((x, y) => y - x)) {
          const rest = [...p];
          rest.splice(rest.indexOf(s), 1);
          const g = rest.length ? groupWays(rest) : 1;
          const w = (s === 3 ? n - 2 : 1) * g;
          const left = n - s;
          const restText =
            rest.length === 1
              ? `남은 $${left}$명은 한 조가 되어`
              : `남은 $${left}$명을 ${sizeT(rest)}로 나누는 $${groupEq(rest)}$가지를 곱해`;
          const text =
            s === 3
              ? `${sizeT(p)}에서 A, B가 세 명인 조에 들면, 그 조에 함께 들 한 명을 $${n - 2}$명 가운데에서 고르고 ${restText} $${w}$가지이다`
              : rest.length === 1
                ? `${sizeT(p)}에서 A, B가 두 명인 조가 되면, 남은 $${left}$명은 한 조가 되어 $1$가지이다`
                : `${sizeT(p)}에서 A, B가 두 명인 조가 되면, 남은 $${left}$명을 ${sizeT(rest)}로 나누는 $${groupEq(rest)}$가지이다`;
          cases.push({ w, text });
        }
      const v = cases.reduce((t, c) => t + c.w, 0);
      return {
        branch: n % 2 === 0 ? "학생이 짝수" : "학생이 홀수",
        slots: [n],
        answer: `$${v}$`,
        steps: [
          `조의 인원은 $2$명 또는 $3$명이므로 $${n}$명을 나누는 조의 인원을 큰 것부터 쓰면 ${pats.map(sizeT).join(", ")}${pats.length === 1 ? "뿐이다" : "이다"}.`,
          `경우마다 A, B가 드는 조의 인원으로 다시 나눈다. A, B가 든 조는 두 사람으로 다른 조와 구별되므로, 남은 학생을 나머지 조로 나눌 때만 인원이 같은 조의 차례를 지운다.`,
          `${cases.map((c) => c.text).join(". ")}.`,
          `따라서 합의 법칙에 의하여 구하는 경우의 수는 $${sumT(cases.map((c) => c.w))}$이다.`,
        ],
      };
    },
    check([n]) {
      fresh();
      const N = int(n);
      need(N >= 4 && N <= 10, "조건이 알맞지 않습니다.");
      const ok = partitions(people(N)).filter(
        (g) => g.every((t) => t.length === 2 || t.length === 3) && groupOf(g, "p1") === groupOf(g, "p2"),
      );
      return res(ok.length);
    },
  }),
  spec({
    key: "two-groups-any-size-apart",
    format: "서술형",
    difficulty: "심화중",
    title: "인원을 정하지 않고 두 조로 나눌 때 두 학생이 서로 다른 조에 드는 경우",
    ability: "reasoning",
    plan: "두 조는 A의 조와 B의 조로 구별되므로 A의 조의 인원으로 경우를 나누어 A와 함께 들 학생을 고르고, 두 조의 인원이 같아도 나누지 않는다.",
    why: "인원으로 경우를 나누는 판단과, 인원이 같아지는 경우에도 A와 B가 두 조를 구별해 주어 2로 나누지 않는다는 판단을 함께 해야 한다.",
    concepts: [1, 3],
    pre: [COMBINATION, SUM_RULE],
    prompt: `학생 $@$명을 두 조로 나눌 때, 학생 A와 B는 서로 다른 조에 들고 조마다 적어도 $@$명이 드는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    args: [],
    more: more<[number, number]>({
      domain: "학생 6~12명, 조마다 2명 이상",
      when: "A의 조의 인원이 세 가지 이상이다.",
      branch: "두 조의 인원이 같아지는 경우가 있음 / 없음",
      load: "학생 12명 이하",
      each: () =>
        spread(
          grid(span(6, 12), span(2, 5)).filter(([n, t]) => n - 2 * t >= 2),
          "two-groups-any-size-apart",
        ),
      twin: (n, t) => `${n},${t}`,
      same: (n, t) => [`anysize:${n},${t}`],
      // 검토 106 ~ 111: 같은 판단의 묶음은 다섯까지 — 두 갈래로 절반을 지키면 넷이다.
      count: 4,
    }),
    make(n: number, t: number) {
      const even = n % 2 === 0;
      const small = range(t, Math.ceil(n / 2) - 1);
      const big = range(Math.floor(n / 2) + 1, n - t);
      const term = (s: number) => C(n - 2, s - 1);
      const p1 = small.reduce((a, s) => a + term(s), 0);
      const p2 = big.reduce((a, s) => a + term(s), 0);
      const e = even ? term(n / 2) : 0;
      const v = p1 + p2 + e;
      const halves = range(t, Math.floor(n / 2));
      const T = halves.reduce((a, k) => a + (2 * k === n ? C(n, k) / 2 : C(n, k)), 0);
      const togs = range(Math.max(t, 2), n - t);
      const sameAB = togs.reduce((a, s) => a + C(n - 2, s - 2), 0);
      need(T - sameAB === v, "빼는 풀이의 값이 다릅니다.");
      const e1 = small.reduce((a, s) => a + C(n - 1, s - 1), 0);
      const e2 = range(t, n - 1).reduce((a, s) => a + term(s), 0);
      apart([p1, p2, e, v, T, sameAB], [e1, e2]);
      const listT = (ss: readonly number[]) =>
        ss.map((s) => `$${cT(n - 2, s - 1)}=${term(s)}$`).join(", ");
      const sumOf = (ss: readonly number[]) =>
        ss.length > 1
          ? `$${ss.map(term).join("+")}=${ss.reduce((a, s) => a + term(s), 0)}$`
          : `$${term(ss[0])}$`;
      const span2 = (ss: readonly number[]) =>
        ss.length === 1 ? `$${ss[0]}$명` : `$${ss[0]}$명부터 $${ss.at(-1)}$명까지`;
      return {
        branch: even ? "두 조의 인원이 같아지는 경우가 있음" : "두 조의 인원이 같아지는 경우가 없음",
        slots: [n, t],
        answer: `$${v}$`,
        steps: [
          `A와 B는 서로 다른 조에 들므로 두 조는 A의 조와 B의 조로 구별된다. A의 조의 인원이 $s$명이면 A와 함께 들 $s-1$명을 A, B가 아닌 $${n - 2}$명 가운데에서 고르고, 나머지는 B의 조에 든다. 두 조 모두 $${t}$명 이상이므로 $s$는 $${t}$부터 $${n - t}$까지이다.`,
          row(
            `A의 조가 B의 조보다 적은 경우는 A의 조가 ${span2(small)}이므로 ${listT(small)}가지이고, 모두 ${sumOf(small)}가지이다.`,
            `A의 조의 인원으로 경우를 나누어야 한다는 것은 밝혔으나 A의 조가 더 적은 경우의 수를 구하지 않았거나 잘못 셌다.`,
            startOf(
              `전체에서 빼는 방법이면, A와 B를 생각하지 않고 조마다 $${t}$명 이상이 되도록 두 조로 나누는 경우는 작은 조의 인원으로 나누어 ${halves
                .map((k) =>
                  2 * k === n ? `$${cT(n, k)}\\div 2!=${C(n, k) / 2}$` : `$${cv(n, k)}=${C(n, k)}$`,
                )
                .join(", ")}가지이므로 모두 $${T}$가지이다.`,
              T,
            ),
            [
              `A와 함께 들 학생을 B까지 포함한 $${n - 1}$명 가운데에서 골라 A의 조가 더 적은 경우를 $${e1}$가지로 셌다.`,
              e1,
            ],
            p1,
          ),
          row(
            `A의 조가 더 많은 경우는 A의 조가 ${span2(big)}이므로 ${listT(big)}가지이고, 모두 ${sumOf(big)}가지이다.${even ? ` 두 조의 인원이 같은 경우는 A의 조가 $${n / 2}$명이고, 두 조가 A의 조와 B의 조로 구별되므로 나누지 않고 $${cv(n - 2, n / 2 - 1)}=${e}$가지이다.` : ""} 따라서 구하는 경우의 수는 $${[p1, p2, ...(even ? [e] : [])].join("+")}=${v}$이다.`,
            `A의 조가 더 많은 경우${even ? "와 두 조의 인원이 같은 경우" : ""}도 세어야 한다는 것은 밝혔으나 그 경우의 수를 구하지 않았거나 잘못 셌다.`,
            [
              `A와 B가 같은 조에 드는 경우는 그 조의 인원이 $${togs[0]}$명부터 $${togs.at(-1)}$명까지이고 그 조가 두 사람으로 구별되므로 $${togs.map((s) => C(n - 2, s - 2)).join("+")}=${sameAB}$가지이다. 따라서 구하는 경우의 수는 $${T}-${sameAB}=${v}$이다.`,
              v,
            ],
            [
              `B의 조도 $${t}$명 이상이어야 하는 것을 빠뜨려 A의 조를 $${t}$명부터 $${n - 1}$명까지 세어 $${e2}$로 구했다.`,
              e2,
            ],
            v,
          ),
          `A의 조의 인원이 다르면 나뉜 모양도 다르므로 경우끼리 겹치지 않고, A와 함께 들 학생을 고르면 두 조가 하나로 정해진다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, t]) {
      fresh();
      const [N, Tn] = [n, t].map(int);
      need(N <= 12 && Tn >= 2 && N - 2 * Tn >= 2, "조건이 알맞지 않습니다.");
      // A는 p1, B는 p2이다. A의 조를 부분집합으로 늘어놓는다(B의 조는 나머지).
      const mine = subsets(people(N)).filter(
        (s) => s.includes("p1") && !s.includes("p2") && s.length >= Tn && N - s.length >= Tn,
      );
      const p1 = count(mine, (s) => 2 * s.length < N);
      return res(mine.length, [p1], [mine.length]);
    },
  }),

  /* ── 심화상 ── */
  spec({
    key: "couples-in-two-groups",
    format: "객관식",
    difficulty: "심화상",
    title: "부부를 인원이 같은 두 조로 나눌 때 같은 조에 함께 든 부부의 수",
    ability: "reasoning",
    plan: "두 조의 인원이 같으면 조마다 함께 든 부부의 수가 같다는 것을 먼저 밝히고, 조마다 함께 들 부부를 고른 뒤 남은 부부는 두 사람을 두 조에 하나씩 나눈다.",
    why: "함께 든 부부의 수가 두 조에서 같다는 성질을 찾아야 경우가 정해지고, 마지막에 두 조의 차례를 지우는 판단까지 해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: [
      `부부 $@$쌍을 $@$명씩 두 조로 나눌 때, 같은 조에 함께 든 부부가 적어도 한 쌍인 경우의 수는?`,
      `부부 $@$쌍을 $@$명씩 두 조로 나눌 때, 같은 조에 함께 든 부부가 정확히 $@$쌍인 경우의 수는?`,
    ],
    args: [],
    more: more<[number, number, At]>({
      domain: "부부 3~6쌍, 같은 조에 함께 든 부부 적어도 한 쌍 · 정확히 2 · 4쌍",
      when: "함께 든 부부는 조마다 같은 수이므로 정확한 수는 짝수 쌍만 묻는다. «한 쌍도 없음»은 부부마다 2가지씩 곱해 2로 나누기만 해서(검토 117 · 120) 그것을 전체에서 빼는 «적어도 한 쌍»으로 묻는다. 부부 3쌍이면 «적어도 한 쌍»이 «정확히 두 쌍»과 같아 뺀다.",
      branch: "함께 든 부부가 적어도 한 쌍 / 두 쌍 / 네 쌍",
      load: "학생 12명 이하",
      each: () =>
        withAt(
          grid(span(3, 6), [0, 1, 2]).filter(([n, j]) => 2 * j <= n && (j > 0 || n >= 4)),
          "couples-in-two-groups",
        ) as [number, number, At][],
      twin: (n, j) => `${n},${j}`,
      same: (n, j) => [`couples2:${n},${j}`],
      count: 6,
    }),
    make(n: number, j: number, at: At) {
      const free = n - 2 * j;
      const a = C(n, j);
      const b = C(n - j, j);
      const two = 2 ** free;
      const all = C(2 * n, n) / 2;
      // 함께 든 부부가 한 쌍도 없는 경우(«적어도 한 쌍»은 전체에서 이것을 뺀다)
      const none = two / 2;
      const v = j === 0 ? all - none : (a * b * two) / 2;
      const ex2 = (n * (n - 1) * 2 ** (n - 2)) / 2;
      const twoT = free === 1 ? "2" : `2^{${free}}`;
      const timesTwo = free === 0 ? "" : `\\times ${twoT}`;
      const slips: [number, string][] =
        j === 0
          ? [
              [none, `구하는 것과 반대로 함께 든 부부가 한 쌍도 없는 경우 $${none}$을 골랐다.`],
              [all, `조건을 쓰지 않고 $${2 * n}$명을 $${n}$명씩 나누는 경우를 모두 세어 $${cT(2 * n, n)}\\div 2!=${all}$로 구했다.`],
              [all - two, `함께 든 부부가 없는 경우를 셀 때 두 조의 차례를 지우지 않아 $${all}-${twoT}=${all - two}$로 구했다.`],
              [C(2 * n, n) - none, `모든 경우를 셀 때 두 조의 차례를 지우지 않아 $${cT(2 * n, n)}-${none}=${C(2 * n, n) - none}$로 구했다.`],
              [
                C(2 * n, n) - two,
                `두 조를 구별해 센 모든 경우와 함께 든 부부가 없는 경우를 $2$로 나누지 않아 $${cT(2 * n, n)}-${twoT}=${C(2 * n, n) - two}$로 구했다.`,
              ],
              [all + none, `함께 든 부부가 없는 경우를 빼지 않고 더해 $${all}+${none}=${all + none}$로 구했다.`],
              [ex2, `함께 든 부부가 정확히 두 쌍인 경우만 세어 $${n}\\times ${n - 1}\\times 2^{${n - 2}}\\div 2=${ex2}$로 구했다.`],
              [all - fact(n), `함께 든 부부가 없는 경우를 부부를 늘어놓는 $${n}!=${fact(n)}$가지로 세어 $${all}-${fact(n)}=${all - fact(n)}$로 구했다.`],
            ]
          : [
              [2 * v, `두 조를 구별해 $2!=2$로 나누지 않아 $${a}\\times ${b}${timesTwo}=${2 * v}$로 구했다.`],
              [
                (C(n, 2 * j) * two) / 2,
                `함께 든 부부 $${2 * j}$쌍이 한 조에 모두 들 수 있다고 보아 $${cT(n, 2 * j)}${timesTwo}\\div 2=${(C(n, 2 * j) * two) / 2}$로 구했다.`,
              ],
              [(a * b) / 2, `남은 부부마다 두 사람을 두 조에 나누는 경우를 곱하지 않아 $${a}\\times ${b}\\div 2=${(a * b) / 2}$로 구했다.`],
              [
                (a * two) / 2,
                `둘째 조에 함께 들 부부를 고르는 경우를 빠뜨려 $${a}${timesTwo}\\div 2=${(a * two) / 2}$로 구했다.`,
              ],
              [
                v * 4 ** j,
                `함께 든 부부까지 부부마다 $2$가지씩 곱해 $${a}\\times ${b}\\times 2^{${n}}\\div 2=${v * 4 ** j}$로 구했다.`,
              ],
              [
                v / 2,
                `첫째 조와 둘째 조에 함께 들 부부를 고른 것도 두 조를 바꾼 것이라 보아 $2$로 한 번 더 나누어 $${v}\\div 2=${v / 2}$로 구했다.`,
              ],
              [all, `조건을 쓰지 않고 $${2 * n}$명을 $${n}$명씩 나누는 경우를 모두 세어 $${all}$로 구했다.`],
              [
                C(n, 2 * j) * C(2 * j, j) * two,
                `함께 들 부부 $${2 * j}$쌍을 고른 뒤 조마다 나누고 두 조의 차례를 지우지 않아 $${cT(n, 2 * j)}\\times ${cT(2 * j, j)}${timesTwo}=${C(n, 2 * j) * C(2 * j, j) * two}$으로 구했다.`,
              ],
            ];
      return {
        branch: ["함께 든 부부가 적어도 한 쌍", "함께 든 부부가 두 쌍", "함께 든 부부가 네 쌍"][j],
        form: j === 0 ? 0 : 1,
        slots: j === 0 ? [n, n] : [n, n, 2 * j],
        answer: `$${v}$`,
        steps:
          j === 0
            ? [
                `같은 조에 함께 든 부부가 적어도 한 쌍인 경우는 두 조로 나누는 모든 경우에서 함께 든 부부가 한 쌍도 없는 경우를 뺀 것이다.`,
                `$${2 * n}$명을 $${n}$명씩 두 조로 나누는 모든 경우는 두 조의 인원이 같아 서로 구별되지 않으므로 $${cT(2 * n, n)}\\div 2!=${all}$가지이다.`,
                `함께 든 부부가 없으면 부부마다 두 사람이 서로 다른 조에 든다. 두 조를 잠시 첫째 조와 둘째 조로 구별하면 부부마다 누가 첫째 조에 드는지 $2$가지씩이므로 $${twoT}=${two}$가지이고, 두 조를 바꾼 것이 두 번씩 세어졌으므로 $${two}\\div 2=${none}$가지이다.`,
                `따라서 구하는 경우의 수는 $${all}-${none}=${v}$이다.`,
              ]
            : [
                `한 조에 함께 든 부부가 $k$쌍이면 그 조에서 짝 없이 든 $${n}-2k$명의 짝은 모두 다른 조에 든다. 다른 조도 $${n}$명이므로 그 조에 함께 든 부부도 $k$쌍이다. 따라서 함께 든 부부가 정확히 $${2 * j}$쌍이면 조마다 $${j}$쌍씩이다.`,
                `두 조를 잠시 첫째 조와 둘째 조로 구별하면, 첫째 조에 함께 들 부부 ${many(j)}쌍을 고르는 경우는 $${cWays(n, j)}$가지, 둘째 조에 함께 들 부부 ${many(j)}쌍을 남은 $${n - j}$쌍 가운데에서 고르는 경우는 $${cWays(n - j, j)}$가지이다.${free === 0 ? "" : free === 1 ? ` 남은 $1$쌍은 누가 첫째 조에 드는지 $2$가지이다.` : ` 남은 $${free}$쌍은 부부마다 누가 첫째 조에 드는지 $2$가지씩이므로 $${twoT}=${two}$가지이다.`}`,
                `두 조는 인원이 같아 서로 구별되지 않으므로 두 조를 바꾼 것이 두 번씩 세어졌다. 따라서 구하는 경우의 수는 $${a}\\times ${b}${timesTwo}\\div 2=${v}$이다.`,
              ],
        wrong: placed(v, j === 0 ? keep(v, slips) : keepMid(v, [a, b, two], slips), at),
      };
    },
    check(slots, form) {
      fresh();
      const [N, M] = [slots[0], slots[1]].map(int);
      const want = form === 0 ? 0 : int(slots[2]);
      need(
        N === M && N >= 3 && N <= 6 && (form === 0 ? N >= 4 : want % 2 === 0 && want >= 2),
        "조건이 알맞지 않습니다.",
      );
      // 남편 hi와 아내 wi가 부부이다.
      const who = range(1, N).flatMap((i) => [`h${i}`, `w${i}`]);
      const together = (g: readonly string[]) =>
        range(1, N).filter((i) => g.includes(`h${i}`) && g.includes(`w${i}`)).length;
      // 꼴 0은 함께 든 부부가 적어도 한 쌍, 꼴 1은 정확히 want쌍
      const ok = splits(who, [N, N]).filter((t) => {
        const c = together(t[0]) + together(t[1]);
        return form === 0 ? c > 0 : c === want;
      });
      return res(kinds(ok, unnamed));
    },
  }),
  spec({
    key: "mixed-pairs-no-couple",
    format: "단답형",
    difficulty: "심화상",
    title: "부부들을 남녀 한 명씩 짝 지을 때 부부끼리 짝이 되지 않는 경우",
    ability: "reasoning",
    plan: "짝 짓는 모든 경우를 짝이 된 부부가 정확히 몇 쌍인지로 나누고, 적은 쌍부터 차례로 «어느 부부도 짝이 되지 않는 경우»를 전체에서 빼어 구한다.",
    why: "짝이 된 부부가 정확히 몇 쌍인 경우를 «그 부부를 고르고 나머지는 어느 부부도 짝이 되지 않음»으로 바꾸고, 한 쌍만 빼고 모두 짝인 경우는 없다는 것을 밝혀야 한다.",
    concepts: [2, 3],
    pre: [COMBINATION, FACTORIAL, SUM_RULE],
    prompt: [
      `부부 $@$쌍의 남자 $@$명과 여자 $@$명을 남녀 한 명씩 짝 지을 때, 어느 부부도 짝이 되지 않는 경우의 수를 구하시오.`,
      `부부 $@$쌍의 남자 $@$명과 여자 $@$명을 남녀 한 명씩 짝 지을 때, 정확히 한 부부만 짝이 되는 경우의 수를 구하시오.`,
    ],
    args: [],
    more: more<[number, boolean]>({
      domain: "부부 5~6쌍, 어느 부부도 짝이 아님 / 정확히 한 부부만 짝",
      when: "부부가 다섯 이상이다 — 네 쌍 이하는 사다리가 짧아 답이 바로 나온다(검토 136 — 4×2). 공개한 «couples-into-pairs»는 아무나 두 명씩 묶고, 이것은 남녀 한 명씩 짝 짓는다(전체가 k!이고 값이 다르다).",
      branch: "어느 부부도 짝이 아님 / 정확히 한 부부만 짝",
      load: "부부 6쌍 이하",
      each: () => spread(grid(span(5, 6), [false, true]), "mixed-pairs-no-couple"),
      twin: (n, one) => `${n},${one}`,
      same: (n, one) => [`mixcouple:${n},${one}`],
      count: 4,
    }),
    make(n: number, one: boolean) {
      const top = one ? n - 1 : n;
      // a[j]: 부부 j쌍에서 어느 부부도 짝이 되지 않는 경우. 짝이 된 부부가 정확히 i쌍인 경우를 전체에서 뺀다.
      const a = [1, 0];
      for (let j = 2; j <= top; j++)
        a[j] = fact(j) - range(1, j).reduce((s, i) => s + C(j, i) * a[j - i], 0);
      const D = a[top];
      const v = one ? n * D : D;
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
        return `부부가 $${j}$쌍이면 남녀 한 명씩 짝 짓는 경우는 남자마다 짝이 될 여자를 차례로 고르는 $${j}!=${fact(j)}$가지이다. 이 가운데 부부 $${j - 1}$쌍만 짝인 경우는 남은 남자와 여자가 부부여서 없고, ${parts.join(", ")}이므로, 어느 부부도 짝이 되지 않는 경우는 $${fact(j)}-${minus.join("-")}=${a[j]}$가지이다.`;
      });
      return {
        branch: one ? "정확히 한 부부만 짝" : "어느 부부도 짝이 아님",
        form: one ? 1 : 0,
        slots: [n, n, n],
        answer: `$${v}$`,
        steps: [
          `짝 짓는 모든 경우를 짝이 된 부부가 정확히 몇 쌍인지로 나누면 겹치지 않고 빠짐없다. 부부 $i$쌍만 짝이면 그 $i$쌍을 고른 뒤 남은 부부끼리는 어느 부부도 짝이 되지 않게 지어야 하므로, 적은 쌍부터 차례로 «어느 부부도 짝이 되지 않는 경우»를 구한다. 부부가 $1$쌍이면 그런 경우가 없다.`,
          ...ladder,
          one
            ? `정확히 한 부부만 짝이 되려면 짝이 될 한 부부를 고르는 $${n}$가지마다 남은 부부 $${top}$쌍은 어느 부부도 짝이 되지 않아야 하므로, 구하는 경우의 수는 $${n}\\times ${D}=${v}$이다.`
            : `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([n, a, b], form) {
      fresh();
      const [N, A, B] = [n, a, b].map(int);
      need(N === A && N === B && N >= 3 && N <= 6, "조건이 알맞지 않습니다.");
      // 남자 i의 짝이 여자 order[i]이다. 부부는 남자 i와 여자 i이다.
      const ok = lines(range(1, N)).filter((order) => {
        const fixed = order.filter((w, i) => w === i + 1).length;
        return form === 0 ? fixed === 0 : fixed === 1;
      });
      return res(ok.length);
    },
  }),
  spec({
    key: "nested-pairs-into-groups",
    format: "서술형",
    difficulty: "심화상",
    title: "학생을 짝 지은 뒤 짝을 조로 묶는 두 단계 나누기",
    ability: "reasoning",
    plan: "짝을 짓는 단계와 짝을 조로 묶는 단계를 차례로 세어 곱한다. 두 단계 모두 크기가 같은 묶음의 차례를 지운다.",
    why: "나누기를 두 번 할 때 단계마다 무엇이 서로 구별되지 않는지 따로 판단해야 하고, 조를 먼저 나누는 풀이로 같은 값을 확인할 수 있다.",
    concepts: [2, 1],
    pre: [COMBINATION, FACTORIAL],
    prompt: [
      `학생 $@$명을 두 명씩 짝 지은 뒤, 짝 $@$개를 짝 $@$개씩 $@$개의 조로 묶으려고 한다. 짝과 조가 모두 같을 때만 같은 방법으로 볼 때, 방법의 수를 구하고, 그 과정을 서술하시오.`,
      `학생 $@$명을 두 명씩 짝 지은 뒤, 짝 $@$개를 짝 $@$개인 조 하나와 짝 $@$개인 조 하나로 묶으려고 한다. 짝과 조가 모두 같을 때만 같은 방법으로 볼 때, 방법의 수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [],
    more: more<[number[]]>({
      domain: "학생 8~12명, 조마다 짝 2~4개",
      when: "조가 둘 이상이고 조마다 짝이 둘 이상이다.",
      branch: "조의 크기가 같음 / 다름",
      load: "학생 12명 이하",
      each: () =>
        spread(
          [[2, 2], [3, 3], [2, 2, 2], [3, 2], [4, 2]].map((s) => [s] as [number[]]),
          "nested-pairs-into-groups",
        ),
      twin: (s) => s.join(","),
      same: (s) => [`nested:${s.join(",")}`],
      count: 4,
    }),
    make(sizes: number[]) {
      const p = sizes.reduce((a, x) => a + x, 0);
      const n = 2 * p;
      const equal = new Set(sizes).size === 1;
      const P = pairWays(n);
      const G = groupWays(sizes);
      const v = P * G;
      const people2 = sizes.map((x) => 2 * x);
      const X = groupWays(people2);
      const inner = people2.map(pairWays);
      const Pi = inner.reduce((a, x) => a * x, 1);
      need(X * Pi === v, "조를 먼저 나눈 값이 다릅니다.");
      const e1 = prodC(same(2, p));
      const e2 = P * X;
      apart([P, G, v, X, Pi], [e1, e2]);
      const sizeWord = equal
        ? `짝 $${sizes[0]}$개씩 $${sizes.length}$개의 조`
        : `짝 $${sizes[0]}$개인 조와 짝 $${sizes[1]}$개인 조`;
      const peopleWord = equal
        ? `$${people2[0]}$명씩 $${sizes.length}$개의 조`
        : `$${people2[0]}$명인 조와 $${people2[1]}$명인 조`;
      return {
        branch: equal ? "조의 크기가 같음" : "조의 크기가 다름",
        form: equal ? 0 : 1,
        slots: equal ? [n, p, sizes[0], sizes.length] : [n, p, sizes[0], sizes[1]],
        answer: `$${v}$`,
        steps: [
          `먼저 짝을 짓고, 지은 짝을 조로 묶는 두 단계로 센다. 두 단계 모두 크기가 같은 묶음은 서로 구별되지 않으므로 그 차례를 지운다.`,
          row(
            `학생 $${n}$명을 두 명씩 짝 $${p}$개로 나누는 경우는 $${groupT(same(2, p))}$가지이다.`,
            `짝을 짓는 경우와 조로 묶는 경우를 곱하면 된다는 것은 밝혔으나 짝을 짓는 경우의 수를 구하지 않았거나 잘못 셌다.`,
            startOf(
              `학생을 먼저 조로 나누는 방법이면, 학생 $${n}$명을 ${peopleWord}로 나누는 경우는 $${groupT(people2)}$가지이다.`,
              X,
            ),
            [`짝 $${p}$개의 차례를 지우지 않아 $${prodCT(same(2, p))}=${e1}$로 셌다.`, e1],
            P,
          ),
          row(
            `짝 $${p}$개를 ${sizeWord}로 묶는 경우는 $${groupT(sizes)}$가지이므로, 구하는 경우의 수는 $${P}\\times ${G}=${v}$이다.`,
            `짝을 조로 묶는 경우를 곱해야 한다는 것은 밝혔으나 그 경우의 수를 구하지 않았거나 잘못 셌다.`,
            [
              `조마다 그 안의 학생을 두 명씩 짝 짓는 경우는 ${equal ? `$${people2[0]}$명인 조마다 $${inner[0]}$가지씩` : people2.map((x, i) => `$${x}$명인 조에서 $${inner[i]}$가지`).join(", ")}이므로, 구하는 경우의 수는 $${X}\\times ${inner.join("\\times ")}=${v}$이다.`,
              v,
            ],
            [`짝을 조로 묶는 경우를 짝이 아니라 학생으로 세어 $${P}\\times ${X}=${e2}$로 구했다.`, e2],
            v,
          ),
          `짝을 지은 방법이 다르거나 짝을 묶은 조가 다르면 다른 방법이고, 두 단계에서 차례를 지웠으므로 같은 방법이 두 번 세어지지 않는다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check(slots, form) {
      fresh();
      const [N, Pn, A, B] = slots.map(int);
      const sizes = form === 0 ? same(A, B) : [A, B];
      need(
        N === 2 * Pn &&
          sizes.reduce((a, x) => a + x, 0) === Pn &&
          sizes.every((x) => x >= 2) &&
          N <= 12 &&
          (form === 0 || A !== B),
        "조건이 알맞지 않습니다.",
      );
      // 짝 짓기를 모두 늘어놓고, 짝의 번호를 조로 묶는 것을 모두 늘어놓아 곱한다.
      const P = pairings(people(N)).length;
      const G = kinds(splits(range(1, Pn), sizes), unnamed);
      return res(P * G, [P], [P * G]);
    },
  }),
];
