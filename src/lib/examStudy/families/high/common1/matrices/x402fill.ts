/**
 * HC10402 행렬의 덧셈, 뺄셈, 실수배 — 마지막 채우기(2026-12-25, 총괄 msg_00677f2d72dd · 원장님 «부족한 단원은 최대한 채워 놓고 마무리»).
 *
 * 공개 · 확장 유형과 결정적인 판단이 다른 것만 둔다. 차시의 맨 뒤에 붙인다.
 * - 기본 서술 bracket-expand-fix: 괄호가 있는 식을 정리하다 한 잘못을 학생의 행렬에서 거꾸로 가리고 바르게 계산한다(틀린 풀이 고치기).
 *   simplify-then-compute(바르게 정리해 계산)와 달리, 세 가지 잘못 가운데 학생의 값을 내는 것을 골라야 한다.
 * 행렬의 곱셈 · 단위행렬 · 거듭제곱은 쓰지 않는다. 검산은 성분을 직접 계산한다.
 */
import { int, need, res } from "../../check";
import { fitJosa as J, spec, type HighSpec } from "../../spec";
import { span } from "../grid";
import { readM } from "./check";
import { row } from "./kit";
import { LINEAR } from "./names";
import { digits } from "./xkit";

type M2 = readonly [readonly [number, number], readonly [number, number]];
const mT = (x: M2) =>
  `\\begin{pmatrix}${x[0][0]}&${x[0][1]}\\\\${x[1][0]}&${x[1][1]}\\end{pmatrix}`;
const flat = (x: M2) => [x[0][0], x[0][1], x[1][0], x[1][1]];
const comb = (a: number, A: M2, b: number, B: M2): M2 => [
  [a * A[0][0] + b * B[0][0], a * A[0][1] + b * B[0][1]],
  [a * A[1][0] + b * B[1][0], a * A[1][1] + b * B[1][1]],
];
const tot = (x: M2) => flat(x).reduce((s, v) => s + v, 0);
const w = (k: number) => (k < 0 ? `(${k})` : `${k}`);
/** A+qB 의 글: q 가 1 이면 +B, −1 이면 −B */
const inner = (q: number) =>
  `A${q < 0 ? "-" : "+"}${Math.abs(q) === 1 ? "" : Math.abs(q)}B`;
/** αA+βB 의 글(α, β 는 0 · ±1 이 아니다) */
const combT = (a: number, b: number) => `${a}A${b < 0 ? "" : "+"}${b}B`;
const BX = /^(\d)\(A([+-])(\d?)B\)-(\d)\(A([+-])(\d?)B\)$/;

const FIX_NAME = ["뒤 괄호의 부호", "실수배를 앞 항에만", "뺄셈을 덧셈으로"];
/** 기준 1 의 다른 풀이 · 흔한 오류에 쓰는 이름(끝이 «잘못»이라 뒤의 조사가 정해진다) */
const FIX_TEXT = [
  "뒤 괄호의 $B$의 항의 부호를 바꾸지 않은 잘못",
  "괄호 앞의 수를 $A$에만 곱한 잘못",
  "괄호 사이의 뺄셈을 덧셈으로 본 잘못",
];
function fixCoef(p: number, q: number, r: number, s: number, err: number) {
  return [
    [p - r, p * q + r * s],
    [p - r, q - s],
    [p + r, p * q + r * s],
  ][err];
}
/** 항 하나의 글: 계수가 ±1 이면 수를 쓰지 않는다. first 면 앞의 + 를 쓰지 않는다. */
const term = (k: number, x: string, first = false) =>
  `${k < 0 ? "-" : first ? "" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${x}`;
/**
 * 두 괄호를 푼 네 항 [앞 A, 앞 B, 뒤 A, 뒤 B]. err 가 없으면 바르게 푼 것, 있으면 그 잘못대로 푼 것이다.
 * 0 뒤 괄호의 B 항의 부호를 안 바꿈 · 1 괄호 앞의 수를 A 에만 곱함 · 2 뒤 괄호를 더함
 */
