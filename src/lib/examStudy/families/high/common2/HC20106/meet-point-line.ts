/**
 * 6-3 두 직선의 교점과 한 점을 지나는 직선의 방정식 — 과정 (기본 · 서술형 · 그림 없음). 설계 §2.
 *
 * 묶음 «교점을 지나는 직선». 판단 하나: 점이 둘째 직선 위에 있지 않으므로 구하는 직선을 (L1)+k(L2)=0 으로 놓고, 점을 넣어
 * k 를 구한 뒤 정리한다. 연립해 교점을 구하고 두 점을 지나는 직선으로 푼 풀이도 모든 기준에서 만점이다.
 * 갈래: 구하는 직선이 기울어짐 / 좌표축에 평행(x=c · y=c 꼴 — 두 점을 지나는 직선의 기울기로 풀면 막힌다). 설계의 «교점이
 * 정수 · 아님»은 이 유형에서 풀이를 바꾸지 않아 갈래로 쓰지 않았다(교점은 정수인 것과 아닌 것이 섞인다).
 * 막을 오해: 점을 넣은 식에서 k 의 부호(첫 기준의 잦은 오류) · 둘째 식의 상수항에 k 를 곱하지 않음(둘째 기준). 두 오해의 직선이
 * 모든 문항에서 정답과 다르다(`test`).
 * 같은 수: 6-1 과 같은 열쇠(교점과 점의 배치 — 축 뒤집기 · 배수를 지운다). 6-1 과 같은 배치는 고르지 않는다.
 */
import { E, eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec, type Marked } from "../../spec";
import {
  FLIPS,
  NORMALS,
  SLIP,
  at,
  close,
  denOf,
  dirKey,
  ft,
  lineText,
  meet,
  norm,
  overlapKeys,
  pick,
  placeKey,
  plus,
  poly,
  samePt,
  scrub,
  span,
  throughOrNull,
  timesText,
  type Line,
} from "./kit";
import {
  lineOf,
  num,
  qat,
  qlineEq,
  qlineSum,
  qmeet,
  qplus,
  qtex,
  qthrough,
} from "./read";

const KEY = "meet-point-line";
type Args = [
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
  px: number,
  py: number,
];
const BRANCH = ["구하는 직선이 기울어짐", "구하는 직선이 좌표축에 평행"] as const;

function solve(...[a1, b1, c1, a2, b2, c2, px, py]: Args) {
  const L1: Line = [a1, b1, c1];
  const L2: Line = [a2, b2, c2];
  const P: Pt = [px, py];
  const Q = meet(L1, L2);
  if (!Q) return null;
  const [u, v] = [at(L1, P), at(L2, P)];
  if (close(v, 0) || close(u, 0)) return null;
  const k = -u / v;
  const M = norm(plus(L1, L2, k));
  // 첫 기준의 오해: k 의 부호를 반대로
  const F = plus(L1, L2, -k);
  const flipped = close(F[0], 0) && close(F[1], 0) ? null : norm(F);
  // 둘째 기준의 오해: 둘째 식의 상수항에 k 를 곱하지 않음
  const S: Line = [a1 + k * a2, b1 + k * b2, c1 + c2];
  const loose = close(S[0], 0) && close(S[1], 0) ? null : norm(S);
  // 흔한 실수(총괄 결정 5): 교점 맞바꿈 · 점의 부호 · 기울기 뒤집음 · k 를 첫째 식에 곱함
  const on = (l: Line | null) => !!l && same(norm(l), M);
  const inv = SLIP.invSlope(Q, P);
  const traps = [
    on(throughOrNull(SLIP.swap(Q), P)),
    ...SLIP.signs(P).map((r) => on(throughOrNull(Q, r))),
    inv !== null && on([inv, -1, P[1] - inv * P[0]]),
    on(SLIP.kOnFirst(L1, L2, k)),
  ];
  return { L1, L2, P, Q, u, v, k, M, flipped, loose, traps };
}
const same = (l: Line, m: Line) => l.every((x, i) => close(x, m[i]));

function bad(...a: Args): string | false {
  const s = solve(...a);
  if (!s) return "두 직선이 만나지 않거나 점이 두 직선 위에 있다";
  const { Q, P, k, M, flipped, loose } = s;
  return (
    (samePt(Q, P) && "점이 교점이다") ||
    (samePt(P, [0, 0]) && "점이 원점이다") ||
    (s.traps.some(Boolean) && "흔한 실수대로 풀어도 정답이다") ||
    (Math.abs(k) > 4 || denOf(k) > 3 ? "k 가 작은 수가 아니다" : false) ||
    (close(k, 1) && "k 가 1 이라 상수항의 오해가 정답이다") ||
    (M.some((x) => Math.abs(x) > 12) && "구한 직선의 계수가 크다") ||
    (!flipped && "k 의 부호를 바꾼 식이 직선이 아니다") ||
    (flipped && same(flipped, M) && "k 의 부호를 바꾸어도 정답이다") ||
    (!loose && "상수항의 오해가 직선이 아니다") ||
    (loose && same(loose, M) && "상수항의 오해로도 정답이다") ||
    (Q.some((x) => denOf(x) > 7 || Math.abs(x) > 6) && "교점이 멀거나 분모가 크다")
  );
}

