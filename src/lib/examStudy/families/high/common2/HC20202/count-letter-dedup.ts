/**
 * HC20202 H1 — 집합 A = {P, Q, a² + ua, a + v} 의 n(A) = 3 이 되도록 하는 실수 a 의 값의 합(심화하 단답형 · 묶음 L).
 *
 * n(A) = 3 이려면 네 원소 가운데 꼭 두 개만 같아야 한다. 같아질 수 있는 짝 다섯(a²+ua 와 P · Q, a+v 와 P · Q,
 * a²+ua 와 a+v)으로 경우를 나누어 a 의 후보를 구하고, 후보마다 되넣어 n(A) 를 센다. 두 번 겹쳐 n(A) = 2 가 되는
 * 후보가 늘 하나 이상 있고, 그 값의 합은 0 이 아니다 — 되넣지 않고 후보를 다 더하면 다른 답이다(`drop`).
 * 이차방정식은 모두 정수인 근을 가지거나 실근이 없다(발문은 «실수 a»).
 */
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { sumTex } from "../sets/fmt";
import { QUAD_FORMULA } from "./pre";

/** [P, Q, u, v] */
type A = [number, number, number, number];
const signed = (c: number, t: string) =>
  c === 0
    ? ""
    : c > 0
      ? `+${c === 1 && t ? "" : c}${t}`
      : `-${c === -1 && t ? "" : -c}${t}`;
const fTex = (u: number) => `a^2${signed(u, "a")}`;
const gTex = (v: number) => `a${signed(v, "")}`;
/** a² + b a + c = 0 의 실근(정수가 아니면 null) */
function roots(b: number, c: number): number[] | null {
  const D = b * b - 4 * c;
  if (D < 0) return [];
  const r = Math.round(Math.sqrt(D));
  if (r * r !== D) return null;
  return [...new Set([(-b - r) / 2, (-b + r) / 2])];
}
export function casesH1(P: number, Q: number, u: number, v: number) {
  const eqs = [
    { kind: "f", to: P, rs: roots(u, -P) },
    { kind: "f", to: Q, rs: roots(u, -Q) },
    { kind: "g", to: P, rs: [P - v] },
    { kind: "g", to: Q, rs: [Q - v] },
    { kind: "fg", to: 0, rs: roots(u - 1, -v) },
  ] as const;
  const ok = eqs.every((e) => e.rs !== null);
  const cands = ok
    ? [...new Set(eqs.flatMap((e) => e.rs!))].sort((x, y) => x - y)
    : [];
  const n = (a: number) => new Set([P, Q, a * a + u * a, a + v]).size;
  const kept = cands.filter((a) => n(a) === 3);
  const dropped = cands.filter((a) => n(a) !== 3);
  const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  return {
    ok,
    eqs,
    cands,
    kept,
    dropped,
    n,
    answer: sum(kept),
    all: sum(cands),
  };
}

