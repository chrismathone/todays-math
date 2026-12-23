/**
 * HC10220 26번 유형(<보기>)의 보기 만들기와 검산.
 *
 * 연립방정식은 `(y-ax)(y-bx)=0`, `x^2+y^2-px=k` 꼴이다. `y=cx`를 대입하면 `(1+c^2)x^2-px-k=0`이고
 * 판별식은 `p^2+4(1+c^2)k`이다. 두 경우에 함께 나오는 해는 `k=0`일 때의 `(0, 0)`뿐이다.
 * 문항마다 a, b, p 를 달리하여 같은 연립방정식을 다시 쓰지 않는다.
 *
 * `misjudged`는 보기마다 적은 «잘못 판단한 까닭»대로 다시 계산해 학생이 내릴 판정을 내고,
 * `holds`는 연립방정식을 직접 풀어 보기의 글에 적힌 수가 맞는지 본다.
 */
import { n, need, q, rat, type Sum } from "../../check";
import { side, size } from "./check";
import { ft, pt, times1, xy } from "./kit";
import { realAt, turningWith } from "./s20b";
import type { Claim } from "./s19judge";

export type Sys20 = { a: number; b: number; p: number };
/**
 * 보기의 종류. 끝의 T·F 와 2·1 은 그 보기가 참인지(세 쌍인 k가 두 개·한 개)를 뜻한다.
 * atMid·noneLow·noneMid 는 넣어 볼 k 의 값을 함께 받는다.
 */
export type Kind20 =
  | "three2"
  | "three1"
  | "atZero"
  | "atHi"
  | "atMid"
  | "noneLow"
  | "noneMid"
  | "sumXT"
  | "sumXF"
  | "sumYT"
  | "sumYF";
export type Key20 = readonly [Kind20, number?];

const eps = 1e-9;
const WORD = ["없다", "한 쌍", "두 쌍", "세 쌍", "네 쌍"];
const COUNT = { 한: 1, 두: 2, 세: 3, 네: 4 } as const;

/** 정리한 식의 계수, 판별식, 끝값, 해의 개수와 합 */
export function parts20({ a, b, p }: Sys20) {
  need(a !== 0 && b !== 0 && a * a !== b * b && p > 0, "두 일차식의 기울기가 알맞지 않습니다.");
  const C = [1 + a * a, 1 + b * b];
  const th = C.map((c) => -(p * p) / (4 * c));
  // 이차항의 계수가 큰 쪽의 끝값이 0 에 가깝다.
  const big = C[0] > C[1] ? 0 : 1;
  const [hi, lo] = [th[big], th[1 - big]];
  const D = (i: number, k: number) => p * p + 4 * C[i] * k;
  const one = (d: number) => (Math.abs(d) < eps ? 1 : d > 0 ? 2 : 0);
  const count = (k: number) => one(D(0, k)) + one(D(1, k)) - (Math.abs(k) < eps ? 1 : 0);
  const xs = C.map((c) => p / c);
  const sumX = xs[0] + xs[1];
  const sumY = a * xs[0] + b * xs[1];
  need(Math.abs(sumX - sumY) > eps, "x의 값의 합과 y의 값의 합이 같습니다.");
  const L = [a, b].map((c) => `y=${times1(c, "x")}`);
  return { C, th, big, hi, lo, D, one, count, xs, sumX, sumY, L };
}

/** 첫째 식과 둘째 식 */
export const first20 = ({ a, b }: Sys20) => {
  const s = Math.sign(a * b);
  return `${xy([s * a * b, -s * (a + b), s, 0, 0, 0])}=0`;
};
export const second20 = ({ p }: Sys20) => `x^2+y^2-${times1(p, "x")}=k`;
const lineOf = (c: number) => (c > 0 ? `${times1(c, "x")}-y` : `${times1(-c, "x")}+y`);

/** 해설의 첫 문단 */
export function setup20(S: Sys20) {
  const P = parts20(S);
  const each = [0, 1].map(
    (i) =>
      `$${P.L[i]}$를 둘째 식에 대입하면 $${times1(P.C[i], "x^2")}-${times1(S.p, "x")}-k=0$이고, 판별식을 $D_${i + 1}$이라 하면 $D_${i + 1}=${S.p * S.p}+${4 * P.C[i]}k$이다.`,
  );
  return `첫째 식의 좌변을 인수분해하면 $(${lineOf(S.a)})(${lineOf(S.b)})=0$이므로 $${P.L[0]}$ 또는 $${P.L[1]}$이다. ${each.join(" ")} 두 경우 모두 $x$의 값 하나에 해가 한 쌍씩 정해지고, 두 경우에 함께 나오는 해는 $k=0$일 때의 $(0, 0)$뿐이다.`;
}

