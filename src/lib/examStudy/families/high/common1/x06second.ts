/**
 * HC10106 다항식의 나눗셈(2) 조립제법 — 통합 유형 시범(2026-12-24: 앞 차시의 판단과 이 차시의 판단을 함께 써야 풀리는 유형).
 *
 * 한 차시 안에서 판단이 새로운 유형을 찾는 시범(HC10104 · HC10105)은 차시마다 10~21문항이 한계였다. 여기서는 앞 차시
 * (HC10101 ~ HC10105)의 판단 하나 이상과 이 차시의 판단을 함께 써야 답이 정해지는 유형만 둔다. 후보 · 채택 · 기각의
 * 표는 보고서 «통합 유형 시범» 절에 있다.
 *
 * 지킨 것: 마지막에 묻는 것과 결정적인 판단은 조립제법이다(발문이 «조립제법을 이용하여»를 요구한다) · 뒤 차시의 도구
 * (항등식의 계수 비교 · 미정계수법 · 나머지정리 · 인수정리 · 인수분해)는 해설 · 허용 풀이 · 오답 어디에도 쓰지 않는다 ·
 * 응용 이상에만 둔다 · 공개분 고침(pubfix)이 만지는 일곱 유형은 건드리지 않는다 · 앞 회차를 모두 고른 뒤에 고르므로
 * (`HighExpansion.second`) 앞 회차의 문항은 글자까지 그대로다.
 */
import { E, coef, degree, divide, eq, int, isNil, need, plus, put, res, same, show, squareRoot, type Sum } from "../check";
import { P, wrap } from "../mp";
import { spec, type HighSpec } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { list } from "./kit";
import { division } from "./same";

const EXPAND = "m2-01-08-c1";
const PUT = "m2-01-08-c6";
const RATIONAL = "m3-02-01-c8";
const SQUARE = "m3-02-01-c3";
const X = P.v("x");
const C = (cs: readonly number[]) => P.coef(cs);
/** 조립제법의 아래 줄 */
const low = (cs: readonly number[], k: number) =>
  cs.reduce<number[]>((r, c, i) => [...r, i ? c + k * r[i - 1] : c], []);
/** 높은 차수부터의 계수 */
const last = (l: readonly number[]) => l[l.length - 1];
const coefs = (f: P) => Array.from({ length: f.deg() + 1 }, (_, i) => f.at("x", f.deg() - i).n);
/** x 대신 t로 쓴 식 */
const tt = (f: P) => f.tex.replaceAll("x", "t");
/** x 대신 (x-k)로 쓴 식 */
const around = (f: P, k: number) => f.tex.replaceAll("x", `(${X.minus(k).tex})`);
const add = (v: number) => (v < 0 ? `${v}` : `+${v}`);
const texOf = (f: P) => (f.zero ? "0" : f.tex);
const big = (list: readonly number[], lim: number) => list.some((v) => Math.abs(v) > lim);
/** 짝수 차수만 있는 식: t의 계수(높은 차수부터)를 x²의 계수로 */
const evenOf = (ts: readonly number[]) => C(ts.flatMap((c, i) => (i ? [0, c] : [c])));
const run = (k: number, cs: readonly number[], row: readonly number[]) =>
  `왼쪽에 $${k}$를, 첫 줄에 ${list(cs)}를 쓰고 조립제법을 하면 아래 줄의 수는 차례로 ${list(row)}이다.`;
/** 나누는 식이 x²+c(c는 정수)인지 보고 x²-L의 L을 돌려준다. */
const squareDivisor = (b: Sum) => {
  need(degree(b) === 2 && int(coef(b, "x", 2)) === 1 && isNil(coef(b, "x", 1)));
  return -int(coef(b, "x", 0));
};

/* ── 응용 · 단답형 ── 앞 차시(HC10103 공통부분의 치환)의 판단 + 조립제법
 * 나누는 식이 x²-k라 그대로는 조립제법을 쓸 수 없다. 나누어지는 식에 짝수 차수의 항만 있음을 보고 x²=t로 놓아
 * t-k로 나누는 조립제법으로 바꾸고, 몫을 x의 식으로 되돌린다. 치환을 빼면 조립제법을 쓸 길이 없고, 조립제법을 빼면
 * 발문이 요구한 길이 아니다. 가까운 것: 공개 remainder-by-square(일차식의 제곱 — 두 번 나눈다), HC10105 긴 나눗셈. */
const squareBySubstitution = spec<[number, number, number, number, number]>({
  key: "synthetic-division-by-substituting-square",
  format: "단답형",
  difficulty: "응용",
  title: "x²에 대한 식으로 보고 조립제법으로 나눈 몫과 나머지",
  ability: "problem_solving",
  plan: "짝수 차수의 항만 있으므로 x²=t로 놓아 t에 대한 식을 t-k로 조립제법하고, 몫에 t=x²을 되돌린다.",
  why: "나누는 식이 이차식이라 조립제법을 바로 쓸 수 없으므로, 공통부분 x²을 한 문자로 바꾸는 치환이 먼저 필요하다.",
  concepts: [1, 2],
  pre: [EXPAND, PUT],
  prompt: "조립제법을 이용하여 $@$를 $@$로 나누었을 때의 몫과 나머지를 차례로 구하시오.",
  args: [],
  more: {
    domain: "나누는 식 x²-k 또는 x²+k(k는 1~4), 나누어지는 식은 x⁴ · x⁶의 짝수 차수만, t의 몫은 t+a 또는 t²+at+b, 나머지 ±1~9",
    when: "나누어지는 식에 홀수 차수의 항이 없다(있으면 짝수 · 홀수로 나누는 심화하 유형).",
    branch: "사차식을 x²-k로 / 육차식을 x²-k로 / 사차식을 x²+k로",
    load: "나누어지는 식의 계수의 절댓값 30 이하",
    each: () =>
      spread(
        [
          ...grid([0, 2], span(1, 4), nonzero(5), [0], nonzero(9)),
          ...grid([1], span(1, 4), nonzero(4), nonzero(4), nonzero(9)),
        ] as [number, number, number, number, number][],
        "synthetic-division-by-substituting-square",
      ),
    test: (g, k, a, b, r) => {
      const L = g === 2 ? -k : k;
      const Qt = C(g === 1 ? [1, a, b] : [1, a]);
      return big(coefs(Qt.times(X.minus(L)).plus(r)), 30) && "값이 큼";
    },
    same: (g, k, a, b, r) => {
      const L = g === 2 ? -k : k;
      const qt = g === 1 ? [1, a, b] : [1, a];
      return [division(X.pow(2).minus(L), evenOf(qt), P.num(r))];
    },
    count: 5,
  },
  make(g, k, a, b, r) {
    const L = g === 2 ? -k : k;
    const qt = g === 1 ? [1, a, b] : [1, a];
    const Qt = C(qt);
    const Et = Qt.times(X.minus(L)).plus(r);
    const ecs = coefs(Et);
    const f = evenOf(ecs);
    const B = X.pow(2).minus(L);
    const Qx = evenOf(qt);
    const row = low(ecs, L);
    return {
      branch: ["사차식을 x²-k로", "육차식을 x²-k로", "사차식을 x²+k로"][g],
      slots: [f.tex, B.tex],
      answer: `$${Qx.tex}$, $${r}$`,
      steps: [
        `나누어지는 식에는 차수가 짝수인 항만 있으므로 $x^2=t$로 놓으면 나누어지는 식은 $${tt(Et)}$, 나누는 식은 $${tt(X.minus(L))}$이 되어 조립제법을 쓸 수 있다.`,
        `${run(L, ecs, row)} 따라서 $${tt(Et)}$를 $${tt(X.minus(L))}$로 나눈 몫은 $${tt(Qt)}$이고 나머지는 $${r}$이다.`,
        `$t=x^2$을 되돌리면 몫은 $${Qx.tex}$이고 나머지는 $${r}$이다.`,
      ],
    };
  },
  check([A0, B0]) {
    const f = E(A0);
    const b = E(B0);
    squareDivisor(b);
    const d = degree(f);
    need(d === 4 || d === 6);
    // 홀수 차수의 항이 없어야 x²에 대한 식으로 볼 수 있다.
    for (let e = 1; e < d; e += 2) need(isNil(coef(f, "x", e)));
    const [q, r] = divide(f, b);
    need(degree(r) <= 0);
    return res(`${show(q)}, ${show(r)}`, q, r);
  },
});

