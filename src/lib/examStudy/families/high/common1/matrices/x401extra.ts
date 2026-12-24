/**
 * HC10401 행렬 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 둔다. `args`는 비우고 `more`로 조건을 고른다. 행렬의
 * 연산(덧셈, 실수배, 곱셈)은 쓰지 않는다 — 행렬의 뜻, 성분, 성분을 식으로 정하기, 서로 같은 행렬, 표로 나타내기만
 * 쓴다.
 *
 * 검산(check)은 풀이와 다른 길로 값을 다시 구한다: 성분의 개수 · 행렬의 개수는 모두 넣어 세고, 방정식은 정수를
 * 모두 넣어 보거나 수직선의 점을 촘촘히 훑는다.
 */
import { E, eq, int, need, put, rat, res, solve } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { span } from "../grid";
import { equalities, readM } from "./check";
import { frT, mat, row, sgn, sumT, wrap, wrongs } from "./kit";
import { putIJ } from "./m01a";
import { ABS_EQUATION, FACTOR, INEQUALITY, LINEAR, PRODUCT_RULE, SUM_RULE, VALUE } from "./names";
import { fn, mix, seats, signPair, steady, sumTerms, termT } from "./xkit";

type F = (i: number, j: number) => number;
const sizeT = (m: number, n: number) => `${m}\\times ${n}`;
/** 검산 쪽: `2\times 3`을 행과 열의 개수로 읽는다. */
const readSize = (t: string) => {
  const [m, n] = t.split("\\times").map((s) => int(E(s)));
  need(m >= 1 && n >= 1 && m <= 6 && n <= 6, "행렬의 크기를 읽을 수 없습니다.");
  return [m, n] as const;
};
const table = (m: number, n: number, f: F) => span(1, m).map((i) => span(1, n).map((j) => f(i, j) + 0));
const SIZES: readonly (readonly [number, number])[] = [
  [2, 3],
  [3, 2],
  [3, 3],
];
const sizeBranch = (m: number, n: number) => (m < n ? "열이 행보다 많음" : m > n ? "행이 열보다 많음" : "정사각행렬");
/** 성분을 행마다 `a_{11}=식=값`으로 적은 줄 */
const rowsT = (m: number, n: number, text: string, f: F) =>
  span(1, m).map(
    (i) =>
      `제$${i}$행은 ${span(1, n)
        .map((j) => `$a_{${i}${j}}=${putIJ(text, i, j)}=${f(i, j)}$`)
        .join(", ")}이다.`,
  );

/* ── 기본 ─────────────────────────────────────────────────────────────── */

/** 성분의 식(부호가 섞이는 것) */
const SIGN_FORMULAS = [
  ...span(1, 4).flatMap((p) => span(-3, 3).map((c) => sumTerms([[1, "i^2"], [-p, "j"], [c, ""]]))),
  ...span(1, 4).flatMap((p) => span(-3, 3).map((c) => sumTerms([[p, "i"], [-1, "j^2"], [c, ""]]))),
  ...span(1, 3).flatMap((p) =>
    span(1, 3).flatMap((q) => span(-3, 3).map((c) => sumTerms([[p, "i"], [-q, "j"], [c, ""]]))),
  ),
  ...span(1, 3).flatMap((p) => span(-4, 2).map((c) => sumTerms([[1, "ij"], [-p, "i"], [c, ""]]))),
];
const positives = (B: readonly (readonly number[])[]) => B.flat().filter((v) => v > 0).length;

const positiveEntriesCount = spec({
  key: "positive-entries-count",
  format: "객관식",
  difficulty: "기본",
  title: "식으로 정한 성분 가운데 양수인 것의 개수",
  ability: "calculation",
  plan: "행렬의 크기에 맞게 i, j에 번호를 모두 넣어 성분을 구하고, 0보다 큰 것만 센다.",
  why: "성분을 모두 구한 뒤 부호를 보는 한 번의 과정이다.",
  concepts: [1, 2],
  pre: [VALUE],
  prompt: `$@$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=@$일 때, 행렬 $A$의 성분 가운데 양수인 것의 개수는?`,
  args: [],
  more: {
    domain: "2×3, 3×2, 3×3 행렬, 성분의 식은 i²−pj+c, pi−j²+c, pi−qj+c, ij−pi+c(p, q는 1~4, c는 −4~3)",
    when: "양수인 성분과 양수가 아닌 성분이 모두 있고, 실제 잘못(0도 셈, 음수를 셈, i와 j를 바꿈, 크기를 바꿈, 번호를 0부터 셈)의 개수가 넷 이상 다르다.",
    branch: "열이 행보다 많음 / 행이 열보다 많음 / 정사각행렬",
    load: "성분 아홉 개 이하, 성분의 절댓값 12 이하",
    each: () =>
      seats(
        mix(
          SIZES.flatMap(([m, n]) => SIGN_FORMULAS.map((t) => [m, n, t] as const)),
          "positive-entries-count",
        ),
      ) as Iterable<[number, number, string, number]>,
    test: (m: number, n: number, text: string) => {
      const A = table(m, n, fn(text));
      return A.flat().some((v) => Math.abs(v) > 12) && "성분이 큼";
    },
    // 행과 열을 맞바꾼 행렬(크기와 식의 i, j를 함께 바꾼 것)은 같은 문항이다.
    twin: (m: number, n: number, text: string) => {
      const A = table(m, n, fn(text));
      return `${[m, n].sort().join("x")}|${A.flat()
        .sort((a, b) => a - b)
        .join(",")}`;
    },
    // 정답 번호와 정답의 값이 겹치지 않는 조건이 넷까지라(정답 1~8 · 갈래 셋) 넷을 늘린다.
    count: 4,
  },
  make(m: number, n: number, text: string, under: number) {
    const f = fn(text);
    const A = table(m, n, f);
    const v = positives(A);
    const total = m * n;
    need(v > 0 && v < total, "양수인 성분만 있거나 없습니다.");
    const zeros = A.flat().filter((x) => x === 0).length;
    const list: [number, string][] = [
      [v + zeros, "$0$인 성분도 양수로 세었다."],
      [total - v - zeros, "음수인 성분의 개수를 세었다."],
      [positives(table(m, n, (i, j) => f(j, i))), "식의 $i$와 $j$에 넣을 번호를 서로 바꾸어 성분을 구했다."],
      [positives(table(m, n, (i, j) => f(i - 1, j - 1))), "행과 열의 번호를 $0$부터 세어 성분을 구했다."],
    ];
    // 식의 글에서 나오는 계산 실수: −j²을 (−j)²으로, i²을 2i로, 상수항의 부호를 반대로
    if (text.includes("-j^2"))
      list.push([positives(table(m, n, fn(text.replace("-j^2", "+j^2")))), "$-j^2$을 $(-j)^2$으로 계산했다."]);
    if (text.includes("i^2"))
      list.push([positives(table(m, n, fn(text.replace("i^2", "2i")))), "$i^2$을 $2i$로 계산했다."]);
    const flip = /([+-])(\d+)$/.exec(text);
    if (flip)
      list.push([
        positives(table(m, n, fn(text.slice(0, flip.index) + (flip[1] === "+" ? "-" : "+") + flip[2]))),
        `상수항 $${flip[1]}${flip[2]}$의 부호를 반대로 계산했다.`,
      ]);
    if (m !== n)
      list.push([
        positives(table(n, m, f)),
        `행의 개수와 열의 개수를 바꾸어 $${sizeT(n, m)}$ 행렬의 성분을 구했다.`,
      ]);
    const pos = A.flatMap((r, i) => r.flatMap((x, j) => (x > 0 ? [`a_{${i + 1}${j + 1}}`] : [])));
    return {
      branch: sizeBranch(m, n),
      slots: [sizeT(m, n), text],
      answer: `$${v}$`,
      steps: [
        `$A$는 행이 $${m}$개, 열이 $${n}$개인 행렬이므로 $i=1$부터 $${m}$까지, $j=1$부터 $${n}$까지의 번호를 넣어 성분을 구한다.`,
        ...rowsT(m, n, text, f),
        `${zeros ? "$0$은 양수가 아니므로 세지 않는다. " : ""}양수인 성분은 $${pos.join(", ")}$이므로 그 개수는 $${v}$이다.`,
      ],
      wrong: wrongs(v, list, under),
    };
  },
  check([size, text]) {
    const [m, n] = readSize(size);
    const f = fn(text);
    let v = 0;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) if (f(i, j) > 0) v++;
    return res(v, [eq("a_{11}", f(1, 1)), v]);
  },
});

