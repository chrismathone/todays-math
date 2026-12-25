/**
 * 심화하 · 단답형 — 세 꼭짓점의 좌표로 세 수선이 만나는 점(설계 9-14 · 묶음 U).
 * 결정적인 판단: 두 꼭짓점에서 마주 보는 변(또는 그 연장선)에 내린 수선의 방정식을 기울기의 곱이 −1 인 것으로 세워 교점을 구하고,
 * 그 점이 셋째 수선 위에 있음을 확인한다. 변이 축과 평행하면 수선은 축과 수직인 직선이다. 낱말 «수심»은 쓰지 않는다(총괄 ⑶).
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 수선 대신 중선을 그어 무게중심을 답함 · 수선의 기울기를 −1/m 이 아니라 1/m 로.
 * 검산은 인쇄된 세 꼭짓점으로 두 수선을 내적의 식(방향 벡터 없이 두 일차식)으로 세워 풀고 셋째 수선에 넣는다.
 */
import { int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { gcd, P, rootText, steady } from "./kit";

/** A(a1, a2), B(b1, b2), C(c1, c2) */
type A = [number, number, number, number, number, number];
type Pt = readonly [number, number];

const pts = (a: readonly number[]): Pt[] => [
  [a[0]!, a[1]!],
  [a[2]!, a[3]!],
  [a[4]!, a[5]!],
];

/** 점 p 를 지나고 q→r 에 수직인 직선 u x + v y = w */
const perp = (p: Pt, q: Pt, r: Pt) => {
  const [u, v] = [r[0] - q[0], r[1] - q[1]];
  return [u, v, u * p[0] + v * p[1]] as const;
};
/** 두 직선의 교점(크라메르) */
function meet(l: readonly number[], m: readonly number[]): Pt | undefined {
  const det = l[0]! * m[1]! - l[1]! * m[0]!;
  if (det === 0) return undefined;
  return [
    (l[2]! * m[1]! - l[1]! * m[2]!) / det,
    (l[0]! * m[2]! - l[2]! * m[0]!) / det,
  ];
}

/** 세 수선의 교점과 오해의 답 */
function parts(a: readonly number[]) {
  const [A0, B0, C0] = pts(a);
  const H = meet(perp(A0!, B0!, C0!), perp(B0!, C0!, A0!))!;
  const G: Pt = [
    (A0![0] + B0![0] + C0![0]) / 3,
    (A0![1] + B0![1] + C0![1]) / 3,
  ];
  // 기울기를 1/m 로: 점 p 를 지나고 방향이 (q→r 의 y 차, x 차) — 곧 직선 q r 을 y = x 에 뒤집은 방향
  const flip = (p: Pt, q: Pt, r: Pt) => {
    const [dx, dy] = [r[0] - q[0], r[1] - q[1]];
    // 방향 (dy, dx) 에 수직인 법선 (dx, −dy)
    return [dx, -dy, dx * p[0] - dy * p[1]] as const;
  };
  const W = meet(flip(A0!, B0!, C0!), flip(B0!, C0!, A0!));
  return { H, G, W };
}

/** 인쇄된 세 꼭짓점으로 두 수선의 교점을 구하고 셋째 수선 위에 있는지 본다(저작 식과 따로 — 다른 두 수선을 쓴다) */
function solve(slots: readonly string[]) {
  const [A0, B0, C0] = pts(slots.map((s) => int(s)));
  const cross =
    (B0![0] - A0![0]) * (C0![1] - A0![1]) -
    (B0![1] - A0![1]) * (C0![0] - A0![0]);
  need(cross !== 0, "세 점이 한 직선 위에 있습니다.");
  // 점 C 에서 AB 에, 점 A 에서 BC 에 내린 수선
  const H = meet(perp(C0!, A0!, B0!), perp(A0!, B0!, C0!));
  need(!!H, "두 수선이 만나지 않습니다.");
  const [u, v, w] = perp(B0!, C0!, A0!);
  need(
    Math.abs(u * H![0] + v * H![1] - w) < 1e-9,
    "셋째 수선이 그 점을 지나지 않습니다.",
  );
  return H!;
}

const fmt = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** u x + v y = w 를 «y = …» 나 «x = …» 로 */
function lineText(u: number, v: number, w: number) {
  const g = gcd(gcd(Math.abs(u), Math.abs(v)), Math.abs(w)) || 1;
  [u, v, w] = [u / g, v / g, w / g];
  if (v === 0) return `x=${rootText(1, w, u)}`;
  if (u === 0) return `y=${rootText(1, w, v)}`;
  const m = rootText(1, -u, v);
  const k = rootText(1, w, v);
  const slope = m === "1" ? "" : m === "-1" ? "-" : m;
  return `y=${slope}x${k === "0" ? "" : k.startsWith("-") ? k : `+${k}`}`;
}

export const altitudeMeet = spec<A>({
  key: "three-altitudes-meet-point",
  format: "단답형",
  difficulty: "심화하",
  title: "세 꼭짓점에서 내린 세 수선이 만나는 점",
  ability: "reasoning",
  plan: "두 꼭짓점에서 마주 보는 변(또는 그 연장선)에 내린 수선의 방정식을 기울기의 곱이 $-1$인 것으로 세워 교점을 구하고, 그 점이 셋째 수선 위에 있음을 확인한다.",
  why: "수선은 마주 보는 변에 수직인 직선이다 — 기울기의 곱이 $-1$이고, 변이 축과 평행하면 수선은 다른 축과 평행하다. 중선과 헷갈리지 않아야 한다.",
  concepts: [3, 4],
  pre: ["h2-01-07-c1"],
  bundle: "U",
  prompt: `좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 세 꼭짓점에서 마주 보는 변 또는 그 연장선에 내린 세 수선은 한 점에서 만난다. 이 점의 좌표를 $(p, q)$라 할 때, $p+q$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "꼭짓점은 격자점(B 를 원점에서 지어 −2 ~ 1 만큼 옮김) — 세 수선이 만나는 점이 격자점이고 꼭짓점이 아니다(직각삼각형이 아니다)",
    when: "무게중심 · 기울기를 1/m 로 쓴 교점의 p + q 가 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "한 변이 축과 평행 / 세 변 모두 기울어짐",
    load: "좌표의 절댓값 9 이하",
    each: () => {
      const out: A[] = [];
      const r = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
      for (const [a1, a2, c1, c2] of grid(r, r, r, r)) {
        const [ox, oy] = [((a1 + c2 + 9) % 4) - 2, ((a2 + c1 + 9) % 4) - 1];
        out.push([a1 + ox, a2 + oy, ox, oy, c1 + ox, c2 + oy]);
      }
      return spread(out, "h2-0109-altitude-meet");
    },
    test: (...a) => {
      const [A0, B0, C0] = pts(a);
      const cross =
        (B0![0] - A0![0]) * (C0![1] - A0![1]) -
        (B0![1] - A0![1]) * (C0![0] - A0![0]);
      if (cross === 0) return "세 점이 한 직선 위";
      const t = parts(a);
      if (!t.H.every(Number.isInteger)) return "교점이 격자점이 아님";
      if ([A0, B0, C0].some((p) => p![0] === t.H[0] && p![1] === t.H[1]))
        return "직각삼각형";
      if (t.H.some((v) => Math.abs(v) > 9)) return "교점이 멂";
      const ans = t.H[0] + t.H[1];
      const slots = a.map(String);
      if (echoes(`$${ans}$`, slots.join(" "))) return "답이 발문에 보임";
      const wrong = [t.G[0] + t.G[1], t.W ? t.W[0] + t.W[1] : NaN];
      if (wrong.some((v) => Math.abs(v - ans) < 1e-9))
        return "오해의 답이 정답과 같음";
      let H: Pt;
      try {
        H = solve(slots);
      } catch {
        return "검산이 던짐";
      }
      if (H[0] + H[1] !== ans) return "검산과 다름";
      if (steady(slots, (s) => String(solve(s).join(","))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (...a) => {
      const t = parts(a);
      const ans = t.H[0] + t.H[1];
      return (
        [t.G[0] + t.G[1], t.W ? t.W[0] + t.W[1] : NaN].some(
          (v) => Math.abs(v - ans) < 1e-9,
        ) && "흔한 오해의 답이 정답과 같음"
      );
    },
    twin: (...a) => a.join("|"),
    // 평행이동 · 90° 돌림 · 뒤집기 · 꼭짓점 이름의 바꿈 · 닮음을 지운다
    same: (...a) => {
      const ps = pts(a);
      const maps: ((p: Pt) => Pt)[] = [
        ([x, y]) => [x, y],
        ([x, y]) => [-y, x],
        ([x, y]) => [-x, -y],
        ([x, y]) => [y, -x],
        ([x, y]) => [-x, y],
        ([x, y]) => [x, -y],
        ([x, y]) => [y, x],
        ([x, y]) => [-y, -x],
      ];
      const orders = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ];
      const forms: string[] = [];
      for (const m of maps)
        for (const o of orders) {
          const q = o.map((i) => m(ps[i]!));
          const [bx, by] = q[0]!;
          const t = q.map(([x, y]) => [x - bx, y - by]);
          const g = t.flat().reduce((s, v) => gcd(s, Math.abs(v)), 0) || 1;
          forms.push(t.map(([x, y]) => `${x / g},${y / g}`).join(";"));
        }
      return [`h2f9:alt:${forms.sort()[0]}`];
    },
    count: 8,
  },
  make(...a) {
    const [A0, B0, C0] = pts(a);
    const t = parts(a);
    const [p, q] = t.H;
    const la = perp(A0!, B0!, C0!);
    const lb = perp(B0!, C0!, A0!);
    const lc = perp(C0!, A0!, B0!);
    const flat = [
      [B0, C0],
      [C0, A0],
      [A0, B0],
    ].some(([u, v]) => u![0] === v![0] || u![1] === v![1]);
    /** 꼭짓점 X 에서 변 YZ 에 내린 수선의 글 */
    const say = (x: string, yz: string, Y: Pt, Z: Pt, l: readonly number[]) => {
      const [dx, dy] = [Z[0] - Y[0], Z[1] - Y[1]];
      const side =
        dy === 0
          ? `직선 ${yz}는 $x$축과 평행하므로 꼭짓점 $${P(x)}$에서 내린 수선은 $${lineText(l[0]!, l[1]!, l[2]!)}$`
          : dx === 0
            ? `직선 ${yz}는 $y$축과 평행하므로 꼭짓점 $${P(x)}$에서 내린 수선은 $${lineText(l[0]!, l[1]!, l[2]!)}$`
            : `직선 ${yz}의 기울기는 $${rootText(1, dy, dx)}$이므로 꼭짓점 $${P(x)}$에서 내린 수선은 기울기가 $${rootText(1, -dx, dy)}$이고 $${lineText(l[0]!, l[1]!, l[2]!)}$`;
      return side;
    };
    const line = (s: string) =>
      s.replace(
        /직선 ([A-Z]{2})/g,
        (_, v: string) => `직선 $\\overleftrightarrow{${P(v)}}$`,
      );
    return {
      branch: flat ? "한 변이 축과 평행" : "세 변 모두 기울어짐",
      slots: a,
      answer: `$${p + q}$`,
      steps: [
        line(`${say("A", "BC", B0!, C0!, la)}이다.`).replace("}$ 는", "}$는"),
        line(`${say("B", "CA", C0!, A0!, lb)}이다.`).replace("}$ 는", "}$는"),
        `두 수선의 방정식을 연립하면 $x=${p}$, $y=${q}$이므로 두 수선의 교점은 $(${p}, ${q})$이다.`,
        line(
          `${say("C", "AB", A0!, B0!, lc)}이다. 이 식은 $x=${p}$, $y=${q}$일 때 성립하므로 세 수선은 한 점 $(${p}, ${q})$에서 만난다.`,
        ).replace("}$ 는", "}$는"),
        p === 0 || q === 0
          ? `따라서 $p+q=${p + q}$이다.`
          : `따라서 $p+q=${p}+${fmt(q)}=${p + q}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 세 꼭짓점으로 다른 두 수선의 교점을 구하고 셋째 수선에 넣는다.
    const H = solve(slots.map(String));
    return res(`$${H[0] + H[1]}$`, [n(H[0])], [n(H[1])]);
  },
});