/* ── 심화하 · 서술형 ── 앞 차시(HC10101 다항식의 정리 · HC10105 나머지의 차수)의 판단 + 조립제법
 * 나누는 식은 x²-k인데 나누어지는 식에 홀수 차수의 항이 있다. 짝수 차수의 항과 홀수 차수의 항으로 나누어 정리하고
 * (홀수 쪽은 x로 묶어 x²의 식으로), 두 식을 따로 조립제법한 뒤 더한다. 홀수 쪽의 나머지에는 x가 곱해져 나머지가
 * 일차식이 될 수 있다(나머지의 차수는 나누는 식보다 낮으면 된다). 조건 해석이 둘(짝수 · 홀수로 나누기, x로 묶기)이고
 * 나머지가 일차식인지 상수인지 갈린다. */
const splitParity = spec<[number, number, number, number, number]>({
  key: "synthetic-division-by-splitting-parity",
  format: "서술형",
  difficulty: "심화하",
  title: "짝수 차수와 홀수 차수의 항으로 나누어 조립제법으로 x²-k로 나누기",
  ability: "reasoning",
  plan: "짝수 차수의 항의 합과 홀수 차수의 항의 합으로 나누고, 홀수 쪽은 x로 묶어 두 식 모두 x²에 대한 식으로 조립제법한 뒤 몫과 나머지를 더한다.",
  why: "나누는 식이 x²에 대한 일차식인데 나누어지는 식은 그렇지 않으므로, 식을 다시 정리하는 해석과 나머지에 x가 남는 판단이 함께 필요하다.",
  concepts: [1, 2],
  pre: [EXPAND, PUT],
  prompt: "조립제법을 이용하여 $@$를 $@$로 나누었을 때의 몫과 나머지를 차례로 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "나누는 식 x²-k(k는 ±1~3), 짝수 쪽 몫 x²+q(q는 ±1~5) · 나머지 ±1~9, x³의 계수 b는 ±1~3, 홀수 쪽 나머지 -5~5",
    when: "x³의 항이 있다(없으면 홀수 쪽이 일차식뿐이라 조립제법이 필요 없다).",
    branch: "x²-k로 나눔 / x²+k로 나눔 × 나머지가 일차식 / 상수",
    load: "나누어지는 식의 계수의 절댓값 20 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(5), nonzero(9), nonzero(3), span(-5, 5)) as [number, number, number, number, number][],
        "synthetic-division-by-splitting-parity",
      ),
    test: (k, q, re, b, ro) => big([q - k, ro - b * k, re - k * q], 20) && "값이 큼",
    same: (k, q, re, b, ro) => [division(X.pow(2).minus(k), C([1, b, q]), C([ro, re]))],
    count: 5,
  },
  make(k, q, re, b, ro) {
    const [c, d, e] = [q - k, ro - b * k, re - k * q];
    const f = C([1, b, c, d, e]);
    const B = X.pow(2).minus(k);
    const Ev = C([1, 0, c, 0, e]);
    const Od = C([b, 0, d, 0]);
    const In = C([b, 0, d]);
    const Qe = C([1, 0, q]);
    const Q = C([1, b, q]);
    const R = C([ro, re]);
    const bx = C([b, 0]);
    const rox = C([ro, 0]);
    return {
      branch: `${k > 0 ? "x²-k로 나눔" : "x²+k로 나눔"} · ${ro === 0 ? "나머지가 상수" : "나머지가 일차식"}`,
      slots: [f.tex, B.tex],
      answer: `$${Q.tex}$, $${R.tex}$`,
      steps: [
        `나누는 식 $${B.tex}$는 $x^2$에 대한 일차식이지만 나누어지는 식에는 차수가 홀수인 항이 있어 그대로 $x^2$에 대한 식으로 볼 수 없다. 그래서 차수가 짝수인 항과 홀수인 항으로 나누어 따로 나눈다.`,
        [
          `나누어지는 식은 차수가 짝수인 항의 합 $${Ev.tex}$와 홀수인 항의 합 $${Od.tex}$의 합이고, $${Od.tex}=x(${In.tex})$이다. $x^2=t$로 놓으면 $${Ev.tex}$는 $${tt(C([1, c, e]))}$, $${In.tex}$는 $${tt(C([b, d]))}$이다.`,
          `차수가 짝수인 항과 홀수인 항으로 나누었으나 홀수인 항을 $x$로 묶어 $x^2$에 대한 식으로 고치지 않았다.`,
          `$x^2=t$로 놓지 않고 $x^2$을 한 문자처럼 보아 두 식의 계수를 읽어도 된다.`,
          `$x^2$을 빼고 $${X.minus(k).tex}$로 나누듯이 다섯 계수를 그대로 첫 줄에 써서 조립제법을 하였다.`,
        ],
        [
          `${run(k, [1, c, e], low([1, c, e], k))} 따라서 $${Ev.tex}$를 $${B.tex}$로 나눈 몫은 $${Qe.tex}$이고 나머지는 $${re}$이다.`,
          `차수가 짝수인 항의 합으로 조립제법을 하였으나 몫과 나머지를 쓰지 않았다.`,
          `$${Ev.tex}$를 $${B.tex}$로 직접 나누어 몫과 나머지를 구해도 된다.`,
          `왼쪽에 $${-k}$를 써서 조립제법을 하였다.`,
        ],
        [
          `${run(k, [b, d], [b, ro])} 따라서 $${In.tex}$를 $${B.tex}$로 나눈 몫은 $${b}$, 나머지는 $${ro}$이고, $x$를 곱하면 $${Od.tex}$를 나눈 몫은 $${bx.tex}$, 나머지는 $${texOf(rox)}$이다.`,
          `홀수인 항의 합을 $x$로 묶어 나누었으나 몫과 나머지에 다시 $x$를 곱하지 않았다.`,
          `$${In.tex}=${b}(${B.tex})${ro === 0 ? "" : add(ro)}$로 고쳐 쓰고 $x$를 곱하여도 된다.`,
          `$${In.tex}$를 나눈 나머지를 상수항 $${d}$로 보았다.`,
        ],
        [
          `두 나눗셈의 몫과 나머지를 각각 더하면 몫은 $${Q.tex}$이고 나머지는 $${R.tex}$이다. 나머지는 나누는 식보다 차수가 낮다.`,
          `두 나눗셈의 몫과 나머지를 구하였으나 더하지 않았다.`,
          ro === 0
            ? `몫을 $${Qe.tex}$와 $${bx.tex}$의 합으로 써도 된다.`
            : `몫을 $${Qe.tex}$와 $${bx.tex}$의 합으로, 나머지를 $${re}$와 $${rox.tex}$의 합으로 써도 된다.`,
          `몫에 홀수인 항에서 나온 $${bx.tex}$를 더하지 않아 몫을 $${Qe.tex}$로 썼다.`,
        ],
        `따라서 몫은 $${Q.tex}$이고 나머지는 $${R.tex}$이다.`,
      ],
    };
  },
  check([A0, B0]) {
    const f = E(A0);
    const b = E(B0);
    const k = squareDivisor(b);
    need(degree(f) === 4 && int(coef(f, "x", 4)) === 1 && !isNil(coef(f, "x", 3)));
    const [c3, c2, c1, c0] = [3, 2, 1, 0].map((e) => int(coef(f, "x", e)));
    // 짝수 쪽과 홀수 쪽(x로 묶은 안쪽)을 따로 다시 나눈다.
    const even = E(`x^4+(${c2})x^2+(${c0})`);
    const inner = E(`(${c3})x^2+(${c1})`);
    const [qe, re] = divide(even, b);
    const ro = c3 * k + c1;
    const [q, r] = divide(f, b);
    need(same(q, plus(qe, E(`(${c3})x`))) && same(r, plus(re, E(`(${ro})x`))));
    return res(`${show(q)}, ${show(r)}`, [even, inner], [qe, re], [ro], [q, r]);
  },
});