const remainderEntriesSum = spec({
  key: "remainder-entries-sum",
  format: "단답형",
  difficulty: "기본",
  title: "나머지로 정한 성분의 합",
  ability: "calculation",
  plan: "i, j에 번호를 넣어 식의 값을 구하고, 그 값을 나눈 나머지를 성분으로 적어 모두 더한다.",
  why: "성분마다 식의 값과 나머지를 구하는 계산을 되풀이하면 된다.",
  concepts: [1, 2],
  pre: [VALUE],
  prompt: `$@$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$를 $@$를 $@$로 나누었을 때의 나머지로 정할 때, 행렬 $A$의 모든 성분의 합을 구하시오.`,
  args: [],
  more: {
    domain: "2×3, 3×2, 3×3 행렬, 식 pi+qj(p, q는 1~5), 나누는 수 3, 4, 5",
    when: "p, q는 나누는 수의 배수가 아니다(성분이 i나 j의 한쪽에만 따르지 않는다).",
    branch: "3으로 나눔 / 4로 나눔 / 5로 나눔",
    load: "식의 값 25 이하",
    each: () =>
      mix(
        SIZES.flatMap(([m, n]) =>
          [3, 4, 5].flatMap((k) =>
            span(1, 5).flatMap((p) =>
              span(1, 5).map((q) => [m, n, p, q, k] as [number, number, number, number, number]),
            ),
          ),
        ),
        "remainder-entries-sum",
      ),
    test: (m: number, n: number, p: number, q: number, k: number) =>
      (p % k === 0 || q % k === 0) && "한 문자의 항이 나머지에 쓰이지 않음",
    // p, q를 k로 나눈 나머지가 같으면 성분이 같고, 행과 열을 맞바꾸면 p와 q가 맞바뀐다.
    twin: (m: number, n: number, p: number, q: number, k: number) =>
      [`${m}${n}|${p % k},${q % k}|${k}`, `${n}${m}|${q % k},${p % k}|${k}`].sort()[0],
    count: 5,
  },
  make(m: number, n: number, p: number, q: number, k: number) {
    const text = sumTerms([
      [p, "i"],
      [q, "j"],
    ]);
    const raw = (i: number, j: number) => p * i + q * j;
    const A = table(m, n, (i, j) => raw(i, j) % k);
    const v = A.flat().reduce((s, x) => s + x, 0);
    return {
      branch: `${k}${k === 3 ? "으로" : "로"} 나눔`,
      slots: [sizeT(m, n), text, k],
      answer: `$${v}$`,
      steps: [
        `$A$는 행이 $${m}$개, 열이 $${n}$개인 행렬이므로 $i=1$부터 $${m}$까지, $j=1$부터 $${n}$까지의 번호를 넣는다.`,
        ...span(1, m).map(
          (i) =>
            `제$${i}$행에서 $${text}$의 값은 ${span(1, n)
              .map((j) => `$${putIJ(text, i, j)}=${raw(i, j)}$`)
              .join(", ")}이므로 $${k}$로 나눈 나머지는 ${span(1, n)
              .map((j) => `$a_{${i}${j}}=${A[i - 1][j - 1]}$`)
              .join(", ")}이다.`,
        ),
        `따라서 $A=${mat(A)}$이고, 모든 성분의 합은 $${sumT(A.flat())}=${v}$이다.`,
      ],
    };
  },
  check([size, text, k]) {
    const [m, n] = readSize(size);
    const d = int(E(k));
    need(d >= 2, "나누는 수가 2보다 작습니다.");
    const f = fn(text);
    let v = 0;
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++) {
        const x = f(i, j);
        need(x >= 0, "음수의 나머지입니다.");
        v += x - d * Math.floor(x / d);
      }
    return res(v, [eq("a_{11}", f(1, 1) % d), v]);
  },
});

/* ── 응용 ─────────────────────────────────────────────────────────────── */

const quadT = (p: number) => `x^2${termT(p, "x", false)}`;
const factorT = (r: number, u: number) => `(x${sgn(-r)})(x${sgn(-u)})`;

