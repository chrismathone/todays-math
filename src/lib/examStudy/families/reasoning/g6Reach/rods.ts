import { printed } from "../g6Depth/print";
import { cm, reduced } from "../g6Depth/measures";
import { readPrompt, requireResults, tuples } from "../upper/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Ratio = [short: number, long: number];
type RecordLine = [
  a: number,
  e: number,
  ab: Ratio,
  bc: Ratio,
  cd: Ratio,
  de: Ratio,
];
const lines: RecordLine[] = [
  [48, 18, [1, 2], [3, 4], [1, 3], [1, 3]],
  [12, 72, [1, 3], [1, 2], [2, 3], [2, 3]],
  [18, 24, [1, 3], [1, 3], [2, 3], [1, 2]],
  [36, 30, [2, 3], [2, 3], [3, 5], [1, 2]],
  [36, 24, [1, 3], [3, 4], [1, 4], [2, 3]],
  [24, 40, [1, 2], [3, 4], [4, 5], [1, 2]],
  [48, 72, [3, 4], [1, 2], [2, 3], [2, 3]],
  [40, 30, [4, 5], [1, 2], [3, 5], [1, 2]],
  [12, 24, [2, 3], [1, 2], [3, 4], [1, 2]],
  [36, 24, [1, 3], [2, 3], [2, 3], [1, 2]],
  [24, 48, [2, 3], [1, 2], [1, 2], [3, 4]],
  [12, 18, [2, 3], [1, 2], [2, 3], [1, 3]],
];

const ratio = ([x, y]: Ratio) => `$${x}:${y}$`;
function neighbours(n: number, [short, long]: Ratio) {
  const smaller = (n / long) * short,
    larger = (n / short) * long;
  const shortCalc = `${n}\\div${long}\\times${short}=${n / long}\\times${short}=${smaller}`;
  const longCalc = `${n}\\div${short}\\times${long}=${n / short}\\times${long}=${larger}`;
  return {
    values: [smaller, larger],
    text: `짝이 더 짧으면 ${cm(shortCalc)}, 더 길면 ${cm(longCalc)}이다.`,
  };
}

function side(
  n: number,
  outer: Ratio,
  inner: Ratio,
  label: string,
  peer: string,
) {
  const adjacent = neighbours(n, outer);
  const options = adjacent.values.map((v) => ({
    v,
    mid: neighbours(v, inner),
  }));
  const values = options.flatMap(({ mid }) => mid.values);
  const steps = [
    `${label}와 ${peer}의 비는 짧은 쪽부터 ${ratio(outer)}이다. ${label}의 길이는 ${cm(n)}이다. ${adjacent.text}`,
    ...options.map(
      ({ v, mid }) =>
        `${peer}의 길이가 ${cm(v)}이면 다와 짝지을 때의 비는 짧은 쪽부터 ${ratio(inner)}이다. ${mid.text}`,
    ),
  ];
  return { options, steps, values };
}

