/**
 * 심화하 · 객관식 — 짝수 · 홀수로 나누어 재귀로 정의한 함수에서 f(n)=v 인 N 이하의 자연수 n 의 개수.
 * (첫 독립 검토 msg_3a4c64a7e00f — 표를 채우고 세는 한 가지 일이라 심화상에서 심화하로 옮기고, N 을 40 이하로 줄이며,
 * 거꾸로 세는 풀이를 해설에 함께 둔다. 같은 규칙(부호 · 배수를 걷은 p : q)은 f(1) · N · v 가 달라도 같은 문항으로 본다.)
 * 결정적인 판단(둘 이상): n 이 짝수인지 홀수인지에 따라 규칙을 골라 f(1)부터 차례로 값을 구하고(2n+1 은 n 에서 온다),
 * 1 부터 N 까지(N 을 넣어) 같은 값을 센다.
 * 흔한 오해(다섯 가운데 보기에 넷 — 다섯째 «두 규칙을 바로 앞의 수에서 잇기»는 정답 번호가 ④ · ③ 에 쏠려 더했다.
 * 모두 끝까지 다시 세어 audit 이 맞춘다): 홀수 규칙을 f(2n)에서 잇기(유형 «짝수와 홀수로 나누어
 * 정의한 함수의 함숫값»의 둘째 꼴과 헷갈림) · 두 규칙을 맞바꾸기 · 홀수 2n+1 을 반으로 나눌 때 n+1 로 올리기 ·
 * «N 이하»를 «N 미만»으로 읽기. 마지막 것이 다른 값이 되도록 f(N)=v 인 문항만 둔다.
 */
