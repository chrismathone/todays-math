/**
 * 응용 · 단답형 — 사각형의 네 변의 중점을 차례로 이은 사각형의 둘레(설계 9-13 · 묶음 T).
 * 결정적인 판단: 이웃한 두 변의 중점을 이은 선분은 그 두 변 사이의 대각선과 평행하고 길이가 그 절반이다(중점의 좌표로 보인다) —
 * 마주 보는 두 변이 한 대각선의 절반씩이라 둘레는 두 대각선의 길이의 합.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 둘레를 두 대각선의 합의 절반으로 · 중점을 두 좌표의 합으로(둘레가 두 배) ·
 * 처음 사각형의 둘레의 절반.
 * 검산은 인쇄된 네 꼭짓점으로 네 중점을 실제로 세워 네 변의 제곱을 잰다(대각선을 쓰지 않는다).
 */
import { int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { rootParts } from "../HC20104/kit";
import { gcd, P, rootText, seg, steady } from "./kit";

/** A(a1, a2), B(b1, b2), C(c1, c2), D(d1, d2) */
type A = [number, number, number, number, number, number, number, number];
type Pt = readonly [number, number];

const d2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const pts = (a: readonly number[]): Pt[] =>
  [0, 2, 4, 6].map((i) => [a[i]!, a[i + 1]!]);

/** √u + √v 를 정리한 글(같은 근호는 묶고, 자연수를 앞에) */
export function sumText(u: number, v: number): string {
  const parts = [rootParts(u), rootParts(v)];
  const byR = new Map<number, number>();
  for (const [c, r] of parts) byR.set(r, (byR.get(r) ?? 0) + c);
  return [...byR.entries()]
    .sort(([r1], [r2]) => r1 - r2)
    .map(([r, c]) => rootText(r, c))
    .join("+");
}
const value = (u: number, v: number) => Math.sqrt(u) + Math.sqrt(v);

/** 볼록한 사각형인가(꼭짓점의 차례대로 돌 때 꺾는 방향이 늘 같다) */
function convex(ps: readonly Pt[]) {
  const s = ps.map((p, i) => {
    const q = ps[(i + 1) % 4]!;
    const r = ps[(i + 2) % 4]!;
    return Math.sign(
      (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]),
    );
  });
  return s.every((x) => x === s[0] && x !== 0);
}

/** 인쇄된 네 꼭짓점으로 네 중점을 세워 네 변의 제곱(중점 사이) */
function solve(slots: readonly string[]) {
  const ps = pts(slots.map((s) => int(s)));
  need(convex(ps), "볼록한 사각형이 아닙니다.");
  const mid = ps.map((p, i) => {
    const q = ps[(i + 1) % 4]!;
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const;
  });
  // 네 변의 제곱의 4 배 — 마주 보는 두 변이 같아야 한다
  const sides = mid.map((m, i) => 4 * d2(m, mid[(i + 1) % 4]!));
  need(
    sides[0] === sides[2] && sides[1] === sides[3],
    "마주 보는 변이 같지 않습니다.",
  );
  // 둘레 = 2(√(s₀/4) + √(s₁/4)) = √s₀ + √s₁
  return { u: sides[1]!, v: sides[0]! };
}

