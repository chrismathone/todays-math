/**
 * 심화하 · 단답형 — 함수 f 가 모든 실수 x 에 대하여 f(x)+k·f(c−x)=P(x)(P 는 이차식)를 만족시킬 때 f(r) 의 값(설계 유형 5).
 * 결정적인 판단: ① x 에 c−x 를 넣으면 f(c−x)+k·f(x)=P(c−x) 가 하나 더 생긴다. ② 두 식을 f(x), f(c−x) 의 연립방정식으로
 * 보고 f(c−x) 를 없애 (1−k²)f(x)=P(x)−k·P(c−x) 를 얻는다.
 * 묶음 «안쪽 · 바깥쪽 함수 구하기»에 더하는 판단: 안쪽 · 바깥쪽이 주어지지 않는다 — 넣는 식을 스스로 골라 식을 하나 더 만든다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): f(c−x) 를 f(x) 로 봄(P(r)/(1+k)) · f(c−r) 를 구함 · 없앨 때 k 의 부호를
 * 틀림((P(r)+k·P(c−r))/(1−k²)) · 분모를 1+k² 로 씀.
 * 대안: x=r, x=c−r 을 넣어 f(r), f(c−r) 의 연립방정식을 풀어도 된다(검산이 이 길로 다시 센다).
 */
import { coef, E, int, n as num, need, put, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C } from "./kit";

const SUBST = "h1-01-02-c1";
/** k, c, f(x)=ax²+bx+d 의 a, b, d, 묻는 x 의 값 r */
type A = [k: number, c: number, a: number, b: number, d: number, r: number];

const fAt = (a: number, b: number, d: number, x: number) =>
  a * x * x + b * x + d;
function build(...[k, c, a, b, d, r]: A) {
  // P(x)=f(x)+k·f(c−x) — f(c−x)=a(c−x)²+b(c−x)+d
  const P = C([
    a + k * a,
    b - 2 * k * a * c - k * b,
    d + k * (a * c * c + b * c + d),
  ]);
  const Pr = fAt(a, b, d, r) + k * fAt(a, b, d, c - r);
  const Pc = fAt(a, b, d, c - r) + k * fAt(a, b, d, r);
  const value = fAt(a, b, d, r);
  const den = 1 - k * k;
  return {
    P,
    Pr,
    Pc,
    value,
    other: fAt(a, b, d, c - r),
    den,
    errors: {
      same: Pr / (1 + k),
      other: fAt(a, b, d, c - r),
      sign: (Pr + k * Pc) / den,
      square: (Pr - k * Pc) / (1 + k * k),
    },
  };
}
const kText = (k: number) => (k > 0 ? `+${k}` : `${k}`);
const cText = (c: number) => `${c}-x`;

/** 인쇄된 k, c−x, P, r 로 x=r, x=c−r 을 넣은 두 식을 연립해 f(r) 를 푼다(저작의 «f(x) 를 먼저 구함»과 다른 길) */
function solveSlots(slots: readonly string[]) {
  const k = Number(slots[0]);
  need(Number.isInteger(k) && k !== 0, "k");
  const inner = E(slots[1]);
  need(int(coef(inner, "x", 1)) === -1, "c−x 꼴이 아님");
  const c = int(coef(inner, "x", 0));
  const P = E(slots[2]);
  const r = int(coef(E(slots[3]), "x", 0));
  need(2 * r !== c, "두 식이 같음");
  const Pr = int(put(P, "x", num(r)));
  const Pc = int(put(P, "x", num(c - r)));
  // u+k·v=Pr, v+k·u=Pc → u=(Pr−k·Pc)/(1−k²)
  const den = 1 - k * k;
  need(den !== 0, "k=±1");
  const u = (Pr - k * Pc) / den;
  need(Number.isInteger(u), "답이 정수가 아님");
  return { u, v: (Pc - k * Pr) / den, Pr, Pc };
}