function restore([a, e, ab, bc, cd, de]: RecordLine): ReasoningCase {
  const left = side(a, ab, bc, "가", "나"),
    right = side(e, de, cd, "마", "라");
  const distinct = (values: number[]) =>
    [...new Set(values)].sort((x, y) => x - y);
  const both = distinct(left.values.filter((n) => right.values.includes(n)));
  const missing = distinct(
    [...left.values, ...right.values].filter((n) => !both.includes(n)),
  );
  const rows = left.options.flatMap(({ v: b, mid }) =>
    mid.values.flatMap((c) =>
      right.options
        .filter((x) => x.mid.values.includes(c))
        .map(({ v: d }) => [b, c, d]),
    ),
  );
  const lengths = (ns: number[]) => ns.map((n) => cm(n)).join(", ");
  const answer = `(나, 다, 라) 순으로 ${tuples(rows)} (단위 $\\mathrm{cm}$)`;
  const records = [ab, bc, cd, de];
  const confirm = rows.map(([b, c, d]) => {
    const values = [a, b, c, d, e];
    const proofs = records.map(([p, q], i) => {
      const x = Math.min(values[i], values[i + 1]),
        y = Math.max(values[i], values[i + 1]);
      return `$${x}:${y}=${p}:${q}$`;
    });
    return `${tuples([[b, c, d]])}인 경우 양 끝에 주어진 길이를 놓고 이웃한 두 길이 중 짧은 것을 먼저 쓰면 차례로 ${proofs.join(", ")}이다. 네 기록이 모두 맞는다.`;
  });
  const extra = rows.length > both.length;
  return printed({
    parameters: { a, e, ab, bc, cd, de },
    branch: ["", "가운데가 한 가지", "가운데가 두 가지", "가운데가 세 가지"][
      both.length
    ],
    content: `막대 가, 나, 다, 라, 마의 길이 중 가는 ${cm(a)}, 마는 ${cm(e)}이다. 두 막대씩 짝지어 이름의 순서와 관계없이 짧은 막대와 긴 막대의 길이의 비를 이 순서로 적었다. 가와 나는 ${ratio(ab)}, 나와 다는 ${ratio(bc)}, 다와 라는 ${ratio(cd)}, 라와 마는 ${ratio(de)}이다.\n\n나, 다, 라의 길이를 센티미터로 나타내어 이 순서로 가능한 세 수의 짝을 모두 쓰시오. 각 경우가 가능하고 다른 경우가 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `비의 앞 수는 항상 짧은 쪽이다. 알고 있는 길이가 긴 쪽이면 뒤의 수로 나누고 앞의 수를 곱한다. 짧은 쪽이면 앞의 수로 나누고 뒤의 수를 곱한다. 각 비에서 앞과 뒤의 수가 다르므로 서로 짝지은 두 막대의 길이가 같은 경우는 없다.`,
      `다의 길이는 가에서 나를 거쳐 구해도, 마에서 라를 거쳐 구해도 같아야 한다. 따라서 양쪽 끝에서 각각 두 번씩 짝을 찾아 나온 다의 길이를 비교한다. 아래에서 길이를 나타내는 수의 단위는 $\\mathrm{cm}$이다.`,
      ...left.steps,
      ...right.steps,
      `다의 길이로 가 쪽에서 나온 값은 ${lengths(distinct(left.values))}이고 마 쪽에서 나온 값은 ${lengths(distinct(right.values))}이다. ${lengths(missing)}는 한쪽에만 있어 제외되고 양쪽에 모두 있는 ${lengths(both)}만 남는다.`,
      ...both.map((c) => {
        const bs = left.options
          .filter((o) => o.mid.values.includes(c))
          .map((o) => o.v);
        const ds = right.options
          .filter((o) => o.mid.values.includes(c))
          .map((o) => o.v);
        return `막대 다의 길이가 ${cm(c)}이면 나의 길이는 ${lengths(bs)}, 라의 길이는 ${lengths(ds)}이다. 다의 길이가 정해지면 나의 길이에 관계없이 라의 길이를 고를 수 있으므로 $${bs.length}\\times${ds.length}=${bs.length * ds.length}$가지이다.`;
      }),
      ...confirm,
      `짝을 정할 때마다 짧은 쪽과 긴 쪽을 모두 살폈고 같은 다의 길이로 이어지는 경우를 전부 확인했다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `가의 길이 ${cm(a)}가 ${ratio(ab)}의 어느 쪽인지에 따라 나의 길이를 ${lengths(left.options.map((o) => o.v))}로 나누고 각각에서 다의 길이를 모두 구한다.`,
        partial: `나의 길이로 가능한 두 값 ${lengths(left.options.map((o) => o.v))}를 찾는다.`,
        alternative: `짧은 막대의 길이는 긴 막대의 길이의 $${reduced(...ab)}$배이므로 가와 나 중 어느 막대가 더 긴지에 따라 나의 길이를 구한다.`,
        error: `막대 가의 이름이 앞에 적혔으므로 반드시 더 짧다고 보아 나의 길이가 ${cm(left.options[0].v)}인 경우를 처음부터 지운다.`,
      },
      {
        full: `마의 길이 ${cm(e)}에서 라의 길이 ${lengths(right.options.map((o) => o.v))}를 구하고 ${ratio(cd)}의 두 방향을 모두 적용한다.`,
        partial: `라의 길이가 ${cm(right.options[0].v)}일 때 가능한 다의 길이를 구한다.`,
        alternative: `가 쪽에서 얻은 다의 길이마다 라의 두 길이를 찾고 마가 ${cm(e)}가 되는지 확인한다.`,
        error: `라와 마의 이름을 거꾸로 읽으면 반드시 비도 뒤집어야 한다고 여겨 라의 한 가지 길이만 고른다.`,
      },
      {
        full: `다의 길이가 양쪽에서 모두 가능해야 하는 이유를 밝혀 ${lengths(both)}만 남기고 나와 라를 빠짐없이 짝짓는다.`,
        partial: `다의 길이 ${cm(both[0])}가 양쪽에서 가능함을 설명한다.`,
        alternative: `나와 라의 길이를 두 가지씩 짝짓고 각 쌍에서 다의 두 후보가 일치하는 경우를 모두 표시한다.`,
        error: extra
          ? `다의 길이만 같으면 같은 경우로 세어 서로 다른 $${rows.length}$가지 짝 중 일부를 놓친다.`
          : `한쪽에서만 나오는 ${cm(missing[0])}도 다의 길이로 인정한다.`,
      },
      {
        full: `${tuples(rows)} 각각의 길이로 짧은 쪽부터 네 비를 복원해 모두 가능함을 보인다.`,
        partial: `${tuples([rows[0]])}인 경우에만 네 비를 확인한다.`,
        alternative: `네 쌍 모두에서 긴 쪽을 한 몫으로 보아 짧은 쪽이 차례로 ${records.map(([p, q]) => `$${reduced(p, q)}$`).join(", ")}배인지 확인한다.`,
        error: `${tuples([rows[0]])}에서 가운데 두 비만 맞춰 보고 양 끝의 길이 ${cm(a)}와 ${cm(e)}를 확인하지 않는다.`,
      },
    ],
  });
}

