/**
 * HC20206 A7 — Aᶜ∩Bᶜ · Aᶜ∪Bᶜ 가 부등식의 해일 때 드모르간의 법칙으로 A∪B · A∩B 를 구해 A 의 이차부등식의 계수 정하기
 * (응용 단답형 · 묶음 D).
 *
 * 판단 둘: ① 드모르간의 법칙으로 주어진 두 집합을 A∪B · A∩B 로 바꾼다(여집합이라 끝의 부등호가 뒤집힌다).
 * ② B 가 주어졌으므로 A 의 두 끝이 A∪B 의 끝인지 A∩B 의 끝인지를 B 의 끝과 견주어 가른다 — A 가 B 의 왼쪽에 걸침 · 오른쪽에
 * 걸침에서 쓰는 끝이 다르다. A 가 B 를 품는 배치는 A=A∪B 로 B 를 쓰지 않고 풀려 짓지 않는다. A∩B 를 A 로 본 풀이(경우를
 * 빠뜨림)와 a 의 부호를 틀린 풀이는 늘 다른 답이 된다. 절반은 A 에 속하는 정수의 개수를 물어, 여집합에서 뒤집힌 등호가
 * 답을 가르게 한다.
 *
 * 같은 문항: 네 끝을 평행이동하거나 좌우로 뒤집어 같아지는 배치(열쇠는 네 끝의 차례와 간격을 뒤집기까지 정규화한 것).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { QUAD_INEQ } from "./pre";

/** [A 의 작은 끝, A 의 큰 끝, B 의 작은 끝, B 의 큰 끝, 묻는 것(0 a+b · 1 A 에 속하는 정수의 개수)] */
type Args = [r: number, s: number, u: number, v: number, ask: number];
/** 걸치는 두 경우만 — A 가 B 를 품으면 A=A∪B 로 B 를 쓰지 않고 풀린다(첫 검토 11) */
type Case = "L" | "R";
const caseOf = (r: number, s: number, u: number, v: number): Case | null =>
  r < u && u < s && s < v ? "L" : u < r && r < v && v < s ? "R" : null;
const coef = (r: number, s: number) => -(r + s) + r * s;
const factor = (r: number) =>
  r < 0 ? `(x+${-r})` : r === 0 ? "x" : `(x-${r})`;
const poly = (r: number, s: number) => {
  const b = -(r + s);
  const c = r * s;
  return `x^2${b === 0 ? "" : b < 0 ? `${b === -1 ? "-" : b}x` : `+${b === 1 ? "" : b}x`}${c === 0 ? "" : c < 0 ? c : `+${c}`}`;
};
/** A 에 속하는 정수 — 두 끝을 품는다(여집합의 «<» 가 A 에서 «≤» 로 뒤집힌다) */
const aInts = (r: number, s: number) => {
  const out: number[] = [];
  for (let x = r; x <= s; x += 1) out.push(x);
  return out;
};
/** 같은 문항 열쇠 — 네 끝의 차례와 간격(평행이동 · 좌우 뒤집기로 정규화)과 묻는 것 */
const keyOf = (r: number, s: number, u: number, v: number, ask: number) => {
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
  return `${ask}:${a < b ? a : b}`;
};
const HEAD =
  "실수 전체의 집합을 전체집합으로 하는 두 부분집합 $A=\\{x\\mid x^2+ax+b\\le 0\\}$, $B=\\{x\\mid x^2+@x+@\\le 0\\}$에 대하여 $A^{C}\\cap B^{C}=\\{x\\mid x<@\\text{ 또는 }x>@\\}$, $A^{C}\\cup B^{C}=\\{x\\mid x<@\\text{ 또는 }x>@\\}$일 때, ";

