/** 기출 «고르는 형식» 보강 — 중2 (2026-12-22). 틀과 약속은 `chooseShared.ts`. */
import { intBetween, pick } from "../elementary/rng";
import type { Rng } from "../elementary/types";
import {
  box,
  chooseDef,
  M,
  oneOf,
  topic,
  type Body,
  type Maker,
} from "./chooseShared";
import { attempt, intNonzero, pickDistinct, poly, shuffle } from "./m1Shared";
import { eulReul } from "./m2Josa";
import { q, texQ } from "./textbookArithmetic";
import type { TypeEntry } from "./types";

const def = (
  section: string,
  id: string,
  title: string,
  difficulty: "기본" | "응용",
  make: (rng: Rng) => Body,
) => chooseDef("중2", section, id, title, difficulty, make);

const coin = (rng: Rng) => rng() < 0.5;
const RIGHT = (want: boolean) => (want ? "옳은" : "옳지 않은");
const lin = (a: number, b: number) => poly(0, a, b);
/** 정해진 참거짓의 글만 내는 짓개. */
const fixed =
  (ok: boolean, f: (rng: Rng) => [string, string]): Maker =>
  (rng, want) => {
    if (want !== ok) return null;
    const [t, why] = f(rng);
    return { t, ok, why };
  };

// ── 평행사변형 ───────────────────────────────────────────────────────

const L = (s: string) => `\\overline{${s}}`;
const cm = (n: number) => `${n}\\,\\mathrm{cm}`;
const deg = (n: number) => `${n}^\\circ`;
const two = (rng: Rng) =>
  pickDistinct(rng, [3, 4, 5, 6, 7, 8, 9, 10], 2) as [number, number];
const ang = (rng: Rng) =>
  pick(rng, [50, 55, 60, 65, 70, 75, 80, 100, 105, 110, 115, 120, 125]);

const PARALLELOGRAM: readonly Maker[] = [
  fixed(true, (r) => {
    const [a, b] = two(r);
    return [
      M(`${L("AB")}=${L("DC")}=${cm(a)}`) +
        ", " +
        M(`${L("AD")}=${L("BC")}=${cm(b)}`),
      "두 쌍의 대변의 길이가 각각 같으므로 평행사변형이다.",
    ];
  }),
  fixed(true, (r) => {
    const [a] = two(r);
    return [
      M(`${L("AB")}\\parallel${L("DC")}`) +
        ", " +
        M(`${L("AB")}=${L("DC")}=${cm(a)}`),
      "한 쌍의 대변이 평행하고 그 길이가 같으므로 평행사변형이다.",
    ];
  }),
  fixed(true, (r) => {
    const a = ang(r);
    return [
      M(`\\angle A=\\angle C=${deg(a)}`) +
        ", " +
        M(`\\angle B=${deg(180 - a)}`),
      `${M(`\\angle D=${deg(180 - a)}`)}이므로 두 쌍의 대각의 크기가 각각 같아 평행사변형이다.`,
    ];
  }),
  fixed(true, (r) => {
    const [a, b] = two(r);
    return [
      M(`${L("OA")}=${L("OC")}=${cm(a)}`) +
        ", " +
        M(`${L("OB")}=${L("OD")}=${cm(b)}`),
      "두 대각선이 서로를 이등분하므로 평행사변형이다.",
    ];
  }),
  fixed(true, (r) => {
    const a = ang(r);
    const [b] = two(r);
    return [
      M(`\\angle A=${deg(a)}`) +
        ", " +
        M(`\\angle B=${deg(180 - a)}`) +
        ", " +
        M(`${L("AD")}=${L("BC")}=${cm(b)}`),
      `${M(`\\angle A+\\angle B=${deg(180)}`)}이므로 ${M(`${L("AD")}\\parallel${L("BC")}`)}이고, 그 길이가 같으므로 평행사변형이다.`,
    ];
  }),
  fixed(false, (r) => {
    const [a, b] = two(r);
    return [
      M(`${L("AB")}=${L("BC")}=${cm(a)}`) +
        ", " +
        M(`${L("CD")}=${L("DA")}=${cm(b)}`),
      "이웃한 두 변의 길이가 같을 뿐 대변의 길이가 다르므로 평행사변형이 아니다.",
    ];
  }),
  fixed(false, (r) => {
    const [a, b] = two(r);
    return [
      M(`${L("OA")}=${L("OB")}=${cm(a)}`) +
        ", " +
        M(`${L("OC")}=${L("OD")}=${cm(b)}`),
      "두 대각선이 서로를 이등분하지 않으므로 평행사변형이 아니다.",
    ];
  }),
  fixed(false, (r) => {
    const [a] = two(r);
    return [
      M(`${L("AB")}\\parallel${L("DC")}`) +
        ", " +
        M(`${L("AD")}=${L("BC")}=${cm(a)}`),
      "평행한 대변과 길이가 같은 대변이 서로 다르므로 등변사다리꼴일 수 있다.",
    ];
  }),
  fixed(false, (r) => {
    const a = ang(r);
    return [
      M(`\\angle A=${deg(a)}`) + ", " + M(`\\angle B=${deg(180 - a)}`),
      `${M(`${L("AD")}\\parallel${L("BC")}`)}인 것만 알 수 있으므로 사다리꼴일 수 있다.`,
    ];
  }),
  fixed(false, (r) => {
    const [a] = two(r);
    return [
      M(`${L("AB")}=${L("BC")}=${cm(a)}`) +
        ", " +
        M(`${L("AC")}\\perp${L("BD")}`),
      `${M(L("CD"))}, ${M(L("DA"))}의 길이를 알 수 없다. 두 대각선이 수직이고 ${M(`${L("AB")}=${L("BC")}`)}이지만 평행사변형이 아닌 사각형이 있다.`,
    ];
  }),
  fixed(false, (r) => {
    const a = pick(r, [60, 65, 70, 75, 80, 85]);
    return [
      M(`\\angle A=\\angle B=${deg(a)}`) +
        ", " +
        M(`\\angle C=\\angle D=${deg(180 - a)}`),
      "대각의 크기가 서로 다르므로 평행사변형이 아니다.",
    ];
  }),
];

// ── 순환소수 ─────────────────────────────────────────────────────────

type Rec = { int: number; pre: string; cyc: string };
const recTex = ({ int, pre, cyc }: Rec) =>
  `${int}.${pre}${
    cyc.length === 1
      ? `\\dot{${cyc}}`
      : `\\dot{${cyc[0]}}${cyc.slice(1, -1)}\\dot{${cyc.at(-1)}}`
  }`;
const recTop = (r: Rec) =>
  Number(`${r.int}${r.pre}${r.cyc}`) - Number(`${r.int}${r.pre}`);
const recBottom = (r: Rec) =>
  Number("9".repeat(r.cyc.length) + "0".repeat(r.pre.length));
