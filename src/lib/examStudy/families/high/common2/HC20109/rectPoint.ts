/**
 * 응용 · 단답형 — 직사각형의 내부의 점까지의 세 거리와 한 변으로 다른 변의 길이(설계 9-8 · 묶음 S).
 * 결정적인 판단(총괄 2026-12-25 «공식을 넣는 문항이 아니라 좌표가 필요하게»): 변 AB 를 x축, 점 A 를 원점에 두고 점 P 를 (x, y)로
 * 잡는다 — PA · PB 의 두 식을 빼면 x, 넣으면 y, PC 의 식에서 (h − y)² 이 나오고, 점 P 가 내부에 있으므로 h − y > 0 인 쪽을 고른다.
 * 등식 PA² + PC² = PB² + PD² 는 PD 를 모르므로 그대로 넣어 끝나지 않는다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): PC 의 식에서 나온 h − y 를 그대로 h 로 씀 · x 를 B 에서 잼(PA 와 PB 를 바꿈).
 * 검산은 인쇄된 네 길이로 x, y, h 를 다시 세운다(저작의 좌표를 쓰지 않는다).
 */
import { int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { gcd, P, rootText, seg, steady } from "./kit";

/** AB = w, AD = h, 점 P(x, y) — A(0, 0), B(w, 0), C(w, h), D(0, h) */
type A = [w: number, h: number, x: number, y: number];

/** «3» · «2\sqrt{5}» · «\sqrt{7}» 의 제곱 */
function squareOf(text: string): number {
  const m = /^(\d*)\\sqrt\{(\d+)\}$/.exec(text.replace(/\s+/g, ""));
  if (!m) return int(text) ** 2;
  const c = m[1] ? Number(m[1]) : 1;
  return c * c * Number(m[2]);
}

/** 인쇄된 AB · PA · PB · PC 로 점 P 와 변 AD 를 다시 세운다(저작 식과 따로) */
function solve(slots: readonly string[]) {
  const w = int(slots[0]!);
  const [a2, b2, c2] = slots.slice(1).map(squareOf);
  // x² + y² = PA², (x − w)² + y² = PB² 을 빼면 x 가 나온다
  const x = (a2! - b2! + w * w) / (2 * w);
  need(x > 0 && x < w, "점 P 가 두 변 AD, BC 사이에 있지 않습니다.");
  const y2 = a2! - x * x;
  need(y2 > 0, "점 P 가 변 AB 위나 아래에 있습니다.");
  const y = Math.sqrt(y2);
  // (x − w)² + (y − h)² = PC² — 점 P 가 내부이므로 h − y > 0
  const s2 = c2! - (w - x) ** 2;
  need(s2 > 0, "PC 가 너무 짧습니다.");
  const h = y + Math.sqrt(s2);
  const r = Math.round(h);
  need(Math.abs(h - r) < 1e-9, "AD 가 자연수가 아닙니다.");
  return { h: r, x, y, below: y - Math.sqrt(s2) };
}

const lengths = (w: number, h: number, x: number, y: number) => [
  x * x + y * y,
  (w - x) ** 2 + y * y,
  (w - x) ** 2 + (h - y) ** 2,
];

export const rectPoint = spec<A>({
  key: "rectangle-inner-point-side",
  format: "단답형",
  difficulty: "응용",
  title: "직사각형의 내부의 점까지의 거리로 변의 길이",
  ability: "reasoning",
  plan: "한 변을 $x$축, 한 꼭짓점을 원점에 두고 점 P 를 $(x, y)$로 잡아 주어진 거리의 식을 세우고, 점 P 가 내부에 있다는 조건으로 남은 변의 길이를 고른다.",
  why: "등식 하나로는 모르는 길이가 둘 남는다 — 점의 좌표를 실제로 구하고, 내부에 있다는 조건이 근을 고른다.",
  concepts: [1, 2],
  pre: ["h2-01-01-c1"],
  bundle: "S",
  prompt: `직사각형 $${P("ABCD")}$의 내부의 한 점 $${P("P")}$에 대하여 $${seg("AB")}=@$, $${seg("PA")}=@$, $${seg("PB")}=@$, $${seg("PC")}=@$일 때, 변 $${seg("AD")}$의 길이를 구하시오.`,
  args: [],
  more: {
    domain:
      "AB, AD 는 3 ~ 9 의 자연수, 점 P(x, y) 는 내부의 격자점(x 는 AB 의 가운데가 아니다) — PA, PB, PC 의 제곱은 80 이하",
    when: "h − y 를 그대로 답한 값 · PA 와 PB 를 바꾸어 x 를 잰 값이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "점 P 가 변 AB 에 더 가깝다 / 변 CD 에 더 가깝다",
    load: "주어진 길이의 제곱 80 이하",
    each: () => {
      const out: A[] = [];
      for (const [w, h, x, y] of grid(
        [3, 4, 5, 6, 7, 8, 9],
        [3, 4, 5, 6, 7, 8, 9],
        [1, 2, 3, 4, 5, 6, 7, 8],
        [1, 2, 3, 4, 5, 6, 7, 8],
      ))
        if (x < w && y < h && 2 * y !== h) out.push([w, h, x, y]);
      return spread(out, "h2-0109-rect-point");
    },
    test: (w, h, x, y) => {
      if (2 * x === w) return "P 가 가운데(PA = PB)";
      const ls = lengths(w, h, x, y);
      if (ls.some((v) => v > 80)) return "길이가 큼";
      const slots = [String(w), ...ls.map((v) => rootText(v))];
      if (echoes(`$${h}$`, slots.join(" "))) return "답이 발문에 보임";
      let s: ReturnType<typeof solve>;
      try {
        s = solve(slots);
      } catch {
        return "검산이 던짐";
      }
      if (s.h !== h) return "검산과 다름";
      // 흔한 오해: h − y 를 그대로 · x 를 B 에서 잼
      if (h - y === h) return "오해의 답이 정답과 같음";
      const swapped = (() => {
        const xx = w - x;
        const yy2 = ls[0]! - xx * xx;
        const ss2 = ls[2]! - (w - xx) ** 2;
        return yy2 > 0 && ss2 > 0 ? Math.sqrt(yy2) + Math.sqrt(ss2) : NaN;
      })();
      if (Math.abs(swapped - h) < 1e-9) return "오해의 답이 정답과 같음";
      if (steady(slots, (t) => String(solve(t).h)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (w, h, x, y) => {
      const ls = lengths(w, h, x, y);
      // 다른 근 h' = y − (h − y) 가 양수이면 점 P 가 그 직사각형의 밖에 있다 — 내부 조건이 그 근을 버린다
      const other = 2 * y - h;
      return (
        (h - y === h || other === h || ls[2] === ls[0]) &&
        "흔한 오해의 답이 정답과 같음"
      );
    },
    twin: (...a) => a.join("|"),
    // 좌우 · 위아래 거울(점 P 의 자리를 맞바꿈) · 가로세로 맞바꿈과 닮음(배수)을 지운다
    same: (w, h, x, y) => {
      const g = gcd(gcd(w, h), gcd(x, y));
      const forms = [
        [x, y],
        [w - x, y],
        [x, h - y],
        [w - x, h - y],
      ].flatMap(([u, v]) => [
        [w / g, h / g, u! / g, v! / g].join("|"),
        // 이름 바꿈(B ↔ D) — 주는 변과 묻는 변이 맞바뀐 같은 도형
        [h / g, w / g, v! / g, u! / g].join("|"),
      ]);
      return [`h2f9:rpt:${forms.sort()[0]}`];
    },
    count: 10,
  },
  make(w, h, x, y) {
    const [a2, b2, c2] = lengths(w, h, x, y);
    const s = h - y;
    return {
      branch:
        2 * y < h ? "점 P 가 변 AB 에 더 가깝다" : "점 P 가 변 CD 에 더 가깝다",
      slots: [w, rootText(a2!), rootText(b2!), rootText(c2!)],
      answer: `$${h}$`,
      steps: [
        `점 $${P("A")}$를 원점, 직선 $\\overleftrightarrow{${P("AB")}}$를 $x$축으로 잡아 $${P("B")}(${w}, 0)$, $${P("C")}(${w}, h)$, $${P("D")}(0, h)$, $${P("P")}(x, y)$로 놓는다. 점 $${P("P")}$는 내부에 있으므로 $0<x<${w}$, $0<y<h$이다.`,
        `$${seg("PA")}^{2}=x^{2}+y^{2}=${a2}$, $${seg("PB")}^{2}=(x-${w})^{2}+y^{2}=${b2}$에서 두 식을 빼면 $${2 * w}x-${w * w}=${a2! - b2!}$이므로 $x=${x}$이고, $y^{2}=${a2! - x * x}$에서 $y=${y}$이다.`,
        `$${seg("PC")}^{2}=(x-${w})^{2}+(y-h)^{2}=${c2}$에서 $(h-${y})^{2}=${s * s}$이고, $h>y$이므로 $h-${y}=${s}$이다.`,
        `따라서 $${seg("AD")}=h=${h}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 네 길이로 점 P 의 좌표와 h 를 다시 세운다.
    const s = solve(slots.map(String));
    return res(`$${s.h}$`, [n(s.x)], [n(s.y)]);
  },
});
