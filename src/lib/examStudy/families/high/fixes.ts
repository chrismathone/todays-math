/**
 * 공개한 유형의 글 고침(2026-12-24 — `docs/planning/tracks/reports/high-common1-published-fixes-20261224.md`).
 *
 * 공개한 차시 파일(`common1/p01.ts` …)은 확장 판(`x01.ts` …)이 같은 풀이 함수를 쓰므로 고치지 않고, 공개한 판을
 * 만들 때만(`highItemFamilies`) 이 층을 덧씌운다. 고침은 발문의 조건값(자리)과 정답을 바꾸지 않는다 — 바꾸면 던진다.
 * 고친 문항은 글 지문이 얼린 것(`published.json`)과 달라져 새 외부 ID를 받고(`family.ts` · `adoptHigh.ts`), 옛 행은
 * 운영에 그대로 남아 출제에서만 빠진다(`scripts/qa/high-items/adoption/swap.ts`).
 */
import { stableStringify } from "../../identity";
import { answerKey, eq } from "./check";
import { place } from "./common1/kit";
import { x05 } from "./common1/x05";
// 공개한 판이 낸 글은 늘린 판의 x06 과 따로 얼렸다(`x06published.ts`).
import { x06 } from "./common1/x06published";
import { aim, amend, rewrong, retext } from "./more";
import {
  fitJosa,
  type Checked,
  type HighCase,
  type HighExpansion,
  type HighSpec,
  type Marked,
  type Wrong,
} from "./spec";

type Fix = {
  /** 고친 까닭 한 줄(보고서의 표에 옮긴다) */
  why: string;
  /** 발문 틀의 «+@»에 음수가 오면 «+»를 지운다(`template`의 `signed`). */
  signed?: boolean;
  /** 풀이 함수가 만든 문항의 글을 고친다. 조건값 · 정답 · 발문 틀의 차례는 그대로여야 한다. */
  make?: (item: HighCase, ...args: readonly unknown[]) => HighCase;
  /** 채점 줄을 더하거나 합쳤을 때, 검산이 내는 채점 줄마다의 중간값을 맞춘다. */
  check?: (checked: Checked) => Checked;
};
/** 조건값의 꼴을 적는 껍데기(`spec`과 같은 쓰임) */
const fix = <A extends readonly unknown[] = readonly unknown[]>(
  f: Omit<Fix, "make"> & { make?: (item: HighCase, ...args: A) => HighCase },
): Fix => f as unknown as Fix;

const marked = (line: HighCase["steps"][number]): Marked => {
  if (typeof line === "string") throw Error("채점 줄이 아닙니다.");
  return line;
};
const text = (line: HighCase["steps"][number]): string => {
  if (typeof line !== "string") throw Error("채점 줄입니다.");
  return line;
};

/* ── HC10206 real-cube-of-imaginary-root ─────────────────────────────── */

/**
 * 공개한 판은 오답이 모자라면 정답 옆의 수(±1 ~ ±4)를 채우고 그 까닭을 마지막 실수(«음수인 값만 답으로 보았다»)로
 * 되풀이했다. 그 수는 그 실수의 값이 아니다. 실제로 그렇게 풀었을 때의 값으로 바꾼다. 발문은 b+ma=c, b=a²이다.
 */
