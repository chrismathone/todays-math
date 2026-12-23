/** HC10207 절댓값 기호를 포함한 방정식 — 기본, 응용. 판별식과 근과 계수의 관계는 뒤 차시이므로 쓰지 않는다. */
import {
  E,
  eq,
  minus,
  n,
  need,
  only,
  plus,
  put,
  range,
  rat,
  res,
  times as mult,
  val,
  type Sum,
} from "../../check";
import { sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { boxed, list, split } from "../kit";
import { mul, writeAll } from "../equations/check";
import {
  alike,
  orX,
  productOf,
  readAbs,
  rootsOf,
  shown,
  size,
} from "./absolute";
import {
  ABS,
  around,
  asc,
  byFactor,
  keep,
  line,
  squareOf,
  times,
  x,
} from "./c07kit";
import { factored } from "../equations/kit";
import { lead, tri } from "./kit";

/** 검산에서 인쇄된 식에 근을 넣은 값 */
const mapX = (f: Sum, z: Sum) => put(f, "x", z);

/** `x^2+bx+c=0`(b는 짝수)을 풀고 범위에 맞는 근만 고르는 문장. 무리수의 부호는 제곱근의 크기로 정한다. */
function halfRoots(
  b: number,
  c: number,
  range: string,
  ok: (v: number) => boolean,
) {
  const h = -b / 2;
  const v = h * h - c;
  const s = Math.sqrt(v);
  const [text, value] = [around(h, v), [h - s, h + s]];
  const good = text.filter((_, i) => ok(value[i]));
  if (Number.isInteger(s))
    return {
      good,
      solved: `좌변을 인수분해하면 $${factored(h - s, h + s)}=0$이므로 ${x(text)}이다.`,
      slip: `인수분해할 두 수의 부호를 반대로 썼다.`,
      said: keep(value, range, ok),
    };
  const size = `$\\sqrt{${v}}${s < Math.abs(h) ? "<" : ">"}${Math.abs(h)}$${good.length ? "이므로" : "에서"}`;
  return {
    good,
    solved: `완전제곱식으로 고치면 $${squareOf(h)}=${v}$이므로 ${x(text)}이다.`,
    slip: `완전제곱식으로 고칠 때 우변에 같은 수를 더하지 않았다.`,
    said:
      good.length === 1
        ? `${size} 이 가운데 $${range}$을 만족하는 것은 $x=${good[0]}$뿐이다.`
        : `${size} 두 값은 모두 $${range}$을 만족${good.length ? "한다" : "하지 않으므로 버린다"}.`,
  };
}

/* ── |x-a|=k에 대한 명제 ── a와 k는 실수 */
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "$k=0$이면 실근을 갖지 않는다.",
    false,
    "$|x-a|=0$에서 $x=a$이므로 실근을 하나 갖는다.",
    "절댓값이 0인 수를 빠뜨렸다.",
  ],
  [
    "$k>0$이면 두 실근의 합은 $2a$이다.",
    true,
    "두 실근은 $a-k$, $a+k$이고 더하면 $2a$이다.",
    "두 실근을 문자로 나타내어 더하지 않았다.",
  ],
  [
    "두 실근의 차가 $4$이면 $k=4$이다.",
    false,
    "두 실근은 $a-k$, $a+k$이고 차는 $2k$이므로 $2k=4$에서 $k=2$이다.",
    "두 실근의 차를 경계에서 한 근까지의 거리로 보았다.",
  ],
  [
    "$k$를 $-k$로 바꾼 방정식 $|x-a|=-k$의 실근은 처음 방정식의 실근과 같다.",
    false,
    "$a=0$, $k=1$이면 $|x|=1$의 실근은 $1$, $-1$이지만 $|x|=-1$의 실근은 없다.",
    "절댓값이 음수가 될 수 없음을 놓쳤다.",
  ],
  [
    "$a$와 $k$가 모두 양수이면 두 실근은 모두 양수이다.",
    false,
    "$a=1$, $k=2$이면 두 실근은 $-1$, $3$이다.",
    "두 상수의 크기를 견주지 않았다.",
  ],
  [
    "두 실근의 곱이 음수이면 $k>|a|$이다.",
    true,
    "두 실근이 있으므로 $k>0$이고, 곱은 $(a-k)(a+k)=a^2-k^2$이다. 이 값이 음수이면 $k^2>a^2$이고 $k$는 양수이므로 $k>|a|$이다.",
    "두 실근의 곱을 두 상수의 식으로 나타내지 않았다.",
  ],
  [
    "$k>0$이면 서로 다른 두 실근을 갖는다.",
    true,
    "$x-a=k$ 또는 $x-a=-k$이고, $k$와 $-k$는 서로 다르므로 실근은 $a+k$, $a-k$의 두 개이다.",
    "절댓값이 같은 두 수 가운데 하나를 빠뜨렸다.",
  ],
  [
    "$x=0$이 근이면 $k=|a|$이다.",
    true,
    "$x=0$을 넣으면 $|-a|=k$이고 $|-a|=|a|$이므로 $k=|a|$이다.",
    "근을 대입한 식에서 절댓값의 성질을 쓰지 않았다.",
  ],
  [
    "$a$가 음수이고 $k$가 양수이면 두 실근은 모두 음수이다.",
    false,
    "$a=-1$, $k=3$이면 두 실근은 $-4$, $2$이다.",
    "경계의 부호만 보고 두 실근의 부호를 정했다.",
  ],
  [
    "실근을 가지면 $k$는 $0$ 이상이다.",
    true,
    "실근 $x$에 대하여 $k=|x-a|$이고 절댓값은 $0$ 이상이다.",
    "절댓값의 부호를 살피지 않았다.",
  ],
  [
    "$k<0$이면 실근은 $x=a+k$ 하나뿐이다.",
    false,
    "절댓값은 음수가 될 수 없으므로 $k<0$이면 실근은 없다.",
    "우변의 부호를 살피지 않고 절댓값 기호를 없앴다.",
  ],
  [
    "두 실근이 모두 양수이면 $a>k$이다.",
    true,
    "두 실근 가운데 작은 것은 $a-k$이고, 이 값이 양수이므로 $a>k$이다.",
    "두 실근 가운데 작은 것의 부호를 살피지 않았다.",
  ],
  [
    "서로 다른 두 실근을 나타내는 수직선 위의 두 점은 $a$를 나타내는 점에서 같은 거리에 있다.",
    true,
    "$|x-a|$는 $x$와 $a$를 나타내는 두 점 사이의 거리이고, 두 실근에서 이 값은 모두 $k$이다.",
    "절댓값을 두 점 사이의 거리로 읽지 않았다.",
  ],
  [
    "실근이 하나뿐이면 그 근은 $0$이다.",
    false,
    "$a=3$, $k=0$이면 실근은 $x=3$ 하나뿐이다.",
    "절댓값이 0일 때의 근을 0으로 단정했다.",
  ],
  [
    "$k$가 양수이고 $k>a$이면 두 실근의 부호는 서로 다르다.",
    false,
    "$a=-3$, $k=1$이면 두 실근은 $-4$, $-2$로 모두 음수이다.",
    "경계가 음수인 경우를 살피지 않았다.",
  ],
];
/** 두 상수와 실근의 목록에서 명제가 성립하는가 */
const holds: readonly ((a: number, k: number, r: number[]) => boolean)[] = [
  (_a, k, r) => k !== 0 || !r.length,
  (a, k, r) => k <= 0 || r[0] + r[1] === 2 * a,
  (_a, k, r) => r.length < 2 || r[1] - r[0] !== 4 || k === 4,
  (a, k, r) => String(real(a, -k)) === String(r),
  (a, k, r) => a <= 0 || k <= 0 || r.every((v) => v > 0),
  (a, k, r) => r.length < 2 || r[0] * r[1] >= 0 || k > Math.abs(a),
  (_a, k, r) => k <= 0 || r.length === 2,
  (a, k, r) => !r.includes(0) || k === Math.abs(a),
  (a, k, r) => a >= 0 || k <= 0 || r.every((v) => v < 0),
  (_a, k, r) => !r.length || k >= 0,
  (a, k, r) => k >= 0 || (r.length === 1 && r[0] === a + k),
  (a, k, r) => r.length < 2 || r.some((v) => v <= 0) || a > k,
  (a, _k, r) => r.length < 2 || Math.abs(r[0] - a) === Math.abs(r[1] - a),
  (_a, _k, r) => r.length !== 1 || r[0] === 0,
  (a, k, r) => k <= 0 || k <= a || r[0] * r[1] < 0,
];
/** 격자 위의 수를 모두 넣어 찾은 |x-a|=k의 실근 */
const real = (a: number, k: number) =>
  range(-48, 48)
    .map((v) => v / 2)
    .filter((v) => Math.abs(v - a) === k);