const equalCommonRoot = spec({
  key: "equal-common-root",
  format: "객관식",
  difficulty: "응용",
  title: "두 이차식의 성분이 함께 정하는 미지수",
  ability: "problem_solving",
  plan: "같은 자리의 성분끼리 같다고 놓아 두 이차방정식을 풀고, 둘을 모두 만족시키는 x를 골라 남은 등식에 넣는다.",
  why: "두 이차방정식의 근 가운데 공통인 것을 골라야 하고, 한 방정식만 풀면 x가 정해지지 않는다.",
  concepts: [3],
  pre: [FACTOR, LINEAR],
  prompt: `두 행렬 $A=@$, $B=@$가 서로 같을 때, 두 실수 $x$, $y$에 대하여 $xy$의 값은?`,
  args: [],
  more: {
    domain:
      "공통근 r, 첫째 등식의 다른 근 u, 둘째 등식의 다른 근 w는 서로 다른 ±1~5, 일차식 cx+y=d의 c는 ±1~3, d는 −7~8",
    when: "x, y는 0이 아니고, 실제 잘못(한 등식의 다른 근을 씀, 부호를 바꾸지 않음, 근의 부호를 바꿈)의 값이 넷 다르다.",
    branch: "공통근이 첫째 등식의 큰 근 / 작은 근",
    load: "이차식의 계수의 절댓값 9 이하",
    each: () =>
      seats(
        mix(
          span(-5, 5).flatMap((r) =>
            span(-5, 5).flatMap((u) =>
              span(-5, 5).flatMap((w) =>
                [-3, -2, -1, 1, 2, 3].flatMap((c) => [-7, -4, -1, 2, 5, 8].map((d) => [r, u, w, c, d] as const)),
              ),
            ),
          ),
          "equal-common-root",
        )
          .filter(([r, u, w]) => r && u && w && new Set([r, u, w]).size === 3 && r + u && r + w)
          .slice(0, 300),
      ) as Iterable<[number, number, number, number, number, number]>,
    test: (r: number, u: number, w: number, c: number, d: number) =>
      (d - c * r === 0 && "y가 0") || ((Math.abs(r * u) > 9 || Math.abs(r * w) > 9) && "계수가 큼"),
    // x를 −x로 바꾸면 (r, u, w, c)의 부호가 함께 바뀌고, 두 이차식의 자리를 바꾸면 u와 w가 맞바뀐다.
    twin: (r: number, u: number, w: number, c: number, d: number) =>
      [
        [r, ...[u, w].sort((a, b) => a - b), c, d],
        [-r, ...[-u, -w].sort((a, b) => a - b), -c, d],
      ]
        .map((v) => v.join(","))
        .sort()[0],
    count: 4,
  },
  make(r: number, u: number, w: number, c: number, d: number, under: number) {
    const [p, q] = [-(r + u), -r * u];
    const [s, t] = [-(r + w), -r * w];
    const y = d - c * r;
    need(y !== 0, "y가 0입니다.");
    const v = r * y;
    const lin = `${termT(c, "x", true)}+y`;
    return {
      branch: r > u ? "공통근이 첫째 등식의 큰 근" : "공통근이 첫째 등식의 작은 근",
      slots: [mat([[quadT(p), quadT(s), lin]]), mat([[q, t, d]])],
      answer: `$${v}$`,
      steps: [
        `두 행렬의 크기가 같으므로 같은 자리의 성분끼리 같아야 한다. 곧 $${quadT(p)}=${q}$, $${quadT(s)}=${t}$, $${lin}=${d}$이다.`,
        `$${quadT(p)}=${q}$에서 $${factorT(r, u)}=0$이므로 $x=${r}$ 또는 $x=${u}$이다.`,
        `$${quadT(s)}=${t}$에서 $${factorT(r, w)}=0$이므로 $x=${r}$ 또는 $x=${w}$이다.`,
        `두 등식을 모두 만족시켜야 하므로 $x=${r}$이다.`,
        `$${lin}=${d}$에 $x=${r}$를 넣으면 $y=${d}${sgn(-c * r)}=${y}$이다.`,
        `따라서 $xy=${r}\\times ${wrap(y)}=${v}$이다.`,
      ],
      wrong: wrongs(
        v,
        [
          [u * (d - c * u), `$(1, 1)$ 성분의 등식만 풀어 $x=${u}$를 골랐다.`],
          [w * (d - c * w), `$(1, 2)$ 성분의 등식만 풀어 $x=${w}$를 골랐다.`],
          [
            r * (d + c * r),
            `$y$를 구할 때 $${termT(c, "x", true)}$를 옮기며 부호를 바꾸지 않아 $y=${d + c * r}$로 놓았다.`,
          ],
          [-r * (d + c * r), `인수분해한 뒤 근의 부호를 바꾸어 읽어 공통인 근을 $x=${-r}$로 놓았다.`],
        ],
        under,
      ),
    };
  },
  check([a, b]) {
    const eqs = equalities(readM(a), readM(b));
    need(eqs.length === 3, "성분이 셋이 아닙니다.");
    const xs = span(-40, 40).filter((x) => {
      try {
        return int(put(eqs[0], "x", x)) === 0 && int(put(eqs[1], "x", x)) === 0;
      } catch {
        return false;
      }
    });
    need(xs.length === 1, "x가 하나로 정해지지 않습니다.");
    const x = xs[0];
    const [yq] = solve([put(eqs[2], "x", x)], ["y"]);
    const y = int(rat(yq));
    return res(x * y, [eq("x", x), x * y]);
  },
});

