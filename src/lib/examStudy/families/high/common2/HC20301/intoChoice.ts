/**
 * 기본 · 객관식 — 두 집합 X, Y에서 X에서 Y로의 함수인 식 고르기.
 * 결정적인 판단: X의 «모든» 원소의 함숫값이 Y의 원소여야 한다. 치역은 Y와 같지 않아도 된다(공역의 부분집합).
 * 오답은 X의 한 원소에서만 함숫값이 Y 밖으로 나간다(나머지 원소만 확인하면 함수로 보인다).
 * 열 문항 가운데 여섯 이상은 정답의 치역이 Y의 진부분집합이다 — «치역이 공역과 같아야 함수»라고 잘못 알면 정답을 버린다.
 * 그 가운데 셋 이상은 «Y의 모든 원소를 값으로 가지지만 한 원소의 값이 Y 밖인 식»을 보기에 넣는다(그 오해가 고르는 보기).
 * Y에서 치역 밖의 원소마다 «그 원소를 하나 옮기면 함수가 되는 오답»을 둔다 — 그래야 그 원소도 답을 가른다.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import {
  distinct,
  exprPool,
  listText,
  readList,
  tableKey,
  valueAt,
} from "./kit";

const FUNC = "m2-04-01-c2";
const NOT = "m2-04-01-c7";

const SETS = [
  [-1, 0, 1],
  [0, 1, 2],
  [-1, 1, 2],
  [-2, 0, 1],
  [-2, 1, 3],
  [0, 2, 3],
  [-1, 0, 1, 2],
  [-2, -1, 1, 2],
  [0, 1, 2, 3],
  [-2, -1, 0, 2],
  [-3, -1, 1, 3],
  [-1, 0, 2, 3],
  // 원소가 넷이고 간격이 다른 집합 — 함숫값이 두 가지뿐인 정답(Y를 다 채우는 오답이 생기는 꼴)의 같은 수 열쇠가
  // 둘뿐이라 «Y를 다 채우는 오답» 문항이 둘에 그쳤다(재검토 4).
  [-2, 0, 1, 3],
  [-2, -1, 2, 3],
];
const KINDS = [
  "치역이 Y와 같음",
  "치역이 Y의 진부분집합",
  "Y를 다 채우는 오답",
] as const;
/** X, Y, 식 다섯(첫째가 정답), 갈래 */
type A = [xs: number[], ys: number[], es: string[], kind: number];
const outside = (xs: readonly number[], ys: readonly number[], e: string) =>
  xs.filter((x) => !ys.includes(valueAt(e, x)));
const choice = (e: string) => `$f(x)=${e}$`;
/** 공용 변조가 발문의 수에 하는 일: 음이 아닌 수는 1을 더하고 음수는 절댓값에 1을 더한다. */
const moved = (v: number) => (v >= 0 ? v + 1 : v - 1);
/** Y를 다 채우는 오답: 한 원소에서만 Y 밖이고 나머지 원소의 값이 Y를 다 채운다. */
const fills = (xs: readonly number[], ys: readonly number[], e: string) => {
  const out = outside(xs, ys, e);
  return (
    out.length === 1 &&
    distinct(xs.filter((x) => x !== out[0]).map((x) => valueAt(e, x)))
      .length === ys.length
  );
};

