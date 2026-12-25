/**
 * 10-4 일반형에서 중심과 반지름 (기본 · 객관식 · 그림 없음). 설계 §3 · 묶음 V.
 *
 * 판단 하나: x²+y²+Ax+By+C=0 을 x, y 마다 완전제곱식으로 묶어 (x−a)²+(y−b)²=r² 로 — 중심 (−A/2, −B/2) · r² = a²+b²−C.
 * 묻는 것: 중심 (a, b) · 반지름 r 일 때 a+b+r.
 * 핵심 실수(`SLIP` — 실수대로 끝까지 셈한 값이 보기): ① 중심의 부호를 바꿈 ② 반지름 대신 우변 r² ③ 중심을 계수의 부호만 바꾼
 * (−A, −B) ④ 지름을 더함. 넷 모두 정답과 다르고 서로 다른 조건만 싣는다(`test`).
 * 같은 원 열쇠는 차시 전체(10-1 · 10-2 · 10-3)와 함께 본다: (|a|, |b|, r²) — 총괄 ⑽.
 * 검산은 인쇄된 원의 글을 다시 읽어 중심과 r² 을 정확한 유리수로 구하고, r 이 유리수인지 본다.
 */
import { n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  SLIP,
  circleKey,
  ft,
  general,
  pick,
  pt,
  qroot,
  readCircle,
  scrub,
  span,
  standard,
  tail,
} from "./kit";

const KEY = "general-form-center-radius";
type Args = [h: number, k: number, r: number, pos: number];
const BRANCH = ["중심이 축 위에 있지 않음", "중심이 축 위"] as const;

/**
 * 핵심 실수의 후보(이름 · 실수대로 끝까지 셈한 값 · 까닭). 일반형의 계수 A, B, C 에서 다시 셈한다 — `audit` 이 같은 계수로
 * 따로 다시 셈해 견준다. 앞의 것을 먼저 쓴다.
 */
function slips(A: number, B: number, C: number) {
  const h = -A / 2;
  const k = -B / 2;
  const r = Math.sqrt(h * h + k * k - C);
  const [sh, sk] = SLIP.centerSign(h, k);
  const [nh, nk] = SLIP.noHalf(h, k);
  return [
    {
      v: sh + sk + r,
      why: `중심의 좌표를 부호를 바꾸어 $${pt(sh, sk)}$로 읽었다.`,
    },
    {
      v: h + k + SLIP.squareAsRadius(r),
      why: `반지름의 길이 대신 우변의 $${ft(r * r)}$을 더했다.`,
    },
    {
      v: nh + nk + r,
      why: `중심의 좌표를 $x$, $y$의 계수의 부호만 바꾼 $${pt(nh, nk)}$로 보았다.`,
    },
    {
      v: h + k + SLIP.diameter(r),
      why: `반지름의 길이 대신 지름의 길이 $${ft(2 * r)}$를 더했다.`,
    },
    {
      v: -nh - nk + r,
      why: `중심의 좌표를 $x$, $y$의 계수 그대로 $${pt(-nh, -nk)}$로 보았다.`,
    },
    {
      v: h - k + r,
      why: `중심의 $y$좌표만 부호를 바꾸어 $${pt(h, -k)}$로 읽었다.`,
    },
    {
      v: -h + k + r,
      why: `중심의 $x$좌표만 부호를 바꾸어 $${pt(-h, k)}$로 읽었다.`,
    },
  ];
}

/** 정답보다 작은 오답이 pos 개(정답이 pos+1 번째 보기)가 되게 후보에서 앞의 것부터 고른다 */
function chosen(answer: number, list: ReturnType<typeof slips>, pos: number) {
  const seen = new Set([answer]);
  const uniq = list.filter((w) => !seen.has(w.v) && (seen.add(w.v), true));
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  return low.length === pos && high.length === 4 - pos
    ? [...low, ...high]
    : undefined;
}

function solve(...[h, k, r, pos]: Args) {
  const [A, B, C] = general(h, k, r * r);
  const answer = h + k + r;
  const wrongs = chosen(answer, slips(A, B, C), pos);
  return { A, B, C, answer, wrongs };
}

function bad(...a: Args): string | false {
  const [h, k] = a;
  const s = solve(...a);
  if (!h && !k) return "중심이 원점";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 핵심 실수 넷이 없다";
  return false;
}

