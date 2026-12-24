/**
 * HC10211 이차방정식과 이차함수의 관계 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `q11.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x11extra.ts`에
 * 둔다. 공개한 객관식은 보기를 실제 잘못의 값으로 짓고(`split`) 정답 자리는 넷째 수 `under`가 정하므로, 늘린 문항도
 * 같은 식을 그대로 쓴다(오답 설명의 값은 공개한 판과 같은 식에서 나온다).
 *
 * - «같은 수» 열쇠: 유형마다 x를 -x로 바꾼 것(그래프를 y축에 대해 뒤집은 것), 이차항의 계수만 배로 늘린 것(답이 그
 *   배가 되거나 그대로인 것), 답에 들어가지 않는 수(그림만 바꾸는 직선 등)만 다른 것을 같은 문항으로 본다.
 * - 정답 자리의 씨앗(`under`)은 열쇠에 넣지 않는다(같은 문제의 보기 차례만 다른 문항을 막는다).
 *
 * 늘리지 않는 유형과 까닭:
 * - judge-position-statements: 보기 묶음(명제 셋)이 공개한 판에 얼려 있어 새 묶음을 더할 수 없다.
 */
import { reline, remark, retext, rewrong } from "../../more";
import { sgn } from "../../mp";
import { plot } from "../../plot";
import { more, type HighCase, type HighExpansion, type More } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { mismatch, settle, slips } from "../roots/xhkit";
import {
  factorT,
  less,
  lineT,
  meeting,
  peak,
  quadT,
  vertexT,
  type Tri,
} from "./kit";
import { q11 } from "./q11";
import { x11Extra } from "./x11extra";

/* ── 늘린 판의 손질 도구(HC10209~10211 검토 — 흔한 오류는 끝까지 따라 하면 정답과 다른 답에 이르러야 한다) ── */

/** 채점 줄의 흔한 오류들 */
const errs = (item: HighCase) =>
  item.steps
    .filter((l) => typeof l !== "string")
    .map((l) => (l as readonly string[])[3]);
/** n번째(0부터) 채점 줄의 steps 자리 */
const markAt = (item: HighCase, n: number) => {
  let seen = -1;
  for (const [i, l] of item.steps.entries())
    if (typeof l !== "string" && ++seen === n) return i;
  throw Error(`채점 줄 ${n}이 없습니다.`);
};
/** 공개한 유형의 풀이 함수로 만든 문항(손질 전 — `audit`이 손질을 다시 건다) */
function x11Base(key: string, ...args: unknown[]): HighCase {
  const s = q11.specs.find((v) => v.key === key);
  if (!s) throw Error(key);
  return (s.make as (...a: unknown[]) => HighCase)(...args);
}
/**
 * 검토(HC10211 전반 · 후반 «같은 문항», 총괄 4): 이 차시는 차시 전체 «같은 수» 열쇠(`HighExpansion.same`)를 쓰지 않아
 * 유형마다 적은 `same`이 고르는 단계에 닿지 않았다. 차례를 바꾸지 않도록 `same`을 그 유형의 `twin`(공개한 조건과
 * 고른 조건을 함께 견주는 열쇠)으로 쓴다.
 */
function twinned(
  mores: Readonly<Record<string, More<never>>>,
): Record<string, More<never>> {
  const out: Record<string, More<never>> = {};
  for (const [key, m] of Object.entries(mores)) {
    const same = m.same as unknown as
      ((...a: unknown[]) => readonly string[]) | undefined;
    const audit = m.audit as unknown as
      ((...a: unknown[]) => string | false) | undefined;
    out[key] = {
      ...m,
      ...(!m.twin &&
        same && { twin: ((...a: unknown[]) => [...same(...a)]) as never }),
      // 검산은 공개한 풀이 함수로 문항을 만든다. 만들 수 없는 조건(보기를 못 놓는 등)은 고르지 않는다.
      ...(audit && {
        audit: ((...a: unknown[]) => {
          try {
            return audit(...a);
          } catch (e) {
            return `문항을 만들 수 없음: ${(e as Error).message}`;
          }
        }) as never,
      }),
    } as More<never>;
  }
  return out;
}
/** constant-touching-x-axis의 오답 설명 */
const CT = {
  noK: "판별식에서 $k$를 곱하지 않고 계산했다.",
  noKNew: "$k$를 빠뜨리고 계산한 판별식의 값을 답했다.",
};
/** tangent-with-given-slope의 오답 설명(검토 HC10211 전반 40~44 — 어느 항을 어떻게 틀렸는지 적는다) */
const TG = {
  sign: "이항할 때 부호를 바꾸지 않았다.",
  /**
   * 검토(HC10211 마감 26 ③): 해설대로 정리한 일차식에서 상수항을 그대로 옮기면 다른 보기가 된다. 이 보기는 판별식의
   * 첫 항(일차항의 계수의 제곱)을 이항하면서 부호를 바꾸지 않은 값이다. B는 연립한 식의 일차항의 계수이다.
   */
  signNew: (B: number, a: number, c: number) =>
    `$${B * B}${sgn(-4 * a)}(${less(c, "n")})=0$에서 $${B * B}$를 이항할 때 부호를 바꾸지 않았다.`,
  four: "판별식에서 $4$배한 것을 빠뜨렸다.",
  fourNew: "판별식을 세울 때 상수항에 $4$와 이차항의 계수를 곱하지 않았다.",
};
const tgPatch = (item: HighCase, m: number, a: number, b: number, c: number) =>
  rewrong(rewrong(item, TG.sign, TG.signNew(b - m, a, c)), TG.four, TG.fourNew);
/**
 * touching-x-axis-through-point: 접점이 원점이면 «y=-2x²=-2x²»처럼 같은 식을 두 번 쓴다(검토 HC10211 전반 60 · 61).
 * 검토(HC10211 마감 50~52 기준 1 · 2): 기준 1이 허용한 «판별식과 점의 좌표를 연립»은 h 없이 a를 바로 구하므로, 기준 1의
 * 부분 점수와 기준 2의 다른 풀이에 그 길을 함께 적는다.
 */
function tpPatch(item: HighCase, k: number): HighCase {
  const [sq, ex] = [vertexT(k, 0, 0), quadT([k, 0, 0])];
  let out = sq === ex ? retext(item, `y=${sq}=${ex}`, `y=${ex}`) : item;
  out = remark(
    out,
    markAt(out, 0),
    1,
    "$h$에 대한 식은 바르게 세웠으나 $h$의 값을 하나만 구했다(연립하여 푼 경우에는 $a$의 값을 하나만 구했다).",
  );
  const i2 = markAt(out, 1);
  const alt = (out.steps[i2] as readonly string[])[2];
  return remark(
    out,
    i2,
    2,
    alt.replace(
      "$h$의 값을 넣어도 된다.",
      "$h$의 값을 넣거나, 연립하여 구한 $a$의 값마다 $b$의 값을 구해도 된다.",
    ),
  );
}
/** every-line-through-inner-point의 기준 1 오류 */
const EL = {
  sign: "직선의 식을 전개할 때 $m$이 곱해진 상수항의 부호를 반대로 썼다.",
};
/**
 * tangent-to-graph-with-labeled-cuts의 그림(검토 HC10211 마감 85): y절편의 수가 곡선을 피하느라 점 아래(dy 18)로 밀리면
 * 곡선과 y축이 만나는 자리보다 낮게 읽힌다. 그때만 y축의 오른쪽 위부터 자리를 찾아 다시 그린다(공개 판의 그림 호출과 같은
 * 입력에 자리 후보만 더한다).
 */
function relabel(item: HighCase, a: number, p: number, r: number): HighCase {
  const f = meeting(a, p, r);
  const labels = (item.figure as { labels?: { at: number[]; dy: number }[] })
    ?.labels;
  const y = labels?.find((l) => l.at[0] === 0 && l.at[1] === f[2]);
  if (!y || y.dy !== 18) return item;
  return {
    ...item,
    figure: plot({
      curves: [{ c: f, name: "y=f(x)" }],
      x: [p, r],
      y: [f[2]],
      // 위의 자리가 모두 막히면 처음 그림의 자리(점 아래)로 돌아간다 — 다시 그려서 고를 수 없게 되는 조건은 없다.
      ySpots: [
        [7, -6, "start"],
        [-7, -6, "end"],
        [7, 6, "start"],
        [-7, 6, "end"],
        [-7, 18, "end"],
        [7, 18, "start"],
      ],
    }),
  };
}
/**
 * tangent-to-graph-with-labeled-cuts: 기준 1의 만점 문장에 a를 놓는 식을 넣고(검토 HC10211 후반 85~87 기준 1), 기준 2의
 * «최댓값 또는 최솟값» 대안은 뒤 차시(HC10212)라 완전제곱식 · 중근으로 바꾼다(총괄 3).
 */
function lcPatch(item: HighCase, a: number, p: number, r: number): HighCase {
  const [i1, i2] = [markAt(item, 0), markAt(item, 1)];
  const full = (item.steps[i1] as readonly string[])[0];
  // 검토(HC10211 마감 84~86): 첫 줄의 «f(x)=…로 놓을 수 있다» 바로 뒤에 같은 식이 기준 1에서 되풀이된다. 첫 줄은 근만 말한다.
  const first = item.steps.findIndex((l) => typeof l === "string");
  item = reline(
    item,
    first,
    `그림에서 그래프가 $x$축과 만나는 점의 $x$좌표는 $${p}$, $${r}$이다.`,
  );
  item = relabel(item, a, p, r);
  const out = remark(
    item,
    i1,
    0,
    full.replace(
      /^\$y\$절편이/,
      `$f(x)=a${factorT(1, p, r)}$로 놓으면 $y$절편이`,
    ),
  );
  return remark(
    out,
    i2,
    2,
    "$f(x)$에서 직선의 식을 뺀 식을 완전제곱식으로 고쳐, 중근을 가지는 $k$를 구해도 된다.",
  );
}
/**
 * roots-of-composed-linear: «두 근을 x의 계수로 나누지 않았다»의 보기는 처음 합에 새 곱을 더한 값이다(검토 HC10211 후반
 * 97 · 98 · 101). 그 값이 나오는 잘못으로 적고 값도 그 잘못대로 다시 쓴다.
 */
const RC = {
  noDivide: "두 근을 $x$의 계수로 나누지 않았다.",
  keepSum:
    "두 근의 곱만 새로 구하고, 합은 처음 방정식의 두 근의 합을 그대로 썼다.",
};
function rcPatch(
  item: HighCase,
  s: number,
  t: number,
  u: number,
  w: number,
): HighCase {
  const Q = (t - w * s + w * w) / (u * u);
  return rewrong(item, RC.noDivide, () => [s + Q, RC.keepSum]);
}
/**
 * count-pairs-missing-line: «부등호의 방향을 반대로»의 보기는 살핀 a에서만 만나는 b를 센 값이다(검토 HC10211 후반 89 ·
 * 90 · 92). 그대로 적는다.
 */
const CP = {
  reverse: "부등호의 방향을 반대로 하여 세었다.",
  meet: "살핀 $a$의 값마다 만나는 $b$의 개수를 세었다.",
};
/** 공개한 풀이와 같게 센다. reversed는 모든 a에서 부등호를 반대로(b<(a+s)²) 센 개수 */
function pairCount(N: number, m: number) {
  const s = m / 2;
  const rows: [number, number, number][] = [];
  let reversed = 0;
  for (let a = 1; a <= N; a++) {
    const low2 = (a + s) ** 2;
    if (N - low2 > 0) rows.push([a, low2, N - low2]);
    reversed += Math.min(N, Math.max(0, low2 - 1));
  }
  return { s, rows, v: rows.reduce((t, [, , c]) => t + c, 0), reversed };
}
/**
 * parabola-touching-two-lines(검토 HC10211 후반 112~116): 기준 1의 만점 문장에 첫째 직선의 조건식을 넣는다. 기준 2의
 * «다른 직선은 확인하지 않았다»는 a, b가 그대로라 오류가 아니다 — 끝이 달라지는 «a의 부호를 바꾸어 대입»으로 바꾼다.
 */
