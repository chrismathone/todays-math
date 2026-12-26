/**
 * 6-8 항상 지나는 점의 조건으로 계수 구하기 (응용 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «항상 지나는 점». 판단: 주어진 식을 k 에 대하여 정리하면 항상 지나는 점은 k 가 없는 쪽 식과 k 의 계수 쪽 식을 모두
 * 만족한다 — 그 두 식에 아는 것을 넣어 문자를 정한다.
 * 갈래 셋: 점이 주어짐(두 식에 점을 넣어 문자 둘) / 점의 한 좌표가 문자(문자 a 가 없는 k 의 계수 쪽 식에서 좌표를 먼저) /
 * 정점이 주어진 직선 위(두 식을 연립해 정점을 구하고 그 직선에 넣는다).
 * 막을 오해(`drop`): 문자를 정하는 식에서 이항할 때 부호를 바꾸지 않음 — 첫째 갈래는 k 의 계수 쪽 식에서 a, 둘째 갈래는 좌표 b,
 * 셋째 갈래는 두 식의 상수항(정점의 부호가 모두 바뀐다). 그 값이 모든 문항에서 정답과 다르다(`test`). 설계의 «k 가 곱해진 쪽만
 * 0 으로»는 그대로 풀면 다른 문자가 정해지지 않아 답이 나오지 않으므로 오해로 쓰지 않았다.
 * 흔한 실수(총괄 결정 5): 점의 부호를 잘못 읽음 · 정점의 두 좌표를 맞바꿈 — 그 답이 정답과 같은 수는 거른다.
 * 같은 수: 6-6 · 6-7 과 같은 열쇠(두 식의 방향 · 항상 지나는 점)를 차시 전체에서 나눠 쓴다.
 */
import { E, eq, identity, put, rat, res, solve } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { letterLine } from "./concurrent-letter";
import {
  NORMALS,
  SLIP,
  close,
  dirKey,
  eliminate,
  ft,
  isInt,
  kLineText,
  lineText,
  overlapKeys,
  pick,
  poly,
  samePt,
  scrub,
  span,
  type Line,
} from "./kit";
import { qmeet, qtex, splitK } from "./read";

const KEY = "fixed-point-letter";
/**
 * 갈래 · 항상 지나는 점 · k 가 없는 쪽 식의 법선 · k 의 계수 쪽 식의 법선 · 셋째 직선(갈래 2) · 자리.
 * 자리: 갈래 1 은 문자로 둔 점의 좌표(0 이면 x, 1 이면 y), 갈래 2 는 셋째 직선에서 문자로 둔 계수(0 x · 1 y · 2 상수항).
 */
type Args = [
  form: number,
  p: number,
  q: number,
  a0: number,
  a1: number,
  u0: number,
  u1: number,
  l0: number,
  l1: number,
  l2: number,
  slot: number,
];
const BRANCH = ["점이 주어짐", "점의 한 좌표가 문자", "정점이 주어진 직선 위"] as const;
const lineAt = (n: readonly number[], F: Pt): Line => [
  n[0],
  n[1],
  -(n[0] * F[0] + n[1] * F[1]),
];

