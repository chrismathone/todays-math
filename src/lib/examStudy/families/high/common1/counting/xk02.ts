/**
 * HC10302 순열 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `k02a.ts` · `k02b.ts` · `k02c.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고,
 * 새 구조는 `xk02extra.ts`에 둔다. HC10301 확장 판(`xk01.ts`)과 같은 기준을 따른다.
 * - 판단이 같은 묶음(유형)은 늘린 것 다섯까지. 남은 조건이 적은 유형은 남은 만큼만.
 * - `twin`: 세는 식에 들어가는 수가 모두 같은 조건과 정답이 같은 조건을 한 문항으로 본다(공개한 판 포함).
 * - 조합의 기호 · 말과 원순열 · 중복순열 · 같은 것이 있는 순열의 말은 쓰지 않는다(공개한 판의 글 그대로).
 * - 갈래 이름이 조건의 범위를 다 덮지 못하는 유형(예: 갈래가 «세 자리 / 네 자리»뿐)은 그 범위 안에서만 고른다.
 * - 채점 줄의 흔한 오류의 값이 정답이나 맞는 중간값과 같은 조건은 고르지 않는다(`rowFault`).
 */
import { more, type HighExpansion, type More } from "../../spec";
import { k02a } from "./k02a";
import { k02b } from "./k02b";
import { k02c } from "./k02c";
import type { At } from "./kit";
import { xk02Extra } from "./xk02extra";
import { xk02More } from "./xk02more";
import { xk02Fill } from "./xk02fill";
import { XK02_PINS } from "./xk02pins";
import {
  AT,
  answerTwin,
  carry,
  finals,
  mend,
  pinned,
  pinnedMore,
  rowFault,
  specOf,
} from "./xkit";
import { P, fact } from "./kit";
import { retext, rewrong } from "../../more";
import type { HighCase } from "../../spec";

/** «$1$번째»를 «첫째»로(검토 HC10302 155 ~ 159) — 식 끝이 1이면 그 식을 앞으로 뺀다. */
const firstPlace = (item: HighCase): HighCase => {
  let out = retext(item, /가운데 \$1\$번째이다/g, "가운데 첫째이다");
  // 앞에 «$305$로 시작하는 수»처럼 수식이 낀 꼴도 받는다.
  out = retext(
    out,
    /이므로 구하는 수는 ([^.]*?) 가운데 \$([^$]+)=1\$번째이다/g,
    "이고 $$$2=1$이므로 구하는 수는 $1 가운데 첫째이다",
  );
  out = retext(
    out,
    /구하는 수는 ([^.]*?) 가운데 \$([^$]+)=1\$번째이다/g,
    "$$$2=1$이므로 구하는 수는 $1 가운데 첫째이다",
  );
  // 공개한 글은 «$314$으로 시작하고»처럼 끝 숫자의 받침과 상관없이 «으로»를 쓴다. 받침이 없거나 ㄹ인 수
  // (1, 2, 4, 5, 7, 8, 9로 끝남) 뒤에는 «로»를 쓴다.
  out = retext(out, /(\d*[1245789])\$으로 시작/g, "$1$$로 시작");
  return carry(item, out);
};
import { grid, span, spread } from "../grid";

/*
 * 공개한 서술형 채점 줄의 흔한 오류를 끝까지 따라 푼 답(줄의 차례대로). 공개한 글은 바꾸지 않으므로 여기서 조건으로
 * 다시 계산하고, 정답과 같아지는 조건은 고르지 않는다(공통 결정: 흔한 오류는 끝까지 이어져 다른 답이 나와야 한다).
 */