const recordOf = (
  rng: Rng,
  cycle: number,
  pre: number,
  int: number,
): Rec | null => {
  const cyc = Array.from({ length: cycle }, () => intBetween(rng, 0, 9)).join(
    "",
  );
  const head = pre ? String(intBetween(rng, 0, 9)) : "";
  if (new Set(cyc).size === 1 && (cycle > 1 || cyc === "0" || cyc === "9"))
    return null;
  if (cycle === 3 && new Set(cyc).size < 2) return null;
  if (head && head === cyc.at(-1)) return null; // 순환마디가 앞으로 당겨진다
  if (int === 0 && Number(head + cyc) === 0) return null;
  return { int, pre: head, cyc };
};
const fracTex = (n: number, d: number) => texQ(q(n, d));

function repeatingTalk(rng: Rng): Body {
  const r = attempt(200, () => {
    const cycle = pick(rng, [2, 2, 3]);
    return recordOf(rng, cycle, coin(rng) ? 1 : 0, intBetween(rng, 0, 3));
  });
  const digits = r.pre + r.cyc.repeat(4);
  const long = `${r.int}.${digits.slice(0, 9)}\\cdots`;
  const hi = r.pre.length + r.cyc.length;
  const lo = r.pre.length;
  const x = (k: number) => (k === 0 ? "x" : `${10 ** k}x`);
  const shift = r.cyc.slice(1) + r.cyc[0];
  const right = fracTex(recTop(r), recBottom(r));
  const naive = Number(`${r.int}${r.pre}${r.cyc}`);
  const want = coin(rng);
  return oneOf(
    rng,
    `순환소수 $x=${long}$에 대한 설명으로 ${RIGHT(want)} 것을 고르시오.`,
    [
      topic(
        [
          [
            "$x$는 유리수이다.",
            "순환소수는 분수로 나타낼 수 있으므로 유리수이다.",
          ],
        ],
        [
          [
            "$x$는 유리수가 아니다.",
            "순환소수는 분수로 나타낼 수 있으므로 유리수이다.",
          ],
        ],
      ),
      topic(
        [
          [
            "$x$는 무한소수이다.",
            "소수점 아래에 $0$이 아닌 숫자가 무한히 많으므로 무한소수이다.",
          ],
        ],
        [
          [
            "$x$는 유한소수이다.",
            "소수점 아래에 $0$이 아닌 숫자가 무한히 많으므로 무한소수이다.",
          ],
        ],
      ),
      (_r, ok) => ({
        t: `순환마디는 ${M(ok ? r.cyc : shift)}이다.`,
        ok,
        why: `소수점 아래에서 처음으로 되풀이되는 부분은 ${M(r.cyc)}이다.`,
      }),
      (_r, ok) => {
        const wrong = r.pre
          ? recTex({ int: r.int, pre: "", cyc: r.pre + r.cyc })
          : recTex({ int: r.int, pre: r.cyc[0]!, cyc: r.cyc.slice(1) });
        return {
          t: `점을 찍어 ${M(`x=${ok ? recTex(r) : wrong}`)}과 같이 나타낸다.`,
          ok,
          why: `순환마디의 양 끝의 숫자 위에 점을 찍어 ${M(`x=${recTex(r)}`)}과 같이 나타낸다.`,
        };
      },
      (_r, ok) => {
        const wrong = fracTex(naive, recBottom(r));
        if (r.int === 0 && r.pre === "") {
          const w = fracTex(naive, 10 ** r.cyc.length);
          return {
            t: `분수로 나타내면 ${M(ok ? right : w)}이다.`,
            ok,
            why: `${M(`x=${right}`)}이다.`,
          };
        }
        if (wrong === right) return null;
        return {
          t: `분수로 나타내면 ${M(ok ? right : wrong)}이다.`,
          ok,
          why: `${M(`x=\\dfrac{${naive}-${Number(`${r.int}${r.pre}`)}}{${recBottom(r)}}=${right}`)}이다.`,
        };
      },
      (_r, ok) => {
        const a = `${x(hi)}-${x(lo)}`;
        const b = `${x(hi - 1)}-${x(lo)}`;
        if (hi - 1 === lo) return null;
        return {
          t: `${M(ok ? a : b)}의 값은 정수이다.`,
          ok,
          why: `소수점 아래의 부분이 같은 두 수는 ${M(x(hi))}와 ${M(x(lo))}이므로 ${M(a)}의 값이 정수이다.`,
        };
      },
    ],
    want,
  );
}

const repeatingFraction: Maker = (rng, ok) => {
  const r = recordOf(
    rng,
    pick(rng, [1, 1, 2, 2, 3]),
    pick(rng, [0, 0, 1]),
    pick(rng, [0, 0, 1, 2]),
  );
  if (!r) return null;
  const top = recTop(r);
  const right = fracTex(top, recBottom(r));
  const naive = Number(`${r.int}${r.pre}${r.cyc}`);
  const wrong =
    r.int > 0 || r.pre
      ? fracTex(naive, recBottom(r))
      : fracTex(top, recBottom(r) * 10);
  if (right === wrong || !right.includes("frac")) return null;
  return {
    t: M(`${recTex(r)}=${ok ? right : wrong}`),
    ok,
    why: M(`${recTex(r)}=${right}`),
  };
};

// ── 지수법칙 ─────────────────────────────────────────────────────────

const p = (b: string, e: number) => (e === 1 ? b : `${b}^{${e}}`);
const EXPONENTS: readonly Maker[] = (
  [
    (x, _y, m, n) => [`${p(x, m)}\\times ${p(x, n)}`, p(x, m + n), p(x, m * n)],
    (x, _y, m, n) => [`(${p(x, m)})^{${n}}`, p(x, m * n), p(x, m + n)],
    (x, _y, m, n) => [
      `${p(x, m * n)}\\div ${p(x, n)}`,
      p(x, m * n - n),
      p(x, m),
    ],
    (x, _y, m) => [`${p(x, m)}\\div ${p(x, m)}`, "1", "0"],
    (x, _y, m, n) => [
      `${p(x, m)}\\div ${p(x, m + n)}`,
      `\\dfrac{1}{${p(x, n)}}`,
      p(x, n),
    ],
    (x, _y, m, n, k) => [
      `(-${k}${p(x, m)})^{${n}}`,
      `${n % 2 ? "-" : ""}${k ** n}${p(x, m * n)}`,
      `${n % 2 ? "-" : ""}${k * n}${p(x, m * n)}`,
    ],
    (x, _y, m, n, k) => [
      `\\left(\\dfrac{${p(x, m)}}{${k}}\\right)^{${n}}`,
      `\\dfrac{${p(x, m * n)}}{${k ** n}}`,
      `\\dfrac{${p(x, m * n)}}{${k}}`,
    ],
    (x, y, m, n) => [
      `(${x}${p(y, m)})^{${n}}`,
      `${p(x, n)}${p(y, m * n)}`,
      `${x}${p(y, m * n)}`,
    ],
    (x, _y, m, n) => [
      `${p(x, m)}\\times (${p(x, 2)})^{${n}}`,
      p(x, m + 2 * n),
      p(x, (m + 2) * n),
    ],
  ] as ((
    x: string,
    y: string,
    m: number,
    n: number,
    k: number,
  ) => [string, string, string])[]
).map((f) => (rng, ok) => {
  const [x, y] = pick(rng, [
    ["a", "b"],
    ["x", "y"],
  ] as const);
  const [lhs, right, wrong] = f(
    x,
    y,
    intBetween(rng, 2, 6),
    intBetween(rng, 2, 4),
    intBetween(rng, 2, 3),
  );
  if (right === wrong) return null;
  return {
    t: M(`${lhs}=${ok ? right : wrong}`),
    ok,
    why: M(`${lhs}=${right}`),
  };
});

