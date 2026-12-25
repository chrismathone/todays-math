/**
 * 7-4 두 직선의 위치 관계 — 일반형의 계수로 고르기 (기본 · 객관식 ㄱㄴㄷ · 그림 없음). 설계 §2 #7-4.
 *
 * 묶음 B «일반형의 계수 조건». 판단: ax+by+c=0, a'x+b'y+c'=0 에서 평행 a/a'=b/b'≠c/c' · 일치 a/a'=b/b'=c/c' ·
 * 수직 aa'+bb'=0. 계수가 0 이면 비례식을 쓰지 않고 x=k · y=k 꼴로 본다.
 * <보기>의 세 쌍: 묻는 관계인 쌍 · 막을 오해의 쌍(늘 넣는다) · 셋째 쌍(묻는 관계인 것도 아닌 것도 있다).
 * 막을 오해: 평행을 물으면 일치하는 쌍 · 수직을 물으면 aa'−bb'=0 인 쌍 · 일치를 물으면 상수항의 비만 다른 평행한 쌍.
 * 그 쌍을 넣은 묶음이 늘 오답 보기의 첫째다.
 * 갈래(form): 묻는 관계(평행 · 일치 · 수직) × 계수가 0 인 직선이 있는가.
 * 같은 수: 묻는 관계 · 계수 0 · 셋째 쌍의 종류 · 참의 꼴 · 정답 쌍의 |a|, |b| (머리 `rp:`).
 */
import { n, need, res } from "../../check";
import { lastSound, spec } from "../../spec";
import {
  coincideOf,
  fr,
  gcd,
  guard,
  lineTex,
  parallelOf,
  perpendicularOf,
  r,
  readLine,
  wr,
  type Line,
} from "./kit";

const KEY = "relation-pick";
const ASKS = ["평행", "일치", "수직"] as const;
const L3 = ["ㄱ", "ㄴ", "ㄷ"];
type Ask = 0 | 1 | 2;
/** ask · zero · 셋째 쌍의 종류 번호 · 놓는 차례(0 ~ 5) · 세 쌍의 바탕 직선 번호 */
type Args = [
  ask: number,
  zero: number,
  third: number,
  order: number,
  i0: number,
  i1: number,
  i2: number,
];
type Kind = "P" | "C" | "V" | "M" | "F" | "R";

/** 바탕 직선: a 1 ~ 4 · b ±1 ~ ±4 · 서로소 · |a|≠|b| · c ±2, ±3, ±5 */
const POOL: Line[] = (() => {
  const out: Line[] = [];
  for (let a = 1; a <= 4; a++)
    for (const b of [-4, -3, -2, -1, 1, 2, 3, 4])
      for (const c of [-5, -3, -2, 2, 3, 5])
        if (gcd(a, b) === 1 && a !== Math.abs(b)) out.push([a, b, c]);
  return out;
})();
const sg = (v: number) => (v > 0 ? 1 : -1);
/** 바탕 직선 u 에서 짓는 둘째 직선(계수 0 이 없는 쌍) */
function partner(kind: Kind, [a, b, c]: Line, t: number): Line {
  switch (kind) {
    case "P":
      return [t * a, t * b, c + sg(c)];
    case "C":
      return [t * a, t * b, t * c];
    case "V":
      return [b, -a, c + sg(c)];
    case "M":
      return [b, a, -c];
    case "F":
      return [a, -b, c - sg(c)];
    case "R":
      return [t * a, -b, t * c];
  }
}
const RIGHT: Record<Ask, Kind> = { 0: "P", 1: "C", 2: "V" };
const TRAP: Record<Ask, Kind> = { 0: "C", 1: "P", 2: "M" };
const THIRD: Record<Ask, Kind[]> = {
  0: ["P", "V", "M", "R"],
  1: ["C", "R", "M"],
  2: ["V", "F", "P"],
};
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
const REL: Record<Kind, number> = { P: 0, C: 1, V: 2, M: 3, F: 3, R: 3 };

