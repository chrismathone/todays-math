/**
 * 다섯 과목 새 판 — 공통수학2 (`gap2/common3.ts` 의 두 점 사이의 거리 · 직선 · 도형의 이동 · 무게중심 · 내분점 · 함수).
 */
import { eul, ga, ro } from "../../josa";
import { type Q, q, surd, surdTex } from "../../numbers";
import type { HighProblem } from "../../types";
import {
  fact,
  type FiveBook,
  type FivePatch,
  read,
  type Wrong,
} from "./shared";

type Pt = readonly [number, number];
type Line = readonly [number, number, number];
type Row = readonly [value: Wrong, why: string];

const at = ([x, y]: Pt) => `(${x}, ${y})`;
const num = (p: HighProblem) => Number(p.answer.slice(1, -1));
/** 발문의 점 `A(3, -2)` */
function point(p: HighProblem, name: string): Pt {
  const [x, y] = read(
    new RegExp(`\\$${name}\\((-?\\d+), (-?\\d+)\\)\\$`),
    p.content,
  );
  return [Number(x), Number(y)];
}
/** 정수인 것만 — 이 유형들의 답은 모두 정수(좌표)다. */
const whole = (rows: readonly Row[]): Row[] =>
  rows
    .filter(([v]) => typeof v !== "number" || Number.isInteger(v))
    .map(([v, why]) => [typeof v === "number" ? v + 0 : v, why]);
/** 정답과 여섯 배 넘게 벌어진 값과, 정답과 부호가 다른 셋째 값부터는 뒤로 미룬다. */
const nearFirst = (answer: number, rows: readonly Row[]): Row[] => {
  const [near, crossed, far]: [Row[], Row[], Row[]] = [[], [], []];
  const signs = new Set<number>();
  for (const r of whole(rows)) {
    const v = Number(r[0]);
    if (Math.abs(v) > 6 * Math.max(1, Math.abs(answer))) far.push(r);
    else if (v * answer > 0) near.push(r);
    else if (signs.size < 2 || signs.has(v)) {
      signs.add(v);
      near.push(r);
    } else crossed.push(r);
  }
  return [...near, ...crossed, ...far];
};
/** 계수의 글자 — `-` · `+` · 빈칸은 1 */
const co = (s: string) =>
  s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);

// ── H1-031 도형의 이동과 방정식 — 발문이 보기까지 품는다 ──
const movedShape = (): FivePatch => ({
  branch: "도형의 이동",
  mistakes: "built-in",
});