function ptPatch(item: HighCase): HighCase {
  const line0 = item.steps[0] as string;
  const first = /므로 \$([^$]+)\$이다\.$/.exec(line0);
  const i1 = markAt(item, 0);
  const full = (item.steps[i1] as readonly string[])[0];
  if (!first) throw Error("첫째 직선의 조건식을 찾지 못했습니다.");
  // 검토(HC10211 마감 102~106): 같은 조건식이 첫 줄과 기준 1에 거듭 나온다. 첫 줄은 중근을 가진다는 데서 끝낸다.
  let out = reline(
    item,
    0,
    line0.replace(/이 중근을 가지므로 \$[^$]+\$이다\.$/, "이 중근을 가진다."),
  );
  out = remark(
    out,
    i1,
    0,
    full.replace(
      "둘째 직선에서도",
      `첫째 직선에 접할 조건은 $${first[1]}$이고, 둘째 직선에서도`,
    ),
  );
  const i2 = markAt(out, 1);
  out = remark(
    out,
    i2,
    3,
    "구한 $a$의 값의 부호를 바꾸어 대입하여 $b$를 구했다.",
  );
  // 기준 1이 허용한 «접점의 x좌표를 문자로 두고 완전제곱식과 비교»는 b를 상수항에서 바로 얻는다(검토 마감 102~106 기준 2).
  return remark(
    out,
    i2,
    2,
    "둘째 식에 대입하거나, 접점의 $x$좌표를 넣은 완전제곱식의 상수항을 비교하여 $b$의 값을 구해도 된다.",
  );
}
/** remainder-from-line-intersections: 기준 1의 만점 문장에 a를 놓는 식을 넣는다(검토 HC10211 후반 117~121 기준 1). */
function rmPatch(
  item: HighCase,
  m: number,
  k: number,
  p: number,
  r: number,
  w: number,
): HighCase {
  const i1 = markAt(item, 0);
  const full = (item.steps[i1] as readonly string[])[0];
  // 검토(HC10211 마감 107~111): 첫 줄의 «f(x)=…로 놓을 수 있다» 바로 뒤에 같은 식이 기준 1에서 되풀이된다. 첫 줄은 근만
  // 말하고, 식은 기준 1에서 놓는다. 직선의 식이 음수로 시작하면 «+(-x-3)»의 괄호를 뺀다(107 · 109 · 110).
  const line = lineT(m, k);
  const out = reline(
    item,
    0,
    `$f(x)-(${line})=0$의 두 근은 $${p}$, $${r}$이다.`,
  );
  return remark(
    out,
    i1,
    0,
    full.replace(
      `$x=${w}$를 대입하면`,
      `$f(x)=a${factorT(1, p, r)}${line.startsWith("-") ? line : `+(${line})`}$로 놓고 $x=${w}$를 대입하면`,
    ),
  );
}
/**
 * integer-x-intercepts: 두 일차식의 곱이 음수이면 음의 약수를 빼면 맞는 짝이 없다. 그때의 보기 0은 두 일차식의 값의
 * 합을 그대로 k로 본 값이다(검토 HC10211 후반 122 · 123 · 125 · 126).
 */
function ixPatch(item: HighCase, m: number, c: number): HighCase {
  return m * m + c < 0
    ? rewrong(
        item,
        "음의 약수를 생각하지 않았다.",
        "두 일차식의 값의 합을 그대로 $k$로 보았다.",
      )
    : item;
}
/** quadratic-in-function-from-graph: 보기 h는 대칭인 두 근을 하나로 센 값이 아니라 모든 근을 축 하나로 본 값이다(검토 HC10211 후반 131 ③). */
const QF = {
  one: "대칭인 두 근을 하나로 세었다.",
  oneNew: "모든 근을 축의 $x$좌표 하나로 보았다.",
};
/**
 * parallel-line-with-root-ratio(검토 HC10211 후반 148~150 기준 1 · 149): «두 근의 곱도 변하지 않는다»는 양수인 두 근이
 * 나오지 않아 끝까지 갈 수 없다. 답이 나오는 «u배를 u만큼 큼으로»로 바꾼다. 직선의 상수항이 0이고 기울기가 양수이면
 * «f(x)-(2x)»의 괄호를 뺀다.
 */
function plPatch(item: HighCase, m: number, k: number, u: number): HighCase {
  const out = remark(
    item,
    markAt(item, 0),
    3,
    `큰 근을 작은 근의 $${u}$배가 아니라 작은 근보다 $${u}$만큼 크다고 보았다.`,
  );
  return k === 0 && m > 0
    ? retext(out, `f(x)-(${lineT(m, 0)})`, `f(x)-${lineT(m, 0)}`)
    : out;
}
/** 객관식 보기의 값이 서로 다르고 정답과도 다른가(오답 설명을 바꾼 뒤 확인한다) */
const distinct = (item: HighCase) => {
  const vs = [item.answer, ...(item.wrong ?? []).map((w) => String(w[0]))].map(
    (v) => String(v).replace(/\$/g, ""),
  );
  return new Set(vs).size === vs.length;
};
/** Ax²+Bx+C=0의 서로 다른 실근(중근이면 하나). 실근이 없으면 null */
function realRoots(A: number, B: number, C: number): number[] | null {
  if (A === 0) return B ? [-C / B] : null;
  const D = B * B - 4 * A * C;
  if (D < -1e-9) return null;
  if (Math.abs(D) < 1e-9) return [-B / (2 * A)];
  const d = Math.sqrt(D);
  return [(-B - d) / (2 * A), (-B + d) / (2 * A)];
}
/** «만나지 않는다»를 수로 적은 값(slips가 견준다) */
const NONE = -999;

/**
 * judge-position-with-x-axis: 판별식의 판정에서 생기는 오류. 상수항의 부호를 잘못 넣어 판정이 바뀌면 그 오류를, 바뀌지
 * 않으면(검토 HC10211 전반 — 27) 판정 자체를 거꾸로 한 오류를 쓴다. [그 오류의 판별식 값(부호만 쓴다), 글]
 */
function judgeSlip([a, b, c]: Tri): [number, string] {
  const D = b * b - 4 * a * c;
  const flip = b * b + 4 * a * c;
  if (Math.sign(flip) !== Math.sign(D))
    return [flip, "판별식을 계산할 때 상수항의 부호를 잘못 넣었다."];
  if (D > 0)
    return [0, "판별식이 양수인데 그래프가 $x$축에 접한다고 판단했다."];
  if (D === 0)
    return [-1, "판별식이 $0$인데 그래프가 $x$축과 만나지 않는다고 판단했다."];
  return [1, "판별식이 음수인데 그래프가 $x$축과 두 점에서 만난다고 판단했다."];
}
/**
 * 검토(HC10211 전반 30 · 26~30, 총괄 1 · 7): 발문이 «판별식으로» 조사하라고 했으므로 판별식을 쓴 것에 기준 1의 점수를
 * 주고 완전제곱식만의 판단은 대안에서 뺀다. 만나지 않을 때 기준 2는 «D<0 → 실근이 없음 → 만나는 점이 없음»의
 * 연결을 보고 완전제곱식은 대안으로 둔다. 요구하지 않은 대입 검산은 만점에서 뺀다. 이차항의 계수가 음수이면 위로
 * 볼록하고 함숫값은 k 이하이다.
 */
function judgePatch(
  item: HighCase,
  a: number,
  p: number,
  r: number,
  k?: number,
): HighCase {
  const f = k ? peak(a, p, k) : meeting(a, p, r);
  const [i1, i2] = [markAt(item, 0), markAt(item, 1)];
  let out = remark(
    item,
    i1,
    2,
    "판별식을 $4$로 나눈 값의 부호로 판단해도 된다.",
  );
  out = remark(out, i1, 3, judgeSlip(f)[1]);
  if (k) {
    const eq = `${quadT(f)}=0`;
    out = remark(
      out,
      i2,
      0,
      `$D<0$이므로 이차방정식 $${eq}$은 실근을 갖지 않는다. 따라서 그래프와 $x$축이 만나는 점은 없다.`,
    );
    out = remark(
      out,
      i2,
      1,
      "판별식이 음수임은 밝혔으나 실근이 없다는 것과 만나는 점이 없다는 것을 잇지 않았다.",
    );
    out = remark(
      out,
      i2,
      2,
      `$y=${vertexT(a, p, k)}$로 고쳐 함숫값이 항상 $${k}$ ${a > 0 ? "이상" : "이하"}이므로 $0$이 될 수 없음을 보여도 된다.`,
    );
    out = remark(
      out,
      i2,
      3,
      "판별식이 음수인데 근의 공식으로 구한 두 허근을 만나는 점의 $x$좌표로 답했다.",
    );
    const at3 = i2 + 1;
    return {
      ...out,
      steps: out.steps.map((l, i) =>
        i === at3
          ? `완전제곱식으로 고치면 $y=${vertexT(a, p, k)}$이므로 꼭짓점의 좌표는 $(${p}, ${k})$이고 그래프는 ${a > 0 ? "아래로 볼록하므로, 그래프 전체가 $x$축보다 위에" : "위로 볼록하므로, 그래프 전체가 $x$축보다 아래에"} 있다.`
          : l,
      ),
    };
  }
  const line = out.steps[i2] as readonly string[];
  out = remark(
    out,
    i2,
    0,
    line[0].replace(" 구한 값을 $x$에 대입하면 함숫값이 $0$이 된다.", ""),
  );
  if (p !== r && p === -r)
    out = remark(out, i2, 3, "좌변을 인수분해한 뒤 양수인 근만 답했다.");
  return out;
}

/** 여러 표현 가운데 사전 차례로 가장 앞의 것(뒤집은 것과 원래 것을 같은 열쇠로) */
const canon = (...forms: readonly (readonly unknown[])[]) =>
  forms.map((f) => JSON.stringify(f)).sort()[0];
/**
 * 검토(HC10211 마감 총괄 1): 그래프와 직선을 함께 배로 하면 같은 문항이다. 배로 해도 그대로인 값(계수를 이차항의 계수로 나눈
 * 값)을 약분한 분수의 글로 견준다. 옛 열쇠는 그대로 두고 이 값으로 지은 열쇠를 하나 더 둔다.
 */
const per = (n: number, d: number) => {
  const gcd = (x: number, y: number): number =>
    y ? gcd(y, x % y) : Math.abs(x);
  const g = gcd(n, d) * Math.sign(d) || 1;
  return `${n / g}/${d / g}`;
};
/** 서로 다른 두 수 p<r */
const pairs = (lo: number, hi: number) =>
  grid(span(lo, hi), span(lo, hi)).filter(([p, r]) => p < r);
/** 조건마다 정해지는 0 이상 n 미만의 수(정답 자리의 씨앗, 답에 들어가지 않는 직선을 고를 때) */
const hash = (v: readonly number[], n: number) =>
  Math.abs(v.reduce((s, x) => (s * 31 + x + 17) % 1000003, 7)) % n;
/** 정답 자리의 씨앗을 조건에서 정해 붙인다(같은 문제의 자리만 다른 후보를 만들지 않는다). */
const withSeat = <T extends readonly number[]>(v: T) =>
  [...v, hash(v, 5)] as [...T, number];
