/**
 * 12-9 자취 위의 점과 정점 사이의 거리의 최대 · 최소 (심화중 · 객관식 · 그림 없음). 설계 §3 · 묶음 «제곱의 합 · 차».
 *
 * 판단: PA² + PB² = k → 정리해 2 로 나눔 → 자취는 중심이 AB 의 중점 C 이고 반지름의 제곱이 k/2 − AB²/4 인 원 →
 * 정점 Q 와 C 사이의 거리 d 를 반지름 r 와 견주어 안팎을 가린다 → 밖이면 M = d + r · m = d − r, 안이면 M = r + d · m = r − d →
 * 묻는 것 Mm = |d² − r²|(d · r 가 무리수여도 정수).
 * 갈래: 정점이 원의 밖 / 안 — 셋씩(총괄 답 9). (d², r²) 짝은 HC20110 · HC20111 과 겹치지 않는다.
 * 오답(끝까지 셈한 값): 반지름의 제곱을 k/2 로 · 우변의 k 를 2 로 나누지 않음 · 중심의 부호를 바꿈 ·
 * 자취를 구하지 않고 QA · QB 를 최대 · 최소로(곱이 정수일 때만) · 곱셈 공식을 잘못 써 d² + r².
 * 같은 문항 열쇠: 12-2 와 같은 «두 점 · k» 꼴(`h2f12:sumsq:`) · 자취의 원 · (d², r²) 짝.
 */
import { E, n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { rootText } from "../HC20110/kit";
import {
  P,
  circleKey,
  ft,
  gcd,
  pick,
  poly,
  pt,
  scrub,
  seg,
  span,
  standard,
  usedBefore,
} from "./kit";

const KEY = "locus-point-distance";
/** A(a₁, a₂) · B(b₁, b₂) · 자취의 반지름의 제곱 r² · 정점 Q(q₁, q₂) · 정답보다 작은 보기의 수 */
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  r2: number,
  q1: number,
  q2: number,
  pos: number,
];
const BRANCH = ["정점이 원의 밖", "정점이 원의 안"] as const;

/** HC20110 10-11 · 10-16 의 (d², r²) 짝(HC20111 axisDistance 가 얼린 목록)과 HC20111 11-10 의 여섯 짝 */
const AVOID = new Set(
  (
    "1|10 40|8 10|16 34|16 13|20 29|18 2|4 26|10 5|20 17|9 " +
    "25|9 1|9 25|16 9|16 16|9 4|9 36|25 16|25 49|25 9|25 " +
    "25|4 18|49 40|9 29|49 37|25 10|49"
  ).split(" "),
);

type Cand = { v: number; why: string };

function solve(...[a1, a2, b1, b2, r2, q1, q2, pos]: Args) {
  const cx = (a1 + b1) / 2;
  const cy = (a2 + b2) / 2;
  const L = (b1 - a1) ** 2 + (b2 - a2) ** 2;
  const k = 2 * r2 + L / 2;
  const d2 = (q1 - cx) ** 2 + (q2 - cy) ** 2;
  const out = d2 > r2;
  const answer = Math.abs(d2 - r2);
  const QA2 = (q1 - a1) ** 2 + (q2 - a2) ** 2;
  const QB2 = (q1 - b1) ** 2 + (q2 - b2) ** 2;
  const qab = Math.sqrt(QA2 * QB2);
  const cands: Cand[] = [
    {
      v: Math.abs(d2 - k / 2),
      why: `반지름의 길이의 제곱을 $${k}$의 절반으로 보았다. 곧 $${k}\\div2=${k / 2}$이다.`,
    },
    {
      v: Math.abs(d2 - (r2 + k / 2)),
      why: `정리한 식의 양변을 $2$로 나눌 때 우변의 $${k}$를 나누지 않아 반지름의 길이의 제곱을 $${r2 + k / 2}$로 보았다.`,
    },
    {
      v: Math.abs((q1 + cx) ** 2 + (q2 + cy) ** 2 - r2),
      why: `원의 중심의 두 좌표의 부호를 바꾸어 $${pt(-cx, -cy)}$로 읽었다.`,
    },
    {
      v: d2 + r2,
      why: `$Mm$을 셈할 때 곱셈 공식을 잘못 써 $${seg("CQ")}^{2}$과 반지름의 길이의 제곱을 더했다.`,
    },
  ];
  // QA = QB 이면 두 값을 최댓값과 최솟값으로 볼 수 없다(첫 검토 fix-112a 5)
  if (Number.isInteger(qab) && QA2 !== QB2)
    cands.push({
      v: qab,
      why: `자취를 구하지 않고 $${seg("QA")}$, $${seg("QB")}$를 최댓값과 최솟값으로 보았다. 곧 $${rootText(QA2)}\\times ${rootText(QB2)}=${qab}$이다.`,
    });
  const seen = new Set([answer]);
  const uniq = cands.filter(
    (w) =>
      w.v > 0 &&
      Number.isInteger(w.v) &&
      !seen.has(w.v) &&
      (seen.add(w.v), true),
  );
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  const wrongs =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  return { cx, cy, L, k, d2, out, answer, wrongs };
}

