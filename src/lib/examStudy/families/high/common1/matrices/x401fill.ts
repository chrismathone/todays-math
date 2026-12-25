/**
 * HC10401 행렬 — 마지막 채우기(2026-12-25, 총괄 msg_00677f2d72dd · 원장님 «부족한 단원은 최대한 채워 놓고 마무리»).
 *
 * 앞 담당이 남긴 칸(심화상 서술의 대칭 행렬 · 응용과 심화하 서술의 실생활 표)부터 채운다. 공개 · 확장 유형과 결정적인 판단이 다른 것만 둔다.
 * 이 차시는 객관식의 정답 번호 수를 차시 전체가 나누어 쓰므로(x401cells.ts 머리말) 객관식은 두지 않고, 차시의 맨 뒤에 붙인다.
 * 행렬의 연산(덧셈 · 실수배 · 곱셈)은 쓰지 않는다. 검산은 모두 성분을 직접 늘어놓아 센다.
 */
import { E, eq, int, need, res } from "../../check";
import { fitJosa as J, spec, type HighSpec } from "../../spec";
import { span } from "../grid";
import { row } from "./kit";
import { SUM_RULE } from "./names";
import { digits } from "./xkit";

/* ── 심화상 서술형: 대칭인 행렬의 행의 합과 대각선 성분의 합 ───────────────── */

/** 성분이 모두 least 이상의 정수이고 a_ij=a_ji 인 3×3 행렬 가운데 행의 합이 r, 대각선 성분의 합이 T 인 것을 모두 늘어놓아 센다. */
function symCount(r: readonly number[], T: number, least = 1) {
  let N = 0;
  const top = Math.max(...r);
  for (let x = least; x <= top; x++)
    for (let y = least; y <= top; y++)
      for (let z = least; z <= top; z++) {
        const d = [r[0] - x - y, r[1] - x - z, r[2] - y - z];
        if (d.every((v) => v >= least) && d[0] + d[1] + d[2] === T) N++;
      }
  return N;
}
/** x+y+z=S 이고 x ≥ lx, y ≥ ly, z ≥ lz 인 정수의 순서쌍의 개수(x 의 값마다 y 를 센 합). */
function boundedCount(S: number, lo: readonly number[]) {
  const M = S - lo[0] - lo[1] - lo[2] + 1;
  return M > 0 ? (M * (M + 1)) / 2 : 0;
}
function symParts(r1: number, r2: number, r3: number, T: number, l = 1) {
  const R = r1 + r2 + r3;
  const S = (R - T) / 2;
  // a11 = r1 − S + z, a22 = r2 − S + y, a33 = r3 − S + x 이므로 대각선 성분 ≥ l 이 z, y, x 의 아래끝이 된다.
  const raw = [S - r3 + l, S - r2 + l, S - r1 + l]; // x, y, z 의 아래끝(대각선 조건에서)
  const lo = raw.map((b) => Math.max(l, b));
  const M = S - lo[0] - lo[1] - lo[2] + 1;
  return { R, S, raw, lo, M, v: boundedCount(S, lo) };
}
const SYM_NAME = [
  "대각선 조건 하나가 아래끝을 올림",
  "대각선 조건 둘이 아래끝을 올림",
  "성분이 0 이상의 정수",
];
const SYM_WORD = ["자연수", "$0$ 이상의 정수"];

