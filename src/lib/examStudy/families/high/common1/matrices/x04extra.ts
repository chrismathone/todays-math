/**
 * HC10404 행렬의 곱셈의 성질 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 30유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다.
 * - 역행렬 · 행렬식 · 케일리-해밀턴 정리 · 일차변환은 풀이 · 검산 어디에도 쓰지 않는다. 이항정리(확률과 통계)도 쓰지
 *   않는다: 거듭제곱은 A^(k+1)=A^kA로 한 번씩 곱해 규칙을 찾는다.
 * - 심화하 이상은 조건 해석이나 경우 나누기가 둘 이상이다.
 * - 차시 전체 «같은 수» 열쇠로 답을 정하는 수가 같은 조건을 다시 쓰지 않는다.
 *
 * 검산(check)은 발문의 글만 읽고 풀이와 다른 길로 구한다: 거듭제곱은 행렬을 그 수만큼 곱하고, 개수는 성분을 넣어
 * 보며 세고, 관계식은 다항식의 나머지로 줄인다(풀이가 쓰는 «세제곱이 ±E»를 쓰지 않는다).
 */
import { int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mPow, readM } from "./check";
import { mat, mul, pow, wrap, type M } from "./kit";
import { co, pt, readPlace } from "./m03a";
import { EQUAL, FACTOR, MATRIX_POWER, PRODUCT } from "./names";
import { draw, nonzero, span, steady } from "./xkit";

const big = (vs: readonly number[], lim: number) => vs.some((v) => Math.abs(v) > lim);
/** 자연수 n의 양의 약수 */
const divisors = (n: number) => span(1, n).filter((d) => n % d === 0);

/* ── 응용 · 단답형: 대각 성분이 같은 삼각행렬의 거듭제곱 ───────────────── */

