/**
 * HC10304 조 나누기 — 확장 판의 마지막 채우기(2026-12-25). 공개한 30유형 · 새 구조(`x304extra.ts`) · 채우기
 * (`x304fill.ts`)와 풀이의 결정적인 판단이 다른 유형만 둔다. 앞 유형의 파일은 고치지 않고, 이 유형들은 앞 유형을 다
 * 고른 뒤에 고른다(앞 문항의 조건과 정답 자리는 그대로).
 *
 * - 나누는 경우의 수에서 학생 수를 거꾸로 찾기: 인원이 같은 조끼리의 차례를 지운 식을 학생 수의 식으로 세우고, 그
 *   값이 학생 수가 늘수록 커짐을 써서 주어진 수가 되는 학생 수를 하나로 정한다(연속한 네 자연수의 곱으로 풀기도 한다).
 * - 조를 나눈 뒤 몇 조에만 서로 다른 과제를 맡기기: 과제를 맡은 조는 과제로 구별되고 맡지 않은 조끼리만 차례를 지운다.
 *   모든 조가 구별되는 것(이름 있는 방)도, 모두 구별되지 않는 것(조 나누기)도 아니다.
 * - 한 학생이 다른 두 학생과 같은 조가 될 수 없을 때: 조건을 두 번 받는 학생의 조부터 정하고, 남은 학생은 조건 없이
 *   나눈다(남은 두 학생은 같은 조가 되어도 된다).
 *
 * 검산(`check`)은 발문의 수만 읽어 학생을 조로 나눈 것을 하나씩 늘어놓아 센다(공식을 쓰지 않는다). 사람은 A, B, D로
 * 부르고 C는 쓰지 않는다.
 */
import { res } from "../check";
import { seat } from "../more";
import { more, spec, type HighSpec } from "../spec";
import {
  fresh,
  int,
  kinds,
  need,
  pairings,
  range,
  splits,
  unnamed,
} from "./counting/check";
import {
  C,
  P,
  cT,
  fact,
  pEq,
  placed,
  row,
  startOf,
  type At,
} from "./counting/kit";
import {
  cWays,
  groupT,
  groupWays,
  many,
  prodC,
  prodCT,
} from "./counting/k04kit";
import { COMBINATION, FACTORIAL, PRODUCT_RULE } from "./counting/names";
import { spread } from "./grid";

const people = (n: number) => range(1, n).map((i) => `p${i}`);
/** 크기가 m인 묶음 k개 */
const same = (m: number, k: number) => Array.from({ length: k }, () => m);
/** 사람이 든 조 */
const groupOf = (g: readonly (readonly string[])[], x: string) =>
  g.find((t) => t.includes(x))!;
/** 객관식: 조건마다 정답 자리 다섯을 모두 후보로 낸다(`x304extra.ts`와 같음). */
const withAt = <T extends readonly unknown[]>(
  list: readonly T[],
  salt: string,
) =>
  spread(list, salt).flatMap((args) => {
    const s = seat(args);
    return [0, 1, 2, 3, 4].map(
      (i) => [...args, ((s + i) % 5) + 1] as [...T, number],
    );
  });
/** 수 뒤의 «으로/로»: 끝자리가 0 · 3 · 6이면 «으로», 그 밖은 «로» */
const ro = (v: number) =>
  [0, 3, 6].includes(Math.abs(v) % 10) ? "으로" : "로";
/** 잘못된 풀이의 값이 정답과 같으면 그 오답을 쓰지 않는다. */
const keep = (
  v: number,
  slips: readonly [number, string][],
): [number, string][] => slips.filter(([x]) => x !== v);
/** 채점 줄의 흔한 오류의 값이 정답이나 맞는 풀이의 중간값과 같으면 그 조건을 쓰지 않는다. */
const apart = (facts: readonly number[], errors: readonly number[]) => {
  for (const e of errors)
    need(
      !facts.includes(e),
      `흔한 오류의 값 ${e}가 맞는 풀이의 값과 같습니다.`,
    );
};

/* ── 학생 수 거꾸로 찾기 ───────────────────────────────────────────────── */

/** 꼴마다 학생 n명일 때 나누는 경우의 수(공식 — 저작 쪽만 쓴다) */
const waysOf = (form: number, n: number) =>
  form === 0
    ? groupWays([n / 2, n / 2])
    : form === 1
      ? groupWays([2, 2, n - 4])
      : groupWays(same(2, n / 2));
