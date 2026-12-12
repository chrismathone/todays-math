import type { ReasoningCase } from "../types";
import { list, mark, pairs, questions, rangeFamily } from "./shared";

const layouts = {
  adjacent: [0, 2, 1, 3],
  crossing: [0, 1, 2, 3],
  nested: [0, 1, 3, 2],
};
const statements = {
  above: "위쪽에 있는 점은 정확히 $#$개이다.",
  below: "아래쪽에 있는 점은 정확히 $#$개이다.",
  lead: "위쪽에 있는 점이 아래쪽에 있는 점보다 $#$개 많다.",
  trail: "아래쪽에 있는 점이 위쪽에 있는 점보다 $#$개 많다.",
};
const prompt = questions(
  ["adjacent", "crossing", "nested"],
  ["above", "below", "lead", "trail"],
  ["find"],
  (layout, comparison) => {
    const entries = layouts[layout]
      .map((i) => `$(#,${["u", "v", "u+#", "v+#"][i]})$`)
      .join(", ");
    return `같은 단위로 측정한 두 변량의 관측값 $(x,y)$는 ${entries}이다. $u,v$는 자연수이고 $u+v=#$이다. $x$가 작은 순서로 보면 $y$는 계속 커지거나 계속 작아진다. 이 자료로 산점도를 그리면 직선 $y=x$의 ${statements[comparison]} 가능한 $(u,v)$를 모두 구하고 두 변량의 상관관계의 방향과 그 이유를 설명하시오.`;
  },
);
const observations = [
  [[1, 4, 10, 12], 3, 4, 12, 2],
  [[2, 6, 13, 23], 3, 11, 13, 2],
  [[2, 9, 15, 24], 8, 13, 15, 1],
  [[4, 7, 12, 15], 5, 4, 13, 1],
  [[12, 17, 20, 25], 7, 8, 30, 2],
  [[8, 17, 19, 25], 11, 7, 24, 2],
  [[11, 15, 17, 25], 10, 12, 24, 1],
  [[16, 18, 22, 34], 6, 13, 33, 2],
  [[8, 10, 13, 20], 11, 2, 21, 2],
  [[6, 9, 14, 16], 10, 4, 15, 2],
  [[1, 7, 11, 13], 10, 2, 12, 1],
  [[9, 14, 20, 23], 12, 4, 23, 1],
] as const;