const symmetricRowSumCount = spec({
  key: "symmetric-row-sum-count",
  format: "서술형",
  difficulty: "심화상",
  title: "대칭인 행렬의 행의 합과 대각선 성분의 합으로 정한 행렬의 개수",
  ability: "problem_solving",
  plan: "a_ij=a_ji 로 서로 다른 성분을 x, y, z 로 줄이고, 세 행의 합을 더한 식과 대각선 성분의 합에서 x+y+z 를 구한다. 대각선 성분이 자연수라는 조건을 마주 보는 성분의 아래끝으로 바꾸어 x 의 값마다 센다.",
  why: "a_ij=a_ji 라 행의 합을 더하면 x, y, z 가 두 번씩 들어가고, a11=r1−(x+y) 가 x+y+z 를 거쳐 z 의 아래끝이 되므로 세 조건을 엮어야 센다.",
  concepts: [1, 2],
  pre: [SUM_RULE],
  prompt: SYM_WORD.map(
    (word) =>
      `$3\\times 3$ 행렬 $A$의 성분은 모두 ${word}이고, 모든 $i$, $j$에 대하여 $a_{ij}=a_{ji}$이다. 행렬 $A$의 제$1$행, 제$2$행, 제$3$행의 모든 성분의 합이 각각 $@$, $@$, $@$이고 $a_{11}+a_{22}+a_{33}=@$일 때, 행렬 $A$의 개수를 구하는 과정을 서술하시오. (단, $a_{ij}$는 행렬 $A$의 $(i, j)$ 성분이다.)`,
  ),
  args: [],
  more: {
    domain:
      "성분은 자연수 또는 0 이상의 정수, 행의 합 4~15, 대각선 성분의 합 3~14, 행의 합의 총합과 대각선 성분의 합의 차가 짝수",
    when: "대각선 성분이 자연수라는 조건이 아래끝을 하나 또는 둘 올리고(셋 다 올리면 답이 대각선 성분의 합만으로 정해진다), 그 조건을 빼거나 0 이상으로 읽거나 x+y+z 를 잘못 구한 셈이 정답과 다르다.",
    branch: SYM_NAME.join(" / "),
    load: "아래끝 셋을 구하고 x 의 값마다 y 의 개수를 더하는 합(여덟 항 이하)",
    each: () =>
      span(0, 5999).map((t) => {
        const d = digits("symmetric-row-sum-count", t, 5, 12);
        return [
          d[0] + 4,
          d[1] + 4,
          d[2] + 4,
          d[3] + 3,
          d[4] % 3 === 0 ? 1 : 0,
        ] as [number, number, number, number, number];
      }),
    test: (r1: number, r2: number, r3: number, T: number, form: number) => {
      const l = form ? 0 : 1;
      const { R, S, raw, M, v } = symParts(r1, r2, r3, T, l);
      if ((R - T) % 2) return "x+y+z 가 정수가 아님";
      if (S < 3 * l + 1) return "비대각선 성분을 놓을 수 없음";
      const nb = raw.filter((b) => b > l).length;
      if (nb < 1 || nb > 2)
        return nb ? "대각선 조건이 모두 걸림" : "대각선 조건이 걸리지 않음";
      if (M < 2 || M > 8) return "개수의 크기";
      if (symCount([r1, r2, r3], T, l) !== v) return "늘어놓아 센 값과 다름";
      const slips = [
        boundedCount(S, [l, l, l]), // 대각선 성분의 조건을 뺌
        boundedCount(
          S,
          raw.map((b) => Math.max(l, b + (l ? -1 : 1))),
        ), // 대각선 성분의 아래끝을 0 과 1 사이에서 헷갈림
        boundedCount(S, raw), // x, y, z 의 아래끝 l 을 잊음
        boundedCount(
          R - T,
          [R - T - r3 + l, R - T - r2 + l, R - T - r1 + l].map((b) =>
            Math.max(l, b),
          ),
        ), // x+y+z=R−T
      ];
      if (slips.includes(v)) return "잘못 센 답이 정답과 같다";
      if ([r1, r2, r3, T, 3].includes(v)) return "발문에 답";
      return false;
    },
    // 행의 번호를 바꾸어도(대칭인 행렬의 행과 열을 함께 바꿈) 같은 문항이다. 걸리는 조건의 수와 x 의 값의 개수가 셈을 정한다.
    twin: (r1: number, r2: number, r3: number, T: number, form: number) => {
      const l = form ? 0 : 1;
      const { raw, M } = symParts(r1, r2, r3, T, l);
      return `${form}|${raw.filter((b) => b > l).length}|${M}`;
    },
    count: 10,
  },
  make(r1: number, r2: number, r3: number, T: number, form: number) {
    const l = form ? 0 : 1;
    const word = SYM_WORD[form];
    const { R, S, raw, lo, M, v } = symParts(r1, r2, r3, T, l);
    const nb = raw.filter((b) => b > l).length;
    const name = ["x", "y", "z"];
    const diag = ["a_{33}", "a_{22}", "a_{11}"];
    const rr = [r3, r2, r1];
    const bound = (k: number) =>
      `${diag[k]}=${rr[k]}-${S}+${name[k]}\\ge ${l}$에서 $${name[k]}\\ge ${S}-${rr[k]}${l ? "+1" : ""}=${raw[k]}`;
    const terms = span(0, M - 1)
      .map((k) => M - k)
      .join("+");
    const wrongNo = boundedCount(S, [l, l, l]);
    const firstY = S - lo[0] - lo[2]; // x 가 가장 작을 때 y 의 위끝
    return {
      branch: SYM_NAME[form ? 2 : nb - 1],
      form,
      slots: [r1, r2, r3, T],
      answer: `$${v}$`,
      steps: [
        J(
          `$a_{12}=a_{21}=x$, $a_{13}=a_{31}=y$, $a_{23}=a_{32}=z$로 놓으면 행의 합에서 $a_{11}+x+y=${r1}$, $a_{22}+x+z=${r2}$, $a_{33}+y+z=${r3}$이다.`,
        ),
        row(
          J(
            `세 식을 더하면 $x$, $y$, $z$가 두 번씩 들어가므로 $(a_{11}+a_{22}+a_{33})+2(x+y+z)=${R}$이고, $${T}+2(x+y+z)=${R}$에서 $x+y+z=${S}$이다.`,
          ),
          `세 식을 더했으나 $x$, $y$, $z$가 두 번씩 들어감을 놓쳤다.`,
          [
            J(
              `$a_{11}=${r1}-x-y$ 등을 대각선 성분의 합에 넣어 $${R}-2(x+y+z)=${T}$로 풀어도 $x+y+z=${S}$이다.`,
            ),
            S,
          ],
          [
            J(
              `$x$, $y$, $z$가 한 번씩 들어간다고 보아 $x+y+z=${R - T}$로 두었다.`,
            ),
            R - T,
          ],
          S,
        ),
        row(
          J(
            `$a_{11}=${r1}-(x+y)=${r1}-${S}+z$이므로 대각선 성분이 ${word}라는 조건은 마주 보는 성분의 아래끝이 된다. $${span(
              0,
              2,
            )
              .map((k) => bound(2 - k))
              .join(
                "$, $",
              )}$이고, $x$, $y$, $z$도 ${word}이므로 $x\\ge ${lo[0]}$, $y\\ge ${lo[1]}$, $z\\ge ${lo[2]}$이다.`,
          ),
          `대각선 성분이 ${word}라는 조건 가운데 일부만 $x$, $y$, $z$의 범위로 바꾸었다.`,
          [
            J(
              `$a_{11}=${r1}-x-y\\ge ${l}$에서 $x+y\\le ${r1 - l}$을 얻고 $x+y=${S}-z$를 넣어 $z$의 범위를 구해도 같다.`,
            ),
            lo.join(";"),
          ],
          [
            J(
              `대각선 성분의 조건을 빼고 $x$, $y$, $z$가 ${word}라는 것만 썼다.`,
            ),
            `${l};${l};${l}`,
          ],
          lo.join(";"),
        ),
        row(
          J(
            `$x+y+z=${S}$에서 $x=${lo[0]}$이면 $y$는 $${lo[1]}$부터 $${firstY}$까지 $${M}$개이고, $x$가 $1$씩 커질 때마다 $y$의 개수가 $1$씩 줄어든다. 합의 법칙에 의해 구하는 개수는 $${terms}=${v}$이다.`,
          ),
          `$x$의 값마다 나누었으나 $y$의 개수를 모두 더하지 못했다.`,
          [J(`$y$의 값마다 $x$의 개수를 세어 더해도 $${terms}=${v}$이다.`), v],
          [J(`대각선 성분의 조건 없이 세어 $${wrongNo}$로 구했다.`), wrongNo],
          v,
        ),
        J(
          `이때 $z=${S}-x-y$와 대각선 성분이 하나로 정해지므로, 행렬 $A$의 개수는 $${v}$이다.`,
        ),
      ],
    };
  },
  check([a, b, c, t], form) {
    const [r1, r2, r3, T] = [a, b, c, t].map((s) => int(E(String(s))));
    need(
      [r1, r2, r3, T].every((s) => s >= 1 && s <= 30),
      "합을 읽지 못했습니다.",
    );
    need(form === 0 || form === 1, "성분의 조건을 읽지 못했습니다.");
    const l = form ? 0 : 1;
    // 대칭인 성분 셋을 모두 늘어놓아 대각선 성분이 l 이상이고 그 합이 T 인 것을 센다.
    const v = symCount([r1, r2, r3], T, l);
    const S = (r1 + r2 + r3 - T) / 2;
    return res(v, [S], [S - r3 + l, S - r2 + l, S - r1 + l], [v]);
  },
});

