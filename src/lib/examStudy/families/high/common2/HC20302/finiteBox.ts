/**
 * 기본 · 객관식(ㄱㄴㄷ) — 원소가 셋 · 넷인 두 집합 X, Y 와 식 셋. X 에서 Y 로의 일대일대응인 것만 고른다.
 * 결정적인 판단: X 의 원소마다 함숫값을 구해 «모두 Y 의 원소인가(X 에서 Y 로의 함수)», «서로 다른가(일대일)»,
 * «Y 의 원소를 빠짐없이 쓰는가(치역 = 공역)» 를 본다. X, Y 의 원소의 개수가 같아 둘째와 셋째는 함께 맞거나 함께 틀린다.
 * 거짓 진술은 둘 — 값이 겹치는 식(모두 Y 안), 값은 서로 다르지만 하나가 Y 밖인 식(일대일만 보면 고른다).
 * 참 진술에는 이차식 · 절댓값이 든 식도 넣는다 — «이차함수는 일대일대응이 아니다» 로 외우면 틀린다.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { boxed } from "../../common1/kit";
import {
  distinct,
  exprPool,
  listText,
  readList,
  tableKey,
  valueAt,
} from "./kit";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

const SETS = [
  [-1, 0, 2],
  [-2, 0, 1],
  [0, 1, 3],
  [-1, 1, 2],
  [-2, -1, 1],
  [-1, 0, 1, 3],
  [-2, 0, 1, 2],
  [-1, 0, 2, 3],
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
/** 진술 셋의 꼴. 늘 «하나가 Y 밖» 인 진술을 둔다 — 일대일만 보면 그것을 고른다(묶음의 «뺀 판단»). */
const PATTERNS = [
  [0, 1, 2],
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 0],
  [0, 0, 2],
  [2, 0, 0],
  [2, 0, 1],
  [0, 2, 1],
  [1, 2, 0],
];
const L = ["ㄱ", "ㄴ", "ㄷ"];
/** 서로 다른 값만 보고(Y 밖을 보지 않고) 고른 답 */
const onlyOne = (sorts: readonly number[]) =>
  L.filter((_, i) => sorts[i] === 0 || sorts[i] === 2).join(", ");

function* candidates(): Generator<A> {
  const pool = exprPool();
  let i = 0;
  for (const xs of SETS)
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
      yield [xs, ys, es, pattern];
    }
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
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 <보기>의 함수 $f$ 가운데 $X$에서 $Y$로의 일대일대응인 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $f(x)=@$\nㄴ. $f(x)=@$\nㄷ. $f(x)=@$",
  args: [],
  more: {
    domain:
      "X 는 원소 셋 · 넷인 정수의 집합 여덟, Y 는 한 식의 함숫값의 집합, 식은 일차식 · 이차식 · 절댓값이 든 식",
    when: "참인 진술이 하나 또는 둘이고, 거짓 진술 가운데 값이 겹치는 식과 값은 서로 다르지만 하나가 Y 밖인 식이 고루 있다. 세 식의 함숫값 표가 서로 다르다.",
    branch: "참인 진술이 하나 / 둘",
    load: "함숫값의 절댓값 9 이하",
    each: candidates,
    test: (xs, ys, es) =>
      (es.some((e) => vals(xs, e).some((v) => Math.abs(v) > 9)) &&
        "함숫값이 큼") ||
      (es.filter((e) => sortOf(xs, ys, e) === 0).every(linear) &&
        "참인 식이 모두 일차식"),
    twin: (xs, ys, es) => `${xs}|${ys}|${es}`,
    same: (xs, _ys, es, sorts) => [
      `h2f2:fin-box:${sorts}|${tableKey(xs, vals(xs, es[sorts.indexOf(0)]!))}`,
    ],
    count: 10,
    drop: (_xs, _ys, _es, sorts) => onlyOne(sorts),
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
    const reason = (i: number): string => {
      const e = es[i]!;
      if (sorts[i] === 0)
        return `${L[i]}의 함숫값이 $Y$의 원소를 한 번씩 모두 쓰는데 식의 꼴만 보고 일대일대응이 아니라고 보았다.`;
      if (sorts[i] === 1)
        return `${L[i]}에서 함숫값이 모두 $Y$의 원소인 것만 보고 값이 겹치는 것을 보지 않았다.`;
      const at = xs.find((x) => !ys.includes(valueAt(e, x)))!;
      return `${L[i]}에서 함숫값이 서로 다른 것만 보고 $f(${at})=${valueAt(e, at)}$이 $Y$의 원소가 아님을 보지 않았다.`;
    };
    const { answer, wrong } = boxed(
      sorts.map((k) => k === 0),
      [reason(0), reason(1), reason(2)],
    );
    return {
      branch:
        sorts.filter((k) => k === 0).length === 1
          ? "참인 진술이 하나"
          : "참인 진술이 둘",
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