// ── 닮음 ─────────────────────────────────────────────────────────────

const RAD = Math.PI / 180;
function similarQuads(rng: Rng): Body {
  const [m, n] = pick(rng, [
    [2, 3],
    [3, 4],
    [3, 5],
    [4, 5],
  ] as const);
  const [ab, bc, cd] = attempt(100, () => {
    const v = [
      intBetween(rng, 3, 5),
      intBetween(rng, 5, 6),
      intBetween(rng, 3, 5),
    ] as const;
    // 두 변이 같으면 «대응변을 잘못 짚은» 거짓 보기가 참이 된다.
    return new Set(v).size < 3 ? null : v;
  });
  const B = pick(rng, [70, 75, 80, 85]);
  const C = pick(
    rng,
    [60, 65, 70, 100, 105].filter((v) => v !== B && v + B !== 180),
  );
  const u = 140 / (bc * n);
  const quad = (k: number, ox: number) => {
    const s = k * u * 1.15;
    return {
      B: [ox, 130],
      C: [ox + bc * s, 130],
      A: [ox + ab * s * Math.cos(B * RAD), 130 - ab * s * Math.sin(B * RAD)],
      D: [
        ox + bc * s - cd * s * Math.cos(C * RAD),
        130 - cd * s * Math.sin(C * RAD),
      ],
    };
  };
  const s = quad(m, 20);
  const b = quad(n, s.C[0]! + 75);
  const r2 = (v: number[]) => v.map((t) => Math.round(t * 100) / 100);
  const S = "\\square ABCD";
  const T = "\\square EFGH";
  const want = coin(rng);
  const g = `${m}:${n}`;
  return {
    ...oneOf(
      rng,
      `다음 그림에서 두 사각형 $ABCD$와 $EFGH$가 서로 닮은 도형이고 점 $A$, $B$, $C$, $D$에 대응하는 점이 차례로 $E$, $F$, $G$, $H$일 때, 설명으로 ${RIGHT(want)} 것을 고르시오.`,
      [
        (_r, ok) => ({
          t: `${M(`${L("EF")}=${cm(ok ? ab * n : ab * m + (bc * n - bc * m))}`)}이다.`,
          ok,
          why: `${M(`${L("AB")}:${L("EF")}=${g}`)}이므로 ${M(`${L("EF")}=${cm(ab * n)}`)}이다.`,
        }),
        (_r, ok) => ({
          t: `${M(`${L("CD")}=${cm(ok ? cd * m : cd * n + (bc * n - bc * m))}`)}이다.`,
          ok,
          why: `${M(`${L("CD")}:${L("GH")}=${g}`)}이므로 ${M(`${L("CD")}=${cm(cd * m)}`)}이다.`,
        }),
        (_r, ok) => ({
          t: `${M(`\\angle B=${deg(ok ? B : C)}`)}이다.`,
          ok,
          why: `대응각의 크기는 같으므로 ${M(`\\angle B=\\angle F=${deg(B)}`)}이다.`,
        }),
        (_r, ok) => ({
          t: `${M(`\\angle C=${deg(ok ? C : 180 - B)}`)}이다.`,
          ok,
          why: `대응각의 크기는 같으므로 ${M(`\\angle C=\\angle G=${deg(C)}`)}이다.`,
        }),
        (_r, ok) => ({
          t: `${M(S)}와 ${M(T)}의 닮음비는 ${M(ok ? g : `${m * m}:${n * n}`)}이다.`,
          ok,
          why: `${M(`${L("BC")}:${L("FG")}=${bc * m}:${bc * n}=${g}`)}이므로 닮음비는 ${M(g)}이다.`,
        }),
        (_r, ok) => ({
          t: `${M(S)}와 ${M(T)}의 넓이의 비는 ${M(ok ? `${m * m}:${n * n}` : g)}이다.`,
          ok,
          why: `넓이의 비는 닮음비의 제곱의 비이므로 ${M(`${m * m}:${n * n}`)}이다.`,
        }),
        (_r, ok) => ({
          t: `${M(L("AD"))}에 대응하는 변은 ${M(L(ok ? "EH" : "FG"))}이다.`,
          ok,
          why: `점 $A$, $D$에 대응하는 점이 각각 $E$, $H$이므로 ${M(L("AD"))}에 대응하는 변은 ${M(L("EH"))}이다.`,
        }),
      ],
      want,
      { m, n, ab, bc, cd, B, C },
    ),
    figureSpec: {
      version: 2,
      points: {
        A: r2(s.A),
        B: r2(s.B),
        C: r2(s.C),
        D: r2(s.D),
        E: r2(b.A),
        F: r2(b.B),
        G: r2(b.C),
        H: r2(b.D),
      },
      segments: Object.fromEntries(
        ["AB", "BC", "CD", "DA", "EF", "FG", "GH", "HE"].map((v) => [
          v,
          [v[0], v[1]],
        ]),
      ),
      angles: {
        aF: { vertex: "F", points: ["E", "G"], label: `${B}°` },
        aG: { vertex: "G", points: ["F", "H"], label: `${C}°` },
      },
      dimensions: {
        dAB: { points: ["A", "B"], label: `${ab * m} cm`, side: "out" },
        dBC: { points: ["B", "C"], label: `${bc * m} cm`, side: "out" },
        dFG: { points: ["F", "G"], label: `${bc * n} cm`, side: "out" },
        dGH: { points: ["G", "H"], label: `${cd * n} cm`, side: "out" },
      },
      labels: Object.fromEntries(
        ["A", "B", "C", "D", "E", "F", "G", "H"].map((v) => [v, v]),
      ),
    },
  };
}

// ── 외심 · 내심 ──────────────────────────────────────────────────────

