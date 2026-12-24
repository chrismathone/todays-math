/**
 * 기본 · 객관식(ㄱㄴㄷ) — 원소가 셋 · 넷인 두 집합 X, Y 와 식 셋. X 에서 Y 로의 일대일대응을 나타내는 것만 고른다.
 * 결정적인 판단: X 의 원소마다 함숫값을 구해 «모두 Y 의 원소인가(X 에서 Y 로의 함수)», «서로 다른가(일대일)»,
 * «Y 의 원소를 빠짐없이 쓰는가(치역 = 공역)» 를 본다. X, Y 의 원소의 개수가 같아 둘째와 셋째는 함께 맞거나 함께 틀린다.
 * 거짓 진술은 둘 — 값이 겹치는 식(모두 Y 안 — 문항마다 하나 이상 둔다: 이 차시의 판단), 값은 서로 다르지만 하나가
 * Y 밖인 식(일대일만 보면 고른다). Y 안인지만 보면 겹치는 식을 고르게 된다 — 그것이 앞 차시(HC20301)의 판단이다.
 * 참 진술에는 이차식 · 절댓값이 든 식도 넣는다 — «이차함수는 일대일대응이 아니다» 로 외우면 틀린다.
 * 오답은 잘못 아는 학생이 그 잘못을 세 진술에 모두 적용한 결과이고, 설명은 정답과 다른 진술을 빠짐없이 적는다(`explained`).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import {
  distinct,
  steady,
  explained,
  explainedFault,
  exprPool,
  listText,
  pinned,
  readList,
  seedOf,
  valueAt,
  type Student,
} from "./kit";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** 원소의 간격이 서로 다른 X(재검토 3 — 평행이동한 X 는 같은 판단이다. 간격 (1,2) · (2,3) · (1,3) · (1,1) · …) */
const SETS = [
  [-1, 0, 2],
  [-1, 1, 4],
  [-2, -1, 2],
  [-2, 0, 1],
  [-1, 0, 1],
  [-1, 0, 1, 3],
  [-1, 0, 2, 3],
  [-2, 0, 1, 3],
];
/** 진술의 꼴: 0 일대일대응 · 1 값이 겹침 · 2 하나가 Y 밖 */
const SORTS = ["일대일대응", "값이 겹침", "하나가 Y 밖"] as const;
/** X, Y, 식 셋, 꼴 셋 */
type A = [xs: number[], ys: number[], es: string[], sorts: number[]];

const vals = (xs: readonly number[], e: string) => xs.map((x) => valueAt(e, x));
function sortOf(xs: readonly number[], ys: readonly number[], e: string) {
  const vs = vals(xs, e);
  const inY = vs.filter((v) => ys.includes(v)).length;
  const sep = distinct(vs).length === vs.length;
  if (inY === vs.length) return sep ? 0 : 1;
  return sep && inY === vs.length - 1 ? 2 : -1;
}
const linear = (e: string) => /^-?\d*x([+-]\d+)?$/.test(e);
/** 진술 셋의 꼴. 늘 «값이 겹침» 인 진술을 둔다 — Y 안인지만 보면 그것을 고른다(묶음의 «뺀 판단»). */
const PATTERNS = [
  [0, 1, 2],
  [1, 0, 2],
  [2, 1, 0],
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [2, 0, 1],
  [0, 2, 1],
  [1, 2, 0],
  [1, 1, 0],
  [0, 1, 1],
];
const L = ["ㄱ", "ㄴ", "ㄷ"];
/** 함숫값이 Y 안인지만 보고(겹침을 보지 않고) 고른 답 */
const onlyInY = (sorts: readonly number[]) =>
  L.filter((_, i) => sorts[i] === 0 || sorts[i] === 1).join(", ");

/**
 * X 마다 후보를 만들어 번갈아 내고, 정답 번호(정답보다 앞에 서는 오답의 수)로도 번갈아 낸다 — 앞의 후보가 한 X 나 한
 * 번호에 몰리지 않게. 답이 한 글자이면 앞에 설 수 있는 오답이 한 글자짜리뿐이어서 ③ 이 드물다.
 */
