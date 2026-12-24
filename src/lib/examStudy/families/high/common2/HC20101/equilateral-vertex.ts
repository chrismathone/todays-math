/**
 * 1-11 정삼각형이 되도록 하는 세 번째 꼭짓점 (응용 · 객관식 · 그림 없음). 설계 §1 #11.
 *
 * 판단: CA=CB 를 전개하여 이차항이 지워진 일차방정식을 얻고, CA²=AB² 에 대입하여 이차방정식을 푼다 → 두 점 가운데 조건
 * (한 좌표의 부호)에 맞는 것을 고른다. 근호 √3 이 남는다. 갈래: 밑변이 축 위 · 축에 나란함 · 비스듬함.
 * 그림을 두지 않는다 — 밑변이 축에 나란하면 두 점의 점선이 한 직선에 겹쳐 그림 규칙 1 에 걸린다(설계는 ○).
 * 중점 공식(HC20103)과 기울기(HC20105)를 쓰지 않는다 — 일차방정식은 CA²=CB² 를 전개하여 얻는다.
 *
 * 같은 수: 평행이동 · 90° 회전 · 축 대칭은 쌍둥이다 → 열쇠는 (밑변의 두 좌표의 차의 절댓값 · 밑변이 축 위인가).
 * 흔한 오류(보기): 조건에 맞지 않는 다른 점 · 두 근을 엇갈려 짝지음 · 일차식에서 부호를 잘못 옮김 · x, y 를 바꾸어 적음 ·
 * (축에 나란할 때) 빼야 할 제곱을 빼지 않음 / 더함.
 */
