import { eulReul, eunNeun } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  carry,
  fail,
  fracTex,
  m,
  mark,
  need,
  poly,
  readAll,
  type Case,
} from "./shared";

/**
 * 067 — 요금을 `s`원씩 올릴 때마다 하루 손님이 `d`명씩 준다. 올린 횟수 `y` 로 총액의 식을 세우고, 해 가운데
 * 문제의 뜻에 맞지 않는 것을 버린다. 객관식 · 단답(M3-129 `fare`)은 «올린 뒤의 요금»을 묻고, 여기는 «올린 금액»과
 * 버린 까닭을 쓰게 한다. 버리는 까닭의 꼴 셋 — 올리지 않은 해 $y=0$(same), 내린 해 $y<0$(less), 조건에 안 맞는 해(more).
 * 수는 객관식 여덟 줄과 겹치지 않는다(시험이 본다).
 */
const PLACES = [
  ["어느 박물관", "관람료", "관람객"],
  ["어느 체육관", "이용료", "이용객"],
  ["어느 미술관", "입장료", "입장객"],
  ["어느 캠핑장", "이용료", "이용객"],
] as const;

type Kind = "same" | "less" | "more";
type Spec = {
  kind: Kind;
  place: number;
  P: number;
  N: number;
  s: number;
  d: number;
  /** less · more — 총액이 바뀐 양 */
  R?: number;
};
const SPECS: readonly Spec[] = [
  { kind: "same", place: 0, P: 2000, N: 150, s: 100, d: 3 }, // y=30 → 3000원
  { kind: "same", place: 1, P: 7000, N: 90, s: 500, d: 3 }, // y=16 → 8000원
  { kind: "less", place: 2, P: 3000, N: 90, s: 100, d: 2, R: 20000 }, // y=−5, 20 → 2000원
  { kind: "more", place: 3, P: 5000, N: 160, s: 200, d: 4, R: 40000 }, // y=5, 10 → 1000원
];
const BRANCH = [
  "총액이 같아 올리지 않은 해를 버림 · 횟수가 크다",
  "총액이 같아 올리지 않은 해를 버림 · 올리는 단위가 크다",
  "총액이 줄어 내린 경우의 해를 버림",
  "총액이 늘고 두 해가 모두 양수라 손님 수로 고름",
];

function story(kind: Kind, fee: string, who: string, R: number) {
  if (kind === "same")
    return `${fee}를 올렸더니 하루 ${fee} 총액이 올리기 전과 같았다.`;
  if (kind === "less")
    return m`${fee}를 올렸더니 하루 ${fee} 총액이 올리기 전보다 $${R}$원 줄었다.`;
  return m`${fee}를 올려서 하루 ${fee} 총액이 올리기 전보다 $${R}$원 늘어나게 하되, 하루 ${who}이 더 많은 쪽으로 정하려고 한다.`;
}
const prompt = ({ kind, place, P, N, s, d, R = 0 }: Spec) => {
  const [where, fee, who] = PLACES[place]!;
  return m`${where}의 ${fee}는 $${P}$원이고, 하루 ${who}은 $${N}$명이다. ${fee}를 $${s}$원씩 올릴 때마다 하루 ${who}이 $${d}$명씩 줄어든다고 한다. ${story(kind, fee, who, R)} ${raisedOf(kind)} 금액을 구하고, 방정식의 해 가운데 답이 아닌 것을 버린 까닭을 설명하시오.`;
};
/** «정하려고 한다»(앞으로 할 일)이면 «올릴», 이미 올린 일이면 «올린» */
function raisedOf(kind: Kind) {
  return kind === "more" ? "올릴" : "올린";
}
const PATTERN =
  /^어느 (\S+)의 (\S+)는 \$(\d+)\$원이고, 하루 \S+은 \$(\d+)\$명이다\. \S+를 \$(\d+)\$원씩 올릴 때마다 하루 \S+이 \$(\d+)\$명씩 줄어든다고 한다\. \S+를 올(렸더니|려서) 하루 \S+ 총액이 올리기 전(과 같았다|보다 \$(\d+)\$원 줄었다|보다 \$(\d+)\$원 늘어나게 하되, 하루 \S+이 더 많은 쪽으로 정하려고 한다)\. 올[린릴] 금액을 구하고, 방정식의 해 가운데 답이 아닌 것을 버린 까닭을 설명하시오\.$/;