function cubeWrong(u: number, v: number, less: number): Wrong[] {
  const [m, c] = [-u - v, -u * v];
  const as = [u, v].filter((x) => x);
  const sum = as.reduce((x, y) => x + y, 0);
  /** b=a²/k로 잘못 놓으면 a²+kma-kc=0. 실근이 있으면 그 합 -km(0인 근은 허근이 아니어서 뺀다). */
  const slipped = (k: number): number | undefined =>
    (k * m) ** 2 + 4 * k * c >= 0 ? -k * m : undefined;
  const two = as.length > 1;
  const all: [number | undefined, string][] = [
    [-sum, "인수분해한 뒤 근의 부호를 바꾸지 않았다."],
    ...(two
      ? ([
          [Math.abs(u) + Math.abs(v), "두 값의 절댓값을 더했다."],
          [Math.max(u, v), "양수인 값만 답으로 보았다."],
          [Math.min(u, v), "음수인 값만 답으로 보았다."],
          [u * v, "두 값의 합 대신 곱을 구했다."],
        ] as [number, string][])
      : []),
    [
      slipped(2),
      "$z^3$을 전개할 때 허수부분의 계수 $3$을 빠뜨려 $q^2=p^2$으로 놓았다.",
    ],
    [slipped(3), "$z^3$의 허수부분 대신 실수부분을 $0$으로 놓아 $p^2=3q^2$으로 놓았다."],
    [slipped(4), "$b=p^2+q^2$에서 $q^2$을 빠뜨렸다."],
    [as.reduce((t, a) => t + a * a, 0), "$a$ 대신 $b$의 값을 더했다."],
    [as.reduce((t, a) => t + a ** 3, 0), "$a$ 대신 $z^3$의 값을 더했다."],
  ];
  const seen = new Set<number>([sum]);
  const once = all.filter(
    (w): w is [number, string] =>
      w[0] !== undefined && !seen.has(w[0]) && Boolean(seen.add(w[0])),
  );
  return place(
    once.filter(([w]) => w < sum),
    once.filter(([w]) => w > sum),
    less,
  );
}

/* ── 확장 판의 고침을 공개한 판에도 ───────────────────────────────────── */

/**
 * HC10105 · HC10106 의 확장 판(`x05.ts` · `x06.ts`)은 공개한 풀이 함수의 글의 흠(실제 잘못의 값이 아닌 오답 설명,
 * 차수로 지울 수 있는 보기, 뒤 차시의 대안, 답이 맞을 수 있는 «쓰지 않았다» 오류)을 `patch` · `wrong`으로 고쳤다
 * (`high-common1-expand-b-20261223.md` §1 · §3). 같은 고침을 같은 차례(`amend`)로 공개한 판에 쓴다. 고친 글이
 * 공개한 글과 같은 문항은 글 지문이 같아 그대로 남는다.
 */
function fromExpansion(
  x: HighExpansion,
  why: Readonly<Record<string, string>>,
): Record<string, Fix> {
  const out: Record<string, Fix> = {};
  for (const [key, m] of Object.entries(x.more)) {
    if (!m.patch && !m.wrong) continue;
    out[key] = {
      why: why[key] ?? `확장 판(${x.lesson})의 같은 유형 고침`,
      make: amend(m),
    };
  }
  return out;
}

/* ── 분모가 1인 분수 ───────────────────────────────────────────────────── */

/**
 * 복소수의 나눗셈(`kit.ts`의 `quotient`)과 거듭제곱의 값이 분모가 1인 분수(«$=\dfrac{-2-i}{1}=-2-i$»)를 낸다.
 * 다른 차시의 공개 글이 바뀌지 않도록 `kit.ts`는 고치지 않고, 공개 6,750문항 전수(`scan.ts`의 «분모 1»)에서 찾은
 * 두 유형만 등식 가운데의 그 분수를 지운다.
 */
const ONE_OVER = /=\\dfrac\{[^{}]+\}\{1\}=/g;
const DENOMINATOR_ONE = "해설에 분모가 $1$인 분수(«$\\dfrac{-2-i}{1}$» · «$\\dfrac{6}{1}$»)가 찍혔다.";

/* ── 고침 목록 ───────────────────────────────────────────────────────── */