const triPower = spec({
  key: "equal-diagonal-power",
  format: "단답형",
  difficulty: "응용",
  title: "대각 성분이 같은 삼각행렬의 거듭제곱의 한 성분",
  ability: "reasoning",
  plan: "A², A³을 계산해 대각 성분은 p의 거듭제곱, 남은 성분은 kp^(k-1)a가 되는 규칙을 찾고, A^(k+1)=A^kA로 규칙이 이어짐을 확인한다.",
  why: "거듭제곱을 끝까지 곱하지 않고, 두세 번 곱한 결과에서 성분의 규칙을 찾아 지수에 맞게 써야 한다.",
  concepts: [4],
  pre: [MATRIX_POWER],
  prompt: `행렬 $A=@$에 대하여 행렬 $A^{@}$의 $@$ 성분을 구하시오.`,
  args: [],
  more: {
    domain: "대각 성분 p ±2 · ±3, 남은 성분 a ±1~4, 위 / 아래 삼각, 지수 4~7",
    when: "답의 절댓값이 600 이하(p가 ±3이면 지수가 작다).",
    branch: "대각 성분이 양수 / 음수",
    load: "정답의 절댓값 600 이하",
    each: () => draw("x04-equal-diagonal", 600, [-3, -2, 2, 3], nonzero(4), [0, 1], span(4, 7)),
    test: (p: number, a: number, _up: number, n: number) => big([n * p ** (n - 1) * a], 600) && "수가 큼",
    // a를 바꾸면 답이 a의 배수로만 바뀌고, p의 부호를 바꾸면 답의 부호만 바뀐다. 위 / 아래는 전치한 같은 문항이다.
    same: (p: number, _a: number, _up: number, n: number) => [`edp:${Math.abs(p)},${n}`],
    count: 4,
  },
  make(p: number, a: number, up: number, n: number) {
    const A = up ? [[p, a], [0, p]] : [[p, 0], [a, p]];
    const [i, j] = up ? [0, 1] : [1, 0];
    const at = pt(i + 1, j + 1);
    const [A2, A3] = [pow(A, 2), pow(A, 3)];
    const v = pow(A, n)[i][j];
    need(v === n * p ** (n - 1) * a, "규칙이 맞지 않습니다.");
    const pk = (k: number) => (k === 1 ? `${wrap(p)}` : `${wrap(p)}^{${k}}`);
    // 남은 성분이 1이면 곱하는 1을 쓰지 않는다.
    const ta = a === 1 ? "" : `\\times ${wrap(a)}`;
    return {
      branch: p > 0 ? "대각 성분이 양수" : "대각 성분이 음수",
      slots: [mat(A), n, at],
      answer: `$${v}$`,
      steps: [
        `$A^2=AA=${mat(A2)}$, $A^3=A^2A=${mat(A3)}$이다.`,
        `$A^2$, $A^3$의 대각 성분은 $${pk(2)}$, $${pk(3)}$이고, $${at}$ 성분은 $2\\times ${pk(1)}${ta}$, $3\\times ${pk(2)}${ta}$이다.`,
        `$A^k$의 대각 성분이 $${pk(1)}^k$, $${at}$ 성분이 $k\\times ${pk(1)}^{k-1}${ta}$이면, $A^{k+1}=A^kA$의 $${at}$ 성분은 $${pk(1)}^k${ta}+k\\times ${pk(1)}^{k-1}${ta}\\times ${wrap(p)}=(k+1)\\times ${pk(1)}^k${ta}$이므로 이 규칙이 다음 거듭제곱에도 이어진다.`,
        `따라서 $A^{${n}}$의 $${at}$ 성분은 $${n}\\times ${pk(n - 1)}${ta}=${v}$이다.`,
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
        const S = mul([[a, b], [c, d]], [[a, b], [c, d]]);
        if (S.flat().some((x) => x !== 0)) continue;
        if (text && !(b + c > 0)) continue;
        count++;
      }
    return res(count);
  },
});

/* ── 심화상 · 단답형: 이차식의 관계로 정하는 거듭제곱 ──────────────────── */

const cycleRel: HighSpec = spec({
  key: "relation-power-combination",
  format: "단답형",
  difficulty: "심화상",
  title: "A²±A+E=O를 만족시키는 행렬의 거듭제곱을 A와 E로 나타내기",
  ability: "reasoning",
  plan: "(A±E)를 곱해 A³=∓E를 얻고, 지수를 3으로 나눈 나머지와 몫의 홀짝으로 각 거듭제곱을 줄인 뒤, A²을 관계식으로 바꾸어 pA+qE로 모은다.",
  why: "관계식에 알맞은 식을 곱해 세제곱을 찾아야 하고, 몫의 홀짝과 나머지에 따라 경우를 나누며, A가 단위행렬의 실수배가 아님을 따져 p, q가 하나로 정해짐을 보여야 한다.",
  concepts: [2, 4, 5],
  pre: [MATRIX_POWER, FACTOR],
  prompt: `이차정사각행렬 $A$가 $@=O$를 만족시킬 때, $A^{@}@A^{@}=pA+qE$를 만족시키는 두 실수 $p$, $q$에 대하여 $p-q$의 값을 구하시오. (단, $E$는 단위행렬이고, $O$는 영행렬이다.)`,
  args: [],
  more: {
    domain: "관계식 A²-A+E=O(A³=-E) 또는 A²+A+E=O(A³=E), 두 지수 10~70, 더하기 / 빼기",
    when: "두 거듭제곱이 같은 꼴로 줄지 않고(빼면 O가 된다), 답이 0이 아니다.",
    branch: "세제곱이 단위행렬의 음수 / 단위행렬",
    load: "지수 10~70",
    each: () => draw("x04-relation", 1500, [1, -1], span(10, 70), span(10, 70), [1, -1]),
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
      return [`rpc:${s},${op === 1 ? rs.sort().join(",") : rs.join(",")},${op}`];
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
    const pq = (u: number, w: number) => `${u === 0 ? "" : `${co(u)}A`}${w === 0 ? (u === 0 ? "O" : "") : `${u === 0 ? co(w) : w > 0 ? `+${co(w)}` : co(w)}E`}`;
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
        p === 0 || q === 0 ? `따라서 $p-q=${p - q}$이다.` : `따라서 $p-q=${p}-${q < 0 ? `(${q})` : q}=${p - q}$이다.`,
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
    need(Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0, "지수를 읽을 수 없습니다.");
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

export const x04extra: HighSpec[] = [triPower, nilCount, cycleRel];
