/**
 * HC10221 확장 판 — 채점 기준의 «흔한 오류»를 그대로 끝까지 따라가 본 값(검토 12-24 · 재검토).
 *
 * 흔한 오류는 끝까지 이어져 정답과 다른 실수인 답이 나와야 한다. 여기 함수는 오류의 후보를 차례로 따라가 보고 그런 것을 고르며,
 * 고를 것이 없으면 null 을 돌린다(그 조건은 `test` 가 거른다). 시험(`highExpansionO21.test.ts`)이 고정표의 행마다 같은 것을 잰다.
 */
import { atQ, noConstant } from "./s21a";
import { kOf, lineT } from "./s20a";
import { ft, linT, pts, settle, times1, xy } from "./kit";

type N = number;

/** 이차식 [a, b, c] 의 실근(이차항이 없거나 판별식이 음수면 null) */
export function realRoots([a, b, c]: readonly N[]): N[] | null {
  if (Math.abs(a) < 1e-12) return null;
  const D = b * b - 4 * a * c;
  if (D < -1e-9) return null;
  const s = Math.sqrt(Math.max(D, 0));
  return [(-b - s) / (2 * a), (-b + s) / (2 * a)].sort((u, v) => u - v);
}
const close = (u: N, v: N) => Math.abs(u - v) < 1e-9;
const sameNums = (u: readonly N[], v: readonly N[]) => {
  const [p, q] = [[...u].sort((a, b) => a - b), [...v].sort((a, b) => a - b)];
  return p.length === q.length && p.every((w, i) => close(w, q[i]));
};
const samePairs = (
  u: readonly (readonly [N, N])[],
  v: readonly (readonly [N, N])[],
) =>
  u.length === v.length &&
  u.every(([x, y]) => v.some(([p, q]) => close(x, p) && close(y, q)));

export type Slip = { text: string; xs?: N[]; pairs?: [N, N][] };
export type CancelSquaresSlips = { one: Slip; two: Slip; three: Slip };

/**
 * all-pairs-after-cancelling-squares(두 식의 이차항이 같아 빼면 일차식 y=mx+k). 둘째 식 x²+Bxy+Cy²+dx+ey=c 에 넣는다.
 * 기준 1: 뺄 때 «우변 · y항 · x항»의 부호를 반대로 — 다른 일차식에서 실수인 근이 나오는 것.
 * 기준 2: «(mx+k)² 의 가운데 항을 빠뜨림 · ey 에 넣을 때 x항의 부호 · Bx(mx+k) 의 상수항과의 곱을 빠뜨림» — 근이 바뀌고 실수인 것.
 * 기준 3: x 의 값을 일차식에 넣을 때 «상수항의 부호 · x 의 계수의 부호»를 바꿈 — 해가 바뀌는 것.
 * (검토 23: 일차식이 y=-x 처럼 상수항이 없으면 «우변의 부호» · «가운데 항» · «상수항의 부호»가 모두 정답을 낸다.)
 */
