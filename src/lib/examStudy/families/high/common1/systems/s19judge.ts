/**
 * HC10219 25번 유형(<보기>)의 보기 만들기와 검산.
 *
 * 연립방정식은 `y=kx+c`, `x^2-py^2=r` 꼴이다(p는 제곱수). 대입하면 `(1-pk^2)x^2-2pckx-(pc^2+r)=0`이
 * 되어 이차항의 계수가 0이 되는 k가 있고(일차방정식), 판별식은 `D/4=(pc^2+r)-prk^2`이다.
 * 보기는 이차항의 계수가 0인 경우를 따로 보아야 하는 것과, 반례를 찾아야 하는 것으로 짠다.
 *
 * `misjudged`는 보기마다 적은 «잘못 판단한 까닭»대로 다시 계산해 학생이 내릴 판정을 낸다.
 * 시험이 이것으로 오답 보기의 조합이 적힌 까닭만으로 나오는지 확인한다.
 */
import { coef, minus, n, need, plus, put, q, rat, times, E, type Sum } from "../../check";
import type { Wrong } from "../../spec";
import { X, Y, disc, real, size, solveSystem } from "./check";
import { ft, quadIn, sgn, times1 } from "./kit";

export type Sys = { c: number; p: number; r: number };
/** 보기의 종류. countT·productT는 참인 문장, countF·productF는 거짓인 문장이다. */
export type Key =
  | "countT"
  | "countF"
  | "always"
  | "alwaysPairs"
  | "productT"
  | "productF"
  | "single"
  | "sumSign";
/** `[보기의 글, 참인가, 해설, 이 보기를 잘못 판단한 까닭]` */
export type Claim = readonly [string, boolean, string, string];

const eps = 1e-9;
/** 정리한 식의 계수와 판별식 */
export function parts({ c, p, r }: Sys) {
  need(c !== 0 && r !== 0, "상수가 0입니다.");
  const s = Math.round(Math.sqrt(p));
  need(s > 0 && s * s === p, "p가 제곱수가 아닙니다.");
  const Ec = p * c * c + r;
  need(Ec !== 0, "상수항이 0입니다.");
  const A = (k: number) => 1 - p * k * k;
  const B = (k: number) => -2 * p * c * k;
  const D4 = (k: number) => Ec - p * r * k * k;
  const k2 = Ec / (p * r);
  const nD = k2 > eps ? 2 : 0;
  return { s, Ec, A, B, D4, k2, nD, total: 2 + nD };
}
const pk = (p: number) => `${p === 1 ? "" : p}k^2`;
export const line25 = ({ c }: Sys) => `y=kx${sgn(c)}`;
export const quad25 = ({ p, r }: Sys) => `x^2-${p === 1 ? "" : p}y^2=${r}`;
/** `x^2-(kx+1)^2=-5`, 곧 `(1-k^2)x^2-2kx+4=0` */
export const general = (S: Sys) => {
  const { Ec } = parts(S);
  const mid = times1(-2 * S.p * S.c, "kx");
  return [
    `x^2-${S.p === 1 ? "" : S.p}(kx${sgn(S.c)})^2=${S.r}`,
    `(1-${pk(S.p)})x^2${mid.startsWith("-") ? "" : "+"}${mid}${sgn(-Ec)}=0`,
  ] as const;
};
/** `\dfrac{D}{4}=k^2+(1-k^2)\times (-4)=-4+5k^2` */
const d4 = (S: Sys) => {
  const { Ec } = parts(S);
  const pc = S.p * S.c;
  const sq = Math.abs(pc) === 1 ? "k^2" : `(${pc}k)^2`;
  const rest = -S.p * S.r;
  return `\\dfrac{D}{4}=${sq}+(1-${pk(S.p)})\\times ${Ec < 0 ? `(${Ec})` : Ec}=${Ec}${rest > 0 ? "+" : "-"}${times1(Math.abs(rest), "k^2")}`;
};
/** k=v일 때의 x의 이차방정식 */
const at = (S: Sys, v: number) => {
  const { A, B, Ec } = parts(S);
  return quadIn([A(v), B(v), -Ec]);
};
/** k=v일 때 두 근의 곱. 이차방정식이고 서로 다른 두 실근일 때만 */
const productAt = (S: Sys, v: number) => {
  const P = parts(S);
  need(P.A(v) !== 0 && P.D4(v) > 0, "서로 다른 두 실근이 아닙니다.");
  return -P.Ec / P.A(v);
};