/** 두 식과 문자의 값 · 막을 오해대로 푼 답 · 흔한 실수대로 푼 답 */
function solveIt(...a: Args) {
  const [form, p, q] = a;
  const F: Pt = [p, q];
  const A = lineAt([a[3], a[4]], F);
  const B = lineAt([a[5], a[6]], F);
  const L3: Line = [a[7], a[8], a[9]];
  const slot = a[10];
  if (form === 0) {
    // (A0x+A1y+b)+k(B0x+B1y+a)=0 이 점 F 를 지난다: a = B[2], b = A[2]
    const [va, vb] = [B[2], A[2]];
    const sum = (r: Pt) => -(B[0] * r[0] + B[1] * r[1]) - (A[0] * r[0] + A[1] * r[1]);
    return {
      form,
      F,
      A,
      B,
      L3,
      slot,
      va,
      vb,
      ans: va + vb,
      miss: -va + vb,
      traps: [...SLIP.signs(F), SLIP.swap(F)].map(sum),
    };
  }
  if (form === 1) {
    // (A0x+A1y+a)+k(B0x+B1y+B2)=0 이 점 F(한 좌표가 문자 b)를 지난다: b 는 B 에서, a 는 A 에서
    const c = slot;
    const vb = F[c];
    const va = A[2];
    // 아는 좌표가 r 일 때 B 에서 b, A 에서 a 를 차례로 구한 합
    const from = (known: number, signSlip: boolean) => {
      const other = 1 - c;
      let b = -(B[other] * known + B[2]) / B[c];
      if (signSlip) b = -b;
      const r: Pt = c ? [known, b] : [b, known];
      return -(A[0] * r[0] + A[1] * r[1]) + b;
    };
    const known = F[1 - c];
    return {
      form,
      F,
      A,
      B,
      L3,
      slot,
      va,
      vb,
      ans: va + vb,
      miss: from(known, true),
      traps: [from(-known, false)],
    };
  }
  // 갈래 2: 정점 F 가 셋째 직선 위 — 문자는 L3[slot]
  const ans = L3[slot];
  const letterAt = (r: Pt) => {
    const w = slot === 2 ? 1 : r[slot];
    if (close(w, 0)) return NaN;
    const rest = [0, 1, 2]
      .filter((i) => i !== slot)
      .reduce((s, i) => s + L3[i] * (i === 2 ? 1 : r[i]), 0);
    return -rest / w;
  };
  return {
    form,
    F,
    A,
    B,
    L3,
    slot,
    va: ans,
    vb: 0,
    ans,
    miss: letterAt([-p, -q]),
    traps: [...SLIP.signs(F).filter((r) => !samePt(r, [-p, -q])), SLIP.swap(F)].map(
      letterAt,
    ),
  };
}

function bad(...a: Args): string | false {
  const s = solveIt(...a);
  const { form, F, A, B, L3, slot, va, vb, ans, miss, traps } = s;
  const parallel = (l: Line, m: Line) => close(l[0] * m[1] - m[0] * l[1], 0);
  if (parallel(A, B)) return "두 식이 만나지 않는다";
  return (
    ([A, B].some((l) => !l[2] || Math.abs(l[2]) > 9) && "상수항이 없거나 크다") ||
    (!isInt(ans) && "답이 정수가 아니다") ||
    (close(ans, 0) && "답이 0 이다") ||
    (Math.abs(ans) > 15 && "답이 크다") ||
    (form < 2 && (close(va, 0) || close(vb, 0)) && "문자의 값이 0 이다") ||
    (form < 2 && close(va, vb) && "두 문자의 값이 같다") ||
    (form === 2 && (parallel(L3, A) || parallel(L3, B)) && "셋째 직선이 두 식의 한 직선과 같은 방향이다") ||
    (form === 2 && slot < 2 && close(F[slot], 0) && "문자의 자리의 좌표가 0 이다") ||
    (form === 2 && close(L3[0], 0) && close(L3[1], 0) && "셋째 식이 직선이 아니다") ||
    (!Number.isFinite(miss) && "막을 오해로 값이 정해지지 않는다") ||
    (close(miss, ans) && "막을 오해대로 풀어도 정답이다") ||
    (traps.some((t) => close(t, ans)) && "흔한 실수대로 풀어도 정답이다")
  );
}

function* candidates(): Generator<Args> {
  for (const p of span(-4, 4))
    for (const q of span(-4, 4)) {
      if (!p || !q || Math.abs(p) === Math.abs(q)) continue;
      for (const n of NORMALS)
        for (const m of NORMALS) {
          if (n[0] * m[1] - m[0] * n[1] === 0) continue;
          yield [0, p, q, n[0], n[1], m[0], m[1], 0, 0, 0, 0];
          for (const c of [0, 1]) yield [1, p, q, n[0], n[1], m[0], m[1], 0, 0, 0, c];
          // 셋째 직선: 법선 하나와 문자의 자리
          for (const t of NORMALS) {
            const L = lineAt(t, [p, q]);
            if (Math.abs(L[2]) > 12 || !L[2]) continue;
            for (const slot of [0, 1, 2])
              yield [2, p, q, n[0], n[1], m[0], m[1], L[0], L[1], L[2], slot];
          }
        }
    }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [0, 1, 2].flatMap((f) =>
    pick(ok.filter((a) => a[0] === f), `${KEY}:${BRANCH[f]}`, 1200),
  ));
};

