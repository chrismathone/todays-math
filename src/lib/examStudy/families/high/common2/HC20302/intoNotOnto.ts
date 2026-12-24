/**
 * 심화하 · 객관식 — 두 구간 X, Y 와 식 다섯. X 에서 Y 로의 일대일함수이지만 일대일대응이 아닌 것을 고른다.
 * 결정적인 판단 셋을 식마다 차례로: ⑴ 함숫값이 모두 Y 에 드는가(X 에서 Y 로의 함수) ⑵ 서로 다른 x 에 서로 다른 값인가
 * — 이차식 · 절댓값이 든 식은 축 · 꺾인 점이 X 안에 있는가로 가른다 ⑶ 치역이 Y 와 같은가 — 끝점의 함숫값과 Y 의 끝을 견준다.
 * 보기: 정답(일대일 · Y 안 · 치역이 Y 의 진부분집합) · 일대일대응(치역 = Y) · Y 밖으로 나가는 일대일함수 · 축이 X 안이라
 * 일대일이 아닌 식(양 끝의 함숫값은 서로 다르고 Y 안 — 끝점만 보면 정답처럼 보인다) · 하나 더(Y 밖 또는 일대일 아님).
 * 잘못 푼 셋 — 끝점만 봄 · Y 안인지 안 봄 · 치역과 공역을 견주지 않음 — 은 정답 하나만 남기지 못한다(`test`).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import {
  absText,
  closed,
  linText,
  polyText,
  readClosed,
  steady,
  valueAt,
} from "./kit";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** 식: 일차 a x + k · 이차 a(x−h)²+k · 절댓값 a|x−h|+k */
type F = { kind: "lin" | "quad" | "abs"; a: number; h: number; k: number };
/** 보기의 꼴: T 정답 · B 일대일대응 · O Y 밖 · N 일대일이 아님 */
type Cat = "T" | "B" | "O" | "N" | "-";
/** X 의 끝, Y 의 끝, 식 다섯(첫째가 정답) */
type A = [x: [number, number], y: [number, number], fs: F[]];

const text = ({ kind, a, h, k }: F) =>
  kind === "lin"
    ? linText(a, k)
    : kind === "quad"
      ? polyText([a, -2 * a * h, a * h * h + k])
      : absText(a, h, k);
const choice = (f: F) => `$f(x)=${text(f)}$`;
/** 정수 x 마다의 함숫값(꼭짓점 · 꺾인 점이 정수여서 치역의 끝과 증감이 여기서 다 보인다) */
const table = (e: string, [s, t]: readonly [number, number]) =>
  Array.from({ length: t - s + 1 }, (_, i) => valueAt(e, s + i));
/** 인쇄된 식 하나의 꼴 */
function catOf(
  e: string,
  x: readonly [number, number],
  [p, q]: readonly [number, number],
): Cat {
  const vs = table(e, x);
  const d = vs.slice(1).map((v, i) => v - vs[i]!);
  const inj = d.every((v) => v > 0) || d.every((v) => v < 0);
  const [lo, hi] = [Math.min(...vs), Math.max(...vs)];
  const into = lo >= p && hi <= q;
  const onto = lo === p && hi === q;
  if (inj) return !into ? "O" : onto ? "B" : "T";
  return into && !onto ? "N" : "-";
}
/** 끝점만 본 학생의 꼴 — 이차식 · 절댓값도 양 끝의 함숫값만 계산해 서로 다르면 일대일, 치역은 두 값 사이로 본다 */
function endsOnly(
  e: string,
  [s, t]: readonly [number, number],
  [p, q]: readonly [number, number],
): Cat {
  const [u, v] = [valueAt(e, s), valueAt(e, t)];
  if (u === v) return "N";
  const [lo, hi] = [Math.min(u, v), Math.max(u, v)];
  if (lo < p || hi > q) return "O";
  return lo === p && hi === q ? "B" : "T";
}
/** 인쇄된 X, Y, 보기에서 정답을 다시 고른다 */
function pick(xt: string, yt: string, choices: readonly string[]) {
  const [x, y] = [readClosed(xt), readClosed(yt)];
  const ok = choices.filter((c) => {
    const m = /f\(x\)=([^$]+)\$/.exec(c);
    if (!m) throw Error(`보기를 읽지 못했다: ${c}`);
    return catOf(m[1]!, x, y) === "T";
  });
  need(ok.length === 1, `맞는 보기가 ${ok.length}개`);
  return ok[0]!;
}

