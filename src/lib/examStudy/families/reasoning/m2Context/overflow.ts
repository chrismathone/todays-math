import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  advanced,
  applicationSection,
  coefficient,
  factor,
  mark,
  ratio,
  read,
  signed,
} from "../m2Bridge/common";

// Total supply per minute, capacities and starting amounts, two clock
// readings, multiplier and difference in the statement about the collector.
const trials = [
  [21, 80, 120, 0, 0, 8, 10, 0, 32],
  [21, 65, 115, 5, 25, 10, 15, 0, 95],
  [24, 48, 60, 0, 0, 3, 4, 1, 12],
  [22, 86, 118, 14, 22, 6, 8, 1, 16],
  [17, 24, 48, 0, 0, 6, 8, 1, -8],
  [18, 44, 68, 20, 20, 8, 12, 1, 0],
  [27, 12, 60, 0, 0, 3, 4, 2, 0],
  [17, 42, 48, 0, 0, 3, 6, 3, 30],
  [17, 58, 72, 10, 16, 4, 8, 3, 40],
  [17, 19, 30, 3, 6, 4, 8, 3, -16],
  [27, 60, 72, 12, 12, 6, 12, 3, 0],
  [11, 22, 16, 4, 4, 2, 3, 2, 3],
] as const;
const litres = (n: number | string) => unitNum(n, "L");
const keep = "두 수조에서 넘치는 물을 모두 빈 그릇 하나에 모은다";
const ask = "가능한 $x$의 값을 모두 구하고 다른 값이 없는 이유를 설명하시오";

