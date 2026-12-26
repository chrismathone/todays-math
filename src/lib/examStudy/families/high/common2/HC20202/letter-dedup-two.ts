/**
 * HC20202 T5 — A = {a + u, a² + v, wa} 에서 n(A) = 2 가 되는 모든 실수 a 의 합(심화상 객관식 · 묶음 L ·
 * 공통수학1 HC10206 통합).
 *
 * 세 쌍 가운데 꼭 한 쌍만 같아야 한다. 쌍마다 방정식을 세우면 세 식 모두 a = t 를 근으로 갖는데, 그때는 세 원소가 다 같아
 * n(A) = 1 이므로 버린다 — 묶음 L 의 다른 유형(H1 · 원소 넷, n = 3)과 달리 «셋이 다 같아지는 값»을 걸러야 한다.
 * 남는 값은 이차방정식 둘의 다른 근 1 − t · w − t. 오답 후보(t 를 한 번 · 세 번 넣음 · 쌍 하나를 빠뜨림 · 일차식의 부호)
 * 가운데 넷을 정답의 자리가 돌도록 고른다.
 *
 * 재검토 HC20202a(결정 17 · 붙임 2 의 15 · 객관식 보기): 첫 쌍의 방정식이 늘 a² − a + ⋯ = 0 이라 보기 1(두 근의 합)이 열 문항
 * 모두에 있었다 — 다섯은 첫 원소를 2a + ⋯ 로 바꾼다(첫 쌍의 두 근의 합이 2). 정답 자리는 문항마다 적어 ① ~ ⑤ 가 둘씩이다.
 * «부호를 잘못 옮겼다»는 잘못 얻은 a 를 되넣으면 n(A) = 3 이라 버려지므로 «되넣어 확인하지 않고 더하였다»로 쓴다.
 * 한 쌍을 빠뜨려 남은 근 하나만 더한 오답을 더했다(정답 자리를 가운데에 둘 수 있게).
 */
import { need, res } from "../../check";
import { lastSound, spec } from "../../spec";
import { rankedWrongs } from "./pick";
import { QUAD_FORMULA } from "./pre";