function read(content: string): Spec {
  const g = readAll(content, PATTERN);
  const place = PLACES.findIndex(
    ([w, f]) => w === `어느 ${g[0]}` && f === g[1],
  );
  need(place >= 0);
  const [P, N, s, d] = [g[2], g[3], g[4], g[5]].map(Number);
  const kind: Kind = g[7] === "과 같았다" ? "same" : g[8] ? "less" : "more";
  const R = kind === "same" ? undefined : Number(g[8] ?? g[9]);
  const spec: Spec = { kind, place, P, N, s, d, ...(R ? { R } : {}) };
  need(content === prompt(spec));
  return spec;
}

/** 총액의 변화가 Δ 인 식 $sd\,y^{2}-By-\Delta=0$ 의 두 해 */
function roots({ kind, P, N, s, d, R = 0 }: Spec) {
  const g = s * d;
  const B = s * N - d * P;
  const delta = kind === "same" ? 0 : kind === "less" ? -R : R;
  // 정수 해를 대어 본다
  const ys: number[] = [];
  for (let y = -200; y <= 200; y += 1)
    if (g * y * y - B * y + delta === 0) ys.push(y);
  return { g, B, delta, ys };
}

function make(spec: Spec, i: number): Case {
  const { kind, place, P, N, s, d, R = 0 } = spec;
  const [, fee, who] = PLACES[place]!;
  const { g, B, delta, ys } = roots(spec);
  if (ys.length !== 2 || B % g !== 0 || delta % g !== 0) fail();
  const [y1, y2] = ys as [number, number];
  const Y = kind === "same" ? y2 : kind === "less" ? y2 : y1;
  const other = Y === y1 ? y2 : y1;
  if (kind === "same" && y1 !== 0) fail();
  if (kind === "less" && !(y1 < 0 && y2 > 0)) fail();
  if (kind === "more" && !(y1 > 0 && N - d * y2 > 0)) fail();
  if (N - d * Y <= 0) fail();
  const amount = s * Y;
  const raised = raisedOf(kind);
  const rhs =
    kind === "same"
      ? m`${P}\times ${N}`
      : m`${P}\times ${N}${kind === "less" ? "-" : "+"}${R}`;
  const equation = m`(${P}+${s}y)(${N}-${d}y)=${rhs}`;
  const expanded = poly([
    [g, "y^{2}"],
    [-B, "y"],
    [delta, ""],
  ]);
  const monic = poly([
    [1, "y^{2}"],
    [-B / g, "y"],
    [delta / g, ""],
  ]);
  const factored =
    y1 === 0
      ? `y(y-${y2})`
      : `(y${y1 < 0 ? "+" : "-"}${Math.abs(y1)})(y-${y2})`;
  const discard =
    kind === "same"
      ? m`$y=0$이면 ${fee}를 올리지 않은 것이므로 ${fee}를 올렸다는 문제의 뜻에 맞지 않아 $y=${Y}$이다.`
      : kind === "less"
        ? m`$y=${other}$${eunNeun(other)} ${fee}를 내린 경우이므로 ${fee}를 올렸다는 문제의 뜻에 맞지 않아 $y=${Y}$이다.`
        : m`$y=${y1}$이면 하루 ${who}이 $${N - d * y1}$명, $y=${y2}$이면 $${N - d * y2}$명이므로 ${who}이 더 많은 쪽인 $y=${Y}$${eulReul(Y)} 택한다.`;
  const reasonShort =
    kind === "same"
      ? "올리지 않은 경우의 해"
      : kind === "less"
        ? `${fee}를 내린 경우의 해`
        : `${who}이 더 적은 쪽의 해`;
  return {
    parameters: { kind, place, P, N, s, d, R },
    branch: BRANCH[i]!,
    content: prompt(spec),
    answer: m`$${amount}$원`,
    steps: [
      m`${fee}를 $${s}$원씩 $y$번 올린다고 하면 ${fee}는 $(${P}+${s}y)$원, 하루 ${who}은 $(${N}-${d}y)$명이다.`,
      m`하루 ${fee} 총액에 대한 식을 세우면 $${equation}$이다.`,
      m`전개하여 정리하면 $${expanded}=0$, $${monic}=0$, $${factored}=0$이므로 $y=${y1}$ 또는 $y=${y2}$이다.`,
      discard,
      m`따라서 ${raised} 금액은 $${s}\times ${Y}=${amount}$(원)이다.`,
    ],
    methods: [
      mark(
        m`${fee}와 ${who} 수를 $y$로 나타내어 방정식 $${equation}$${eulReul(kind === "same" ? N : R)} 세운다.`,
        m`방정식은 세웠으나 ${fee}나 ${who} 수의 식 하나를 잘못 썼다.`,
        m`${raised} 금액을 $x$원으로 두고 ${who} 수를 $\left(${N}-${fracTex(d, s)}x\right)$명으로 나타내어 방정식을 세워도 된다.`,
        m`${who} 수가 늘어난다고 보아 $(${N}+${d}y)$로 썼다.`,
      ),
      mark(
        m`방정식을 $${factored}=0$으로 풀고, ${reasonShort}를 버린 까닭을 밝혀 $y=${Y}$만 택한 뒤 ${raised} 금액 $${amount}$원을 구한다.`,
        carry(
          kind === "same"
            ? m`방정식의 해는 구했으나 답이 아닌 해를 버린 까닭을 쓰지 않았거나, 양변을 $y$로 나누어 $y=0$을 빠뜨렸다.`
            : m`방정식의 해는 구했으나 답이 아닌 해를 버린 까닭을 쓰지 않았다.`,
        ),
        m`두 해를 모두 문제의 상황에 넣어 ${fee} 총액과 조건을 확인한 뒤 맞는 해를 골라도 된다.`,
        kind === "same"
          ? m`$y=0$을 답으로 두어 올린 금액이 $0$원이라 했거나, 양변을 $y$로 나누어 $y=0$을 빠뜨렸다.`
          : kind === "less"
            ? m`${fee}를 내린 경우의 해도 답으로 남겼다.`
            : m`${who}이 더 적은 쪽인 $y=${y2}$${eulReul(y2)} 골라 ${raised} 금액을 $${s * y2}$원이라 했다.`,
      ),
    ],
  };
}