export const PUBLISHED_FIXES: Readonly<Record<string, Readonly<Record<string, Fix>>>> = {
  HC10105: fromExpansion(x05, {}),
  HC10106: fromExpansion(x06, {}),
  HC10101: {
    "only-one-multiplier": {
      why: "발문의 «$kA+@B$»에 음수가 들어가 «$kA+-6B$»로 찍혔다.",
      signed: true,
    },
    "total-is-constant": {
      why: "풀이에 «$(a)x^2$»처럼 문자 하나를 괄호로 싼 식이 찍혔다.",
      make: (item: HighCase) => retext(item, "(a)x^2", "ax^2"),
    },
    "expressible-parameter": {
      why: "채점 기준의 대안에 «$n=0-m$»이 찍혔다.",
      make: (item: HighCase) => retext(item, "$n=0-m$", "$n=-m$"),
    },
  },
  HC10102: {
    "four-linear-pair-sum": {
      why: "오답 «$a$가 들지 않은 곱의 합에 $a$를 더한 값»의 설명이 «$a$를 다른 한 상수항과만 곱했다»여서 그 값에 이르지 않았다(공개-91).",
      make: (item: HighCase) =>
        rewrong(
          item,
          "$a$를 다른 한 상수항과만 곱했다.",
          "$a$와 다른 상수항의 합을 곱하지 않고 $a$만 더했다.",
        ),
    },
  },
  HC10103: {
    "volume-of-cut-cube": fix<[string, string]>({
      why: "작은 모서리가 $x$이면 채점 기준의 대안에 «$(x)^2$»이 찍혔고, 둘째 기준의 오류 «상수항의 부호를 잘못 정하였다»는 $x^3$에 상수항이 없어 일어날 수 없었다.",
      make: (item, _s, t) =>
        t !== "x"
          ? item
          : // 둘째 검토: 모서리가 x 이면 «세제곱으로 나타내었다»(부분)가 곧 만점이고, 셋째 기준의 오류 «뒤의 식의 첫째
            // 항의 부호만 바꾸었다»는 항이 하나뿐인 x³ 이라 정답에 이른다.
            retext(
              retext(
                retext(
                  retext(item, "$(x)^2$", "$x^2$"),
                  "상수항의 부호를 잘못 정하였다.",
                  "세제곱을 제곱으로 계산하였다.",
                ),
                "작은 정육면체의 부피를 세제곱으로 나타내었다.",
                "작은 정육면체의 부피가 한 모서리의 길이를 세 번 곱한 것임을 말로만 썼다.",
              ),
              "뒤의 식의 첫째 항의 부호만 바꾸었다.",
              "작은 정육면체의 부피를 빼지 않고 더하였다.",
            ),
    }),
  },
  HC10111: {
    "match-the-three-letter-formula": {
      why: "$b=y$이면 풀이와 채점 기준에 «$y^3=(y)^3$»이 찍혔다.",
      make: (item: HighCase) =>
        retext(item, "$y^3=(y)^3$, ", "$y^3$은 $y$의 세제곱이고 "),
    },
  },
  HC10201: {
    "real-pure-never-zero": {
      why: "발문이 «$z=0$이 되는 실수 $k$가 없는 이유»를 묻는데 그 이유를 보는 채점 기준이 없었다.",
      make: (item: HighCase) => {
        const s = item.steps;
        if (s.length !== 5) throw Error("real-pure-never-zero 풀이의 줄 수");
        return {
          ...item,
          steps: [
            s[0]!,
            s[1]!,
            s[2]!,
            s[3]!,
            [
              text(s[4]),
              "$z=0$이려면 실수부분과 허수부분이 모두 $0$이어야 함을 썼다.",
              "실수부분과 허수부분을 $0$으로 놓은 두 식을 연립하여 만족하는 $k$가 없음을 보여도 된다.",
              "실수부분과 허수부분 가운데 하나만 $0$이 되어도 $z=0$이라고 하였다.",
            ],
          ],
        };
      },
      // 더한 기준(넷째 줄)의 중간값은 두 부분이 0이 되는 k의 값 둘이다.
      check: (c) => ({
        ...c,
        facts: [...c.facts, [c.facts[1]![0]!, c.facts[0]![0]!]],
      }),
    },
    "why-real-is-needed": {
      why: "발문이 수호의 말이 «항상 옳은 것은 아님을 설명»하라는데 첫 기준은 $x$의 값만 보고, 그 값이 반례인 까닭은 채점하지 않았다.",
      make: (item: HighCase) => {
        const s = item.steps;
        if (s.length !== 6) throw Error("why-real-is-needed 풀이의 줄 수");
        const first = marked(s[1]);
        return {
          ...item,
          steps: [
            s[0]!,
            [
              `${first[0]} ${text(s[2])}`,
              "주어진 $y$의 값을 대입하여 $x$의 값을 구하였으나 수호의 말과 다름을 밝히지 않았다.",
              // 2026-12-24 검토: 옛 대안(값을 넣어 등식이 성립함만 보이기)이 남으면 다름을 밝히지 않고도 만점이다.
              `${first[2]} 이때 $x$, $y$가 수호가 말한 값과 다름을 밝힌다.`,
              first[3],
            ],
            ...s.slice(3),
          ],
        };
      },
    },
  },
  HC10203: {
    "system-after-taking-conjugate": {
      why: DENOMINATOR_ONE,
      make: (item: HighCase) => retext(item, ONE_OVER, "="),
    },
  },
  HC10204: {
    "power-in-denominator": {
      why: DENOMINATOR_ONE,
      make: (item: HighCase) => {
        const out = retext(item, ONE_OVER, "=");
        if (JSON.stringify(out) === JSON.stringify(item)) return item;
        // 둘째 검토: 가운데의 분모 1 을 지우면 «분모가 실수이므로»와 결과가 바로 이어지지 않는다. 까닭을 값으로 쓴다.
        const from = /분모가 실수이므로 \$\\dfrac\{([^{}]+)\}\{i\^\{(\d+)\}\}=/;
        const step = out.steps.find((l) => typeof l === "string" && from.test(l));
        const [, n, e] = (typeof step === "string" && step.match(from)) || [];
        if (!n || !e) throw Error("power-in-denominator: 분모의 줄");
        return retext(out, from, `$i^{${e}}=1$이므로 $\\dfrac{${n}}{i^{${e}}}=`);
      },
    },
  },
  HC10206: {
    "prove-conjugate-is-root": {
      why: "증명하라는 발문에 증명을 보는 채점 기준이 없어 증명 없이 만점이었고, 첫 기준의 부분 점수(«실수 계수라는 조건을 썼다»)가 증명의 일을 다시 셌으며, 대안(«한 근만 대입»)은 «이를 이용하여»를 따르지 않았다.",
      make: (item: HighCase) => {
        const s = item.steps;
        if (s.length !== 6) throw Error("prove-conjugate-is-root 풀이의 줄 수");
        const use = marked(s[3]);
        return {
          ...item,
          steps: [
            s[0]!,
            [
              `${text(s[1])} ${text(s[2])}`,
              "양변의 켤레복소수를 구하였다.",
              "$z$가 실수이면 $\\overline{z}=z$이고, 허수이면 근의 공식으로 두 근이 서로 켤레복소수임을 보여도 된다.",
              "$a$, $b$, $c$가 실수라는 조건을 쓰지 않고 $\\overline{az^2}=a(\\overline{z})^2$로 바꾸었다.",
            ],
            [
              use[0],
              "다른 한 근이 $\\overline{z}$임을 썼다.",
              "증명한 사실에 $a=1$, $b=m$, $c=n$을 넣어 적용해도 된다.",
              "$m$, $n$이 실수라는 조건을 쓰지 않고 $\\overline{z}$를 근으로 썼다.",
            ],
            s[4]!,
            s[5]!,
          ],
        };
      },
      // 더한 증명 기준(첫 기준)의 중간값은 켤레복소수를 대입한 식의 값 0이다.
      check: (c) => ({
        ...c,
        facts: [[eq("a(\\overline{z})^2+b\\overline{z}+c", 0)], ...c.facts],
      }),
    },
    "real-cube-of-imaginary-root": fix<[number, number, number]>({
      why: "모자란 오답을 정답 옆의 수로 채우고 까닭을 «음수인 값만 답으로 보았다»로 되풀이했다 — 그 수는 그 잘못의 값이 아니다.",
      make: (item, u, v, less) => ({ ...item, wrong: cubeWrong(u, v, less) }),
    }),
  },
};