// ── H1-038 서로 같은 함수 ──
function equalFunctions(p: HighProblem): FivePatch {
  const [a, b] = [fact(p, "a"), fact(p, "b")];
  const [us, vs, f, g, ask] = read(
    /\\\{(-?\d+), (-?\d+)\\\}.*?\$f\(x\)=([^$]*)\$, \$g\(x\)=([^$]*)\$.*할 때, \$([^$]*)\$의/,
    p.content,
  ) as [string, string, string, string, "a+b" | "ab" | "a-b"];
  const [u, v] = [Number(us), Number(vs)];
  const val = (s: number, t: number) =>
    ask === "ab" ? s * t : ask === "a+b" ? s + t : s - t;
  const asked: Row[] =
    ask === "ab"
      ? [
          [a + b, "a와 b의 곱 대신 합을 구했다"],
          [a - b, "a와 b의 곱 대신 차를 구했다"],
        ]
      : ask === "a+b"
        ? [
            [a - b, "a와 b의 합 대신 차를 구했다"],
            [a * b, "a와 b의 합 대신 곱을 구했다"],
          ]
        : [
            [b - a, "빼는 차례를 바꾸어 b에서 a를 뺐다"],
            [a + b, "a와 b의 차 대신 합을 구했다"],
          ];
  const coefficient =
    "정의역을 보지 않고 두 식의 일차항의 계수와 상수항이 각각 같다고 보았다";
  const answer = val(a, b);
  if (f.endsWith("x+a")) {
    // f=mx+a, g=x²+bx+c 이고 정의역에 0 이 있다 — a=c 가 바로 나오고 남은 원소 t 에서 b 를 구한다.
    const m = co(f.slice(0, -"x+a".length));
    const t = u === 0 ? v : u;
    if (u !== 0 && v !== 0) throw new Error("정의역에 0 이 없다");
    return {
      branch: "두 함수에 미지수가 하나씩",
      mistakes: nearFirst(answer, [
        [val(a, m), coefficient],
        [
          val(a, m + t),
          t < 0
            ? `x=${t}${eul(String(t))} 대입할 때 x의 제곱을 -${t * t}${ro(String(t * t))} 셈했다`
            : `x=${t}${eul(String(t))} 대입한 식에서 x의 제곱의 값을 이항할 때 부호를 바꾸지 않았다`,
        ],
        ...asked,
        [val(a, -b), "b를 구할 때 마지막에 부호를 반대로 적었다"],
        [
          val(a, -m - t),
          `x=${t}${eul(String(t))} 대입한 식에서 f의 일차항의 값을 이항할 때 부호를 틀렸다`,
        ],
      ]),
    };
  }
  const al = g.includes("x^{2}") ? co(g.split("x^{2}")[0]!) : 0;
  const P = a - (1 - al) * (u + v);
  const fu = al * u * u + a * u + b;
  const r = fu - u * u - P * u;
  const F = (x: number) => x * x + P * x + r;
  const inside = (x: number) => x === u || x === v;
  const at0 = `x=${u}${eul(String(u))} 대입한 식에서`;
  const slip = P - (1 - al) * (u + v);
  return {
    branch: al === 0 ? "일차함수와 같게" : "이차함수와 같게",
    mistakes: nearFirst(answer, [
      ...(ask === "a+b" && !inside(1)
        ? ([
            [
              F(1) - al,
              "정의역에 없는 x=1에서도 함숫값이 같다고 보고 a+b를 구했다",
            ],
          ] as const)
        : []),
      ...(ask === "a-b" && !inside(-1)
        ? ([
            [
              al - F(-1),
              "정의역에 없는 x=-1에서도 함숫값이 같다고 보고 a-b를 구했다",
            ],
          ] as const)
        : []),
      [val(P, r), coefficient],
      ...(u === 0
        ? ([
            [
              val((F(v) - al * v * v + b) / v, b),
              `x=${v}${eul(String(v))} 대입한 식에서 b의 값을 이항할 때 부호를 바꾸지 않았다`,
            ],
          ] as const)
        : ([
            [
              val(a, fu - al * u * u + a * u),
              `${at0} a가 있는 항의 값을 이항할 때 부호를 바꾸지 않았다`,
            ],
          ] as const)),
      ...(al !== 0 && u !== 0
        ? ([
            [
              val(a, fu + al * u * u - a * u),
              `${at0} g의 이차항의 값을 이항할 때 부호를 바꾸지 않았다`,
            ],
          ] as const)
        : []),
      ...asked,
      [
        val(slip, fu - al * u * u - slip * u),
        "두 식을 변끼리 뺄 때 이차항의 값만 빼는 차례를 바꾸었다",
      ],
    ]),
  };
}