function candidates(): A[] {
  const per = SETS.map((xs, k) => [...candidatesOf(xs, k)].slice(0, 120));
  const mixed: A[] = [];
  for (let j = 0; j < 120; j++)
    for (const list of per) if (list[j]) mixed.push(list[j]!);
  const byMark = new Map<number, A[]>();
  for (const a of mixed) {
    const k = markOf(...a);
    byMark.set(k, [...(byMark.get(k) ?? []), a]);
  }
  const lists = [...byMark].sort((p, q) => q[0] - p[0]).map(([, v]) => v);
  const out: A[] = [];
  for (let j = 0; out.length < mixed.length; j++)
    for (const list of lists) if (list[j]) out.push(list[j]!);
  return out;
}
/** 정답이 설 번호(0 부터) — 지면에 나갈 오답 넷 가운데 정답보다 앞에 서는 것의 수 */
function markOf(
  xs: readonly number[],
  ys: readonly number[],
  es: readonly string[],
  sorts: readonly number[],
) {
  try {
    const { answer, wrong } = choices(xs, ys, es, sorts);
    return wrong
      .slice(0, 4)
      .filter(
        ([w]) =>
          w.length < answer.length ||
          (w.length === answer.length && w < answer),
      ).length;
  } catch {
    return -1;
  }
}
function* candidatesOf(xs: readonly number[], k: number): Generator<A> {
  const pool = exprPool();
  let i = k;
  {
    for (const r of spread(pool, `h2-0302-fin-${xs}`)) {
      const ys = distinct(vals(xs, r));
      if (ys.length !== xs.length || ys.some((y) => Math.abs(y) > 9)) continue;
      const by = [0, 1, 2].map((k) =>
        spread(
          pool.filter((e) => sortOf(xs, ys, e) === k),
          `h2-0302-fin-${xs}-${r}-${k}`,
        ),
      );
      const pattern = PATTERNS[i++ % PATTERNS.length]!;
      const used = new Set<string>();
      const es: string[] = [];
      for (const k of pattern) {
        const pick = [r, ...by[k]!].find(
          (e) =>
            sortOf(xs, ys, e) === k &&
            !used.has(`${vals(xs, e)}`) &&
            !es.includes(e),
        );
        if (!pick) break;
        used.add(`${vals(xs, pick)}`);
        es.push(pick);
      }
      if (es.length !== 3) continue;
      yield [[...xs], ys, es, pattern];
    }
  }
}
/**
 * 겹침 열쇠 — 식이 아니라 함숫값의 열로 견준다. Y 와 세 열을 함께 평행이동(Y 의 최솟값을 0 으로) · 부호(모두 −1 배)로
 * 맞추고 진술의 차례는 보지 않는다. 참인 것이 둘이면 그 짝만으로도 하나를 더 낸다(거짓 하나만 다른 문항을 같게 본다).
 */
