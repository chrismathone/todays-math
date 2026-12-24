/**
 * HC20203 A6 — A={p, a²+s} 가 B={p, q, a+t} 의 부분집합이고 A≠B 인 실수 a 의 값의 합을 서술한다(응용 서술형 ·
 * 묶음 L). a²+s 가 B 의 어느 원소와 같은지로 경우를 나누어 후보를 구하고, 후보를 되넣는다: a+t 가 q 와 같아지면
 * B={p, q} 가 되어 A=B 이므로 버린다.
 *
 * 같은 문항: 수만 바꾼 것 중 후보 · 버리는 값이 같은 것 — 열쇠는 «a²=q−s 의 근 · a²−a+(s−t)=0 의 근 · 버리는 후보».
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 합이 된다(`audit`).
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { signed, sum, sumTex } from "./sets";

/** [p, q, s, t] */
type A = [number, number, number, number];
const sq = (v: number) => {
  const r = Math.round(Math.sqrt(v));
  return v >= 0 && r * r === v ? r : undefined;
};
const valid = (p: number, q: number, s: number, t: number, a: number) => {
  const b = new Set([p, q, a + t]);
  const x = new Set([p, a * a + s]);
  const sub = [...x].every((v) => b.has(v));
  const same = sub && x.size === b.size;
  return sub && !same;
};
export function solveA6(p: number, q: number, s: number, t: number) {
  const k = sq(q - s);
  const d = sq(1 - 4 * (s - t));
  if (!k || d === undefined || d === 0 || (1 + d) % 2) return undefined;
  const m = [(1 - d) / 2, (1 + d) / 2];
  const fromQ = [-k, k];
  const cand = [...new Set([...fromQ, ...m])].sort((x, y) => x - y);
  const ok = cand.filter((a) => valid(p, q, s, t, a));
  const bad = cand.filter((a) => !ok.includes(a));
  return { k, m, fromQ, cand, ok, bad };
}
const after = (p: number, q: number, s: number, t: number, cand: number[]) =>
  sum(cand.filter((a) => valid(p, q, s, t, a)));
export function errorsA6(p: number, q: number, s: number, t: number) {
  const r = solveA6(p, q, s, t)!;
  const neg = r.ok.some((a) => a < 0);
  return {
    // 기준 1: a²+s=a+t 인 경우를 빠뜨림
    cases: after(p, q, s, t, r.fromQ),
    // 기준 2: a²=k² 에서 근을 하나만(버려질 쪽만) 구함
    root: after(p, q, s, t, [...new Set([r.bad[0], ...r.m])]),
    // 기준 3: A≠B 를 보지 않음
    back: sum(r.cand),
    // 기준 4: 음수의 부호를 빼고 더함 · 또는 가장 큰 것과 작은 것만
    total: neg ? sum(r.ok.map(Math.abs)) : r.ok[0] + r.ok.at(-1)!,
  };
}

