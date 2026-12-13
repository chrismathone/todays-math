import type { ReasoningCase, ReasoningFamily } from "../types";
import { cm } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";
import { range, readPrompt, requireResults } from "../upper/shared";

type NetInk = [
  first: number,
  secondOrPerimeter: number,
  last: number,
  perimeter: boolean,
  count: 5 | 6 | 7,
  ink: number,
  reading: number,
  onlyOnce: boolean,
];
const nets: NetInk[] = [
  [5, 10, 11, false, 5, 27, 16, false],
  [10, 27, 11, true, 5, 44, 27, false],
  [7, 12, 13, false, 5, 33, 7, true],
  [9, 27, 10, true, 5, 46, 8, true],
  [5, 6, 7, false, 6, 34, 23, false],
  [11, 33, 12, true, 6, 68, 45, false],
  [5, 8, 9, false, 6, 31, 13, true],
  [12, 36, 13, true, 6, 74, 24, true],
  [6, 9, 10, false, 7, 32, 21, false],
  [9, 34, 13, true, 7, 43, 28, false],
  [8, 9, 11, false, 7, 35, 11, true],
  [10, 29, 12, true, 7, 38, 12, true],
];
const counts = { 5: "다섯", 6: "여섯", 7: "일곱" };
const pair = (height: number, hinge: number) =>
  `높이 ${cm(height)}, 붙인 변 ${cm(hinge)}`;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const total = (values: number[]) =>
  cm(values.length === 1 ? values[0] : `${values.join("+")}=${sum(values)}`);

type Pattern = {
  start: number;
  overlaps: string[];
  widths: number[];
  double: number;
  single: number;
};
// Number the boundary from the tip of the outer triangle. The pairs
// represent two horizontal edges followed by three vertical edges.
function patterns(count: number) {
  const classes = new Map<string, Pattern>();
  const pairs = [
    [1, 4],
    [7, 10],
    [2, 3],
    [5, 6],
    [8, 9],
  ];
  for (const start of range(1, 10)) {
    const hits = pairs.map(
      (p) => p.filter((i) => (i + 10 - start) % 10 < count).length,
    );
    const widths = hits.slice(0, 2);
    const double = hits.slice(2).filter((v) => v === 2).length;
    const single = hits.slice(2).filter((v) => v === 1).length;
    const key = [...widths.slice().sort(), double, single].join(",");
    const group: Pattern = classes.get(key) ?? {
      start,
      overlaps: [],
      widths,
      double,
      single,
    };

    const joined = pairs
      .filter((_, i) => hits[i] === 2)
      .map(([a, b]) => `$(${a},${b})$`);
    group.overlaps.push(`$${start}$번에서 시작할 때 ${joined.join(", ")}`);
    classes.set(key, group);
  }
  return [...classes.values()];
}
const edges = (n: number, m: number) =>
  [n ? `가로 $${n}$개` : "", m ? `세로 $${m}$개` : ""]
    .filter(Boolean)
    .join("와 ");
const picks = (sides: number[], n: number) =>
  n === 0
    ? [[]]
    : n === 1
      ? sides.map((x) => [x])
      : sides.flatMap((x, i) => sides.slice(i + 1).map((y) => [x, y]));