function sameKeys(
  xs: readonly number[],
  ys: readonly number[],
  es: readonly string[],
  sorts: readonly number[],
) {
  const seqs = es.map((e) => vals(xs, e));
  const norm = (sign: number, pick: readonly number[][]) => {
    const yy = ys.map((y) => sign * y);
    const lo = Math.min(...yy);
    const Y = [...yy].map((y) => y - lo).sort((p, q) => p - q);
    const S = pick.map((s) => s.map((v) => sign * v - lo).join(",")).sort();
    return `${Y}|${S.join("/")}`;
  };
  const best = (pick: readonly number[][]) =>
    [norm(1, pick), norm(-1, pick)].sort()[0]!;
  // 참인 식의 꼴은 X 의 원소의 개수마다 한 번 — 간격만 다른 X 로 같은 꼴을 되풀이하지 않는다.
  const trueForms = es
    .filter((_, i) => sorts[i] === 0)
    .map((e) => `h2f2:fin-box-form:${formOf(xs, e)}|${xs.length}`);
  const keys = [
    `h2f2:fin-box:${best(seqs)}`,
    // 함숫값의 열 하나라도 (Y 와 함께) 같으면 같은 문항으로 본다(재검토 3 — 참 · 겹침의 열이 같은 두 문항).
    ...seqs.map((s) => `h2f2:fin-box-one:${best([s])}`),
    // 참인 식의 꼴(식의 종류 · X 위에서 일차식과 같은가 · 단조인가)과 X 의 원소의 개수가 같으면 같은 판단이다.
    ...trueForms,
  ];
  // 한 문항 안에서 열과 그 거꾸로가 같은 열쇠가 되기도 한다 — 한 번씩만.
  return [...new Set(keys)];
}
/** 인쇄된 X, Y 와 식 셋에서 다시 고른 답(check 와 같은 셈) */
function pickText(xt: string, yt: string, es: readonly string[]) {
  const [xs, ys] = [readList(xt), readList(yt)];
  const ok = es.map((e) => {
    const vs = vals(xs, e);
    return (
      vs.every((v) => ys.includes(v)) &&
      distinct(vs).length === vs.length &&
      ys.every((y) => vs.includes(y))
    );
  });
  const answer = L.filter((_, i) => ok[i]).join(", ");
  need(answer.length > 0, "옳은 것이 없다");
  return answer;
}
/** X 위에서 식의 꼴 — 식의 종류와, 함숫값이 X 위의 일차식과 같은가(꼭짓점이 X 밖) · 단조인가 · 꺾이는가 */
function formOf(xs: readonly number[], e: string) {
  const kind = /x\^2/.test(e) ? "quad" : e.includes("|") ? "abs" : "lin";
  const s = [...xs].sort((p, q) => p - q);
  const vs = s.map((x) => valueAt(e, x));
  const slopes = vs.slice(1).map((v, j) => (v - vs[j]!) / (s[j + 1]! - s[j]!));
  const shape = slopes.every((d) => d === slopes[0])
    ? "affine"
    : slopes.every((d) => d > 0) || slopes.every((d) => d < 0)
      ? "monotone"
      : "fold";
  return `${kind}|${shape}`;
}
/** 정답과 설명된 오답 — 정답 번호는 X · Y · 식으로 돌린다 */
const choices = (
  xs: readonly number[],
  ys: readonly number[],
  es: readonly string[],
  sorts: readonly number[],
) =>
  explained(
    sorts.map((k) => k === 0),
    students(xs, ys, es, sorts),
    seedOf(`${xs}|${ys}|${es}`),
  );
/** 함숫값이 Y 의 원소가 아닌 x */
const outside = (xs: readonly number[], ys: readonly number[], e: string) =>
  xs.find((x) => !ys.includes(valueAt(e, x)))!;
/** 잘못 아는 학생들 — Y 안만 봄 · 서로 다름만 봄 · 식의 꼴로 판단(일차식이면 된다 · 이차식 · 절댓값은 안 된다) */
function students(
  xs: readonly number[],
  ys: readonly number[],
  es: readonly string[],
  sorts: readonly number[],
): Student[] {
  const inY = (i: number) => sorts[i] !== 2;
  const sep = (i: number) => sorts[i] !== 1;
  const add: Record<string, [(i: number) => boolean, (i: number) => string]> = {
    inY: [
      inY,
      () =>
        "@은 함숫값이 모두 $Y$의 원소인 것만 보고 값이 겹쳐 $Y$의 원소가 다 쓰이지 않는 것을 보지 않아 넣었다.",
    ],
    sep: [
      sep,
      (i) => {
        const at = outside(xs, ys, es[i]!);
        return `@은 함숫값이 서로 다른 것만 보고 $f(${at})=${valueAt(es[i]!, at)}$이 $Y$의 원소가 아님을 보지 않아 넣었다.`;
      },
    ],
    line: [
      (i) => linear(es[i]!),
      () => "@은 일차식이어서 일대일대응이라고 보아 넣었다.",
    ],
  };
  const rising = (i: number) => {
    const vs = vals(xs, es[i]!);
    return vs.every((v, j) => !j || v > vs[j - 1]!);
  };
  const cut: Record<string, [(i: number) => boolean, string]> = {
    form: [
      (i) => !linear(es[i]!),
      "@은 이차식이나 절댓값이 든 식이어서 일대일대응이 아니라고 보아 뺐다.",
    ],
    quad: [
      (i) => /x\^2/.test(es[i]!),
      "@은 이차식이어서 일대일대응이 아니라고 보아 뺐다.",
    ],
    abs: [
      (i) => es[i]!.includes("|"),
      "@은 절댓값이 든 식이어서 일대일대응이 아니라고 보아 뺐다.",
    ],
    rise: [
      (i) => !rising(i),
      "@은 $x$의 값이 커질 때 함숫값이 차례로 커지지 않으므로 일대일대응이 아니라고 보아 뺐다.",
    ],
  };
  const make = (adds: string[], cuts: string[], only = false): Student => ({
    // only: 식의 꼴만으로 판단한다(일차식이면 넣고 아니면 뺀다)
    sees: (i) => {
      if (cuts.some((k) => cut[k]![0](i))) return false;
      if (only) return linear(es[i]!);
      return sorts[i] === 0 || adds.some((k) => add[k]![0](i));
    },
    because: (i, took) => {
      if (!took) return cut[cuts.find((k) => cut[k]![0](i))!]![1];
      const k = only ? "line" : adds.find((a) => add[a]![0](i))!;
      return add[k]![1](i);
    },
  });
  return [
    make(["inY"], []),
    make(["sep"], []),
    make([], ["quad"]),
    make([], ["abs"]),
    make([], ["rise"]),
    make(["line"], ["form"], true),
    make(["inY", "sep"], []),
    make(["inY"], ["quad"]),
    make(["inY"], ["abs"]),
    make(["inY"], ["rise"]),
    make(["sep"], ["quad"]),
    make(["sep"], ["abs"]),
    make(["sep"], ["rise"]),
  ];
}