/** 고침이 있지만 그 조건에서는 쓰지 못해 그대로 둔 문항(`유형 조건` → 까닭). 보고서가 읽는다. */
export const FIX_SKIPS = new Map<string, string>();

/** `family.ts`의 `pickWrong`처럼 정답과 다른 첫 오답 넷 */
function chosen(item: HighCase): Wrong[] {
  const keyOf = (v: Wrong[0]) =>
    answerKey(
      fitJosa(
        typeof v === "number" || !/[$가-힣ㄱ-ㅎ]/.test(v) ? `$${v}$` : v,
      ),
    );
  const seen = new Set([answerKey(fitJosa(item.answer))]);
  const out: Wrong[] = [];
  for (const w of item.wrong ?? []) {
    const k = keyOf(w[0]);
    if (seen.has(k) || out.length === 4) continue;
    seen.add(k);
    out.push(w);
  }
  return out;
}
const num = (v: unknown): number | null => {
  const t = String(v).replace(/\$/g, "").trim();
  return /^-?\d+$/.test(t) ? Number(t) : null;
};
/** 보기가 모두 정수이면 정답보다 작은 보기의 수, 아니면 null(그때 정답의 자리는 오답과 상관이 없다) */
function belowOf(item: HighCase): number | null {
  const right = num(item.answer);
  const four = chosen(item).map(([v]) => num(v));
  if (item.roots || right === null || four.some((v) => v === null)) return null;
  return four.filter((v) => v! < right).length;
}