/* ── 응용 · 단답형 ── 앞 차시(HC10104 유리화한 켤레의 값)의 판단 + 조립제법을 거듭 이용한 식의 정리
 * x가 분모에 근호가 있는 수로 주어진다. 분모를 유리화해 x=k±√m, 곧 x-k=±√m을 얻어야 조립제법을 거듭할 일차식이
 * 정해지고, 고쳐 쓴 식에서 (x-k)²=m · (x-k)³=±m√m으로 유리수 부분과 √m의 계수를 모은다. 가까운 것: 공개
 * value-near-hundred(x-k=100 — 근호가 없고 거듭제곱이 자릿수로 나뉜다), HC10105 value-at-a-root(이차식으로 나눈
 * 나머지에 대입). 여기는 x-k가 무리수라 홀수 차수와 짝수 차수의 계수가 따로 모인다. */
const RATIONAL_FORM = ["$x=\\dfrac{@}{@-\\sqrt{@}}$", "$x=\\dfrac{@}{@+\\sqrt{@}}$"];
const surdTex = (rat: number, irr: number, m: number) =>
  `${rat}${irr > 0 ? "+" : "-"}${Math.abs(irr) === 1 ? "" : Math.abs(irr)}\\sqrt{${m}}`;
const surdValue = spec<[number, number, number, number, number, number, number]>({
  key: "value-at-a-surd-by-recentering",
  format: "단답형",
  difficulty: "응용",
  title: "유리화한 수에서 정하는 일차식으로 고쳐 쓰고 구하는 식의 값",
  ability: "problem_solving",
  plan: "분모를 유리화해 x-k=±√m을 얻고, 조립제법을 거듭해 (x-k)에 대한 식으로 고친 뒤 (x-k)²=m을 써서 값을 구한다.",
  why: "어느 일차식으로 거듭 나눌지는 유리화한 x에서 정해지고, 고쳐 쓴 식의 짝수 · 홀수 차수의 계수가 유리수 부분과 근호의 계수로 갈린다.",
  concepts: [4],
  pre: [RATIONAL, PUT],
  prompt: RATIONAL_FORM.map((x) => `${x}일 때, 조립제법을 거듭 이용하여 $@$의 값을 구하시오.`),
  args: [],
  more: {
    domain: "k는 ±1~4, m은 2 · 3 · 5 · 6 · 7, 분자는 k²-m, (x-k)에 대한 식 a(x-k)³+b(x-k)²+c(x-k)+d의 a는 1 · 2, b · c · d는 ±1~4",
    when: "유리수 부분 bm+d와 √m의 계수 am+c가 0이 아니다.",
    branch: "x-k=√m / x-k=-√m × 왼쪽에 쓰는 수가 양수 / 음수",
    load: "주어진 식의 계수의 절댓값 40 이하, 값의 두 부분의 절댓값 60 이하",
    each: () =>
      spread(
        grid([0, 1], nonzero(4), [2, 3, 5, 6, 7], [1, 2], nonzero(4), nonzero(4), nonzero(4)) as [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ][],
        "value-at-a-surd-by-recentering",
      ).slice(0, 3000),
    test: (_f, k, m, a, b, c, d) => {
      const T = X.minus(k);
      const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
      return (
        (b * m + d === 0 || a * m + c === 0 ? "값의 한 부분이 0" : false) ||
        ((big(coefs(F), 40) || big([b * m + d, a * m + c], 60)) && "값이 큼")
      );
    },
    same: (_f, _k, m, a, b, c, d) => [`rc:${a},${b},${c},${d}`, `sv:${m}:${b * m + d}:${a * m + c}`],
    count: 5,
  },
  make(f, k, m, a, b, c, d) {
    const s = f === 0 ? 1 : -1;
    const n = k * k - m;
    const T = X.minus(k);
    const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
    const cs = coefs(F);
    const one = low(cs, k);
    const two = low(one.slice(0, 3), k);
    const three = low(two.slice(0, 2), k);
    const rat = b * m + d;
    const irr = s * (a * m + c);
    const ans = surdTex(rat, irr, m);
    const [dn, up] = s > 0 ? ["-", "+"] : ["+", "-"];
    const root = `\\sqrt{${m}}`;
    return {
      branch: `${s > 0 ? "x-k=√m" : "x-k=-√m"} · ${k > 0 ? "왼쪽에 쓰는 수가 양수" : "왼쪽에 쓰는 수가 음수"}`,
      slots: [n, k, m, F.tex],
      form: f,
      answer: `$${ans}$`,
      steps: [
        `분모와 분자에 $${k}${up}${root}$를 곱하면 분모는 $(${k}${dn}${root})(${k}${up}${root})=${wrap(k)}^2-${m}=${n}$이 되어 분자의 $${n}$과 약분되므로 $x=${k}${up}${root}$이고, $${T.tex}=${s < 0 ? "-" : ""}${root}$이다.`,
        `${run(k, cs, one)} 마지막 수를 뺀 ${list(one.slice(0, 3))}로 한 번 더 하면 아래 줄은 ${list(two)}이고, 다시 ${list(two.slice(0, 2))}로 하면 ${list(three)}이므로 주어진 식은 $${around(C([a, b, c, d]), k)}$이다.`,
        `$(${T.tex})^2=${m}$이고 $(${T.tex})^3=${s < 0 ? "-" : ""}${m}${root}$이므로 값의 유리수 부분은 $${wrap(b)}\\times ${m}${add(d)}=${rat}$이고, $${root}$의 계수는 $${s < 0 ? `-(${a}\\times ${m}${add(c)})` : `${a}\\times ${m}${add(c)}`}=${irr}$이다. 따라서 구하는 값은 $${ans}$이다.`,
      ],
    };
  },
  check([n0, k0, m0, F0], form) {
    const [n, k, m] = [int(n0), int(k0), int(m0)];
    // 분자가 분모를 유리화한 수와 같아야 x=k±√m이 된다.
    need(m > 1 && squareRoot(m) === undefined && n === k * k - m);
    const G = put(E(F0), "x", E(`x+(${k})`));
    need(degree(G) === 3);
    const [a, b, c, d] = [3, 2, 1, 0].map((e) => int(coef(G, "x", e)));
    const s = form === 0 ? 1 : -1;
    const rat = b * m + d;
    const irr = s * (a * m + c);
    need(rat !== 0 && irr !== 0);
    return res(`$${surdTex(rat, irr, m)}$`, n, [rat], [irr]);
  },
});

