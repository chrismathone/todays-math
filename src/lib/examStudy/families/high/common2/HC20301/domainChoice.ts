/**
 * 응용 · 객관식 — 집합 U의 부분집합 X에서 Y로의 함수가 되게 하는 X 가운데 원소가 가장 많은 것.
 * 결정적인 판단: 정의역의 원소는 함숫값이 Y의 «원소»인 수만 될 수 있고, 그런 수는 모두 넣어야 원소가 가장 많다.
 * 묶음 «공역 안»에 더하는 판단: Y를 최솟값과 최댓값 사이의 구간으로 보면(빼면) 함숫값이 Y의 원소 사이에 떨어지는
 * 수까지 들어온다 — 그 집합이 오답 하나이고 `drop`이다.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import {
  distinct,
  exprPool,
  listText,
  readList,
  steady,
  tableKey,
  valueAt,
} from "./kit";

const FUNC = "m2-04-01-c2";
const NOT = "m2-04-01-c7";

const UNIVERSES = [
  [-2, -1, 0, 1, 2],
  [-1, 0, 1, 2, 3],
  [-2, -1, 0, 1, 2, 3],
  [-3, -2, -1, 0, 1, 2],
  [0, 1, 2, 3, 4],
];
/** U, f, Y */
type A = [us: number[], f: string, ys: number[]];
const best = (us: readonly number[], f: string, ys: readonly number[]) =>
  us.filter((u) => ys.includes(valueAt(f, u)));
const between = (us: readonly number[], f: string, ys: readonly number[]) =>
  us.filter(
    (u) => valueAt(f, u) >= Math.min(...ys) && valueAt(f, u) <= Math.max(...ys),
  );
const setText = (xs: readonly number[]) => `$\\{${listText(xs)}\\}$`;
const readSet = (c: string) => {
  const m = /^\$\\\{(.*)\\\}\$$/.exec(c.trim());
  if (!m) throw Error(`보기를 읽지 못했다: ${c}`);
  return readList(m[1]);
};
type Wrong = readonly [string, string];
/**
 * 흔한 계산 실수로 얻는 함숫값과 그 실수: 절댓값을 벗기지 않음 · 음수의 제곱을 음수로 계산함.
 * 그 실수로 값이 달라지지 않는 자리면 undefined.
 */
function slip(f: string, u: number): readonly [number, string] | undefined {
  if (f.includes("|")) {
    const raw = valueAt(f.replace(/\|([^|]+)\|/, "($1)"), u);
    return raw !== valueAt(f, u)
      ? [raw, "절댓값을 벗기지 않고 계산해"]
      : undefined;
  }
  const a = (valueAt(f, 1) + valueAt(f, -1)) / 2 - valueAt(f, 0);
  if (u >= 0 || !a) return undefined;
  return [valueAt(f, u) - 2 * a * u * u, `$(${u})^2$을 $${-u * u}$로 계산해`];
}
const rangeOf = (us: readonly number[], f: string, ys: readonly number[]) =>
  distinct(best(us, f, ys).map((u) => valueAt(f, u)));
/**
 * 오답 넷: 구간으로 봄 · 정의역 대신 치역 · 정답의 진부분집합(같은 함숫값의 두 원소 가운데 하나만 · 계산 실수로 뺌)
 * · 계산 실수로 넣음(없으면 U를 그대로). 오답의 까닭은 그 보기가 나오는 실수이다.
 */
