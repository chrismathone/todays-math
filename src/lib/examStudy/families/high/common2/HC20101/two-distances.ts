/**
 * 1-16 ★ 두 거리 조건을 만족하는 점 P 의 좌표 — 과정 서술 (응용 · 서술형 · 그림 ○ 두 점). 설계 §1 #16.
 *
 * 묶음 «두 거리 조건의 연립». 판단: PA=r, PB=s 를 거리의 제곱으로 바꾼 두 이차식을 빼서 일차식을 얻고, 그 일차식을 한 식에
 * 대입한 이차방정식의 근(둘 · 하나)으로 점을 모두 구한다.
 * 갈래: 점이 둘 · 일차식이 축에 나란함 / 점이 둘 · 일차식이 비스듬함 / 점이 하나(선분 AB 의 직선 위).
 * 🔴 첫 갈래는 지금 나오지 않는다: 일차식이 축에 나란하면 선분 AB 가 축에 나란한데, 그러면 두 점의 점선이 한 직선 위에
 *   놓여 그림 규칙 1 에 걸린다(`guidesOk`). 풀이 줄은 그 갈래도 쓸 수 있게 둔다.
 * 비스듬한 일차식은 한 문자의 계수가 ±1 인 것만 쓴다(대입한 식에 분수가 나오지 않게).
 *
 * 같은 수: 점 A, B 와 구하는 점들의 배치를 평행이동 · 대칭 · 배수 · 맞바꿈으로 맞춘 열쇠(머리 `pp:`).
 */
import { E, int, need, product, res } from "../../check";
import { withGraph } from "../../graph";
import { sgn } from "../../mp";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, clear, d2, drawnOf, figure, gcd, numbersOk, pick, rt, shapeKey, wr, xy } from "./kit";