function make(
  [xs, r, s, sum, count]: (typeof observations)[number],
  i: number,
): ReasoningCase {
  const { a: layout, b: rule, print } = prompt.at(i);
  const indices = layouts[layout],
    offsets = [0, 0, r, s];
  const ys = indices.map((h) => ["u", "v", `u+${r}`, `v+${s}`][h]);
  const args = indices.flatMap((h, j) =>
    offsets[h] ? [xs[j], offsets[h]] : [xs[j]],
  );
  const t = sum + s - r;
  const bounds = {
    adjacent: [0, sum - r],
    crossing: [sum - r, Math.min(sum, t)],
    nested: [t, sum],
  }[layout];
  const [lo, hi] = bounds;
  const us = Array.from(
    { length: Math.floor((hi - 1) / 2) - Math.floor(lo / 2) },
    (_, j) => Math.floor(lo / 2) + 1 + j,
  );
  const range =
    layout === "adjacent"
      ? `$u+${r}<v$에 대입하면 $u+${r}<${sum}-u$이므로 $2u<${sum}-${r}=${sum - r}$이다. 양 끝의 두 비교는 $${r}>0$, $${s}>0$이므로 항상 맞는다.`
      : `$u<v$에서 $u<${sum}-u$이므로 $2u<${sum}$이다. ` +
        (layout === "crossing"
          ? `$v<u+${r}$에서 $${sum}-u<u+${r}$이므로 $2u>${sum}-${r}=${sum - r}$이다. 또 $u+${r}<${sum}-u+${s}$에서 $2u<${sum}+${s}-${r}=${sum + s}-${r}=${t}$이다.`
          : `$v<v+${s}$는 항상 맞고 $v+${s}<u+${r}$에서 $${sum}-u+${s}<u+${r}$이므로 $2u>${sum}+${s}-${r}=${sum + s}-${r}=${t}$이다.`);
  const valid: number[][] = [];
  const up = rule === "above" || rule === "lead",
    diff = rule === "lead" || rule === "trail";
  const rows = us.map((u) => {
    const v = sum - u,
      values = indices.map((h) => [u, v, u + r, v + s][h]);
    const a = values.filter((y, j) => y > xs[j]).length,
      b = values.filter((y, j) => y < xs[j]).length;
    const checks = values
      .map(
        (y, j) => `$${y}${y === xs[j] ? "=" : y > xs[j] ? ">" : "<"}${xs[j]}$`,
      )
      .join(", ");
    const [more, less] = up ? [a, b] : [b, a];
    const value = diff ? more - less : more;
    if (value === count) valid.push([u, v]);
    return `$u=${u}$이면 $v=${sum}-${u}=${v}$이고 $${u}+${r}=${u + r}$, $${v}+${s}=${v + s}$이다. ${checks}이므로 위쪽은 $${a}$개, 아래쪽은 $${b}$개이다. ${diff ? `$${more}-${less}=${value}$이다. ` : ""}${value === count ? "조건에 맞는다." : `$${value}\\ne ${count}$이므로 제외한다.`}`;
  });
  const equality = valid.find(([u, v]) =>
    indices.some((h, j) => [u, v, u + r, v + s][h] === xs[j]),
  )!;
  const runs = valid.map(
    ([u, v]) => `$${indices.map((h) => [u, v, u + r, v + s][h]).join("<")}$`,
  );
  const answer = `${pairs(valid)}, 양의 상관관계`;
  const separated = valid.length > 1 && valid[0][0] + 1 !== valid[1][0];
  const side = up ? "위" : "아래";
  return {
    parameters: {
      observations: xs.map((x, j) => [x, ys[j]]),
      sum,
      [rule]: count,
    },
    branch:
      valid.length === 1
        ? "한 쌍만 남는 경우"
        : separated
          ? "사이의 후보가 빠지는 경우"
          : "연이어 남는 두 쌍",
    content: print(...args, sum, count),
    answer,
    steps: [
      `먼저 $y$가 어느 쪽으로 변하는지 정해야 한다. $${xs.join("<")}$이고 $u$보다 뒤에 더 큰 $u+${r}$이 나오므로 계속 작아질 수 없다. 따라서 $${ys.join("<")}$이다.`,
      `합에서 $v=${sum}-u$이다. ${range}`,
      `이 조건을 모으면 $${lo}<2u<${hi}$이다. 이 사이의 양의 짝수는 ${list(us.map((u) => 2 * u))}뿐이다. $2$로 나누면 가능한 $u$는 ${list(us)}이다. 모두 $${sum}$보다 작아 $v$도 자연수이다.`,
      `단위가 같으므로 각 점에서 $y$를 $x$와 차례로 비교한다. $y>x$이면 위쪽, $y<x$이면 아래쪽이고 $y=x$이면 어느 쪽에도 세지 않는다.${diff ? ` ${side}쪽 개수에서 반대쪽 개수를 뺀 값이 $${count}$이어야 한다.` : ""}`,
      ...rows,
      `남은 ${pairs(valid)}에서는 ${valid.map(([u, v]) => `$${u}+${v}=${sum}$`).join(", ")}이고 $y$의 순서도 ${runs.join(", ")}이므로 모두 가능하다. $x$가 커질수록 $y$도 커져 양의 상관관계이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$u$와 $u+${r}$의 순서로 증가를 판별하고 $${lo}<2u<${hi}$를 구했다.`,
        `$v=${sum}-u$로 나타내고 $${ys.join("<")}$를 세웠다.`,
        `$u$를 $${sum}-v$로 바꾸어 $v$가 가질 수 있는 자연수 범위를 먼저 구했다.`,
        `크고 작음이 뒤집히는 경우에도 양의 상관관계일 수 있다는 이유로 문제의 엄격한 순서를 무시했다.`,
      ),
      mark(
        `$u$가 ${list(us)}일 때의 위쪽과 아래쪽 점을 각각 분류했다.`,
        `$u=${equality[0]}$인 경우 직선 위의 점을 구별했다.`,
        `네 점마다 $y-x$의 부호가 바뀌는 $u$ 값을 먼저 표시했다.`,
        `직선 위의 점을 ${side}쪽에 포함해 셌다.`,
      ),
      mark(
        `${diff ? `두 개수의 차가` : `${side}쪽 점이`} $${count}$${diff ? "인" : "개인"} ${pairs(valid)}를 남기고 증가 방향을 밝혔다.`,
        `${pairs([valid[0]])}에서 $y$가 증가함을 확인했다.`,
        `가능한 쌍마다 산점도를 그려 직선 양쪽의 점 수와 상관 방향을 읽었다.`,
        diff
          ? `위쪽과 아래쪽의 개수를 뺄 때 순서를 바꾸었다.`
          : `위쪽과 아래쪽을 바꿔 읽어 개수를 골랐다.`,
      ),
    ],
  };
}

export const pairedScores = rangeFamily({
  id: "reasoning-m3-range-paired-scores",
  section: "산점도와 상관관계",
  title: "네 쌍의 관측값과 두 자연수",
  difficulty: "심화중",
  insight:
    "관측값의 순서와 합이 정하는 후보를 좁힌 뒤 같은 값이 짝을 이루는 점까지 구별하여 직선 양쪽의 점을 세어야 한다.",
  cases: observations.map(make),
  solve(content, figure) {
    const { a, b, values } = prompt.read(content, figure);
    const [sum, count] = values.slice(-2);
    let cursor = 0;
    const rows = layouts[a]
      .map((term) => ({
        x: values[cursor++],
        u: term % 2 === 0,
        add: term < 2 ? 0 : values[cursor++],
      }))
      .sort((m, n) => m.x - n.x);
    if (rows.some((r, i) => i > 0 && rows[i - 1].x === r.x))
      throw Error("가로축 관측값의 순서가 정해지지 않습니다.");
    const valid: number[][] = [];
    let direction = 0;
    // Ignore the order in which pairs are printed. Both monotone directions
    // must be checked on the actual observations after sorting by x.
    for (let v = sum - 1; v >= 1; v--) {
      const u = sum - v,
        ys = rows.map((r) => (r.u ? u : v) + r.add);
      const sign = Math.sign(ys[3] - ys[0]);
      if (!sign || ys.some((y, i) => i && sign * (y - ys[i - 1]) <= 0))
        continue;
      const score = rows.reduce((n, r, i) => {
        const z = Math.sign(ys[i] - r.x);
        if (b === "above") return n + Number(z === 1);
        if (b === "below") return n + Number(z === -1);
        return n + (b === "lead" ? z : -z);
      }, 0);
      if (score !== count) continue;
      if (direction && sign !== direction)
        throw Error("상관 방향을 확정할 수 없습니다.");
      direction = sign;
      valid.push([u, v]);
    }
    if (!valid.length) throw Error("조건에 맞는 관측값이 없습니다.");
    return `${pairs(valid)}, ${direction > 0 ? "양" : "음"}의 상관관계`;
  },
});
