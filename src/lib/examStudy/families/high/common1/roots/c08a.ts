/** HC10208 이차방정식의 판별식 — 기본, 응용, 심화하. 근과 계수의 관계와 이차부등식은 뒤 차시로 미룬다. */
import {
  E,
  cells,
  coef,
  eq,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  put,
  q,
  range,
  rat,
  res,
  scale,
  solve,
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { boxed, list, split } from "../kit";
import { bothRoots, quadRoots } from "../equations/check";
import { factored, surd } from "../equations/kit";
import {
  X,
  discOf,
  having,
  kindName,
  kindOf,
  quarter,
  signOf,
  text,
  zeroOf,
} from "./check";
import {
  KINDS,
  PRE,
  QUARTER,
  add,
  disc,
  discOfText,
  discText,
  head,
  kindText,
  lead,
  nameD,
  over,
  signText,
  sumText,
  tri,
} from "./kit";

type Tri = readonly [a: number, b: number, c: number];
const eqn = ([a, b, c]: Tri) => `${tri(a, b, c)}=0`;
const D = (f: Sum) => eq("D", discOf(f));
const D4 = (f: Sum) => eq(QUARTER, quarter(discOf(f)));

/* ── 판별식에 대한 명제 ── ax^2+bx+c=0, a b c는 실수이고 a는 0이 아니다. */
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "$ac$가 음수이면 이 방정식은 서로 다른 두 실근을 갖는다.",
    true,
    "$b^2$은 $0$ 이상이고 $-4ac$는 양수이므로 $D=b^2-4ac$는 양수이다.",
    "$ac$의 부호가 판별식의 부호를 정하는 까닭을 살피지 않았다.",
  ],
  [
    "이 방정식이 서로 다른 두 실근을 가지면 $ac$는 음수이다.",
    false,
    "$a=1$, $b=3$, $c=1$이면 $D=5$로 양수이지만 $ac=1$이다.",
    "참인 명제를 거꾸로 읽어도 참이라고 보았다.",
  ],
  [
    "$b=a+c$이면 이 방정식은 실근을 갖는다.",
    true,
    "$D=(a+c)^2-4ac=(a-c)^2$이고, 실수의 제곱은 $0$ 이상이다.",
    "주어진 관계를 판별식에 대입하지 않았다.",
  ],
  [
    "이 방정식이 허근을 가지면 이차방정식 $cx^2+bx+a=0$도 허근을 갖는다.",
    true,
    "허근을 가지면 $D<0$이므로 $4ac>b^2$이고, $b^2$은 $0$ 이상이므로 $ac>0$이다. 따라서 $c$는 $0$이 아니어서 뒤의 식도 이차방정식이고, 두 방정식의 판별식은 모두 $b^2-4ac$로 같다.",
    "두 방정식의 판별식이 같음을 놓쳤다.",
  ],
  [
    "이 방정식이 허근을 가지면 이차방정식 $ax^2+2bx+c=0$도 허근을 갖는다.",
    false,
    "$a=1$, $b=1$, $c=1$이면 처음 방정식의 판별식은 $-3$이지만 뒤의 방정식은 $(x+1)^2=0$으로 중근을 갖는다.",
    "일차항의 계수가 바뀌면 판별식도 바뀐다는 점을 놓쳤다.",
  ],
  [
    "이 방정식이 서로 다른 두 실근을 가지면 이차방정식 $ax^2+2bx+c=0$도 서로 다른 두 실근을 갖는다.",
    true,
    "뒤의 방정식의 판별식을 $4$로 나눈 값은 $b^2-ac$이다. $ac$가 양수이면 $b^2>4ac>ac$이고, $ac$가 음수이면 $b^2-ac$는 양수이다. $ac=0$이면 $D=b^2$이 양수이므로 $b^2-ac=b^2$도 양수이다.",
    "$ac$의 부호에 따라 나누어 살피지 않았다.",
  ],
  [
    "이 방정식이 허근을 가지면 $ac$는 양수이다.",
    true,
    "허근을 가지면 $D<0$이므로 $4ac>b^2$이고, $b^2$은 $0$ 이상이므로 $ac>0$이다.",
    "실수의 제곱이 $0$ 이상임을 쓰지 않았다.",
  ],
  [
    "이 방정식이 서로 다른 두 실근을 가지면 이차방정식 $ax^2+bx-c=0$도 실근을 갖는다.",
    false,
    "$a=1$, $b=1$, $c=-1$이면 $D=5$로 양수이지만 $x^2+x+1=0$의 판별식은 $-3$이다.",
    "상수항의 부호를 바꾸어도 근의 종류가 같다고 보았다.",
  ],
  [
    "이 방정식이 중근을 가지면 이차방정식 $ax^2+bx+a+c=0$은 허근을 갖는다.",
    true,
    "$b^2-4ac=0$이므로 뒤의 방정식의 판별식은 $b^2-4a(a+c)=-4a^2$이고, $a$가 $0$이 아니므로 이 값은 음수이다.",
    "상수항이 바뀐 만큼 판별식이 줄어드는 것을 계산하지 않았다.",
  ],
  [
    "이 방정식이 중근을 가지면 이차방정식 $ax^2+2bx+c=0$은 서로 다른 두 실근을 갖는다.",
    false,
    "$a=1$, $b=0$, $c=0$이면 두 방정식은 모두 $x^2=0$으로 중근을 갖는다.",
    "$b=0$인 경우를 살피지 않았다.",
  ],
  [
    "이 방정식의 판별식의 값이 $0$이면 근은 $x=0$이다.",
    false,
    "$a=1$, $b=-2$, $c=1$이면 $D=0$이지만 $(x-1)^2=0$에서 근은 $x=1$이다.",
    "판별식의 값을 근으로 보았다.",
  ],
  [
    "$b=0$이면 이 방정식은 중근을 갖는다.",
    false,
    "$a=1$, $b=0$, $c=-1$이면 $x^2=1$이므로 서로 다른 두 실근 $-1$, $1$을 갖는다.",
    "일차항이 없으면 판별식이 $0$이라고 보았다.",
  ],
  [
    "$a$, $b$, $c$가 모두 양수이면 이 방정식은 실근을 갖는다.",
    false,
    "$a=1$, $b=1$, $c=1$이면 $D=-3$이므로 허근을 갖는다.",
    "계수의 부호만 보고 근의 종류를 정했다.",
  ],
  [
    "이 방정식이 실근을 가지면 이차방정식 $ax^2+bx+c+1=0$도 실근을 갖는다.",
    false,
    "$a=1$, $b=2$, $c=1$이면 $D=0$이지만 $x^2+2x+2=0$의 판별식은 $-4$이다.",
    "상수항이 커지면 판별식도 달라진다는 점을 놓쳤다.",
  ],
  [
    "$c=0$이면 이 방정식은 실근을 갖는다.",
    true,
    "$D=b^2$이고, 실수의 제곱은 $0$ 이상이다.",
    "주어진 조건을 판별식에 대입하지 않았다.",
  ],
];
const kind = (a: number, b: number, c: number) =>
  Math.sign((b * b) / (4 * a * a) - c / a);
const holds: readonly ((a: number, b: number, c: number) => boolean)[] = [
  (a, b, c) => a * c >= 0 || kind(a, b, c) > 0,
  (a, b, c) => kind(a, b, c) <= 0 || a * c < 0,
  (a, b, c) => b !== a + c || kind(a, b, c) >= 0,
  (a, b, c) => kind(a, b, c) >= 0 || (!!c && kind(c, b, a) < 0),
  (a, b, c) => kind(a, b, c) >= 0 || kind(a, 2 * b, c) < 0,
  (a, b, c) => kind(a, b, c) <= 0 || kind(a, 2 * b, c) > 0,
  (a, b, c) => kind(a, b, c) >= 0 || a * c > 0,
  (a, b, c) => kind(a, b, c) <= 0 || kind(a, b, -c) >= 0,
  (a, b, c) => kind(a, b, c) !== 0 || kind(a, b, a + c) < 0,
  (a, b, c) => kind(a, b, c) !== 0 || kind(a, 2 * b, c) > 0,
  (a, b, c) => kind(a, b, c) !== 0 || b === 0,
  (a, b, c) => b !== 0 || kind(a, b, c) === 0,
  (a, b, c) => a <= 0 || b <= 0 || c <= 0 || kind(a, b, c) >= 0,
  (a, b, c) => kind(a, b, c) < 0 || kind(a, b, c + 1) >= 0,
  (a, b, c) => c !== 0 || kind(a, b, c) >= 0,
];
/** 다섯 문항에 서로 다른 명제 열다섯 개를 나누어 정답의 자리가 흩어지게 한다. */
const boxes = [
  [0, 11, 7],
  [1, 2, 10],
  [12, 4, 6],
  [14, 3, 9],
  [8, 13, 5],
];

