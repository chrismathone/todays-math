import {
  advanced,
  applicationSection,
  mark,
  ratio,
  read,
} from "../m2Bridge/common";
import { sentence } from "../m2Medium/geometry";
import type { ReasoningCase } from "../types";

// Three unordered gaps, a nonconsecutive reading and a bound on another measurable
// distance. No course length, speed, finish time or permutation is stored.
const races = [
  [24, 36, 54, "가", 72, "선두합", "<", 200],
  [30, 40, 48, "가", 72, "둘째합", ">", 120],
  [15, 30, 50, "가", 60, "첫구간", "<", 24],
  [30, 60, 72, "가", 96, "꼴찌합", ">", 300],
  [40, 70, 84, "가", 112, "처음끝", ">", 82],
  [24, 48, 72, "가", 84, "둘째구간", "<", 30],
  [48, 60, 80, "나", 120, "선두합", "<", 304],
  [20, 60, 75, "나", 90, "셋째합", ">", 150],
  [18, 36, 72, "나", 84, "처음끝", ">", 52],
  [40, 60, 75, "나", 105, "꼴찌합", "<", 297],
  [12, 24, 32, "나", 40, "선두차", ">", 12],
  [24, 48, 64, "나", 80, "첫구간", "<", 20],
] as const;

const intro =
  "네 선수가 동시에 같은 출발선에서 출발하여 같은 직선 코스를 각자 일정한 속력으로 달렸다";
const order =
  "도착 순서는 (가), (나), (다), (라)이고 거리의 단위는 $\\mathrm{m}$이다";
const names =
  "코스의 길이를 $d$, (가), (나), (다)가 도착한 순간 바로 다음 순위의 선수에게 남은 거리를 각각 $p$, $q$, $r$이라 한다";
const known = {
  가: "(가)가 도착했을 때 (다)에게 남은 거리",
  나: "(나)가 도착했을 때 (라)에게 남은 거리",
};
const facts = {
  선두합: "(가)가 도착했을 때 나머지 세 선수에게 남은 거리의 합",
  둘째합: "(나)가 도착했을 때 (다)와 (라)에게 남은 거리의 합",
  첫구간: "(가)가 도착한 때부터 (나)가 도착할 때까지 (라)가 달린 거리",
  꼴찌합: "(가), (나), (다)가 도착할 때마다 (라)에게 남은 거리를 더한 값",
  셋째합: "(가)와 (나)가 도착할 때마다 (다)에게 남은 거리를 더한 값",
  둘째구간: "(나)가 도착한 때부터 (다)가 도착할 때까지 (라)가 달린 거리",
  처음끝: "(가)가 도착한 때부터 (다)가 도착할 때까지 (라)가 달린 거리",
  선두차: "(가)가 도착했을 때 (다)와 (라) 사이의 거리",
};
const ask =
  "가능한 $(d,p,q,r)$를 모두 구하고 다른 경우가 없는 이유를 설명하시오";
const statement = (label: string, n: number | string) =>
  `${label}${label.endsWith("거리") ? "는" : "은"} $${n}$이다`;
const condition = (label: string, op: "<" | ">", n: number | string) =>
  `${label}${label.endsWith("거리") ? "는" : "은"} $${n}$보다 ${op === "<" ? "작다" : "크다"}`;
const result = (d: number | string, p: number, q: number, r: number) =>
  `$(d,p,q,r)=(${d},${p},${q},${r})$`;

