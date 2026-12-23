/**
 * HC10208 이차방정식의 판별식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c08a.ts` · `c08b.ts`는 고치지 않는다. 판별식은 b²으로만 b를 보므로, 답이 판별식의 부호나 경계만으로
 * 정해지는 유형은 b의 부호를 바꾼 발문이 같은 답을 낸다(발문 변조 시험이 «변조를 통과시킴»으로 막는다). 그래서
 * 답에 근 자체가 들어가 b의 부호가 답을 바꾸는 유형만 늘린다. 늘리지 않는 유형과 까닭은 보고서
 * (`high-common1-expand-g-20261224.md`)의 HC10208 절에 적었다.
 */
import { E, coef, eq, int, n, need, range, res } from "../../check";
import { P, sgn } from "../../mp";
import { more, spec, type HighExpansion, type HighSpec } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { factored } from "../equations/kit";
import { PRE } from "./kit";

/* ── 새 구조: 중근을 갖게 하는 k가 둘일 때의 큰 중근 ── */
/** x²-2kx+(qk+p)=0. D/4=k²-qk-p=(k-k1)(k-k2)이고 k마다 중근은 k이다. */
const kTerm = (q: number, p: number) =>
  `${q === 1 ? "+" : q === -1 ? "-" : sgn(q)}k${sgn(p)}`;
const largerDoubleRoot: HighSpec = spec({
  key: "larger-of-two-double-roots",
  format: "단답형",
  difficulty: "응용",
  title: "중근을 갖게 하는 상수가 둘일 때 두 중근 가운데 큰 것",
  ability: "reasoning",
  plan: "판별식을 0으로 두어 k에 대한 이차방정식을 풀고, k의 값마다 방정식을 완전제곱식으로 고쳐 중근을 구한다.",
  why: "판별식의 조건에서 k가 둘 나오고, k마다 중근이 달라서 두 경우를 모두 풀어 견주어야 한다.",
  concepts: [1, 3],
  pre: [PRE.double, PRE.linear],
  prompt:
    "$x$에 대한 이차방정식 $x^2-2kx@=0$이 중근을 갖도록 하는 실수 $k$의 값은 두 개이다. 이때 생기는 두 중근 가운데 큰 것을 구하시오.",
  args: [],
  more: {
    domain:
      "중근을 갖게 하는 두 k의 값 k1<k2는 ±1~9, 상수항 qk+p에서 q=k1+k2, p=-k1k2",
    when: "q≠0(두 k가 부호만 다르면 큰 중근이 |k1|이어서 일차항의 부호를 바꾸어도 답이 같다). |p|는 40 이하.",
    branch: "두 k의 부호가 같음 / 다름",
    load: "|p| 40 이하",
    each: () =>
      spread(
        grid(nonzero(9), nonzero(9)).filter(([a, b]) => a < b),
        "x08-larger-double",
      ),
    test: (k1: number, k2: number) =>
      (k1 + k2 === 0 && "두 k가 부호만 다름") ||
      (Math.abs(k1 * k2) > 40 && "상수항이 큼"),
    // x를 -x로 바꾸면 두 k의 부호가 바뀐다(묻는 것은 큰 중근이라 답은 바뀌나 판단은 같다).
    twin: (k1: number, k2: number) =>
      [`${k1}|${k2}`, `${-k2}|${-k1}`].sort()[0],
    same: (k1: number, k2: number) => [
      `h8:dbl2:${[`${k1}|${k2}`, `${-k2}|${-k1}`].sort()[0]}`,
    ],
    // 갈래마다 절반 이하 · 같은 답 삼분의 일 이하를 지키면 넷이다.
    count: 4,
  },
  make(k1: number, k2: number) {
    const [q, p] = [k1 + k2, -k1 * k2];
    const K = P.coef([1, -q, -p], "k").tex;
    const one = (k: number) =>
      `$k=${k}$이면 주어진 방정식은 $${P.coef([1, -2 * k, k * k]).tex}=0$, 곧 $${factored(k, k)}=0$이므로 중근은 $${k}$이다.`;
    return {
      branch: k1 * k2 > 0 ? "두 k의 부호가 같음" : "두 k의 부호가 다름",
      slots: [kTerm(q, p)],
      answer: `$${k2}$`,
      steps: [
        `중근을 가지려면 판별식 $D$가 $0$이어야 한다. $D=(-2k)^2-4(${P.coef([q, p], "k").tex})=4(${K})$이다.`,
        `$${K}=0$에서 $${factored(k1, k2, "k")}=0$이므로 $k=${k1}$ 또는 $k=${k2}$이다.`,
        `${one(k1)} 또 ${one(k2)}`,
        `따라서 두 중근 가운데 큰 것은 $${k2}$이다.`,
      ],
    };
  },
  check([slot]) {
    // 상수항 qk+p를 읽고, 정수 k를 하나씩 넣어 D/4=k²-(qk+p)가 0인 것을 모은다. 그때 중근은 x=k이다.
    const c = E(`0${slot}`);
    const [q, p] = [int(coef(c, "k", 1)), int(coef(c, "k", 0))];
    const ks = range(-40, 40).filter((k) => k * k - (q * k + p) === 0);
    need(ks.length === 2);
    return res(
      n(Math.max(...ks)),
      ks.map((k) => eq("k", n(k))),
    );
  },
});

export const x08: HighExpansion = {
  lesson: "HC10208",
  same: {},
  more: {
    /* ── 기본 ── */
    "constant-plus-double-root": more<[number, number]>({
      domain: "ax²-2arx+k=0에서 a는 1~5, 중근 r은 ±1~8",
      when: "k=ar²이 100 이하. 답 k+r이 0이 아니다.",
      branch: "이차항의 계수가 1 / 1이 아님",
      load: "k 100 이하",
      each: () => spread(grid(span(1, 5), nonzero(8)), "x08-double-root"),
      test: (a, r) =>
        (a * r * r > 100 && "k가 큼") || (a * r * r + r === 0 && "답이 0"),
      // 중근 r과 이차항의 계수 a가 문항의 수다. x를 -x로 바꾸면 r의 부호만 바뀐다(판단이 같다).
      twin: (a, r) => `${a}|${Math.abs(r)}`,
      same: (a, r) => [`h8:double:${a}|${Math.abs(r)}`],
      // 갈래(이차항의 계수가 1인가)마다 절반 이하를 지키면 셋이다.
      count: 3,
    }),
  },
  extra: [largerDoubleRoot],
};