/* ── 심화하 · 단답형 ── 앞 차시(HC10103 완전제곱식 · HC10105 나누는 식으로 차수 낮추기)의 판단 + 조립제법을 거듭 이용한 식의 정리
 * 나누는 식 x²-2kx+(k²-m)을 (x-k)²-m으로 읽어야 조립제법을 거듭할 일차식 x-k가 정해진다. (x-k)에 대한 식으로 고친
 * 뒤 (x-k)²을 나누는 식과 m의 합으로 바꾸어 차수를 낮추면 나머지가 남는다. 조건 해석이 둘(완전제곱식으로 읽기,
 * (x-k)²을 바꾸어 넣기)이다. 가까운 것: 공개 remainder-by-square(m=0 — 고친 식의 끝 두 항이 바로 나머지), HC10105
 * remainder-by-quadratic(긴 나눗셈). */
const shiftedSquare = spec<[number, number, number, number, number, number]>({
  key: "remainder-by-shifted-square",
  format: "단답형",
  difficulty: "심화하",
  title: "완전제곱식으로 읽은 이차식으로 나눈 나머지",
  ability: "reasoning",
  plan: "나누는 식을 (x-k)²-m으로 읽고, 조립제법을 거듭해 (x-k)에 대한 식으로 고친 뒤 (x-k)²=(나누는 식)+m으로 차수를 낮춘다.",
  why: "어느 일차식으로 거듭 나눌지는 나누는 식을 완전제곱식으로 읽어야 정해지고, 고친 식에서 (x-k)²을 바꾸어 넣어야 나머지가 남는다.",
  concepts: [4],
  pre: [SQUARE, EXPAND],
  prompt: "조립제법을 거듭 이용하여 $@$를 $@$로 나누었을 때의 나머지를 구하시오.",
  args: [],
  more: {
    domain: "k는 ±1~3, m은 ±1~5(0이면 remainder-by-square), (x-k)에 대한 식의 a는 1 · 2, b · c · d는 ±1~4",
    when: "나머지의 일차항의 계수 am+c가 0이 아니다(0이면 나머지가 상수로 줄어든다).",
    branch: "(x-k)²에서 m을 뺀 식 / 더한 식 × 왼쪽에 쓰는 수가 양수 / 음수",
    load: "주어진 식과 나누는 식의 계수의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(5), [1, 2], nonzero(4), nonzero(4), nonzero(4)) as [
          number,
          number,
          number,
          number,
          number,
          number,
        ][],
        "remainder-by-shifted-square",
      ).slice(0, 3000),
    test: (k, m, a, b, c, d) => {
      const T = X.minus(k);
      const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
      return (a * m + c === 0 && "나머지가 상수") || (big([...coefs(F), 2 * k, k * k - m], 40) && "값이 큼");
    },
    same: (k, m, a, b, c, d) => {
      const T = X.minus(k);
      const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
      const B = T.pow(2).minus(m);
      const [Q, R] = F.div(B);
      return [division(B, Q, R), `rc:${a},${b},${c},${d}`];
    },
    count: 5,
  },
  make(k, m, a, b, c, d) {
    const T = X.minus(k);
    const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
    const B = T.pow(2).minus(m);
    const cs = coefs(F);
    const one = low(cs, k);
    const two = low(one.slice(0, 3), k);
    const three = low(two.slice(0, 2), k);
    const u = a * m + c;
    const v = b * m + d;
    const R = T.times(u).plus(v);
    const t = `(${T.tex})`;
    const mt = m < 0 ? `${m}` : `+${m}`;
    return {
      branch: `${m > 0 ? "(x-k)²에서 m을 뺀 식" : "(x-k)²에 m을 더한 식"} · ${k > 0 ? "왼쪽에 쓰는 수가 양수" : "왼쪽에 쓰는 수가 음수"}`,
      slots: [F.tex, B.tex],
      answer: `$${R.tex}$`,
      steps: [
        `곱셈공식으로 $${B.tex}=${t}^2${add(-m)}$이므로 $${t}^2=(${B.tex})${mt}$이다. 따라서 주어진 식을 $${T.tex}$에 대한 식으로 고친다.`,
        `${run(k, cs, one)} 마지막 수를 뺀 ${list(one.slice(0, 3))}로 한 번 더 하면 아래 줄은 ${list(two)}이고, 다시 ${list(two.slice(0, 2))}로 하면 ${list(three)}이므로 주어진 식은 $${around(C([a, b, c, d]), k)}$이다.`,
        `$${t}^3=${t}\\times ${t}^2$이므로 $${t}^2$ 대신 $(${B.tex})${mt}$를 넣으면 주어진 식은 $${B.tex}$의 배수와 $${t}$에 대한 일차식의 합이 된다. 그 일차식의 $${t}$의 계수는 $${a}\\times ${wrap(m)}${add(c)}=${u}$이고 상수항은 $${wrap(b)}\\times ${wrap(m)}${add(d)}=${v}$이다.`,
        `$${u}${t}${add(v)}=${R.tex}$는 나누는 식보다 차수가 낮으므로 구하는 나머지는 $${R.tex}$이다.`,
      ],
    };
  },
  check([F0, B0]) {
    const f = E(F0);
    const b = E(B0);
    need(degree(f) === 3 && degree(b) === 2 && int(coef(b, "x", 2)) === 1);
    // 나누는 식 x²+px+q를 (x-k)²-m으로 읽는다(p가 짝수여야 k가 정수).
    const p = int(coef(b, "x", 1));
    need(p % 2 === 0);
    const k = -p / 2;
    const m = k * k - int(coef(b, "x", 0));
    need(m !== 0);
    const G = put(f, "x", E(`x+(${k})`));
    const [a, bb, c, d] = [3, 2, 1, 0].map((e) => int(coef(G, "x", e)));
    const [, r] = divide(f, b);
    need(same(r, E(`(${a * m + c})(x-(${k}))+(${bb * m + d})`)));
    return res(show(r), a * m + c, bb * m + d, r);
  },
});

