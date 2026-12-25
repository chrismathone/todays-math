/**
 * 공통수학1 모자란 여섯 단원 보강 ⑥ 순열 HC10302 (2026-12-26).
 * 보고서 `docs/planning/tracks/reports/high-common1-six-20261226.md` 6절. 원순열 · 중복순열 · 같은 것이 있는 순열 · 확률 · 조합은 쓰지 않는다.
 *
 *   H1-122 — 0, 1, …, n 에서 서로 다른 r 개로 만든 r 자리 수 가운데 «이웃한 두 자리가 늘 홀수 하나 · 짝수 하나»인 수.
 *            맨 앞이 홀수인 꼴과 짝수인 꼴로 나누고, 짝수로 시작하는 꼴에서만 맨 앞의 0 을 뺀다.
 *            tag all: 모두 · even: 그 가운데 짝수(끝자리의 홀짝이 r 로 정해져 한 꼴만 남는다)
 *   H1-123 — 0, 1, …, n 에서 서로 다른 r 개로 만든 r 자리 수 가운데 4의 배수. 끝 두 자리가 4의 배수인 쌍을 늘어놓고
 *            «쌍에 0 이 드는가»로 나눈다(0 이 없으면 맨 앞에 0 이 올 수 없다).
 *
 * 짓지 않은 것 — 경우의 수에서 거꾸로 사람 수를 구하는 꼴은 «이름 붙은 오답»이 없어 단답형만인데, 고등 보강 경로는
 * 오답 넷을 강제한다(`assertDistractors`). 보고서 6절.
 */
import type { Candidate } from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { $, pickOne, randInt } from "../pick";
import type { HighTypeEntry } from "../types";
import {
  around,
  attach,
  iv,
  pickFour,
  rankOf,
  seededCatalog,
  type Valued,
} from "./sixKit";

/** nPr */
export function perm(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let v = 1;
  for (let i = 0; i < r; i += 1) v *= n - i;
  return v;
}
const P = (n: number, r: number) => `{}_{${n}}\\mathrm{P}_{${r}}`;

// ───────────────────────────── H1-122 ─────────────────────────────

type M122 = { n: number; r: number; ask: "all" | "even" };