/** 반례가 있는 «항상» 보기를 잘못 본 학생이 확인한 k. 0에서 실수인 해가 없으면 그다음 자연수에서 찾는다. */
export function seen(S: Sys): number {
  const P = parts(S);
  for (let k = 0; k < 20; k++) if (P.A(k) !== 0 && P.D4(k) > 0) return k;
  throw Error("실수인 해가 있는 k를 찾지 못했습니다.");
}

/** 보기 하나 */
export function claim(S: Sys, key: Key, k0 = 0): Claim {
  const P = parts(S);
  const { s, Ec, nD, total, D4 } = P;
  const kl = 1 / s;
  const linCase = `이차항의 계수 $1-${pk(S.p)}$이 $0$이 되는 $k=-${ft(kl)}$, $k=${ft(kl)}$이면 일차방정식이 되고, $x$의 계수가 $0$이 아니므로 해가 한 쌍씩 있다.`;
  const dCase = `이차항의 계수가 $0$이 아니면 해가 한 쌍뿐인 것은 중근을 가질 때, 곧 판별식 $D$가 $0$일 때이다. $${d4(S)}$이므로 ${
    nD
      ? `$k^2=${ft(P.k2)}$일 때 $D=0$이고, 이런 $k$의 값은 두 개이다.`
      : `$D$는 항상 양수이고 $D=0$이 되는 실수 $k$는 없다.`
  }`;
  const sayAt = (v: number) =>
    `$k=${v}$이면 위 방정식은 $${at(S, v)}=0$이고, $\\dfrac{D}{4}=${D4(v)}$로 양수이므로 서로 다른 두 실근을 가진다.`;
  switch (key) {
    case "countT":
    case "countF": {
      const say = key === "countT" ? total : nD;
      need(say > 0, "개수가 0인 보기는 쓰지 않습니다.");
      return [
        `해가 오직 한 쌍이 되도록 하는 실수 $k$의 값은 $${say}$개이다.`,
        key === "countT",
        `${linCase} ${dCase} 따라서 해가 한 쌍뿐인 $k$의 값은 $${total}$개이다.`,
        `이차항의 계수가 $0$이 되는 경우를 빠뜨려 $k$의 값을 $${nD}$개로 세었다.`,
      ];
    }
    case "always":
    case "alwaysPairs": {
      if (S.r < 0 && Ec > 0)
        return [
          "$k$의 값에 관계없이 $x$, $y$가 모두 실수인 해가 있다.",
          true,
          `이차항의 계수가 $0$이 아니면 $${d4(S)}$에서 $${times1(-S.p * S.r, "k^2")}\\ge 0$이므로 $\\dfrac{D}{4}\\ge ${Ec}$이고, 실근을 가진다. 이차항의 계수가 $0$이면 일차방정식이 되고 $x$의 계수가 $0$이 아니므로 해가 있다. 두 경우 모두 $x$가 실수이면 $y$도 실수이다.`,
          key === "always"
            ? "이차항의 계수가 $0$이 되는 $k$에서는 판별식을 쓸 수 없어 실수인 해가 없다고 보았다."
            : `실수인 해가 항상 두 쌍 있어야 한다고 읽어, 해가 한 쌍뿐인 $k=-${ft(kl)}$, $k=${ft(kl)}$을 반례로 들었다.`,
        ];
      need(key === "always", "항상 두 쌍으로 읽는 까닭은 참인 갈래에만 씁니다.");
      need(P.A(k0) !== 0 && D4(k0) < 0, "반례가 아닙니다.");
      return [
        "$k$의 값에 관계없이 $x$, $y$가 모두 실수인 해가 있다.",
        false,
        `$k=${k0}$이면 위 방정식은 $${at(S, k0)}=0$이고, $\\dfrac{D}{4}=${D4(k0)}$로 음수이므로 실근이 없다. 이때 $x$, $y$가 모두 실수인 해는 없다.`,
        `$k=${seen(S)}$일 때 실수인 해가 있는 것만 보고 항상 성립한다고 보았다.`,
      ];
    }
    case "productT":
    case "productF": {
      const v = productAt(S, k0);
      const say = key === "productT" ? v : -v;
      return [
        `$k=${k0}$일 때 두 해의 $x$의 값의 곱은 $${ft(say)}$이다.`,
        key === "productT",
        `${sayAt(k0)} 근과 계수의 관계에서 두 근의 곱은 $${ft(v)}$이다.`,
        `두 근의 곱을 구할 때 부호를 반대로 써서 $${ft(-v)}$로 보았다.`,
      ];
    }
    case "single": {
      const x1 = -Ec / (2 * S.p * S.c * kl);
      const y1 = kl * x1 + S.c;
      return [
        `$k=${ft(kl)}$이면 해는 $x=${ft(x1)}$, $y=${ft(y1)}$ 한 쌍뿐이다.`,
        true,
        `$k=${ft(kl)}$이면 이차항의 계수가 $0$이 되어 위 방정식은 $${times1(-2 * S.p * S.c * kl, "x")}${sgn(-Ec)}=0$이므로 $x=${ft(x1)}$이고, 이때 $y=${ft(y1)}$이다. 해는 한 쌍뿐이다.`,
        `$${times1(-2 * S.p * S.c * kl, "x")}${sgn(-Ec)}=0$을 풀 때 부호를 틀려 $x=${ft(-x1)}$로 보았다.`,
      ];
    }
    case "sumSign": {
      need(S.c > 0, "합이 양수인 갈래가 없습니다.");
      need(P.A(k0) !== 0 && D4(k0) > 0, "서로 다른 두 실근이 아닙니다.");
      const sum = -P.B(k0) / P.A(k0);
      need(sum < 0, "반례가 아닙니다.");
      return [
        "$x$, $y$가 모두 실수인 서로 다른 두 해를 가지면 두 해의 $x$의 값의 합은 항상 양수이다.",
        false,
        `두 해의 $x$의 값의 합은 위 방정식의 두 근의 합이다. ${sayAt(k0)} 그런데 두 근의 합은 $${ft(sum)}$로 음수이다.`,
        "$k$와 이차항의 계수가 모두 양수인 경우만 생각해 항상 양수라고 보았다.",
      ];
    }
  }
}

