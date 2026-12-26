/**
 * 13-2 공통현이 지나는 점으로 계수 구하기 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «빼기».
 *
 * 판단: 두 원의 방정식을 변끼리 빼면 공통현의 방정식(미지수 a 가 든 일차식) → 주어진 점을 넣어 a 에 대한 일차방정식.
 * 갈래: 미지수가 일차항의 계수 / 상수항.
 * 점은 두 원의 어느 쪽 위에도 있지 않다 — 점을 원의 방정식에 바로 넣는 길로는 풀리지 않는다.
 * 핵심 실수(`test`): 두 식을 뺄 때 상수항을 더함(①) · 점을 한 원의 방정식에 넣음 · 점의 부호를 바꿔 넣음 — 셋 다 정답과 다르다.
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:`(차시 공용).
 */
import { E, coef, int, minus, n as num, need, put, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  meetTwice,
  samplePairs,
  pairKey,
  pt,
  scrub,
  span,
  tail,
  usedBefore,
} from "./kit";

const KEY = "common-chord-through-point";
/** 갈래(0 일차항의 계수 · 1 상수항) · 미지수 자리(0 x · 1 y — 갈래 0 만) · 두 원 · 공통현 위의 점 */
type Args = [
  br: number,
  at: number,
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
  p: number,
  q: number,
];
const BRANCH = ["미지수가 일차항의 계수", "미지수가 상수항"] as const;

/** c·t 를 부호와 함께(0 이면 빈 글) */
const sgn = (c: number, t: string) =>
  c === 0
    ? ""
    : `${c > 0 ? "+" : "-"}${Math.abs(c) === 1 && t ? "" : Math.abs(c)}${t}`;

function solve(...g: Args) {
  const [br, at, h1, k1, R1, h2, k2, R2, p, q] = g;
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  const answer = br ? C1 : at ? B1 : A1;
  // 공통현 (A1−A2)x + (B1−B2)y + (C1−C2) = 0 에서 미지수 자리를 a 로 두고 점을 넣은 일차방정식을 다른 식으로 풀어 본다
  const solveFor = (lin: (a: number) => number) => {
    const [z, o] = [lin(0), lin(1)];
    return o === z ? NaN : -z / (o - z);
  };
  const withA = (a: number, cSign = -1, P = p, Q = q) => {
    const [a1, b1, c1] = br ? [A1, B1, a] : at ? [A1, a, C1] : [a, B1, C1];
    return (a1 - A2) * P + (b1 - B2) * Q + (c1 + cSign * C2);
  };
  const slips = [
    solveFor((a) => withA(a, +1)),
    solveFor((a) => {
      const [a1, b1, c1] = br ? [A1, B1, a] : at ? [A1, a, C1] : [a, B1, C1];
      return p * p + q * q + a1 * p + b1 * q + c1;
    }),
    solveFor((a) => withA(a, -1, -p, -q)),
  ];
  return {
    A1,
    B1,
    C1,
    A2,
    B2,
    C2,
    answer,
    slips,
    check: solveFor((a) => withA(a)),
  };
}