type XY = readonly [number, number];
const xy = (v: XY) => [
  Math.round(v[0] * 100) / 100,
  Math.round(v[1] * 100) / 100,
];
const foot = (P: XY, A: XY, B: XY): XY => {
  const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
  const t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / (dx * dx + dy * dy);
  return [A[0] + t * dx, A[1] + t * dy];
};
/** 세 각이 뚜렷이 다른 예각삼각형 — 이등변으로 보이면 거짓 보기가 맞아 보인다. */
const scalene = (rng: Rng) =>
  pick(rng, [
    [72, 58],
    [58, 72],
    [70, 50],
    [50, 70],
    [62, 48],
    [48, 62],
  ] as const);

function triangle(rng: Rng) {
  const [B, C] = scalene(rng);
  const a = 190;
  const c = (a * Math.sin(C * RAD)) / Math.sin((B + C) * RAD);
  const pB: XY = [20, 170];
  const pC: XY = [20 + a, 170];
  const pA: XY = [20 + c * Math.cos(B * RAD), 170 - c * Math.sin(B * RAD)];
  return { A: pA, B: pB, C: pC };
}
function centerFigure(tri: { A: XY; B: XY; C: XY }, P: XY, name: "O" | "I") {
  const { A, B, C } = tri;
  const [D, E, F] = [foot(P, A, B), foot(P, B, C), foot(P, C, A)];
  return {
    version: 2,
    points: {
      A: xy(A),
      B: xy(B),
      C: xy(C),
      [name]: xy(P),
      D: xy(D),
      E: xy(E),
      F: xy(F),
    },
    segments: {
      // 변은 수선의 발에서 나눠 그린다 — 직각 표시의 변이 그려진 선분 위에 놓인다.
      ...Object.fromEntries(
        SIDES.flatMap(([p1, f, p2]) => [
          [p1 + f, [p1, f]],
          [f + p2, [f, p2]],
        ]),
      ),
      ...Object.fromEntries(
        ["A", "B", "C", "D", "E", "F"].map((v) => [`${name}${v}`, [name, v]]),
      ),
    },
    angles: {
      rD: { vertex: "D", points: [name, "B"], right: true },
      rE: { vertex: "E", points: [name, "C"], right: true },
      rF: { vertex: "F", points: [name, "A"], right: true },
    },
    labels: Object.fromEntries(
      ["A", "B", "C", "D", "E", "F", name].map((v) => [v, v]),
    ),
  };
}
const SIDES = [
  ["A", "D", "B"],
  ["B", "E", "C"],
  ["C", "F", "A"],
] as const;
/** 꼭짓점마다 그 옆의 수선의 발 둘. */
const FEET = { A: ["D", "F"], B: ["D", "E"], C: ["E", "F"] } as const;
const abc = (r: Rng) => pick(r, ["A", "B", "C"] as const);

function circumTalk(rng: Rng): Body {
  const tri = triangle(rng);
  const { A, B, C } = tri;
  const d =
    2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
  const s = (v: XY) => v[0] ** 2 + v[1] ** 2;
  const O: XY = [
    (s(A) * (B[1] - C[1]) + s(B) * (C[1] - A[1]) + s(C) * (A[1] - B[1])) / d,
    (s(A) * (C[0] - B[0]) + s(B) * (A[0] - C[0]) + s(C) * (B[0] - A[0])) / d,
  ];
  return {
    ...box(
      rng,
      "다음 그림에서 점 $O$는 $\\triangle ABC$의 외심이고, 점 $O$에서 세 변 $AB$, $BC$, $CA$에 내린 수선의 발이 각각 $D$, $E$, $F$이다. 옳은 것만을 <보기>에서 있는 대로 고른 것은? (단, $\\triangle ABC$의 세 변의 길이는 모두 다르다.)",
      [
        fixed(true, () => [
          M(`${L("OA")}=${L("OB")}=${L("OC")}`),
          "외심에서 세 꼭짓점에 이르는 거리는 같다.",
        ]),
        fixed(false, () => [
          M(`${L("OD")}=${L("OE")}=${L("OF")}`),
          "외심에서 세 변에 이르는 거리는 항상 같지는 않다. 세 변에 이르는 거리가 같은 점은 내심이다.",
        ]),
        fixed(true, (r) => {
          const [a, f, b] = pick(r, SIDES);
          return [
            M(`${L(a + f)}=${L(b + f)}`),
            `외심은 세 변의 수직이등분선의 교점이므로 ${M(`${L(a + f)}=${L(b + f)}`)}이다.`,
          ];
        }),
        fixed(false, (r) => {
          const v = abc(r);
          const [f, g] = FEET[v];
          return [
            M(`${L(v + f)}=${L(v + g)}`),
            `${M(L(v + f))}, ${M(L(v + g))}는 길이가 다른 두 변의 절반이므로 길이가 다르다.`,
          ];
        }),
        fixed(true, (r) => {
          const [a, f, b] = pick(r, SIDES);
          return [
            M(`\\angle O${a}${f}=\\angle O${b}${f}`),
            `${M(`${L(`O${a}`)}=${L(`O${b}`)}`)}이므로 ${M(`\\triangle O${a}${b}`)}는 이등변삼각형이고 두 밑각의 크기가 같다.`,
          ];
        }),
        fixed(false, (r) => {
          const v = abc(r);
          const [f, g] = FEET[v];
          return [
            M(`\\angle O${v}${f}=\\angle O${v}${g}`),
            `${M(L(`O${v}`))}는 ${M(`\\angle ${v}`)}의 이등분선이 아니다.`,
          ];
        }),
        fixed(true, (r) => {
          const [a, f, b] = pick(r, SIDES);
          return [
            M(`\\triangle O${a}${f}\\equiv\\triangle O${b}${f}`),
            `${M(`${L(`O${a}`)}=${L(`O${b}`)}`)}이고 ${M(L(`O${f}`))}가 공통인 직각삼각형이므로 합동이다.`,
          ];
        }),
        fixed(false, (r) => {
          const v = abc(r);
          const [f, g] = FEET[v];
          return [
            M(`\\triangle O${v}${f}\\equiv\\triangle O${v}${g}`),
            `${M(`${L(v + f)}`)}와 ${M(L(v + g))}의 길이가 다르므로 합동이 아니다.`,
          ];
        }),
      ],
      pick(rng, [4, 5] as const),
    ),
    figureSpec: centerFigure(tri, O, "O"),
  };
}