export const fareRaiseReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-fare-raise-amount",
  grade: "중3",
  section: "이차방정식의 활용",
  directSelectionOnly: true,
  title: "요금을 올리면 손님이 줄 때 총액 조건으로 올린 금액 구하기",
  difficulty: "심화하",
  insight:
    "올린 횟수를 미지수로 두어 요금과 손님 수의 곱으로 총액의 이차방정식을 세우고, 해 가운데 올리지 않았거나 내렸거나 조건에 맞지 않는 것을 문제의 뜻으로 버린다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const spec = read(content);
    const { kind, P, N, s, d, R = 0 } = spec;
    // 올린 횟수 y 를 하나씩 대어 총액이 조건에 맞는지 본다
    const ok: number[] = [];
    for (let y = 1; y * d < N; y += 1) {
      const diff = (P + s * y) * (N - d * y) - P * N;
      if (
        kind === "same"
          ? diff === 0
          : kind === "less"
            ? diff === -R
            : diff === R
      )
        ok.push(y);
    }
    need(ok.length > 0);
    // more 는 손님이 더 많은 쪽(작은 y), 나머지는 하나뿐이어야 한다
    if (kind !== "more") need(ok.length === 1);
    return m`$${s * Math.min(...ok)}$원`;
  },
  methodEvidence(content) {
    const spec = read(content);
    const { kind, P, N, s, d, R = 0 } = spec;
    const { ys } = roots(spec);
    const [y1, y2] = ys as [number, number];
    const rhs =
      kind === "same"
        ? m`${P}\times ${N}`
        : m`${P}\times ${N}${kind === "less" ? "-" : "+"}${R}`;
    return [
      [m`(${P}+${s}y)(${N}-${d}y)=${rhs}`],
      [
        y1 === 0
          ? `y(y-${y2})`
          : `(y${y1 < 0 ? "+" : "-"}${Math.abs(y1)})(y-${y2})`,
      ],
    ];
  },
};