function unfold([
  first,
  given,
  last,
  perimeter,
  count,
  ink,
  reading,
  onlyOnce,
]: NetInk): ReasoningCase {
  const middle = perimeter ? given - first - last : given;
  const widths = [first, middle, last].sort((x, y) => x - y);
  const definition = perimeter
    ? `둘레가 ${cm(given)}이고 두 변의 길이가 ${cm(first)}, ${cm(last)}`
    : `세 변의 길이가 ${cm(first)}, ${cm(middle)}, ${cm(last)}`;
  const twice = onlyOnce ? (ink - reading) / 2 : ink - reading;
  const once = onlyOnce ? reading : reading - twice;
  const work: string[] = [];
  const valid = new Map<
    string,
    { height: number; hinge: number; start: number; check: string }
  >();
  for (const p of patterns(count)) {
    const repeated = p.widths.includes(2);
    const singleCount = p.widths.filter((m) => m === 1).length;
    const start = p.start;
    const kind = `포개지는 짝은 ${p.overlaps.join(", ")}이다. 따라서 두 번 칠한 모서리는 ${edges(Number(repeated), p.double)}이다.`;
    if (!p.single && !singleCount) {
      work.push(
        `${kind} 한 번만 칠한 길이가 ${cm(0)}이므로 ${cm(once)}라는 기록에 맞지 않는다.`,
      );
      continue;
    }
    work.push(
      `${kind} 한 번만 칠한 모서리는 ${edges(singleCount, p.single)}이다.`,
    );
    // The two copies of one width can overlap. Remove it first, then
    // share the rest equally among the repeated vertical edges.
    for (const used of repeated ? widths : [0]) {
      if (used >= twice) {
        work.push(
          `두 번 칠한 가로가 ${cm(used)}이면 이 길이만으로도 ${cm(twice)} 이상이다. 세로의 길이가 남지 않으므로 제외한다.`,
        );
        continue;
      }
      const height = (twice - used) / p.double;
      const value = used ? `${twice}-${used}` : String(twice);
      const heightMath =
        p.double === 2
          ? cm(`${used ? `(${value})` : value}\\div2=${height}`)
          : used
            ? cm(`${value}=${height}`)
            : cm(height);
      const intro = used
        ? `두 번 칠한 가로가 ${cm(used)}이면 높이는 ${heightMath}이다.`
        : `두 번 칠한 모서리가 모두 세로이므로 높이는 ${heightMath}이다.`;
      const choices = picks(
        widths.filter((w) => w !== used),
        singleCount,
      ).map((selected) => {
        const lengths = [...selected, ...Array<number>(p.single).fill(height)];
        return { selected, lengths };
      });
      const singles = choices.map((v) => total(v.lengths)).join(", ");
      const ok = choices.filter((v) => sum(v.lengths) === once);
      const test = `${intro} ${used && singleCount ? "이미 고른 가로는 빼고 " : ""}한 번만 칠한 길이의 합을 구하면 ${singles}이다.`;
      if (!ok.length) {
        work.push(`${test} ${cm(once)}가 되지 않으므로 제외한다.`);
        continue;
      }
      for (const { selected } of ok) {
        const known = used ? [used, ...selected] : selected;
        const hinges = widths.filter((w) => !known.includes(w));
        work.push(
          `${test} ${cm(once)}에 맞을 때 접은 뒤 칠한 가로 모서리의 길이는 ${known.map(cm).join(", ")}이다. 따라서 삼각형을 붙인 변의 길이는 ${hinges.map(cm).join(" 또는 ")}이다.`,
        );
        for (const hinge of hinges) {
          // Choose the direction around the boundary to realize the
          // first start in this class. Only one witness per answer is needed.
          const order = selected.slice();
          const [x, y] = p.widths.map((m) =>
            m === 2
              ? used
              : m === 1
                ? order.shift()!
                : widths.find((w) => w !== hinge && !known.includes(w))!,
          );
          const boundary = [
            x,
            height,
            height,
            x,
            height,
            height,
            y,
            height,
            height,
            y,
          ];
          const marked = [...boundary, ...boundary].slice(
            start - 1,
            start - 1 + count,
          );
          const folded = onlyOnce
            ? cm(`${ink}-${twice}\\times2=${reading}`)
            : cm(`${ink}-${twice}=${reading}`);
          const check = `${pair(height, hinge)}일 때 첫 가로를 ${cm(x)}, 다른 가로를 ${cm(y)}로 두고 $${start}$번부터 ${counts[count]} 변을 칠하면 합은 ${total(marked)}이다. 접은 뒤 ${onlyOnce ? "한 번만 칠한 모서리" : "칠한 모서리"}의 길이의 합도 ${folded}로 맞는다.`;
          valid.set(pair(height, hinge), { height, hinge, start, check });
        }
      }
    }
  }
  const results = requireResults([...valid.values()]).sort(
    (a, b) => a.height - b.height || a.hinge - b.hinge,
  );
  const answer = results.map((v) => pair(v.height, v.hinge)).join(" 또는 ");
  const example = results[0];
  return printed({
    parameters: {
      sides: perimeter ? [first, last] : [first, middle, last],
      perimeter: perimeter ? given : null,
      count,
      ink,
      reading,
      onlyOnce,
    },
    branch: `${counts[count]} 변이 포개지는 자리`,
    content: `삼각기둥의 한 밑면은 ${definition}이다. 전개도에서 한 삼각형의 세 변에 직사각형이 하나씩 붙어 있다. 다른 삼각형은 이 중 한 직사각형의 맞은편 변에 붙어 있다.\n\n전개도의 바깥 둘레에서 잇달아 있는 ${counts[count]} 변을 한 변씩 끝까지 칠했다. 칠한 길이의 합은 ${cm(ink)}이다. 접어서 삼각기둥을 만들면 ${onlyOnce ? "한 번만 칠한 모서리의 길이의 합은" : "겹친 곳을 한 번만 세었을 때 칠한 모서리의 길이의 합은"} ${cm(reading)}이다. 가능한 높이와 바깥 삼각형을 붙인 변의 길이를 짝지어 모두 구하시오. 각각 어디부터 칠하면 되는지 예를 들고 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `접으면 바깥 둘레의 두 변이 한 모서리로 포개진다. 어느 변끼리 짝인지 알아야 펼쳐서 잰 ${cm(ink)} 중 같은 곳을 두 번 잰 길이를 찾을 수 있다.`,
      `${perimeter ? `밑면에서 남은 한 변은 ${cm(`${given}-${first}-${last}=${middle}`)}이다. ` : ""}두 삼각형은 합동인 밑면이다. 세 직사각형에서 가운데 삼각형에 붙인 변과 그 맞은편 변을 가로라 하면 가로 길이는 ${widths.map(cm).join(", ")}이고 세로 길이는 모두 기둥의 높이이다.`,
      `바깥 삼각형을 붙인 곳을 빼면 가로 두 개가 둘레에 남는다. 바깥 삼각형의 나머지 두 변은 접을 때 각각 길이가 같은 가로를 덮어야 한다. 두 길이가 달라 서로 바꾸면 한쪽은 모자라고 다른 쪽은 남아 제대로 닫히지 않는다.`,
      `바깥 삼각형에서 붙인 변의 맞은편 꼭짓점부터 둘레를 따라 열 변에 $1$번부터 $10$번까지 번호를 매긴다. $1$번은 삼각형의 한 변이다. 이어진 $2$번, $3$번은 이웃한 직사각형의 세로끼리 만나고 $4$번이 $1$번과 맞는 첫 가로이다.`,
      `다음 $5$번, $6$번도 만나고 $7$번은 다른 가로이다. $8$번, $9$번은 다시 세로끼리 만난다. 마지막 $10$번은 삼각형의 남은 변으로 $7$번과 만난다. 따라서 가로 쪽 짝은 $(1,4)$, $(7,10)$이고 세로끼리의 짝은 $(2,3)$, $(5,6)$, $(8,9)$이다.`,
      onlyOnce
        ? `펼친 길이에서 한 번만 칠한 ${cm(reading)}를 빼면 두 번씩 칠한 부분만 ${cm(`${ink}-${reading}=${ink - reading}`)} 남는다. 두 번 칠한 모서리의 길이의 합은 ${cm(`${ink - reading}\\div2=${twice}`)}이다.`
        : `겹친 곳은 한 번씩 덜 세므로 두 번 칠한 모서리의 길이의 합은 ${cm(`${ink}-${reading}=${twice}`)}이다. 한 번만 칠한 모서리의 길이의 합은 ${cm(`${reading}-${twice}=${once}`)}이다.`,
      `시작을 한 변씩 옮기면서 ${counts[count]} 변 안에 짝이 모두 들어오면 두 번, 하나만 들어오면 한 번으로 센다. $10$번 다음은 $1$번이고, 반대로 칠한 것도 끝에서 시작하면 같은 자리를 칠할 수 있다. 가로 두 개는 어느 쪽부터 번호를 매겨도 되므로 같은 모양끼리 모아 살핀다.`,
      ...work,
      `남은 경우마다 붙일 변과 같은 가로에 바깥 삼각형을 붙이고, 나머지 두 변도 길이가 같은 가로를 향하게 놓는다. 그러면 세 직사각형을 세웠을 때 세로끼리 높이가 맞고, 바깥 삼각형을 접어 빈 밑면을 꼭 덮을 수 있다.`,
      ...results.map((v) => v.check),
      `열 곳에서 시작하는 경우를 모두 확인했으므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `세 가로 ${widths.map(cm).join(", ")}에서 붙인 자리를 제외한 두 가로가 바깥 삼각형의 두 변과 각각 포개지는 이유를 설명하고 세로 세 쌍도 찾는다.`,
        partial: `바깥 삼각형을 붙인 곳을 빼면 둘레에 가로가 두 개 남는 것을 찾는다.`,
        alternative: `삼각기둥에서 자를 모서리인 세로 세 개와 한 밑면의 두 모서리를 각각 다른 색으로 표시한 후 펼쳐 같은 색의 짝을 따라간다.`,
        error: `세 가로가 ${widths.map(cm).join(", ")}로 서로 다른데도 바깥 삼각형을 뒤집어 붙여도 된다고 본다.`,
      },
      {
        full: `펼친 ${cm(ink)}와 접은 뒤의 기록 ${cm(reading)}에서 두 번 칠한 모서리의 합 ${cm(twice)}와 한 번만 칠한 합 ${cm(once)}를 구분한다.`,
        partial: `두 번씩 칠한 모서리만 펼친 상태에서 재면 합이 ${cm(2 * twice)}가 된다는 관계를 세운다.`,
        alternative: `두 번 칠한 모서리의 합 ${cm(twice)}를 두 번 더하고 한 번만 칠한 합 ${cm(once)}를 한 번 더해 ${cm(ink)}를 확인한다.`,
        error: onlyOnce
          ? `${cm(ink - reading)}를 둘로 나누지 않고 두 번 칠한 모서리의 합으로 쓴다.`
          : `접은 길이 ${cm(reading)}를 한 번만 칠한 모서리의 합이라고 본다.`,
      },
      {
        full: `열 곳에서 시작하는 ${counts[count]} 변에 대하여 세로와 가로가 포개지는 수를 나누고 두 합이 ${cm(twice)}, ${cm(once)}에 맞는 경우만 남긴다.`,
        partial: `$${example.start}$번부터 칠해서 가능한 높이 ${cm(example.height)}를 한 가지 구한다.`,
        alternative: `붙일 변을 ${widths.map(cm).join(", ")}로 바꾸어 가며 ${counts[count]} 변에서 알려진 가로 길이를 빼 세로 길이를 구하고 포갠 결과와 비교한다.`,
        error: `$10$번에서 $1$번으로 넘어가며 칠하는 경우를 빠뜨려 시작점을 $${11 - count}$곳만 센다.`,
      },
      {
        full: `가능한 $${results.length}$개 짝마다 삼각형이 꼭 닫히는 배치와 칠할 위치를 제시하여 ${cm(ink)}와 ${cm(reading)}를 모두 확인한다.`,
        partial: `${pair(example.height, example.hinge)}일 때 실제로 칠하는 예 한 가지를 보인다.`,
        alternative: `각 전개도에서 칠하지 않은 나머지 $${10 - count}$개 변의 위치를 표시하고 그 밖의 변을 접어 두 기록을 검사한다.`,
        error: `${cm(example.hinge)}인 변이 이미 두 면 사이에 붙어 있는데도 이 변을 바깥 둘레에 넣는다.`,
      },
    ],
  });
}