const tournamentWins = spec({
  key: "tournament-wins",
  format: "서술형",
  difficulty: "응용",
  title: "경기 결과의 행렬에서 빈 성분 되찾기",
  ability: "problem_solving",
  plan: "두 팀의 경기 수로 마주 보는 두 성분의 합을 알고, 행의 합으로 남은 성분을 구한 뒤 제1행을 더한다.",
  why: "주어지지 않은 성분을 마주 보는 성분과 행의 합 두 가지 조건으로 차례로 되찾아야 한다.",
  concepts: [1, 4],
  pre: [VALUE, LINEAR],
  prompt: `세 팀 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$가 서로 다른 두 팀끼리 각각 $@$번씩 경기를 하였고, 비긴 경기는 없었다. $3\\times 3$ 행렬 $M$의 $(i, j)$ 성분 $m_{ij}$를 $i\\neq j$일 때 $i$번째 팀이 $j$번째 팀을 이긴 횟수, $i=j$일 때 $0$으로 정한다. $m_{12}=@$, $m_{23}=@$이고 행렬 $M$의 제$3$행의 성분의 합이 $@$일 때, 팀 $\\mathrm{A}$가 이긴 경기의 수를 구하고, 그 과정을 서술하시오. (단, 팀은 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$의 차례로 센다.)`,
  args: [],
  more: {
    domain: "두 팀끼리의 경기 수 n은 3~6, m₁₂, m₂₃은 0~n, 제3행의 합은 0~2n",
    when: "되찾은 성분이 모두 0 이상 n 이하이고, 흔한 오류(마주 보는 성분을 같다고 봄, 행과 열을 바꿈, 진 횟수를 셈)의 값이 정답과 다르다.",
    branch: "A가 C에게 이긴 횟수가 진 횟수보다 많음 / 적음 / 같음",
    load: "작은 수의 뺄셈과 덧셈",
    each: () =>
      mix(
        span(3, 6).flatMap((n) =>
          span(0, n).flatMap((a12) =>
            span(0, n).flatMap((a23) =>
              span(0, 2 * n).map((w3) => [n, a12, a23, w3] as [number, number, number, number]),
            ),
          ),
        ),
        "tournament-wins",
      ),
    test: (n: number, a12: number, a23: number, w3: number) => {
      const a31 = w3 - (n - a23);
      return (
        ((a31 < 0 || a31 > n) && "되찾은 성분이 범위 밖") ||
        // 행과 열을 바꾸어 읽은 오류도 경기 수로 있을 수 있는 값이어야 그 오류가 실제로 나온다.
        ((w3 - a23 < 0 || w3 - a23 > n) && "열로 읽은 오류의 값이 경기 수로 없음")
      );
    },
    // 경기 수와 주어진 두 성분이 같고 행의 합만 다른 조건은 같은 문항으로 본다.
    twin: (n: number, a12: number, a23: number) => `${n}|${a12}|${a23}`,
    count: 5,
  },
  make(n: number, a12: number, a23: number, w3: number) {
    const a32 = n - a23;
    const a31 = w3 - a32;
    need(a31 >= 0 && a31 <= n, "되찾은 성분이 범위 밖입니다.");
    const a13 = n - a31;
    const v = a12 + a13;
    const lost = n - a12 + a31;
    return {
      branch:
        a13 > a31
          ? "A가 C에게 이긴 횟수가 진 횟수보다 많음"
          : a13 < a31
            ? "A가 C에게 이긴 횟수가 진 횟수보다 적음"
            : "A가 C에게 이긴 횟수와 진 횟수가 같음",
      slots: [n, a12, a23, w3],
      answer: `$${v}$`,
      steps: [
        `$m_{ij}$는 $i$번째 팀이 $j$번째 팀을 이긴 횟수이고, 비긴 경기가 없으므로 두 팀의 경기 $${n}$번은 어느 한 팀이 이긴 경기이다. 곧 $i\\neq j$이면 $m_{ij}+m_{ji}=${n}$이다.`,
        row(
          `$\\mathrm{B}$와 $\\mathrm{C}$의 경기에서 $m_{23}+m_{32}=${n}$이므로 $m_{32}=${n}-${a23}=${a32}$이다.`,
          `두 팀의 경기 수로 등식을 세우려 했으나 $m_{32}$를 바르게 구하지 못했다.`,
          [
            `$\\mathrm{C}$가 $\\mathrm{B}$에게 이긴 횟수는 $\\mathrm{B}$가 $\\mathrm{C}$에게 진 횟수이므로 $${n}$번에서 $\\mathrm{B}$가 이긴 $${a23}$번을 빼어 $${a32}$로 구해도 된다.`,
            a32,
          ],
          [`마주 보는 성분이 같다고 보아 $m_{32}=m_{23}=${a23}$으로 놓았다.`, a23],
          a32,
        ),
        row(
          `제$3$행의 성분의 합은 $m_{31}+m_{32}+m_{33}=${w3}$이고 $m_{33}=0$이므로 $m_{31}=${w3}-${a32}=${a31}$이다.`,
          `$m_{32}$를 구했으나 제$3$행의 성분의 합으로 $m_{31}$을 구하지 못했다.`,
          [
            `제$3$행의 성분의 합은 팀 $\\mathrm{C}$가 이긴 경기의 수이므로 그 가운데 $\\mathrm{B}$에게 이긴 $${a32}$번을 빼어 $${a31}$로 구해도 된다.`,
            a31,
          ],
          [
            `제$3$행 대신 제$3$열의 합으로 읽어 $m_{13}+m_{23}=${w3}$로 놓아 $m_{13}=${w3 - a23}$, $m_{31}=${n - (w3 - a23)}$을 얻었다.`,
            n - (w3 - a23),
          ],
          a31,
        ),
        row(
          `$\\mathrm{A}$와 $\\mathrm{C}$의 경기에서 $m_{13}=${n}-${a31}=${a13}$이고, 팀 $\\mathrm{A}$가 이긴 경기의 수는 제$1$행의 성분의 합 $m_{12}+m_{13}=${a12}+${a13}=${v}$이다.`,
          `$m_{13}$을 구했으나 제$1$행의 성분을 모두 더하지 않았다.`,
          [
            `팀 $\\mathrm{A}$는 모두 $${2 * n}$번 경기를 하였으므로 진 횟수 $m_{21}+m_{31}=${n - a12}+${a31}=${lost}$을 빼어 $${2 * n}-${lost}=${v}$로 구해도 된다.`,
            v,
          ],
          [
            `팀 $\\mathrm{A}$가 이긴 경기의 수를 제$1$열의 성분의 합 $m_{21}+m_{31}$로 읽어 $${lost}$을 얻었다.`,
            lost,
          ],
          v,
        ),
        `따라서 팀 $\\mathrm{A}$가 이긴 경기의 수는 $${v}$이다.`,
      ],
    };
  },
  check([n, a12, a23, w3]) {
    const [N, x12, x23, W] = [n, a12, a23, w3].map((t) => int(E(t)));
    need([x12, x23].every((x) => x >= 0 && x <= N) && W >= 0, "경기 수가 맞지 않습니다.");
    // 남은 세 성분을 모두 넣어 보아 조건에 맞는 행렬을 찾는다.
    const found: number[][] = [];
    for (let x13 = 0; x13 <= N; x13++)
      for (let x31 = 0; x31 <= N; x31++)
        for (let x32 = 0; x32 <= N; x32++)
          if (x13 + x31 === N && x23 + x32 === N && x31 + x32 === W) found.push([x13, x31, x32]);
    need(found.length === 1, "행렬이 하나로 정해지지 않습니다.");
    const [x13, x31, x32] = found[0];
    return {
      answer: x12 + x13,
      facts: [[eq("m_{32}", x32)], [eq("m_{31}", x31)], [eq("m_{13}", x13), x12 + x13]],
    };
  },
});

/* ── 심화중 ───────────────────────────────────────────────────────────── */

/** |t−a|의 글 */
const absT = (a: number) => `|t${a ? sgn(-a) : ""}|`;
/** a−t, t−a의 글 */
const leftT = (a: number) => `(${a}-t)`;
const rightT = (a: number) => `(t${a ? sgn(-a) : ""})`;