function expanded(p: number, q: number, r: number, s: number, err?: number) {
  return [
    [p, p * q, -r, -r * s],
    [p, p * q, -r, r * s],
    [p, q, -r, -s],
    [p, p * q, r, r * s],
  ][err === undefined ? 0 : err + 1];
}
const expT = (t: readonly number[]) =>
  `${term(t[0], "A", true)}${term(t[1], "B")}${term(t[2], "A")}${term(t[3], "B")}`;
/** 학생이 푼 식에서 바른 식과 다른 괄호를 보이고 잘못을 밝히는 글 */
function fixDesc(p: number, q: number, r: number, s: number, err: number) {
  const [ok, bad] = [expanded(p, q, r, s), expanded(p, q, r, s, err)];
  const back = (t: readonly number[]) =>
    `${term(t[2], "A", true)}${term(t[3], "B")}`;
  const front = (t: readonly number[]) =>
    `${term(t[0], "A", true)}${term(t[1], "B")}`;
  const B = `$-${r}(${inner(s)})$`;
  return [
    `학생은 ${B}를 $${back(bad)}$로 풀었으나 바르게 풀면 $${back(ok)}$이다. 곧 $B$의 항에 $-${r}$을 곱하면서 부호를 바꾸지 않았다.`,
    `학생은 $${p}(${inner(q)})$와 ${B}를 $${front(bad)}$, $${back(bad)}$로 풀었으나 바르게 풀면 $${front(ok)}$, $${back(ok)}$이다. 곧 괄호 앞의 수를 $A$에만 곱하고 $B$의 항에는 곱하지 않았다.`,
    `학생은 ${B}를 $${back(bad)}$로 풀었으나 바르게 풀면 $${back(ok)}$이다. 곧 두 괄호 사이의 뺄셈을 덧셈으로 보아 뒤 괄호를 더하였다.`,
  ][err];
}
/** 성분을 계산할 때 부호를 거꾸로 하기 쉬운 자리: dB 의 성분이 음수인 첫 자리(없으면 (2, 2) 성분) */
const slipAt = (d: number, fb: readonly number[]) => {
  const k = fb.findIndex((b) => d * b < 0);
  return k < 0 ? 3 : k;
};

