import { eulReul, euroRo } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  carry,
  fail,
  fracTex,
  gcd,
  m,
  mark,
  need,
  unit,
  type Case,
} from "./shared";

/**
 * M2-121 — B 가 A 보다 늦게 같은 곳에서 출발해 같은 길을 가서 같이(또는 먼저) 도착한다. 단답은 거리만 묻고,
 * 여기는 과정을 쓰게 한다. 걸린 시간을 미지수로 두는 길과 거리를 미지수로 두는 길이 모두 만점이다.
 * 분과 시간, 시속과 분속을 맞추지 않는 실수가 세 꼴의 오류 예시다(넷째 꼴은 쉰 시간을 빼지 않는 실수).
 */
type Speed = "시속" | "분속";
type Spec = {
  home: boolean;
  uA: Speed;
  vA: number;
  uB: Speed;
  vB: number;
  late: number;
  rest: number;
  early: number;
};
const SPECS: readonly Spec[] = [
  // 거리 6 km · A 가 걸린 시간 2 시간 — 답이 속력이나 시간의 수와 겹치지 않게
  {
    home: true,
    uA: "시속",
    vA: 3,
    uB: "시속",
    vB: 9,
    late: 80,
    rest: 0,
    early: 0,
  },
  {
    home: false,
    uA: "분속",
    vA: 80,
    uB: "분속",
    vB: 240,
    late: 7,
    rest: 3,
    early: 0,
  },
  {
    home: true,
    uA: "시속",
    vA: 4,
    uB: "시속",
    vB: 16,
    late: 50,
    rest: 0,
    early: 40,
  },
  {
    home: false,
    uA: "분속",
    vA: 50,
    uB: "시속",
    vB: 9,
    late: 12,
    rest: 0,
    early: 0,
  },
];
const BRANCH = [
  "분을 시간으로 바꾸어 동시에 도착",
  "늦게 출발하고 도중에 쉬었다가 동시에 도착",
  "늦게 출발하여 먼저 도착",
  "시속을 분속으로 바꾸어 동시에 도착",
];

const len = (u: Speed) => (u === "시속" ? "km" : "m");
const places = (home: boolean) =>
  home ? (["집", "공원"] as const) : (["학교", "도서관"] as const);
/** 시간 단위 — 집 꼴은 시간 · km, 학교 꼴은 분 · m */
const timeUnit = (home: boolean) => (home ? "시간" : "분");
const distUnit = (home: boolean) => (home ? "km" : "m");

function prompt(s: Spec): string {
  const sp = (u: Speed, v: number) => m`${u} $${unit(v, len(u))}$로`;
  const [start, dest] = places(s.home);
  const tail =
    s.rest > 0
      ? m`가다가 도중에 $${s.rest}$분 동안 쉬었는데, 두 사람이 ${dest}에 동시에 도착하였다.`
      : s.early > 0
        ? m`갔더니 A보다 $${s.early}$분 먼저 ${dest}에 도착하였다.`
        : m`갔더니 두 사람이 ${dest}에 동시에 도착하였다.`;
  const head = s.home
    ? m`A는 ${start}에서 ${sp(s.uA, s.vA)} 걸어서 ${dest}으로 출발하였고, B는 A보다 $${s.late}$분 늦게 같은 ${start}에서 출발하여 같은 길을 ${sp(s.uB, s.vB)} 자전거를 타고 ${tail}`
    : m`A는 ${start}에서 ${sp(s.uA, s.vA)} 걸어서 ${dest}으로 출발하였다. B는 A보다 $${s.late}$분 늦게 ${start}에서 출발하여 같은 길을 ${sp(s.uB, s.vB)} 자전거를 타고 ${tail}`;
  return m`${head} ${start}에서 ${dest}까지의 거리는 몇 $\mathrm{${distUnit(s.home)}}$인지 구하고, 그 과정을 설명하시오.`;
}

function read(content: string): Spec {
  const home = content.startsWith("A는 집에서");
  const speeds = [
    ...content.matchAll(/(시속|분속) \$(\d+)\\,\\mathrm\{(?:km|m)\}\$로/g),
  ];
  need(speeds.length === 2);
  const late = /A보다 \$(\d+)\$분 늦게/.exec(content);
  need(!!late);
  const rest = /도중에 \$(\d+)\$분 동안 쉬었는데/.exec(content);
  const early = /A보다 \$(\d+)\$분 먼저/.exec(content);
  const spec: Spec = {
    home,
    uA: speeds[0]![1] as Speed,
    vA: Number(speeds[0]![2]),
    uB: speeds[1]![1] as Speed,
    vB: Number(speeds[1]![2]),
    late: Number(late![1]),
    rest: rest ? Number(rest[1]) : 0,
    early: early ? Number(early[1]) : 0,
  };
  need(content === prompt(spec));
  need(spec.vA > 0 && spec.vB > 0 && spec.late > 0);
  return spec;
}

