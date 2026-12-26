import { eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { grid, spread, read, tex, list, bounded } from "./kit";
type Args = [
  g: number[],
  p: number,
  q: number,
  r: number,
  t: number,
  s: number,
];
const xs = [2, 4, 7, 13];
const maps = grid(xs, xs, xs, xs);
const bij = maps.filter((f) => new Set(f).size === 4);
const branches = ["안쪽의 값이 두 후보", "안쪽의 값이 세 후보"];
const at = (g: number[], x: number) => g[xs.indexOf(x)]!;
const inputs = (g: number[], y: number) => xs.filter((x) => at(g, x) === y);
function solve(
  g: number[],
  p: number,
  q: number,
  r: number,
  t: number,
  s: number,
) {
  const u = at(g, q),
    v = at(g, r),
    w = xs.find((z) => ![p, u, v].includes(z))!;
  const candidates = inputs(g, t);
  const remaining = candidates.filter((y) => y !== t && y !== s);
  const z = remaining[0]!,
    k = xs.find((y) => ![z, t, s].includes(y))!;
  return {
    u,
    v,
    w,
    candidates,
    remaining,
    z,
    k,
    answer: z - k,
    errors: [
      k - z,
      z + k,
      t - s,
      u - v,
      p - w,
      z - t,
      z - s,
      ...candidates.filter((y) => y !== z).map((y) => y - k),
      z - z,
    ],
  };
}
const made: Args[] = [];
for (const g of maps)
  for (const t of xs) {
    const candidates = inputs(g, t);
    if (candidates.length < 2 || !candidates.includes(t)) continue;
    for (const [p, q, r, s] of grid(xs, xs, xs, xs)) {
      const { u, v, w, remaining, answer, errors } = solve(g, p, q, r, t, s);
      if (
        remaining.length !== 1 ||
        t === s ||
        new Set([p, q, r]).size < 3 ||
        new Set([p, u, v]).size < 3 ||
        q === u ||
        r === v ||
        w === undefined ||
        bounded(answer, errors) ||
        xs.includes(Math.abs(answer))
      )
        continue;
      made.push([g, p, q, r, t, s]);
    }
  }
const prompt =
  "집합 $X=\\{2, 4, 7, 13\\}$에서 $X$로의 일대일대응 $f$와 함수 $g$가 있다. 함수 $g$가 다음 표와 같다.\n\n$\\begin{array}{c|cccc}x&2&4&7&13\\\\ \\hline g(x)&@&@&@&@\\end{array}$\n\n$(g\\circ f)(@)=@$, $(f\\circ g)(@)=@$, $(f\\circ g)(@)=@$일 때, $f(@)-f(@)$의 값을 구하는 과정을 서술하시오.";
function trial([g, p, q, r, t, s]: Args, f: number[]) {
  return (
    at(g, at(f, p)) === t && at(f, at(g, q)) === t && at(f, at(g, r)) === s
  );
}
export const fillTable = spec<Args>({
  key: "bijective-composition-table",
  title: "합성과 일대일대응으로 빈칸 정하기",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "합성의 조건을 각각 풀어 이미 쓴 함숫값을 제외하고 마지막 대응을 정한다.",
  why: "같은 값으로 가는 입력을 모두 찾고 두 조건에서 이미 쓰인 값을 제외해야 가능한 대응이 정해진다.",
  concepts: [1],
  pre: ["h2-03-02-c2"],
  bundle: "유한 대응",
  prompt,
  args: [],
  more: {
    domain: "원소가 넷이고 한 값으로 두 원소 또는 세 원소가 가는 함수",
    when: "일대일 조건을 지우면 답이 여럿이고 차례를 바꾸어 읽은 조건은 정답을 주지 않는다.",
    branch: branches.join(" / "),
    load: "네 개의 대응을 확인한다.",
    each: () =>
      spread(made, "빈칸")
        .filter(([g, p, q, r, t, s]) => {
          const { answer, w } = solve(g, p, q, r, t, s);
          return !bij.some(
            (row) =>
              at(row, at(g, p)) === t &&
              at(g, at(row, q)) === t &&
              at(g, at(row, r)) === s &&
              at(row, p) - at(row, w) === answer,
          );
        })
        .slice(0, 55),
    test: (...args) => {
      const { answer, errors } = solve(...args);
      return bounded(answer, errors);
    },
    same: (...args) => {
      const [g, p, q, r, t, s] = args;
      const { z } = solve(...args);
      return [
        "표의 모양:" +
          bij
            .map((order) =>
              [
                ...order.map((x) => order.indexOf(at(g, x))),
                ...[p, q, r, t, s].map((x) => order.indexOf(x)),
              ].join(""),
            )
            .sort()[0],
        "표의 두 값:" + z + ":" + s + ":" + t,
      ];
    },
    twin: (...g) => g.flat().join("|"),
    count: 6,
    drop: (...g) => tex(solve(...g).errors[2]!),
    audit: (...args) => {
      const { w, answer, errors } = solve(...args),
        [, p] = args;
      const answers = (rows: number[][]) =>
        new Set(
          rows
            .filter((row) => trial(args, row))
            .map((row) => at(row, p) - at(row, w)),
        );
      const good = answers(bij);
      return good.size !== 1 ||
        !good.has(answer) ||
        answers(maps).size <= 1 ||
        errors.includes(answer)
        ? "조건을 모두 적용한 값 또는 오류"
        : "";
    },
  },
  make(...args) {
    const [g, p, q, r, t, s] = args;
    const { u, v, w, candidates, z, k, answer } = solve(...args);
    const i = candidates.length - 2;
    return {
      slots: [...g, p, t, q, t, r, s, p, w],
      answer: tex(answer),
      branch: branches[i]!,
      steps: [
        "$f$가 서로 다른 원소를 서로 다른 원소에 대응시킨다는 점을 이용한다.",
        [
          "표에서 " +
            xs.map((x) => "$g(" + x + ")=" + at(g, x) + "$").join(", ") +
            "이다. " +
            "$f(g(" +
            q +
            "))=" +
            t +
            "$, $f(g(" +
            r +
            "))=" +
            s +
            "$에서 $f(" +
            u +
            ")=" +
            t +
            "$, $f(" +
            v +
            ")=" +
            s +
            "$이다.",
          "두 대응 중 하나만 바르게 구했다.",
          "표의 값과 조건을 화살표로 연결해도 된다.",
          "$g$를 생략해 $f(" +
            q +
            ")=" +
            t +
            "$, $f(" +
            r +
            ")=" +
            s +
            "$로 보았다.",
          undefined,
          { evidence: "직접 정해지는 두 대응" },
        ],
        [
          "$g(f(" +
            p +
            "))=" +
            t +
            "$에서 $f(" +
            p +
            ")$의 후보는 " +
            list(candidates) +
            "이다. 이미 쓴 값을 빼면 $f(" +
            p +
            ")=" +
            z +
            "$이다.",
          "후보를 모두 찾았으나 이미 쓴 값을 제외하지 않았다.",
          "남은 값마다 표를 확인해도 된다. 앞 오류는 다시 깎지 않는다.",
          "서로 다른 입력에 같은 값을 허용해 $f(" +
            p +
            ")=" +
            t +
            "$로 보았다.",
          undefined,
          { evidence: "겹치는 값 제외" },
        ],
        [
          "일대일대응이므로 남은 원소 $" +
            w +
            "$에 대하여 $f(" +
            w +
            ")=" +
            k +
            "$이다.",
          "남은 입력을 찾았으나 남은 함숫값을 잘못 찾았다.",
          "대응표로 확인해도 된다. 앞 실수는 다시 깎지 않는다.",
          "마지막 입력에 이미 사용한 값 $" + s + "$을 배정했다.",
          undefined,
          { evidence: "남은 대응" },
        ],
        "따라서 구하는 값은 $" + z + "-" + k + "=" + answer + "$이다.",
      ],
    };
  },
  check(slots) {
    const cells = slots.map(read);
    need(
      cells.every((x) => xs.includes(x)),
      "표의 원소",
    );
    const g = cells.slice(0, 4),
      [p, t, q, a, r, s, y, w] = cells.slice(4) as number[];
    const f = bij.filter(
      (row) =>
        at(g, at(row, p!)) === t &&
        at(row, at(g, q!)) === a &&
        at(row, at(g, r!)) === s,
    );
    need(f.length === 1 && p === y && w !== y && a === t, "대응이 하나");
    const val = (x: number) => at(f[0]!, x);
    return res(
      n(val(y!) - val(w!)),
      [
        eq("f(" + at(g, q!) + ")", a!),
        eq("f(" + at(g, r!) + ")", s!),
        ...xs.map((x) => eq("g(" + x + ")", at(g, x))),
      ],
      [eq("f(" + p + ")", val(p!))],
      [eq("f(" + w + ")", val(w!))],
    );
  },
});