// ── H1-050 두 점에서 같은 거리에 있는 점 ──
function equidistantPoint(p: HighProblem): FivePatch {
  const [A, B] = [point(p, "A"), point(p, "B")];
  const [px, py] = [fact(p, "px"), fact(p, "py")];
  const [place] = read(/거리에 있는 (.*?) 위의/, p.content) as [string];
  const kind = place === "$x$축" ? "x" : place === "$y$축" ? "y" : "line";
  // P=(x0+x1·a, y0+y1·a)
  let [m, n] = [0, 0];
  if (kind === "line") {
    const [ms, ns] = read(/y=(-?\d*)x([+-]\d+)?\$/, `${place}`);
    m = co(ms!);
    n = Number(ns ?? 0);
  }
  const [x1, y0, y1] = kind === "y" ? [0, 0, 1] : [1, n, m];
  const a = kind === "y" ? py : px;
  const on = (t: number): Pt => [x1 * t + 0, y0 + y1 * t + 0];
  // AP² = (…)a² + P a + Q
  const lin = ([x, y]: Pt) => -2 * x * x1 + 2 * (y0 - y) * y1;
  const con = ([x, y]: Pt) => x * x + (y0 - y) ** 2;
  const [P1, P2, Q1, Q2] = [lin(A), lin(B), con(A), con(B)];
  const across = (t: Pt) => (kind === "x" ? t[1] : t[0]);
  const along = (t: Pt) => (kind === "x" ? t[0] : t[1]);
  const spot = (t: number, why: string): Row[] =>
    Number.isInteger(t) && t !== a && Math.abs(t) <= 40
      ? [[at(on(t)), why]]
      : [];
  const mid: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const midRow: Row[] = mid.every(Number.isInteger)
    ? [[at(mid), "선분 AB의 중점을 구했다"]]
    : [];
  const flip: Row[] = ([A, B] as const).flatMap((t, i) => {
    const c = along(t);
    if (kind === "line" || c >= 0) return [];
    const [p1, p2] = i === 0 ? [-P1, P2] : [P1, -P2];
    return spot(
      (Q2 - Q1) / (p1 - p2),
      `음수인 좌표 ${c}${eul(String(c))} 뺄 때 a+${-c}${eul(String(-c))} a-${-c}${ro(String(-c))} 적었다`,
    );
  });
  const missing =
    kind === "line"
      ? []
      : spot(
          along(mid),
          `두 점의 ${kind === "x" ? "y" : "x"}좌표를 생각하지 않고 ${kind}좌표의 차만 같게 놓았다`,
        );
  const unsquared =
    kind === "line"
      ? []
      : spot(
          (along(B) ** 2 +
            Math.abs(across(B)) -
            along(A) ** 2 -
            Math.abs(across(A))) /
            (P1 - P2),
          `${kind === "x" ? "y" : "x"}좌표의 차를 제곱하지 않고 더했다`,
        );
  const slopeAB = q(B[1] - A[1], B[0] - A[0]);
  const cross =
    kind === "x"
      ? A[0] - (A[1] * slopeAB.d) / slopeAB.n
      : kind === "y"
        ? A[1] - (A[0] * slopeAB.n) / slopeAB.d
        : (A[1] - n - (A[0] * slopeAB.n) / slopeAB.d) /
          (m - slopeAB.n / slopeAB.d);
  // 두 점의 y좌표의 부호를 모두 반대로 하거나 직선의 상수항을 빠뜨리고 푼 a
  const solve = (S: Pt, T: Pt) => (con(T) - con(S)) / (lin(S) - lin(T));
  const flipped: Row[] =
    kind === "line"
      ? spot(
          solve([A[0], -A[1]], [B[0], -B[1]]),
          "점 P의 y좌표에서 두 점의 y좌표를 뺄 때 부호를 반대로 했다",
        )
      : [];
  const noConst = solve([A[0], A[1] + y0], [B[0], B[1] + y0]);
  const lineOnly: Row[] =
    kind === "line" && n !== 0
      ? [
          ...(Number.isInteger(noConst)
            ? ([
                [
                  at([noConst + 0, m * noConst + 0]),
                  "직선의 방정식의 상수항을 빠뜨리고 점 P의 좌표를 정했다",
                ],
              ] as const)
            : []),
          [
            at([px, m * px]),
            "점 P의 y좌표를 구할 때 직선의 방정식의 상수항을 더하지 않았다",
          ],
        ]
      : [];
  // 답과 지나치게 먼 점은 쓰지 않는다
  const sumConst = (Q1 + Q2) / (P1 - P2);
  return {
    branch: kind === "line" ? "직선 위의 점" : "축 위의 점",
    mistakes: [
      ...flipped,
      ...(Math.abs(sumConst) <= 3 * Math.abs(a)
        ? spot(sumConst, "상수항을 이항할 때 부호를 바꾸지 않았다")
        : []),
      ...spot(
        (Q2 - Q1) / (P1 + P2),
        "a가 있는 항을 이항할 때 부호를 바꾸지 않았다",
      ),
      ...missing,
      ...(kind === "line" ? midRow : []),
      ...flip,
      ...unsquared,
      ...spot(
        2 * a,
        "완전제곱식을 전개할 때 일차항의 계수에 2를 곱하지 않았다",
      ),
      ...spot(-a, "a의 계수로 나눌 때 부호를 틀렸다"),
      ...lineOnly,
      ...spot(cross, "두 점 A, B를 지나는 직선과 만나는 점을 구했다"),
      ...midRow,
      ...(px !== py
        ? ([[at([py, px]), "x좌표와 y좌표의 자리를 바꾸어 적었다"]] as const)
        : []),
    ],
  };
}