/* ── 응용 · 단답형 ── 앞 차시(HC10103 공통부분의 치환)의 판단 + 조립제법(거꾸로: 나누어떨어지는 조건으로 계수)
 * squareBySubstitution의 거꾸로다. x²=t로 놓아 t-k로 조립제법하되, 계수 a가 미지수라 아래 줄이 a의 식이 되고
 * «나머지가 0»에서 a를 정한다. 육차식은 t²의 계수가 빠져 첫 줄에 0을 넣어야 한다. 가까운 것: 공개 quotient-from-remainder
 * (일차식으로 나눈 나머지로 계수를 정함 — 치환이 없다). */
const ca = (v: number) => (v === 1 ? "" : v === -1 ? "-" : `${v}`);
const exactBySubstitution = spec<[number, number, number]>({
  key: "coefficient-for-exact-division-by-square",
  format: "단답형",
  difficulty: "응용",
  title: "x²-k로 나누어떨어지게 하는 계수와 몫",
  ability: "problem_solving",
  plan: "x²=t로 놓아 t-k로 조립제법하고, a가 든 나머지가 0이 되는 a를 구한 뒤 몫에 t=x²을 되돌린다.",
  why: "이차식으로 나누는 조건을 조립제법으로 따지려면 치환이 먼저 필요하고, 아래 줄의 마지막 수가 a의 식이 되어 조건이 방정식이 된다.",
  concepts: [1, 2],
  pre: [EXPAND, PUT],
  prompt: [
    "$x^4+ax^2@$가 $@$로 나누어떨어지도록 하는 상수 $a$의 값과 그때의 몫을 차례로 구하시오.",
    "$x^6+ax^2@$가 $@$로 나누어떨어지도록 하는 상수 $a$의 값과 그때의 몫을 차례로 구하시오.",
  ],
  args: [],
  more: {
    domain: "나누는 식 x²-k 또는 x²+k(k는 1~4); 사차식은 t의 몫 t+q(q는 ±1~5, q≠k), 육차식은 a가 ±1~6",
    when: "a가 0이 아니고 상수항이 0이 아니다.",
    branch: "사차식을 x²-k로 / 사차식을 x²+k로 / 육차식(t²의 항이 빠짐)",
    load: "상수항의 절댓값 40 이하",
    each: () =>
      spread(
        [...grid([0, 2], span(1, 4), nonzero(5)), ...grid([1], span(1, 4), nonzero(6))] as [number, number, number][],
        "coefficient-for-exact-division-by-square",
      ),
    test: (g, k, v) => {
      const L = g === 2 ? -k : k;
      const [a, e] = g === 1 ? [v, -L * (L * L + v)] : [v - L, -L * v];
      return (a === 0 || e === 0 ? "a나 상수항이 0" : false) || (Math.abs(e) > 40 && "값이 큼");
    },
    same: (g, k, v) => {
      const L = g === 2 ? -k : k;
      const qt = g === 1 ? [1, L, L * L + v] : [1, v];
      return [division(X.pow(2).minus(L), evenOf(qt), P.num(0))];
    },
    count: 5,
  },
  make(g, k, v) {
    const L = g === 2 ? -k : k;
    const six = g === 1;
    const [a, e] = six ? [v, -L * (L * L + v)] : [v - L, -L * v];
    const qt = six ? [1, L, L * L + a] : [1, a + L];
    const Qt = C(qt);
    const Qx = evenOf(qt);
    const B = X.pow(2).minus(L);
    const top = six ? ["1", "0", "a", `${e}`] : ["1", "a", `${e}`];
    const row = six
      ? ["1", `${L}`, `a${add(L * L)}`, `${ca(L)}a${add(L * L * L + e)}`]
      : ["1", `a${add(L)}`, `${ca(L)}a${add(L * L + e)}`];
    const rest = six ? L * L * L + e : L * L + e;
    return {
      branch: six ? "육차식(t²의 항이 빠짐)" : L > 0 ? "사차식을 x²-k로" : "사차식을 x²+k로",
      slots: [add(e), B.tex],
      form: six ? 1 : 0,
      answer: `$${a}$, $${Qx.tex}$`,
      steps: [
        `나누어지는 식에는 차수가 짝수인 항만 있으므로 $x^2=t$로 놓으면 $${six ? "t^3" : "t^2"}+at${add(e)}$를 $${tt(X.minus(L))}$로 나누는 것과 같다.`,
        `${six ? "$t^2$의 항이 없으므로 그 자리에 $0$을 넣는다. " : ""}왼쪽에 $${L}$를, 첫 줄에 ${list(top)}를 쓰고 조립제법을 하면 아래 줄의 수는 차례로 ${list(row)}이다.`,
        `나누어떨어지려면 마지막 수가 $0$이어야 하므로 $${ca(L)}a${add(rest)}=0$에서 $a=${a}$이다.`,
        `이때 몫은 $${tt(Qt)}$이므로 $t=x^2$을 되돌리면 구하는 몫은 $${Qx.tex}$이다.`,
      ],
    };
  },
  check([e0, B0], form) {
    const e = int(e0);
    const L = squareDivisor(E(B0));
    need(e !== 0);
    // t^n+at+e를 t-L로 나눈 나머지 L^n+aL+e가 0인 a(검산은 직접 나눈다).
    const n = form === 1 ? 3 : 2;
    const num = -(L ** n + e);
    need(num % L === 0);
    const a = num / L;
    need(a !== 0);
    const f = E(`x^${2 * n}+(${a})x^2+(${e})`);
    const [q, r] = divide(f, E(B0));
    need(isNil(r));
    return res(`$${a}$, ${show(q)}`, a, q);
  },
});

