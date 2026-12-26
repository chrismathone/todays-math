import { conclusionRule } from "./conclusionRule";
import { eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { grid, read, tex, list, bounded } from "./kit";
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
    answer: (query(g, p) === p ? z : s) - k,
    errors: [
      k - z,
      z + k,
      t - s,
      u - v,
      p - w,
      ...(query(g, p) === p ? [z - t] : [z - k, t - z]),
      z - s,
      ...candidates.filter((y) => y !== z).map((y) => y - k),
      z - z,
    ],
  };
}
const selected: Args[] = [
  [[2, 2, 13, 7], 4, 7, 4, 2, 13],
  [[4, 4, 2, 4], 7, 7, 13, 4, 13],
  [[2, 13, 2, 7], 2, 13, 4, 2, 13],
  [[7, 7, 2, 13], 4, 7, 2, 7, 13],
  [[2, 2, 7, 4], 7, 4, 13, 2, 17],
];
const prompt =
  "집합 $X=\\{2, 4, 7, 13\\}$에서 $X$로의 일대일대응 $f$와 함수 $g$가 있다. 함수 $g$가 다음 표와 같다.\n\n$\\begin{array}{c|cccc}x&2&4&7&13\\\\ \\hline g(x)&@&@&@&@\\end{array}$\n\n$(g\\circ f)(@)=@$, $(f\\circ g)(@)=@$, $(f\\circ g)(@)=@$일 때, $f(@)-f(@)$의 값을 구하는 과정을 서술하시오.";
const prompts = [
  prompt,
  prompt.replace("$(f\\circ g)(@)=@$", "$(g\\circ f)(@)=@$"),
  prompt.replace("$(f\\circ g)(@)=@$일 때", "$(f\\circ g)(@)+f(@)=@$이면"),
];
const query = (g: number[], p: number) => (g.join() === "7,7,2,13" ? 2 : p);
const mode = (g: number[]) =>
  g.join() === "2,2,13,7" ? 1 : g.join() === "2,2,7,4" ? 2 : 0;
