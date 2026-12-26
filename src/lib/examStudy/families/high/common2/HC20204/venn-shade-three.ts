/**
 * HC20204 A3 — 세 원의 벤다이어그램에서 빗금 친 부분을 나타내는 집합 고르기(응용 객관식 · 그림 · 묶음 V).
 *
 * 판단 둘: ① 빗금 친 칸이 «모두 속하는»(∩) 칸인지 «적어도 하나에 속하는»(∪) 칸인지 읽는다. ② 세 집합이면 어느 둘을
 * 먼저 묶는지(괄호의 자리)를 칸으로 확인한다. 발문에는 칸이 없다 — 그림의 빗금에서만 풀린다. 검산은 `graph.venn`
 * 으로 빗금 친 칸을 거꾸로 읽고, 보기의 식을 하나씩 풀어 그 칸과 같은 것을 찾는다.
 *
 * 빗금의 꼴은 ∪ · ∩ 와 괄호만으로 나타나는 여섯 가지다(세 원의 이름을 바꾸어 같아지는 것은 같은 문항).
 * 여집합 · 차집합이 드는 칸(«A 에만 속하는» 칸)은 이 차시에서 쓰지 않는다. 분배법칙으로 같아지는 두 식이 보기에
 * 함께 들지 않게, 보기는 칸이 모두 서로 다르다(`test`).
 *
 * 오답은 실제 잘못의 식만: ∪ 와 ∩ 를 바꿈 · 괄호를 다른 자리에 묶음 · 세 원이 모두 겹친 칸만 봄 · 원 하나를 빠뜨리거나
 * 더함. 묶음 V 에 더하는 판단 «괄호의 자리»를 빼면 다른 자리에 묶은 식이 된다(`drop`).
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type HighCase, type Wrong } from "../../spec";
import { venn } from "../../venn";

type Name = "A" | "B" | "C";
type Expr = { v: Name } | { op: "cup" | "cap"; parts: readonly Expr[] };
/** [꼴, 세 원의 이름을 놓는 차례] */
type Args = [shape: number, perm: number];
const PERMS: readonly (readonly [Name, Name, Name])[] = [
  ["A", "B", "C"],
  ["B", "A", "C"],
  ["C", "A", "B"],
];
/** 칸의 열쇠(이름을 차례대로 «,»로 이은 것) — 세 원 안의 일곱 칸 */
const CELLS = ["A", "B", "C", "A,B", "A,C", "B,C", "A,B,C"] as const;
const v = (n: Name): Expr => ({ v: n });
const cup = (...parts: Expr[]): Expr => ({ op: "cup", parts });
const cap = (...parts: Expr[]): Expr => ({ op: "cap", parts });
const holds = (e: Expr, cell: readonly string[]): boolean =>
  "v" in e
    ? cell.includes(e.v)
    : e.op === "cup"
      ? e.parts.some((p) => holds(p, cell))
      : e.parts.every((p) => holds(p, cell));
const regionOf = (e: Expr) => CELLS.filter((k) => holds(e, k.split(",")));
/**
 * 이름을 알파벳 차례로 — 같은 연산이 이어진 묶음 안에서, 이름은 이름의 자리끼리 · 괄호 묶음은 묶음의 자리끼리만
 * 바꾼다(식의 뜻과 «(A∩B)∪C» 같은 꼴은 그대로).
 */
const order = (e: Expr): Expr => {
  if ("v" in e) return e;
  const parts = e.parts.map(order);
  const names = parts
    .filter((p) => "v" in p)
    .sort((a, b) => (tex(a) < tex(b) ? -1 : 1));
  const groups = parts
    .filter((p) => !("v" in p))
    .sort((a, b) => (tex(a) < tex(b) ? -1 : 1));
  return {
    op: e.op,
    parts: parts.map((p) => ("v" in p ? names.shift()! : groups.shift()!)),
  };
};
function tex(e: Expr, inner = false): string {
  if ("v" in e) return e.v;
  const body = e.parts
    .map((p) => tex(p, true))
    .join(e.op === "cup" ? "\\cup " : "\\cap ");
  return inner ? `(${body})` : body;
}
const show = (e: Expr) => `$${tex(order(e))}$`;

