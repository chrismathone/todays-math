/**
 * HC10402 행렬의 덧셈, 뺄셈, 실수배 — 확장 판의 새 구조. 공개한 유형에 없는 짜임만 둔다.
 */
import { E, eq, int, need, put, rat, res, solve } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { span } from "../grid";
import { entryEqs, readM } from "./check";
import { linT, mat, plugT, wrap, wrongs, type M } from "./kit";
import { combine } from "./m02a";
import { ABS_EQUATION, INEQUALITY, MATRIX, SYSTEM } from "./names";
import { bag, digits, nz, seats, signPair, steady } from "./xkit";

/** −k~k의 정수 넷으로 만든 2×2 행렬 */
const m2 = (salt: string, t: number, k: number): M => {
  const d = digits(salt, t, 4, 2 * k + 1).map((v) => v - k);
  return [d.slice(0, 2), d.slice(2, 4)];
};

/**
 * 검토 2차(2026-12-24): 문자를 하나씩 넣어 가는 차례라 심화하에 못 미친다 — 응용으로 옮겼다. 결정적인 판단(성분을 비교해 세운
 * 등식으로 모르는 수를 정하고 남은 등식으로 상수를 정한다)이 응용 단답형 two-entry-conditions(검토 11~15)와 같은 무리라,
 * 둘을 합쳐 열을 넘지 않게 둔다(5 + 4).
 */
