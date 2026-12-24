/**
 * HC20202 T5 — A = {a + u, a² + v, wa} 에서 n(A) = 2 가 되는 모든 실수 a 의 합(심화상 객관식 · 묶음 L ·
 * 공통수학1 HC10206 통합).
 *
 * 세 쌍 가운데 꼭 한 쌍만 같아야 한다. 쌍마다 방정식을 세우면 세 식 모두 a = t 를 근으로 갖는데, 그때는 세 원소가 다 같아
 * n(A) = 1 이므로 버린다 — 묶음 L 의 다른 유형(H1 · 원소 넷, n = 3)과 달리 «셋이 다 같아지는 값»을 걸러야 한다.
 * 남는 값은 이차방정식 둘의 다른 근 1 − t · w − t. 오답 후보(t 를 한 번 · 세 번 넣음 · 쌍 하나를 빠뜨림 · 일차식의 부호)
 * 가운데 넷을 정답의 자리가 돌도록 고른다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { rankedWrongs } from "./pick";
import { QUAD_FORMULA } from "./pre";

/** [t, w] */
type A = [number, number];
export function partsT5(t: number, w: number) {
  const u = (w - 1) * t;
  const v = w * t - t * t;
  const r1 = 1 - t;
  const r2 = w - t;
  const answer = r1 + r2;
  const wrongs: [number, string][] = [
    [answer + t, "세 원소가 모두 같아지는 $a$도 한 번 넣었다."],
    [
      answer + 3 * t,
      "세 원소가 모두 같아지는 $a$를 쌍마다 넣어 세 번 더하였다.",
    ],
    [r1 + t, "첫째 원소와 둘째 원소가 같은 경우만 풀고 그 두 근을 더하였다."],
    [r2 + t, "둘째 원소와 셋째 원소가 같은 경우만 풀고 그 두 근을 더하였다."],
    [answer - t, "일차식끼리 같다는 식을 풀 때 부호를 잘못 옮겼다."],
    [1 + w, "두 이차방정식의 근의 합만 더하고 버릴 값을 빼지 않았다."],
  ];
  return { u, v, r1, r2, answer, wrongs };
}
const lin = (u: number) => (u === 0 ? "a" : u > 0 ? `a+${u}` : `a${u}`);
const sq = (v: number) => (v === 0 ? "a^2" : v > 0 ? `a^2+${v}` : `a^2${v}`);
const mul = (w: number) => (w === -1 ? "-a" : `${w}a`);
const targetOf = (t: number, w: number) => (t * 3 + w + 9) % 5;