/**
 * 잘못 판단한 학생의 판정. 적힌 까닭대로 다시 계산해서 참이라 보는지 거짓이라 보는지 낸다.
 */
export function misjudged(S: Sys, key: Key, k0 = 0): boolean {
  const P = parts(S);
  switch (key) {
    case "countT":
    case "countF": {
      // 이차항의 계수가 0인 경우를 빠뜨리면 판별식이 0인 k만 센다.
      const say = key === "countT" ? P.total : P.nD;
      return P.nD === say;
    }
    case "always":
      // 일차방정식이 되는 k를 «해가 없음»으로 본다.
      if (S.r < 0 && P.Ec > 0) return [-1, 1].every((u) => P.A(u / P.s) !== 0);
      // 실수인 해가 있는 k 하나만 본다.
      return P.D4(seen(S)) > 0;
    case "alwaysPairs":
      // «항상 두 쌍»으로 읽으면, 일차방정식이 되어 해가 한 쌍뿐인 k가 반례가 된다.
      return [-1, 1].every((u) => P.A(u / P.s) !== 0);
    case "productT":
    case "productF": {
      const v = productAt(S, k0);
      const say = key === "productT" ? v : -v;
      return Math.abs(-v - say) < eps;
    }
    case "single": {
      // 일차방정식 -2pck x - Ec = 0 을 풀 때 부호를 틀리면 x=Ec/(2pck)가 된다. 보기의 x와 같아야 옳다고 본다.
      const kl = 1 / P.s;
      const x1 = -P.Ec / (2 * S.p * S.c * kl);
      return Math.abs(-x1 - x1) < eps;
    }
    case "sumSign": {
      // 0<k<1/s 에서는 이차항의 계수도 k도 양수이다. 그 범위에서 서로 다른 두 실근인 k만 보고 합의 부호를 본다.
      const ks = Array.from({ length: 199 }, (_, i) => (i + 1) / (200 * P.s)).filter((k) => P.D4(k) > 0);
      return ks.length > 0 && ks.every((k) => -P.B(k) / P.A(k) > 0);
    }
  }
}

