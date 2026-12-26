import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { read, grid, perms, table, tex, signed, wrong, spread } from "./kit";
type A = [side: number, u: number, v: number, r: number, s: number, k: number];
const y = [3, 5, 8, 13];
const cases = ["앞의 함숫값이 작은 경우", "앞의 함숫값이 큰 경우"];
const forms = ["<", ">"].map(
  (op) =>
    "두 집합 $X=\\{1,2,3,4\\}$, $Y=\\{3,5,8,13\\}$에 대하여 함수 $f:X\\to Y$가 다음 표와 같다.\n\n" +
    table(4, ["f(x)&@&@&b&@"]) +
    "\n\n$f$의 역함수가 존재하고 $f^{-1}(@)" +
    op +
    "f^{-1}(@)$일 때, $a-b$의 값을 구하시오.",
);
function solve(
  side: number,
  u: number,
  v: number,
  r: number,
  s: number,
  k: number,
) {
  const p = side ? v : u,
    q = side ? u : v;
  return {
    p,
    q,
    answer: p - k - q,
    errors: [
      q - k - p,
      p - q,
      p + k - q,
      p - k + q,
      r - k - s,
      s - k - r,
      r - k - q,
      s - k - q,
      p - k - r,
      p - k - s,
    ],
  };
}
const rows: A[] = [];
for (const [side, order, k] of grid([0, 1], perms(y), [-6, -4, -2, 2, 4, 6])) {
  const [u, v, r, s] = order;
  if (u! < v!) rows.push([side, u!, v!, r!, s!, k]);
}
export const missingOutputs = spec<A>({
  key: "missing-outputs-inverse-order",
  title: "역함수의 값의 대소로 대응 정하기",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "공역에서 이미 쓰인 값을 뺀 뒤 두 입력의 순서로 남은 값을 배정한다.",
  why: "역함수가 존재하는 조건과 출력값이 나오는 위치 조건을 차례로 적용해야 한다.",
  concepts: [1, 3],
  pre: ["h2-03-02-c2"],
  bundle: "정의역과 치역",
  prompt: forms,
  args: [],
  more: {
    domain: "원소가 각각 네 개인 두 집합, 미지 함숫값 둘",
    when: "남은 두 수를 맞바꾸거나 이미 사용한 값으로 정해도 같은 답이 나오지 않는다.",
    branch: cases.join(" / "),
    load: "남은 두 대응의 순서 정하기",
    each: () => spread(rows, "나머지"),
    test: (...g) => {
      const { answer, errors, p } = solve(...g);
      if (!answer || !(p - g[5]) || y.includes(Math.abs(answer))) return "답";
      return wrong(answer, errors);
    },
    same: (_i, u, v) => ["두출력:" + u + "-" + v],
    twin: (...g) => g.join("|"),
    count: 3,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...g) {
    const [i, u, v, r, s, k] = g;
    const { p, q, answer } = solve(...g);
    return {
      branch: cases[i]!,
      form: i,
      slots: ["a" + signed(k), r, s, u, r],
      answer: tex(answer),
      steps: [
        "$f$의 역함수가 존재하므로 $f$는 일대일대응이다. 즉, 서로 다른 입력의 함숫값은 서로 다르고 치역은 공역 전체이다. $f(2)=" +
          r +
          "$, $f(4)=" +
          s +
          "$이므로 $f(1)$과 $f(3)$에 남은 값은 $" +
          u +
          "$, $" +
          v +
          "$이다.",
        "$f^{-1}(" +
          r +
          ")=2$이다. 주어진 부등식에 따라 $" +
          u +
          "$에 대응하는 입력은 $2$보다 " +
          (i ? "큰 $3$" : "작은 $1$") +
          "이다. 즉, $f^{-1}(" +
          u +
          ")=" +
          (i ? 3 : 1) +
          "$이므로 $f(1)=" +
          p +
          "$, $f(3)=" +
          q +
          "$이다.",
        "따라서 $a" +
          signed(k) +
          "=" +
          p +
          "$에서 $a=" +
          (p - k) +
          "$이고 $b=" +
          q +
          "$이므로 $a-b=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([a, r, s, u, v], form) {
    const k = read(a!.replace(/^a\+?/, "").replace(/^a/, "")),
      l = read(u!),
      h = read(v!);
    const good = perms(y).filter(
      (row) =>
        row[1] === read(r!) &&
        row[3] === read(s!) &&
        (form
          ? row.indexOf(l) > row.indexOf(h)
          : row.indexOf(l) < row.indexOf(h)),
    );
    need(
      good.length === 1 && h === read(r!) && ![read(r!), read(s!)].includes(l),
      "대응은 하나",
    );
    return res(
      n(good[0]![0]! - k - good[0]![2]!),
      ...good[0]!.map((v, i) => [eq("f(" + (i + 1) + ")", v)]),
    );
  },
});