export const basics: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "same-kind-of-roots-as-given",
    format: "객관식",
    difficulty: "기본",
    title: "주어진 방정식과 근의 종류가 같은 이차방정식",
    ability: "understanding",
    plan: "주어진 방정식과 보기의 판별식의 부호를 각각 구하여 견준다.",
    why: "판별식의 값을 구하고 부호만 견주면 된다.",
    concepts: [1, 2],
    pre: [PRE.formula, PRE.kinds],
    prompt: `다음 이차방정식 가운데 $@=0$과 근의 종류가 같은 것은? (단, 근의 종류는 서로 다른 두 실근, 중근, 서로 다른 두 허근으로 나눈다.)`,
    args: [
      [
        [
          [1, -3, 1],
          [2, 5, 1],
          [1, 2, 3],
          [1, -6, 9],
          [3, -2, 1],
          [4, 4, 1],
        ],
      ],
      [
        [
          [1, 2, 5],
          [3, -4, 2],
          [1, 4, -1],
          [2, -5, 3],
          [1, -8, 16],
          [1, -7, 2],
        ],
      ],
      [
        [
          [4, -12, 9],
          [1, 10, 25],
          [1, 5, 9],
          [1, -10, -25],
          [2, 4, 3],
          [3, 6, 2],
        ],
      ],
      [
        [
          [2, -1, -4],
          [1, -4, 2],
          [1, 1, 1],
          [9, -6, 1],
          [5, 3, 1],
          [1, 12, 36],
        ],
      ],
      [
        [
          [5, 2, 1],
          [1, -1, 2],
          [2, 7, 6],
          [4, -4, 1],
          [1, 3, -5],
          [1, -1, -3],
        ],
      ],
    ] as [rows: Tri[]][],
    make(rows: Tri[]) {
      const [given, right, ...rest] = rows;
      const d = disc(...given);
      return {
        branch: kindText(d),
        slots: [tri(...given)],
        answer: `$${eqn(right)}$`,
        steps: [
          `이차방정식 ${discOfText(tri(...given))} $${discText(...given)}$이므로 ${kindText(d)}을 갖는다.`,
          `보기의 이차방정식의 판별식의 값을 각각 구하면 ${[right, ...rest].map((r) => `$${eqn(r)}$에서 $${disc(...r)}$`).join(", ")}이다.`,
          `이 가운데 ${kindText(d)}을 갖는 것은 판별식의 값이 ${signText(d)}인 $${eqn(right)}$이다.`,
        ],
        wrong: rest.map((r) => [
          `$${eqn(r)}$`,
          `판별식의 값이 $${disc(...r)}$이어서 ${kindText(disc(...r))}을 갖는 방정식을 골랐다.`,
        ]),
      };
    },
    check([f], _, choices) {
      const g = E(f);
      const left = (c: string) => E(c.replace(/\$/g, "").replace(/=0$/, ""));
      const hit = only(choices.filter((c) => kindOf(left(c)) === kindOf(g)));
      return res(hit, [g, D(g), discOf(left(hit))]);
    },
  }),
  spec({
    key: "classify-three-with-surd-coefficients",
    format: "객관식",
    difficulty: "기본",
    title: "계수가 무리수인 것이 섞인 세 이차방정식의 근의 판별",
    ability: "calculation",
    plan: "세 이차방정식의 판별식을 계산하고 부호가 조건에 맞는 것을 모두 고른다.",
    why: "무리수인 계수를 제곱하는 계산만 주의하면 판별식을 그대로 쓸 수 있다.",
    concepts: [1, 2],
    pre: [PRE.kinds, "m3-01-01-c8"],
    prompt: [2, 0].map(
      (k) =>
        `<보기>의 이차방정식 가운데 ${KINDS[k]}을 갖는 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@=0$\nㄴ. $@=0$\nㄷ. $@=0$`,
    ),
    args: [
      [
        0,
        [
          [1, -2, 3, 2],
          [2, 3, 1, 2],
          [3, -5, 1, 1],
        ],
      ],
      [
        1,
        [
          [1, 1, 1, 1],
          [1, -2, 5, 6],
          [2, -7, 1, 3],
        ],
      ],
      [
        0,
        [
          [1, 2, 2, 2],
          [1, -3, 1, -2],
          [2, -1, 1, 1],
        ],
      ],
      [
        1,
        [
          [3, 2, 5, 1],
          [1, -6, 1, 9],
          [5, -3, 1, 1],
        ],
      ],
      [
        0,
        [
          [2, -4, 1, 1],
          [1, -2, 7, 5],
          [3, 1, 1, -1],
        ],
      ],
    ] as [form: number, rows: [a: number, k: number, m: number, c: number][]][],
    make(form: number, rows: [number, number, number, number][]) {
      const ds = rows.map(([a, k, m, c]) => k * k * m - 4 * a * c);
      const want = form ? -1 : 1;
      const fs = rows.map(([a, k, m, c]) => {
        const b = surd([k, m]).replace(/^(-?)1$/, "$1");
        return `${head(a)}x^2${b.startsWith("-") ? b : `+${b}`}x${sgn(c)}`;
      });
      const { answer, wrong } = boxed(
        ds.map((d) => Math.sign(d) === want),
        ds.map((d) =>
          Math.sign(d) === want
            ? `판별식의 값이 $${d}$인 방정식을 빠뜨렸다.`
            : `판별식의 값이 $${d}$인 방정식을 골랐다.`,
        ) as [string, string, string],
      );
      return {
        branch: form ? "허근을 갖는 것을 고름" : "실근을 갖는 것을 고름",
        form,
        slots: fs,
        answer,
        steps: [
          ...rows.map(([a, k, m, c], i) => {
            const b = surd([k, m]);
            const text = m > 1 || k < 0 ? `(${b})` : b;
            return `${"ㄱㄴㄷ"[i]}. ${i ? `같은 방법으로 $${fs[i]}=0$에서` : discOfText(fs[i])} $D=${text}^2-4\\times ${a}\\times ${wrap(c)}=${ds[i]}$이므로 ${kindText(ds[i])}을 갖는다.`;
          }),
          `따라서 구하는 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check(slots, form) {
      const fs = slots.map(E);
      const want = form ? -1 : 1;
      return res(
        fs
          .flatMap((f, i) =>
            signOf(val(discOf(f))) === want ? ["ㄱㄴㄷ"[i]] : [],
          )
          .join(", "),
        fs.flatMap((f) => [f, D(f)]),
      );
    },
  }),
  spec({
    key: "constant-plus-double-root",
    format: "단답형",
    difficulty: "기본",
    title: "중근을 갖게 하는 상수와 그 중근",
    ability: "calculation",
    plan: "판별식을 0으로 두어 상수를 정하고 완전제곱식으로 고쳐 중근을 찾는다.",
    why: "판별식의 조건 하나로 상수를 정한 뒤 방정식을 풀면 된다.",
    concepts: [1, 2],
    pre: [PRE.double, PRE.linear],
    prompt: `이차방정식 $@+k=0$이 중근 $\\alpha$를 가질 때, $k+\\alpha$의 값을 구하시오. (단, $k$는 상수이다.)`,
    args: [
      [1, 3],
      [2, -2],
      [1, -5],
      [3, 1],
      [4, -1],
    ] as [a: number, r: number][],
    make(a: number, r: number) {
      const [b, k] = [-2 * a * r, a * r * r];
      return {
        branch: a === 1 ? "이차항의 계수가 1" : "이차항의 계수가 1이 아님",
        slots: [tri(a, b, 0)],
        answer: `$${k + r}$`,
        steps: [
          `${nameD} $D=${wrap(b)}^2-4\\times ${a}\\times k=0$이어야 하므로 $${4 * a}k=${b * b}$에서 $k=${k}$이다.`,
          `이때 주어진 방정식은 $${tri(a, b, k)}=0$, 곧 $${head(a)}${factored(r, r)}=0$이므로 중근은 $\\alpha=${r}$이다.`,
          `따라서 $k+\\alpha=${k}+${wrap(r)}=${k + r}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = plus(E(s), E("k"));
      const k = zeroOf(discOf(f));
      const [z, w] = quadRoots(put(f, "k", rat(k)));
      need(isNil(minus(z, w)));
      return res(plus(rat(k), z), [eq("k", k), eq("\\alpha", z)]);
    },
  }),
  spec({
    key: "count-natural-constants-by-kind",
    format: "단답형",
    difficulty: "기본",
    title: "근의 종류에 따른 자연수인 상수항의 개수",
    ability: "understanding",
    plan: "판별식의 부호를 상수항에 대한 일차부등식으로 옮기고 자연수를 센다.",
    why: "판별식의 부호를 정하고 일차부등식의 자연수인 해를 세면 된다.",
    concepts: [2],
    pre: [PRE.kinds, PRE.inequality, PRE.naturals],
    prompt: [
      `이차방정식 $@+k=0$이 실근을 갖도록 하는 자연수 $k$의 개수를 구하시오.`,
      `이차방정식 $@+k=0$이 허근을 갖도록 하는 $@$ 이하의 자연수 $k$의 개수를 구하시오.`,
    ],
    args: [
      [0, 1, 7, 0],
      [1, 1, -6, 20],
      [0, 2, -8, 0],
      [1, 3, 10, 15],
      [0, 1, -9, 0],
    ] as [form: number, a: number, b: number, N: number][],
    make(form: number, a: number, b: number, N: number) {
      const far = Math.floor((b * b) / (4 * a));
      const edge = over(b * b, 4 * a);
      const v = form ? N - far : far;
      return {
        branch: form ? "허근을 가질 조건" : "실근을 가질 조건",
        form,
        slots: form ? [tri(a, b, 0), N] : [tri(a, b, 0)],
        answer: `$${v}$`,
        steps: [
          `이차방정식 ${discOfText(`${tri(a, b, 0)}+k`)} $D=${wrap(b)}^2-4\\times ${a}\\times k=${b * b}-${4 * a}k$이다.`,
          form
            ? `허근을 가지려면 $D<0$이어야 하므로 $k>${edge}$이다.`
            : `실근을 가지려면 $D\\ge 0$이어야 하므로 $k\\le ${edge}$이다.`,
          form
            ? `$${N}$ 이하의 자연수 가운데 이를 만족하는 것은 $${far + 1}$부터 $${N}$까지이므로 그 개수는 $${v}$이다.`
            : `이를 만족하는 자연수는 $1$부터 $${far}$까지이므로 그 개수는 $${v}$이다.`,
        ],
      };
    },
    check([s, t], form) {
      const f = plus(E(s), E("k"));
      const hit = having(
        f,
        (k) => (form ? k < 0 : k >= 0),
        1,
        form ? int(t) : 80,
      );
      return res(hit.length, [f, D(f), rat(zeroOf(discOf(f)))]);
    },
  }),
  spec({
    key: "rearrange-then-classify",
    format: "서술형",
    difficulty: "기본",
    title: "식을 정리하여 근을 판별하기",
    ability: "calculation",
    plan: "모든 항을 좌변으로 옮겨 정리한 뒤 판별식의 부호를 확인한다.",
    why: "전개와 이항을 정확히 한 뒤 판별식을 한 번 계산하면 된다.",
    concepts: [1, 2],
    pre: [PRE.expand, PRE.quadratic, PRE.kinds],
    prompt: `이차방정식 $@=@$의 근을 판별하고, 그 과정을 서술하시오.`,
    args: [
      [1, 1, 3, 2, -1],
      [2, -1, 2, 1, 1],
      [1, -2, 5, -3, -19],
      [3, 1, -1, 2, -4],
      [1, 4, -3, -4, -6],
    ] as [s: number, p: number, t: number, m: number, c: number][],
    make(s: number, p: number, t: number, m: number, c: number) {
      const L = [s, s * t + p, p * t] as const;
      const N = [s, L[1] - m, L[2] - c] as const;
      const d = disc(...N);
      return {
        branch: kindText(d),
        slots: [`(${P.coef([s, p]).tex})(x${sgn(t)})`, P.coef([m, c]).tex],
        answer: `${kindText(d)}을 갖는다.`,
        steps: [
          `좌변을 전개하면 $${tri(...L)}=${P.coef([m, c]).tex}$이다.`,
          [
            `우변의 항을 모두 좌변으로 이항하여 정리하면 $${tri(...N)}=0$이다.`,
            `좌변은 바르게 전개했으나 항을 모아 정리할 때 계수를 잘못 계산했다.`,
            `양변에서 우변의 식을 뺀다고 보아 같은 식을 얻어도 된다.`,
            `이항할 때 부호를 바꾸지 않았다.`,
          ],
          [
            `${nameD} $${discText(...N)}$이다.`,
            `판별식에 계수는 바르게 넣었으나 값을 잘못 계산했다.`,
            `완전제곱식으로 고친 뒤 우변의 부호를 살펴도 된다.`,
            `상수항의 부호를 빠뜨리고 판별식을 계산했다.`,
          ],
          `판별식의 값이 ${signText(d)}이다.`,
          `따라서 주어진 이차방정식은 ${kindText(d)}을 갖는다.`,
        ],
      };
    },
    check([l, r]) {
      const f = minus(E(l), E(r));
      return res(`${kindName(kindOf(f))}을 갖는다.`, f, D(f));
    },
  }),
  spec({
    key: "three-cases-of-constant",
    format: "서술형",
    difficulty: "기본",
    title: "우변의 상수에 따라 달라지는 근의 종류",
    ability: "understanding",
    plan: "판별식을 문자에 대한 일차식으로 나타내고 양수, 0, 음수인 경우로 나눈다.",
    why: "판별식의 부호를 세 경우로 나누어 일차부등식과 일차방정식을 풀면 된다.",
    concepts: [2, 3],
    pre: [PRE.kinds, PRE.inequality, PRE.linear],
    prompt: `이차방정식 $@=k$가 서로 다른 두 실근, 중근, 서로 다른 두 허근을 갖도록 하는 실수 $k$의 값 또는 범위를 각각 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -4, 1],
      [2, 4, 5],
      [1, 6, 2],
      [-1, 2, 3],
      [-2, -4, 1],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const w = disc(a, b, c);
      const k = -w / (4 * a);
      const [more, less] = a > 0 ? [">", "<"] : ["<", ">"];
      const d = P.coef([4 * a, w], "k").tex;
      return {
        branch: a > 0 ? "k의 계수가 양수" : "k의 계수가 음수",
        slots: [tri(a, b, c)],
        answer: `서로 다른 두 실근 $k${more}${k}$, 중근 $k=${k}$, 서로 다른 두 허근 $k${less}${k}$`,
        steps: [
          `우변의 $k$를 이항하면 $${tri(a, b, c)}-k=0$이다.`,
          [
            `이차방정식 ${discOfText(`${tri(a, b, c)}-k`)} $D=${wrap(b)}^2-4\\times ${wrap(a)}\\times (${c}-k)=${d}$이다.`,
            `판별식에 상수항 $${c}-k$는 바르게 넣었으나 정리할 때 부호를 잘못 썼다.`,
            `완전제곱식으로 고친 뒤 우변의 식을 $k$로 나타내도 된다.`,
            `상수항을 $${c}$로만 보고 판별식을 계산했다.`,
          ],
          [
            `$D>0$이면 서로 다른 두 실근을 가지므로 $${d}>0$에서 $k${more}${k}$이다.`,
            `$D>0$이어야 함은 바르게 썼으나 $k$의 범위를 잘못 구했다.`,
            `완전제곱식으로 고친 식의 우변이 양수일 조건으로 구해도 된다.`,
            a > 0
              ? `상수항을 이항할 때 부호를 바꾸지 않았다.`
              : `양변을 음수로 나눌 때 부등호의 방향을 바꾸지 않았다.`,
          ],
          `$D=0$이면 중근을 가지므로 $k=${k}$이다.`,
          [
            `$D<0$이면 서로 다른 두 허근을 가지므로 $${d}<0$에서 $k${less}${k}$이다.`,
            `$D<0$이어야 함은 바르게 썼으나 $k$의 범위를 잘못 구했다.`,
            `완전제곱식으로 고친 식의 우변이 음수일 조건으로 구해도 된다.`,
            `$D=0$일 때의 $k$의 값까지 범위에 넣었다.`,
          ],
        ],
      };
    },
    check([s]) {
      const f = minus(E(s), E("k"));
      const k = zeroOf(discOf(f));
      const up = kindOf(put(f, "k", rat(k.add(q(1)))));
      need(up !== 0 && kindOf(put(f, "k", rat(k.add(q(-1))))) === -up);
      const [more, less] = up > 0 ? [">", "<"] : ["<", ">"];
      const t = text(k);
      return res(
        `서로 다른 두 실근 $k${more}${t}$, 중근 $k=${t}$, 서로 다른 두 허근 $k${less}${t}$`,
        [f, D(f)],
        rat(k),
        rat(k),
      );
    },
  }),
  /* ── 응용 ── */
  spec({
    key: "integers-with-nonzero-leading",
    format: "객관식",
    difficulty: "응용",
    title: "이차항의 계수가 문자일 때 실근을 갖는 정수의 개수",
    ability: "reasoning",
    plan: "판별식이 0 이상인 범위에서 이차항의 계수를 0으로 만드는 값을 뺀다.",
    why: "판별식의 조건과 함께 이차방정식이 되기 위한 조건을 따로 살펴야 한다.",
    concepts: [2, 3],
    pre: [PRE.quadratic, PRE.inequality],
    prompt: [
      `$x$에 대한 이차방정식 $kx^2@x@=0$이 실근을 갖도록 하는 $@$ 이상의 정수 $k$의 개수는?`,
      `$x$에 대한 이차방정식 $kx^2@x@=0$이 실근을 갖도록 하는 $@$ 이하의 정수 $k$의 개수는?`,
    ],
    args: [
      [0, 6, 3, -5, 1],
      [0, -5, 2, -4, 3],
      [1, 4, -2, 3, 2],
      [1, -7, -3, 5, 0],
      [0, -8, 4, -2, 2],
    ] as [form: number, b: number, c: number, N: number, less: number][],
    make(form: number, b: number, c: number, N: number, less: number) {
      const edge = (b * b) / (4 * c);
      const [lo, hi] = form ? [Math.ceil(edge), N] : [N, Math.floor(edge)];
      const v = hi - lo;
      const d = P.coef([-4 * c, b * b], "k").tex;
      return {
        branch: form ? "k의 값이 어떤 수 이상" : "k의 값이 어떤 수 이하",
        form,
        slots: [lead(b), sgn(c), N],
        answer: `$${v}$`,
        steps: [
          `이차방정식이므로 $x^2$의 계수 $k$는 $0$이 아니다.`,
          `${nameD} $D=${wrap(b)}^2-4\\times k\\times ${wrap(c)}=${d}$이고, 실근을 가지려면 $D\\ge 0$이어야 하므로 $k\\${form ? "ge" : "le"} ${over(b * b, 4 * c)}$이다.`,
          `조건에 맞는 정수는 $${lo}$부터 $${hi}$까지의 $${v + 1}$개에서 $0$을 뺀 것이므로 그 개수는 $${v}$이다.`,
        ],
        wrong: split(
          v,
          [
            [v + 1, "이차항의 계수가 0이 되는 값을 빼지 않았다."],
            [v - 1, "중근을 갖는 경우나 범위의 끝에 있는 수를 빠뜨렸다."],
            [Math.abs(form ? hi : lo), "0보다 큰 쪽이나 작은 쪽만 세었다."],
            [v + 2, "범위의 양 끝의 수를 잘못 세었다."],
          ],
          less,
        ),
      };
    },
    check([b, c, t], form) {
      const f = total(times(E("k"), E("x^2")), times(E(`${b}x`), n(1)), E(c));
      const N = int(t);
      const hit = having(f, (k) => k >= 0, form ? -80 : N, form ? N : 80);
      return res(hit.length, [D(f), rat(zeroOf(discOf(f))), hit.length + 1]);
    },
  }),
  spec({
    key: "squares-of-parameter-cancel",
    format: "객관식",
    difficulty: "응용",
    title: "문자의 제곱이 없어지는 판별식과 허근의 조건",
    ability: "calculation",
    plan: "일차항의 계수의 절반으로 판별식을 간단히 하고 남은 일차부등식을 푼다.",
    why: "문자가 있는 식을 전개해 이차항이 없어지는 것을 확인하고 정수의 끝값을 정해야 한다.",
    concepts: [2, 3],
    pre: [PRE.squareSum, PRE.inequality],
    prompt: [
      `$x$에 대한 이차방정식 $x^2@(k@)x+k^2@k@=0$이 허근을 갖도록 하는 정수 $k$의 최솟값은?`,
      `$x$에 대한 이차방정식 $x^2@(k@)x+k^2@k@=0$이 허근을 갖도록 하는 정수 $k$의 최댓값은?`,
    ],
    args: [
      [0, -2, 1, 5, -6, 2],
      [1, 2, 3, 1, 2, 1],
      [0, 2, -2, 1, -16, 3],
      [1, -2, 4, 1, 1, 4],
      [1, 2, -1, -6, 9, 0],
    ] as [
      form: number,
      s: number,
      a: number,
      m: number,
      c: number,
      less: number,
    ][],
    make(
      form: number,
      s: number,
      a: number,
      m: number,
      c: number,
      less: number,
    ) {
      const [u, w] = [2 * a - m, a * a - c];
      const edge = -w / u;
      const v = form ? Math.ceil(edge) - 1 : Math.floor(edge) + 1;
      const inner = `(k${sgn(a)})^2-(k^2${lead(m)}k${sgn(c)})`;
      return {
        branch: form ? "k의 값이 어떤 수보다 작음" : "k의 값이 어떤 수보다 큼",
        form,
        slots: [sgn(s), sgn(a), lead(m), sgn(c)],
        answer: `$${v}$`,
        steps: [
          `$x$의 계수가 $2$의 배수이므로 ${nameD} $${QUARTER}=${inner}=${P.coef([u, w], "k").tex}$이다.`,
          `허근을 가지려면 $${QUARTER}<0$이어야 하므로 $k${form ? "<" : ">"}${over(-w, u)}$이다.`,
          `따라서 정수 $k$의 ${form ? "최댓값" : "최솟값"}은 $${v}$이다.`,
        ],
        wrong: split(
          v,
          [
            [form ? v + 1 : v - 1, "경계가 되는 수의 앞뒤를 잘못 판단했다."],
            [-v, "이항할 때 부호를 바꾸지 않았다."],
            [form ? v + 2 : v - 2, "부등호의 방향을 반대로 썼다."],
            [form ? v - 1 : v + 1, "경계에 가장 가까운 정수를 지나쳤다."],
          ],
          less,
        ),
      };
    },
    check([s, a, m, c], form) {
      const f = total(
        E("x^2"),
        times(times(E(s), E(`k${a}`)), X),
        E(`k^2${m}k${c}`),
      );
      const hit = having(f, (k) => k < 0);
      return res(hit.at(form ? -1 : 0)!, [D4(f), rat(zeroOf(discOf(f)))]);
    },
  }),
  spec({
    key: "constants-making-perfect-square",
    format: "단답형",
    difficulty: "응용",
    title: "이차식이 완전제곱식이 되게 하는 두 상수",
    ability: "understanding",
    plan: "이차식이 완전제곱식인 조건을 판별식이 0인 조건으로 옮겨 문자의 방정식을 푼다.",
    why: "이차식의 성질을 이차방정식의 중근의 조건으로 바꾸어 생각해야 한다.",
    concepts: [1, 4],
    pre: [PRE.perfectWhen, PRE.factor],
    prompt: [
      `$x$에 대한 이차식 $x^2+(k@)x@k@$가 완전제곱식이 되도록 하는 모든 실수 $k$의 값의 곱을 구하시오.`,
      `$x$에 대한 이차식 $x^2+(k@)x@k@$가 완전제곱식이 되도록 하는 모든 실수 $k$의 값의 제곱의 합을 구하시오.`,
    ],
    args: [
      [0, 1, 1, 1, -1, 3],
      [1, 3, 2, 6, -3, 5],
      [0, -1, 1, -1, 1, 5],
      [1, 2, -1, -2, -6, -2],
      [0, 4, 3, 7, -2, 6],
    ] as [
      form: number,
      a: number,
      m: number,
      c: number,
      r: number,
      s: number,
    ][],
    make(form: number, a: number, m: number, c: number, r: number, s: number) {
      const v = form ? r * r + s * s : r * s;
      return {
        branch: form ? "제곱의 합을 구함" : "곱을 구함",
        form,
        slots: [sgn(a), lead(m), sgn(c)],
        answer: `$${v}$`,
        steps: [
          `이차식이 완전제곱식이 되는 것은 이 식을 $0$으로 둔 이차방정식이 중근을 갖는 것과 같다.`,
          `${nameD} $D=(k${sgn(a)})^2-4(${P.coef([m, c], "k").tex})=${tri(1, -r - s, r * s, "k")}$이고, 중근을 가지려면 이 값이 $0$이어야 한다.`,
          `좌변을 인수분해하면 $${factored(r, s, "k")}=0$이므로 $k=${r}$ 또는 $k=${s}$이다.`,
          form
            ? `따라서 구하는 값은 $${wrap(r)}^2+${wrap(s)}^2=${v}$이다.`
            : `따라서 구하는 곱은 $${wrap(r)}\\times ${wrap(s)}=${v}$이다.`,
        ],
      };
    },
    check([a, m, c], form) {
      const f = total(E("x^2"), times(E(`k${a}`), X), E(`${m}k${c}`));
      const [r, s] = bothRoots(discOf(f), "k");
      need(s !== undefined && [r, s].every((k) => !kindOf(put(f, "k", k))));
      return res(form ? r * r + s * s : r * s, [D(f), eq("k", r), eq("k", s)]);
    },
  }),
  spec({
    key: "real-and-imaginary-together",
    format: "단답형",
    difficulty: "응용",
    title: "한쪽은 실근, 다른 쪽은 허근을 갖는 정수의 합",
    ability: "problem_solving",
    plan: "두 방정식의 판별식의 부호를 각각 부등식으로 옮기고 함께 만족하는 정수를 모은다.",
    why: "서로 다른 두 조건을 따로 풀고 겹치는 정수를 빠짐없이 찾아야 한다.",
    concepts: [2, 3],
    pre: [PRE.inequality, PRE.kinds],
    prompt: `이차방정식 $@+k=0$은 실근을 갖고 이차방정식 $@+k=0$은 허근을 갖도록 하는 모든 정수 $k$의 값의 합을 구하시오.`,
    args: [
      [6, 0, 4, 0],
      [-7, 2, 3, 1],
      [8, 5, -6, 4],
      [5, -1, -2, 3],
      [-4, 6, 2, 5],
    ] as [b: number, e: number, c: number, g: number][],
    make(b: number, e: number, c: number, g: number) {
      const [hi, lo] = [b * b - 4 * e, c * c - 4 * g];
      const ks = range(Math.floor(lo / 4) + 1, Math.floor(hi / 4));
      const show = (u: number, w: number) =>
        `$${tri(1, u, w)}+k=0$에서 $D=${wrap(u)}^2-4${w ? `(${w}+k)` : "k"}=${u * u - 4 * w}-4k$이다.`;
      return {
        branch: hi % 4 ? "경계가 정수가 아님" : "경계가 정수임",
        slots: [tri(1, b, e), tri(1, c, g)],
        answer: `$${add(ks)}$`,
        steps: [
          `판별식을 $D$로 나타내면 앞의 방정식 ${show(b, e)} 실근을 가지려면 $D\\ge 0$이어야 하므로 $k\\le ${over(hi, 4)}$이다.`,
          `뒤의 방정식 ${show(c, g)} 허근을 가지려면 $D<0$이어야 하므로 $k>${over(lo, 4)}$이다.`,
          `두 조건을 함께 만족하는 정수 $k$는 ${list(ks)}이다.`,
          `따라서 구하는 합은 $${add(ks)}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const [f, g] = [s, t].map((v) => plus(E(v), E("k")));
      const first = having(f, (k) => k >= 0);
      const hit = having(g, (k, v) => k < 0 && first.includes(v));
      return res(
        hit.reduce((a, b) => a + b, 0),
        [f, g].flatMap((h) => [h, D(h), rat(zeroOf(discOf(h)))]),
      );
    },
  }),
  spec({
    key: "single-real-solution-with-degree-change",
    format: "서술형",
    difficulty: "응용",
    title: "실수인 해가 하나뿐이 되게 하는 모든 상수",
    ability: "reasoning",
    plan: "최고차항의 계수가 0인 경우와 아닌 경우로 나누어 해가 하나인 조건을 찾는다.",
    why: "이차방정식이라는 말이 없으므로 일차방정식이 되는 경우까지 나누어야 한다.",
    concepts: [2, 3],
    pre: [PRE.quadratic, PRE.linear, PRE.factor],
    prompt: `$x$에 대한 방정식 $(k@)x^2@(k@)x@=0$을 만족하는 실수 $x$가 오직 하나가 되도록 하는 모든 실수 $k$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2, -2, 1, 1, 4],
      [-2, -2, -3, 4, 1, 9],
      [3, 2, 2, -1, -1, -4],
      [-1, 2, -4, 2, 2, 8],
      [2, -2, 3, -4, -1, -9],
    ] as [a: number, e: number, d: number, c: number, u: number, v: number][],
    make(a: number, e: number, d: number, c: number, u: number, v: number) {
      const b = a + d;
      const [r, s] = [u - a, v - a];
      const x = over(-c, e * d);
      return {
        branch: c > 0 ? "상수항이 양수" : "상수항이 음수",
        slots: [sgn(a), sgn(e), sgn(b), sgn(c)],
        answer: list([r, s, -a].sort((x, y) => x - y)),
        steps: [
          [
            `$x^2$의 계수가 $0$인 경우는 $k=${-a}$일 때이다. 이때 방정식은 $${P.coef([e * d, c]).tex}=0$이 되어 $x=${x}$ 하나만 해로 가지므로 조건에 맞는다.`,
            `이차항의 계수가 $0$이 되는 $k$의 값은 구했으나 이때 해가 하나임을 확인하지 않았다.`,
            `$k=${-a}$를 처음 식에 직접 넣어 확인해도 된다.`,
            `주어진 식을 항상 이차방정식으로 보고 이 경우를 빠뜨렸다.`,
          ],
          `$k$가 $${-a}$가 아니면 이차방정식이므로 실수인 해가 하나이려면 중근을 가져야 한다.`,
          [
            `${nameD} $${QUARTER}=(k${sgn(b)})^2${c > 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}(k${sgn(a)})=${tri(1, -r - s, r * s, "k")}$이다.`,
            `판별식에 계수는 바르게 넣었으나 $k$의 식으로 잘못 정리했다.`,
            `$D=0$에 계수를 그대로 넣고 양변을 $4$로 나누어도 된다.`,
            `일차항의 계수를 절반으로 줄이지 않고 제곱했다.`,
          ],
          [
            `이 값이 $0$이어야 하므로 $${factored(r, s, "k")}=0$에서 $k=${r}$ 또는 $k=${s}$이다.`,
            `판별식을 $0$으로 두었으나 $k$의 값을 하나만 바르게 구했다.`,
            `근의 공식으로 두 값을 구해도 된다.`,
            `인수분해한 뒤 근의 부호를 바꾸지 않았다.`,
          ],
          `두 값은 모두 $${-a}$가 아니므로 중근을 갖는 조건에 맞는다.`,
          `따라서 구하는 $k$의 값은 ${list([r, s, -a].sort((x, y) => x - y))}이다.`,
        ],
      };
    },
    check([a, e, b, c]) {
      const f = total(
        times(E(`k${a}`), E("x^2")),
        times(times(E(e), E(`k${b}`)), X),
        E(c),
      );
      const flat = -int(E(a));
      need(int(coef(put(f, "k", flat), "x", 1)) !== 0);
      const both = bothRoots(quarter(discOf(f)), "k");
      need(both.length === 2 && !both.includes(flat));
      need(both.every((k) => kindOf(put(f, "k", k)) === 0));
      return res(
        list([flat, ...both].sort((x, y) => x - y)),
        eq("k", flat),
        D4(f),
        both.map((k) => eq("k", k)),
      );
    },
  }),
  spec({
    key: "always-distinct-real-with-least-discriminant",
    format: "서술형",
    difficulty: "응용",
    title: "항상 서로 다른 두 실근을 갖는 까닭과 판별식의 최소",
    ability: "reasoning",
    plan: "문자에 대한 이차식인 판별식을 완전제곱식으로 고쳐 항상 양수임을 보인다.",
    why: "모든 실수에 대하여 성립함을 보이기 위해 판별식을 다시 완전제곱식으로 고쳐야 한다.",
    concepts: [2, 3],
    pre: [PRE.completing, PRE.least, PRE.kinds],
    prompt: `$x$에 대한 이차방정식 $@=0$이 실수 $k$의 값에 관계없이 항상 서로 다른 두 실근을 가짐을 보이고, 판별식의 값이 최소가 되는 $k$의 값을 구하시오. 또 그 과정을 서술하시오.`,
    args: [
      [0, 1, -2],
      [1, 2, -4],
      [3, 1, 1],
      [2, -1, -5],
      [-1, 2, -8],
    ] as [a: number, m: number, c: number][],
    make(a: number, m: number, c: number) {
      const k = 2 * m - a;
      const D = P.coef([1, 2 * a - 4 * m, a * a - 4 * c], "k");
      const t = D.put("k", k).n;
      const last = P.coef([m, c], "k").tex;
      const mid = a ? `(k${sgn(a)})` : "k";
      return {
        branch: k > 0 ? "최소가 되는 값이 양수" : "최소가 되는 값이 음수",
        slots: [`x^2+${mid}x${last.startsWith("-") ? last : `+${last}`}`],
        answer: `$k=${k}$`,
        steps: [
          [
            `이차방정식 ${discOfText(`x^2+${mid}x${last.startsWith("-") ? last : `+${last}`}`)} $D=${mid}^2-4(${last})=${D.tex}$이다.`,
            `판별식에 계수는 바르게 넣었으나 괄호를 풀 때 상수의 계산이 틀렸다.`,
            `$x$에 대한 완전제곱식으로 고친 뒤 우변의 식을 살펴도 된다.`,
            `상수항의 문자를 빠뜨리고 판별식을 계산했다.`,
          ],
          [
            `이 식을 완전제곱식으로 고치면 $D=(k${sgn(-k)})^2+${t}$이다.`,
            `완전제곱식은 만들었으나 남는 상수를 잘못 계산했다.`,
            `상수항을 둘로 나누어 완전제곱식과 양수의 합으로 적어도 된다.`,
            `몇 개의 $k$의 값만 넣어 보고 항상 양수라고 했다.`,
          ],
          `$k$가 실수이면 $(k${sgn(-k)})^2$은 $0$ 이상이므로 $D$의 값은 항상 $${t}$ 이상이다.`,
          `따라서 $D$는 항상 양수이고, 주어진 방정식은 $k$의 값에 관계없이 서로 다른 두 실근을 갖는다.`,
          [
            `또 $D$의 값은 $(k${sgn(-k)})^2=0$일 때 최소이므로 구하는 값은 $k=${k}$이다.`,
            `완전제곱식이 $0$이 될 때 최소임은 말했으나 $k$의 값을 잘못 구했다.`,
            `$D$의 값이 $${t}$가 되는 $k$의 값을 방정식으로 구해도 된다.`,
            `판별식의 최솟값을 $k$의 값으로 답했다.`,
          ],
        ],
      };
    },
    check([s]) {
      const d = discOf(E(s));
      const slope = plus(
        scale(times(coef(d, "k", 2), E("k")), 2),
        coef(d, "k", 1),
      );
      const k = zeroOf(slope);
      need(signOf(val(coef(d, "k", 2))) > 0);
      const least = val(put(d, "k", rat(k)));
      need(signOf(least) > 0);
      const move = minus(E("k"), rat(k));
      return res(
        `$k=${text(k)}$`,
        [E(s), eq("D", d)],
        eq("D", plus(times(move, move), rat(least))),
        eq("k", k),
      );
    },
  }),
  /* ── 심화하 ── */
  spec({
    key: "judge-claims-on-discriminant",
    format: "객관식",
    difficulty: "심화하",
    title: "계수의 관계와 근의 종류에 대한 명제",
    ability: "reasoning",
    plan: "판별식을 계수의 식으로 나타내어 부호를 정하고 거짓인 명제는 반례를 든다.",
    why: "계수를 모르는 상태에서 판별식의 부호를 일반적으로 따지고 반례를 찾아야 한다.",
    concepts: [1, 2],
    pre: [PRE.kinds, "m1-02-04-c4"],
    prompt: boxes.map(
      (keys) =>
        `세 실수 $a$, $b$, $c$에 대하여 이차방정식 $ax^2+bx+c=0$이 있다. <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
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
          `주어진 방정식의 ${nameD} $D=b^2-4ac$이다.`,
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
      const all = range(-4, 4)
        .filter(Boolean)
        .flatMap((a) =>
          range(-6, 6).flatMap((b) =>
            range(-5, 5).map((c) => [a, b, c] as const),
          ),
        );
      return res(
        boxes[form]
          .flatMap((k, i) =>
            all.every((v) => holds[k](...v)) ? ["ㄱㄴㄷ"[i]] : [],
          )
          .join(", "),
      );
    },
  }),
  spec({
    key: "double-root-for-every-parameter",
    format: "객관식",
    difficulty: "심화하",
    title: "문자의 값에 관계없이 항상 중근을 갖는 조건",
    ability: "calculation",
    plan: "판별식이 문자에 대한 항등식 0이 되도록 두 계수를 각각 0으로 둔다.",
    why: "판별식의 조건을 항등식의 조건으로 다시 바꾸어 두 상수를 구해야 한다.",
    concepts: [2, 3],
    pre: [PRE.identity, PRE.squareSum],
    prompt: `$x$에 대한 이차방정식 $x^2-2(@k@)x+@k^2+(a@)k+b@=0$이 실수 $k$의 값에 관계없이 항상 중근을 가질 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?`,
    args: [
      [1, 3, -1, 2, 3],
      [2, -1, 3, -1, 1],
      [3, 2, -4, 1, 2],
      [1, -4, 2, -3, 0],
      [2, 3, 1, 4, 0],
    ] as [m: number, p: number, u: number, v: number, less: number][],
    make(m: number, p: number, u: number, v: number, less: number) {
      const [a, b] = [2 * m * p - u, p * p - v];
      const w = a + b;
      const line = P.coef([m, p], "k").tex;
      const [S, T] = [2 * m * p - u, p * p - v];
      const one = (c: number, l: string) =>
        P.num(c)
          .minus(P.v(l))
          .print([l === "a" ? "b" : "a"]);
      return {
        branch: p > 0 ? "상수 부분이 양수" : "상수 부분이 음수",
        slots: [m, sgn(p), m * m, sgn(u), sgn(v)],
        answer: `$${w}$`,
        steps: [
          `${nameD} $${QUARTER}=(${line})^2-\\{${head(m * m)}k^2+(a${sgn(u)})k+b${sgn(v)}\\}$이다.`,
          `$k$에 대하여 정리하면 $${QUARTER}=(${one(S, "a")})k+(${one(T, "b")})$이다.`,
          `이 값이 $k$의 값에 관계없이 항상 $0$이어야 하므로 $a=${a}$, $b=${b}$이다.`,
          `따라서 $a+b=${a}+${wrap(b)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [a - b, "두 상수를 더하지 않고 뺐다."],
            [a + u + b + v, "더해진 상수를 이항하지 않았다."],
            [m * p - u + b, "전개할 때 가운데 항을 두 배 하지 않았다."],
            [w + 2, "상수항을 정리할 때 계산이 틀렸다."],
          ],
          less,
        ),
      };
    },
    check([m, p, mm, u, v]) {
      const f = total(
        E("x^2"),
        times(scale(E(`${m}k${p}`), -2), X),
        E(`${mm}k^2`),
        times(E(`a${u}`), E("k")),
        E(`b${v}`),
      );
      const d = quarter(discOf(f));
      const [a, b] = ints(cells(d, ["k"]), ["a", "b"]);
      return res(a + b, [eq(QUARTER, d), eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "count-coefficient-pairs-by-kind",
    format: "단답형",
    difficulty: "심화하",
    title: "근의 종류가 정해진 자연수 계수의 순서쌍",
    ability: "problem_solving",
    plan: "판별식의 조건에서 한 계수의 값마다 다른 계수의 범위를 정하여 센다.",
    why: "두 문자가 있는 부등식을 한 문자씩 고정하여 빠짐없이 세어야 한다.",
    concepts: [2, 3],
    pre: [PRE.naturals, PRE.kinds],
    prompt: [
      `$@$ 이하의 두 자연수 $a$, $b$에 대하여 이차방정식 $x^2+2ax+@b=0$이 허근을 가질 때, 순서쌍 $(a, b)$의 개수를 구하시오.`,
      `$@$ 이하의 두 자연수 $a$, $b$에 대하여 이차방정식 $x^2+2ax+@b=0$이 실근을 가질 때, 순서쌍 $(a, b)$의 개수를 구하시오.`,
    ],
    args: [
      [0, 6, 2],
      [1, 6, 5],
      [0, 5, 3],
      [1, 8, 4],
      [0, 7, 1],
    ] as [form: number, N: number, m: number][],
    make(form: number, N: number, m: number) {
      const count = (a: number) =>
        range(1, N).filter((b) => (form ? a * a >= m * b : a * a < m * b))
          .length;
      const rows = range(1, N).map((a) => [a, count(a)] as const);
      const v = add(rows.map((r) => r[1]));
      const some = rows.filter((r) => r[1]);
      const none = rows.filter((r) => !r[1]).map((r) => r[0]);
      return {
        branch: form ? "실근을 가질 때" : "허근을 가질 때",
        form,
        slots: [N, m],
        answer: `$${v}$`,
        steps: [
          `${nameD} $${QUARTER}=a^2-${head(m)}b$이다.`,
          `${form ? "실근" : "허근"}을 가지려면 $a^2${form ? "\\ge " : "<"}${head(m)}b$이어야 한다.`,
          `$a$의 값마다 $${N}$ 이하의 자연수 $b$를 세면 ${some.map(([a, c]) => `$a=${a}$일 때 $${c}$개`).join(", ")}이다.${none.length ? ` $a$가 ${list(none)}일 때에는 알맞은 $b$가 없다.` : ""}`,
          `따라서 순서쌍의 개수는 $${sumText(some.map((r) => r[1]))}=${v}$이다.`,
        ],
      };
    },
    check([t, m], form) {
      const N = int(t);
      const f = E(`x^2+2ax+${m}b`);
      const pairs = range(1, N).flatMap((a) =>
        range(1, N).filter((b) => {
          const s = kindOf(put(put(f, "a", a), "b", b));
          return form ? s >= 0 : s < 0;
        }),
      );
      return res(pairs.length, [D4(f), N]);
    },
  }),
  spec({
    key: "right-triangle-from-double-root",
    format: "단답형",
    difficulty: "심화하",
    title: "중근의 조건이 알려 주는 삼각형의 모양과 넓이",
    ability: "problem_solving",
    plan: "판별식이 0인 조건을 세 변의 제곱의 관계로 고쳐 직각의 위치를 찾는다.",
    why: "판별식의 조건을 도형의 성질로 해석하고 남은 두 변을 구하는 식을 세워야 한다.",
    concepts: [2],
    pre: ["m2-05-01-c1", PRE.difference, PRE.adding],
    prompt: `삼각형의 세 변의 길이 $a$, $b$, $c$에 대하여 $x$에 대한 이차방정식 $(a+c)x^2+2bx+a-c=0$이 중근을 갖는다. $a+c=@$, $b=@$일 때, 이 삼각형의 넓이를 구하시오.`,
    args: [
      [8, 4],
      [49, 7],
      [18, 12],
      [25, 15],
      [50, 20],
    ] as [m: number, b: number][],
    make(m: number, b: number) {
      const d = (b * b) / m;
      const [a, c] = [(m + d) / 2, (m - d) / 2];
      return {
        branch: c > b ? "c가 b보다 긺" : "c가 b보다 짧음",
        slots: [m, b],
        answer: `$${(b * c) / 2}$`,
        steps: [
          `${nameD} $${QUARTER}=b^2-(a+c)(a-c)=b^2+c^2-a^2$이고 중근을 가지므로 이 값은 $0$이다.`,
          `곧 $a^2=b^2+c^2$이므로 주어진 삼각형은 길이가 $a$인 변이 빗변인 직각삼각형이다.`,
          `$(a+c)(a-c)=b^2$에서 $a-c=\\dfrac{${b * b}}{${m}}=${d}$이고, $a+c=${m}$과 연립하여 풀면 $a=${a}$, $c=${c}$이다.`,
          `따라서 구하는 넓이는 $\\dfrac{1}{2}bc=\\dfrac{1}{2}\\times ${b}\\times ${c}=${(b * c) / 2}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const [m, b] = [val(E(s)), val(E(t))];
      // a+c와 b를 아는 값으로 넣은 방정식에서 상수항을 정한다.
      const f = total(
        times(rat(m), E("x^2")),
        times(rat(b.mul(q(2))), X),
        E("d"),
      );
      const d = zeroOf(discOf(f), "d");
      const [a, c] = solve(
        [minus(E("a+c"), rat(m)), minus(E("a-c"), rat(d))],
        ["a", "c"],
      );
      const side = [a, b, c];
      need(
        side.every((v) => signOf(v) > 0) && signOf(b.add(c).add(a.neg())) > 0,
      );
      need(a.mul(a).eq(b.mul(b).add(c.mul(c))));
      return res(rat(b.mul(c).div(q(2))), [
        eq("a-c", d),
        eq("a", a),
        eq("c", c),
      ]);
    },
  }),
  spec({
    key: "simplify-after-discriminant-range",
    format: "서술형",
    difficulty: "심화하",
    title: "판별식으로 얻은 범위에서 근호와 절댓값 없애기",
    ability: "reasoning",
    plan: "판별식에서 문자의 범위를 정하고 근호와 절댓값 안의 식의 부호를 판단한다.",
    why: "판별식의 결과를 다른 식의 부호를 정하는 근거로 이어서 써야 한다.",
    concepts: [2, 3],
    pre: [PRE.rootOfSquare, PRE.absolute, PRE.inequality],
    prompt: [
      `이차방정식 $@=0$이 허근을 가질 때, 실수 $k$에 대하여 $\\sqrt{(k@)^2}+|k@|$의 값을 $k$의 식으로 간단히 나타내고, 그 과정을 서술하시오.`,
      `이차방정식 $@=0$이 실근을 가질 때, 실수 $k$에 대하여 $\\sqrt{(k@)^2}+|k@|$의 값을 $k$의 식으로 간단히 나타내고, 그 과정을 서술하시오.`,
    ],
    args: [
      [0, -6, 2, 3, 5],
      [1, 4, -3, 9, 8],
      [0, 2, 5, -6, -4],
      [1, -8, 6, 10, 12],
      [0, -4, -1, 1, 5],
    ] as [form: number, b: number, c: number, p: number, r: number][],
    make(form: number, b: number, c: number, p: number, r: number) {
      const t = (b * b) / 4 - c;
      const e = form ? -1 : 1;
      const K = P.v("k");
      const [A, B] = [K.minus(p).times(e), K.minus(r).times(e)];
      const [one, two] = [`\\sqrt{(k${sgn(-p)})^2}`, `|k${sgn(-r)}|`];
      return {
        branch: form ? "두 식이 모두 0 이하" : "두 식이 모두 0 이상",
        form,
        slots: [`${tri(1, b, 0)}+k${sgn(c)}`, sgn(-p), sgn(-r)],
        answer: `$${A.plus(B).tex}$`,
        steps: [
          [
            `이차방정식 ${discOfText(`${tri(1, b, 0)}+k${sgn(c)}`)} $${QUARTER}=${wrap(b / 2)}^2-(k${sgn(c)})=${P.coef([-1, t], "k").tex}$이다.`,
            `판별식에 상수항 전체를 넣었으나 정리한 식이 틀렸다.`,
            `완전제곱식으로 고친 뒤 우변의 식을 살펴도 된다.`,
            `괄호를 풀 때 상수의 부호를 바꾸지 않았다.`,
          ],
          [
            form
              ? `실근을 가지려면 이 값이 $0$ 이상이어야 하므로 $k\\le ${t}$이다.`
              : `허근을 가지려면 이 값이 $0$보다 작아야 하므로 $k>${t}$이다.`,
            `근의 종류에 맞는 판별식의 부호는 썼으나 $k$의 범위를 잘못 구했다.`,
            `완전제곱식의 우변의 부호에서 같은 범위를 얻어도 된다.`,
            `부등호의 방향을 반대로 썼다.`,
          ],
          `이 범위에서 $k${sgn(-p)}$와 $k${sgn(-r)}$의 값은 모두 $0$ ${form ? "이하" : "이상"}이다.`,
          [
            `따라서 $${one}=${A.tex}$이고 $${two}=${B.tex}$이다.`,
            `두 식 가운데 하나만 부호를 바르게 판단하여 고쳤다.`,
            `범위 안의 한 값을 넣어 각 식의 부호를 확인해도 된다.`,
            `안에 있는 식의 부호를 살피지 않고 근호와 절댓값 기호를 없앴다.`,
          ],
          `그러므로 $${one}+${two}=${A.plus(B).tex}$이다.`,
        ],
      };
    },
    check([s, p, r], form) {
      const f = E(s);
      const t = zeroOf(discOf(f));
      const e = kindOf(put(f, "k", rat(t.add(q(1))))) < 0 && !form ? 1 : -1;
      need(e === (form ? -1 : 1));
      const open = [p, r].map((v) => {
        const g = E(`k${v}`);
        // 범위의 끝에서 이미 부호가 정해져 있어야 한다.
        need(signOf(val(put(g, "k", rat(t)))) * e >= 0);
        return scale(g, e);
      });
      return res(plus(open[0], open[1]), [f, D4(f)], rat(t), [
        eq(`\\sqrt{(k${p})^2}`, open[0]),
        eq(`|k${r}|`, open[1]),
      ]);
    },
  }),
  spec({
    key: "two-squares-forced-to-vanish",
    format: "서술형",
    difficulty: "심화하",
    title: "실근을 갖는다는 조건 하나로 정해지는 두 실수",
    ability: "problem_solving",
    plan: "판별식을 두 완전제곱식의 합에 음의 부호를 붙인 꼴로 고쳐 두 식을 모두 0으로 둔다.",
    why: "미지수가 둘인데 조건이 하나이므로 실수의 제곱의 성질을 이용해야 한다.",
    concepts: [2, 3],
    pre: [PRE.completing, PRE.perfect, PRE.double],
    prompt: `$x$에 대한 이차방정식 $@=0$이 실근을 가질 때, 두 실수 $a$, $b$의 값과 그 실근을 각각 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2, -1],
      [-2, 1, 3],
      [3, -1, -4],
      [0, 2, 1],
      [-1, -3, 2],
    ] as [s: number, p: number, r: number][],
    make(s: number, p: number, r: number) {
      const [A, B] = [P.v("a"), P.v("b")];
      const half = A.plus(B).plus(s);
      const [u, w] = [A.minus(p).pow(2), B.minus(r).pow(2)];
      const last = half.pow(2).plus(u).plus(w);
      const x = p + r + s;
      const squares = `(a${sgn(-p)})^2+(b${sgn(-r)})^2`;
      return {
        branch: x > 0 ? "실근이 양수" : "실근이 음수",
        slots: [`x^2-2(${half.tex})x+${last.tex}`],
        answer: `$a=${p}$, $b=${r}$, $x=${x}$`,
        steps: [
          [
            `${nameD} $${QUARTER}=(${half.tex})^2-(${last.tex})=-(${u.plus(w).tex})$이다.`,
            `판별식에 계수는 바르게 넣었으나 전개하여 정리한 식이 틀렸다.`,
            `$x$에 대한 완전제곱식으로 고친 뒤 우변의 식을 정리해도 된다.`,
            `세 항의 합을 제곱할 때 두 항의 곱을 빠뜨렸다.`,
          ],
          `이 식을 다시 정리하면 $${QUARTER}=-\\{${squares}\\}$이다.`,
          `실근을 가지려면 $D\\ge 0$이어야 하므로 $${squares}\\le 0$이다.`,
          [
            `실수의 제곱은 $0$ 이상이므로 두 제곱이 모두 $0$이어야 한다. 따라서 $a=${p}$, $b=${r}$이다.`,
            `두 제곱이 모두 $0$이라고 했으나 까닭을 적지 않았거나 두 값 가운데 하나를 잘못 구했다.`,
            `한 제곱을 우변으로 옮긴 뒤 양변의 부호를 견주어도 된다.`,
            `한 제곱만 $0$으로 두고 나머지 문자의 값을 정하지 않았다.`,
          ],
          [
            `이때 $D=0$이므로 주어진 방정식은 $${x ? `(x${sgn(-x)})^2` : "x^2"}=0$이 되어 실근은 $x=${x}$이다.`,
            `구한 두 값을 처음 방정식에 넣었으나 실근을 바르게 구하지 못했다.`,
            `중근이 일차항의 계수의 절반에서 부호를 바꾼 값임을 써도 된다.`,
            `실근을 구할 때 부호를 바꾸어 답했다.`,
          ],
        ],
      };
    },
    check([s]) {
      const f = E(s);
      const d = quarter(discOf(f));
      const slope = (l: string) =>
        plus(scale(times(coef(d, l, 2), E(l)), 2), coef(d, l, 1));
      const [a, b] = solve([slope("a"), slope("b")], ["a", "b"]);
      const at = (g: Sum) => put(put(g, "a", rat(a)), "b", rat(b));
      need(isNil(at(d)) && signOf(val(coef(d, "a", 2))) < 0);
      // b를 다른 값으로 두면 판별식이 0 이상이 되는 실수 a가 없다.
      for (const v of range(-6, 6))
        need(kindOf(put(d, "b", v), "a") === (b.eq(q(v)) ? 0 : -1));
      const [z, w] = quadRoots(at(f));
      need(isNil(minus(z, w)));
      return res(
        `$a=${text(a)}$, $b=${text(b)}$, $x=${text(val(z))}$`,
        eq(QUARTER, d),
        [eq("a", a), eq("b", b)],
        eq("x", z),
      );
    },
  }),
];
