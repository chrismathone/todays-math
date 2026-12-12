import type { ReasoningCase } from "../types";
import {
  angle,
  cyclic,
  deg,
  fraction,
  line,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";
import { gcd } from "../middle/shared";

const [A, B, C, D, P, Q, R] = [..."ABCDPQR"].map(point);
const [ab, cd, ad, bc, ap, pb, dq, qc, ra, rb, rc, rd, rp, rq] = [
  "AB",
  "CD",
  "AD",
  "BC",
  "AP",
  "PB",
  "DQ",
  "QC",
  "RA",
  "RB",
  "RC",
  "RD",
  "RP",
  "RQ",
].map(segment);
const givenAB = {
  split: `$${ap}=#$, $${pb}=#$`,
  fromA: `$${ap}=#$, $${ab}=#$`,
  fromB: `$${ab}=#$, $${pb}=#$`,
  longerA: `$${ab}=#$, $${ap}-${pb}=#$`,
  longerB: `$${ab}=#$, $${pb}-${ap}=#$`,
};
const givenCD = {
  both: `$${dq}$와 $${qc}$ 중 짧은 쪽은 $#$, 긴 쪽은 $#$`,
  shorter: `$${cd}=#$이며 $${dq}$와 $${qc}$ 중 짧은 쪽은 $#$`,
  longer: `$${cd}=#$이며 $${dq}$와 $${qc}$ 중 긴 쪽은 $#$`,
  gap: `$${cd}=#$이며 $${dq}$와 $${qc}$의 길이의 차는 $#$`,
};
const prompt = questions(
  ["split", "fromA", "fromB", "longerA", "longerB"],
  ["both", "shorter", "longer", "gap"],
  ["ratio"],
  (first, second) =>
    `볼록사각형 $${roman("ABCD")}$의 두 변 $${ab}$와 $${cd}$ 내부에 각각 ${P}, ${Q}가 있다. 사각형 $${roman("APQD")}$와 $${roman("PBCQ")}$에는 각각 외접원이 있다. ${givenAB[first]}이고 ${givenCD[second]}이다. $${ad}:${bc}$로 가능한 것을 모두 가장 간단한 자연수의 비로 나타내고 그 이유를 설명하시오.`,
);
const cuts = [
  [1, 7, 2, 5],
  [7, 2, 2, 4],
  [8, 2, 3, 5],
  [2, 10, 3, 5],
  [2, 9, 3, 6],
  [10, 3, 2, 7],
  [11, 1, 4, 6],
  [3, 12, 2, 7],
  [1, 13, 3, 7],
  [13, 3, 4, 8],
  [12, 2, 5, 7],
  [4, 13, 2, 11],
  [3, 15, 5, 9],
  [14, 4, 5, 7],
  [16, 3, 4, 12],
  [3, 17, 4, 11],
] as const;

function reduced(a: number, b: number) {
  const g = gcd(a, b);
  return `$${a / g}:${b / g}$`;
}

function make(
  [a, b, small, big]: (typeof cuts)[number],
  i: number,
): ReasoningCase {
  const s = a + b,
    n = small + big,
    delta = s * s - n * n;
  const fromA = a < b;
  const {
    a: firstForm,
    b: secondForm,
    print,
  } = prompt.at(i >= 12 && fromA ? i + 4 : i);
  const leftValues: Record<typeof firstForm, Record<string, number>> = {
    split: { ap: a, pb: b },
    fromA: { ap: a, ab: s },
    fromB: { ab: s, pb: b },
    longerA: { ab: s, apMinusPb: a - b },
    longerB: { ab: s, pbMinusAp: b - a },
  };
  const rightValues: Record<typeof secondForm, Record<string, number>> = {
    both: { short: small, long: big },
    shorter: { cd: n, short: small },
    longer: { cd: n, long: big },
    gap: { cd: n, gap: big - small },
  };
  const given = leftValues[firstForm],
    other = rightValues[secondForm];
  const ordered = {
    split: `$${ab}=${a}+${b}=${s}$`,
    fromA: `$${pb}=${s}-${a}=${b}$`,
    fromB: `$${ap}=${s}-${b}=${a}$`,
    longerA: `$${ap}=(${s}+${a - b})\\div 2=${a}$, $${pb}=${s}-${a}=${b}$`,
    longerB: `$${pb}=(${s}+${b - a})\\div 2=${b}$, $${ap}=${s}-${b}=${a}$`,
  }[firstForm];
  const unordered = {
    both: `$${cd}=${small}+${big}=${n}$이다.`,
    shorter: `긴 쪽은 $${n}-${small}=${big}$이다.`,
    longer: `짧은 쪽은 $${n}-${big}=${small}$이다.`,
    gap: `짧은 쪽은 $(${n}-${big - small})\\div 2=${small}$, 긴 쪽은 $${n}-${small}=${big}$이다.`,
  }[secondForm];
  const [near, far, n1, n2, f1, f2, first, second] = fromA
    ? [ap, pb, ra, rd, rb, rc, "A", "D"]
    : [pb, ap, rb, rc, ra, rd, "B", "C"];
  const short = Math.min(a, b),
    long = Math.max(a, b);
  const nearQ = fromA ? dq : qc;
  if (s <= n || long < n || small >= big)
    throw new Error("교점과 두 사각형의 순서 오류");
  const possible = [small, big].map((q) => {
    const gain = n * q - s * short;
    return {
      q,
      gain,
      x: fraction(gain, delta),
      ratio:
        gain > 0
          ? fromA
            ? reduced(gain, gain + delta)
            : reduced(gain + delta, gain)
          : "",
    };
  });
  const kept = possible.filter((v) => v.gain > 0);
  if (!kept.length) throw new Error("두 사각형이 생기지 않습니다.");
  const answer = (fromA ? kept : [...kept].reverse())
    .map((v) => v.ratio)
    .join(", ");
  const left = fromA ? "APB" : "BPA",
    right = fromA ? "DQC" : "CQD";
  return {
    parameters: { ...given, ...other },
    branch: `${fromA ? "앞쪽으로 연장" : "뒤쪽으로 연장"} ${kept.length === 1 ? "한 배치" : "두 배치"}`,
    content: print(...Object.values(given), ...Object.values(other)),
    answer,
    steps: [
      `먼저 두 변의 방향을 비교한다. 내접사각형의 외각에서 $${angle("APQ")}=${angle("BCQ")}$이다. 다른 원에서 $${angle("APQ")}+${angle("ADQ")}=${deg(180)}$이다. 따라서 ${C}와 ${D}의 내각의 합이 $${deg(180)}$여서 $${line("AD")}\\parallel ${line("BC")}$이다.`,
      `${ordered}이고 ${unordered} $${s}\\ne ${n}$이므로 평행사변형은 아니다. $${ab}$와 $${cd}$는 연장해야 만나므로 교점 ${R}은 두 평행선 바깥에 있다.`,
      `평행선에 의해 $\\triangle${roman("RAD")}\\sim\\triangle${roman("RBC")}$이다. $${ra}=k${rd}$, $${rb}=k${rc}$로 놓고 큰 쪽에서 작은 쪽을 빼면 $${s}=k\\times ${n}$이다. 따라서 $${ra}:${rd}=${rb}:${rc}=${s}:${n}$이다.`,
      `같은 호에서 $${angle("PBQ")}=${angle("QCP")}$이다. ${R}의 위치에 따라 그대로 쓰거나 둘 다 보각을 취하면 $${angle("RBQ")}=${angle("RCP")}$이다. ${R}의 각도 같아 $\\triangle${roman("RBQ")}\\sim\\triangle${roman("RCP")}$이고 $${rq}:${rp}=${s}:${n}$이다.`,
      `${R}에서 가까운 꼭짓점까지는 ${P} 쪽이 더 길다. $${rp}<${rq}$에서 각각 그 길이를 빼면 $${ap}<${dq}<${n}$ 또는 $${pb}<${qc}<${n}$이다. $${far}=${long}\\ge ${n}$이므로 $${near}<${nearQ}$이다. 순서는 $${roman("R")},${left.split("").map(roman).join(",")}$와 $${roman("R")},${right.split("").map(roman).join(",")}$이다.`,
      `$${n1}=${s}x$, $${n2}=${n}x$로 놓으면 $x>0$이고 $${f1}=${s}(x+1)$, $${f2}=${n}(x+1)$이다. $${nearQ}=y$라 두면 $${rp}=${s}x+${short}$, $${rq}=${n}x+y$이다.`,
      `앞의 비에서 $${s}(${s}x+${short})=${n}(${n}x+y)$이다. 전개하면 $${s * s}x+${s * short}=${n * n}x+${n}y$이므로 $${delta}x=${n}y-${s * short}$이다. 닮음에 의해 $${ad}:${bc}=${fromA ? "x:(x+1)" : "(x+1):x"}$이다.`,
      ...possible.map(({ q, gain, x, ratio }) => {
        const start = `$y=${q}$이면 $${delta}x=${n * q}-${s * short}=${gain}$이다.`;
        if (gain <= 0)
          return `${start} ${gain === 0 ? `$x=0$이면 ${point(first)}와 ${point(second)}가 ${R}에 겹친다.` : "거리가 음수이므로 불가능하다."}`;
        const num = gain / gcd(gain, delta),
          den = delta / gcd(gain, delta);
        return `${start} $x=${x}>0$이다. 두 항에 $${den}$을 곱하면 ${fromA ? `$${num}:(${num}+${den})$` : `$(${num}+${den}):${num}$`}이므로 ${ratio}이다.`;
      }),
      `거꾸로 ${R}에서 직각을 이루는 두 반직선에 위와 같이 점을 놓는다. $x>0$, $0<y<${n}$이므로 겹치지 않는다. 꼭짓점까지의 거리의 비가 $${s}:${n}$이므로 닮음에 의해 볼록한 사다리꼴이 된다.`,
      `${kept.map(({ q, x, gain }) => `$${delta}\\times ${x}=${gain}=${n}\\times ${q}-${s * short}$`).join(", ")}이므로 $${rq}:${rp}=${s}:${n}$도 맞는다. 이 비와 ${R}의 끼인각으로 $\\triangle${roman("RAQ")}\\sim\\triangle${roman("RDP")}$, $\\triangle${roman("RBQ")}\\sim\\triangle${roman("RCP")}$이다.`,
      `가까운 쪽만 대응각의 보각을 취하면 $${angle("PAQ")}=${angle("QDP")}$, $${angle("PBQ")}=${angle("QCP")}$이다. 각 쌍이 직선 $${line("PQ")}$의 같은 쪽이므로 원주각의 성질의 역으로 두 원이 생긴다. 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `외각과 대각을 연결해 $${line("AD")}\\parallel ${line("BC")}$를 증명한다.`,
        `$${angle("APQ")}=${angle("BCQ")}$를 찾는다.`,
        `${Q}에서 외각을 써서 ${A}, ${B}의 내각의 합이 평각임을 보인다.`,
        `두 사각형의 외접원이 하나라고 가정한다.`,
      ),
      mark(
        `두 닮음으로 $${ra}:${rd}=${rq}:${rp}=${s}:${n}$을 얻는다.`,
        `평행선으로 $${rb}:${rc}=${s}:${n}$을 얻는다.`,
        `삼각형 $${roman("RAQ")}$와 $${roman("RDP")}$의 닮음을 쓴다.`,
        `$${rp}:${rq}=${s}:${n}$으로 순서를 뒤집는다.`,
      ),
      mark(
        `$${far}=${long}$을 $${n}$과 비교해 교점이 ${point(first)} 쪽임을 증명한다.`,
        `교점이 두 평행선 사이일 수 없음을 밝힌다.`,
        `반대로 놓고 $${rp}<${rq}$가 성립하지 않음을 보인다.`,
        `두 변을 연장하면 반드시 ${A} 쪽에서 만난다고 단정한다.`,
      ),
      mark(
        `$${delta}x=${n}y-${s * short}$에 두 값을 넣고 양의 해만 남긴다.`,
        `$y=${big}$일 때 $x=${possible[1].x}$를 얻는다.`,
        `먼 두 꼭짓점까지의 거리를 기준으로 비례식을 풀어 순서를 검사한다.`,
        `$${nearQ}$가 반드시 $${small}$이라고 본다.`,
      ),
      mark(
        `두 원의 존재를 역으로 확인하고 ${answer}를 얻는다.`,
        `두 반직선에 네 꼭짓점을 놓고 길이의 비를 확인한다.`,
        `세 점의 외접원과 남은 반직선의 교점이 닮음으로 지정된 점과 일치함을 보인다.`,
        `평행한 두 변만으로 두 원에 내접한다고 한다.`,
      ),
    ],
  };
}

export const joinedQuadrilaterals = cyclic({
  id: "reasoning-m3-joined-quadrilaterals",
  title: "한 변을 공유하는 두 사각형과 길이의 비",
  geometryPoints: "ABCDPQR",
  difficulty: "심화상",
  insight:
    "서로 다른 원에서 옮긴 각으로 두 변의 방향을 밝히고, 교점의 위치와 두 길이의 순서를 가린 뒤 두 원을 동시에 복원해야 한다.",
  cases: cuts.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [p, q, r, t],
    } = prompt.read(content, figure);
    const original = a === "split" ? p + q : a === "fromA" ? q : p;
    const ap =
      a === "split" || a === "fromA"
        ? p
        : a === "fromB"
          ? p - q
          : (p + (a === "longerA" ? q : -q)) / 2;
    const pb = original - ap;
    const small =
      b === "both"
        ? r
        : b === "shorter"
          ? t
          : b === "longer"
            ? r - t
            : (r - t) / 2;
    const big = b === "both" ? t : r - small;
    if (Math.min(ap, pb, small, big) <= 0)
      throw new Error("점이 변 내부에 없습니다.");
    const first = ap + pb,
      second = small + big;
    if (first <= second || small >= big) throw new Error("두 변의 범위 오류");
    const results: { p: number; q: number }[] = [];
    // Work backwards from a candidate division of DC. For parallel AD
    // and BC the ratio AD:BC equals RA:RB. Equal powers of R imply
    // RA·RP = RD·RQ, RB·RP = RC·RQ. Their differences determine RP
    // independently in each order. Test the positive distances directly.
    for (const dq of [small, big]) {
      const qc = second - dq;
      for (const reversed of [false, true]) {
        const near = reversed ? pb : ap,
          other = reversed ? qc : dq;
        const unit = first ** 2 - second ** 2;
        const rp = second * (first * other - second * near);
        const rq = first * (first * other - second * near);
        const x = rp - near * unit,
          y = rq - other * unit;
        if (x <= 0 || y <= 0 || x * second !== y * first) continue;
        const far = x + first * unit;
        // x and far share the factor first. Cancel it before comparing ratios.
        const u = x / first,
          v = far / first;
        results.push(reversed ? { p: v, q: u } : { p: u, q: v });
      }
    }
    if (!results.length) throw new Error("두 원이 동시에 성립하지 않습니다.");
    return results
      .sort((u, v) => u.p * v.q - v.p * u.q)
      .map(({ p, q }) => reduced(p, q))
      .join(", ");
  },
});
