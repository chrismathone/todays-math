import type { ReasoningCase } from "../types";
import { coefficient, mark, medium, read, root } from "./shared";

// Each signed entry is one printed term. For example -8 denotes -sqrt(8).
const triples = [
  [[8], [2, 3], [12]],
  [
    [2, 3],
    [32, -12],
    [8, 3],
  ],
  [
    [8, -112],
    [18, -112],
    [-2, -63],
  ],
  [
    [2, -27],
    [18, -75],
    [8, -48],
  ],
  [[28, -27], [7], [7, -3]],
  [[-32], [-2, -27], [-8, -27]],
  [
    [-8, -27],
    [-50, -3],
    [2, -75],
  ],
  [
    [28, -8],
    [2, 7],
    [28, -18],
  ],
  [[3, -8], [-12], [2, -12]],
  [[-75], [3, -80], [-12, -20]],
  [[3], [-2], [18, -75]],
  [[-2, -3], [8], [75]],
];

type Pair = [number, number];
function extract(n: number) {
  let k = Math.floor(Math.sqrt(Math.abs(n)));
  while (Math.abs(n) % (k * k)) k--;
  return { factor: Math.sign(n) * k, d: Math.abs(n) / (k * k) };
}
const difference = ([p, q]: Pair, [r, s]: Pair): Pair => [p - r, q - s];