/* ── 응용 서술형: 일직선 위 정류장 사이의 거리를 나타낸 행렬과 행의 합(실생활) ───────── */

/**
 * a_ij = PiPj 인 4×4 행렬에서 이웃한 정류장 사이를 x, y, z 라 하면 행의 합은 3x+2y+z, x+2y+z, x+2y+z, x+2y+3z 이다.
 * 결정적인 판단은 거리를 이웃한 간격의 합으로 읽어 행의 합을 세우고, 제1행 − 제2행 = 2x 처럼 빼서 간격을 구하는 것이다.
 * 모든 성분의 합을 물으면 제2행과 제3행의 합이 늘 같다는 것을 보아야 한다. tournament-wins(a_ij+a_ji=n)와 판단이 다르다.
 * 묻는 값은 주어진 세 행의 합이 모두 있어야 나온다(검토 2026-12-25: a14 는 제1행과 제4행의 합만으로 나와 a13 으로 바꾸었다).
 * x, y, z 를 따로 구하지 않는 풀이(제1행과 제4행의 합을 더해 x+y+z 를 얻는 길)도 만점이 되게, 묻는 값을 구하는 기준은 하나다.
 */
const STOP_ASK = [
  "$a_{13}$의 값",
  "$a_{23}$의 값",
  "행렬 $A$의 모든 성분의 합",
];
const STOP_NAME = ["한 정류장을 건너뛴 거리", "가운데 간격", "모든 성분의 합"];
const stopRows = (x: number, y: number, z: number) => [
  3 * x + 2 * y + z,
  x + 2 * y + z,
  x + 2 * y + z,
  x + 2 * y + 3 * z,
];
function stopAsk(x: number, y: number, z: number, form: number) {
  return [x + y, y, 2 * (3 * x + 4 * y + 3 * z)][form];
}
/** 묻는 값을 구할 때의 흔한 실수: x+2y+z 에서 2 로 나누지 않아 y=sm−x−z 로 둠(a13 · a23), 주어진 세 행의 합만 더함(모든 성분의 합). */
function stopSlip(x: number, y: number, z: number, m: number, form: number) {
  const s = stopRows(x, y, z);
  const [s1, sm, s4] = [s[0], s[m - 1], s[3]];
  return [x + (sm - x - z), sm - x - z, s1 + sm + s4][form];
}
const stopDistanceRows = spec({
  key: "stop-distance-rows",
  format: "서술형",
  difficulty: "응용",
  title: "일직선 위 정류장 사이의 거리를 나타낸 행렬과 행의 합",
  ability: "problem_solving",
  plan: "이웃한 정류장 사이를 x, y, z 로 놓아 성분을 간격의 합으로 나타내고 세 행의 합을 세운다. 두 행의 합을 빼거나 더해서 묻는 값을 구한다.",
  why: "a_ij 가 두 정류장 사이의 거리라는 뜻을 이웃한 간격의 합으로 읽어야 행의 합이 식이 되고, 제1행과 가운데 행을 빼면 x 만 남는다는 것을 보아야 한다.",
  concepts: [1],
  pre: [SUM_RULE],
  prompt: STOP_ASK.map(
    (ask) =>
      `일직선인 도로 위에 네 정류장 $\\mathrm{P}_1$, $\\mathrm{P}_2$, $\\mathrm{P}_3$, $\\mathrm{P}_4$가 이 차례로 있다. $4\\times 4$ 행렬 $A$의 $(i, j)$ 성분 $a_{ij}$를 두 정류장 $\\mathrm{P}_i$, $\\mathrm{P}_j$ 사이의 거리로 정하였다. 행렬 $A$의 제$1$행, 제$@$행, 제$4$행의 모든 성분의 합이 각각 $@$, $@$, $@$일 때, ${ask}을 구하는 과정을 서술하시오. (단, 거리의 단위는 $\\mathrm{km}$이다.)`,
  ),
  idle: {
    slots: [0],
    why: "제2행과 제3행의 합은 늘 x+2y+z 로 같아 어느 쪽을 주어도 답이 같다. 이것을 보는 것이 모든 성분의 합을 묻는 갈래의 판단이다.",
  },
  args: [],
  more: {
    domain:
      "이웃한 정류장 사이 1~9 km(양 끝 간격은 서로 다름), 주는 가운데 행은 제2행 또는 제3행, 묻는 것 셋",
    when: "y 를 구할 때 2 로 나누지 않거나 주어진 세 행의 합만 더하거나 a13 대신 a14 · a23 을 구한 셈이 정답과 다르고, 답이 발문의 수와 다르다.",
    branch: STOP_NAME.join(" / "),
    load: "행의 합 셋을 간격으로 나타내고 일차식을 빼거나 더해서 묻는 값을 구함",
    each: () =>
      span(0, 2999).map((t) => {
        const d = digits("stop-distance-rows", t, 5, 9);
        return [d[0] + 1, d[1] + 1, d[2] + 1, (d[3] % 2) + 2, d[4] % 3] as [
          number,
          number,
          number,
          number,
          number,
        ];
      }),
    test: (x: number, y: number, z: number, m: number, form: number) => {
      if (x === z) return "양 끝 간격이 같음";
      const s = stopRows(x, y, z);
      const v = stopAsk(x, y, z, form);
      const [s1, sm, s4] = [s[0], s[m - 1], s[3]];
      // 2 로 나누지 않은 셈 · 다른 성분을 구한 셈 · a13 을 이웃한 간격 하나(y)로 본 셈
      const slips = [
        stopSlip(x, y, z, m, form),
        ...(form === 0 ? [x + y + z, y, z + y] : form === 1 ? [x + y + z] : []),
      ];
      if (slips.includes(v)) return "잘못한 셈이 정답과 같다";
      if ([s1, sm, s4, m, 1, 4].includes(v)) return "발문에 답";
      return false;
    },
    // 정류장의 차례를 거꾸로 하면 x 와 z, 제2행과 제3행이 바뀐다 — 같은 문항이다.
    twin: (x: number, y: number, z: number, _m: number, form: number) =>
      `${form}|${[x, z].sort().join(",")}|${y}`,
    count: 9,
  },
  make(x: number, y: number, z: number, m: number, form: number) {
    const s = stopRows(x, y, z);
    const [s1, sm, s4] = [s[0], s[m - 1], s[3]];
    const v = stopAsk(x, y, z, form);
    const slip = stopSlip(x, y, z, m, form);
    const T = (s1 + s4) / 4; // x+y+z
    // 간격 셋을 빼서 구하는 길(만점 문장)의 앞부분
    const gaps = `제$1$행의 식에서 제$${m}$행의 식을 빼면 $2x=${s1}-${sm}=${s1 - sm}$, 곧 $x=${x}$이고, 제$4$행의 식에서 빼면 $2z=${s4}-${sm}=${s4 - sm}$, 곧 $z=${z}$이다. $x+2y+z=${sm}$에 넣으면 $2y=${sm}-${x}-${z}=${2 * y}$, 곧 $y=${y}$이다.`;
    // 제1행과 제4행의 합을 더하면 4(x+y+z) 가 된다(간격을 따로 구하지 않는 길)
    const four = `제$1$행과 제$4$행의 식을 더하면 $4x+4y+4z=${s1}+${s4}=${s1 + s4}$, 곧 $x+y+z=${T}$이다.`;
    const ask = [
      {
        full: `${gaps} 따라서 $a_{13}=x+y=${x}+${y}=${v}$이다.`,
        alt: `${four} 제$4$행의 식에서 제$${m}$행의 식을 빼면 $2z=${s4 - sm}$, 곧 $z=${z}$이므로 $a_{13}=x+y=${T}-${z}=${v}$이다.`,
        error: `$x=${x}$, $z=${z}$은 바르게 구했으나 $x+2y+z=${sm}$에서 $2$로 나누지 않아 $y=${sm - x - z}$로 두고 $a_{13}=${x}+${sm - x - z}=${slip}$로 구했다.`,
      },
      {
        full: `${gaps} 따라서 $a_{23}=y=${v}$이다.`,
        alt: `${four} 이것을 $x+2y+z=${sm}$에서 빼면 $a_{23}=y=${sm}-${T}=${v}$이다.`,
        error: `$x=${x}$, $z=${z}$은 바르게 구했으나 $x+2y+z=${sm}$에서 $2$로 나누지 않아 $a_{23}=y=${sm}-${x}-${z}=${slip}$로 구했다.`,
      },
      {
        full: `제$2$행과 제$3$행의 합은 모두 $x+2y+z=${sm}$로 같으므로 모든 성분의 합은 $${s1}+${sm}+${sm}+${s4}=${v}$이다.`,
        alt: `${gaps} 네 행의 합 $(3x+2y+z)+2(x+2y+z)+(x+2y+3z)=6x+8y+6z$에 넣어도 $${6 * x}+${8 * y}+${6 * z}=${v}$이다.`,
        error: `주어지지 않은 행의 합을 빼고 주어진 세 행의 합만 더해 $${s1}+${sm}+${s4}=${slip}$로 구했다.`,
      },
    ][form];
    return {
      branch: STOP_NAME[form],
      form,
      slots: [m, s1, sm, s4],
      answer: `$${v}$`,
      steps: [
        row(
          J(
            `$\\overline{\\mathrm{P}_1\\mathrm{P}_2}=x$, $\\overline{\\mathrm{P}_2\\mathrm{P}_3}=y$, $\\overline{\\mathrm{P}_3\\mathrm{P}_4}=z$로 놓으면 $a_{ii}=0$이고 $a_{ij}=a_{ji}$이며, $a_{13}=x+y$, $a_{14}=x+y+z$, $a_{24}=y+z$처럼 떨어진 두 정류장 사이의 거리는 그 사이 간격의 합이다.`,
          ),
          `이웃한 간격은 $x$, $y$, $z$로 놓았으나 떨어진 두 정류장 사이의 거리를 일부만 간격의 합으로 나타냈다.`,
          [
            J(
              `수직선 위에 $\\mathrm{P}_1$, $\\mathrm{P}_2$, $\\mathrm{P}_3$, $\\mathrm{P}_4$를 $0$, $x$, $x+y$, $x+y+z$에 놓고 좌표의 차로 $a_{ij}$를 구해도 같다.`,
            ),
            "x+y;x+y+z;y+z",
          ],
          [
            J(
              `$a_{13}$, $a_{14}$, $a_{24}$를 이웃한 간격 하나로 보아 $a_{13}=y$, $a_{14}=z$, $a_{24}=z$로 두었다.`,
            ),
            "y;z;z",
          ],
          "x+y;x+y+z;y+z",
        ),
        row(
          J(
            `제$1$행의 합은 $0+x+(x+y)+(x+y+z)=3x+2y+z=${s1}$, 제$${m}$행의 합은 $x+2y+z=${sm}$, 제$4$행의 합은 $x+2y+3z=${s4}$이다.`,
          ),
          `성분을 간격으로 나타냈으나 행의 합의 식을 일부만 세웠다.`,
          [
            J(
              `행렬 $A$를 $x$, $y$, $z$로 모두 쓴 뒤 행마다 더해도 같은 세 식이 나온다.`,
            ),
            "3x+2y+z;x+2y+z;x+2y+3z",
          ],
          [
            J(
              `제$4$행의 합을 제$1$행과 같은 꼴로 보아 $3x+2y+z=${s4}$로 두었다.`,
            ),
            "3x+2y+z;x+2y+z;3x+2y+z",
          ],
          "3x+2y+z;x+2y+z;x+2y+3z",
        ),
        form === 2
          ? J(
              `행렬 $A$의 모든 성분의 합은 제$1$행부터 제$4$행까지 네 행의 합을 모두 더한 것이다.`,
            )
          : J(
              `제$2$행의 합과 제$3$행의 합은 모두 $x+2y+z$이므로 가운데 두 행 가운데 어느 행의 합을 알아도 같은 식을 얻는다.`,
            ),
        row(
          J(ask.full),
          `묻는 값을 구하는 데 필요한 간격이나 합 가운데 일부만 구했다.`,
          [J(ask.alt), v],
          [J(ask.error), slip],
          v,
        ),
        J(`따라서 ${STOP_ASK[form]}은 $${v}$이다.`),
      ],
    };
  },
  check([mm, a, b, c], form) {
    const m = int(E(String(mm)));
    need(m === 2 || m === 3, "가운데 행을 읽지 못했습니다.");
    const [s1, sm, s4] = [a, b, c].map((t) => int(E(String(t))));
    // 간격을 모두 늘어놓아 세 행의 합이 맞는 것을 찾는다(행렬의 성분을 거리로 직접 계산).
    const hit: number[][] = [];
    for (let x = 1; x <= 60; x++)
      for (let y = 1; y <= 60; y++)
        for (let z = 1; z <= 60; z++) {
          const p = [0, x, x + y, x + y + z];
          const A = p.map((u) => p.map((w) => Math.abs(u - w)));
          const rs = A.map((r) => r.reduce((t, e) => t + e, 0));
          if (rs[0] === s1 && rs[m - 1] === sm && rs[3] === s4)
            hit.push([
              x,
              y,
              z,
              A[0][2],
              A[1][2],
              rs.reduce((t, e) => t + e, 0),
              A[0][0],
            ]);
        }
    need(hit.length === 1, "간격이 하나로 정해지지 않습니다.");
    const [, , , a13, a23, all, a11] = hit[0];
    const v = [a13, a23, all][form];
    return res(v, [eq("a_{ii}", a11)], [s1, sm, s4], [v]);
  },
});

export const x401Fill: readonly HighSpec[] = [
  symmetricRowSumCount,
  stopDistanceRows,
];
