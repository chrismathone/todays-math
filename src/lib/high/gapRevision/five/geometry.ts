/**
 * 다섯 과목 새 판 — 기하 네 유형(GE-001 ~ GE-004).
 *
 * 🔴 GE-002 는 처음 판에서 차시 셋에 따로 걸려 있다(열쇠가 «차시 + 유형»이다). `FiveBook` 은 유형마다
 * 차시가 하나라, 쌍곡선은 `BOOK` 에, 타원과 포물선은 `BOOK_ELLIPSE` · `BOOK_PARABOLA` 에 둔다.
 * 셋 다 열쇠가 달라 외부 번호는 겹치지 않는다.
 */
import {
  type Q,
  q,
  qAdd,
  qDiv,
  qEq,
  qMul,
  qSub,
  qTex,
  qValue,
  surd,
  surdTex,
} from "../../numbers";
import type { HighProblem } from "../../types";
import { fact, type FiveBook, type FivePatch, read } from "./shared";

type Cand = readonly [value: Q, why: string];
const qAbs = (x: Q): Q => q(Math.abs(x.n), x.d);
const half = (x: Q): Q => qMul(q(1, 2), x);

/** 점의 이름을 로마체로 — 수식 안의 대문자만 바꾼다. */
const roman = (text: string): string =>
  text.replace(/\$[^$]*\$/g, (seg) =>
    seg.replace(/(?<![\\A-Za-z])[A-Z]+'*/g, (m) => `\\mathrm{${m}}`),
  );

/**
 * 보기의 차례 — 정답과 크기가 먼 값은 뒤로 보낸다. 정답이 정수면 정수인 오답을, 분수면 분수인 오답 둘을 앞에 둔다
 * (정답만 꼴이 달라 눈에 띄지 않게).
 */
function inOrder(ans: Q, cands: readonly Cand[]): Cand[] {
  const size = (x: Q) => Math.abs(qValue(x) / qValue(ans));
  const near = cands.filter(([x]) => size(x) <= 8 && size(x) >= 1 / 8);
  const far = cands.filter(([x]) => size(x) > 8);
  const whole = near.filter(([x]) => x.d === 1);
  const frac = near.filter(([x]) => x.d > 1);
  return ans.d === 1
    ? [...whole, ...frac, ...far]
    : [...frac.slice(0, 2), ...whole, ...frac.slice(2), ...far];
}

// ── GE-001 세 점이 한 직선 위에 있을 벡터 조건 ──
/** `\vec{a}` · `\vec{b}` 의 계수. `k` 의 자리는 null */
function pairOf(tex: string): [number | null, number | null] {
  const [a, b] = read(/^(.*)\\vec\{a\}(.*)\\vec\{b\}$/, tex) as [
    string,
    string,
  ];
  const n = (s: string): number | null => {
    const t = s.replace("+", "");
    if (t === "k") return null;
    return t === "" ? 1 : t === "-" ? -1 : Number(t);
  };
  return [n(a), n(b)];
}

function collinear(p: HighProblem): FivePatch {
  const [mode, j, k] = [fact(p, "mode"), fact(p, "j"), fact(p, "k")];
  const i = 1 - j;
  const vec = (name: string) => {
    const [tex] = read(
      new RegExp(`overrightarrow\\{${name}\\}=([^$]*)\\$`),
      p.content,
    ) as [string];
    return pairOf(tex);
  };
  const mistakes: [Q, string][] = [];
  const add = (x: Q, why: string) => mistakes.push([x, why]);
  if (mode === 2) {
    const [ab, bc] = [vec("AB"), vec("BC")];
    const [di, dj, ei] = [ab[i]!, ab[j]!, bc[i]!];
    const s = q(ei, di);
    add(q(-k), "비례 상수의 부호를 놓쳤다");
    add(qMul(qAdd(s, q(1)), q(dj)), "벡터 BC가 아니라 벡터 AC의 계수를 구했다");
    add(q(ei - di + dj), "두 계수의 비가 아니라 차가 같다고 보았다");
    add(qDiv(q(dj), s), "비례 상수를 곱해야 할 자리에서 나누었다");
    add(s, "비례 상수의 값을 답했다");
    add(
      qMul(qSub(s, q(1)), q(dj)),
      "구한 계수에서 벡터 AB의 계수를 한 번 더 뺐다",
    );
  } else {
    const [A, B, C] = [vec("OA"), vec("OB"), vec("OC")];
    if (mode === 0) {
      const [di, dj, aj] = [B[i]! - A[i]!, B[j]! - A[j]!, A[j]!];
      const t = q(C[i]! - A[i]!, di);
      const move = qMul(t, q(dj));
      add(move, "점 A의 위치벡터의 계수를 빼지 않았다");
      add(qSub(move, q(aj)), "점 A의 위치벡터의 계수를 옮길 때 부호를 틀렸다");
      add(qSub(q(aj), move), "비례 상수의 부호를 놓쳤다");
      add(
        qAdd(q(B[j]!), move),
        "벡터 AC에서 구한 비례 상수를 벡터 BC의 계수에 썼다",
      );
      add(qAdd(q(aj), qDiv(q(dj), t)), "비례 상수를 거꾸로 하였다");
      add(
        q(aj + dj + C[i]! - A[i]! - di),
        "두 계수의 비가 아니라 차가 같다고 보았다",
      );
    } else {
      const [aj, cj] = [A[j]!, C[j]!];
      const t = q(C[i]! - A[i]!, B[i]! - A[i]!);
      const move = q(k - aj);
      add(move, "점 A의 위치벡터의 계수를 빼지 않았다");
      add(qSub(move, q(aj)), "점 A의 위치벡터의 계수를 옮길 때 부호를 틀렸다");
      add(qSub(q(aj), move), "비례 상수의 부호를 놓쳤다");
      if (!qEq(t, q(-1)))
        add(
          qDiv(qAdd(q(cj), qMul(t, q(aj))), qAdd(t, q(1))),
          "벡터 AC에서 구한 비례 상수를 벡터 BC의 계수에 썼다",
        );
      add(
        q(cj - (C[i]! - A[i]!) + (B[i]! - A[i]!)),
        "두 계수의 비가 아니라 차가 같다고 보았다",
      );
      add(qAdd(q(aj), qMul(t, q(cj - aj))), "비례 상수를 거꾸로 하였다");
      add(q(cj - (k - aj)), "점 A가 아니라 점 C의 위치벡터의 계수로 셈했다");
    }
  }
  return {
    branch: [
      "셋째 점의 위치벡터",
      "둘째 점의 위치벡터",
      "두 벡터를 바로 준 것",
    ][mode]!,
    content: roman(p.content),
    solution: roman(p.solution),
    // 답은 늘 정수다 — 분수가 되는 실수는 뒤에 둔다.
    mistakes: [
      ...mistakes.filter(([x]) => x.d === 1 && x.n !== 0),
      ...mistakes.filter(([x]) => x.d > 1 || x.n === 0),
    ],
  };
}

// ── GE-002 이차곡선의 접선과 두 축이 만드는 넓이 ──
const term = (n: number, v: string): string =>
  `${Math.abs(n) === 1 ? (n < 0 ? "-" : "") : n}${v}`;
const plus = (n: number, v = ""): string =>
  `${n < 0 ? "-" : "+"}${v === "" ? Math.abs(n) : term(Math.abs(n), v)}`;

/** 접선 `y=(기울기)x+(y절편)` 과 두 절편으로 해설의 끝 석 줄을 쓴다. */
function lastLines(line: string, xi: number, yi: number): string[] {
  const [w, h] = [Math.abs(xi), Math.abs(yi)];
  return [
    `정리하면 $${line}$이다.`,
    `$y=0$, $x=0$을 각각 대입하면 $x$절편은 $${xi}$, $y$절편은 $${yi}$이다.`,
    `따라서 구하는 넓이는 $\\dfrac{1}{2}\\times ${w}\\times ${h}=${qTex(q(w * h, 2))}$`,
  ];
}

const asking = (curve: string, x: number, y: number) =>
  `${curve} 위의 점 $(${x}, ${y})$에서의 접선과 $x$축 및 $y$축으로 둘러싸인 삼각형의 넓이를 구하시오.`;

/**
 * 채운 번호의 타원 `ax²+by²=c` 와 접점. 처음 판의 생성기는 크기와 두 축의 맞바꿈을 지우면 열 가지가 안 되어
 * 남은 것이 없다. 두 절편이 모두 정수인 접점만 둔다.
 */
const NEW_ELLIPSES: Readonly<
  Record<
    number,
    {
      a: number;
      b: number;
      c: number;
      x1: number;
      y1: number;
      std: boolean;
      line: string;
    }
  >
> = {
  201: { a: 4, b: 9, c: 72, x1: -3, y1: 2, std: true, line: "-2x+3y=12" },
  202: { a: 1, b: 5, c: 30, x1: 5, y1: -1, std: false, line: "x-y=6" },
  203: { a: 9, b: 4, c: 180, x1: 4, y1: 3, std: true, line: "3x+y=15" },
};

function ellipse(p: HighProblem, variant: number): FivePatch {
  const e = NEW_ELLIPSES[variant];
  if (!e) return central(false)(p);
  const { a, b, c, x1, y1, std, line } = e;
  if (a * x1 * x1 + b * y1 * y1 !== c) throw new Error("타원 위의 점이 아니다");
  const [xi, yi] = [c / (a * x1), c / (b * y1)];
  const curve = std
    ? `\\dfrac{x^{2}}{${c / a}}+\\dfrac{y^{2}}{${c / b}}=1`
    : `${term(a, "x^{2}")}${plus(b, "y^{2}")}=${c}`;
  const text = {
    content: asking(`타원 $${curve}$`, x1, y1),
    answer: `$${qTex(q(Math.abs(xi * yi), 2))}$`,
    // 첫 줄은 `central` 이 접점의 좌표를 넣은 꼴로 적는다.
    solution: ["", ...lastLines(line, xi, yi)].join("\n"),
  };
  return {
    ...text,
    ...central(false)({
      ...p,
      ...text,
      facts: { ...p.facts, a, b, c, x1, y1 },
    }),
  };
}

/** 타원 · 쌍곡선 `ax²±by²=c` */
const central =
  (hyper: boolean) =>
  (p: HighProblem): FivePatch => {
    const [a, b, c, x1, y1] = ["a", "b", "c", "x1", "y1"].map((k) =>
      fact(p, k),
    ) as [number, number, number, number, number];
    const std = p.content.includes("\\dfrac{x^{2}}");
    const [X, Y, C] = [Math.abs(x1), Math.abs(y1), Math.abs(c)];
    const [xi, yi] = [q(C, a * X), q(C, b * Y)];
    const tri = (w: Q, h: Q) => half(qMul(w, h));
    const area = tri(xi, yi);
    // 접점과 절편 사이의 거리 — 부호까지 본다.
    const xs = q(c, a * x1);
    const ys = q(c, (hyper ? -b : b) * y1);
    // 기울기의 부호만 뒤집은 직선이 만드는 넓이
    const D = a * x1 * x1 + (hyper ? 1 : -1) * b * y1 * y1;
    const flipped = q(D * D, 2 * a * b * X * Y);
    const cands: Cand[] = [
      [qMul(q(2), area), "삼각형의 넓이에서 1/2을 빠뜨렸다"],
      [
        tri(qAbs(qSub(q(x1), xs)), q(Y)),
        "y축 대신 접점에서 x축에 내린 수선으로 둘러싸인 삼각형의 넓이를 구했다",
      ],
      [tri(xi, q(Y)), "높이를 y절편이 아니라 접점의 y좌표로 보았다"],
      ...(!std && a > 1
        ? ([
            [qMul(q(a), area), "접선의 식에서 x의 항에 곱할 계수를 빠뜨렸다"],
          ] as const)
        : []),
      ...(!std && b > 1
        ? ([
            [qMul(q(b), area), "접선의 식에서 y의 항에 곱할 계수를 빠뜨렸다"],
          ] as const)
        : []),
      [tri(q(X), yi), "밑변을 x절편이 아니라 접점의 x좌표로 보았다"],
      [
        tri(q(X), qAbs(qSub(q(y1), ys))),
        "x축 대신 접점에서 y축에 내린 수선으로 둘러싸인 삼각형의 넓이를 구했다",
      ],
      [
        flipped,
        "접선의 기울기의 부호를 반대로 하고 접점을 지나는 직선으로 셈했다",
      ],
      [half(area), "삼각형의 넓이에서 1/2을 두 번 곱했다"],
      [
        qMul(q(1, 4), area),
        "접선의 식의 좌변에만 2를 곱하여 두 절편이 모두 절반이 되었다",
      ],
      [tri(q(C, a), yi), "x절편을 구할 때 접점의 x좌표로 나누지 않았다"],
    ];
    // 첫 줄은 접점의 좌표를 곡선의 식에 그대로 넣은 꼴로 적는다.
    const minus = hyper ? "-" : "+";
    const par = (n: number) => (n < 0 ? `(${n})` : String(n));
    const coef = (n: number) => (Math.abs(n) === 1 ? (n < 0 ? "-" : "") : n);
    let line: string;
    if (std) {
      const rhs = c < 0 ? -1 : 1;
      line = `\\dfrac{${coef(x1)}x}{${C / a}}${minus}\\dfrac{${coef(y1)}y}{${C / b}}=${rhs}`;
    } else {
      const left = a === 1 ? `${coef(x1)}x` : `${a}\\times ${par(x1)}\\times x`;
      const right =
        b === 1
          ? y1 < 0
            ? hyper
              ? `-(${coef(y1)}y)`
              : `${coef(y1)}y`
            : `${minus}${coef(y1)}y`
          : `${minus}${b}\\times ${par(y1)}\\times y`;
      line = `${left}${right}=${c}`;
    }
    const rest = p.solution.split("\n").slice(1);
    return {
      branch: `${std ? "표준형" : "정수 계수"}${hyper ? (c > 0 ? ", 초점이 x축" : ", 초점이 y축") : ""}`,
      solution: [
        `점 $(${x1}, ${y1})$에서의 접선의 방정식은 $${line}$이다.`,
        ...rest,
      ].join("\n"),
      mistakes: inOrder(
        area,
        cands.filter(([x]) => x.n > 0),
      ),
    };
  };

/**
 * 채운 번호의 포물선과 접점. 처음 판의 생성기는 접점의 비가 셋뿐이라 남은 것이 모두 크기만 다르다.
 * `line` 은 접선의 식을 정리한 꼴이다.
 */
const NEW_PARABOLAS: Readonly<
  Record<
    number,
    { upright: boolean; p4: number; x1: number; y1: number; line: string }
  >
> = {
  201: { upright: true, p4: -4, x1: 8, y1: -16, line: "y=-4x+16" },
  202: { upright: false, p4: 32, x1: 2, y1: -8, line: "y=-2x-4" },
  203: {
    upright: true,
    p4: 16,
    x1: 12,
    y1: 9,
    line: "y=\\dfrac{3}{2}x-9",
  },
  204: {
    upright: false,
    p4: -18,
    x1: -8,
    y1: 12,
    line: "y=-\\dfrac{3}{4}x+6",
  },
  205: {
    upright: false,
    p4: 16,
    x1: 25,
    y1: -20,
    line: "y=-\\dfrac{2}{5}x-10",
  },
};

function parabolaOf(p: HighProblem, variant: number): FivePatch {
  const e = NEW_PARABOLAS[variant];
  if (!e) return parabola(p);
  const { upright, p4, x1, y1, line } = e;
  const [s, t, s1, t1] = upright ? ["x", "y", x1, y1] : ["y", "x", y1, x1];
  if (s1 * s1 !== p4 * t1) throw new Error("포물선 위의 점이 아니다");
  const [xi, yi] = upright ? [x1 / 2, -y1] : [-x1, y1 / 2];
  const text = {
    content: asking(`포물선 $${s}^{2}=${term(p4, t)}$`, x1, y1),
    answer: `$${qTex(q(Math.abs(xi * yi), 2))}$`,
    solution: [
      `점 $(${x1}, ${y1})$에서의 접선의 방정식은 $${term(s1, s)}=${term(p4 / 2, "")}(${t}${plus(t1)})$이다.`,
      ...lastLines(line, xi, yi),
    ].join("\n"),
  };
  return {
    ...text,
    ...parabola({ ...p, ...text, facts: { ...p.facts, x1, y1, p4 } }),
  };
}

/** 포물선 `x²=4py` · `y²=4px` */
function parabola(p: HighProblem): FivePatch {
  const [x1, y1, p4] = [fact(p, "x1"), fact(p, "y1"), fact(p, "p4")];
  const upright = p.content.includes("포물선 $x^{2}");
  // 축에 수직인 쪽의 좌표 v, 축 방향의 좌표 u — 절편은 v/2 와 u 다.
  const [v, u] = (upright ? [x1, y1] : [y1, x1]).map(Math.abs) as [
    number,
    number,
  ];
  const area = q(v * u, 4);
  const other = q((p4 * p4) / 4);
  const [axis, foot] = upright ? ["x축", "y축"] : ["y축", "x축"];
  const cands: Cand[] = [
    [qMul(q(2), area), "삼각형의 넓이에서 1/2을 빠뜨렸다"],
    [other, `${upright ? "y²=4px" : "x²=4py"} 꼴의 접선의 식을 썼다`],
    [
      qMul(q(4), area),
      `${axis} 대신 접점에서 ${foot}에 내린 수선으로 둘러싸인 삼각형의 넓이를 구했다`,
    ],
    [half(area), "접선의 식에서 2p를 써야 할 자리에 p를 썼다"],
    [
      qAdd(q(v, 2), q(u)),
      "넓이가 아니라 원점에서 두 절편까지의 거리의 합을 구했다",
    ],
    [
      qMul(q(9, 2), area),
      `접선의 기울기를 ${upright ? "2배로" : "절반으로"} 잘못 구하고 접점을 지나는 직선으로 셈했다`,
    ],
  ];
  return {
    branch: `${upright ? "x²=4py" : "y²=4px"} 꼴, p가 ${p4 > 0 ? "양수" : "음수"}`,
    mistakes: inOrder(area, cands),
  };
}

// ── GE-003 포물선의 초점을 지나는 현과 수선의 길이 ──
function focalChord(p: HighProblem): FivePatch {
  const [mode, f, chord] = [fact(p, "mode"), fact(p, "p"), fact(p, "chord")];
  const sum = chord - 2 * f;
  const text = { content: roman(p.content), solution: roman(p.solution) };
  const none = "초점까지의 거리와 y축까지의 거리가 같다고 보았다";
  const one = "한 점에서만 초점의 x좌표만큼의 차이를 생각했다";
  const twice = "준선을 직선 x=-p가 아니라 직선 x=-2p로 보았다";
  if (mode === 0)
    return {
      ...text,
      branch: "두 수선의 길이의 합",
      mistakes: [
        [chord, none],
        [chord - f, one],
        [chord - 4 * f, twice],
        [chord + 2 * f, "빼야 할 길이를 더했다"],
      ],
    };
  if (mode === 1)
    return {
      ...text,
      branch: "현의 길이",
      mistakes: [
        [sum, none],
        [sum + f, one],
        [sum - 2 * f, "더해야 할 길이를 뺐다"],
        [sum + 4 * f, twice],
      ],
    };
  if (mode === 2)
    return {
      ...text,
      branch: "중점과 y축 사이의 거리",
      mistakes: [
        [q(chord, 2), "중점에서 y축이 아니라 준선까지의 거리를 구했다"],
        [q(sum), "두 수선의 길이의 합을 2로 나누지 않았다"],
        [q(chord - f, 2), one],
        [q(chord - 4 * f, 2), twice],
        [q(chord + 2 * f, 2), "빼야 할 길이를 더했다"],
      ],
    };
  const h = surd(0, 1, 4 * f * chord);
  const area = (n: number, d = 2) => surdTex(surd(0, n * h.b, h.r, d));
  return {
    ...text,
    branch: "사다리꼴의 넓이",
    mistakes: [
      [area(chord), none],
      [area(sum, 1), "사다리꼴의 넓이에서 1/2을 빠뜨렸다"],
      [area(chord - f), one],
      [area(chord - 4 * f), twice],
      [area(chord + 2 * f), "빼야 할 길이를 더했다"],
    ],
  };
}

// ── GE-004 쌍곡선의 주축의 길이 ──
function transverse(p: HighProblem): FivePatch {
  const mode = fact(p, "mode");
  // v6 · v7(점근선과 한 점)은 이미 열려 있다.
  if (mode === 2) return { branch: "점근선과 한 점", mistakes: "first" };
  const A2 = fact(p, "A2n") / fact(p, "A2d");
  const B2 = fact(p, "B2n") / fact(p, "B2d");
  const root = (n: number, times = 1) => surdTex(surd(0, times, n));
  const swapped = "켤레축의 길이를 구했다";
  const single = "중심에서 꼭짓점까지의 거리만 구했다";
  const focal = "두 초점 사이의 거리를 구했다";
  if (mode === 0) {
    const diff = Math.abs(A2 - B2);
    // 타원처럼 두 제곱의 차가 c² 이라고 보면 비는 그대로이고 배율만 바뀐다.
    const c2 = A2 + B2;
    const s = surd(0, 2 * Math.sqrt(A2), c2 * diff, diff);
    return {
      branch: "초점과 점근선",
      content: roman(p.content),
      solution: roman(p.solution),
      mistakes: [
        [root(B2, 2), swapped],
        [root(A2), single],
        [root(c2, 2), focal],
        ...(surdTex(s).length < 24
          ? ([
              [surdTex(s), "초점의 좌표에서 두 제곱의 합이 아니라 차를 썼다"],
            ] as const)
          : []),
        [root(A2, 4), "주축의 길이를 한 번 더 2배 하였다"],
      ],
    };
  }
  const up = fact(p, "up") === 1;
  const [h, two, far] = read(
    /\\overline\{PF\}=(\d+)\$[\s\S]*\\overline\{FF'\}=(\d+)\$[\s\S]*\}=(\d+)\$이다/,
    p.solution,
  ).map(Number) as [number, number, number];
  const ans = far - h;
  const solution = [
    "쌍곡선 위의 점에서 두 초점까지의 거리의 차는 주축의 길이와 같다.",
    `두 점 $P$, $F$의 $${up ? "y" : "x"}$좌표가 같고 두 초점이 $${up ? "y" : "x"}$축 위에 있으므로 $\\angle PFF'=90^\\circ$이다.`,
    `$\\overline{PF}=${h}$, $\\overline{FF'}=${two}$이므로 $\\overline{PF'}=\\sqrt{${two}^{2}+${h}^{2}}=${far}$이다.`,
    `따라서 주축의 길이는 $\\overline{PF'}-\\overline{PF}=${far}-${h}=${ans}$`,
  ].join("\n");
  return {
    branch: "초점과 한 점",
    content: roman(p.content),
    solution: roman(solution),
    mistakes: [
      [far + h, "타원처럼 두 초점까지의 거리의 합을 구했다"],
      [root(A2), single],
      [two, focal],
      [root(B2, 2), swapped],
      [two - h, "두 초점 사이의 거리에서 선분 PF의 길이를 뺐다"],
    ],
  };
}

const HALF_TURN = "원점에 대하여 대칭인 점이라 풀이와 정답이 같다";

export const BOOK: FiveBook = {
  "GE-001": { section: "벡터의 실수배", patch: collinear },
  "GE-002": {
    section: "쌍곡선의 접선의 방정식",
    patch: central(true),
    drop: {
      3: `v2와 같은 곡선이고 ${HALF_TURN}`,
      4: "v0에서 x와 y를 맞바꾸고 크기만 줄인 것이다",
      8: "v0에서 x와 y를 맞바꾸고 크기만 줄인 것이다",
      9: `v5와 같은 곡선이고 ${HALF_TURN}`,
    },
    extra: [100, 101, 106, 109],
  },
  "GE-003": {
    section: "포물선",
    patch: focalChord,
    drop: {
      3: "v1과 포물선 · 묻는 것이 같고 주어진 합만 다르다",
      4: "점 B가 y축에 붙어 그림에서 H₂와 겹쳐 보인다",
      7: "v6과 발문이 같다",
      8: "v0과 포물선 · 묻는 것이 같고 현의 길이만 다르며, 그림에서 점 B가 y축에 붙는다",
      9: "v8의 길이를 모두 절반으로 줄인 것이다",
    },
    extra: [110, 112, 113, 115, 151],
  },
  "GE-004": {
    section: "쌍곡선",
    patch: transverse,
    drop: {
      2: "v0과 푸는 식이 같고 주축의 길이까지 같다",
      8: "v1에서 x와 y를 맞바꾸고 길이를 모두 2배 한 것이다",
    },
    extra: [114, 190],
  },
};

export const BOOK_ELLIPSE: FiveBook = {
  "GE-002": {
    section: "타원의 접선의 방정식",
    patch: ellipse,
    drop: {
      0: "정리한 접선의 두 절편이 v3과 같은 5, 5라 마지막 셈이 같다",
      6: "v2에서 x와 y를 맞바꾼 것이다",
      7: "v2에서 x와 y를 맞바꾼 것이다",
      8: "v3에서 x와 y를 맞바꾼 것이다",
      9: "v4의 길이를 모두 2배 한 것이다",
    },
    extra: [107, 163, 201, 202, 203],
  },
};

export const BOOK_PARABOLA: FiveBook = {
  "GE-002": {
    section: "포물선의 접선의 방정식",
    patch: parabolaOf,
    drop: {
      2: "v1에서 부호를 바꾸고 길이를 모두 절반으로 줄인 것이다",
      3: "v2의 길이를 모두 4배 한 것이다",
      4: "v0에서 부호를 바꾸고 길이를 모두 5/7로 줄인 것이다",
      7: "v0의 길이를 모두 1/7로 줄인 것이다",
      9: "v5의 길이를 모두 3배 한 것이다",
    },
    extra: [201, 202, 203, 204, 205],
  },
};