const KEY = "two-distances";
/** A(ax, ay), B(bx, by), 구하는 점 하나 P(px, py) — 다른 하나는 직선 AB 에 대한 대칭점 */
type Args = [ax: number, ay: number, bx: number, by: number, px: number, py: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
/**
 * 재검토 9: 점이 하나인 문항은 셋 이하 — 점이 둘인 비스듬한 갈래를 대입하는 문자로 둘로 나누고, 점이 하나인 후보를
 * 맨 뒤에 세워 그 갈래가 고르는 차례의 끝에 서게 한다(열 문항이면 넷 · 셋 · 셋).
 */
const BRANCH = [
  "점이 둘 · 일차식이 축에 나란함",
  "점이 둘 · 일차식이 비스듬함 · x 를 나타내어 대입",
  "점이 둘 · 일차식이 비스듬함 · y 를 나타내어 대입",
  "점이 하나",
];

/** 직선 AB 에 대한 P 의 대칭점(격자점이 아니면 null) */
function mirror(a: Pt, b: Pt, p: Pt): Pt | null {
  const [u, v] = [b[0] - a[0], b[1] - a[1]];
  const n = u * u + v * v;
  const t2 = 2 * ((p[0] - a[0]) * u + (p[1] - a[1]) * v);
  const [qx, qy] = [a[0] + (t2 * u) / n - (p[0] - a[0]), a[1] + (t2 * v) / n - (p[1] - a[1])];
  return Number.isInteger(qx) && Number.isInteger(qy) ? [qx, qy] : null;
}
/** 두 식을 빼서 얻은 일차식 px+qy=c(공약수로 나누고 첫 계수를 양수로) */
function linearOf(a: Pt, b: Pt, r2: number, s2: number) {
  let [p, q, c] = [2 * (b[0] - a[0]), 2 * (b[1] - a[1]), r2 - s2 - a[0] ** 2 - a[1] ** 2 + b[0] ** 2 + b[1] ** 2];
  const g = gcd(gcd(p, q), c) || 1;
  [p, q, c] = [p / g, q / g, c / g];
  if ((p || q) < 0) [p, q, c] = [-p, -q, -c];
  return [p, q, c] as const;
}
const sortPts = (ps: Pt[]) =>
  [...new Map(ps.map((p) => [xy(...p), p])).values()].sort((s, t) => s[0] - t[0] || s[1] - t[1]);
const answerOf = (ps: Pt[]) => sortPts(ps).map((p) => `$${xy(...p)}$`).join(" 또는 ");
/** 일차식의 글 px+qy=c */
function lineText(p: number, q: number, c: number) {
  const t = (k: number, v: string, first: boolean) =>
    k === 0 ? "" : k === 1 ? (first ? v : `+${v}`) : k === -1 ? `-${v}` : first ? `${k}${v}` : `${sgn(k)}${v}`;
  return `${t(p, "x", true)}${t(q, "y", p === 0)}=${c}`;
}
/** 일차식 v=βt+α 의 글 */
const affText = (v: string, beta: number, t: string, alpha: number) =>
  `${v}=${beta === 1 ? t : beta === -1 ? `-${t}` : `${beta}${t}`}${sgn(alpha)}`;
/** 이차식 t²+Bt+C 의 글 */
const quadText = (t: string, B: number, C: number) =>
  `${t}^2${B === 0 ? "" : B === 1 ? `+${t}` : B === -1 ? `-${t}` : `${sgn(B)}${t}`}${sgn(C)}`;

function partsOf(...a: Args) {
  const [A, B, P1]: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const P2 = mirror(A, B, P1);
  const r2 = d2(P1, A);
  const s2 = d2(P1, B);
  const [p, q, c] = linearOf(A, B, r2, s2);
  const pts = P2 ? sortPts([P1, P2]) : [P1];
  const one = pts.length === 1;
  // 대입할 문자: y 의 계수가 ±1 이면 y 를 x 의 식으로, 아니면 x 를 y 의 식으로(축에 나란하면 바로 한 값)
  const axis = p === 0 || q === 0;
  const free: "x" | "y" = axis ? (q === 0 ? "y" : "x") : Math.abs(q) === 1 ? "x" : "y";
  const fi = free === "x" ? 0 : 1;
  const roots = [...new Set(pts.map((t) => t[fi]))].sort((s, t) => s - t);
  return { A, B, P1, P2, r2, s2, p, q, c, pts, one, axis, free, fi, roots };
}
const branchOf = (...a: Args) => {
  const s = partsOf(...a);
  // 대입하는 문자 `free` 는 «이차방정식의 문자» — 나타내는 문자는 그 반대
  return s.one ? BRANCH[3]! : s.axis ? BRANCH[0]! : s.free === "y" ? BRANCH[1]! : BRANCH[2]!;
};
/** 구하는 점들의 x, y 를 뒤바꾸어도 같은 점들인가(재검토 9 — 뒤바꿔 적어도 정답) */
const swapSame = (...a: Args) => {
  const { pts } = partsOf(...a);
  const k = (t: readonly number[]) => t.join(",");
  const set = new Set(pts.map(k));
  return pts.every((t) => set.has(k([t[1]!, t[0]!])));
};
const keyOf = (...a: Args) => {
  const s = partsOf(...a);
  const Q = s.P2 ?? s.P1;
  return `pp:${shapeKey([s.A, s.B, s.P1, Q], {
    scale: true,
    perm: [
      [0, 1, 2, 3],
      [1, 0, 2, 3],
      [0, 1, 3, 2],
      [1, 0, 3, 2],
    ],
  })}`;
};

export const twoDistances = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "두 거리 조건을 만족하는 점의 좌표 — 과정 서술",
  ability: "reasoning",
  plan: "거리의 제곱으로 바꾼 두 식을 빼서 일차식을 얻고, 그 일차식을 한 식에 대입한 이차방정식을 풀어 점을 모두 구한다.",
  why: "두 이차식을 빼면 이차항이 지워져 일차식이 남는다. 그 일차식을 대입한 이차방정식의 근의 개수가 점의 개수를 정한다.",
  concepts: [2],
  pre: ["HC10219", "HC10206"],
  bundle: "두 거리 조건의 연립",
  figure: { both: "두 점 A, B 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 $\\overline{${P("PA")}}=@$, $\\overline{${P("PB")}}=@$를 만족하는 점 $${P("P")}$의 좌표를 모두 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "A, B 의 좌표는 절댓값 2 ~ 6 의 정수, 구하는 점의 좌표는 -9 ~ 9 의 정수",
    when: "두 거리가 서로 다르다. 구하는 점이 둘이면 직선 AB 에 대하여 대칭인 두 격자점, 하나이면 직선 AB 위의 격자점이다. 비스듬한 일차식은 한 문자의 계수가 ±1 이다.",
    branch: BRANCH.join(" / "),
    load: "거리의 제곱은 80 이하",
    each: () => {
      const out: Args[] = [];
      for (const ax of R)
        for (const ay of R)
          for (const bx of R)
            for (const by of R) {
              if (!clear([[ax, ay], [bx, by]])) continue;
              for (let px = -9; px <= 9; px++)
                for (let py = -9; py <= 9; py++) out.push([ax, ay, bx, by, px, py]);
            }
      const list = pick(out, KEY, 6000);
      // 점이 하나인 후보(P 가 직선 AB 위)를 맨 뒤로
      const onLine = (t: Args) => (t[2] - t[0]) * (t[5] - t[1]) - (t[3] - t[1]) * (t[4] - t[0]) === 0;
      return [...list.filter((t) => !onLine(t)), ...list.filter(onLine)];
    },
    test: (...a) => {
      const s = partsOf(...a);
      const { A, B, P1, P2 } = s;
      const onLine = (B[0] - A[0]) * (P1[1] - A[1]) - (B[1] - A[1]) * (P1[0] - A[0]) === 0;
      if (xy(...P1) === xy(...A) || xy(...P1) === xy(...B)) return "구하는 점이 A 나 B 이다";
      if (!onLine && !P2) return "대칭점이 격자점이 아니다";
      if (s.r2 === s.s2) return "두 거리가 같다";
      if (swapSame(...a)) return "구한 좌표를 뒤바꾸어 적어도 답이 같다";
      // 이름과 음수가 한 덩어리로 읽히지 않게 틈을 넓게 본다(남긴 95 · 97 ~ 101 은 틈이 32 이상)
      if (!numbersOk({ dots: [{ at: A, name: "A" }, { at: B, name: "B" }] }, 30))
        return "축의 수가 다른 점선이나 축에 붙거나, 이름과 음수가 붙는다";
      if (s.r2 > 80 || s.s2 > 80) return "거리가 멀다";
      if (!s.axis && Math.abs(s.p) !== 1 && Math.abs(s.q) !== 1) return "대입한 식에 분수가 나온다";
      if (s.pts.some((t) => Math.abs(t[0]) > 9 || Math.abs(t[1]) > 9)) return "구하는 점이 멀다";
      // 식에 «0의 제곱» · «0에서 뺌»이 나오지 않게
      if (s.pts.some((t) => t[0] === 0 || t[1] === 0)) return "구하는 점이 좌표축 위에 있다";
      if (!s.axis && s.roots[0]! + (s.roots[1] ?? s.roots[0]!) === 0) return "두 근의 합이 0 이다";
      // 축에 나란하면 고정된 좌표가 A 의 좌표와 달라야 한다(«0의 제곱»을 피하고 오류 줄이 다른 답을 내게).
      if (s.axis) {
        const fixed = s.fi === 0 ? 1 : 0;
        if (s.pts[0]![fixed] === A[fixed]) return "고정된 좌표가 A 의 좌표와 같다";
        if (s.one) return "점이 하나인데 일차식이 축에 나란하다";
      } else if (s.one && s.pts[0]![1 - s.fi] === A[1 - s.fi]) return "중근의 오류 줄이 같은 점을 낸다";
      return false;
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    // 묶음에 더하는 판단(이차방정식의 근을 모두 쓰기)을 빼면 점 하나만 답한다.
    drop: (...a) => {
      const s = partsOf(...a);
      return s.one ? "없다" : `$${xy(...s.pts[0]!)}$`;
    },
    audit: (...a) => {
      const s = partsOf(...a);
      // 대안: PB²=s² 에 대입해도 같은 근
      for (const t of s.roots) {
        const pt = s.pts.find((u) => u[s.fi] === t)!;
        if (d2(pt, s.B) !== s.s2 || d2(pt, s.A) !== s.r2) return "대안의 근이 정답과 다르다";
      }
      // 기준 1 오류: r²−s² 를 s²−r² 로 → 상수항이 달라진다
      const wrong = linearOf(s.A, s.B, s.s2, s.r2);
      if (wrong[2] === s.c) return "기준 1 의 오류가 같은 일차식을 낸다";
      return false;
    },
  },
  make(...a) {
    const s = partsOf(...a);
    const { A, B, p, q, c, free, fi, roots, pts, one } = s;
    const r = rt(s.r2);
    const sd = rt(s.s2);
    const eqA = `(x${sgn(-A[0])})^2+(y${sgn(-A[1])})^2=${s.r2}`;
    const eqB = `(x${sgn(-B[0])})^2+(y${sgn(-B[1])})^2=${s.s2}`;
    const lin = lineText(p, q, c);
    const wrongLin = lineText(...linearOf(A, B, s.s2, s.r2));
    const other = free === "x" ? "y" : "x";
    let sub: string;
    let subPartial: string;
    let subError: string;
    let solve: string;
    if (s.axis) {
      // 고정된 문자의 값
      const v0 = pts[0]![1 - fi];
      const a0 = A[1 - fi];
      const af = A[fi];
      const k = s.r2 - (v0 - a0) ** 2;
      const sq = `(${free}${sgn(-af)})^2`;
      sub = `$${other}=${v0}$를 $\\overline{${P("PA")}}^2=${s.r2}$의 식에 넣으면 $(${v0}-${wr(a0)})^2+${sq}=${s.r2}$이므로 $${sq}=${k}$이다.`;
      subPartial = `$${other}=${v0}$를 넣었으나 $${sq}$의 값을 구하지 못했다.`;
      subError = `$(${v0}-${wr(a0)})^2$을 빼지 않고 $${sq}=${s.r2}$로 놓았다.`;
      const kk = Math.sqrt(k);
      solve = `$${free}${sgn(-af)}=${kk}$ 또는 $${free}${sgn(-af)}=-${kk}$이므로 $${free}=${roots[0]}$ 또는 $${free}=${roots[1]}$이다.`;
    } else {
      // other = beta·free + alpha
      const [cf, co] = free === "x" ? [p, q] : [q, p]; // free 의 계수 · other 의 계수(±1)
      const beta = -cf * co;
      const alpha = c * co;
      const B2 = -(roots[0]! + (roots[1] ?? roots[0]!));
      const C2 = roots[0]! * (roots[1] ?? roots[0]!);
      const disc = B2 * B2 - 4 * C2;
      sub = `$${affText(other, beta, free, alpha)}$를 $\\overline{${P("PA")}}^2=${s.r2}$의 식에 대입하여 정리하면 $${quadText(free, B2, C2)}=0$이고, 판별식은 $D=${wr(B2)}^2-4\\times ${wr(C2)}=${disc}$이다.`;
      subPartial = `일차식을 대입했으나 한 문자의 이차방정식으로 정리하지 못했다.`;
      subError = `$${affText(other, beta, free, alpha)}$에서 $${free}$의 계수의 부호를 바꾸어 $${affText(other, -beta, free, alpha)}$를 대입했다.`;
      solve = one
        ? `$D=0$이므로 중근 $${free}=${roots[0]}$을 갖는다.`
        : `$${free}=${roots[0]}$ 또는 $${free}=${roots[1]}$이다.`;
    }
    const otherOf = (t: number) => pts.find((u) => u[fi] === t)![1 - fi];
    const pointsLine = one
      ? `$${other}=${otherOf(roots[0]!)}$이므로 점 $${P("P")}$는 $${xy(...pts[0]!)}$ 하나이다.`
      : `각각 $${other}=${otherOf(roots[0]!)}$, $${other}=${otherOf(roots[1]!)}$이므로 점 $${P("P")}$는 $${xy(...pts[0]!)}$, $${xy(...pts[1]!)}$이다.`;
    const solveError = one
      ? s.axis
        ? `$${free}$의 값이 하나뿐이어서 점이 없다고 보았다.`
        : `중근 $${free}=${roots[0]}$을 $\\overline{${P("PA")}}^2=${s.r2}$의 식에 넣어 $${other}$의 값을 둘 구했다.`
      : `$${free}=${roots[0]}$에 대응하는 점 $${xy(...pts.find((u) => u[fi] === roots[0])!)}$만 구했다.`;
    const branch = branchOf(...a);
    // 재검토 15 · 9: 맞는 다른 풀이가 뒤 기준에서도 점수를 받게 — 다른 문자의 소거 · 판별식 없이 인수분해 · (점이 하나) 일직선과 닮음
    const ab = rt(d2(A, B));
    const lineAlt = one
      ? ` 또는 $\\overline{${P("PA")}}$, $\\overline{${P("PB")}}$의 합이나 차가 $\\overline{${P("AB")}}=${ab}$와 같으므로 점 $${P("P")}$가 직선 $${P("AB")}$ 위에 있음을 보여도 된다.`
      : "";
    const subAlt = one
      ? ` 점 $${P("P")}$가 직선 $${P("AB")}$ 위에 있음을 보였다면 닮음으로 점 $${P("A")}$와 점 $${P("P")}$의 좌표의 차가 두 점 $${P("A")}$, $${P("B")}$의 좌표의 차의 몇 배인지 구해도 된다.`
      : "";
    return {
      branch,
      slots: [A[0], A[1], B[0], B[1], r, sd],
      answer: answerOf(pts),
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $\\overline{${P("PA")}}^2=${s.r2}$, $\\overline{${P("PB")}}^2=${s.s2}$이므로 $${eqA}$, $${eqB}$이다.`,
        [
          `두 식을 빼면 $x^2$, $y^2$이 지워져 $${lin}$이다.`,
          "거리의 제곱으로 두 식을 세웠으나 빼서 일차식으로 정리하지 못했다.",
          `두 식을 각각 전개한 뒤 한 식에서 다른 식을 빼도 같은 일차식을 얻는다.${lineAlt}`,
          `두 식을 뺄 때 우변을 $${s.s2}-${s.r2}$로 써서 $${wrongLin}$을 얻었다.`,
          undefined,
          { evidence: "두 식을 빼서 얻은 일차식" },
        ],
        [
          sub,
          subPartial,
          `$\\overline{${P("PA")}}^2=${s.r2}$ 대신 $\\overline{${P("PB")}}^2=${s.s2}$의 식에 대입해도 같은 ${s.axis ? "값" : "이차방정식"}을 얻는다.${s.axis ? "" : ` $${other}$ 대신 $${free}$를 소거하여 $${other}$의 이차방정식을 세워도 되고, 판별식을 구하지 않고 바로 인수분해해도 된다.`}${subAlt}`,
          subError,
          undefined,
          { evidence: s.axis ? "한 문자의 값을 넣어 얻은 식" : "일차식을 대입하여 얻은 이차방정식" },
        ],
        [
          `${solve} ${pointsLine}`,
          one
            ? "한 문자의 값은 구했으나 다른 문자의 값을 구하지 못했다."
            : "한 문자의 값은 구했으나 다른 문자의 값을 구하지 못했다. 또는 두 점 가운데 하나만 구했다.",
          `${s.axis ? "양변을 전개하여 이차방정식을 인수분해해도 된다." : "이차방정식을 인수분해하거나 근의 공식으로 풀어도 된다."}${one ? " 닮음으로 구한 비로 점의 좌표를 구해도 된다." : ""}`,
          solveError,
          undefined,
          { evidence: "근에 대응하는 점의 좌표" },
        ],
        `따라서 점 $${P("P")}$의 좌표는 ${answerOf(pts)}이다.`,
      ],
      figure: figure({
        dots: [
          { at: A, name: "A" },
          { at: B, name: "B" },
        ],
      }),
    };
  },
  check(slots, _form, _choices, g) {
    const [ax, ay, bx, by] = slots.slice(0, 4).map(int);
    const r2 = int(product(E(slots[4]!), E(slots[4]!)));
    const s2 = int(product(E(slots[5]!), E(slots[5]!)));
    need(["A", "B"].every((n) => g.names.includes(n)) && g.marks.length === 2, "그림에 두 점이 없습니다.");
    const A: Pt = [ax!, ay!];
    const B: Pt = [bx!, by!];
    // 다른 길: 격자점을 차례로 넣어 두 거리의 제곱을 모두 만족하는 점을 찾는다.
    const hits: Pt[] = [];
    for (let x = -30; x <= 30; x++)
      for (let y = -30; y <= 30; y++)
        if (d2([x, y], A) === r2 && d2([x, y], B) === s2) hits.push([x, y]);
    need(hits.length >= 1 && hits.length <= 2, "조건을 만족하는 격자점이 하나나 둘이 아닙니다.");
    // 두 원의 교점이 모두 격자점인지: 원의 중심 사이 거리와 반지름으로 교점의 개수를 따로 센다.
    const d = d2(A, B);
    const tangent = (r2 + s2 - d) ** 2 === 4 * r2 * s2;
    need(tangent === (hits.length === 1), "교점의 개수가 격자점의 개수와 다릅니다.");
    const [p, q, c] = linearOf(A, B, r2, s2);
    const axis = p === 0 || q === 0;
    const fi = axis ? (q === 0 ? 1 : 0) : Math.abs(q) === 1 ? 0 : 1;
    const roots = [...new Set(hits.map((h) => h[fi]!))].sort((s, t) => s - t);
    let fact2: number;
    if (axis) {
      const v0 = hits[0]![1 - fi]!;
      fact2 = r2 - (v0 - A[1 - fi]!) ** 2;
    } else {
      const [u, w] = [roots[0]!, roots[1] ?? roots[0]!];
      fact2 = (u - w) ** 2;
    }
    return withGraph(
      res(
        sortPts(hits).map((h) => `$(${h[0]}, ${h[1]})$`).join(" 또는 "),
        [c],
        [fact2],
        roots,
      ),
      drawnOf({
        dots: [
          { at: A, name: "A" },
          { at: B, name: "B" },
        ],
      }),
    );
  },
});