import { int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { sgn } from "../../mp";
import { spec, type Wrong } from "../../spec";
import { P, gcd, pick, wr } from "./kit";

const KEY = "equilateral-vertex";
/** A(x1, y1), B(x1+d, y1+e) · axis: 조건을 거는 좌표(0 x · 1 y) */
type Args = [x1: number, y1: number, d: number, e: number, axis: number];
const BRANCH = ["밑변이 축 위", "밑변이 축에 나란함", "밑변이 비스듬함"];
/** u + v√r */
type Surd = readonly [u: number, v: number, r: number];
const val = ([u, v, r]: Surd) => u + v * Math.sqrt(r);
function sv([u, v, r]: Surd) {
  if (v === 0) return `${u}`;
  const root = `${Math.abs(v) === 1 ? "" : Math.abs(v)}\\sqrt{${r}}`;
  if (u === 0) return `${v < 0 ? "-" : ""}${root}`;
  return `${u}${v < 0 ? "-" : "+"}${root}`;
}
const pt = (x: Surd, y: Surd) => `(${sv(x)}, ${sv(y)})`;
/** (문자 − c)² — c 가 0 이면 문자² */
const vsq = (v: string, c: number) => (c === 0 ? `${v}^2` : `(${v}${sgn(-c)})^2`);
/** (a − b)² — b 가 0 이면 a² */
const nsq = (a: number, b: number) =>
  b === 0 ? `${wr(a)}^2` : a === 0 ? `${wr(-b)}^2` : `(${a}-${wr(b)})^2`;
/** AB² 의 두 항 — 차가 0 인 항은 쓰지 않는다 */
const ab2 = (x2: number, x1: number, y2: number, y1: number) =>
  [x2 === x1 ? "" : nsq(x2, x1), y2 === y1 ? "" : nsq(y2, y1)].filter(Boolean).join("+");
const same = (a: Surd, b: Surd) => a[0] === b[0] && (a[1] === b[1] || (a[1] === 0 && b[1] === 0)) && (a[1] === 0 || a[2] === b[2]);
const samePt = (a: readonly [Surd, Surd], b: readonly [Surd, Surd]) => same(a[0], b[0]) && same(a[1], b[1]);

const branchOf = (...x: Args) => {
  const [x1, y1, d, e] = x;
  if (d !== 0 && e !== 0) return 2;
  return (e === 0 && y1 === 0) || (d === 0 && x1 === 0) ? 0 : 1;
};

/** 풀이: 두 꼭짓점 C₁, C₂ 와 글 */
function solve(...x: Args) {
  const [x1, y1, d, e] = x;
  const [x2, y2] = [x1 + d, y1 + e];
  const N = d * d + e * e;
  const mx = x1 + d / 2;
  const my = y1 + e / 2;
  // 두 점: M ± (√3/2)(−e, d)
  const C = [1, -1].map((s) => [[mx, (-s * e) / 2, 3] as Surd, [my, (s * d) / 2, 3] as Surd] as const);
  // 일차방정식 d·x + e·y = K (CA²=CB² 를 전개)
  const K = (x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1) / 2;
  const g = gcd(gcd(Math.abs(d), Math.abs(e)), Math.abs(K)) || 1;
  let [a, b, c] = [d / g, e / g, K / g];
  if (a < 0 || (a === 0 && b < 0)) [a, b, c] = [-a, -b, -c];
  return { x1, y1, x2, y2, N, mx, my, C, lin: [a, b, c] as const };
}
const linText = (a: number, b: number, c: number) => {
  const term = (k: number, v: string, first: boolean) =>
    k === 0 ? "" : `${first ? (k < 0 ? "-" : "") : k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`;
  return `${term(a, "x", true)}${term(b, "y", a === 0)}=${c}`;
};

/** 조건: axis 좌표의 부호가 두 점에서 다르면 양수인 쪽(또는 음수인 쪽)을 고른다 */
function chosen(...x: Args) {
  const s = solve(...x);
  const k = x[4];
  const [p, q] = [val(s.C[0]![k]!), val(s.C[1]![k]!)];
  if (p * q >= 0) return undefined;
  // 양수 쪽을 고른다
  return p > 0 ? { right: s.C[0]!, other: s.C[1]! } : { right: s.C[1]!, other: s.C[0]! };
}

function slips(...x: Args): { at: readonly [Surd, Surd]; why: string }[] {
  const s = solve(...x);
  const pick2 = chosen(...x)!;
  const [R, O] = [pick2.right, pick2.other];
  const [x1, y1, d, e] = x;
  const out: { at: readonly [Surd, Surd]; why: string }[] = [
    { at: O, why: `두 점 가운데 조건에 맞지 않는 점 $${pt(...O)}$을 골랐다.` },
    { at: [R[1], R[0]], why: `구한 $x$, $y$의 값을 바꾸어 적었다.` },
  ];
  if (d !== 0 && e !== 0) {
    const [a, b] = s.lin;
    // 엇갈린 짝: 고른 점의 한 좌표와 다른 점의 다른 좌표
    out.push({ at: [R[0], O[1]], why: `두 근에서 얻은 $x$, $y$의 값을 엇갈려 짝지었다.` });
    // 일차식에서 부호를 잘못 옮김: 풀린 문자의 값을 −(그 문자의 바른 값 − 상수) 로
    const solvedX = Math.abs(a) === 1; // x 를 일차식으로 나타냈다
    const [mx, my] = [s.mx, s.my];
    // x = (c − b y)/a 를 x = (c + b y)/a 로: x − mx' 의 무리 부분 부호와 유리 부분이 바뀐다 — 바른 값에서 계산
    if (solvedX) {
      const y = R[1];
      const xx: Surd = [(s.lin[2] + b * y[0]) / a, (b * y[1]) / a, 3];
      out.push({ at: [xx, y], why: `$${linText(...s.lin)}$에서 $x$를 나타낼 때 $y$의 항의 부호를 바꾸지 않고 옮겼다.` });
    } else {
      const xv = R[0];
      const yy: Surd = [(s.lin[2] + a * xv[0]) / b, (a * xv[1]) / b, 3];
      out.push({ at: [xv, yy], why: `$${linText(...s.lin)}$에서 $y$를 나타낼 때 $x$의 항의 부호를 바꾸지 않고 옮겼다.` });
    }
    void mx;
    void my;
  } else {
    // 축에 나란함: 남는 좌표 t 에 대하여 (t − t1)² = N − (밑변의 반)² — 빼지 않음 / 더함
    const half = (d || e) / 2;
    const tIdx = e === 0 ? 1 : 0;
    const t1 = tIdx === 1 ? y1 : x1;
    const sign = Math.sign(val(R[tIdx]!) - t1);
    const fix = R[1 - tIdx]!;
    const noSub: Surd = [t1 + sign * Math.abs(2 * half), 0, 3];
    const add: Surd = [t1, sign * Math.abs(half), 5];
    const mk = (t: Surd): readonly [Surd, Surd] => (tIdx === 1 ? [fix, t] : [t, fix]);
    const tv = tIdx === 1 ? "y" : "x";
    out.push({ at: mk(noSub), why: `$${vsq(tv, t1)}=${s.N}$으로 놓아 $${half * half}$을 빼지 않았다.` });
    out.push({ at: mk(add), why: `$${half * half}$을 빼지 않고 더하여 $${vsq(tv, t1)}=${s.N + half * half}$로 놓았다.` });
  }
  return out;
}
const distinct = (...x: Args) => {
  const R = chosen(...x)!.right;
  const seen: (readonly [Surd, Surd])[] = [R];
  return slips(...x).filter((w) => {
    if (seen.some((p) => samePt(p, w.at))) return false;
    seen.push(w.at);
    return true;
  });
};
const keyOf = (...x: Args) => {
  const [, , d, e] = x;
  const [p, q] = [Math.abs(d), Math.abs(e)].sort((u, v) => u - v);
  return `eqtri:${p}:${q}:${branchOf(...x) === 0 ? "on" : "off"}`;
};

export const equilateralVertex = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "정삼각형이 되도록 하는 세 번째 꼭짓점",
  ability: "calculation",
  plan: "점 C 를 (x, y) 로 놓고 CA²=CB² 를 전개한 일차방정식을 CA²=AB² 에 대입하여 이차방정식을 풀고, 두 점 가운데 조건에 맞는 것을 고른다.",
  why: "같은 거리의 조건을 일차방정식으로 바꾸고, 다른 거리 조건에 대입하여 두 점을 얻은 뒤 조건으로 하나를 고르는 판단이 이어진다.",
  concepts: [1, 3],
  pre: ["HC10206"],
  prompt: [
    `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 삼각형 $${P("ABC")}$가 정삼각형이 되도록 하는 점 $${P("C")}$의 $x$좌표가 양수일 때, 점 $${P("C")}$의 좌표는?`,
    `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 삼각형 $${P("ABC")}$가 정삼각형이 되도록 하는 점 $${P("C")}$의 $y$좌표가 양수일 때, 점 $${P("C")}$의 좌표는?`,
  ],
  args: [],
  more: {
    domain: "A 의 좌표는 -4 ~ 4 의 정수, 밑변의 두 좌표의 차는 0 · ±2 · ±4 · ±6",
    when: "두 점 C 의 조건을 거는 좌표의 부호가 서로 다르다. 비스듬한 밑변은 일차방정식의 한 계수가 ±1 이다(대입이 분수 없이 된다). 서로 다른 오답 넷.",
    branch: BRANCH.join(" / "),
    load: "꼭짓점의 좌표의 절댓값 9 이하",
    each: () => {
      const out: Args[] = [];
      const D = [-6, -4, -2, 0, 2, 4, 6];
      for (let x1 = -4; x1 <= 4; x1++)
        for (let y1 = -4; y1 <= 4; y1++)
          for (const d of D)
            for (const e of D) for (const axis of [0, 1]) if (d > 0 || (d === 0 && e > 0)) out.push([x1, y1, d, e, axis]);
      return pick(out, KEY, 8000);
    },
    test: (...x) => {
      const [x1, y1, d, e] = x;
      const s = solve(...x);
      const [a, b] = s.lin;
      const far = [s.x2, s.y2, x1, y1].some((v) => Math.abs(v) > 9);
      return (
        (far && "점이 멀다") ||
        (x1 === 0 && y1 === 0 && "A 가 원점") ||
        (d !== 0 && e !== 0 && Math.abs(a) !== 1 && Math.abs(b) !== 1 && "일차방정식에 계수 1 이 없다") ||
        (!chosen(...x) && "조건으로 두 점이 갈리지 않는다") ||
        (s.C.some((p) => p.some((q) => Math.abs(val(q)) > 9)) && "꼭짓점이 멀다") ||
        (distinct(...x).length < 4 && "서로 다른 오답이 넷이 안 된다") ||
        // 조건의 좌표가 0 인 점이 밑변의 끝이면 «양수» 판단이 A, B 에 기댄다 — 거르지 않는다
        false
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit: (...x) => {
      // 다른 길: 고른 점에서 A, B 까지의 거리의 제곱이 AB² 와 같은가(수치)
      const s = solve(...x);
      const R = chosen(...x)!.right;
      const [cx, cy] = [val(R[0]), val(R[1])];
      const da = (cx - s.x1) ** 2 + (cy - s.y1) ** 2;
      const db = (cx - s.x2) ** 2 + (cy - s.y2) ** 2;
      if (Math.abs(da - s.N) > 1e-9 || Math.abs(db - s.N) > 1e-9) return "고른 점이 정삼각형의 꼭짓점이 아니다";
      for (const w of distinct(...x)) {
        const [wx, wy] = [val(w.at[0]), val(w.at[1])];
        const ok =
          Math.abs((wx - s.x1) ** 2 + (wy - s.y1) ** 2 - s.N) < 1e-9 &&
          Math.abs((wx - s.x2) ** 2 + (wy - s.y2) ** 2 - s.N) < 1e-9 &&
          val(w.at[x[4]]!) > 0;
        if (ok) return `오답이 조건을 만족한다: ${w.why}`;
      }
      return false;
    },
  },
  make(...x) {
    const [x1, y1, d, e, axis] = x;
    const s = solve(...x);
    const { right: R } = chosen(...x)!;
    const [a, b, c] = s.lin;
    const steps = [
      `점 $${P("C")}$의 좌표를 $(x, y)$라 하면 삼각형 $${P("ABC")}$가 정삼각형이므로 $\\overline{${P("CA")}}=\\overline{${P("CB")}}=\\overline{${P("AB")}}$이고, $\\overline{${P("AB")}}^2=${ab2(s.x2, x1, s.y2, y1)}=${s.N}$이다.`,
      `$\\overline{${P("CA")}}^2=\\overline{${P("CB")}}^2$에서 $${vsq("x", x1)}+${vsq("y", y1)}=${vsq("x", s.x2)}+${vsq("y", s.y2)}$이고, 전개하여 정리하면 $${linText(a, b, c)}$이다.`,
    ];
    if (d === 0 || e === 0) {
      // 축에 나란함: 한 좌표가 정해지고 남은 좌표의 이차방정식
      const tIdx = e === 0 ? 1 : 0;
      const [tv, t1] = tIdx === 1 ? ["y", y1] : ["x", x1];
      const fixed = tIdx === 1 ? s.mx : s.my;
      const f1 = tIdx === 1 ? x1 : y1;
      const half2 = (fixed - f1) ** 2;
      const h = Math.abs((d || e) / 2);
      steps.push(
        `$\\overline{${P("CA")}}^2=${s.N}$에 대입하면 $${tIdx === 1 ? `${nsq(fixed, f1)}+${vsq("y", t1)}` : `${vsq("x", t1)}+${nsq(fixed, f1)}`}=${s.N}$이므로 $${vsq(tv, t1)}=${s.N}-${half2}=${s.N - half2}$이고, $${tv}=${sv([t1, h, 3])}$ 또는 $${tv}=${sv([t1, -h, 3])}$이다.`,
      );
    } else {
      // 비스듬함: 계수가 1 인 문자를 나타내어 대입
      const solvedX = Math.abs(a) === 1;
      const [sv1, tv] = solvedX ? ["x", "y"] : ["y", "x"];
      // s = α + β t
      const [ca, cb] = solvedX ? [a, b] : [b, a];
      const alpha = c / ca;
      const beta = -cb / ca;
      const [s1, t1] = solvedX ? [x1, y1] : [y1, x1];
      const A = beta * beta + 1;
      const B = 2 * (beta * (alpha - s1) - t1);
      const Cq = (alpha - s1) ** 2 + t1 * t1 - s.N;
      const g = gcd(gcd(A, Math.abs(B)), Math.abs(Cq)) || 1;
      const [qa, qb, qc] = [A / g, B / g, Cq / g];
      const mt = -B / (2 * A);
      const k = Math.sqrt((B * B - 4 * A * Cq) / (4 * A * A) / 3);
      need(Number.isInteger(mt) && Number.isInteger(k), "근이 정리되지 않습니다.");
      const lin = (t: string) => `${alpha === 0 ? "" : alpha}${beta === 0 ? "" : `${beta < 0 ? "-" : alpha === 0 ? "" : "+"}${Math.abs(beta) === 1 ? "" : Math.abs(beta)}${t}`}`;
      const quad = `${qa === 1 ? "" : qa}${tv}^2${qb === 0 ? "" : `${qb < 0 ? "-" : "+"}${Math.abs(qb) === 1 ? "" : Math.abs(qb)}${tv}`}${qc === 0 ? "" : sgn(qc)}=0`;
      steps.push(
        `$${sv1}=${lin(tv)}$를 $\\overline{${P("CA")}}^2=${s.N}$, 곧 $${vsq("x", x1)}+${vsq("y", y1)}=${s.N}$에 대입하여 정리하면 $${quad}$이고, 근의 공식에서 $${tv}=${sv([mt, k, 3])}$ 또는 $${tv}=${sv([mt, -k, 3])}$이다.`,
      );
      const tIdx = solvedX ? 1 : 0;
      const [P1, P2] = [s.C[0]!, s.C[1]!].sort((p, q) => val(q[tIdx]!) - val(p[tIdx]!));
      steps.push(
        `$${sv1}=${lin(tv)}$에서 $${tv}=${sv(P1![tIdx]!)}$일 때 $${sv1}=${sv(P1![1 - tIdx]!)}$, $${tv}=${sv(P2![tIdx]!)}$일 때 $${sv1}=${sv(P2![1 - tIdx]!)}$이다.`,
      );
    }
    const [c1, c2] = [s.C[0]!, s.C[1]!];
    const coord = axis === 0 ? "x" : "y";
    steps.push(
      `점 $${P("C")}$는 $${pt(...c1)}$ 또는 $${pt(...c2)}$이고, 이 가운데 $${coord}$좌표가 양수인 것은 $${pt(...R)}$이다.`,
      `따라서 점 $${P("C")}$의 좌표는 $${pt(...R)}$이다.`,
    );
    const wrong: Wrong[] = distinct(...x).map((w) => [`$${pt(...w.at)}$`, w.why]);
    return aim(
      {
        branch: BRANCH[branchOf(...x)]!,
        form: axis,
        slots: [x1, y1, s.x2, s.y2],
        answer: `$${pt(...R)}$`,
        steps,
        wrong,
      },
      seat([...x]),
    );
  },
  check(slots, form) {
    const [x1, y1, x2, y2] = slots.map(int);
    const [d, e] = [x2! - x1!, y2! - y1!];
    need(d % 2 === 0 && e % 2 === 0 && (d !== 0 || e !== 0), "밑변의 좌표의 차가 짝수가 아닙니다.");
    // 다른 길: C = A + (B−A) 를 ±60° 돌린 것 — cos 60° = 1/2, sin 60° = √3/2
    const cand = [1, -1].map(
      (s) => [[x1! + d / 2, (-s * e) / 2, 3] as Surd, [y1! + e / 2, (s * d) / 2, 3] as Surd] as const,
    );
    const ok = cand.filter((p) => val(p[form]!) > 0);
    need(ok.length === 1, "조건에 맞는 점이 하나가 아닙니다.");
    const N = d * d + e * e;
    return res(`$${pt(...ok[0]!)}$`, [N]);
  },
});
