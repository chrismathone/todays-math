/**
 * 응용 · 단답형 — 삼각형의 한 변을 m : n 으로 내분하는 점까지의 거리(설계 9-4 · 묶음 Q).
 * 결정적인 판단(총괄 2026-12-25 ⑵ «좌표 계산만»): 점 B 를 원점, 직선 BC 를 x축에 두고 AB · AC 의 두 식에서 점 A 의 x좌표와
 * y² 을 구한 뒤, 내분점 D 의 좌표로 AD² 을 잰다. 새 공식의 이름을 쓰지 않는다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): D 를 중점으로 봄 · 비를 거꾸로(D 가 C 쪽으로) 잡음.
 * 같은 수 열쇠는 9-3 · 9-6 과 같은 꼴(삼각형의 세 변) — 세 유형이 같은 삼각형을 쓰지 않는다(총괄 ⑴).
 * 검산은 인쇄된 세 변과 비로 점 C 를 원점에 두어(풀이와 다른 자리) A 와 D 를 세운다.
 */
import { int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { gcd, P, right, rootText, seg, steady, triangle } from "./kit";

/** AB = p, AC = q, BC = d, BD : DC = m : k */
type A = [p: number, q: number, d: number, m: number, k: number];

/** 점 B 를 원점에 둔 풀이의 수: A 의 x좌표, y², D 의 x좌표, AD² */
function parts(p: number, q: number, d: number, m: number, k: number) {
  const x = (p * p - q * q + d * d) / (2 * d);
  const y2 = p * p - x * x;
  const dx = (m * d) / (m + k);
  return { x, y2, dx, ad2: (x - dx) ** 2 + y2 };
}

/** 인쇄된 칸으로 C 를 원점, B 를 (d, 0) 에 두어 AD² 을 잰다(저작 식과 따로) */
function solve(slots: readonly string[]): number {
  const [p, q, d, m, k] = slots.map((s) => int(s));
  need(triangle(p!, q!, d!), "삼각형이 되지 않습니다.");
  need(m! > 0 && k! > 0, "비가 양수가 아닙니다.");
  // C(0, 0), B(d, 0), A(x, y): x² + y² = q², (x − d)² + y² = p²
  const x = (q! * q! - p! * p! + d! * d!) / (2 * d!);
  const y2 = q! * q! - x * x;
  need(y2 > 0, "점 A 가 직선 BC 위에 있습니다.");
  // D 는 BD : DC = m : k — C 에서 잰 거리는 k d / (m + k)
  const dx = (k! * d!) / (m! + k!);
  const ad2 = (x - dx) ** 2 + y2;
  const r = Math.round(ad2);
  need(Math.abs(ad2 - r) < 1e-9, "AD² 이 정수가 아닙니다.");
  return r;
}

const RATIOS = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
] as const;