const ASK = `상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`;

export const fixedPointLetter = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "항상 지나는 점의 조건으로 계수 구하기",
  ability: "understanding",
  plan: "주어진 식을 k에 대하여 정리해 항상 지나는 점이 k가 없는 쪽 식과 k의 계수 쪽 식을 모두 만족함을 쓰고, 아는 것을 넣어 문자를 정한다.",
  why: "k에 대한 항등식의 두 식을 세우는 판단과, 문자를 정할 식의 차례(문자가 없는 식을 먼저, 또는 정점을 구해 다른 직선에 넣기)를 고르는 판단이 든다.",
  concepts: [3],
  pre: [],
  bundle: "항상 지나는 점",
  prompt: [
    `직선 $@=0$이 실수 $k$의 값에 관계없이 항상 점 $(@, @)$를 지날 때, ${ASK}`,
    `직선 $@=0$이 실수 $k$의 값에 관계없이 항상 점 $(@, @)$를 지날 때, ${ASK}`,
    `직선 $@=0$이 실수 $k$의 값에 관계없이 항상 지나는 점이 직선 $@=0$ 위에 있을 때, 상수 $a$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "항상 지나는 점은 좌표가 0 이 아니고 절댓값이 서로 다른 -4 ~ 4 의 정수. 두 식은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수, 상수항 절댓값 9 이하. 셋째 직선도 같은 법선, 상수항 절댓값 12 이하",
    when: "두 식이 한 점에서 만난다. 문자의 값은 0 이 아니고 서로 다르며, 답은 0 이 아닌 정수. 셋째 직선은 두 식의 어느 직선과도 방향이 다르고, 문자가 x(또는 y)의 계수면 정점의 그 좌표가 0 이 아니다.",
    branch: BRANCH.join(" / "),
    load: "답의 절댓값 15 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`F:${a[1]},${a[2]}`],
    same: (...a) => {
      const { A, B, F } = solveIt(...a);
      // 6-6 · 6-7 과 같이 앞 세 유형(6-1 · 6-2 · 6-3)의 두 직선 짝과도 견준다(재검토 4)
      return [`fp:${dirKey([A, B])}`, `fF:${F[0]},${F[1]}`, ...overlapKeys(0, A, B)];
    },
    count: 9,
    drop: (...a) => `$${ft(solveIt(...a).miss)}$`,
    audit(...a) {
      const s = solveIt(...a);
      // 다른 길: 점을 넣은 식이 k 에 대한 항등식 — k=0, k=1 을 넣은 두 식이 모두 성립해야 한다
      const { A, B, F } = s;
      const at = (l: Line, r: Pt) => l[0] * r[0] + l[1] * r[1] + l[2];
      if (!close(at(A, F), 0) || !close(at(A, F) + at(B, F), 0))
        return "점이 k=0, k=1 의 두 직선 위에 있지 않다";
      if (s.form === 2 && !close(at(s.L3, F), 0)) return "셋째 직선이 정점을 지나지 않는다";
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const s = solveIt(...a);
    const { form, F, A, B, L3, slot, va, vb, ans } = s;
    const [p, q] = F;
    if (form === 0) {
      const free = poly([
        [A[0], "x"],
        [A[1], "y"],
        [1, "b"],
      ]);
      const part = poly([
        [B[0], "x"],
        [B[1], "y"],
        [1, "a"],
      ]);
      const atB = B[0] * p + B[1] * q;
      const atA = A[0] * p + A[1] * q;
      return scrub({
        branch: BRANCH[0],
        form,
        slots: [`${kLineText([A[0], A[1], 0], [B[0], B[1], 0])}+ak+b`, ft(p), ft(q)],
        answer: `$${ft(ans)}$`,
        steps: [
          `주어진 식을 $k$에 대하여 정리하면 $(${free})+k(${part})=0$이다.`,
          `이 직선이 $k$의 값에 관계없이 점 $(${p}, ${q})$를 지나려면, 이 점에서 $${free}=0$, $${part}=0$이어야 한다.`,
          `$x=${p}$, $y=${q}$를 넣으면 $${poly([
            [atB, ""],
            [1, "a"],
          ])}=0$에서 $a=${ft(va)}$, $${poly([
            [atA, ""],
            [1, "b"],
          ])}=0$에서 $b=${ft(vb)}$이다.`,
          `따라서 $a+b=${ft(ans)}$이다.`,
        ],
      });
    }
    if (form === 1) {
      const c = slot;
      const free = poly([
        [A[0], "x"],
        [A[1], "y"],
        [1, "a"],
      ]);
      const tB = lineText(B);
      const known = F[1 - c];
      const pt = c ? `(${known}, b)` : `(b, ${known})`;
      const bEq = poly([
        [B[c], "b"],
        [B[1 - c] * known + B[2], ""],
      ]);
      const aNum = A[0] * p + A[1] * q;
      return scrub({
        branch: BRANCH[1],
        form,
        slots: [`${kLineText([A[0], A[1], 0], B)}+a`, c ? ft(known) : "b", c ? "b" : ft(known)],
        answer: `$${ft(ans)}$`,
        steps: [
          `주어진 식을 $k$에 대하여 정리하면 $(${free})+k(${tB})=0$이다.`,
          `이 직선이 $k$의 값에 관계없이 점 $${pt}$를 지나려면, 이 점에서 $${free}=0$, $${tB}=0$이어야 한다.`,
          `문자 $a$가 없는 식 $${tB}=0$에 $${c ? "x" : "y"}=${known}$, $${c ? "y" : "x"}=b$를 넣으면 $${bEq}=0$이므로 $b=${ft(vb)}$이다.`,
          `$${free}=0$에 $x=${p}$, $y=${q}$를 넣으면 $${poly([
            [aNum, ""],
            [1, "a"],
          ])}=0$이므로 $a=${ft(va)}$이다.`,
          `따라서 $a+b=${ft(ans)}$이다.`,
        ],
      });
    }
    const [tA, tB] = [lineText(A), lineText(B)];
    const t3 = letterLine(L3, slot);
    const w = slot === 2 ? 1 : F[slot];
    const rest = [0, 1, 2]
      .filter((i) => i !== slot)
      .reduce((t, i) => t + L3[i] * (i === 2 ? 1 : F[i]), 0);
    return scrub({
      branch: BRANCH[2],
      form,
      slots: [kLineText(A, B), t3],
      answer: `$${ft(ans)}$`,
      steps: [
        `주어진 식을 $k$에 대하여 정리하면 $(${tA})+k(${tB})=0$이므로, 항상 지나는 점은 두 식 $${tA}=0$, $${tB}=0$을 모두 만족한다.`,
        `두 식을 연립한다. ${eliminate(A, B)} 곧 항상 지나는 점은 $(${p}, ${q})$이다.`,
        `이 점이 직선 $${t3}=0$ 위에 있으므로 $x=${p}$, $y=${q}$를 넣으면 $${poly([
          [w, "a"],
          [rest, ""],
        ])}=0$이고, $a=${ft(ans)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    if (form === 2) {
      const [kline, third] = slots as [string, string];
      const [A, B] = splitK(kline);
      const F = qmeet(A, B);
      const s = put(put(E(third), "x", rat(F[0])), "y", rat(F[1]));
      const [va] = solve([s], ["a"]);
      return res(`$${qtex(va)}$`, eq("x", F[0]), eq("y", F[1]));
    }
    const [kline, px, py] = slots as [string, string, string];
    // 점을 넣은 식이 k 에 대한 항등식이 되도록 문자를 정한다(점의 한 좌표가 문자 b 여도 같다)
    const s = put(put(E(kline), "x", E(px)), "y", E(py));
    const [va, vb] = solve(identity(s, "k"), ["a", "b"]);
    return res(`$${qtex(va.add(vb))}$`, eq("a", va), eq("b", vb));
  },
});
