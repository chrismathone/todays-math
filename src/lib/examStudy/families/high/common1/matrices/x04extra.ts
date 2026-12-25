/**
 * HC10404 행렬의 곱셈의 성질 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 30유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다.
 * - 역행렬 · 행렬식 · 케일리-해밀턴 정리 · 일차변환은 풀이 · 검산 어디에도 쓰지 않는다. 이항정리(확률과 통계)도 쓰지
 *   않는다: 거듭제곱은 앞에서 구한 거듭제곱을 다시 곱해 구하고, «A^k이면 A^(k+1)도»처럼 일반 지수를 가정하는 줄은
 *   쓰지 않는다(수학적 귀납법 — 이 차시의 범위 밖. HC10404 검토 43~46).
 * - 심화하 이상은 조건 해석이나 경우 나누기가 둘 이상이다.
 * - 관계식의 거듭제곱(relation-power-combination)은 경우 나누기가 지수의 몫의 홀짝 하나라 심화상에서 심화중으로
 *   옮겼다(검토 125~128). 심화상 단답형에는 늘린 공개 유형 둘이 남는다.
 * - 교환법칙과 제곱의 두 성분(commuting-root-entries)은 공개한 commuting-square-root가 B² 전체를 주어 A와
 *   AB=BA가 없어도 B가 정해지던 것(검토 88~92)을 고쳐, B²의 두 성분만 주는 구조로 다시 세웠다.
 * - 차시 전체 «같은 수» 열쇠로 답을 정하는 수가 같은 조건을 다시 쓰지 않는다.
 *
 * 검산(check)은 발문의 글만 읽고 풀이와 다른 길로 구한다: 거듭제곱은 행렬을 그 수만큼 곱하고, 개수는 성분을 넣어
 * 보며 세고, 관계식은 다항식의 나머지로 줄인다(풀이가 쓰는 «세제곱이 ±E»를 쓰지 않는다).
 */