/** 꼴마다 학생 수가 될 수 있는 값 */
const sizesOf = (form: number) =>
  form === 1 ? range(5, 12) : range(1, 7).map((m) => 2 * m);
/**
 * 흔한 실수: 인원이 같은 조끼리의 차례를 지우지 않은 식으로 세운 학생 수(없으면 null).
 * 꼴 0 · 2 는 ${}_{2m}\mathrm{C}_{m}$ · 짝을 고르는 조합의 수의 곱을 나누지 않음, 꼴 1 은 2!로 나누지 않음.
 */
export const backSlip = (form: number, N: number): number | null => {
  const nodiv = (n: number) =>
    form === 0
      ? C(n, n / 2)
      : form === 1
        ? C(n, 2) * C(n - 2, 2)
        : prodC(same(2, n / 2));
  return sizesOf(form).find((n) => nodiv(n) === N) ?? null;
};

/* ── 몇 조에만 과제 맡기기 ─────────────────────────────────────────────── */

/** [m, k, t]: m명씩 k개의 조, 과제 t개(t ≤ k − 2) */
const taskCases = (): [number, number, number][] => {
  const out: [number, number, number][] = [];
  for (const k of [3, 4, 5])
    for (const m of [2, 3, 4])
      for (const t of range(1, k - 2)) if (m * k <= 12) out.push([m, k, t]);
  return out;
};
const taskValues = (m: number, k: number, t: number) => {
  const n = m * k;
  const r = k - t;
  const head = [...same(m, t), n - t * m];
  const X = prodC(head);
  const R = groupWays(same(m, r));
  const D = groupWays(same(m, k));
  const v = X * R;
  need(D * P(k, t) === v, "조부터 나누는 풀이의 값이 다릅니다.");
  return { n, r, head, X, R, D, v };
};

/* ── 한 학생이 두 학생과 떨어지기 ──────────────────────────────────────── */

const apartValues = (m: number, k: number) => {
  const n = m * k;
  const first = C(n - 3, m - 1);
  const rest = groupWays(same(m, k - 1));
  const v = first * rest;
  const T = groupWays(same(m, k));
  // B와 A가 같은 조 · B와 D가 같은 조 · 셋이 같은 조
  const one = C(n - 2, m - 2) * rest;
  const three = m >= 3 ? C(n - 3, m - 3) * rest : 0;
  need(T - 2 * one + three === v, "여사건 풀이의 값이 다릅니다.");
  return { n, first, rest, v, T, one, three };
};
const apartSlips = (m: number, k: number): [number, string][] => {
  const { n, first, rest, v, T, one, three } = apartValues(m, k);
  const restAll = prodC(same(m, k - 1));
  const tri = first * C(n - m - 2, m - 1) * groupWays(same(m, k - 2));
  const onlyA = C(n - 2, m - 1) * rest;
  return keep(v, [
    [
      tri,
      `A와 D도 서로 다른 조에 들어야 한다고 보아, B의 조 다음에 A의 조에 함께 들 학생을 D를 빼고 골라 $${tri}$로 구했다.`,
    ],
    [
      first,
      `B의 조에 함께 들 학생을 고르기만 하고 남은 학생을 조로 나누는 경우를 곱하지 않아 $${first}$로 구했다.`,
    ],
    [
      rest,
      `B의 조에 함께 들 학생을 고르는 경우를 빠뜨리고 남은 학생을 나누는 경우만 세어 $${rest}$로 구했다.`,
    ],
    ...(three
      ? ([
          [
            T - 2 * one,
            `B가 A와 같은 조인 경우와 B가 D와 같은 조인 경우를 전체에서 빼기만 하고, 세 학생이 모두 같은 조인 경우를 두 번 뺀 것을 되돌려 더하지 않아 $${T}-2\\times ${one}=${T - 2 * one}$으로 구했다.`,
          ],
        ] as [number, string][])
      : []),
    [
      onlyA,
      `D와 같은 조가 될 수 없다는 조건을 빠뜨리고 B의 조에 함께 들 학생을 A가 아닌 $${n - 2}$명 가운데에서 골라 $${onlyA}$로 구했다.`,
    ],
    [
      first * restAll,
      `남은 조들의 차례를 지우지 않아 $${first}\\times ${restAll}=${first * restAll}$으로 구했다.`,
    ],
    [
      T,
      `조건을 쓰지 않고 학생을 $${m}$명씩 나누는 경우를 모두 세어 $${T}$로 구했다.`,
    ],
    [
      v * k,
      `B의 조가 $${k}$개의 조 가운데 어느 조인지 고른다고 보아 $${v}\\times ${k}=${v * k}$로 구했다.`,
    ],
  ]);
};