type Pair = {
  kind: Kind;
  u: Line;
  v: Line;
  zero: boolean;
  role: "right" | "trap" | "third";
};
function pairsOf(...x: Args) {
  const [askN, zero, thirdN, order, ...ids] = x;
  const ask = askN as Ask;
  const third = THIRD[ask][thirdN % THIRD[ask].length]!;
  const roles = [
    ["right", RIGHT[ask]],
    ["trap", TRAP[ask]],
    ["third", zero && ask === 2 ? "P" : third],
  ] as const;
  const made = roles.map(([role, kind], j): Pair => {
    const id = ids[j]!;
    const u = POOL[id % POOL.length]!;
    const t = 2 + (id % 2);
    // 계수 0: 평행 · 일치는 정답 쌍과 오해의 쌍 · 수직은 정답 쌍(x=k 와 y=k)과 셋째 쌍(둘 다 x축에 평행)
    const z =
      zero === 1 &&
      (role === "right" ||
        (ask !== 2 && role === "trap") ||
        (ask === 2 && role === "third"));
    if (!z) return { kind, u, v: partner(kind, u, t), zero: false, role };
    const [a, b, c] = u;
    const base: Line = id % 2 === 0 ? [0, Math.abs(b), c] : [a, 0, c];
    if (kind === "V")
      return {
        kind,
        u: [0, Math.abs(b), c],
        v: [a, 0, -c + sg(c)],
        zero: true,
        role,
      };
    if (kind === "C")
      return {
        kind,
        u: base,
        v: [t * base[0], t * base[1], t * c],
        zero: true,
        role,
      };
    const flat: Line = ask === 2 ? [0, Math.abs(b), c] : base;
    return {
      kind,
      u: flat,
      v: [t * flat[0], t * flat[1], c + sg(c)],
      zero: true,
      role,
    };
  });
  const pairs = ORDERS[order % 6]!.map((k) => made[k]!);
  const ok = pairs.map((p) => REL[p.kind] === ask);
  return { ask, zero, third: roles[2][1], pairs, ok };
}
/** 지면의 꼴: x의 계수(없으면 y의 계수)를 양수로 */
const show = (L: Line): Line =>
  (L[0] || L[1]) < 0 ? [-L[0], -L[1], -L[2]] : L;
const tex = (L: Line) => lineTex(show(L));
const relOf = (u: readonly number[], v: readonly number[]) =>
  coincideOf(u, v) ? 1 : parallelOf(u, v) ? 0 : perpendicularOf(u, v) ? 2 : 3;
const say = (s: readonly number[]) => s.map((i) => L3[i]).join(", ");
/** 검산이 적는 중간값(유리수의 글)과 해설에 쓰이는 aa'+bb' — 변조를 견주는 데 쓴다 */
function valuesOf(lines: readonly (readonly number[])[]) {
  const out: string[] = [];
  const key = (p: number, q: number) => r(p, q).join("/");
  for (let i = 0; i < 3; i++) {
    const u = lines[2 * i]!;
    const v = lines[2 * i + 1]!;
    const [a, b, c] = u as [number, number, number];
    const [a2, b2, c2] = v as [number, number, number];
    if ([a, b, a2, b2].includes(0)) {
      for (const L of [u, v])
        out.push(L[0] === 0 ? key(-L[2]!, L[1]!) : key(-L[2]!, L[0]!));
      continue;
    }
    if (a * b2 === a2 * b) {
      out.push(key(a, a2), key(b, b2), key(c, c2));
      continue;
    }
    const det = a * b2 - a2 * b;
    out.push(
      key(a, a2),
      key(b, b2),
      key(-c * b2 + c2 * b, det),
      key(-a * c2 + a2 * c, det),
    );
  }
  return out;
}
const relSet = (lines: readonly (readonly number[])[], ask: number) =>
  [0, 1, 2]
    .filter((i) => relOf(lines[2 * i]!, lines[2 * i + 1]!) === ask)
    .join();
/**
 * 변조 시늉: 계수 하나를 1 키우거나 부호를 바꾸거나 우변을 1 로 바꾸어도 답이 같고 중간값이 모두 해설에 이미 있는
 * 수이면, 그 수는 답에도 해설에도 닿지 않는 것이다 — 그런 조건은 거른다.
 */