/**
 * 보기 하나를 판단하면서 학생이 기대는 «k에서의 해의 쌍의 수». wrong이면 적힌 까닭대로 잘못 판단한 학생의
 * 것이다. k가 "all"이면 이차항의 계수가 0이 아닌 모든 k에서의 수이다.
 * 한 오답 보기 안에서 이것들이 서로 어긋나면, 같은 학생이 같은 k를 두 가지로 센 것이다.
 */
export type Belief = { k: number | "all"; pairs: number };
export function beliefs(S: Sys, key: Key, k0: number, wrong: boolean): Belief[] {
  const P = parts(S);
  const lin = [-1, 1].map((u) => u / P.s);
  const dz = P.nD ? [-1, 1].map((u) => u * Math.sqrt(P.k2)) : [];
  const dAll: Belief[] = P.nD ? [] : [{ k: "all", pairs: P.D4(0) > 0 ? 2 : 0 }];
  switch (key) {
    case "countT":
    case "countF":
      // 판별식이 0인 k는 한 쌍. 맞게 판단하면 일차방정식이 되는 k도 한 쌍으로 센다.
      return [
        ...dz.map((k) => ({ k, pairs: 1 })),
        ...dAll,
        ...(wrong ? [] : lin.map((k) => ({ k, pairs: 1 }))),
      ];
    case "always":
    case "alwaysPairs":
      if (S.r < 0 && P.Ec > 0)
        return [
          { k: "all", pairs: 2 },
          ...lin.map((k) => ({ k, pairs: wrong && key === "always" ? 0 : 1 })),
        ];
      return wrong ? [{ k: seen(S), pairs: 2 }] : [{ k: k0, pairs: 0 }];
    case "productT":
    case "productF":
      return [{ k: k0, pairs: 2 }];
    case "single":
      // 맞게 보든, 부호만 틀려 x를 잘못 구하든 한 쌍으로 센다.
      return [{ k: lin[1], pairs: 1 }];
    case "sumSign":
      return wrong ? [] : [{ k: k0, pairs: 2 }];
  }
}
/** 한 학생의 판단들이 같은 k를 다르게 세지 않는가 */
export function consistent(S: Sys, list: readonly Belief[]): boolean {
  const P = parts(S);
  const all = new Set(list.filter((b) => b.k === "all").map((b) => b.pairs));
  if (all.size > 1) return false;
  const [whole] = [...all];
  const at = new Map<number, number>();
  for (const { k, pairs } of list) {
    if (k === "all") continue;
    const key = Math.round(k * 1e6) / 1e6;
    if (at.has(key) && at.get(key) !== pairs) return false;
    at.set(key, pairs);
    if (whole !== undefined && P.A(k) !== 0 && pairs !== whole) return false;
  }
  return true;
}

/** `-\dfrac{4}{3}`, `2` 를 수로 */
const num = (t: string) => {
  const m = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
  return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(t);
};