const oddEvenFinals = finals(
  "odd-or-even-last-digit",
  (n: number, r: number, even: boolean) => {
    const e = span(1, n).filter((d) => (d % 2 === 0) === even).length;
    return [e * P(n, r - 1), P(n, r)];
  },
);
const evenZeroFinals = finals(
  "even-numbers-with-zero",
  (n: number, r: number) => {
    const e = span(1, n).filter((d) => d % 2 === 0).length;
    const mid = P(n - 1, r - 2);
    const other = e * (n - 1) * mid;
    return [(n - 1) * mid + other, P(n, r - 1) + e * P(n, r - 1)];
  },
);
const threeFinals = finals(
  "multiples-of-three-distinct-digits",
  (n: number, form: 0 | 1) => {
    const sets: number[][] = [];
    for (let x = 0; x <= n; x++)
      for (let y = x + 1; y <= n; y++)
        for (let z = y + 1; z <= n; z++)
          if ((x + y + z) % 3 === 0) sets.push([x, y, z]);
    const only = sets.filter((s) => s.every((d) => d % 3 === 0));
    const m1 =
      4 * only.filter((s) => s[0] === 0).length +
      6 * only.filter((s) => s[0] !== 0).length;
    const m2 = 6 * sets.length;
    const total = n * P(n, 2);
    return form ? [total - m1, total - m2] : [m1, m2];
  },
);
const carFinals = finals(
  "car-seats-parents-drive",
  (c: number, form: 0 | 1) => {
    const head = 2 * (form ? 2 * c : 2 * (c - 1));
    return [(form ? 2 * c : 2 * (c - 1)) * fact(c - 1), head * fact(c)];
  },
);
/** 공개한 at-least-one-end(기준 2의 오류는 늘린 판이 «양 끝이 모두 시집인 경우를 뺌»으로 바꾼 것) */
const endFinals = finals("at-least-one-end", (a: number, b: number) => {
  const all = fact(a + b);
  return [all - P(a, 2), all - P(b, 2) * fact(a + b - 2)];
});
/** 공개한 exactly-k-between: A와 B의 차례를 곱하지 않음 · 사이에 k명인 경우만 셈 */
const betweenFinals = finals("exactly-k-between", (n: number, k: number) => {
  const cs = span(1, k).map((j) => P(n - 2, j) * fact(n - j - 1) * 2);
  return [cs.reduce((s, c) => s + c, 0) / 2, cs[k - 1]];
});
const timesT = (xs: readonly number[]) => xs.join("\\times ");
const rowsFinals = finals("two-rows-photo", (n: number, p: number) => {
  const q = n - p;
  const rest = fact(n - 3);
  const front = 2 * (p - 1) * (p - 2);
  const back = 2 * (q - 1) * p;
  return [(2 * (p - 1) * p + back) * rest, (front + (q - 1) * p) * rest];
});
const fourFinals = finals(
  "multiples-of-four-distinct-digits",
  (n: number, r: number) => {
    const mid = P(n - 2, r - 3);
    let ends = 0;
    let w0 = 0;
    let w1 = 0;
    for (let x = 0; x <= n; x++)
      for (let y = 0; y <= n; y++) {
        if (x !== y && (10 * x + y) % 4 === 0) ends++;
        if (x !== y && y % 4 === 0) x === 0 || y === 0 ? w0++ : w1++;
      }
    return [(w0 * (n - 1) + w1 * (n - 2)) * mid, ends * P(n - 1, r - 2)];
  },
);

const LIST = [...k02a, ...k02b, ...k02c];
/** 공개한 유형. `make`는 만들 수 없는 조건에서 던지지 않고 null을 돌려준다(검사 · 열쇠에서만 쓴다). */
const S = (key: string) => {
  const s = specOf(LIST, key);
  return {
    make: (...a: unknown[]) => {
      try {
        return s.make(...a);
      } catch {
        return null;
      }
    },
  };
};
const ans = (key: string) => answerTwin(specOf(LIST, key));
const fault =
  (key: string) =>
  (...a: unknown[]) =>
    rowFault(S(key).make(...a));
const sorted = (...xs: number[]) => [...xs].sort((a, b) => a - b).join(",");
/** 1부터 n까지의 숫자를 한 번씩 쓴 n자리 수 */
const perms = (n: number): number[] => {
  const out: number[] = [];
  const go = (rest: number[], acc: number) => {
    if (!rest.length) out.push(acc);
    for (const d of rest)
      go(
        rest.filter((x) => x !== d),
        acc * 10 + d,
      );
  };
  go(span(1, n), 0);
  return out;
};

/** 조건의 차례를 섞는다. 격자 차례 그대로 고르면 이웃한 조건(2134, 2143, … · 10번째, 11번째, …)이 잇달아 뽑힌다. */
const mixed = (list: Readonly<Record<string, More<never>>>) =>
  Object.fromEntries(
    Object.entries(list).map(([key, m]) => [
      key,
      { ...m, each: () => spread(m.each(), key) },
    ]),
  ) as Readonly<Record<string, More<never>>>;

