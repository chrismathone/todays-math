/**
 * HC20203 H1 — A={x ∣ (x−a)(x−k)≤0 (또는 <0)} ⊂ B={x ∣ (x−L)(x−R)≤0 (또는 <0)} 인 정수 a 의 개수(심화하 객관식 ·
 * 묶음 I). a 와 k 의 크기로 경우를 셋(a<k · a=k · a>k)으로 나누고, 두 집합의 끝이 같을 때 포함되는지를 따진다.
 * A 가 열린 꼴이면 a=k 일 때 A=∅ 이고, ∅ 도 B 의 부분집합이다.
 *
 * 같은 문항: 수직선을 평행이동 · 뒤집은 것 — 열쇠는 «A · B 의 끝 포함 · k−L 과 R−k(정렬)».
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { QUAD_SYSTEM } from "./pre";
import { pickFour } from "./sets";

/** [k, L, R(L<k<R), A 의 끝 포함(0 · 1), B 의 끝 포함(0 · 1)] */
type A = [number, number, number, number, number];
const inside = (x: number, l: number, r: number, closed: number) =>
  closed ? l <= x && x <= r : l < x && x < r;
/** 정수 a 마다 A⊂B 인가 */
function okA(a: number, k: number, l: number, r: number, ca: number, cb: number) {
  const [lo, hi] = [Math.min(a, k), Math.max(a, k)];
  if (lo === hi) return ca ? inside(lo, l, r, cb) : true;
  const pts = ca ? [lo, hi, (lo + hi) / 2] : [lo + 1e-6, hi - 1e-6, (lo + hi) / 2];
  return pts.every((x) => inside(x, l, r, cb));
}
const count = (k: number, l: number, r: number, ca: number, cb: number) =>
  range(l - 5, r + 5).filter((a) => okA(a, k, l, r, ca, cb));
function wrongH1(k: number, l: number, r: number, ca: number, cb: number): Wrong[] {
  const ok = count(k, l, r, ca, cb);
  const n = ok.length;
  const flip = count(k, l, r, ca, 1 - cb).length;
  const list: Wrong[] = [
    [n - 1, ca ? `$a=${k}$일 때 $A=\\{${k}\\}$인 경우를 빠뜨렸다.` : `$a=${k}$일 때 $A=\\varnothing$이 되어 부분집합임을 빠뜨렸다.`],
    [flip, cb ? "$B$의 끝을 $B$에 들지 않는 것으로 보아 끝이 같은 경우를 뺐다." : "$B$의 끝도 $B$에 드는 것으로 보아 끝이 같은 경우를 넣었다."],
    [ok.filter((a) => a <= k).length, `$a\\le ${k}$인 경우만 보고 $a>${k}$인 경우를 빠뜨렸다.`],
    [ok.filter((a) => a >= k).length, `$a\\ge ${k}$인 경우만 보고 $a<${k}$인 경우를 빠뜨렸다.`],
    [n + 1, `$a=${k}$인 경우를 $a<${k}$와 $a>${k}$에서 한 번씩 두 번 세었다.`],
    [flip - 1, `$a=${k}$인 경우를 빠뜨리고, ${cb ? "$B$의 끝을 $B$에 들지 않는 것으로 보아 끝이 같은 경우도 뺐다" : "$B$의 끝도 $B$에 드는 것으로 보아 끝이 같은 경우를 넣었다"}.`],
  ];
  const out: Wrong[] = [];
  for (const w of list) if (w[0] !== n && Number(w[0]) > 0 && !out.some((o) => o[0] === w[0])) out.push(w);
  return out;
}
const REL = ["<", "\\le"];