// ── H1-053 두 직선의 교점을 지나고 한 직선에 평행한 직선 ──
const gcd = (x: number, y: number): number =>
  y === 0 ? Math.abs(x) : gcd(y, x % y);
function lineTex([A, B, C]: Line): string {
  const s = gcd(gcd(A, B), C) * (A < 0 ? -1 : 1);
  const [l, m, n] = [A / s, B / s, C / s];
  const term = (k: number, x: string) =>
    `${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${x}`;
  return `${term(l, "x").slice(1)}${term(m, "y")}${n === 0 ? "" : n < 0 ? n : `+${n}`}=0`;
}
const through = (A: number, B: number, [x, y]: Pt): Line => [
  A,
  B,
  -A * x - B * y,
];
function throughIntersection(p: HighProblem): FivePatch {
  const [px, py] = [fact(p, "px"), fact(p, "py")];
  const [l3] = read(/직선 \$([^$]*)=0\$에 평행한/, p.content) as [string];
  const [as, bs, cs] = read(/^(\d*)x([+-]\d*)y([+-]\d+)$/, l3) as [
    string,
    string,
    string,
  ];
  const [A, B, c3] = [co(as), co(bs), Number(cs)];
  const C = -A * px - B * py;
  if (p.content.includes("방정식을"))
    return {
      branch: "직선의 방정식",
      mistakes: [
        [
          lineTex(through(A, -B, [px, py])),
          "주어진 직선의 기울기의 부호를 반대로 읽었다",
        ],
        [
          lineTex(through(A, B, [-px, -py])),
          "교점의 좌표를 대입할 때 두 좌표의 부호를 반대로 했다",
        ],
        [
          lineTex(through(A, B, [py, px])),
          "교점의 x좌표와 y좌표를 바꾸어 대입했다",
        ],
        // 두 좌표의 부호만 다른 교점은 앞의 두 실수가 한 직선이 된다 — 기울기가 같은 보기를 채운다.
        ...(px === -py
          ? ([
              [
                lineTex(through(A, B, [-px, py])),
                "교점의 x좌표를 대입할 때 부호를 반대로 했다",
              ],
              [
                lineTex(through(A, B, [px, -py])),
                "교점의 y좌표를 대입할 때 부호를 반대로 했다",
              ],
            ] as const)
          : []),
        [lineTex(through(B, A, [px, py])), "기울기의 분모와 분자를 바꾸었다"],
        [
          lineTex(through(B, -A, [px, py])),
          "평행한 직선이 아니라 수직인 직선을 구했다",
        ],
      ],
    };
  // y=-(A/B)x+k 에서 묻는 자리 x0 (y절편은 0)
  const yint = p.content.includes("$y$절편");
  const x0 = yint ? 0 : Number(read(/점 \$\((-?\d+), a\)\$/, p.content)[0]);
  const y = (l: Line) => (-l[2] - l[0] * x0) / l[1];
  const good = num(p);
  return {
    branch: yint ? "y절편" : "지나는 점의 좌표",
    mistakes: nearFirst(good, [
      [
        y(through(A, -B, [px, py])),
        "주어진 직선의 기울기의 부호를 반대로 읽었다",
      ],
      [
        y([A, B, c3]),
        yint
          ? "교점을 쓰지 않고 주어진 직선의 y절편을 구했다"
          : "교점을 쓰지 않고 주어진 직선의 방정식에 대입했다",
      ],
      [y(through(A, B, [-px, py])), "교점의 x좌표를 뺄 때 부호를 반대로 했다"],
      [y(through(A, B, [px, -py])), "교점의 y좌표를 뺄 때 부호를 반대로 했다"],
      [y(through(A, B, [py, px])), "교점의 x좌표와 y좌표를 바꾸어 대입했다"],
      [y([A, B, -C]), "교점의 두 좌표의 부호를 모두 반대로 대입했다"],
      [y(through(B, A, [px, py])), "기울기의 분모와 분자를 바꾸었다"],
      [
        y(through(B, -A, [px, py])),
        "평행한 직선이 아니라 수직인 직선을 구했다",
      ],
    ]),
  };
}