const distanceMatrixCases = spec({
  key: "distance-matrix-cases",
  format: "서술형",
  difficulty: "심화중",
  title: "두 점 사이의 거리를 성분으로 하는 행렬과 움직이는 점",
  ability: "problem_solving",
  plan: "대각선의 성분이 0이고 마주 보는 성분이 같음을 써서 합을 |t−a|+|t−b|의 식으로 줄이고, t의 범위를 셋으로 나누어 푼다.",
  why: "성분의 합을 줄이는 데 행렬의 모양을 읽어야 하고, 절댓값의 식을 세 구간으로 나누어 가운데 구간에 해가 없음을 따져야 한다.",
  concepts: [1, 2],
  pre: [ABS_EQUATION, LINEAR],
  prompt: `수직선 위의 세 점 $\\mathrm{P}_1$, $\\mathrm{P}_2$, $\\mathrm{P}_3$의 좌표가 차례로 $@$, $@$, $t$이다. $3\\times 3$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$를 두 점 $\\mathrm{P}_i$, $\\mathrm{P}_j$ 사이의 거리로 정한다. 행렬 $A$의 모든 성분의 합이 $@$일 때, 가능한 모든 실수 $t$의 값의 곱을 구하고, 그 과정을 서술하시오. (단, $i=j$이면 $a_{ij}=0$이다.)`,
  args: [],
  more: {
    domain: "두 점의 좌표 a, b는 −6~6에서 서로 다르고, 모든 성분의 합 S는 짝수",
    when: "|t−a|+|t−b|=S/2−|a−b|의 오른쪽이 |a−b|보다 크고(해가 둘), 두 해가 정수이며 0이 아니다. a+b≠0(상수항의 부호를 잘못 옮긴 값이 정답과 다르다).",
    branch: "두 값이 모두 양수 / 모두 음수 / 부호가 다름",
    load: "구간 셋, 일차방정식 둘",
    each: () =>
      mix(
        span(-6, 6).flatMap((a) =>
          span(-6, 6).flatMap((b) =>
            span(1, 30).map((h) => [a, b, 2 * (Math.abs(a - b) + h)] as [number, number, number]),
          ),
        ),
        "distance-matrix-cases",
      ),
    test: (a: number, b: number, S: number) => {
      const d = Math.abs(a - b);
      const h = S / 2 - d;
      const t1 = (a + b - h) / 2;
      const t2 = (a + b + h) / 2;
      return (
        (a === b && "두 점이 같음") ||
        ((a === 0 || b === 0) && "원점에 있는 점(풀이의 식이 0−t 꼴)") ||
        (a + b === 0 && "두 점이 원점에 대칭") ||
        (h <= d && "해가 둘이 아님") ||
        (!Number.isInteger(t1) && "해가 정수가 아님") ||
        ((t1 === 0 || t2 === 0) && "해가 0") ||
        (Math.abs(t1 * t2) > 99 && "곱이 큼")
      );
    },
    // 모든 점을 원점에 대칭으로 옮기면 곱이 같고, 두 점의 이름을 바꾸어도 같은 문항이다.
    twin: (a: number, b: number, S: number) =>
      [
        [a, b],
        [-a, -b],
      ]
        .map((v) => `${v.sort((x, y) => x - y).join(",")}|${S}`)
        .sort()[0],
    count: 5,
  },
  make(a: number, b: number, S: number) {
    const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
    const d = hi - lo;
    const h = S / 2 - d;
    need(h > d, "해가 둘이 아닙니다.");
    const t1 = (a + b - h) / 2;
    const t2 = (a + b + h) / 2;
    need(Number.isInteger(t1) && t1 !== 0 && t2 !== 0, "해가 정수가 아니거나 0입니다.");
    const v = t1 * t2;
    const slipT2 = (h - a - b) / 2;
    const gap = (h - d) / 2;
    return {
      branch: t1 > 0 ? "두 값이 모두 양수" : t2 < 0 ? "두 값이 모두 음수" : "두 값의 부호가 다름",
      slots: [a, b, S],
      answer: `$${v}$`,
      steps: [
        `수직선 위의 두 점 사이의 거리는 두 좌표의 차의 절댓값이므로 $a_{ij}$는 $\\mathrm{P}_i$, $\\mathrm{P}_j$의 좌표의 차의 절댓값이다.`,
        row(
          `$a_{ii}=0$이고 $a_{ij}=a_{ji}$이므로 모든 성분의 합은 $2(a_{12}+a_{13}+a_{23})$이다. $a_{12}=${d}$, $a_{13}=${absT(a)}$, $a_{23}=${absT(b)}$이므로 $2(${d}+${absT(a)}+${absT(b)})=${S}$, 곧 $${absT(a)}+${absT(b)}=${h}$이다.`,
          `성분을 두 점 사이의 거리로 나타냈으나 모든 성분의 합을 $t$에 대한 식으로 바르게 정리하지 못했다.`,
          [
            `성분 아홉 개를 모두 적어 더해도 $${2 * d}+2${absT(a)}+2${absT(b)}=${S}$이므로 $${absT(a)}+${absT(b)}=${h}$이다.`,
            h,
          ],
          [
            `대각선 아래의 세 성분만 더하여 $${d}+${absT(a)}+${absT(b)}=${S}$로 놓아 $${absT(a)}+${absT(b)}=${S - d}$를 얻었다.`,
            S - d,
          ],
          h,
        ),
        row(
          `$${lo}\\leq t\\leq ${hi}$이면 $${absT(a)}+${absT(b)}=${d}$이고 $${d}\\neq ${h}$이므로 해가 없다. $t<${lo}$이면 $${leftT(a)}+${leftT(b)}=${h}$에서 $t=${t1}$이고, 이것은 $t<${lo}$를 만족시킨다.`,
          `$t$의 범위를 나누었으나 $t<${lo}$일 때의 해를 바르게 구하지 못했다.`,
          [
            `수직선에서 두 점 $${lo}$, $${hi}$까지의 거리의 합이 $${h}$인 점 가운데 왼쪽의 것은 $${lo}$에서 왼쪽으로 $${gap}$만큼 떨어진 점이므로 $t=${t1}$이다.`,
            t1,
          ],
          [
            `$t<${lo}$일 때 절댓값 기호를 없애며 부호를 바꾸지 않아 $${rightT(a)}+${rightT(b)}=${h}$로 놓아 $t=${t2}$를 얻었다.`,
            t2,
          ],
          t1,
        ),
        row(
          `$t>${hi}$이면 $${rightT(a)}+${rightT(b)}=${h}$에서 $t=${t2}$이고, 이것은 $t>${hi}$를 만족시킨다. 따라서 가능한 $t$의 값은 $${t1}$, $${t2}$이고, 그 곱은 $${t1}\\times ${wrap(t2)}=${v}$이다.`,
          `$t>${hi}$일 때의 해를 구하지 못했거나, 두 값을 구했으나 곱을 바르게 구하지 못했다.`,
          [
            `오른쪽의 점은 $${hi}$에서 오른쪽으로 $${gap}$만큼 떨어진 점 $${t2}$이므로 곱은 $${t1}\\times ${wrap(t2)}=${v}$이다.`,
            `${v}`,
          ],
          [
            `$t>${hi}$일 때 $2t${sgn(-(a + b))}=${h}$의 상수항을 옮기며 부호를 바꾸지 않아 $t=${frT(slipT2)}$를 얻어 곱을 $${frT(t1 * slipT2)}$로 구했다.`,
            frT(t1 * slipT2),
          ],
          `${v}`,
        ),
        `따라서 가능한 모든 실수 $t$의 값의 곱은 $${v}$이다.`,
      ],
    };
  },
  check([a, b, S]) {
    const [x1, x2, s] = [a, b, S].map((t) => int(E(t)));
    const f = (t: number) => 2 * (Math.abs(x1 - x2) + Math.abs(t - x1) + Math.abs(t - x2)) - s;
    // 꺾이는 점이 정수이므로 해는 1/4의 배수이다. 촘촘히 훑는다.
    const roots: number[] = [];
    for (let k = -800; k <= 800; k++) if (f(k / 4) === 0) roots.push(k / 4);
    need(roots.length === 2 && roots[1] - roots[0] > 0.25, "해가 둘이 아닙니다.");
    const [t1, t2] = roots;
    need(Number.isInteger(t1 * t2), "곱이 정수가 아닙니다.");
    return {
      answer: t1 * t2,
      facts: [[s / 2 - Math.abs(x1 - x2)], [eq("t", t1)], [eq("t", t2), t1 * t2]],
    };
  },
});

/* ── 심화상 ───────────────────────────────────────────────────────────── */