/** [t, w, 첫 원소의 a 의 계수 c(1 · 2), 정답 자리(보기에서 정답보다 작은 오답의 수)] */
type A = [number, number, number, number];
const eul = (v: number) => (lastSound(String(v)) ? "을" : "를");
export function partsT5(t: number, w: number, c = 1) {
  const u = (w - c) * t;
  const v = w * t - t * t;
  const r1 = c - t;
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
    [
      answer - t,
      `부호를 잘못 옮겨 $a=${-t}$${eul(-t)} 얻고, 되넣어 확인하지 않고 더하였다.`,
    ],
    [c + w, "두 이차방정식의 근의 합만 더하고 버릴 값을 빼지 않았다."],
    [r1, `둘째 원소와 셋째 원소가 같은 경우를 빠뜨려 $a=${r1}$만 남겼다.`],
    [r2, `첫째 원소와 둘째 원소가 같은 경우를 빠뜨려 $a=${r2}$만 남겼다.`],
  ];
  return { u, v, r1, r2, answer, wrongs };
}
const lin = (u: number, c = 1) => {
  const a = c === 1 ? "a" : `${c}a`;
  return u === 0 ? a : u > 0 ? `${a}+${u}` : `${a}${u}`;
};
const sq = (v: number) => (v === 0 ? "a^2" : v > 0 ? `a^2+${v}` : `a^2${v}`);
const mul = (w: number) => (w === -1 ? "-a" : `${w}a`);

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
    domain:
      "t −4 ~ 4(0 은 뺌), w −3 ~ 5(0 · ±1 · c 는 뺌), 첫 원소 a + u 또는 2a + u",
    when: "남는 값이 둘이고, 서로 다른 오답이 넷 이상이다.",
    // 첫 원소의 꼴로 가른다(재검토 HC20202a — a + u 다섯 · 2a + u 다섯). 정답이 ① ~ ③ 인 문항은 t 가 양수여야 서서
    // t 의 부호로 가르면 한 갈래가 절반을 넘는다.
    branch: "첫 원소가 a + u / 2a + u",
    load: "쌍 셋",
    // 열 문항을 적어 둔다 — 256 · 259 · 261 · 263 · 264 는 첫 원소를 2a + ⋯ 로 바꾼 식(재검토 HC20202a 결정 17)
    each: () => [
      [-4, -3, 1, 4],
      [3, -3, 2, 0],
      [-4, -2, 1, 3],
      [2, -3, 1, 0],
      [-2, 4, 2, 4],
      [2, -2, 1, 1],
      [-3, 3, 2, 3],
      [2, 3, 1, 2],
      [2, 6, 2, 2],
      [4, -2, 2, 1],
    ],
    test: (t, w, c) => {
      const p = partsT5(t, w, c);
      const vals = new Set(
        p.wrongs.map(([x]) => x).filter((x) => x !== p.answer),
      );
      return (
        ((p.r1 === t || p.r2 === t || p.r1 === p.r2) &&
          "남는 값이 둘이 아님") ||
        (vals.size < 4 && "오답이 넷보다 적음") ||
        (w === c && "셋째 쌍이 늘 같음") ||
        ([Math.abs(p.u), Math.abs(p.v), Math.abs(w), 2, c].includes(
          Math.abs(p.answer),
        ) &&
          "답이 발문에 있음") ||
        (p.u === 0 && "상수 0")
      );
    },
    count: 10,
    twin: (t, w, c) => `${t},${w},${c}`,
    drop: (t, w, c) => `$${partsT5(t, w, c).answer + t}$`,
    audit: (t, w, c) => {
      const p = partsT5(t, w, c);
      // 이 감사는 a 를 −30 ~ 30 의 정수로 하나씩 대어 n(A)=2 인 것을 더한다(남는 값은 정수다)
      let s = 0;
      for (let a = -30; a <= 30; a += 1)
        if (new Set([c * a + p.u, a * a + p.v, w * a]).size === 2) s += a;
      return s !== p.answer && "하나씩 대어 더한 합과 다르다";
    },
  },
  make(t, w, c, target) {
    const p = partsT5(t, w, c);
    const [x, y, z] = [lin(p.u, c), sq(p.v), mul(w)];
    const eq1 = `a^2-${c === 1 ? "" : c}a${p.v - p.u === 0 ? "" : p.v - p.u > 0 ? `+${p.v - p.u}` : `${p.v - p.u}`}=0`;
    const eq2 =
      `a^2${-w > 0 ? `+${-w}` : `${-w}`}a${p.v === 0 ? "" : p.v > 0 ? `+${p.v}` : `${p.v}`}=0`.replace(
        /([+-])1a/,
        "$1a",
      );
    const fac = (r: number) =>
      r === 0 ? "a" : r > 0 ? `(a-${r})` : `(a+${-r})`;
    return {
      branch: c === 1 ? "첫 원소가 a + u" : "첫 원소가 2a + u",
      slots: [x, y, z],
      answer: `$${p.answer}$`,
      steps: [
        `$${x}=${y}$이면 $${eq1}$, 즉 $${fac(t)}${fac(p.r1)}=0$이므로 $a=${t}$ 또는 $a=${p.r1}$이다.`,
        `$${y}=${z}$이면 $${eq2}$, 즉 $${fac(t)}${fac(p.r2)}=0$이므로 $a=${t}$ 또는 $a=${p.r2}$이다.`,
        `$${x}=${z}$이면 $a=${t}$이다.`,
        `$a=${t}$이면 세 원소가 모두 $${t + p.u}$로 같아 $n(A)=1$이므로 버린다. $a=${p.r1}$, $a=${p.r2}$이면 같아지는 쌍이 하나뿐이어서 $n(A)=2$이다.`,
        `따라서 구하는 합은 $${p.r1}${p.r2 < 0 ? "" : "+"}${p.r2}=${p.answer}$이다.`,
      ],
      wrong: rankedWrongs(p.answer, p.wrongs, target),
    };
  },
  check(slots) {
    const one = /^(\d*)a([+-]\d+)?$/.exec(String(slots[0]));
    const two = /^a\^2([+-]\d+)?$/.exec(String(slots[1]));
    const three = /^(-?\d*)a$/.exec(String(slots[2]));
    need(one !== null && two !== null && three !== null, "식을 읽을 수 없다");
    const c = one![1] ? Number(one![1]) : 1;
    const u = one![2] ? Number(one![2]) : 0;
    const v = two![1] ? Number(two![1]) : 0;
    const w = three![1] === "-" ? -1 : three![1] === "" ? 1 : Number(three![1]);
    // 이 검사는 세 쌍의 방정식의 실근을 따로 구하고, 그 a 마다 세 원소를 계산해 서로 다른 값이 둘인 것만 더한다
    const cands: number[] = [];
    const quad = (b: number, c: number) => {
      const D = b * b - 4 * c;
      if (D < 0) return;
      cands.push((-b + Math.sqrt(D)) / 2, (-b - Math.sqrt(D)) / 2);
    };
    quad(-c, v - u);
    quad(-w, v);
    if (w !== c) cands.push(u / (w - c));
    const kept: number[] = [];
    for (const a of cands) {
      if (kept.some((k) => Math.abs(k - a) < 1e-9)) continue;
      const els = [c * a + u, a * a + v, w * a];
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