export const x304Fill2: readonly HighSpec[] = [
  /* ── 응용 ── */
  spec({
    key: "student-count-from-ways",
    format: "단답형",
    difficulty: "응용",
    title: "나누는 경우의 수에서 학생 수를 거꾸로 구하기",
    ability: "problem_solving",
    plan: "학생 수를 문자로 두고, 인원이 같은 조끼리의 차례를 지운 나누는 경우의 수를 그 문자의 식으로 세운다. 학생 수가 늘수록 그 값이 커지므로 주어진 수가 되는 학생 수는 하나뿐이다.",
    why: "앞으로 세는 문제와 달리 학생 수를 모르는 채로 인원이 같은 조가 어느 것인지 판단해 식을 세우고, 그 식이 주어진 수가 되는 자연수를 찾아야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, FACTORIAL],
    prompt: [
      `짝수 명의 학생을 인원이 같은 두 조로 나누는 경우의 수가 $@$일 때, 학생은 모두 몇 명인지 구하시오.`,
      `학생들을 두 명인 조 두 개와 남은 학생이 모두 든 조 하나, 모두 세 조로 나누는 경우의 수가 $@$일 때, 학생은 모두 몇 명인지 구하시오.`,
      `짝수 명의 학생을 두 명씩 짝 지어 나누는 경우의 수가 $@$일 때, 학생은 모두 몇 명인지 구하시오.`,
    ],
    args: [],
    more: more<[number, number]>({
      domain:
        "인원이 같은 두 조 · 두 명씩 짝은 학생 6 ~ 14명(짝수), 두 명인 두 조와 남은 조는 학생 7 ~ 12명",
      when: "학생 수가 늘수록 나누는 경우의 수가 커져 학생 수가 하나로 정해진다. 학생이 너무 적어 셈이 한두 줄이면(4명 이하 · 두 명인 두 조와 남은 조의 6명 이하) 쓰지 않는다.",
      branch: "인원이 같은 두 조 / 두 명인 두 조와 남은 조 / 두 명씩 짝",
      load: "학생 14명 이하(짝 지은 것 135135개 이하)",
      each: () =>
        spread(
          [
            ...[6, 8, 10, 12, 14].map((n) => [0, n] as [number, number]),
            ...range(7, 12).map((n) => [1, n] as [number, number]),
            ...[6, 8, 10, 12, 14].map((n) => [2, n] as [number, number]),
          ],
          "student-count-from-ways",
        ),
      test: (form, n) =>
        backSlip(form as number, waysOf(form as number, n as number)) === n &&
        "흔한 실수의 학생 수가 정답과 같음",
      twin: (form, n) => `${form}:${n}`,
      same: (form, n) => [`backn:${form}:${n}`],
      count: 10,
    }),
    make(form: number, n: number) {
      const N = waysOf(form, n);
      need(
        sizesOf(form).filter((x) => waysOf(form, x) === N).length === 1,
        "학생 수가 하나로 정해지지 않습니다.",
      );
      need(backSlip(form, N) !== n, "흔한 실수의 학생 수가 정답과 같습니다.");
      const m = n / 2;
      const branch = [
        "인원이 같은 두 조",
        "두 명인 두 조와 남은 조",
        "두 명씩 짝",
      ][form]!;
      if (form === 1) {
        const p = n * (n - 1) * (n - 2) * (n - 3);
        return {
          branch,
          form,
          slots: [N],
          answer: `$${n}$`,
          steps: [
            `학생이 $6$명 이하이면 나누는 경우는 $15$가지 이하이므로 학생은 $7$명 이상이다. 그러면 남은 학생이 모두 든 조는 세 명 이상이라 두 명인 조와 인원이 다르다.`,
            `학생을 $n$명이라 하면, 두 명인 두 조는 인원이 같아 서로 구별되지 않으므로 나누는 경우는 $${cT("n", 2)}\\times ${cT("n-2", 2)}\\div 2!=\\dfrac{n(n-1)(n-2)(n-3)}{8}$가지이다.`,
            `이 값이 $${N}$이므로 $n(n-1)(n-2)(n-3)=${p}=${n}\\times ${n - 1}\\times ${n - 2}\\times ${n - 3}$이다. $n(n-1)(n-2)(n-3)$은 $n$이 커질수록 커지므로 $n=${n}$뿐이다.`,
            `따라서 학생은 모두 $${n}$명이다.`,
          ],
        };
      }
      const vals = range(1, m + 1).map((j) => waysOf(form, 2 * j));
      return {
        branch,
        form,
        slots: [N],
        answer: `$${n}$`,
        steps: [
          form === 0
            ? `학생을 $2m$명이라 하면, 두 조는 인원이 같아 서로 구별되지 않으므로 나누는 경우는 ${"$"}{}_{2m}\\mathrm{C}_{m}\\div 2!${"$"}가지이다.`
            : `학생을 $2m$명이라 하면, 짝은 모두 두 명이라 서로 구별되지 않는다. 남은 학생 가운데 한 학생의 짝을 차례로 고르면 $(2m-1)\\times (2m-3)\\times \\cdots\\times 1$가지이다.`,
          `$m=1, 2, 3, \\cdots$일 때 이 값은 차례로 $${vals.join(", ")}, \\cdots$로 커지므로, $${N}$이 되는 것은 $m=${m}$일 때뿐이다.`,
          `따라서 학생은 모두 $${n}$명이다.`,
        ],
      };
    },
    check([s], form) {
      fresh();
      const N = int(s!);
      // 학생 수마다 실제로 나눈 것을 늘어놓아 세어, 주어진 수가 되는 학생 수를 찾는다.
      const ways = (n: number) =>
        form === 1
          ? kinds(splits(people(n), [2, 2, n - 4]), unnamed)
          : form === 0
            ? kinds(splits(people(n), [n / 2, n / 2]), unnamed)
            : pairings(people(n)).length;
      const hit = (
        form === 1 ? range(5, 12) : range(1, 7).map((m) => 2 * m)
      ).filter((n) => ways(n) === N);
      need(hit.length === 1, "학생 수가 하나로 정해지지 않습니다.");
      return res(hit[0]!);
    },
  }),
  spec({
    key: "tasks-for-some-groups",
    format: "서술형",
    difficulty: "응용",
    title: "조를 나눈 뒤 몇 조에만 서로 다른 과제를 맡기기",
    ability: "reasoning",
    plan: "과제를 맡을 조의 학생을 과제마다 차례로 고른 뒤, 남은 학생을 과제를 맡지 않는 조로 나누며 그 조끼리의 차례만 지운다.",
    why: "과제를 맡은 조는 과제로 구별되고 맡지 않은 조는 구별되지 않아, 차례를 지우는 조가 모든 조도 아니고 하나도 없는 것도 아님을 판단해야 한다.",
    concepts: [2, 3],
    pre: [COMBINATION, FACTORIAL, PRODUCT_RULE],
    prompt: [
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눈 뒤, 그 가운데 한 조에 과제 하나를 맡기려고 한다. 조를 나누고 과제를 맡기는 경우의 수를 구하고, 그 과정을 서술하시오.`,
      `학생 $@$명을 $@$명씩 $@$개의 조로 나눈 뒤, 서로 다른 과제 $@$개를 서로 다른 조에 하나씩 맡기려고 한다. 조를 나누고 과제를 맡기는 경우의 수를 구하고, 그 과정을 서술하시오.`,
    ],
    args: [],
    more: more<[number, number, number]>({
      domain:
        "조 3 ~ 5개, 조마다 2 ~ 4명(학생 12명 이하), 과제는 조의 수보다 둘 이상 적다",
      when: "과제를 맡지 않는 조가 둘 이상이다. 하나뿐이면 그 조도 남은 학생으로 정해져 모든 조가 구별되므로 이름 있는 방에 배정하는 공개한 셈과 같다.",
      branch: "과제를 맡지 않는 조 둘 / 셋 / 넷",
      load: "학생 12명 이하",
      each: () => spread(taskCases(), "tasks-for-some-groups"),
      twin: (m, k, t) => `${m},${k},${t}`,
      same: (m, k, t) => [`tasksome:${m},${k},${t}`],
      count: 8,
    }),
    make(m: number, k: number, t: number) {
      const { n, r, head, X, R, D, v } = taskValues(m, k, t);
      const overTask = t === 1 ? X * k : X / fact(t);
      const overRest = X * prodC(same(m, r));
      apart([X, R, D, v], [overTask, overRest]);
      const restN = n - t * m;
      return {
        branch: `과제를 맡지 않는 조 ${["둘", "셋", "넷"][r - 2]}`,
        form: t === 1 ? 0 : 1,
        slots: t === 1 ? [n, m, k] : [n, m, k, t],
        answer: `$${v}$`,
        steps: [
          t === 1
            ? `과제를 맡은 조는 과제로 다른 조와 구별되지만, 과제를 맡지 않는 $${r}$개의 조는 인원이 같아 서로 구별되지 않는다.`
            : `과제가 서로 다르므로 과제를 맡은 조는 맡은 과제로 서로 구별되지만, 과제를 맡지 않는 $${r}$개의 조는 인원이 같아 서로 구별되지 않는다.`,
          row(
            t === 1
              ? `과제를 맡을 조는 과제로 정해지므로, 그 조의 학생 $${m}$명을 $${n}$명 가운데에서 고르는 경우는 $${cWays(n, m)}$가지이다.`
              : `과제를 맡을 조는 과제로 정해지므로, 과제마다 그 조의 학생 $${m}$명씩을 차례로 고르는 경우는 $${prodCT(head)}=${X}$가지이다.`,
            `과제를 맡을 조의 학생을 먼저 고른다는 것은 밝혔으나 그 경우의 수를 잘못 셌다.`,
            startOf(
              `조부터 나누면 학생 $${n}$명을 $${m}$명씩 $${k}$개의 조로 나누는 경우는 $${groupT(same(m, k))}$가지이다.`,
              D,
            ),
            t === 1
              ? [
                  `과제를 맡을 조가 $${k}$개의 조 가운데 어느 것인지 더 고른다고 보아 $${X}\\times ${k}=${overTask}$로 셌다.`,
                  overTask,
                ]
              : [
                  `과제를 맡을 조끼리의 차례를 지워 $${X}\\div ${t}!=${overTask}$${ro(overTask)} 셌다.`,
                  overTask,
                ],
            X,
          ),
          `남은 $${restN}$명은 과제를 맡지 않는 $${r}$개의 조로 나눈다.`,
          row(
            `과제를 맡지 않는 조는 인원이 같고 맡은 과제로 구별되지도 않으므로 $${groupT(same(m, r))}$가지이고, 곱의 법칙에 의하여 $${X}\\times ${R}=${v}$이다.`,
            `남은 학생을 조로 나누는 경우를 생각했으나 조의 차례를 바르게 지우지 못했거나 곱의 법칙으로 합치지 못했다.`,
            [
              t === 1
                ? `나눈 $${k}$개의 조 가운데 과제를 맡을 조를 고르는 경우는 $${k}$가지이므로 $${D}\\times ${k}=${v}$이다.`
                : `나눈 $${k}$개의 조 가운데 과제를 맡을 조를 과제마다 차례로 고르는 경우는 $${pEq(k, t)}$가지이므로 $${D}\\times ${P(k, t)}=${v}$이다.`,
              v,
            ],
            [
              `과제를 맡지 않는 조도 서로 구별된다고 보아 $${r}!=${fact(r)}$${ro(fact(r))} 나누지 않고 $${X}\\times ${prodC(same(m, r))}=${overRest}$${ro(overRest)} 구했다.`,
              overRest,
            ],
            v,
          ),
          `과제를 맡은 조는 과제로 정해지고 남은 조는 차례 없이 나누었으므로, 조를 나누고 과제를 맡기는 방법이 빠짐없이 한 번씩 세어진다.`,
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check(slots, form) {
      fresh();
      const [N, M, K] = slots.slice(0, 3).map((s) => int(s!));
      const T = form === 0 ? 1 : int(slots[3]!);
      need(
        N === M! * K! && T >= 1 && T <= K! - 2 && N <= 12,
        "조건이 알맞지 않습니다.",
      );
      // 과제를 맡은 조는 과제의 차례대로 이름이 있고, 남은 조는 이름이 없다.
      const all = splits(people(N!), same(M!, K!));
      const named = (g: readonly (readonly string[])[]) =>
        g
          .slice(0, T)
          .map((x) => [...x].sort().join(","))
          .join("|");
      return res(
        kinds(all, (g) => `${named(g)}#${unnamed(g.slice(T))}`),
        [kinds(all, named)],
        [kinds(all, (g) => `${named(g)}#${unnamed(g.slice(T))}`)],
      );
    },
  }),

  /* ── 심화하 ── */
  spec({
    key: "apart-from-two-classmates",
    format: "객관식",
    difficulty: "심화하",
    title: "한 학생이 다른 두 학생과 같은 조가 될 수 없을 때 나누기",
    ability: "reasoning",
    plan: "조건을 두 번 받는 B의 조부터 A와 D를 빼고 채운 뒤, 남은 학생은 A와 D가 함께여도 되므로 조건 없이 나누고 인원이 같은 남은 조끼리의 차례를 지운다.",
    why: "조건이 B에게 몰려 있다는 것을 보고 B의 조부터 정해야 하고, A와 D 사이에는 조건이 없다는 것과 남은 조가 구별되지 않는다는 것을 함께 판단해야 한다.",
    concepts: [2, 1],
    pre: [COMBINATION, PRODUCT_RULE],
    prompt: `학생 $@$명을 $@$명씩 $@$개의 조로 나누려고 한다. 학생 B는 학생 A와 같은 조가 될 수 없고 학생 D와도 같은 조가 될 수 없을 때, 조를 나누는 경우의 수는?`,
    args: [],
    more: more<[number, number, At]>({
      domain:
        "조 3 ~ 6개, 조마다 2 ~ 5명(학생 15명 이하 — 세 명 이상씩은 늘어놓는 나눔 80만 개 이하)",
      when: "조가 셋 이상이라 B의 조를 정한 뒤에도 남은 조가 둘 이상이다(조가 둘이면 남은 조가 하나로 정해져 셈이 한 줄이다). 세 명 이상씩이면 B · A · D가 한 조에 함께 들 수 있어 여사건으로 셀 때 되돌려 더할 경우가 생긴다. 3명씩 4조와 4명씩 3조는 발문의 수가 같아 하나만 쓴다.",
      branch: "두 명씩(짝) / 세 명 이상씩",
      load: "학생 15명 이하",
      each: () =>
        withAt(
          [
            ...[3, 4, 5, 6].map((k) => [2, k] as [number, number]),
            [3, 3] as [number, number],
            [3, 4] as [number, number],
            [4, 3] as [number, number],
            [5, 3] as [number, number],
          ],
          "apart-from-two-classmates",
        ) as [number, number, At][],
      twin: (m, k) => `${m},${k}`,
      same: (m, k) => [`apart2:${m},${k}`],
      count: 6,
    }),
    make(m: number, k: number, at: At) {
      const { n, first, rest, v } = apartValues(m, k);
      return {
        branch: m === 2 ? "두 명씩(짝)" : "세 명 이상씩",
        slots: [n, m, k],
        answer: `$${v}$`,
        steps: [
          `B와 같은 조가 될 수 없는 학생이 A와 D 두 명이므로 B가 든 조부터 정한다.`,
          `B의 조에 함께 들 ${many(m - 1)}명을 A, B, D가 아닌 $${n - 3}$명 가운데에서 고르는 경우는 $${cWays(n - 3, m - 1)}$가지이다.`,
          `B의 조는 B로 다른 조와 구별된다. 남은 $${n - m}$명은 A와 D가 같은 조가 되어도 되므로 조건 없이 $${m}$명씩 $${k - 1}$개의 조로 나누고, 이 조들은 인원이 같아 서로 구별되지 않으므로 $${groupT(same(m, k - 1))}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${first}\\times ${rest}=${v}$이다.`,
        ],
        wrong: placed(v, apartSlips(m, k), at),
      };
    },
    check([n, m, k]) {
      fresh();
      const [N, M, K] = [n, m, k].map((s) => int(s!));
      need(
        N === M! * K! &&
          M! >= 2 &&
          K! >= 3 &&
          (M === 2 ? N! <= 12 : N! <= 15 && K! <= 4),
        "조건이 알맞지 않습니다.",
      );
      // A = p1, B = p2, D = p3
      const ok = (g: readonly (readonly string[])[]) => {
        const b = groupOf(g, "p2");
        return !b.includes("p1") && !b.includes("p3");
      };
      if (M === 2) return res(pairings(people(N!)).filter(ok).length);
      return res(kinds(splits(people(N!), same(M!, K!)).filter(ok), unnamed));
    },
  }),
];