export const xk02: HighExpansion = {
  lesson: "HC10302",
  same: {},
  // 검토를 지난 유형은 고정표(xk02pins.ts)의 조건을 그대로 쓴다(2026-12-24 결정).
  more: pinnedMore(
    mixed({
      "relay-order-from-team": more<[number, number, At]>({
        domain: "선수 n은 4~9, 주자 r은 3~4",
        when: "주자가 선수보다 적다.",
        branch: "주자가 세 명 / 네 명",
        load: "답 3100 이하",
        each: () => grid(span(4, 9), span(3, 4), AT),
        // 검토(HC10302w 11 · 12): 주자가 선수보다 한 명 적으면 뽑지 않고 모두 세워도 n!로 정답과 같다.
        test: (n, r) => r >= n - 1 && "뽑지 않고 모두 세워도 같음",
        twin: (n, r) => [`${n},${r}`, ...ans("relay-order-from-team")(n, r, 1)],
        // 걸린 두 조건을 빼면 공개분과 겹치지 않는 조건이 셋 남는다(채우려고 넓히지 않는다).
        count: 3,
      }),
      "flag-signals-up-to-r": more<[number, number, At]>({
        domain: "깃발 n은 3~8, 한 번에 드는 깃발 r은 2~3",
        when: "r이 n 이하이다.",
        branch: "깃발이 두 개까지 / 세 개까지",
        load: "답 400 이하",
        each: () => grid(span(3, 8), span(2, 3), AT),
        test: (n, r) => r > n && "깃발이 모자람",
        twin: (n, r) => [`${n},${r}`, ...ans("flag-signals-up-to-r")(n, r, 1)],
        count: 5,
      }),
      "permutation-equation-for-n": more<[number, number]>({
        // «다른 근이 0»은 b=a+2일 때뿐이어서 a를 9까지 넓혀야 그 갈래의 조건이 남는다.
        domain: "계수 a는 2~9, b는 2~60",
        when: "이차방정식의 두 근이 정수이고 하나만 3 이상이다.",
        branch: "다른 근이 0 / 음수",
        load: "n은 30 미만",
        each: () => grid(span(2, 9), span(2, 60)),
        test: (a, b) =>
          !S("permutation-equation-for-n").make(a, b) && "근이 알맞지 않음",
        twin: (a, b) => [
          `${a},${b}`,
          ...ans("permutation-equation-for-n")(a, b),
        ],
        // 답 n이 같은 조건은 한 문항으로 보아(공개한 판 포함) 갈래 절반 상한과 함께 셋까지만 남는다.
        count: 3,
      }),
      "distinct-digit-numbers-with-zero": more<[number, number]>({
        domain: "숫자 0부터 n까지(n은 2~8), r자리(2~4)",
        when: "r이 n 이하이다.",
        branch: "두 자리 / 세 자리 / 네 자리",
        load: "답 2000 이하",
        each: () => grid(span(2, 8), span(2, 4)),
        test: (n, r) => r > n && "자리가 많음",
        twin: (n, r) => [
          `${n},${r}`,
          ...ans("distinct-digit-numbers-with-zero")(n, r),
        ],
        count: 5,
      }),
      "bundle-neighbors": more<[number, number]>({
        domain: "사람 n은 4~7, 묶음 k는 2~3",
        when: "갈래가 «두 명 / 세 명»뿐이어서 k는 3 이하이다.",
        branch: "묶음이 두 명 / 세 명",
        load: "사람 일곱 명 이하",
        each: () => grid(span(4, 7), span(2, 3)),
        test: (n, k) => k >= n && "묶음이 사람보다 많음",
        twin: (n, k) => [`${n},${k}`, ...ans("bundle-neighbors")(n, k)],
        audit: fault("bundle-neighbors"),
        // 늘리지 않는다: 남은 조건(4명 중 2명 · 4명 중 3명 · 6명 중 3명)마다 공개한 채점 줄의 흔한 오류의 값
        // (묶음 안을 세지 않음 등)이 다른 줄의 맞는 값(계승의 값)과 같다.
        count: 0,
      }),
      "odd-or-even-last-digit": more<[number, number, boolean]>({
        domain: "숫자 n은 3~8, r자리(2~n-1), 홀수 / 짝수",
        when: "r이 n보다 작다.",
        branch: "홀수 / 짝수",
        load: "답 2000 이하",
        each: () => grid(span(3, 8), span(2, 5), [false, true]),
        // 두 자리 수는 대안 풀이가 «$7=7$가지»처럼 같은 식을 적어(공개한 판의 글 — 고치지 않는다) 받지 않는다.
        test: (n, r) =>
          (r >= n && "자리가 많음") || (r === 2 && "남은 자리가 하나"),
        twin: (n, r, even) => [
          `${n},${r},${even}`,
          ...ans("odd-or-even-last-digit")(n, r, even),
        ],
        audit: (n, r, even) => {
          const item = S("odd-or-even-last-digit").make(n, r, even);
          return rowFault(item) || oddEvenFinals(item, n, r, even);
        },
        count: 5,
      }),
      "alternate-two-groups": more<[number, number, At]>({
        domain: "두 모둠 a, b는 2~6, 합 8 이하",
        when: "공개한 판과 같다.",
        branch: "두 모둠의 인원이 같음 / 다름",
        load: "사람 여덟 명 이하",
        each: () => grid(span(2, 6), span(2, 6), AT),
        test: (a, b) => a + b > 8 && "사람이 많음",
        // 두 모둠을 맞바꾼 것은 세는 식이 같다.
        twin: (a, b) => [sorted(a, b), ...ans("alternate-two-groups")(a, b, 1)],
        // 늘리지 않는다: 번갈아 서려면 두 모둠의 인원 차가 1 이하이고 합이 8 이하여야 하는데, 그런 조건
        // (2, 2) · (3, 2) · (3, 3) · (4, 3) · (4, 4)를 공개한 판이 다 썼다(맞바꾼 것은 같은 문항).
        count: 0,
      }),
      "gaps-not-adjacent": more<[number, number, At]>({
        domain: "어른 a는 2~6, 어린이 b는 2~3",
        when: "갈래가 «두 명 / 세 명»뿐이어서 b는 3 이하이다.",
        branch: "어린이가 두 명 / 세 명",
        load: "사람 여덟 명 이하",
        each: () => grid(span(2, 6), span(2, 3), AT),
        // 검토(HC10302 42): 어린이가 어른보다 한 명 많으면 어린이는 1, 3, 5, …번째에만 서서 «번갈아 서기»(공개 34)와 같다.
        // 검토(HC10302w 40): 어른과 어린이가 같은 수이면 «어른끼리 이웃하지 않게»로 거꾸로 읽어도 답이 같다.
        test: (a, b) =>
          (a + b > 8 && "사람이 많음") ||
          (b === a + 1 && "번갈아 서기와 같음") ||
          (a === b && "어른과 어린이를 바꿔 읽어도 같음"),
        twin: (a, b) => [`${a},${b}`, ...ans("gaps-not-adjacent")(a, b, 1)],
        // 번갈아 서기와 같은 조건 · 어른과 어린이가 같은 수인 조건을 빼면 공개분과 겹치지 않는 조건이 하나 남는다.
        count: 1,
      }),
      "rank-in-increasing-order": more<[number, number]>({
        domain: "1부터 n(4~5)까지의 숫자를 한 번씩 쓴 수",
        when: "갈래가 «네 자리 / 다섯 자리»뿐이어서 n은 5 이하이다. 맨 앞 자리가 1인 수는 셈이 짧아 뺀다.",
        branch: "네 자리 / 다섯 자리",
        load: "다섯 자리 이하",
        each: () =>
          [4, 5].flatMap((n) => perms(n).map((x): [number, number] => [n, x])),
        test: (n, x) => `${x}`[0] === "1" && "맨 앞이 1",
        twin: (n, x) => [`${n},${x}`, ...ans("rank-in-increasing-order")(n, x)],
        count: 5,
      }),
      "ends-from-group": more<[number, number]>({
        domain: "남학생 a는 1~6, 여학생 b는 2~5, 합 8 이하",
        when: "공개한 판과 같다.",
        branch: "여학생이 모두 양 끝에 / 여학생 일부만 양 끝에",
        load: "사람 여덟 명 이하",
        each: () => grid(span(1, 6), span(2, 5)),
        test: (a, b) => a + b > 8 && "사람이 많음",
        twin: (a, b) => [`${a},${b}`, ...ans("ends-from-group")(a, b)],
        count: 5,
      }),
      "at-least-one-end": more<[number, number]>({
        domain: "소설책 a, 시집 b는 2~6, 합 8 이하",
        when: "공개한 판과 같다.",
        branch: "소설책이 더 많음 / 많지 않음",
        load: "책 여덟 권 이하",
        each: () => grid(span(2, 6), span(2, 6)),
        test: (a, b) =>
          (a + b > 8 && "책이 많음") ||
          (!S("at-least-one-end").make(a, b) && "만들 수 없음"),
        twin: (a, b) => [`${a},${b}`, ...ans("at-least-one-end")(a, b)],
        audit: (a, b) => {
          const item = S("at-least-one-end").make(a, b);
          return rowFault(item) || endFinals(item, a, b);
        },
        // 검토(HC10302 64 ~ 68): 양 끝이 (시집, 시집) · (시집, 소설책) · (소설책, 시집)인 세 경우를 더하는 맞는 풀이를 두
        // 기준에 짝지어 넣는다. 기준 2의 흔한 오류 «양 끝이 모두 시집인 경우만 셈»은 그 풀이의 첫 몫과 같아 잘못 깎일 수
        // 있으므로 «빼는 경우를 바꿔 잡음»으로 바꾼다.
        patch: (item, a, b) => {
          const mid = fact(a + b - 2);
          const all = fact(a + b);
          const both = P(b, 2) * mid;
          const side = a * b * mid;
          const v = all - P(a, 2) * mid;
          const x = mend(
            item,
            2,
            2,
            (t) =>
              `${t} 또는 양 끝이 모두 시집인 경우를 $${P(b, 2)}\\times ${mid}=${both}$가지로 바르게 세었다.`,
          );
          const y = mend(
            x,
            3,
            2,
            (t) =>
              `${t} 또는 양 끝이 (시집, 시집)인 $${both}$가지, (시집, 소설책)인 $${timesT([b, a, mid])}=${side}$가지, (소설책, 시집)인 $${side}$가지는 서로 겹치지 않으므로 $${both}+${side}+${side}=${v}$이다.`,
          );
          return mend(
            y,
            3,
            3,
            `양 끝이 모두 소설책인 경우 대신 양 끝이 모두 시집인 경우를 빼어 $${all}-${both}=${all - both}$로 구했다.`,
            all - both,
          );
        },
        count: 5,
      }),
      "twins-stand-together": more<[number, number]>({
        domain: "쌍둥이 k쌍(2~4), 다른 학생 m(0~4), 2k+m은 8 이하",
        when: "공개한 판과 같다.",
        branch: "쌍둥이만 섬 / 쌍둥이가 아닌 학생이 있음",
        load: "학생 여덟 명 이하",
        each: () => grid(span(2, 4), span(0, 4)),
        test: (k, m) => 2 * k + m > 8 && "학생이 많음",
        twin: (k, m) => [`${k},${m}`, ...ans("twins-stand-together")(k, m)],
        audit: fault("twins-stand-together"),
        // 늘리지 않는다: 학생 여덟 명 이하에서 남는 조건((2, 3) · (2, 4) · (3, 2))이 모두 «쌍둥이가 아닌 학생이
        // 있음» 갈래인데 공개한 판이 그 갈래를 셋 써서 갈래 절반 상한에 걸린다.
        count: 0,
      }),
      "two-place-restrictions": more<[number, 0 | 1, At]>({
        domain: "사람 n은 4~7, 발문 틀 둘",
        when: "공개한 판과 같다.",
        branch: "A, B가 한 끝씩 안 됨 / B는 양 끝 모두 안 됨",
        load: "사람 일곱 명 이하",
        each: () => grid(span(4, 7), [0, 1] as (0 | 1)[], AT),
        twin: (n, form) => [
          `${n},${form}`,
          ...ans("two-place-restrictions")(n, form, 1),
        ],
        // 남은 조건이 셋(4명 · 5명 · 7명의 다른 틀)이다.
        count: 3,
      }),
      "adjacent-and-separated-pairs": more<[number, 0 | 1, At]>({
        domain: "카드 n은 5~8, 발문 틀 둘",
        when: "공개한 판과 같다.",
        branch:
          "한 쌍은 이웃하고 한 쌍은 이웃하지 않음 / 두 쌍 모두 이웃하지 않음",
        load: "카드 여덟 장 이하",
        each: () => grid(span(5, 8), [0, 1] as (0 | 1)[], AT),
        twin: (n, form) => [
          `${n},${form}`,
          ...ans("adjacent-and-separated-pairs")(n, form, 1),
        ],
        count: 3,
      }),
      "kth-number-with-zero": more<[number, number, number]>({
        domain: "숫자 0부터 n(3~6)까지, r자리(3~n+1), k번째(10~200)",
        when: "k번째 수가 있다.",
        branch: "카드를 모두 씀 / 일부만 씀",
        load: "k는 200 이하",
        each: () => grid(span(3, 6), span(3, 7), span(10, 200)),
        test: (n, r, k) =>
          (r > n + 1 && "자리가 많음") ||
          (!S("kth-number-with-zero").make(n, r, k) && "만들 수 없음"),
        // 검토(HC10302 85 · 86): 같은 카드 · 자리에서 답의 앞 두 자리가 같으면 풀이가 넷째 자리까지 같은 수로 이어진다.
        twin: (n, r, k) => {
          const a =
            S("kth-number-with-zero")
              .make(n, r, k)
              ?.answer.replace(/\D/g, "") ?? "";
          return [
            `${n},${r},${k}`,
            `${n},${r},lead:${a.slice(0, 2)}`,
            ...ans("kth-number-with-zero")(n, r, k),
          ];
        },
        patch: (item) => firstPlace(item),
        count: 5,
      }),
      "two-shelves-same-shelf": more<[number, number, 0 | 1]>({
        domain: "위 칸 p, 아래 칸 q는 2~6, 합 8 이하, 발문 틀 둘",
        when: "공개한 판과 같다.",
        branch: "같은 칸 / 같은 칸이되 이웃하지 않음",
        load: "책 여덟 권 이하",
        each: () => grid(span(2, 6), span(2, 6), [0, 1] as (0 | 1)[]),
        // «이웃하지 않음» 틀에서 자리가 둘인 칸은 늘 0가지여서 그 칸의 경우 나누기가 빈다.
        test: (p, q, form) =>
          (p + q > 8 && "책이 많음") ||
          (form === 1 && Math.min(p, q) < 3 && "자리가 둘인 칸") ||
          (!S("two-shelves-same-shelf").make(p, q, form) && "만들 수 없음"),
        // 두 칸을 맞바꾼 것은 세는 식이 같다.
        twin: (p, q, form) => [
          `${sorted(p, q)},${form}`,
          ...ans("two-shelves-same-shelf")(p, q, form),
        ],
        // 책 여덟 권 이하에서 두 칸 모두 자리가 셋 이상인 «이웃하지 않음» 조건이 적어 셋까지만 늘린다.
        count: 3,
      }),
      "exactly-k-between": more<[number, number]>({
        domain: "사람 n은 4~7, 사이에 서는 사람 k는 2~4",
        // 검토(HC10302 106): k=n-2이면 위 끝이 쓰이지 않아 «이웃하지 않음»과 같은 뜻이 되고 공개 38과 세는 것이 같다.
        when: "위 끝 k가 n-2보다 작아 실제로 거르는 줄이 있다.",
        branch: "경우 두 가지 / 세 가지 이상",
        load: "사람 일곱 명 이하",
        each: () => grid(span(4, 7), span(2, 4)),
        test: (n, k) => k >= n - 2 && "위 끝이 쓰이지 않음",
        twin: (n, k) => [`${n},${k}`, ...ans("exactly-k-between")(n, k)],
        audit: (n, k) => {
          const item = S("exactly-k-between").make(n, k);
          return rowFault(item) || betweenFinals(item, n, k);
        },
        // 전체에서 «이웃함»과 «사이가 k명보다 많음»을 빼는 맞는 풀이를 두 기준에 짝지어 넣는다(검토 HC10302 106).
        patch: (item, n, k) => {
          const out = span(k + 1, n - 2);
          const gapCount = (j: number) => (n - j - 1) * 2 * fact(n - 2);
          const bad = [gapCount(0), ...out.map(gapCount)];
          const v = Number(item.answer.replace(/\$/g, ""));
          const outT =
            out.length === 1
              ? `$${out[0]}$명`
              : `$${out[0]}$명부터 $${out[out.length - 1]}$명까지`;
          const x = mend(
            item,
            1,
            2,
            (t) =>
              `${t} 또는 거르는 줄을 세는 방법이면, A와 B가 이웃하는 경우 $2\\times ${fact(n - 1)}=${bad[0]}$가지와 사이에 ${outT} 서는 경우 ${out.map((j, i) => `$${n - j - 1}\\times 2\\times ${fact(n - 2)}=${bad[i + 1]}$가지`).join(", ")}를 세었다.`,
          );
          return mend(
            x,
            2,
            2,
            (t) =>
              `${t} 또는 모든 경우 $${fact(n)}$가지에서 거르는 줄을 빼어 $${[fact(n), ...bad].join("-")}=${v}$이다.`,
          );
        },
        count: 1,
      }),
      "even-numbers-with-zero": more<[number, number]>({
        domain: "숫자 0부터 n(3~7)까지, r자리(3~4)",
        when: "갈래가 «세 자리 / 네 자리»뿐이어서 r은 4 이하이다.",
        branch: "세 자리 / 네 자리",
        load: "답 1500 이하",
        each: () => grid(span(3, 7), span(3, 4)),
        test: (n, r) => r > n && "자리가 많음",
        // 검토(HC10302 104): 0이 아닌 짝수가 하나뿐이면 공개한 풀이 · 기준 2의 «일의 자리가 2 가운데 하나이면»이 어색하다.
        patch: (item) =>
          carry(
            item,
            retext(
              item,
              "일의 자리가 $2$ 가운데 하나이면",
              "일의 자리가 $2$이면",
            ),
          ),
        twin: (n, r) => [`${n},${r}`, ...ans("even-numbers-with-zero")(n, r)],
        audit: (n, r) => {
          const item = S("even-numbers-with-zero").make(n, r);
          return rowFault(item) || evenZeroFinals(item, n, r);
        },
        // 남은 조건 넷 가운데 하나는 갈래 절반 상한에 걸린다.
        count: 3,
      }),
      "numbers-greater-than-bound": more<[number, number, number, At]>({
        domain: "숫자 0부터 n(3~7)까지, r자리(3~4), 기준 수 m",
        when: "자리를 셋 이상 견주어야 한다.",
        branch: "세 자리 / 네 자리",
        load: "기준 수는 r자리",
        each: () =>
          [3, 4, 5, 6, 7].flatMap((n) =>
            [3, 4].flatMap((r) =>
              span(10 ** (r - 1), 10 ** r - 1)
                .filter((m) => m % 7 === 3)
                .flatMap((m) =>
                  AT.map((at): [number, number, number, At] => [n, r, m, at]),
                ),
            ),
          ),
        test: (n, r, m) =>
          (r > n && "자리가 많음") ||
          (!S("numbers-greater-than-bound").make(n, r, m, 1) && "만들 수 없음"),
        twin: (n, r, m) => [
          `${n},${r},${m}`,
          ...ans("numbers-greater-than-bound")(n, r, m, 1),
        ],
        count: 5,
      }),
      "officers-with-conditions": more<[number, 0 | 1, At]>({
        domain: "후보 n은 5~8, 발문 틀 둘",
        when: "공개한 판과 같다.",
        branch: "B와 C가 함께 뽑히지 않음 / B와 C 가운데 적어도 한 명",
        load: "후보 여덟 명 이하",
        each: () => grid(span(5, 8), [0, 1] as (0 | 1)[], AT),
        twin: (n, form) => [
          `${n},${form}`,
          ...ans("officers-with-conditions")(n, form, 1),
        ],
        count: 3,
      }),
      "sum-of-all-numbers": more<[number, number]>({
        domain: "숫자 1부터 n(3~6)까지, r자리(3~4)",
        when: "갈래가 «세 자리 / 네 자리»뿐이어서 r은 4 이하이다.",
        branch: "세 자리 / 네 자리",
        load: "답 10만 이하",
        each: () => grid(span(3, 6), span(3, 4)),
        test: (n, r) => r > n && "자리가 많음",
        twin: (n, r) => [`${n},${r}`, ...ans("sum-of-all-numbers")(n, r)],
        // 남은 조건이 둘(6개 중 세 자리 · 4개 중 네 자리)인데 갈래 절반 상한으로 하나만 남는다.
        count: 1,
      }),
      "boys-at-ends-girls-apart": more<[number, number]>({
        domain: "남학생 a는 3~8, 여학생 b는 2~3",
        when: "갈래가 «두 명 / 세 명»뿐이어서 b는 3 이하이다.",
        branch: "여학생이 두 명 / 세 명",
        load: "사람 아홉 명 이하",
        each: () => grid(span(3, 8), span(2, 3)),
        test: (a, b) =>
          !S("boys-at-ends-girls-apart").make(a, b) && "만들 수 없음",
        twin: (a, b) => [`${a},${b}`, ...ans("boys-at-ends-girls-apart")(a, b)],
        // 남학생 여덟 명은 공개한 검산이 받지 않고, 남는 것은 갈래 절반 상한으로 셋이다.
        count: 3,
      }),
      "multiples-of-three-distinct-digits": more<[number, 0 | 1]>({
        domain: "숫자 n은 3~8, 발문 틀 둘",
        when: "공개한 판과 같다.",
        branch: "3의 배수 / 3의 배수가 아닌 수",
        load: "숫자 여덟 개 이하",
        each: () => grid(span(3, 8), [0, 1] as (0 | 1)[]),
        twin: (n, form) => [
          `${n},${form}`,
          ...ans("multiples-of-three-distinct-digits")(n, form),
        ],
        audit: (n, form) => {
          const item = S("multiples-of-three-distinct-digits").make(n, form);
          return rowFault(item) || threeFinals(item, n, form);
        },
        count: 5,
      }),
      "car-seats-parents-drive": more<[number, 0 | 1]>({
        domain: "자녀 c는 3~6, 발문 틀 둘",
        when: "공개한 판과 같다.",
        branch: "A, B가 뒷줄에서 이웃 / 다른 줄",
        load: "자녀 여섯 명 이하",
        each: () => grid(span(3, 6), [0, 1] as (0 | 1)[]),
        twin: (c, form) => [
          `${c},${form}`,
          ...ans("car-seats-parents-drive")(c, form),
        ],
        audit: (c, form) => {
          const item = S("car-seats-parents-drive").make(c, form);
          return rowFault(item) || carFinals(item, c, form);
        },
        count: 3,
      }),
      "consecutive-cards-not-adjacent": more<[number, 0 | 1, At]>({
        domain: "카드 n은 5~8, 발문 틀 둘",
        when: "공개한 판과 같다.",
        branch:
          "두 쌍 모두 이웃하지 않음 / 한 쌍은 이웃하고 한 쌍은 이웃하지 않음",
        load: "카드 여덟 장 이하",
        each: () => grid(span(5, 8), [0, 1] as (0 | 1)[], AT),
        // 검토(HC10302 143 ④): «한 쌍은 이웃하고 한 쌍은 이웃하지 않음» 틀의 오답 «…빼어 30240-8640»은 앞의 수가
        // 무엇인지 적지 않는다. 두 수가 무엇인지와 무엇을 센 것인지를 적는다.
        patch: (item, n) => {
          const all = fact(n);
          const one = fact(n - 1);
          const both = 2 * fact(n - 2);
          const [x, y] = [all - 2 * one, 2 * one - both];
          return rewrong(
            item,
            `$1$과 $2$가 이웃하지 않고 $2$와 $3$이 이웃하는 경우를 빼어 $${x}-${y}=${x - y}$로 구했다.`,
            `$1$과 $2$가 이웃하지 않는 $${x}$가지에서 $1$과 $2$는 이웃하지 않고 $2$와 $3$은 이웃하는 $${y}$가지를 빼어, 두 쌍이 모두 이웃하지 않는 경우의 수 $${x}-${y}=${x - y}$를 답으로 썼다.`,
          );
        },
        twin: (n, form) => [
          `${n},${form}`,
          ...ans("consecutive-cards-not-adjacent")(n, form, 1),
        ],
        count: 3,
      }),
      "exactly-one-same-gender-neighbor": more<[number, number, At]>({
        domain: "남학생 a, 여학생 b는 2~6, 합 8 이하",
        when: "공개한 판과 같다.",
        branch: "묶음이 두 성별 모두 가능 / 한 성별만 가능",
        load: "사람 여덟 명 이하",
        each: () => grid(span(2, 6), span(2, 6), AT),
        test: (a, b) =>
          (a + b > 8 && "사람이 많음") ||
          (!S("exactly-one-same-gender-neighbor").make(a, b, 1) &&
            "만들 수 없음"),
        // 남학생과 여학생을 맞바꾼 것은 세는 식이 같다.
        twin: (a, b) => [
          sorted(a, b),
          ...ans("exactly-one-same-gender-neighbor")(a, b, 1),
        ],
        // 늘리지 않는다: 만들 수 있는 새 조건이 (2, 3) 하나이고 그 갈래(«한 성별만 가능»)를 공개한 판이 셋 썼다.
        count: 0,
      }),
      "kth-even-number": more<[number, number]>({
        domain: "숫자 1부터 n(4~6)까지, k번째(5~400)",
        when: "갈래가 «여섯 자리 / 다섯 자리 이하»뿐이어서 n은 6 이하이다.",
        branch: "여섯 자리 / 다섯 자리 이하",
        load: "k는 400 이하",
        each: () => grid(span(4, 6), span(5, 400)),
        test: (n, k) => !S("kth-even-number").make(n, k) && "만들 수 없음",
        // 검토(HC10302 155 ~ 159): 공개한 풀이의 «$1$번째»를 «첫째»로 쓴다.
        patch: (item) => firstPlace(item),
        twin: (n, k) => [`${n},${k}`, ...ans("kth-even-number")(n, k)],
        count: 5,
      }),
      "digit-sum-distinct-digits": more<[number, number]>({
        domain: "r자리(3~4), 각 자리의 숫자의 합 s(6~14)",
        when: "공개한 판과 같다.",
        branch: "세 자리 / 네 자리",
        load: "합 14 이하",
        each: () => grid(span(3, 4), span(6, 14)),
        test: (r, s) =>
          !S("digit-sum-distinct-digits").make(r, s) && "만들 수 없음",
        twin: (r, s) => [
          `${r},${s}`,
          ...ans("digit-sum-distinct-digits")(r, s),
        ],
        count: 5,
      }),
      "two-rows-photo": more<[number, number]>({
        domain: "사람 n은 5~8, 앞줄 p는 3 이상, 뒷줄 2 이상",
        when: "공개한 판과 같다.",
        branch: "앞줄이 더 김 / 더 길지 않음",
        load: "사람 여덟 명 이하",
        each: () => grid(span(5, 8), span(3, 6)),
        test: (n, p) => n - p < 2 && "뒷줄이 모자람",
        twin: (n, p) => [`${n},${p}`, ...ans("two-rows-photo")(n, p)],
        audit: (n, p) => {
          const item = S("two-rows-photo").make(n, p);
          return rowFault(item) || rowsFinals(item, n, p);
        },
        // 사람 여덟 명 이하에서 «앞줄이 더 김» 갈래를 공개한 판이 셋 써서 셋까지만 늘린다.
        count: 3,
      }),
      "multiples-of-four-distinct-digits": more<[number, number]>({
        domain: "숫자 0부터 n(4~8)까지, r자리(3~4)",
        when: "갈래가 «세 자리 / 네 자리»뿐이어서 r은 4 이하이다.",
        branch: "세 자리 / 네 자리",
        load: "숫자 아홉 개 이하",
        each: () => grid(span(4, 8), span(3, 4)),
        twin: (n, r) => [
          `${n},${r}`,
          ...ans("multiples-of-four-distinct-digits")(n, r),
        ],
        audit: (n, r) => {
          const item = S("multiples-of-four-distinct-digits").make(n, r);
          return rowFault(item) || fourFinals(item, n, r);
        },
        count: 5,
      }),
    }),
    XK02_PINS,
  ),
  // 마지막 채우기(`xk02fill.ts`)는 뒤에 붙인다 — 앞 유형의 고르기와 객관식 정답 자리가 바뀌지 않게.
  extra: [...xk02Extra, ...xk02More, ...xk02Fill].map(pinned(XK02_PINS)),
};