function trial([g, p, q, r, t, s]: Args, f: number[]) {
  const form = mode(g);
  if (form === 1)
    return (
      at(g, at(f, p)) === t && at(g, at(f, q)) === s && at(f, at(g, r)) === p
    );
  if (form === 2)
    return (
      at(g, at(f, p)) === t &&
      at(f, at(g, q)) === t &&
      at(f, at(g, r)) + at(f, p) === s
    );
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
  prompt: prompts,
  args: [],
  more: {
    domain: "원소가 넷이고 한 값으로 두 원소 또는 세 원소가 가는 함수",
    when: "일대일 조건을 지우면 답이 여럿이고 차례를 바꾸어 읽은 조건은 정답을 주지 않는다.",
    branch: [
      ...branches,
      "안쪽 후보가 각각 하나와 둘",
      "합 조건으로 입력 채우기",
    ].join(" / "),
    load: "네 개의 대응을 확인한다.",
    each: () => selected,
    test: (...args) => {
      if (mode(args[0])) return false;
      const { answer, errors } = solve(...args);
      return bounded(answer, errors);
    },
    same: (...args) => {
      const [g, p, q, r, t, s] = args;
      if (mode(g)) return ["다른합성:" + mode(g)];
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
    drop: (...g) =>
      tex(
        mode(g[0]) === 1 ? -3 : mode(g[0]) === 2 ? 0 : solve(...g).errors[2]!,
      ),
    audit: (...args) => {
      const special = mode(args[0]);
      const { w, answer, errors } = solve(...args),
        [, p] = args;
      const answers = (rows: number[][]) =>
        new Set(
          rows
            .filter((row) => trial(args, row))
            .map(
              (row) =>
                at(row, query(args[0], p)) -
                at(row, special === 1 || special === 2 ? 13 : w),
            ),
        );
      const good = answers(bij);
      if (special)
        return good.size !== 1 ||
          !good.has(special === 1 ? -11 : -3) ||
          answers(maps).size <= 1
          ? "대응 전수 검산"
          : "";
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
    const form = mode(g);
    if (form) {
      const first = form === 1;
      return {
        form,
        branch: first
          ? "안쪽 후보가 각각 하나와 둘"
          : "합 조건으로 입력 채우기",
        slots: [
          ...g,
          ...(first
            ? [4, 2, 7, 13, 4, 4, 4, 13]
            : [7, 2, 4, 2, 13, 7, 17, 7, 13]),
        ],
        answer: tex(first ? -11 : -3),
        answerError: "결론에 다른 값을 썼다. " + conclusionRule,
        steps: [
          "주어진 대응을 이용하여 $f$의 값을 정한다.",
          [
            "표에서 " +
              xs.map((x) => "$g(" + x + ")=" + at(g, x) + "$").join(", ") +
              "이다. " +
              (first
                ? "$g(f(7))=13$이고 $g$의 값이 $13$인 입력은 $7$뿐이므로 $f(7)=7$이다. $f(g(4))=4$에서 $f(2)=4$이다."
                : "$f(g(4))=2$이므로 $f(2)=2$이다. 또 $f(g(13))+f(7)=17$에서 $f(4)+f(7)=17$이다."),
            "두 관계 중 하나만 바르게 썼다.",
            "대응표나 값의 연결로도 인정한다. 여러 칸의 근거를 한꺼번에 보여도 된다.",
            first
              ? "$f(g(4))=4$에서 바로 $f(4)=4$로 썼다."
              : "$g$를 생략해 $f(7)=4$, $f(13)=13$으로 보았다.",
            undefined,
            { evidence: "두 조건에서 얻는 관계" },
          ],
          [
            first
              ? "$g(f(4))=2$이므로 $f(4)$는 $2$ 또는 $4$이다. $4$를 이미 썼으므로 $f(4)=2$이다."
              : "$g(f(7))=2$이므로 $f(7)$은 $2$ 또는 $4$이다. $2$를 이미 썼으므로 $f(7)=4$이다.",
            "후보를 찾았으나 남은 값 중 어느 것이 가능한지 결정하지 못했다.",
            "유일성이 드러나는 표도 된다. 앞 오류는 다시 깎지 않는다.",
            first
              ? "이미 사용한 $4$를 다시 써서 $f(4)=4$로 놓았다."
              : "이미 사용한 $2$를 다시 써서 $f(7)=2$로 놓았다.",
            undefined,
            { evidence: "후보의 결정" },
          ],
          [
            first
              ? "일대일대응에서 마지막 남은 값으로 $f(13)=13$이다."
              : "합 조건에서 $f(4)=13$이므로 일대일대응에서 남은 값은 $f(13)=7$이다.",
            "남은 입력은 찾았으나 출력을 잘못 골랐다.",
            "마지막 대응의 근거가 바르면 계산 실수와 따로 본다.",
            "이미 쓴 값을 써서 $f(13)=" + (first ? 7 : 4) + "$로 놓았다.",
            undefined,
            { evidence: "마지막 대응" },
          ],
          "따라서 구하는 차는 $" +
            (first ? 2 : 4) +
            (first ? "-13=" : "-7=") +
            (first ? -11 : -3) +
            "$이다.",
        ],
      };
    }
    const { u, v, w, candidates, z, k, answer } = solve(...args);
    const i = candidates.length - 2;
    const grading =
      "여러 칸을 표나 식으로 한꺼번에 정해도 근거가 있으면 만점이다.";
    return {
      form: 0,
      slots: [...g, p, t, q, t, r, s, query(g, p), w],
      answer: tex(answer),
      branch: branches[i]!,
      answerError: "결론에 다른 값을 썼다. " + conclusionRule,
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
          "필요한 열만 써도 된다. " + grading + "",
          "$g$를 빠뜨려 $f(" +
            q +
            ")=" +
            t +
            "$, $f(" +
            r +
            ")=" +
            s +
            "$로 보았다.",
          undefined,
          { evidence: "조건에서 구한 두 대응" },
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
          "가능한 후보를 찾았으나 남은 값 중 어느 것이 가능한지 결정하지 못했다.",
          "조건을 모두 검사한 표도 된다. 앞 오류는 다시 깎지 않는다.",
          "서로 다른 입력에 같은 값을 허용해 $f(" +
            p +
            ")=" +
            candidates.find((a) => a !== z)! +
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
          "마지막 대응의 근거가 바르면 계산 실수와 따로 본다.",
          "마지막 입력에 이미 사용한 값 $" + s + "$을 배정했다.",
          undefined,
          { evidence: "남은 대응" },
        ],
        "따라서 구하는 값은 $" +
          (query(g, p) === p ? z : s) +
          "-" +
          k +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots, form) {
    const cells = slots.map(read);
    need(
      cells.every((x, j) =>
        form === 2 && j === 10 ? x === 17 : xs.includes(x),
      ),
      "표의 원소",
    );
    const g = cells.slice(0, 4),
      [p, t, q, a, r, s, y, w] = cells.slice(4) as number[];
    if (form) {
      const data = cells.slice(4);
      const [i, k, j, l, z, v, c, m, h] = data;
      const good = bij.filter((row) => {
        const F = (x: number) => at(row, x),
          G = (x: number) => at(g, x);
        return (
          G(F(i!)) === k &&
          (form === 1
            ? G(F(j!)) === l && F(G(z!)) === v
            : F(G(j!)) === l && F(G(z!)) + F(v!) === c)
        );
      });
      need(
        good.length === 1 &&
          i === (form === 1 ? c : m) &&
          (!form || form === 1 || i === v),
        "합성 조건과 입력",
      );
      const F = (x: number) => at(good[0]!, x);
      return res(
        n(F(i!) - F((form === 1 ? m : h)!)),
        [
          ...(form === 1
            ? [eq("f(" + j + ")", F(j!)), eq("f(" + at(g, z!) + ")", v!)]
            : [
                eq("f(" + at(g, j!) + ")", l!),
                eq("f(" + at(g, z!) + ")+f(" + v + ")", c!),
              ]),
          ...g.map((v, i) => eq("g(" + xs[i] + ")", v)),
        ],
        [eq("f(" + i + ")", F(i!))],
        [eq("f(" + (form === 1 ? m : h) + ")", F((form === 1 ? m : h)!))],
      );
    }
    const f = bij.filter(
      (row) =>
        at(g, at(row, p!)) === t &&
        at(row, at(g, q!)) === a &&
        at(row, at(g, r!)) === s,
    );
    need(
      f.length === 1 && query(g, p!) === y && w !== y && a === t,
      "대응이 하나",
    );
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
