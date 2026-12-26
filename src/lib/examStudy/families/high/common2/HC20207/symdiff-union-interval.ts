/**
 * HC20207 A5 — A△B=A∪B 를 A∩B=∅ 로 바꾸어 구간의 끝을 정하기(응용 단답형 · 묶음 I).
 * A 는 이차부등식(두 정수 근 α<β)의 해, B 는 반직선 {x | x≥a} 이나 절댓값 부등식 {x | |x−a|≤c}(또는 <c)이다.
 * A△B=(A∪B)−(A∩B) 이므로 A△B=A∪B ⇔ A∩B=∅.
 *
 * 꼴(넷): 0 A 닫힘 · 반직선(정수 a 의 최솟값 β+1) · 1 A 열림 · 반직선(β) · 2 둘 다 닫힘 · 절댓값(성립하지 않는 자연수 a 의
 * 개수 — a 는 α−c 이상 β+c 이하) · 3 둘 다 열림 · 절댓값(α−c 초과 β+c 미만). 어느 꼴이든 끝의 등호가 답을 가른다.
 * 개수는 «자연수»로 센다 — 정수로 세면 너비만으로 정해져 식을 옮기거나 뒤집어도 답이 같다.
 * 같은 문항: 이차식이 같은 것(유형 안에서 한 식은 한 번) · 꼴 · β−α · c 가 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { ABS_INEQ, QUAD_INEQ } from "./pre";
import { signed } from "./sets";

/** [α, β, c, 꼴] */
type A = [number, number, number, number];
const poly = (al: number, be: number) =>
  `x^2${signed(-(al + be))}x${signed(al * be)}`;
/** 절댓값 꼴에서 a 의 끝 [아래, 위](정수) */
const ends = (al: number, be: number, c: number, closed: boolean) =>
  closed ? [al - c, be + c] : [al - c + 1, be + c - 1];
const value = (al: number, be: number, c: number, form: number) => {
  if (form < 2) return form ? be : be + 1;
  const [lo, hi] = ends(al, be, c, form === 2);
  return Math.max(0, hi - Math.max(lo, 1) + 1);
};
const REL = ["\\le", "<", "\\le", "<"];
const PROMPT = [0, 1, 2, 3].map((f) => {
  const head = `두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 두 집합 $A=\\{x\\mid @${REL[f]} 0\\}$, `;
  return f < 2
    ? `${head}$B=\\{x\\mid x\\ge a\\}$에 대하여 $A\\triangle B=A\\cup B$를 만족시키는 정수 $a$의 최솟값을 구하시오.`
    : `${head}$B=\\{x\\mid |x-a|${REL[f]} @\\}$에 대하여 $A\\triangle B=A\\cup B$가 성립하지 않도록 하는 자연수 $a$의 개수를 구하시오.`;
});
/** «x^2-5x+6» 의 일차 · 상수 계수 */
function coef(text: string): [number, number] {
  const m = /^x\^2([+-]\d+)x([+-]\d+)$/.exec(text.replace(/\s/g, ""));
  need(!!m);
  return [Number(m![1]), Number(m![2])];
}