function observation(k: number, d: number) {
  if (!k) return `비운 뒤 모인 양은 ${litres(d)}이다`;
  const comparison = k === 1 ? "비우기 전의 양" : `비우기 전 양의 $${k}$배`;
  if (!d)
    return k === 1
      ? "비우기 전후에 모인 양이 같다"
      : `비운 뒤 모인 양은 ${comparison}이다`;
  return `비운 뒤 모인 양은 ${comparison}보다 ${litres(Math.abs(d))} ${d > 0 ? "많다" : "적다"}`;
}
function make([
  total,
  capA,
  capB,
  initialA,
  initialB,
  a,
  b,
  k,
  d,
]: (typeof trials)[number]): ReasoningCase {
  const freeA = capA - initialA,
    freeB = capB - initialB;
  const initial = !initialA
    ? "처음 두 수조는 비어 있다"
    : initialA === initialB
      ? `처음에 두 수조에는 물이 ${litres(initialA)}씩 들어 있다`
      : `처음 물의 양은 가에 ${litres(initialA)}, 나에 ${litres(initialB)}이다`;
  const multiple = k + 1;
  function at(t: number) {
    const start = freeA / t,
      end = total - freeB / t;
    const left = Math.min(start, end),
      right = Math.max(start, end);
    const both = total * t - freeA - freeB,
      excess = total * t - freeB;
    const center =
      both > 0
        ? `두 수조가 모두 가득 차므로 총 급수량에서 두 빈 공간을 뺀 $${total}\\times ${t}-${freeA}-${freeB}=${both}$이다`
        : "두 수조 모두 빈 공간을 넘겨 물을 받지 않으므로 $0$이다";
    const outer = `$x\\le ${left}$이면 나에서만 넘칠 수 있어 합은 $${t}(${total}-x)-${freeB}=${excess}-${t}x$이다. $x\\ge ${right}$이면 가에서만 넘칠 수 있어 합은 $${t}x-${freeA}$이다. $${left}\\le x\\le ${right}$에서는 ${center}.`;
    const work = `$${t}$분간 가에 들어간 양은 $${t}x$이므로 가 쪽이 막 찰 때 $x=${freeA}\\div ${t}=${start}$이다. 나에 들어간 양은 $${t}(${total}-x)$이므로 나 쪽이 막 찰 때 $x=${total}-${freeB}\\div ${t}=${end}$이다.`;
    function measure(x: number) {
      if (x < left)
        return { n: excess - t * x, calc: `${excess}-${t}\\times ${x}` };
      if (x > right)
        return { n: t * x - freeA, calc: `${t}\\times ${x}-${freeA}` };
      return { n: Math.max(0, both), calc: String(Math.max(0, both)) };
    }
    return { left, right, work, outer, measure };
  }
  const early = at(a),
    late = at(b);
  const knots = [0, early.left, early.right, late.left, late.right, total].sort(
    (x, y) => x - y,
  );
  if (
    knots[0] !== 0 ||
    knots[5] !== total ||
    new Set(knots).size !== 6 ||
    !knots.every(Number.isInteger)
  )
    throw Error("수조가 차는 경계를 확인하세요.");
  const values = knots.map((x) => {
    const before = early.measure(x),
      sum = late.measure(x);
    const amount = sum.n - multiple * before.n;
    const calc = (item: typeof before) =>
      item.calc === String(item.n) ? item.calc : `${item.calc}=${item.n}`;
    return {
      x,
      amount,
      show: `$x=${x}$에서 $u=${calc(before)}$, $v=${calc(sum)}$이므로 $z=${sum.n}-${multiple}\\times ${before.n}=${amount}$이다.`,
    };
  });
  const parts: { lo: number; hi: number }[] = [],
    work: string[] = [];
  function record(lo: number, hi: number) {
    if (!Number.isInteger(lo) || !Number.isInteger(hi))
      throw Error("급수량 후보를 확인하세요.");
    const prior = parts.at(-1);
    if (prior && prior.hi === lo) prior.hi = hi;
    else parts.push({ lo, hi });
  }
  for (let i = 0; i < values.length - 1; i++) {
    const { x, amount } = values[i],
      next = values[i + 1];
    const left = `$${x}\\le x\\le ${next.x}$에서`;
    const calc = `$${amount}$에서 $${next.amount}$로`;
    if (amount === next.amount) {
      const ok = d === amount;
      if (ok) record(x, next.x);
      work.push(
        `${left} 양 끝의 값이 $${amount}$로 같고 매번 같은 양만큼 변하므로 $z$는 계속 $${amount}$이다. 따라서 이 구간 ${ok ? "전체에서 조건이 맞는다" : `어디에서도 $${d}$가 되지 않는다`}.`,
      );
      continue;
    }
    if ((amount - d) * (next.amount - d) > 0) {
      work.push(
        `${left} $z$가 ${calc} ${amount < next.amount ? "커진다" : "작아진다"}. 두 끝값이 모두 $${d}$보다 ${amount > d ? "크므로" : "작으므로"} 조건에 맞는 값은 없다.`,
      );
      continue;
    }
    const slope = (next.amount - amount) / (next.x - x);
    const step = (d - amount) / slope,
      root = x + step;
    if (!Number.isInteger(slope))
      throw Error("급수량에 따른 변화량을 확인하세요.");
    const ok = root > 0 && root < total;
    if (ok) record(root, root);
    work.push(
      `${left} $z$는 ${calc} 변한다. $x$가 $1$ 늘 때의 변화량은 $(${next.amount}-${factor(amount)})\\div (${next.x}-${x})=${slope}$이다. $z=${d}$에 이르려면 $x$가 $(${d}-${factor(amount)})\\div ${factor(slope)}=${step}$만큼 늘어야 한다. 따라서 $x=${x}+${step}=${root}$${ok ? "이다" : "이지만 한쪽에 물이 들어가지 않으므로 제외한다"}.`,
    );
  }
  const answer = parts
    .map(({ lo, hi }) => (lo === hi ? `$x=${lo}$` : `$${lo}\\le x\\le ${hi}$`))
    .join(" 또는 ");
  const verify = parts.map(({ lo, hi }) => {
    const u = early.measure(lo).n,
      v = late.measure(lo).n;
    const check =
      k === 0 ? `$${d}$` : `$${k}\\times ${u}${signed(d)}=${v - u}$`;
    const range = lo === hi ? `$x=${lo}$` : `$${lo}\\le x\\le ${hi}$`;
    if (early.measure(hi).n !== u || late.measure(hi).n !== v)
      throw Error("넘친 물의 양을 확인하세요.");
    return `${range}이면 ${lo < hi ? "두 양의 식이 이 구간에서 모두 일정하여 " : ""}비우기 전에는 $${u}$, 비운 뒤에는 $${v}-${u}=${v - u}$가 모인다. 이는 ${check}이므로 기록과 맞는다.`;
  });
  const rule = `v-${coefficient(multiple)}u`;
  const match = k
    ? `$v-u=${coefficient(k)}u${signed(d)}$이다. 양변에서 $${coefficient(k)}u$를 빼면 $${rule}=${d}$이다.`
    : `기록에 따라 $v-u=${d}$이다.`;
  const measures = values.map((v) => v.show);
  const flat = parts.some((p) => p.lo < p.hi);
  return {
    parameters: { total, capA, capB, initialA, initialB, a, b, k, d },
    branch: flat
      ? "구간 전체"
      : parts.length === 4
        ? "네 가지 급수량"
        : parts.length === 3
          ? "세 가지 급수량"
          : "두 가지 급수량",
    content: `수조 가와 나의 용량은 각각 ${litres(capA)}, ${litres(capB)}이다. ${initial}. 두 수조에 동시에 일정한 속력으로 물을 넣는데 매분 가에 ${litres("x")}, 나에 ${litres(`(${total}-x)`)}를 넣고 두 양은 모두 양수이다. ${keep}. 시작한 지 $${a}$분 후 그릇을 비우고 시작한 지 $${b}$분 후 급수를 끝냈다. ${observation(k, d)}. ${ask}.`,
    answer,
    steps: [
      `한 수조가 찬 뒤에는 더 들어온 양만큼 넘친다. 매분 가에 넣는 양 $x$가 커지면 가 쪽은 더 일찍 차고 나 쪽은 더 늦게 차므로 각 시각에 어느 수조가 찼는지부터 구별해야 한다. 두 양이 양수이므로 $0<x<${total}$이다.`,
      `물의 양은 $\\mathrm{L}$ 단위로 계산한다. 처음 더 담을 수 있는 양은 가 쪽이 $${capA}-${initialA}=${freeA}$, 나 쪽이 $${capB}-${initialB}=${freeB}$이다. 물을 넣는 동안 각 수조에서 넘친 양은 들어온 양이 이 값 이하이면 $0$이고, 더 많으면 그 차이다.`,
      `그릇을 비우기 전까지 넘친 양을 $u$, 처음부터 끝까지 넘친 양을 $v$라 하면 비운 뒤 모인 양은 $v-u$이다. ${match} 따라서 $z=${rule}$로 놓고 $z=${d}$일 때를 찾는다.`,
      early.work,
      `그러므로 $u$는 다음과 같다. ${early.outer}`,
      late.work,
      `그러므로 $v$는 다음과 같다. ${late.outer}`,
      `각 경계 사이에서 $u$, $v$는 일정하거나 $x$가 $1$ 늘 때마다 일정한 양씩 변한다. 따라서 $z$도 마찬가지이다. 경계에서는 막 가득 찬 수조가 넘긴 양이 $0$이어서 어느 쪽 식을 써도 같다. 양 끝 $0$과 $${total}$도 구간의 변화를 계산할 때만 쓴다.`,
      measures.slice(0, 2).join(" "),
      measures.slice(2, 4).join(" "),
      measures.slice(4).join(" "),
      ...work,
      ...verify,
      `겹치는 경계는 한 번만 세고 두 수조에 물이 들어가는 $0<x<${total}$에서 모든 구간을 조사했다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `빈 공간 $${freeA}$와 $${freeB}$를 이용해 두 시각에 넘치는 양의 식이 바뀌는 네 경계가 $${knots.slice(1, -1).join(",")}$임을 보였다.`,
        `$${a}$분 후 한쪽이 막 가득 차는 두 유량 $${early.left}$와 $${early.right}$를 구했다.`,
        `각 수조가 차는 데 걸리는 시간 $${freeA}\\div x$와 $${freeB}\\div (${total}-x)$를 $${a}$분 및 $${b}$분과 비교했다.`,
        `가 쪽에 $${freeA}$보다 적게 들어왔을 때 넘친 양을 음수로 계산했다.`,
      ),
      mark(
        `비운 뒤의 양을 $v-u$로 나타내어 $${rule}=${d}$를 세우고 각 구간의 끝에서 두 수조에서 넘친 양을 각각 구했다.`,
        `그릇에 남은 양과 $${b}$분 동안 두 수조에서 넘친 총량을 구별했다.`,
        `$${b}-${a}=${b - a}$분 동안 넣은 $${total * (b - a)}$에서 두 수조에 남아 늘어난 양을 빼어 그릇에 새로 모인 양을 계산했다.`,
        `$${a}$분에 그릇을 비우면서 두 수조도 함께 비웠다고 보았다.`,
      ),
      mark(
        `$0<x<${total}$의 모든 구간에서 $z$의 변화량을 비교하고 ${answer}에서 두 기간의 양을 다시 확인했다.`,
        `$x=${parts[0].lo}$가 실제 두 기간의 기록을 만족함을 보였다.`,
        `각 수조가 $${a}$분과 $${b}$분에 이미 가득 찼는지에 따라 직접 식을 세우고 해가 가정한 범위에 드는지 모두 확인했다.`,
        flat
          ? `$z=${d}$가 구간 전체에서 성립하는데도 두 끝값만 답으로 적었다.`
          : `처음 얻은 $x=${parts[0].lo}$만 쓰고 수조가 찬 상태가 다른 $x=${parts[1].lo}$를 조사하지 않았다.`,
      ),
    ],
  };
}

export const overflow = advanced({
  id: "reasoning-m2-context-overflow",
  section: applicationSection,
  title: "두 수조에서 넘친 물",
  insight:
    "한 번 그릇을 비워도 각 수조에는 물이 남아 있다. 관찰한 두 시각에 각 수조가 찼는지 따로 찾고, 유량이 변해도 조건이 계속 맞는 구간까지 확인해야 한다.",
  cases: trials.map(make),
  solve(content, figure) {
    const [[capA, capB], [initial], [amount], , [a, b], [report]] = read(
      content,
      figure,
      /수조 가와 나의 용량은 각각 \$([1-9]\d{0,2})\\,\\mathrm\{L\}\$, \$([1-9]\d{0,2})\\,\\mathrm\{L\}\$이다/,
      /(처음 두 수조는 비어 있다|처음에 두 수조에는 물이 \$[1-9]\d?\\,\\mathrm\{L\}\$씩 들어 있다|처음 물의 양은 가에 \$(?:0|[1-9]\d?)\\,\\mathrm\{L\}\$, 나에 \$(?:0|[1-9]\d?)\\,\\mathrm\{L\}\$이다)/,
      /두 수조에 동시에 일정한 속력으로 물을 넣는데 매분 가에 \$x\\,\\mathrm\{L\}\$, 나에 \$\(([1-9]\d?)-x\)\\,\\mathrm\{L\}\$를 넣고 두 양은 모두 양수이다/,
      keep,
      /시작한 지 \$([1-9]\d?)\$분 후 그릇을 비우고 시작한 지 \$([1-9]\d?)\$분 후 급수를 끝냈다/,
      /(비운 뒤 모인 양은 \$[1-9]\d?\\,\\mathrm\{L\}\$이다|비우기 전후에 모인 양이 같다|비운 뒤 모인 양은 비우기 전 양의 \$[2-9]\$배이다|비운 뒤 모인 양은 (?:비우기 전의 양|비우기 전 양의 \$[2-9]\$배)보다 \$[1-9]\d?\\,\\mathrm\{L\}\$ (?:많다|적다))/,
      ask,
    );
    const [s = 0, t = s] = (initial.match(/\d+/g) ?? []).map(Number);
    const total = Number(amount),
      at = Number(a),
      stop = Number(b);
    const k = Number(
      report.match(/(\d)\$배/)?.[1] ?? (report.includes("비우기 전") ? 1 : 0),
    );
    const d =
      Number(report.match(/(\d+)\\,/)?.[1] ?? 0) *
      (report.endsWith("적다") ? -1 : 1);
    if (s >= Number(capA) || t >= Number(capB) || at >= stop)
      throw Error("관찰 시각과 처음 양을 확인하세요.");
    // The four choices of tank and time have independent wet/dry statuses.
    // Enumerate all assignments and intersect their inequalities with the
    // collector equation. Store root numerators in units of 1/(at*stop).
    const unit = at * stop,
      top = unit * total;
    type Fraction = { n: number; d: number };
    const compare = (x: Fraction, y: Fraction) => x.n * y.d - y.n * x.d;
    const answers: { lo: Fraction; hi: Fraction }[] = [];
    for (let mask = 0; mask < 16; mask++) {
      let lo = 0,
        hi = top,
        slope = 0,
        intercept = -d;
      for (let i = 0; i < 4; i++) {
        const clock = i < 2 ? at : stop,
          second = i % 2 !== 0;
        const m = second ? -clock : clock;
        const c = second ? t + clock * total - Number(capB) : s - Number(capA);
        const active = Boolean(mask & (1 << i));
        const bound = (-c * unit) / m;
        if (active === m > 0) lo = Math.max(lo, bound);
        else hi = Math.min(hi, bound);
        if (active) {
          const weight = i < 2 ? -1 - k : 1;
          slope += m * weight;
          intercept += c * weight;
        }
      }
      if (lo > hi || lo >= top || hi <= 0) continue;
      if (!slope) {
        if (!intercept)
          answers.push({ lo: { n: lo, d: 1 }, hi: { n: hi, d: 1 } });
      } else {
        const root = {
          n: -unit * intercept * Math.sign(slope),
          d: Math.abs(slope),
        };
        if (
          root.n > 0 &&
          root.n < top * root.d &&
          root.n >= lo * root.d &&
          root.n <= hi * root.d
        )
          answers.push({ lo: root, hi: root });
      }
    }
    if (!answers.length) throw Error("관찰에 맞는 두 급수량이 없습니다.");
    const groups: typeof answers = [];
    for (const range of answers.sort((a, b) => compare(a.lo, b.lo))) {
      const prev = groups.at(-1);
      if (!prev || compare(prev.hi, range.lo) < 0) groups.push(range);
      else if (compare(prev.hi, range.hi) < 0) prev.hi = range.hi;
    }
    const tex = (x: Fraction) => ratio(x.n, x.d * unit);
    return groups
      .map(({ lo, hi }) =>
        compare(lo, hi) === 0
          ? `$x=${tex(lo)}$`
          : `$${tex(lo)}${lo.n ? "\\le " : "<"}x${hi.n === top * hi.d ? "<" : "\\le "}${tex(hi)}$`,
      )
      .join(" 또는 ");
  },
});