function make([
  a,
  b,
  c,
  who,
  number,
  kind,
  op,
  given,
]: (typeof races)[number]): ReasoningCase {
  const byFirst = who === "가";
  const formula = {
    선두합: "p+x+z",
    둘째합: "q+y",
    첫구간: "z-y",
    꼴찌합: "z+y+r",
    셋째합: "x+q",
    둘째구간: "y-r",
    처음끝: "z-r",
    선두차: "z-x",
  }[kind];
  const choices: { p: number; q: number; r: number; d: number }[] = [];
  const spans = byFirst ? "p,q" : "q,r";
  const trials = [
    [a, b, c],
    [a, c, b],
    [b, c, a],
  ].map(([u, v, other]) => {
    const diff = u + v - number;
    const intro = `두 수가 $${u}$와 $${v}$이면 $${u}+${v}-${number}=${diff}$이다.`;
    if (diff <= 0)
      return `${intro} $d>0$이므로 $(${diff})d\\le 0$이지만 $${u}\\times ${v}=${u * v}>0$이다. 양변의 부호가 맞지 않아 제외한다.`;
    const d = (u * v) / diff;
    if (!(Number.isInteger(d) && d > number && d > c))
      throw Error("두 거리로 정한 코스 길이를 확인하세요.");
    for (const [one, two] of [
      [u, v],
      [v, u],
    ]) {
      const [p, q, r] = byFirst ? [one, two, other] : [other, one, two];
      choices.push({ p, q, r, d });
    }
    return `${intro} $${diff}d=${u}\\times ${v}=${u * v}$에서 $d=${u * v}\\div ${diff}=${d}$이다. 이 길이는 $${number}$와 $${c}$보다 모두 크다. 남은 수 $${other}$는 $${byFirst ? "r" : "p"}$이다.`;
  });
  const answers: string[] = [],
    verification: string[] = [];
  const lengths = new Set<number>();
  const tests = choices
    .sort((m, n) => m.p - n.p || m.q - n.q)
    .map(({ p, q, r, d }) => {
      const x = p + q - (p * q) / d,
        y = q + r - (q * r) / d,
        z = x + r - (x * r) / d;
      const values: Record<string, number> = { p, q, r, x, y, z };
      if (!Object.values(values).every(Number.isInteger))
        throw Error("선수들의 남은 거리를 확인하세요.");
      const expression = formula.replace(/[pqrxyz]/g, (s) => String(values[s]));
      const sum = formula
        .split(/([+-])/)
        .reduce(
          (n, s, i, all) =>
            i % 2 ? n : n + (all[i - 1] === "-" ? -1 : 1) * values[s],
          0,
        );
      const calc = (letter: string, u: number, v: number) =>
        `$${letter}=${u}+${v}-${u}\\times ${v}\\div ${d}=${u + v}-${(u * v) / d}=${values[letter]}$이다.`;
      const line = [`${result(d, p, q, r)}인 경우이다.`];
      if (!byFirst && (formula.includes("x") || formula.includes("z")))
        line.push(calc("x", p, q));
      if (byFirst && formula.includes("y")) line.push(calc("y", q, r));
      if (formula.includes("z")) line.push(calc("z", x, r));
      const ok = op === "<" ? sum < given : sum > given;
      const test =
        sum === given
          ? `$${given}$과 같아 제외한다`
          : `$${given}$보다 ${sum < given ? "작으므로" : "크므로"} ${ok ? "조건에 맞는다" : "제외한다"}`;
      line.push(`$${formula}=${expression}=${sum}$이다. 이 값은 ${test}.`);
      if (ok) {
        lengths.add(d);
        answers.push(result(d, p, q, r));
        const remaining = [];
        if (!byFirst && !formula.includes("x") && !formula.includes("z"))
          remaining.push(calc("x", p, q));
        if (byFirst && !formula.includes("y")) remaining.push(calc("y", q, r));
        if (!formula.includes("z")) remaining.push(calc("z", x, r));
        verification.push(
          `${result(d, p, q, r)}에 대해 나머지 거리도 확인한다. ${remaining.length ? remaining.join(" ") + " " : ""}(가)가 도착할 때까지 네 선수가 각각 $${d}$, $${d}-${p}=${d - p}$, $${d}-${x}=${d - x}$, $${d}-${z}=${d - z}$만큼 가도록 속력을 정한다. $${d}>${d - p}>${d - x}>${d - z}>0$이므로 도착 순서가 맞는다.`,
          `(나)는 (가)가 도착할 때까지 $${d - p}$만큼 달렸다. 속력이 일정하므로 $${d}$만큼 달리는 시간은 그때까지 걸린 시간의 $${d}\\div ${d - p}=${ratio(d, d - p)}$배이다. 그때 (다), (라)에게 각각 $${d}-${d - x}\\times\\frac{${d}}{${d - p}}=${q}$, $${d}-${d - z}\\times\\frac{${d}}{${d - p}}=${y}$가 남는다. (다)가 도착하기까지는 같은 이유로 (가)가 걸린 시간의 $${d}\\div ${d - x}=${ratio(d, d - x)}$배가 걸리므로 (라)에게 $${d}-${d - z}\\times\\frac{${d}}{${d - x}}=${r}$가 남는다. 따라서 주어진 세 거리와 나머지 기록이 모두 맞는다.`,
        );
      }
      return line.join(" ");
    });
  if (!answers.length) throw Error("도착 순서와 기록을 확인하세요.");
  const answer = answers.join(" 또는 ");
  return {
    parameters: { gaps: [a, b, c], who, number, kind, op, given },
    branch:
      answers.length > 1
        ? lengths.size > 1
          ? "서로 다른 두 코스"
          : "한 코스에서 두 가지 순서"
        : byFirst
          ? "첫 도착 기록으로 한 코스"
          : "둘째 도착 기록으로 한 코스",
    content: `${intro}. ${order}. ${names}. 세 수 $p$, $q$, $r$을 작은 것부터 나열하면 $${a}$, $${b}$, $${c}$이다. ${statement(known[who], number)}. ${condition(facts[kind], op, given)}. ${ask}.`,
    answer,
    steps: [
      `(가)가 도착할 때 (다), (라)에게 남은 거리를 각각 $x$, $z$라 하고 (나)가 도착할 때 (라)에게 남은 거리를 $y$라 한다. 따라서 $${byFirst ? "x" : "y"}=${number}$이고 마지막 단서는 $${formula}${op}${given}$이다. ${formula.includes("-") ? "같은 선수의 두 남은 거리의 차는 그동안 달린 거리이고, 같은 시각의 두 남은 거리의 차는 두 선수의 간격이다." : "각 시각에 해당하는 선수의 남은 거리를 더한 식이다."}`,
      `코스 길이를 알기 위해 순서대로 도착하는 세 선수만 먼저 생각한다. 첫 선수가 도착할 때 둘째와 셋째에게 남은 거리를 $u$, $h$라 하고, 둘째가 도착할 때 셋째에게 남은 거리를 $v$라 한다. 각자 일정한 속력으로 달리므로 남은 거리는 전체 길이에서 시간에 비례하여 달린 거리를 뺀 값이다.`,
      `첫 도착부터 둘째 도착까지 둘째와 셋째가 달린 거리는 각각 $u$, $h-v$이다. 출발부터 둘째 도착까지는 각각 $d$, $d-v$를 달렸다. 같은 두 선수의 속력의 비는 변하지 않으므로 $u:(h-v)=d:(d-v)$이다.`,
      `비례식에서 $u(d-v)=d(h-v)$이므로 $ud-uv=hd-vd$이다. $d$가 있는 항을 모으면 $(u+v-h)d=uv$이다. $u$, $v$, $d$가 양수이므로 $u+v-h>0$이어야 한다. 두 수 $u$, $v$의 순서를 바꾸어도 코스 길이는 같다.`,
      `${byFirst ? "(가), (나), (다)" : "(나), (다), (라)"}에게 이 식을 적용하면 $u$, $v$는 각각 $${spans}$이고 $h=${number}$이다. 따라서 세 수 $${a}$, $${b}$, $${c}$에서 두 수를 고르는 세 경우를 살핀다.`,
      ...trials,
      `$(u+v-h)d=uv$에서 $h=u+v-uv\\div d$이다. 그러므로 $x=p+q-pq\\div d$, $y=q+r-qr\\div d$이다. (가), (다), (라)를 택하면 둘째에 해당하는 (다)가 (가)의 도착 후 달리는 거리가 $x$이므로 $z=x+r-xr\\div d$이다. 각 짝의 두 순서를 모두 확인한다. $${given}$과 같은 값은 조건에 맞지 않는다.`,
      ...tests,
      ...verification,
      `세 수를 배치하는 경우를 모두 따졌고 남은 경우마다 실제로 네 속력을 정할 수 있다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `(가)의 도착 때 남은 세 거리 $p,x,z$와 (나)의 도착 때 남은 두 거리 $q,y$를 구별하고 마지막 기록을 $${formula}${op}${given}$으로 나타냈다.`,
        `$${byFirst ? "x" : "y"}=${number}$가 바로 뒤 선수에게 남은 거리가 아님을 밝혔다.`,
        `각 도착 시각에 나머지 선수들이 이미 달린 거리를 $d-p$ 등으로 적고 $d$에서 빼어 $${formula}${op}${given}$을 얻었다.`,
        `세 수 중 가장 큰 $${c}$를 (가)가 도착한 순간에 (라)에게 남은 거리로 보았다.`,
      ),
      mark(
        `세 선수 중 뒤의 두 선수가 함께 달린 두 시간 구간으로 $(u+v-${number})d=uv$를 구했다.`,
        `첫 선수가 도착하고 둘째가 도착할 때까지 셋째가 $${number}-v$만큼 달렸음을 구했다.`,
        `둘째와 셋째의 간격은 출발 후 시간에 비례하므로 첫 도착 때의 간격 $${number}-u$와 둘째 도착 때의 간격 $v$의 비를 $(d-u):d$와 같게 놓았다.`,
        `첫 도착 때 남은 $${number}$를 두 거리의 합으로 두어 첫 도착부터 둘째 도착까지 셋째도 달렸다는 사실을 빠뜨렸다.`,
      ),
      mark(
        `$${a}$와 $${b}$의 짝을 제외하고 두 짝의 순서를 각각 바꾸어 $${formula}${op}${given}$을 모두 검사했다.`,
        `$${a}$와 $${c}$를 고르면 $d=${(a * c) / (a + c - number)}$임을 구했다.`,
        `세 거리의 순서를 처음부터 여섯 가지로 나열하여 각 코스의 길이와 마지막 기록이 $${given}$보다 ${op === "<" ? "작은지" : "큰지"} 함께 검산했다.`,
        `두 거리의 순서를 바꾸어도 코스의 길이 $${(a * c) / (a + c - number)}$가 같다는 이유로 한 가지 순서만 검사했다.`,
      ),
      mark(
        `${answer}에서 네 선수의 속력을 실제로 정하고 모든 도착 순간의 남은 거리를 확인했다.`,
        `(가)의 도착 때 (나), (다), (라)에게 남은 거리가 순서대로 커지고 코스보다 작음을 ${answers[0]}에서 보였다.`,
        `각자 걸린 시간을 바로 앞 선수와의 시간 비로 이어 붙여 본 뒤 속력을 구해 $${number}$인 기록과 $${formula}${op}${given}$을 모두 확인했다.`,
        answers.length > 1
          ? `${answers[0]}만을 답으로 내고 ${answers[1]}에서도 속력이 모두 양수인 경우를 놓쳤다.`
          : `$${byFirst ? "x" : "y"}=${number}$만으로 코스가 정해진다고 보고 $${formula}${op}${given}$을 확인하지 않았다.`,
      ),
    ],
  };
}

export const race = advanced({
  id: "reasoning-m2-context-race",
  section: applicationSection,
  title: "네 선수의 결승선 기록",
  insight:
    "서로 다른 시각에 남은 두 거리는 순서를 바꿔도 같은 코스 길이를 줄 수 있다. 한 순위 건너의 기록으로 길이를 구하고 남은 단서와 실제 속력으로 순서를 판정한다.",
  cases: races.map(make),
  solve(content, figure) {
    const [, , , [a, b, c], [span], [extra]] = read(
      content,
      figure,
      intro,
      order,
      names,
      /세 수 \$p\$, \$q\$, \$r\$을 작은 것부터 나열하면 \$([1-9]\d?)\$, \$([1-9]\d?)\$, \$([1-9]\d?)\$이다/,
      sentence(...Object.values(known).map((s) => statement(s, "##"))),
      sentence(
        ...Object.values(facts).flatMap((s) => [
          condition(s, "<", "##"),
          condition(s, ">", "##"),
        ]),
      ),
      ask,
    );
    const distances = [a, b, c].map(Number);
    if (!(distances[0] < distances[1] && distances[1] < distances[2]))
      throw Error("세 거리의 순서를 확인하세요.");
    const at = span.startsWith(known.가) ? 0 : 1;
    const info = (Object.keys(facts) as (keyof typeof facts)[]).find((key) =>
      extra.startsWith(facts[key]),
    )!;
    const gap = Number(span.match(/\d+/)![0]),
      observation = Number(extra.match(/\d+/)![0]);
    const answers = [];
    for (const p of distances)
      for (const q of distances) {
        if (q === p) continue;
        const r = distances.find((n) => n !== p && n !== q)!;
        const marks = [p, q, r];
        // From simultaneous starts, the separation between the two slower
        // runners grows from 0 to (gap-u) and then to v. Their observation
        // clocks are therefore in that ratio. Reconstruct the race from
        // adjoining speed ratios, in exact integer distance units.
        const u = marks[at],
          clock1 = gap - u,
          clock2 = marks[at + 1];
        if (clock1 <= 0 || clock2 <= clock1) continue;
        const den = clock2 - clock1,
          num = u * clock2;
        if (num <= den * distances[2]) continue;
        const scale = den * num * num,
          track = num * num * num;
        const remaining = (i: number, j: number) => {
          let run = track;
          for (let k = i; k < j; k++)
            run = (run / num) * (num - den * marks[k]);
          return track - run;
        };
        const first = [remaining(0, 1), remaining(0, 2), remaining(0, 3)];
        const second = [remaining(1, 2), remaining(1, 3)],
          third = remaining(2, 3);
        if (remaining(at, at + 2) !== gap * scale) continue;
        const measurements = {
          선두합: first[0] + first[1] + first[2],
          둘째합: second[0] + second[1],
          첫구간: first[2] - second[1],
          꼴찌합: first[2] + second[1] + third,
          셋째합: first[1] + second[0],
          둘째구간: second[1] - third,
          처음끝: first[2] - third,
          선두차: first[2] - first[1],
        };
        if (
          extra.endsWith("작다")
            ? measurements[info] < observation * scale
            : measurements[info] > observation * scale
        )
          answers.push(result(ratio(num, den), p, q, r));
      }
    if (!answers.length) throw Error("남은 거리에 맞는 순서가 없습니다.");
    return answers.join(" 또는 ");
  },
});
