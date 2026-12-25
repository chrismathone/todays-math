/**
 * 13-1 두 원의 공통현의 방정식 (기본 · 객관식 · 그림 없음). 설계 §3 · 묶음 «빼기».
 *
 * 판단: 두 원의 교점은 두 방정식을 모두 만족시킨다 → 이차항의 계수를 1 로 맞춘 두 식을 변끼리 빼면 이차항이 지워진 직선 → 공통현의 방정식
 * → y = mx + n 꼴로 풀어 m + n.
 * 갈래: 두 원 모두 일반형 / 둘째 원은 표준형 / 둘째 원은 이차항의 계수가 2(총괄: 해마다 나오는 실수라 셋쯤).
 * 오답(끝까지 셈한 값): y 에 대해 풀며 x 항의 부호를 그대로 · 상수항의 부호를 그대로 · 두 식을 뺄 때 상수항은 더함(①) ·
 * 두 중심을 지나는 직선으로 착각 · (표준형) 전개하며 우변을 더함 · (계수 2) 나누지 않고 뺌(②).
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:` — 13-1 · 13-5 · 13-8 이 함께 쓴다(총괄 8).
 */
import { E, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  ft,
  general,
  pairKey,
  pick,
  poly,
  readEq,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
  meetTwice,
} from "./kit";

const KEY = "common-chord-line";
/** 꼴(0 일반형 둘 · 1 둘째는 표준형 · 2 둘째는 이차항의 계수 2) · 두 원의 중심과 반지름의 제곱 · 정답보다 작은 보기의 수 */
type Args = [
  form: number,
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
  pos: number,
  /** 1 이면 부호만 반대인 두 오답(x 항 · 상수항의 부호) 가운데 상수항 쪽을 빼고 다른 실수의 값을 쓴다(검토 HC20113a 다) */
  noPair?: number,
];
const BRANCH = [
  "두 원 모두 일반형",
  "한 원은 표준형",
  "한 원은 이차항의 계수가 2",
] as const;

type Cand = { v: number; why: string };
/** ax + by + c = 0 을 y = mx + n 으로 푼 m + n(b = 0 이면 없음) */
const mn = (a: number, b: number, c: number) =>
  b === 0 ? NaN : -a / b - c / b;

function solve(...[form, h1, k1, R1, h2, k2, R2, pos, noPair]: Args) {
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  const [a, b, c] = [A1 - A2, B1 - B2, C1 - C2];
  const m = -a / b;
  const n = -c / b;
  const answer = m + n;
  const cands: Cand[] = [
    {
      v: -m + n,
      why: "공통현의 방정식을 $y$에 대해 풀 때 $x$의 항을 옮기며 부호를 바꾸지 않았다.",
    },
    {
      v: m - n,
      why: "공통현의 방정식을 $y$에 대해 풀 때 상수항을 옮기며 부호를 바꾸지 않았다.",
    },
    { v: mn(a, b, C1 + C2), why: "두 식을 변끼리 뺄 때 상수항은 더했다." },
  ];
  if (h1 !== h2) {
    const s = (k2 - k1) / (h2 - h1);
    cands.push({
      v: s + (k1 - s * h1),
      why: "두 원의 중심을 지나는 직선의 기울기와 $y$절편을 더했다.",
    });
  }
  if (form === 1)
    cands.push({
      v: mn(a, b, C1 - (h2 * h2 + k2 * k2 + R2)),
      why: `표준형인 원을 전개할 때 우변의 $${R2}$를 옮기지 않고 상수항에 더했다.`,
    });
  if (form === 2)
    cands.push({
      v: mn(A1 - 2 * A2, B1 - 2 * B2, C1 - 2 * C2),
      why: "이차항의 계수가 $2$인 원의 양변을 $2$로 나누지 않고 일차항과 상수항을 그대로 뺐다.",
    });
  const seen = new Set([answer]);
  if (noPair) cands.splice(1, 1);
  const uniq = cands.filter(
    (w) => Number.isFinite(w.v) && !seen.has(w.v) && (seen.add(w.v), true),
  );
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  const wrongs =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  const constAdd = mn(a, b, C1 + C2);
  return { a, b, c, m, n, answer, wrongs, A2, B2, C2, constAdd };
}

const isDen = (v: number) => Number.isInteger(v);