function* candidates(): Generator<Args> {
  const C = span(-7, 7).filter((c) => c);
  for (let i = 0; i < NORMALS.length; i++)
    for (let j = i + 1; j < NORMALS.length; j++)
      for (const c1 of C)
        for (const c2 of C)
          for (const px of span(-4, 4))
            for (const py of span(-4, 4)) {
              const [n1, n2] = [NORMALS[i], NORMALS[j]];
              const v = n2[0] * px + n2[1] * py + c2;
              const u = n1[0] * px + n1[1] * py + c1;
              if (!u || !v) continue;
              const k = -u / v;
              if (Math.abs(k) > 4 || denOf(k) > 3) continue;
              yield [n1[0], n1[1], c1, n2[0], n2[1], c2, px, py];
            }
}
let pool: Args[] | undefined;
const axisOf = (M: Line) => close(M[0], 0) || close(M[1], 0);
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const axis = (a: Args) => axisOf(solve(...a)!.M);
  return (pool = [
    ...pick(ok.filter((a) => !axis(a)), `${KEY}:기울어짐`, 1500),
    ...pick(ok.filter(axis), `${KEY}:축`, 1500),
  ]);
};

export const meetPointLine = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "두 직선의 교점과 한 점을 지나는 직선의 방정식 — 과정",
  ability: "calculation",
  plan: "점이 둘째 직선 위에 있지 않으므로 구하는 직선을 첫째 식과 둘째 식의 k배의 합이 0인 꼴로 놓고, 점을 넣어 k를 구한 뒤 정리한다.",
  why: "두 직선의 교점을 지나는 직선을 k를 써서 나타내는 한 번의 판단이다. 교점을 따로 구하지 않아도 된다.",
  concepts: [1, 2],
  pre: [],
  bundle: "교점을 지나는 직선",
  prompt: `두 직선 $@=0$, $@=0$의 교점과 점 $(@, @)$을 지나는 직선의 방정식을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "두 직선은 x, y 의 계수가 0 이 아니고 절댓값 3 이하인 서로소 정수, 상수항 절댓값 7 이하. 점의 좌표는 -4 ~ 4 의 정수",
    when: "두 직선이 한 점에서 만나고 점은 두 직선 위에 있지 않다(그래서 구하는 직선은 둘째 직선이 아니다). k 는 1 이 아니다 — k 의 부호를 바꾼 직선 · 상수항에 k 를 곱하지 않은 직선이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "k 의 분모 3 이하 · 절댓값 4 이하, 구한 직선의 계수 절댓값 12 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => {
      const s = solve(...a)!;
      // 답 직선이 같은 문항은 하나만(둘째 묶음 — 답 y-1=0 이 둘 나왔다)
      return [
        `d:${dirKey([s.L1, s.L2])}`,
        `q:${ft(s.Q[0])},${ft(s.Q[1])}`,
        `M:${lineText(s.M)}`,
      ];
    },
    same: (...a) => {
      const s = solve(...a)!;
      return [`qp:${placeKey([s.Q, s.P], FLIPS)}`, ...overlapKeys(3, s.L1, s.L2, s.M)];
    },
    count: 8,
    drop: (...a) => `$${lineText(solve(...a)!.flipped!)}=0$`,
    audit(...a) {
      const s = solve(...a)!;
      // 다른 길: 연립한 교점이 구한 직선 위에 있고, 점도 그 위에 있다.
      if (!close(at(s.M, s.Q), 0) || !close(at(s.M, s.P), 0))
        return "구한 직선이 교점이나 점을 지나지 않는다";
      return false;
    },
  },
  make(...a) {
    const s = solve(...a);
    if (!s || bad(...a)) throw Error("성립하지 않는 조건");
    const { L1, L2, P, Q, u, v, k, M } = s;
    const [t1, t2] = [lineText(L1), lineText(L2)];
    const pt = `(${ft(P[0])}, ${ft(P[1])})`;
    const qt = `(${ft(Q[0])}, ${ft(Q[1])})`;
    const axis = axisOf(M);
    const family = `$(${t1})+k(${t2})=0$`;
    const putIn = `$${poly([
      [u, ""],
      [v, "k"],
    ])}=0$`;
    // k 를 첫째 식에 곱한 꼴 k(L1)+(L2)=0 에서는 k 가 역수가 된다(점이 첫째 직선 위에도 없다).
    const rk = 1 / k;
    const C1: Marked = [
      `${family}에 $x=${ft(P[0])}$, $y=${ft(P[1])}$을 넣으면 ${putIn}이므로 $k=${ft(k)}$이다.`,
      "점을 넣은 식을 세웠으나 $k$의 값을 틀렸다.",
      `$k(${t1})+(${t2})=0$으로 놓고 점을 넣어 $k=${ft(rk)}$를 구해도 이 기준은 만점이다. 두 식을 연립해 교점 $${qt}$를 구해도 되고, 교점을 바르게 구하면 만점, 연립했으나 교점의 좌표를 틀렸으면 $1$점이다.`,
      `점을 넣은 식에서 $k$의 부호를 반대로 하여 $k=${ft(-k)}$로 놓으면 직선 $${lineText(s.flipped!)}=0$을 얻는다. 이 답안은 이 기준에서 부분 점수를 받고, 그 값으로 다음 기준을 바르게 정리했으면 다음 기준은 만점, 답의 기준은 $0$점이다.`,
      undefined,
      {
        evidence: `${family}, ${putIn}, $k=${ft(k)}$ (또는 $k(${t1})+(${t2})=0$에서 $k=${ft(rk)}$, 또는 교점 $${qt}$)`,
      },
    ];
    const C2: Marked = [
      `$k=${ft(k)}$를 넣으면 $(${t1})${timesText(k, t2)}=0$이고, 이것을 정리하면 $${lineText(M)}=0$이다.`,
      "$k$의 값을 넣었으나 정리에서 계수나 상수항 하나를 틀렸다.",
      `$k(${t1})+(${t2})=0$에 $k=${ft(rk)}$를 넣어 정리해도 이 기준은 만점이다. ${
        axis
          ? `교점 $${qt}$와 점 $${pt}$의 ${close(M[1], 0) ? "$x$좌표" : "$y$좌표"}가 같아 직선 $${lineText(M)}=0$으로 구해도 만점이고,`
          : `교점 $${qt}$와 점 $${pt}$를 지나는 직선의 기울기 $${ft(-M[0] / M[1])}$로 직선의 방정식을 세워 정리해도 만점이고,`
      } 두 점으로 식을 세웠으나 기울기나 정리를 틀렸으면 $1$점이다.`,
      `$k=${ft(k)}$를 넣을 때 둘째 식의 상수항에 $k$를 곱하지 않아 $${lineText(s.loose!)}=0$을 얻었다. 이 답안은 이 기준에서 부분 점수를 받고, 답의 기준은 $0$점이다.`,
      undefined,
      {
        evidence: `$(${t1})${timesText(k, t2)}=0$, $${lineText(M)}=0$`,
      },
    ];
    return scrub({
      branch: BRANCH[axis ? 1 : 0],
      slots: [t1, t2, ft(P[0]), ft(P[1])],
      answer: `$${lineText(M)}=0$`,
      steps: [
        `점 $${pt}$는 직선 $${t2}=0$ 위에 있지 않으므로, 두 직선의 교점과 이 점을 지나는 직선은 실수 $k$에 대하여 $(${t1})+k(${t2})=0$으로 나타낼 수 있다.`,
        C1,
        C2,
        `이 직선은 두 직선의 교점 $${qt}$와 점 $${pt}$를 모두 지난다.`,
        `따라서 구하는 직선의 방정식은 $${lineText(M)}=0$이다.`,
      ],
    });
  },
  check([l1, l2, px, py]) {
    const [L1, L2] = [lineOf(l1), lineOf(l2)];
    const P = [num(px), num(py)] as const;
    // 다른 길: 교점을 연립해 구하고 두 점을 지나는 직선
    const Q = qmeet(L1, L2);
    const M = qthrough(Q, P);
    // 첫 기준의 중간값 k 는 점을 넣은 식에서 따로 구한다.
    const [u, v] = [qat(L1, P), qat(L2, P)];
    const k = u.neg().div(v);
    // 점을 넣은 식 u+vk 는 점의 두 좌표에 모두 닿는다(답의 직선이 축에 평행하면 점을 그 직선 위로 옮겨도 답이 같다).
    const put = E(`(${qtex(u)})+(${qtex(v)})k`);
    return res(`$${qlineEq(M)}$`, [eq("k", k), put], qlineSum(qplus(L1, L2, k)));
  },
});