const threeScalars = spec({
  key: "three-scalars-combination",
  format: "단답형",
  difficulty: "응용",
  title: "세 행렬의 실수배의 합이 되도록 하는 성분",
  ability: "problem_solving",
  plan: "xA+yB+zC를 성분마다 정리해 네 등식을 세우고, k가 없는 세 등식에서 x, y, z를 차례로 구한 뒤, 남은 등식이 성립해야 하므로 그 등식에서 k를 구한다.",
  why: "모르는 수가 셋인데 등식이 넷이라, «x, y, z가 있다»는 조건을 세 등식으로 정한 값이 남은 등식도 만족시켜야 한다는 뜻으로 읽어야 k가 정해진다.",
  concepts: [1, 3],
  pre: [MATRIX, SYSTEM],
  prompt: `네 행렬 $A=@$, $B=@$, $C=@$, $D=@$에 대하여 $xA+yB+zC=D$를 만족시키는 실수 $x$, $y$, $z$가 있도록 하는 상수 $k$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "2×2 행렬 A, B, C의 성분은 −2~2, x, y, z는 ±1~4, D의 한 성분은 k",
    when: "k가 없는 세 등식이 문자 하나인 등식 → 문자 둘인 등식 → 남은 문자의 등식의 차례로 x, y, z를 하나씩 정하고, k가 있는 등식에도 문자가 있다.",
    branch: "k가 대각선의 성분 / 대각선 밖의 성분",
    load: "문자 하나씩 넣는 일차방정식 셋과 대입 하나",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("three-scalars-combination:xyz", t, 3, 8).map((v) =>
          nz(v, 4),
        );
        return [
          m2("three-scalars-combination:A", t, 2),
          m2("three-scalars-combination:B", t, 2),
          m2("three-scalars-combination:C", t, 2),
          d[0],
          d[1],
          d[2],
        ] as [M, M, M, number, number, number];
      }),
    // A, B, C와 x, y, z의 이름을 함께 바꾼 것, 부호를 함께 바꾼 것은 같은 문항이다.
    twin: (A: M, B: M, C: M, x: number, y: number, z: number) =>
      [x, y, z]
        .map(Math.abs)
        .sort((u, w) => u - w)
        .join(","),
    // 열쇠가 |x|, |y|, |z|의 모임이라 조건이 넉넉하지 않다(3,000개에서 넷).
    count: 4,
  },
  make(A: M, B: M, C: M, x: number, y: number, z: number) {
    const D = combine([
      [x, A],
      [y, B],
      [z, C],
    ]);
    const cells = [0, 1, 2, 3].map((k) => {
      const [i, j] = [Math.floor(k / 2), k % 2];
      return [A[i][j], B[i][j], C[i][j], D[i][j]] as const;
    });
    need(
      cells.every(([a, b, c]) => a || b || c),
      "세 문자가 다 없는 성분이 있습니다.",
    );
    const line = ([a, b, c]: readonly number[]) => {
      const s = linT([a, b, 0], "x", "y");
      const z3 = linT([c, 0], "z");
      return a || b ? (c ? `${s}${c > 0 ? "+" : ""}${z3}` : s) : z3;
    };
    // 문자를 하나씩 정하는 차례(검토 21~24): 문자 하나인 등식 → 새 문자 하나가 더해진 등식 → 남은 문자의 등식.
    // 그 셋에 들지 않는 등식의 D 성분을 k로 둔다.
    const names = ["x", "y", "z"];
    const value = [x, y, z];
    const has = (k: number) => [0, 1, 2].filter((u) => cells[k][u] !== 0);
    let plan: { order: number[]; vars: number[]; rest: number } | undefined;
    for (const rest of [3, 0, 1, 2])
      for (const e1 of [0, 1, 2, 3])
        for (const e2 of [0, 1, 2, 3])
          for (const e3 of [0, 1, 2, 3]) {
            if (plan || new Set([rest, e1, e2, e3]).size < 4) continue;
            const h1 = has(e1);
            if (h1.length !== 1) continue;
            const new2 = has(e2).filter((u) => u !== h1[0]);
            if (new2.length !== 1) continue;
            const third = [0, 1, 2].find((u) => u !== h1[0] && u !== new2[0])!;
            if (!has(e3).includes(third)) continue;
            plan = { order: [e1, e2, e3], vars: [h1[0], new2[0], third], rest };
          }
    need(!!plan, "문자를 하나씩 정하는 차례가 없습니다.");
    const { order, vars, rest } = plan!;
    const k = D[Math.floor(rest / 2)][rest % 2];
    const eqT = (n: number) =>
      `${line(cells[n])}=${n === rest ? "k" : cells[n][3]}`;
    const term = (c: number, u: number) =>
      `${c === 1 ? "" : c === -1 ? "-" : c}${names[u]}`;
    const got = (u: number) => `$${names[u]}=${value[u]}$`;
    const at = (n: number) =>
      `$(${Math.floor(n / 2) + 1}, ${(n % 2) + 1})$ 성분`;
    // 문자 하나를 정하는 문장(검토 2차 — «x=3에서 x=3이다» 같은 되풀이를 만들지 않는다):
    // 앞에서 정한 문자 가운데 그 등식에 실제로 든 것만 넣고, 넣은 뒤 남는 «계수 × 문자 = 수»가 곧 답이면 거기서 끝낸다.
    const solveFor = (n: number, u: number, known: number[]) => {
      const used = known.filter((w) => cells[n][w] !== 0);
      const c = cells[n][u];
      const r =
        cells[n][3] - used.reduce((s, w) => s + cells[n][w] * value[w], 0);
      const left = `$${term(c, u)}=${r}$`;
      const done = c === 1 ? "이다" : `이므로 ${got(u)}이다`;
      if (!used.length)
        return c === 1
          ? `${at(n)}에서 ${got(u)}이다`
          : `${at(n)}의 등식 ${left}에서 ${got(u)}이다`;
      // 조사는 마지막 수의 읽음에 맞춘다(영 · 일 · 삼 · 육 · 칠 · 팔은 «을»).
      const put1 = `${used.map(got).join(", ")}${/[013678]$/.test(String(value[used[used.length - 1]])) ? "을" : "를"}`;
      return `${put1} ${at(n)}의 등식 $${eqT(n)}$에 넣으면 ${left}${done}`;
    };
    const [v1, v2, v3] = vars;
    const DT = D.map((r, i) => r.map((w, j) => (i * 2 + j === rest ? "k" : w)));
    return {
      branch:
        rest === 0 || rest === 3 ? "k가 대각선의 성분" : "k가 대각선 밖의 성분",
      slots: [mat(A), mat(B), mat(C), mat(DT)],
      answer: `$${k}$`,
      steps: [
        `$xA+yB+zC=${mat([
          [line(cells[0]), line(cells[1])],
          [line(cells[2]), line(cells[3])],
        ])}$이다.`,
        `이 행렬이 $D$와 같으므로 같은 자리의 성분을 비교하면 $${[0, 1, 2, 3].map(eqT).join("$, $")}$이다.`,
        `$k$가 없는 세 등식에서 문자를 하나씩 구한다. ${solveFor(order[0], v1, [])}.`,
        `${solveFor(order[1], v2, [v1])}.`,
        `${solveFor(order[2], v3, [v1, v2])}.`,
        `$x$, $y$, $z$가 있으려면 이 값들이 남은 등식 $${eqT(rest)}$도 만족시켜야 하므로 $k=${plugT(
          [0, 1, 2]
            .filter((u) => cells[rest][u] !== 0)
            .map((u) => [cells[rest][u], value[u]] as const),
        )}$이다.`,
        `따라서 구하는 $k$의 값은 $${k}$이다.`,
      ],
    };
  },
  check([a, b, c, d]) {
    const list = entryEqs("xA+yB+zC=D", {
      A: readM(a),
      B: readM(b),
      C: readM(c),
      D: readM(d),
    }).flat();
    // 등식 넷에 모르는 수 넷(x, y, z, k)
    const [x, y, z, k] = solve(list, ["x", "y", "z", "k"]).map(rat);
    return res(int(put(E("k"), "k", k)), [
      eq("x", x),
      eq("y", y),
      eq("z", z),
      eq("k", k),
    ]);
  },
});

/* ── 심화중 ───────────────────────────────────────────────────────────── */

/**
 * 공개한 abs-equal-entries(«모든 t의 값의 합»)는 남는 t가 언제나 하나라 보기의 값을 t에 넣어 보기만 해도 정답만
 * 남는다(검토 25~29). 같은 판단으로 t가 아니라 그때의 (1, 2) 성분을 묻는다 — 보기를 넣어 볼 수 없다.
 */
const absEqualEntryValue = spec({
  key: "abs-equal-entry-value",
  format: "객관식",
  difficulty: "심화중",
  title: "절댓값이 같은 두 성분과 크기 조건으로 정한 성분의 값",
  ability: "problem_solving",
  plan: "두 성분의 절댓값이 같다는 조건을 두 성분이 같은 경우와 합이 0인 경우로 나누어 t를 구하고, 다른 두 성분의 크기 조건으로 하나를 고른 뒤 그때의 (1, 2) 성분을 구한다.",
  why: "절댓값의 조건을 두 경우로 나누어야 하고, 구한 값마다 크기 조건을 확인해 버릴 값을 골라야 하며, 묻는 것은 t가 아니라 그때의 성분이다.",
  concepts: [1, 3],
  pre: [ABS_EQUATION, INEQUALITY],
  // 공개한 abs-equal-entries와 같다.
  idle: {
    slots: [0, 1],
    why: "크기 조건은 부등식이므로 $(2, 1)$ 성분을 조금 바꾸어도 남길 값과 버릴 값이 그대로일 수 있다.",
  },
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $A+tB$의 $(1, 1)$ 성분과 $(2, 2)$ 성분의 절댓값이 같고, $(1, 2)$ 성분이 $(2, 1)$ 성분보다 크도록 하는 실수 $t$가 있다. 이때 행렬 $A+tB$의 $(1, 2)$ 성분은?`,
  args: [],
  more: {
    domain: "2×2 행렬 A의 성분은 −9~9, B의 성분은 −4~4",
    when: "두 경우의 t가 서로 다른 정수이고, 크기 조건이 그 가운데 하나만 남기며, 경계에 걸린 값이 없다. B의 (1, 2) 성분은 0이 아니다(묻는 성분이 t에 따른다).",
    branch:
      "두 성분의 합이 0인 경우의 값을 버림 / 두 성분이 같은 경우의 값을 버림",
    load: "일차방정식 둘, 부호 확인 둘, 대입 하나",
    each: () =>
      seats(
        span(0, 5999).map(
          (t) =>
            [
              m2("abs-equal-entry-value:A", t, 9),
              m2("abs-equal-entry-value:B", t, 4),
            ] as [M, M],
        ),
      ) as Iterable<[M, M, number]>,
    test: (A: M, B: M) => B[0][1] === 0 && "묻는 성분이 t에 따르지 않음",
    // 공개한 abs-equal-entries와 같은 두 행렬이면 묻는 것만 다른 같은 문항이다(`same`이 차시 전체에서 견준다).
    twin: (A: M, B: M) => `${bag(A.flat())}|${bag(B.flat())}`,
    same: (A: M, B: M) => [`abs-equal:${bag(A.flat())}|${bag(B.flat())}`],
    // 갈래가 둘이라 한 갈래 절반 이하를 지키면 넷까지다.
    count: 4,
  },
  make(A: M, B: M, under: number) {
    const [[a11, a12], [a21, a22]] = A;
    const [[b11, b12], [b21, b22]] = B;
    need(
      b11 !== b22 && b11 !== -b22 && b12 !== 0,
      "두 경우 가운데 하나가 정해지지 않습니다.",
    );
    const t1 = (a22 - a11) / (b11 - b22);
    const t2 = -(a11 + a22) / (b11 + b22);
    need(
      Number.isInteger(t1) && Number.isInteger(t2) && t1 !== t2,
      "두 값이 서로 다른 정수가 아닙니다.",
    );
    const gap = (t: number) => a12 + b12 * t - (a21 + b21 * t);
    const ok = (t: number) => gap(t) > 0;
    need(ok(t1) !== ok(t2), "크기 조건이 하나만 남기지 않습니다.");
    need(
      gap(t1) !== 0 && gap(t2) !== 0,
      "크기 조건의 경계에 걸린 값이 있습니다.",
    );
    const [keep, drop] = ok(t1) ? [t1, t2] : [t2, t1];
    const e = (x: number, y: number, t: number) => x + y * t;
    const v = e(a12, b12, keep);
    const p = linT([b11, 0, a11], "t", "s");
    const q = linT([b22, 0, a22], "t", "s");
    const g = linT([b12 - b21, 0, a12 - a21], "t", "s");
    const e12 = linT([b12, 0, a12], "t", "s");
    const judge = (t: number) =>
      `$t=${t}$이면 이 값이 $${gap(t)}$${ok(t) ? "이므로 조건에 맞고" : "이므로 버리고"}`;
    // 한쪽으로 모아 정리한 일차식 ct+d=0에서 상수항을 부호를 바꾸지 않고 옮긴 잘못(검토 25 · 27 · 28 — 그 걸음을 적는다)
    const slips: [number, string][] = [];
    for (const [c, d, eqT, other] of [
      [b11 - b22, a11 - a22, `$${p}=${q}$`, t2],
      [b11 + b22, a11 + a22, `$${p}=-(${q})$`, t1],
    ] as [number, number, string, number][]) {
      const w = d / c;
      if (!Number.isInteger(w) || !d) continue;
      // 잘못 구한 값과 다른 경우의 값 가운데 크기 조건에 맞는 것이 하나일 때만 그 값의 (1, 2) 성분이 나온다.
      const left = [w, other].filter(ok);
      if (left.length !== 1) continue;
      slips.push([
        e(a12, b12, left[0]),
        `${eqT}를 $${linT([c, 0, d], "t", "s")}=0$으로 정리한 뒤 $${d}$를 부호를 바꾸지 않고 이항하여 $t=${w}$로 구했고, 크기 조건에 맞는 $t=${left[0]}$일 때의 $(1, 2)$ 성분을 답했다.`,
      ]);
    }
    return {
      branch: ok(t1)
        ? "두 성분의 합이 0인 경우의 값을 버림"
        : "두 성분이 같은 경우의 값을 버림",
      slots: [mat(A), mat(B)],
      answer: `$${v}$`,
      steps: [
        `$A+tB$의 $(1, 1)$ 성분은 $${p}$, $(2, 2)$ 성분은 $${q}$이다.`,
        `절댓값이 같으므로 $${p}=${q}$ 또는 $${p}=-(${q})$이고, 각각 풀면 $t=${t1}$ 또는 $t=${t2}$이다.`,
        `$(1, 2)$ 성분에서 $(2, 1)$ 성분을 뺀 값은 $${g}$이고, 이 값이 양수여야 한다.`,
        `${judge(t1)}, ${judge(t2)
          .replace(/맞고$/, "맞는다.")
          .replace(/버리고$/, "버린다.")}`,
        `따라서 $t=${keep}$이고, 이때 $(1, 2)$ 성분은 $${e12}$에 넣어 $${a12}+${wrap(b12)}\\times ${wrap(keep)}=${v}$이다.`,
      ],
      wrong: wrongs(
        v,
        [
          [
            e(a12, b12, drop),
            `크기 조건을 거꾸로 읽어 $t=${drop}$을 골라 그때의 $(1, 2)$ 성분을 답했다.`,
          ],
          [
            keep,
            `$t$의 값 $${keep}$을 구한 뒤 $(1, 2)$ 성분을 구하지 않고 그대로 답했다.`,
          ],
          [e(a21, b21, keep), `$t=${keep}$일 때의 $(2, 1)$ 성분을 답했다.`],
          [e(a11, b11, keep), `$t=${keep}$일 때의 $(1, 1)$ 성분을 답했다.`],
          [e(a22, b22, keep), `$t=${keep}$일 때의 $(2, 2)$ 성분을 답했다.`],
          [
            gap(keep),
            `$(1, 2)$ 성분에서 $(2, 1)$ 성분을 뺀 값 $${g}$에 $t=${keep}$을 넣은 값을 답했다.`,
          ],
          [
            a12 - b12 * keep,
            `$(1, 2)$ 성분 $${e12}$에 $t=${keep}$을 넣을 때 $t$의 항의 부호를 반대로 계산했다.`,
          ],
          ...slips,
          [
            e(a12, b12, t1) + e(a12, b12, t2),
            `크기 조건을 확인하지 않고 $t=${t1}$, $t=${t2}$일 때의 $(1, 2)$ 성분을 더했다.`,
          ],
        ],
        under,
      ),
    };
  },
  check([a, b]) {
    const [A, B] = [readM(a), readM(b)].map((m) =>
      m.map((r) => r.map((c) => int(c))),
    );
    // t를 촘촘히 넣어 보아 |(1,1)|=|(2,2)|이고 (1,2)>(2,1)인 t를 찾는다(두 경우를 풀지 않는다).
    const found: number[] = [];
    for (let k = -4000; k <= 4000; k++) {
      const t = k / 4;
      const c = (i: number, j: number) => A[i][j] + t * B[i][j];
      if (Math.abs(c(0, 0)) === Math.abs(c(1, 1)) && c(0, 1) > c(1, 0))
        found.push(t);
    }
    need(found.length === 1, "조건에 맞는 t가 하나가 아닙니다.");
    const t = found[0];
    return res(A[0][1] + t * B[0][1], [eq("t", t)]);
  },
});

/** 발문의 수 하나를 바꾸어도 답이 그대로인 조건은 고르지 않는다(`steady`를 제 `test`에 잇는다). */
const firm = (s: HighSpec): HighSpec => {
  const moved = steady(s);
  const lone =
    s.format === "객관식" ? signPair(s) : (): string | false => false;
  const test = s.more!.test;
  return {
    ...s,
    more: {
      ...s.more!,
      test: (...a: never[]) => test?.(...a) || lone(...a) || moved(...a),
    },
  };
};

export const x402Extra: readonly HighSpec[] = [
  threeScalars,
  absEqualEntryValue,
].map(firm);