export function cancelSquaresSlips(
  B: N,
  C: N,
  m: N,
  k: N,
  d: N,
  e: N,
  _t: N,
  x1: N,
  x2: N,
): CancelSquaresSlips | null {
  const at = (x: N, y: N) => atQ([1, B, C], x, y) + d * x + e * y;
  const c = at(x1, m * x1 + k);
  const good = [x1, x2];
  const pairs: [N, N][] = good.map((x) => [x, m * x + k]);
  const into = (M: N, K: N) => [
    1 + B * M + C * M * M,
    (B + 2 * C * M) * K + d + e * M,
    C * K * K + e * K - c,
  ];
  // 기준 1
  const lines: [N, N, string][] = [
    [m, -k, "두 식을 뺄 때 우변의 부호를 반대로 써서"],
    [-m, -k, "두 식을 뺄 때 $y$항의 부호를 반대로 써서"],
    [-m, k, "두 식을 뺄 때 $x$항의 부호를 반대로 써서"],
  ];
  let one: Slip | null = null;
  for (const [M, K, why] of lines) {
    if (M === m && K === k) continue;
    const xs = realRoots(into(M, K));
    if (!xs) continue;
    const got: [N, N][] = xs.map((x) => [x, M * x + K]);
    if (samePairs(got, pairs)) continue;
    one = { text: `${why} $y=${linT(M, K)}$를 얻었다.`, xs };
    break;
  }
  // 기준 2
  const base = into(m, k);
  const quads: [boolean, N[], string][] = [
    [
      k !== 0 && C !== 0,
      [base[0], B * k + d + e * m, base[2]],
      `$(${linT(m, k)})^2$을 전개할 때 가운데 항을 빠뜨려`,
    ],
    [
      e !== 0 && m !== 0,
      [base[0], (B + 2 * C * m) * k + d - e * m, base[2]],
      `$${times1(e, "y")}$에 $y=${linT(m, k)}$를 넣을 때 $x$항의 부호를 바꾸어`,
    ],
    [
      B !== 0 && k !== 0,
      [base[0], 2 * C * m * k + d + e * m, base[2]],
      `$${times1(B, "xy")}$에 $y=${linT(m, k)}$를 넣을 때 상수항과의 곱을 빠뜨려`,
    ],
  ];
  let two: Slip | null = null;
  for (const [ok, cs, why] of quads) {
    if (!ok) continue;
    const xs = realRoots(cs);
    if (!xs || sameNums(xs, good)) continue;
    two = { text: `${why} ${settle(cs)[0]}을 얻었다.`, xs };
    break;
  }
  // 기준 3
  const outs: [boolean, N, N, string][] = [
    [k !== 0, m, -k, "$x$의 값을 일차식에 넣을 때 상수항의 부호를 바꾸어"],
    [m !== 0, -m, k, "$x$의 값을 일차식에 넣을 때 $x$의 계수의 부호를 빠뜨려"],
  ];
  let three: Slip | null = null;
  for (const [ok, M, K, why] of outs) {
    if (!ok) continue;
    const got: [N, N][] = good.map((x) => [x, M * x + K]);
    if (samePairs(got, pairs)) continue;
    three = { text: `${why} 해를 ${pts(got)}로 썼다.`, pairs: got };
    break;
  }
  return one && two && three ? { one, two, three } : null;
}

/** 동차식 [h0, h1, h2]=0 에서 x=ry 의 실수 r(h0=0 이면 한 개) */
function ratios([h0, h1, h2]: readonly N[]): N[] | null {
  if (Math.abs(h0) < 1e-12) return Math.abs(h1) < 1e-12 ? null : [-h2 / h1];
  return realRoots([h0, h1, h2]);
}
/** Q1=c1 에 x=ry 를 넣어 얻는 실수인 해(없으면 빈 목록) */
function pairsOn(Q1: readonly N[], c1: N, rs: readonly N[]): [N, N][] {
  return rs.flatMap((r): [N, N][] => {
    const v = c1 / kOf(Q1, r);
    if (!Number.isFinite(v) || v <= 1e-12) return [];
    const y = Math.sqrt(v);
    return [
      [r * y, y],
      [-r * y, -y],
    ];
  });
}
const TERM = ["x^2", "xy", "y^2"];

/**
 * all-pairs-after-cancelling-constants(두 식에 일차항이 없어 상수항을 없애 인수분해). 검토 55(내용 56):
 * 기준 1 의 «xy항의 계수를 잘못 계산» 은 두 식에 xy항이 없었고, 기준 2 의 «부호를 잘못 넣어 x=3y 또는 x=-3y» 는 정답과 같았다.
 * 기준 1: 상수항을 없앨 때 한 식의 한 항에 곱하지 않음 — 얻은 식에서 실수인 다른 해가 나오는 것.
 * 기준 2: 두 경우의 부호를 바꿈(두 일차식이 x=±ry 로 부호만 다르면 «한 경우만 씀»).
 */
