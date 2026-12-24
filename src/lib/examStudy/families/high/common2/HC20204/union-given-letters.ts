/**
 * HC20204 A1 — A={u, v, a²+c}, B={a+d, w} 의 합집합이 주어질 때 상수 a 의 값(응용 객관식 · 묶음 L).
 *
 * 판단 둘: ① a+d 는 B 의 원소이므로 A∪B 의 원소이다 — 그래서 a 의 후보는 «A∪B 의 원소 − d» 뿐이고, 그 가운데
 * a²+c 도 A∪B 의 원소인 것만 남긴다. ② 남은 후보를 되넣어 A∪B 가 주어진 집합과 «같은지» 본다 — 두 식이 모두
 * 주어진 집합의 원소여도 A∪B 의 원소 하나가 나오지 않으면(합집합이 작아지면) 버린다.
 *
 * 오답은 실제 잘못의 값만: 되넣지 않음(두 식이 원소이기만 한 다른 후보) · a²+c 만 보고 고른 다른 근 · 이항할 때
 * 부호를 틀림 · 제곱을 빠뜨림. 되넣지 않은 답이 정답과 다르다(`drop` · `test`).
 */
import { eq, int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type HighCase, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, readList, roster, sameSet, signed, span, union, uniq } from "./sets";

const KEY = "union-given-letters";
/** [u, v, c, d, w, a] — A={u, v, a²+c}, B={a+d, w}, A∪B 는 a 로 만든 집합 */
type Args = [u: number, v: number, c: number, d: number, w: number, a: number];
const WIDE = span(-12, 12);
const unionAt = (args: Args, a: number) => {
  const [u, v, c, d, w] = args;
  return union([u, v, a * a + c], [a + d, w]);
};
const target = (args: Args) => unionAt(args, args[5]);
/** a+d∈U 인 후보 */
const fromB = (args: Args) => uniq(target(args).map((y) => y - args[3]));
/** 그 가운데 a²+c∈U 인 후보 */
const both = (args: Args) => fromB(args).filter((a) => target(args).includes(a * a + args[2]));
const valid = (args: Args) => WIDE.filter((a) => sameSet(unionAt(args, a), target(args)));
/** 흔한 잘못마다 [a 의 값, 까닭, 다시 센 값] */
function slips(args: Args) {
  const [, , c, d] = args;
  const U = target(args);
  const a0 = args[5];
  const out: { v: number; why: string; again: number | undefined }[] = [];
  // 0: 되넣지 않음 — 두 식이 원소이기만 한 다른 후보(`test` 가 꼭 하나를 요구한다)
  const stray = both(args).find((a) => a !== a0);
  if (stray !== undefined)
    out.push({
      v: stray,
      why: `$a^2${signed(c)}$와 $a${signed(d)}$가 모두 $A\\cup B$의 원소인 $a=${stray}$를 되넣지 않고 골랐다.`,
      again: WIDE.find((a) => a !== a0 && U.includes(a * a + c) && U.includes(a + d)),
    });
  const root = WIDE.find((a) => a !== a0 && a * a === a0 * a0);
  if (root !== undefined)
    out.push({
      v: root,
      why: `$a^2${signed(c)}=${a0 * a0 + c}$만 보고 $a${signed(d)}$가 $A\\cup B$의 원소인지 확인하지 않아 $a=${root}$를 골랐다.`,
      again: -a0,
    });
  const m = a0 + d;
  out.push({
    v: m + d,
    why: `$a${signed(d)}=${m}$에서 이항할 때 부호를 틀려 $a=${m}${signed(d)}$로 계산했다.`,
    again: m + d,
  });
  out.push({
    v: a0 * a0,
    why: `$a^2${signed(c)}=${a0 * a0 + c}$에서 제곱을 빠뜨리고 $a=${a0 * a0 + c}${signed(-c)}$로 계산했다.`,
    again: a0 * a0 + c - c,
  });
  return out;
}
const distinct = (args: Args) => {
  const seen = new Set([args[5]]);
  return slips(args).filter((x) => !seen.has(x.v) && seen.add(x.v));
};
/** 같은 원소를 두 번 쓰는 a — 교과서마다 읽기가 달라 답에 두지 않는다 */
const repeats = (args: Args, a: number) => {
  const [u, v, c, d, w] = args;
  return new Set([u, v, a * a + c]).size < 3 || a + d === w;
};

function check(slots: readonly string[]) {
  const [u, v, c, d, w] = slots.slice(0, 5).map(int) as [number, number, number, number, number];
  const U = readList(slots[5]!);
  need(U.length >= 4);
  // 다른 길: a+d 가 U 의 원소이므로 a 는 U 의 원소에서 d 를 뺀 값이다. 그 값을 넣어 A∪B 를 다시 만든다.
  const cand = [...new Set(U.map((y) => y - d))].sort((p, q) => p - q);
  const kept = cand.filter((a) => U.includes(a * a + c));
  const ok = kept.filter((a) => {
    const got = new Set([u, v, a * a + c, a + d, w]);
    return got.size === U.length && U.every((y) => got.has(y));
  });
  need(ok.length === 1, "답이 되는 a 가 하나가 아닙니다.");
  return res(ok[0]!, kept.map((a) => eq("a", a)));
}