/* ── 심화하 · 단답형 ── 앞 차시(HC10103 완전제곱식 · HC10104 범위로 부호 정하기)의 판단 + 조립제법을 거듭 이용한 식의 정리
 * x가 이차방정식의 근 가운데 범위에 맞는 것으로 주어진다. 방정식을 (x-k)²=m으로 읽고, 범위의 경계가 두 근 k±√m 사이에
 * 있음을 √m과 견주어 x-k의 부호를 정해야 한다. 그 뒤는 고쳐 쓴 식의 짝수 · 홀수 차수로 값을 모은다. 조건 해석이 둘
 * (완전제곱식으로 읽기 · 범위로 근 하나 고르기)이다. 가까운 것: 이 판의 value-at-a-surd-by-recentering(x를 유리화로
 * 얻는다 — 근을 고르는 판단이 없다), HC10104 공개 gap-from-sum-and-product(크기 조건으로 차의 부호). */
const ROOT_FORM = ["$x>@$", "$x<@$"];
const rootValue = spec<[number, number, number, number, number, number, number, number]>({
  key: "value-at-a-chosen-root-by-recentering",
  format: "단답형",
  difficulty: "심화하",
  title: "범위로 고른 이차방정식의 근에서 구하는 식의 값",
  ability: "reasoning",
  plan: "방정식을 (x-k)²=m으로 고쳐 두 근 k±√m을 얻고, 범위로 x-k의 부호를 정한 뒤 조립제법을 거듭해 (x-k)에 대한 식으로 고쳐 값을 구한다.",
  why: "어느 일차식으로 거듭 나눌지와 x-k의 부호가 모두 앞 차시의 판단(완전제곱식 · 범위로 부호 정하기)으로 정해진다.",
  idle: {
    slots: [2],
    why: "범위의 경계는 두 근 사이에 있기만 하면 같은 근을 고른다. 경계가 두 근 밖으로 나가면 검산이 거절한다(근이 둘 또는 없음).",
  },
  concepts: [4],
  pre: [SQUARE, PUT],
  prompt: ROOT_FORM.map((r) => `$x^2@x@=0$이고 ${r}인 $x$에 대하여, 조립제법을 거듭 이용하여 $@$의 값을 구하시오.`),
  args: [],
  more: {
    domain: "k는 ±1~3, m은 2 · 3 · 5 · 6 · 7, 범위의 경계는 k-1 · k · k+1(두 근 사이), (x-k)에 대한 식의 a는 1 · 2, b · c · d는 ±1~4",
    when: "범위의 경계가 두 근 사이에 있어 근이 하나만 남는다. 값의 유리수 부분과 √m의 계수가 0이 아니다.",
    branch: "큰 근(x>경계) / 작은 근(x<경계) × 경계가 k / k가 아님",
    load: "주어진 식의 계수의 절댓값 40 이하, 값의 두 부분의 절댓값 60 이하",
    each: () =>
      spread(
        grid([0, 1], nonzero(3), [2, 3, 5, 6, 7], [-1, 0, 1], [1, 2], nonzero(4), nonzero(4), nonzero(4)) as [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ][],
        "value-at-a-chosen-root-by-recentering",
      ).slice(0, 3000),
    test: (_f, k, m, _j, a, b, c, d) => {
      const T = X.minus(k);
      const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
      return (
        (b * m + d === 0 || a * m + c === 0 ? "값의 한 부분이 0" : false) ||
        ((big(coefs(F), 40) || big([b * m + d, a * m + c, 2 * k, k * k - m], 60)) && "값이 큼")
      );
    },
    same: (_f, _k, m, _j, a, b, c, d) => [`rc:${a},${b},${c},${d}`, `sv:${m}:${b * m + d}:${a * m + c}`],
    count: 5,
  },
  make(f, k, m, j, a, b, c, d) {
    const s = f === 0 ? 1 : -1;
    const T = X.minus(k);
    const Eq = T.pow(2).minus(m);
    const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
    const cs = coefs(F);
    const one = low(cs, k);
    const two = low(one.slice(0, 3), k);
    const three = low(two.slice(0, 2), k);
    const rat = b * m + d;
    const irr = s * (a * m + c);
    const ans = surdTex(rat, irr, m);
    const root = `\\sqrt{${m}}`;
    const bound = k + j;
    const [p, q] = [Eq.at("x", 1).n, Eq.at("x", 0).n];
    const between =
      j === 0
        ? `경계 $${bound}$는 두 근 $${k}-${root}$, $${k}+${root}$의 가운데이므로`
        : `$${Math.abs(j)}<${root}$이므로 $${k}-${root}<${bound}<${k}+${root}$이고`;
    return {
      branch: `${s > 0 ? "큰 근(x>경계)" : "작은 근(x<경계)"} · ${j === 0 ? "경계가 k" : "경계가 k가 아님"}`,
      slots: [add(p), add(q), bound, F.tex],
      form: f,
      answer: `$${ans}$`,
      steps: [
        `곱셈공식으로 $${Eq.tex}=(${T.tex})^2-${m}$이므로 방정식은 $(${T.tex})^2=${m}$이고, 두 근은 $x=${k}+${root}$, $x=${k}-${root}$이다.`,
        `${between} $${ROOT_FORM[f].slice(1, -1).replace("@", `${bound}`)}$인 근은 $x=${k}${s > 0 ? "+" : "-"}${root}$뿐이다. 따라서 $${T.tex}=${s < 0 ? "-" : ""}${root}$이다.`,
        `${run(k, cs, one)} 마지막 수를 뺀 ${list(one.slice(0, 3))}로 한 번 더 하면 아래 줄은 ${list(two)}이고, 다시 ${list(two.slice(0, 2))}로 하면 ${list(three)}이므로 주어진 식은 $${around(C([a, b, c, d]), k)}$이다.`,
        `$(${T.tex})^2=${m}$이고 $(${T.tex})^3=${s < 0 ? "-" : ""}${m}${root}$이므로 값의 유리수 부분은 $${wrap(b)}\\times ${m}${add(d)}=${rat}$이고, $${root}$의 계수는 $${s < 0 ? `-(${a}\\times ${m}${add(c)})` : `${a}\\times ${m}${add(c)}`}=${irr}$이다. 따라서 구하는 값은 $${ans}$이다.`,
      ],
    };
  },
  check([p0, q0, b0, F0], form) {
    const [p, q, bound] = [int(p0), int(q0), int(b0)];
    // x²+px+q=0을 (x-k)²=m으로 읽는다.
    need(p % 2 === 0);
    const k = -p / 2;
    const m = k * k - q;
    need(m > 1 && squareRoot(m) === undefined);
    // 경계가 두 근 사이에 있어야 근이 하나만 남는다: (경계-k)² < m
    need((bound - k) ** 2 < m);
    const G = put(E(F0), "x", E(`x+(${k})`));
    need(degree(G) === 3);
    const [a, b, c, d] = [3, 2, 1, 0].map((e) => int(coef(G, "x", e)));
    const s = form === 0 ? 1 : -1;
    const rat = b * m + d;
    const irr = s * (a * m + c);
    need(rat !== 0 && irr !== 0);
    return res(`$${surdTex(rat, irr, m)}$`, m, [rat], [irr]);
  },
});