export function cancelConstantsSlips(
  Q1: N[],
  Q2: N[],
  a: N,
  t: N,
): { one: Slip; two: Slip } | null {
  const [c1, c2] = [atQ(Q1, a * t, t), atQ(Q2, a * t, t)];
  const cut = noConstant(Q1, c1, Q2, c2);
  const good = pairsOn(Q1, c1, cut.lines);
  let one: Slip | null = null;
  const tries: [N, N, N][] = [];
  for (const j of [1, 2, 0]) {
    if (cut.mg !== 1 && Q2[j]) tries.push([0, j, cut.mg]);
    if (Math.abs(cut.mf) !== 1 && Q1[j]) tries.push([1, j, cut.mf]);
  }
  for (const [which, j, m] of tries) {
    const raw = [0, 1, 2].map((i) => cut.mf * Q1[i] - cut.mg * Q2[i]);
    raw[j] = which === 0 ? cut.mf * Q1[j] - Q2[j] : Q1[j] - cut.mg * Q2[j];
    const rs = ratios(raw);
    if (!rs) continue;
    const got = pairsOn(Q1, c1, rs);
    if (!got.length || samePairs(got, good)) continue;
    const q = which === 0 ? Q2[j] : Q1[j];
    one = {
      text: `${which === 0 ? "둘째" : "첫째"} 식의 양변에 $${m}$를 곱할 때 $${times1(q, TERM[j])}$에는 곱하지 않아 $${xy([...raw, 0, 0, 0])}=0$을 얻었다.`,
      pairs: got,
    };
    break;
  }
  const [r1, r2] = [...cut.lines].sort((u, v) => u - v);
  const two: Slip =
    r1 === -r2
      ? {
          text: `$x^2=${times1(r2 * r2, "y^2")}$에서 $${lineT(r2)}$ 하나만 써서 해를 두 쌍만 구했다.`,
          pairs: pairsOn(Q1, c1, [r2]),
        }
      : {
          text: `인수분해할 때 부호를 잘못 넣어 $${lineT(-r1)}$ 또는 $${lineT(-r2)}$로 나누었다.`,
          pairs: pairsOn(Q1, c1, [-r1, -r2]),
        };
  if (!two.pairs!.length || samePairs(two.pairs!, good)) return null;
  return one ? { one, two } : null;
}

/**
 * constants-and-other-pair-from-given-pair(검토 88 ~ 92 = 내용 92 ~ 96). 기준 3(두 식을 빼서 일차식)의 흔한 오류
 * «우변의 부호를 바꾸지 않아» 는 둘째 식의 우변이 0 이면 바른 식이 그대로 나오고, 다른 문항에서는 대입한 식에 실근이 없었다.
 * 빼서 얻은 일차식 y=mx+n 의 «우변 · y항 · x항» 의 부호를 바꾼 것 가운데, 둘째 식에 넣은 이차방정식이 실근을 갖는 것을 고른다.
 */
export function otherPairSlip(
  Q: N[],
  x0: N,
  y0: N,
  a: N,
  p: N,
  q: N,
  b: N,
): Slip | null {
  const Q0 = atQ(Q, x0, y0);
  const [c1, c2] = [Q0 + a * x0 + p * y0, Q0 + q * x0 + b * y0];
  const [lx, ly, lc] = [a - q, p - b, c1 - c2];
  const [m, nn] = [-lx / ly, lc / ly];
  const into = (M: N, K: N) => [
    Q[0] + Q[1] * M + Q[2] * M * M,
    Q[1] * K + 2 * Q[2] * M * K + q + b * M,
    Q[2] * K * K + b * K - c2,
  ];
  const tries: [boolean, N, N, string][] = [
    [nn !== 0, m, -nn, "두 식을 뺄 때 우변의 부호를 반대로 써서"],
    // 뺀 식의 y 의 계수가 -1 일 때만 «부호를 빠뜨림»이 있다(+1 이면 빠뜨릴 부호가 없다 — 12-24 재검토).
    [
      ly === -1,
      -m,
      -nn,
      "일차식을 $y$에 대하여 풀 때 $y$의 계수의 부호를 빠뜨려",
    ],
    [m !== 0, -m, nn, "두 식을 뺄 때 $x$항의 부호를 반대로 써서"],
  ];
  for (const [ok, M, K, why] of tries) {
    if (!ok || (M === m && K === nn)) continue;
    const cs = into(M, K);
    const xs = realRoots(cs);
    if (!xs) continue;
    return {
      text: `${why} $y=${linT(M, K)}$를 얻었고, 이것을 둘째 식에 대입하여 ${settle(cs)[0]}을 풀었다.`,
      xs,
    };
  }
  return null;
}