const XS: [number, number][] = [
  [-1, 2],
  [0, 3],
  [-2, 1],
  [-1, 3],
  [1, 4],
  [-2, 2],
  [0, 4],
  [-3, 1],
];
function pool(): F[] {
  const out: F[] = [];
  for (const a of [1, -1, 2, -2, 3, -3])
    for (let k = -6; k <= 6; k++) out.push({ kind: "lin", a, h: 0, k });
  for (const a of [1, -1])
    for (let h = -3; h <= 4; h++)
      for (let k = -6; k <= 6; k++) out.push({ kind: "quad", a, h, k });
  for (const a of [1, -1, 2, -2])
    for (let h = -3; h <= 4; h++)
      for (let k = -6; k <= 6; k++) out.push({ kind: "abs", a, h, k });
  return out;
}
const big = (f: F, x: readonly [number, number]) =>
  table(text(f), x).some((v) => Math.abs(v) > 9);
/** 정답이 Y 의 끝에 닿는 수(0 또는 1) */
function touch(
  f: F,
  x: readonly [number, number],
  [p, q]: readonly [number, number],
) {
  const vs = table(text(f), x);
  return Number(Math.min(...vs) === p) + Number(Math.max(...vs) === q);
}
/** 일대일이 아닌 식에서 같은 값을 갖는 두 수(축 · 꺾인 점 h 에서 같은 거리) */
function twins(f: F, [s, t]: readonly [number, number]) {
  const d = Math.min(f.h - s, t - f.h);
  return [f.h - d, f.h + d] as const;
}