/** 정답의 자리(pos)가 차례로 돌게 늘어놓는다 — 고르는 쪽이 앞에서부터 쓰므로 ④ · ⑤ 가 빠지지 않게(⑤ 부터) */
function byPlace(list: Args[]): Args[] {
  // 정답의 부호도 함께 돌린다(총괄 ⑾ — 답이 모두 같은 부호인 유형을 싣지 않는다)
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [true, false].map((neg) =>
      list.filter((a) => a[3] === p && a[0] + a[1] + a[2] < 0 === neg),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= byPlace(
    pick(
      span(-5, 5).flatMap((h) =>
        span(-5, 5).flatMap((k) =>
          span(2, 6).flatMap((r) =>
            span(0, 4)
              .map((pos): Args => [h, k, r, pos])
              .filter((a) => !bad(...a)),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

export const generalCenter = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "일반형에서 원의 중심과 반지름",
  ability: "calculation",
  plan: "x 의 항끼리, y 의 항끼리 묶어 완전제곱식을 만들고 양변에 같은 수를 더해 (x−a)²+(y−b)²=r² 꼴로 바꾼다.",
  why: "완전제곱식을 만들 때 더한 수를 우변에도 더해야 하고, 중심은 괄호 안의 수의 부호를 바꾼 것 · 반지름은 우변의 제곱근이다.",
  concepts: [2],
  pre: [],
  bundle: "V",
  prompt: [
    `원 $x^{2}+y^{2}@=0$의 중심의 좌표를 $(a, b)$, 반지름의 길이를 $r$라 할 때, $a+b+r$의 값은?`,
  ],
  args: [],
  more: {
    domain:
      "중심의 두 좌표는 -5 ~ 5 의 정수(원점 제외), 반지름은 2 ~ 6 의 정수 — 일반형의 계수가 모두 정수",
    when: "핵심 실수 넷의 값이 정답과도, 서로도 다르고, 정답보다 작은 것이 pos 개다(정답의 자리를 고르게).",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 두 번",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => `${solve(...a).answer}`,
    same: (h, k, r) => [circleKey(h, k, r * r)],
    count: 8,
    audit(...a) {
      const s = solve(...a);
      // 다른 길: 계수에서 바로 — 중심 (−A/2, −B/2) · r² = (A²+B²−4C)/4
      const r2 = (s.A * s.A + s.B * s.B - 4 * s.C) / 4;
      if (-s.A / 2 + -s.B / 2 + Math.sqrt(r2) !== s.answer)
        return "정답을 다른 길로 구한 값과 다르다";
      // 오답마다 까닭대로 다시 셈한다(중심 (p, q) · 더한 길이를 까닭의 글에서 읽지 않고 계수로)
      const redo = new Map<string, number>([
        ["$y$좌표만", -s.A / 2 + s.B / 2 + Math.sqrt(r2)],
        ["$x$좌표만", s.A / 2 - s.B / 2 + Math.sqrt(r2)],
        ["부호를 바꾸어", s.A / 2 + s.B / 2 + Math.sqrt(r2)],
        ["우변의", -s.A / 2 - s.B / 2 + r2],
        ["부호만 바꾼", -s.A - s.B + Math.sqrt(r2)],
        ["지름의", -s.A / 2 - s.B / 2 + 2 * Math.sqrt(r2)],
        ["계수 그대로", s.A + s.B + Math.sqrt(r2)],
      ]);
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || hit[1] !== w.v)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, r] = a;
    const s = solve(...a);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const slot = tail(s.A, s.B, s.C);
    return scrub({
      branch: BRANCH[h && k ? 0 : 1],
      slots: [slot],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        `$x^{2}+y^{2}${slot}=0$을 $x$의 항, $y$의 항끼리 묶어 완전제곱식으로 나타내면 $${standard(h, k, r * r)}$이다.`,
        `중심의 좌표는 $${pt(h, k)}$, 반지름의 길이는 $\\sqrt{${ft(r * r)}}=${ft(r)}$이다.`,
        `따라서 $a+b+r=${[h, k, r]
          .filter((v) => v)
          .map((v, i) => (i && v < 0 ? `(${ft(v)})` : ft(v)))
          .join("+")}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([slot]) {
    const { a, b, r2 } = readCircle(`x^{2}+y^{2}${slot}`);
    // 계수가 짝수인 원만 낸다 — 중심과 반지름이 정수가 아니면 인쇄된 원이 아니다(변조)
    need(
      a.d === BigInt(1) && b.d === BigInt(1),
      "중심의 좌표가 정수가 아닙니다.",
    );
    const r = qroot(r2);
    need(r.d === BigInt(1), "반지름이 정수가 아닙니다.");
    const v = a.add(b).add(r);
    return res(n(Number(v.n), Number(v.d)));
  },
});