/** 걸린 시간의 차 T 와 두 속력을 그 꼴의 단위(시간 · km 또는 분 · m)로 */
function inUnits(s: Spec) {
  const T = s.late + s.rest + s.early; // 분
  // 집 꼴: 시간 · km — 분을 60 으로 나눈다. 학교 꼴: 분 · m — 시속은 1000/60 을 곱한다.
  const conv = (u: Speed, v: number) =>
    s.home
      ? u === "시속"
        ? [v, 1]
        : fail()
      : u === "분속"
        ? [v, 1]
        : [v * 1000, 60];
  const [a, aq] = conv(s.uA, s.vA) as [number, number];
  const [b, bq] = conv(s.uB, s.vB) as [number, number];
  if (aq !== 1 || b % bq !== 0) fail();
  const [tp, tq] = s.home ? [T / gcd(T, 60), 60 / gcd(T, 60)] : [T, 1];
  return { a, b: b / bq, tp, tq };
}

function make(spec: Spec, i: number): Case {
  const { a, b, tp, tq } = inUnits(spec);
  if (b <= a || (b * tp) % tq !== 0) fail();
  const bT = (b * tp) / tq;
  if (bT % (b - a) !== 0) fail();
  const x = bT / (b - a);
  const d = a * x;
  const [start, dest] = places(spec.home);
  const tu = timeUnit(spec.home);
  const du = distUnit(spec.home);
  const T = fracTex(tp, tq);
  const paren = tq === 1 ? m`(x-${T})` : m`\left(x-${T}\right)`;
  const travel = m`${b}${paren}`;
  const eq = m`${a}x=${travel}`;
  const left = fracTex(x * tq - tp, tq);
  const minus = (n: number) => fracTex(n, 60);
  // B 가 자전거를 탄 시간을 만든 까닭
  let why: string;
  if (spec.rest > 0)
    why = m`B는 $${spec.late}$분 늦게 출발하고 도중에 $${spec.rest}$분 쉬었으므로 자전거를 탄 시간은 $${paren}$분`;
  else if (spec.early > 0)
    why = m`B는 $${spec.late}$분, 곧 $${minus(spec.late)}$시간 늦게 출발하여 $${spec.early}$분, 곧 $${minus(spec.early)}$시간 먼저 도착하였으므로 자전거를 탄 시간은 $${paren}$시간`;
  else if (spec.home)
    why = m`B는 $${spec.late}$분, 곧 $${T}$시간 늦게 출발하여 동시에 도착하였으므로 자전거를 탄 시간은 $${paren}$시간`;
  else
    why = m`B의 속력 시속 $${unit(spec.vB, "km")}$는 분속 $${unit(b, "m")}$이고, B는 $${spec.late}$분 늦게 출발하여 동시에 도착하였으므로 자전거를 탄 시간은 $${paren}$분`;
  const last = tq === 1 ? tp : Number(T.match(/\{(\d+)\}/)![1]); // 괄호 끝에서 읽히는 수
  const unitSlip =
    spec.rest > 0
      ? m`쉰 $${spec.rest}$분을 빼지 않고 $${b}(x-${spec.late})$로 썼다.`
      : spec.home
        ? m`${spec.early > 0 ? m`$${spec.late}$분과 $${spec.early}$분을` : m`$${spec.late}$분을`} 시간으로 바꾸지 않고 $${b}(x-${spec.late + spec.early})$${euroRo(spec.late + spec.early)} 썼다.`
        : m`시속 $${unit(spec.vB, "km")}$를 분속으로 바꾸지 않고 $${spec.vB}(x-${spec.late})$${euroRo(spec.late)} 썼다.`;
  const altEq = m`\dfrac{d}{${a}}-\dfrac{d}{${b}}=${T}`;
  return {
    parameters: { ...spec },
    branch: BRANCH[i]!,
    content: prompt(spec),
    answer: m`$${unit(d, du)}$`,
    steps: [
      m`A가 ${dest}까지 가는 데 걸린 시간을 $x$${tu}이라 하면 A가 간 거리는 $${unit(`${a}x`, du)}$이다.`,
      m`${why}이고, 간 거리는 $${unit(travel, du)}$이다.`,
      m`두 사람이 간 거리가 같으므로 $${eq}$, $${b - a}x=${bT}$, $x=${x}$이다.`,
      m`이때 B가 자전거를 탄 시간은 $${left}$${tu}이고 $${b}\times ${left}=${d}$이므로 두 사람이 간 거리가 같다.`,
      m`따라서 ${start}에서 ${dest}까지의 거리는 $${a}\times ${x}=${d}$이므로 $${unit(d, du)}$이다.`,
    ],
    methods: [
      mark(
        m`A가 걸린 시간을 $x$${tu}으로 두고 B가 자전거를 탄 시간을 $${paren}$${tu}으로 나타내어 두 사람이 간 거리가 같다는 방정식 $${eq}$${eulReul(last)} 세운다.`,
        // 부분 점수는 «방정식의 꼴은 바르나 B 가 탄 시간 · 단위를 잘못 둔» 답안 — 오류 칸의 답안도 여기서 1점이다
        spec.rest > 0
          ? m`거리가 같다는 방정식의 꼴은 세웠으나 늦게 출발한 시간과 쉰 시간 가운데 하나만 뺐다.`
          : spec.early > 0
            ? m`거리가 같다는 방정식의 꼴은 세웠으나 늦게 출발한 시간과 먼저 도착한 시간 가운데 하나만 뺐다.`
            : spec.home
              ? m`거리가 같다는 방정식의 꼴은 세웠으나 늦게 출발한 시간의 단위를 바꾸지 않았거나 B가 자전거를 탄 시간을 잘못 나타냈다.`
              : m`거리가 같다는 방정식의 꼴은 세웠으나 B의 속력의 단위를 바꾸지 않았거나 B가 자전거를 탄 시간을 잘못 나타냈다.`,
        m`${start}에서 ${dest}까지의 거리를 $${unit("d", du)}$로 두고 걸린 시간의 차가 $${T}$${tu}임을 써서 $${altEq}$${eulReul(last)} 세워도 만점이다.`,
        unitSlip,
      ),
      mark(
        m`방정식을 풀어 $x=${x}$${eulReul(x)} 구하고, $${a}\times ${x}=${d}$에서 ${start}에서 ${dest}까지의 거리 $${unit(d, du)}$를 구한다.`,
        carry(m`$x$의 값은 구했으나 거리를 구하는 곱셈에서 틀렸다.`),
        m`B가 간 거리 $${b}\times ${left}=${d}$${euroRo(d)} 구해도 된다. 거리를 미지수로 둔 풀이는 그 방정식을 바르게 풀면 이 기준의 점수를 모두 준다.`,
        m`걸린 시간 $${x}$${tu}을 거리로 답했다.`,
      ),
    ],
  };
}