/** 보기의 수 */
function valueOf(S: Sys20, [kind]: Key20): number {
  const P = parts20(S);
  switch (kind) {
    case "three2":
      return 2;
    case "three1":
      return 1;
    case "atZero":
      return 4;
    case "atHi":
      return 3;
    case "atMid":
      return 2;
    case "noneLow":
    case "noneMid":
      return 0;
    case "sumXT":
      return P.sumX;
    case "sumXF":
      // y=ax 인 경우의 두 근의 합의 부호를 잘못 본 값
      return -P.xs[0] + P.xs[1];
    case "sumYT":
      return P.sumY;
    case "sumYF":
      // 기울기를 곱하지 않은 값
      return P.sumX;
  }
}

/** k 에서 두 경우의 해를 판별식으로 따지는 글 */
function countAt(S: Sys20, k: number) {
  const P = parts20(S);
  const say = [0, 1].map((i) => {
    const d = P.D(i, k);
    const term = 4 * P.C[i] * k;
    const sign = d > eps ? "으로 양수" : d < -eps ? "으로 음수" : "";
    const what = WORD[P.one(d)];
    return `$D_${i + 1}=${S.p * S.p}${term < 0 ? "-" : "+"}${ft(Math.abs(term))}=${ft(d)}$${sign}이므로 $${P.L[i]}$인 경우의 해${what === "없다" ? "는 없다" : `가 ${what}이다`}`;
  });
  return `$k=${ft(k)}$이면 ${say[0].replace(/다$/, "고")}, ${say[1]}.`;
}

export function claim20(S: Sys20, key: Key20): Claim {
  const P = parts20(S);
  const [kind, k0 = 0] = key;
  const v = valueOf(S, key);
  const hiT = ft(P.hi);
  switch (kind) {
    case "three2":
    case "three1": {
      const why = `$D_1=0$, 곧 $k=${ft(P.th[0])}$일 때 $${P.L[0]}$인 경우의 해가 한 쌍이고, $D_2=0$, 곧 $k=${ft(P.th[1])}$일 때 $${P.L[1]}$인 경우의 해가 한 쌍이다. 해의 개수는 $k<${ft(P.lo)}$일 때 $0$, $k=${ft(P.lo)}$일 때 $1$, $${ft(P.lo)}<k<${hiT}$일 때 $2$, $k=${hiT}$일 때 $3$, $k>${hiT}$일 때 $4$이고, 다만 $k=0$일 때는 $(0, 0)$이 겹쳐 $3$이다. 해가 오직 세 쌍인 $k$의 값은 $${hiT}$, $0$의 두 개이다.`;
      return [
        `해가 오직 세 쌍이 되도록 하는 실수 $k$의 값은 ${kind === "three2" ? "두" : "한"} 개이다.`,
        kind === "three2",
        why,
        `해가 세 쌍이 되는 $k$를 한 경우의 판별식이 $0$일 때에서만 찾아 $k=${hiT}$ 하나로 보았다.`,
      ];
    }
    case "atZero": {
      const roots = [0, 1].map((i) => {
        const x = ft(P.xs[i]);
        const y = ft([S.a, S.b][i] * P.xs[i]);
        return `$${times1(P.C[i], "x^2")}-${times1(S.p, "x")}=0$에서 $x=0$ 또는 $x=${x}$이므로 $(0, 0)$, $${pt(x, y)}$`;
      });
      return [
        "$k=0$이면 해는 네 쌍이다.",
        false,
        `$k=0$이면 ${roots[0]}이고, ${roots[1]}이다. $(0, 0)$이 겹치므로 해는 세 쌍이다.`,
        "두 경우에 함께 나오는 해 $(0, 0)$을 두 번 세었다.",
      ];
    }
    case "atHi":
      return [
        `$k=${hiT}$이면 해는 세 쌍이다.`,
        true,
        `${countAt(S, P.hi)} 해는 세 쌍이다.`,
        `$k=${hiT}$일 때 중근에서 나오는 해를 두 쌍으로 세었다.`,
      ];
    case "atMid":
    case "noneLow":
    case "noneMid": {
      need(Number.isInteger(k0), "넣어 볼 k가 정수가 아닙니다.");
      const c = P.count(k0);
      need(
        kind === "noneLow" ? k0 < P.lo - eps : k0 > P.lo + eps && k0 < P.hi - eps && k0 !== 0,
        "넣어 볼 k가 범위 밖입니다.",
      );
      const text = kind === "atMid" ? `$k=${k0}$이면 해는 두 쌍이다.` : `$k=${k0}$이면 해가 없다.`;
      const sign = `$D_1$, $D_2$에 $k=${k0}$을 넣을 때 $k$의 항의 부호를 반대로 넣었다.`;
      return [
        text,
        kind !== "noneMid",
        `${countAt(S, k0)} 해는 ${c === 0 ? "없다" : `${WORD[c]}이다`}.`,
        kind === "noneMid"
          ? `$${P.L[P.big]}$인 경우만 보고 $${P.L[1 - P.big]}$인 경우를 따지지 않았다.`
          : sign,
      ];
    }
    case "sumXT":
    case "sumXF":
      return [
        `해가 네 쌍일 때, 네 쌍의 해의 $x$의 값의 합은 $${ft(v)}$이다.`,
        kind === "sumXT",
        `해가 네 쌍이면 $k>${hiT}$이고 $k\\ne 0$이다. 이때 두 이차방정식은 각각 서로 다른 두 실근을 가지고 두 경우에 함께 나오는 해가 없으므로, $x$의 값의 합은 두 이차방정식의 두 근의 합을 더한 $${ft(P.xs[0])}+${ft(P.xs[1])}=${ft(P.sumX)}$이다.`,
        `$${P.L[0]}$인 경우의 $x$의 값의 합을 $${ft(-P.xs[0])}$로 보았다.`,
      ];
    case "sumYT":
    case "sumYF": {
      const part = [0, 1].map((i) => {
        const c = [S.a, S.b][i];
        return `$${P.L[i]}$인 해의 $y$의 값의 합은 $${c < 0 ? `(${c})` : c}\\times ${ft(P.xs[i])}=${ft(c * P.xs[i])}$`;
      });
      return [
        `해가 네 쌍일 때, 네 쌍의 해의 $y$의 값의 합은 $${ft(v)}$이다.`,
        kind === "sumYT",
        `해가 네 쌍이면 $k>${hiT}$이고 $k\\ne 0$이므로 두 이차방정식은 각각 서로 다른 두 실근을 가지고 두 경우에 함께 나오는 해가 없다. 두 근의 합이 각각 $${ft(P.xs[0])}$, $${ft(P.xs[1])}$이므로 ${part[0]}이고, ${part[1]}이다. 모두 더하면 $${ft(P.sumY)}$이다.`,
        "$y$의 값의 합을 구할 때 $x$의 값의 합에 기울기를 곱하지 않았다.",
      ];
    }
  }
}

