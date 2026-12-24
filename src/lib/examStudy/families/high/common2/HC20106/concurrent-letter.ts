/**
 * 6-16 세 직선이 한 점에서 만날 때 셋째 직선의 계수 (기본 · 단답형 · 그림 없음). 설계 §2.
 *
 * 판단 하나: 문자가 없는 두 직선을 연립해 교점을 구하고, 셋째 직선이 그 점을 지나도록 문자의 값을 정한다.
 * 갈래: 교점이 정수 / 교점이 정수가 아님(분수를 넣는다). 설계의 «셋째 직선을 (L1)+k(L2)=0 꼴로 놓기»는 셋째 직선과 그 꼴의
 * 계수를 견주는 일이 HC20107(두 직선이 겹칠 조건)의 것이라 쓰지 않았다.
 * 막을 오해: 교점의 x, y 좌표를 맞바꾸어 넣음 — 그 값이 모든 문항에서 정답과 다르다(`test` · `drop`).
 * 구한 값에서 세 직선은 서로 다르고 어느 두 직선도 기울기가 같지 않다(총괄의 답 3).
 * 같은 수: 세 직선의 법선 방향과 문자의 자리(x · y 의 계수인지 상수항인지) — 대칭 · 평행이동 · 배수를 지운다.
 */
import { eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  NORMALS,
  at,
  close,
  denOf,
  dirKey,
  eliminate,
  ft,
  gcd,
  isInt,
  lineText,
  meet,
  pick,
  poly,
  scrub,
  span,
  type Line,
} from "./kit";
import { lineOf, qmeet, qtex, splitK } from "./read";

const KEY = "concurrent-letter";
/** 두 직선 · 셋째 직선(문자의 자리에는 정답) · 문자의 자리 0(x 의 계수) · 1(y 의 계수) · 2(상수항) */
type Args = [
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
  a3: number,
  b3: number,
  c3: number,
  slot: number,
];
const VARS = ["x", "y", ""] as const;
/** 문자를 넣은 셋째 직선의 글 `ax+3y-5` · `2x+ay-5` · `2x+3y+a` */
export function letterLine(l: Line, slot: number, letter = "a"): string {
  const terms: [number, string][] = [0, 1, 2].map((i) =>
    i === slot ? [1, `${letter}${VARS[i]}`] : [l[i], VARS[i]],
  );
  return poly(terms);
}
/** 교점 Q 에서 셋째 직선의 문자 쪽 계수와 나머지 */
function partsAt(l: Line, slot: number, Q: Pt): [number, number] {
  const w = slot === 2 ? 1 : Q[slot];
  const rest = [0, 1, 2]
    .filter((i) => i !== slot)
    .reduce((s, i) => s + l[i] * (i === 2 ? 1 : Q[i]), 0);
  return [w, rest];
}

function solve(...a: Args) {
  const L1: Line = [a[0], a[1], a[2]];
  const L2: Line = [a[3], a[4], a[5]];
  const L3: Line = [a[6], a[7], a[8]];
  const slot = a[9];
  const Q = meet(L1, L2);
  if (!Q) return null;
  const ans = L3[slot];
  const swap: Pt = [Q[1], Q[0]];
  const [w, rest] = partsAt(L3, slot, swap);
  const miss = close(w, 0) ? NaN : -rest / w;
  return { L1, L2, L3, slot, Q, ans, miss, fraction: !isInt(Q[0]) || !isInt(Q[1]) };
}
const parallel = (l: Line, m: Line) => close(l[0] * m[1] - m[0] * l[1], 0);
/**
 * 검토에서 바꾸기로 한 조건(인자 그대로). 첫 묶음 검토 10(2026-12-25): 셋째 직선이 $3x\pm4y+c$ 꼴인 문항이 셋(23 · 29 · 30)이라
 * 총괄이 23 을 바꾸고 나머지는 그대로 두기로 했다. 고르는 차례가 앞선 23 만 빼는 규칙이 없어(셋째 직선의 방향으로 막으면
 * 뒤의 29 · 30 이 빠지고, «두 식의 정수배의 합»으로 막으면 21 · 26 · 27 도 빠진다) 조건을 적어 둔다. 23 자리에 다시 셋째 직선이
 * $3x+4y+c$ 인 조건이 들어오면 같은 까닭으로 그것도 적는다(둘째 줄).
 */