export const innerPointLength = spec<A>({
  key: "triangle-inner-division-length",
  format: "단답형",
  difficulty: "응용",
  title: "삼각형의 한 변의 내분점까지의 거리",
  ability: "reasoning",
  plan: "한 꼭짓점을 원점, 한 변을 $x$축에 두어 나머지 꼭짓점의 좌표를 두 거리의 식으로 구하고, 내분점의 좌표로 거리를 잰다.",
  why: "내분점은 중점이 아니므로 중선의 등식을 그대로 쓸 수 없다 — 좌표를 실제로 잡아 계산하고, 비의 방향(어느 꼭짓점에 가까운지)을 지켜야 한다.",
  concepts: [1, 2],
  pre: ["h2-01-01-c1"],
  bundle: "Q",
  prompt: `삼각형 $${P("ABC")}$에서 $${seg("AB")}=@$, $${seg("AC")}=@$, $${seg("BC")}=@$이고, 변 $${seg("BC")}$를 $@:@$로 내분하는 점을 $${P("D")}$라 할 때, 선분 $${seg("AD")}$의 길이를 구하시오.`,
  args: [],
  more: {
    domain:
      "AB, AC 는 2 ~ 10 의 서로 다른 자연수, BC 는 2 ~ 15 의 자연수, 비는 1 : 2 · 1 : 3 · 2 : 3 과 그 거꾸로 — 점 A 의 x좌표와 D 가 정수인 자리",
    when: "D 를 중점으로 본 값 · 비를 거꾸로 잡은 값이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "비가 1 : 2 · 2 : 1 / 비가 1 : 3 · 3 : 1 / 비가 2 : 3 · 3 : 2",
    load: "AD² 50 이하",
    each: () => {
      const out: A[] = [];
      for (const [p, q, d] of grid(
        [2, 3, 4, 5, 6, 7, 8, 9, 10],
        [2, 3, 4, 5, 6, 7, 8, 9, 10],
        [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ))
        if (p !== q) for (const [m, k] of RATIOS) out.push([p, q, d, m, k]);
      return spread(out, "h2-0109-inner-division");
    },
    test: (p, q, d, m, k) => {
      if (!triangle(p, q, d)) return "삼각형이 아님";
      // 직각삼각형은 피타고라스 정리로 바로 끝난다(총괄 fix-109a ⑾)
      if (right(p, q, d)) return "직각삼각형";
      const t = parts(p, q, d, m, k);
      if (!Number.isInteger(t.x) || !Number.isInteger(t.dx))
        return "좌표가 정수가 아님";
      if (!Number.isInteger(t.ad2) || t.ad2 > 50)
        return "AD² 이 크거나 정수가 아님";
      const ans = rootText(t.ad2);
      const slots = [p, q, d, m, k].map(String);
      if (echoes(`$${ans}$`, slots.join(" "))) return "답이 발문에 보임";
      const mid = parts(p, q, d, 1, 1).ad2;
      const flip = parts(p, q, d, k, m).ad2;
      if (mid === t.ad2 || flip === t.ad2) return "오해의 답이 정답과 같음";
      if (solve(slots) !== t.ad2) return "검산과 다름";
      if (steady(slots, (s) => String(solve(s))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (p, q, d, m, k) => {
      const t = parts(p, q, d, m, k);
      return (
        [parts(p, q, d, 1, 1).ad2, parts(p, q, d, k, m).ad2].includes(t.ad2) &&
        "흔한 오해의 답이 정답과 같음"
      );
    },
    twin: (...a) => a.join("|"),
    // 9-3 · 9-6 과 같은 꼴의 삼각형 열쇠 · 거울(B ↔ C 와 비의 맞바꿈)과 닮음
    same: (p, q, d, m, k) => {
      const [a, b] = [Math.min(p, q), Math.max(p, q)];
      const g = gcd(gcd(a, b), d);
      const ds = [d * d, 2 * a * a + 2 * b * b - d * d]
        .map((v) => v / (g * g))
        .sort((x, y) => x - y);
      const [mm, kk] = p < q ? [m, k] : [k, m];
      return [
        `h2f9:pgd:${a / g}|${b / g}|${ds.join("|")}`,
        `h2f9:ipl:${a / g}|${b / g}|${d / g}|${mm}|${kk}`,
      ];
    },
    count: 8,
    // 묶음의 바탕(중점까지의 거리)으로 끝낸 값 — D 를 중점으로 본다
    drop: (p, q, d) => {
      const v = parts(p, q, d, 1, 1).ad2;
      return Number.isInteger(v) && v > 0 ? `$${rootText(v)}$` : "$0$";
    },
  },
  make(p, q, d, m, k) {
    const t = parts(p, q, d, m, k);
    const ans = rootText(t.ad2);
    const r = [m, k].sort().join(":");
    return {
      branch:
        r === "1:2"
          ? "비가 1 : 2 · 2 : 1"
          : r === "1:3"
            ? "비가 1 : 3 · 3 : 1"
            : "비가 2 : 3 · 3 : 2",
      slots: [p, q, d, m, k],
      answer: `$${ans}$`,
      steps: [
        `점 $${P("B")}$를 원점, 직선 $\\overleftrightarrow{${P("BC")}}$를 $x$축으로 잡아 $${P("C")}(${d}, 0)$, $${P("A")}(x, y)$로 놓는다.`,
        `$x^{2}+y^{2}=${p * p}$, $(x-${d})^{2}+y^{2}=${q * q}$에서 두 식을 빼면 $${2 * d}x-${d * d}=${p * p - q * q}$이므로 $x=${t.x}$이고 $y^{2}=${t.y2}$이다.`,
        `점 $${P("D")}$는 변 $${seg("BC")}$를 $${m}:${k}$로 내분하므로 $${P("D")}(${t.dx}, 0)$이다.`,
        `$${seg("AD")}^{2}=(${t.x}-${t.dx < 0 ? `(${t.dx})` : t.dx})^{2}+${t.y2}=${t.ad2}$이다.`,
        `따라서 $${seg("AD")}=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 칸으로 C 를 원점에 두어 A 와 D 를 세우고 AD² 을 잰다.
    const ad2 = solve(slots.map(String));
    return res(`$${rootText(ad2)}$`, [n(ad2)]);
  },
});