/**
 * legs-of-right-triangle-from-perimeter-and-area(검토 116 ~ 120 = 내용 120 ~ 124). 기준 2 의 «(x+y)²=x²+y²+xy» 를 따라가면
 * 세 문항에서 x+y, xy 를 두 근으로 하는 이차방정식의 판별식이 음수였다. 빗변 z' 과 x+y=L-z' 이 양수이고 두 직각변이 실수로
 * 나오는 오류를 고른다.
 */
export function legsSlip(c: N, s: N): Slip | null {
  const [L, S] = [c + s, (s * s - c * c) / 4];
  const tries: [N, string][] = [
    [(L * L - 2 * S) / (2 * L), "$x^2+y^2=(x+y)^2-xy$로 계산하여"],
    [(L * L - 8 * S) / (2 * L), "$x^2+y^2=(x+y)^2-4xy$로 계산하여"],
    [
      (L * L - 4 * S) / L,
      `$(${L}-z)^2$을 전개할 때 $-${2 * L}z$를 $-${L}z$로 써서`,
    ],
  ];
  for (const [z, why] of tries) {
    const u = L - z;
    if (!(z > 0 && u > 0 && u * u - 8 * S >= 0) || close(z, c)) continue;
    return { text: `${why} $z=${ft(z)}$를 얻었다.`, xs: [z] };
  }
  return null;
}

/**
 * constants-and-pairs-for-single-solution-with-moving-line(검토 141 ~ 145). 기준 2(일차식을 둘째 식에 넣어 x 에 대한 이차식)의
 * 흔한 오류를 따라가 중근 조건 D(k)=0 에 실수인 k 가 있고 그 k 가 정답과 다른지 본다. 검토 141 의 «(k+2)²=k²+4» 는 실수인 k 가
 * 없었다 — 그럴 때만 다음 후보로 바꾼다(`text` 가 있으면 바꿀 글).
 */
export function movingLineSlip(
  Q: N[],
  al: N,
  d2: N,
  e2: N,
  c: N,
): { ok: boolean; text?: string } {
  const [A, B, C] = Q;
  // y=-αx+(k-c) 를 Ax²+Bxy+Cy²+d2x+e2y=c 에 넣은 x 의 이차식 — 계수는 k 의 다항식 [k², k, 1]
  const build = (o: {
    B?: N;
    cross?: boolean;
    sqC?: boolean;
    moveC?: boolean;
  }) => {
    const Bx = o.B ?? B;
    const L = A - Bx * al + C * al * al;
    const xk = Bx - (o.cross === false ? 0 : 2 * C * al);
    const x1 = d2 - e2 * al - xk * c;
    const k2 = C;
    const k1 = e2 - (o.sqC ? 0 : 2 * C * c);
    const k0 = C * c * c - e2 * c - (o.moveC === false ? 0 : c);
    // D(k) = (xk·k + x1)² - 4L(k2k² + k1k + k0)
    return [
      xk * xk - 4 * L * k2,
      2 * xk * x1 - 4 * L * k1,
      x1 * x1 - 4 * L * k0,
    ];
  };
  const right = realRoots(build({}))!;
  const goes = (D: N[]) => {
    const ks =
      Math.abs(D[0]) < 1e-12
        ? Math.abs(D[1]) < 1e-12
          ? null
          : [-D[2] / D[1]]
        : realRoots(D);
    return !!ks && !sameNums(ks, right);
  };
  const first = B
    ? build({ B: -B })
    : al
      ? build({ cross: false })
      : build({ sqC: true });
  if (goes(first)) return { ok: true };
  const yk = `${al ? `${times1(-al, "x")}+` : ""}k${c ? (c > 0 ? `-${c}` : `+${-c}`) : ""}`;
  const tries: [boolean, N[], string][] = [
    [
      c !== 0,
      build({ moveC: false }),
      `둘째 식의 우변 $${c}$을 옮기지 않고 정리하여 상수항이 다른 식을 얻었다.`,
    ],
    [
      al !== 0 && B === 0,
      build({ cross: false }),
      `$(${yk})^2$의 가운데 항을 빠뜨려 다른 식을 얻었다.`,
    ],
    [B !== 0, build({ B: -B }), "$xy$항의 부호를 잘못 써서 다른 식을 얻었다."],
  ];
  for (const [ok, D, text] of tries)
    if (ok && goes(D)) return { ok: false, text };
  return { ok: false };
}