export const countLetterDedup = spec<A>({
  key: "count-letter-dedup",
  format: "단답형",
  difficulty: "심화하",
  title: "원소의 개수가 정해진 집합의 문자의 값 — 꼭 두 개만 같게",
  ability: "problem_solving",
  plan: "같아질 수 있는 원소의 짝마다 a 를 구하고, 구한 값마다 되넣어 원소의 개수가 정확히 3 인지 확인한다.",
  why: "같아지는 짝 다섯으로 경우를 나누고, 되넣어 두 짝이 함께 같아져 n(A)=2 가 되는 값을 버려야 한다.",
  concepts: [3],
  pre: [QUAD_FORMULA],
  bundle: "L",
  signed: true,
  prompt:
    "집합 $A=\\{@, @, @, @\\}$에 대하여 $n(A)=3$이 되도록 하는 모든 실수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain: "P < Q 는 −4 ~ 12, u 는 −4 ~ 4(0 아님), v 는 −6 ~ 6(0 아님)",
    when: "이차방정식은 정수인 근을 가지거나 실근이 없다. 되넣어 버리는 후보가 하나 이상이고 그 합이 0 이 아니며, 남는 값이 둘 이상이다.",
    branch:
      "이차식이 두 고정 원소와 모두 같아질 수 있다 / 같아질 수 없는 경우가 있다",
    load: "후보 일곱 이하",
    each: () => {
      const out: A[] = [];
      for (const u of [-1, 2, -2, 1, 3, -3, 4, -4])
        for (const v of [2, -1, 3, -2, 1, 4, -3, 5, -4, 6, -5, -6])
          for (let P = -4; P <= 12; P += 1)
            for (let Q = P + 1; Q <= 12; Q += 1) out.push([P, Q, u, v]);
      return out;
    },
    test: (P, Q, u, v) => {
      const c = casesH1(P, Q, u, v);
      return (
        (!c.ok && "근이 정수가 아님") ||
        (c.dropped.length === 0 && "버리는 값이 없음") ||
        (c.kept.length < 2 && "남는 값이 적음") ||
        (c.all === c.answer && "버리는 값의 합이 0") ||
        (c.cands.length > 7 && "후보가 많음") ||
        (c.cands.some((a) => Math.abs(a) > 9) && "후보가 큼") ||
        ([P, Q, u, v, 3].map(Math.abs).includes(Math.abs(c.answer)) &&
          "답이 발문에 있음") ||
        (c.answer === 0 && "합이 0")
      );
    },
    count: 10,
    // 원소 꼴(u, v)과 작은 고정 원소가 같으면 같은 꼴
    twin: (P, _Q, u, v) => `${u},${v},${P}`,
    drop: (P, Q, u, v) => `$${casesH1(P, Q, u, v).all}$`,
  },
  make(P, Q, u, v) {
    const c = casesH1(P, Q, u, v);
    const f = fTex(u);
    const g = gTex(v);
    // 정리한 이차방정식 q 를 받아 «q 이므로 …» / «q 의 판별식이 음수이므로 …»
    const solved = (q: string, rs: readonly number[]) =>
      rs.length === 0
        ? `$${q}$의 판별식이 음수이므로 실수 $a$는 없다`
        : rs.length === 1
          ? `$${q}$이므로 $a=${rs[0]}$(중근)이다`
          : `$${q}$이므로 $a=${rs[0]}$ 또는 $a=${rs[1]}$이다`;
    const lines = c.eqs.map((e, i) => {
      const no = ["(i)", "(ii)", "(iii)", "(iv)", "(v)"][i]!;
      if (e.kind === "f")
        return e.to === 0
          ? `${no} $${f}=0$이면 ${solved(`${f}=0`, e.rs!).replace(/^\$[^$]*\$이므로 /, "")}.`
          : `${no} $${f}=${e.to}$이면 ${solved(`${f}${signed(-e.to, "")}=0`, e.rs!)}.`;
      if (e.kind === "g")
        return `${no} $${g}=${e.to}$이면 $a=${e.to - v}$이다.`;
      return `${no} $${f}=${g}$이면 ${solved(`a^2${signed(u - 1, "a")}${signed(-v, "")}=0`, e.rs!)}.`;
    });
    const back = c.cands.map((a) => {
      const vals = [P, Q, a * a + u * a, a + v];
      const k = c.n(a);
      return `$a=${a}$이면 네 원소 자리의 값은 $${vals.join(", ")}$이므로 $n(A)=${k}$${k === 3 ? "이다" : "가 되어 버린다"}`;
    });
    return {
      branch:
        c.eqs[0].rs!.length && c.eqs[1].rs!.length
          ? "이차식이 두 고정 원소와 모두 같아질 수 있다"
          : "이차식이 고정 원소와 같아질 수 없는 경우가 있다",
      slots: [P, Q, f, g],
      answer: `$${c.answer}$`,
      steps: [
        `$n(A)=3$이려면 네 원소 $${P}$, $${Q}$, $${f}$, $${g}$ 가운데 꼭 두 개만 같아야 한다. 같아질 수 있는 짝으로 경우를 나눈다.`,
        ...lines,
        `구한 값마다 되넣어 $n(A)$를 센다. ${back.join(". ")}.`,
        `따라서 가능한 $a$는 $${c.kept.join("$, $")}$이고, 그 합은 $${c.kept.filter((a) => a !== 0).length > 1 ? `${sumTex(c.kept)}=` : ""}${c.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    need(slots.length === 4);
    const [P, Q] = [int(slots[0]!), int(slots[1]!)];
    const fm = /^a\^2([+-]\d*)a$/.exec(String(slots[2]));
    const gm = /^a([+-]\d+)$/.exec(String(slots[3]));
    need(fm !== null && gm !== null && P !== Q);
    const u = fm![1] === "+" ? 1 : fm![1] === "-" ? -1 : Number(fm![1]);
    const v = Number(gm![1]);
    // 이 검사는 정수 a 를 하나씩 대어 센다 — 정수가 아닌 실근이 없음은 판별식으로 따로 본다
    for (const [b, k] of [
      [u, -P],
      [u, -Q],
      [u - 1, -v],
    ] as const) {
      const D = b * b - 4 * k;
      need(D < 0 || Number.isInteger(Math.sqrt(D)), "정수가 아닌 근");
    }
    const n = (a: number) => new Set([P, Q, a * a + u * a, a + v]).size;
    const all: number[] = [];
    for (let a = -40; a <= 40; a += 1) if (n(a) < 4) all.push(a);
    const kept = all.filter((a) => n(a) === 3);
    need(kept.length >= 2 && kept.length < all.length);
    // 경우의 식(«a²+ua=P» 꼴)은 이름으로 — 작은 후보 값은 해설의 다른 자리와 우연히 맞는다
    const f = String(slots[2]);
    const g = String(slots[3]);
    return res(
      kept.reduce((s, x) => s + x, 0),
      ...all,
      eq(f, P),
      eq(f, Q),
      eq(g, P),
      eq(g, Q),
    );
  },
});
