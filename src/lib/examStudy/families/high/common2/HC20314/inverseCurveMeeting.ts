/** 14-6 점근선과 쌍곡선 위의 점을 읽고 양쪽 가지의 실제 교점을 거른다. */
import { need, res, E } from "../../check";
import { withGraph } from "../../graph";
import { plot, type Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import { linear, readLinear, minusText, plusText, ratio } from "../HC20311/kit";
import { ft } from "../HC20105/kit";

const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 계산 실수, 겹침이나 경계 판정 오류, 누락만 이어지고 그 결과를 바르게 정리하면 결론 $1$점이다. 답만 쓰면 정답일 때만 $1$점이다.";

type Args = [
  form: number,
  a: number,
  p: number,
  q: number,
  h: number,
  j: number,
  k: number,
  dx: number,
];
const CASES: Args[] = [
  [0, 3, 3, 1, 3, 6, -4, -1],
  [1, 2, 1, 2, 3, 5, 3, 1],
];
const BRANCH = [
  "근호의 시작과 점근선이 일치",
  "점근선의 양쪽에서 만남",
] as const;
const extent = (h: number, gap: boolean) =>
  [gap ? -3 : -2, h + (gap ? 9 : 12)] as const;
function drawing(...g: Args): Parameters<typeof plot>[0] {
  const [f, a, p, q, h, j, k, dx] = g,
    [l, r] = extent(h, !!f);
  const rise = 5,
    offset = Math.abs(k) / rise,
    A = [h + dx, j + k / dx] as Pt;
  const ray = { type: "inverse" as const, xShift: h, yShift: j, k };
  const name = "y=g(x)";
  return {
    equal: true,
    x: [h],
    y: [j],
    curves: [
      {
        type: "radical" as const,
        xScale: a,
        xShift: p,
        yShift: q,
        name: "y=f(x)",
        on: [p, r] as const,
      },
      { ...ray, on: [l, h - offset] as const, name },
      { ...ray, on: [h + offset, r] as const },
    ],
    dashed: [
      [
        [h, j - rise],
        [h, j + rise],
      ],
      [
        [l, j],
        [r, j],
      ],
    ] as const,
    dots: [{ at: A, name: `$(${A[0]}, ${A[1]})$` }],
  };
}
const root = (n: number) => `\\sqrt{${n}}`;
function solve(
  f: number,
  a: number,
  p: number,
  q: number,
  h: number,
  j: number,
  k: number,
  dx: number,
) {
  const A = h + dx,
    B = j + k / dx;
  const z = a * (p - h),
    c = j - q,
    r = f ? 1 : 2;
  const L = r - c,
    M = z + r * L,
    R = L * L - 4 * M;
  const x = p + (r * r) / a;
  const mid = p + (L * L + R) / (4 * a),
    gap = -L / (2 * a);
  const high = Number.isInteger(mid)
    ? `${mid}+${root(gap * gap * R)}`
    : ratio(`${2 * mid}+${root(R)}`, "2");
  const low = Number.isInteger(mid)
    ? `${mid}-${root(gap * gap * R)}`
    : ratio(`${2 * mid}-${root(R)}`, "2");
  const show = (t: string) => `$${t}$`,
    answer = [show(ft(x)), show(high)].join(", ");
  const slips = [
    answer + ", " + show(low),
    show(ft(x)),
    show(high),
    [
      show(String(r)),
      show(
        gap === 1 ? `${-L / 2}+${root(R / 4)}` : ratio(`${-L}+${root(R)}`, "2"),
      ),
    ].join(", "),
    show(String(h)) + ", " + answer,
    show(String(A)) + ", " + show(String(B)),
  ];
  return { A, B, c, z, r, L, M, R, high, low, x, answer, slips };
}
function bad(...g: Args) {
  const [f, a, p, , h, j, k, dx] = g,
    { A, B, c, z, r, L, M, R, x, answer, slips } = solve(...g);
  if (
    !a ||
    !k ||
    !h ||
    !p ||
    !A ||
    !B ||
    !j ||
    !dx ||
    h === j ||
    A === B ||
    !Number.isInteger(B) ||
    r ** 3 - c * r * r + z * r - c * z !== a * k
  )
    return "근호와 점";
  if (
    M >= 0 ||
    R <= 0 ||
    Math.sqrt(R) % 1 === 0 ||
    r * r + L * r + M === 0 ||
    Number.isInteger(x) ||
    slips.includes(answer)
  )
    return "세 근과 실제 위치";
  if (
    f
      ? !(x < h && p < h && a === 2 && c === 3)
      : p !== h || x <= h || a !== 3 || c !== 5
  )
    return "가지 위치";
  return false;
}
export const inverseCurveMeeting = spec<Args>({
  key: "inverse-curve-meeting",
  format: "서술형",
  difficulty: "심화하",
  title: "그림의 점근선과 한 점에서 정하는 두 곡선의 교점",
  ability: "reasoning",
  plan: "점근선과 쌍곡선 위의 한 점에서 유리함수의 식을 찾은 뒤 근호의 값으로 교점을 정한다.",
  why: "그림의 정확한 조건을 식으로 복원한 뒤 원래 두 그래프에 모두 맞는 입력만 남겨야 한다.",
  concepts: [4],
  pre: [],
  bundle: "교점의 위치",
  figure: {
    only: "두 점근선이 지나는 축의 눈금과 쌍곡선 위의 한 점의 두 좌표",
    both: "제곱근이 있는 그래프와 유리함수의 두 가지",
  },
  prompt:
    "그림과 같이 두 함수 $f(x)=@$, $g(x)=\\dfrac{k}{x-p}+q$의 그래프가 있다. 긴 두 점선은 $y=g(x)$의 점근선이다. 표시한 점은 $y=g(x)$ 위에 있다. 두 그래프가 만나는 모든 점의 $x$좌표를 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "축의 수는 정수이다. 무리함수의 시작점이 세로 점근선과 같거나 그 왼쪽이다.",
    when: "치환한 삼차식의 세 근 가운데 두 개가 양수이다. 음수인 한 근이나 점근선, 한쪽 교점만 쓰면 답이 바뀐다.",
    branch: BRANCH.join(" / "),
    load: "그림에서 점근선과 점 복원 · 삼차식의 인수 · 원식 확인",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, a, p, q, h, j, k) => [
      `h2f14:pole:${(a * (p - h)) / (q - j) ** 2}:${(k * a) / (q - j) ** 3}`,
    ],
    drop: (...g) => solve(...g).slips[0]!,
    audit(...g): false | string {
      const r = inverseCurveMeeting.make(...g);
      const [, a, p, q, h, j, k] = g;
      const { A, B, x, slips, L, R } = solve(...g);
      const other = p + (-L + Math.sqrt(R)) ** 2 / (4 * a);
      // 점근선을 서로 바꾸거나 좌표를 뒤집어 읽었을 때 얻는 식에 두 답을 대입한다.
      const wrong = [
        [j, h, (A - j) * (B - h)],
        [h, j, (B - h) * (A - j)],
        [h, j, -k],
      ] as const;
      for (const [X, Y, K] of wrong) {
        if (
          [x, other].every(
            (u) =>
              u !== X &&
              Math.abs(Math.sqrt(a * (u - p)) + q - Y - K / (u - X)) < 1e-8,
          )
        )
          return "점근선 또는 좌표 오독";
      }
      return slips.includes(r.answer) && "오류 후보";
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("교점을 읽는 그림");
    const [f, a, p, q, h, j, k] = g,
      { A, B, r, c, z, L, M, R, answer } = solve(...g);
    const inner = linear(a, -a * p),
      rad = `\\sqrt{${inner}}`,
      u = f ? `t^{2}${z}` : "t^{2}",
      H = minusText("x", h);
    const t1 = f ? `1+${root(R / 4)}` : ratio(`${-L}+${root(R)}`, "2");
    const m1: Marked = [
      `$p=${h}$, $q=${j}$이다. 점 $(${A},${B})$에서 $k=(${A}-${h})(${B}-${j})=${k}$이다.`,
      "두 점근선은 맞고 계수 계산에 실수가 있다.",
      "점과 점근선에서 바로 식을 세워도 된다.",
      "좌표 차 하나만 거꾸로 썼다.",
      undefined,
      { evidence: "점근선과 계수의 결정" },
    ];
    const m2: Marked = [
      `$t=${rad}$로 놓으면 $t\\ge 0$이고 $${a}(${H})=${u}$이다. $f(x)=g(x)$에서 $(t-${c})${f ? "(" + u + ")" : u}=${a * k}$이므로 $(t-${r})(t^{2}${L}t${M})=0$이다.`,
      "교점의 식은 맞고 전개에 실수가 있다.",
      "세로좌표로 풀어도 된다." + carry,
      "근호 밖의 상수를 빠뜨렸다.",
      undefined,
      { evidence: "교점의 식과 인수분해" },
    ];
    const m3: Marked = [
      `$t\\ge 0$이므로 $t=${r}$ 또는 $t=${t1}$이다. 둘 다 $t\\ne ${f ? 2 : 0}$이므로 분모는 $0$이 아니다. $x=${p}+${ratio("t^{2}", String(a))}$에서 두 $x$좌표는 ${answer}이다.`,
      "부호는 확인했으나 분모 확인이나 좌표 복원이 빠졌다.",
      `곱이 $${a * k}$이므로 $${u}\\ne 0$임을 보여도 된다.` + carry,
      "음의 근도 취했다.",
      undefined,
      { evidence: "부호와 분모 검토, 좌표 복원" },
    ];
    return {
      form: 0,
      branch: BRANCH[f]!,
      slots: [q ? plusText(rad, q) : rad],
      answer,
      figure: plot(drawing(...g)),
      answerError: conclusion,
      steps: [
        "점근선은 $x=p$, $y=q$이다.",
        m1,
        `교점에서는 $x${f ? "\\ge " : ">"}${p}$이다.`,
        m2,
        m3,
      ],
    };
  },
  check(s, _f, _opt, G) {
    const [, inner, delta] = s[0]!.match(/^\\sqrt\{([^}]+)\}([+-]\d+)?$/)!;
    const [a, b] = readLinear(inner!),
      q = Number(delta ?? 0),
      p = -b / a;
    const pairs = G.names.flatMap((name) => {
      const match = /^\$\((-?\d+), (-?\d+)\)\$$/.exec(name);
      return match ? [[Number(match[1]), Number(match[2])] as const] : [];
    });
    need(pairs.length === 1, "쌍곡선 위의 점");
    const [U, V] = pairs[0]!;
    const X = G.x[0]!,
      Y = G.y[0]!;
    const k = (U - X) * (V - Y);
    need(
      !!k && a > 0 && G.x.length === 1 && G.y.length === 1,
      "점근선과 한 점",
    );
    const F = (x: number) => Math.sqrt(a * x + b) + q - Y - k / (x - X);
    const xs: number[] = [];
    for (let i = -240; i <= 240; i++) {
      const x = i / 12;
      if (a * x + b >= 0 && x !== X && Math.abs(F(x)) < 1e-8) xs.push(x);
    }
    need(xs.length === 1, "유리수인 교점");
    const y = Math.sqrt(a * xs[0]! + b);
    const B = y + q - Y,
      C = a * (p - X) + B * y;
    const D = B * B - 4 * C;
    need(D > 0 && C < 0 && y > 0, "남은 두 후보의 부호");
    const z = (-B + Math.sqrt(D)) / 2,
      x = p + (z * z) / a;
    need(Math.abs(F(x)) < 1e-7 && x > xs[0]!, "교점에서 원래 두 식");
    const n = p + (B * B + D) / (4 * a),
      hi = Number.isInteger(n)
        ? `${n}+${root(D / 4)}`
        : ratio(`${2 * n}+${root(D)}`, "2");
    const ans = `$${ft(xs[0]!)}$, $${hi}$`;
    const left = X === p ? -2 : -3,
      right = X + (X === p ? 12 : 9),
      rise = 5,
      eps = Math.abs(k) / rise;
    const inverse = { type: "inverse" as const, k, xShift: X, yShift: Y };
    return withGraph(
      res(
        ans,
        [k, X, Y],
        [a * k, 0],
        [
          y,
          E(
            D % 4 === 0
              ? `${-B / 2}+${root(D / 4)}`
              : ratio(`${-B}+${root(D)}`, "2"),
          ),
        ],
      ),
      {
        equal: true,
        x: [X],
        y: [Y],
        dots: [{ at: [U, V], name: `$(${U}, ${V})$` }],
        curves: [
          {
            type: "radical",
            xShift: p,
            yShift: q,
            xScale: a,
            on: [p, right],
            name: "y=f(x)",
          },
          {
            ...inverse,
            on: [left, X - eps],
            name: "y=g(x)",
          },
          {
            ...inverse,
            on: [X + eps, right],
          },
        ],
        dashed: [
          [
            [X, Y - rise],
            [X, Y + rise],
          ],
          [
            [left, Y],
            [right, Y],
          ],
        ],
      },
    );
  },
});
