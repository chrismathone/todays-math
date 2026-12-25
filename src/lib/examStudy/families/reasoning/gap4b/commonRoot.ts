import { eulReul, eunNeun, waGwa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  carry,
  fail,
  m,
  mark,
  minus,
  need,
  poly,
  readAll,
  values,
  type Case,
} from "./shared";

/**
 * 097 — $x^{2}+(k-p)x-pk=0$ 과 $x^{2}+Bx+ck+d=0$ 이 공통인 근을 가질 때 $k$ 의 값을 모두.
 * 첫 식은 $(x-p)(x+k)=0$ 이라 공통인 근은 $x=p$ 또는 $x=-k$ 다. $x=p$ 에서 $k_1$, $x=-k$ 에서 $(k-k_2)(k-k_3)=0$.
 * 객관식 · 단답(M3-125 `c`)은 «모든 값의 합»을 묻고, 여기는 값을 모두 쓰고 빠뜨림이 없는 까닭을 쓰게 한다.
 * 겹침의 두 꼴 — $k_1=-p$ 이면 두 경우가 같은 근을 가리키고(dup), $k_2=k_3$ 이면 둘째 경우가 한 값뿐이다(double).
 * 수는 객관식의 (4, −2, −5, 6) · (1, −2, −3, −5) · (4, −3, 3, 2) 와 겹치지 않는다.
 */
const SPECS = [
  { p: 3, c: 2, k2: -4, k3: 1 }, // 세 값 −4, −1, 1
  { p: -3, c: -3, k2: -4, k3: 3 }, // k=3 이 두 경우에 나온다 → −4, 3
  { p: -2, c: 1, k2: 3, k3: 3 }, // 둘째 경우가 (k−3)²=0 → 1, 3
  { p: 2, c: -1, k2: -3, k3: 5 }, // 세 값 −9, −3, 5
] as const;

type Kind = "three" | "dup" | "double";
const BRANCH: Record<Kind, readonly string[]> = {
  three: [
    "세 값이 서로 다르고 첫째 근이 양수",
    "세 값이 서로 다르고 둘째 식의 상수항에서 k의 계수가 음수",
  ],
  dup: ["한 값이 두 경우에 모두 나와 한 번만 센다"],
  double: ["둘째 경우의 식이 완전제곱식이라 값이 하나"],
};

const first = (p: number) =>
  `x^{2}+(${minus("k", p)})x${p > 0 ? "-" : "+"}${Math.abs(p)}k`;
const second = (B: number, c: number, d: number) =>
  poly([
    [1, "x^{2}"],
    [B, "x"],
    [c, "k"],
    [d, ""],
  ]);
const prompt = (p: number, B: number, c: number, d: number) =>
  m`두 이차방정식 $${first(p)}=0$, $${second(B, c, d)}=0$이 공통인 근을 가질 때, 상수 $k$의 값을 모두 구하고, 빠뜨린 값이 없는 까닭을 설명하시오.`;
const PATTERN =
  /^두 이차방정식 \$x\^\{2\}\+\(k([+-]\d+)\)x([+-]\d+)k=0\$, \$x\^\{2\}([+-]\d*)x([+-]\d*)k([+-]\d+)=0\$이 공통인 근을 가질 때, 상수 \$k\$의 값을 모두 구하고, 빠뜨린 값이 없는 까닭을 설명하시오\.$/;
const coef = (s: string) => (s === "+" ? 1 : s === "-" ? -1 : Number(s));

function read(content: string) {
  const [P, PK, Bs, Cs, Ds] = readAll(content, PATTERN);
  const p = -Number(P);
  need(Number(PK) === -p);
  const [B, c, d] = [coef(Bs), coef(Cs), Number(Ds)];
  need(content === prompt(p, B, c, d));
  return { p, B, c, d };
}

/** 두 경우에서 나오는 식 — $x=p$ 는 일차식, $x=-k$ 는 이차식 */
const atP = (p: number, B: number, c: number, d: number) =>
  poly([
    [c, "k"],
    [p * p + B * p + d, ""],
  ]);
const atNegK = (B: number, c: number, d: number) =>
  poly([
    [1, "k^{2}"],
    [c - B, "k"],
    [d, ""],
  ]);