/* ── 응용 · 단답형 ── 앞 차시(HC10103 공통부분의 치환)의 판단 + 조립제법
 * 나누어지는 식이 (x²+sx+p)(x²+sx+q)의 곱으로, 나누는 식이 x²+sx-c로 주어진다. 공통부분 x²+sx를 t로 놓으면
 * t에 대한 이차식을 t-c로 나누는 조립제법이 된다. squareBySubstitution과 달리 치환하는 것이 x²이 아니라 일차항이
 * 있는 식이고, 곱을 전개하지 않고 t의 식으로 바로 옮긴다(정방향 치환 — 전개된 식에서 공통부분을 알아보는 일은 없다). */
const commonPart = spec<[number, number, number, number]>({
  key: "synthetic-division-by-substituting-common-part",
  format: "단답형",
  difficulty: "응용",
  title: "공통부분을 한 문자로 놓고 조립제법으로 나눈 몫과 나머지",
  ability: "problem_solving",
  plan: "공통부분 x²+sx를 t로 놓아 나누어지는 식을 t의 이차식으로, 나누는 식을 t-c로 바꾸어 조립제법하고 t를 되돌린다.",
  why: "나누는 식이 이차식이라 그대로는 조립제법을 쓸 수 없고, 두 식에 같이 있는 x²+sx를 한 문자로 보아야 일차식으로 나누는 꼴이 된다.",
  concepts: [1, 2],
  pre: [EXPAND, PUT],
  prompt: "조립제법을 이용하여 $@$를 $@$로 나누었을 때의 몫과 나머지를 차례로 구하시오.",
  args: [],
  more: {
    domain: "공통부분 x²+sx(s는 ±1~3), 두 인수의 상수 p<q(±1~5), 나누는 식의 상수 -c(c는 ±1~6)",
    when: "나머지 (c+p)(c+q)가 0이 아니다(0이면 나누는 식이 인수와 같아진다).",
    branch: "나누는 식의 상수항이 음수 / 양수 × 두 인수의 상수의 부호가 같음 / 다름",
    load: "t의 식의 계수의 절댓값 30 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(5), nonzero(5), nonzero(6)) as [number, number, number, number][],
        "synthetic-division-by-substituting-common-part",
      ),
    test: (_s, p, q, c) =>
      (p >= q && "맞바꿈") || ((c + p) * (c + q) === 0 && "나누어떨어짐") || (big([p * q, p + q + c, (c + p) * (c + q)], 30) && "값이 큼"),
    same: (s, p, q, c) => {
      const U = C([1, s, 0]);
      return [division(U.minus(c), U.plus(p + q + c), P.num((c + p) * (c + q))), `cp:${Math.abs(s)},${p},${q},${c}`];
    },
    count: 5,
  },
  make(s, p, q, c) {
    const U = C([1, s, 0]);
    const ts = [1, p + q, p * q];
    const row = low(ts, c);
    const r = last(row);
    const Qt = C([1, p + q + c]);
    const Qx = U.plus(p + q + c);
    const B = U.minus(c);
    return {
      branch: `${c > 0 ? "나누는 식의 상수항이 음수" : "나누는 식의 상수항이 양수"} · ${p * q > 0 ? "두 인수의 상수의 부호가 같음" : "두 인수의 상수의 부호가 다름"}`,
      slots: [`(${U.plus(p).tex})(${U.plus(q).tex})`, B.tex],
      answer: `$${Qx.tex}$, $${r}$`,
      steps: [
        `두 식에 공통으로 $${U.tex}$가 있으므로 $${U.tex}=t$로 놓으면 나누어지는 식은 $(${tt(X.plus(p))})(${tt(X.plus(q))})=${tt(C(ts))}$, 나누는 식은 $${tt(X.minus(c))}$가 되어 조립제법을 쓸 수 있다.`,
        `${run(c, ts, row)} 따라서 몫은 $${tt(Qt)}$이고 나머지는 $${r}$이다.`,
        `$t=${U.tex}$를 되돌리면 몫은 $${Qx.tex}$이고 나머지는 $${r}$이다.`,
      ],
    };
  },
  check([A0, B0]) {
    const f = E(A0);
    const b = E(B0);
    need(degree(b) === 2 && int(coef(b, "x", 2)) === 1);
    const s = int(coef(b, "x", 1));
    need(s !== 0);
    // 나누어지는 식이 x²+sx에 대한 이차식 u²+Au+B여야 한다: x³의 계수 2s, x의 계수 sA.
    need(degree(f) === 4 && int(coef(f, "x", 4)) === 1 && int(coef(f, "x", 3)) === 2 * s);
    const A = int(coef(f, "x", 2)) - s * s;
    need(int(coef(f, "x", 1)) === s * A);
    const [q, r] = divide(f, b);
    need(degree(r) <= 0 && !isNil(r));
    return res(`${show(q)}, ${show(r)}`, q, r);
  },
});

/* ── 심화하 · 서술형 ── 앞 차시(HC10101 다항식의 정리 · HC10103 치환 · HC10105 나누어떨어짐)의 판단 + 조립제법
 * x⁴+ax³+bx²+cx+d가 x²-k로 나누어떨어지게 하는 a, b. 짝수 차수 쪽(b가 있음)과 홀수 차수 쪽(a가 있음)으로 갈라
 * 각각 x²에 대한 식으로 조립제법하면 나머지가 (ka+c)x+(kb+k²+d)이고, 이것이 0인 다항식이려면 두 수가 모두 0이다
 * (조건 해석 둘). splitParity의 거꾸로이고 exactBySubstitution과 달리 미지수가 두 쪽에 하나씩 있다. */
