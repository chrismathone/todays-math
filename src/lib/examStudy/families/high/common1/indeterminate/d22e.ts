/**
 * HC10222 부정방정식 — 심화상.
 *
 * 판단이 둘 이상 겹친다: 두 제곱의 합의 곱을 전개해 다시 두 완전제곱식으로 나누어 묶기와 해의 부호, 완전제곱식의 차를
 * 두 수의 곱으로 고친 뒤 홀짝과 음수의 짝, 차례로 묶는 세 제곱과 실수인 해가 있을 조건, 세제곱의 차에서 x−y의 범위와
 * 짝마다의 이차방정식, 상수가 든 식의 판별식의 최댓값, 제곱하면서 생긴 해(빗변이 음수)를 버리기. 경우를 나누는 수는
 * 여덟을 넘지 않는다.
 */
import { E, eq, int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { DISC, PYTHAGORAS } from "../systems/s19a";
import { sgn, slips } from "../systems/kit";
import { COMMON, COMPLETE_SQ, DIVISORS } from "./d22a";
import {
  divisorsOf,
  lattice,
  numeric,
  pairList,
  pairsOf,
  polyT,
  shift,
  timesT,
  xyz,
} from "./kit";

/** 곱셈공식의 변형 */
const SQUARE_CHANGE = "m3-02-01-c9";
/** 세제곱의 합과 차의 변형 (HC10104) */
const CUBE_FORMULA = "h1-01-04-c2";

const sumOf = (list: readonly number[]) => list.reduce((s, v) => s + v, 0);
/** 계수의 글 — 1은 지우고 −1은 −만 */
const cf = (m: number) => (m === 1 ? "" : m === -1 ? "-" : `${m}`);
/** p/q 배의 글 `\dfrac{1}{3}`, 나누어떨어지면 정수, 1이면 빈 글 */
const ratioT = (p: number, q: number) =>
  p % q === 0 ? cf(p / q) : `${p < 0 ? "-" : ""}\\dfrac{${Math.abs(p)}}{${q}}`;
/** 약분한 p/q 배의 글 */
const lowT = (p: number, q: number) => {
  const gcd = (u: number, v: number): number =>
    v ? gcd(v, u % v) : Math.abs(u);
  const g = gcd(p, q);
  return ratioT(p / g, q / g);
};

export const hardest22: readonly HighSpec[] = [
  spec({
    key: "reals-from-a-product-of-two-sums-of-squares",
    format: "객관식",
    difficulty: "심화상",
    title: "두 제곱의 합의 곱이 주어진 등식에서 구하는 두 실수",
    ability: "reasoning",
    plan: "좌변을 전개하고 xy항을 둘로 나누어 (xy∓pq)²+(qx∓py)²=0으로 묶은 뒤, 두 식을 연립해 y²=q²을 얻고 해가 부호가 맞물린 두 쌍임을 써서 x+2y의 값을 모두 곱한다.",
    why: "전개한 네 항과 xy항을 두 완전제곱식으로 나누어 묶는 판단과, 연립한 두 식에서 해가 두 쌍이고 x와 y의 부호가 우변의 부호로 맞물린다는 판단이 든다.",
    concepts: [4],
    pre: [SQUARE_CHANGE, COMPLETE_SQ],
    prompt: `두 실수 $x$, $y$가 $(x^2+@)(y^2+@)=@xy$를 만족시킬 때, $x+2y$의 값이 될 수 있는 모든 수의 곱은?`,
    args: [
      [0, 2, 3, 0],
      // (4, 1)은 (1, 4)와 두 문자를 바꾼 같은 등식이라 (5, 1)로 둔다
      [0, 5, 1, 1],
      [1, 1, 3, 0],
      [1, 6, 1, 3],
      [0, 1, 4, 0],
    ] as [form: number, p: number, q: number, under: number][],
    make(form: number, p: number, q: number, under: number) {
      need(p > 0 && q > 0 && p !== q, "두 수가 같습니다.");
      const e = form ? -1 : 1;
      const pq = p * q;
      const T = ([x, y]: readonly number[]) => x + 2 * y;
      const sols = [
        [e * p, q],
        [-e * p, -q],
      ];
      const [s1, s2] = sols.map(T);
      const V = s1 * s2;
      const plusX = sols.find(([x]) => x > 0)!;
      need(T(plusX) !== V, "x가 양수인 쌍 하나만 보아도 정답이 됩니다.");
      const op = e > 0 ? "-" : "+";
      const first = `xy${op}${pq}`;
      const second = polyT([
        [q, "x"],
        [-e * p, "y"],
      ]);
      const flip = [
        [-e * p, q],
        [e * p, -q],
      ].map(T);
      const swap = [
        [e * q, p],
        [-e * q, -p],
      ];
      // 두 쌍은 서로의 부호를 바꾼 것이라 답은 −(x+2y)²으로 0 이하이다. 양수인 오답은 풀지 않고 버릴 수 있으므로,
      // 실제 잘못을 끝까지 따라가 0 이하가 나오는 것만 둔다.
      const xKeep = [
        [e * p, q],
        [e * p, -q],
      ];
      const yKeep = [
        [e * p, q],
        [-e * p, q],
      ];
      const xKeepV = T(xKeep[0]) * T(xKeep[1]);
      const wrongs: [number, string][] = [
        [
          flip[0] * flip[1],
          `우변의 부호를 반대로 읽어 $x$, $y$의 부호가 ${form ? "같은" : "다른"} 두 쌍으로 구했다.`,
        ],
        [0, "$x+2y$의 값을 모두 곱하지 않고 더했다."],
        [
          T(swap[0]) * T(swap[1]),
          `둘째 식을 $x=${ratioT(e * q, p)}y$로 잘못 옮겨 $(x, y)$를 ${pairList(swap)}로 구했다.`,
        ],
        xKeepV < 0
          ? [
              xKeepV,
              `$y$의 부호를 바꾼 쌍에서 $x$의 부호를 함께 바꾸지 않아 $(x, y)$를 ${pairList(xKeep)}로 구했다.`,
            ]
          : [
              T(yKeep[0]) * T(yKeep[1]),
              `$x$의 부호를 바꾼 쌍에서 $y$의 부호를 함께 바꾸지 않아 $(x, y)$를 ${pairList(yKeep)}로 구했다.`,
            ],
      ];
      if (T(plusX) < 0)
        wrongs.push([
          T(plusX),
          "두 쌍 가운데 $x$가 양수인 것만 보아 그 $x+2y$의 값을 답했다.",
        ]);
      need(
        wrongs.every(([w]) => w <= 0),
        "양수인 오답은 풀지 않고 버릴 수 있습니다.",
      );
      return {
        branch: form ? "우변이 음수배" : "우변이 양수배",
        slots: [p * p, q * q, 4 * e * pq],
        answer: `$${V}$`,
        steps: [
          `좌변을 전개하면 $x^2y^2+${q * q}x^2+${p * p}y^2+${p * p * q * q}$이다.`,
          `따라서 주어진 등식은 $x^2y^2+${q * q}x^2+${p * p}y^2+${p * p * q * q}${op}${4 * pq}xy=0$이고, $${op}${4 * pq}xy$를 $${op}${2 * pq}xy$ 둘로 나누어 묶으면 $(x^2y^2${op}${2 * pq}xy+${p * p * q * q})+(${q * q}x^2${op}${2 * pq}xy+${p * p}y^2)=0$, 곧 $(${first})^2+(${second})^2=0$이다.`,
          `$x$, $y$가 실수이므로 두 제곱이 모두 $0$이고, $xy=${e * pq}$, $${second}=0$이다.`,
          `둘째 식에서 $x=${ratioT(e * p, q)}y$이고, 이를 첫 식에 넣으면 $${ratioT(e * p, q)}y^2=${e * pq}$, 곧 $y^2=${q * q}$이다. 따라서 $y=${q}$ 또는 $y=${-q}$이고, 그때 $x$는 차례로 $${e * p}$, $${-e * p}$이다.`,
          `따라서 $(x, y)$는 ${pairList(sols)}이고 $x+2y$의 값은 $${s1}$, $${s2}$이므로 그 곱은 $${timesT(s1, s2)}=${V}$이다.`,
        ],
        wrong: slips(V, wrongs, under),
      };
    },
    check([P, Q, R]) {
      // 산술평균과 기하평균의 관계로 따로 푼다: x²+P ≥ 2√P|x|, y²+Q ≥ 2√Q|y|이므로 좌변은 4√(PQ)|xy| 이상이고,
      // 등호는 x²=P, y²=Q일 때만이다. 따라서 |R|=4√(PQ)이어야 하고 해는 x=±√P, y=±√Q 가운데 등식을 만족시키는 것이다.
      const [a, b, r] = [int(P), int(Q), int(R)];
      const [p, q] = [Math.round(Math.sqrt(a)), Math.round(Math.sqrt(b))];
      need(p * p === a && q * q === b, "제곱수가 아닙니다.");
      need(Math.abs(r) === 4 * p * q, "등호가 성립하는 우변이 아닙니다.");
      const hit = [p, -p].flatMap((x) =>
        [q, -q]
          .filter((y) => (x * x + a) * (y * y + b) === r * x * y)
          .map((y) => x + 2 * y),
      );
      need(hit.length === 2, "해가 두 쌍이 아닙니다.");
      return res(hit[0] * hit[1], [eq("xy", Math.sign(r) * p * q)]);
    },
  }),
  spec({
    key: "integer-pairs-of-difference-of-squares-with-linear-terms",
    format: "객관식",
    difficulty: "심화상",
    title: "완전제곱식의 차로 고친 이차식의 정수인 해와 x+y의 끝값",
    ability: "reasoning",
    plan: "x, y마다 완전제곱식으로 묶어 X²−Y²=N(X=x+p, Y=y+q)으로 고치고, X−Y와 X+Y의 홀짝이 같으며 곱이 4의 배수라 둘 다 짝수임을 써서 2m · 2n으로 놓은 뒤, 음수의 짝까지 보고 x+y의 끝값을 고른다.",
    why: "완전제곱식의 차를 두 일차식의 곱으로 고치는 판단, 두 인수의 홀짝으로 짝을 줄이는 판단, 음수의 짝이 끝값을 바꾸는 판단이 겹친다.",
    concepts: [1],
    pre: [COMPLETE_SQ, DIVISORS],
    prompt: [
      `$@=0$을 만족시키는 정수 $x$, $y$에 대하여 $x+y$의 최댓값은?`,
      `$@=0$을 만족시키는 정수 $x$, $y$에 대하여 $x+y$의 최솟값은?`,
    ],
    args: [
      [0, -2, -3, 3, 4],
      [1, 3, 1, -4, 0],
      [0, 1, 5, -4, 4],
      [1, -3, -2, -11, 1],
      [0, -1, 5, 12, 4],
    ] as [form: number, p: number, q: number, c: number, under: number][],
    make(form: number, p: number, q: number, c: number, under: number) {
      need(p * q !== 0 && Math.abs(p) !== Math.abs(q), "계수가 맞지 않습니다.");
      const N = p * p - q * q - c;
      need(N !== 0 && N % 4 === 0, "곱이 4의 배수가 아닙니다.");
      const mn = pairsOf(N / 4);
      need(mn.length <= 8, "짝이 여덟을 넘습니다.");
      const ext = (l: readonly number[]) =>
        l.length ? (form ? Math.min(...l) : Math.max(...l)) : Number.NaN;
      /** 곱이 n인 짝 (u, v)=(X−Y, X+Y) 가운데 홀짝이 같은 것에서 x+y */
      const sums = (n: number, s = 1) =>
        n === 0
          ? []
          : pairsOf(n)
              .filter(([u, v]) => (u + v) % 2 === 0)
              .map(([, v]) => v - s * (p + q));
      const all = mn.map(([, n]) => 2 * n - p - q);
      const M = ext(all);
      const at = mn[all.indexOf(M)];
      const pos = ext(mn.filter(([m]) => m > 0).map(([, n]) => 2 * n - p - q));
      need(pos !== M, "음수의 짝이 끝값을 바꾸지 않습니다.");
      const word = form ? "최솟값" : "최댓값";
      const [X, Y] = [shift("x", p), shift("y", q)];
      const wrongs: [number, string][] = [
        [pos, "$m$이 양수인 짝만 생각하고 $m$이 음수인 짝을 빠뜨렸다."],
        [
          ext(sums(N, -1)),
          `$x=m+n${sgn(p)}$, $y=n-m${sgn(q)}$로 부호를 잘못 써서 구했다.`,
        ],
        [
          ext(sums(-c)),
          `완전제곱식으로 고칠 때 생기는 상수를 생각하지 않아 $(${X})^2-(${Y})^2=${-c}$로 놓았다.`,
        ],
        [
          form ? Math.max(...all) : Math.min(...all),
          `${word} 대신 ${form ? "최댓값" : "최솟값"}을 골랐다.`,
        ],
        [
          ext(sums(q * q - p * p - c)),
          `$-${p * p}$와 $+${q * q}$의 부호를 바꾸어 $(${X})^2-(${Y})^2=${q * q - p * p - c}$로 놓았다.`,
        ],
        [ext(sums(N / 4)), `$mn=${N / 4}$에서 $X-Y=m$, $X+Y=n$으로 보았다.`],
      ];
      return {
        form,
        branch: form ? "최솟값" : "최댓값",
        slots: [
          polyT([
            [1, "x^2"],
            [-1, "y^2"],
            [2 * p, "x"],
            [-2 * q, "y"],
            [c, ""],
          ]),
        ],
        answer: `$${M}$`,
        steps: [
          `$${polyT([
            [1, "x^2"],
            [2 * p, "x"],
          ])}=(${X})^2-${p * p}$, $${polyT([
            [1, "y^2"],
            [2 * q, "y"],
          ])}=(${Y})^2-${q * q}$이므로 좌변은 $(${X})^2-(${Y})^2${sgn(q * q - p * p + c)}$이고, 주어진 등식은 $(${X})^2-(${Y})^2=${N}$이다.`,
          `$X=${X}$, $Y=${Y}$로 놓으면 $(X-Y)(X+Y)=${N}$이다. 두 수의 합 $2X$가 짝수이므로 $X-Y$와 $X+Y$의 홀짝이 같고, 곱 $${N}$이 짝수이므로 둘 다 홀수일 수는 없어 둘 다 짝수이다.`,
          `$X-Y=2m$, $X+Y=2n$으로 놓으면 $4mn=${N}$, 곧 $mn=${N / 4}$이고, 정수의 짝 $(m, n)$은 음수의 짝까지 ${pairList(mn)}의 $${mn.length}$가지이다.`,
          `$X=m+n$, $Y=n-m$이므로 $x=m+n${sgn(-p)}$, $y=n-m${sgn(-q)}$이고 $x+y=2n${sgn(-p - q)}$이다. 각 짝에서 $x+y$의 값은 차례로 $${all.join(", ")}$이다.`,
          `따라서 $x+y$의 ${word}은 짝 $(m, n)=(${at[0]}, ${at[1]})$에서 나오는 $${M}$이다.`,
        ],
        wrong: slips(M, wrongs, under),
      };
    },
    check([s], form) {
      // 인쇄된 등식을 다시 읽어 넓은 격자를 모두 넣는다. 사실 값 N은 일차항의 계수에서 p, q를 읽어 따로 구한다.
      const f = numeric(`${s}=0`);
      need(
        Math.abs(f(1, 1) - f(1, 0) - f(0, 1) + f(0, 0)) < 1e-9,
        "xy항이 있습니다.",
      );
      const p = (f(1, 0) - f(-1, 0)) / 4;
      const q = -(f(0, 1) - f(0, -1)) / 4;
      const hit = lattice(f, 80).map(([x, y]) => x + y);
      need(hit.length > 0, "정수인 해가 없습니다.");
      return res(form ? Math.min(...hit) : Math.max(...hit), [-f(-p, -q)]);
    },
  }),
  spec({
    key: "natural-pairs-with-coefficients-from-real-condition",
    format: "단답형",
    difficulty: "심화상",
    title:
      "실수 조건으로 정한 계수를 넣은 부정방정식의 자연수인 해 — 음수의 짝이 살아남는 경우",
    ability: "reasoning",
    plan: "a, b의 등식을 a가 든 항부터 b를 품은 완전제곱식으로 차례로 묶어 (a−pb−u)²+m(b−v)²=0으로 고쳐 a, b를 정하고(실수 조건), 그 값을 넣은 xy+ax+by=c를 (x+b)(y+a)=c+ab로 고친 뒤, x, y가 자연수라 x+b ≥ 1+b, y+a ≥ 1+a인 짝만 남긴다(정수 조건). a, b가 음수라 음수의 짝 가운데 살아남는 것이 있다.",
    why: "실수 쪽 판단(ab항 때문에 차례로 묶어야 하는 두 제곱의 합이 0)과 정수 쪽 판단(곱의 꼴과 음수까지의 약수의 짝)이 이어지고, 앞에서 정한 a, b의 부호가 뒤의 자연수 조건에서 음수의 짝을 남길지 가른다. 음수의 짝을 빼거나 자연수 조건을 빼면 답이 바뀐다.",
    concepts: [1, 4],
    pre: [COMPLETE_SQ, DIVISORS],
    prompt: `두 실수 $a$, $b$가 $@=0$을 만족시킨다. 등식 $xy+ax+by=@$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$를 모두 찾을 때, 각 순서쌍에서 구한 $x+2y$의 값의 합을 구하시오.`,
    args: [
      // 첫 등식의 이차 부분은 응용 객관식 · 심화상 서술형과 다르게, 둘째 등식의 곱 N=c+ab는 기본 단답 · 서술의
      // N(2~10, 14)과 서로 다르게 둔다 — xy+ax+by=c는 평행이동하면 (x+b)(y+a)=N이라 N이 같으면 같은 꼴이다.
      // 묻는 값이 x+2y라 (x+a)(y+b)로 잘못 묶으면(x와 y가 맞바뀐다) 답이 달라진다. a=b이면 그 잘못이 드러나지 않는다.
      [1, 4, -5, -2, -25],
      [-1, 3, -6, -2, -23],
      [3, 2, -5, -3, -29],
      [2, 4, -4, -4, -27],
      [-2, 2, -6, -4, -14],
    ] as [p: number, m: number, u: number, v: number, c: number][],
    make(p: number, m: number, u: number, v: number, c: number) {
      need(p !== 0 && m >= 1 && v !== 0, "ab항이 없습니다.");
      const [A, B] = [p * v + u, v];
      need(A * B !== 0, "0인 계수가 있습니다.");
      need(A !== B, "a=b이면 (x+a)(y+b)로 잘못 묶어도 답이 같습니다.");
      const N = c + A * B;
      need(N !== 0, "곱이 0입니다.");
      const all = pairsOf(N);
      need(
        all.length >= 4 && all.length <= 8,
        "경우가 넷에서 여덟이 아닙니다.",
      );
      const ok = ([U, V]: readonly number[]) => U >= 1 + B && V >= 1 + A;
      const kept = all.filter(ok);
      const drop = all.filter((q) => !ok(q));
      const sols = kept.map(([U, V]) => [U - B, V - A]);
      const total = (l: readonly number[][]) =>
        l.reduce((t, [x, y]) => t + x + 2 * y, 0);
      const S = total(sols);
      // (x+a)(y+b)=N으로 잘못 묶으면 x=U−a, y=V−b이고 범위도 U ≥ 1+a, V ≥ 1+b가 된다
      need(
        total(
          all
            .filter(([U, V]) => U >= 1 + A && V >= 1 + B)
            .map(([U, V]) => [U - A, V - B]),
        ) !== S,
        "(x+a)(y+b)로 잘못 묶어도 답이 같습니다.",
      );
      need(
        sols.length >= 2 && drop.length >= 1,
        "자연수 조건이 거르는 짝이 없습니다.",
      );
      need(
        kept.some(([U]) => U < 0),
        "음수의 짝 가운데 살아남는 것이 없습니다.",
      );
      need(
        total(all.map(([U, V]) => [U - B, V - A])) !== S,
        "자연수 조건을 빼도 답이 같습니다.",
      );
      const pb = polyT([
        [p, "b"],
        [u, ""],
      ]);
      const pa = polyT([
        [1, "a"],
        [-p, "b"],
        [-u, ""],
      ]);
      const qb = shift("b", -v);
      const mqb = m === 1 ? `(${qb})^2` : `${m}(${qb})^2`;
      const bPart = polyT([
        [p * p + m, "b^2"],
        [2 * p * u - 2 * m * v, "b"],
        [u * u + m * v * v, ""],
      ]);
      const [X, Y] = [shift("x", B), shift("y", A)];
      return {
        branch: N > 0 ? "곱이 양수" : "곱이 음수",
        slots: [
          polyT([
            [1, "a^2"],
            [-2 * p, "ab"],
            [p * p + m, "b^2"],
            [-2 * u, "a"],
            [2 * p * u - 2 * m * v, "b"],
            [u * u + m * v * v, ""],
          ]),
          c,
        ],
        answer: `$${S}$`,
        steps: [
          `첫 등식의 좌변을 $a$에 대하여 정리하면 $a^2-2(${pb})a+${bPart}$이고, $a^2-2(${pb})a=(${pa})^2-(${pb})^2$이다. 남는 $b$의 식은 $${bPart}-(${polyT(
            [
              [p * p, "b^2"],
              [2 * p * u, "b"],
              [u * u, ""],
            ],
          )})=${mqb}$이므로, 첫 등식은 $(${pa})^2+${mqb}=0$이다.`,
          `$a$, $b$가 실수이므로 두 제곱은 모두 $0$ 이상이고 합이 $0$이므로 $${qb}=0$, $${pa}=0$, 곧 $b=${B}$, $a=${pb}=${A}$이다.`,
          `따라서 둘째 등식은 $${polyT([
            [1, "xy"],
            [A, "x"],
            [B, "y"],
          ])}=${c}$이고, $${polyT([
            [1, "xy"],
            [A, "x"],
            [B, "y"],
          ])}=(${X})(${Y})${sgn(-A * B)}$이므로 $(${X})(${Y})=${N}$이다.`,
          `$x$, $y$는 자연수이므로 $${X}\\geq ${1 + B}$, $${Y}\\geq ${1 + A}$이다. 곱이 $${N}$인 정수의 짝 $(${X}, ${Y})$는 음수까지 ${pairList(all)}이고, 이 가운데 이 범위에 드는 것은 ${pairList(kept)}이다(나머지 ${pairList(drop)}에서는 $x$나 $y$가 자연수가 아니다).`,
          `각 짝에서 $(x, y)$는 ${pairList(sols)}이고 $x+2y$의 값은 차례로 ${sols.map(([x, y]) => `$${x + 2 * y}$`).join(", ")}이므로, 구하는 합은 $${sols.map(([x, y]) => `${x + 2 * y}`).join("+")}=${S}$이다.`,
        ],
      };
    },
    check([s, cs]) {
      // a, b를 x, y로 읽어 첫 등식의 이차 부분에서 기울기가 0인 점을 구하고(그 점의 값이 0이어야 실수인 해가 그 점
      // 하나다), 그 a, b를 넣은 둘째 등식을 자연수 1~300에서 모두 넣는다.
      const f = numeric(`${s.replace(/a/g, "x").replace(/b/g, "y")}=0`);
      const F0 = f(0, 0);
      const qa = (f(1, 0) + f(-1, 0)) / 2 - F0;
      const qc = (f(0, 1) + f(0, -1)) / 2 - F0;
      const qb = f(1, 1) - f(1, 0) - f(0, 1) + F0;
      const D = (f(1, 0) - f(-1, 0)) / 2;
      const E2 = (f(0, 1) - f(0, -1)) / 2;
      const det = 4 * qa * qc - qb * qb;
      need(
        qa > 0 && det > 0 && Math.abs(qb) > 1e-9,
        "ab항이 있는 양의 정부호가 아닙니다.",
      );
      const a = (-D * 2 * qc + E2 * qb) / det;
      const b = (-E2 * 2 * qa + D * qb) / det;
      need(Math.abs(f(a, b)) < 1e-9, "첫 등식의 실수인 해가 한 점이 아닙니다.");
      need(
        Number.isInteger(a) && Number.isInteger(b),
        "a, b가 정수가 아닙니다.",
      );
      const c = int(cs);
      let S = 0;
      for (let x = 1; x <= 300; x++)
        for (let y = 1; y <= 300; y++)
          if (x * y + a * x + b * y === c) S += x + 2 * y;
      return res(S, [eq("b", b)], [c + a * b]);
    },
  }),
  spec({
    key: "natural-pairs-of-cube-difference",
    format: "단답형",
    difficulty: "심화상",
    title: "세제곱의 차가 주어진 자연수인 해",
    ability: "reasoning",
    plan: "x³−y³=(x−y)(x²+xy+y²)에서 d=x−y가 N의 약수이고, x²+xy+y²>d²이라 d³<N임을 써서 d의 후보를 줄인 뒤, d마다 3y²+3dy+d²=N/d를 만족시키는 자연수 y를 찾는다.",
    why: "인수분해한 두 인수의 크기를 견주어 d의 범위를 좁히는 판단과, 후보마다 이차방정식이 자연수인 근을 가지는지 (3의 배수인지, y(y+d)의 크기 사이에 드는지) 가리는 판단이 겹친다.",
    concepts: [1],
    pre: [CUBE_FORMULA, DIVISORS],
    prompt: `$x^3-y^3=@$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$를 모두 찾을 때, 각 순서쌍에서 구한 $xy$의 값의 합을 구하시오.`,
    args: [[728], [999], [504], [665], [342]] as [N: number][],
    make(N: number) {
      const ds = divisorsOf(N).filter((d) => d ** 3 < N);
      need(ds.length >= 3 && ds.length <= 8, "후보가 셋에서 여덟이 아닙니다.");
      const sols: number[][] = [];
      const lines = ds.map((d) => {
        const K3 = N / d - d * d;
        const head = `$d=${d}$이면 $3y^2+${3 * d}y+${d * d}=${N / d}$, 곧 $3y^2+${3 * d}y=${K3}$`;
        if (K3 % 3 !== 0)
          return `${head}인데 좌변은 $3$의 배수이고 $${K3}$은 $3$의 배수가 아니므로 자연수 $y$가 없다.`;
        const K = K3 / 3;
        let y = 0;
        while ((y + 1) * (y + 1 + d) <= K) y++;
        if (y >= 1 && y * (y + d) === K) {
          sols.push([y + d, y]);
          return `${head}이고 $y(y+${d})=${K}$이므로 $y=${y}$, $x=${y + d}$이다.`;
        }
        if (y === 0)
          return `${head}이고 $y(y+${d})=${K}$인데 자연수 $y$이면 $y(y+${d})\\geq ${1 + d}$이므로 자연수 $y$가 없다.`;
        return `${head}이고 $y(y+${d})=${K}$인데 $y=${y}$이면 $${y * (y + d)}$, $y=${y + 1}$이면 $${(y + 1) * (y + 1 + d)}$이고 $y(y+${d})$는 $y$가 커질수록 커지므로 자연수 $y$가 없다.`;
      });
      need(
        sols.length >= 1 && sols.length < ds.length,
        "후보가 거르지 않습니다.",
      );
      const xys = sols.map(([x, y]) => x * y);
      const V = sumOf(xys);
      return {
        branch: sols.length > 1 ? "해가 둘" : "해가 하나",
        slots: [N],
        answer: `$${V}$`,
        steps: [
          `$x^3-y^3=(x-y)(x^2+xy+y^2)$이고 이 값이 양수이므로 $x>y$이다. $x-y=d$로 놓으면 $d$와 $x^2+xy+y^2$은 자연수이고 그 곱이 $${N}$이므로 $d$는 $${N}$의 약수이다.`,
          `또 $x^2+xy+y^2=(x-y)^2+3xy>d^2$이므로 $${N}=d(x^2+xy+y^2)>d^3$, 곧 $d^3<${N}$이다. 따라서 $d$는 $${ds.join(", ")}$의 $${ds.length}$가지이다.`,
          "$x=y+d$를 넣으면 $x^2+xy+y^2=3y^2+3dy+d^2$이므로 $3y^2+3dy+d^2=\\dfrac{" +
            `${N}}{d}$이다.`,
          lines.join(" "),
          sols.length > 1
            ? `따라서 순서쌍은 ${pairList(sols)}이고 $xy$의 값의 합은 $${xys.join("+")}=${V}$이다.`
            : `따라서 순서쌍은 ${pairList(sols)} 하나뿐이므로 구하는 값은 $xy=${timesT(sols[0][0], sols[0][1])}=${V}$이다.`,
        ],
      };
    },
    check([s]) {
      const N = int(s);
      let V = 0;
      for (let x = 1; x <= 400; x++)
        for (let y = 1; y < x; y++) if (x ** 3 - y ** 3 === N) V += x * y;
      let count = 0;
      for (let d = 1; d ** 3 < N; d++) if (N % d === 0) count++;
      return res(V, [count]);
    },
  }),
  spec({
    key: "real-pair-and-constant-by-discriminant",
    format: "서술형",
    difficulty: "심화상",
    title:
      "상수가 든 식을 판별식으로 보아 정하는 상수의 최댓값과 그때의 두 실수",
    ability: "reasoning",
    plan: "등식을 x에 대한 이차방정식으로 보아 판별식을 −k'(y−t)²+4A(F−k)로 정리하고, k>F이면 모든 실수 y에서 판별식이 음수, k≤F이면 y=t에서 0 이상이라 M=F임을 보인 뒤, k=M에서 판별식이 −k'(y−t)²이 되어 y=t와 중근 x를 구한다.",
    why: "상수가 든 판별식을 y의 완전제곱식과 상수로 나누는 판단, 실수인 해가 있을 조건을 양쪽으로 보여 끝값을 정하는 판단, 끝값에서 판별식이 0이 되어 해가 정해지는 판단이 겹친다.",
    concepts: [4],
    pre: [DISC, COMPLETE_SQ],
    prompt: `등식 $@+k=0$을 만족시키는 실수 $x$, $y$가 존재하도록 하는 실수 $k$의 최댓값을 $M$이라 하자. $k=M$일 때 이 등식을 만족시키는 실수 $x$, $y$에 대하여 $M+xy$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 1, 3, 2, -1],
      [1, 3, 4, -1, 1],
      // 이차 부분 3x²+2xy+y²은 응용 객관식의 x²+2xy+3y²과 문자를 바꾼 같은 꼴이라 3x²+2xy+2y²으로 둔다
      [3, 2, 2, 1, 2],
      [2, 1, 2, -2, 1],
      [1, 5, 7, 3, -1],
    ] as [A: number, B: number, C: number, x0: number, t: number][],
    make(A: number, B: number, C: number, x0: number, t: number) {
      const kk = 4 * A * C - B * B;
      need(kk > 0 && A > 0 && B % (2 * A) !== 0, "판별식을 쓸 꼴이 아닙니다.");
      need(x0 * t !== 0, "0인 값이 있습니다.");
      const Dc = -2 * A * x0 - B * t;
      const Ey = -B * x0 - 2 * C * t;
      const F = A * x0 * x0 + B * x0 * t + C * t * t;
      need(Dc * Ey !== 0 && F > 0, "일차항이 없거나 끝값이 양수가 아닙니다.");
      const V = F + x0 * t;
      const lin = polyT([
        [B, "y"],
        [Dc, ""],
      ]);
      const sqLin = lin === "y" ? "y^2" : `(${lin})^2`;
      const quadY = polyT([
        [C, "y^2"],
        [Ey, "y"],
      ]);
      const py = shift("y", -t);
      const mid = B * t + Dc;
      const four = 4 * A;
      // y에 대한 이차방정식으로 본 판별식 D'=(Bx+Ey)²−4C(Ax²+Dc·x+k)=−kk(x−x0)²+4C(F−k)
      const [e1, e0] = [2 * B * Ey - 4 * C * Dc, Ey * Ey];
      const px = shift("x", -x0);
      need(four * F !== F, "흔한 오류로도 답이 같습니다.");
      return {
        branch: A === 1 ? "x²의 계수가 1" : "x²의 계수가 1이 아님",
        slots: [xyz([A, C, 0, B, 0, 0, Dc, Ey, 0, 0])],
        answer: `$${V}$`,
        steps: [
          `좌변을 $x$에 대하여 정리하면 $${cf(A)}x^2+(${lin})x+(${quadY}+k)$이다.`,
          [
            `이것을 $x$에 대한 이차방정식으로 보아 판별식을 $D$라 하면 $D=${sqLin}-${four}(${quadY}+k)=${polyT(
              [
                [B * B - four * C, "y^2"],
                [2 * B * Dc - four * Ey, "y"],
                [Dc * Dc, ""],
              ],
            )}-${four}k=${-kk}(${py})^2+${four}(${F}-k)$이다.`,
            "판별식은 세웠으나 한 문자에 대한 완전제곱식과 상수로 나누어 정리하지 못했다.",
            `$x$에 대하여 완전제곱식으로 묶어 $${cf(A)}\\left(x+\\dfrac{${lin}}{${2 * A}}\\right)^2+${lowT(kk, four)}(${py})^2=${F}-k$로 고쳐도 된다. 또 문자를 바꾸어 $y$에 대하여 정리하고, $y$에 대한 이차방정식의 판별식을 $D'=${polyT(
              [
                [B * B - four * C, "x^2"],
                [e1, "x"],
                [e0, ""],
              ],
            )}-${4 * C}k=${-kk}(${px})^2+${4 * C}(${F}-k)$로 구해도 된다.`,
            `판별식에서 $-${four}k$를 $-k$로 써 $D=${-kk}(${py})^2+${four * F}-k$로 놓아 $M=${four * F}$, $M+xy=${four * F + x0 * t}$로 구했다.`,
          ],
          [
            `$k>${F}$이면 모든 실수 $y$에서 $D\\leq ${four}(${F}-k)<0$이라 실수 $x$가 없다. $k\\leq ${F}$이면 $y=${t}$일 때 $D=${four}(${F}-k)\\geq 0$이라 실수 $x$가 있다. 따라서 $M=${F}$이다.`,
            `$k>${F}$이면 실수인 해가 없음($k\\leq ${F}$이어야 함)과 $k\\leq ${F}$이면 실수인 해가 있음 가운데 하나만 보였으나 나머지 하나를 보이지 않았다.`,
            `앞의 다른 풀이로 고친 경우에는 좌변이 $0$ 이상이라 $${F}-k\\geq 0$이어야 하고, 거꾸로 $k\\leq ${F}$이면 $y=${t}$으로 두어 $x$를 잡을 수 있다고 해도 된다. $y$에 대하여 정리한 경우에는 $k>${F}$이면 모든 실수 $x$에서 $D'<0$이고, $k\\leq ${F}$이면 $x=${x0}$일 때 $D'\\geq 0$이라 $M=${F}$이라 해도 된다.`,
            `$D>0$이어야 한다고 보아 $k<${F}$이라 최댓값이 없다고 했다.`,
          ],
          [
            `$k=${F}$이면 $D=${-kk}(${py})^2$이고 $D\\geq 0$이어야 하므로 $y=${t}$이다. 이때 $D=0$이라 중근 $x=-\\dfrac{${lin}}{${2 * A}}=\\dfrac{${-mid}}{${2 * A}}=${x0}$을 가진다.`,
            "한 문자의 값만 구했으나 다른 문자의 값을 구하지 못했다.",
            `앞의 다른 풀이로 고친 경우에는 두 항이 모두 $0$이므로 $y=${t}$, $x+\\dfrac{${lin}}{${2 * A}}=0$에서 $x=${x0}$이라 해도 된다. $y$에 대하여 정리한 경우에는 $k=${F}$일 때 $D'=${-kk}(${px})^2\\geq 0$에서 $x=${x0}$이고, 이때 $y$는 중근 $-\\dfrac{${B * x0 + Ey}}{${2 * C}}=${t}$이다.`,
            `중근을 $x=\\dfrac{${mid}}{${2 * A}}$로 부호를 잘못 써 $x=${-x0}$로 보아 $M+xy=${F - x0 * t}$로 구했다.`,
          ],
          `그러므로 $M+xy=${F}+${timesT(x0, t)}=${V}$이다.`,
        ],
      };
    },
    check([s]) {
      // 인쇄된 식(k 없이)의 계수를 다시 읽어 판별식을 y와 k의 식으로 직접 계산한다.
      const f = numeric(`${s}=0`);
      need(Math.abs(f(0, 0)) < 1e-9, "상수항이 있습니다.");
      const A = (f(1, 0) + f(-1, 0)) / 2;
      const C = (f(0, 1) + f(0, -1)) / 2;
      const B = f(1, 1) - f(1, 0) - f(0, 1);
      const D = (f(1, 0) - f(-1, 0)) / 2;
      const Ey = (f(0, 1) - f(0, -1)) / 2;
      const [d2, d1, d0] = [B * B - 4 * A * C, 2 * B * D - 4 * A * Ey, D * D];
      need(A > 0 && d2 < 0, "판별식의 y²의 계수가 음수가 아닙니다.");
      // 판별식의 y에 대한 최댓값은 y=t에서 d0 − d1²/(4d2) − 4Ak 이고, 이것이 0 이상인 k의 끝값이 M이다.
      const t = -d1 / (2 * d2);
      const M = (d0 - (d1 * d1) / (4 * d2)) / (4 * A);
      const x = -(B * t + D) / (2 * A);
      need([t, x, M].every(Number.isInteger), "값이 정수가 아닙니다.");
      return res(
        M + x * t,
        [
          E(
            polyT([
              [d2, "y^2"],
              [d1, "y"],
              [d0, ""],
              [-4 * A, "k"],
            ]),
          ),
        ],
        [eq("M", M)],
        [eq("x", x)],
      );
    },
  }),
  spec({
    key: "right-triangles-whose-area-is-a-multiple-of-perimeter",
    format: "서술형",
    difficulty: "심화상",
    title: "넓이와 둘레의 관계가 주어진 자연수인 변의 직각삼각형",
    ability: "problem_solving",
    plan: "넓이와 둘레의 관계에서 빗변을 a, b로 나타내 피타고라스 정리에 넣고 제곱해 (a−2m)(b−2m)=2m²으로 고친 뒤, 음수의 짝은 크기로 버리고, 제곱하면서 생긴 해(빗변이 0 이하)를 c=a+b−2m으로 가려 둘레를 더한다.",
    why: "빗변을 없애려 제곱한 식을 곱의 꼴로 고치는 판단, 자연수 조건으로 음수의 짝을 줄이는 판단, 제곱하면서 생긴 해를 빗변의 부호로 버리고 같은 삼각형을 두 번 세지 않는 판단이 겹친다.",
    concepts: [3],
    pre: [PYTHAGORAS, COMMON, DIVISORS],
    prompt: [
      `세 변의 길이가 모두 자연수인 직각삼각형 가운데 넓이의 수치가 둘레의 길이의 수치의 $@$배인 것을 모두 찾을 때, 이 직각삼각형들의 둘레의 길이의 합을 구하고, 그 과정을 서술하시오.`,
      `세 변의 길이가 모두 자연수인 직각삼각형 가운데 넓이의 수치의 $2$배가 둘레의 길이의 수치의 $@$배인 것을 모두 찾을 때, 이 직각삼각형들의 둘레의 길이의 합을 구하고, 그 과정을 서술하시오.`,
    ],
    args: [[4], [6], [8], [3], [5]] as [m: number][],
    make(m: number) {
      need(m > 2, "넓이와 둘레가 «1배»가 됩니다.");
      const form = m % 2;
      const T = 2 * m * m;
      const pos = divisorsOf(T)
        .filter((u) => u * u <= T)
        .map((u) => [u, T / u]);
      const neg = divisorsOf(T)
        .filter((u) => u * u >= T && u <= 2 * m - 1 && T / u <= 2 * m - 1)
        .map((u) => [-u, -T / u]);
      need(pos.length + neg.length <= 8, "경우가 여덟을 넘습니다.");
      const tri = pos.map(([u, v]) => [u + 2 * m, v + 2 * m, u + v + 2 * m]);
      for (const [a, b, c] of tri)
        need(a * a + b * b === c * c, "빗변이 맞지 않습니다.");
      const fake = neg.map(([u, v]) => [u + 2 * m, v + 2 * m, u + v + 2 * m]);
      const per = tri.map(([a, b, c]) => a + b + c);
      const V = sumOf(per);
      /** 세 수의 목록 `$(3, 4, 5)$, …` */
      const triList = (l: readonly number[][]) =>
        l.map(([a, b, c]) => `$(${a}, ${b}, ${c})$`).join(", ");
      // 흔한 오류를 끝까지 따라간 둘레의 합
      const four = divisorsOf(4 * m * m)
        .filter((u) => u * u <= 4 * m * m)
        .map((u) => 2 * u + (8 * m * m) / u + 6 * m);
      const fakePer = sumOf(fake.map(([a, b, c]) => a + b + c));
      const cond = form
        ? `조건에서 $ab=${m}(a+b+c)$`
        : `조건에서 $\\dfrac{1}{2}ab=${m / 2}(a+b+c)$, 곧 $ab=${m}(a+b+c)$`;
      const fakeText = fake.length
        ? ` 짝 ${pairList(neg)}에서는 $a=${fake[0][0]}$, $b=${fake[0][1]}$이지만 $c=${fake[0][0]}+${fake[0][1]}-${2 * m}=${fake[0][2]}$이 양수가 아니므로 버린다(제곱하면서 생긴 해이다).`
        : "";
      return {
        form,
        branch: fake.length
          ? "제곱하면서 생긴 해가 있음"
          : "제곱하면서 생긴 해가 없음",
        slots: [form ? m : m / 2],
        answer: `$${V}$`,
        steps: [
          `빗변이 아닌 두 변의 길이를 $a$, $b$ $(a\\leq b)$, 빗변의 길이를 $c$라 하면 $a^2+b^2=c^2$이다. ${cond}이므로 $c=\\dfrac{ab}{${m}}-a-b$이다.`,
          [
            `이를 $a^2+b^2=c^2$에 넣으면 $\\left(\\dfrac{ab}{${m}}-a-b\\right)^2=a^2+b^2$이고, 전개하면 $\\dfrac{a^2b^2}{${m * m}}-\\dfrac{2ab(a+b)}{${m}}+2ab=0$이다. 양변에 $\\dfrac{${m * m}}{ab}$를 곱하면 $ab-${2 * m}(a+b)+${2 * m * m}=0$, 곧 $(a-${2 * m})(b-${2 * m})=${T}$이다. 또 $ab=${2 * m}(a+b)-${2 * m * m}$를 $c$의 식에 넣으면 $c=a+b-${2 * m}$이다.`,
            "$c$를 없앤 식은 세웠으나 두 일차식의 곱으로 고치지 못했다.",
            `내접원의 반지름을 $r$라 하면 넓이가 $r\\times\\dfrac{a+b+c}{2}$이므로 $r=${m}$이고, 직각삼각형에서 $r=\\dfrac{a+b-c}{2}$이므로 $c=a+b-${2 * m}$을 먼저 얻은 뒤 제곱해 같은 곱의 꼴을 얻어도 된다.`,
            `$ab-${2 * m}(a+b)+${2 * m * m}=0$을 묶을 때 양변에 더할 상수를 잘못 셈해 $(a-${2 * m})(b-${2 * m})=${4 * m * m}$으로 놓고, 그 짝마다 $c=a+b-${2 * m}$으로 둘레를 구해 합을 $${sumOf(four)}$로 구했다.`,
          ],
          [
            `$a$, $b$는 자연수이므로 $a-${2 * m}\\geq ${1 - 2 * m}$, $b-${2 * m}\\geq ${1 - 2 * m}$이고, 곱이 양수이므로 두 수의 부호가 같다. 두 수가 모두 양수인 짝 $(a-${2 * m}, b-${2 * m})$는 $a\\leq b$에서 ${pairList(pos)}의 $${pos.length}$가지이다. 두 수가 모두 음수이면 각각 $${1 - 2 * m}$ 이상 $-1$ 이하이고, 이 범위에서 $a\\leq b$이고 곱이 $${T}$인 짝은 ${neg.length ? `${pairList(neg)}뿐이다` : "없다"}.`,
            "양수인 짝은 찾았으나 음수인 짝을 따지지 않았다.",
            `$c=a+b-${2 * m}$과 $c>b$에서 $a>${2 * m}$이므로 $a-${2 * m}$, $b-${2 * m}$이 모두 양수라고 먼저 보여 음수인 짝을 한꺼번에 버려도 된다.`,
            neg.length
              ? `음수인 짝 ${pairList(neg)}에서 나온 $a=${fake[0][0]}$, $b=${fake[0][1]}$, $c=${fake[0][2]}$도 넣어 둘레의 합을 $${V + fakePer}$로 구했다.`
              : `$a\\leq b$를 쓰지 않아 같은 삼각형을 두 번 세어 둘레의 합을 $${2 * V}$로 구했다.`,
          ],
          [
            `양수인 짝에서 $(a, b, c)$는 ${triList(tri)}로 모두 $${tri.length}$개이고, 그 둘레는 차례로 $${per.join(", ")}$이다.${fakeText}`,
            "직각삼각형을 일부만 구했다.",
            `앞의 다른 풀이로 음수인 짝을 이미 버렸으면 양수인 짝에서 나온 삼각형만 쓰면 되고, 둘레는 $a+b+c=2(a+b)-${2 * m}$으로 짝마다 바로 구해도 된다.`,
            `$c$를 $a+b+${2 * m}$로 잘못 구해 둘레의 합을 $${V + 4 * m * tri.length}$로 구했다.`,
          ],
          `그러므로 둘레의 합은 $${per.join("+")}=${V}$이다.`,
        ],
      };
    },
    check([s], form) {
      // 인쇄된 수로 조건을 다시 세워, 두 변을 넓게 넣고 빗변이 자연수인 것만 더한다.
      const k = int(s);
      const m = form ? k : 2 * k;
      let V = 0;
      let pairs = 0;
      let count = 0;
      for (let a = 1; a <= 400; a++)
        for (let b = a; b <= 4000; b++) {
          const c = Math.round(Math.sqrt(a * a + b * b));
          if (c * c === a * a + b * b && a * b === m * (a + b + c)) {
            V += a + b + c;
            count++;
          }
        }
      for (let u = 1; u * u <= 2 * m * m; u++)
        if ((2 * m * m) % u === 0) pairs++;
      return res(V, [2 * m * m], [pairs], [count]);
    },
  }),
];