export const symdiffUnionInterval = spec<A>({
  key: "symdiff-union-interval",
  format: "단답형",
  difficulty: "응용",
  title: "대칭차집합과 합집합이 같을 조건 — 구간의 끝",
  ability: "reasoning",
  plan: "A△B=(A∪B)−(A∩B) 로 읽어 A△B=A∪B 를 A∩B=∅ 로 바꾸고, 두 구간이 만나지 않을 조건을 끝의 등호까지 따져 a 를 정한다.",
  why: "A△B 는 A∪B 에서 A∩B 를 뺀 것이라 두 집합이 같으려면 A∩B 가 비어야 한다 — 끝점이 두 집합에 모두 드는지가 답을 가른다.",
  concepts: [6, 7],
  pre: [QUAD_INEQ, ABS_INEQ],
  bundle: "I",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "α 는 −5 ~ 5, β−α 는 2 ~ 6, 두 근은 0 이 아니고 일차 계수는 0 · ±1 이 아니다, c 는 1 ~ 4",
    when: "끝의 등호를 바꾸면 답이 달라진다 · 반지름을 한쪽만 넣은 값 · α 쪽 끝으로 구한 값이 정답과 다르다.",
    branch: "반직선 / 절댓값",
    load: "구간 둘",
    each: () => {
      const out: A[] = [];
      for (let al = -5; al <= 5; al += 1)
        for (let w = 2; w <= 6; w += 1)
          for (let f = 0; f < 4; f += 1)
            for (let c = f < 2 ? 0 : 1; c <= (f < 2 ? 0 : 4); c += 1)
              out.push([al, al + w, c, f]);
      const h = ([al, be, c, f]: A) =>
        (al * 7 + be * 11 + c * 5 + f * 3 + 40) % 23;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (al, be, c, form) => {
      const s = al + be;
      if (al === 0 || be === 0 || Math.abs(s) <= 1) return "계수";
      const v = value(al, be, c, form);
      if (form < 2 ? v <= 0 : v < 2) return "답이 작음";
      const flip = value(al, be, c, [1, 0, 3, 2][form]);
      const slip =
        form < 2
          ? [flip, form ? al : al - 1]
          : [
              flip,
              value(al, be, 0, form) + (form === 2 ? c : c - 1),
              be - al + 2 * c + (form === 2 ? 1 : -1),
            ];
      if (slip.includes(v)) return "잘못해도 같음";
      // 이차식의 계수 하나를 1 바꾸거나 일차 계수의 부호를 바꾸어 두 정수 근이 남으면, 답이 달라야 한다(변조 시험과 같은 바꿈)
      const [b, k] = [-(al + be), al * be];
      for (const [b2, k2] of [
        [b + 1, k],
        [b - 1, k],
        [b, k + 1],
        [b, k - 1],
        [-b, k],
      ]) {
        const D = b2 * b2 - 4 * k2;
        const r = Math.round(Math.sqrt(D));
        if (D <= 0 || r * r !== D || (r + b2) % 2) continue;
        if (value((-b2 - r) / 2, (-b2 + r) / 2, c, form) === v)
          return "수 하나를 바꾸어도 같음";
      }
      if (
        form >= 2 &&
        (value(al, be, c + 1, form) === v || value(al, be, c - 1, form) === v)
      )
        return "c 를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (al, be, c, form) => `${form}:${be - al}:${c}`,
    same: (al, be, c, form) => [
      `A5:${form}:${be - al}:${c}`,
      `A5p:${al}:${be}`,
      // a 가 자연수라 왼쪽 끝이 쓰이지 않으면 남는 식(a−c 와 β)만으로 정해진다 — 그것이 같으면 같은 문항(검토 HC20207a 가-1 · 88 과 96)
      ...(form >= 2 && ends(al, be, c, form === 2)[0]! < 1
        ? [`A5u:${form}:${be}:${c}`]
        : []),
    ],
    // 묶음 I 의 바탕(A∩B=∅ 로 바꾸기)은 하고 끝의 등호를 거꾸로 본 답
    drop: (al, be, c, form) => `$${value(al, be, c, [1, 0, 3, 2][form])}$`,
  },
  make(al, be, c, form) {
    const p = poly(al, be);
    const v = value(al, be, c, form);
    const closed = form === 0 || form === 2;
    const rel = closed ? "\\le" : "<";
    const Atext = `\\{x\\mid ${al}${rel} x${rel} ${be}\\}`;
    const head = [
      `$${p}${rel} 0$에서 $(x${signed(-al)})(x${signed(-be)})${rel} 0$이므로 $A=${Atext}$이다.`,
      "$A\\triangle B=(A\\cup B)-(A\\cap B)$이므로 $A\\triangle B=A\\cup B$이려면 $A\\cap B=\\varnothing$이어야 한다.",
    ];
    if (form < 2) {
      return {
        branch: "반직선",
        form,
        slots: [p],
        answer: `$${v}$`,
        steps: [
          ...head,
          closed
            ? `$${be}\\in A$이므로 $a=${be}$이면 $${be}$가 두 집합에 모두 든다. 따라서 $A\\cap B=\\varnothing$이려면 $a>${be}$이다.`
            : `$${be}\\notin A$이므로 $a=${be}$이어도 두 집합은 만나지 않는다. 따라서 $A\\cap B=\\varnothing$이려면 $a\\ge ${be}$이다.`,
          `따라서 정수 $a$의 최솟값은 $${v}$이다.`,
        ],
      };
    }
    return {
      branch: "절댓값",
      form,
      slots: [p, String(c)],
      answer: `$${v}$`,
      steps: [
        ...head,
        `$B=\\{x\\mid a-${c}${rel} x${rel} a+${c}\\}$이다. $A\\triangle B=A\\cup B$가 성립하지 않는 것은 $A\\cap B\\ne\\varnothing$일 때이다.`,
        closed
          ? `끝점이 모두 두 집합에 들므로 두 구간이 만나려면 $a-${c}\\le ${be}$이고 $a+${c}\\ge ${al}$, 곧 $${al - c}\\le a\\le ${be + c}$이다.`
          : `끝점이 들지 않으므로 두 구간이 만나려면 $a-${c}< ${be}$이고 $a+${c}> ${al}$, 곧 $${al - c}< a< ${be + c}$이다.`,
        (() => {
          const [lo, hi] = ends(al, be, c, closed);
          return lo >= 1
            ? `이 범위의 자연수는 ${hi - lo === 1 ? `$${lo}$, $${hi}$이므로` : `$${lo}$부터 $${hi}$까지이므로`} 자연수 $a$의 개수는 $${v}$이다.`
            : `$a$는 자연수이므로 ${hi === 2 ? "$1$, $2$이고" : `$1$부터 $${hi}$까지이고`}, 자연수 $a$의 개수는 $${v}$이다.`;
        })(),
      ],
    };
  },
  check(slots, form) {
    const [b, k] = coef(String(slots[0]));
    const D = b * b - 4 * k;
    // 두 근이 정수일 때만 다룬다(발문의 식은 늘 그렇게 짓는다)
    const rt = Math.round(Math.sqrt(Math.max(D, 0)));
    need(D > 0 && rt * rt === D && (rt + b) % 2 === 0);
    const r1 = (-b - Math.sqrt(D)) / 2;
    const r2 = (-b + Math.sqrt(D)) / 2;
    const closed = form === 0 || form === 2;
    if (form! < 2) {
      // 정수 a 를 작은 쪽부터 올려 [a, ∞) 와 A 가 만나지 않는 첫 a
      let a = Math.floor(r1) - 50;
      while (closed ? a <= r2 + 1e-9 : a < r2 - 1e-9) a += 1;
      return res(a);
    }
    const c = int(slots[1]);
    // 두 구간이 만나는 정수 a 를 하나씩 센다
    let n = 0;
    for (let a = 1; a <= Math.ceil(r2) + c + 5; a += 1) {
      const lo = Math.max(r1, a - c);
      const hi = Math.min(r2, a + c);
      if (closed ? lo <= hi + 1e-9 : lo < hi - 1e-9) n += 1;
    }
    return res(n);
  },
});
