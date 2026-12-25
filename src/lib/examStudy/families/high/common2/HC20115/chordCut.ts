/**
 * 15-5 원이 직선에서 잘라 낸 현의 길이 (응용 · 객관식 · 그림 없음). 설계 §3 · 묶음 «현».
 *
 * 판단: 원의 중심과 반지름 → 중심과 직선 사이의 거리 d → 중심에서 현에 내린 수선이 현을 이등분하므로 (현의 절반)² = r² − d² → 길이 2√(r² − d²).
 * 갈래: 길이를 물음(정수 · 근호가 섞인다) / 길이에 근호가 들어 길이의 제곱을 묻는다.
 * 오답(끝까지 셈한 값): 2 배를 빠뜨림(④) · 거리에서 √(a² + b²) 로 나누지 않음(①) · r² 에 d² 을 더함 · 현을 지름으로 봄 ·
 * 중심의 부호를 반대로 · (제곱을 물을 때) 2 를 제곱하지 않음. 지름보다 긴 보기는 하나까지(현은 지름보다 길 수 없어 풀지 않고 지워진다).
 * 같은 문항 열쇠: 반지름 · 거리 · 현의 절반이 이루는 직각삼각형 `triangleKey(r², d²)` — 15-6 · 15-11 과 함께 쓴다(총괄 HC20115 지시 4).
 * HC20113 의 공통현 문항이 쓴 삼각형은 다시 쓰지 않고(`chordBefore`), 3 : 4 : 5 와 닮은 삼각형은 쓰지 않는다.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  chordBefore,
  distText,
  ft,
  general,
  lineText,
  pick,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  triangleKey,
  usedBefore,
} from "./kit";

const KEY = "circle-line-chord-length";
/** 갈래(0 길이 · 1 길이의 제곱) · 원 · 직선 ax + by + c = 0 · 정답보다 작은 보기의 수 */
type Args = [
  br: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
  pos: number,
  alt: number,
];
const BRANCH = ["길이를 물음", "길이의 제곱을 물음"] as const;

type Cand = { v: number; why: string };
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const isInt = (v: number) => Number.isFinite(v) && close(v, Math.round(v));
const len = (sq: number) => (sq > 1e-9 ? 2 * Math.sqrt(sq) : NaN);

/** 원(중심 · 반지름의 제곱)과 직선으로 거리 · 길이 · 오답 */
function core(
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
  br: number,
) {
  const s = a * a + b * b;
  const n1 = a * h + b * k + c;
  const d2 = (n1 * n1) / s;
  const half2 = R - d2;
  const L2 = 4 * half2;
  const answer = br ? L2 : Math.sqrt(L2);
  const asLen = (v: number) => (br ? v * v : v);
  const nf = -a * h - b * k + c;
  const cands: Cand[] = [
    {
      v: asLen(len(half2) / 2),
      why: "중심에서 현에 내린 수선으로 구한 현의 절반을 두 배 하지 않았다.",
    },
    {
      v: asLen(len(R - n1 * n1)),
      why: `점과 직선 사이의 거리를 구할 때 $${rootText(s)}$로 나누지 않았다.`,
    },
    {
      v: asLen(len(R + d2)),
      why: "반지름의 제곱에서 거리의 제곱을 빼지 않고 더했다.",
    },
    { v: asLen(len(R)), why: "현을 원의 지름으로 보았다." },
    {
      v: asLen(len(d2)),
      why: "중심과 직선 사이의 거리를 현의 절반으로 보았다.",
    },
    {
      v: asLen(len(R - (nf * nf) / s)),
      why: "원의 중심의 좌표의 부호를 반대로 읽어 거리를 구했다.",
    },
  ];
  if (br)
    cands.push({
      v: 2 * half2,
      why: "길이를 제곱할 때 앞의 $2$를 제곱하지 않았다.",
    });
  return { s, n1, d2, half2, L2, answer, cands, diam2: 4 * R };
}

/** 보기의 글: 제곱을 물으면 정수, 길이를 물으면 2√k 꼴까지 */
const optText = (br: number, v: number) =>
  br ? ft(v) : rootText(Math.round(v * v));