const bracketExpandFix = spec({
  key: "bracket-expand-fix",
  format: "서술형",
  difficulty: "기본",
  title: "괄호가 있는 행렬의 식을 정리하다 한 잘못을 찾아 고치기",
  ability: "understanding",
  plan: "식을 A, B 에 대하여 바르게 정리한 계수와 학생의 행렬이 나타내는 계수를 견주어 잘못을 찾고, 바른 계수로 성분을 계산한다.",
  why: "행렬의 실수배는 괄호 안의 모든 항에 곱해지고 괄호 앞의 뺄셈은 모든 항의 부호를 바꾸므로, 학생의 값이 어느 규칙을 어긴 것인지 계수로 가려야 한다.",
  concepts: [1, 2],
  pre: [LINEAR],
  // 학생이 괄호를 푼 식을 발문에 보인다(검토 2026-12-25: 결과 행렬만으로는 잘못이 하나로 정해지지 않는 문항이 있었다).
  // 검산은 그 식이 세 가지 잘못 가운데 꼭 하나와 맞고, 학생의 행렬이 그 식으로 계산한 것인지 본다 — 둘째 · 넷째 자리를 바꾸면 멈춘다.
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 어떤 학생이 괄호를 풀어 $@$로 놓고 계산하여 $@$를 얻었다. 이 계산에서 잘못된 점을 쓰고, 행렬 $@$의 모든 성분의 합을 바르게 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "괄호 앞의 수 2~4(서로 다름), 괄호 안 B 의 계수 ±1~3, A, B 의 성분 ±1~4(0 은 쓰지 않는다), 학생의 잘못 셋 가운데 하나",
    when: "세 가지 잘못의 행렬이 서로 다르고 바른 행렬과도 다르며, 학생의 모든 성분의 합이 정답과 다르다. 바른 계수와 잘못된 계수에 0 · ±1 이 없다. 성분과 합을 구할 때의 흔한 실수도 정답과 다르다.",
    branch: FIX_NAME.join(" / "),
    load: "계수 둘을 정리하고 성분 넷을 계산",
    each: () =>
      span(0, 7999).map((t) => {
        const d = digits("bracket-expand-fix", t, 13, 8);
        const sg = [-3, -2, -1, 1, 2, 3];
        const e = [-4, -3, -2, -1, 1, 2, 3, 4];
        return [
          (d[0] % 3) + 2,
          sg[d[1] % 6],
          (d[2] % 3) + 2,
          sg[d[3] % 6],
          d[4] % 3,
          ...span(5, 12).map((k) => e[d[k]]),
        ] as number[];
      }),
    test: (...a: number[]) => {
      const [p, q, r, s, err] = a;
      if (p === r) return "괄호 앞의 수가 같음";
      const A: M2 = [
        [a[5], a[6]],
        [a[7], a[8]],
      ];
      const B: M2 = [
        [a[9], a[10]],
        [a[11], a[12]],
      ];
      const [c, d] = [p - r, p * q - r * s];
      const cs = [0, 1, 2].map((e) => fixCoef(p, q, r, s, e));
      if (
        [[c, d], ...cs].some(
          ([x, y]) => [0, 1, -1].includes(x) || [0, 1, -1].includes(y),
        )
      )
        return "계수에 0 · ±1";
      const R = comb(c, A, d, B);
      const W = cs.map(([x, y]) => comb(x, A, y, B));
      const keys = [R, ...W].map((m) => flat(m).join(","));
      if (new Set(keys).size < 4) return "잘못의 행렬이 같음";
      if (flat(R).includes(0) || flat(W[err]).includes(0)) return "0인 성분";
      const v = tot(R);
      if (v === 0 || Math.abs(v) > 120) return "답의 크기";
      if (tot(W[err]) === v) return "학생의 합이 정답과 같음";
      if (
        [
          ...flat(A),
          ...flat(B),
          ...flat(W[err]),
          ...expanded(p, q, r, s, err),
          p,
          r,
          Math.abs(q),
          Math.abs(s),
        ].some((u) => Math.abs(u) === Math.abs(v))
      )
        return "발문에 답";
      return false;
    },
    // A 와 B 의 부호를 함께 바꾸거나 행과 열을 함께 맞바꾼 것은 같은 문항이다. 잘못 · 식이 셈의 짜임을 정한다.
    twin: (...a: number[]) => `${a[4]}|${a.slice(0, 4).join(",")}`,
    count: 9,
  },
  make: (...a: number[]) => {
    const [p, q, r, s, err] = a;
    const A: M2 = [
      [a[5], a[6]],
      [a[7], a[8]],
    ];
    const B: M2 = [
      [a[9], a[10]],
      [a[11], a[12]],
    ];
    const [c, d] = [p - r, p * q - r * s];
    const [al, be] = fixCoef(p, q, r, s, err);
    const R = comb(c, A, d, B);
    const W = comb(al, A, be, B);
    const v = tot(R);
    const expr = `${p}(${inner(q)})-${r}(${inner(s)})`;
    const NAME = ["(1, 1)", "(1, 2)", "(2, 1)", "(2, 2)"];
    const fa = flat(A);
    const fb = flat(B);
    const entries = span(0, 3).map(
      (k) =>
        `$${NAME[k]}$ 성분은 $${w(c)}\\times ${w(fa[k])}+${w(d)}\\times ${w(fb[k])}=${flat(R)[k]}$`,
    );
    const sumT = flat(R)
      .map((u, i) => (i && u < 0 ? `(${u})` : `${u}`))
      .join("+");
    const ps = p * q;
    const rs = r * s;
    const fw = flat(W);
    const fr = flat(R);
    // 학생의 행렬이 바른 값과 다른 첫 성분(같은 성분은 잘못의 증거가 되지 못한다 — 검토 2026-12-25)
    const k = fw.findIndex((u, i) => u !== fr[i]);
    // 성분을 계산할 때의 흔한 실수: dB 의 성분이 음수인 자리에서 부호를 거꾸로 함
    const at = slipAt(d, fb);
    const slipped = fr.map((u, i) => (i === at ? c * fa[i] - d * fb[i] : u));
    // 합을 구할 때의 흔한 실수: 음수인 성분을 양수로 더함(음수가 없으면 (2, 2) 성분을 빠뜨림)
    const neg = fr.some((u) => u < 0);
    const sumSlip = neg ? fr.reduce((t, u) => t + Math.abs(u), 0) : v - fr[3];
    return {
      branch: FIX_NAME[err],
      slots: [
        mT(A),
        mT(B),
        `${expr}=${expT(expanded(p, q, r, s, err))}`,
        mT(W),
        expr,
      ],
      answer: `$${v}$`,
      steps: [
        J(
          `$${expr}$의 각 괄호를 풀어 $A$, $B$에 대하여 정리한 뒤 성분을 계산한다.`,
        ),
        row(
          J(
            `${fixDesc(p, q, r, s, err)} 학생의 식은 $${combT(al, be)}$로 정리되므로 학생의 $${NAME[k]}$ 성분은 $${w(al)}\\times ${w(fa[k])}+${w(be)}\\times ${w(fb[k])}=${fw[k]}$이고, 바른 값 $${fr[k]}$와 다르다.`,
          ),
          `학생의 계산이 틀렸다고만 쓰고 어느 규칙을 어겼는지 밝히지 못했다.`,
          [
            J(
              `바른 행렬을 먼저 구해 학생의 행렬과 성분마다 견주고, 학생이 푼 식에서 바르게 푼 식과 다른 항을 찾아 ${FIX_TEXT[err]}을 밝혀도 된다.`,
            ),
            FIX_NAME[err],
          ],
          [
            J(
              `학생이 푼 식의 다른 항을 잘못 읽어, 학생의 잘못을 ${FIX_TEXT[(err + 1) % 3]}으로 보았다.`,
            ),
            FIX_NAME[(err + 1) % 3],
          ],
          FIX_NAME[err],
        ),
        row(
          J(
            `바르게 정리하면 $${expr}=${p}A${ps < 0 ? "" : "+"}${ps}B-${r}A${rs < 0 ? "+" : "-"}${Math.abs(rs)}B$이므로 $A$의 계수는 $${p}-${r}=${c}$, $B$의 계수는 $${ps}${rs < 0 ? "+" : "-"}${Math.abs(rs)}=${d}$이다.`,
          ),
          `괄호는 풀었으나 $A$, $B$의 계수 가운데 하나를 잘못 모았다.`,
          [
            J(`$${p}A-${r}A$와 $B$의 항을 따로 모아도 $${combT(c, d)}$이다.`),
            `${c};${d}`,
          ],
          [J(`학생처럼 $${combT(al, be)}$로 정리하였다.`), `${al};${be}`],
          `${c};${d}`,
        ),
        row(
          J(`$${combT(c, d)}$의 ${entries.join(", ")}이다.`),
          `성분 넷 가운데 일부만 바르게 계산하였다.`,
          [
            J(`$${c}A$와 $${d}B$를 따로 구해 더해도 같은 행렬 $${mT(R)}$이다.`),
            fr.join(";"),
          ],
          [
            J(
              `$${NAME[at]}$ 성분에서 $${w(d)}\\times ${w(fb[at])}$의 부호를 거꾸로 하여 $${w(c)}\\times ${w(fa[at])}-${w(d)}\\times ${w(fb[at])}=${slipped[at]}$로 계산하였다.`,
            ),
            slipped.join(";"),
          ],
          fr.join(";"),
        ),
        row(
          J(`모든 성분의 합은 $${sumT}=${v}$이다.`),
          `성분을 구했으나 합을 마치지 못했다.`,
          [
            J(
              `$A$, $B$의 모든 성분의 합 $${tot(A)}$, $${tot(B)}$를 써서 $${w(c)}\\times ${w(tot(A))}+${w(d)}\\times ${w(tot(B))}=${v}$로 구해도 된다.`,
            ),
            v,
          ],
          [
            neg
              ? J(
                  `음수인 성분의 부호를 빼고 더하여 $${fr.map((u) => Math.abs(u)).join("+")}=${sumSlip}$로 구했다.`,
                )
              : J(
                  `$(2, 2)$ 성분을 빠뜨리고 더하여 $${fr.slice(0, 3).join("+")}=${sumSlip}$로 구했다.`,
                ),
            sumSlip,
          ],
          v,
        ),
        J(`따라서 바르게 계산한 행렬의 모든 성분의 합은 $${v}$이다.`),
      ],
    };
  },
  check([a, b, said, x, e]) {
    const [A, B, Wm] = [a, b, x].map((t) =>
      readM(String(t)).map((r) => r.map((u) => int(u))),
    );
    need(
      A.length === 2 && B.length === 2 && Wm.length === 2,
      "행렬을 읽지 못했습니다.",
    );
    const g = BX.exec(String(e));
    need(!!g, "식을 읽지 못했습니다.");
    const [p, r] = [Number(g![1]), Number(g![4])];
    const q = (g![2] === "-" ? -1 : 1) * (g![3] ? Number(g![3]) : 1);
    const s = (g![5] === "-" ? -1 : 1) * (g![6] ? Number(g![6]) : 1);
    // 학생이 푼 식: 왼쪽은 묻는 식과 같고, 오른쪽의 네 항을 읽는다.
    const [left, right] = String(said).split("=");
    need(
      left === String(e) && right !== undefined,
      "학생이 푼 식을 읽지 못했습니다.",
    );
    const terms = [...right.matchAll(/([+-]?)(\d*)([AB])/g)];
    need(
      terms.map((t) => t[0]).join("") === right && terms.length === 4,
      "학생이 푼 식의 항을 읽지 못했습니다.",
    );
    const t = terms.map(
      (m) => (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1),
    );
    need(
      terms[0][3] === "A" &&
        terms[1][3] === "B" &&
        terms[2][3] === "A" &&
        terms[3][3] === "B",
      "학생이 푼 식의 항의 차례가 다릅니다.",
    );
    // 괄호를 바르게 푼 네 항과 다른 것이 어느 괄호의 어느 항인지로 잘못을 가린다. 세 가지 잘못 가운데 꼭 하나여야 한다.
    const fits = [
      t[0] === p && t[1] === p * q && t[2] === -r && t[3] === r * s, // 뒤 괄호의 B 항 부호
      t[0] === p && t[1] === q && t[2] === -r && t[3] === -s, // 괄호 앞의 수를 A 에만
      t[0] === p && t[1] === p * q && t[2] === r && t[3] === r * s, // 뒤 괄호를 더함
    ].filter(Boolean).length;
    need(fits === 1, "학생의 잘못이 하나로 정해지지 않습니다.");
    // 학생의 행렬은 그 식대로 계산한 것이어야 한다.
    const W = [0, 1].flatMap((i) =>
      [0, 1].map((j) => (t[0] + t[2]) * A[i][j] + (t[1] + t[3]) * B[i][j]),
    );
    need(
      W.join(",") === Wm.flat().join(","),
      "학생의 행렬이 학생의 식과 맞지 않습니다.",
    );
    // 괄호를 정리하지 않고 성분마다 p(a+qb) − r(a+sb) 를 직접 계산한다.
    const R = [0, 1].flatMap((i) =>
      [0, 1].map(
        (j) => p * (A[i][j] + q * B[i][j]) - r * (A[i][j] + s * B[i][j]),
      ),
    );
    const k = W.findIndex((u, i) => u !== R[i]);
    need(k >= 0, "학생의 행렬이 바른 행렬과 같습니다.");
    const v = R.reduce((t, u) => t + u, 0);
    return res(v, [W[k]], [p - r, p * q - r * s], R, [v]);
  },
});

export const x402Fill: readonly HighSpec[] = [bracketExpandFix];