function idleSomewhere(
  lines: readonly (readonly number[])[],
  ask: number,
): boolean {
  const seen = new Set([...valuesOf(lines), "0/1"]);
  for (let i = 0; i < 3; i++) {
    const [a, b] = lines[2 * i]! as [number, number];
    const [a2, b2] = lines[2 * i + 1]! as [number, number];
    if (![a, b, a2, b2].includes(0) && a * b2 !== a2 * b)
      seen.add(`${a * a2 + b * b2}/1`);
  }
  const answer = relSet(lines, ask);
  for (let j = 0; j < 6; j++)
    for (let k = 0; k < 3; k++) {
      const v = lines[j]![k]!;
      const nexts = v === 0 ? [] : [v + Math.sign(v), -v];
      if (k === 2) nexts.push(v - 1);
      for (const w of nexts) {
        const next = lines.map((L, t) =>
          t === j ? L.map((x, s) => (s === k ? w : x)) : L,
        );
        if (next.some((L) => L[0] === 0 && L[1] === 0)) continue;
        if (relSet(next, ask) !== answer) continue;
        if (valuesOf(next).every((x) => seen.has(x))) return true;
      }
    }
  return false;
}
/** 평행하지 않은 두 직선의 교점(크라메르) */
function meetOf([a, b, c]: readonly number[], [a2, b2, c2]: readonly number[]) {
  const det = a! * b2! - a2! * b!;
  return [r(-c! * b2! + c2! * b!, det), r(-a! * c2! + a2! * c!, det)] as const;
}