const REVIEWED_OUT = new Set(["2,1,1,3,-1,1,3,4,2,1", "1,3,-7,2,1,-2,3,4,-9,1"]);

function bad(...a: Args): string | false {
  const s = solve(...a);
  if (!s) return "두 직선이 만나지 않는다";
  const { L1, L2, L3, Q, ans, miss, slot } = s;
  return (
    (!close(at(L3, Q), 0) && "셋째 직선이 교점을 지나지 않는다") ||
    (slot < 2 && close(Q[slot], 0) && "문자의 자리의 좌표가 0 이라 값이 하나로 정해지지 않는다") ||
    (close(ans, 0) && "문자의 값이 0 이다") ||
    ((close(L3[0], 0) && close(L3[1], 0)) && "셋째 식이 직선이 아니다") ||
    ((parallel(L3, L1) || parallel(L3, L2)) && "셋째 직선의 기울기가 다른 직선과 같다") ||
    (gcd(gcd(Math.round(L3[0]), Math.round(L3[1])), Math.round(L3[2])) !== 1 &&
      "셋째 직선의 계수가 서로소가 아니다") ||
    (!Number.isFinite(miss) && "맞바꾼 교점으로 값이 정해지지 않는다") ||
    (close(miss, ans) && "맞바꾼 교점으로도 정답이다") ||
    (denOf(miss) > 6 && "맞바꾼 값의 분모가 크다") ||
    (s.fraction && Q.some((v) => denOf(v) > 7 || Math.abs(v) > 5) && "교점의 분모가 크다")
  );
}

function* candidates(): Generator<Args> {
  const C = span(-9, 9).filter((c) => c);
  const B = span(-4, 4).filter((c) => c);
  for (let i = 0; i < NORMALS.length; i++)
    for (let j = 0; j < NORMALS.length; j++) {
      if (i === j) continue;
      const [n1, n2] = [NORMALS[i], NORMALS[j]];
      for (const c1 of span(-7, 7).filter((c) => c))
        for (const c2 of span(-7, 7).filter((c) => c)) {
          if (j < i && Math.abs(n1[0] * n2[1] - n2[0] * n1[1]) < 2) continue;
          const Q = meet([n1[0], n1[1], c1], [n2[0], n2[1], c2]);
          if (!Q) continue;
          const intQ = isInt(Q[0]) && isInt(Q[1]);
          if (intQ && (Q.some((v) => !v || Math.abs(v) > 3) || j < i)) continue;
          // 문자의 자리가 상수항: 셋째 직선의 기울기를 고른다.
          for (const n3 of NORMALS) {
            const c3 = -(n3[0] * Q[0] + n3[1] * Q[1]);
            if (isInt(c3) && Math.abs(c3) <= 12)
              yield [n1[0], n1[1], c1, n2[0], n2[1], c2, n3[0], n3[1], c3, 2];
          }
          // 문자의 자리가 x · y 의 계수: 나머지 계수와 상수항을 고른다.
          for (const slot of [0, 1])
            for (const b of B.filter((b) => slot === 0 || b > 0))
              for (const c of C) {
                const v = -(b * Q[1 - slot] + c) / Q[slot];
                if (!isInt(v) || Math.abs(v) > 6) continue;
                const L3 = slot === 0 ? [v, b, c] : [b, v, c];
                yield [n1[0], n1[1], c1, n2[0], n2[1], c2, L3[0], L3[1], L3[2], slot];
              }
        }
    }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const frac = (a: Args) => solve(...a)!.fraction;
  return (pool = [
    ...pick(ok.filter((a) => !frac(a)), `${KEY}:정수`, 1500),
    ...pick(ok.filter(frac), `${KEY}:분수`, 1500),
  ]);
};