function wrongs(
  us: readonly number[],
  f: string,
  ys: readonly number[],
): Wrong[] {
  const m = best(us, f, ys);
  const out: Wrong[] = [];
  const add = (xs: number[], why: string) => {
    const t = setText(distinct(xs));
    if (xs.length && t !== setText(m) && !out.some((w) => w[0] === t))
      out.push([t, why]);
    return out.some((w) => w[0] === t);
  };
  const nums = (xs: readonly number[]) => xs.map((u) => `$${u}$`).join(", ");
  // 오답마다 그 실수를 U의 모든 원소에 똑같이 써서 끝까지 구한 집합이다.
  const b = between(us, f, ys);
  const gaps = b.filter((u) => !m.includes(u));
  if (gaps.length)
    add(
      b,
      `$Y$를 $${Math.min(...ys)}$ 이상 $${Math.max(...ys)}$ 이하의 수로 보아, 함숫값이 그 사이에 있는 ${gaps
        .map((u) => `$f(${u})=${valueAt(f, u)}$`)
        .join(", ")}인 ${nums(gaps)}까지 넣었다.`,
    );
  add(
    rangeOf(us, f, ys),
    `정의역 $X$의 원소를 구해야 하는데 $Y$에 드는 함숫값을 모은 치역을 구했다.`,
  );
  // 정답의 진부분집합 ㄱ: Y의 원소 하나에 대응하는 x를 하나씩만 고른다(같은 함숫값의 원소마다 작은 것만).
  const once = m.filter(
    (u) => !m.some((v) => v < u && valueAt(f, v) === valueAt(f, u)),
  );
  const dup = m.filter((u) => !once.includes(u));
  let sub = false;
  if (dup.length)
    sub = add(
      once,
      `${dup
        .map((u) => {
          const v = once.find((w) => valueAt(f, w) === valueAt(f, u))!;
          return `$f(${v})=f(${u})=${valueAt(f, u)}$`;
        })
        .join(
          ", ",
        )}인데 $Y$의 원소 하나에 대응하는 $x$를 하나씩만 골라 ${nums(dup)}를 넣지 않았다.`,
    );
  // 계산 실수를 모든 원소에 똑같이 쓴 집합: 정답보다 원소가 적거나(진부분집합 ㄴ) 다른 원소가 든다.
  const moved = us.filter((u) => slip(f, u) !== undefined);
  if (moved.length) {
    const how = slip(f, moved[0])![1].includes("절댓값")
      ? "절댓값을 벗기지 않고 계산해"
      : "음수의 제곱을 음수로 계산해";
    const seen = us.filter((u) =>
      ys.includes(slip(f, u)?.[0] ?? valueAt(f, u)),
    );
    const text = `${how} ${moved.map((u) => `$f(${u})=${slip(f, u)![0]}$`).join(", ")}로 보고, 그 함숫값이 $Y$의 원소인 수만 모았다.`;
    if (
      seen.length &&
      seen.every((u) => m.includes(u)) &&
      seen.length < m.length
    )
      sub = add(seen, text) || sub;
    else if (seen.length) add(seen, text);
  }
  if (out.length < 4)
    add(
      [...us],
      `함숫값이 $Y$의 원소인지 확인하지 않고 $U$를 그대로 정의역으로 보았다.`,
    );
  return sub ? out.slice(0, 4) : [];
}
const solveSlots = ([fText, ysText, usText]: readonly string[]) =>
  listText(best(readList(usText), String(fText), readList(ysText)));

function* candidates(): Generator<A> {
  const pool = exprPool().filter(
    (e) => !/^-?\d*x[+-]?\d*$/.test(e) || e.includes("|"),
  );
  for (const us of UNIVERSES)
    for (const f of spread(pool, `h2-0301-domain-${us}`)) {
      const vs = distinct(us.map((u) => valueAt(f, u)));
      if (vs.length < 3) continue;
      // Y: 함숫값 가운데 몇 개와 함숫값이 아닌 수 하나
      for (let mask = 1; mask < 1 << vs.length; mask++) {
        const hit = vs.filter((_, i) => mask & (1 << i));
        if (hit.length < 2 || hit.length > 3) continue;
        const free = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].find(
          (y) =>
            !vs.includes(y) && y > Math.min(...hit) && y < Math.max(...hit),
        );
        const ys = distinct(free === undefined ? hit : [...hit, free]);
        yield [us, f, ys];
      }
    }
}