/**
 * 검토 55 · 59(내용 56 · 55): 두 식을 바로 빼거나 한 식을 배수 하여 빼면 한 항만 남는 조건 — 그 길을 기준 1 ~ 3 의 허용 풀이로.
 * 돌려주는 것은 [기준 1, 기준 2, 기준 3] 에 덧붙일 글(그런 길이 없으면 null).
 */
export function cancelConstantsDirect(
  Q1: N[],
  Q2: N[],
  a: N,
  t: N,
): [string, string, string] | null {
  const [c1, c2] = [atQ(Q1, a * t, t), atQ(Q2, a * t, t)];
  // xy항이 둘 다 없으면 x² 을 없애 y² 을 바로 얻는다.
  if (!Q1[1] && !Q2[1]) {
    const [p, q] = [Q2[0], Q1[0]];
    const [cy, cv] = [p * Q1[2] - q * Q2[2], p * c1 - q * c2];
    if (!cy) return null;
    const v = cv / cy;
    const w = (c1 - Q1[2] * v) / Q1[0];
    const [sy, sx] = [Math.sqrt(v), Math.sqrt(w)];
    if (!(v > 0 && w > 0 && Number.isInteger(sy) && Number.isInteger(sx)))
      return null;
    const first = p === 1 ? "첫째 식에서" : `첫째 식의 $${p}$배에서`;
    const how = `${first} ${q === 1 ? "둘째 식을" : `둘째 식의 $${q}$배를`} 빼면`;
    return [
      `또 두 식에 $xy$항이 없으므로 ${how} $${times1(cy, "y^2")}=${cv}$${cy === 1 ? "" : `, 곧 $y^2=${v}$`}이고, 첫째 식에서 $x^2=${w}$이다. 이 길로 풀어도 된다(이 길이면 다음 기준도 함께 채운다).`,
      `앞 기준에서 $x^2=${w}$, $y^2=${v}$을 얻었으면 이 기준도 채운 것으로 본다.`,
      `$x^2=${w}$, $y^2=${v}$에서 $x=${sx}$ 또는 $x=${-sx}$, $y=${sy}$ 또는 $y=${-sy}$이고, $xy$항이 없으므로 네 쌍이 모두 해이다. 이렇게 써도 된다.`,
    ];
  }
  // x², y² 의 계수가 같으면 빼서 xy 를 바로 얻고, xy항이 없는 식에서 (x+sy)², (x-sy)² 을 얻는다.
  const plain = !Q1[1] ? [Q1, c1] : !Q2[1] ? [Q2, c2] : null;
  if (
    Q1[0] === Q2[0] &&
    Q1[2] === Q2[2] &&
    Q1[0] === 1 &&
    plain &&
    Q1[1] !== Q2[1]
  ) {
    const s = Math.sqrt(Q1[2]);
    if (!Number.isInteger(s)) return null;
    const P = (c1 - c2) / (Q1[1] - Q2[1]);
    const S = plain[1] as N;
    const [u2, d2] = [S + 2 * s * P, S - 2 * s * P];
    const [u, d] = [Math.sqrt(u2), Math.sqrt(d2)];
    if (!(
      Number.isInteger(P) &&
      Number.isInteger(u) &&
      Number.isInteger(d) &&
      u > 0 &&
      d > 0
    ))
      return null;
    const sy = times1(s, "y");
    return [
      `또 ${Q1[1] > Q2[1] ? "첫째 식에서 둘째 식을" : "둘째 식에서 첫째 식을"} 바로 빼면 $xy=${P}$이고, $(x+${sy})^2=${u2}$, $(x-${sy})^2=${d2}$로 풀어도 된다(이 길이면 다음 기준도 함께 채운다).`,
      `앞 기준의 길로 $x+${sy}=\\pm ${u}$, $x-${sy}=\\pm ${d}$를 얻었으면 이 기준도 채운 것으로 본다.`,
      `$x+${sy}$와 $x-${sy}$의 부호를 짝지은 네 경우를 풀어도 된다.`,
    ];
  }
  return null;
}