const entryDifferenceCount = spec({
  key: "entry-difference-count",
  format: "단답형",
  difficulty: "심화상",
  title: "성분 사이의 등식과 부등식을 만족시키는 행렬의 개수",
  ability: "problem_solving",
  plan: "등식을 두 성분의 차끼리의 관계로 바꾸고, 첫째 행의 차 d마다 두 행의 순서쌍의 개수를 곱해 더한다.",
  why: "등식을 차의 관계로 바꾸어야 세는 기준이 보이고, 둘째 행의 차가 음수일 수 있어 그 개수를 절댓값으로 따져야 한다.",
  concepts: [1, 3],
  pre: [SUM_RULE, PRODUCT_RULE],
  prompt: `성분이 모두 집합 $\\{@\\}$의 원소인 $2\\times 2$ 행렬 $A$ 가운데 $a_{11}+a_{22}=a_{12}+a_{21}@$이고 $a_{11}<a_{12}$인 것의 개수를 구하시오. (단, $a_{ij}$는 행렬 $A$의 $(i, j)$ 성분이다.)`,
  args: [],
  more: {
    domain: "집합 {1, 2, …, n}(n은 4~7), 등식의 상수 c는 ±1~±(n−1)",
    when: "개수가 1 이상이다.",
    branch: "상수가 양수 / 음수",
    load: "d의 값 6개 이하의 곱의 합",
    each: () =>
      mix(
        span(4, 7).flatMap((n) =>
          span(1 - n, n - 1)
            .filter((c) => c)
            .map((c) => [n, c] as [number, number]),
        ),
        "entry-difference-count",
      ),
    twin: (n: number, c: number) => `${n}|${c}`,
    count: 4,
  },
  make(n: number, c: number) {
    const pairs = (e: number) => Math.max(0, n - Math.abs(e));
    const parts = span(1, n - 1).map((d) => [d, n - d, pairs(d + c)] as const);
    const v = parts.reduce((s, [, x, y]) => s + x * y, 0);
    need(v > 0, "행렬이 없습니다.");
    return {
      branch: c > 0 ? "상수가 양수" : "상수가 음수",
      slots: [span(1, n).join(", "), sgn(c)],
      answer: `$${v}$`,
      steps: [
        `$a_{11}+a_{22}=a_{12}+a_{21}${sgn(c)}$을 정리하면 $a_{22}-a_{21}=(a_{12}-a_{11})${sgn(c)}$이다.`,
        `$a_{12}-a_{11}=d$라 하면 $a_{11}<a_{12}$이므로 $d$는 $1$ 이상 $${n - 1}$ 이하의 정수이고, 차가 $d$인 순서쌍 $(a_{11}, a_{12})$는 $${n}-d$개이다.`,
        `둘째 행에서는 $a_{22}-a_{21}=d${sgn(c)}$이다. 집합의 두 원소의 차가 $e$인 순서쌍 $(a_{21}, a_{22})$는 $|e|\\leq ${n - 1}$이면 $${n}-|e|$개이고, $|e|\\geq ${n}$이면 없다. $e$가 음수이면 $a_{22}<a_{21}$인 순서쌍이다.`,
        `${parts
          .map(([d, x, y]) => `$d=${d}$일 때 $a_{22}-a_{21}=${d + c}$이므로 $${x}\\times ${y}=${x * y}$개`)
          .join(", ")}이다.`,
        `따라서 구하는 행렬의 개수는 $${sumT(parts.map(([, x, y]) => x * y))}=${v}$이다.`,
      ],
    };
  },
  check([set, c]) {
    const xs = [...new Set(set.split(",").map((t) => int(E(t))))];
    need(xs.length >= 2, "원소가 모자랍니다.");
    const k = int(E(`0${c}`));
    let v = 0;
    for (const a11 of xs)
      for (const a12 of xs)
        for (const a21 of xs) for (const a22 of xs) if (a11 < a12 && a11 + a22 === a12 + a21 + k) v++;
    return res(v, [v]);
  },
});

/** 양수가 되는 k의 범위의 끝 값을 정하는 식 a_ij = g(i, j) − k·h(i, j) (h > 0) */
type Kin = { text: string; g: F; h: F; gT: string; hT: string };
const KINDS: readonly ((p: number, q: number) => Kin)[] = [
  (p, q) => ({
    text: sumTerms([
      [q, "i^2"],
      [-1, "kj"],
      [p, ""],
    ]),
    g: (i) => q * i * i + p,
    h: (_i, j) => j,
    gT: sumTerms([
      [q, "i^2"],
      [p, ""],
    ]),
    hT: "j",
  }),
  (p, q) => ({
    text: sumTerms([
      [q, "j^2"],
      [-1, "ki"],
      [p, ""],
    ]),
    g: (_i, j) => q * j * j + p,
    h: (i) => i,
    gT: sumTerms([
      [q, "j^2"],
      [p, ""],
    ]),
    hT: "i",
  }),
  (p, q) => ({
    text: `${sumTerms([
      [q, "ij"],
      [p, ""],
    ])}-k(i+j)`,
    g: (i, j) => q * i * j + p,
    h: (i, j) => i + j,
    gT: sumTerms([
      [q, "ij"],
      [p, ""],
    ]),
    hT: "i+j",
  }),
];
/** 정수 k를 −60~60에서 모두 넣어, 성분 가운데 keep인 것이 꼭 N개인 k의 값의 합(그런 k가 없으면 NaN) */
const countK = (
  m: number,
  n: number,
  entry: (k: number, i: number, j: number) => number,
  keep: (x: number) => boolean,
  N: number,
) => {
  const ks = span(-60, 60).filter((k) => {
    let c = 0;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) if (keep(entry(k, i, j))) c++;
    return c === N;
  });
  return ks.length ? ks.reduce((s, k) => s + k, 0) : NaN;
};