import { int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { ints, mPow, readM } from "./check";
import { comboT, mat, mul, pow, same, sgn, wrap, type M } from "./kit";
import { co, pt, readPlace } from "./m03a";
import { EQUAL, FACTOR, MATRIX_POWER, PRODUCT, SQUARE_ROOT } from "./names";
import { draw, nonzero, span, squareKeys, steady } from "./xkit34";

const big = (vs: readonly number[], lim: number) =>
  vs.some((v) => Math.abs(v) > lim);
const gcd = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd(b, a % b);
/**
 * B=(m, t; 0, m) 꼴의 «같은 수» 열쇠: 두 수 그대로와, 실수배를 지운 비(2B와 B는 답만 두 배인 같은 문항이다).
 * 공개한 commuting-square-root~2(`x04.ts`)와 같이 쓴다.
 */
export const rootKeys = (m: number, t: number) => {
  const g = gcd(m, t);
  return [
    `csr:${Math.abs(m)},${Math.abs(t)}`,
    `csrS:${Math.abs(m) / g},${Math.abs(t) / g}`,
  ];
};
/** 자연수 n의 양의 약수 */
const divisors = (n: number) => span(1, n).filter((d) => n % d === 0);

/* ── 응용 · 단답형: (1, 1) 성분과 (2, 2) 성분이 같고 한 성분이 0인 행렬의 거듭제곱 ───── */

/** 곱 XY의 (i, j) 성분의 계산. 0이 든 곱은 쓰지 않는다(`0\times`, `+0`이 지면에 찍히지 않게). */
function dotSkip(X: M, Y: M, i: number, j: number): string {
  const parts = [0, 1].filter((k) => X[i][k] !== 0 && Y[k][j] !== 0);
  const v = X[i][0] * Y[0][j] + X[i][1] * Y[1][j];
  const say = parts.map((k, t) => {
    const u = X[i][k];
    const head = t === 0 ? `${u}` : u < 0 ? `-${-u}` : `+${u}`;
    return `${head}\\times ${wrap(Y[k][j])}`;
  });
  return `${say.join("")}=${v}`;
}

const triPower = spec({
  key: "equal-diagonal-power",
  format: "단답형",
  difficulty: "응용",
  title:
    "(1, 1) 성분과 (2, 2) 성분이 같고 한 성분이 0인 행렬의 거듭제곱의 한 성분",
  ability: "reasoning",
  plan: "A²=AA, A³=A²A, A⁴=A²A²를 차례로 구하고, 지수를 이미 구한 거듭제곱의 지수의 합으로 나누어(A⁷=A⁴A³) 묻는 성분만 행과 열로 구한다.",
  why: "지수만큼 하나씩 곱하지 않고 앞에서 구한 거듭제곱을 다시 써서 곱하는 횟수를 줄여야 하고, 마지막 곱에서는 묻는 성분에 드는 행과 열만 골라 계산해야 한다.",
  concepts: [4],
  pre: [MATRIX_POWER],
  prompt: `행렬 $A=@$에 대하여 행렬 $A^{@}$의 $@$ 성분을 구하시오.`,
  args: [],
  more: {
    domain:
      "(1, 1) · (2, 2) 성분 p ±2~±5, 남은 성분 a ±1~4, (1, 2) / (2, 1) 성분이 0이 아님, 지수 4~7",
    when: "답의 절댓값이 600 이하(p의 절댓값이 크면 지수와 a가 작다).",
    branch: "(1, 1) 성분이 양수 / 음수",
    load: "정답의 절댓값 600 이하",
    each: () =>
      draw(
        "x04-equal-diagonal",
        1200,
        [-5, -4, -3, -2, 2, 3, 4, 5],
        nonzero(4),
        [0, 1],
        span(4, 7),
      ),
    test: (p: number, a: number, _up: number, n: number) =>
      big([n * p ** (n - 1) * a], 600) && "수가 큼",
    // a를 바꾸면 답이 a의 배수로만 바뀌고, p의 부호를 바꾸면 답의 부호만 바뀐다. 위 / 아래는 전치한 같은 문항이다.
    // 행렬도 열쇠로 센다: 전치 · 부호 · 실수배가 같은 행렬은 지수가 달라도 같은 문항으로 본다(검토 44 · 45).
    same: (p: number, a: number, up: number, n: number) => [
      `edp:${Math.abs(p)},${n}`,
      // 대각선 밖의 수만 배수인 짝((-2, 0; 1, -2)와 (-2, 0; 2, -2))은 답이 배수이다(HC10404 재검토 4) — `diagKey`로
      // 대각선 성분이 같은 행렬은 하나만 쓴다.
      ...squareKeys(
        up
          ? [
              [p, a],
              [0, p],
            ]
          : [
              [p, 0],
              [a, p],
            ],
        "edpA:",
      ),
    ],
    count: 4,
  },
  make(p: number, a: number, up: number, n: number) {
    const A = up
      ? [
          [p, a],
          [0, p],
        ]
      : [
          [p, 0],
          [a, p],
        ];
    const [i, j] = up ? [0, 1] : [1, 0];
    const at = pt(i + 1, j + 1);
    const [A2, A3, A4] = [pow(A, 2), pow(A, 3), pow(A, 4)];
    const v = pow(A, n)[i][j];
    need(
      v === n * p ** (n - 1) * a && n >= 4 && n <= 7,
      "규칙이 맞지 않습니다.",
    );
    // 넷째 거듭제곱까지 구한 뒤 A^n = A^4 A^(n-4) 또는 A^3 A^3으로 한 번 더 곱한다(일반 지수의 규칙은 쓰지 않는다).
    const [X, Y, xn, yn] =
      n === 5
        ? [A4, A, "A^4", "A"]
        : n === 6
          ? [A3, A3, "A^3", "A^3"]
          : [A4, A3, "A^4", "A^3"];
    const last =
      n === 4
        ? []
        : [
            `$A^{${n}}=${xn}${yn}$의 $${at}$ 성분은 $${xn}$의 제$${i + 1}$행과 $${yn}$의 제$${j + 1}$열로 구하므로 $${dotSkip(X, Y, i, j)}$이다.`,
          ];
    return {
      branch: p > 0 ? "(1, 1) 성분이 양수" : "(1, 1) 성분이 음수",
      slots: [mat(A), n, at],
      answer: `$${v}$`,
      steps: [
        `$A^2=AA=${mat(A2)}$, $A^3=A^2A=${mat(A3)}$이다.`,
        `$A^4=A^2A^2=${mat(A4)}$이다.`,
        ...last,
        `따라서 $A^{${n}}$의 $${at}$ 성분은 $${v}$이다.`,
      ],
    };
  },
  check([A, n, place]) {
    const [i, j] = readPlace(String(place));
    const k = Number(n);
    need(Number.isInteger(k) && k >= 2, "지수를 읽을 수 없습니다.");
    return res(int(mPow(readM(String(A)), k)[i][j]));
  },
});

/* ── 심화중 · 단답형: 제곱이 영행렬인 정수 행렬의 개수 ─────────────────── */

const nilCount = spec({
  key: "nilpotent-entry-count",
  format: "단답형",
  difficulty: "심화중",
  title: "제곱이 영행렬이 되는 정수 성분의 개수",
  ability: "reasoning",
  plan: "A²=O의 (1, 2) 성분에서 b=0인 경우를 버려 d=-m을 얻고, (1, 1) 성분의 bc=-m²을 만족시키는 정수의 짝을 약수로 센다.",
  why: "곱이 영행렬이라는 조건에서 한 인수가 0인 경우를 따져 버려야 하고, 남은 조건을 약수의 짝을 세는 문제로 바꾸어야 한다.",
  concepts: [3],
  pre: [PRODUCT, EQUAL],
  prompt: [
    `행렬 $A=\\begin{pmatrix}@&b\\\\c&d\\end{pmatrix}$가 $A^2=O$를 만족시킬 때, 세 정수 $b$, $c$, $d$의 순서쌍 $(b, c, d)$의 개수를 구하시오. (단, $O$는 영행렬이다.)`,
    `행렬 $A=\\begin{pmatrix}@&b\\\\c&d\\end{pmatrix}$가 $A^2=O$를 만족시킬 때, $b+c>0$인 세 정수 $b$, $c$, $d$의 순서쌍 $(b, c, d)$의 개수를 구하시오. (단, $O$는 영행렬이다.)`,
  ],
  args: [],
  more: {
    domain: "(1, 1) 성분 m 2~12, 조건은 없음 또는 «b+c>0»",
    when: "m²의 약수의 개수로 답이 정해진다.",
    branch: "조건 없음 / b+c>0",
    load: "m 2~12",
    each: () => draw("x04-nil-count", 200, span(2, 12), [0, 1]),
    // 답은 m²의 약수의 개수로만 정해진다. 약수의 개수가 같은 m은 같은 계산이다.
    same: (m: number) => [`nec:${divisors(m * m).length}`],
    count: 4,
  },
  make(m: number, form: number) {
    const ds = divisors(m * m);
    const n = ds.length;
    const v = form ? n - 1 : 2 * n;
    const big2 = ds.filter((d) => d > m);
    return {
      branch: form ? "b+c>0" : "조건 없음",
      form,
      slots: [m],
      answer: `$${v}$`,
      steps: [
        `$A^2=AA=\\begin{pmatrix}${m * m}+bc&b(${m}+d)\\\\c(${m}+d)&bc+d^2\\end{pmatrix}$이고, 이것이 영행렬이므로 네 성분이 모두 $0$이다.`,
        `$b=0$이면 $(1, 1)$ 성분이 $${m * m}\\neq 0$이므로 $b\\neq 0$이고, $(1, 2)$ 성분 $b(${m}+d)=0$에서 $d=${-m}$이다.`,
        `$(1, 1)$ 성분에서 $bc=${-m * m}$이고, 이때 $(2, 1)$ 성분 $c(${m}+d)$와 $(2, 2)$ 성분 $bc+d^2=${-m * m}+${m * m}$도 $0$이다.`,
        form
          ? `$bc=${-m * m}$에서 $b$, $c$는 부호가 다르고, $b+c>0$이면 양수인 것의 절댓값이 더 크다. $${m * m}$의 약수 가운데 $${m}$보다 큰 것은 $${big2.join("$, $")}$의 $${big2.length}$개이고, 양수인 것이 $b$인 경우와 $c$인 경우가 있으므로 $2\\times ${big2.length}=${v}$개이다.`
          : `$bc=${-m * m}$에서 $|b|$는 $${m * m}$의 양의 약수 $${ds.join("$, $")}$의 $${n}$개 가운데 하나이고, $b$의 부호가 정해지면 $c$도 하나로 정해지므로 $2\\times ${n}=${v}$개이다.`,
        `따라서 구하는 순서쌍의 개수는 $${v}$이다.`,
      ],
    };
  },
  check([m], form) {
    const a = Number(m);
    need(Number.isInteger(a) && a > 0, "성분을 읽을 수 없습니다.");
    // 둘째 발문에만 «b+c>0»이 있다.
    const text = form === 1;
    // b, d를 넣어 보고, (1, 1) 성분이 0이 되는 c를 구해 네 성분을 모두 확인한다.
    let count = 0;
    const lim = a * a;
    for (let b = -lim; b <= lim; b++)
      for (let d = -3 * a; d <= 3 * a; d++) {
        if (b === 0) {
          if (a * a === 0) count++;
          continue;
        }
        const c = -(a * a) / b;
        if (!Number.isInteger(c)) continue;
        const S = mul(
          [
            [a, b],
            [c, d],
          ],
          [
            [a, b],
            [c, d],
          ],
        );
        if (S.flat().some((x) => x !== 0)) continue;
        if (text && !(b + c > 0)) continue;
        count++;
      }
    return res(count);
  },
});

/* ── 심화중 · 단답형: 교환법칙과 제곱의 두 성분으로 정하는 행렬 ─────────── */

const rootEntries = spec({
  key: "commuting-root-entries",
  format: "단답형",
  difficulty: "심화중",
  title: "곱셈의 교환법칙과 제곱의 두 성분으로 정하는 행렬",
  ability: "problem_solving",
  plan: "AB=BA의 성분을 견주어 B의 꼴을 정하고, B²의 주어진 두 성분에서 B의 두 후보를 구해 성분의 합을 견준다.",
  why: "B²의 성분이 둘만 주어져 그것만으로는 B가 정해지지 않으므로 AB=BA로 B의 꼴을 먼저 줄여야 하고, 줄인 뒤에도 제곱의 조건에서 B가 두 개 나오므로 둘을 모두 구해 견주어야 한다.",
  concepts: [1],
  pre: [PRODUCT, SQUARE_ROOT],
  idle: {
    slots: [0],
    why: "A의 (1, 1) 성분과 (2, 2) 성분이 같고 그 밖의 성분 하나만 0이 아니면, AB=BA인 B의 꼴은 A의 성분의 값에 관계없이 같다.",
  },
  prompt: `행렬 $A=@$와 이차정사각행렬 $B$가 $AB=BA$를 만족시키고, 행렬 $B^2$의 $(1, 1)$ 성분이 $@$, $@$ 성분이 $@$일 때, 행렬 $B$의 모든 성분의 합의 최댓값을 구하시오.`,
  args: [],
  more: {
    domain:
      "A=(p, q; 0, p) 또는 (p, 0; q, p)의 p, q ±1~3, B의 (1, 1) 성분 m 1~6, 남은 성분 t ±1~6",
    when: "두 합 ±(2m+t)가 0이 아니다(풀이 함수가 던진다).",
    branch: "A의 (1, 2) / (2, 1) 성분이 0이 아님",
    load: "주어진 성분 ±80",
    each: () =>
      draw(
        "x04-root-entries",
        2000,
        nonzero(3),
        nonzero(3),
        [0, 1],
        span(1, 6),
        nonzero(6),
      ),
    test: (_p: number, _q: number, _up: number, m: number, t: number) =>
      (2 * m + t === 0 && "두 합이 0") ||
      (big([m * m, 2 * m * t], 80) && "수가 큼"),
    // B는 m, t로 정해지고 A는 B의 꼴만 정한다. 공개한 commuting-square-root와 같은 열쇠로 센다(B를 -B로 바꾼 것은
    // 같은 B²이다).
    same: (_p: number, _q: number, _up: number, m: number, t: number) =>
      rootKeys(m, t),
    // 갈래가 둘이라 한 갈래에 절반(둘)까지: 넷.
    count: 4,
  },
  make(p: number, q: number, up: number, m: number, t: number) {
    const A = up
      ? [
          [p, q],
          [0, p],
        ]
      : [
          [p, 0],
          [q, p],
        ];
    const [o, zero] = up ? ["y", "z"] : ["z", "y"];
    const at = up ? pt(1, 2) : pt(2, 1);
    const B = up
      ? [
          [m, t],
          [0, m],
        ]
      : [
          [m, 0],
          [t, m],
        ];
    const B2 = mul(B, B);
    const off = up ? B2[0][1] : B2[1][0];
    const sums = [2 * m + t, -2 * m - t];
    need(
      sums[0] !== 0 && same(mul(A, B), mul(B, A)),
      "두 합이 0이거나 B가 A와 바꿀 수 없습니다.",
    );
    const v = Math.max(...sums);
    // AB와 BA의 성분: 위 꼴은 (1, 1) · (1, 2), 아래 꼴은 (1, 1) · (2, 1)을 견준다.
    // q=1이면 «z=0에서 z=0»이 되므로 한 번만 쓴다.
    const nil = q === 1 ? `$${zero}=0$` : `$${co(q)}${zero}=0$에서 $${zero}=0$`;
    const first = up
      ? `$(1, 1)$ 성분은 각각 $${comboT([
          [p, "x"],
          [q, "z"],
        ])}$, $${co(p)}x$이고 두 성분이 같으므로 ${nil}이다. $(1, 2)$ 성분은 각각 $${comboT(
          [
            [p, "y"],
            [q, "w"],
          ],
        )}$, $${comboT([
          [q, "x"],
          [p, "y"],
        ])}$이고 두 성분이 같으므로 $w=x$이다.`
      : `$(1, 1)$ 성분은 각각 $${co(p)}x$, $${comboT([
          [p, "x"],
          [q, "y"],
        ])}$이고 두 성분이 같으므로 ${nil}이다. $(2, 1)$ 성분은 각각 $${comboT([
          [q, "x"],
          [p, "z"],
        ])}$, $${comboT([
          [p, "z"],
          [q, "w"],
        ])}$이고 두 성분이 같으므로 $w=x$이다.`;
    return {
      branch: up ? "A의 (1, 2) 성분이 0이 아님" : "A의 (2, 1) 성분이 0이 아님",
      slots: [mat(A), m * m, at, off],
      answer: `$${v}$`,
      steps: [
        `$B=\\begin{pmatrix}x&y\\\\z&w\\end{pmatrix}$라 하면 $AB$와 $BA$의 ${first}`,
        `$${zero}=0$, $w=x$이므로 $B^2=${up ? `\\begin{pmatrix}x^2&2xy\\\\0&x^2\\end{pmatrix}` : `\\begin{pmatrix}x^2&0\\\\2xz&x^2\\end{pmatrix}`}$이고, 주어진 두 성분에서 $x^2=${m * m}$, $2x${o}=${off}$이다.`,
        `$x=${m}$이면 $${o}=${t}$이고, $x=${-m}$이면 $${o}=${-t}$이다.`,
        `$B$의 모든 성분의 합은 $2x+${o}$이므로 $${2 * m}${sgn(t)}=${sums[0]}$ 또는 $${-2 * m}${sgn(-t)}=${sums[1]}$이다.`,
        `따라서 구하는 최댓값은 $${v}$이다.`,
      ],
    };
  },
  check([a, n11, place, off]) {
    const A = ints(readM(String(a)));
    const [i, j] = readPlace(String(place));
    const [u, w] = [Number(n11), Number(off)];
    need(
      Number.isInteger(u) && Number.isInteger(w),
      "성분을 읽을 수 없습니다.",
    );
    // B의 네 성분을 넣어 보며 AB=BA이고 B²의 두 성분이 맞는 것을 모두 찾는다(풀이의 «B의 꼴»을 쓰지 않는다).
    const found: number[] = [];
    for (let x = -9; x <= 9; x++)
      for (let y = -9; y <= 9; y++)
        for (let z = -9; z <= 9; z++)
          for (let d = -9; d <= 9; d++) {
            const B = [
              [x, y],
              [z, d],
            ];
            if (!same(mul(A, B), mul(B, A))) continue;
            const S = mul(B, B);
            if (S[0][0] !== u || S[i][j] !== w) continue;
            found.push(x + y + z + d);
          }
    need(found.length > 0, "B가 없습니다.");
    return res(Math.max(...found));
  },
});

/* ── 심화하 · 단답형: 이차식의 관계로 정하는 거듭제곱 ──────────────────── */

// 관계식에서 세제곱을 얻고 지수를 줄이는 한 줄기 풀이라 경우 나누기가 둘에 못 미친다 — 심화중에서 심화하로 옮겼다
// (HC10404 재검토 6).
const cycleRel: HighSpec = spec({
  key: "relation-power-combination",
  format: "단답형",
  difficulty: "심화하",
  title: "A²±A+E=O를 만족시키는 행렬의 거듭제곱을 A와 E로 나타내기",
  ability: "reasoning",
  plan: "(A±E)를 곱해 A³=∓E를 얻고, 지수를 3으로 나눈 나머지와 몫의 홀짝으로 각 거듭제곱을 줄인 뒤, A²을 관계식으로 바꾸어 pA+qE로 모은다.",
  why: "관계식에 알맞은 식을 곱해 세제곱을 찾아야 하고, 몫의 홀짝과 나머지에 따라 경우를 나누며, A가 단위행렬의 실수배가 아님을 따져 p, q가 하나로 정해짐을 보여야 한다.",
  concepts: [2, 4, 5],
  pre: [MATRIX_POWER, FACTOR],
  prompt: `이차정사각행렬 $A$가 $@=O$를 만족시킬 때, $A^{@}@A^{@}=pA+qE$를 만족시키는 두 실수 $p$, $q$에 대하여 $p-q$의 값을 구하시오. (단, $E$는 단위행렬이고, $O$는 영행렬이다.)`,
  args: [],
  more: {
    domain:
      "관계식 A²-A+E=O(A³=-E) 또는 A²+A+E=O(A³=E), 두 지수 10~70, 더하기 / 빼기",
    when: "두 거듭제곱이 같은 꼴로 줄지 않고(빼면 O가 된다), 답이 0이 아니다.",
    branch: "세제곱이 단위행렬의 음수 / 단위행렬",
    load: "지수 10~70",
    each: () =>
      draw("x04-relation", 1500, [1, -1], span(10, 70), span(10, 70), [1, -1]),
    test: (s: number, n1: number, n2: number, op: number) => {
      const r1 = reduce(s, n1);
      const r2 = reduce(s, n2);
      const p = r1[0] + op * r2[0];
      const q = r1[1] + op * r2[1];
      return (
        (n1 === n2 && "지수가 같음") ||
        (r1[0] === r2[0] && r1[1] === r2[1] && "두 거듭제곱이 같은 꼴") ||
        (r1[0] === -r2[0] && r1[1] === -r2[1] && "두 거듭제곱이 부호만 다름") ||
        (p - q === 0 && "답이 0")
      );
    },
    // 답은 관계식과 두 지수를 6(또는 3)으로 나눈 나머지, 더하기 / 빼기로 정해진다.
    same: (s: number, n1: number, n2: number, op: number) => {
      const T = s === 1 ? 6 : 3;
      const rs = [n1 % T, n2 % T];
      return [
        `rpc:${s},${op === 1 ? rs.sort().join(",") : rs.join(",")},${op}`,
      ];
    },
    // 지수를 하나 바꾸거나 더하기 / 빼기를 바꾸어도 p-q가 같은 조건은 그 수가 답에 닿지 않는다. p+q는 이웃한 지수에서
    // 같은 값이 자주 나와(A³=-E이면 A^6k, A^(6k+1)이 둘 다 1) p-q를 묻는다.
    audit: (...a: unknown[]) => steady(cycleRel, a),
    count: 4,
  },
  make(s: number, n1: number, n2: number, op: number) {
    const rel = s === 1 ? "A^2-A+E" : "A^2+A+E";
    const cube = s === 1 ? "-E" : "E";
    const [r1, r2] = [reduce(s, n1), reduce(s, n2)];
    const [p, q] = [r1[0] + op * r2[0], r1[1] + op * r2[1]];
    /** A^n을 A^3의 거듭제곱과 나머지로 줄이는 글 */
    const say = (n: number) => {
      const [k, r] = [Math.floor(n / 3), n % 3];
      const sign = s === 1 && k % 2 === 1 ? "-" : "";
      const rest = r === 0 ? "E" : r === 1 ? "A" : "A^2";
      return `A^{${n}}=(A^3)^{${k}}${r === 0 ? "" : rest}=${sign}${rest}`;
    };
    const pq = (u: number, w: number) =>
      `${u === 0 ? "" : `${co(u)}A`}${w === 0 ? (u === 0 ? "O" : "") : `${u === 0 ? co(w) : w > 0 ? `+${co(w)}` : co(w)}E`}`;
    const squared = s === 1 ? "A^2=A-E" : "A^2=-A-E";
    return {
      branch: s === 1 ? "세제곱이 단위행렬의 음수" : "세제곱이 단위행렬",
      slots: [rel, n1, op === 1 ? "+" : "-", n2],
      answer: `$${p - q}$`,
      steps: [
        s === 1
          ? `$(A+E)(A^2-A+E)=A^3-A^2+A+A^2-A+E=A^3+E$이고 $A^2-A+E=O$이므로 $A^3+E=O$, 곧 $A^3=-E$이다.`
          : `$(A-E)(A^2+A+E)=A^3+A^2+A-A^2-A-E=A^3-E$이고 $A^2+A+E=O$이므로 $A^3-E=O$, 곧 $A^3=E$이다.`,
        `$${say(n1)}$, $${say(n2)}$이다.`,
        `관계식에서 $${squared}$이므로 $A^{${n1}}=${pq(...r1)}$, $A^{${n2}}=${pq(...r2)}$이고, $A^{${n1}}${op === 1 ? "+" : "-"}A^{${n2}}=${pq(p, q)}$이다.`,
        `$A$가 실수 $k$에 대하여 $kE$이면 $k^2${s === 1 ? "-" : "+"}k+1=0$이어야 하는데 이를 만족시키는 실수 $k$가 없으므로 $A$는 단위행렬의 실수배가 아니다. 그러므로 $pA+qE$로 나타내는 방법은 하나뿐이고 $p=${p}$, $q=${q}$이다.`,
        p === 0 || q === 0
          ? `따라서 $p-q=${p - q}$이다.`
          : `따라서 $p-q=${p}-${q < 0 ? `(${q})` : q}=${p - q}$이다.`,
      ],
    };
  },
  check([rel, n1, op, n2]) {
    const m = /^A\^2([+-])A\+E$/.exec(String(rel).replace(/\s/g, ""));
    need(!!m, "관계식을 읽을 수 없습니다.");
    const s = m![1] === "-" ? 1 : -1;
    // 문자 앞의 자리라 발문을 읽을 때 «+», «-»가 «+1», «-1»로 읽힌다.
    const o = String(op).trim();
    const sign = /^\+1?$/.test(o) ? 1 : /^-1?$/.test(o) ? -1 : 0;
    need(sign !== 0, "연산을 읽을 수 없습니다.");
    const [a, b] = [Number(n1), Number(n2)];
    need(
      Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0,
      "지수를 읽을 수 없습니다.",
    );
    // x^k를 x²=sx-1로 줄인 나머지 px+q를 한 번씩 곱해 나간다(세제곱의 규칙을 쓰지 않는다).
    const rem = (k: number) => {
      let [p, q] = [0, 1];
      for (let t = 0; t < k; t++) [p, q] = [p * s + q, -p];
      return [p, q];
    };
    const [x, y] = [rem(a), rem(b)];
    return res(x[0] + sign * y[0] - (x[1] + sign * y[1]));
  },
});

/** A^n을 A²=sA-E(A³=-sE)로 줄인 pA+qE의 (p, q) */
function reduce(s: number, n: number): [number, number] {
  const [k, r] = [Math.floor(n / 3), n % 3];
  const g = s === 1 && k % 2 === 1 ? -1 : 1;
  // A^0=E, A^1=A, A^2=sA-E
  const base: [number, number] = r === 0 ? [0, 1] : r === 1 ? [1, 0] : [s, -1];
  return [g * base[0], g * base[1]];
}

export const x04extra: HighSpec[] = [triPower, nilCount, rootEntries, cycleRel];