export const letterDedupTwo = spec<A>({
  key: "letter-dedup-two",
  format: "객관식",
  difficulty: "심화상",
  title:
    "문자가 든 세 원소 가운데 두 개만 같아지는 값 — 셋이 모두 같아지는 값을 버린다",
  ability: "reasoning",
  plan: "세 쌍마다 같다는 방정식을 세워 풀고, 두 쌍 이상이 함께 같아지는 값(세 원소가 다 같음)을 버린다.",
  why: "세 쌍으로 경우를 나누어 방정식을 풀고, 공통인 근에서는 세 원소가 모두 같아 n(A)=1 이 됨을 판단해야 한다.",
  concepts: [2, 3],
  pre: [QUAD_FORMULA],
  bundle: "L",
  prompt:
    "집합 $A=\\{@, @, @\\}$에 대하여 $n(A)=2$가 되도록 하는 모든 실수 $a$의 값의 합은?",
  args: [],
  more: {
    domain: "t −4 ~ 4(0 은 뺌), w −3 ~ 4(0 · 1 은 뺌)",
    when: "남는 값이 둘이고, 서로 다른 오답이 넷 이상이다.",
    branch: "t 가 양수 / 음수",
    load: "쌍 셋",
    each: () => {
      const out: A[] = [];
      for (let t = -4; t <= 4; t += 1)
        for (let w = -3; w <= 4; w += 1)
          if (t !== 0 && w !== 0 && w !== 1) out.push([t, w]);
      return out;
    },
    test: (t, w) => {
      const p = partsT5(t, w);
      const vals = new Set(
        p.wrongs.map(([x]) => x).filter((x) => x !== p.answer),
      );
      return (
        ((p.r1 === t || p.r2 === t || p.r1 === p.r2) &&
          "남는 값이 둘이 아님") ||
        (vals.size < 4 && "오답이 넷보다 적음") ||
        ([Math.abs(p.u), Math.abs(p.v), Math.abs(w), 2].includes(
          Math.abs(p.answer),
        ) &&
          "답이 발문에 있음") ||
        (p.u === 0 && "상수 0")
      );
    },
    count: 10,
    twin: (t, w) => `${t},${w}`,
    drop: (t, w) => `$${partsT5(t, w).answer + t}$`,
    audit: (t, w) => {
      const p = partsT5(t, w);
      // 이 감사는 a 를 −30 ~ 30 의 정수로 하나씩 대어 n(A)=2 인 것을 더한다(남는 값은 정수다)
      let s = 0;
      for (let a = -30; a <= 30; a += 1)
        if (new Set([a + p.u, a * a + p.v, w * a]).size === 2) s += a;
      return s !== p.answer && "하나씩 대어 더한 합과 다르다";
    },
  },
  make(t, w) {
    const p = partsT5(t, w);
    const [x, y, z] = [lin(p.u), sq(p.v), mul(w)];
    const eq1 = `a^2-a${p.v - p.u === 0 ? "" : p.v - p.u > 0 ? `+${p.v - p.u}` : `${p.v - p.u}`}=0`;
    const eq2 =
      `a^2${-w > 0 ? `+${-w}` : `${-w}`}a${p.v === 0 ? "" : p.v > 0 ? `+${p.v}` : `${p.v}`}=0`.replace(
        /([+-])1a/,
        "$1a",
      );
    const fac = (r: number) =>
      r === 0 ? "a" : r > 0 ? `(a-${r})` : `(a+${-r})`;
    return {
      branch: t > 0 ? "t 가 양수" : "t 가 음수",
      slots: [x, y, z],
      answer: `$${p.answer}$`,
      steps: [
        `$${x}=${y}$이면 $${eq1}$, 즉 $${fac(t)}${fac(p.r1)}=0$이므로 $a=${t}$ 또는 $a=${p.r1}$이다.`,
        `$${y}=${z}$이면 $${eq2}$, 즉 $${fac(t)}${fac(p.r2)}=0$이므로 $a=${t}$ 또는 $a=${p.r2}$이다.`,
        `$${x}=${z}$이면 $a=${t}$이다.`,
        `$a=${t}$이면 세 원소가 모두 $${t + p.u}$로 같아 $n(A)=1$이므로 버린다. $a=${p.r1}$, $a=${p.r2}$이면 같아지는 쌍이 하나뿐이어서 $n(A)=2$이다.`,
        `따라서 구하는 합은 $${p.r1}${p.r2 < 0 ? "" : "+"}${p.r2}=${p.answer}$이다.`,
      ],
      wrong: rankedWrongs(p.answer, p.wrongs, targetOf(t, w)),
    };
  },
  check(slots) {
    const one = /^a([+-]\d+)?$/.exec(String(slots[0]));
    const two = /^a\^2([+-]\d+)?$/.exec(String(slots[1]));
    const three = /^(-?\d*)a$/.exec(String(slots[2]));
    need(one !== null && two !== null && three !== null, "식을 읽을 수 없다");
    const u = one![1] ? Number(one![1]) : 0;
    const v = two![1] ? Number(two![1]) : 0;
    const w = three![1] === "-" ? -1 : three![1] === "" ? 1 : Number(three![1]);
    // 이 검사는 세 쌍의 방정식의 실근을 따로 구하고, 그 a 마다 세 원소를 계산해 서로 다른 값이 둘인 것만 더한다
    const cands: number[] = [];
    const quad = (b: number, c: number) => {
      const D = b * b - 4 * c;
      if (D < 0) return;
      cands.push((-b + Math.sqrt(D)) / 2, (-b - Math.sqrt(D)) / 2);
    };
    quad(-1, v - u);
    quad(-w, v);
    if (w !== 1) cands.push(u / (w - 1));
    const kept: number[] = [];
    for (const a of cands) {
      if (kept.some((k) => Math.abs(k - a) < 1e-9)) continue;
      const els = [a + u, a * a + v, w * a];
      const distinct = els.filter(
        (e, i) => els.findIndex((f) => Math.abs(f - e) < 1e-9) === i,
      );
      if (distinct.length === 2) kept.push(a);
    }
    const s = kept.reduce((x, y) => x + y, 0);
    need(Math.abs(s - Math.round(s)) < 1e-9, "합이 정수가 아니다");
    const sorted = kept.map((k) => Math.round(k)).sort((x, y) => x - y);
    return res(Math.round(s), sorted);
  },
});