const exactSplit = spec<[number, number, number]>({
  key: "two-coefficients-for-exact-division-by-splitting-parity",
  format: "서술형",
  difficulty: "심화하",
  title: "짝수 차수와 홀수 차수의 항으로 갈라 x²-k로 나누어떨어지게 하는 두 계수",
  ability: "reasoning",
  plan: "짝수 차수의 항과 홀수 차수의 항으로 갈라 각각 x²에 대한 식으로 조립제법하고, 두 나머지가 모두 0이 되는 a, b를 구한 뒤 두 몫을 더한다.",
  why: "a는 홀수 차수 쪽에만, b는 짝수 차수 쪽에만 있어서, 식을 갈라 정리해야 조건이 하나에 하나씩 맞물린다.",
  concepts: [1, 2],
  pre: [EXPAND, PUT],
  prompt:
    "$x^4+ax^3+bx^2@x@$가 $@$로 나누어떨어지도록 하는 상수 $a$, $b$의 값과 그때의 몫을 차례로 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "나누는 식 x²-k(k는 ±1~3), a는 ±1~4, b는 ±1~5(b≠-k — 상수항이 0이 되지 않게)",
    when: "상수항 d=-k(k+b)와 x의 계수 c=-ak가 0이 아니다.",
    branch: "x²-k로 나눔 / x²+k로 나눔 × a가 양수 / 음수",
    load: "상수항의 절댓값 30 이하",
    each: () =>
      spread(grid(nonzero(3), nonzero(4), nonzero(5)) as [number, number, number][], "two-coefficients-for-exact-division-by-splitting-parity"),
    test: (k, a, b) =>
      (b === -k && "상수항이 0") ||
      (Math.abs(a * k) === 1 && "x의 계수가 ±1(발문에 수가 없음)") ||
      (Math.abs(k * (k + b)) > 30 && "값이 큼"),
    same: (k, a, b) => [division(X.pow(2).minus(k), C([1, a, b + k]), P.num(0))],
    count: 5,
  },
  make(k, a, b) {
    const [c, d] = [-a * k, -k * (k + b)];
    const B = X.pow(2).minus(k);
    const cx = C([c, 0]);
    const Q = C([1, a, b + k]);
    const Qe = C([1, 0, b + k]);
    const ax = C([a, 0]);
    const evenRow = ["1", `b${add(k)}`, `${ca(k)}b${add(k * k + d)}`];
    const oddRow = ["a", `${ca(k)}a${add(c)}`];
    return {
      branch: `${k > 0 ? "x²-k로 나눔" : "x²+k로 나눔"} · ${a > 0 ? "a가 양수" : "a가 음수"}`,
      slots: [add(c), add(d), B.tex],
      answer: `$${a}$, $${b}$, $${Q.tex}$`,
      steps: [
        `나누는 식 $${B.tex}$는 $x^2$에 대한 일차식이지만 나누어지는 식에는 차수가 홀수인 항이 있다. 차수가 짝수인 항과 홀수인 항으로 갈라 따로 나누면 나머지는 (홀수 쪽의 나머지)$\\times x$와 짝수 쪽의 나머지의 합이고, 이것이 $0$이려면 두 나머지가 모두 $0$이어야 한다.`,
        [
          `짝수인 항의 합은 $x^4+bx^2${add(d)}$, 홀수인 항의 합은 $ax^3${cx.tex.startsWith("-") ? "" : "+"}${cx.tex}=x(ax^2${add(c)})$이다. $x^2=t$로 놓으면 두 식은 $t^2+bt${add(d)}$와 $at${add(c)}$가 되고, 조립제법의 왼쪽에 쓸 수는 $${k}$이다.`,
          `짝수인 항과 홀수인 항으로 갈랐으나 홀수인 항을 $x$로 묶어 $x^2$에 대한 식으로 고치지 않았다.`,
          `$x^2=t$로 놓지 않고 $x^2$을 한 문자처럼 보아 두 식의 계수를 읽어도 된다.`,
          `다섯 계수를 그대로 첫 줄에 써서 $x-${wrap(k)}$로 나누듯이 조립제법을 하였다.`,
        ],
        [
          `짝수 쪽: 왼쪽에 $${k}$를, 첫 줄에 $1$, $b$, $${d}$를 쓰고 조립제법을 하면 아래 줄의 수는 차례로 ${list(evenRow)}이다. 나머지가 $0$이어야 하므로 $${ca(k)}b${add(k * k + d)}=0$에서 $b=${b}$이다.`,
          `짝수 쪽의 조립제법을 하였으나 나머지를 $0$으로 놓아 $b$를 구하지 않았다.`,
          `$x^4+bx^2${add(d)}$를 $${B.tex}$로 직접 나누어 나머지 $${ca(k)}b${add(k * k + d)}$를 구해 $0$으로 놓아도 된다.`,
          `왼쪽에 $${-k}$를 써서 $b$를 구하였다.`,
        ],
        [
          `홀수 쪽: 왼쪽에 $${k}$를, 첫 줄에 $a$, $${c}$를 쓰고 조립제법을 하면 아래 줄의 수는 차례로 ${list(oddRow)}이다. 나머지가 $0$이어야 하므로 $${ca(k)}a${add(c)}=0$에서 $a=${a}$이다.`,
          `홀수 쪽의 조립제법을 하였으나 나머지를 $0$으로 놓아 $a$를 구하지 않았다.`,
          `$ax^2${add(c)}=a(${B.tex})+(${ca(k)}a${add(c)})$로 고쳐 쓰고 나머지를 $0$으로 놓아도 된다.`,
          `왼쪽에 $${-k}$를 써서 $a$를 구하였다.`,
        ],
        [
          `이때 짝수 쪽의 몫은 $${tt(C([1, b + k]))}$에서 $${Qe.tex}$, 홀수 쪽의 몫은 $${a}$에 $x$를 곱한 $${ax.tex}$이므로 두 몫을 더하면 $${Q.tex}$이다.`,
          `두 쪽의 몫을 구하였으나 더하지 않았다.`,
          `구한 $a$, $b$를 넣은 식을 $${B.tex}$로 직접 나누어 몫을 구해도 된다.`,
          `홀수 쪽에서 나온 $${ax.tex}$를 더하지 않아 몫을 $${Qe.tex}$로 썼다.`,
        ],
        `따라서 $a=${a}$, $b=${b}$이고 그때의 몫은 $${Q.tex}$이다.`,
      ],
    };
  },
  check([c0, d0, B0]) {
    const b0 = E(B0);
    const k = squareDivisor(b0);
    const [c, d] = [int(c0), int(d0)];
    need(k !== 0 && c % k === 0 && (k * k + d) % k === 0);
    const a = -c / k;
    const b = -(k * k + d) / k;
    need(a !== 0 && b !== 0);
    const f = E(`x^4+(${a})x^3+(${b})x^2+(${c})x+(${d})`);
    const [q, r] = divide(f, b0);
    need(isNil(r));
    return res(`$${a}$, $${b}$, ${show(q)}`, [k], eq("b", b), eq("a", a), [q]);
  },
});

/** HC10106 통합 유형(둘째 회차의 틀 `second`로 앞 회차 뒤에 고른다) */
export const x06Second: readonly HighSpec[] = [
  squareBySubstitution,
  splitParity,
  surdValue,
  shiftedSquare,
  exactBySubstitution,
  rootValue,
  commonPart,
  exactSplit,
];
