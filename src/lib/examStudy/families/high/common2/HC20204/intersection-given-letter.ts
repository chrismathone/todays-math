/**
 * HC20204 A4 — A={u, v, a²+c}, B={w, s, a+d} 에서 A∩B={w} 일 때 A∪B 의 모든 원소의 합(응용 단답형 · 묶음 L).
 *
 * 판단 둘: ① w∈A 이고 w 는 u, v 가 아니므로 a²+c=w — a 의 후보는 둘이다. ② 교집합이 «정확히» {w} 인지 본다 —
 * 한 후보는 a+d 가 A 의 원소가 되어 교집합에 원소가 하나 더 생긴다. 남는 a 로 A∪B 를 만들어 원소를 더한다.
 *
 * 흔한 잘못: 교집합을 확인하지 않고 다른 근으로 합집합을 만듦 · 합집합에서 w 를 두 번 셈 — 모두 정답과 다르다(`test`).
 * 이 유형이 묶음 L 에 더하는 판단은 «교집합에 다른 원소가 없는지»이고, 그 판단을 빼면 다른 근으로 만든 합이 나온다(`drop`).
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { inter, loose, roster, signed, span, sum, sumTex, union, uniq } from "./sets";

const KEY = "intersection-given-letter";
/** [u, v, c, w, s, d, 남는 근의 부호] — A={u, v, a²+c}, B={w, s, a+d}, A∩B={w} */
type Args = [u: number, v: number, c: number, w: number, s: number, d: number, sign: number];
const A_ = (args: Args, a: number) => uniq([args[0], args[1], a * a + args[2]]);
const B_ = (args: Args, a: number) => uniq([args[3], args[4], a + args[5]]);
const root = (args: Args) => Math.round(Math.sqrt(args[3] - args[2]));
const kept = (args: Args) => root(args) * args[6];
const other = (args: Args) => -kept(args);
const fits = (args: Args, a: number) => {
  const I = inter(A_(args, a), B_(args, a));
  return I.length === 1 && I[0] === args[3];
};
const unionSum = (args: Args, a: number) => sum(union(A_(args, a), B_(args, a)));

function check(slots: readonly string[]) {
  const [u, v, c, w, s, d, k] = slots.map(int) as number[];
  need(u !== v && w !== s);
  const Aof = (a: number) => [...new Set([u!, v!, a * a + c!])];
  const Bof = (a: number) => [...new Set([w!, s!, a + d!])];
  // 다른 길: k 가 A 의 원소가 되는 길과 B 의 원소가 되는 길을 모두 열어 두고 후보를 모은다.
  const cand = new Set<number>();
  if (k !== u && k !== v) {
    const r = Math.round(Math.sqrt(Math.max(0, k! - c!)));
    need(r * r === k! - c!, "근이 정수가 아닙니다.");
    cand.add(-r).add(r);
  }
  if (k !== w && k !== s) cand.add(k! - d!);
  need(cand.size > 0);
  const ok = [...cand].filter((a) => {
    const B = Bof(a);
    const I = Aof(a).filter((x) => B.includes(x));
    return I.length === 1 && I[0] === k;
  });
  need(ok.length === 1, "답이 되는 a 가 하나가 아닙니다.");
  const a = ok[0]!;
  const total = [...new Set([...Aof(a), ...Bof(a)])].reduce((x, y) => x + y, 0);
  return res(total, [...[...cand].map((x) => eq("a", x)), total]);
}