function bad(...a: Args): string | false {
  const [a1, a2, b1, b2, r2, q1, q2] = a;
  if (a1 === b1 && a2 === b2) return "두 점이 같음";
  if ((a1 + b1) % 2 || (a2 + b2) % 2) return "중점이 정수가 아님";
  const s = solve(...a);
  if (s.d2 === 0 || s.d2 === r2) return "정점이 중심 · 원 위";
  if ((q1 === a1 && q2 === a2) || (q1 === b1 && q2 === b2))
    return "정점이 A 또는 B";
  if (AVOID.has(`${s.d2}|${r2}`)) return "앞 차시의 (d², r²) 짝";
  if (usedBefore(s.cx, s.cy, r2)) return "앞 차시가 쓴 원";
  if (s.answer > 60) return "답이 큼";
  if ([...a.slice(0, 4), q1, q2, s.k].map(Math.abs).includes(s.answer))
    return "답이 발문의 수와 같다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  return false;
}

/** 12-2 와 같은 꼴 열쇠(두 점 · k 를 AB² 과 k 의 비로) */
function sumsqKey(L: number, k: number) {
  const g = gcd(L, k);
  return `h2f12:sumsq:2|${L / g}|${k / g}`;
}

function interleave(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((pos) =>
    [true, false].map((out) =>
      list.filter((a) => a[7] === pos && solve(...a).out === out),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 정답의 자리 없이 고른 조건(중점 · 안팎 · 답의 크기만 먼저 본다) — 그 뒤에 자리 다섯을 붙여 끝까지 판정한다 */
const base = () =>
  span(-4, 4).flatMap((a1) =>
    span(-4, 4).flatMap((a2) =>
      [-4, -2, 0, 2, 4].flatMap((dx) =>
        [-4, -2, 0, 2, 4].flatMap((dy) =>
          dx || dy
            ? span(2, 18).flatMap((r2) =>
                span(-5, 5).flatMap((q1) =>
                  span(-5, 5).flatMap((q2) => {
                    const [cx, cy] = [a1 + dx / 2, a2 + dy / 2];
                    const d2 = (q1 - cx) ** 2 + (q2 - cy) ** 2;
                    const ok = d2 > 0 && d2 !== r2 && Math.abs(d2 - r2) <= 60;
                    return ok
                      ? [[a1, a2, a1 + dx, a2 + dy, r2, q1, q2, 0] as Args]
                      : [];
                  }),
                ),
              )
            : [],
        ),
      ),
    ),
  );
/**
 * 첫 검토(fix-112a)를 지난 조건. 검토의 67(QA = QB = √10 — «QA, QB 를 최댓값과 최솟값으로» 가 말이 되지 않는다)은 그 오답을 걷고
 * 중심의 부호를 바꾼 값 2 를 넣었다(보기 2 · 6 · 11 · 16 · 22, 정답 ②).
 */
const REVIEWED: Args[] = [
  [-3, -1, 1, -1, 3, 5, -1, 4],
  [-2, -1, -6, -3, 17, -3, 0, 0],
  [-1, 1, -3, 1, 7, 4, -2, 3],
  [1, -2, 3, -4, 17, 0, -1, 2],
  [-4, -1, -6, 1, 18, -4, -5, 1],
  [3, -2, -1, 0, 11, 2, 1, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(base(), `${KEY}:base`, 6000)
      .flatMap((a) =>
        span(0, 4).map((pos): Args => [
          ...(a.slice(0, 7) as [
            number,
            number,
            number,
            number,
            number,
            number,
            number,
          ]),
          pos,
        ]),
      )
      .filter((a) => !bad(...a)),
  ));

export const locusDistance = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "자취 위의 점과 정점 사이의 거리의 최대 · 최소",
  ability: "reasoning",
  plan: "거리의 제곱의 합을 정리해 점 P 가 그리는 원의 중심과 반지름을 구한다. 정점과 중심 사이의 거리를 반지름과 견주어 정점이 원의 안인지 밖인지 가리고, 최댓값 · 최솟값을 중심까지의 거리와 반지름으로 나타내 곱한다.",
  why: "원 위의 점과 정점 사이의 거리는 중심과 정점을 지나는 직선 위의 두 점에서 가장 크고 작다 — 정점이 밖이면 d ± r, 안이면 r ± d 이다. 그래서 자취(원)를 먼저 구해야 한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "제곱의 합 · 차",
  prompt: [
    `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 $${seg("PA")}^{2}+${seg("PB")}^{2}=@$를 만족시키는 점 $${P("P")}$와 점 $${P("Q")}@$ 사이의 거리의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $Mm$의 값은?`,
  ],
  args: [],
  more: {
    domain:
      "A 는 -5 ~ 5 · B = A + (짝수, 짝수)(-6 ~ 6) · 반지름의 제곱 2 ~ 20 · 정점은 -5 ~ 5 의 격자점(A · B · 중심 · 원 위가 아님) · 정답의 자리 다섯 · 앞 차시의 원과 (d², r²) 짝은 뺀다",
    when: "오답 넷(설명대로 끝까지 셈한 값)이 서로 다른 양의 정수이고 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "제곱의 합의 자취 · 중심까지의 거리 · 안팎 가리기 · 최대 · 최소",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 7).join("|"),
    same: (...a) => {
      const s = solve(...a);
      return [
        sumsqKey(s.L, s.k),
        circleKey(s.cx, s.cy, a[4]),
        `h2f12:dr:${s.d2}|${a[4]}`,
      ];
    },
    count: 6,
    audit(...a) {
      const [a1, a2, b1, b2, , q1, q2] = a;
      const s = solve(...a);
      const got = byText(pt(a1, a2), pt(b1, b2), s.k, pt(q1, q2));
      if (got.value !== s.answer) return "다시 셈한 값과 다르다";
      // 오답을 인쇄된 수로 다시 셈한다
      const R2 = got.r2;
      const redo = new Map<string, number>([
        ["의 절반으로 보았다", Math.abs(got.d2 - s.k / 2)],
        ["나누지 않아", Math.abs(got.d2 - (R2 + s.k / 2))],
        [
          "부호를 바꾸어",
          Math.abs((q1 + got.cx) ** 2 + (q2 + got.cy) ** 2 - R2),
        ],
        ["곱셈 공식", got.d2 + R2],
        [
          "자취를 구하지 않고",
          Math.sqrt(
            ((q1 - a1) ** 2 + (q2 - a2) ** 2) *
              ((q1 - b1) ** 2 + (q2 - b2) ** 2),
          ),
        ],
      ]);
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || Math.abs(hit[1] - w.v) > 1e-9)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(자취를 원으로 정리)을 빼면 QA · QB 를 최대 · 최소로 본 값, 그것이 정수가 아니면 반지름을 k/2 로 본 값
    drop: (...a) => {
      const s = solve(...a);
      const w =
        s.wrongs!.find((x) => x.why.includes("자취를 구하지 않고")) ??
        s.wrongs![0]!;
      return `$${ft(w.v)}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [a1, a2, b1, b2, r2, q1, q2] = a;
    const s = solve(...a);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const raw = `${poly([
      [2, "x^{2}"],
      [2, "y^{2}"],
      [-2 * (a1 + b1), "x"],
      [-2 * (a2 + b2), "y"],
      [a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2, ""],
    ])}=${s.k}`;
    const [d, r] = [rootText(s.d2), rootText(r2)];
    const where = s.out
      ? `$${d}>${r}$이므로 점 $${P("Q")}$는 원의 밖에 있다. 곧 $M=${d}+${r}$, $m=${d}-${r}$이다.`
      : `$${d}<${r}$이므로 점 $${P("Q")}$는 원의 안에 있다. 곧 $M=${r}+${d}$, $m=${r}-${d}$이다.`;
    const last = s.out
      ? `따라서 $Mm=(${d}+${r})(${d}-${r})=${s.d2}-${r2}=${ft(s.answer)}$이다.`
      : `따라서 $Mm=(${r}+${d})(${r}-${d})=${r2}-${s.d2}=${ft(s.answer)}$이다.`;
    return scrub({
      branch: BRANCH[s.out ? 0 : 1]!,
      form: 0,
      slots: [pt(a1, a2), pt(b1, b2), s.k, pt(q1, q2)],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $${seg("PA")}^{2}+${seg("PB")}^{2}=${s.k}$에서 $${raw}$이다.`,
        `양변을 $2$로 나누어 완전제곱식으로 고치면 $${standard(s.cx, s.cy, r2)}$이므로, 점 $${P("P")}$는 중심이 $${P("C")}${pt(s.cx, s.cy)}$이고 반지름의 길이가 $${r}$인 원 위에 있다.`,
        `$${seg("CQ")}^{2}=${s.d2}$이므로 $${seg("CQ")}=${d}$이다. 원 위의 점과 점 $${P("Q")}$ 사이의 거리는 두 점 $${P("C")}$, $${P("Q")}$를 지나는 직선이 원과 만나는 두 점에서 가장 크고 가장 작다.`,
        where,
        last,
      ],
    });
  },
  check([A, B, k, Q]) {
    const got = byText(String(A), String(B), Number(k), String(Q));
    // 사실: 자취의 원(좌변) · 중심까지의 거리의 제곱
    return res(n(got.value), [
      E(`(x-(${got.cx}))^{2}+(y-(${got.cy}))^{2}`),
      { name: `${seg("CQ")}^{2}`, value: n(got.d2) },
    ]);
  },
});

