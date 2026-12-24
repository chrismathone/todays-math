/**
 * HC10222 부정방정식 — 심화하.
 *
 * 판단이 둘 이상 겹친다: 곱의 꼴과 홀짝(직각삼각형의 변), 한 근이 정수이면 다른 근도 정수라는 것과 자연수 조건,
 * 문자가 둘인 이차식의 인수분해와 짝마다의 정수 조건, 실수인 해가 있을 조건과 그 끝값에서의 해, 계수 사이의 관계를
 * 두 근의 곱의 꼴로 고치기와 중근 · 순서, 차례로 묶어야 하는 세 제곱의 합. 경우를 나누는 수는 여덟을 넘지 않는다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { PYTHAGORAS } from "../systems/s19a";
import { sgn, slips } from "../systems/kit";
import { COMMON, COMPLETE_SQ, CROSS, DIVISORS } from "./d22a";
import { VIETA } from "./d22b";
import {
  divisorsOf,
  lattice,
  numeric,
  onlyRealPoint,
  pairList,
  pairsOf,
  polyT,
  shift,
  xyz,
} from "./kit";

/** 소수의 뜻 */
const PRIME = "m1-01-01-c1";
/** 기약분수의 글(분모는 양수) */
const fracT = (p: number, q: number) => {
  const gcd = (u: number, v: number): number =>
    v ? gcd(v, u % v) : Math.abs(u);
  const g = gcd(p, q) * Math.sign(q);
  const [a, b] = [p / g, q / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${b}}`;
};
const sumOf = (list: readonly number[]) => list.reduce((s, v) => s + v, 0);
/** 빗변이 아닌 한 변이 a인 직각삼각형: (c−b)(c+b)=T, 두 수의 홀짝이 같고 c−b<c+b. [c, b, c−b] */
const legTriangles = (T: number) =>
  divisorsOf(T)
    .filter((u) => u * u < T && (u + T / u) % 2 === 0)
    .map((u) => [(u + T / u) / 2, (T / u - u) / 2, u]);
/** 빗변이 a인 직각삼각형의 나머지 두 변 [b, c] (b < c) */
const hypotenuseOf = (a: number) => {
  const out: number[][] = [];
  for (let b = 1; 2 * b * b < a * a; b++) {
    const c = Math.round(Math.sqrt(a * a - b * b));
    if (c * c === a * a - b * b) out.push([b, c]);
  }
  return out;
};
/** 빗변이 a인 직각삼각형의 수 */
const asHypotenuse = (a: number) => hypotenuseOf(a).length;

export const deeper22: readonly HighSpec[] = [
  spec({
    key: "right-triangles-with-a-given-leg",
    format: "객관식",
    difficulty: "심화하",
    title: "빗변이 아닌 한 변의 길이가 주어진 자연수인 직각삼각형의 빗변",
    ability: "problem_solving",
    plan: "피타고라스 정리를 (c−b)(c+b)=a²으로 고치고, 두 인수가 자연수이며 c−b<c+b이고 홀짝이 같다는 것으로 짝을 가린 뒤 빗변의 길이를 더한다.",
    why: "곱의 꼴로 고친 뒤 두 인수의 크기와 홀짝이라는 두 조건으로 짝을 가려야 하고, 주어진 변이 빗변이 아님을 써야 한다.",
    concepts: [3],
    pre: [PYTHAGORAS, COMMON, DIVISORS],
    prompt: `세 변의 길이가 모두 자연수인 직각삼각형 가운데 빗변이 아닌 한 변의 길이가 $@$인 것을 모두 찾을 때, 이 직각삼각형들의 빗변의 길이의 합은?`,
    args: [
      [15, 4],
      [20, 0],
      [25, 0],
      [50, 3],
      [52, 2],
    ] as [a: number, under: number][],
    make(a: number, under: number) {
      const T = a * a;
      const list = legTriangles(T);
      need(
        list.length >= 2 && list.length <= 4,
        "삼각형이 둘에서 넷이 아닙니다.",
      );
      need(
        asHypotenuse(a) > 0,
        "주어진 길이가 빗변이 될 수 없어 «빗변이 아닌»이 쓰이지 않습니다.",
      );
      const small = divisorsOf(T).filter((u) => u < a);
      need(small.length <= 8, "경우가 여덟을 넘습니다.");
      const kept = list.map(([, , u]) => u);
      const odd = small.filter((u) => !kept.includes(u));
      const S = sumOf(list.map(([c]) => c));
      const wrongs: [number, string][] = [
        [
          sumOf(list.map(([, b]) => b)),
          "빗변 대신 나머지 한 변의 길이를 더했다.",
        ],
        [
          sumOf(legTriangles(a).map(([c]) => c)),
          `$c^2-b^2$을 $${a}$로 놓아 $(c-b)(c+b)=${a}$에서 빗변의 길이를 구했다.`,
        ],
        a % 2
          ? [S - (T + 1) / 2, "$c-b=1$인 경우를 빠뜨렸다."]
          : [
              S - (T / 4 + 1),
              "$c-b$, $c+b$가 모두 짝수인 짝 가운데 $c-b=2$인 경우를 빠뜨렸다.",
            ],
        [
          S - sumOf(list.filter(([, , u]) => a % u !== 0).map(([c]) => c)),
          `$c-b$를 $${a}$의 약수 가운데서만 찾았다.`,
        ],
        [S + a, `$c-b=c+b=${a}$인 경우($b=0$)도 넣어 $${a}$를 더했다.`],
        [2 * S, "빗변의 길이를 $(c-b)+(c+b)$로 보아 $2$로 나누지 않았다."],
        [
          S + a * asHypotenuse(a),
          asHypotenuse(a) > 1
            ? `길이가 $${a}$인 변을 빗변으로 하는 직각삼각형 ${hypotenuseOf(a)
                .map(([b, c]) => `$(${b}, ${c}, ${a})$`)
                .join(
                  ", ",
                )}도 넣어 빗변의 길이 $${a}$를 $${asHypotenuse(a)}$번 더했다.`
            : `길이가 $${a}$인 변을 빗변으로 하는 직각삼각형 $(${hypotenuseOf(a)[0][0]}, ${hypotenuseOf(a)[0][1]}, ${a})$도 넣어 빗변의 길이 $${a}$를 더했다.`,
        ],
      ];
      // 빗변의 길이의 합은 주어진 변보다 커야 하므로, 그 이하의 값은 풀지 않고 버릴 수 있어 보기로 쓰지 않는다.
      const fair = wrongs.filter(([w]) => w > a);
      return {
        branch: a % 2 ? "주어진 변의 길이가 홀수" : "주어진 변의 길이가 짝수",
        slots: [a],
        answer: `$${S}$`,
        steps: [
          `빗변의 길이를 $c$, 나머지 한 변의 길이를 $b$라 하면 피타고라스 정리에서 $c^2=b^2+${a}^2$, 곧 $c^2-b^2=${T}$이므로 $(c-b)(c+b)=${T}$이다.`,
          `$b$, $c$는 자연수이므로 $c-b$, $c+b$도 자연수이고 $c-b<c+b$이다. 따라서 $c-b$는 $${T}$의 약수 가운데 $${a}$보다 작은 $${small.join(", ")}$ 가운데 하나이다($c-b=${a}$이면 $b=0$이다).`,
          `또 $(c-b)+(c+b)=2c$는 짝수이므로 $c-b$와 $c+b$의 홀짝이 같아야 한다. ${
            odd.length
              ? `$c-b$가 $${odd.join(", ")}$이면 짝이 되는 수와 홀짝이 달라 버리고, 남는 짝 $(c-b, c+b)$는 ${pairList(list.map(([, , u]) => [u, T / u]))}이다.`
              : `$${T}$은 홀수이므로 짝의 두 수는 모두 홀수이고, 짝 $(c-b, c+b)$는 ${pairList(list.map(([, , u]) => [u, T / u]))}이다.`
          }`,
          `각 짝에서 $c=\\dfrac{(c-b)+(c+b)}{2}$, $b=\\dfrac{(c+b)-(c-b)}{2}$이므로 $(b, c)$는 ${pairList(list.map(([c, b]) => [b, c]))}이다.`,
          `따라서 빗변의 길이의 합은 $${list.map(([c]) => c).join("+")}=${S}$이다.`,
        ],
        wrong: slips(S, fair, under),
      };
    },
    check([s]) {
      const a = int(s);
      let S = 0;
      for (let b = 1; b <= a * a; b++) {
        const c = Math.round(Math.sqrt(a * a + b * b));
        if (c * c === a * a + b * b) S += c;
      }
      return res(S, [a * a]);
    },
  }),
  spec({
    key: "parameter-when-one-root-is-an-integer",
    format: "객관식",
    difficulty: "심화하",
    title:
      "이차항의 계수가 1이 아닌 이차방정식의 적어도 한 근이 정수가 되게 하는 자연수 k의 값의 합",
    ability: "reasoning",
    plan: "정수인 근 하나를 α로 놓고 넣어 k(α−1)=pα²+c로 고치고, α≠1임을 보인 뒤 k=p(α+1)+(p+c)/(α−1)에서 α−1이 p+c의 약수(음수 포함)인 경우마다 k를 구해, 자연수가 아닌 k를 버리고 두 근이 모두 정수여서 두 번 나온 k는 한 번만 더한다.",
    why: "이차항의 계수가 1이 아니라 한 근이 정수여도 다른 근이 정수라는 보장이 없어, 근을 넣어 k를 그 근의 식으로 나타내야 한다는 판단과, 나누는 식 α−1이 0이 아닌 까닭 · 음수의 약수 · 자연수 조건 · 같은 k를 두 번 세지 않는 것을 따지는 판단이 겹친다.",
    concepts: [2],
    pre: [DIVISORS],
    prompt: `$x$에 대한 이차방정식 $@x^2-kx+@=0$의 적어도 한 근이 정수가 되도록 하는 모든 자연수 $k$의 값의 합은?`,
    args: [
      [2, -16, 0],
      [2, -12, 3],
      [3, -18, 2],
      [2, -11, 4],
      [3, -13, 4],
    ] as [p: number, c: number, under: number][],
    make(p: number, c: number, under: number) {
      const M = p + c;
      need(p >= 2 && c !== 0 && M < 0, "p+c가 음수가 아닙니다.");
      const ds = divisorsOf(M).flatMap((d) => [d, -d]);
      need(ds.length >= 4 && ds.length <= 8, "경우가 넷에서 여덟이 아닙니다.");
      const rows = ds.map((d) => ({ d, a: d + 1, k: p * (d + 2) + M / d }));
      const natural = rows.filter((r) => r.k >= 1);
      const bad = rows.filter((r) => r.k < 1);
      need(bad.length > 0, "자연수 조건이 거르는 경우가 없습니다.");
      const distinct = (l: readonly number[]) => [...new Set(l)];
      const ks = distinct(natural.map((r) => r.k));
      const S = sumOf(ks);
      /** 그 k에서 두 근이 모두 정수인가 */
      const bothInt = (k: number) => {
        const D = k * k - 4 * p * (k + c);
        const r = Math.round(Math.sqrt(D));
        return (
          r * r === D && (k + r) % (2 * p) === 0 && (k - r) % (2 * p) === 0
        );
      };
      const twice = ks.filter(
        (k) => natural.filter((r) => r.k === k).length > 1,
      );
      const both = ks.filter(bothInt);
      need(sumOf(both) !== S, "두 근이 정수로 읽어도 답이 같습니다.");
      const noP = divisorsOf(c)
        .flatMap((d) => [d, -d])
        .map((d) => p * (d + 2) + c / d)
        .filter((k) => k >= 1);
      /** 잘못된 계산에서 나온 k를 같은 값은 한 번만 더한 합과, 두 번 나온 값이 있으면 그 말 */
      const once = (l: readonly number[]): [number, string] => {
        const rep = distinct(l.filter((k, i) => l.indexOf(k) !== i));
        return [
          sumOf(distinct(l)),
          rep.length
            ? ` 두 번 나온 $k=${rep.join(", ")}$${rep.length > 1 ? "는" : "은"} 한 번만 더했다.`
            : "",
        ];
      };
      const wrong = (l: readonly number[], text: string): [number, string] => {
        const [v, note] = once(l);
        return [v, text + note];
      };
      const flip = ds.map((d) => p * (d + 2) - M / d).filter((k) => k >= 1);
      const wrongs: [number, string][] = [
        wrong(
          natural.filter((r) => r.d > 0).map((r) => r.k),
          `$\\alpha-1$이 $${M}$의 양의 약수인 경우만 생각했다.`,
        ),
        wrong(
          rows.map((r) => r.k),
          "$k$가 자연수인지 확인하지 않고 모든 경우의 $k$를 더했다.",
        ),
        wrong(
          noP,
          `$${p}\\alpha^2${sgn(c)}$을 $\\alpha-1$로 나눈 나머지를 $${c}$로 보아 $\\alpha-1$을 $${c}$의 약수에서 찾았다.`,
        ),
        wrong(
          flip,
          `$${p}\\alpha^2${sgn(c)}$을 $\\alpha-1$로 나눈 나머지 $${M}$의 부호를 반대로 써서 $k=${p}(\\alpha+1)+\\dfrac{${-M}}{\\alpha-1}$로 놓았다.`,
        ),
      ];
      // 두 근이 모두 정수인 k가 없으면 그렇게 읽은 값이 0이라 풀지 않고 버릴 수 있어 보기로 쓰지 않는다.
      if (both.length)
        wrongs.push([
          sumOf(both),
          "«적어도 한 근이 정수»를 «두 근이 모두 정수»로 읽어 다른 근도 정수인 $k$만 더했다.",
        ]);
      if (twice.length)
        wrongs.push([
          sumOf(natural.map((r) => r.k)),
          "두 근이 모두 정수여서 두 번 나온 $k$를 두 번 더했다.",
        ]);
      need(
        wrongs.every(([w]) => w >= 1),
        "풀지 않고 버릴 수 있는 0 이하의 보기가 있습니다.",
      );
      const kText = (r: (typeof rows)[number]) =>
        `$\\alpha-1=${r.d}$이면 $\\alpha=${r.a}$, $k=${r.k}$`;
      return {
        branch: twice.length ? "같은 k가 두 번 나옴" : "k가 모두 다름",
        slots: [
          p,
          polyT([
            [1, "k"],
            [c, ""],
          ]),
        ],
        answer: `$${S}$`,
        steps: [
          `적어도 한 근이 정수이므로 정수인 근 하나를 $\\alpha$라 하면 $${p}\\alpha^2-k\\alpha+k${sgn(c)}=0$, 곧 $k(\\alpha-1)=${p}\\alpha^2${sgn(c)}$이다. 이차항의 계수가 $1$이 아니어서 다른 근이 정수라는 보장은 없으므로 이 식으로 $k$를 찾는다.`,
          `$\\alpha=1$이면 좌변은 $0$, 우변은 $${p}${sgn(c)}=${M}$이라 성립하지 않으므로 $\\alpha\\neq 1$이고, $k=\\dfrac{${p}\\alpha^2${sgn(c)}}{\\alpha-1}=${p}(\\alpha+1)-\\dfrac{${-M}}{\\alpha-1}$이다.`,
          `$k$가 정수이므로 $\\alpha-1$은 $${M}$의 약수이고, 음수까지 $${ds.join(", ")}$이다. ${rows.map(kText).join(", ")}이다.`,
          `이 가운데 자연수가 아닌 $${bad.map((r) => r.k).join(", ")}$${bad.length > 1 ? "는" : "은"} 버린다.${twice.length ? ` $k=${twice.join(", ")}$${twice.length > 1 ? "는" : "은"} 두 근이 모두 정수라 두 번 나오므로 한 번만 더한다.` : ""}`,
          `따라서 구하는 합은 $${ks.join("+")}=${S}$이다.`,
        ],
        wrong: slips(S, wrongs, under),
      };
    },
    check([P, s]) {
      // 인쇄된 계수를 다시 읽어, 자연수 k를 넓게 넣고 판별식으로 근을 구해 정수인 근이 있는 것을 더한다.
      const p = int(P);
      const f = numeric(`${s.replace(/k/g, "y")}=0`);
      const c = f(0, 0);
      need(f(0, 1) - c === 1, "k의 계수가 1이 아닙니다.");
      let S = 0;
      for (let k = 1; k <= 3000; k++) {
        const D = k * k - 4 * p * (k + c);
        if (D < 0) continue;
        const r = Math.round(Math.sqrt(D));
        if (r * r === D && ((k + r) % (2 * p) === 0 || (k - r) % (2 * p) === 0))
          S += k;
      }
      return res(S, [p + c]);
    },
  }),
  spec({
    key: "integer-pairs-of-a-factorable-quadratic",
    format: "단답형",
    difficulty: "심화하",
    title: "두 일차식의 곱으로 고친 이차식의 정수인 해의 개수",
    ability: "reasoning",
    plan: "이차 부분을 두 일차식의 곱으로 인수분해하고 상수를 정해 (x+py+r)(x+qy+s)=N으로 고친 뒤, 곱이 N인 짝마다 두 식을 빼 y가 정수가 되는지 가려 센다.",
    why: "문자가 둘인 이차식을 일차항까지 맞추어 인수분해하는 판단과, 모든 약수의 짝이 해가 되지는 않아 짝마다 정수 조건을 따지는 판단이 든다.",
    concepts: [1],
    pre: [CROSS, DIVISORS],
    prompt: `$@$을 만족시키는 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [1, -2, -4, -3, 15],
      [1, -3, -4, -3, 8],
      [4, 1, -3, -4, 14],
      // (2, −3, −4, −3, 6)은 우변을 1 바꿔도 해가 둘이라 변조를 못 가려 우변 −2(N=10)로 둔다.
      [2, -3, -4, -3, 10],
      [1, -4, -4, -2, 8],
    ] as [a1: number, a2: number, p: number, q: number, N: number][],
    make(a1: number, a2: number, p: number, q: number, N: number) {
      const d = a1 - a2;
      need(d > 0 && p !== 0 && q !== 0, "인수의 모양이 맞지 않습니다.");
      const [X, Y] = [p + q, a2 * p + a1 * q];
      need(X !== 0 && Y !== 0 && a1 + a2 !== 0, "일차항이나 xy항이 없습니다.");
      const all = pairsOf(N);
      need(all.length <= 8, "짝이 여덟을 넘습니다.");
      const F1 = polyT([
        [1, "x"],
        [a1, "y"],
        [p, ""],
      ]);
      const F2 = polyT([
        [1, "x"],
        [a2, "y"],
        [q, ""],
      ]);
      const good = all.filter(([u, v]) => (u - v + q - p) % d === 0);
      need(
        good.length >= 2 && good.length < all.length,
        "정수 조건이 거르지 않습니다.",
      );
      const sols = good.map(([u, v]) => {
        const y = (u - v + q - p) / d;
        return [u - p - a1 * y, y];
      });
      const R = N - p * q;
      const quad = xyz([1, a1 * a2, 0, a1 + a2, 0, 0, 0, 0, 0, 0]);
      const left = xyz([1, a1 * a2, 0, a1 + a2, 0, 0, X, Y, 0, 0]);
      const pq = polyT([
        [a2, "p"],
        [a1, "q"],
      ]);
      const [L1, L2] = [
        polyT([
          [1, "x"],
          [a1, "y"],
        ]),
        polyT([
          [1, "x"],
          [a2, "y"],
        ]),
      ];
      return {
        branch:
          2 * good.length === all.length
            ? "해가 되는 짝이 절반"
            : "해가 되는 짝이 절반보다 적음",
        slots: [`${left}=${R}`],
        answer: `$${good.length}$`,
        steps: [
          `좌변의 이차 부분은 $${quad}=(${L1})(${L2})$이므로, 좌변을 $(${L1}+p)(${L2}+q)$의 꼴로 나타내 본다. 이 식을 전개하면 이차 부분에 $(p+q)x+(${pq})y+pq$가 더해진다.`,
          `일차항의 계수를 견주면 $p+q=${X}$, $${pq}=${Y}$이고, 이를 풀면 $p=${p}$, $q=${q}$이다. 따라서 좌변은 $(${F1})(${F2})${sgn(-p * q)}$이고, 주어진 등식은 $(${F1})(${F2})=${N}$이다.`,
          `$x$, $y$가 정수이므로 $${F1}$, $${F2}$도 정수이고, 곱이 $${N}$인 두 정수의 짝은 ${pairList(all)}의 $${all.length}$가지이다.`,
          `$${F1}=u$, $${F2}=v$라 하면 두 식을 빼서 $${d}y=u-v${sgn(q - p)}$이므로, $u-v${sgn(q - p)}$가 $${d}$의 배수일 때만 $y$가 정수이고 그때 $x=${polyT(
            [
              [1, "u"],
              [-p, ""],
              [-a1, "y"],
            ],
          )}$도 정수이다.`,
          `짝 가운데 $u-v${sgn(q - p)}$가 $${d}$의 배수인 것은 ${pairList(good)}이고, 이때 순서쌍 $(x, y)$는 ${pairList(sols)}이다. 따라서 구하는 개수는 $${good.length}$이다.`,
        ],
      };
    },
    check([s]) {
      // 인쇄된 등식을 다시 읽어 넓은 격자를 모두 센다. 사실 값 N은 계수에서 따로 구한다(이차 부분의 두 일차식 →
      // 일차항의 계수로 두 상수 → 우변에 두 상수의 곱을 더한 값).
      const f = numeric(s);
      const R = -f(0, 0);
      const xy = f(1, 1) - f(1, 0) - f(0, 1) + f(0, 0);
      const y2 = (f(0, 1) + f(0, -1)) / 2 - f(0, 0);
      const root = Math.sqrt(xy * xy - 4 * y2);
      const [a1, a2] = [(xy + root) / 2, (xy - root) / 2];
      const X = (f(1, 0) - f(-1, 0)) / 2;
      const Y = (f(0, 1) - f(0, -1)) / 2;
      const p = (a1 * X - Y) / (a1 - a2);
      return res(lattice(f, 120).length, [R + p * (X - p)]);
    },
  }),
  spec({
    key: "integers-making-a-factored-quadratic-prime",
    format: "단답형",
    difficulty: "심화하",
    title: "이차항의 계수가 1이 아닌 이차식의 값이 소수가 되게 하는 정수",
    ability: "reasoning",
    plan: "이차식을 (pn−a)(qn−b)로 인수분해하고, n이 정수라 두 인수가 정수이므로 곱이 소수이면 한 인수가 1 또는 −1임을 써서 네 경우로 나눈 뒤, n이 정수가 아니거나 곱이 소수가 아닌(0 · 음수 · −1) 경우를 버리고 남는 n을 더한다.",
    why: "소수를 두 정수의 곱으로 나타내면 한 인수가 ±1이라는 판단(음수인 인수 −1까지)과, 네 경우마다 n이 정수인지 · 곱이 정말 소수인지를 다시 따져 버리는 판단이 겹친다. 두 인수가 모두 음수인 경우에서도 n이 나오고, 인수가 1인 경우만 보거나 소수인지 확인하지 않으면 답이 바뀐다.",
    concepts: [1],
    pre: [CROSS, PRIME],
    prompt: `$n$에 대한 이차식 $@$의 값이 소수가 되도록 하는 모든 정수 $n$의 값의 합을 구하시오.`,
    args: [
      [1, 4, 3, -2],
      [2, -3, 3, -8],
      [1, 3, 4, 11],
      [2, 5, 3, -2],
      [1, -3, 2, -3],
    ] as [p: number, a: number, q: number, b: number][],
    make(p: number, a: number, q: number, b: number) {
      need(p >= 1 && q >= 2 && a * b !== 0, "이차항의 계수가 1입니다.");
      const F = [
        polyT([
          [p, "n"],
          [-a, ""],
        ]),
        polyT([
          [q, "n"],
          [-b, ""],
        ]),
      ];
      const f = (n: number) => (p * n - a) * (q * n - b);
      const prime = (v: number) => {
        if (v < 2) return false;
        for (let d = 2; d * d <= v; d++) if (v % d === 0) return false;
        return true;
      };
      /** 네 경우: 첫째(둘째) 인수가 e(=±1)인 n과, 그때 버리는 까닭 */
      const cases = [
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
      ].map(([which, e]) => {
        const [r, s] = which ? [q, b] : [p, a];
        const n = (s + e) / r;
        const other = Number.isInteger(n)
          ? which
            ? p * n - a
            : q * n - b
          : Number.NaN;
        const v = Number.isInteger(n) ? f(n) : Number.NaN;
        const why = !Number.isInteger(n)
          ? "정수가 아니므로"
          : v === 0
            ? "$0$은 소수가 아니므로"
            : v === 1
              ? "$1$은 소수가 아니므로"
              : v < 0
                ? "음수는 소수가 아니므로"
                : prime(v)
                  ? ""
                  : "합성수이므로";
        return { which, e, n, other, v, why };
      });
      const keep = [...new Set(cases.filter((c) => !c.why).map((c) => c.n))];
      const S = keep.reduce((t, n) => t + n, 0);
      need(keep.length >= 2, "남는 n이 둘보다 적습니다.");
      need(
        cases.some((c) => !c.why && c.e === -1 && c.other < 0),
        "두 인수가 모두 음수인 경우에서 나오는 n이 없습니다.",
      );
      need(
        cases.some((c) => c.why),
        "버리는 경우가 없습니다.",
      );
      const sumOfSet = (l: readonly number[]) =>
        [...new Set(l)].reduce((t, n) => t + n, 0);
      need(
        sumOfSet(cases.filter((c) => !c.why && c.e === 1).map((c) => c.n)) !==
          S,
        "인수가 1인 경우만 보아도 답이 같습니다.",
      );
      need(
        sumOfSet(cases.filter((c) => Number.isInteger(c.n)).map((c) => c.n)) !==
          S,
        "소수인지 확인하지 않아도 답이 같습니다.",
      );
      // 넓은 범위의 정수를 모두 넣어도 같은 n만 나와야 한다.
      let brute = 0;
      for (let n = -2000; n <= 2000; n++) if (prime(f(n))) brute += n;
      need(brute === S, "넓게 넣은 답과 다릅니다.");
      const row = (c: (typeof cases)[number]) => {
        if (!Number.isInteger(c.n))
          return `$${F[c.which]}=${c.e}$이면 $n=${fracT(c.which ? b + c.e : a + c.e, c.which ? q : p)}$은 정수가 아니므로 버린다`;
        const head = `$${F[c.which]}=${c.e}$이면 $n=${c.n}$이고 $${F[1 - c.which]}=${c.other}$이므로 식의 값은 $${c.v}$이다`;
        return `${head}. ${c.why ? `${c.why} 버린다` : "이 값은 소수이므로 남긴다"}`;
      };
      const poly = polyT([
        [p * q, "n^2"],
        [-(p * b + q * a), "n"],
        [a * b, ""],
      ]);
      return {
        branch:
          p === 1
            ? "한 인수의 n의 계수가 1"
            : "두 인수의 n의 계수가 모두 1이 아님",
        slots: [poly],
        answer: `$${S}$`,
        steps: [
          `$${poly}=(${F[0]})(${F[1]})$이다.`,
          `$n$이 정수이므로 $${F[0]}$, $${F[1]}$도 정수이다. 소수는 $1$과 자기 자신만을 약수로 가지는 $2$ 이상의 자연수이므로, 두 정수의 곱이 소수이면 두 인수 가운데 하나는 $1$ 또는 $-1$이다(곱이 양수이므로 $-1$이면 다른 인수도 음수이다).`,
          `${cases.slice(0, 2).map(row).join(". ")}.`,
          `${cases.slice(2).map(row).join(". ")}.`,
          `따라서 남는 $n$은 $${keep.join(", ")}$이고, 구하는 합은 $${keep.join("+").replace(/\+-/g, "-")}=${S}$이다.`,
        ],
      };
    },
    check([s]) {
      // 인쇄된 이차식을 다시 읽어 정수 n을 넓게 넣고, 값이 소수인 n을 더한다.
      const f = numeric(`${s.replace(/n/g, "x")}=0`);
      const prime = (v: number) => {
        if (!Number.isInteger(v) || v < 2) return false;
        for (let d = 2; d * d <= v; d++) if (v % d === 0) return false;
        return true;
      };
      let S = 0;
      for (let n = -3000; n <= 3000; n++)
        if (prime(Math.round(f(n, 0)))) S += n;
      return res(S);
    },
  }),
  spec({
    key: "coefficients-from-integer-roots-and-a-relation",
    format: "서술형",
    difficulty: "심화하",
    title: "계수 사이의 관계가 주어진 이차방정식의 두 정수인 근",
    ability: "reasoning",
    plan: "근과 계수의 관계로 계수 사이의 관계를 두 근의 식으로 바꾸고 (α∓1)(β∓1)=N으로 고친 뒤, 음수의 짝까지 보고 두 수가 같은 짝(중근)을 버려 계수를 구한다.",
    why: "계수의 관계를 두 근의 곱의 꼴로 고치는 판단과, 두 근이 서로 다르다는 조건으로 두 수가 같은 짝을 버리고 두 근의 차례를 바꾼 짝을 하나로 보는 판단이 든다.",
    concepts: [2],
    pre: [VIETA, DIVISORS],
    prompt: [
      `$x$에 대한 이차방정식 $x^2+ax+b=0$이 서로 다른 두 정수를 근으로 가지고 $a+b=@$일 때, 정수 $a$, $b$의 순서쌍 $(a, b)$를 모두 구하고, 그 과정을 서술하시오.`,
      `$x$에 대한 이차방정식 $x^2+ax+b=0$이 서로 다른 두 정수를 근으로 가지고 $b-a=@$일 때, 정수 $a$, $b$의 순서쌍 $(a, b)$를 모두 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [0, 15],
      [1, 8],
      [0, 63],
      [1, 80],
      [0, 24],
    ] as [form: number, c: number][],
    make(form: number, c: number) {
      const N = c + 1;
      const r = Math.round(Math.sqrt(N));
      need(
        r * r === N,
        "두 근이 같은 짝이 없어 «서로 다른»이 쓰이지 않습니다.",
      );
      const e = form ? -1 : 1;
      const all = pairsOf(N).filter(([u, v]) => u <= v);
      need(all.length <= 8, "짝이 여덟을 넘습니다.");
      const same = all.filter(([u, v]) => u === v);
      const keep = all.filter(([u, v]) => u < v);
      const roots = keep.map(([u, v]) => [u + e, v + e]);
      const ab = roots.map(([p, q]) => [-(p + q), p * q]);
      const answer = pairList(ab);
      const [A, B] = [shift("\\alpha", -e), shift("\\beta", -e)];
      const rel = form ? "b-a" : "a+b";
      const one = form ? "-1" : "1";
      const extra = same.map(([u]) => [-2 * (u + e), (u + e) ** 2]);
      /** (α−e)(β−e)=P 로 놓았을 때 나오는 (a, b) — 흔한 오류를 끝까지 따라간 답 */
      const abFrom = (P: number) =>
        pairsOf(P)
          .filter(([u, v]) => u < v)
          .map(([u, v]) => [-(u + v + 2 * e), (u + e) * (v + e)]);
      const beta = `\\beta=${e}+\\dfrac{${N}}{${A}}`;
      return {
        form,
        branch: form ? "b-a가 주어짐" : "a+b가 주어짐",
        slots: [c],
        answer,
        steps: [
          `두 근을 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=-a$, $\\alpha\\beta=b$이다.`,
          [
            `이를 $${rel}=${c}$에 넣으면 $\\alpha\\beta${form ? "+" : "-"}(\\alpha+\\beta)=${c}$이고, 양변에 $1$을 더하면 $(${A})(${B})=${N}$이다.`,
            "근과 계수의 관계를 넣어 식은 세웠으나 두 일차식의 곱으로 고치지 못했다.",
            `$x^2+ax+b=(x-\\alpha)(x-\\beta)$에 $x=${one}$을 넣어 $(${one}-\\alpha)(${one}-\\beta)=1${form ? "-a+b" : "+a+b"}=${N}$을 얻어도 된다. 또 $\\alpha=${e}$이면 좌변이 $-1$이 되어 $${c}$가 될 수 없으므로 $\\alpha\\neq ${e}$이고, $\\beta$에 대하여 풀어 $${beta}$로 나타내도 된다.`,
            `양변에 $1$을 더하지 않고 $(${A})(${B})=${c}$로 놓아 순서쌍 $(a, b)$를 ${pairList(abFrom(c))}로 구했다.`,
          ],
          [
            `$\\alpha$, $\\beta$가 정수이므로 $${A}$, $${B}$도 정수이고 $${A}<${B}$이다. 곱이 $${N}$인 두 정수의 짝 가운데 두 수가 같은 ${pairList(same)}는 두 근이 같아지므로 버리면, $(${A}, ${B})$는 ${pairList(keep)}의 $${keep.length}$가지이다.`,
            "양수인 짝은 모두 찾았으나 두 수가 모두 음수인 짝을 따지지 않았다.",
            `앞의 다른 풀이로 얻은 $${one}-\\alpha$, $${one}-\\beta$의 짝으로 따져도 된다. $${beta}$로 나타낸 풀이에서는 $${A}$가 $${N}$의 약수(음수 포함)인 경우를 모두 따진다. 어느 풀이에서도 두 근이 같은 경우는 버린다.`,
            `두 수가 같은 짝까지 넣어 ${pairList(extra)}도 답에 넣었다.`,
          ],
          [
            `각 짝에서 두 근 $(\\alpha, \\beta)$는 ${pairList(roots)}이고, $a=-(\\alpha+\\beta)$, $b=\\alpha\\beta$이므로 순서쌍 $(a, b)$는 ${answer}로 모두 $${ab.length}$개이다.`,
            "순서쌍을 일부만 구했다.",
            "두 근을 이차방정식에 넣어 $a$, $b$에 대한 연립방정식을 풀어도 된다.",
            `$a=\\alpha+\\beta$로 부호를 잘못 써서 순서쌍 $(a, b)$를 ${pairList(ab.map(([a, b]) => [-a, b]))}로 구했다.`,
          ],
          `그러므로 구하는 순서쌍은 ${answer}이다.`,
        ],
      };
    },
    check([s], form) {
      const c = int(s);
      const hit: number[][] = [];
      for (let p = -200; p <= 200; p++)
        for (let q = p + 1; q <= 200; q++) {
          const [a, b] = [-(p + q), p * q];
          if ((form ? b - a : a + b) === c) hit.push([a, b]);
        }
      return res(pairList(hit), [c + 1], [hit.length], [hit.length]);
    },
  }),
  spec({
    key: "three-reals-from-chained-squares",
    format: "서술형",
    difficulty: "심화하",
    title: "xy항 · yz항이 있는 식을 차례로 묶어 구하는 세 실수",
    ability: "calculation",
    plan: "x가 든 항을 y를 품은 완전제곱식으로 묶고, 남는 y의 식을 다시 z를 품은 완전제곱식으로, 남는 z의 식을 완전제곱식으로 묶어 세 제곱의 합이 0인 꼴로 고친다.",
    why: "xy, yz항 때문에 문자마다 따로 묶을 수 없어 차례로 묶어야 하고, 실수의 제곱의 합이 0이면 각각 0이라는 판단으로 뒤에서부터 값을 정한다.",
    concepts: [4],
    pre: [COMPLETE_SQ],
    prompt: `세 실수 $x$, $y$, $z$가 $@=0$을 만족시킬 때, $x+y+z$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, -1, 3],
      [1, 2, -1],
      [3, 1, 2],
      [-2, 3, 1],
      [1, -3, 2],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      need(a * b * c !== 0, "0인 값이 있습니다.");
      const [z, y, x] = [c, b * c, a * b * c];
      const S = x + y + z;
      need(S !== 0, "합이 0입니다.");
      const px = polyT([
        [1, "x"],
        [-a, "y"],
      ]);
      const py = polyT([
        [1, "y"],
        [-b, "z"],
      ]);
      const pz = shift("z", -c);
      const [ax, by] = [polyT([[a, "y"]]), polyT([[b, "z"]])];
      const rest = polyT([
        [1, "y^2"],
        [-2 * b, "yz"],
        [b * b + 1, "z^2"],
        [-2 * c, "z"],
        [c * c, ""],
      ]);
      return {
        branch: b > 0 ? "yz의 계수가 음수" : "yz의 계수가 양수",
        slots: [
          xyz([
            1,
            a * a + 1,
            b * b + 1,
            -2 * a,
            -2 * b,
            0,
            0,
            0,
            -2 * c,
            c * c,
          ]),
        ],
        answer: `$${S}$`,
        steps: [
          `$x$가 든 항을 묶으면 $${polyT([
            [1, "x^2"],
            [-2 * a, "xy"],
          ])}=(${px})^2-${a * a}y^2$이다.`,
          [
            `그러면 좌변은 $(${px})^2+(${a * a + 1}-${a * a})y^2${sgn(-2 * b)}yz+${b * b + 1}z^2${sgn(-2 * c)}z+${c * c}$, 곧 $(${px})^2+${rest}$이다. 다시 $${polyT(
              [
                [1, "y^2"],
                [-2 * b, "yz"],
              ],
            )}=(${py})^2-${b * b}z^2$이므로 남는 $z$의 식은 $(${b * b + 1}-${b * b})z^2${sgn(-2 * c)}z+${c * c}=${polyT(
              [
                [1, "z^2"],
                [-2 * c, "z"],
                [c * c, ""],
              ],
            )}=(${pz})^2$이고, 상수항 $${c * c}$까지 모두 묶여 좌변은 $(${px})^2+(${py})^2+(${pz})^2$이다.`,
            "$x$가 든 항은 완전제곱식으로 묶었으나 남은 $y$, $z$의 식을 묶지 못했다.",
            `세 완전제곱식을 먼저 놓고 전개하여 주어진 좌변과 같음을 보여도 된다. 또 $x$에 대한 이차방정식으로 보면 $x$가 실수이므로 $\\dfrac{D}{4}=${/^[a-z]$/.test(ax) ? `${ax}^2` : `(${ax})^2`}-(${polyT(
              [
                [a * a + 1, "y^2"],
                [-2 * b, "yz"],
                [b * b + 1, "z^2"],
                [-2 * c, "z"],
                [c * c, ""],
              ],
            )})=-(${py})^2-(${pz})^2\\geq 0$이어야 한다고 보아도 된다.`,
            `$${polyT([
              [1, "y^2"],
              [-2 * b, "yz"],
            ])}$를 $(${polyT([
              [1, "y"],
              [b, "z"],
            ])})^2-${b * b}z^2$으로 부호를 잘못 묶어 $y=${polyT([[-b, "z"]])}$로 보고, $z=${c}$, $y=${-b * c}$, $x=${ax}=${-x}$에서 $x+y+z=${-x - y + z}$로 구했다.`,
          ],
          [
            `$x$, $y$, $z$가 실수이므로 세 제곱은 모두 $0$ 이상이고, 그 합이 $0$이므로 $${px}=0$, $${py}=0$, $${pz}=0$이다.`,
            "세 제곱의 합이 $0$임은 보였으나 각각이 $0$인 까닭을 쓰지 않았다.",
            `세 제곱 가운데 하나라도 양수이면 합이 양수가 되므로 모두 $0$이어야 한다고 설명해도 된다. 판별식으로 푼 경우에는 $-(${py})^2-(${pz})^2\\geq 0$에서 두 제곱이 모두 $0$이므로 $${py}=0$, $${pz}=0$이고, 이때 $\\dfrac{D}{4}=0$이라 $x=${ax}$이다.`,
            `$${pz}=0$에서 $z=${-c}$로 보아 $y=${-y}$, $x=${-x}$, $x+y+z=${-S}$로 구했다.`,
          ],
          [
            `$z=${c}$이고, $y=${by}=${y}$, $x=${ax}=${x}$이다.`,
            "세 값 가운데 일부만 구했다.",
            `$x=${ax}$, $y=${by}$를 차례로 넣어 $x+y+z=(${polyT([
              [a * b, ""],
              [b, ""],
              [1, ""],
            ])})z$로 구해도 된다.`,
            `$x=${ax}$에 $y=${y}$를 넣을 때 부호를 잘못 써 $x=${-x}$로 보아 $x+y+z=${-x + y + z}$로 구했다.`,
          ],
          `그러므로 $x+y+z=${x}${sgn(y)}${sgn(z)}=${S}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = numeric(`${s}=0`);
      const [x, y, z] = onlyRealPoint(f, 3).map(
        (v) => Math.round(v * 1e9) / 1e9,
      );
      need([x, y, z].every(Number.isInteger), "해가 정수가 아닙니다.");
      return res(
        x + y + z,
        [f(0, 0, 0)],
        [0],
        [eq("x", x), eq("y", y), eq("z", z)],
      );
    },
  }),
];