/** 한 쌍의 판단 글 */
function reason(p: Pair): string {
  const u = show(p.u);
  const v = show(p.v);
  const [a, b, c] = u;
  const [a2, b2, c2] = v;
  const rel = relOf(u, v);
  if ([a, b, a2, b2].includes(0)) {
    const form = (L: Line) =>
      L[0] === 0 ? `$y=${fr(r(-L[2], L[1]))}$` : `$x=${fr(r(-L[2], L[0]))}$`;
    const what =
      rel === 1
        ? "같은 직선이다"
        : rel === 0
          ? "서로 평행하다"
          : "서로 수직이다";
    return `두 직선은 각각 ${form(u)}, ${form(v)}이므로 ${what}`;
  }
  const ratio = (s: number, t: number) => `\\dfrac{${s}}{${t}}`;
  if (rel === 1)
    return `$${ratio(a, a2)}=${ratio(b, b2)}=${ratio(c, c2)}$이므로 두 직선은 일치한다`;
  if (rel === 0)
    return `$${ratio(a, a2)}=${ratio(b, b2)}\\ne${ratio(c, c2)}$이므로 두 직선은 평행하다`;
  const dot = `${a}\\times ${wr(a2)}+${wr(b)}\\times ${wr(b2)}`;
  const [px, py] = meetOf(u, v);
  const meet = `$${ratio(a, a2)}\\ne${ratio(b, b2)}$이므로 두 직선은 $x=${fr(px)}$, $y=${fr(py)}$인 한 점에서 만나고`;
  if (rel === 2) return `${meet}, $aa'+bb'=${dot}=0$이므로 수직이다`;
  return `${meet}, $aa'+bb'=${dot}=${a * a2 + b * b2}$이므로 수직이 아니다`;
}
/** 묻는 관계가 아닌 쌍을 묻는 관계로 본 잘못 */
function slip(ask: Ask, p: Pair, bySlope = false): string {
  const u = show(p.u);
  const v = show(p.v);
  const [a, b] = u;
  const [a2, b2] = v;
  const name = ASKS[ask];
  // 재검토 HC20107a-5: «일치이라» → «일치한다고»
  const said = ask === 1 ? "일치한다고 했다" : `${name}이라 했다`;
  // 재검토 HC20107a-6: 계수가 0 인 쌍은 해설처럼 x=k · y=k 꼴로 말한다
  const kForm = (L: Line) =>
    L[0] === 0 ? `y=${fr(r(-L[2], L[1]))}` : `x=${fr(r(-L[2], L[0]))}`;
  const axis = (L: Line) => (L[0] === 0 ? "$x$축" : "$y$축");
  const ro = (t: string) => (lastSound(t) === 1 ? "으로" : "로");
  const eun = (t: string) => (lastSound(t) ? "은" : "는");
  if (p.zero && p.kind === "C" && ask === 0)
    return `두 직선이 모두 $${kForm(u)}$${ro(kForm(u))} 일치하는데, ${axis(u)}에 평행한 것만 보고 서로 평행하다고 했다`;
  if (p.zero && p.kind === "P" && ask === 1)
    return `두 직선 $${kForm(u)}$, $${kForm(v)}$${eun(kForm(v))} 서로 평행한데, 둘 다 ${axis(u)}에 평행한 것만 보고 일치한다고 했다`;
  // 재검토 HC20107a-2: 함께 고른 수직인 쌍이 aa'−bb'=0 을 따르지 않으면, 그 실수로는 이 묶음이 나오지 않는다
  if (p.kind === "M" && ask === 2 && bySlope)
    return `두 직선의 기울기 $${fr(r(-a, b))}$, $${fr(r(-a2, b2))}$의 곱은 $${fr(r(a * a2, b * b2))}$인데, 부호를 살피지 않고 수직이라 했다`;
  switch (p.kind) {
    case "C":
      return ask === 0
        ? "세 계수의 비가 모두 같아 두 직선이 일치하는데, $x$, $y$의 계수의 비만 보고 평행이라 했다"
        : "세 계수의 비가 모두 같아 일치하는 두 직선을 수직이라 했다";
    case "P":
      if (p.zero && ask === 2)
        return `두 직선의 $x$의 계수가 모두 $0$이어서 $aa'=0$만 보고 수직이라 했다. $bb'=${b * b2}$이므로 $aa'+bb'\\ne0$이고 두 직선은 평행하다`;
      return ask === 1
        ? "$x$, $y$의 계수의 비는 같지만 상수항의 비가 달라 평행한데, 일치라 했다"
        : "$x$, $y$의 계수의 비가 같아 평행한 두 직선을 수직이라 했다";
    case "V":
      return `$aa'+bb'=0$이어서 수직인 두 직선을 ${said}`;
    case "M":
      return ask === 2
        ? `$aa'-bb'=${a}\\times ${wr(a2)}-${wr(b)}\\times ${wr(b2)}=0$을 수직의 조건으로 보았다. $aa'+bb'=${a * a2 + b * b2}$이다`
        : `$x$의 계수와 $y$의 계수를 엇갈려 견주어 비가 같다고 보아 ${said}`;
    case "F":
      return `기울기가 $${fr(r(-a, b))}$, $${fr(r(-a2, b2))}$로 부호만 반대인 두 직선을 수직이라 했다. 기울기의 곱은 $${fr(r(-(a * a2), b * b2))}$이다`;
    case "R":
      return `$x$의 계수와 상수항의 비만 같은 것을 보고 ${said}. $y$의 계수의 비는 다르다`;
  }
}
/** 오답 묶음 넷: 오해의 쌍을 더한 묶음이 첫째, 나머지는 틀린 판단이 적은 차례 */
function wrongsOf(ask: Ask, pairs: Pair[], ok: boolean[]): [string, string][] {
  const truth = [0, 1, 2].filter((i) => ok[i]);
  const trapAt = pairs.findIndex((p) => p.role === "trap");
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const miss = (s: number[]) =>
    [0, 1, 2].filter((i) => s.includes(i) !== ok[i]);
  const trapSet = [...truth, trapAt].sort();
  const rest = sets
    .filter((s) => miss(s).length && say(s) !== say(trapSet))
    .sort((p, q) => miss(p).length - miss(q).length);
  // aa'−bb'=0 으로 보면 함께 고른 수직인 쌍이 빠져야 하는가
  const minusOff = (s: number[]) =>
    s.some((j) => {
      if (!ok[j]) return false;
      const [a, b] = show(pairs[j]!.u);
      const [a2, b2] = show(pairs[j]!.v);
      return a * a2 - b * b2 !== 0;
    });
  const why = (s: number[]) =>
    miss(s)
      .map((i) =>
        ok[i]
          ? `${L3[i]}에서 ${reason(pairs[i]!)}. 이것을 빠뜨렸다.`
          : `${L3[i]}에서 ${slip(ask, pairs[i]!, minusOff(s))}.`,
      )
      .join(" ");
  return [trapSet, ...rest].slice(0, 4).map((s) => [say(s), why(s)]);
}
const keyOf = (...x: Args) => {
  const { ask, zero, third, pairs, ok } = pairsOf(...x);
  const right = pairs.find((p) => p.role === "right")!;
  const [lo, hi] = [Math.abs(right.u[0]), Math.abs(right.u[1])].sort(
    (s, t) => s - t,
  );
  return `rp:${ask}:${zero}:${third}:${ok.filter(Boolean).length}:${lo}:${hi}`;
};