export const rods: ReasoningFamily = {
  id: "reasoning-g6-reach-rods",
  grade: "초6",
  difficulty: "심화상",
  section: "1-4-2 비",
  title: "막대 다섯 개의 길이 기록",
  insight:
    "비를 적은 순서와 이름을 적은 순서가 다를 수 있다. 두 끝에서 얻은 가운데 길이가 일치해야 하며 같은 길이에 이르는 서로 다른 짝도 빠뜨리지 않아야 한다.",
  cases: lines.map(restore),
  solve(content, figure) {
    const [start, finish, ...data] = readPrompt(
      content,
      /^막대 가, 나, 다, 라, 마의 길이 중 가는 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\$, 마는 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\$이다\. 두 막대씩 짝지어 이름의 순서와 관계없이 짧은 막대와 긴 막대의 길이의 비를 이 순서로 적었다\. 가와 나는 \$([1-9]\d?):([1-9]\d?)\$, 나와 다는 \$([1-9]\d?):([1-9]\d?)\$, 다와 라는 \$([1-9]\d?):([1-9]\d?)\$, 라와 마는 \$([1-9]\d?):([1-9]\d?)\$이다\.\n\n나, 다, 라의 길이를 센티미터로 나타내어 이 순서로 가능한 세 수의 짝을 모두 쓰시오\. 각 경우가 가능하고 다른 경우가 없는 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    // Follow each possible ordering all the way from 가 to 마 as an exact fraction.
    // No assumption about whole-centimetre lengths is needed.
    const hits: Ratio[][] = [];
    for (let mask = 0; mask < 16; mask++) {
      let num = start,
        den = 1;
      const row: Ratio[] = [];
      for (let i = 0; i < 4; i++) {
        const p = data[2 * i],
          q = data[2 * i + 1];
        if (p >= q) throw Error("짧은 쪽이 앞에 와야 합니다.");
        const up = (mask & (1 << i)) !== 0;
        num *= up ? q : p;
        den *= up ? p : q;
        if (i < 3) row.push([num, den]);
      }
      if (num === finish * den) hits.push(row);
    }
    hits.sort((a, b) => {
      for (let i = 0; i < 3; i++) {
        const diff = a[i][0] * b[i][1] - b[i][0] * a[i][1];
        if (diff) return diff;
      }
      return 0;
    });
    const list = requireResults(hits).map(
      (row) => `$(${row.map(([n, d]) => reduced(n, d)).join(", ")})$`,
    );
    return `(나, 다, 라) 순으로 ${list.join(", ")} (단위 $\\mathrm{cm}$)`;
  },
};
