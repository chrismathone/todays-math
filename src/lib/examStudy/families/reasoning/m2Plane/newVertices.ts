import type { ReasoningCase } from "../types";
import {
  criteria,
  gcd,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  ray,
  recover,
  roman,
  segment,
  triangle,
} from "./common";
const [A, B, C, D, O, P, Q] = [..."ABCDOPQ"].map(point);
const [ao, bo, oc, od, op, oq] = ["AO", "BO", "OC", "OD", "OP", "OQ"].map(
  segment,
);
const [aob, boc, cod, doa] = ["AOB", "BOC", "COD", "DOA"].map(triangle);
const observations = {
  넓이: "세 넓이는 순서와 관계없이 $#$, $#$, $#$이다",
  합: "세 넓이를 두 개씩 골라 더한 세 값은 작은 것부터 $#$, $#$, $#$이다",
  비: "세 넓이는 작은 것부터 그 비가 $#:#:#$이고 합은 $#$이다",
};
const extremes = {
  넓이: "세 넓이 중 가장 작은 값은 $#$, 가장 큰 값은 $#$이다",
  합: "두 넓이를 골라 더한 값 중 가장 작은 값은 $#$, 가장 큰 값은 $#$이다",
  비: "가장 작은 넓이와 가장 큰 넓이의 비는 $#:#$이고 세 넓이의 합은 $#$이다",
};
const conditions = {
  모두: "",
  바깥: `$${ao}>${oc}$, $${bo}>${od}$이다. `,
  엇갈림: `$${ao}>${oc}$, $${bo}<${od}$이다. `,
  한쪽: `$${ao}=${oc}$와 $${bo}=${od}$ 중 하나만 성립한다. `,
};
const prompt = questions(
  ["모두", "바깥", "엇갈림", "한쪽"],
  ["넓이", "합", "비"],
  ["넓이"],
  (position, record) =>
    `볼록사각형 $${roman("ABCD")}$의 두 대각선은 ${O}에서 만난다. $${boc}$, $${cod}$, $${doa}$의 넓이를 기록했다. ${position === "한쪽" ? extremes[record] : observations[record]}. ${conditions[position]}반직선 $${ray("OC")}$, $${ray("OD")}$ 위에 각각 ${P}, ${Q}를 잡아 평행사변형 $${roman("ABPQ")}$를 만든다. 원래 꼭짓점과 겹쳐도 된다. 이 평행사변형의 넓이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
);
const areas = [
  [6, 9, 18],
  [6, 12, 18],
  [12, 15, 20],
  [5, 8, 15],
  [9, 12, 21],
  [4, 10, 16],
  [8, 12, 21],
  [5, 10, 24],
  [9, 15, 25],
  [6, 6, 17],
  [10, 10, 24],
  [15, 15, 30],
] as const;
function make([a, b, c]: (typeof areas)[number], i: number): ReasoningCase {
  const { a: position, b: record, print } = prompt.at(i);
  const total = a + b + c,
    g = gcd(gcd(a, b), c),
    p = a / g,
    q = b / g,
    r = c / g;
  const middleOnly = position === "한쪽";
  const values = middleOnly
    ? record === "넓이"
      ? [a, c]
      : record === "합"
        ? [a + b, b + c]
        : [p, r, total]
    : record === "넓이"
      ? [a, b, c]
      : record === "합"
        ? [a + b, a + c, b + c]
        : [p, q, r, total];
  const size = middleOnly
    ? "먼저 같은 넓이가 생기는 까닭을 찾는다."
    : record === "넓이"
      ? `세 넓이는 $${a}$, $${b}$, $${c}$이지만 어느 넓이가 $z$인지는 아직 알 수 없다.`
      : record === "합"
        ? `각 넓이가 두 번씩 든 합은 $${a + b}+${a + c}+${b + c}=${2 * a + b + c}+${b + c}=${2 * total}$이다. 세 넓이의 합은 $${2 * total}\\div 2=${total}$이다. 각 합에서 빠진 넓이는 $${total}-${b + c}=${a}$, $${total}-${a + c}=${b}$, $${total}-${a + b}=${c}$이다.`
        : `세 넓이를 합하면 $${p}+${q}+${r}=${p + q}+${r}=${total / g}$몫이다. 한 몫은 $${total}\\div ${total / g}=${g}$이므로 넓이는 $${g}\\times ${p}=${a}$, $${g}\\times ${q}=${b}$, $${g}\\times ${r}=${c}$이다.`;
  const steps: string[] = [],
    results: number[] = [];
  const reasoning = {
    모두: `주어진 위치 조건이 따로 없으므로 $z$에 세 수를 각각 넣는다. $y$와 $w$를 맞바꾸어도 곱은 같으므로 한 순서씩만 계산해도 된다.`,
    바깥: `$${ao}>${oc}$이므로 $w>z$이고 $${bo}>${od}$이므로 $y>z$이다. $z=${b}$ 또는 $z=${c}$이면 남은 두 수 중 $${a}$가 더 작아 조건에 어긋난다. 따라서 $z=${a}$뿐이며 나머지 두 수의 순서는 곱에 영향을 주지 않는다.`,
    엇갈림: `$${ao}>${oc}$이므로 $w>z$이고 $${bo}<${od}$이므로 $y<z$이다. $z=${a}$이면 더 작은 $y$가 없고 $z=${c}$이면 더 큰 $w$가 없다. 따라서 $y=${a}<${b}=z$이고 $w=${c}$이다.`,
    한쪽: `$w=z$와 $y=z$ 중 하나만 성립해야 한다. 따라서 두 번 나오는 수가 $z$이다. $y$, $w$를 맞바꿔도 곱은 같으므로 큰 수와 작은 수 중 어느 쪽이 반복되는지 나눈다.`,
  };
  const candidates: [number, number, number][] =
    position === "모두"
      ? [
          [a, b, c],
          [b, a, c],
          [c, a, b],
        ]
      : position === "바깥"
        ? [[a, b, c]]
        : [[b, a, c]];
  if (middleOnly) {
    // The printed extrema do not specify which value is repeated.
    // These records are chosen with a=b<c in the first realisation.
    if (record === "넓이") {
      steps.push(
        `두 넓이가 $${a}$이면 남은 값은 $${c}$이다. 두 넓이가 $${c}$이면 남은 값은 $${a}$이다. $0<${a}<${c}$이므로 둘 다 조사한다.`,
      );
      candidates.push([c, a, c]);
    } else if (record === "합") {
      const min = a + b,
        max = b + c,
        large = max / 2,
        small = min - large;
      steps.push(
        `작은 넓이가 반복되면 가장 작은 합의 절반인 $${min}\\div 2=${a}$이고 큰 넓이는 $${max}-${a}=${c}$이다. $0<${a}<${c}$이다.`,
        `큰 넓이가 반복되면 가장 큰 합의 절반인 $${max}\\div 2=${large}$이고 작은 넓이는 $${min}-${large}=${small}$이다. $0<${small}<${large}$이다.`,
      );
      candidates.push([large, small, large]);
    } else {
      const shares = p + 2 * r,
        other = total / shares;
      steps.push(
        `작은 넓이가 두 번 나오면 $${p}+${p}+${r}=${2 * p}+${r}=${2 * p + r}$몫이다. 한 몫은 $${total}\\div ${2 * p + r}=${g}$이므로 두 넓이는 $${p}\\times ${g}=${a}$, $${r}\\times ${g}=${c}$이다.`,
        `큰 넓이가 두 번 나오면 $${p}+${r}+${r}=${p + r}+${r}=${shares}$몫이다. 한 몫은 $${total}\\div ${shares}=${other}$이므로 두 넓이는 $${p}\\times ${other}=${p * other}$, $${r}\\times ${other}=${r * other}$이다.`,
      );
      candidates.push([r * other, p * other, r * other]);
    }
  }
  for (const [z, y, w] of candidates) {
    if (middleOnly) {
      const low = Math.min(y, w),
        high = Math.max(y, w);
      const check =
        record === "넓이"
          ? `가장 작은 값과 큰 값은 각각 $${low}$, $${high}$이다.`
          : record === "합"
            ? `가장 작은 합은 $${low}+${z}=${a + b}$, 가장 큰 합은 $${z}+${high}=${b + c}$이다.`
            : `$${low}:${high}=${p}:${r}$이고 $${low}+${z}+${high}=${low + z}+${high}=${total}$이다.`;
      steps.push(`$z=${z}$인 경우 ${check}`);
    }
    const x = (y * w) / z;
    results.push(4 * x);
    steps.push(
      `$(y,z,w)=(${y},${z},${w})$이면 $x=${y}\\times ${w}\\div ${z}=${y * w}\\div ${z}=${x}$이다. 따라서 새 넓이는 $4\\times ${x}=${4 * x}$이다.`,
      `이 경우 $${oc}=2\\times ${z}=${2 * z}$, $${ao}=2\\times ${w}=${2 * w}$, $${bo}=${y}\\div ${z}=${ratio(y, z)}$로 잡는다.`,
      `${position === "모두" ? `세 길이가 양수이므로 이 배치가 가능하다.` : position === "한쪽" ? `$${w}${w === z ? "=" : "\\ne "}${z}$, $${y}${y === z ? "=" : "\\ne "}${z}$이므로 정확히 한 대각선만 이등분된다.` : `$${w}>${z}$, $${y}${y > z ? ">" : "<"}${z}$이므로 두 길이의 대소도 맞는다.`}`,
    );
  }
  const answer = results
    .sort((a, b) => a - b)
    .map((v) => `$${v}$`)
    .join(", ");
  const [z, y, w] = candidates[0];
  return {
    parameters: { comparison: position, record: [record, ...values] },
    branch:
      position === "모두"
        ? "세 넓이를 모두 맞은편에 대입"
        : position === "바깥"
          ? "가장 작은 넓이가 맞은편"
          : position === "한쪽"
            ? "같은 넓이 한 쌍으로 결정"
            : "두 대소 관계로 가운데 넓이를 결정",
    content: print(...values),
    answer,
    steps: [
      `평행사변형이 되려면 두 대각선이 서로를 이등분해야 하므로 $${op}=${ao}$, $${oq}=${bo}$이다. 거꾸로도 성립한다. 이웃한 두 작은 삼각형의 밑변과 높이가 각각 같아 새 넓이는 $${aob}$의 넓이의 네 배이다.`,
      `$${aob}$, $${boc}$, $${cod}$, $${doa}$의 넓이를 차례로 $x$, $y$, $z$, $w$로 놓는다. ${size}`,
      `${B}, ${D}에서 내린 높이를 각각 공통으로 쓰면 $x:y=${ao}:${oc}$, $w:z=${ao}:${oc}$이다. 따라서 $x:y=w:z$에서 $xz=yw$, $x=yw\\div z$이다.`,
      `${C}에서 다른 대각선에 내린 높이를 이용하면 $y:z=${bo}:${od}$이다. ${reasoning[position]}`,
      `실제로 ${O}에서 수직인 두 직선을 그어 서로 반대쪽에 ${A}와 ${C}, ${B}와 ${D}를 놓으면 볼록사각형이 된다. $${od}=1$, $${oc}=2z$, $${ao}=2w$, $${bo}=y\\div z$로 잡는다.`,
      `그러면 $${cod}$와 $${doa}$의 넓이는 $2z\\times1\\div2=z$, $2w\\times1\\div2=w$이고 $${boc}$의 넓이는 $2z\\times(y\\div z)\\div2=2y\\div2=y$이다.`,
      ...steps,
      `각 경우에 ${A}, ${B}를 ${O}에 대하여 대칭이동해 ${P}, ${Q}를 만들 수 있으므로 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `두 대각선의 중점 조건을 양방향으로 확인하여 새 넓이가 $4x$가 됨을 보였다.`,
        `$${op}=${ao}$를 만족하도록 ${P}를 정했다.`,
        `한 쌍의 대변이 평행하고 길이도 같음을 두 삼각형의 합동으로 보인 뒤, 넓이가 $${(y * w) / z}$인 삼각형 네 개를 더했다.`,
        `원래 사각형도 평행사변형이라고 가정하여 기록된 넓이 $${a}$가 네 곳에 반복된다고 보았다.`,
      ),
      mark(
        middleOnly
          ? `넓이 관계 $xz=yw$를 얻고 반복되는 넓이가 $${b}$ 또는 $${candidates[1][0]}$인 두 경우를 모두 복원했다.`
          : `높이가 같은 삼각형을 두 쌍 찾아 $xz=yw$를 얻고 세 수 $${a}$, $${b}$, $${c}$의 위치를 판정했다.`,
        `주어진 기록에서 $${a}$, $${b}$, $${c}$를 복원했다.`,
        `다른 대각선을 밑변으로 삼아 $x:w=y:z$에서 $x=${(y * w) / z}$인 경우를 찾고 남은 순서도 조사했다.`,
        `두 대각선에서 잰 비를 뒤집어 $${y}$와 $${w}$를 곱하는 대신 나누었다.`,
      ),
      mark(
        `양쪽에 둘 점의 길이를 구성해 ${answer}의 각 넓이가 실제로 가능함을 확인했다.`,
        `$z=${z}$일 때 $4x=${(4 * y * w) / z}$를 구했다.`,
        `$${oc}=1$로 먼저 정하고 $${od}=${2 * z}$로 잡은 뒤 두 넓이의 비로 남은 길이를 구해 ${answer}의 각 경우를 확인했다.`,
        `$x=${(y * w) / z}$를 새 사각형의 넓이로 바로 적고 나머지 세 삼각형을 빠뜨렸다.`,
      ),
    ],
  };
}
export const newVertices = plane({
  id: "reasoning-m2-plane-new-vertices",
  section: criteria,
  difficulty: "심화상",
  geometryPoints: "ABCDOPQ",
  title: "세 넓이의 기록과 두 꼭짓점을 옮긴 사각형",
  insight:
    "대각선의 중점을 고정하면 처음의 한 삼각형이 새 넓이를 결정한다. 높이가 같은 두 쌍으로 빠진 넓이를 복원하고 세 기록의 위치가 실제로 가능한지 확인한다.",
  cases: areas.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [m, n, k, t],
    } = prompt.read(content, figure);
    if (a === "한쪽") {
      // One diagonal is bisected. The missing area then agrees with
      // the non-repeated value. Recover the two extremes from the
      // printed balances, accounting for either multiplicity.
      possible(m < n);
      const seen = new Map<number, string>();
      for (const lowTwice of [true, false]) {
        const hit =
          b === "넓이"
            ? { u: m, v: n, unit: 1 }
            : b === "비"
              ? recover([n, -m, 0], lowTwice ? [2, 1, k] : [1, 2, k])
              : lowTwice
                ? recover([2, 0, m], [1, 1, n])
                : recover([1, 1, m], [0, 2, n]);
        if (!hit || hit.u >= hit.v) continue;
        const missing = lowTwice ? hit.v : hit.u;
        seen.set(missing / hit.unit, `$${ratio(4 * missing, hit.unit)}$`);
      }
      possible(seen.size > 0);
      return [...seen]
        .sort(([a], [b]) => a - b)
        .map(([, s]) => s)
        .join(", ");
    }
    // Unlabelled twice-areas when sums are recorded. For ratio records
    // work in shares until the final conversion to area units.
    const scale = b === "합" ? 2 : b === "비" ? m + n + k : 1;
    const values = b === "합" ? [n + k - m, m + k - n, m + n - k] : [m, n, k];
    const factor = b === "비" ? t : 1;
    possible(
      values.every((x) => x > 0) && (b === "넓이" || (m <= n && n <= k)),
    );
    const results = new Map<number, string>();
    for (const [i, j, k] of [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]) {
      const r = values[i],
        s = values[j],
        h = values[k];
      if (a === "바깥" && !(r > h && s > h)) continue;
      if (a === "엇갈림" && !(r < h && s > h)) continue;
      // Extend OC to AC. The ratio of areas of ABCD to BCD is
      // AC/OC = (COD + DOA)/COD. Subtract the three observed
      // triangles from that whole before doubling twice.
      const whole = (r + h) * (h + s);
      const missing = whole - (r + h + s) * h;
      const top = 4 * missing * factor,
        den = h * scale;
      results.set(top / den, `$${ratio(top, den)}$`);
    }
    possible(results.size > 0);
    return [...results]
      .sort(([a], [b]) => a - b)
      .map(([, value]) => value)
      .join(", ");
  },
});