/** 꼴마다 [정답, 오답 넷(식, 까닭)] — X 는 구별되는 원, Y · Z 는 나머지 둘 */
function shapes(X: Name, Y: Name, Z: Name) {
  const [x, y, z] = [v(X), v(Y), v(Z)];
  const swap = "합집합과 교집합을 바꾸어 읽었다.";
  return [
    {
      name: "세 원이 모두 겹친 칸",
      ans: cap(x, y, z),
      read: `빗금 친 부분은 세 원이 모두 겹친 칸이다. 이 칸의 원소는 세 집합 $${X}$, $${Y}$, $${Z}$에 모두 속한다.`,
      wrong: [
        [cup(x, y, z), swap],
        [cap(x, y), `두 원 $${X}$, $${Y}$만 보고 $${Z}$를 빠뜨렸다.`],
        [
          cap(x, cup(y, z)),
          `$${Y}$와 $${Z}$에 모두 속하는 것을 둘 가운데 하나에 속하는 것으로 읽었다.`,
        ],
        [
          cup(cap(x, y), z),
          `$${X}$, $${Y}$가 겹친 칸에 원 $${Z}$ 전체를 더했다.`,
        ],
      ] as [Expr, string][],
    },
    {
      name: "두 원이 겹친 칸 전체",
      ans: cap(x, y),
      read: `빗금 친 부분은 두 원 $${X}$, $${Y}$가 겹친 칸 전체이고, 그 가운데 원 $${Z}$와도 겹친 칸이 함께 들어 있다. 이 칸의 원소는 두 집합 $${X}$, $${Y}$에 모두 속한다.`,
      wrong: [
        [
          cap(x, y, z),
          "세 원이 모두 겹친 칸만 보고 빗금 친 나머지 칸을 빠뜨렸다.",
        ],
        [cup(x, y), swap],
        [cup(cap(x, y), z), `빗금 치지 않은 원 $${Z}$의 칸까지 더했다.`],
        [
          cap(x, cup(y, z)),
          `$${Y}$를 $${Y}\\cup ${Z}$로 읽어 $${X}$, $${Z}$가 겹친 칸까지 넣었다.`,
        ],
      ] as [Expr, string][],
    },
    {
      name: "한 원과 나머지 둘의 합집합이 겹친 칸",
      ans: cap(x, cup(y, z)),
      read: `빗금 친 부분은 원 $${X}$ 안의 칸 가운데 원 $${Y}$ 또는 원 $${Z}$와 겹친 칸이다. 이 칸의 원소는 $${X}$에 속하고, $${Y}\\cup ${Z}$에도 속한다.`,
      wrong: [
        [
          cup(cap(x, y), z),
          `괄호를 다른 자리에 묶어 $${X}\\cap ${Y}$에 $${Z}$ 전체를 더했다.`,
        ],
        [cup(x, cap(y, z)), swap],
        [cap(x, y, z), "세 원이 모두 겹친 칸만 보았다."],
        [
          cap(cup(x, y), z),
          `어느 원과 겹친 칸인지 잘못 읽어 $${Z}$ 안의 칸을 골랐다.`,
        ],
      ] as [Expr, string][],
    },
    {
      name: "두 원 이상이 겹친 칸",
      ans: cup(cap(x, y), cap(y, z), cap(z, x)),
      read: "빗금 친 부분은 두 원 이상이 겹친 칸이다. 이 칸의 원소는 세 집합 가운데 적어도 두 집합에 속하므로, 두 집합씩의 교집합 셋을 모은 것이다.",
      wrong: [
        [cap(x, y, z), "세 원이 모두 겹친 칸만 보았다."],
        // 재검토 HC20204a(붙임 1 의 2): ∪ · ∩ 를 바꾸면 (X∪Y)∩(Y∪Z)∩(Z∪X) 로 정답과 같은 집합이다 — 이 보기의 잘못은 읽기다.
        [
          cup(x, y, z),
          "두 집합 이상에 속하는 원소를 적어도 한 집합에 속하는 원소로 읽었다.",
        ],
        [
          cup(cap(x, y), z),
          `두 원 $${X}$, $${Y}$가 겹친 칸만 교집합으로 보고 원 $${Z}$ 전체를 더했다.`,
        ],
        [
          cap(x, cup(y, z)),
          `원 $${X}$와 겹친 칸만 보고 $${Y}$, $${Z}$가 겹친 칸을 빠뜨렸다.`,
        ],
      ] as [Expr, string][],
    },
    {
      name: "한 원 전체와 나머지 둘이 겹친 칸",
      ans: cup(x, cap(y, z)),
      read: `빗금 친 부분은 원 $${X}$ 전체와 두 원 $${Y}$, $${Z}$가 겹친 칸이다. 이 칸의 원소는 $${X}$에 속하거나 $${Y}\\cap ${Z}$에 속한다.`,
      wrong: [
        [
          cap(cup(x, y), z),
          `괄호를 다른 자리에 묶어 $${X}\\cup ${Y}$와 $${Z}$가 겹친 칸으로 읽었다.`,
        ],
        [cap(x, cup(y, z)), swap],
        [cup(x, y, z), `$${Y}\\cap ${Z}$를 $${Y}\\cup ${Z}$로 읽었다.`],
        [
          cup(x, y),
          `두 원 $${Y}$, $${Z}$가 겹친 칸 대신 원 $${Y}$ 전체를 넣었다.`,
        ],
      ] as [Expr, string][],
    },
    {
      name: "두 원 전체",
      ans: cup(x, y),
      read: `빗금 친 부분은 두 원 $${X}$, $${Y}$의 안 전체이고, 원 $${Z}$ 안의 칸은 $${X}$ 또는 $${Y}$와 겹친 것만 빗금 쳐져 있다. 이 칸의 원소는 $${X}$, $${Y}$ 가운데 적어도 한 집합에 속한다.`,
      wrong: [
        [cup(x, y, z), `빗금 치지 않은 원 $${Z}$의 칸까지 더했다.`],
        [cap(x, y), swap],
        [
          cup(x, cap(y, z)),
          `원 $${Y}$ 전체 대신 $${Y}$, $${Z}$가 겹친 칸만 넣었다.`,
        ],
        [cap(cup(x, y), z), `원 $${Z}$와 겹친 칸만 보았다.`],
      ] as [Expr, string][],
    },
  ];
}
const caseOf = (shape: number, perm: number) => {
  const [X, Y, Z] = PERMS[perm]!;
  return shapes(X, Y, Z)[shape]!;
};