export const domainChoice = spec<A>({
  key: "largest-domain-into-codomain",
  format: "객관식",
  difficulty: "응용",
  title: "함수가 되게 하는 정의역 가운데 원소가 가장 많은 것",
  ability: "reasoning",
  plan: "U의 원소마다 함숫값을 구해 Y의 원소인 수만 모은다.",
  why: "함숫값이 Y의 원소인 수는 모두 넣고, Y의 원소 사이에 떨어지는 함숫값의 수는 빼야 한다.",
  concepts: [1, 2],
  pre: [FUNC, NOT],
  bundle: "공역 안",
  prompt:
    "함수 $f(x)=@$의 공역이 $Y=\\{@\\}$이고 정의역 $X$가 집합 $U=\\{@\\}$의 부분집합일 때, 정의역 $X$가 될 수 있는 집합 가운데 원소의 개수가 가장 많은 것은?",
  args: [],
  more: {
    domain:
      "U는 연이은 정수 다섯 · 여섯, f는 이차식 · 절댓값이 든 식, Y는 함숫값 둘 · 셋과 그 사이의 함숫값이 아닌 수 하나",
    when: "원소가 가장 많은 X가 둘 이상의 원소를 갖고 U와 같지 않다. Y를 구간으로 본 집합이 답과 다르다. 보기에 정답의 진부분집합과 치역이 있다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "치역 보기가 U의 부분집합 / 치역 보기에 U 밖의 수가 있음",
    load: "함숫값의 절댓값 9 이하",
    each: candidates,
    test: (us, f, ys) => {
      const m = best(us, f, ys);
      return (
        (us.some((u) => Math.abs(valueAt(f, u)) > 9) && "함숫값이 큼") ||
        (ys.some((y) => Math.abs(y) > 9) && "Y의 수가 큼") ||
        ((m.length < 2 || m.length === us.length) && "답의 원소 수") ||
        (between(us, f, ys).length === m.length && "구간으로 보아도 같음") ||
        (wrongs(us, f, ys).length < 4 && "오답이 모자람") ||
        (!wrongs(us, f, ys).some(([t]) => t === setText(rangeOf(us, f, ys))) &&
          "치역 보기가 없음") ||
        (steady([f, listText(ys), listText(us)], solveSlots) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (us, f, ys) => `${us}|${f}|${ys}`,
    // U와 식을 함께 옮기거나 뒤집고, 함숫값과 Y를 함께 옮기거나 부호를 바꾸거나 배수로 한 것은 같은 문항이다.
    // Y의 수 가운데 U에서의 함숫값이 아닌 것과, 함숫값이 Y 밖인 U의 원소는 답을 바꾸지 않으므로 빼고도 견준다(검토 8 · 9 · 10).
    same: (us, f, ys) => {
      const vs = us.map((u) => valueAt(f, u));
      const hit = ys.filter((y) => vs.includes(y));
      const m = best(us, f, ys);
      return [
        `h2f1:domain:${tableKey(us, vs, hit)}`,
        `h2f1:domain-in:${tableKey(
          m,
          m.map((u) => valueAt(f, u)),
          hit,
        )}`,
        // Y를 뺀 «U에서의 함숫값의 줄»(뒤집기 · 부호 · 더하기를 맞춤) — Y의 수 하나만 다른 두 문항(HC20301 셋째 검토 4:
        // 72·74, 75·77, 73·75, 76·80)은 구하는 함숫값이 모두 같다.
        `h2f1:domain-line:${tableKey(us, vs)}`,
      ];
    },
    count: 10,
    drop: (us, f, ys) => setText(between(us, f, ys)),
    audit: (us, f, ys) => {
      const m = best(us, f, ys);
      for (const [t] of wrongs(us, f, ys)) {
        const xs = readSet(t);
        // 오답은 함수가 안 되거나(Y 밖의 함숫값) 함수가 되지만 원소가 더 적다.
        const fine = xs.every(
          (x) => us.includes(x) && ys.includes(valueAt(f, x)),
        );
        if (fine && xs.length >= m.length) return `오답 ${t}도 답이 됨`;
      }
      return false;
    },
  },
  make(us, f, ys) {
    const m = best(us, f, ys);
    const rows = us.map((u) => `$f(${u})=${valueAt(f, u)}$`).join(", ");
    const out = us.filter((u) => !m.includes(u));
    return {
      branch: rangeOf(us, f, ys).every((v) => us.includes(v))
        ? "치역 보기가 U의 부분집합"
        : "치역 보기에 U 밖의 수가 있음",
      slots: [f, listText(ys), listText(us)],
      answer: setText(m),
      steps: [
        `$X$에서 $Y$로의 함수이려면 $X$의 모든 원소의 함숫값이 $Y$의 원소여야 한다.`,
        `$U$의 원소마다 함숫값을 구하면 ${rows}이다.`,
        `함숫값이 $Y$의 원소가 아닌 ${out.map((u) => `$${u}$`).join(", ")}은 $X$의 원소가 될 수 없고, 나머지는 모두 넣을 수 있다.`,
        `따라서 원소의 개수가 가장 많은 $X$는 ${setText(m)}이다.`,
      ],
      wrong: wrongs(us, f, ys),
    };
  },
  check([f, ysText, usText], _form, choices) {
    // 인쇄된 U, f, Y로 함숫값이 Y의 원소인 수를 모두 모으고, 그 집합과 같은 보기를 찾는다.
    const want = solveSlots([f, ysText, usText]);
    const hit = choices.filter((c) => listText(readSet(c)) === want);
    need(hit.length === 1, `답인 보기가 ${hit.length}개`);
    return res(hit[0], []);
  },
});