/**
 * 인쇄된 두 점 · k · 정점으로(저작 쪽 셈을 부르지 않는다): 2x² + 2y² − 2(a₁ + b₁)x − … = k 를 2 로 나눈 원의 중심과 반지름,
 * 정점까지의 거리로 M = d + r · m = |d − r| 을 실수로 셈해 곱한다.
 */
function byText(A: string, B: string, k: number, Q: string) {
  const read = (s: string) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  };
  const [p, q, z] = [read(A), read(B), read(Q)];
  const cx = (p[0] + q[0]) / 2;
  const cy = (p[1] + q[1]) / 2;
  const r2 =
    cx * cx + cy * cy - (p[0] ** 2 + p[1] ** 2 + q[0] ** 2 + q[1] ** 2 - k) / 2;
  need(r2 > 0, "원이 아닙니다.");
  const d2 = (z[0] - cx) ** 2 + (z[1] - cy) ** 2;
  need(d2 !== r2, "정점이 원 위에 있습니다.");
  const [d, r] = [Math.sqrt(d2), Math.sqrt(r2)];
  const v = (d + r) * Math.abs(d - r);
  const value = Math.round(v);
  need(Math.abs(v - value) < 1e-9, "정수가 아닙니다.");
  return { cx, cy, r2, d2, value };
}