const boxes = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
  [12, 13, 14],
];

export const basics: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "product-of-two-solutions",
    format: "객관식",
    difficulty: "기본",
    title: "일차식의 절댓값이 주어진 방정식의 두 근의 곱",
    ability: "calculation",
    plan: "절댓값이 같은 두 수가 부호만 다름을 써서 일차방정식 두 개로 나눈다.",
    why: "절댓값의 뜻을 한 번 쓰고 일차방정식 두 개를 풀면 된다.",
    concepts: [1],
    pre: [ABS.absolute, ABS.opposite, ABS.linear],
    prompt: `방정식 $|@|=@$의 두 근의 곱은?`,
    args: [
      [1, -3, 5, 1],
      [2, -1, 7, 3],
      [1, 4, 2, 2],
      [2, -10, 4, 4],
      [3, 3, 12, 0],
    ] as [a: number, b: number, c: number, under: number][],
    make(a: number, b: number, c: number, under: number) {
      const [r, s] = [(c - b) / a, (-c - b) / a];
      return {
        branch: r * s > 0 ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
        slots: [line(a, b), c],
        answer: `$${r * s}$`,
        steps: [
          `절댓값이 $${c}$인 수는 $${c}$와 $${-c}$이므로 $${line(a, b)}=${c}$ 또는 $${line(a, b)}=${-c}$이다.`,
          `앞의 식에서 $x=${r}$이고, 뒤의 식에서 $x=${s}$이다.`,
          `따라서 두 근의 곱은 $${r}\\times ${wrap(s)}=${r * s}$이다.`,
        ],
        wrong: split(
          r * s,
          [
            [-r * s, "두 근의 곱의 부호를 잘못 정했다."],
            [r + s, "두 근의 곱이 아니라 합을 구했다."],
            [r, "우변이 양수인 식 하나만 풀었다."],
            [s, "우변이 음수인 식 하나만 풀었다."],
          ],
          under,
        ),
      };
    },
    check([f, c]) {
      const r = rootsOf(`|${f}|=${c}`);
      need(r.kept.length === 2);
      return res(productOf(r.kept), shown(r));
    },
  }),
  spec({
    key: "smallest-root-by-absolute-substitution",
    format: "객관식",
    difficulty: "기본",
    title: "절댓값을 한 문자로 놓고 구하는 가장 작은 실근",
    ability: "understanding",
    plan: "실수의 제곱을 절댓값의 제곱으로 바꾸어 절댓값에 대한 이차방정식을 푼다.",
    why: "치환할 문자가 바로 보이고 절댓값이 0 이상이라는 조건만 확인하면 된다.",
    concepts: [3, 4],
    pre: [ABS.absolute, ABS.sign, ABS.factor],
    prompt: `방정식 $x^2@|x|@=0$의 실근 가운데 가장 작은 것은?`,
    args: [
      [4, -1, 0],
      [5, -2, 2],
      [3, 2, 1],
      [6, -3, 3],
      [7, 4, 4],
    ] as [u: number, v: number, under: number][],
    make(u: number, v: number, under: number) {
      const [b, c] = [-u - v, u * v];
      const both = v > 0;
      return {
        branch: both ? "치환한 두 값이 모두 양수" : "치환한 값 하나를 버림",
        slots: [lead(b), sgn(c)],
        answer: `$${-u}$`,
        steps: [
          `실수 $x$에 대하여 $x^2=|x|^2$이다. $|x|=t$라 하면 $t$는 $0$ 이상이고, 주어진 방정식은 $${tri(1, b, c, "t")}=0$이다.`,
          `좌변을 인수분해하면 $(t${sgn(-v)})(t${sgn(-u)})=0$이므로 $t=${v}$ 또는 $t=${u}$이다.`,
          both
            ? `두 값은 모두 양수이므로 실근은 $${-u}$, $${-v}$, $${v}$, $${u}$이다.`
            : `$t$는 $0$ 이상이므로 $t=${v}$는 버린다. 따라서 $|x|=${u}$이고 실근은 $${-u}$, $${u}$이다.`,
          `이 가운데 가장 작은 것은 $${-u}$이다.`,
        ],
        wrong: split(
          -u,
          [
            [both ? -v : v, "치환한 다른 값에서 답을 골랐다."],
            [u, "실근 가운데 가장 큰 것을 골랐다."],
            [b, "$|x|$의 계수를 근으로 보았다."],
            [c, "상수항을 근으로 보았다."],
            [-u - 1, "인수분해할 두 수를 잘못 찾았다."],
          ],
          under,
        ),
      };
    },
    check([b, c]) {
      const r = rootsOf(`x^2${b}|x|${c}=0`);
      return res(r.kept[0], [
        r.kept[0],
        r.kept.at(-1)!,
        ...r.cast.map((z) => eq("t", mult(z, n(size(z) > 0 ? -1 : 1)))),
      ]);
    },
  }),
  spec({
    key: "linear-with-one-side-absolute",
    format: "단답형",
    difficulty: "기본",
    title: "한쪽 범위에서만 해가 나오는 일차방정식",
    ability: "understanding",
    plan: "절댓값 안의 식이 바뀌는 경계로 범위를 나누고 구한 값을 범위와 견준다.",
    why: "범위가 둘뿐이고 각 범위에서 일차방정식을 하나씩 풀면 된다.",
    concepts: [1, 2],
    pre: [ABS.absolute, ABS.sign, ABS.linear],
    prompt: `방정식 $|x@|=@$의 해를 구하시오.`,
    args: [
      [3, 2, 0],
      [-1, 3, -5],
      [5, 2, -1],
      [-2, 2, 7],
      [2, 3, -10],
    ] as [p: number, a: number, q: number][],
    make(p: number, a: number, q: number) {
      const [hi, lo] = [(q + p) / (1 - a), (p - q) / (1 + a)];
      const right = hi >= p;
      return {
        branch: right ? "경계 이상에서 해가 나옴" : "경계 미만에서 해가 나옴",
        slots: [sgn(-p), line(a, q)],
        answer: `$x=${right ? hi : lo}$`,
        steps: [
          `$x\\geq ${p}$일 때 $${line(1, -p)}=${line(a, q)}$이므로 $x=${hi}$이다. ${keep([hi], `x\\geq ${p}`, (v) => v >= p)}`,
          `$x<${p}$일 때 $${line(-1, p)}=${line(a, q)}$이므로 $x=${lo}$이다. ${keep([lo], `x<${p}`, (v) => v < p)}`,
          `따라서 해는 $x=${right ? hi : lo}$이다.`,
        ],
      };
    },
    check([s, g]) {
      const r = rootsOf(`|x${s}|=${g}`);
      need(r.kept.length === 1);
      return res(orX(r.kept), shown(r));
    },
  }),
  spec({
    key: "square-equals-absolute-linear",
    format: "단답형",
    difficulty: "기본",
    title: "제곱이 일차식의 절댓값과 같은 수",
    ability: "calculation",
    plan: "제곱이 0 이상임을 써서 절댓값 안의 식을 제곱과 그 반대 부호의 식으로 놓는다.",
    why: "범위를 나누지 않아도 되고 인수분해되는 이차방정식 두 개를 풀면 된다.",
    concepts: [3],
    pre: [ABS.absolute, ABS.opposite, ABS.factor],
    prompt: `$x^2=|@|$을 만족하는 모든 실수 $x$의 값을 구하시오.`,
    args: [
      [5, -6],
      [17, 60],
      [10, -24],
      [13, 30],
      [15, -54],
    ] as [b: number, c: number][],
    make(b: number, c: number) {
      const two = (u: number, v: number) => {
        const s = Math.sqrt(u * u - 4 * v);
        return [(-u - s) / 2, (-u + s) / 2] as const;
      };
      const [one, other] = [two(-b, -c), two(b, c)];
      const all = asc([...one, ...other]);
      return {
        branch:
          c > 0 ? "절댓값 안의 상수항이 양수" : "절댓값 안의 상수항이 음수",
        slots: [line(b, c)],
        answer: list(all),
        steps: [
          `$x^2$은 $0$ 이상이므로 절댓값이 $x^2$인 수는 $x^2$과 $-x^2$이다. 따라서 $${line(b, c)}=x^2$ 또는 $${line(b, c)}=-x^2$이다.`,
          `앞의 식을 정리한 ${byFactor(...one)}`,
          `뒤의 식을 정리한 ${byFactor(...other)}`,
          `따라서 구하는 $x$의 값은 ${list(all)}이다.`,
        ],
      };
    },
    check([g]) {
      const r = rootsOf(`x^2=|${g}|`);
      need(r.kept.length === 4 && !r.cast.length);
      return res(writeAll(r.kept), shown(r));
    },
  }),
  spec({
    key: "two-linear-absolutes-equal",
    format: "서술형",
    difficulty: "기본",
    title: "절댓값이 서로 같은 두 일차식",
    ability: "understanding",
    plan: "절댓값이 같은 두 식을 서로 같거나 부호만 다른 경우로 나눈다.",
    why: "경우가 둘로 정해지고 각 경우가 일차방정식 하나로 바뀐다.",
    concepts: [1],
    pre: [ABS.absolute, ABS.opposite, ABS.linear],
    prompt: `방정식 $|@|=|@|$의 해를 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, -1, 1, 7],
      [3, 2, 1, -10],
      [3, -4, 1, 8],
      [2, 9, 1, -3],
      [5, -4, 3, 12],
    ] as [a: number, b: number, c: number, d: number][],
    make(a: number, b: number, c: number, d: number) {
      const [f, g] = [line(a, b), line(c, d)];
      const [r, s] = [(d - b) / (a - c), (-b - d) / (a + c)];
      const at = (v: number) => Math.abs(a * v + b);
      return {
        branch: r * s > 0 ? "두 해의 부호가 같음" : "두 해의 부호가 다름",
        slots: [f, g],
        answer: x(asc([r, s])),
        steps: [
          `두 수의 절댓값이 같으면 두 수는 서로 같거나 부호만 다르다. 따라서 $${f}=${g}$ 또는 $${f}=-(${g})$이다.`,
          [
            a - c === 1
              ? `$${f}=${g}$에서 이항하여 정리하면 $x=${r}$이다.`
              : `$${f}=${g}$에서 $${line(a - c, 0)}=${d - b}$이므로 $x=${r}$이다.`,
            `두 식이 같은 경우의 일차방정식은 세웠으나 해를 잘못 구했다.`,
            `양변을 제곱한 $(${f})^2=(${g})^2$을 정리하여 이차방정식으로 풀어도 된다.`,
            `이항할 때 상수항의 부호를 바꾸지 않았다.`,
          ],
          `$${f}=-(${g})$에서 괄호를 풀면 $${f}=${line(-c, -d)}$이다.`,
          [
            `이를 정리하면 $${line(a + c, 0)}=${-b - d}$이므로 $x=${s}$이다.`,
            `두 식의 부호가 다른 경우의 일차방정식은 세웠으나 해를 잘못 구했다.`,
            `절댓값 안의 두 식이 $0$이 되는 $x$의 값으로 범위를 나누어 풀어도 된다.`,
            `괄호 앞의 부호를 상수항에는 곱하지 않았다.`,
          ],
          `$x=${r}$이면 양변의 값은 모두 $${at(r)}$이고, $x=${s}$이면 모두 $${at(s)}$이다. 따라서 해는 ${x(asc([r, s]))}이다.`,
        ],
      };
    },
    check([f, g]) {
      const r = rootsOf(`|${f}|=|${g}|`);
      need(r.kept.length === 2);
      // 두 식이 같아지는 값과 부호만 달라지는 값을 갈라 해설의 차례와 맞춘다.
      const [same, flip] = [minus(E(f), E(g)), plus(E(f), E(g))].map((h) =>
        only(r.kept.filter((z) => Math.abs(size(mapX(h, z))) < 1e-9)),
      );
      return res(orX(r.kept), eq("x", same), eq("x", flip));
    },
  }),
  spec({
    key: "absolute-of-square-minus-constant",
    format: "서술형",
    difficulty: "기본",
    title: "제곱에서 수를 뺀 식의 절댓값",
    ability: "calculation",
    plan: "절댓값을 풀어 제곱의 값을 두 가지로 정하고 실수의 제곱이 될 수 있는 것만 푼다.",
    why: "일차항이 없어 제곱의 값을 바로 얻고 제곱근만 구하면 된다.",
    concepts: [3, 5],
    pre: [ABS.absolute, ABS.opposite, ABS.squareRoot],
    prompt: `방정식 $|x^2@|=@$의 모든 실근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [10, 6],
      [5, 11],
      [17, 8],
      [3, 6],
      [20, 16],
    ] as [m: number, k: number][],
    make(m: number, k: number) {
      const [u, v] = [m + k, m - k];
      const all = [...around(0, u), ...around(0, v)]
        .map(Number)
        .sort((a, b) => a - b);
      return {
        branch: v < 0 ? "한쪽에서는 실근이 없음" : "양쪽에서 모두 실근이 나옴",
        slots: [sgn(-m), k],
        answer: list(all),
        steps: [
          `절댓값이 $${k}$인 수는 $${k}$와 $${-k}$이므로 $x^2${sgn(-m)}=${k}$ 또는 $x^2${sgn(-m)}=${-k}$이다.`,
          [
            `앞의 식에서 $x^2=${u}$이다.`,
            `좌변의 상수항을 이항했으나 제곱의 값을 잘못 계산했다.`,
            `$${tri(1, 0, -u)}=0$의 좌변을 인수분해해도 된다.`,
            `이항할 때 부호를 바꾸지 않았다.`,
          ],
          `$x$는 $${u}$의 제곱근이므로 ${x(around(0, u))}이다.`,
          [
            `뒤의 식에서 $x^2=${v}$이다.`,
            `우변이 음수인 식도 세웠으나 제곱의 값을 잘못 계산했다.`,
            `$x^2=t$라 하고 $|t${sgn(-m)}|=${k}$를 먼저 풀어도 된다.`,
            `절댓값이 $${k}$인 수로 $${k}$만 생각했다.`,
          ],
          v < 0
            ? `실수의 제곱은 음수가 될 수 없으므로 이 식을 만족하는 실수는 없다.`
            : `$x$는 $${v}$의 제곱근이므로 ${x(around(0, v))}이다.`,
          `따라서 모든 실근은 ${list(all)}이다.`,
        ],
      };
    },
    check([c, k]) {
      const r = rootsOf(`|x^2${c}|=${k}`);
      const [m, d] = [E(`0${c}`), E(k)];
      const big = r.kept.at(-1)!;
      const [u, v] = [minus(d, m), minus(minus(E("0"), d), m)];
      need(size(mul(big, big)) === size(u));
      return res(writeAll(r.kept), eq("x^2", u), eq("x^2", v));
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "quadratic-equals-linear-absolute",
    format: "객관식",
    difficulty: "응용",
    title: "이차식과 일차식의 절댓값이 같은 방정식",
    ability: "calculation",
    plan: "경계로 범위를 나누어 이차방정식 두 개를 풀고 범위에 맞지 않는 근을 버린다.",
    why: "범위마다 근이 두 개씩 나오므로 네 값을 모두 범위와 견주어야 한다.",
    concepts: [2, 3],
    pre: [ABS.absolute, ABS.sign, ABS.factor],
    prompt: `방정식 $@=|x@|$의 모든 실근의 곱은?`,
    args: [
      [-8, 9, -1, 1, 8, 2, 5, 3],
      [-2, -2, 4, 1, 2, -2, 3, 1],
      [2, -5, -1, -3, 2, -4, 1, 2],
      [-4, -2, 2, 0, 5, -1, 4, 0],
      [6, -3, -3, -6, 1, -7, 0, 4],
    ] as [
      b: number,
      e: number,
      c: number,
      h1: number,
      h2: number,
      l1: number,
      l2: number,
      under: number,
    ][],
    make(
      b: number,
      e: number,
      c: number,
      h1: number,
      h2: number,
      l1: number,
      l2: number,
      under: number,
    ) {
      const q = tri(1, b, e);
      const all = [
        ...[l1, l2].filter((v) => v < c),
        ...[h1, h2].filter((v) => v >= c),
      ];
      const w = times(all);
      return {
        branch:
          all.filter((v) => v < c).length === 1
            ? "범위마다 근이 하나씩 남음"
            : "한 범위의 근만 남음",
        slots: [q, sgn(-c)],
        answer: `$${w}$`,
        steps: [
          `$x\\geq ${c}$일 때 $${q}=${line(1, -c)}$이다. 정리한 ${byFactor(h1, h2)} ${keep([h1, h2], `x\\geq ${c}`, (v) => v >= c)}`,
          `$x<${c}$일 때 $${q}=${line(-1, c)}$이다. 정리한 ${byFactor(l1, l2)} ${keep([l1, l2], `x<${c}`, (v) => v < c)}`,
          `따라서 모든 실근은 ${list(asc(all))}이고, 그 곱은 $${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [h1 * h2, "경계 이상인 범위의 식만 풀고 근을 견주지 않았다."],
            [l1 * l2, "경계 미만인 범위의 식만 풀고 근을 견주지 않았다."],
            [all[0] + all[1], "실근의 곱이 아니라 합을 구했다."],
            [-w, "실근의 곱의 부호를 잘못 정했다."],
            [w + 1, "이항하여 정리할 때 상수항을 잘못 계산했다."],
          ],
          under,
        ),
      };
    },
    check([q, s]) {
      const r = rootsOf(`${q}=|x${s}|`);
      need(r.kept.length === 2 && r.cast.length === 2);
      return res(productOf(r.kept), shown(r));
    },
  }),
  spec({
    key: "claims-on-absolute-equation",
    format: "객관식",
    difficulty: "응용",
    title: "우변의 부호와 두 실근에 대한 명제",
    ability: "reasoning",
    plan: "두 실근을 경계와 거리로 나타내어 명제를 확인하고 거짓이면 반례를 든다.",
    why: "우변의 부호에 따라 실근의 개수가 달라짐을 알고 두 상수의 크기까지 견주어야 한다.",
    concepts: [1, 5],
    pre: [ABS.absolute, ABS.distance, ABS.opposite],
    prompt: boxes.map(
      (keys) =>
        `두 실수 $a$, $k$에 대하여 $x$에 대한 방정식 $|x-a|=k$를 생각할 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
    ),
    args: [[0], [1], [2], [3], [4]] as [form: number][],
    make(form: number) {
      const three = boxes[form].map((k) => claims[k]);
      const ok = three.map((c) => c[1]);
      const { answer, wrong } = boxed(
        ok,
        three.map((c) => c[3]) as [string, string, string],
      );
      return {
        branch:
          ok.filter(Boolean).length === 1
            ? "거짓인 명제 둘에 반례를 듦"
            : "참인 명제 둘을 보임",
        form,
        slots: [],
        answer,
        steps: [
          ...three.map(
            (c, i) =>
              `${"ㄱㄴㄷ"[i]}. ${c[2]} ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check(_, form) {
      const all = range(-12, 12).flatMap((a) =>
        range(-12, 12).map((k) => [a / 2, k / 2] as const),
      );
      return res(
        boxes[form]
          .flatMap((k, i) =>
            all.every(([a, b]) => holds[k](a, b, real(a, b)))
              ? ["ㄱㄴㄷ"[i]]
              : [],
          )
          .join(", "),
      );
    },
  }),
  spec({
    key: "sum-of-two-absolutes",
    format: "단답형",
    difficulty: "응용",
    title: "두 절댓값의 합이 주어진 일차방정식",
    ability: "reasoning",
    plan: "두 경계로 수를 세 범위로 나누고 각 범위에서 절댓값 기호를 없앤다.",
    why: "경계가 둘이어서 세 범위를 살펴야 하고 가운데 범위에서는 등식이 성립하지 않는다.",
    concepts: [1, 2],
    pre: [ABS.absolute, ABS.sign, ABS.linear],
    prompt: `방정식 $|x@|+|x@|=@$의 해를 모두 구하시오.`,
    args: [
      [1, 4, 7],
      [-2, 3, 9],
      [-5, -1, 8],
      [2, 8, 10],
      [-1, 6, 11],
    ] as [p: number, q: number, k: number][],
    make(p: number, q: number, k: number) {
      const [lo, hi] = [(p + q - k) / 2, (p + q + k) / 2];
      return {
        branch: p * q > 0 ? "두 경계의 부호가 같음" : "두 경계의 부호가 다름",
        slots: [sgn(-p), sgn(-q), k],
        answer: x([lo, hi]),
        steps: [
          `$x<${p}$일 때 두 식은 모두 음수이므로 $(${line(-1, p)})+(${line(-1, q)})=${k}$에서 $x=${lo}$이고, 이 값은 $x<${p}$를 만족한다.`,
          `$${p}\\leq x<${q}$일 때 $(${line(1, -p)})+(${line(-1, q)})=${q - p}$이므로 좌변은 $${k}$가 될 수 없다.`,
          `$x\\geq ${q}$일 때 두 식은 모두 $0$ 이상이므로 $(${line(1, -p)})+(${line(1, -q)})=${k}$에서 $x=${hi}$이고, 이 값은 $x\\geq ${q}$를 만족한다.`,
          `따라서 해는 ${x([lo, hi])}이다.`,
        ],
      };
    },
    check([s, t, k]) {
      const r = rootsOf(`|x${s}|+|x${t}|=${k}`);
      need(r.kept.length === 2 && !r.many);
      const [u, v] = [E(`0${s}`), E(`0${t}`)];
      return res(orX(r.kept), [...shown(r), n(Math.abs(size(minus(u, v))))]);
    },
  }),
  spec({
    key: "shifted-square-substitution",
    format: "단답형",
    difficulty: "응용",
    title: "일차식의 제곱과 절댓값이 함께 있는 방정식",
    ability: "calculation",
    plan: "일차식의 절댓값을 한 문자로 놓아 이차방정식을 풀고 일차식의 값으로 되돌린다.",
    why: "치환한 값의 부호를 확인하고 남은 값마다 일차방정식 두 개를 풀어야 한다.",
    concepts: [3, 4],
    pre: [ABS.absolute, ABS.sign, ABS.factor],
    prompt: `방정식 $(x@)^2@|x@|@=0$의 모든 실근의 곱을 구하시오.`,
    args: [
      [1, 3, -2],
      [2, 5, -1],
      [-3, 2, 1],
      [-1, 4, -3],
      [4, 3, 1],
    ] as [p: number, u: number, v: number][],
    make(p: number, u: number, v: number) {
      const [b, c] = [-u - v, u * v];
      const good = [v, u].filter((t) => t > 0);
      const all = asc(good.flatMap((t) => [p - t, p + t]));
      const inner = `x${sgn(-p)}`;
      return {
        branch: v > 0 ? "치환한 두 값이 모두 양수" : "치환한 값 하나를 버림",
        slots: [sgn(-p), lead(b), sgn(-p), sgn(c)],
        answer: `$${times(all)}$`,
        steps: [
          `$|${inner}|=t$라 하면 $t$는 $0$ 이상이고 $(${inner})^2=t^2$이므로 $${tri(1, b, c, "t")}=0$이다.`,
          `좌변을 인수분해하면 $(t${sgn(-v)})(t${sgn(-u)})=0$이므로 $t=${v}$ 또는 $t=${u}$이다.${v < 0 ? ` $t$는 $0$ 이상이므로 $t=${v}$는 버린다.` : ""}`,
          ...good.map(
            (t) =>
              `$|${inner}|=${t}$에서 $${inner}=${-t}$ 또는 $${inner}=${t}$이므로 ${x([p - t, p + t])}이다.`,
          ),
          `따라서 모든 실근의 곱은 $${all.map((r, i) => (i ? wrap(r) : r)).join("\\times ")}=${times(all)}$이다.`,
        ],
      };
    },
    check([s, b, t, c]) {
      alike(s, t);
      const r = rootsOf(`(x${s})^2${b}|x${t}|${c}=0`);
      return res(
        productOf(r.kept),
        r.kept.map((z) => eq("x", z)),
      );
    },
  }),
  spec({
    key: "x-times-absolute-x",
    format: "서술형",
    difficulty: "응용",
    title: "미지수와 그 절댓값의 곱이 있는 방정식",
    ability: "reasoning",
    plan: "미지수의 부호로 범위를 나누어 이차항의 부호가 다른 두 이차방정식을 푼다.",
    why: "범위에 따라 이차항의 부호가 바뀌고 무리수인 근의 부호까지 정하여 범위와 견주어야 한다.",
    concepts: [2, 3],
    pre: [ABS.absolute, ABS.sign, ABS.factor, ABS.completing],
    prompt: `방정식 $x|x|@x@=0$의 모든 실근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-6, 8],
      [-8, -9],
      [6, 7],
      [-10, 16],
      [10, -11],
    ] as [b: number, e: number][],
    make(b: number, e: number) {
      const [hi, lo] = [
        halfRoots(b, e, "x\\geq 0", (v) => v >= 0),
        halfRoots(-b, -e, "x<0", (v) => v < 0),
      ];
      const all = [...lo.good, ...hi.good];
      return {
        branch: `실근이 ${["", "한", "두", "세"][all.length]} 개`,
        slots: [sgn(b), sgn(e)],
        answer: list(all),
        steps: [
          `$x\\geq 0$일 때 $|x|=x$이므로 주어진 방정식은 $${tri(1, b, e)}=0$이다.`,
          [
            hi.solved,
            `$x\\geq 0$일 때의 이차방정식은 세웠으나 근을 바르게 구하지 못했다.`,
            `근의 공식으로 두 근을 구해도 된다.`,
            hi.slip,
          ],
          hi.said,
          `$x<0$일 때 $|x|=-x$이므로 $${tri(-1, b, e)}=0$이고, 양변에 $-1$을 곱하면 $${tri(1, -b, -e)}=0$이다.`,
          [
            lo.solved,
            `$x<0$일 때 이차항의 부호가 바뀐 식은 세웠으나 근을 바르게 구하지 못했다.`,
            `$x=-t$라 하고 양수 $t$에 대한 방정식으로 바꾸어도 된다.`,
            `$x<0$일 때에도 $x|x|$를 $x^2$으로 바꾸었다.`,
          ],
          `${lo.said} 따라서 ${all.length > 1 ? "모든 실근은" : "실근은"} ${list(all)}${all.length > 1 ? "이다." : " 하나이다."}`,
        ],
      };
    },
    check([b, e]) {
      const text = `x|x|${b}x${e}=0`;
      const r = rootsOf(text);
      const [hi, lo] = ["x^2", "-x^2"].map((s) => {
        const f = E(`${s}${b}x${e}`);
        return [...r.kept, ...r.cast].filter(
          (z) => Math.abs(size(mapX(f, z))) < 1e-9,
        );
      });
      need(hi.length === 2 && lo.length === 2 && !!readAbs(text));
      return res(
        writeAll(r.kept),
        hi.map((z) => eq("x", z)),
        lo.map((z) => eq("x", z)),
      );
    },
  }),
  spec({
    key: "absolute-of-quadratic-by-completing-square",
    format: "서술형",
    difficulty: "응용",
    title: "일차항이 있는 이차식의 절댓값이 주어진 방정식",
    ability: "calculation",
    plan: "이차방정식 두 개를 완전제곱식으로 고쳐 우변의 부호로 실근이 있는지 가른다.",
    why: "두 이차방정식을 같은 완전제곱식으로 고치고 우변이 음수인 경우를 버려야 한다.",
    concepts: [3, 5],
    pre: [ABS.absolute, ABS.opposite, ABS.completing],
    prompt: `방정식 $|@|=@$의 모든 실근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 0, 3],
      [2, 1, 6],
      [-3, 7, 14],
      [1, -4, 4],
      [-2, -3, 5],
    ] as [h: number, c: number, k: number][],
    make(h: number, c: number, k: number) {
      const q = tri(1, -2 * h, c);
      const m = h * h - c;
      const [u, v] = [m + k, m - k];
      const all = [...around(h, u), ...around(h, v)];
      const sorted = all.every((t) => /^-?\d+$/.test(t))
        ? asc(all.map(Number))
        : [all[0], ...around(h, v), all[1]];
      const shift = `${c ? "상수항을 이항하고 " : ""}양변에 $${h * h}$를 더하면`;
      return {
        branch: v < 0 ? "한쪽에서는 실근이 없음" : "네 실근이 모두 나옴",
        slots: [q, k],
        answer: list(sorted),
        steps: [
          `절댓값이 $${k}$인 수는 $${k}$와 $${-k}$이므로 $${q}=${k}$ 또는 $${q}=${-k}$이다.`,
          [
            `앞의 식에서 ${shift} $${squareOf(h)}=${u}$이다.`,
            `좌변은 완전제곱식으로 고쳤으나 우변의 값을 잘못 계산했다.`,
            `우변을 $0$으로 만든 뒤 근의 공식으로 두 근을 구해도 된다.`,
            `좌변에만 $${h * h}$를 더했다.`,
          ],
          `따라서 ${x(around(h, u))}이다.`,
          [
            `뒤의 식에서 같은 방법으로 $${squareOf(h)}=${v}$이다.`,
            `우변이 $${-k}$인 식도 세웠으나 완전제곱식으로 고칠 때 우변의 값을 잘못 계산했다.`,
            `근의 공식으로 두 근을 직접 구하여 실수인지 확인해도 된다.`,
            `우변이 $${-k}$인 경우를 빠뜨렸다.`,
          ],
          v < 0
            ? `실수의 제곱은 음수가 될 수 없으므로 이때 실근은 없다.`
            : `따라서 ${x(around(h, v))}이다.`,
          `그러므로 모든 실근은 ${list(sorted)}이다.`,
        ],
      };
    },
    check([q, k]) {
      const r = rootsOf(`|${q}|=${k}`);
      // 두 이차식의 최솟값을 대칭인 두 근의 가운데 값에서 구한다.
      const mid = mult(plus(r.kept[0], r.kept.at(-1)!), n(1, 2));
      const low = mapX(E(q), mid);
      const top = val(minus(E(k), low));
      const under = val(minus(minus(E("0"), E(k)), low));
      const h = size(mid);
      const name = `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^2`;
      return res(writeAll(r.kept), eq(name, rat(top)), eq(name, rat(under)));
    },
  }),
];