/** 보기의 식을 읽는다 — 같은 연산만 괄호 없이 잇는다(∪ 와 ∩ 가 섞이면 괄호가 있어야 한다) */
function parse(text: string): Expr {
  const src = text
    .replace(/^\$|\$$/g, "")
    .replace(/\\cup\s*/g, "∪")
    .replace(/\\cap\s*/g, "∩")
    .replace(/\s+/g, "");
  let at = 0;
  const term = (): Expr => {
    const ch = src[at];
    if (ch === "(") {
      at++;
      const e = seq();
      need(src[at] === ")", "괄호가 닫히지 않았습니다.");
      at++;
      return e;
    }
    need(ch === "A" || ch === "B" || ch === "C", `읽을 수 없는 글자 ${ch}`);
    at++;
    return v(ch as Name);
  };
  const seq = (): Expr => {
    const parts = [term()];
    let op: "cup" | "cap" | undefined;
    while (src[at] === "∪" || src[at] === "∩") {
      const now = src[at] === "∪" ? "cup" : "cap";
      need(!op || op === now, "∪ 와 ∩ 가 괄호 없이 섞였습니다.");
      op = now;
      at++;
      parts.push(term());
    }
    return op ? { op, parts } : parts[0]!;
  };
  const e = seq();
  need(at === src.length, "식을 끝까지 읽지 못했습니다.");
  return e;
}

