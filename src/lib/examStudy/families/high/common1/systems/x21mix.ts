/**
 * HC10221 인수분해가 되지 않는 연립이차방정식 — 확장 판 x1 의 «통합 유형» 시범(앞 차시의 판단과 이 차시의 판단을
 * 함께 써야 풀리는 유형). 공개한 문항 · 늘린 문항 · 새 구조는 바꾸지 않는다.
 *
 * 유형마다 맞물리는 앞 차시와 판단(후보 표와 버린 까닭은 보고서 `high-common1-integrate-o-20261224.md`):
 * - 켤레인 허근(HC10203 · HC10208): x+y, xy로 바꾼 두 경우 가운데 판별식이 음수인 경우를 고르고, 두 허근이 서로
 *   켤레임을 써서 허수부분을 구한다.
 *
 * 뒤 차시의 도구(부정방정식, 이차부등식의 풀이, 도형의 방정식)는 해설 · 다른 풀이 · 오답 설명 어디에도 쓰지 않는다.
 * 원과 직선이라는 말, 연립부등식은 쓰지 않는다.
 */
import { eq, n, need, plus, rat, res, times, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { isReal } from "../equations/check";
import { grid, nonzero, span, spread } from "../grid";
import { ratOf, side, solveSystem } from "./check";
import { SYSTEM, factorT, ft, sgn, times1, xy } from "./kit";
import { DISC, SUBST } from "./s19a";
import { SUM_PRODUCT } from "./s21a";
import { systemKey } from "./xkit";

type N = number;
const pick = <T>(list: readonly T[], salt: string, cap = 3000): T[] =>
  spread(list, salt).slice(0, cap);
/** 열쇠를 구하다 던지면 «!»로 시작하는 열쇠(고르지 않는다) */
export const keys =
  <A extends unknown[]>(f: (...a: A) => string[]) =>
  (...a: A) => {
    try {
      return f(...a);
    } catch (err) {
      return [`!${(err as Error).message}`];
    }
  };
export const par = (v: N) => (v < 0 ? `(${v})` : `${v}`);
/** 뒤에 붙는 항 `+3u`, `-u`(0이면 없음) */
export const tm = (c: N, body: string) =>
  c === 0 ? "" : `${c > 0 ? "+" : "-"}${times1(Math.abs(c), body)}`;
const minusOf = (a: Sum, b: Sum) => plus(a, times(b, n(-1)));
/** 켤레복소수: 허수단위 i의 홀수 차 항의 부호를 바꾼다. */
const conj = (z: Sum): Sum =>
  new Map(
    [...z].map(([k, c]) => [
      k,
      (k.split("|")[1].split("i").length - 1) % 2 ? c.neg() : c,
    ]),
  );

/* ── 심화하 단답형: 켤레인 허근 ── */
const IMAG_KEY = "imaginary-part-of-conjugate-pair-in-symmetric-system";
const imagArgs = (u1: N, u2: N, B: N) => ({
  m: -(u1 + u2),
  A: -u1 * u2 - 2 * B,
});
export const conjugateImag: HighSpec = spec({
  key: IMAG_KEY,
  format: "단답형",
  difficulty: "심화하",
  title:
    "x+y, xy로 바꾼 두 경우 가운데 허근이 나오는 경우를 골라, 켤레인 두 허근으로 구한 허수부분",
  ability: "reasoning",
  plan: "x+y=u, xy=v로 바꾸어 u의 두 값을 구하고, t²-ut+v=0의 판별식으로 x, y가 허수인 경우를 고른다. 그 경우 x, y는 서로 켤레복소수이므로 x-y=2bi이고 (x-y)²=u²-4v로 b²을 구한다.",
  why: "두 경우 가운데 어느 쪽에서 허근이 나오는지 판별식으로 가려야 하고(HC10208), 계수가 실수인 이차방정식의 두 허근이 서로 켤레임(HC10203)을 써야 b²이 x+y, xy의 값으로 정해진다.",
  concepts: [3, 4],
  pre: [SUM_PRODUCT, SUBST, DISC],
  prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$가 허수인 해에서 $x=a+bi$ ($a$, $b$는 실수)라 할 때, $b^2$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "u의 두 값 u1(실근이 나옴)은 ±1~9, u2(허근이 나옴)는 ±1~7, xy의 값 B는 1~20",
    when: "u1²>4B>u2², u1+u2≠0(x+y의 계수가 0이 아니다), 첫째 식의 우변이 0이 아니고 절댓값 60 이하, 흔한 오류의 값과 발문의 수가 답과 다르다.",
    branch: "실수인 해의 x, y가 정수 / 정수가 아님",
    load: "첫째 식의 우변 절댓값 60 이하",
    each: () =>
      pick(
        grid(nonzero(9), nonzero(7), span(1, 20)).filter(([u1, u2, B]) => {
          const { m, A } = imagArgs(u1, u2, B);
          return (
            u1 * u1 > 4 * B &&
            u2 * u2 < 4 * B &&
            m !== 0 &&
            A !== 0 &&
            Math.abs(A) <= 60
          );
        }),
        "conjugate-imag",
      ),
    same: keys((u1: N, u2: N, B: N) => {
      const { m, A } = imagArgs(u1, u2, B);
      return [systemKey([`${xy([1, 0, 1, m, m, 0])}=${A}`, `xy=${B}`])];
    }),
    audit: (u1: N, u2: N, B: N) => {
      const { m, A } = imagArgs(u1, u2, B);
      const b2 = (4 * B - u2 * u2) / 4;
      if (imagSlips(u1, u2, B).some(([w]) => Math.abs(w - b2) < 1e-9))
        return "흔한 오류의 값이 정답과 같다";
      if ([m, A, B, u1, u2].includes(b2))
        return "답이 발문이나 중간의 수와 같다";
      return false;
    },
    count: 4,
  },
  make(u1: N, u2: N, B: N) {
    const { m, A } = imagArgs(u1, u2, B);
    need(
      u1 * u1 > 4 * B && u2 * u2 < 4 * B && m !== 0 && A !== 0,
      "조건이 맞지 않습니다.",
    );
    const [d1, d2] = [u1 * u1 - 4 * B, u2 * u2 - 4 * B];
    const b2 = -d2 / 4;
    const whole = Number.isInteger(Math.sqrt(d1));
    return {
      branch: whole
        ? "실수인 해의 x, y가 정수"
        : "실수인 해의 x, y가 정수가 아님",
      slots: [`${xy([1, 0, 1, m, m, 0])}=${A}`, `xy=${B}`],
      answer: `$${ft(b2)}$`,
      steps: [
        `$x+y=u$, $xy=v$로 놓으면 $x^2+y^2=u^2-2v$이므로 두 식은 $u^2-2v${tm(m, "u")}=${A}$, $v=${B}$이다.`,
        `$v=${B}$를 첫째 식에 대입하여 정리하면 $u^2${tm(m, "u")}${sgn(-(A + 2 * B))}=0$이고, $${factorT([1, m, -(A + 2 * B)], "u")}=0$이므로 $u=${u1}$ 또는 $u=${u2}$이다.`,
        `$x$, $y$는 $t$에 대한 이차방정식 $t^2-ut+${B}=0$의 두 근이다. 판별식 $D=u^2-4\\times ${B}$의 값은 $u=${u1}$일 때 $${d1}$로 양수이므로 두 근이 실수이고, $u=${u2}$일 때 $${d2}$로 음수이므로 두 근이 허수이다.`,
        `따라서 $x$가 허수인 해에서 $x+y=${u2}$, $xy=${B}$이다. $x$, $y$는 계수가 실수인 이차방정식의 두 허근이므로 서로 켤레복소수이고, $x=a+bi$이면 $y=a-bi$, $x-y=2bi$이다.`,
        `$(x-y)^2=(x+y)^2-4xy=${par(u2)}^2-4\\times ${B}=${d2}$이고 $(x-y)^2=(2bi)^2=-4b^2$이므로 $-4b^2=${d2}$, 곧 $b^2=${ft(b2)}$이다.`,
      ],
    };
  },
  check([f, g]) {
    const all = solveSystem(side(String(f)), side(String(g)));
    const imag = all.filter(([x]) => !isReal(x));
    need(imag.length > 0, "x가 허수인 해가 없습니다.");
    const gaps = imag.map(([x, y]) => {
      // 계수가 실수인 이차방정식의 두 허근: y는 x의 켤레복소수
      need(
        ratOf(minusOf(y, conj(x))).n === BigInt(0),
        "x, y가 서로 켤레복소수가 아닙니다.",
      );
      const d = minusOf(x, y);
      return ratOf(times(d, d));
    });
    need(
      gaps.every((v) => v.n === gaps[0].n && v.d === gaps[0].d),
      "b²의 값이 하나로 정해지지 않습니다.",
    );
    const [x, y] = imag[0];
    return res(
      rat(ratOf(times(n(-1, 4), times(minusOf(x, y), minusOf(x, y))))),
      [eq("u", ratOf(plus(x, y))), eq("(x-y)^2", gaps[0])],
    );
  },
});
/** 흔한 오류와 그 값(시험이 정답과 다른지 본다) */
export const imagSlips = (u1: N, u2: N, B: N): [N, string][] => [
  [(4 * B - u1 * u1) / 4, "실수인 해가 나오는 경우의 x+y로 계산했다."],
  [4 * B - u2 * u2, "(x-y)²=-4b²에서 4로 나누지 않았다."],
  [(u2 * u2 - 4 * B) / 4, "(x-y)²=(2bi)²=4b²으로 보았다."],
  [B, "a²+b²=xy를 b²의 값으로 보았다."],
  [(u2 * u2) / 4, "a²의 값을 b²으로 보았다."],
];

export const x21Mix: readonly HighSpec[] = [conjugateImag];