export const mirrorEquation = spec<A>({
  key: "function-from-mirror-equation",
  format: "단답형",
  difficulty: "심화하",
  title: "x 에 c−x 를 넣어 연립으로 푸는 함수의 식",
  ability: "reasoning",
  plan: "x 에 c−x 를 넣어 식을 하나 더 만들고, 두 식을 f(x), f(c−x) 의 연립방정식으로 풀어 f(x) 를 구한 뒤 값을 넣는다.",
  why: "주어진 식 하나에는 모르는 f(x), f(c−x) 가 둘이다 — x 를 c−x 로 바꾼 식이 둘째 식이 되어 f(c−x) 를 없앨 수 있다.",
  concepts: [1],
  pre: [SUBST],
  bundle: "안쪽 · 바깥쪽 함수 구하기",
  prompt: `함수 $f(x)$가 모든 실수 $x$에 대하여 $f(x)@f(@)=@$를 만족시킬 때, $f(@)$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "k 는 ±2 · ±3, c 는 −2 · −1 · 1 · 2 · 3, f(x)=ax²+bx+d 의 a 는 ±1, b 는 −3 ~ 3, d 는 −4 ~ 4, 묻는 x 의 값 r 은 −2 ~ 3(2r≠c)",
    when: "f(c−x) 를 f(x) 로 본 값 · f(c−r) · 없앨 때 부호를 틀린 값 · 분모를 1+k² 로 쓴 값이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "k 가 양수 / 음수",
    load: "P 의 계수의 절댓값 40 이하 · 답의 절댓값 60 이하",
    each: () => {
      const out: A[] = [];
      for (const [k, c, a, b, d, r] of grid(
        [2, -2, 3, -3],
        [-2, -1, 1, 2, 3],
        [1, -1],
        [-3, -2, -1, 0, 1, 2, 3],
        [-4, -3, -2, -1, 1, 2, 3, 4],
        [-2, -1, 0, 1, 2, 3],
      ))
        if (2 * r !== c) out.push([k, c, a, b, d, r]);
      return spread(out, "h2-0305-mirror-equation");
    },
    test: (...args) => {
      const t = build(...args);
      const Ps = [0, 1, 2].map((e) => t.P.at("x", e).n);
      if (Ps.some((v) => Math.abs(v) > 40)) return "계수가 큼";
      if (Math.abs(t.value) > 60) return "답이 큼";
      if (t.value === 0) return "답이 0";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = [kText(args[0]), cText(args[1]), t.P.tex, String(args[5])];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots).u !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      // 칸 하나를 바꾸면 답이 정수가 아니거나 달라야 한다
      for (let i = 0; i < slots.length; i++)
        for (const next of [
          i === 0 ? kText(args[0] + 1) : null,
          i === 1 ? cText(args[1] + 1) : null,
          i === 3 ? String(args[5] + 1) : null,
        ]) {
          if (next === null) continue;
          try {
            const s = solveSlots(slots.map((v, j) => (j === i ? next : v)));
            if (s.u === t.value) return "바꾸어도 답이 같은 칸";
          } catch {
            /* 바꾼 칸이 풀리지 않으면 답이 같지 않다 */
          }
        }
      return false;
    },
    twin: (...a) => a.join("|"),
    // 같은 k 로 같은 두 값 f(r), f(c−r) 을 내면 평행이동만 다른 같은 계산이다.
    same: (...args) => {
      const t = build(...args);
      return [`h2f5:mir:${args[0]}|${t.value}|${t.other}`];
    },
    // 묶음 «안쪽 · 바깥쪽 함수 구하기»가 40 을 넘지 않게(유형 1 ~ 4 가 34) 여섯만 낸다.
    count: 6,
    // 묶음에 더하는 판단: 식을 하나 더 만들어 연립한다. 빼면 f(c−x) 를 f(x) 로 본다.
    drop: (...args) => `$${build(...args).errors.same}$`,
  },
  make(k, c, a, b, d, r) {
    const t = build(k, c, a, b, d, r);
    const f = C([a, b, d]);
    const k2 = k * k;
    return {
      branch: k > 0 ? "k 가 양수" : "k 가 음수",
      slots: [kText(k), cText(c), t.P.tex, String(r)],
      answer: `$${t.value}$`,
      steps: [
        `$P(x)=${t.P.tex}$라 하면 $f(x)${kText(k)}f(${c}-x)=P(x)$ ······ ㉠`,
        `㉠의 $x$에 $${c}-x$를 넣으면 $f(${c}-x)${kText(k)}f(x)=P(${c}-x)$ ······ ㉡`,
        `㉠에서 ㉡의 양변에 $${k}$를 곱한 식을 빼면 $${1 - k2}f(x)=P(x)${k > 0 ? "-" : "+"}${Math.abs(k)}P(${c}-x)$이고, 이것을 정리하면 $f(x)=${f.tex}$이다.`,
        `따라서 $f(${r})=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 k, c−x, P, r 로 x=r, x=c−r 을 넣은 두 식을 세워 f(r), f(c−r) 를 연립해 푼다.
    const s = solveSlots(slots.map(String));
    return res(num(s.u));
  },
});