const positiveCountParameter = spec({
  key: "positive-count-parameter",
  format: "객관식",
  difficulty: "심화상",
  title: "양수인 성분의 개수가 정해지도록 하는 정수 k의 값의 합",
  ability: "problem_solving",
  plan: "성분마다 양수가 되는 k의 범위 k<(끝 값)를 구하고, 끝 값을 크기 차례로 늘어놓아 양수인 성분이 꼭 N개인 구간을 찾는다.",
  why: "성분 여러 개의 조건을 끝 값의 차례로 묶어야 하고, 같은 끝 값과 끝 값이 정수일 때의 포함 여부를 따져야 한다.",
  concepts: [1, 2],
  pre: [INEQUALITY, VALUE],
  prompt: `$@$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$가 $a_{ij}=@$일 때, 행렬 $A$의 성분 가운데 양수인 것의 개수가 $@$가 되도록 하는 모든 정수 $k$의 값의 합은?`,
  args: [],
  more: {
    domain:
      "2×3, 3×2, 3×3 행렬, 성분의 식 qi²+p−kj, qj²+p−ki, qij+p−k(i+j)(p는 −3~4, q는 1~3), 양수인 성분의 개수 N은 1~(성분의 개수−1)",
    when: "양수인 성분이 꼭 N개인 정수 k가 있고, 실제 잘못(0도 셈, 부등호의 방향을 바꿈, i와 j를 바꿈, 크기를 바꿈, 끝 값을 넣고 뺌)의 개수가 넷 이상 다르다.",
    branch: "아래 끝 값이 정수 / 위 끝 값만 정수 / 끝 값이 모두 정수가 아님",
    load: "끝 값 아홉 개 이하의 차례",
    each: () =>
      seats(
        mix(
          SIZES.flatMap(([m, n]) =>
            span(0, KINDS.length - 1).flatMap((kind) =>
              span(-3, 4).flatMap((p) =>
                span(1, 3).flatMap((q) => span(1, m * n - 1).map((N) => [m, n, kind, p, q, N] as const)),
              ),
            ),
          ),
          "positive-count-parameter",
        ),
      ) as Iterable<[number, number, number, number, number, number, number]>,
    // 행과 열을 맞바꾼 행렬(크기와 식의 i, j를 함께 바꾼 것)은 끝 값의 모임이 같아 같은 문항이다.
    twin: (m: number, n: number, kind: number, p: number, q: number, N: number) => {
      const K = KINDS[kind](p, q);
      const ends = span(1, m).flatMap((i) => span(1, n).map((j) => K.g(i, j) / K.h(i, j)));
      return `${ends
        .sort((x, y) => x - y)
        .map((x) => x.toFixed(4))
        .join(",")}|${N}`;
    },
    // 끝 값이 모두 정수가 아니면 0인 성분이 없어 실제 잘못의 값이 겹친다. 갈래 둘에서 넷을 늘린다.
    count: 4,
  },
  make(m: number, n: number, kind: number, p: number, q: number, N: number, under: number) {
    const K = KINDS[kind](p, q);
    const hx = K.hT.includes("+") ? `(${K.hT})` : K.hT;
    const entry = (k: number, i: number, j: number) => K.g(i, j) - k * K.h(i, j);
    const endOf = (i: number, j: number) => K.g(i, j) / K.h(i, j);
    const ends = span(1, m)
      .flatMap((i) => span(1, n).map((j) => endOf(i, j)))
      .sort((x, y) => y - x);
    const [U, L] = [ends[N - 1], ends[N]];
    need(U > L, "꼭 N개인 구간이 없습니다.");
    const ks = span(Math.ceil(L), Math.ceil(U) - 1);
    need(ks.length > 0, "정수 k가 없습니다.");
    const v = ks.reduce((s, k) => s + k, 0);
    need(v === countK(m, n, entry, (x) => x > 0, N), "더한 값이 다릅니다.");
    const list: [number, string][] = [
      [countK(m, n, entry, (x) => x >= 0, N), "$0$인 성분도 양수로 세었다."],
      [
        countK(m, n, (k, i, j) => K.h(i, j) * k - K.g(i, j), (x) => x > 0, N),
        "$k$의 항을 옮기며 부등호의 방향을 바꾸어 성분이 양수일 조건을 $k$가 끝 값보다 클 때로 놓았다.",
      ],
      [
        countK(m, n, (k, i, j) => entry(k, j, i), (x) => x > 0, N),
        "식의 $i$와 $j$에 넣을 번호를 서로 바꾸어 성분을 구했다.",
      ],
      [
        countK(m, n, entry, (x) => x > 0, m * n - N),
        `끝 값을 작은 것부터 늘어놓고 $${N}$번째와 $${N + 1}$번째 끝 값 사이의 정수 $k$를 더했다.`,
      ],
      [
        countK(m, n, (k, i, j) => K.g(i, j) - k, (x) => x > 0, N),
        `$a_{ij}>0$을 $k<${K.gT}$로 놓아 $${K.hT}$로 나누지 않았다.`,
      ],
    ];
    if (m !== n)
      list.push([
        countK(n, m, entry, (x) => x > 0, N),
        `행의 개수와 열의 개수를 바꾸어 $${sizeT(n, m)}$ 행렬로 보았다.`,
      ]);
    if (Number.isInteger(L) && L !== 0)
      list.push([v - L, `$k=${L}$일 때 $0$인 성분이 생긴다고 보아 이 값을 빼었다.`]);
    if (Number.isInteger(U) && U !== 0)
      list.push([v + U, `$k=${U}$일 때도 양수인 성분이 $${N}$개라고 보아 이 값을 더했다.`]);
    const endsM = span(1, m).map((i) => span(1, n).map((j) => frT(endOf(i, j))));
    return {
      branch: Number.isInteger(L) ? "아래 끝 값이 정수" : Number.isInteger(U) ? "위 끝 값만 정수" : "끝 값이 모두 정수가 아님",
      slots: [sizeT(m, n), K.text, N],
      answer: `$${v}$`,
      steps: [
        `$a_{ij}=${K.gT}-k${hx === K.hT ? K.hT : hx}$이고 $${K.hT}>0$이므로 $a_{ij}>0$이려면 $k<\\frac{${K.gT}}{${K.hT}}$이어야 한다.`,
        `각 성분이 양수가 되는 $k$의 범위의 끝 값 $\\frac{${K.gT}}{${K.hT}}$를 성분의 자리대로 늘어놓으면 $${mat(endsM)}$이다.`,
        `끝 값을 큰 것부터 늘어놓으면 $${ends.map(frT).join(", ")}$이다. $k$가 작아질수록 양수인 성분이 늘어나므로, 양수인 성분이 꼭 $${N}$개이려면 $k$가 큰 것부터 $${N}$번째 끝 값 $${frT(U)}$보다 작고 $${N + 1}$번째 끝 값 $${frT(L)}$ 이상이어야 한다. 곧 $${frT(L)}\\leq k<${frT(U)}$이다.`,
        `${Number.isInteger(L) ? `$k=${L}$이면 그 끝 값을 가진 성분은 $0$이 되어 양수가 아니므로 양수인 성분은 꼭 $${N}$개이다. ` : ""}이 범위의 정수 $k$는 ${ks.length > 1 ? `$${ks[0]}$부터 $${ks[ks.length - 1]}$까지이므로 그 값의 합은 $${sumT(ks)}=${v}$이다` : `$${v}$ 하나이므로 구하는 합은 $${v}$이다`}.`,
      ],
      wrong: wrongs(v, list, under),
    };
  },
  check([size, text, count]) {
    const [m, n] = readSize(size);
    const N = int(E(count));
    // 성분은 k의 일차식이다. k=0, 1, 2일 때의 값으로 기울기를 읽고 일차식인지 확인한 뒤, 정수 k를 모두 넣어 센다.
    const at = (k: number) => fn(text.replace(/k/g, `(${k})`));
    const [f0, f1, f2] = [at(0), at(1), at(2)];
    const lines = span(1, m).flatMap((i) =>
      span(1, n).map((j) => {
        const [g, s] = [f0(i, j), f1(i, j) - f0(i, j)];
        need(f2(i, j) === g + 2 * s, "성분이 k의 일차식이 아닙니다.");
        return [g, s] as const;
      }),
    );
    const ks = span(-80, 80).filter((k) => lines.filter(([g, s]) => g + s * k > 0).length === N);
    need(ks.length > 0 && ks.length < 100, "정수 k가 없거나 끝이 없습니다.");
    const v = ks.reduce((s, k) => s + k, 0);
    return res(v, [v]);
  },
});

