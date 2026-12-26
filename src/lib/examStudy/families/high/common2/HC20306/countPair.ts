import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { span, perms, sum, grid, read, tex, spread, wrong } from "./kit";
type A = [p: number, s: number, b: number, c: number];
const xs = span(1, 5),
  all = perms(xs);
const branches = ["그대로인 대응도 있음", "다른 원소로만 대응"];
const arrangements = [1, 1, 2, 6, 24, 120];
function byPair(p: number, s: number, b: number, c: number) {
  const pairs = xs
    .map((u) => [u, s - u] as const)
    .filter(
      ([u, v]) => xs.includes(v) && (u === p || v === p ? u === v : true),
    );
  const parts = pairs.map(([u, v]) => {
    const used = v === p ? 1 : 2;
    const total = arrangements[5 - used]!;
    const possible = b === v ? c === p : c !== p && c !== u;
    const remove = possible ? arrangements[4 - used]! : 0;
    return { u, v, total, remove, left: total - remove };
  });
  const answer = sum(parts.map((row) => row.left));
  const bad = [
    sum(parts.map((row) => row.total)),
    sum(parts.map((row) => row.remove)),
    sum(parts.filter((row) => row.u < row.v).map((row) => row.left)),
    sum(parts.filter((row) => row.u > row.v).map((row) => row.left)),
    ...parts.filter((row) => row.left).map((row) => answer - row.left),
  ];
  return { parts, answer, bad };
}
export const countPair = spec<A>({
  key: "count-from-inverse-pair",
  title: "함숫값과 역함숫값의 합이 정해진 대응의 개수",
  format: "단답형",
  difficulty: "심화중",
  ability: "reasoning",
  plan: "함숫값과 역함숫값의 순서쌍마다 고정되는 대응을 적고 금지된 대응을 제외한다.",
  why: "두 값이 모두 주어진 입력과 같을 때만 대응 하나가 정해진다. 다른 수로 두 값이 같으면 두 대응이 정해진다. 금지한 출력이 이미 쓰였는지도 확인해야 한다.",
  concepts: [1, 3],
  pre: ["h1-03-01-c2"],
  bundle: "대응 읽기",
  prompt:
    "집합 $X=\\{1, 2, 3, 4, 5\\}$에서 $X$로의 일대일대응 $f$ 중 $f(@)+f^{-1}(@)=@$, $f(@)\\ne @$를 만족시키는 함수의 개수를 구하시오.",
  args: [],
  more: {
    domain: "다섯 원소의 집합에서 두 함숫값의 합은 3부터 9까지이다.",
    when: "조건 하나를 생략하거나 두 함숫값의 순서를 한쪽만 세면 답이 다르다.",
    branch: branches.join(" / "),
    load: "가능한 순서쌍을 넷 이하로 나누고 대응의 수를 센다.",
    each: () => spread(grid(xs, span(3, 9), xs, xs), "합조건").slice(0, 500),
    test: (...g) => {
      const [p, s, b, c] = g;
      const { parts, answer, bad } = byPair(...g);
      if (
        [p, b, c].includes(0) ||
        p === b ||
        p === c ||
        b === c ||
        parts.length < 2 ||
        parts.length > 4 ||
        parts.some((row) => !row.left) ||
        answer <= 5 ||
        answer === s ||
        parts.every((row) => row.remove > 0)
      )
        return "제외가 있는 순서쌍";
      return wrong(answer, [
        ...bad,
        all.filter((f) => 2 * f[p - 1] === s && f[b - 1] !== c).length,
      ]);
    },
    twin: (...g) => g.join("|"),
    same: (p, s, b, c) => [
      "역상합:" +
        byPair(p, s, b, c)
          .parts.map((r) => r.left)
          .sort()
          .join(":"),
    ],
    count: 4,
    drop: (...g) => tex(byPair(...g).bad[0]!),
  },
  make(...g) {
    const [p, s, b, c] = g;
    const { answer, parts } = byPair(...g);
    const row = Number(s !== 2 * p);
    return {
      slots: [p, p, s, b, c],
      branch: branches[row]!,
      answer: tex(answer),
      steps: [
        "$f(" +
          p +
          ")=u$, $f^{-1}(" +
          p +
          ")=v$라 하면 $u+v=" +
          s +
          "$이고 $f(v)=" +
          p +
          "$이다. 일대일대응이므로 $u$와 $v$ 중 하나가 $" +
          p +
          "$이면 둘 다 $" +
          p +
          "$이다.",
        "따라서 가능한 $(u, v)$는 " +
          parts.map(({ u, v }) => "$(" + u + ", " + v + ")$").join(", ") +
          "이다.",
        ...parts.map(({ u, v, total, remove, left }) => {
          const fixed = u === p && v === p;
          return (
            "$(u, v)=(" +
            u +
            ", " +
            v +
            ")$이면 $f(" +
            p +
            ")=" +
            u +
            "$" +
            (fixed ? "" : "와 $f(" + v + ")=" + p + "$") +
            "가 정해진다. 남은 " +
            (fixed ? "$4$" : "$3$") +
            "개를 대응시키는 방법은 $" +
            (fixed ? 4 : 3) +
            "!=" +
            total +
            "$가지이다. " +
            (remove
              ? "이 중 $f(" +
                b +
                ")=" +
                c +
                "$인 $" +
                (fixed ? 3 : 2) +
                "!=" +
                remove +
                "$가지를 빼면 $" +
                left +
                "$가지이다."
              : "이미 $" +
                (b === v ? "f(" + b + ")=" + p : "f(" + p + ")=" + c) +
                "$이므로 $f(" +
                b +
                ")=" +
                c +
                "$인 경우는 없다.")
          );
        }),
        "따라서 구하는 개수는 $" +
          parts.map((r) => r.left).join("+") +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots) {
    const [x, z, s, b, c] = slots.map(read);
    need(
      x === z && xs.includes(x!) && xs.includes(b!) && xs.includes(c!),
      "원소",
    );
    const valid = all.filter(
      (f) =>
        f[b! - 1] !== c &&
        xs.some((t) => f[t - 1] === z && f[x! - 1]! + t === s),
    );
    return res(n(valid.length), [eq("u+v", s!)], [eq("f(" + b + ")", c!)]);
  },
});