function* candidates(): Generator<A> {
  const pool = exprPool();
  for (const xs of SETS)
    for (const r of spread(pool, `h2-0301-into-${xs}`)) {
      const range = distinct(xs.map((x) => valueAt(r, x)));
      if (range.length < 2) continue;
      // X의 원소를 옮기면 정답이 그 자리에서 Y 밖으로 나가야 X의 원소가 답을 가른다.
      const shifted = xs.map(moved).filter((m) => !xs.includes(m));
      const near: number[] = [];
      for (let v = range[0] - 2; v <= range[range.length - 1] + 2; v++)
        if (!range.includes(v)) near.push(v);
      const extras = [
        [],
        ...near.map((v) => [v]),
        ...near.flatMap((v, i) => near.slice(i + 1).map((w) => [v, w])),
      ];
      for (const extra of spread(extras, `h2-0301-into-extra-${xs}-${r}`)) {
        const ys = distinct([...range, ...extra]);
        if (ys.length > 5 || ys.some((y) => Math.abs(y) > 9)) continue;
        if (shifted.some((m) => ys.includes(valueAt(r, m)))) continue;
        const wrong = pool.filter(
          (e) => e !== r && outside(xs, ys, e).length === 1,
        );
        // 치역 밖 원소 e를 옮긴 Y에서 함수가 되는 오답: 밖으로 나간 값이 옮긴 수이고 e를 값으로 쓰지 않는다.
        // 옮긴 수가 이미 Y에 있으면 Y의 원소가 겹쳐 그 변조는 읽히지 않으므로 오답이 필요 없다.
        const covers = extra
          .filter((e) => !ys.includes(moved(e)))
          .map(
            (e) =>
              spread(
                wrong.filter((w) => {
                  const at = outside(xs, ys, w)[0];
                  return (
                    valueAt(w, at) === moved(e) &&
                    !xs.some((x) => valueAt(w, x) === e)
                  );
                }),
                `h2-0301-into-cover-${xs}-${r}-${e}`,
              )[0],
          );
        if (covers.some((c) => !c) || new Set(covers).size !== covers.length)
          continue;
        for (let kind = 0; kind < KINDS.length; kind++) {
          if ((kind === 0) !== (extra.length === 0)) continue;
          const pick = [...covers];
          // 보기끼리 X에서의 값이 모두 같으면 계산하지 않고 함께 지울 수 있으므로 같은 값의 보기는 하나만 둔다(재검토 3).
          const vals = (e: string) => `${xs.map((x) => valueAt(e, x))}`;
          const taken = new Set([r, ...pick].map(vals));
          if (taken.size !== pick.length + 1) continue;
          // 치역이 Y의 진부분집합인 갈래(1 · 2)는 «Y의 원소를 모두 값으로 가지지만 한 값이 Y 밖» 인 보기를 둔다 —
          // 2는 반드시, 1은 있으면(재검토 4: 셋 이상).
          if (kind > 0) {
            const trap = spread(
              wrong.filter(
                (w) =>
                  !pick.includes(w) && fills(xs, ys, w) && !taken.has(vals(w)),
              ),
              `h2-0301-into-trap-${xs}-${r}-${extra}`,
            )[0];
            if (!trap && kind === 2) continue;
            if (trap) {
              pick.push(trap);
              taken.add(vals(trap));
            }
          }
          const used = new Map<number, number>();
          for (const w of pick)
            used.set(
              outside(xs, ys, w)[0],
              (used.get(outside(xs, ys, w)[0]) ?? 0) + 1,
            );
          for (const w of spread(
            wrong,
            `h2-0301-into-near-${xs}-${r}-${extra}-${kind}`,
          )) {
            if (pick.length === 4) break;
            if (
              pick.includes(w) ||
              (kind === 0 && fills(xs, ys, w)) ||
              taken.has(vals(w))
            )
              continue;
            const at = outside(xs, ys, w)[0];
            if ((used.get(at) ?? 0) >= Math.ceil(4 / xs.length)) continue;
            pick.push(w);
            taken.add(vals(w));
            used.set(at, (used.get(at) ?? 0) + 1);
          }
          if (pick.length === 4)
            yield [
              xs,
              ys,
              [r, ...spread(pick, `h2-0301-into-order-${r}-${pick}`)],
              kind,
            ];
        }
      }
    }
}