function bad(...g: Args): string | false {
  const [br, at, h1, k1, R1, h2, k2, R2, p, q] = g;
  if (br === 1 && at !== 0) return "상수항 갈래는 자리 0 만";
  // 값싼 거름을 먼저: 점이 공통현 위에 있어야 한다(아래 solve 의 같은 거름보다 앞에 — 결과는 같다)
  if (
    2 * (h2 - h1) * p +
      2 * (k2 - k1) * q +
      (h1 * h1 + k1 * k1 - R1) -
      (h2 * h2 + k2 * k2 - R2) !==
    0
  )
    return "점이 공통현 위에 있지 않음";
  // 공통현이 좌표축에 평행하면 점의 한 좌표가 답에 쓰이지 않는다(변조)
  if (h1 === h2 || k1 === k2) return "공통현이 좌표축에 평행";
  if (!meetTwice(h1, k1, R1, h2, k2, R2)) return "두 점에서 만나지 않음";
  if (usedBefore(h1, k1, R1) || usedBefore(h2, k2, R2))
    return "앞 차시가 쓴 원";
  const s = solve(...g);
  if ((s.A1 - s.A2) * p + (s.B1 - s.B2) * q + s.C1 - s.C2 !== 0)
    return "점이 공통현 위에 있지 않음";
  if (
    (p - h1) ** 2 + (q - k1) ** 2 === R1 ||
    (p - h2) ** 2 + (q - k2) ** 2 === R2
  )
    return "점이 원 위에 있음";
  if (br === 0 && (at ? q : p) === 0) return "미지수의 계수가 0";
  if (s.check !== s.answer) return "점을 넣어 다시 푼 값이 다르다";
  if (s.answer === 0) return "답이 0";
  if ([s.A1, s.B1, s.C1, s.A2, s.B2, s.C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  const shown = [s.A1, s.B1, s.C1].filter((_, i) => i !== (br ? 2 : at));
  if (
    [...shown, s.A2, s.B2, s.C2, p, q]
      .map(Math.abs)
      .includes(Math.abs(s.answer))
  )
    return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].flatMap((br) =>
    [0, 1].map((at) => list.filter((a) => a[0] === br && a[1] === at)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 검토(HC20113a)를 지난 조건(통과 — 바꾼 것 없음). 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [0, 0, -4, -3, 6, -2, 0, 11, -5, -1],
  [1, 0, 1, 1, 12, 4, -4, 28, -6, -5],
  [0, 0, -4, 2, 25, 3, -2, 26, -4, -6],
  [1, 0, 3, -4, 18, -2, 2, 13, -6, -6],
  [0, 1, 3, 4, 24, -3, 2, 20, -1, 5],
  [1, 0, -4, -1, 12, -2, 0, 7, -4, 4],
  [0, 0, 1, 2, 22, 3, -4, 22, -4, -3],
  [1, 0, -1, -1, 17, -4, -2, 23, -4, 6],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    samplePairs(KEY, 100, 15, 5)
      .flatMap((c) =>
        span(-6, 6).flatMap((p) =>
          span(-6, 6).flatMap((q) =>
            [
              [0, 0],
              [0, 1],
              [1, 0],
            ].map(([br, at]): Args => [br!, at!, ...c, p, q]),
          ),
        ),
      )
      .filter((a) => !bad(...a)),
  ));

/** 미지수 a 를 넣은 첫 원의 글 */
function firstText(br: number, at: number, A1: number, B1: number, C1: number) {
  if (br) return `x^{2}+y^{2}${sgn(A1, "x")}${sgn(B1, "y")}+a=0`;
  return at
    ? `x^{2}+y^{2}${sgn(A1, "x")}+ay${sgn(C1, "")}=0`
    : `x^{2}+y^{2}+ax${sgn(B1, "y")}${sgn(C1, "")}=0`;
}

export const chordPoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "공통현이 지나는 점으로 계수 구하기",
  ability: "calculation",
  plan: "두 원의 방정식을 변끼리 빼어 공통현의 방정식을 미지수 a 가 든 일차방정식으로 쓴다. 주어진 점의 좌표를 넣어 a 에 대한 일차방정식을 푼다.",
  why: "두 원의 교점을 지나는 직선은 두 식의 차이다 — 주어진 점은 두 원 위의 점이 아니므로 원의 방정식이 아니라 그 차인 직선의 방정식에 넣어야 한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "빼기",
  prompt: [
    "두 원 $@$, $@$의 공통현이 점 $@$를 지날 때, 상수 $a$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 5 ~ 30 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 점은 -6 ~ 6 의 정수 좌표로 공통현 위에 있고 두 원 위에는 없다 · 계수 30 이하",
    when: "상수항을 더해 뺀 값 · 점을 원의 방정식에 넣은 값 · 점의 부호를 바꿔 넣은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 식 빼기 · 점 넣기 · 일차방정식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 8).join("|"),
    same: (...a) => {
      const [, , h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 8,
    audit(...a) {
      const [br, at, h1, k1, R1, h2, k2, R2, p, q] = a;
      const s = solve(...a);
      const [A1, B1, C1] = general(h1, k1, R1);
      const [A2, B2, C2] = general(h2, k2, R2);
      const got = byText(
        firstText(br, at, A1, B1, C1),
        `x^{2}+y^{2}${tail(A2, B2, C2)}=0`,
        pt(p, q),
      );
      return got.value !== s.answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(두 식을 빼면 공통현)을 빼면 점을 한 원의 방정식에 넣는다
    drop: (...a) => `$${ft(solve(...a).slips[1]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, at, , , , , , , p, q] = g;
    const s = solve(...g);
    const first = firstText(br, at, s.A1, s.B1, s.C1);
    const second = `x^{2}+y^{2}${tail(s.A2, s.B2, s.C2)}=0`;
    // 미지수가 든 공통현의 글
    const dx = s.A1 - s.A2;
    const dy = s.B1 - s.B2;
    const dc = s.C1 - s.C2;
    const lineA = br
      ? `${sgn(dx, "x").replace(/^\+/, "")}${sgn(dy, "y")}+a${sgn(-s.C2, "")}=0`
      : at
        ? `${sgn(dx, "x").replace(/^\+/, "")}+(a${sgn(-s.B2, "")})y${sgn(dc, "")}=0`
        : `(a${sgn(-s.A2, "")})x${sgn(dy, "y")}${sgn(dc, "")}=0`;
    const putText = br
      ? `${ft(dx * p + dy * q - s.C2)}+a=0`
      : at
        ? `${sgn(dx * p, "").replace(/^\+/, "") || "0"}+${q === 1 ? "" : q === -1 ? "-" : q}(a${sgn(-s.B2, "")})${sgn(dc, "")}=0`
        : `${p === 1 ? "" : p === -1 ? "-" : p}(a${sgn(-s.A2, "")})${sgn(dy * q, "")}${sgn(dc, "")}=0`;
    const line = `${sgn(dx, "x").replace(/^\+/, "")}${sgn(dy, "y")}${sgn(dc, "")}=0`;
    return scrub({
      branch: BRANCH[br]!,
      form: 0,
      slots: [first, second, pt(p, q)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 원의 교점은 두 방정식을 모두 만족시키므로 두 식을 변끼리 뺀 식도 만족시킨다. 두 식을 변끼리 빼면 공통현의 방정식은 $${lineA}$이다.`,
        `이 직선이 점 $${pt(p, q)}$를 지나므로 $x=${p}$, $y=${q}$를 넣으면 $${putText}$이다.`,
        `따라서 $a=${ft(s.answer)}$이고, 공통현의 방정식은 $${line}$이다.`,
      ],
    });
  },
  check([c1, c2, P0]) {
    const got = byText(String(c1), String(c2), String(P0));
    // 사실: 공통현의 방정식(좌변)
    return res(num(got.value), [E(`(${got.dx})x+(${got.dy})y+(${got.dc})`)]);
  },
});