// ── H1-057 무게중심 ──
function centroid(p: HighProblem): FivePatch {
  const [a, b] = [fact(p, "a"), fact(p, "b")];
  const ps = [point(p, "A"), point(p, "B"), point(p, "C")];
  const sum = 3 * (a + b);
  const without = (i: number) => (sum - ps[i]![0] - ps[i]![1]) / 2;
  const abs = ps.reduce((s, t) => s + Math.abs(t[0]) + Math.abs(t[1]), 0) / 3;
  return {
    branch: "무게중심",
    mistakes: nearFirst(a + b, [
      [a + 3 * b, "y좌표의 합을 3으로 나누지 않았다"],
      [3 * a + b, "x좌표의 합을 3으로 나누지 않았다"],
      [without(2), "무게중심 대신 선분 AB의 중점의 좌표로 셈했다"],
      [without(0), "무게중심 대신 선분 BC의 중점의 좌표로 셈했다"],
      [sum / 2, "좌표의 합을 3이 아니라 2로 나누었다"],
      [a - b, "a와 b의 합 대신 차를 구했다"],
      [sum, "좌표의 합을 3으로 나누지 않았다"],
      [abs, "음수인 좌표의 부호를 빠뜨리고 더했다"],
      [a * b, "a와 b의 합 대신 곱을 구했다"],
    ]),
  };
}

// ── H1-058 선분의 내분점 ──
function divideInternally(p: HighProblem): FivePatch {
  if (!p.content.includes("$a+b$의 값을"))
    return { branch: "내분점의 좌표", mistakes: "first" };
  const [px, py] = [fact(p, "px"), fact(p, "py")];
  const [A, B] = [point(p, "A"), point(p, "B")];
  const [ms, ns] = read(/\$(\d+):(\d+)\$/, p.content);
  const [m, n] = [Number(ms), Number(ns)];
  // 비를 거꾸로 쓴 점 — A 와 B 의 합에서 옳은 점을 뺀 것
  const [sx, sy] = [A[0] + B[0] - px, A[1] + B[1] - py];
  return {
    branch: "두 좌표의 합",
    mistakes: nearFirst(px + py, [
      [
        sx + sy,
        `${m}:${n}${ga(String(n))} 아니라 ${n}:${m}${ro(String(m))} 내분하는 점을 구했다`,
      ],
      [px + sy, "y좌표에서만 비의 두 수를 바꾸어 곱했다"],
      [sx + py, "x좌표에서만 비의 두 수를 바꾸어 곱했다"],
      [(sx + sy + px + py) / 2, "내분점 대신 선분 AB의 중점의 좌표로 셈했다"],
      [px - py, "a와 b의 합 대신 차를 구했다"],
      [
        px + py - A[0] - A[1],
        "점 A에서 움직인 만큼만 구하고 점 A의 좌표를 더하지 않았다",
      ],
      [px * py, "a와 b의 합 대신 곱을 구했다"],
    ]),
  };
}

