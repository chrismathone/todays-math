/**
 * HC20206 A7 — Aᶜ∩Bᶜ · Aᶜ∪Bᶜ 가 부등식의 해일 때 드모르간의 법칙으로 A∪B · A∩B 를 구해 A 의 이차부등식의 계수 정하기
 * (응용 단답형 · 묶음 D).
 *
 * 판단 둘: ① 드모르간의 법칙으로 주어진 두 집합을 A∪B · A∩B 로 바꾼다(여집합이라 끝의 부등호가 뒤집힌다).
 * ② B 가 주어졌으므로 A 의 두 끝이 A∪B 의 끝인지 A∩B 의 끝인지를 B 와 견주어 가른다 — A 가 B 의 왼쪽에 걸침 · 오른쪽에 걸침
 * · B 를 품음의 세 경우에서 쓰는 끝이 다르다. A∩B 를 A 로 본 풀이(경우를 빠뜨림)는 늘 다른 답이 된다(`drop`).
 *
 * 같은 문항: 네 끝을 평행이동하거나 좌우로 뒤집어 같아지는 배치(열쇠는 네 끝의 차례와 간격을 뒤집기까지 정규화한 것).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { QUAD_INEQ } from "./pre";

/** [A 의 작은 끝, A 의 큰 끝, B 의 작은 끝, B 의 큰 끝] */
type Args = [r: number, s: number, u: number, v: number];
type Case = "L" | "R" | "W";
const caseOf = (r: number, s: number, u: number, v: number): Case | null =>
  r < u && u < s && s < v
    ? "L"
    : u < r && r < v && v < s
      ? "R"
      : r < u && v < s
        ? "W"
        : null;
const CASE_TEXT: Record<Case, string> = {
  L: "A 가 B 의 왼쪽에 걸침",
  R: "A 가 B 의 오른쪽에 걸침",
  W: "A 가 B 를 품음",
};
const coef = (r: number, s: number) => -(r + s) + r * s;
const factor = (r: number) =>
  r < 0 ? `(x+${-r})` : r === 0 ? "x" : `(x-${r})`;
const poly = (r: number, s: number) => {
  const b = -(r + s);
  const c = r * s;
  return `x^2${b === 0 ? "" : b < 0 ? `${b === -1 ? "-" : b}x` : `+${b === 1 ? "" : b}x`}${c === 0 ? "" : c < 0 ? c : `+${c}`}`;
};
/** 같은 문항 열쇠 — 네 끝의 차례와 간격(평행이동 · 좌우 뒤집기로 정규화) */
const keyOf = (r: number, s: number, u: number, v: number) => {
  const pts = [
    [r, "a"],
    [s, "a"],
    [u, "b"],
    [v, "b"],
  ] as [number, string][];
  pts.sort((x, y) => x[0] - y[0]);
  const seq = pts.map((p, i) => `${p[1]}${i ? p[0] - pts[i - 1]![0] : 0}`);
  const rev = [...pts]
    .reverse()
    .map((p, i, all) => `${p[1]}${i ? all[i - 1]![0] - p[0] : 0}`);
  const a = seq.join(",");
  const b = rev.join(",");
  return a < b ? a : b;
};