/**
 * 다른 보기의 2 배(제곱을 물으면 2 배나 4 배)인 보기가 하나뿐이고 그것이 정답인 꼴 — 풀지 않고 고르는 실마리(첫 검토 39 ~ 46 ·
 * 재검토 6: 제곱에서 «앞의 2 를 제곱하지 않음»은 2 배 꼴로 드러난다)
 */
export const doubleClue = (br: number, answer: number, others: number[]) => {
  const fs = br ? [2, 4] : [2];
  const vals = [answer, ...others];
  const hits = vals.filter((x) =>
    vals.some((y) => fs.some((f) => close(x, f * y))),
  );
  return hits.length === 1 && close(hits[0]!, answer);
};

function solve(...g: Args) {
  const [br, h, k, R, a, b, c, pos, alt] = g;
  const s0 = core(h, k, R, a, b, c, br);
  // alt = 1 이면 정답의 절반 꼴 오답(«두 배 하지 않음» · 제곱에서 «앞의 2 를 제곱하지 않음»)을 쓰지 않는다
  // (2 배 꼴의 실마리를 유형의 절반 아래로)
  const s = alt
    ? {
        ...s0,
        cands: s0.cands.filter(
          (w) => !w.why.includes("두 배") && !w.why.includes("제곱하지"),
        ),
      }
    : s0;
  const ok = (v: number) => v > 0 && (br ? isInt(v) : isInt(v * v));
  const key = (v: number) => Math.round(v * v * 1e6);
  const seen = new Set([key(s.answer)]);
  const sq = (v: number) => (br ? v : v * v);
  let longer = 0;
  const uniq = s.cands.filter(
    (w) =>
      ok(w.v) &&
      !seen.has(key(w.v)) &&
      (sq(w.v) <= s.diam2 + 1e-9 || longer++ < 1) &&
      (seen.add(key(w.v)), true),
  );
  const low = uniq.filter((w) => w.v < s.answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > s.answer).slice(0, 4 - pos);
  const wrongs =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  return { ...s, wrongs };
}

/** 3 : 4 : 5 와 닮은 직각삼각형(d² : 절반² : r² = 9 : 16 : 25 또는 16 : 9 : 25) */
const like345 = (R: number, d2: number) =>
  close((d2 * 25) / R, 9) || close((d2 * 25) / R, 16);

function bad(...g: Args): string | false {
  const [br, h, k, R, a, b, c] = g;
  if (h === 0 && k === 0) return "중심이 원점";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.s === 1) return "거리에서 나누는 수가 1";
  if (!(s.d2 > 0)) return "직선이 중심을 지남(현이 지름)";
  if (!(s.half2 > 0)) return "두 점에서 만나지 않음";
  if (!isInt(s.L2)) return "길이의 제곱이 정수가 아님";
  const whole = isInt(Math.sqrt(s.L2));
  if (br === 1 && whole) return "길이가 정수라 제곱을 묻지 않는다";
  if (br === 0 && !whole && !isInt(s.half2)) return "절반의 제곱이 정수가 아님";
  if (chordBefore(R, s.d2)) return "HC20113 이 쓴 삼각형";
  if (like345(R, s.d2)) return "3 : 4 : 5 와 닮은 삼각형";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C, a, b, c].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  // 변조: 찍힌 수 하나의 부호를 바꾸거나 1 바꿔도 길이가 같으면 그 수가 답에 쓰이지 않는다(|ah + bk + c| 가 같아지는 꼴)
  const P = [A, B, C, a, b, c];
  for (let i = 0; i < 6; i++)
    for (const f of [
      (v: number) => -v,
      (v: number) => v + 1,
      (v: number) => v - 1,
    ]) {
      const q = [...P];
      q[i] = f(q[i]!);
      if (q[i] === P[i] || (q[3] === 0 && q[4] === 0)) continue;
      const [hh, kk] = [-q[0]! / 2, -q[1]! / 2];
      const t = core(hh, kk, hh * hh + kk * kk - q[2]!, q[3]!, q[4]!, q[5]!, 1);
      if (t.half2 > 0 && close(t.L2, s.L2))
        return "찍힌 수를 바꿔도 길이가 같음";
    }
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  if (
    g[8] === 1 &&
    doubleClue(
      br,
      s.answer,
      s.wrongs.map((w) => w.v),
    )
  )
    return "2 배 꼴의 보기가 정답 하나";
  // 정답이 정수이면 정수 오답이 둘 이상(정답만 정수이면 풀지 않고 고른다)
  if (br === 0 && whole && s.wrongs.filter((w) => isInt(w.v)).length < 2)
    return "정수인 보기가 정답 하나";
  if (
    isInt(s.answer) &&
    [A, B, C, a, b, c].map(Math.abs).includes(Math.round(s.answer))
  )
    return "답이 발문의 수와 같다";
  return false;
}

const DIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [1, 2],
  [2, 1],
  [1, -2],
  [2, -1],
  [1, 3],
  [3, 1],
  [1, -3],
  [3, -1],
  [3, 4],
  [4, 3],
  [3, -4],
  [4, -3],
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    const circles = span(-4, 4).flatMap((h) =>
      span(-4, 4).flatMap((k) => span(2, 30).map((R) => [h, k, R] as const)),
    );
    // 앞 차시가 쓴 원을 먼저 걸러 둔다(대부분이 걸려 고르는 수가 모자란다)
    const fresh = circles.filter(
      ([h, k, R]) => !(h === 0 && k === 0) && !usedBefore(h, k, R),
    );
    for (const [h, k, R] of pick(fresh, `${KEY}:circle`, 160))
      for (const [a, b] of DIRS)
        for (const c of span(-15, 15)) {
          const t = core(h, k, R, a, b, c, 1);
          if (!(t.d2 > 0 && t.half2 > 0 && isInt(t.L2))) continue;
          for (const br of [0, 1])
            for (const pos of [0, 1, 2, 3, 4])
              for (const alt of [0, 1]) {
                const g: Args = [br, h, k, R, a, b, c, pos, alt];
                if (!bad(...g)) list.push(g);
              }
        }
    // 정답의 자리 · 갈래를 번갈아(⑤ 를 먼저)
    // 길이를 묻는 갈래는 정수 길이와 근호 길이를 따로 줄 세운다(정수 길이가 뒤로 밀리지 않게)
    const whole = (a: Args) =>
      isInt(Math.sqrt(core(a[1], a[2], a[3], a[4], a[5], a[6], 1).L2));
    // 2 배 꼴의 실마리가 없는 것(alt 1)과 있을 수 있는 것(alt 0)을 번갈아
    const lanes = [4, 3, 2, 1, 0].flatMap((pos, i) =>
      (["0w", "1", "0r"] as const).map((lane, j) =>
        pick(
          list.filter(
            (a) =>
              a[7] === pos &&
              a[8] === (i + j) % 2 &&
              a[0] === Number(lane[0]) &&
              (lane === "1" || whole(a) === (lane === "0w")),
          ),
          `${KEY}:${pos}|${lane}|${(i + j) % 2}`,
          40,
        ),
      ),
    );
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const chordCut = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "원이 직선에서 잘라 낸 현의 길이",
  ability: "calculation",
  plan: "원의 중심과 반지름을 읽고, 중심과 직선 사이의 거리 d 를 구한다. 중심에서 현에 내린 수선이 현을 이등분함을 써서 (현의 절반)² = r² − d² 로 길이를 구한다.",
  why: "원의 중심에서 현에 내린 수선은 현을 이등분한다 — 반지름 · 거리 · 현의 절반이 직각삼각형을 이루므로 현의 길이는 반지름과 중심에서 직선까지의 거리로 정해진다.",
  concepts: [2, 4],
  pre: [],
  bundle: "현",
  prompt: [
    "원 $@$와 직선 $@$가 만나는 두 점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 할 때, 선분 $\\overline{\\mathrm{AB}}$의 길이는?",
    "원 $@$와 직선 $@$가 만나는 두 점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 할 때, $\\overline{\\mathrm{AB}}^{2}$의 값은?",
  ],
  args: [],
  more: {
    domain:
      "원의 중심은 -4 ~ 4 의 정수 좌표(원점 아님) · 반지름의 제곱 2 ~ 30 · 직선의 방향은 a² + b² 가 1 이 아닌 열넷 · 상수항 -15 ~ 15 · 직선은 중심을 지나지 않고 원과 두 점에서 만남 · 현의 길이의 제곱이 정수 · 계수 30 이하 · 앞 차시가 쓴 원 · HC20113 이 쓴 삼각형 · 3 : 4 : 5 와 닮은 삼각형은 뺀다",
    when: "오답 넷(설명대로 끝까지 셈한 값)이 서로 다르고 정답보다 작은 것이 pos 개다. 지름보다 긴 보기는 하나까지.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 점과 직선 사이의 거리 · 현의 수직이등분 · 피타고라스 정리",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 7).join("|"),
    same: (...a) => {
      const [, h, k, R, aa, bb, c] = a;
      // 한 유형 안에서는 같은 원도 두 번 쓰지 않는다
      return [
        triangleKey(R, core(h, k, R, aa, bb, c, 1).d2),
        `h2f15:chord-circle:${h}|${k}|${R}`,
      ];
    },
    count: 8,
    audit(...a) {
      const [br, h, k, R, aa, bb, c] = a;
      const s = solve(...a);
      const p = readEq(circleText(h, k, R));
      const [l, m, n] = readLine(lineText(aa, bb, c));
      const got = core(p.h, p.k, p.r2, l, m, n, br);
      if (!close(got.answer, s.answer)) return "다시 셈한 값과 다르다";
      for (const w of s.wrongs ?? []) {
        const hit = got.cands.find((x) => x.why === w.why);
        if (!hit || !close(hit.v, w.v))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(현의 수직이등분)을 빼면 두 배를 하지 않은 값, 없으면 지름으로 본 값
    drop: (...a) => {
      const s = solve(...a);
      const w =
        s.wrongs!.find((x) => x.why.includes("두 배")) ??
        s.wrongs!.find((x) => x.why.includes("지름")) ??
        s.wrongs![0]!;
      return `$${optText(a[0], w.v)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, R, a, b, c] = g;
    const s = solve(...g);
    const wrong: Wrong[] = s.wrongs!.map((w) => [
      `$${optText(br, w.v)}$`,
      w.why,
    ]);
    const L = Math.sqrt(s.L2);
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      slots: [circleText(h, k, R), lineText(a, b, c)],
      answer: `$${br ? ft(s.answer) : rootText(Math.round(s.L2))}$`,
      wrong,
      roots: br === 0,
      steps: [
        `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $r=${rootText(R)}$이다.`,
        `중심과 직선 사이의 거리를 $d$라 하면 ${distText(s.n1, s.s, s.d2, ft)}이다. $d^{2}<r^{2}$이므로 원과 직선은 서로 다른 두 점에서 만난다.`,
        `중심에서 현 $\\overline{\\mathrm{AB}}$에 내린 수선은 현을 이등분하므로 현의 길이의 절반을 $m$이라 하면, 피타고라스 정리에 의해 $m^{2}=r^{2}-d^{2}=${R}-${ft(s.d2)}=${ft(s.half2)}$이다.`,
        br
          ? `따라서 $\\overline{\\mathrm{AB}}=2m$이므로 $\\overline{\\mathrm{AB}}^{2}=4m^{2}=4\\times ${ft(s.half2)}=${ft(s.L2)}$이다.`
          : isInt(L)
            ? `따라서 $m=${ft(L / 2)}$이므로 $\\overline{\\mathrm{AB}}=2m=${ft(L)}$이다.`
            : `따라서 $m=${rootText(Math.round(s.half2))}$이므로 $\\overline{\\mathrm{AB}}=2m=${rootText(Math.round(s.L2))}$이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const p = readEq(String(c1));
    const [a, b, c] = readLine(String(c2));
    const got = core(p.h, p.k, p.r2, a, b, c, form);
    need(got.half2 > 0, "원과 직선이 두 점에서 만나지 않습니다.");
    need(isInt(got.L2), "길이의 제곱이 정수가 아닙니다.");
    // 사실: 반지름의 제곱 · r² − d²(현의 길이의 절반의 제곱)
    return res(form ? num(got.answer) : E(rootText(Math.round(got.L2))), [
      eq("r^{2}-d^{2}", num(Math.round(got.L2), 4)),
    ]);
  },
});