// ── H1-063 두 점 사이의 거리 ──
function distanceBasic(p: HighProblem): FivePatch {
  const [A, B] = [point(p, "A"), point(p, "B")];
  const [u, v] = [Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])];
  const root = (r: number) => surdTex(surd(0, 1, r));
  const [sx, sy] = [A[0] + B[0], A[1] + B[1]];
  // 부호를 헷갈리는 것은 음수인 좌표가 있을 때다 — 그런 쪽을 먼저 쓴다.
  const signs: [boolean, Row][] = [
    [
      A[0] < 0 || B[0] < 0,
      [
        root(sx * sx + v * v),
        "x좌표의 차를 구할 때 부호를 틀려 두 좌표를 더했다",
      ],
    ],
    [
      A[1] < 0 || B[1] < 0,
      [
        root(u * u + sy * sy),
        "y좌표의 차를 구할 때 부호를 틀려 두 좌표를 더했다",
      ],
    ],
  ];
  return {
    branch: Number.isInteger(num(p)) ? "정수인 거리" : "근호가 있는 거리",
    mistakes: [
      [String(u + v), "x좌표의 차와 y좌표의 차를 제곱하지 않고 그대로 더했다"],
      ...signs.filter(([neg]) => neg).map(([, r]) => r),
      [
        root(Math.abs(u * u - v * v)),
        "x좌표의 차와 y좌표의 차의 제곱을 더하지 않고 뺐다",
      ],
      [
        root(u + v),
        "x좌표의 차와 y좌표의 차를 제곱하지 않고 더한 값의 제곱근을 구했다",
      ],
      ...signs.filter(([neg]) => !neg).map(([, r]) => r),
    ],
  };
}

// ── H1-064 두 직선이 이루는 각의 이등분선의 y절편 ──
function angleBisector(p: HighProblem): FivePatch {
  if (!p.content.includes("$y$절편"))
    return { branch: "직선의 방정식", mistakes: "first" };
  const [a1, b1, c1, a2, b2, c2] = (
    read(
      /두 직선 \$(\d*)x([+-]\d*)y([+-]\d+)=0\$, \$(\d*)x([+-]\d*)y([+-]\d+)=0\$/,
      p.content,
    ) as string[]
  ).map(co) as [number, number, number, number, number, number];
  const k = fact(p, "k");
  const cut = (s: number, c = 1): Q =>
    q(-(k * c1 + s * c * c2), k * b1 + s * b2);
  const answer = num(p);
  // 옳은 쪽의 부호 — `k·l1 + s·l2 = 0`
  const s = [1, -1].find((t) => {
    const y = cut(t);
    return y.d === 1 && y.n === answer;
  });
  if (!s) throw new Error("이등분선의 부호를 못 찾았다");
  const sign = /기울기가 양수인/.test(p.content) ? "음수" : "양수";
  const good = [k * a1 + s * a2, k * b1 + s * b2, k * c1 + s * c2] as const;
  return {
    branch: "y절편",
    mistakes: [
      [cut(-s), `기울기가 ${sign}인 이등분선의 y절편을 구했다`],
      [cut(s, -1), "괄호를 풀 때 상수항의 부호를 바꾸지 않았다"],
      [q(-answer), "y절편을 구할 때 상수항을 이항하면서 부호를 바꾸지 않았다"],
      [q(-good[2], good[0]), "y절편 대신 x절편을 구했다"],
      [q(-c1, b1), "이등분선이 아니라 주어진 직선의 y절편을 구했다"],
    ],
  };
}