function make(terms: number[][]): ReasoningCase {
  const bases = [...new Set(terms.flat().map((n) => extract(n).d))].sort(
    (a, b) => a - b,
  );
  if (bases.length !== 2) throw Error("서로 다른 두 근호가 필요합니다.");
  const [d, e] = bases;
  const simplify = (row: number[]) => {
    const pair: Pair = [0, 0];
    for (const n of row) {
      const { factor, d } = extract(n);
      pair[bases.indexOf(d)] += factor;
    }
    return pair;
  };
  function format([u, v]: Pair) {
    const left = u ? `${coefficient(u)}${root(d)}` : "";
    const right = v ? `${coefficient(v)}${root(e)}` : "";
    if (!u || !v) return left || right || "0";
    if (u < 0 && v > 0) return right + left;
    return left + (v > 0 ? "+" : "") + right;
  }
  const compare = ([u, v]: Pair) =>
    u * v >= 0
      ? Math.sign(u + v)
      : Math.sign(u) * Math.sign(u * u * d - v * v * e);
  function justify([u, v]: Pair) {
    if (!u && !v) return "같은 항이 모두 없어지므로 두 값은 같다.";
    const result = compare([u, v]) > 0 ? "양수" : "음수";
    if (u * v >= 0) return `남은 식은 ${result}이다.`;
    const [p, a, q, b] = u > 0 ? [u, d, -v, e] : [v, e, -u, d];
    const bigger = p * p * a > q * q * b;
    const x = `${coefficient(p)}${root(a)}`;
    const y = `${coefficient(q)}${root(b)}`;
    return `두 양수의 제곱을 비교하면 $(${x})^2=${p * p * a}$, $(${y})^2=${q * q * b}$이다. $${x}${bigger ? ">" : "<"}${y}$이므로 이 차는 ${result}이다.`;
  }
  const entries = terms.map((row, i) => ({
    name: "abc"[i],
    pair: simplify(row),
  }));
  const [lo, mid, hi] = [...entries].sort((a, b) =>
    compare(difference(a.pair, b.pair)),
  );
  const s = difference(mid.pair, lo.pair);
  const t = difference(hi.pair, mid.pair);
  const delta = difference(t, s);
  const sign = compare(delta);
  const order = `${lo.name}<${mid.name}<${hi.name}`;
  const leftPair = `$(${lo.name},${mid.name})$`;
  const rightPair = `$(${mid.name},${hi.name})$`;
  const closest =
    sign === 0 ? `${leftPair}, ${rightPair}` : sign > 0 ? leftPair : rightPair;
  const answer = `$${order}$이고 차가 가장 작은 짝은 ${closest}`;
  const raw = terms.map(
    (row, i) =>
      `$${"abc"[i]}=${row.map((n, j) => `${n < 0 ? "-" : j ? "+" : ""}${root(Math.abs(n))}`).join("")}$`,
  );
  const expanded = [...new Set(terms.flat().map(Math.abs))].flatMap((n) => {
    const { factor: k, d } = extract(n);
    return k > 1
      ? [`$${root(n)}=${root(`${k}^2\\times ${d}`)}=${k}${root(d)}$`]
      : [];
  });
  const pairStep = (p: typeof lo, q: typeof lo, result: Pair) =>
    `$${p.name}-${q.name}=(${format(p.pair)})-(${format(q.pair)})$이므로 $${p.name}-${q.name}=${format(result)}$이다. ${justify(result)} 따라서 $${q.name}<${p.name}$이다.`;
  const outer: Pair = [s[0] + t[0], s[1] + t[1]];
  return {
    parameters: { terms },
    branch:
      sign === 0
        ? "두 간격이 같음"
        : sign > 0
          ? "작은 두 수가 더 가까움"
          : "큰 두 수가 더 가까움",
    content: `세 수는 ${raw.join(", ")}이다. 두 수의 차는 큰 수에서 작은 수를 뺀 값이다. 어림값을 쓰지 말고 세 수를 작은 것부터 나열한 뒤, 차가 가장 작은 두 수의 짝을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `세 수의 차를 구할 때 같은 근호가 있는 항끼리 모을 수 있도록 먼저 제곱수인 인수를 근호 밖으로 꺼낸다.`,
      `${expanded.join(", ")}이다. 그러므로 ${entries.map((o) => `$${o.name}=${format(o.pair)}$`).join(", ")}이다.`,
      pairStep(mid, lo, s),
      sign === 0
        ? `$${hi.name}-${mid.name}=(${format(hi.pair)})-(${format(mid.pair)})$이다. 이를 정리하면 $${hi.name}-${mid.name}=${format(t)}$이다. 앞의 차와 같은 양수이므로 $${mid.name}<${hi.name}$이다.`
        : pairStep(hi, mid, t),
      `이제 $${order}$이므로 이웃한 두 수의 차를 $s=${mid.name}-${lo.name}$, $t=${hi.name}-${mid.name}$로 놓는다. 가장 큰 수와 가장 작은 수의 차는 $s+t$라서 양수인 두 차 중 어느 것보다도 크다.`,
      `$s=${format(s)}$, $t=${format(t)}$이므로 $t-s=(${format(t)})-(${format(s)})$이다. 같은 근호끼리 모으면 $t-s=${format(delta)}$이다. ${justify(delta)}`,
      `실제로 $s+t=${format(outer)}$이고 처음 세 식에서도 $${hi.name}-${lo.name}=${format(hi.pair)}-(${format(lo.pair)})$를 정리하면 같은 값이다. ${sign === 0 ? "두 간격이 같으므로 이웃한 두 짝을 모두 고른다." : sign > 0 ? "앞의 차가 더 작으므로 작은 두 수를 고른다." : "뒤의 차가 더 작으므로 큰 두 수를 고른다."}`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `제곱인 인수를 꺼내어 세 식을 $${root(d)}$, $${root(e)}$로 정리한다.`,
        `한 식에서 제곱인 인수를 바르게 꺼낸다.`,
        `세 식 대신 두 식의 차를 구할 때마다 근호 안을 정리한다.`,
        "제곱인 인수를 제곱근으로 바꾸지 않고 그대로 꺼낸다.",
      ),
      mark(
        `두 차의 부호로 $${order}$을 증명한다.`,
        `$${lo.name}<${mid.name}$ 등 한 쌍의 대소를 근거와 함께 밝힌다.`,
        `양쪽에 같은 항을 더해 양수인 한 항씩 남긴 뒤 제곱을 비교한다.`,
        "항이 둘인 식에서 각 항의 제곱만 더해 전체의 제곱이라고 한다.",
      ),
      mark(
        `$t-s=${format(delta)}$임을 보이고 차가 가장 작은 짝을 정한다.`,
        `양 끝의 두 수가 가장 가까울 수 없음을 보인다.`,
        `가운데 수의 두 배와 양 끝의 합을 비교해 어느 쪽이 더 가까운지 정한다.`,
        sign === 0
          ? "간격이 같은데 한 짝만 고른다."
          : "근호 밖의 계수만 비교해 간격을 정한다.",
      ),
    ],
  };
}

// Rational bounds around each *original* term give a certified sign.
// If they overlap, test exact cancellation: sqrt(a)*sqrt(b) is integral
// when the terms are rational multiples of the same square root.
function certifiedSign(terms: number[]) {
  let low = 0,
    high = 0;
  for (const n of terms) {
    const square = Math.abs(n) * 10000 ** 2;
    const l = Math.floor(Math.sqrt(square));
    const h = l * l === square ? l : l + 1;
    low += n < 0 ? -h : l;
    high += n < 0 ? -l : h;
  }
  if (low > 0) return 1;
  if (high < 0) return -1;
  const groups: { base: number; total: number }[] = [];
  for (const n of terms) {
    const base = Math.abs(n);
    const group = groups.find((g) =>
      Number.isInteger(Math.sqrt(g.base * base)),
    );
    if (group) group.total += Math.sign(n) * Math.sqrt(group.base * base);
    else groups.push({ base, total: n });
  }
  if (groups.every((g) => g.total === 0)) return 0;
  throw Error("근호의 대소를 확정할 수 없습니다.");
}

export const nearestGap = medium({
  id: "reasoning-m3-nearest-gap",
  section: "근호를 포함한 식의 계산",
  title: "근호가 섞인 세 수의 순서와 가장 가까운 짝",
  insight:
    "같은 근호끼리 묶어 차의 부호를 정한 뒤, 이웃한 두 간격을 다시 비교하여 같은 간격도 빠뜨리지 않아야 한다.",
  cases: triples.map(make),
  solve(content, figure) {
    const expressions = read(
      content,
      figure,
      /^세 수는 \$a=([^$]+)\$, \$b=([^$]+)\$, \$c=([^$]+)\$이다\. 두 수의 차는 큰 수에서 작은 수를 뺀 값이다\. 어림값을 쓰지 말고 세 수를 작은 것부터 나열한 뒤, 차가 가장 작은 두 수의 짝을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const rows = expressions.map((v, i) => {
      if (!/^-?\\sqrt\{[1-9]\d{0,2}\}(?:[+-]\\sqrt\{[1-9]\d{0,2}\})?$/.test(v))
        throw Error("근호식이 바뀌었습니다.");
      const terms = [...v.matchAll(/(-?)\\sqrt\{(\d+)\}/g)].map(
        ([, minus, n]) => (minus ? -Number(n) : Number(n)),
      );
      return { name: "abc"[i], terms };
    });
    const negate = (row: number[]) => row.map((n) => -n);
    // Rank by the number of strictly smaller numbers. Check all three
    // pairwise gaps, including the one between the extremes.
    const ranked = rows
      .map((r) => ({
        ...r,
        rank: rows.filter(
          (o) => certifiedSign([...r.terms, ...negate(o.terms)]) > 0,
        ).length,
      }))
      .sort((x, y) => x.rank - y.rank);
    if (new Set(ranked.map((r) => r.rank)).size !== 3)
      throw Error("세 수가 서로 달라야 합니다.");
    const gaps = ranked.flatMap((u, i) =>
      ranked.slice(i + 1).map((v) => ({
        label: `$(${u.name},${v.name})$`,
        terms: [...v.terms, ...negate(u.terms)],
      })),
    );
    const pairs = gaps.filter((g) =>
      gaps.every((o) => certifiedSign([...g.terms, ...negate(o.terms)]) <= 0),
    );
    return `$${ranked.map((o) => o.name).join("<")}$이고 차가 가장 작은 짝은 ${pairs.map((g) => g.label).join(", ")}`;
  },
});