export const intervalSubsetCases = spec<A>({
  key: "interval-subset-cases",
  format: "객관식",
  difficulty: "심화하",
  title: "문자가 든 이차부등식의 해의 집합의 포함관계",
  ability: "reasoning",
  plan: "A 를 a 와 k 의 크기로 나누어 구간으로 나타내고, 경우마다 A 의 끝이 B 에 드는 a 의 범위를 구해 모은다.",
  why: "a 와 k 의 크기로 경우를 나누어 A 를 나타내고, 두 집합의 끝이 같을 때의 포함과 A 가 공집합이나 한 점이 되는 경우를 함께 따져야 한다.",
  concepts: [1, 5, 8],
  pre: [QUAD_SYSTEM],
  bundle: "I",
  signed: true,
  prompt: [0, 1].flatMap((ca) =>
    [0, 1].map(
      (cb) =>
        `두 집합 $A=\\{x\\mid x^2-(a+@)x+@a${REL[ca]}0\\}$, $B=\\{x\\mid x^2+@x+@${REL[cb]}0\\}$에 대하여 $A\\subset B$가 되도록 하는 정수 $a$의 개수는?`,
    ),
  ),
  args: [],
  more: {
    domain: "k 는 −3 ~ 4, B 의 두 끝은 k 에서 1 ~ 5 떨어진 정수",
    when: "L<k<R. B 의 일차항 · 상수항과 A 의 k 가 0 이 아니다. 오답 넷이 서로 다르다.",
    branch: "A · B 의 끝 포함(넷)",
    load: "이차부등식 둘",
    each: () => {
      const out: A[] = [];
      const ks = [2, -1, 3, 1, -2, 4, -3];
      const gaps: [number, number][] = [[3, 2], [1, 4], [2, 2], [4, 1], [2, 5], [3, 3], [1, 2], [5, 2]];
      gaps.forEach(([g1, g2], i) => {
        const k = ks[i % ks.length];
        for (const [ca, cb] of [[1, 1], [1, 0], [0, 1], [0, 0]].slice(i % 4).concat([[1, 1], [1, 0], [0, 1], [0, 0]].slice(0, i % 4)))
          out.push([k, k - g1, k + g2, ca, cb]);
      });
      return out;
    },
    test: (k, l, r, ca, cb) => {
      if (!k || l + r === 0 || l * r === 0) return "계수가 0";
      // 세 경우(a<k · a=k · a>k)마다 맞는 정수가 있어야 한 경우를 통째로 빠뜨린 답이 정답과 갈린다
      const ok = count(k, l, r, ca, cb);
      if (!ok.some((a) => a < k) || !ok.some((a) => a > k)) return "한쪽 경우에 정수가 없음";
      return wrongH1(k, l, r, ca, cb).length < 4 && "오답이 모자람";
    },
    count: 10,
    twin: (k, l, r, ca, cb) => `${ca}${cb}:${[k - l, r - k].sort().join(",")}`,
    same: (k, l, r, ca, cb) => [`I:cases:${ca}${cb}:${[k - l, r - k].sort().join(",")}`],
    // 바탕 판단(끝이 B 에 든다)에서 a=k 인 경우를 뺀 수
    drop: (k, l, r, ca, cb) => count(k, l, r, ca, cb).length - 1,
    audit: (k, l, r, ca, cb) => {
      const n = count(k, l, r, ca, cb).length;
      return wrongH1(k, l, r, ca, cb).some(([v]) => v === n) && "오답이 정답과 같다";
    },
  },
  make(k, l, r, ca, cb) {
    const ok = count(k, l, r, ca, cb);
    const lt = ok.filter((a) => a < k);
    const gt = ok.filter((a) => a > k);
    const lowRule = ca && !cb ? `${l}<a` : `${l}\\le a`;
    const highRule = ca && !cb ? `a<${r}` : `a\\le ${r}`;
    const bText = cb ? `${l}\\le x\\le ${r}` : `${l}<x<${r}`;
    const aLess = ca ? `a\\le x\\le ${k}` : `a<x<${k}`;
    const aMore = ca ? `${k}\\le x\\le a` : `${k}<x<a`;
    return {
      branch: `A ${ca ? "닫힘" : "열림"} · B ${cb ? "닫힘" : "열림"}`,
      form: ca * 2 + cb,
      slots: [k, k, -(l + r), l * r],
      answer: `$${ok.length}$`,
      // B 의 끝이 들면(cb) 작은 오답이 넷이라 «작은 넷»이 정답을 ⑤에 둔다
      wrong: pickFour(wrongH1(k, l, r, ca, cb) as [number, string][], cb ? (ca ? 1 : 0) : 2),
      steps: [
        `$B=\\{x\\mid ${bText}\\}$이고, $A$의 부등식은 $(x-a)(x${k < 0 ? `+${-k}` : `-${k}`})${REL[ca]}0$이다.`,
        `(ⅰ) $a<${k}$이면 $A=\\{x\\mid ${aLess}\\}$이므로 $${lowRule}$이어야 한다. 이런 정수 $a$는 $${lt.length}$개이다.`,
        ca
          ? `(ⅱ) $a=${k}$이면 $A=\\{${k}\\}$이고 $${k}$는 $B$의 원소이므로 $A\\subset B$이다.`
          : `(ⅱ) $a=${k}$이면 $(x${k < 0 ? `+${-k}` : `-${k}`})^2<0$인 실수가 없어 $A=\\varnothing$이고, 공집합은 $B$의 부분집합이다.`,
        `(ⅲ) $a>${k}$이면 $A=\\{x\\mid ${aMore}\\}$이므로 $${highRule}$이어야 한다. 이런 정수 $a$는 $${gt.length}$개이다.`,
        `따라서 구하는 정수 $a$의 개수는 $${[lt.length, 1, gt.length].filter((v) => v > 0).join("+")}=${ok.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [ca, cb] = [Math.floor(form / 2), form % 2];
    const [k, mk, b, c] = slots.map(int);
    need(mk === k);
    const rs = range(-60, 60).filter((x) => x * x + b * x + c === 0);
    need(rs.length === 2, "B 의 끝이 정수가 아니다");
    const [l, r] = rs;
    const ins = (x: number) => (cb ? l <= x && x <= r : l < x && x < r);
    const ok = range(-60, 60).filter((a) => {
      if (a === k) return ca ? ins(k) : true;
      const [lo, hi] = [Math.min(a, k), Math.max(a, k)];
      const pts = ca ? [lo, hi] : [lo + 1e-6, hi - 1e-6];
      return pts.every(ins);
    });
    return res(ok.length, [l, r, ok.length]);
  },
});