export const properSubsetLetters = spec<A>({
  key: "proper-subset-letters",
  format: "서술형",
  difficulty: "응용",
  title: "진부분집합이 되도록 하는 문자의 값",
  ability: "reasoning",
  plan: "a²+s 가 B 의 어느 원소와 같은지로 경우를 나누어 후보를 구하고, 후보마다 B 를 다시 나열해 A⊂B, A≠B 인지 본다.",
  why: "원소가 같아지는 경우를 나누어 후보를 빠짐없이 구하고, 되넣었을 때 B 의 원소가 줄어 A=B 가 되는 후보를 버린다.",
  concepts: [2, 3, 8],
  pre: [],
  bundle: "L",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, a^2+@\\}$, $B=\\{@, @, a+@\\}$에 대하여 $A\\subset B$, $A\\ne B$를 만족시키는 모든 실수 $a$의 값의 합을 구하는 과정을 서술하시오.",
  args: [],
  more: {
    domain: "버리는 후보 ±k(k 는 2 ~ 5), s 는 1 ~ 4, q=k²+s, t=q∓k, p 는 s 보다 작은 정수",
    when: "p−s<0(a²+s=p 인 실수 a 가 없다). 버리는 후보 x 에서 x+t=q 라 B={p, q}=A 가 된다 — 이때 a²−a+(s−t)=0 의 두 근은 x 와 1−x 이다. 남는 후보가 둘이며 합이 0 이 아니다.",
    branch: "버리는 후보가 양수 / 음수",
    load: "이차방정식 둘",
    each: () => {
      const out: A[] = [];
      for (const k of [2, 3, 4, 5])
        for (const sigma of [1, -1])
          for (const s of [3, 2, 4, 1])
            for (const p of [-1, 0, 1, -2, 2])
              out.push([p, k * k + s, s, k * k + s - sigma * k]);
      return out;
    },
    test: (p, q, s, t) => {
      if (p === q || !s || !t) return "수가 맞지 않음";
      if (p - s >= 0) return "a²+s=p 인 실수 a 가 있음";
      const r = solveA6(p, q, s, t);
      if (!r) return "근이 정수가 아님";
      if (r.bad.length !== 1 || r.ok.length < 2) return "버리는 후보가 하나가 아님";
      const right = sum(r.ok);
      if (right === 0) return "합이 0";
      return (
        Object.entries(errorsA6(p, q, s, t)).find(([, v]) => v === right)?.[0] ?? false
      );
    },
    // k · 버리는 후보의 부호로 문항이 정해져 여덟까지다(같은 꼴을 수만 바꾸어 채우지 않는다).
    count: 8,
    twin: (p, q, s, t) => {
      const r = solveA6(p, q, s, t)!;
      return `${r.k}:${r.m.join(",")}:${r.bad.join(",")}`;
    },
    same: (p, q, s, t) => {
      const r = solveA6(p, q, s, t)!;
      return [`L:proper:${r.k}:${r.m.join(",")}:${r.bad.join(",")}`];
    },
    // 되넣지 않은 합
    drop: (p, q, s, t) => sum(solveA6(p, q, s, t)!.cand),
    audit: (p, q, s, t) => {
      const right = sum(solveA6(p, q, s, t)!.ok);
      for (const [name, v] of Object.entries(errorsA6(p, q, s, t)))
        if (v === right) return `오류 «${name}»의 합이 정답과 같다`;
      return false;
    },
  },
  make(p, q, s, t) {
    const r = solveA6(p, q, s, t)!;
    const e = errorsA6(p, q, s, t);
    const v = sum(r.ok);
    const [x] = r.bad;
    const fac = (z: number) => (z === 0 ? "a" : `(a${signed(-z)})`);
    const st = s - t;
    const quad = `a^2-a${st === 0 ? "" : signed(st)}`;
    const neg = r.ok.some((a) => a < 0);
    return {
      branch: x > 0 ? "버리는 후보가 양수" : "버리는 후보가 음수",
      slots: [p, s, p, q, t],
      answer: `$${v}$`,
      steps: [
        [
          `$A\\subset B$이므로 $a^2${signed(s)}$는 $B$의 원소 $${p}$, $${q}$, $a${signed(t)}$ 가운데 하나와 같다. $a^2${signed(s)}=${p}$이면 $a^2=${p - s}$이므로 실수 $a$가 없다.`,
          `경우를 나누었으나 $a^2${signed(s)}$가 $${q}$와 같은 경우와 $a${signed(t)}$와 같은 경우 가운데 하나를 빠뜨렸다. $a^2${signed(s)}=${p}$인 경우를 적지 않은 것은 깎지 않는다.`,
          `$B$의 원소를 하나씩 $a^2${signed(s)}$와 같다고 놓고 따져도 된다.`,
          `$a^2${signed(s)}=a${signed(t)}$인 경우를 빠뜨렸다(답 $${e.cases}$).`,
          undefined,
          { points: 2, evidence: `$a^2${signed(s)}$가 $${q}$ 또는 $a${signed(t)}$와 같은 두 경우` },
        ],
        [
          `$a^2${signed(s)}=${q}$에서 $a^2=${q - s}$이므로 $a=${-r.k}$ 또는 $a=${r.k}$이고, $a^2${signed(s)}=a${signed(t)}$에서 $${quad}=0$, $${fac(r.m[0])}${fac(r.m[1])}=0$이므로 $a=${r.m[0]}$ 또는 $a=${r.m[1]}$이다.`,
          "두 경우의 방정식을 세웠으나 근을 하나 빠뜨렸다.",
          `근의 공식으로 풀어도 된다. $A\\ne B$이므로 $B$의 원소는 셋이고 $a${signed(t)}\\ne ${x + t}$, 곧 $a\\ne ${x}$임을 먼저 정해 $${r.ok.join(", ")}$만 구한 풀이도 이 기준을 만족한다.`,
          `$a^2=${q - s}$에서 $a=${x}$만 구했다(답 $${e.root}$).`,
          undefined,
          { points: 2, evidence: `후보 $${r.cand.join(", ")}$` },
        ],
        [
          `$a=${x}$이면 $a${signed(t)}=${x + t}$이므로 $B=\\{${[p, q].sort((m, n) => m - n).join(", ")}\\}$이고, $a^2${signed(s)}=${x * x + s}$이므로 $A=\\{${[p, x * x + s].sort((m, n) => m - n).join(", ")}\\}$이다. $A=B$이므로 이 값은 버린다. 나머지 $${r.ok.join(", ")}$에서는 $B$의 원소가 셋이고 $A\\subset B$, $A\\ne B$이다.`,
          "후보를 되넣어 보았으나 버릴 후보를 잘못 골랐다.",
          `후보마다 두 집합을 원소나열법으로 나타내 견주어도 된다. $A\\ne B$에서 $a\\ne ${x}$임을 먼저 정해 이 후보를 처음부터 넣지 않은 풀이도 이 기준을 만족한다.`,
          `$A\\ne B$인지 보지 않아 후보를 버리지 않았다(답 $${e.back}$).`,
          undefined,
          { points: 3, evidence: `$a=${x}$이면 $A=B$` },
        ],
        [
          `남는 후보를 모두 더하면 $${sumTex(r.ok)}=${v}$이다.`,
          "",
          "남는 후보를 차례로 더해도 된다.",
          neg
            ? `음수인 후보의 부호를 빼고 더했다(답 $${e.total}$).`
            : `가장 작은 후보와 가장 큰 후보만 더했다(답 $${e.total}$).`,
          undefined,
          { points: 1, evidence: `$${sumTex(r.ok)}=${v}$` },
        ],
        `따라서 구하는 합은 $${v}$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, s, p2, q, t] = slots.map(int);
    need(p === p2 && p !== q);
    // a²+s=p · a²+s=q · a²+s=a+t 의 실근이 모두 정수인지 판별식으로 본 뒤 정수만 찾는다
    for (const disc of [4 * (p - s), 4 * (q - s), 1 - 4 * (s - t)])
      if (disc >= 0) need(Number.isInteger(Math.sqrt(disc)), "정수가 아닌 근");
    const ok = range(-40, 40).filter((a) => {
      const b = new Set([p, q, a + t]);
      const x = new Set([p, a * a + s]);
      return [...x].every((u) => b.has(u)) && x.size < b.size;
    });
    need(ok.length >= 1);
    const total = ok.reduce((m, n) => m + n, 0);
    const cand = range(-40, 40).filter((a) => a * a + s === q || a * a + s === a + t);
    return res(total, [p - s], [q - s, ...cand], [...ok], [total]);
  },
});
