/**
 * HC20204 T5 — A={u, v, a²+c}, B={w, a+d} 의 원소의 개수가 각각 3, 2 이고 A∪B 의 원소의 개수가 4 일 때, 모든
 * 실수 a 의 값의 합(심화상 객관식 · 묶음 L).
 *
 * A∪B 는 다섯 수 u, v, w, a²+c, a+d 를 모은 집합이다. 원소의 개수의 단서가 a²+c=u · a²+c=v · a+d=w 를 막으므로,
 * 원소가 넷이려면 남은 겹침 a²+c=w · a+d=u · a+d=v · a²+c=a+d 가운데 꼭 하나만 일어나야 한다. 판단 둘이 얽힌다:
 * ① 겹침의 경우를 빠짐없이 나눈다 — 두 문자 원소끼리 같아지는 a²+c=a+d 를 흔히 빠뜨린다 ② 경우마다 나온 a 를
 * 되넣어 원소를 나열하고, 다른 겹침이 함께 일어나거나(원소가 셋) 단서가 깨지면 버린다.
 * 원소의 개수를 공식으로 구하지 않고 나열해서 센다(설계 6절 — 합집합의 원소의 개수의 공식은 뒤 차시).
 *
 * 오답은 실제 잘못의 값만: 두 문자 원소의 겹침을 빠뜨림 · 되넣지 않음 · a²=k² 에서 양수만 · 단서를 읽지 않음.
 * 겹침을 빠뜨린 합과 단서를 읽지 않은 합은 모든 문항에서 정답과 다르다(`test`).
 */
import { eq, int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type HighCase, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, roster, signed, span, sum, sumTex, uniq } from "./sets";

const KEY = "union-size-by-letter";
/** [u, v, c, w, d] — A={u, v, a²+c}, B={w, a+d} */
type Args = [u: number, v: number, c: number, w: number, d: number];

const isqrt = (n: number) => {
  if (n < 0) return null;
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
};
const vals = (args: Args, a: number) => {
  const [u, v, c, w, d] = args;
  return { A: uniq([u, v, a * a + c]), B: uniq([w, a + d]), U: uniq([u, v, w, a * a + c, a + d]) };
};
/** 단서까지 읽은 조건 */
const fits = (args: Args, a: number) => {
  const { A, B, U } = vals(args, a);
  return A.length === 3 && B.length === 2 && U.length === 4;
};
/** 경우마다의 후보 — (i) a²+c=w (ii) a+d=u 또는 v (iii) a²+c=a+d. 정수가 아닌 근이 나오면 null */
function cases(args: Args) {
  const [u, v, c, w, d] = args;
  const k = isqrt(w - c);
  const one = k === null ? null : uniq([k, -k]);
  const two = uniq([u - d, v - d]);
  // a²−a+(c−d)=0 의 근 (1±√D)/2
  const r = isqrt(1 - 4 * (c - d));
  const three = r === null || r % 2 === 0 ? null : uniq([(1 + r) / 2, (1 - r) / 2]);
  return { one, two, three, k, r };
}
const total = (xs: readonly number[]) => sum(uniq(xs));
const answerOf = (args: Args) => {
  const { one, two, three } = cases(args);
  return total([...(one ?? []), ...two, ...(three ?? [])].filter((a) => fits(args, a)));
};
/** 단서를 읽지 않으면 — 다섯 수 가운데 다른 것이 넷인 a 를 모두 센다(a²+c=u · v, a+d=w 의 근까지) */
function noRule(args: Args, keep: "A" | "B" | "none") {
  // 정수가 아닌 근은 a²+c=u · v 에서 ±√ 로 함께 들어 합에 보태지 않는다 — 정수 근만 본다.
  return total(
    critical(args, true).filter((a) => {
      const { A, B, U } = vals(args, a);
      if (keep === "A" && A.length !== 3) return false;
      if (keep === "B" && B.length !== 2) return false;
      return U.length === 4;
    }),
  );
}
/** 다섯 수 가운데 둘이 같아지는 a 를 모두(intOnly 이면 정수 근만) */
function critical(args: Args, intOnly: boolean): number[] {
  const [u, v, c, w, d] = args;
  const out: number[] = [];
  for (const y of [u, v, w]) {
    const k = isqrt(y - c);
    if (k !== null) out.push(k, -k);
    else if (!intOnly && y - c > 0) out.push(Math.sqrt(y - c), -Math.sqrt(y - c));
    out.push(y - d);
  }
  const D = 1 - 4 * (c - d);
  if (D >= 0) out.push((1 + Math.sqrt(D)) / 2, (1 - Math.sqrt(D)) / 2);
  return uniq(out);
}
export function slipsT5(args: Args) {
  const [, , c, w, d] = args;
  const { one, two, three, k } = cases(args);
  const ok = (xs: readonly number[] | null) => (xs ?? []).filter((a) => fits(args, a));
  const out: { v: number; why: string }[] = [];
  out.push({
    v: total([...ok(one), ...ok(two)]),
    why: `두 문자 원소가 같아지는 $a^2${signed(c)}=a${signed(d)}$인 경우를 빠뜨리고 나머지 경우의 값만 더했다.`,
  });
  out.push({
    v: total([...(one ?? []), ...two, ...(three ?? [])]),
    why: "경우마다 나온 $a$의 값을 되넣어 원소를 나열하지 않고 모두 더했다.",
  });
  if (k !== null && k > 0)
    out.push({
      v: total([...ok(one).filter((a) => a > 0), ...ok(two), ...ok(three)]),
      why: `$a^2=${k * k}$에서 $a=${k}$만 구하고 $a=-${k}$를 빠뜨렸다.`,
    });
  out.push({
    v: noRule(args, "none"),
    why: "두 집합의 원소의 개수가 각각 $3$, $2$라는 조건을 쓰지 않고, 원소가 $4$개가 되는 $a$의 값을 모두 더했다.",
  });
  out.push({
    v: total([...ok(two), ...ok(three)]),
    why: `$B$의 원소 $${w}$가 $A$의 원소 $a^2${signed(c)}$와 같아지는 경우를 빠뜨렸다.`,
  });
  return out;
}
const distinct = (args: Args) => {
  const seen = new Set([answerOf(args)]);
  return slipsT5(args).filter((x) => !seen.has(x.v) && seen.add(x.v));
};