export const intersectionGivenLetter = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "교집합이 주어질 때 문자를 구해 합집합 만들기",
  ability: "reasoning",
  plan: "w∈A 에서 a²+c=w 로 a 의 후보 둘을 구하고, 후보마다 교집합이 정확히 {w} 인지 확인한 뒤 A∪B 의 원소를 더한다.",
  why: "교집합의 원소라는 조건으로 a 의 후보를 구하고, 교집합에 다른 원소가 생기는 후보를 버린 뒤 합집합을 만들어야 한다.",
  concepts: [2, 1],
  pre: [],
  bundle: "L",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, @, a^2+@\\}$, $B=\\{@, @, a+@\\}$에 대하여 $A\\cap B=\\{@\\}$일 때, 집합 $A\\cup B$의 모든 원소의 합을 구하시오. (단, $a$는 상수이다.)",
  args: [],
  more: {
    domain: "u < v 는 1 ~ 9, w, s 는 1 ~ 12, c 는 −8 ~ 8(0 이 아님), d 는 −6 ~ 6(0 이 아님), w−c 는 제곱수",
    when: "w, s 는 u, v 가 아니고 서로 다르다. 두 근 가운데 하나는 a+d 가 u 또는 v 가 되어 교집합에 원소가 하나 더 생기고, 다른 하나는 교집합이 정확히 {w} 이다. 같은 원소를 두 번 쓰지 않는다.",
    branch: "남는 a 가 양수 / 음수",
    load: "a 의 후보 둘, 합집합의 원소 다섯 이하",
    each: () => {
      const out: Args[] = [];
      // `test`의 앞 거름(겹치는 수 · 제곱수 · 버릴 근이 교집합을 키움)을 여기서 먼저 한다.
      for (const u of span(1, 8))
        for (const v of span(u + 1, 9))
          for (const w of span(1, 12).filter((x) => x !== u && x !== v))
            for (const s of span(1, 12).filter((x) => ![u, v, w].includes(x)))
              for (const c of span(-8, 8).filter((x) => x !== 0 && Number.isInteger(Math.sqrt(w - x)) && w > x))
                for (const d of span(-6, 6).filter((x) => x !== 0))
                  for (const sign of [1, -1]) {
                    const drop = -sign * Math.sqrt(w - c);
                    if (drop + d === u || drop + d === v) out.push([u, v, c, w, s, d, sign]);
                  }
      // 통과하는 조건이 많다 — 차시를 만드는 시간을 줄이려 앞의 4천 개만 본다.
      return spread(out, KEY).slice(0, 4000);
    },
    test: (...args) => {
      const [u, v, c, w, s, d] = args;
      if ([u, v].includes(w) || [u, v, w].includes(s)) return "w, s 가 겹친다";
      const r = Math.sqrt(w - c);
      if (!(w - c > 0 && Number.isInteger(r))) return "근이 정수가 아니다";
      const [a0, a1] = [kept(args), other(args)];
      if (!fits(args, a0)) return "남길 근이 조건에 맞지 않는다";
      if (fits(args, a1)) return "다른 근도 조건에 맞는다";
      if (![u, v].includes(a1 + d)) return "버릴 근이 교집합을 키우지 않는다";
      if ([w, s].includes(a0 + d) || [w, s].includes(a1 + d)) return "B 에 같은 원소를 두 번 쓴다";
      const total = unionSum(args, a0);
      if (unionSum(args, a1) === total) return "다른 근으로도 같다";
      if (total + w === total) return "w 를 두 번 세어도 같다";
      if (Math.abs(a0 + d) > 20) return "원소가 크다";
      return loose(build(...args), (sl) => check(sl));
    },
    count: 10,
    twin: (...args) => `${args.join(",")}`,
    same: (...args) => {
      const [u, v, c, w, s, d] = args;
      return [`Lcap:${u},${v}|${w},${s}|${w - c}|${kept(args) + d}|${other(args) + d}`];
    },
    drop: (...args) => `$${unionSum(args, other(args))}$`,
  },
  make: build,
  check: (slots) => check(slots),
});

function build(...args: Args): HighCase {
  const [u, v, c, w] = args;
  const r = root(args);
  const a0 = kept(args);
  const say = (a: number) => {
    const A = A_(args, a);
    const B = B_(args, a);
    const I = inter(A, B);
    return `$a=${a}$이면 $A=${roster(A)}$, $B=${roster(B)}$이고 $A\\cap B=${roster(I)}$이므로 ${
      fits(args, a) ? "조건에 맞는다" : "조건에 맞지 않는다"
    }`;
  };
  const U = union(A_(args, a0), B_(args, a0));
  const total = sum(U);
  return {
    branch: a0 > 0 ? "남는 a 가 양수" : "남는 a 가 음수",
    slots: [...args.slice(0, 6), w],
    answer: `$${total}$`,
    steps: [
      `$A\\cap B=\\{${w}\\}$이므로 $${w}\\in A$이다. $${w}$는 $${u}$도 $${v}$도 아니므로 $a^2${signed(c)}=${w}$, 곧 $a^2=${r * r}$이고 $a=${-r}$ 또는 $a=${r}$이다.`,
      `두 값을 넣어 교집합을 확인한다. ${[-r, r].map(say).join(". ")}.`,
      `따라서 $a=${a0}$이고 $A\\cup B=${roster(U)}$이므로, 모든 원소의 합은 $${sumTex(U)}=${total}$이다.`,
    ],
  };
}