/** 같은 판단(겹침 열쇠)마다, 그 안에서는 X 마다 후보를 모아 번갈아 낸다 — 앞의 후보가 한 꼴 · 한 X 에 몰리지 않게 */
function candidates(): A[] {
  const per = XS.map((x, j) => [...candidatesOf(x, j)]);
  const mixed: A[] = [];
  for (let i = 0; i < Math.max(...per.map((l) => l.length)); i++)
    for (const list of per) if (list[i]) mixed.push(list[i]!);
  const groups = new Map<string, A[]>();
  for (const a of mixed) {
    const k = keyOf(...a);
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  const lists = [...groups.values()];
  const out: A[] = [];
  for (let i = 0; out.length < mixed.length; i++)
    for (const list of lists) if (list[i]) out.push(list[i]!);
  return out;
}
/** 정답의 꼴 · 정답이 Y 의 끝에 닿는 수 · 끝점만 보면 속는 식의 꼴 */
const keyOf = (x: [number, number], y: [number, number], fs: F[]) =>
  `${fs[0]!.kind}|${touch(fs[0]!, x, y)}|${fs[2]!.kind}`;
function* candidatesOf(x: [number, number], j: number): Generator<A> {
  const all = pool();
  {
    const fs = all.filter((f) => !big(f, x));
    const cat = (f: F, y: [number, number]) => catOf(text(f), x, y);
    for (const b of spread(
      fs.filter((f) => f.kind !== "abs"),
      `h2-0302-into-not-onto-b-${j}`,
    ).slice(0, 40)) {
      const vs = table(text(b), x);
      const d = vs.slice(1).map((v, i) => v - vs[i]!);
      if (!(d.every((v) => v > 0) || d.every((v) => v < 0))) continue;
      const y: [number, number] = [Math.min(...vs), Math.max(...vs)];
      if (y[1] - y[0] < 4) continue;
      const by = (c: Cat) =>
        spread(
          fs.filter((f) => cat(f, y) === c),
          `h2-0302-into-not-onto-${j}-${text(b)}-${c}`,
        );
      // 끝점만 보아도 정답처럼 보이는 «일대일이 아닌» 식
      const traps = by("N").filter((f) => endsOnly(text(f), x, y) === "T");
      const outs = by("O");
      for (const [i, t] of by("T").slice(0, 12).entries()) {
        const n = traps[i % Math.max(1, traps.length)];
        const o = outs[i % Math.max(1, outs.length)];
        if (!n || !o) continue;
        const used = [t, b, n, o];
        const seen = new Set(used.map((f) => `${table(text(f), x)}`));
        const fifth = [...traps, ...outs].find(
          (f) =>
            !seen.has(`${table(text(f), x)}`) &&
            !used.some((u) => u.kind === f.kind && cat(u, y) === cat(f, y)),
        );
        if (!fifth || seen.size !== 4) continue;
        yield [x, y, [t, b, n, o, fifth]];
      }
    }
  }
}

export const intoNotOnto = spec<A>({
  key: "one-to-one-not-onto-on-interval",
  format: "객관식",
  difficulty: "심화하",
  title: "구간에서 일대일함수이지만 일대일대응이 아닌 식 고르기",
  ability: "reasoning",
  plan: "식마다 함숫값이 Y 에 드는지, 축이나 꺾인 점이 X 안에 있어 같은 값이 두 번 나오는지, 끝점의 함숫값이 Y 의 끝과 같아 치역이 Y 와 같은지를 차례로 따진다.",
  why: "일대일함수이지만 일대일대응이 아니려면 X 에서 Y 로의 함수이고 서로 다른 x 에 서로 다른 값이 대응하면서 치역이 공역 Y 와 달라야 한다. 이차식 · 절댓값이 든 식은 끝점만으로는 일대일인지 알 수 없다.",
  concepts: [1, 2],
  pre: [FUNC, RANGE],
  bundle: "판별(식 · 그래프 · 유한)",
  prompt:
    "두 집합 $X=@$, $Y=@$에 대하여 다음 중 $X$에서 $Y$로의 일대일함수이지만 일대일대응이 아닌 것은?",
  args: [],
  more: {
    domain:
      "X 는 길이 3 ~ 4 의 닫힌 구간 여덟, Y 는 일대일대응인 보기의 치역(길이 4 이상). 식은 일차식 · 축이 정수인 이차식 · 꺾인 점이 정수인 절댓값이 든 식",
    when: "보기 다섯의 꼴이 정답 · 일대일대응 · Y 밖 · 일대일이 아님(끝점만 보면 정답처럼 보임) · 하나 더이고, 함숫값의 표가 서로 다르다. 끝점만 본 풀이 · Y 안인지 안 본 풀이 · 치역을 견주지 않은 풀이가 정답 하나만 남기지 못한다.",
    branch: "정답이 일차식 / 이차식 / 절댓값이 든 식",
    load: "함숫값의 절댓값 9 이하",
    each: candidates,
    test: (x, y, fs) => {
      const es = fs.map(text);
      const only = (f: (e: string) => boolean) => es.filter(f).join("|");
      const right = es[0]!;
      return (
        // 끝점만 본 학생 · Y 안인지 안 본 학생 · 치역을 Y 와 견주지 않은 학생이 고르는 것이 정답 하나가 아니어야 한다.
        (only((e) => endsOnly(e, x, y) === "T") === right &&
          "끝점만 보아도 정답") ||
        (only((e) => ["T", "O"].includes(catOf(e, x, y))) === right &&
          "Y 안인지 안 보아도 정답") ||
        (only((e) => ["T", "B"].includes(catOf(e, x, y))) === right &&
          "치역을 견주지 않아도 정답") ||
        // X, Y 의 수 하나를 바꾸어도 답이 같으면 그 수가 답을 정하지 않는다.
        (steady([closed(x[0], x[1]), closed(y[0], y[1], "y")], ([xt, yt]) =>
          pick(
            xt!,
            yt!,
            es.map((e) => `$f(x)=${e}$`),
          ),
        ) &&
          "X, Y 의 수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (x, y, fs) => `${x}|${y}|${fs.map(text)}`,
    // 정답의 꼴 · 정답이 Y 의 끝에 닿는 수 · 끝점만 보면 속는 식의 꼴이 같으면 같은 판단이다(구간 · 수만 다름).
    same: (x, y, fs) => [`h2f2:into-not-onto:${keyOf(x, y, fs)}`],
    count: 8,
    // 이 유형이 묶음에 더하는 판단(구간에서 치역과 공역을 견줌)을 빼면 일대일대응인 보기를 고른다.
    drop: (_x, _y, fs) => choice(fs[1]!),
    audit: (x, y, fs) => {
      const want: Cat[] = ["T", "B", "N", "O"];
      for (const [i, c] of want.entries())
        if (catOf(text(fs[i]!), x, y) !== c)
          return `${i + 1}째 보기의 꼴이 ${c} 가 아님`;
      const c5 = catOf(text(fs[4]!), x, y);
      if (c5 !== "N" && c5 !== "O") return "다섯째 보기의 꼴";
      if (endsOnly(text(fs[2]!), x, y) !== "T")
        return "끝점만 보면 속는 식이 아님";
      if (
        pick(closed(x[0], x[1]), closed(y[0], y[1], "y"), fs.map(choice)) !==
        choice(fs[0]!)
      )
        return "다시 고른 답이 다름";
      return false;
    },
  },
  make(x, y, fs) {
    const [s, t] = x;
    const [p, q] = y;
    const Y = `$Y$`;
    const vertex = (f: F) =>
      f.kind === "quad"
        ? `${f.a === 1 ? "" : "-"}(x${f.h > 0 ? "-" : "+"}${Math.abs(f.h)})^2${f.k ? (f.k > 0 ? `+${f.k}` : `${f.k}`) : ""}`.replace(
            "(x+0)",
            "x",
          )
        : "";
    const rangeOf = (f: F) => {
      const vs = table(text(f), x);
      return [Math.min(...vs), Math.max(...vs)] as const;
    };
    const head = (f: F) => {
      const e = text(f);
      if (f.kind === "lin")
        return `$f(x)=${e}$는 기울기가 ${f.a > 0 ? "양수" : "음수"}인 일차함수이므로 일대일함수이다`;
      const where =
        f.h === s || f.h === t ? "$X$의 끝에 있으므로" : "$X$ 밖에 있으므로";
      const up = valueAt(e, t) > valueAt(e, s);
      // fix302d 1: 꼭짓점의 꼴로 바꿀 것이 없으면(h=0) 같은 식을 두 번 쓰지 않는다.
      if (f.kind === "quad")
        return `$f(x)=${vertex(f) === e ? e : `${e}=${vertex(f)}`}$의 그래프의 축 $x=${f.h}$가 ${where} $X$에서 $f(x)$는 ${up ? "증가" : "감소"}하여 일대일함수이다`;
      return `$f(x)=${e}$의 그래프는 $x=${f.h}$에서 꺾이는데 $x=${f.h}$가 ${where} $X$에서 $f(x)$는 ${up ? "증가" : "감소"}하여 일대일함수이다`;
    };
    const endsLine = (f: F) => {
      const e = text(f);
      return `$f(${s})=${valueAt(e, s)}$, $f(${t})=${valueAt(e, t)}$`;
    };
    const say = (f: F) => {
      const e = text(f);
      const c = catOf(e, x, y);
      if (c === "T" || c === "B") {
        const [lo, hi] = rangeOf(f);
        return `${head(f)}. ${endsLine(f)}이므로 치역은 $${closed(lo, hi, "y")}$${c === "B" ? `이고 ${Y}와 같으므로 일대일대응이다.` : `이고 ${Y}의 부분집합이지만 ${Y}와 같지 않다.`}`;
      }
      if (c === "O") {
        const at = [s, t].find((v) => valueAt(e, v) < p || valueAt(e, v) > q)!;
        return `$f(x)=${e}$에서 $f(${at})=${valueAt(e, at)}$은 ${Y}의 원소가 아니므로 $X$에서 ${Y}로의 함수가 아니다.`;
      }
      const [u, v] = twins(f, x);
      const where =
        f.kind === "quad"
          ? `$f(x)=${e}=${vertex(f)}$의 그래프의 축 $x=${f.h}$가`
          : `$f(x)=${e}$의 그래프가 꺾이는 $x=${f.h}$가`;
      return `${where} $X$ 안에 있어 $f(${u})=f(${v})=${valueAt(e, u)}$이므로 일대일함수가 아니다.`;
    };
    const why = (f: F) => {
      const e = text(f);
      const c = catOf(e, x, y);
      if (c === "B") {
        const [lo, hi] = rangeOf(f);
        return `일대일함수인 것만 확인하고 치역과 공역을 견주지 않았다. 치역은 $${closed(lo, hi, "y")}$이고 ${Y}와 같으므로 일대일대응이다.`;
      }
      if (c === "O") {
        const at = [s, t].find((v) => valueAt(e, v) < p || valueAt(e, v) > q)!;
        return `일대일함수이고 치역이 ${Y}와 다른 것만 보고, $f(${at})=${valueAt(e, at)}$이 ${Y}의 원소가 아님을 보지 않았다.`;
      }
      const [u, v] = twins(f, x);
      return endsOnly(e, x, y) === "T"
        ? `양 끝의 함숫값 ${endsLine(f)}만 보고 일대일함수라고 보았다. $f(${u})=f(${v})=${valueAt(e, u)}$이므로 일대일함수가 아니다.`
        : `치역이 ${Y}와 다른 것만 보고, $f(${u})=f(${v})=${valueAt(e, u)}$으로 같은 값이 두 번 나오는 것을 보지 않았다.`;
    };
    const kindWord = {
      lin: "일차식",
      quad: "이차식",
      abs: "절댓값이 든 식",
    } as const;
    return {
      branch: `정답이 ${kindWord[fs[0]!.kind]}`,
      slots: [closed(s, t), closed(p, q, "y")],
      answer: choice(fs[0]!),
      steps: [
        `$X$에서 ${Y}로의 일대일함수이지만 일대일대응이 아니려면 함숫값이 모두 ${Y}의 원소이고, 서로 다른 $x$에 서로 다른 값이 대응하며, 치역이 ${Y}와 같지 않아야 한다.`,
        ...fs.map(say),
        `따라서 구하는 것은 ${choice(fs[0]!)}이다.`,
      ],
      wrong: fs.slice(1).map((f) => [choice(f), why(f)] as const),
    };
  },
  check([xt, yt], _form, choices) {
    // 인쇄된 X, Y 와 보기의 식을 읽어 정수 x 마다 함숫값을 구하고(축 · 꺾인 점은 정수) 세 조건을 따진다.
    return res(pick(String(xt), String(yt), choices), []);
  },
});