function check(slots: readonly string[]) {
  const [u, v, c, w, d] = slots.map(int) as Args;
  const args: Args = [u, v, c, w, d];
  // 다른 길: 다섯 수 가운데 둘이 같아지는 a(정수가 아닌 근까지)만이 원소를 줄인다. 그 a 마다 원소를 세어 본다.
  const got = critical(args, false).filter((a) => {
    const near = (p: number, q: number) => Math.abs(p - q) < 1e-9;
    const count = (xs: number[]) => xs.filter((x, i) => xs.findIndex((y) => near(x, y)) === i).length;
    const f = a * a + c;
    const g = a + d;
    return count([u, v, f]) === 3 && count([w, g]) === 2 && count([u, v, w, f, g]) === 4;
  });
  need(got.length > 0, "조건에 맞는 a 가 없습니다.");
  need(got.every((a) => Math.abs(a - Math.round(a)) < 1e-9), "답이 정수가 아닌 a 를 품습니다.");
  const as = got.map(Math.round);
  return res(sum(as), as.map((a) => eq("a", a)));
}

export const unionSizeByLetter = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화상",
  title: "합집합의 원소의 개수로 정하는 문자",
  ability: "reasoning",
  plan: "합집합의 원소를 나열해 어느 두 원소가 같아져야 하는지 경우를 나누고, 경우마다 나온 값을 되넣어 원소의 개수를 다시 센다.",
  why: "원소가 하나 줄어드는 겹침에는 상수와 문자의 겹침뿐 아니라 두 문자 원소끼리의 겹침도 있고, 나온 값마다 다른 겹침이 함께 일어나는지 나열해 보아야 한다.",
  concepts: [1, 6],
  pre: ["h1-02-26-c1"],
  // 설계 6절: 묶음 L 이 넷으로 차 있다 — 이 유형은 «원소의 개수로 묻기»가 더해져 따로 센다.
  bundle: "L개수",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, @, a^2+@\\}$, $B=\\{@, a+@\\}$의 원소의 개수가 각각 $3$, $2$이고 $A\\cup B$의 원소의 개수가 $4$일 때, 모든 실수 $a$의 값의 합은?",
  args: [],
  more: {
    domain: "u < v 와 w 는 −4 ~ 10 의 서로 다른 정수, c · d 는 −9 ~ 9(0 이 아님)",
    when: "겹침 셋의 후보가 모두 정수이고(a²+c=w 는 근이 둘), 되넣어 버리는 후보가 있으며, 두 문자 원소의 겹침을 빠뜨린 합과 단서를 읽지 않은 합이 정답과 다르다.",
    branch: "a²+c=w 의 두 근이 모두 답 / 하나를 버림",
    load: "경우 셋, 후보 여섯, 서로 다른 오답 넷",
    each: () => {
      const out: Args[] = [];
      for (const u of span(-4, 9))
        for (const v of span(u + 1, 10))
          for (const w of span(-4, 10).filter((y) => y !== u && y !== v))
            for (const c of span(-9, 9).filter((x) => x !== 0))
              for (const d of span(-9, 9).filter((x) => x !== 0)) {
                const args: Args = [u, v, c, w, d];
                const { k, three } = cases(args);
                if (k !== null && k > 0 && three) out.push(args);
              }
      return spread(out, KEY).slice(0, 16000);
    },
    test: (...args) => {
      const { one, two, three } = cases(args);
      if (!one || one.length !== 2 || !three) return "겹침의 후보가 정수 둘씩이 아니다";
      const right = answerOf(args);
      const all = uniq([...one, ...two, ...three]);
      if (all.every((a) => fits(args, a))) return "되넣어 버리는 후보가 없다";
      if (!all.some((a) => fits(args, a))) return "조건에 맞는 a 가 없다";
      const s = slipsT5(args);
      if (s[0]!.v === right) return "두 문자 원소의 겹침을 빠뜨린 합이 정답과 같다";
      if (noRule(args, "none") === right) return "단서를 읽지 않은 합이 정답과 같다";
      if (noRule(args, "B") === right || noRule(args, "A") === right) return "단서의 한쪽이 답을 가르지 않는다";
      if (distinct(args).length < 4) return "서로 다른 오답이 넷이 안 된다";
      for (const a of all) {
        const { U } = vals(args, a);
        if (U.some((y) => Math.abs(y) > 40)) return "원소가 크다";
      }
      if (Math.abs(right) > 20 || s.some((x) => Math.abs(x.v) > 20)) return "합이 크다";
      return loose(build(...args), (x) => check(x));
    },
    count: 10,
    // 두 문자 원소와 B 의 상수가 같으면 A 의 상수 하나만 다른 거의 같은 문항이다 — 하나만 낸다.
    twin: (...args) => {
      const [, , c, w, d] = args;
      return `${c}|${d}|${w}`;
    },
    same: (...args) => [`Lsize:${args.join(",")}`],
    // 이 유형이 더하는 판단 «두 문자 원소끼리의 겹침» — 빼면 나머지 경우만의 합
    drop: (...args) => `$${slipsT5(args)[0]!.v}$`,
    audit: (...args) => {
      try {
        if (check(args.map(String)).answer !== answerOf(args)) return "정답을 다른 길로 센 값과 다르다";
      } catch {
        return "다른 길로 셀 수 없다";
      }
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

function build(...args: Args): HighCase {
  const [u, v, c, w, d] = args;
  const { one, two, three } = cases(args);
  const answer = answerOf(args);
  const wrong: Wrong[] = distinct(args).map((s) => [s.v, s.why]);
  const show = (a: number) => {
    const { A, B, U } = vals(args, a);
    const bad = A.length !== 3 ? `$A$의 원소가 $${A.length}$개이므로` : B.length !== 2 ? `$B$의 원소가 $${B.length}$개이므로` : null;
    const tail = bad ?? `$A\\cup B=${roster(U)}$의 원소가 $${U.length}$개이므로`;
    return `$a=${a}$이면 $A=${roster(A)}$, $B=${roster(B)}$이고, ${tail} ${fits(args, a) ? "조건에 맞는다" : "조건에 맞지 않는다"}`;
  };
  const kept = uniq([...one!, ...two, ...three!].filter((a) => fits(args, a)));
  const [m1, m2] = [Math.max(...three!), Math.min(...three!)];
  const factorA = (m: number) => (m === 0 ? "a" : `(a${signed(-m)})`);
  // 근이 0 이면 인수는 a 하나 — a(a−1) 처럼 a 를 앞에 둔다
  const product = m2 === 0 ? `${factorA(m2)}${factorA(m1)}` : `${factorA(m1)}${factorA(m2)}`;
  const constant = c - d === 0 ? "" : signed(c - d);
  const total_ = kept.length === 1 ? `$${answer}$` : `$${sumTex(kept)}=${answer}$`;
  return aim(
    {
      branch: one!.every((a) => fits(args, a)) ? "a²+c=w 의 두 근이 모두 답" : "a²+c=w 의 근 하나를 버림",
      slots: [u, v, c, w, d],
      answer: `$${answer}$`,
      steps: [
        `$A$의 원소가 $3$개이므로 $a^2${signed(c)}$는 $${u}$, $${v}$와 다르고, $B$의 원소가 $2$개이므로 $a${signed(d)}\\ne ${w}$이다. $A\\cup B$의 원소는 $${u}$, $${v}$, $${w}$, $a^2${signed(c)}$, $a${signed(d)}$ 가운데 서로 다른 것이므로, 원소가 $4$개이려면 $a^2${signed(c)}=${w}$, $a${signed(d)}=${u}$, $a${signed(d)}=${v}$, $a^2${signed(c)}=a${signed(d)}$ 가운데 꼭 하나만 성립해야 한다.`,
        `(i) $a^2${signed(c)}=${w}$에서 $a=${one!.join("$ 또는 $a=")}$이다. ${one!.map(show).join(". ")}.`,
        `(ii) $a${signed(d)}=${u}$ 또는 $a${signed(d)}=${v}$에서 $a=${two.join("$ 또는 $a=")}$이다. ${two.map(show).join(". ")}.`,
        `(iii) $a^2${signed(c)}=a${signed(d)}$에서 $a^2-a${constant}=0$, $${product}=0$이므로 $a=${three!.join("$ 또는 $a=")}$이다. ${three!.map(show).join(". ")}.`,
        kept.length === 1
          ? `따라서 조건에 맞는 $a$의 값은 $${kept[0]}$ 하나이므로 구하는 합은 ${total_}이다.`
          : `따라서 조건에 맞는 $a$의 값은 $${kept.join("$, $")}$이고, 그 합은 ${total_}이다.`,
      ],
      wrong,
    },
    seat(args),
  );
}