function inTalk(rng: Rng): Body {
  const tri = triangle(rng);
  const { A, B, C } = tri;
  const len = (P: XY, Q: XY) => Math.hypot(P[0] - Q[0], P[1] - Q[1]);
  const [a, b, c] = [len(B, C), len(C, A), len(A, B)];
  const I: XY = [0, 1].map(
    (k) => (a * A[k]! + b * B[k]! + c * C[k]!) / (a + b + c),
  ) as unknown as XY;
  return {
    ...box(
      rng,
      "다음 그림에서 점 $I$는 $\\triangle ABC$의 내심이고, 점 $I$에서 세 변 $AB$, $BC$, $CA$에 내린 수선의 발이 각각 $D$, $E$, $F$이다. 옳은 것만을 <보기>에서 있는 대로 고른 것은? (단, $\\triangle ABC$의 세 변의 길이는 모두 다르다.)",
      [
        fixed(true, () => [
          M(`${L("ID")}=${L("IE")}=${L("IF")}`),
          "내심에서 세 변에 이르는 거리는 같다.",
        ]),
        fixed(false, () => [
          M(`${L("IA")}=${L("IB")}=${L("IC")}`),
          "내심에서 세 꼭짓점에 이르는 거리는 항상 같지는 않다. 세 꼭짓점에 이르는 거리가 같은 점은 외심이다.",
        ]),
        fixed(true, (r) => {
          const v = abc(r);
          const [f, g] = FEET[v];
          return [
            M(`${L(v + f)}=${L(v + g)}`),
            `${M(`\\triangle I${v}${f}\\equiv\\triangle I${v}${g}`)}이므로 ${M(`${L(v + f)}=${L(v + g)}`)}이다.`,
          ];
        }),
        fixed(false, (r) => {
          const [p1, f, p2] = pick(r, SIDES);
          return [
            M(`${L(p1 + f)}=${L(p2 + f)}`),
            `점 ${M(f)}는 변 ${M(p1 + p2)}의 중점이 아니다.`,
          ];
        }),
        fixed(true, (r) => {
          const v = abc(r);
          const [f, g] = FEET[v];
          return [
            M(`\\angle I${v}${f}=\\angle I${v}${g}`),
            `내심은 세 내각의 이등분선의 교점이므로 ${M(L(`I${v}`))}는 ${M(`\\angle ${v}`)}를 이등분한다.`,
          ];
        }),
        fixed(false, (r) => {
          const [p1, f, p2] = pick(r, SIDES);
          return [
            M(`\\angle I${p1}${f}=\\angle I${p2}${f}`),
            `두 각은 각각 ${M(`\\angle ${p1}`)}, ${M(`\\angle ${p2}`)}의 크기의 절반이므로 크기가 다르다.`,
          ];
        }),
        fixed(true, (r) => {
          const v = abc(r);
          const [f, g] = FEET[v];
          return [
            M(`\\triangle I${v}${f}\\equiv\\triangle I${v}${g}`),
            `${M(L(`I${v}`))}가 공통이고 ${M(`\\angle I${v}${f}=\\angle I${v}${g}`)}인 직각삼각형이므로 합동이다.`,
          ];
        }),
        fixed(false, (r) => {
          const [p1, f, p2] = pick(r, SIDES);
          return [
            M(`\\triangle I${p1}${f}\\equiv\\triangle I${p2}${f}`),
            `${M(L(p1 + f))}와 ${M(L(p2 + f))}의 길이가 다르므로 합동이 아니다.`,
          ];
        }),
      ],
      pick(rng, [4, 5] as const),
    ),
    figureSpec: centerFigure(tri, I, "I"),
  };
}

const CENTERS: readonly Maker[] = [
  topic(
    [
      [
        "삼각형의 외심은 세 변의 수직이등분선의 교점이다.",
        "외심은 세 변의 수직이등분선의 교점이다.",
      ],
    ],
    [
      [
        "삼각형의 외심은 세 내각의 이등분선의 교점이다.",
        "세 내각의 이등분선의 교점은 내심이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "삼각형의 내심은 세 내각의 이등분선의 교점이다.",
        "내심은 세 내각의 이등분선의 교점이다.",
      ],
    ],
    [
      [
        "삼각형의 내심은 세 변의 수직이등분선의 교점이다.",
        "세 변의 수직이등분선의 교점은 외심이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "삼각형의 외심에서 세 꼭짓점에 이르는 거리는 같다.",
        "외심에서 세 꼭짓점에 이르는 거리는 외접원의 반지름의 길이로 같다.",
      ],
    ],
    [
      [
        "삼각형의 외심에서 세 변에 이르는 거리는 항상 같다.",
        "세 변에 이르는 거리가 항상 같은 점은 내심이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "삼각형의 내심에서 세 변에 이르는 거리는 같다.",
        "내심에서 세 변에 이르는 거리는 내접원의 반지름의 길이로 같다.",
      ],
    ],
    [
      [
        "삼각형의 내심에서 세 꼭짓점에 이르는 거리는 항상 같다.",
        "세 꼭짓점에 이르는 거리가 항상 같은 점은 외심이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "정삼각형의 외심과 내심은 일치한다.",
        "정삼각형에서는 세 내각의 이등분선이 세 변을 수직이등분하므로 두 점이 일치한다.",
      ],
    ],
    [
      [
        "이등변삼각형의 외심과 내심은 항상 일치한다.",
        "외심과 내심이 일치하는 삼각형은 정삼각형뿐이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "둔각삼각형의 외심은 삼각형의 외부에 있다.",
        "둔각삼각형의 외심은 삼각형의 외부에 있다.",
      ],
      [
        "예각삼각형의 외심은 삼각형의 내부에 있다.",
        "예각삼각형의 외심은 삼각형의 내부에 있다.",
      ],
    ],
    [
      [
        "모든 삼각형의 외심은 삼각형의 내부에 있다.",
        "둔각삼각형의 외심은 삼각형의 외부에 있다.",
      ],
    ],
  ),
  topic(
    [
      [
        "모든 삼각형의 내심은 삼각형의 내부에 있다.",
        "세 내각의 이등분선은 삼각형의 내부에서 만난다.",
      ],
    ],
    [
      [
        "둔각삼각형의 내심은 삼각형의 외부에 있다.",
        "내심은 항상 삼각형의 내부에 있다.",
      ],
    ],
  ),
  topic(
    [
      [
        "직각삼각형의 외심은 빗변의 중점이다.",
        "직각삼각형의 외심은 빗변의 중점과 일치한다.",
      ],
    ],
    [
      [
        "직각삼각형의 내심은 빗변의 중점이다.",
        "빗변의 중점은 외심이다. 내심은 삼각형의 내부에 있다.",
      ],
    ],
  ),
  (rng, ok) => {
    const h = 2 * intBetween(rng, 3, 15);
    return {
      t: `빗변의 길이가 ${M(cm(h))}인 직각삼각형의 외접원의 반지름의 길이는 ${M(cm(ok ? h / 2 : h))}이다.`,
      ok,
      why: `빗변이 외접원의 지름이므로 반지름의 길이는 ${M(cm(h / 2))}이다.`,
    };
  },
];

// ── 부등식 ───────────────────────────────────────────────────────────

type Sign = "<" | ">" | "\\le" | "\\ge";
const FLIP: Record<Sign, Sign> = {
  "<": ">",
  ">": "<",
  "\\le": "\\ge",
  "\\ge": "\\le",
};
const BOX = "\\;\\square\\;";

