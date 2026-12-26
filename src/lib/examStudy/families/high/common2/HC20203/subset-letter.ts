/**
 * HC20203 A5 — A={p, ca+t} ⊂ B={a²+ua+w, q, r} 일 때 상수 a 의 값(응용 단답형 · 묶음 L «문자를 되넣기»).
 * p 는 q, r 와 다르므로 a²+ua+w=p 에서 a 의 후보 둘이 나오고, 후보마다 ca+t 가 B 의 원소인지 되넣어 하나를 버린다.
 *
 * 같은 문항: a 를 평행이동한 것(이차식의 계수만 바뀜) — 열쇠는 «c · 두 후보의 차 · 남는 후보가 큰 쪽인가».
 * 되넣지 않으면 답이 둘이 되어 정답과 다르다(`drop`).
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { signed } from "./sets";

/** [p, q, r, c, t, r1, r2(후보 r1<r2), 남는 후보(0 r1 · 1 r2)] */
type A = [number, number, number, number, number, number, number, number];
const f = (c: number, t: number, a: number) => c * a + t;
const lin = (c: number, t: number) => `${c === 1 ? "" : c === -1 ? "-" : c}a${signed(t)}`;
const quad = (u: number, w: number) =>
  `a^2${u === 0 ? "" : `${u === 1 ? "+" : u === -1 ? "-" : signed(u)}a`}${w === 0 ? "" : signed(w)}`;
function shape(p: number, q: number, r: number, c: number, t: number, r1: number, r2: number) {
  const ok = [r1, r2].filter((a) => [p, q, r].includes(f(c, t, a)) && f(c, t, a) !== p);
  const bad = [r1, r2].filter((a) => ![p, q, r].includes(f(c, t, a)));
  return { ok, bad };
}