const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;

export const x11: HighExpansion = {
  lesson: "HC10211",
  more: twinned(
    settle(q11.specs, {
      /* ── 기본 ── */
      "constant-touching-x-axis": more<[number, number, number]>({
        domain: "이차항의 계수 a는 ±1~3, 일차항의 계수 b는 ±1~12",
        when: "접점의 x좌표 -b/(2a)와 k=b²/(4a)가 정수이다. b의 부호만 바꾼 것은 x를 -x로 바꾼 것이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "k의 절댓값 40 이하",
        // 후보가 적어 해시 자리로는 정답이 ②③에만 놓였다. 자리를 |b|와 볼록의 방향으로 돌린다.
        each: () =>
          spread(
            grid(nonzero(3), nonzero(12)).map(
              ([a, b]) =>
                [a, b, (Math.abs(b) / 2 + (a < 0 ? 2 : 0)) % 4] as const,
            ),
            "constant-touching-x-axis",
          ),
        test: (a, b) =>
          (b % (2 * a) !== 0 && "접점이 정수 아님") ||
          (Math.abs((b * b) / (4 * a)) > 40 && "값이 큼"),
        // 검토(HC10211 전반 5=8, 6=9): x, y의 부호를 바꾸면(a, b의 부호) 같은 문항이다.
        // 검토(HC10211 마감 총괄 1): 배로 한 것도 같은 문항이다. 늘린 5(-2x²-12x+k)는 공개 1(x²-6x+k)을 -2배하고 좌우로
        // 뒤집은 것이었다.
        same: (a, b) => [
          `touch:${Math.abs(a)},${Math.abs(b)}`,
          `touch-k:${per(Math.abs(b), Math.abs(a))}`,
        ],
        // 검토(HC10211 전반 6 ④ · 7 ⑤ · 8 ④): 적힌 대로면 식에 k가 남지 않는다. 보기는 그 판별식의 값이다.
        patch: (item: HighCase) => rewrong(item, CT.noK, CT.noKNew),
        audit: (a, b, under) => {
          const item = rewrong(
            x11Base("constant-touching-x-axis", a, b, under),
            CT.noK,
            CT.noKNew,
          );
          // 판별식 b²-4ak=0을 설명대로 바꾸어 다시 푼다.
          return mismatch(item, {
            "판별식에서 $4$배한 항의 부호를 반대로 썼다.": -(b * b) / (4 * a),
            "판별식에서 $4$를 곱하지 않았다.": (b * b) / a,
            "일차항의 계수의 제곱을 $2$로 한 번만 나누었다.": (b * b) / (2 * a),
            "접점의 $x$좌표를 답했다.": -b / (2 * a),
            "판별식에서 이차항의 계수를 곱하지 않았다.": (b * b) / 4,
            [CT.noKNew]: b * b - 4 * a,
          });
        },
        // 검토(HC10211 마감 5): 배수까지 같은 문항으로 거르면 남는 것은 b/a가 8 · 10 · 12인 조건뿐이고, 셋 모두 정답보다 작은
        // 오답 값이 둘이라 정답이 ②나 ③에만 놓인다. 셋을 두면 한 번호가 둘이 된다. 둘이면 합이 7이라 갈래 상한이 3인데
        // 공개 판이 아래로 볼록 3이어서 앞 판의 7(아래로 볼록)을 둘 수 없다. 하나(앞 판의 6)만 둔다(늘린 5 · 7을 뺐다).
        count: 1,
        // 뺀 7 · 5의 번호 ② · ①을 차시 전체의 수에 그대로 더해 뒤에 고르는 객관식이 그대로이게 한다(총괄 결정 (나)).
        keepMarks: ["②", "①"],
      }),
      "shifted-roots-from-graph": more<
        [number, number, number, number, number]
      >({
        domain:
          "그래프의 x절편 p<r은 -6~6(0이 아님), 이차항의 계수 a는 ±1, 옮기는 수 h는 ±1~4",
        when: "y절편 apr이 0이 아니고 12 이하이다. 답 p+r-2h가 0이 아니다.",
        branch: "두 근이 모두 작아짐 / 커짐",
        load: "y절편의 절댓값 12 이하",
        each: () =>
          spread(
            grid(nonzero(1), pairs(-6, 6), nonzero(4)).map(([a, [p, r], h]) =>
              withSeat([a, p, r, h] as const),
            ),
            "shifted-roots-from-graph",
          ),
        test: (a, p, r, h) =>
          ((p === 0 || r === 0) && "y절편이 0") ||
          (Math.abs(a * p * r) > 12 && "값이 큼") ||
          (p + r - 2 * h === 0 && "답이 0"),
        same: (_a, p, r, h) => [`shift:${canon([p, r, h], [-r, -p, -h])}`],
        audit: (a, p, r, h, under) =>
          mismatch(x11Base("shifted-roots-from-graph", a, p, r, h, under), {
            "더하거나 뺄 수의 부호를 반대로 썼다.": p + h + (r + h),
            "괄호 안의 식이 바뀐 것을 생각하지 않았다.": p + r,
            "두 근 가운데 하나만 옮겼다.": p - h + r,
            "두 근의 합이 아니라 곱을 구했다.": (p - h) * (r - h),
            "처음 방정식의 두 근의 곱을 답했다.": p * r,
            "큰 근만 답했다.": r - h,
            "작은 근만 답했다.": p - h,
          }),
        // 발문의 글에는 옮기는 수 h 하나만 나와(두 근은 그림에서 읽는다) 글이 같은 문항을 막으면 h의 값만큼만 늘릴 수
        // 있고, 공개한 판이 h 다섯을 썼다(--probe 1/5).
        count: 1,
      }),
      "coefficients-from-x-intercepts": more<[number, number, number]>({
        domain: "이차항의 계수 k는 ±1, ±2, x절편 p<r은 -6~6",
        when: "답 a+b=k(pr-p-r)이 0이 아니다. k만 바꾼 것은 답이 배가 되므로 같은 문항이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "답의 절댓값 40 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], pairs(-6, 6)).map(([k, [p, r]]) => [k, p, r]),
            "coefficients-from-x-intercepts",
          ),
        test: (k, p, r) => {
          const v = k * (p * r - p - r);
          return (v === 0 && "답이 0") || (Math.abs(v) > 40 && "값이 큼");
        },
        same: (_k, p, r) => [`xcut:${canon([p, r], [-r, -p])}`],
        count: 5,
      }),
      "extreme-constant-meeting-line": more<[number, number, number, number]>({
        domain:
          "이차함수 ax²+bx+c(a는 ±1, ±2, b는 ±1~7, c는 ±1~6), 직선의 기울기 m은 ±1~4",
        when: "B=b-m이 0이 아니고 B²/(4a)가 정수이다. 답은 c와 B로만 정해지므로 같은 (a, |B|, c)는 같은 문항이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "답의 절댓값 30 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], nonzero(7), nonzero(6), nonzero(4)),
            "extreme-constant-meeting-line",
          ),
        test: (a, b, c, m) => {
          const B = b - m;
          const v = c - (B * B) / (4 * a);
          return (
            (B === 0 && "직선과 일차항이 같음") ||
            (!isInt(v) && "정수 아님") ||
            (Math.abs(v) > 30 && "값이 큼")
          );
        },
        // 검토(HC10211 전반 18=20, 총괄 4): 그래프와 직선을 함께 위아래로 옮기면(c) 답만 그만큼 옮겨지고, y의 부호를 바꾸면
        // 최댓값과 최솟값이 바뀔 뿐이다.
        // 검토(HC10211 마감 총괄 1): 배로 한 것도 같은 문항이다. 늘린 14(-2x²-7x-5와 x+k, 연립하면 -2x²-8x)는 공개
        // 1(x²-2x+5와 2x+k, 연립하면 x²-4x)을 -2배하고 좌우로 뒤집은 것이었다.
        same: (a, b, _c, m) => [
          `extreme:${Math.abs(a)},${Math.abs(b - m)}`,
          `extreme-k:${per(Math.abs(b - m), Math.abs(a))}`,
        ],
        // 검토(HC10211 마감 14, 결정 9의 군더더기 괄호): 상수항이 음수이면 «+(-5-k)»를 «-5-k»로 쓴다.
        patch: (item: HighCase, _a: number, _b: number, c: number) =>
          c < 0
            ? retext(item, `+(${less(c, "k")})=0`, `${less(c, "k")}=0`)
            : item,
        // 이 열쇠로는 공개한 다섯과 다른 것이 하나뿐이다(--probe). 채우지 않는다.
        count: 1,
      }),
      "judge-position-with-x-axis": more<[number, number, number, number?]>({
        domain:
          "x축과 만나는 꼴 a(x-p)(x-r)(a는 ±1~3, p≤r은 -5~5) 또는 만나지 않는 꼴 a(x-p)²+k(ak>0, k는 ±1~6)",
        when: "x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "만나지 않음 / 접함 / 두 점에서 만남",
        load: "계수의 절댓값 30 이하",
        each: () =>
          spread(
            [
              ...grid([1, -1, 2, -2, 3, -3], span(-5, 5), span(-5, 5))
                .filter(([, p, r]) => p <= r)
                .map(
                  ([a, p, r]) => [a, p, r] as [number, number, number, number?],
                ),
              ...grid([1, -1, 2, -2, 3, -3], nonzero(4), nonzero(6))
                .filter(([a, , k]) => a * k > 0)
                .map(
                  ([a, p, k]) =>
                    [a, p, 0, k] as [number, number, number, number?],
                ),
            ],
            "judge-position-with-x-axis",
          ),
        test: (a, p, r, k) => {
          const f = k
            ? [a, -2 * a * p, a * p * p + k]
            : [a, -a * (p + r), a * p * r];
          return (
            (f.some((v) => Math.abs(v) > 30) && "값이 큼") ||
            (!k && f[2] === 0 && "상수항이 0")
          );
        },
        // 검토(HC10211 전반 26 · 28 · 공개 28, 총괄 4): 좌우로 옮긴 것(p, r), 이차항의 계수를 배로 한 것은 같은 문항이다.
        same: (a, p, r, k) => [k ? `judge:none,${k / a}` : `judge:${r - p}`],
        patch: (item: HighCase, a: number, p: number, r: number, k?: number) =>
          judgePatch(item, a, p, r, k),
        audit: (a, p, r, k) => {
          const item = judgePatch(
            x11Base("judge-position-with-x-axis", a, p, r, k),
            a,
            p,
            r,
            k,
          );
          const f = k ? peak(a, p, k) : meeting(a, p, r);
          const [e1, e2] = errs(item);
          const D = f[1] ** 2 - 4 * f[0] * f[2];
          const count = (d: number) => Math.sign(d) + 1;
          const ans = k ? [NONE] : p === r ? [100, p] : [200, p, r];
          return (
            slips(item, ans, {
              [e1]: [100 * count(judgeSlip(f)[0])],
              [e2]: k
                ? [200]
                : p === r
                  ? [100, -p]
                  : p === -r
                    ? [200, r]
                    : [200, -p, -r],
            }) ||
            (count(D) === count(judgeSlip(f)[0]) &&
              "판정 오류의 끝이 정답과 같음")
          );
        },
        // 옮김 · 배수로 같은 것을 막으면 공개한 다섯과 다른 것이 하나뿐이다(--probe). 채우지 않는다.
        count: 1,
      }),
      "coordinates-of-line-intersections": more<
        [number, number, number, number, number]
      >({
        domain: "a(x-p)(x-r)+mx+k(a는 ±1, ±2, p≤r은 -4~4, m은 ±1~3, k는 -5~5)",
        when: "x를 -x로 바꾼 것(p, r, m의 부호를 바꾼 것)은 같은 문항이다.",
        branch: "두 점에서 만남 / 접함",
        load: "계수의 절댓값 20 이하",
        each: () =>
          spread(
            grid(
              [1, -1, 2, -2],
              span(-4, 4),
              span(-4, 4),
              nonzero(3),
              span(-3, 3),
            )
              .filter(([, p, r]) => p <= r)
              .map(([a, p, r, m, k]) => [a, p, r, m, k]),
            "coordinates-of-line-intersections",
          ),
        test: (a, p, r, m, k) => {
          const f = [a, -a * (p + r) + m, a * p * r + k];
          return (
            (f.some((v) => Math.abs(v) > 20) && "값이 큼") ||
            // 검토(HC10211 전반 25): 연립한 식이 ax²=0이면 «-x²=0이고, -x²=0이므로»처럼 같은 식을 되풀이한다.
            (p === 0 && r === 0 && "연립한 식이 ax²")
          );
        },
        audit: (a, p, r, m, k) => {
          const item = x11Base(
            "coordinates-of-line-intersections",
            a,
            p,
            r,
            m,
            k,
          );
          const [e1, e2] = errs(item);
          const line = (x: number) => m * x + k;
          const both = p !== r;
          // 직선의 식을 옮기며 부호를 바꾸지 않으면 a(x-p)(x-r)+2(mx+k)=0을 푼다.
          const wrong = realRoots(a, -a * (p + r) + 2 * m, a * p * r + 2 * k);
          return slips(item, both ? [p, line(p), r, line(r)] : [p, line(p)], {
            [e1]: wrong && wrong.flatMap((x) => [x, line(x)]),
            [e2]: both ? [p, r] : [p],
          });
        },
        // 검토(HC10211 전반 21 · 23, 총괄 4): 연립한 식은 a(x-p)(x-r)=0이라 a의 배수, 좌우 · 위아래로 옮긴 것(p, r, k)은
        // 같은 문항이다. 남는 것은 두 근의 차와 직선의 기울기(x를 -x로 바꾸면 부호만 바뀐다)이다.
        // 검토(HC10211 마감 총괄 1): 그래프와 직선을 함께 배로 한 것도 같은 문항이다. 늘린 15(-2(x-2)²+2x+2와 2x+2)는 공개
        // 5((x+4)²+x+3과 x+3)를 -2배하고 좌우로 뒤집어 옮긴 것이었다.
        same: (a, p, r, m) => [
          `cross:${r - p},${Math.abs(m)}`,
          `cross-k:${r - p},${per(Math.abs(m), Math.abs(a))}`,
        ],
        // 갈래(접함)의 상한과 이 열쇠로 하나만 남는다(--probe). 채우지 않는다.
        count: 1,
      }),
      /* ── 응용 ── */
      "tangent-with-given-slope": more<
        [number, number, number, number, number]
      >({
        domain:
          "기울기 m은 ±1~6, 이차함수 ax²+bx+c(a는 ±1, ±2, b는 ±1~6, c는 ±1~6)",
        when: "B=b-m이 0이 아니고 접점의 x좌표 -B/(2a)가 정수이다. 답은 a, |B|, c로만 정해진다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "답의 절댓값 30 이하",
        each: () =>
          spread(
            grid(nonzero(6), [1, -1, 2, -2], nonzero(6), nonzero(6)).map(
              withSeat,
            ),
            "tangent-with-given-slope",
          ),
        test: (m, a, b, c) => {
          const B = b - m;
          const v = c - (B * B) / (4 * a);
          return (
            (B === 0 && "직선과 일차항이 같음") ||
            (B % (2 * a) !== 0 && "접점이 정수 아님") ||
            (Math.abs(v) > 30 && "값이 큼")
          );
        },
        // 총괄 4(평행이동 · 부호): 위아래로 옮기면(c) 답만 그만큼 옮겨지고, y의 부호를 바꾸면 답의 부호만 바뀐다.
        same: (m, a, b) => [
          `slope:${Math.abs(a)},${Math.abs(b - m)}`,
          // 검토(HC10211 마감 총괄 1): 배로 한 것
          `slope-k:${per(Math.abs(b - m), Math.abs(a))}`,
        ],
        patch: (item: HighCase, m: number, a: number, b: number, c: number) =>
          tgPatch(item, m, a, b, c),
        audit: (m, a, b, c, under) => {
          const item = tgPatch(
            x11Base("tangent-with-given-slope", m, a, b, c, under),
            m,
            a,
            b,
            c,
          );
          // 연립한 ax²+Bx+(c-n)=0이 중근을 가질 조건 B²-4a(c-n)=0을 설명대로 바꾸어 다시 푼다.
          const B = b - m;
          const n = c - (B * B) / (4 * a);
          const t = -B / (2 * a);
          return (
            mismatch(item, {
              // B²을 이항하며 부호를 그대로 두면 -4a(c-n)=B², n=c+B²/(4a)
              [TG.signNew(B, a, c)]: c + (B * B) / (4 * a),
              "이차함수의 $y$절편을 그대로 답했다.": c,
              [TG.fourNew]: c - B * B,
              "$y$절편의 부호를 반대로 썼다.": -n,
              "$y$절편이 아니라 접점의 $y$좌표를 답했다.": m * t + n,
              "$y$절편이 아니라 접점의 $x$좌표를 답했다.": t,
            }) ||
            (!distinct(item) && "보기가 겹침")
          );
        },
        // 기울기 · 배수가 같은 것을 거르면 남는 조건의 정답 번호가 ⑤에 몰린다(셋이면 ⑤ 둘). 넷 · 둘은 갈래 상한(공개 판이
        // 3:2 라 합의 절반)에 걸린다. 하나.
        count: 1,
      }),
      "coefficients-from-line-graph": more<
        [number, number, number, number, number]
      >({
        domain: "교점의 x좌표 p<r은 -4~4, 직선 y=mx+k(m은 ±1~4, k는 -4~4)",
        when: "답 a-b가 0이 아니다. x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "두 근의 부호가 다름 / 같음",
        load: "답의 절댓값 30 이하",
        each: () =>
          spread(
            grid(pairs(-4, 4), nonzero(4), span(-4, 4)).map(([[p, r], m, k]) =>
              withSeat([p, r, m, k] as const),
            ),
            "coefficients-from-line-graph",
          ),
        test: (p, r, m, k) => {
          const v = -(p + r) + m - (p * r + k);
          return (
            ((p === 0 || r === 0) && "교점이 y축 위") ||
            (v === 0 && "답이 0") ||
            (Math.abs(v) > 30 && "값이 큼")
          );
        },
        same: (p, r, m, k) => [
          `linegraph:${k},${canon([p, r, m], [-r, -p, -m])}`,
        ],
        audit: (p, r, m, k, under) => {
          // x²+(a-m)x+(b-k)=0의 두 근이 p, r이다.
          const [a, b] = [m - (p + r), p * r + k];
          return mismatch(
            x11Base("coefficients-from-line-graph", p, r, m, k, under),
            {
              "직선의 식을 연립하지 않고 $x$축과의 교점으로 보았다.":
                -(p + r) - p * r,
              "두 상수의 차가 아니라 합을 구했다.": a + b,
              // -(a-m)=-(p+r)로 두면 a=p+r+m
              "두 근의 합의 부호를 반대로 썼다.": p + r + m - b,
              // b+k=pr로 두면 b=pr-k
              "직선의 상수항을 이항할 때 부호를 바꾸지 않았다.":
                a - (p * r - k),
              "두 상수를 빼는 차례를 바꾸었다.": b - a,
              "$b$의 값만 답했다.": b,
              "$a$의 값만 답했다.": a,
            },
          );
        },
        count: 5,
      }),
      "axis-and-root-gap": more<[number, number, number]>({
        domain:
          "이차항의 계수 k는 ±1~3, 축 x=h(h는 ±1~5), 두 x절편의 차 d는 2, 4, 6, 8",
        when: "두 x절편 h±d/2가 정수이다. k만 바꾼 것과 h의 부호만 바꾼 것은 같은 문항이다.",
        branch: "두 근의 부호가 다름 / 같음",
        load: "답의 절댓값 60 이하",
        each: () =>
          spread(
            grid(nonzero(3), nonzero(5), [2, 4, 6, 8]),
            "axis-and-root-gap",
          ),
        test: (k, h, d) => {
          const [p, r] = [h - d / 2, h + d / 2];
          const v = k * p * r + 2 * k * h;
          return (
            ((p === 0 || r === 0) && "x절편이 0") ||
            (v === 0 && "답이 0") ||
            (Math.abs(v) > 60 && "값이 큼")
          );
        },
        same: (_k, h, d) => [`axis:${Math.abs(h)},${d}`],
        count: 5,
      }),
      "larger-slope-of-two-tangents": more<
        [number, number, number, number, number]
      >({
        domain:
          "이차함수 ax²+bx+c(a는 ±1, ±2, b는 -4~4, c는 -4~4), 두 접점의 x좌표 s<t(-4~4, s+t는 짝수)",
        when: "x를 -x로 바꾼 것은 같은 문항이다(두 기울기의 부호가 바뀐다).",
        branch: "아래로 볼록 / 위로 볼록",
        load: "기울기의 절댓값 20 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], span(-4, 4), span(-4, 4), pairs(-4, 4))
              .filter(([, , , [s, t]]) => (s + t) % 2 === 0)
              .map(([a, b, c, [s, t]]) => [a, b, c, s, t]),
            "larger-slope-of-two-tangents",
          ),
        test: (a, b, c, s, t) => {
          const ms = [2 * a * s + b, 2 * a * t + b];
          return ms.some((m) => Math.abs(m) > 20) && "값이 큼";
        },
        // 검토(HC10211 전반 50=54, 총괄 4): 원점에 대하여 대칭이동하거나 위아래로 옮겨도 두 기울기는 그대로이고, x를 -x로
        // 바꾸면 부호만 바뀐다. 두 기울기와 |a|가 같으면 같은 문항이다.
        same: (a, b, _c, s, t) => {
          const ms = [2 * a * s + b, 2 * a * t + b].sort((x, y) => x - y);
          const back = ms.map((v) => -v).sort((x, y) => x - y);
          const k = (v: readonly number[]) => v.map((x) => per(x, Math.abs(a)));
          return [
            `twotan:${Math.abs(a)},${canon(ms, back)}`,
            // 검토(HC10211 마감 총괄 1): 배로 하면 두 기울기도 같은 배가 된다.
            `twotan-k:${canon(k(ms), k(back))}`,
          ];
        },
        count: 5,
      }),
      "root-product-from-vertex-graph": more<[number, number, number, number]>({
        domain:
          "꼭짓점 (h, k)(h는 ±1~4, k는 ±1~5), 이차항의 계수 a는 ±1, ±2, 직선 y=v(v는 -6~6)",
        when: "f(x)=v가 서로 다른 두 실근을 갖고(a(v-k)>0) 두 근의 곱 (c-v)/a가 정수이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "y절편의 절댓값 40 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], nonzero(4), nonzero(5), span(-6, 6)),
            "root-product-from-vertex-graph",
          ),
        test: (a, h, k, v) => {
          const c = a * h * h + k;
          const w = (c - v) / a;
          return (
            (a * (v - k) <= 0 && "실근이 둘이 아님") ||
            (!isInt(w) && "정수 아님") ||
            (v === c && "직선이 y절편을 지남") ||
            (w === 0 && "답이 0") ||
            (Math.abs(c) > 40 && "값이 큼") ||
            // 검토(HC10211 전반 57): 우변이 0이면 «우변의 수를 이항하여»의 기준이 맞지 않는다.
            (v === 0 && "우변이 0")
          );
        },
        // 총괄 4(평행이동 · 부호): 꼭짓점과 직선을 함께 위아래로 옮기거나 y의 부호를 바꾸어도 두 근의 곱은 그대로다.
        same: (a, h, k, v) => [
          `vertex:${Math.abs(a)},${Math.abs(h)},${(k - v) * Math.sign(a)}`,
          // 검토(HC10211 마감 총괄 1): 배로 한 것
          `vertex-k:${Math.abs(h)},${per(k - v, a)}`,
        ],
        // 검토(HC10211 전반 55~59): «꼭짓점의 x좌표의 부호를 그대로 옮김»은 a와 상수항이 그대로라 끝까지 해도 정답이
        // 나온다. 끝이 달라지는 «y좌표의 부호를 반대로»로 바꾼다.
        patch: (item: HighCase) =>
          remark(
            item,
            markAt(item, 0),
            3,
            "꼭짓점의 $y$좌표의 부호를 반대로 썼다.",
          ),
        audit: (a, h, k, v) => {
          const base = x11Base("root-product-from-vertex-graph", a, h, k, v);
          const item = remark(
            base,
            markAt(base, 0),
            3,
            "꼭짓점의 $y$좌표의 부호를 반대로 썼다.",
          );
          const [e1, e2] = errs(item);
          const c = a * h * h + k;
          // f(x)=A(x-h)²-k, f(0)=c에서 A=(c+k)/h². f(x)=v의 두 근의 곱은 (c-v)/A
          const A = (c + k) / (h * h);
          return slips(item, (c - v) / a, {
            [e1]: A ? (c - v) / A : null,
            [e2]: c / a,
          });
        },
        count: 5,
      }),
      "touching-x-axis-through-point": more<[number, number, number]>({
        domain:
          "이차항의 계수 k는 ±1, ±2, 지나는 점의 x좌표 p는 -5~5, 접점과의 거리 r은 1~7",
        when: "지나는 점의 x좌표의 부호만 바꾼 것은 같은 문항이다. 점이 y축 위에 있으면 b를 바로 읽으므로 뺀다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "계수의 절댓값 60 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], span(-5, 5), span(1, 7)),
            "touching-x-axis-through-point",
          ),
        test: (k, p, r) =>
          ([p - r, p + r].some(
            (h) => Math.abs(k * h * h) > 60 || Math.abs(2 * k * h) > 60,
          ) &&
            "값이 큼") ||
          (p === 0 && "점이 y축 위"),
        // 검토(HC10211 전반 62=63 · 60 · 64 · 63=공개 60, 총괄 4): y의 부호를 바꾼 것(k), 좌우로 옮긴 것(p)은 같은 문항이다.
        // 검토(HC10211 마감 52=공개 56, 총괄 1): 이차함수를 배로 한 것도 같은 문항이다. 식 k(x-h)²과 점 (p, kr²)은 옮기고
        // 배로 하면 접점과의 거리 r 하나만 남는다. 공개 판이 r=1~5를 모두 썼다(늘린 50=공개 57 · 51=공개 60 도 같다).
        same: (_k, _p, r) => [`touchpt:${r}`],
        patch: (item: HighCase, k: number) => tpPatch(item, k),
        audit: (k, p, r) => {
          const item = tpPatch(
            x11Base("touching-x-axis-through-point", k, p, r),
            k,
          );
          const [e1, e2] = errs(item);
          const hs = [p - r, p + r];
          // 주어진 점 (p, kr²)을 꼭짓점으로 보면 y=k(x-p)²+kr²
          return slips(
            item,
            hs.flatMap((h) => [-2 * k * h, k * h * h]),
            {
              [e1]: [-2 * k * p, k * p * p + k * r * r],
              [e2]: hs.flatMap((h) => [2 * k * h, k * h * h]),
            },
          );
        },
        // 계수 60 이하로 남는 거리는 6뿐이다(7은 점이 y축 위). 공개 판이 아래로 볼록 3 · 위로 볼록 2라 하나를 더하면
        // 위로 볼록 갈래가 상한(합 6의 절반)에 닿는다. 하나.
        count: 1,
      }),
      /* ── 심화하 ── */
      "difference-function-from-graph": more<
        [number, number, number, number, number, number, number]
      >({
        domain:
          "이차항의 계수 a는 ±1, ±2, 교점의 x좌표 p<r은 -4~4, 직선 y=mx+k(m은 ±1~3, k는 -4~4), 우변 v는 ±1~12",
        when: "v가 a의 배수이고, f(x)-g(x)=v가 실근을 가진다. 직선은 답에 들어가지 않으므로 열쇠에서 뺀다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "답의 절댓값 40 이하",
        each: () =>
          spread(
            // 직선 y=mx+k는 답에 들어가지 않고 그림만 바꾸므로 조건에서 정한다.
            grid([1, -1, 2, -2], pairs(-4, 4), nonzero(12)).map(
              ([a, [p, r], v]) => {
                const m = [1, -1, 2, -2, 3, -3][hash([a, p, r, v], 6)];
                const k = hash([v, r, p, a], 7) - 3;
                return withSeat([a, p, r, m, k, v] as const);
              },
            ),
            "difference-function-from-graph",
          ),
        test: (a, p, r, _m, _k, v) => {
          const w = p * r - v / a;
          return (
            (v % a !== 0 && "정수 아님") ||
            (a * a * (p - r) ** 2 + 4 * a * v < 0 && "실근이 없음") ||
            (w === 0 && "답이 0") ||
            (Math.abs(w) > 40 && "값이 큼") ||
            // 검토(HC10211 전반 69 · 총괄 8): 교점의 x좌표가 0이면 원점에 «0»과 «O»가 나란히 적힌다.
            ((p === 0 || r === 0) && "교점이 y축 위")
          );
        },
        // 총괄 4(부호): y의 부호를 바꾸면(a, v의 부호) 두 근의 곱이 그대로다.
        same: (a, p, r, _m, _k, v) => [
          `diff:${Math.abs(a)},${v * Math.sign(a)},${canon([p, r], [-r, -p])}`,
          // 검토(HC10211 마감 총괄 1): 배로 한 것
          `diff-k:${per(v, a)},${canon([p, r], [-r, -p])}`,
        ],
        audit: (a, p, r, m, k, v, under) => {
          const w = p * r - v / a;
          return mismatch(
            x11Base("difference-function-from-graph", a, p, r, m, k, v, under),
            {
              // a(x-p)(x-r)=v를 설명대로 정리한 방정식의 두 근의 곱
              "우변의 수를 이항하지 않았다.": p * r,
              "우변의 수를 이항할 때 부호를 바꾸지 않았다.": p * r + v / a,
              "이차항의 계수로 나누지 않았다.": a * p * r - v,
              "두 근의 곱이 아니라 합을 구했다.": p + r,
              "두 근의 곱의 부호를 반대로 썼다.": -w,
              "두 교점의 $y$좌표를 곱했다.": (m * p + k) * (m * r + k),
              "우변의 수를 그대로 답했다.": v,
            },
          );
        },
        count: 5,
      }),
      "common-tangent-of-two-parabolas": more<
        [number, number, number, number, number]
      >({
        domain:
          "이차항의 계수 a는 ±1, ±2, 두 접점의 x좌표 s<t는 -4~4, 공통접선 y=mx+k(m은 ±1~4, k는 -5~5)",
        when: "답 m+k가 0이 아니다. x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "계수의 절댓값 40 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], pairs(-4, 4), nonzero(3), span(-3, 3)).map(
              ([a, [s, t], m, k]) => [a, s, t, m, k],
            ),
            "common-tangent-of-two-parabolas",
          ),
        test: (a, s, t, m, k) =>
          (m + k === 0 && "답이 0") ||
          ([s, t].some(
            (u) =>
              Math.abs(a * u * u + k) > 40 || Math.abs(-2 * a * u + m) > 40,
          ) &&
            "값이 큼"),
        same: (a, s, t, m, k) => [
          `common:${a},${k},${canon([s, t, m], [-t, -s, -m])}`,
          // 검토(HC10211 마감 총괄 1): 배로 한 것
          `common-k:${per(k, a)},${canon([s, t, per(m, a)], [-t, -s, per(-m, a)])}`,
        ],
        count: 5,
      }),
      "integers-between-two-lines": more<[number, number, number]>({
        domain: "일차항의 계수 b는 ±1~6, 두 직선의 기울기 m, w는 ±1~8",
        when: "만나는 직선 쪽의 경계가 만나지 않는 직선 쪽의 경계보다 크고, 정수 k가 1개 이상 15개 이하이다. 두 경계 가운데 하나 이상이 정수이다. 답은 (b-m)², (b-w)²로만 정해진다.",
        branch: "경계가 분수 / 정수",
        load: "정수의 개수 15 이하",
        each: () =>
          spread(
            grid(nonzero(6), nonzero(8), nonzero(8)),
            "integers-between-two-lines",
          ),
        test: (b, m, w) => {
          const [U, L] = [(b - m) ** 2, (b - w) ** 2];
          const count = Math.ceil(U / 4) - 1 - (Math.floor(L / 4) + 1) + 1;
          return (
            (m === w && "두 직선이 같음") ||
            (count < 1 && "정수가 없음") ||
            (count > 15 && "값이 큼") ||
            // 검토(HC10211 마감 72, 총괄 2): 두 경곗값 U/4, L/4가 모두 정수가 아니면 «서로 다른 두 점»과 «만나지 않는다»에
            // 등호를 넣어도 같은 개수가 나온다. 경곗값 하나 이상이 정수인 것만 쓴다.
            (U % 4 !== 0 && L % 4 !== 0 && "등호를 넣어도 같은 개수")
          );
        },
        same: (b, m, w) => [`between:${(b - m) ** 2},${(b - w) ** 2}`],
        count: 5,
      }),
      "every-line-through-inner-point": more<[number, number, number, number]>({
        domain:
          "이차함수 x²+bx+c(b는 -4~4, c는 -4~4), 지나는 점의 x좌표 p는 ±1~3, 그래프 위로의 높이 t²(t는 1~3)",
        when: "x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "가장 짧을 때의 기울기가 0 / 0이 아님",
        load: "지나는 점의 y좌표의 절댓값 30 이하",
        each: () =>
          spread(
            grid(span(-4, 4), span(-4, 4), nonzero(3), span(1, 3)),
            "every-line-through-inner-point",
          ),
        test: (b, c, p, t) =>
          Math.abs(p * p + b * p + c + t * t) > 30 && "값이 큼",
        // 검토(HC10211 후반 81=83 · 84=공개 83): 위아래 · 좌우로 옮기면 같다. 남는 것은 점의 높이 t²과 축에서 떨어진 정도이다.
        same: (b, _c, p, t) => [`inner:${t},${Math.abs(2 * p + b)}`],
        // 검토 공통 결정(흔한 오류는 끝까지 이어져 다른 답에 이른다): «몇 개의 m만 넣어 봄»은 그 뒤의 답이 그대로다.
        // 판별식의 식이 달라지는 «직선의 식을 전개할 때 상수항의 부호»로 바꾼다.
        patch: (item: HighCase) => remark(item, markAt(item, 0), 3, EL.sign),
        audit: (b, c, p, t) => {
          const base = x11Base("every-line-through-inner-point", b, c, p, t);
          const item = remark(base, markAt(base, 0), 3, EL.sign);
          const [e1, e2] = errs(item);
          const m0 = b + 2 * p;
          // 상수항 -mp를 +mp로 쓰면 D=(b-m)²-4(-mp+c-y)이고, 그 가장 작은 값은 8bp+4t²(m=b-2p일 때)
          const least = 8 * b * p + 4 * t * t;
          return slips(item, [m0, 2 * t], {
            [e1]: least > 0 ? [b - 2 * p, Math.sqrt(least)] : null,
            [e2]: [m0, 4 * t * t],
          });
        },
        // 평행이동으로 같은 것과 오류의 끝이 정답과 같은 것을 거르면 «x축에 평행» 갈래 하나만 남는다(--probe). 공개 판이
        // 4:2 로 기울어 하나만 더하면 합 7 의 절반(3)을 넘는다. 늘리지 않는다.
        count: 0,
      }),
      "tangent-to-graph-with-labeled-cuts": more<
        [number, number, number, number]
      >({
        domain:
          "이차항의 계수 a는 ±1, ±2, x절편 p<r은 -4~4(0이 아님), 접선의 기울기 m은 ±1~6",
        when: "접점의 x좌표가 정수이고 접선이 일차항과 다르다. x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "답의 절댓값 40 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], pairs(-4, 4), nonzero(6)).map(
              ([a, [p, r], m]) => [a, p, r, m],
            ),
            "tangent-to-graph-with-labeled-cuts",
          ),
        test: (a, p, r, m) => {
          const B = -a * (p + r) - m;
          const t = -B / (2 * a);
          const k = a * p * r - a * t * t;
          return (
            ((p === 0 || r === 0) && "x절편이 0") ||
            (B === 0 && "직선과 일차항이 같음") ||
            (!isInt(t) && "접점이 정수 아님") ||
            (Math.abs(k) > 40 && "값이 큼")
          );
        },
        // 검토(HC10211 마감 총괄 1): 이차함수와 직선을 함께 배로 하면(a, m) 같은 문항이다. 기울기는 a로 나눈 값으로 견준다.
        same: (a, p, r, m) => [
          `labeled:${canon([p, r, m / a], [-r, -p, -m / a])}`,
          // 검토(HC10211 후반 85 · 87): 그림의 이차함수가 같고(배수 포함) 기울기만 다른 것도 막는다.
          `labeled-f:${canon([p, r], [-r, -p])}`,
        ],
        patch: (item: HighCase, a: number, p: number, r: number) =>
          lcPatch(item, a, p, r),
        audit: (a, p, r, m) => {
          const item = lcPatch(
            x11Base("tangent-to-graph-with-labeled-cuts", a, p, r, m),
            a,
            p,
            r,
          );
          const [e1, e2] = errs(item);
          // 이차식 [A, B, C]와 기울기 m인 직선이 접할 때의 [k, 접점의 x좌표]
          const touch = (A: number, B: number, C: number) => {
            const x = -(B - m) / (2 * A);
            return [C - A * x * x, x];
          };
          const f = meeting(a, p, r);
          const axis = (p + r) / 2;
          return slips(item, touch(f[0], f[1], f[2]), {
            // a=1이면 x절편의 부호를 그대로 옮긴 (x+p)(x+r), 아니면 이차항의 계수를 1로 둔 (x-p)(x-r)
            [e1]: a === 1 ? touch(1, p + r, p * r) : touch(1, -(p + r), p * r),
            [e2]: [a * (axis - p) * (axis - r) - m * axis, axis],
          });
        },
        // 발문의 글에는 기울기 m 하나만 나와(그래프는 그림) 글이 같은 문항을 막으면 m의 값만큼만 늘릴 수 있다(--probe 3/5).
        count: 3,
      }),
      /* ── 심화중 ── */
      "roots-of-composed-linear": more<
        [number, number, number, number, number]
      >({
        domain:
          "두 근의 합 s는 -6~6, 곱 t는 ±1~8, 안쪽 일차식 ux+w(u는 ±1~3, w는 -3~3)",
        when: "f(x)=0이 서로 다른 두 실근을 갖고, 새 두 근의 합과 곱이 정수이며 안쪽 식이 x가 아니다.",
        branch: "x의 계수가 양수 / 음수",
        load: "답의 절댓값 40 이하",
        each: () =>
          spread(
            grid(span(-6, 6), nonzero(8), nonzero(3), span(-3, 3)).map(
              withSeat,
            ),
            "roots-of-composed-linear",
          ),
        test: (s, t, u, w) => {
          const P = (s - 2 * w) / u;
          const Q = (t - w * s + w * w) / (u * u);
          return (
            (s * s - 4 * t <= 0 && "실근이 둘이 아님") ||
            (u === 1 && w === 0 && "안쪽 식이 x") ||
            ((!isInt(P) || !isInt(Q)) && "정수 아님") ||
            (P + Q === 0 && "답이 0") ||
            // 새 두 근의 합이 0이면 안쪽 식의 부호를 바꾸어도(3-x → 3+x) 두 근이 서로 바뀔 뿐 답이 같다.
            (P === 0 && "새 두 근의 합이 0") ||
            (Math.abs(P + Q) > 40 && "값이 큼") ||
            // 검토(HC10211 후반 98): x의 계수가 1이면 «분모는 1²=1», «\dfrac{9}{1}»처럼 분모가 1인 분수가 남는다.
            (u === 1 && "x의 계수가 1")
          );
        },
        // 총괄 4(평행이동): 처음 두 근과 w를 함께 옮기면 새 두 근이 그대로다. 남는 것은 u, s-2w, t-ws+w²이다.
        same: (s, t, u, w) => [
          `compose:${u},${s - 2 * w},${t - w * s + w * w}`,
          // 검토(HC10211 마감 총괄 1): f의 그래프를 좌우로 뒤집으면 (s, t, u, w)가 (-s, t, -u, -w)가 되고 방정식은 그대로다.
          `compose-k:${Math.abs(u)},${(s - 2 * w) * Math.sign(u)},${t - w * s + w * w}`,
        ],
        patch: (item: HighCase, s: number, t: number, u: number, w: number) =>
          rcPatch(item, s, t, u, w),
        audit: (s, t, u, w, under) => {
          const item = rcPatch(
            x11Base("roots-of-composed-linear", s, t, u, w, under),
            s,
            t,
            u,
            w,
          );
          const top = t - w * s + w * w;
          const P = (s - 2 * w) / u;
          const Q = top / (u * u);
          return (
            mismatch(item, {
              // 새 두 근 (α-w)/u, (β-w)/u를 설명대로 바꾸어 합과 곱을 다시 구한다.
              "두 근의 곱에서 분모의 곱으로 나누지 않았다.": P + top,
              "처음 방정식의 두 근의 합과 곱을 그대로 더했다.": s + t,
              "두 근의 곱만 답했다.": Q,
              "두 근의 곱의 부호를 반대로 썼다.": P - Q,
              "두 근의 합만 답했다.": P,
              // (α+w)/u, (β+w)/u로 보면 합 (s+2w)/u, 곱 (t+ws+w²)/u²
              "괄호 안의 식을 풀 때 상수항의 부호를 바꾸지 않았다.":
                (s + 2 * w) / u + (t + w * s + w * w) / (u * u),
              [RC.keepSum]: s + Q,
            }) ||
            (!distinct(item) && "보기가 겹침")
          );
        },
        count: 5,
      }),
      "count-pairs-missing-line": more<[number, number, number]>({
        domain: "자연수의 상한 N은 5~30, 직선의 기울기 m은 ±2~±8의 짝수",
        when: "센 순서쌍이 1개 이상이다.",
        branch: "센 순서쌍이 상한의 절반 아래 / 위",
        load: "N 30 이하",
        each: () =>
          spread(
            grid(span(5, 30), [-8, -6, -4, -2, 2, 4, 6, 8]).map(withSeat),
            "count-pairs-missing-line",
          ),
        // 검토(HC10211 후반 88 · 89 · 92): 가능한 a가 하나면 경우를 나누지 않고, 부등호를 반대로 두어도 정답이 나오면
        // 틀린 풀이가 맞는다. 둘 다 거른다.
        test: (N, m) => {
          const { rows, v, reversed } = pairCount(N, m);
          // 살핀 a에서만 반대로 센 개수
          const near = rows.reduce(
            (t, [, low2]) => t + Math.max(0, low2 - 1),
            0,
          );
          return (
            (rows.length < 2 && "가능한 a가 하나") ||
            ((reversed === v || near === v) && "부등호를 반대로 해도 정답")
          );
        },
        // 검토(HC10211 마감 89=91, 총괄 1): 식과 직선이 같고 살피는 a의 값이 같으면 N만 다른 같은 문항이다.
        same: (N, m) => [
          `pairs:${m},${pairCount(N, m)
            .rows.map(([a]) => a)
            .join("+")}`,
        ],
        // 91(28, 6)을 막으면 그 자리의 후보 가운데 (15, 2)와 (19, 4)가 ④로 나간다. 고를 때만 둘을 바꾸기 전 91의 번호
        // ①로 세어, 앞에 선 (15, 2)가 고르고 뒤에 고르는 객관식이 그대로이게 한다(총괄 결정 (나)).
        pickMark: (N: number, m: number) =>
          (N === 15 && m === 2) || (N === 19 && m === 4) ? "①" : undefined,
        patch: (item: HighCase) => rewrong(item, CP.reverse, CP.meet),
        audit: (N, m, under) => {
          const item = rewrong(
            x11Base("count-pairs-missing-line", N, m, under),
            CP.reverse,
            CP.meet,
          );
          const { rows, v, s } = pairCount(N, m);
          const range1 = Array.from({ length: N }, (_, i) => i + 1);
          // 접하는 경우: b=(a+s)²이 1 이상 N 이하인 a마다 하나씩 더 센다.
          const touch = range1.filter(
            (a) => (a + s) ** 2 >= 1 && (a + s) ** 2 <= N,
          ).length;
          return mismatch(item, {
            "그래프가 직선에 접하는 경우까지 세었다.": v + touch,
            "$a$의 값 가운데 하나를 빠뜨렸다.": v - rows[0][2],
            "만나는 경우의 개수를 답했다.": N * N - v,
            "$b$의 값의 개수를 하나씩 적게 세었다.": v - rows.length,
            "$a$의 값마다 $b$의 값이 모두 가능하다고 보았다.": rows.length * N,
            // 살핀 a마다 b≤(a+s)²인 b는 (a+s)²개
            [CP.meet]: rows.reduce((t, [, low2]) => t + low2, 0),
            "가능한 $a$의 값의 개수만 세었다.": rows.length,
          });
        },
        count: 5,
      }),
      "tangent-from-complex-root": more<[number, number, number, number]>({
        domain:
          "이차항의 계수 a는 ±1, ±2, 허근 p+si(p는 ±1~4, s는 1~3), 접선의 기울기 m은 2a의 배수(±2~8)",
        when: "x를 -x로 바꾼 것(p, m의 부호를 바꾼 것)은 같은 문항이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "답의 절댓값 60 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], nonzero(4), span(1, 3), nonzero(8)),
            "tangent-from-complex-root",
          ),
        test: (a, p, s, m) => {
          const B = -2 * a * p - m;
          const t = -B / (2 * a);
          const k = a * p * p + a * s * s - a * t * t;
          return (
            (m % (2 * a) !== 0 && "접점이 정수 아님") ||
            (Math.abs(k) > 60 && "값이 큼")
          );
        },
        same: (a, p, s, m) => [
          `complex:${a},${s},${canon([p, m], [-p, -m])}`,
          // 검토(HC10211 마감 총괄 1): 그래프와 직선을 함께 배로 한 것
          `complex-k:${s},${canon([p, per(m, a)], [-p, per(-m, a)])}`,
        ],
        count: 5,
      }),
      "sum-of-two-functions-from-graph": more<
        [number, number, number, number, number, number, number]
      >({
        domain:
          "두 이차항의 계수 a≠c(±1~3), 교점의 x좌표 p<r(-3~3), 직선 y=mx+k(m은 ±1~3, k는 -3~3), 묻는 x=t(-3~4)",
        when: "t는 교점이 아니다. 두 함수를 바꾼 것(a와 c를 바꾼 것)은 같은 문항이다.",
        branch: "이차항이 남음 / 없어짐",
        load: "답의 절댓값 60 이하",
        each: () =>
          spread(
            // 직선의 기울기는 조건에서 정한다(후보가 너무 많으면 고르는 단계가 느리다).
            grid(nonzero(3), nonzero(3), pairs(-3, 3), span(-3, 3), span(-3, 4))
              .filter(([a, c]) => a !== c)
              .map(([a, c, [p, r], k, t]) => {
                const m = [1, -1, 2, -2, 3, -3][hash([a, c, p, r, k, t], 6)];
                return [a, c, p, r, m, k, t] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ];
              }),
            "sum-of-two-functions-from-graph",
          ),
        test: (a, c, p, r, m, k, t) => {
          const v = 2 * (m * t + k) + (a + c) * (t - p) * (t - r);
          return (
            ([p, r].includes(t) && "묻는 수가 교점") ||
            (Math.abs(v) > 60 && "값이 큼") ||
            (v === 0 && "답이 0") ||
            // 검토(HC10211 후반 102 · 103 · 105 · 106, 총괄 5): 두 이차항의 계수의 합이 0이면 답이 교점을 지나는 직선의
            // 함숫값의 2배라 계수가 쓰이지 않는다.
            (a + c === 0 && "이차항의 계수의 합이 0") ||
            // 검토(HC10211 후반 104, 총괄 8): 교점의 x좌표가 0이면 원점에 «0»과 «O»가 나란히 적힌다.
            ((p === 0 || r === 0) && "교점이 y축 위")
          );
        },
        // 총괄 4(평행이동): 위아래로 옮기면 답만 그만큼 옮겨지고, 좌우로 옮기면 교점과 묻는 수가 함께 옮겨진다.
        same: (a, c, p, r, m, _k, t) => [
          `twosum:${[a, c].sort().join(",")},${t - p},${t - r},${m}`,
        ],
        // 계수의 합이 0인 갈래를 걷으면 남는 갈래가 공개한 판으로 이미 상한(절반)에 닿는다(--probe 0/5). 늘리지 않는다.
        count: 0,
      }),
      "parabola-touching-two-lines": more<
        [number, number, number, number, number]
      >({
        domain:
          "이차함수 kx²+ax+b(k는 ±1, ±2, a는 -4~4, b는 -4~4), 두 접점의 x좌표 s<t(-3~3)",
        when: "x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "직선의 계수의 절댓값 30 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], span(-4, 4), span(-4, 4), pairs(-3, 3)).map(
              ([k, a, b, [s, t]]) => [k, a, b, s, t],
            ),
            "parabola-touching-two-lines",
          ),
        test: (k, a, b, s, t) =>
          [s, t].some(
            (u) => Math.abs(2 * k * u + a) > 30 || Math.abs(b - k * u * u) > 30,
          ) && "값이 큼",
        // 총괄 4(평행이동 · 부호): 이차항의 계수가 같은 포물선은 서로 평행이동한 것이다. 축에서 두 접점까지의 자리와 |k|가
        // 같으면 같은 문항이다.
        // 검토(HC10211 마감 102=103, 총괄 1): 그래프와 두 직선을 함께 배로 하면(k) 같은 문항이다. |k|를 열쇠에서 뺀다.
        // 공개 판의 조건은 두 접점이 큰 차례로 적힌 것도 있어 차례를 정렬해 견준다.
        same: (k, a, _b, s, t) => {
          const h = -a / (2 * k);
          const up = (v: number[]) => v.sort((x, y) => x - y);
          return [`twoline:${canon(up([s - h, t - h]), up([h - t, h - s]))}`];
        },
        patch: (item: HighCase) => ptPatch(item),
        audit: (k, a, b, s, t) => {
          const item = ptPatch(
            x11Base("parabola-touching-two-lines", k, a, b, s, t),
          );
          const [e1, e2] = errs(item);
          // 직선 i: 기울기 M, y절편 C. 접할 조건 (a-M)²-4k(b-C)=0
          const [[M1, C1], [M2, C2]] = [s, t].map((u) => [
            a + 2 * k * u,
            b - k * u * u,
          ]);
          const konst = M1 * M1 - M2 * M2 + 4 * k * (C1 - C2);
          // 두 식을 빼면 -2(M1-M2)a+konst=0. 상수항의 부호를 거꾸로 하면 a 대신 -a가 나온다.
          const a1 = -konst / (2 * (M1 - M2));
          const bOf = (A: number) => C1 + (A - M1) ** 2 / (4 * k);
          return slips(item, [a, b], {
            [e1]: [a1, bOf(a1)],
            [e2]: [a, bOf(-a)],
          });
        },
        count: 5,
      }),
      "remainder-from-line-intersections": more<
        [number, number, number, number, number, number, number, number]
      >({
        domain:
          "직선 y=mx+k(m은 ±1, ±2, k는 -3~3), 교점의 x좌표 p<r(-2~3), 값을 아는 x=w(0~4), 이차항의 계수 a는 ±1, ±2, 나누는 식 (x-s)(x-t)(s<t, -2~3)",
        when: "w는 교점이 아니고, 나누는 식이 (x-p)(x-r)이 아니다(그러면 나머지가 직선 그대로이다).",
        branch: "아래로 볼록 / 위로 볼록",
        load: "값의 절댓값 40 이하",
        each: () =>
          spread(
            // 직선의 기울기와 이차항의 계수는 조건에서 정한다(후보가 너무 많으면 고르는 단계가 느리다).
            grid(span(-3, 3), pairs(-2, 3), span(0, 4), pairs(-2, 3)).map(
              ([k, [p, r], w, [s, t]]) => {
                const m = [1, -1, 2, -2][hash([k, p, r, w, s, t], 4)];
                const a = [1, -1, 2, -2][hash([t, s, w, r, p, k], 4)];
                return [m, k, p, r, w, a, s, t] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ];
              },
            ),
            "remainder-from-line-intersections",
          ),
        test: (m, k, p, r, w, a, s, t) => {
          const f = (x: number) => a * (x - p) * (x - r) + m * x + k;
          return (
            ([p, r].includes(w) && "값을 아는 수가 교점") ||
            (s === p && t === r && "나누는 식이 교점의 식") ||
            ([w, s, t].some((x) => Math.abs(f(x)) > 40) && "값이 큼") ||
            // 검토(HC10211 후반 117, 총괄 5): 나누는 식이 0이 되는 두 값의 함숫값이 모두 발문에서 바로 나오면 f(x)를 정하지
            // 않아도 나머지가 나와, 다른 교점이 쓰이지 않는다.
            ([s, t].every((x) => [p, r, w].includes(x)) &&
              "f(x)를 정하지 않아도 나머지가 나옴")
          );
        },
        same: (m, k, p, r, w, a, s, t) => {
          // 검토(HC10211 마감 총괄 1): 그래프와 직선을 함께 배로 한 것(m, k, a), 좌우로 뒤집은 것(p, r, w, s, t, m의 부호)
          const up = (v: number[]) => v.sort((x, y) => x - y);
          return [
            `remainder:${[m, k, p, r, w, a, s, t].join(",")}`,
            `remainder-k:${canon(
              [per(m, a), per(k, a), ...up([p, r]), w, ...up([s, t])],
              [per(-m, a), per(k, a), ...up([-p, -r]), -w, ...up([-s, -t])],
            )}`,
          ];
        },
        patch: (
          item: HighCase,
          m: number,
          k: number,
          p: number,
          r: number,
          w: number,
        ) => rmPatch(item, m, k, p, r, w),
        audit: (m, k, p, r, w, a, s, t) => {
          const item = rmPatch(
            x11Base(
              "remainder-from-line-intersections",
              m,
              k,
              p,
              r,
              w,
              a,
              s,
              t,
            ),
            m,
            k,
            p,
            r,
            w,
          );
          const [e1, e2] = errs(item);
          // (x-s)(x-t)로 나눈 나머지 px+q: g(s), g(t)로 정한다.
          const rest = (g: (x: number) => number) => {
            const P = (g(t) - g(s)) / (t - s);
            return [P, g(s) - P * s];
          };
          const f = (x: number) => a * (x - p) * (x - r) + m * x + k;
          // 직선의 식을 더하지 않으면 f(x)=A(x-p)(x-r), f(w)가 같도록 A를 정한다.
          const A = f(w) / ((w - p) * (w - r));
          return slips(item, rest(f), {
            [e1]: rest((x) => A * (x - p) * (x - r)),
            [e2]: [0, f(s)],
          });
        },
        count: 5,
      }),
      /* ── 심화상 ── */
      "integer-x-intercepts": more<[number, number, number]>({
        domain: "상수항 mk+c(m은 ±1~4, c는 ±1~20)",
        when: "x를 -x로 바꾼 것(m과 k의 부호를 바꾼 것)은 같은 문항이다. 알맞은 k가 둘 이상이다.",
        branch: "두 일차식의 부호가 같음 / 다름",
        load: "k의 절댓값 300 미만",
        each: () =>
          spread(
            grid(nonzero(4), nonzero(20)).map(withSeat),
            "integer-x-intercepts",
          ),
        test: (m, c) => {
          const N = m * m + c;
          // 검토(HC10211 후반 125): 알맞은 k가 하나뿐이면 «모든 정수 k의 값의 합»이 그 값 하나다.
          const many = [...Array(2 * Math.abs(N) + 1).keys()]
            .map((i) => i - Math.abs(N))
            .filter((d) => d && N % d === 0 && d <= N / d).length;
          return (N === 0 && "모든 k") || (many < 2 && "알맞은 k가 하나");
        },
        // 총괄 4(평행이동): x축의 방향으로 d만큼 옮기면 m이 m+d, c가 c-2dm-d²으로 바뀌고 N=m²+c는 그대로다. N이 같으면
        // 같은 문항이다.
        same: (m, c) => [`intcut:${m * m + c}`],
        patch: (item: HighCase, m: number, c: number) => ixPatch(item, m, c),
        audit: (m, c, under) => {
          const item = ixPatch(
            x11Base("integer-x-intercepts", m, c, under),
            m,
            c,
          );
          const N = m * m + c;
          // 곱이 N인 두 정수의 짝(차례를 바꾼 것은 하나로)
          const pairs: [number, number][] = [];
          for (let d = -Math.abs(N); d <= Math.abs(N); d++)
            if (d && N % d === 0 && d <= N / d) pairs.push([d, N / d]);
          const sum = (add: number, list = pairs) =>
            list.reduce((t, [d, e]) => t + d + e + add, 0);
          const ks = pairs.map(([d, e]) => d + e + 2 * m);
          return (
            mismatch(item, {
              "음의 약수를 생각하지 않았다.": sum(
                2 * m,
                pairs.filter(([d, e]) => d > 0 && e > 0),
              ),
              "두 일차식의 값의 합을 그대로 $k$로 보았다.": sum(0),
              "더해야 할 수를 두 번 더하지 않았다.": sum(m),
              // αβ+m(α+β)=c로 두면 (α+m)(β+m)=N이고 k=d+e-2m
              "문자를 없앨 때 부호를 반대로 썼다.": sum(-2 * m),
              "$k$의 값 가운데 가장 큰 것만 답했다.": Math.max(...ks),
              "$k$의 값 가운데 가장 작은 것만 답했다.": Math.min(...ks),
              "두 일차식의 곱을 $k$의 값의 합으로 답했다.": N,
            }) ||
            (!distinct(item) && "보기가 겹침")
          );
        },
        count: 5,
      }),
      "quadratic-in-function-from-graph": more<
        [number, number, number, number, number, number]
      >({
        domain:
          "꼭짓점 (h, k)(h는 ±1~3, k는 -4~4), 이차항의 계수 a는 ±1, ±2, f(x)가 될 두 값 s<t(-5~5)",
        when: "두 값 가운데 적어도 하나에서 그래프와 만난다. h의 부호만 바꾼 것은 같은 문항이다(답의 부호가 바뀐다).",
        branch: "만나는 점이 넷 / 셋 / 둘",
        load: "y절편의 절댓값 30 이하",
        each: () =>
          spread(
            grid([1, -1, 2, -2], nonzero(3), span(-4, 4), pairs(-5, 5)).map(
              ([a, h, k, [s, t]]) => withSeat([a, h, k, s, t] as const),
            ),
            "quadratic-in-function-from-graph",
          ),
        test: (a, h, k, s, t) => {
          const cut = (y: number) => 1 + Math.sign((y - k) * a);
          const total = cut(s) + cut(t);
          return (
            (total < 2 && "실근이 하나 이하") ||
            (s + t === 0 && "일차항이 0") ||
            (s * t === 0 && "상수항이 0") ||
            (Math.abs(a * h * h + k) > 30 && "값이 큼") ||
            (a * h * h + k === k && "y절편이 꼭짓점")
          );
        },
        // 총괄 4(평행이동 · 부호 · 배수): 그래프와 두 가로선을 함께 위아래로 옮기거나 y의 부호를 바꾸어도, 이차항의 계수를
        // 배로 해도 만나는 점은 그대로다. 남는 것은 |h|와 꼭짓점에서 두 가로선까지의 높이이다.
        same: (a, h, k, s, t) => {
          const up = [s - k, t - k]
            .map((v) => v * Math.sign(a))
            .sort((x, y) => x - y);
          // 검토(HC10211 마감 총괄 1): 그래프와 두 가로선을 함께 배로 한 것
          const k2 = [s - k, t - k]
            .sort((x, y) => x / a - y / a)
            .map((v) => per(v, a));
          return [
            `inner-fn:${Math.abs(h)},${up.join(",")}`,
            `inner-fn-k:${Math.abs(h)},${k2.join(",")}`,
          ];
        },
        patch: (item: HighCase) => rewrong(item, QF.one, QF.oneNew),
        audit: (a, h, k, s, t, under) => {
          const item = rewrong(
            x11Base("quadratic-in-function-from-graph", a, h, k, s, t, under),
            QF.one,
            QF.oneNew,
          );
          const cut = (y: number) => 1 + Math.sign((y - k) * a);
          const [cs, ct] = [cut(s), cut(t)];
          const v = h * (cs + ct);
          return mismatch(item, {
            "두 직선이 모두 그래프와 두 점에서 만난다고 생각했다.": 4 * h,
            // 두 점에서 만나는 가로선 하나의 두 근만 더한 값
            "두 직선 가운데 하나와 만나는 점만 생각했다.":
              cs === 2 || ct === 2 ? 2 * h : NaN,
            "함숫값의 합을 근의 합으로 답했다.": s + t,
            "축의 $x$좌표의 부호를 반대로 읽었다.": -v,
            [QF.oneNew]: h,
            "주어진 방정식의 상수항을 답했다.": s * t,
            // 두 점에서 만나는 가로선은 그대로 두고 다른 가로선을 꼭짓점에서 만난다고 본 값
            "한 직선이 꼭짓점을 지난다고 잘못 생각했다.":
              (cs === 2 && ct !== 1) || (ct === 2 && cs !== 1) ? 3 * h : NaN,
          });
        },
        count: 5,
      }),
      "slopes-with-fixed-root-gap": more<
        [number, number, number, number, number]
      >({
        domain:
          "지나는 점의 x좌표 p는 -3~3, 이차함수 x²+bx+c(b, c는 -4~4), 그래프와의 높이 차 up은 ±1~4(음수면 점이 그래프 아래), 두 교점의 x좌표의 차 d는 1~6",
        when: "m의 값이 서로 다른 두 실수이다. x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "점이 그래프보다 위에 있음 / 아래에 있음",
        load: "지나는 점의 y좌표의 절댓값 30 이하",
        each: () =>
          spread(
            grid(span(-3, 3), span(-4, 4), span(-4, 4), nonzero(4), span(1, 6)),
            "slopes-with-fixed-root-gap",
          ),
        test: (p, b, c, up) =>
          Math.abs(p * p + b * p + c + up) > 30 && "값이 큼",
        same: (p, b, c, up, d) => [
          `gap:${c},${up},${d},${canon([p, b], [-p, -b])}`,
        ],
        count: 5,
      }),
      "line-roots-multiple-of-x-roots": more<[number, number, number]>({
        domain: "배수 u는 ±2, ±3, x²+ax+b(a는 ±1~5, b는 ±1~6)",
        when: "x축과 서로 다른 두 점에서 만난다(a²>4b). a의 부호만 바꾼 것은 같은 문항이다(답의 부호가 바뀐다).",
        branch: "두 근의 부호가 같음 / 다름",
        load: "답의 절댓값 200 이하",
        each: () =>
          spread(
            grid([2, -2, 3, -3], nonzero(5), nonzero(6)),
            "line-roots-multiple-of-x-roots",
          ),
        test: (_u, a, b) =>
          (a * a <= 4 * b && "실근이 둘이 아님") ||
          (Math.abs(-(a ** 3) + 3 * a * b) > 200 && "값이 큼"),
        // 검토(HC10211 후반 135=공개 135): 배수의 부호만 다른 것도 같은 문항이다.
        same: (u, a, b) => [`multiple:${Math.abs(u)},${Math.abs(a)},${b}`],
        count: 5,
      }),
      "three-points-with-two-lines": more<[number, number, number, number]>({
        domain:
          "이차함수 x²+bx+c(b, c는 -4~4), 두 직선의 기울기 m≠w(±1~5, b-m과 b-w는 짝수)",
        when: "두 직선을 바꾼 것과 x를 -x로 바꾼 것은 같은 문항이다.",
        branch: "두 직선이 동시에 접함 / 한 직선이 먼저 접함",
        load: "답의 절댓값 30 이하",
        each: () =>
          spread(
            grid(span(-4, 4), span(-4, 4), nonzero(5), nonzero(5)).filter(
              ([b, , m, w]) => m < w && (b - m) % 2 === 0 && (b - w) % 2 === 0,
            ),
            "three-points-with-two-lines",
          ),
        // 일차항이 0이고 두 기울기가 부호만 다르면 x를 -x로 바꾸어도 같은 그림이라, 일차항의 부호를 바꾸어도 답이 같다.
        test: (b, c, m, w) =>
          (b !== 0 && m === -w && "두 기울기가 부호만 다름") ||
          ([m, w].some((s) => Math.abs(c - (b - s) ** 2 / 4) > 30) &&
            "값이 큼"),
        // 검토(HC10211 후반 151=153 · 공개 149 · 155=공개 146 · 154=공개 147): 연립한 두 식은 x²+(b-m)x+c-k=0,
        // x²+(b-w)x+c-k=0이라 c는 k를 옮길 뿐이다. 두 일차항의 계수(x를 -x로 바꾸면 부호만 바뀜)가 같으면 같은 문항이다.
        same: (b, _c, m, w) => {
          const v = [b - m, b - w].sort((x, y) => x - y);
          return [
            `three:${canon(
              v,
              v.map((x) => -x).sort((x, y) => x - y),
            )}`,
          ];
        },
        // 이 열쇠로 공개한 다섯과 다른 것은 «동시에 접함» 갈래뿐이고, 그 둘도 갈래 · 답의 상한에 걸린다(--probe 0/5).
        // 늘리지 않는다(원장님 — 이 차시는 더 늘리지 않고 알맞은 수가 없는 것은 뺀다).
        count: 0,
      }),
      "parallel-line-with-root-ratio": more<
        [number, number, number, number, number, number]
      >({
        domain:
          "이차항의 계수 a는 ±1, ±2, 교점의 x좌표 p<r(-4~6), 직선 y=mx+k(m은 ±1~3, k는 -3~3), 비 u는 2~4",
        when: "새 두 교점 s, us가 양수이고 정수이다(s=(p+r)/(1+u)). 새 직선은 주어진 직선과 다르다.",
        branch: "아래로 볼록 / 위로 볼록",
        load: "답의 절댓값 60 이하",
        each: () =>
          spread(
            grid(
              [1, -1, 2, -2],
              pairs(-4, 6),
              nonzero(3),
              span(-3, 3),
              span(2, 4),
            ).map(([a, [p, r], m, k, u]) => [a, p, r, m, k, u]),
            "parallel-line-with-root-ratio",
          ),
        test: (a, p, r, _m, k, u) => {
          const s = (p + r) / (1 + u);
          const v = a * (p * r - s * u * s) + k;
          return (
            ((!isInt(s) || s <= 0) && "새 교점이 양의 정수 아님") ||
            ([p, r].includes(s) && [p, r].includes(u * s) && "같은 직선") ||
            (Math.abs(v) > 60 && "값이 큼") ||
            // 검토(HC10211 후반 150, 총괄 8): 교점의 x좌표가 0이면 원점에 «0»과 «O»가 나란히 적힌다.
            ((p === 0 || r === 0) && "교점이 y축 위")
          );
        },
        // 검토(HC10211 마감 132=135, 총괄 1): 새 두 교점은 p, r, u로만 정해지고(f(x)에서 직선을 뺀 식의 배수 a와 직선은 n만
        // 옮긴다), 그림의 두 교점도 p, r이다. p, r, u가 같으면 같은 문항이다.
        same: (_a, p, r, _m, _k, u) => [`parallel:${p},${r},${u}`],
        patch: (
          item: HighCase,
          a: number,
          p: number,
          r: number,
          m: number,
          k: number,
          u: number,
        ) => plPatch(item, m, k, u),
        audit: (a, p, r, m, k, u) => {
          const item = plPatch(
            x11Base("parallel-line-with-root-ratio", a, p, r, m, k, u),
            m,
            k,
            u,
          );
          const [e1, e2] = errs(item);
          const s = (p + r) / (1 + u);
          const big = u * s;
          // 두 근의 곱으로 n을 정한다: a(pr-αβ)+k
          const nOf = (al: number, be: number) => a * (p * r - al * be) + k;
          // 큰 근을 작은 근보다 u만큼 크다고 보면 α+(α+u)=p+r
          const al = (p + r - u) / 2;
          return slips(item, nOf(s, big), {
            [e1]: nOf(al, al + u),
            // a=1: 상수항을 pr+k+n으로 두면 n=s·big-pr-k. 아니면 apr+k-n을 곱으로 보아 n=apr+k-s·big
            [e2]: a === 1 ? s * big - p * r - k : a * p * r + k - s * big,
          });
        },
        count: 5,
      }),
    }),
  ),
  extra: x11Extra.map((s) =>
    s.more
      ? {
          ...s,
          more: twinned({ [s.key]: s.more as More<never> })[s.key] as More,
        }
      : s,
  ),
};