/** `$ka+c$` 꼴 — `k` 는 정수이거나 정수분의 일(`over`). */
const image = (v: string, k: number, over: boolean, c: number) => {
  const s = k < 0 ? "-" : "";
  const a = Math.abs(k);
  const head = over ? `${s}\\dfrac{${v}}{${a}}` : `${s}${a === 1 ? "" : a}${v}`;
  return `${head}${c === 0 ? "" : c < 0 ? c : `+${c}`}`;
};
function directionMaker(target: ">" | "<"): Maker {
  return (rng, ok) => {
    const k = intNonzero(rng, -5, 5);
    const over = Math.abs(k) > 1 && coin(rng);
    const c =
      Math.abs(k) === 1 && k > 0
        ? intNonzero(rng, -9, 9)
        : intBetween(rng, -9, 9);
    const forward = coin(rng); // a, b 에서 변형한 식으로 가는가
    const answer: "<" | ">" = ok ? target : (FLIP[target] as "<" | ">");
    const given = (k < 0 ? FLIP[answer] : answer) as "<" | ">";
    const [l, r] = [image("a", k, over, c), image("b", k, over, c)];
    const t = forward
      ? `${M(`a${given}b`)}이면 ${M(`${l}${BOX}${r}`)}이다.`
      : `${M(`${l}${given}${r}`)}이면 ${M(`a${BOX}b`)}이다.`;
    return {
      t,
      ok,
      why: `${k === 1 ? "양변에 같은 수를 더하거나 빼어도 부등호의 방향이 바뀌지 않으므로" : k < 0 ? "음수를 곱하거나 음수로 나누면 부등호의 방향이 바뀌므로" : "양수를 곱하거나 나누어도 부등호의 방향이 바뀌지 않으므로"} 알맞은 부등호는 ${M(answer)}이다.`,
    };
  };
}

