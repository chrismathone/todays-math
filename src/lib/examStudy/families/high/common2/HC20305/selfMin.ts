/**
 * 심화하 · 단답형 — 이차함수 f 에 대하여 실수 전체에서 (f∘f)(x) 의 최솟값(f 가 위로 볼록이면 최댓값)(설계 유형 22).
 * 결정적인 판단: f(x)=t 로 놓으면 t 의 범위는 f 의 치역 [v, ∞)(위로 볼록이면 (−∞, v]) 이다 — f 의 축 x=u 가 그 안이면
 * 꼭짓점의 값 v 가, 밖이면 치역의 끝 t=v 에서의 값 f(v) 가 답이다.
 * 묶음 «합성의 치역»: 20 · 21 은 x 의 범위가 주어졌고, 이 유형은 실수 전체에서 안쪽의 치역을 스스로 정한다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 축이 치역 밖인데 꼭짓점의 값 v 를 그대로 씀 · 축이 안인데 끝 t=v 를 넣음.
 * 검산은 f(f(x)) 를 x 의 사차식으로 펼쳐, 미분이 0 이 되는 자리(f 의 축 · f(x)=(f 의 축)인 x)에서 잰다.
 */
import { coef, E, int, n as num, need, put, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, steady } from "./kit";

const ASK = ["최솟값", "최댓값"];
/** f(x)=a(x−u)²+v */
type A = [a: number, u: number, v: number];

export function partsSM(a: number, u: number, v: number) {
  const f = (x: number) => a * (x - u) ** 2 + v;
  // 위로 열리면 치역 [v, ∞): 축 u 가 안 ⇔ u ≥ v
  const inside = a > 0 ? u >= v : u <= v;
  const value = inside ? v : f(v);
  return {
    form: a > 0 ? 0 : 1,
    inside,
    value,
    // 축이 밖인데 꼭짓점의 값을 씀 · 축이 안인데 끝을 넣음
    error: inside ? f(v) : v,
  };
}
const fTex = (a: number, u: number, v: number) =>
  C([a, -2 * a * u, a * u * u + v]).tex;

/** 인쇄된 f 로 f(f(x)) 를 펼쳐, 극값 후보 자리에서 잰다(저작 식과 따로) */
function solveSlots(slots: readonly string[], form: number) {
  const f = E(slots[0]);
  const [fa, fb, fc] = [2, 1, 0].map((d) => int(coef(f, "x", d)));
  need(fa !== 0, "이차가 아님");
  need((form === 0) === fa > 0, "볼록의 방향과 묻는 것이 다르다");
  const ff = put(f, "x", f);
  const cs = [4, 3, 2, 1, 0].map((d) => int(coef(ff, "x", d)));
  const at = (x: number) => cs.reduce((acc, c) => acc * x + c, 0);
  // (f∘f)'(x)=f'(f(x))f'(x)=0: x 가 축이거나 f(x) 가 축
  const axis = -fb / (2 * fa);
  const xs = [axis];
  const D = fb * fb - 4 * fa * (fc - axis);
  if (D >= 0)
    for (const r of [-1, 1]) xs.push((-fb + r * Math.sqrt(D)) / (2 * fa));
  const vs = xs.map(at);
  const v = form === 0 ? Math.min(...vs) : Math.max(...vs);
  const r = Math.round(v);
  need(Math.abs(v - r) < 1e-6, "답이 정수가 아님");
  return r;
}

export const selfMin = spec<A>({
  key: "self-compose-quadratic-min",
  format: "단답형",
  difficulty: "심화하",
  title: "실수 전체에서 (f∘f)(x) 의 최솟값",
  ability: "reasoning",
  plan: "f(x)=t 로 놓고 f 의 치역을 t 의 범위로 삼은 뒤, f 의 축이 그 범위 안이면 꼭짓점의 값, 밖이면 범위의 끝 t=v 에서의 값을 답으로 한다.",
  why: "바깥 f 에 들어가는 값은 f(x) 이고 f(x) 는 v 보다 작아질 수 없다 — 축이 그 범위 밖이면 꼭짓점에 닿지 못해 끝에서 최소가 된다.",
  concepts: [7],
  pre: [],
  bundle: "합성의 치역",
  prompt: ASK.map(
    (q) => `함수 $f(x)=@$에 대하여 함수 $(f\\circ f)(x)$의 ${q}을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "f(x)=a(x−u)²+v 의 a 는 ±1 · ±2, u 는 −4 ~ 4, v 는 −6 ~ 6(u ≠ v). 아래로 볼록이면 최솟값, 위로 볼록이면 최댓값을 묻는다",
    when: "축이 치역 밖인데 꼭짓점을 쓴 값(축이 안이면 끝을 넣은 값)이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "축이 치역 안 / 밖",
    load: "답의 절댓값 100 이하",
    each: () => {
      const out: A[] = [];
      for (const [a, u, v] of grid(
        [1, 2, -1, -2],
        [-4, -3, -2, -1, 0, 1, 2, 3, 4],
        [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
      ))
        if (u !== v) out.push([a, u, v]);
      return spread(out, "h2-0305-self-min");
    },
    test: (a, u, v) => {
      const t = partsSM(a, u, v);
      if (Math.abs(t.value) > 100) return "답이 큼";
      if (t.value === 0) return "답이 0";
      if (t.error === t.value) return "오해의 답이 정답과 같음";
      const slots = [fTex(a, u, v)];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots, t.form) !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (s) => String(solveSlots(s, t.form))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // 평행이동 f(x−h)+h 와 위아래 · 좌우를 함께 뒤집은 −f(−x) 는 같은 문항이다 — 축과 꼭짓점의 값의 차로 잰다.
    same: (a, u, v) => [`h2f5:smin:${Math.abs(a)}|${(u - v) * Math.sign(a)}`],
    count: 8,
    // 묶음의 바탕(안쪽의 치역을 바깥의 정의역으로)을 빼면 축과 치역을 견주지 않는다
    drop: (a, u, v) => `$${partsSM(a, u, v).error}$`,
  },
  make(a, u, v) {
    const t = partsSM(a, u, v);
    const up = a > 0;
    const range = up ? `t\\ge ${v}` : `t\\le ${v}`;
    return {
      branch: t.inside ? "축이 치역 안" : "축이 치역 밖",
      form: t.form,
      slots: [fTex(a, u, v)],
      answer: `$${t.value}$`,
      steps: [
        `$f(x)=t$로 놓으면 $(f\\circ f)(x)=f(t)$이다.`,
        `$f(x)=${a === 1 ? "" : a === -1 ? "-" : a}(x${u > 0 ? `-${u}` : u < 0 ? `+${-u}` : ""})^2${v > 0 ? `+${v}` : v}$이므로 $t$의 범위는 $${range}$이다.`,
        `$f(t)$의 축 $t=${u}$는 $${range}$의 ${t.inside ? "안" : "밖"}에 있다.`,
        t.inside
          ? `따라서 $t=${u}$일 때 구하는 ${ASK[t.form]}은 $${t.value}$이다.`
          : `따라서 $t=${v}$일 때 구하는 ${ASK[t.form]}은 $f(${v})=${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 f 로 f(f(x)) 를 펼쳐 극값 후보 자리에서 다시 잰다.
    return res(num(solveSlots(slots.map(String), form)));
  },
});