export const unionGivenLetters = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "합집합이 주어질 때 문자를 포함한 원소",
  ability: "reasoning",
  plan: "B 의 원소 a+d 가 A∪B 의 원소임을 써서 a 의 후보를 구하고, 후보마다 되넣어 A∪B 가 주어진 집합과 같은지 확인한다.",
  why: "합집합의 원소라는 조건으로 a 의 후보를 구하고, 두 식이 모두 원소인 후보도 되넣어 합집합이 주어진 집합과 같은지 확인해야 한다.",
  concepts: [1],
  pre: [],
  bundle: "L",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, @, a^2+@\\}$, $B=\\{a+@, @\\}$에 대하여 $A\\cup B=\\{@\\}$일 때, 상수 $a$의 값은?",
  args: [],
  more: {
    domain: "u < v 는 1 ~ 9, w 는 1 ~ 9, c 는 −6 ~ 6(0 이 아님), d 는 −4 ~ 4(0 이 아님), a 는 −6 ~ 6(0 이 아님)",
    when: "답이 되는 a 가 하나이고, 두 식이 모두 A∪B 의 원소인데 되넣으면 합집합이 작아지는 다른 후보가 꼭 하나 있다. A∪B 의 원소는 넷 · 다섯이다.",
    branch: "답이 양수 / 음수",
    load: "a 의 후보 다섯 이하, 서로 다른 오답 넷",
    each: () => {
      const out: Args[] = [];
      for (const u of span(1, 8))
        for (const v of span(u + 1, 9))
          for (const w of span(1, 9))
            for (const c of span(-6, 6).filter((x) => x !== 0))
              for (const d of span(-4, 4).filter((x) => x !== 0))
                for (const a of span(-6, 6).filter((x) => x !== 0)) {
                  // `test`의 앞 세 거름을 여기서 먼저 — 남는 것의 차례는 그대로다(`spread`는 값마다의 해시로 줄 세운다).
                  const args: Args = [u, v, c, d, w, a];
                  const U = target(args);
                  if (U.length < 4 || U.length > 5 || U.some((y) => y < -9 || y > 30)) continue;
                  if (!repeats(args, a)) out.push(args);
                }
      // 앞의 2만 개에서도 통과하는 조건이 사백 개 남짓이다 — 차시를 만드는 시간을 줄이려 자른다.
      return spread(out, KEY).slice(0, 20000);
    },
    test: (...args) => {
      const U = target(args);
      const a0 = args[5];
      if (U.length < 4 || U.length > 5) return "합집합의 원소가 넷 · 다섯이 아니다";
      if (U.some((y) => y < -9 || y > 30)) return "원소가 크다";
      if (repeats(args, a0)) return "같은 원소를 두 번 쓴다";
      const right = valid(args);
      if (right.length !== 1) return "답이 되는 a 가 하나가 아니다";
      const stray = both(args).filter((a) => a !== a0);
      if (stray.length !== 1) return "되넣어 버릴 후보가 하나가 아니다";
      if (distinct(args).length < 4) return "서로 다른 오답이 넷이 안 된다";
      if (slips(args).some((x) => Math.abs(x.v) > 15)) return "오답이 크다";
      return loose(build(...args), (s) => check(s));
    },
    count: 10,
    twin: (...args) => `${target(args).join(",")}|${args[5]}`,
    same: (...args) => {
      const [u, v, c, d, w, a] = args;
      return [`L:${u},${v},${w}|${target(args).join(",")}|${a * a + c}/${a + d}`];
    },
    // 묶음 L 에 더하는 판단 «되넣어 합집합이 같은지 본다» — 빼면 두 식이 원소이기만 한 다른 후보
    drop: (...args) => `$${slips(args)[0]!.v}$`,
    audit: (...args) => {
      for (const s of slips(args))
        if (s.v !== s.again) return `오답 설명대로 다시 센 값이 보기와 다르다: ${s.why}`;
      try {
        const [u, v, c, d, w] = args;
        if (check([u, v, c, d, w, target(args).join(", ")].map(String)).answer !== args[5])
          return "정답을 다른 길로 센 값과 다르다";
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
  const [u, v, c, d, w, a0] = args;
  const U = target(args);
  const cand = fromB(args);
  const kept = both(args);
  const wrong: Wrong[] = distinct(args).map((s) => [s.v, s.why]);
  const lines = kept.map((a) => {
    const A = uniq([u, v, a * a + c]);
    const B = uniq([a + d, w]);
    const got = union(A, B);
    return `$a=${a}$이면 $A=${roster(A)}$, $B=${roster(B)}$이고 $A\\cup B=${roster(got)}$이므로 ${
      sameSet(got, U) ? "조건에 맞는다" : "조건에 맞지 않는다"
    }`;
  });
  return aim(
    {
      branch: a0 > 0 ? "답이 양수" : "답이 음수",
      slots: [u, v, c, d, w, U.join(", ")],
      answer: `$${a0}$`,
      steps: [
        `$a${signed(d)}$는 $B$의 원소이므로 $A\\cup B$의 원소이다. 따라서 $a${signed(d)}$는 $${U.join(", ")}$ 가운데 하나이고, $a$의 후보는 $${cand.join(", ")}$이다.`,
        `$a^2${signed(c)}$도 $A\\cup B$의 원소이어야 하므로 후보 가운데 $a=${kept.join(", ")}$만 남는다.`,
        `남은 후보를 넣어 $A\\cup B$를 만들어 본다. ${lines.join(". ")}.`,
        `따라서 $a=${a0}$이다.`,
      ],
      wrong,
    },
    seat(args),
  );
}