export function alternatingDigitsFrom(Mx: M122): Candidate<GapBody> | null {
  const { n, r, ask } = Mx;
  if (n < 5 || n > 9 || r < 3 || r > 5) return null;
  const O = Math.ceil(n / 2); // 1, 3, …
  const E = Math.floor(n / 2) + 1; // 0, 2, …
  const hiCnt = Math.ceil(r / 2); // 홀수째 자리(1, 3, 5 번째)의 수
  const loCnt = Math.floor(r / 2);
  const A = perm(O, hiCnt) * perm(E, loCnt); // 홀수로 시작
  const B = (E - 1) * perm(E - 1, hiCnt - 1) * perm(O, loCnt); // 짝수(0 아님)로 시작
  const Bzero = perm(E, hiCnt) * perm(O, loCnt); // 0 을 안 뺀 것
  if (A === 0 || B === 0) return null;
  // 짝수인 수: 끝자리(r 번째)가 짝수 — r 이 홀수면 짝수로 시작하는 꼴만, r 이 짝수면 홀수로 시작하는 꼴만
  const evenIsB = r % 2 === 1;
  const ans = ask === "all" ? A + B : evenIsB ? B : A;
  const mistakes: Valued[] =
    ask === "all"
      ? [iv(A + Bzero), iv(A), iv(2 * A), iv(B)]
      : [iv(evenIsB ? A : B), iv(evenIsB ? Bzero : A + B), iv(A + B)];
  if (mistakes.some((x) => x[1] === ans)) return null;
  const key = `${ask}|${n},${r}`;
  const digits = `$0$, $1$, $2$, $\\cdots$, $${n}$`;
  const content = `${digits}의 ${n + 1}개의 숫자 가운데 서로 다른 ${r}개를 택해 만든 ${r}자리의 자연수 가운데, 이웃한 두 자리의 숫자가 항상 하나는 홀수이고 다른 하나는 짝수인 ${
    ask === "all" ? "수" : "짝수"
  }의 개수를 구하시오.`;
  const posHi =
    r === 3 ? "첫째 · 셋째" : r === 4 ? "첫째 · 셋째" : "첫째 · 셋째 · 다섯째";
  const posLo = r === 3 ? "둘째" : r === 4 ? "둘째 · 넷째" : "둘째 · 넷째";
  const lineA = `(i) 맨 앞이 홀수일 때 ${posHi} 자리에 홀수 ${O}개 가운데 ${hiCnt}개를, ${posLo} 자리에 짝수 ${E}개(0 포함) 가운데 ${loCnt}개를 늘어놓으므로 $${P(O, hiCnt)}\\times ${P(E, loCnt)}=${A}$`;
  const lineB = `(ii) 맨 앞이 짝수일 때 맨 앞에는 $0$이 올 수 없으므로 $${E - 1}$가지, 나머지 ${hiCnt === 2 ? "셋째" : "셋째 · 다섯째"} 자리에 남은 짝수 ${E - 1}개 가운데 ${hiCnt - 1}개, ${posLo} 자리에 홀수 ${O}개 가운데 ${loCnt}개를 늘어놓으므로 $${E - 1}\\times ${P(E - 1, hiCnt - 1)}\\times ${P(O, loCnt)}=${B}$`;
  const solution =
    ask === "all"
      ? [
          `이웃한 두 자리의 홀짝이 늘 다르므로 홀수와 짝수가 번갈아 놓인다. 맨 앞이 홀수인지 짝수인지로 나눈다. 짝수는 $0$, $2$, $\\cdots$의 ${E}개, 홀수는 ${O}개이다.`,
          lineA,
          lineB,
          `따라서 구하는 수의 개수는 $${A}+${B}=${ans}$`,
        ]
      : [
          `이웃한 두 자리의 홀짝이 늘 다르므로 홀수와 짝수가 번갈아 놓인다. 짝수는 $0$, $2$, $\\cdots$의 ${E}개, 홀수는 ${O}개이다.`,
          `${r}자리 수의 끝자리는 ${r}번째 자리이므로, 맨 앞이 홀수이면 끝자리는 ${r % 2 === 1 ? "홀수" : "짝수"}, 맨 앞이 짝수이면 끝자리는 ${r % 2 === 1 ? "짝수" : "홀수"}이다. 짝수가 되려면 맨 앞이 ${evenIsB ? "짝수" : "홀수"}여야 한다.`,
          evenIsB ? lineB.replace("(ii) ", "") : lineA.replace("(i) ", ""),
          `따라서 구하는 짝수의 개수는 $${ans}$`,
        ];
  const redo = (b: number) =>
    pickFour(
      ans,
      mistakes,
      around(ans, Math.max(1, Math.round(ans / 10)), 10),
      b,
      1,
    );
  const distractors = redo(rankOf(key));
  if (!distractors) return null;
  return attach(
    {
      key,
      tag: ask,
      body: {
        content,
        answer: $(String(ans)),
        distractors,
        solution: solution.join("\n"),
        difficulty: ask === "all" ? "심화하" : "심화중",
        facts: { n, r, A, B, form: ask === "all" ? 0 : 1 },
      },
    },
    redo,
  );
}

function h122(rng: Rng): Candidate<GapBody> | null {
  return alternatingDigitsFrom({
    n: randInt(rng, 5, 9),
    r: randInt(rng, 3, 5),
    ask: rng() < 0.5 ? "all" : "even",
  });
}

export const H122_CATALOG = seededCatalog(h122, 1221226, { all: 6, even: 6 });

// ───────────────────────────── H1-123 ─────────────────────────────

type M123 = { n: number; r: number };