export const deMorganIntervalParam = spec<Args>({
  key: "de-morgan-interval-param",
  format: "단답형",
  difficulty: "응용",
  title:
    "드모르간의 법칙으로 A∪B · A∩B 를 구해 부등식의 계수나 A 의 정수 구하기",
  ability: "reasoning",
  plan: "드모르간의 법칙으로 Aᶜ∩Bᶜ=(A∪B)ᶜ, Aᶜ∪Bᶜ=(A∩B)ᶜ 이므로 A∪B 와 A∩B 를 구한다. B 를 풀어 A∪B · A∩B 의 끝과 견주어 A 의 두 끝을 정하고, a+b 나 A 에 속하는 정수의 개수를 구한다.",
  why: "드모르간의 법칙으로 A∪B 와 A∩B 를 얻은 뒤, 각 끝이 B 의 끝과 다른가로 A 의 끝인지 가려야 한다. A 의 정수를 물으면 여집합에서 뒤집힌 등호가 답을 가른다(두 끝을 빼면 둘이 모자란다).",
  concepts: [3, 7, 9],
  pre: [QUAD_INEQ],
  bundle: "D",
  signed: true,
  prompt: [
    `${HEAD}두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    `${HEAD}집합 $A$에 속하는 정수의 개수를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "네 끝은 −5 ~ 6 의 정수, A 와 B 는 한쪽으로 걸친다(왼쪽 걸침 · 오른쪽 걸침), 묻는 것 둘",
    when: "A∩B 를 A 로 본 풀이 · a 의 부호를 틀린 풀이 · A 의 끝 등호를 틀린 풀이의 답이 정답과 다르다. 답이 0 이 아니다. B 의 두 계수가 0 이 아니다.",
    branch: "a+b 를 묻는다 / A 에 속하는 정수의 개수를 묻는다",
    load: "구간의 길이는 2 ~ 8",
    each: () => {
      const out: Args[] = [];
      for (let r = -5; r <= 6; r += 1)
        for (let s = r + 2; s <= Math.min(6, r + 8); s += 1)
          for (let u = -5; u <= 6; u += 1)
            for (let v = u + 2; v <= Math.min(6, u + 8); v += 1)
              if (caseOf(r, s, u, v))
                for (const ask of [0, 1]) out.push([r, s, u, v, ask]);
      // 차례가 한쪽으로 쏠리지 않게 섞는다(결정적)
      return out
        .map((a, i) => [a, (i * 7919) % out.length] as const)
        .sort((x, y) => x[1] - y[1])
        .map((x) => x[0]);
    },
    test: (r, s, u, v, ask) => {
      if (u + v === 0 || u * v === 0) return "B 의 계수에 0";
      if (ask === 1) {
        // A∩B 를 A 로 본 풀이의 개수가 같으면(두 구간의 길이가 같다) 거른다
        const lo = Math.max(r, u);
        const hi = Math.min(s, v);
        return s - r === hi - lo && "A∩B 를 A 로 보아도 같은 개수";
      }
      const ans = coef(r, s);
      if (ans === 0) return "답이 0";
      // a 의 부호를 틀리면 (r+s)+rs — 두 근의 합이 0 이면 같다(첫 검토 12)
      if (r + s === 0) return "a 의 부호를 틀려도 같은 답";
      const lo = Math.max(r, u);
      const hi = Math.min(s, v);
      return coef(lo, hi) === ans && "A∩B 를 A 로 보아도 같은 답";
    },
    count: 10,
    twin: (r, s, u, v, ask) => `dmi:${keyOf(r, s, u, v, ask)}`,
    same: (r, s, u, v, ask) => [`dmi:${keyOf(r, s, u, v, ask)}`],
    // 묶음 D 의 바탕(드모르간으로 바꾸기)만 하고 A∩B 를 A 로 본 풀이 — 위치 관계의 경우를 빠뜨림
    drop: (r, s, u, v, ask) =>
      ask === 0
        ? coef(Math.max(r, u), Math.min(s, v))
        : Math.min(s, v) - Math.max(r, u) + 1,
  },
  make(r, s, u, v, ask) {
    const k = caseOf(r, s, u, v)!;
    const [P, Q] = [Math.min(r, u), Math.max(s, v)];
    const [P2, Q2] = [Math.max(r, u), Math.min(s, v)];
    const a = -(r + s);
    const b = r * s;
    const where =
      k === "L"
        ? `$A\\cup B$의 작은 끝 $${P}$는 $B$의 작은 끝 $${u}$와 다르므로 $A$의 작은 끝이고, $A\\cap B$의 큰 끝 $${Q2}$는 $B$의 큰 끝 $${v}$와 다르므로 $A$의 큰 끝이다.`
        : `$A\\cap B$의 작은 끝 $${P2}$는 $B$의 작은 끝 $${u}$와 다르므로 $A$의 작은 끝이고, $A\\cup B$의 큰 끝 $${Q}$는 $B$의 큰 끝 $${v}$와 다르므로 $A$의 큰 끝이다.`;
    const ints = aInts(r, s);
    const last =
      ask === 0
        ? [
            `따라서 $A=\\{x\\mid ${r}\\le x\\le ${s}\\}$이고, $x^2+ax+b=${factor(r)}${factor(s)}$이므로 $a=${a}$, $b=${b}$이다.`,
            `구하는 값은 $a+b=${a + b}$이다.`,
          ]
        : [
            `따라서 $A=\\{x\\mid ${r}\\le x\\le ${s}\\}$이다. 여집합의 «$<$», «$>$»가 뒤집혀 두 끝 $${r}$, $${s}$도 $A$에 속한다.`,
            `$A$에 속하는 정수는 $${ints.join(", ")}$이므로 구하는 개수는 $${ints.length}$이다.`,
          ];
    return {
      branch: ask === 0 ? "a+b 를 묻는다" : "A 에 속하는 정수의 개수를 묻는다",
      form: ask,
      slots: [-(u + v), u * v, P, Q, P2, Q2],
      answer: `$${ask === 0 ? a + b : ints.length}$`,
      steps: [
        `드모르간의 법칙에 의하여 $A^{C}\\cap B^{C}=(A\\cup B)^{C}$, $A^{C}\\cup B^{C}=(A\\cap B)^{C}$이다.`,
        `그러므로 $A\\cup B=\\{x\\mid ${P}\\le x\\le ${Q}\\}$, $A\\cap B=\\{x\\mid ${P2}\\le x\\le ${Q2}\\}$이다.`,
        `$${poly(u, v)}=${factor(u)}${factor(v)}$의 두 근은 $${u}$, $${v}$이므로 $B=\\{x\\mid ${u}\\le x\\le ${v}\\}$이다.`,
        where,
        ...last,
      ],
    };
  },
  check(slots, form) {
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
    const found = new Set<string>();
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
          found.add(`${r},${s}`);
      }
    need(found.size === 1, "A 가 하나로 정해지지 않습니다.");
    const [r, s] = [...found][0]!.split(",").map(Number) as [number, number];
    if (form === 1) {
      // 정수마다 A 에 드는가를 본다(두 근 사이의 부호로)
      let n = 0;
      for (let x = -20; x <= 20; x += 1) if ((x - r) * (x - s) <= 0) n += 1;
      return res(n, [u, v]);
    }
    return res(-(r + s) + r * s, [u, v]);
  },
});