// ── H1-069 선분의 수직이등분선 ──
function perpendicularBisector(p: HighProblem): FivePatch {
  if (!p.content.includes("상수 $k$의"))
    return { branch: "직선의 방정식", mistakes: "first" };
  const [A, B] = [point(p, "A"), point(p, "B")];
  const M: Pt = [fact(p, "mx"), fact(p, "my")];
  const y = Number(read(/점 \$\(k, (-?\d+)\)\$/, p.content)[0]);
  const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
  const k = num(p);
  // 점 T 를 지나고 기울기가 s/t 인 직선에서 y 좌표가 y 인 점의 x 좌표
  const x = (T: Pt, s: number, t: number) => T[0] + ((y - T[1]) * t) / s;
  return {
    branch: "지나는 점의 좌표",
    mistakes: nearFirst(k, [
      [
        2 * M[0] - k,
        "수직인 직선의 기울기를 구할 때 역수만 취하고 부호를 바꾸지 않았다",
      ],
      [k - 2 * M[0], "중점의 x좌표를 대입할 때 부호를 반대로 했다"],
      [
        x(M, dy, dx),
        "수직인 직선이 아니라 직선 AB와 기울기가 같은 직선을 구했다",
      ],
      [
        x(M, dy, -dx),
        "수직인 직선의 기울기를 구할 때 부호만 바꾸고 역수를 취하지 않았다",
      ],
      [x(A, -dx, dy), "중점이 아니라 점 A를 지나는 수직인 직선을 구했다"],
      [x(B, -dx, dy), "중점이 아니라 점 B를 지나는 수직인 직선을 구했다"],
      [
        x([2 * M[0], 2 * M[1]], -dx, dy),
        "중점의 좌표를 구할 때 2로 나누지 않았다",
      ],
      [
        x([M[0], -M[1]], -dx, dy),
        "중점의 y좌표를 대입할 때 부호를 반대로 했다",
      ],
      [
        x([(A[0] - B[0]) / 2, M[1]], -dx, dy),
        "중점의 x좌표를 구할 때 두 좌표를 더하지 않고 뺐다",
      ],
      [k - M[0], "마지막에 중점의 x좌표를 더하지 않았다"],
      [
        M[1] - (dx * (y - M[0])) / dy,
        `점 (k, ${y})의 ${y}${eul(String(y))} y가 아니라 x에 대입했다`,
      ],
    ]),
  };
}

const VERTICAL =
  "수직인 두 직선의 기울기의 곱이 -1임을 쓴다 — 다음 차시 «두 직선의 위치관계»의 내용이다";

export const BOOK: FiveBook = {
  "H1-031": {
    section: "대칭이동",
    patch: movedShape,
    drop: { 7: "v0과 대칭 · 평행이동 · 정답식 f(-x+1, y-2)=0 이 모두 같다" },
    extra: [101],
  },
  "H1-038": { section: "함수", patch: equalFunctions },
  "H1-050": {
    section: "두 점 사이의 거리(1)",
    patch: equidistantPoint,
    drop: { 5: "v3과 전개한 식의 두 변만 바뀌었고 답 (0, 7)도 같다" },
    extra: [112],
  },
  "H1-053": {
    section: "두 직선의 교점을 지나는 직선의 방정식",
    patch: throughIntersection,
    drop: { 5: VERTICAL, 6: VERTICAL, 7: VERTICAL, 9: VERTICAL },
    extra: [100, 119, 121, 123],
  },
  "H1-057": { section: "삼각형의 무게중심", patch: centroid },
  "H1-058": {
    section: "선분의 내분점",
    patch: divideInternally,
    shortOnly: {
      4: "두 점의 좌표의 합이 모두 -12라 어떤 비로 내분해도 답이 같다",
    },
  },
  "H1-063": {
    section: "두 점 사이의 거리(1)",
    patch: distanceBasic,
    drop: { 6: "v5와 두 좌표의 차가 2와 5로 같아 셈과 답이 같다" },
    extra: [100],
  },
  "H1-064": { section: "점과 직선 사이의 거리", patch: angleBisector },
  "H1-069": { section: "두 직선의 위치관계", patch: perpendicularBisector },
};