/** 잘못 판단한 학생의 판정. 적힌 까닭대로 다시 계산해서 참이라 보는지 거짓이라 보는지 낸다. */
export function misjudged20(S: Sys20, key: Key20): boolean {
  const P = parts20(S);
  const [kind, k0 = 0] = key;
  const v = valueOf(S, key);
  const flipped = (k: number) =>
    [0, 1].map((i): number => P.one(S.p * S.p - 4 * P.C[i] * k)).reduce((s: number, t) => s + t, 0);
  switch (kind) {
    case "three2":
    case "three1":
      // 판별식이 0인 k 가운데 다른 경우의 해가 두 쌍인 것만 센다.
      return v === P.th.filter((k) => P.count(k) === 3).length;
    case "atZero":
      return v === P.one(P.D(0, 0)) + P.one(P.D(1, 0));
    case "atHi":
      return v === P.count(P.hi) + 1;
    case "atMid":
    case "noneLow":
      return v === flipped(k0);
    case "noneMid":
      return v === P.one(P.D(P.big, k0));
    case "sumXT":
    case "sumXF":
      return Math.abs(v - (-P.xs[0] + P.xs[1])) < eps;
    case "sumYT":
    case "sumYF":
      return Math.abs(v - P.sumX) < eps;
  }
}

/** `-\dfrac{4}{3}`, `2` 를 유리수로 */
const ratOf = (t: string): Sum => {
  const m = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
  return m ? rat(q(m[1] ? -Number(m[2]) : Number(m[2])).div(q(Number(m[3])))) : n(Number(t));
};

/** 독립 검산: 연립방정식을 직접 풀어 보기의 글이 참인지 정한다. 보기의 글에 적힌 수를 읽는다. */
export function holds20(S: Sys20, key: Key20): boolean {
  const text = claim20(S, key)[0];
  const F = side(first20(S));
  const G = side(second20(S));
  const [kind] = key;
  if (kind === "three2" || kind === "three1") {
    const say = COUNT[text.match(/값은 (한|두) 개/)![1] as "한" | "두"];
    return turningWith(F, G, 3).length === say;
  }
  if (kind === "sumXT" || kind === "sumXF" || kind === "sumYT" || kind === "sumYF") {
    const i = kind.startsWith("sumX") ? 0 : 1;
    const say = size(ratOf(text.match(/합은 \$(.+)\$이다/)![1]));
    // 해가 네 쌍인 몇 개의 k에서 합이 늘 적힌 값인가
    return [1, 2, 7, 30].every((k) => {
      const pairs = realAt(F, G, n(k));
      return pairs.length === 4 && Math.abs(pairs.reduce((t, pair) => t + size(pair[i]), 0) - say) < 1e-6;
    });
  }
  const [, kt] = text.match(/^\$k=(.+?)\$이면/)!;
  const pairs = realAt(F, G, ratOf(kt));
  if (text.endsWith("해가 없다.")) return pairs.length === 0;
  const say = COUNT[text.match(/해는 (한|두|세|네) 쌍/)![1] as keyof typeof COUNT];
  return pairs.length === say;
}