export const concurrentLetter = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "세 직선이 한 점에서 만날 때 셋째 직선의 계수",
  ability: "calculation",
  plan: "문자가 없는 두 직선을 연립해 교점을 구하고, 셋째 직선이 그 교점을 지나도록 문자의 값을 정한다.",
  why: "세 직선이 한 점에서 만나는 것을 «셋째 직선이 두 직선의 교점을 지난다»로 바꾸는 한 번의 판단이다.",
  concepts: [1, 4],
  pre: [],
  bundle: "세 직선이 한 점에서",
  prompt: `세 직선 $@=0$, $@=0$, $@=0$이 한 점에서 만날 때, 상수 $a$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "문자가 없는 두 직선은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수, 상수항 절댓값 7 이하. 셋째 직선은 x 의 계수 · y 의 계수 · 상수항 가운데 하나가 문자 a",
    when: "두 직선이 한 점에서 만나고, 구한 a 에서 셋째 직선의 기울기가 두 직선과 다르다. 문자가 x(또는 y)의 계수면 교점의 그 좌표가 0 이 아니다. a 는 0 이 아니다.",
    branch: "교점이 정수 / 교점이 정수가 아님",
    load: "교점이 정수면 좌표의 절댓값 3 이하, 정수가 아니면 분모 7 이하 · 절댓값 5 이하. a 는 정수",
    each: all,
    test: (...a) =>
      bad(...a) ||
      (REVIEWED_OUT.has(a.map((v) => Math.round(v)).join(",")) &&
        "검토에서 바꾸기로 한 조건"),
    twin: (...a) => {
      const s = solve(...a)!;
      return [`q:${ft(s.Q[0])},${ft(s.Q[1])}`, `d:${dirKey([s.L1, s.L2])}`];
    },
    same: (...a) => {
      const s = solve(...a)!;
      return [`cl:${dirKey([s.L1, s.L2, s.L3])}:${s.slot === 2 ? "c" : "xy"}`];
    },
    count: 10,
    drop: (...a) => `$${ft(solve(...a)!.miss)}$`,
    audit(...a) {
      const s = solve(...a)!;
      // 다른 길: 첫째 직선과 셋째 직선의 교점이 두 직선의 교점과 같다.
      const R = meet(s.L1, s.L3);
      if (!R || !close(R[0], s.Q[0]) || !close(R[1], s.Q[1]))
        return "첫째 · 셋째 직선의 교점이 다르다";
      // 막을 오해: 맞바꾼 점 (q, p) 를 넣은 셋째 직선의 식이 0 이다.
      const L = [...s.L3] as [number, number, number];
      L[s.slot] = s.miss;
      if (!close(at(L, [s.Q[1], s.Q[0]]), 0)) return "맞바꾼 값을 다시 넣은 식이 0 이 아니다";
      return false;
    },
  },
  make(...a) {
    const s = solve(...a);
    if (!s || bad(...a)) throw Error("성립하지 않는 조건");
    const { L1, L2, L3, Q, ans, slot } = s;
    const [w, rest] = partsAt(L3, slot, Q);
    const P = `(${ft(Q[0])}, ${ft(Q[1])})`;
    return scrub({
      branch: s.fraction ? "교점이 정수가 아님" : "교점이 정수",
      slots: [lineText(L1), lineText(L2), letterLine(L3, slot)],
      answer: `$${ft(ans)}$`,
      steps: [
        `두 식 $${lineText(L1)}=0$, $${lineText(L2)}=0$을 연립한다. ${eliminate(L1, L2)} 곧 두 직선의 교점은 $${P}$이다.`,
        `세 직선이 한 점에서 만나려면 직선 $${letterLine(L3, slot)}=0$이 점 $${P}$을 지나야 한다.`,
        `$x=${ft(Q[0])}$, $y=${ft(Q[1])}$을 넣으면 $${poly([
          [w, "a"],
          [rest, ""],
        ])}=0$이므로 $a=${ft(ans)}$이다.`,
      ],
    });
  },
  check([l1, l2, l3]) {
    const Q = qmeet(lineOf(l1), lineOf(l2));
    const [free, part] = splitK(l3, "a");
    // free(Q) + a·part(Q) = 0
    const w = part[0].mul(Q[0]).add(part[1].mul(Q[1])).add(part[2]);
    const r = free[0].mul(Q[0]).add(free[1].mul(Q[1])).add(free[2]);
    return res(`$${qtex(r.neg().div(w))}$`, eq("x", Q[0]), eq("y", Q[1]));
  },
});