export const midQuad = spec<A>({
  key: "midpoint-quadrilateral-perimeter",
  format: "단답형",
  difficulty: "응용",
  title: "사각형의 네 변의 중점을 이은 사각형의 둘레",
  ability: "reasoning",
  plan: "이웃한 두 변의 중점을 이은 선분이 그 사이의 대각선과 평행하고 길이가 절반임을 중점의 좌표로 보여, 둘레를 두 대각선의 길이의 합으로 구한다.",
  why: "중점을 이은 선분의 길이는 대각선의 절반이고, 마주 보는 두 변이 같은 대각선에서 나오므로 둘레는 두 대각선의 합이 된다.",
  concepts: [2, 3],
  pre: ["h2-01-01-c1"],
  bundle: "T",
  prompt: `좌표평면 위의 네 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$, $${P("D")}(@, @)$를 꼭짓점으로 하는 사각형 $${P("ABCD")}$에서 네 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CD")}$, $${seg("DA")}$의 중점을 차례로 이어 만든 사각형의 둘레의 길이를 구하시오.`,
  args: [],
  more: {
    domain:
      "꼭짓점은 격자점(A 를 원점에서 지어 −1 ~ 2, −2 ~ 1 만큼 옮김), A · B · C · D 가 시계 반대 방향으로 도는 볼록한 사각형 — 대각선의 제곱은 100 이하",
    when: "두 대각선의 합의 절반 · 그 두 배 · 처음 사각형의 둘레의 절반이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "한 대각선이 축과 평행 / 두 대각선 모두 기울어짐",
    load: "대각선의 제곱 100 이하",
    each: () => {
      // 평행이동한 사각형은 같은 문항이라 A 를 원점에서 짓고, 발문의 수가 0 으로만 서지 않게 정해진 만큼 옮긴다
      const out: A[] = [];
      const xs = [0, 1, 2, 3, 4, 5, 6, 7];
      const ys = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];
      for (const [b1, b2, c1, c2, d1, d2v] of grid(
        xs.slice(1),
        ys,
        xs,
        ys,
        xs,
        ys.filter((y) => y > 0),
      )) {
        // B 는 A 의 오른쪽, C 는 B 보다 위, D 는 C 의 왼쪽이고 A 보다 위
        if (!(c2 > b2 && c2 > 0 && d1 < c1)) continue;
        const [ox, oy] = [((b1 + c2 + d1) % 4) - 1, ((b2 + c1 + d2v) % 4) - 2];
        out.push([
          ox,
          oy,
          b1 + ox,
          b2 + oy,
          c1 + ox,
          c2 + oy,
          d1 + ox,
          d2v + oy,
        ]);
      }
      return spread(out, "h2-0109-mid-quad");
    },
    test: (...a) => {
      const ps = pts(a);
      if (!convex(ps)) return "볼록하지 않음";
      // 한 변의 길이가 같은 사각형(평행사변형 · 사다리꼴)은 거르지 않는다 — 대각선만 본다
      const [ac, bd] = [d2(ps[0]!, ps[2]!), d2(ps[1]!, ps[3]!)];
      if (ac > 100 || bd > 100) return "대각선이 큼";
      // 두 근호가 다르면 답이 길다 — 하나는 자연수이거나 같은 근호
      const [r1, r2] = [rootParts(ac)[1], rootParts(bd)[1]];
      if (r1 !== 1 && r2 !== 1 && r1 !== r2) return "답이 길다";
      const ans = sumText(ac, bd);
      const slots = a.map(String);
      if (echoes(`$${ans}$`, slots.join(" "))) return "답이 발문에 보임";
      const v = value(ac, bd);
      const per = ps.reduce(
        (s, p, i) => s + Math.sqrt(d2(p, ps[(i + 1) % 4]!)),
        0,
      );
      if ([v / 2, 2 * v, per / 2].some((e) => Math.abs(e - v) < 1e-9))
        return "오해의 답이 정답과 같음";
      let s: ReturnType<typeof solve>;
      try {
        s = solve(slots);
      } catch {
        return "검산이 던짐";
      }
      if (sumText(s.u, s.v) !== ans && sumText(s.v, s.u) !== ans)
        return "검산과 다름";
      if (
        steady(slots, (t) => {
          const x = solve(t);
          return String(value(x.u, x.v).toFixed(9));
        })
      )
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (...a) => {
      const ps = pts(a);
      const v = value(d2(ps[0]!, ps[2]!), d2(ps[1]!, ps[3]!));
      const per = ps.reduce(
        (s, p, i) => s + Math.sqrt(d2(p, ps[(i + 1) % 4]!)),
        0,
      );
      return (
        [v / 2, 2 * v, per / 2].some((e) => Math.abs(e - v) < 1e-9) &&
        "흔한 오해의 답이 정답과 같음"
      );
    },
    twin: (...a) => a.join("|"),
    // 평행이동 · 90° 돌림 · 뒤집기 · 꼭짓점 이름의 돌림 · 닮음(배수)을 지우고, 두 대각선의 길이가 같은 문항도 하나로 본다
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
      const forms: string[] = [];
      for (const m of maps)
        for (let k = 0; k < 4; k++)
          for (const rev of [false, true]) {
            let q = ps.map(m);
            q = [...q.slice(k), ...q.slice(0, k)];
            if (rev) q = [q[0]!, q[3]!, q[2]!, q[1]!];
            const mx = Math.min(...q.map((p) => p[0]));
            const my = Math.min(...q.map((p) => p[1]));
            const t = q.map(([x, y]) => [x - mx, y - my]);
            const g = t.flat().reduce((s, v) => gcd(s, v), 0) || 1;
            forms.push(t.map(([x, y]) => `${x / g},${y / g}`).join(";"));
          }
      const ds = [d2(ps[0]!, ps[2]!), d2(ps[1]!, ps[3]!)].sort((x, y) => x - y);
      return [`h2f9:mq:${forms.sort()[0]}`, `h2f9:mqd:${ds.join("|")}`];
    },
    count: 8,
  },
  make(...a) {
    const ps = pts(a);
    const [ac, bd] = [d2(ps[0]!, ps[2]!), d2(ps[1]!, ps[3]!)];
    const ans = sumText(ac, bd);
    const flat =
      ps[0]![0] === ps[2]![0] ||
      ps[0]![1] === ps[2]![1] ||
      ps[1]![0] === ps[3]![0] ||
      ps[1]![1] === ps[3]![1];
    const pt = (name: string, p: Pt) => `${P(name)}(${p[0]}, ${p[1]})`;
    return {
      branch: flat ? "한 대각선이 축과 평행" : "두 대각선 모두 기울어짐",
      slots: a,
      answer: `$${ans}$`,
      steps: [
        `네 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CD")}$, $${seg("DA")}$의 중점을 차례로 $${P("P")}$, $${P("Q")}$, $${P("R")}$, $${P("S")}$로 놓는다. 일반적으로 $${P("A")}(a_{1}, a_{2})$, $${P("B")}(b_{1}, b_{2})$, $${P("C")}(c_{1}, c_{2})$이면 $${P("P")}\\left(\\dfrac{a_{1}+b_{1}}{2}, \\dfrac{a_{2}+b_{2}}{2}\\right)$, $${P("Q")}\\left(\\dfrac{b_{1}+c_{1}}{2}, \\dfrac{b_{2}+c_{2}}{2}\\right)$이다. 두 점 $${P("P")}$, $${P("Q")}$의 $x$좌표의 차는 $\\dfrac{c_{1}-a_{1}}{2}$, $y$좌표의 차는 $\\dfrac{c_{2}-a_{2}}{2}$로 두 점 $${P("A")}$, $${P("C")}$의 좌표의 차의 절반이므로 $${seg("PQ")}=\\dfrac{1}{2}${seg("AC")}$이다.`,
        `같은 까닭으로 $${seg("RS")}=\\dfrac{1}{2}${seg("AC")}$, $${seg("QR")}=${seg("SP")}=\\dfrac{1}{2}${seg("BD")}$이므로 둘레는 $${seg("AC")}+${seg("BD")}$이다. 네 중점의 좌표를 구해 네 변의 길이를 바로 재어 더해도 같은 값이다.`,
        `$${pt("A", ps[0]!)}$, $${pt("C", ps[2]!)}$에서 $${seg("AC")}^{2}=${ac}$이고, $${pt("B", ps[1]!)}$, $${pt("D", ps[3]!)}$에서 $${seg("BD")}^{2}=${bd}$이다.`,
        [
          `${rootText(ac)}+${rootText(bd)}`,
          `${rootText(bd)}+${rootText(ac)}`,
        ].includes(ans)
          ? `따라서 둘레의 길이는 $${ans}$이다.`
          : `따라서 둘레의 길이는 $${rootText(ac)}+${rootText(bd)}=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 네 꼭짓점으로 네 중점을 세워 이웃한 두 변의 길이를 잰다.
    const s = solve(slots.map(String));
    return res(`$${sumText(s.u, s.v)}$`, [n(s.u)], [n(s.v)]);
  },
});