export const intoChoice = spec<A>({
  key: "function-into-codomain-choice",
  format: "객관식",
  difficulty: "기본",
  title: "X에서 Y로의 함수인 식 고르기",
  ability: "understanding",
  plan: "보기의 식마다 X의 모든 원소의 함숫값을 구해 Y의 원소인지 확인한다. 치역이 Y를 다 채우는지는 보지 않는다.",
  why: "X의 원소 가운데 하나라도 함숫값이 Y에 없으면 X에서 Y로의 함수가 아니다. 치역은 공역 Y의 부분집합이면 된다.",
  concepts: [1, 2],
  pre: [FUNC, NOT],
  bundle: "공역 안",
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 $X$에서 $Y$로의 함수인 것은?",
  args: [],
  more: {
    domain:
      "X는 원소 셋 · 넷인 집합 열두 가지, 식은 일차식 · 이차식 · 절댓값이 든 식, Y는 정답의 치역에 수를 0 ~ 2개 더한 것",
    when: "Y의 원소가 다섯 이하이다. X의 원소를 옮기면 정답이 Y 밖으로 나가고, Y에서 치역 밖의 원소마다 그 원소를 옮기면 함수가 되는 오답이 있다. 오답 넷은 X의 한 원소에서만 Y 밖으로 나간다.",
    branch: KINDS.join(" / "),
    load: "함숫값의 절댓값 9 이하",
    each: candidates,
    test: (xs, _ys, es) =>
      es.some((e) => xs.some((x) => Math.abs(valueAt(e, x)) > 9)) &&
      "함숫값이 큼",
    twin: (xs, ys, es) => `${xs}|${ys}|${es[0]}`,
    same: (xs, _ys, es) => [
      `h2f1:into:${tableKey(
        xs,
        xs.map((x) => valueAt(es[0], x)),
      )}`,
    ],
    count: 10,
    audit: (xs, ys, es, kind) => {
      if (outside(xs, ys, es[0]).length) return "정답이 함수가 아님";
      for (const e of es.slice(1))
        if (outside(xs, ys, e).length !== 1)
          return `오답 ${e}이 한 원소에서만 나가지 않음`;
      const range = distinct(xs.map((x) => valueAt(es[0], x)));
      if ((kind === 0) !== (range.length === ys.length))
        return "갈래와 치역이 맞지 않음";
      if (kind === 2 && !es.slice(1).some((e) => fills(xs, ys, e)))
        return "Y를 다 채우는 오답이 없음";
      return false;
    },
  },
  make(xs, ys, es, kind) {
    const [r, ...rest] = es;
    const range = distinct(xs.map((x) => valueAt(r, x)));
    const rows = xs.map((x) => `$f(${x})=${valueAt(r, x)}$`).join(", ");
    return {
      branch: KINDS[kind],
      slots: [listText(xs), listText(ys)],
      answer: choice(r),
      steps: [
        `$X$에서 $Y$로의 함수이려면 $X$의 모든 원소의 함숫값이 $Y$의 원소여야 한다.`,
        `$f(x)=${r}$이면 ${rows}이고 모두 $Y$의 원소이므로 $X$에서 $Y$로의 함수이다.`,
        range.length < ys.length
          ? `이때 치역은 $\\{${listText(range)}\\}$이고 공역 $Y$의 부분집합이면 되므로 $Y$와 같지 않아도 된다.`
          : `이때 치역은 $\\{${listText(range)}\\}$이다.`,
        `나머지 식은 $X$의 한 원소에서 함숫값이 $Y$의 원소가 아니므로 $X$에서 $Y$로의 함수가 아니다.`,
      ],
      wrong: rest.map((e) => {
        const at = outside(xs, ys, e)[0];
        const v = valueAt(e, at);
        return [
          choice(e),
          fills(xs, ys, e)
            ? `나머지 원소의 함숫값이 $Y$의 원소를 모두 채우므로 치역이 공역과 같아 함수라고 보았다. $f(${at})=${v}$는 $Y$의 원소가 아니다.`
            : `$x=${at}$일 때 $f(${at})=${v}$는 $Y$의 원소가 아닌데 나머지 원소만 확인했다.`,
        ] as const;
      }),
    };
  },
  check([xsText, ysText], _form, choices) {
    // 인쇄된 X, Y와 보기의 식을 읽어 X의 모든 원소의 함숫값이 Y에 드는 보기를 찾는다.
    const [xs, ys] = [readList(String(xsText)), readList(String(ysText))];
    const ok = choices.filter((c) => {
      const m = /f\(x\)=([^$]+)\$/.exec(c);
      if (!m) throw Error(`보기를 읽지 못했다: ${c}`);
      return !outside(xs, ys, m[1]).length;
    });
    need(ok.length === 1, `함수인 보기가 ${ok.length}개`);
    return res(ok[0], []);
  },
});