function solutionLine(rng: Rng): Body {
  const s = intBetween(rng, -4, 5);
  const sign = pick(rng, ["<", ">", "\\le", "\\ge"] as const);
  const equiv = new Set<string>();
  const strict = FLIP[sign];
  const loose: Record<Sign, Sign> = {
    "<": "\\le",
    ">": "\\ge",
    "\\le": "<",
    "\\ge": ">",
  };
  const sols: [number, Sign][] = shuffle(rng, [
    [s, strict],
    [s, loose[sign]],
    [s === 0 ? 2 : -s, sign],
    [s + pick(rng, [-1, 1]), sign],
  ]);
  const inequality = (v: number, g: Sign): string =>
    attempt(200, () => {
      const [a, c] = pickDistinct(
        rng,
        [-4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
        2,
      ) as [number, number];
      const b = intBetween(rng, -8, 8);
      const d = (a - c) * v + b;
      if (Math.abs(d) > 24 || (b === 0 && d === 0)) return null;
      const t = `${lin(a, b)}${a - c > 0 ? g : FLIP[g]} ${lin(c, d)}`;
      if (equiv.has(t)) return null;
      equiv.add(t);
      return t;
    });
  const all: { t: string; ok: boolean; why: string }[] = [
    [s, sign] as [number, Sign],
    ...sols,
  ].map(([v, g], i) => ({
    t: M(inequality(v, g)),
    ok: i === 0,
    why: `해는 ${M(`x${g} ${v}`)}이다.`,
  }));
  const right = sign === ">" || sign === "\\ge";
  const closed = sign === "\\le" || sign === "\\ge";
  return {
    ...oneOf(
      rng,
      "다음 일차부등식 중 해를 수직선 위에 나타내면 다음 그림과 같은 것을 고르시오.",
      all.map((x) => (_r, ok) => (ok === x.ok ? x : null)),
      true,
      { s },
    ),
    figureSpec: {
      version: "elem-1",
      kind: "numberLine",
      min: s - 4,
      max: s + 4,
      tick: 1,
      step: 1,
      ranges: [
        right
          ? { from: s, to: null, fromIn: closed, arrow: true }
          : { from: null, to: s, toIn: closed, arrow: true },
      ],
    },
  };
}

const SENTENCES: readonly Maker[] = (
  [
    (r) => {
      const [k, n, c] = [
        intBetween(r, 2, 9),
        intBetween(r, 2, 6),
        intBetween(r, 20, 60),
      ];
      return [
        `$x$에 ${M(k)}${eulReul(k)} 더한 수의 ${M(n)}배는 ${M(c)}보다 작지 않다.`,
        `${n}(x+${k})\\ge ${c}`,
        `${n}(x+${k})>${c}`,
      ];
    },
    (r) => {
      const [n, c] = [intBetween(r, 3, 9), intBetween(r, 5, 12) * 1000];
      return [
        `$1$권에 $x$원인 공책 ${M(n)}권의 가격은 ${M(c)}원을 넘는다.`,
        `${n}x>${c}`,
        `${n}x\\ge ${c}`,
      ];
    },
    (r) => {
      const [v, h] = [pick(r, [40, 50, 60, 80]), intBetween(r, 2, 5)];
      return [
        `$x\\,\\mathrm{km}$를 시속 ${M(`${v}\\,\\mathrm{km}`)}로 가면 ${M(h)}시간 이내에 도착한다.`,
        `\\dfrac{x}{${v}}\\le ${h}`,
        `\\dfrac{x}{${v}}<${h}`,
      ];
    },
    (r) => {
      const [w, n, m] = [
        intBetween(r, 1, 3),
        intBetween(r, 2, 6),
        intBetween(r, 8, 15),
      ];
      return [
        `무게가 ${M(`${w}\\,\\mathrm{kg}`)}인 상자에 $1$개의 무게가 $x\\,\\mathrm{kg}$인 물건 ${M(n)}개를 넣으면 전체 무게는 ${M(`${m}\\,\\mathrm{kg}`)} 미만이다.`,
        `${w}+${n}x<${m}`,
        `${w}+${n}x\\le ${m}`,
      ];
    },
    (r) => {
      const [a, n, c] = [
        intBetween(r, 11, 30),
        intBetween(r, 2, 6),
        intBetween(r, 2, 9),
      ];
      return [
        `${M(a)}에서 $x$의 ${M(n)}배를 뺀 수는 ${M(c)} 이하이다.`,
        `${a}-${n}x\\le ${c}`,
        `${a}-${n}x\\ge ${c}`,
      ];
    },
    (r) => {
      const [i, c] = pick(r, [
        [3, "정삼각형"],
        [5, "정오각형"],
        [6, "정육각형"],
      ] as const);
      const m = i * intBetween(r, 3, 8);
      return [
        `한 변의 길이가 $x\\,\\mathrm{cm}$인 ${c}의 둘레의 길이는 ${M(cm(m))} 이상이다.`,
        `${i}x\\ge ${m}`,
        `x+${i}\\ge ${m}`,
      ];
    },
    (r) => {
      const [a, c] = [
        pick(r, [1500, 2000, 2500, 3000]),
        intBetween(r, 3, 9) * 10000,
      ];
      return [
        `$1$명의 입장료가 ${M(a)}원일 때, $x$명의 입장료는 ${M(c)}원을 넘지 않는다.`,
        `${a}x\\le ${c}`,
        `${a}x<${c}`,
      ];
    },
    (r) => {
      const [a, c] = [intBetween(r, 5, 20) * 100, intBetween(r, 5, 9) * 1000];
      return [
        `$x$원짜리 빵 $3$개와 ${M(a)}원짜리 우유 $1$개의 가격은 ${M(c)}원 이상이다.`,
        `3x+${a}\\ge ${c}`,
        `3(x+${a})\\ge ${c}`,
      ];
    },
  ] as ((r: Rng) => [string, string, string])[]
).map((f) => (rng, ok) => {
  const [say, right, wrong] = f(rng);
  return {
    t: `${say} ⇨ ${M(ok ? right : wrong)}`,
    ok,
    why: `부등식으로 나타내면 ${M(right)}이다.`,
  };
});

/** 세 수의 자리 하나 — 부호가 정해진 차례. `value` 는 그림에 찍는 자리. */
const ORDERS = [
  { say: "a<0<b<c", pos: [-2.6, 1.2, 3], neg: 1 },
  { say: "a<b<0<c", pos: [-3.2, -1.4, 2], neg: 2 },
] as const;
function orderTalk(rng: Rng): Body {
  const o = pick(rng, ORDERS);
  const name = shuffle(rng, ["a", "b", "c"]);
  // 왼쪽부터 놓이는 세 문자
  const [l, m, r] = name as [string, string, string];
  const midNeg = o.neg === 2;
  const S =
    (left: string, right: string, why: string): Maker =>
    (rr, ok) => {
      // `left < right` 가 참이다
      const swap = coin(rr);
      const [x, y, g] = swap
        ? [right, left, ok ? ">" : "<"]
        : [left, right, ok ? "<" : ">"];
      return {
        t: M(`${x}${g}${y}`),
        ok,
        why: `${why} ${M(`${left}<${right}`)}이다.`,
      };
    };
  const pr = (u: string, v: string) => (u < v ? u + v : v + u);
  const sum = (u: string, v: string) => (u < v ? `${u}+${v}` : `${v}+${u}`);
  const f = (n: string, d: string) => `\\dfrac{${n}}{${d}}`;
  const lm = M(`${l}<${m}`);
  const mr = M(`${m}<${r}`);
  const want = coin(rng);
  const w = 230;
  const x0 = 24;
  const at = (v: number) => Math.round((x0 + ((v + 4) / 8) * w) * 100) / 100;
  return {
    ...oneOf(
      rng,
      `세 수 $a$, $b$, $c$를 수직선 위에 나타내면 다음 그림과 같을 때, ${RIGHT(want)} 것을 고르시오.`,
      [
        S(sum(l, r), sum(m, r), `${lm}의 양변에 ${M(r)}를 더하면`),
        S(
          `${l}-${m}`,
          `${r}-${m}`,
          `${M(`${l}<${r}`)}의 양변에서 ${M(m)}를 빼면`,
        ),
        S(
          pr(l, r),
          pr(m, r),
          `${M(`${r}>0`)}이므로 ${lm}의 양변에 ${M(r)}를 곱하면`,
        ),
        S(
          pr(l, r),
          pr(l, m),
          `${M(`${l}<0`)}이므로 ${mr}의 양변에 ${M(l)}를 곱하면 부등호의 방향이 바뀌어`,
        ),
        S(
          f(l, r),
          f(m, r),
          `${M(`${r}>0`)}이므로 ${lm}의 양변을 ${M(r)}로 나누면`,
        ),
        S(
          f(r, l),
          f(m, l),
          `${M(`${l}<0`)}이므로 ${mr}의 양변을 ${M(l)}로 나누면 부등호의 방향이 바뀌어`,
        ),
        S(
          `-${r}`,
          `-${m}`,
          `${mr}의 양변에 $-1$을 곱하면 부등호의 방향이 바뀌어`,
        ),
        midNeg
          ? S("0", pr(l, m), `${M(l)}와 ${M(m)}가 모두 음수이므로`)
          : S(pr(l, m), "0", `${M(l)}는 음수이고 ${M(m)}는 양수이므로`),
        midNeg
          ? S(sum(l, m), "0", `${M(l)}와 ${M(m)}가 모두 음수이므로`)
          : S("0", sum(m, r), `${M(m)}와 ${M(r)}가 모두 양수이므로`),
      ],
      want,
      { neg: o.neg },
    ),
    figureSpec: {
      version: 2,
      points: {
        s: [at(-4), 40],
        e: [at(4), 40],
        [l]: { x: at(o.pos[0]), y: 40, dot: true },
        [m]: { x: at(o.pos[1]), y: 40, dot: true },
        [r]: { x: at(o.pos[2]), y: 40, dot: true },
        zt: [at(0), 35],
        zb: [at(0), 45],
      },
      segments: {
        axis: { points: ["s", "e"], arrows: "both" },
        z: { points: ["zt", "zb"], stroke_width: 1.1 },
      },
      labels: {
        [l]: { text: `$${l}$`, position: "S" },
        [m]: { text: `$${m}$`, position: "S" },
        [r]: { text: `$${r}$`, position: "S" },
        zb: { text: "$0$", position: "S" },
      },
    },
  };
}

// ── 확률 · 피타고라스 ────────────────────────────────────────────────

const CHANCE: readonly Maker[] = [
  topic(
    [
      ["$p+q=1$이다.", "일어날 확률과 일어나지 않을 확률의 합은 $1$이다."],
      ["$q=1-p$이다.", "$p+q=1$이므로 $q=1-p$이다."],
    ],
    [
      ["$q=p-1$이다.", "$p+q=1$이므로 $q=1-p$이다."],
      ["$pq=1$이다.", "합이 $1$인 것이지 곱이 $1$인 것은 아니다."],
      ["$0<p+q<1$이다.", "$p+q=1$이다."],
    ],
  ),
  topic(
    [["$0\\le p\\le 1$이다.", "확률은 $0$ 이상 $1$ 이하이다."]],
    [
      [
        "항상 $0<p<1$이다.",
        "반드시 일어나는 사건의 확률은 $1$, 절대로 일어나지 않는 사건의 확률은 $0$이다.",
      ],
    ],
  ),
  topic(
    [
      [
        "$p=1$이면 사건 $A$는 반드시 일어난다.",
        "반드시 일어나는 사건의 확률은 $1$이다.",
      ],
    ],
    [
      [
        "$p=1$이면 사건 $A$는 절대로 일어나지 않는다.",
        "확률이 $1$인 사건은 반드시 일어난다.",
      ],
    ],
  ),
  topic(
    [
      [
        "$p=0$이면 사건 $A$는 절대로 일어나지 않는다.",
        "절대로 일어나지 않는 사건의 확률은 $0$이다.",
      ],
    ],
    [
      [
        "$q=0$이면 사건 $A$는 절대로 일어나지 않는다.",
        "$q=0$이면 $p=1$이므로 사건 $A$는 반드시 일어난다.",
      ],
    ],
  ),
  (rng, ok) => {
    const d = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10]);
    const n = attempt(50, () => {
      const v = intBetween(rng, 1, d - 1);
      return q(v, d).d === d && 2 * v !== d ? v : null;
    });
    return {
      t: `${M(`p=${texQ(q(n, d))}`)}이면 ${M(`q=${texQ(q(ok ? d - n : n, d))}`)}이다.`,
      ok,
      why: `${M(`q=1-${texQ(q(n, d))}=${texQ(q(d - n, d))}`)}이다.`,
    };
  },
  topic(
    [
      [
        "$p$의 값이 커지면 $q$의 값은 작아진다.",
        "$q=1-p$이므로 $p$의 값이 커지면 $q$의 값은 작아진다.",
      ],
    ],
    [
      [
        "$p$의 값이 커지면 $q$의 값도 커진다.",
        "$q=1-p$이므로 $p$의 값이 커지면 $q$의 값은 작아진다.",
      ],
    ],
  ),
];

const TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [6, 8, 10],
  [9, 12, 15],
  [12, 16, 20],
  [10, 24, 26],
  [20, 21, 29],
  [9, 40, 41],
  [15, 20, 25],
  [12, 35, 37],
] as const;
const rightTriangle: Maker = (rng, ok) => {
  let [a, b, c] = pick(rng, TRIPLES) as readonly [number, number, number];
  if (!ok) {
    const which = intBetween(rng, 0, 2);
    const d = pick(rng, [-1, 1, 2]);
    [a, b, c] = [
      a + (which === 0 ? d : 0),
      b + (which === 1 ? d : 0),
      c + (which === 2 ? d : 0),
    ].sort((x, y) => x - y) as [number, number, number];
    if (a < 2 || a + b <= c || a * a + b * b === c * c) return null;
  }
  const [l, r] = [a * a + b * b, c * c];
  return {
    t: `${M(cm(a))}, ${M(cm(b))}, ${M(cm(c))}`,
    ok,
    why: ok
      ? `${M(`${a}^2+${b}^2=${c}^2`)}이므로 직각삼각형이다.`
      : `${M(`${a}^2+${b}^2=${l}`)}이고 ${M(`${c}^2=${r}`)}이므로 직각삼각형이 아니다.`,
  };
};

// ── 등록 ─────────────────────────────────────────────────────────────

const PARA = "평행사변형이 되는 조건";
const REP = "순환소수의 분수 표현";
const INEQ = "부등식";

export const M2_CHOOSE: TypeEntry[] = [
  def(PARA, "M2-014", "평행사변형이 되는 조건 고르기", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 $\\square ABCD$가 항상 평행사변형이 되는 것을 고르시오. (단, 점 $O$는 두 대각선의 교점이다.)",
      PARALLELOGRAM,
      true,
    ),
  ),
  def(PARA, "M2-016", "평행사변형인 것 보기에서 고르기", "응용", (rng) =>
    box(
      rng,
      "$\\square ABCD$가 항상 평행사변형이 되는 것만을 <보기>에서 있는 대로 고른 것은? (단, 점 $O$는 두 대각선의 교점이다.)",
      PARALLELOGRAM,
      pick(rng, [4, 5] as const),
    ),
  ),
  def(REP, "M2-017", "순환소수 하나에 대한 설명 고르기", "기본", repeatingTalk),
  def(REP, "M2-027", "순환소수를 분수로 옳지 않게 나타낸 것", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 순환소수를 분수로 나타낸 것으로 옳지 않은 것을 고르시오.",
      Array.from({ length: 12 }, () => repeatingFraction),
      false,
    ),
  ),
  def("지수법칙", "M2-035", "지수법칙을 이용한 계산이 옳은 것", "기본", (rng) =>
    oneOf(rng, "다음 중 옳은 것을 고르시오.", EXPONENTS, true),
  ),
  def(
    "닮은 도형",
    "M2-038",
    "닮은 두 사각형에 대한 설명 고르기",
    "기본",
    similarQuads,
  ),
  def(
    "삼각형의 외심",
    "M2-047A",
    "외심 그림에서 옳은 것 보기에서 고르기",
    "응용",
    circumTalk,
  ),
  def(
    "삼각형의 내심",
    "M2-047B",
    "내심 그림에서 옳은 것 보기에서 고르기",
    "응용",
    inTalk,
  ),
  def(INEQ, "M2-049", "부등호의 방향이 다른 하나", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 $\\square$ 안에 알맞은 부등호의 방향이 나머지 넷과 다른 하나를 고르시오.",
      Array(5).fill(directionMaker(coin(rng) ? ">" : "<")),
      true,
    ),
  ),
  def(
    "일차부등식의 풀이",
    "M2-057",
    "수직선에 나타낸 해를 갖는 일차부등식",
    "기본",
    solutionLine,
  ),
  def(INEQ, "M2-058", "문장을 부등식으로 나타낸 것 고르기", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 문장을 부등식으로 나타낸 것으로 옳지 않은 것을 고르시오.",
      SENTENCES,
      false,
    ),
  ),
  def("삼각형의 내심", "M2-062", "외심과 내심의 성질 고르기", "기본", (rng) =>
    oneOf(
      rng,
      "다음 중 삼각형의 외심과 내심에 대한 설명으로 옳지 않은 것을 고르시오.",
      CENTERS,
      false,
    ),
  ),
  def(INEQ, "M2-066", "수직선에 놓인 세 수와 부등식의 성질", "응용", orderTalk),
  def("확률의 뜻과 성질", "M2-067", "확률의 기본 성질 고르기", "기본", (rng) =>
    oneOf(
      rng,
      "사건 $A$가 일어날 확률을 $p$, 사건 $A$가 일어나지 않을 확률을 $q$라고 할 때, 다음 중 옳지 않은 것을 고르시오.",
      CHANCE,
      false,
    ),
  ),
  def(
    "피타고라스 정리",
    "M2-070",
    "세 변의 길이로 직각삼각형 고르기",
    "기본",
    (rng) => {
      const want = coin(rng);
      return oneOf(
        rng,
        `세 변의 길이가 각각 다음과 같은 삼각형 중에서 직각삼각형${want ? "인" : "이 아닌"} 것을 고르시오.`,
        Array.from({ length: 12 }, () => rightTriangle),
        want,
      );
    },
  ),
];