export const inkedNets: ReasoningFamily = {
  id: "reasoning-g6-bridge-inked-nets",
  grade: "초6",
  difficulty: "심화상",
  section: "1-2-3 각기둥의 전개도",
  title: "접으면 포개지는 전개도 둘레의 색칠",
  insight:
    "밑면이 꼭 닫힐 때의 변의 짝을 복원하고, 이웃한 변 중 접을 때 한 번 또는 두 번 칠해지는 모서리의 길이로 가능한 높이와 붙인 변을 모두 찾아야 한다.",
  cases: nets.map(unfold),
  solve(content, figure) {
    const [perimeter, one, two, x, y, z, howMany, length, measure, reading] =
      readPrompt(
        content,
        /^삼각기둥의 한 밑면은 (?:둘레가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$이고 두 변의 길이가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$|세 변의 길이가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$([1-9]\d?)\\,\\mathrm\{cm\}\$)이다\. 전개도에서 한 삼각형의 세 변에 직사각형이 하나씩 붙어 있다\. 다른 삼각형은 이 중 한 직사각형의 맞은편 변에 붙어 있다\.\n\n전개도의 바깥 둘레에서 잇달아 있는 (다섯|여섯|일곱) 변을 한 변씩 끝까지 칠했다\. 칠한 길이의 합은 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\$이다\. 접어서 삼각기둥을 만들면 (한 번만 칠한 모서리의 길이의 합은|겹친 곳을 한 번만 세었을 때 칠한 모서리의 길이의 합은) \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\$이다\. 가능한 높이와 바깥 삼각형을 붙인 변의 길이를 짝지어 모두 구하시오\. 각각 어디부터 칠하면 되는지 예를 들고 다른 경우가 없는 이유를 설명하시오\.$/,
        figure,
      );
    const edges = perimeter
      ? [+one, +two, +perimeter - +one - +two]
      : [+x, +y, +z];
    const [a, b, c] = edges.slice().sort((u, v) => u - v);
    if (a <= 0 || a + b <= c || a === b || b === c)
      throw Error("세 변의 길이를 확인하세요.");
    const size = howMany === "다섯" ? 5 : howMany === "여섯" ? 6 : 7;
    const singles = measure.startsWith("한 번");
    const solutions = new Map<string, [number, number]>();
    // Walk the three rectangular faces in cyclic order. A free end
    // contributes its own edge, while the hinged end contributes the two
    // other edges of the triangle, in reverse order. Try each unbroken
    // stroke and determine the height directly from its flat length.
    for (let hinge = 0; hinge < 3; hinge++) {
      const path: number[] = [];
      for (let i = 0; i < 3; i++) {
        path.push(3 + i);
        if (i === hinge) path.push((i + 2) % 3, (i + 1) % 3);
        else path.push(i);
        path.push(3 + ((i + 1) % 3));
      }
      for (let start = 0; start < path.length; start++) {
        const stroke = path.concat(path).slice(start, start + size);
        const vertical = stroke.filter((i) => i >= 3).length;
        const rest = stroke.reduce(
          (left, id) => left - (edges[id] ?? 0),
          +length,
        );
        if (rest <= 0) continue;
        let folded = 0;
        for (const id of new Set(stroke)) {
          if (singles && stroke.indexOf(id) !== stroke.lastIndexOf(id))
            continue;
          folded += id >= 3 ? rest : edges[id] * vertical;
        }
        if (folded !== +reading * vertical) continue;
        const height = rest / vertical;
        solutions.set(`${height}-${edges[hinge]}`, [height, edges[hinge]]);
      }
    }
    return requireResults([...solutions.values()])
      .sort(([h1, w1], [h2, w2]) => h1 - h2 || w1 - w2)
      .map(([h, w]) => pair(h, w))
      .join(" 또는 ");
  },
};
