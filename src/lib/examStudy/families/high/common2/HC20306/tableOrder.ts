import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { grid, perms, read, span, table, spread, wrong, tex } from "./kit";
const xs = span(1, 5);
type A = [i: number, f: number[], g: number[], p: number, w: number];
const permsX = perms(xs);
const branches = ["안쪽이 미정", "바깥쪽이 미정"];
function solve(i: number, f: number[], g: number[], p: number, w: number) {
  const F = (x: number) => f[x - 1]!,
    G = (x: number) => g[x - 1]!;
  const A = (x: number) => f.indexOf(x) + 1,
    B = (x: number) => g.indexOf(x) + 1;
  const t = i ? G(F(p)) : F(G(p)),
    u = i ? F(p) : p,
    v = i ? F(w) : w,
    r = G(v);
  const answer = i ? B(A(F(v))) + A(r) : A(B(r)) + G(p);
  return {
    t,
    u,
    v,
    r,
    answer,
    errors: i
      ? [A(B(p)) + A(r), w + A(r), B(p) + A(r), G(p) + A(r), v + A(r)]
      : [B(A(r)) + G(p), B(r) + G(p), A(r) + G(p), G(F(r)) + G(p), A(B(r)) + t],
  };
}
const head =
  "집합 $X=\\{1,2,3,4,5\\}$에서 $X$로의 두 일대일대응 $f$, $g$가 다음 표와 같다.\n\n";
const forms: string[] = [];
for (const i of [0, 1]) {
  const line = xs.map(() => "@");
  forms.push(
    head +
      table(5, ["f(x)&@&@&@&@&@", "g(x)&" + line.join("&")]) +
      "\n\n$(" +
      (i ? "g\\circ f" : "f\\circ g") +
      ")^{-1}(@)=@$일 때, $" +
      (i ? "b+f^{-1}(@)" : "(g\\circ f)^{-1}(@)+a") +
      "$의 값을 구하시오.",
  );
}
export const tableOrder = spec<A>({
  key: "inverse-composition-missing-values",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  title: "합성함수의 역함수와 미지의 대응",
  plan: "역함수의 값을 원래 합성함수의 대응으로 바꾸고 두 빈칸을 완성하여 물음의 값을 계산한다.",
  why: "안쪽과 바깥쪽 중 어느 쪽이 미정인지에 따라 표를 따라가는 방향이 달라진다.",
  concepts: [4],
  pre: [],
  bundle: "대응 읽기",
  prompt: forms,
  args: [],
  more: {
    domain: "다섯 원소의 집합에서 일대일대응 두 개",
    when: "빈칸을 바꾸거나 합성 순서를 뒤집은 답이 다르다.",
    branch: branches.join(" / "),
    load: "두 칸과 두 번의 표 읽기",
    each: () =>
      spread(
        grid(
          [0, 1],
          permsX.slice(18, 49),
          permsX.slice(45, 75),
          [1, 2, 3, 4],
          [2, 3, 4, 5],
        ),
        "역순",
      ).slice(0, 1200),
    test: (...args) => {
      const [i, f, g, p, w] = args;
      const { answer, errors, t, u, v } = solve(...args);
      if (
        (i ? f[g[p - 1]! - 1] : g[f[p - 1]! - 1]) === t ||
        p === w ||
        u === v ||
        t === p ||
        g[u - 1] === t ||
        f[w - 1] === w ||
        (!i && f[p - 1] === g[p - 1]) ||
        answer <= 5
      )
        return "입력";
      return wrong(answer, errors);
    },
    same: (...args) => {
      const [i, f, g, p] = args;
      const { t, u, v } = solve(...args);
      return [
        "대응짝:" +
          permsX
            .map((order) =>
              [
                ...order.map((x) => order.indexOf(f[x - 1]!)),
                ...order.map((x) => order.indexOf(g[x - 1]!)),
                ...[t, u, v, p].map((z) => order.indexOf(z)),
              ].join(""),
            )
            .sort()[0],
        "입력 :" + i + ":" + u + ":" + v,
      ];
    },
    twin: (...g) => g.flat().join("|"),
    count: 4,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...args) {
    const [i, f, g, p] = args;
    const { u, v, r, t, answer } = solve(...args);
    const a = g[u - 1]!,
      b = g[v - 1]!,
      k = f.indexOf(i ? r : v) + 1;
    const pair = i ? "g\\circ f" : "f\\circ g";
    return {
      branch: branches[i]!,
      form: i,
      slots: [
        ...f,
        ...g.map((v0, j) => (j + 1 === u ? "a" : j + 1 === v ? "b" : v0)),
        t,
        p,
        r,
      ],
      answer: tex(answer),
      steps: [
        "표에서 " +
          xs.map((x) => "$f(" + x + ")=" + f[x - 1] + "$").join(", ") +
          "이다.",
        "$(" +
          pair +
          ")^{-1}(" +
          t +
          ")=" +
          p +
          "$이므로 $(" +
          pair +
          ")(" +
          p +
          ")=" +
          t +
          "$이다. " +
          (i
            ? "$f(" + p + ")=" + u + "$이므로 $g(" + u + ")=" + t + "$이다."
            : "$f(g(" +
              p +
              "))=" +
              t +
              "$이고 $f(" +
              a +
              ")=" +
              t +
              "$이므로 $g(" +
              p +
              ")=" +
              a +
              "$이다."),
        "$g$는 일대일대응이므로 $a=" + a + "$이고 $b=" + b + "$이다.",
        (i
          ? "$f(" + k + ")=" + r + "$이므로 $f^{-1}(" + r + ")=" + k + "$이다."
          : "$g(" +
            v +
            ")=" +
            r +
            "$이고 $f(" +
            k +
            ")=" +
            v +
            "$이므로 $(g\\circ f)^{-1}(" +
            r +
            ")=" +
            k +
            "$이다.") +
          " 대응표에서 차례대로 확인해도 같은 결과를 얻는다. 따라서 구하는 값은 $" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots, form) {
    const i = form,
      u = slots.indexOf("a") - 4,
      v = slots.indexOf("b") - 4;
    need(
      xs.includes(u) &&
        xs.includes(v) &&
        slots[4 + u] === "a" &&
        slots[4 + v] === "b",
      "빈칸",
    );
    const ys = slots.filter((x) => x !== "a" && x !== "b").map(read),
      f = ys.slice(0, 5);
    const t = ys[8]!,
      p = ys[9]!,
      r = ys[10]!;
    need(new Set(f).size === 5 && ys.every((x) => xs.includes(x)), "표");
    const good = permsX.filter(
      (g) =>
        g.filter((_, j) => j + 1 !== u && j + 1 !== v).join() ===
          ys.slice(5, 8).join() &&
        (i ? g[f[p - 1]! - 1] : f[g[p - 1]! - 1]) === t,
    );
    need(good.length === 1, "대응 하나");
    const g = good[0]!;
    return res(
      n(
        i
          ? g[v - 1]! + f.indexOf(r) + 1
          : f.findIndex((x) => g[x - 1] === r) + 1 + g[u - 1]!,
      ),
      ...f.map((v, j) => [eq("f(" + (j + 1) + ")", v)]),
      [eq("a", g[u - 1]!)],
      [eq("b", g[v - 1]!)],
    );
  },
});