/** 인쇄된 두 원과 점으로(저작 쪽 셈을 부르지 않는다): 두 식의 차에 점을 넣어 a 에 대한 일차방정식 */
function byText(c1: string, c2: string, point: string) {
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(point.replace(/\\left|\\right/g, ""));
  need(!!m, "점을 읽을 수 없습니다.");
  const [p, q] = [Number(m![1]), Number(m![2])];
  const side = (t: string) => {
    const [l, r = "0"] = t.split("=");
    return minus(E(l!), E(r));
  };
  const D = minus(side(c1), side(c2));
  need(
    int(coef(coef(D, "x", 2), "y", 0)) === 0 &&
      int(coef(coef(D, "y", 2), "x", 0)) === 0,
    "이차항이 남습니다.",
  );
  const at = put(put(D, "x", p), "y", q);
  const [lin, con] = [int(coef(at, "a", 1)), int(coef(at, "a", 0))];
  need(lin !== 0, "a 가 지워집니다.");
  const value = -con / lin;
  need(Number.isInteger(value), "정수가 아닙니다.");
  const Da = put(D, "a", value);
  const dx = int(coef(coef(Da, "x", 1), "y", 0));
  const dy = int(coef(coef(Da, "y", 1), "x", 0));
  const dc = int(put(put(Da, "x", 0), "y", 0));
  return { value, dx, dy, dc };
}