export const subsetLetter = spec<A>({
  key: "subset-letter",
  format: "단답형",
  difficulty: "응용",
  title: "부분집합이 되도록 하는 문자의 값",
  ability: "reasoning",
  plan: "A 의 수 원소가 B 의 어느 원소와 같아야 하는지 정해 a 의 후보를 구하고, 후보마다 A 의 다른 원소가 B 에 드는지 되넣는다.",
  why: "부분집합의 조건을 원소마다의 방정식으로 바꾸어 후보를 구하고, 되넣어 조건에 맞지 않는 후보를 버린다.",
  concepts: [1, 8],
  pre: [],
  bundle: "L",
  idle: { slots: [4], why: "B 의 셋째 원소는 버리는 후보에서의 a+@ 값과만 다르면 된다 — 그 값이 아닌 수는 어느 것이든 같은 문항이다." },
  signed: true,
  prompt: "두 집합 $A=\\{@, @\\}$, $B=\\{@, @, @\\}$에 대하여 $A\\subset B$일 때, 상수 $a$의 값을 구하시오.",
  args: [],
  more: {
    domain: "p, q, r 은 −3 ~ 9, a 의 후보는 −4 ~ 5 의 정수 둘, ca+t 의 c 는 1 · 2 · −1",
    when: "후보 하나에서만 ca+t 가 B 에 들고(그 값은 p 가 아니다), 다른 후보에서는 B 의 어느 원소와도 다르다. 이차식의 일차항 · 상수항이 0 이 아니다.",
    branch: "남는 후보가 작은 쪽 / 큰 쪽",
    load: "인수분해되는 이차방정식 하나",
    each: () => {
      const out: A[] = [];
      const roots: [number, number][] = [[-1, 3], [1, 4], [-2, 2], [-3, 1], [0, 5], [2, 3], [-4, -1], [-2, 5], [1, 2], [-1, 4]];
      roots.forEach(([r1, r2], i) => {
        for (const c of [[1, 2, -1][i % 3], [2, -1, 1][i % 3]])
          for (const side of [i % 2, 1 - (i % 2)]) {
            const p = [2, 1, 3, -1, 4][i % 5];
            const keep = side ? r2 : r1;
            const lose = side ? r1 : r2;
            for (const t of [1, 2, 3, -1, -2]) {
              const q = f(c, t, keep);
              // r 은 버리는 후보에서의 값보다 조금 작다 — r 이 하나라도 다르면 답이 바뀐다(쓸모없는 원소가 아니다).
              // ca+t 가 늘 홀수(c=2)이면 r 도 홀수로 둔다 — 짝수이면 «ca+t=r 인 정수 a 가 없다»만으로 되넣기 없이 답이 정해진다
              const r = f(c, t, lose) - (c % 2 === 0 ? 2 : 1);
              if (q === p || r === p || r === q || [p, q, r].includes(f(c, t, lose))) continue;
              out.push([p, q, r, c, t, r1, r2, side]);
              break;
            }
          }
      });
      return out;
    },
    test: (p, q, r, c, t, r1, r2) => {
      const u = -(r1 + r2);
      const w = r1 * r2 + p;
      if (!u || !w) return "계수가 0";
      if ([p, q, r].some((v) => Math.abs(v) > 12)) return "수가 큼";
      const s = shape(p, q, r, c, t, r1, r2);
      if (s.ok.length !== 1 || s.bad.length !== 1) return "남는 후보가 하나가 아님";
      // 일차식의 수를 하나 바꾸어도(상수항 ±1 · 부호) 같은 답이 하나로 남으면 그 수가 답에 닿지 않는다
      for (const [c2, t2] of [[c, t + 1], [c, t - 1], [c, -t], [-c, t]]) {
        const s2 = shape(p, q, r, c2, t2, r1, r2);
        if (s2.ok.length === 1 && s2.bad.length === 1 && s2.ok[0] === s.ok[0]) return "일차식을 바꾸어도 같은 답";
      }
      return false;
    },
    count: 10,
    // a 를 −a 로 바꾼 문항(c 의 부호가 바뀌고 두 후보가 뒤집힌다)도 같은 문항이다
    twin: (_p, _q, _r, c, _t, r1, r2, side) => (c < 0 ? `${-c}:${r2 - r1}:${1 - side}` : `${c}:${r2 - r1}:${side}`),
    same: (_p, _q, _r, c, _t, r1, r2, side) => [`L:subset:${c < 0 ? `${-c}:${r2 - r1}:${1 - side}` : `${c}:${r2 - r1}:${side}`}`],
    // 되넣지 않은 답(후보 둘)
    drop: (_p, _q, _r, _c, _t, r1, r2) => `$${r1}$, $${r2}$`,
  },
  make(p, q, r, c, t, r1, r2, side) {
    const u = -(r1 + r2);
    const w = r1 * r2 + p;
    const keep = side ? r2 : r1;
    const lose = side ? r1 : r2;
    const neg = (a: number) => (a === 0 ? "0" : a > 0 ? `-${a}` : `-(${a})`);
    const fx = (a: number) => (c === 1 ? `${a}${signed(t)}` : c === -1 ? `${neg(a)}${signed(t)}` : `${c}\\times ${a < 0 ? `(${a})` : a}${signed(t)}`);
    const fac = (x: number) => (x === 0 ? "a" : `(a${signed(-x)})`);
    return {
      branch: side ? "남는 후보가 큰 쪽" : "남는 후보가 작은 쪽",
      slots: [p, lin(c, t), quad(u, w), q, r],
      answer: `$${keep}$`,
      steps: [
        `$A\\subset B$이므로 $${p}\\in B$이다. $${p}$는 $${q}$, $${r}$와 다르므로 $${quad(u, w)}=${p}$이어야 한다.`,
        `$${quad(u, w - p)}=0$에서 $${fac(r1)}${fac(r2)}=0$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
        `$a=${lose}$이면 $${lin(c, t)}=${fx(lose)}=${f(c, t, lose)}$이고, $B=\\{${p}, ${q}, ${r}\\}$의 원소가 아니므로 $A\\subset B$가 아니다.`,
        `$a=${keep}$이면 $${lin(c, t)}=${fx(keep)}=${f(c, t, keep)}$이고 $B=\\{${p}, ${q}, ${r}\\}$의 원소이므로 $A\\subset B$이다.`,
        `따라서 $a=${keep}$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, q, r] = [int(slots[0]), int(slots[3]), int(slots[4])];
    const lm = /^(-?\d*)a([+-]\d+)$/.exec(slots[1].replace(/\s/g, ""));
    const qm = /^a\^2([+-]\d*)a([+-]\d+)$/.exec(slots[2].replace(/\s/g, ""));
    need(!!lm && !!qm, "식을 읽을 수 없습니다.");
    const c = lm![1] === "" ? 1 : lm![1] === "-" ? -1 : Number(lm![1]);
    const t = Number(lm![2]);
    const u = qm![1] === "+" ? 1 : qm![1] === "-" ? -1 : Number(qm![1]);
    const w = Number(qm![2]);
    // 실수 a 가 정수가 아닐 수도 있으므로 a²+ua+w=v 의 판별식으로 근이 모두 정수인지 본다
    const ok: number[] = [];
    for (const a of range(-40, 40)) {
      const b = new Set([a * a + u * a + w, q, r]);
      const sa = [p, c * a + t];
      if (sa.every((x) => b.has(x))) ok.push(a);
    }
    // p 는 q, r 와 다르므로 p 와 같아질 수 있는 것은 이차식뿐이다 — 그 근이 모두 정수이면 정수 a 만 보면 된다
    need(p !== q && p !== r);
    {
      const d = u * u - 4 * (w - p);
      need(d > 0 && Number.isInteger(Math.sqrt(d)));
    }
    const back = range(-40, 40).filter((a) => a * a + u * a + w === p);
    need(back.length === 2);
    return res(only1(ok), [back[0], back[1], c * back[0] + t, c * back[1] + t]);
  },
});
const only1 = (xs: number[]) => {
  need(xs.length === 1, "답이 하나가 아니다");
  return xs[0];
};