export const deMorganIntervalParam = spec<Args>({
  key: "de-morgan-interval-param",
  format: "단답형",
  difficulty: "응용",
  title: "드모르간의 법칙으로 A∪B · A∩B 를 구해 부등식의 계수 정하기",
  ability: "reasoning",
  plan: "드모르간의 법칙으로 Aᶜ∩Bᶜ=(A∪B)ᶜ, Aᶜ∪Bᶜ=(A∩B)ᶜ 이므로 A∪B 와 A∩B 를 구한다. B 를 풀어 A∪B · A∩B 와 견주어 A 의 두 끝을 정하고, 두 근으로 a, b 를 구한다.",
  why: "드모르간의 법칙으로 A∪B 와 A∩B 를 얻은 뒤, B 와의 위치 관계에 따라 A 의 끝이 A∪B 의 끝인지 A∩B 의 끝인지 경우를 나누어야 한다.",
  concepts: [3, 7, 9],
  pre: [QUAD_INEQ],
  bundle: "D",
  signed: true,
  prompt:
    "실수 전체의 집합을 전체집합으로 하는 두 부분집합 $A=\\{x\\mid x^2+ax+b\\le 0\\}$, $B=\\{x\\mid x^2+@x+@\\le 0\\}$에 대하여 $A^{C}\\cap B^{C}=\\{x\\mid x<@\\text{ 또는 }x>@\\}$, $A^{C}\\cup B^{C}=\\{x\\mid x<@\\text{ 또는 }x>@\\}$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "네 끝은 −5 ~ 6 의 정수, A 와 B 는 겹치되 같지 않다(왼쪽 걸침 · 오른쪽 걸침 · A 가 B 를 품음)",
    when: "A∩B 를 A 로 본 풀이의 답이 정답과 다르다. 답이 0 이 아니다. B 의 두 계수가 0 이 아니다.",
    branch: "A 가 B 의 왼쪽에 걸침 / A 가 B 의 오른쪽에 걸침 / A 가 B 를 품음",
    load: "구간의 길이는 2 ~ 8",
    each: () => {
      const out: Args[] = [];
      for (let r = -5; r <= 6; r += 1)
        for (let s = r + 2; s <= Math.min(6, r + 8); s += 1)
          for (let u = -5; u <= 6; u += 1)
            for (let v = u + 2; v <= Math.min(6, u + 8); v += 1)
              if (caseOf(r, s, u, v)) out.push([r, s, u, v]);
      // 차례가 한쪽으로 쏠리지 않게 섞는다(결정적)
      return out
        .map((a, i) => [a, (i * 7919) % out.length] as const)
        .sort((x, y) => x[1] - y[1])
        .map((x) => x[0]);
    },
    test: (r, s, u, v) => {
      if (u + v === 0 || u * v === 0) return "B 의 계수에 0";
      const ans = coef(r, s);
      if (ans === 0) return "답이 0";
      const lo = Math.max(r, u);
      const hi = Math.min(s, v);
      return coef(lo, hi) === ans && "A∩B 를 A 로 보아도 같은 답";
    },
    count: 10,
    twin: (r, s, u, v) => `dmi:${keyOf(r, s, u, v)}`,
    same: (r, s, u, v) => [`dmi:${keyOf(r, s, u, v)}`],
    // 묶음 D 의 바탕(드모르간으로 바꾸기)만 하고 A∩B 를 A 로 본 풀이 — 위치 관계의 경우를 빠뜨림
    drop: (r, s, u, v) => coef(Math.max(r, u), Math.min(s, v)),
  },
  make(r, s, u, v) {
    const k = caseOf(r, s, u, v)!;
    const [P, Q] = [Math.min(r, u), Math.max(s, v)];
    const [P2, Q2] = [Math.max(r, u), Math.min(s, v)];
    const a = -(r + s);
    const b = r * s;
    const where =
      k === "L"
        ? `$A$의 작은 끝은 $B$보다 왼쪽이므로 $A\\cup B$의 작은 끝 $${P}$이고, $A$의 큰 끝은 $B$ 안에 있으므로 $A\\cap B$의 큰 끝 $${Q2}$이다.`
        : k === "R"
          ? `$A$의 작은 끝은 $B$ 안에 있으므로 $A\\cap B$의 작은 끝 $${P2}$이고, $A$의 큰 끝은 $B$보다 오른쪽이므로 $A\\cup B$의 큰 끝 $${Q}$이다.`
          : `$A\\cap B=B$이므로 $A\\supset B$이고, $A=A\\cup B$이므로 $A$의 두 끝은 $${P}$, $${Q}$이다.`;
    return {
      branch: CASE_TEXT[k],
      slots: [-(u + v), u * v, P, Q, P2, Q2],
      answer: `$${a + b}$`,
      steps: [
        `드모르간의 법칙에 의하여 $A^{C}\\cap B^{C}=(A\\cup B)^{C}$, $A^{C}\\cup B^{C}=(A\\cap B)^{C}$이다.`,
        `그러므로 $A\\cup B=\\{x\\mid ${P}\\le x\\le ${Q}\\}$, $A\\cap B=\\{x\\mid ${P2}\\le x\\le ${Q2}\\}$이다.`,
        `$${poly(u, v)}=${factor(u)}${factor(v)}$의 두 근은 $${u}$, $${v}$이므로 $B=\\{x\\mid ${u}\\le x\\le ${v}\\}$이다.`,
        where,
        `따라서 $A=\\{x\\mid ${r}\\le x\\le ${s}\\}$이고, $x^2+ax+b=${factor(r)}${factor(s)}$이므로 $a=${a}$, $b=${b}$이다.`,
        `구하는 값은 $a+b=${a + b}$이다.`,
      ],
    };
  },
  check(slots) {
    const [bc, cc, P, Q, P2, Q2] = slots.slice(0, 6).map(int);
    // 다른 길: B 의 근을 정수에서 찾고, A 의 끝 후보(네 끝 가운데 둘)를 모두 대어 A∪B · A∩B 가 주어진 것과 같은 A 를 찾는다.
    const f = (x: number) => x * x + bc! * x + cc!;
    const roots: number[] = [];
    for (let x = -20; x <= 20; x += 1) if (f(x) === 0) roots.push(x);
    need(roots.length === 2, "B 의 두 근이 정수가 아닙니다.");
    const [u, v] = roots as [number, number];
    need(
      P! < Q! && P2! < Q2! && P! <= P2! && Q2! <= Q!,
      "주어진 두 집합이 맞지 않습니다.",
    );
    const ends = [P!, Q!, P2!, Q2!];
    const found = new Set<number>();
    for (const r of ends)
      for (const s of ends) {
        if (!(r < s)) continue;
        // A 와 B 가 겹쳐야 A∩B 가 구간이 된다
        if (Math.max(r, u) > Math.min(s, v)) continue;
        if (
          Math.min(r, u) === P &&
          Math.max(s, v) === Q &&
          Math.max(r, u) === P2 &&
          Math.min(s, v) === Q2
        )
          found.add(-(r + s) + r * s);
      }
    need(found.size === 1, "A 가 하나로 정해지지 않습니다.");
    return res([...found][0]!, [u, v]);
  },
});