export function multipleOfFourFrom(Mx: M123): Candidate<GapBody> | null {
  const { n, r } = Mx;
  if (n < 5 || n > 9 || r < 3 || r > 4) return null;
  const ends: string[] = [];
  for (let x = 0; x <= n; x += 1)
    for (let y = 0; y <= n; y += 1)
      if (x !== y && (10 * x + y) % 4 === 0) ends.push(`${x}${y}`);
  const withZero = ends.filter((e) => e.includes("0"));
  const noZero = ends.filter((e) => !e.includes("0"));
  const each0 = perm(n - 1, r - 2); // 남은 n − 1 개(0 없음)에서 r − 2 개
  const each1 = (n - 2) * perm(n - 2, r - 3); // 맨 앞은 0 과 끝의 둘을 뺀 n − 2 개
  const ans = withZero.length * each0 + noZero.length * each1;
  // 실수: 맨 앞의 0 을 안 뺌 · 0 이 든 쌍에도 0 을 뺌 · 끝자리 하나만 4의 배수(0, 4, 8)로 봄
  const lastOnly = [0, 4, 8].filter((d) => d <= n);
  const lastOnlyCount = lastOnly.reduce(
    (s, d) => s + (d === 0 ? perm(n, r - 1) : (n - 1) * perm(n - 1, r - 2)),
    0,
  );
  const mistakes: Valued[] = [
    iv(ends.length * perm(n - 1, r - 2)),
    iv(ends.length * each1),
    iv(lastOnlyCount),
  ];
  if (mistakes.some((x) => x[1] === ans)) return null;
  const key = `${n},${r}`;
  const content = `$0$, $1$, $2$, $\\cdots$, $${n}$의 ${n + 1}개의 숫자 가운데 서로 다른 ${r}개를 택해 만든 ${r}자리의 자연수 가운데 $4$의 배수의 개수를 구하시오.`;
  const list = (xs: string[]) => xs.map((x) => `$${x}$`).join(", ");
  const solution = [
    `$4$의 배수는 끝의 두 자리 수가 $4$의 배수인 수이다. 끝의 두 자리(서로 다른 두 숫자)가 될 수 있는 것은`,
    `$0$이 들어 있는 것: ${list(withZero)}의 $${withZero.length}$개, $0$이 들어 있지 않은 것: ${list(noZero)}의 $${noZero.length}$개`,
    `(i) 끝의 두 자리에 $0$이 들어 있으면 나머지 ${r - 2}자리에는 남은 숫자 ${n - 1}개(모두 $0$이 아님)를 늘어놓으므로 각각 $${P(n - 1, r - 2)}=${each0}$가지`,
    r === 3
      ? `(ii) 끝의 두 자리에 $0$이 없으면 맨 앞자리에는 $0$과 끝의 두 숫자를 뺀 $${n - 2}$가지`
      : `(ii) 끝의 두 자리에 $0$이 없으면 맨 앞자리에는 $0$과 끝의 두 숫자를 뺀 $${n - 2}$가지, 남은 한 자리에는 남은 숫자 ${n - 2}개 가운데 하나이므로 각각 $${n - 2}\\times ${n - 2}=${each1}$가지`,
    `따라서 구하는 개수는 $${withZero.length}\\times ${each0}+${noZero.length}\\times ${each1}=${ans}$`,
  ];
  const redo = (b: number) =>
    pickFour(
      ans,
      mistakes,
      around(ans, Math.max(2, Math.round(ans / 12)), 10),
      b,
      1,
    );
  const distractors = redo(rankOf(key));
  if (!distractors) return null;
  return attach(
    {
      key,
      tag: "four",
      body: {
        content,
        answer: $(String(ans)),
        distractors,
        solution: solution.join("\n"),
        difficulty: "심화하",
        facts: { n, r, ends: ends.length, zeroEnds: withZero.length },
      },
    },
    redo,
  );
}

function h123(rng: Rng): Candidate<GapBody> | null {
  return multipleOfFourFrom({ n: randInt(rng, 5, 9), r: pickOne(rng, [3, 4]) });
}

export const H123_CATALOG = seededCatalog(h123, 1231226, { four: 6 });

export const GAP2_SIX_6: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "순열",
    "H1-122",
    "이웃한 두 자리의 홀짝이 번갈아 놓이는 0이 든 숫자 카드의 수",
    H122_CATALOG.pick,
  ),
  gapEntry(
    "공통수학1",
    "순열",
    "H1-123",
    "0이 든 숫자 카드로 만든 수 가운데 4의 배수",
    H123_CATALOG.pick,
  ),
];