import { n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { gcd, steady } from "./kit";
import { grid, span, spread } from "../../common1/grid";

const VALUE = "m2-04-01-c3";
const SYMBOL = "m2-04-01-c5";

/** f(1)=a, 짝수 규칙의 p, 홀수 규칙의 q, 셀 범위 N, 셀 값 v */
type A = [a: number, p: number, q: number, N: number, v: number, o: number];
const signed = (v: number) => (v < 0 ? `${v}` : `+${v}`);
type Rule = "right" | "chain" | "swap" | "up" | "near";
/** 1 부터 N 까지의 값(아래에서 위로 채운다). 오해의 규칙도 같은 틀로. */
function table(
  a: number,
  p: number,
  q: number,
  N: number,
  rule: Rule = "right",
) {
  const f: number[] = [NaN, a];
  for (let m = 2; m <= N; m++) {
    const even = m % 2 === 0;
    const h = Math.floor(m / 2);
    f[m] =
      rule === "near"
        ? f[m - 1] + (even ? p : q)
        : even
          ? f[h] + (rule === "swap" ? q : p)
          : rule === "chain"
            ? f[m - 1] + q
            : rule === "swap"
              ? f[h] + p
              : rule === "up"
                ? f[h + 1] + q
                : f[h] + q;
  }
  return f;
}
const countOf = (f: readonly number[], v: number, upto: number) =>
  f.slice(1, upto + 1).filter((x) => x === v).length;
function counts(a: number, p: number, q: number, N: number, v: number) {
  const right = table(a, p, q, N);
  return {
    f: right,
    ans: countOf(right, v, N),
    wrongs: [
      countOf(table(a, p, q, N, "chain"), v, N),
      countOf(table(a, p, q, N, "swap"), v, N),
      countOf(table(a, p, q, N, "up"), v, N),
      countOf(right, v, N - 1),
      countOf(table(a, p, q, N, "near"), v, N),
    ],
  };
}
/** 보기에 드는 오답의 자리 — 다섯 가운데 o 번째를 뺀 넷(o 는 조건의 칸이라 같은 조건이 다섯 차례로 나란히 서고, 고르는 쪽이 덜 쓰인 정답 번호를 고른다) */
const shownOf = (o: number) => [0, 1, 2, 3, 4].filter((i) => i !== o);
const PROMPT =
  "자연수 전체의 집합에서 정의된 함수 $f$가 $f(1)=@$이고, 모든 자연수 $n$에 대하여 $f(2n)=f(n)@$, $f(2n+1)=f(n)@$를 만족시킨다. $@$ 이하의 자연수 $n$ 가운데 $f(n)=@$인 것의 개수는?";
function readSlots(slots: readonly string[]) {
  const [a, p, q, N, v] = slots.map((s) =>
    Number(String(s).replace(/^\+/, "")),
  );
  need([a, p, q, N, v].every(Number.isInteger) && N > 1, "정수가 아니다");
  return { a, p, q, N, v };
}
const slotsOf = (a: number, p: number, q: number, N: number, v: number) => [
  String(a),
  signed(p),
  signed(q),
  String(N),
  String(v),
];
/** 이진법으로 쓴 n 에서 맨 앞 1 을 뺀 0 · 1 의 개수 — audit 이 표를 쓰지 않고 다시 셀 때 */
function bits(n: number) {
  const s = n.toString(2).slice(1);
  return {
    zeros: [...s].filter((c) => c === "0").length,
    ones: [...s].filter((c) => c === "1").length,
  };
}
/** k·z 꼴의 항(앞에 부호를 붙인다) */
const term = (k: number, x: string) =>
  `${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${x}`;
const choose = (n: number, r: number): number =>
  r < 0 || r > n ? 0 : r === 0 ? 1 : (choose(n - 1, r - 1) * n) / r;
/**
 * 묻는 값에서 거꾸로 세는 풀이(검토 붙임 6): n 을 2 로 나눈 몫(홀수면 1 을 뺀 뒤)으로 바꾸어 1 이 될 때까지 짝수를 z 번,
 * 홀수를 o 번 지나면 f(n)=a+pz+qo 이다. z+o=ℓ 인 n 은 2^ℓ 이상 2^(ℓ+1) 미만이고, ℓ 번 가운데 홀수인 차례 o 번을
 * 고를 때마다 하나씩 정해진다.
 */
function backward(a: number, p: number, q: number, N: number, v: number) {
  const L = Math.floor(Math.log2(N));
  const pairs: { z: number; o: number; ns: number[]; all: number[] }[] = [];
  for (let l = 0; l <= L; l++)
    for (let o = 0; o <= l; o++) {
      const z = l - o;
      if (a + p * z + q * o !== v) continue;
      const all: number[] = [];
      for (let n = 2 ** l; n < 2 ** (l + 1); n++)
        if (bits(n).zeros === z && bits(n).ones === o) all.push(n);
      pairs.push({ z, o, ns: all.filter((n) => n <= N), all });
    }
  return { L, pairs };
}

/** 거꾸로 세는 풀이의 글 */
function backSteps(
  a: number,
  p: number,
  q: number,
  N: number,
  v: number,
  ans: number,
) {
  const { L, pairs } = backward(a, p, q, N, v);
  const expr = a
    ? `${a}${term(p, "z")}${term(q, "o")}`
    : `${term(p, "z")}${term(q, "o")}`.replace(/^\+/, "");
  const out = [
    `거꾸로 세어도 된다. $n$을 $2$로 나눈 몫(홀수이면 $1$을 뺀 뒤 $2$로 나눈 몫)으로 바꾸기를 $1$이 될 때까지 되풀이하며 짝수를 지난 횟수를 $z$, 홀수를 지난 횟수를 $o$라 하면 $f(n)=${expr}$이다.`,
    `$${N}$ 이하이면 $z+o\\le ${L}$이고, 이 가운데 $${expr}=${v}$인 $(z, o)$는 ${pairs.map(({ z, o }) => `$(${z}, ${o})$`).join(", ")}이다.`,
  ];
  const parts: number[] = [];
  for (const { z, o, ns, all } of pairs) {
    const l = z + o;
    parts.push(ns.length);
    if (l === 0) out.push(`$(z, o)=(0, 0)$이면 $n=1$이다.`);
    else if (2 ** (l + 1) - 1 <= N)
      out.push(
        `$(z, o)=(${z}, ${o})$이면 $n$은 $2^{${l}}$ 이상 $2^{${l + 1}}$ 미만이고, 내려가는 $${l}$번 가운데 홀수인 차례 $${o}$번을 고를 때마다 하나씩 정해지므로 $${"{}"}_{${l}}\\mathrm{C}_{${o}}=${choose(l, o)}$개이다.`,
      );
    else {
      // 그런 n 을 찾는 길(재검토 137 ~ 144): 1 에서 시작해 «2배 하기» z 번과 «2배 하고 1 더하기» o 번을 늘어놓아 만든
      // 수를 작은 것부터 쓴다. N 을 넘는 첫 수까지 적고, 그 뒤에 더 있을 때만 «…»를 붙인다.
      const shown = all.slice(0, ns.length + 1);
      const list = `${shown.join(", ")}${all.length > shown.length ? ", \\ldots" : ""}`;
      out.push(
        `$(z, o)=(${z}, ${o})$이면 $n$은 $2^{${l}}$ 이상 $2^{${l + 1}}$ 미만이다. $1$에서 시작해 $2$배 하기 $${z}$번과 $2$배 하고 $1$ 더하기 $${o}$번을 늘어놓아 만든 수를 작은 것부터 쓰면 $${list}$이고, ` +
          (ns.length
            ? `$${N}$ 이하인 것은 $${ns.length}$개이다.`
            : `가장 작은 것이 $${N}$보다 커서 $${N}$ 이하인 것은 없다.`),
      );
    }
  }
  const seen = parts.filter((k) => k > 0);
  if (seen.length > 1)
    out.push(`이것을 모두 더해도 $${seen.join("+")}=${ans}$이다.`);
  return out;
}

export const recurCount = spec<A>({
  key: "recursive-function-equal-values-count",
  format: "객관식",
  difficulty: "심화하",
  title: "재귀로 정의한 함수에서 함숫값이 같은 원소의 개수",
  ability: "reasoning",
  plan: "n 이 짝수인지 홀수인지에 따라 규칙을 골라 f(1)부터 차례로 함숫값을 구해 표로 만들고, N 이하에서 f(n)=v 인 것을 센다.",
  why: "f(2n)과 f(2n+1)은 모두 f(n)에서 오므로 f(n)을 알면 f(2n), f(2n+1)을 함께 구할 수 있고, 2n+1 을 2로 나눈 몫은 n 이다. 셀 범위는 1 부터 N 까지이다.",
  concepts: [3],
  pre: [VALUE, SYMBOL],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "f(1)은 −1 ~ 2, p · q 는 −3 ~ 3 에서 0 이 아니고 서로 다름, N 은 20 ~ 40, v 는 f(N)",
    when: "f(N)=v 이고 개수가 3 ~ 9 이다. 다섯 오해(홀수 규칙을 f(2n)에서 잇기 · 두 규칙을 맞바꾸기 · 2n+1 을 반으로 나눌 때 올리기 · N 을 빼고 세기 · 두 규칙을 바로 앞의 수에서 잇기) 가운데 보기에 드는 넷으로 끝까지 센 값이 서로 다르고 정답과도 다르다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "두 규칙의 더하는 수가 같은 부호 / 다른 부호",
    load: "함숫값의 절댓값 15 이하",
    each: () =>
      spread(
        grid(
          [-3, -2, -1, 0, 1, 2, 3],
          [-3, -2, -1, 1, 2, 3],
          [-3, -2, -1, 1, 2, 3],
          span(20, 42),
        )
          .filter(([, p, q]) => p !== q)
          .map(([a, p, q, N]) => [a, p, q, N, table(a, p, q, N)[N]]),
        "h2-0301-recur-count",
      ).flatMap((x) => [0, 1, 2, 3, 4].map((o) => [...x, o])) as A[],
    test: (a, p, q, N, v, o) => {
      const { f, ans, wrongs: all } = counts(a, p, q, N, v);
      const wrongs = shownOf(o).map((i) => all[i]);
      const slots = slotsOf(a, p, q, N, v);
      return (
        (f.slice(1).some((x) => Math.abs(x) > 15) && "함숫값이 큼") ||
        ((ans < 3 || ans > 9) && "개수가 3 ~ 9 가 아님") ||
        (new Set([ans, ...wrongs]).size < 5 && "보기가 겹침") ||
        (wrongs.some((w) => w === 0) && "오답이 0") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, (s) => {
          const r = readSlots(s);
          return String(countOf(table(r.a, r.p, r.q, r.N), r.v, r.N));
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    // 오답마다 표를 쓰지 않고(이진법의 0 · 1 의 개수로, 올리는 것만 위에서 아래로 되짚어) 다시 세어 보기의 값과 맞춘다.
    audit: (a, p, q, N, v, o) => {
      const ns = [...Array(N).keys()].map((i) => i + 1);
      const right = (n: number) => a + p * bits(n).zeros + q * bits(n).ones;
      const chain = (n: number) =>
        a + p * (bits(n).zeros + bits(n).ones) + q * bits(n).ones;
      const swap = (n: number) => a + q * bits(n).zeros + p * bits(n).ones;
      const up = (n: number): number =>
        n === 1 ? a : n % 2 === 0 ? up(n / 2) + p : up((n + 1) / 2) + q;
      const c = (g: (n: number) => number, upto = N) =>
        ns.filter((n) => n <= upto && g(n) === v).length;
      // 바로 앞의 수에서 잇기: f(m)=a+p·(2 ~ m 의 짝수의 개수)+q·(3 ~ m 의 홀수의 개수)
      const near = (n: number) =>
        a + p * Math.floor(n / 2) + q * Math.floor((n - 1) / 2);
      const want = [c(chain), c(swap), c(up), c(right, N - 1), c(near)];
      const { ans, wrongs } = counts(a, p, q, N, v);
      if (c(right) !== ans)
        return `정답을 다시 센 값이 다름 ${c(right)} / ${ans}`;
      const back = backward(a, p, q, N, v).pairs.reduce(
        (sum, { ns }) => sum + ns.length,
        0,
      );
      if (back !== ans) return `거꾸로 센 값이 다름 ${back} / ${ans}`;
      if (wrongs.some((w, i) => w !== want[i]))
        return `오답의 값이 오해와 다름 ${wrongs} / ${want}`;
      if (shownOf(o).some((i) => wrongs[i] === ans))
        return "오답이 정답과 같음";
      return false;
    },
    twin: (...args) => args.join("|"),
    // 두 규칙이 같으면(부호를 바꾸거나 같은 수로 나눈 p : q 가 같으면) f(1)을 옮기거나 N · v 를 바꾸어도 같은 표를 쓰는
    // 같은 문항이다(검토 184 · 186, 189 · 193, 190 = 192).
    same: (_a, p, q) => {
      const g = gcd(Math.abs(p), Math.abs(q)) || 1;
      const s = p > 0 ? 1 : -1;
      return [`h2f1:recurcount:${(s * p) / g},${(s * q) / g}`];
    },
    count: 10,
  },
  make(a, p, q, N, v, o) {
    const { f, ans, wrongs } = counts(a, p, q, N, v);
    const hits = f
      .map((x, n) => [x, n] as const)
      .filter(([x, n]) => n >= 1 && n <= N && x === v)
      .map(([, n]) => n);
    // `counts().wrongs` 의 차례와 같다. 보기에는 o 번째를 뺀 넷이 든다.
    const whys: [string, string][] = [
      [
        `$${wrongs[0]}$`,
        `$f(2n+1)$을 $f(2n)${signed(q)}$로 구해 표를 만들고 센 값이다.`,
      ],
      [
        `$${wrongs[1]}$`,
        `두 규칙을 맞바꾸어 $f(2n)=f(n)${signed(q)}$, $f(2n+1)=f(n)${signed(p)}$로 표를 만들고 센 값이다.`,
      ],
      [
        `$${wrongs[2]}$`,
        `홀수 $2n+1$을 $2$로 나눌 때 몫을 $n+1$로 올려 $f(2n+1)=f(n+1)${signed(q)}$로 구하고 센 값이다.`,
      ],
      [
        `$${wrongs[3]}$`,
        `«$${N}$ 이하»를 «$${N}$ 미만»으로 읽어 $f(${N})=${v}$인 $n=${N}$을 세지 않은 값이다.`,
      ],
      [
        `$${wrongs[4]}$`,
        `두 규칙을 바로 앞의 수에서 잇는 것으로 읽어, 짝수 $m$이면 $f(m)=f(m-1)${signed(p)}$, 홀수 $m$이면 $f(m)=f(m-1)${signed(q)}$로 표를 만들고 센 값이다.`,
      ],
    ];
    const rows: string[] = [];
    for (let lo = 2; lo <= N; lo *= 2) {
      const hi = Math.min(2 * lo - 1, N);
      rows.push(
        `$${lo}\\le n\\le ${hi}$일 때 $f(n)$의 값은 차례로 $${f.slice(lo, hi + 1).join(", ")}$이다.`,
      );
    }
    return {
      branch:
        p * q > 0
          ? "두 규칙의 더하는 수가 같은 부호"
          : "두 규칙의 더하는 수가 다른 부호",
      slots: slotsOf(a, p, q, N, v),
      answer: `$${ans}$`,
      steps: [
        `$f(2n)$과 $f(2n+1)$은 모두 $f(n)$에서 구하므로, $f(1)=${a}$부터 $f(n)$을 알면 $f(2n)=f(n)${signed(p)}$, $f(2n+1)=f(n)${signed(q)}$를 차례로 구할 수 있다.`,
        `예를 들어 $f(2)=f(1)${signed(p)}=${f[2]}$, $f(3)=f(1)${signed(q)}=${f[3]}$, $f(${N})=f(${Math.floor(N / 2)})${signed(N % 2 ? q : p)}=${f[N]}$이다.`,
        ...rows,
        `따라서 $${N}$ 이하의 자연수 가운데 $f(n)=${v}$인 것은 $n=${hits.join("$, $")}$로 $${ans}$개이다.`,
        ...backSteps(a, p, q, N, v, ans),
      ],
      wrong: shownOf(o).map((i) => whys[i]),
    };
  },
  check(slots, _form, choices) {
    // 인쇄된 f(1) · 두 규칙 · N · v 를 읽어 표를 다시 만들고 센다.
    const { a, p, q, N, v } = readSlots(slots.map(String));
    const f = table(a, p, q, N);
    const ans = `$${countOf(f, v, N)}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return res(ans, [num(f[N])]);
  },
});