/** 독립 검산: 연립방정식을 직접 다루어 보기의 글이 참인지 정한다. 보기의 글에 적힌 수를 읽는다. */
export function holds(S: Sys, key: Key, k0 = 0): boolean {
  const text = claim(S, key, k0)[0];
  const g = minus(minus(times(X, X), times(n(S.p), times(Y, Y))), n(S.r));
  const lineAt = (k: Sum): Sum => minus(Y, plus(times(k, X), n(S.c)));
  const sys = (k: Sum) => solveSystem(lineAt(k), g);
  const poly = put(g, "y", plus(times(E("k"), X), n(S.c)));
  const A2 = coef(poly, "x", 2);
  const B1 = coef(poly, "x", 1);
  const D = disc(poly, "x");
  const kOf = (t: string) => {
    const m = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
    return m
      ? rat(q(m[1] ? -Number(m[2]) : Number(m[2])).div(q(Number(m[3]))))
      : n(Number(t));
  };
  switch (key) {
    case "countT":
    case "countF": {
      // 이차항의 계수가 0인 k: x의 계수가 0이 아니면 해가 한 쌍
      need(
        size(coef(B1, "k", 0)) === 0 && size(coef(A2, "k", 0)) !== 0,
        "x의 계수가 k=0에서만 0이 아닙니다.",
      );
      const c2 = size(coef(A2, "k", 2));
      const c0 = size(coef(A2, "k", 0));
      const lin = -c0 / c2 > 0 ? 2 : 0;
      // 판별식이 0인 k: 이차항의 계수가 0이 아니어야 한다
      need(Math.abs(size(coef(D, "k", 1))) < eps, "판별식에 k의 일차항이 있습니다.");
      const d2 = size(coef(D, "k", 2));
      const d0 = size(coef(D, "k", 0));
      const k2 = -d0 / d2;
      const dz = k2 > eps && Math.abs(c2 * k2 + c0) > eps ? 2 : 0;
      const say = Number(text.match(/\$(\d+)\$개/)![1]);
      return say === lin + dz;
    }
    case "always":
    case "alwaysPairs": {
      const d2 = size(coef(D, "k", 2));
      const d0 = size(coef(D, "k", 0));
      if (d0 > 0 && d2 >= 0) return true;
      return real(sys(n(k0))).length > 0;
    }
    case "productT":
    case "productF": {
      const pairs = real(sys(n(k0)));
      need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
      const say = num(text.match(/곱은 \$(.+)\$이다/)![1]);
      return Math.abs(size(pairs[0][0]) * size(pairs[1][0]) - say) < 1e-6;
    }
    case "single": {
      const [, kt, xt, yt] = text.match(/^\$k=(.+?)\$이면 해는 \$x=(.+?)\$, \$y=(.+?)\$/)!;
      const pairs = sys(kOf(kt));
      return (
        pairs.length === 1 &&
        Math.abs(size(pairs[0][0]) - num(xt)) < 1e-9 &&
        Math.abs(size(pairs[0][1]) - num(yt)) < 1e-9
      );
    }
    case "sumSign": {
      const pairs = real(sys(n(k0)));
      return !(pairs.length === 2 && size(pairs[0][0]) + size(pairs[1][0]) < 0);
    }
  }
}

/** <보기> 셋 가운데 옳은 것을 고르는 문항의 답과 오답. 오답에는 잘못 판단한 보기의 까닭을 모두 적는다. */
export function boxedAll(
  claims: readonly Claim[],
  place: number,
): { answer: string; wrong: Wrong[]; sets: number[][] } {
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const text = (s: readonly number[]) => s.map((i) => "ㄱㄴㄷ"[i]).join(", ");
  const missed = (s: readonly number[]) =>
    [0, 1, 2].filter((i) => s.includes(i) !== claims[i][1]);
  const right = sets.findIndex((s) => !missed(s).length);
  need(right >= 0, "옳은 것이 없습니다.");
  const nearest = (list: readonly number[][], count: number) => {
    need(list.length >= count, "정답을 놓을 수 없는 자리입니다.");
    return [...list].sort((a, b) => missed(a).length - missed(b).length).slice(0, count);
  };
  const chosen = [
    ...nearest(sets.slice(0, right), place - 1),
    ...nearest(sets.slice(right + 1), 5 - place),
  ];
  return {
    answer: text(sets[right]),
    sets: chosen,
    wrong: chosen.map((s): Wrong => [
      text(s),
      missed(s)
        .map((i) => `${"ㄱㄴㄷ"[i]}에서 ${claims[i][3]}`)
        .join(" "),
    ]),
  };
}