function make({ p, c, k2, k3 }: (typeof SPECS)[number], i: number): Case {
  const B = c + k2 + k3;
  const d = k2 * k3;
  const top = -(p * p + B * p + d);
  if (top % c !== 0) fail();
  const k1 = top / c;
  const vals = [...new Set([k1, k2, k3])].sort((x, y) => x - y);
  const kind: Kind =
    k2 === k3 ? "double" : k1 === k2 || k1 === k3 ? "dup" : "three";
  // 겹침은 k = −p(첫 식이 중근)에서만 난다 — 두 식이 같아지는 다른 겹침은 쓰지 않는다
  if (kind === "dup" && k1 !== -p) fail();
  const branch =
    kind === "three" ? BRANCH.three[i === 0 ? 0 : 1]! : BRANCH[kind][0]!;
  const lin = atP(p, B, c, d);
  const quad = atNegK(B, c, d);
  const quadFactored =
    kind === "double"
      ? `(${minus("k", k2)})^{2}`
      : `(${minus("k", k2)})(${minus("k", k3)})`;
  const roots2 = kind === "double" ? m`$k=${k2}$` : m`$k=${k2}$ 또는 $k=${k3}$`;
  const last = vals.at(-1)!;
  const answer = m`$k=${values(vals)}$`;
  const overlap =
    kind === "dup"
      ? m`$k=${k1}$이면 $-k=${p}$이어서 두 경우가 같은 근을 가리키므로, $k=${k1}$${eunNeun(k1)} 두 경우에 모두 나오지만 한 번만 센다.`
      : kind === "double"
        ? m`둘째 경우의 식이 $${quadFactored}=0$이라 $k$의 값이 하나뿐이고, 첫째 경우의 $k=${k1}$${waGwa(k1)} 다른 값이다.`
        : m`세 값 ${vals.map((v) => `$${v}$`).join(", ")}${eunNeun(last)} 서로 다르고, 각각 공통인 근 $x=${p}$ 또는 $x=-k$를 실제로 갖는다.`;
  const errorTwo =
    kind === "dup"
      ? m`$k=${k1}$${eulReul(k1)} 두 번 세어 $k$의 값이 세 개라고 했다.`
      : kind === "double"
        ? m`$${quadFactored}=0$에서 $k$의 값이 두 개라고 보았다.`
        : m`$x=-k$인 경우에서 $k$의 값을 하나만 구했다.`;
  return {
    parameters: { p, c, k2, k3 },
    branch,
    content: prompt(p, B, c, d),
    answer,
    steps: [
      m`$${first(p)}=0$에서 $(${minus("x", p)})(x+k)=0$이므로 이 방정식의 근은 $x=${p}$, $x=-k$뿐이다. 따라서 공통인 근은 이 둘 가운데 하나이다.`,
      m`공통인 근이 $x=${p}$이면 둘째 식에 대입하여 $${lin}=0$, $k=${k1}$이다.`,
      m`공통인 근이 $x=-k$이면 둘째 식에 대입하여 $${quad}=0$, $${quadFactored}=0$이므로 ${roots2}이다.`,
      overlap,
      m`공통인 근은 두 경우 가운데 하나이므로 이 밖의 $k$는 없다. 따라서 $k=${values(vals)}$이다.`,
    ],
    methods: [
      mark(
        m`첫째 식을 $(${minus("x", p)})(x+k)=0$으로 인수분해하여 공통인 근이 $x=${p}$ 또는 $x=-k$임을 밝힌다.`,
        m`첫째 식의 두 근은 구했으나 공통인 근이 그 가운데 하나여야 함을 쓰지 않았다.`,
        m`둘째 식을 $k$에 대하여 풀어 첫째 식에 대입하고, 인수분해하여 공통인 근을 모두 구해도 된다.`,
        m`공통인 근을 $x=${p}$인 경우만 생각했다.`,
      ),
      mark(
        kind === "dup"
          ? m`두 경우를 둘째 식에 각각 대입한 $${lin}=0$, $${quad}=0$을 풀고, 같은 값은 한 번만 세어 $k=${values(vals)}$${eulReul(last)} 모두 구한다.`
          : m`두 경우를 둘째 식에 각각 대입한 $${lin}=0$, $${quad}=0$을 풀어 $k=${values(vals)}$${eulReul(last)} 모두 구한다.`,
        carry(
          kind === "dup"
            ? m`두 경우 가운데 한 경우의 $k$만 구했거나 같은 값을 두 번 셌다.`
            : m`두 경우 가운데 한 경우의 $k$만 구했다.`,
        ),
        m`구한 $k$를 두 식에 다시 넣어 공통인 근이 실제로 있는지 확인해도 된다.`,
        errorTwo,
      ),
    ],
  };
}

export const commonRootReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-common-root-all-values",
  grade: "중3",
  section: "이차방정식의 풀이",
  directSelectionOnly: true,
  title: "공통인 근을 갖는 두 이차방정식의 상수의 값 모두 구하기",
  difficulty: "심화중",
  insight:
    "인수분해되는 식에서 공통인 근의 후보를 둘로 좁힌 뒤, 후보마다 다른 식에 넣어 상수를 구하고 겹치는 값을 한 번만 센다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const { p, B, c, d } = read(content);
    // 첫 식은 (x − p)(x + k) 로 읽힌다(read 가 −pk 항을 확인했다) — 공통인 근은 p 또는 −k
    const out = new Set<number>();
    // x = p
    const top = -(p * p + B * p + d);
    need(top % c === 0);
    out.add(top / c);
    // x = −k — k² + (c − B)k + d = 0 의 근을 정수로 찾고, 근호 안의 값으로 빠뜨림이 없는지 본다
    const disc = (c - B) ** 2 - 4 * d;
    need(disc >= 0 && Number.isInteger(Math.sqrt(disc)));
    for (let k = -60; k <= 60; k += 1)
      if (k * k + (c - B) * k + d === 0) out.add(k);
    const vals = [...out].sort((x, y) => x - y);
    if (vals.length < 2) fail();
    return m`$k=${values(vals)}$`;
  },
  methodEvidence(content) {
    const { p, B, c, d } = read(content);
    return [
      [`(${minus("x", p)})(x+k)=0`],
      [`${atP(p, B, c, d)}=0`, `${atNegK(B, c, d)}=0`],
    ];
  },
};