function line(xs: readonly number[], e: string) {
  return xs.map((x) => `$f(${x})=${valueAt(e, x)}$`).join(", ");
}

export const finiteBox = spec<A>({
  key: "finite-bijection-statements",
  format: "객관식",
  difficulty: "기본",
  title: "유한집합 사이의 일대일대응인 식 고르기",
  ability: "understanding",
  plan: "식마다 X 의 원소의 함숫값을 모두 구해 Y 의 원소를 한 번씩 빠짐없이 쓰는지 본다.",
  why: "일대일대응은 X 의 서로 다른 원소에 Y 의 서로 다른 원소가 대응하고 Y 의 원소가 모두 함숫값이어야 한다. 식의 꼴이 아니라 함숫값으로 판단한다.",
  concepts: [1, 2],
  pre: [FUNC, RANGE],
  idle: {
    slots: [2, 3, 4],
    why: "<보기>의 세 식은 저마다 함숫값으로 참 · 거짓이 정해진다. 거짓인 식의 수를 조금 바꾸어도 값이 겹치거나 Y 밖으로 나가는 일은 대개 그대로여서 답이 그대로다. X, Y 를 바꾸면 답이 바뀐다.",
  },
  bundle: "판별(식 · 그래프 · 유한)",
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 <보기>의 식 가운데 $X$에서 $Y$로의 일대일대응을 나타내는 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $f(x)=@$\nㄴ. $f(x)=@$\nㄷ. $f(x)=@$",
  args: [],
  more: {
    domain:
      "X 는 원소 셋 · 넷인 정수의 집합 여덟, Y 는 한 식의 함숫값의 집합, 식은 일차식 · 이차식 · 절댓값이 든 식",
    when: "참인 진술이 하나 또는 둘이고, 거짓 진술에 값이 겹치는 식이 하나 이상 있다(값은 서로 다르지만 하나가 Y 밖인 식은 더러). 세 식의 함숫값 표가 서로 다르고, 잘못 아는 학생의 판단으로 설명되는 오답이 넷 이상이다.",
    // 참인 진술이 둘이면 겹치는 식(늘 일차식이 아니다)과 함께 잘못 아는 학생의 판단이 넷으로 갈리지 않아 대개 걸러진다.
    branch: "참인 식이 이차식 / 절댓값이 든 식 / 참인 진술이 둘",
    load: "함숫값의 절댓값 9 이하",
    // 3b13bc954 재검토를 모두 지난 일곱 문항 — 글자까지 그대로 둔다(`pinned`).
    each: () =>
      pinned(candidates(), [
        '[[-1,0,1],[-2,-1,0],["x^2+x-2","-x-1","|x+1|-2"],[1,0,0]]',
        '[[-2,-1,2],[-2,0,4],["-2x+2","x^2+x-2","x^2-x-2"],[2,0,1]]',
        '[[-1,0,1,3],[1,2,3,5],["x^2-2x+2","2x+3","|x+2|"],[1,2,0]]',
        '[[-1,0,2,3],[-2,-1,2,7],["x^2-2","x-1","-x^2+2x+2"],[0,2,1]]',
        '[[-1,0,2,3],[-2,-1,0,1],["-x^2+2x+1","|x+1|-2","|x|-2"],[1,2,0]]',
        '[[-1,0,2],[-1,0,8],["|x-1|-2","|x+2|-2","x^2+2x"],[1,2,0]]',
        '[[-1,0,2],[2,3,4],["|x|+2","|x-1|+2","-2x+2"],[0,1,2]]',
      ]),
    test: (xs, ys, es) =>
      (es.some((e) => vals(xs, e).some((v) => Math.abs(v) > 9)) &&
        "함숫값이 큼") ||
      (es.filter((e) => sortOf(xs, ys, e) === 0).every(linear) &&
        "참인 식이 모두 일차식") ||
      // X, Y 의 수 하나를 바꾸어도 답이 같으면 그 수가 답을 정하지 않는다(X 가 0 에 대칭이면 생긴다).
      (steady([listText(xs), listText(ys)], ([xt, yt]) =>
        pickText(xt!, yt!, es),
      ) &&
        "X, Y 의 수 하나를 바꾸어도 답이 같음") ||
      (() => {
        const { answer, wrong } = choices(
          xs,
          ys,
          es,
          es.map((e) => sortOf(xs, ys, e)),
        );
        return explainedFault(answer, wrong);
      })(),
    twin: (xs, ys, es) => `${xs}|${ys}|${es}`,
    same: sameKeys,
    count: 10,
    drop: (_xs, _ys, _es, sorts) => onlyInY(sorts),
    audit: (xs, ys, es, sorts) => {
      for (const [i, e] of es.entries())
        if (sortOf(xs, ys, e) !== sorts[i])
          return `${i + 1}째 진술의 꼴이 다름`;
      if (!sorts.includes(0)) return "참인 진술이 없음";
      if (new Set(es.map((e) => `${vals(xs, e)}`)).size !== 3) return "같은 표";
      return false;
    },
  },
  make(xs, ys, es, sorts) {
    const say = (i: number) => {
      const e = es[i]!;
      const vs = vals(xs, e);
      if (sorts[i] === 0)
        return `${L[i]}. ${line(xs, e)}이므로 $Y$의 원소가 한 번씩 빠짐없이 함숫값이 되어 일대일대응이다.`;
      if (sorts[i] === 1) {
        const v = vs.find((y, j) => vs.indexOf(y) !== j)!;
        const two = xs.filter((x) => valueAt(e, x) === v);
        return `${L[i]}. ${line(xs, e)}이므로 $f(${two[0]})=f(${two[1]})$이어서 일대일함수가 아니다.`;
      }
      const at = xs.find((x) => !ys.includes(valueAt(e, x)))!;
      return `${L[i]}. ${line(xs, e)}이고 $f(${at})=${valueAt(e, at)}$은 $Y$의 원소가 아니므로 $X$에서 $Y$로의 함수가 아니다.`;
    };
    const { answer, wrong } = choices(xs, ys, es, sorts);
    return {
      branch:
        sorts.filter((k) => k === 0).length !== 1
          ? "참인 진술이 둘"
          : es[sorts.indexOf(0)]!.includes("|")
            ? "참인 식이 절댓값이 든 식"
            : "참인 식이 이차식",
      slots: [listText(xs), listText(ys), ...es],
      answer,
      steps: [
        `$X$에서 $Y$로의 일대일대응이려면 $X$의 원소의 함숫값이 모두 $Y$의 원소이고, 서로 다른 원소에 서로 다른 값이 대응하며, $Y$의 원소가 모두 함숫값이어야 한다.`,
        say(0),
        say(1),
        say(2),
        `따라서 일대일대응인 것은 ${answer}이다.`,
      ],
      wrong,
    };
  },
  check([xt, yt, ...es]) {
    // 인쇄된 X, Y 와 식 셋을 읽어 함숫값이 Y 의 원소를 한 번씩 빠짐없이 쓰는 식을 고른다.
    const [xs, ys] = [readList(String(xt)), readList(String(yt))];
    need(es.length === 3, "식이 셋이 아니다");
    const ok = es.map((e) => {
      const vs = vals(xs, String(e));
      return (
        vs.every((v) => ys.includes(v)) &&
        distinct(vs).length === vs.length &&
        ys.every((y) => vs.includes(y))
      );
    });
    const answer = L.filter((_, i) => ok[i]).join(", ");
    need(answer.length > 0, "옳은 것이 없다");
    return res(answer, []);
  },
});