export const lateArriveReasoning: ReasoningFamily = {
  id: "reasoning-m2-gap4-late-start-same-arrival",
  grade: "중2",
  section: "일차함수의 활용(속력, 도형, 기타)",
  directSelectionOnly: true,
  title: "늦게 출발해 같이 도착하는 두 사람의 거리 구하기",
  difficulty: "심화하",
  insight:
    "두 사람이 간 거리가 같다는 것과 걸린 시간의 차가 늦게 출발한 시간(쉰 시간 · 먼저 도착한 시간)과 같다는 것을 단위를 맞추어 식으로 세운다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const s = read(content);
    // 모든 속력을 m/h 로 바꾸고 거리를 하나씩 대어 «걸린 시간의 차 = 늦은 시간»을 찾는다
    const perHour = (u: Speed, v: number) => (u === "시속" ? 1000 * v : 60 * v);
    const [pa, pb] = [perHour(s.uA, s.vA), perHour(s.uB, s.vB)];
    const T = s.late + s.rest + s.early;
    const du = distUnit(s.home);
    const scale = du === "km" ? 1000 : 1;
    const hit: number[] = [];
    for (let d = 1; d <= 100000; d += 1) {
      const dm = d * scale;
      // dm/pa − dm/pb = T/60 (시간) ⇔ 60·dm·(pb − pa) = T·pa·pb
      if (60 * dm * (pb - pa) === T * pa * pb) hit.push(d);
    }
    need(hit.length === 1);
    return m`$${unit(hit[0]!, du)}$`;
  },
  methodEvidence(content) {
    const s = read(content);
    const { a, b, tp, tq } = inUnits(s);
    const T = fracTex(tp, tq);
    const paren = tq === 1 ? m`(x-${T})` : m`\left(x-${T}\right)`;
    const bT = (b * tp) / tq;
    return [[m`${a}x=${b}${paren}`], [m`x=${bT / (b - a)}$`]];
  },
};