export const relationPick = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "두 직선의 위치 관계 — 일반형의 계수로 고르기",
  ability: "understanding",
  plan: "<보기>의 두 직선마다 x, y 의 계수의 비와 상수항의 비를 견주고, 수직은 aa'+bb' 의 값으로 가린다.",
  why: "일반형의 계수만으로 평행 · 일치 · 수직을 가르는 판단을 세 쌍에 쓴다. 계수가 0 이면 x=k · y=k 꼴로 본다.",
  concepts: [3, 1, 2],
  pre: ["HC20105"],
  bundle: "일반형의 계수 조건",
  prompt: ["서로 평행한", "일치하는", "서로 수직인"].map(
    (w) =>
      `<보기>에서 두 직선이 ${w} 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$, $@$\nㄴ. $@$, $@$\nㄷ. $@$, $@$`,
  ),
  args: [],
  more: {
    domain:
      "바탕 직선의 x의 계수 1 ~ 4, y의 계수 ±1 ~ ±4(서로소 · 절댓값이 다름), 상수항 ±2 · ±3 · ±5, 배수 2 · 3",
    when: "<보기>에 묻는 관계인 쌍이 하나 또는 둘이다. 평행을 물으면 일치하는 쌍이, 수직을 물으면 aa'−bb'=0 인 쌍이, 일치를 물으면 평행한 쌍이 늘 있다. 세 쌍의 첫 직선이 서로 다르다.",
    branch: "평행 · 일치 · 수직 × 계수 0 이 있음 · 없음",
    load: "계수의 절댓값은 15 이하",
    each: () => {
      // 번호를 고르는 결정적인 차례(선형 합동) — 같은 판에서 늘 같은 후보
      const out: Args[] = [];
      let h = 11;
      const next = (m: number) => {
        h = (h * 1103515245 + 12345) % 2147483648;
        return Math.floor(h / 65536) % m;
      };
      for (let n = 0; n < 6000; n++) {
        const ask = n % 3;
        const zero = Math.floor(n / 3) % 2;
        out.push([
          ask,
          zero,
          next(4),
          next(6),
          next(POOL.length),
          next(POOL.length),
          next(POOL.length),
        ]);
      }
      return out;
    },
    test: (...x) => {
      const { ask, pairs, ok } = pairsOf(...x);
      if (new Set(pairs.map((p) => tex(p.u))).size !== 3)
        return "첫 직선이 겹친다";
      if (pairs.some((p) => [...p.u, ...p.v].some((v) => Math.abs(v) > 15)))
        return "계수가 크다";
      if (pairs.some((p) => tex(p.u) === tex(p.v)))
        return "한 쌍의 두 직선이 글자 그대로 같다";
      for (const p of pairs)
        if (relOf(p.u, p.v) !== REL[p.kind])
          return `${p.kind} 쌍의 관계가 어긋난다`;
      if (pairs.filter((p, i) => (relOf(p.u, p.v) === ask) !== ok[i]).length)
        return "참의 꼴이 어긋난다";
      if (
        idleSomewhere(
          pairs.flatMap((p) => [show(p.u), show(p.v)]),
          ask,
        )
      )
        return "바꾸어도 답과 중간값이 같은 수가 있다";
      return false;
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 묶음의 판단을 빼면(평행 · 일치에서 상수항을 안 견줌 · 수직을 aa'−bb'=0 으로) 오해의 쌍을 넣은 묶음이 된다
    drop: (...x) => {
      const { ask, pairs, ok } = pairsOf(...x);
      return wrongsOf(ask, pairs, ok)[0]![0];
    },
    audit: (...x) => {
      const { ask, pairs, ok } = pairsOf(...x);
      // 다른 길: 기울기와 y절편(또는 x=k · y=k)으로 다시 가린다
      const slope = (L: Line) => (L[1] === 0 ? null : r(-L[0], L[1]));
      const rel2 = (u: Line, v: Line) => {
        const m = slope(u);
        const n = slope(v);
        if (m === null || n === null) {
          if (m === null && n === null)
            return u[2] * v[0] === v[2] * u[0] ? 1 : 0;
          return (m === null ? n! : m)[0] === 0 ? 2 : 3;
        }
        if (m[0] === n[0] && m[1] === n[1]) {
          const cu = r(-u[2], u[1]);
          const cv = r(-v[2], v[1]);
          return cu[0] === cv[0] && cu[1] === cv[1] ? 1 : 0;
        }
        const pr = r(m[0] * n[0], m[1] * n[1]);
        return pr[0] === -1 && pr[1] === 1 ? 2 : 3;
      };
      return pairs.every((p, i) => (rel2(p.u, p.v) === ask) === ok[i])
        ? false
        : "기울기로 다시 가린 참의 꼴이 다르다";
    },
  },
  make(...x) {
    const { ask, zero, pairs, ok } = pairsOf(...x);
    const answer = say([0, 1, 2].filter((i) => ok[i]));
    const word = ["서로 평행한", "일치하는", "서로 수직인"][ask]!;
    const steps = [
      "두 직선 $ax+by+c=0$, $a'x+b'y+c'=0$은 $\\dfrac{a}{a'}=\\dfrac{b}{b'}\\ne\\dfrac{c}{c'}$이면 평행하고, $\\dfrac{a}{a'}=\\dfrac{b}{b'}=\\dfrac{c}{c'}$이면 일치하고, $aa'+bb'=0$이면 수직이다. 계수에 $0$이 있으면 비례식을 쓰지 않고 직선을 $x=k$ 또는 $y=k$ 꼴로 고쳐 본다.",
      ...pairs.map((p, i) => `${L3[i]}. ${reason(p)}.`),
      `따라서 두 직선이 ${word} 것은 ${answer}이다.`,
    ];
    return guard({
      branch: `${ASKS[ask]}${zero ? " · 계수 0" : ""}`,
      form: ask,
      slots: pairs.flatMap((p) => [tex(p.u), tex(p.v)]),
      answer,
      steps,
      wrong: wrongsOf(ask, pairs, ok),
    });
  },
  check(slots, form) {
    // 인쇄된 세 쌍의 계수를 읽어 묻는 관계(평행 · 일치 · 수직)인 것을 고른다
    need(slots.length === 6, "<보기>의 직선이 여섯이 아닙니다.");
    const lines = slots.map(readLine);
    const hit = [0, 1, 2].filter(
      (i) => relOf(lines[2 * i]!, lines[2 * i + 1]!) === form,
    );
    need(hit.length > 0, "묻는 관계인 쌍이 없습니다.");
    // 중간값: 계수가 0 이면 x=k · y=k 의 k, 평행 · 일치면 세 계수의 비, 만나면 두 계수의 비와 교점
    const facts = [0, 1, 2].map((i) => {
      const u = lines[2 * i]!;
      const v = lines[2 * i + 1]!;
      const [a, b, c] = u;
      const [a2, b2, c2] = v;
      if ([a, b, a2, b2].includes(0))
        return [u, v].map((L) =>
          L[0] === 0 ? n(-L[2]!, L[1]!) : n(-L[2]!, L[0]!),
        );
      if (parallelOf(u, v)) return [n(a, a2), n(b, b2), n(c, c2)];
      const det = a * b2 - a2 * b;
      return [
        n(a, a2),
        n(b, b2),
        n(-c * b2 + c2 * b, det),
        n(-a * c2 + a2 * c, det),
      ];
    });
    return res(say(hit), ...facts);
  },
});