const equalAbsSumCases = spec({
  key: "equal-abs-sum-cases",
  format: "서술형",
  difficulty: "심화상",
  title: "절댓값의 합이 성분인 행렬의 같음과 부호에 따른 경우",
  ability: "reasoning",
  plan: "같은 자리의 성분으로 |x|+|y|=p, x−y=q를 세우고, x, y의 부호 넷으로 나누어 절댓값 기호를 없앤 뒤 맞는 경우만 남긴다.",
  why: "부호의 경우 넷 가운데 둘은 x−y의 값과 맞지 않아 버려야 하고, 남은 둘에서 구한 해가 그 경우의 부호를 만족시키는지 따져야 한다.",
  concepts: [3],
  pre: [ABS_EQUATION, LINEAR],
  prompt: `두 행렬 $A=\\begin{pmatrix}|x|+|y|&x-y\\end{pmatrix}$, $B=\\begin{pmatrix}@&@\\end{pmatrix}$가 서로 같도록 하는 두 실수 $x$, $y$에 대하여, 가능한 모든 $x$의 값의 곱을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "|x|+|y|=p(p는 2~12), x−y=q(0<|q|<p, p와 q는 홀짝이 같다)",
    when: "해가 둘이고 두 x가 정수이다.",
    branch: "x−y가 양수 / 음수",
    load: "경우 넷, 연립일차방정식 둘",
    each: () =>
      mix(
        span(2, 12).flatMap((p) =>
          span(1 - p, p - 1)
            .filter((q) => q && (p - q) % 2 === 0)
            .map((q) => [p, q] as [number, number]),
        ),
        "equal-abs-sum-cases",
      ),
    // x와 y의 이름을 바꾸고 부호를 함께 바꾸면 q의 부호만 바뀐다(x의 값의 곱이 같다).
    twin: (p: number, q: number) => `${p}|${Math.abs(q)}`,
    count: 4,
  },
  make(p: number, q: number) {
    need(Math.abs(q) < p && q !== 0 && (p - q) % 2 === 0, "해가 둘이 아니거나 정수가 아닙니다.");
    const [x1, y1] = [(p + q) / 2, (p - q) / 2];
    const [x2, y2] = [(q - p) / 2, -(p + q) / 2];
    const v = x1 * x2;
    return {
      branch: q > 0 ? "x−y가 양수" : "x−y가 음수",
      slots: [p, q],
      answer: `$${v}$`,
      steps: [
        `같은 자리의 성분끼리 같으므로 $|x|+|y|=${p}$, $x-y=${q}$이다. $x$, $y$의 부호에 따라 경우를 나누어 절댓값 기호를 없앤다.`,
        row(
          `$x\\geq 0$, $y\\geq 0$이면 $x+y=${p}$이고, $x-y=${q}$와 연립하면 $x=${x1}$, $y=${y1}$이다. 이것은 $x\\geq 0$, $y\\geq 0$을 만족시킨다.`,
          `$x\\geq 0$, $y\\geq 0$인 경우의 등식을 세웠으나 $x$, $y$의 값을 바르게 구하지 못했다.`,
          [`$x-y=${q}$에서 $x=y${sgn(q)}$를 $x+y=${p}$에 넣어 $2y${sgn(q)}=${p}$를 풀어도 $y=${y1}$, $x=${x1}$이다.`, x1],
          [`두 등식을 더할 때 $${q}$의 부호를 바꾸어 $2x=${p - q}$로 놓아 $x=${(p - q) / 2}$를 얻었다.`, (p - q) / 2],
          x1,
        ),
        row(
          `$x\\geq 0$, $y<0$이면 $x-y=${p}$가 되어 $x-y=${q}$와 맞지 않고, $x<0$, $y\\geq 0$이면 $-x+y=${p}$, 곧 $x-y=${-p}$가 되어 역시 맞지 않으므로 부호가 다른 경우에는 해가 없다.`,
          `부호가 다른 경우를 나누었으나 두 경우 가운데 하나만 따졌다.`,
          [
            `부호가 다르면 $|x|+|y|$는 $x-y$ 또는 $y-x$와 같으므로 $x-y$는 $${p}$ 또는 $${-p}$이어야 하는데 $${q}$는 그 어느 것도 아니다.`,
            "없음",
          ],
          [
            `$x\\geq 0$, $y<0$일 때 $|y|=y$로 두어 $x+y=${p}$로 놓아 $x=${x1}$, $y=${y1}$을 이 경우의 해로 얻었다.`,
            `x=${x1}`,
          ],
          "없음",
        ),
        row(
          `$x<0$, $y<0$이면 $-x-y=${p}$이고, $x-y=${q}$와 연립하면 $x=${x2}$, $y=${y2}$이다. 이것은 $x<0$, $y<0$을 만족시킨다. 따라서 가능한 $x$의 값은 $${x1}$, $${x2}$이고, 그 곱은 $${x1}\\times ${wrap(x2)}=${v}$이다.`,
          `$x<0$, $y<0$인 경우의 해를 구하지 못했거나, 두 값을 구했으나 곱을 바르게 구하지 못했다.`,
          [
            `$x<0$, $y<0$이면 $x+y=${-p}$이므로 $x-y=${q}$와 더해 $2x=${q - p}$, 곧 $x=${x2}$를 얻고, 곱은 $${x1}\\times ${wrap(x2)}=${v}$이다.`,
            `${v}`,
          ],
          [
            `$x<0$, $y<0$일 때 절댓값 기호를 그대로 없애 $x+y=${p}$로 놓아 $x=${x1}$을 다시 얻어 곱을 $${x1 * x1}$으로 구했다.`,
            `${x1 * x1}`,
          ],
          `${v}`,
        ),
        `따라서 가능한 모든 $x$의 값의 곱은 $${v}$이다.`,
      ],
    };
  },
  check([p, q]) {
    const [P, Q] = [int(E(p)), int(E(q))];
    // 부호 넷마다 sx·x+sy·y=P, x−y=Q를 풀고, 그 부호를 만족시키는 해만 남긴다.
    const xs: number[] = [];
    for (const sx of [1, -1])
      for (const sy of [1, -1]) {
        const det = -sx - sy;
        if (det === 0) {
          // 두 식이 나란하다: 같은 식이면 해가 끝없이 많다.
          need(!(sx === 1 ? Q === P : Q === -P), "해가 끝없이 많습니다.");
          continue;
        }
        const x = (-P - sy * Q) / det;
        const y = x - Q;
        if ((sx > 0 ? x >= 0 : x < 0) && (sy > 0 ? y >= 0 : y < 0)) xs.push(x);
      }
    need(xs.length === 2, "해가 둘이 아닙니다.");
    const [a, b] = xs.sort((u, w) => w - u);
    need(Number.isInteger(a) && Number.isInteger(b), "해가 정수가 아닙니다.");
    return { answer: a * b, facts: [[eq("x", a)], [-P], [eq("x", b), a * b]] };
  },
});

/** 발문의 수 하나를 바꾸어도 답이 그대로인 조건은 고르지 않는다(`steady`를 제 `test`에 잇는다). */
const firm = (s: HighSpec): HighSpec => {
  const moved = steady(s);
  const lone = s.format === "객관식" ? signPair(s) : (): string | false => false;
  const test = s.more!.test;
  return {
    ...s,
    more: { ...s.more!, test: (...a: never[]) => test?.(...a) || lone(...a) || moved(...a) },
  };
};

export const x401Extra: readonly HighSpec[] = [
  positiveEntriesCount,
  remainderEntriesSum,
  equalCommonRoot,
  tournamentWins,
  distanceMatrixCases,
  entryDifferenceCount,
  positiveCountParameter,
  equalAbsSumCases,
].map(firm);