export const vennShadeThree = spec<Args>({
  key: "venn-shade-three",
  format: "객관식",
  difficulty: "응용",
  title: "세 집합의 벤다이어그램에서 빗금 친 부분을 나타내는 집합",
  ability: "understanding",
  plan: "빗금 친 칸이 «모두 속하는» 칸인지 «적어도 하나에 속하는» 칸인지 읽고, 세 집합 가운데 어느 둘을 먼저 묶는지 칸으로 확인한다.",
  why: "세 원이 만드는 일곱 칸에서 빗금 친 칸을 ∪ · ∩ 와 괄호로 나타내고, 괄호의 자리에 따라 칸이 달라지는 것을 가려야 한다.",
  concepts: [5],
  pre: [],
  bundle: "V",
  figure: { only: "세 원 안에서 빗금 친 칸" },
  prompt:
    "그림과 같이 세 집합 $A$, $B$, $C$를 벤다이어그램으로 나타내었다. 빗금 친 부분을 나타내는 집합은?",
  args: [],
  more: {
    domain:
      "∪ · ∩ 와 괄호만으로 나타나는 빗금의 꼴 여섯, 세 원의 이름을 놓는 차례 셋",
    when: "보기 다섯의 칸이 모두 서로 다르다(분배법칙으로 같아지는 식이 함께 들지 않는다).",
    branch: "바깥 연산이 교집합 / 합집합",
    load: "칸 일곱, 보기의 식은 집합 셋 이하",
    each: () => {
      const out: Args[] = [];
      for (const perm of [0, 1, 2])
        for (const shape of [0, 1, 2, 3, 4, 5]) out.push([shape, perm]);
      return out;
    },
    test: (shape, perm) => {
      const c = caseOf(shape, perm);
      const all = [c.ans, ...c.wrong.map(([e]) => e)].map((e) =>
        regionOf(e).join("|"),
      );
      if (new Set(all).size !== 5) return "칸이 같은 보기가 있다";
      if (new Set(c.wrong.map(([, why]) => why)).size !== 4)
        return "오답 설명이 겹친다";
      return false;
    },
    count: 6,
    twin: (shape) => `shade3:${shape}`,
    // 세 원의 이름을 바꾸어 같아지는 것은 같은 문항이다.
    same: (shape) => [`shade3:${shape}`],
    // 묶음 V 에 더하는 판단 «어느 둘을 먼저 묶는가» — 빼면 첫 오답(괄호 · 연산을 바꾼 식)
    drop: (shape, perm) => show(caseOf(shape, perm).wrong[0]![0]),
    audit: (shape, perm) => {
      // 다른 길: 오답의 식을 글에서 다시 읽어 칸을 만들면 정답의 칸과 다르다.
      const c = caseOf(shape, perm);
      const want = regionOf(c.ans).join("|");
      for (const [e, why] of c.wrong)
        if (regionOf(parse(show(e))).join("|") === want)
          return `오답이 정답과 같은 칸이다: ${why}`;
      if (regionOf(parse(show(c.ans))).join("|") !== want)
        return "정답의 식을 다시 읽은 칸이 다르다";
      return false;
    },
  },
  make(shape, perm) {
    const c = caseOf(shape, perm);
    const shaded = regionOf(c.ans);
    const wrong: Wrong[] = c.wrong.map(([e, why]) => [show(e), why]);
    const outer = "v" in c.ans ? "cap" : c.ans.op;
    return {
      branch: outer === "cap" ? "바깥 연산이 교집합" : "바깥 연산이 합집합",
      slots: [],
      answer: show(c.ans),
      steps: [
        c.read,
        `따라서 빗금 친 부분을 나타내는 집합은 ${show(c.ans)}이다.`,
      ],
      wrong,
      figure: venn({
        sets: ["A", "B", "C"],
        shade: shaded.map((k) => k.split(",")),
      }),
    } satisfies HighCase;
  },
  check(_slots, _form, choices, graph) {
    const read = graph.venn;
    need(!!read && read.sets.join() === "A,B,C", "세 원의 벤 그림이 아니다");
    const shaded = [...read!.shaded].filter((k) => k !== "").sort();
    need(shaded.length > 0, "빗금 친 칸이 없다");
    // 다른 길: 보기의 식을 하나씩 풀어 칸을 만들고, 빗금 친 칸과 같은 보기를 찾는다.
    const want = shaded.join("|");
    const hit = choices.filter(
      (t) => [...regionOf(parse(t))].sort().join("|") === want,
    );
    need(hit.length === 1, "빗금 친 칸과 같은 보기가 하나가 아니다");
    return withGraph(res(hit[0]!), {
      venn: { sets: read!.sets, shade: shaded.map((k) => k.split(",")) },
    });
  },
});