/**
 * 공개한 유형에 고침을 덧씌운다. 고침이 조건값 · 정답 · 발문 틀의 차례 · 그림을 바꾸면 던진다.
 * 고침이 없는 유형은 그대로 돌려준다.
 */
export function fixPublished(lesson: string, s: HighSpec): HighSpec {
  const fix = PUBLISHED_FIXES[lesson]?.[s.key];
  if (!fix) return s;
  const make = fix.make;
  return {
    ...s,
    ...(fix.signed && { signed: true }),
    ...(make && {
      make(...args: readonly unknown[]) {
        const item = s.make(...args);
        let fixed = make(item, ...args);
        if (
          stableStringify([item.slots, item.answer, item.form ?? 0, item.branch]) !==
            stableStringify([fixed.slots, fixed.answer, fixed.form ?? 0, fixed.branch]) ||
          stableStringify(item.figure ?? null) !== stableStringify(fixed.figure ?? null)
        )
          throw Error(`${lesson} ${s.key} 고침이 조건값이나 정답을 바꾸었습니다.`);
        if (s.format !== "객관식") return fixed;
        const skip = (why: string) => {
          FIX_SKIPS.set(`${lesson}/${s.key} ${stableStringify(args)}`, why);
          return item;
        };
        // 확장 판의 고침은 그 판의 조건(`more.test`)에서 오답 넷이 남도록 지어졌다. 공개한 조건에서 모자라면 그
        // 문항은 고치지 않는다(보고서의 «하지 않은 것»).
        if (chosen(fixed).length < 4) return skip("고친 오답이 넷이 되지 않는다");
        // 수 보기는 작은 것부터 놓여 정답의 번호가 «정답보다 작은 보기의 수»로 정해진다. 공개한 번호를 지킨다.
        const below = belowOf(item);
        if (below !== null && belowOf(fixed) !== below) {
          fixed = aim(fixed, below);
          if (belowOf(fixed) !== below) return skip("고친 오답으로는 정답의 번호를 지킬 수 없다");
        }
        return fixed;
      },
    }),
    ...(fix.check && {
      check: (...a: Parameters<HighSpec["check"]>) => fix.check!(s.check(...a)),
    }),
  };
}