function bad(...g: Args): string | false {
  const [form, h1, k1, R1, h2, k2, R2] = g;
  if (h1 === h2 && k1 === k2) return "중심이 같음";
  if (!meetTwice(h1, k1, R1, h2, k2, R2)) return "두 점에서 만나지 않음";
  if (usedBefore(h1, k1, R1) || usedBefore(h2, k2, R2))
    return "앞 차시가 쓴 원";
  const s = solve(...g);
  if (s.b === 0) return "공통현이 y축에 평행";
  if (!Number.isInteger(s.m) || !Number.isInteger(s.n))
    return "기울기 · 절편이 정수가 아님";
  if (s.answer === 0) return "답이 0";
  // 검토 HC20113a 가: 두 식을 뺄 때 상수항을 더해도(둘째 원의 상수항이 0) 정답이 되는 조건
  if (s.constAdd === s.answer) return "상수항을 더해도 정답";
  const [A1, B1, C1] = general(h1, k1, R1);
  if ([A1, B1, C1, s.A2, s.B2, s.C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (form === 1 && h2 === 0 && k2 === 0) return "표준형이 x²+y²=r² 꼴";
  const printed = [
    A1,
    B1,
    C1,
    ...(form === 1
      ? [h2, k2, R2]
      : [s.A2, s.B2, s.C2].map((v) => v * (form === 2 ? 2 : 1))),
  ];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  if (!s.wrongs.every((w) => isDen(w.v)))
    return "보기가 정수가 아님(정답은 늘 정수 — 분수 보기는 풀지 않고 지워진다)";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((pos) =>
    [0, 1, 2].map((f) => list.filter((a) => a[7] === pos && a[0] === f)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 검토(HC20113a)를 지난 조건. 1(상수항을 더해도 정답 → 우변 15) · 5 · 8(부호만 반대인 오답 쌍 → 쌍이 없는 새 수) · 6(쌍을 뺌) 을 바꿨다. 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [0, -3, 0, 13, -1, -1, 18, 4],
  [1, 1, 3, 6, -2, 4, 8, 3, 1],
  [2, 1, 4, 11, 3, 3, 10, 2, 1],
  [0, -3, -4, 6, -1, -3, 13, 0],
  [1, -3, 2, 12, -4, 1, 8, 1, 1],
  [2, 1, -3, 26, 4, -2, 8, 4],
  [0, 1, -1, 19, 4, 0, 17, 2],
  [1, -3, 3, 6, -1, 4, 15, 1, 1],
  [2, 0, 0, 24, -1, 1, 18, 3],
  [0, 1, -2, 14, 4, -3, 8, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(-4, 4).flatMap((h1) =>
        span(-4, 4).flatMap((k1) =>
          span(2, 30).flatMap((R1) =>
            span(-4, 4).flatMap((h2) =>
              span(-4, 4).flatMap((k2) =>
                [5, 8, 9, 10, 13, 16, 17, 18, 20, 25].flatMap((R2) => {
                  // 값싼 거름(아래 solve 의 거름과 같은 뜻): 공통현의 y 의 계수 2(k2 − k1) ≠ 0 · 기울기와 y절편이 정수
                  const yb = 2 * (k2 - k1);
                  const xa = 2 * (h2 - h1);
                  const zc = h1 * h1 + k1 * k1 - R1 - (h2 * h2 + k2 * k2 - R2);
                  if (yb === 0 || xa % yb !== 0 || zc % yb !== 0) return [];
                  const base: Args = [0, h1, k1, R1, h2, k2, R2, 0];
                  const s = solve(...base);
                  if (
                    s.b === 0 ||
                    !Number.isInteger(s.m) ||
                    !Number.isInteger(s.n)
                  )
                    return [];
                  if (!meetTwice(h1, k1, R1, h2, k2, R2)) return [];
                  return [base];
                }),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:base`,
      4000,
    )
      .flatMap((a) =>
        [0, 1, 2].flatMap((form) =>
          span(0, 4).map((pos): Args => [
            form,
            ...(a.slice(1, 7) as [
              number,
              number,
              number,
              number,
              number,
              number,
            ]),
            pos,
          ]),
        ),
      )
      .filter((a) => !bad(...a)),
  ));

const circleText = (h: number, k: number, R: number, lead = 1) => {
  const [A, B, C] = general(h, k, R).map((v) => v * lead) as [
    number,
    number,
    number,
  ];
  return `${lead === 1 ? "" : lead}x^{2}+${lead === 1 ? "" : lead}y^{2}${tail(A, B, C)}=0`;
};

export const commonChord = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "두 원의 공통현의 방정식",
  ability: "calculation",
  plan: "이차항의 계수를 1 로 맞춘 두 원의 방정식을 변끼리 빼어 이차항을 지운다. 남은 일차방정식이 두 교점을 지나는 직선, 곧 공통현의 방정식이다. y 에 대해 풀어 기울기와 y절편을 읽는다.",
  why: "두 원의 교점은 두 방정식을 모두 만족시키므로 두 식의 차도 만족시킨다 — 이차항의 계수가 같으면 그 차는 일차식이라 두 교점을 지나는 직선이 된다.",
  concepts: [1, 2],
  pre: [],
  bundle: "빼기",
  prompt: [
    "두 원 $@$, $@$의 공통현의 방정식을 $y=mx+n$이라 할 때, $m+n$의 값은? (단, $m$, $n$은 상수이다.)",
  ],
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 첫 원의 반지름의 제곱 2 ~ 30 · 둘째 원 5 ~ 25 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 공통현의 기울기와 y절편이 정수 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "오답 넷(설명대로 끝까지 셈한 값)이 서로 다르고 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "이차항의 계수 맞추기 · 두 식 빼기 · y 에 대해 풀기",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 7).join("|"),
    same: (...a) => {
      const [, h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 10,
    audit(...a) {
      const [form, h1, k1, R1, h2, k2, R2] = a;
      const s = solve(...a);
      const c1 = readEq(circleText(h1, k1, R1));
      const second =
        form === 1
          ? `${standard(h2, k2, R2)}`
          : circleText(h2, k2, R2, form === 2 ? 2 : 1);
      const c2 = readEq(second);
      const got = byText(circleText(h1, k1, R1), second);
      if (got.value !== s.answer) return "다시 셈한 값과 다르다";
      const [a0, b0, cc] = [c1.A - c2.A, c1.B - c2.B, c1.C - c2.C];
      const [m, n] = [-a0 / b0, -cc / b0];
      const redo = new Map<string, number>([
        ["$x$의 항을 옮기며", -m + n],
        ["상수항을 옮기며", m - n],
        ["상수항은 더했다", mn(a0, b0, c1.C + c2.C)],
        [
          "중심을 지나는 직선",
          (c2.k - c1.k) / (c2.h - c1.h) +
            (c1.k - ((c2.k - c1.k) / (c2.h - c1.h)) * c1.h),
        ],
        ["상수항에 더했다", mn(a0, b0, c1.C - (c2.h ** 2 + c2.k ** 2 + c2.r2))],
        [
          "그대로 뺐다",
          mn(
            c1.A - c2.A * c2.lead,
            c1.B - c2.B * c2.lead,
            c1.C - c2.C * c2.lead,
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
    // 묶음의 바탕(두 식을 빼면 공통현)을 빼면 두 중심을 지나는 직선으로 본 값, 없으면 상수항을 더한 값
    drop: (...a) => {
      const s = solve(...a);
      const w =
        s.wrongs!.find((x) => x.why.includes("중심을 지나는")) ??
        s.wrongs!.find((x) => x.why.includes("더했다"))!;
      return `$${ft(w.v)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, h1, k1, R1, h2, k2, R2] = g;
    const s = solve(...g);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const first = circleText(h1, k1, R1);
    const second =
      form === 1
        ? standard(h2, k2, R2)
        : circleText(h2, k2, R2, form === 2 ? 2 : 1);
    const unit = circleText(h2, k2, R2);
    const pre =
      form === 1
        ? [`둘째 원의 방정식을 전개하면 $${unit}$이다.`]
        : form === 2
          ? [`둘째 원의 방정식의 양변을 $2$로 나누면 $${unit}$이다.`]
          : [];
    const line = `${poly([
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    return scrub({
      branch: BRANCH[form]!,
      form: 0,
      slots: [first, second],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        ...pre,
        `두 원의 교점은 두 방정식을 모두 만족시키므로 두 식을 변끼리 뺀 식도 만족시킨다. $${first.replace("=0", "")}$에서 $${unit.replace("=0", "")}$를 빼면 $${line}$이고, 이 직선이 두 교점을 지나는 직선, 곧 공통현이다.`,
        `$y$에 대해 풀면 $y=${poly([
          [s.m, "x"],
          [s.n, ""],
        ])}$이므로 $m=${ft(s.m)}$, $n=${ft(s.n)}$이다.`,
        `따라서 $m+n=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([c1, c2]) {
    const got = byText(String(c1), String(c2));
    // 사실: 두 식의 차(공통현의 방정식의 좌변)
    return res(num(got.value), [E(`(${got.a})x+(${got.b})y+(${got.c})`)]);
  },
});

/** 인쇄된 두 원으로(저작 쪽 셈을 부르지 않는다): x² 의 계수로 나눈 두 식의 차 → y = mx + n */
function byText(c1: string, c2: string) {
  const [p, q] = [readEq(c1), readEq(c2)];
  const [a, b, c] = [p.A - q.A, p.B - q.B, p.C - q.C];
  need(b !== 0, "공통현이 y축에 평행합니다.");
  const value = -a / b - c / b;
  need(Number.isInteger(value), "정수가 아닙니다.");
  return { a, b, c, value };
}
