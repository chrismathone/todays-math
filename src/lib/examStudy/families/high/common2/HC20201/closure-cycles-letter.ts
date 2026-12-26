/**
 * HC20201 T4 — «x∈A 이면 1/(1−x)∈A» 에 문자 원소 a 를 넣은 꼴(심화상 서술형 · 검토 6 의 새 유형).
 * p∈A, a∈A 이고 원소가 가장 적은 A 의 원소가 세 개일 때, p 가 아닌 a 의 값의 합을 구한다.
 * 규칙을 세 번 쓰면 제자리라 p 에서 순환 {p, 1/(1−p), (p−1)/p} 가 생긴다. a 를 셋으로 나눈다:
 *   a=0 또는 1 — 규칙을 쓸 수 없어 원소가 넷 · a 가 순환 밖 — a 의 순환이 겹치지 않아 원소가 여섯 ·
 *   a 가 순환 위 — 원소 셋(p 는 뺀다).
 * 줄마다의 흔한 오류(둘째 값의 부호 · a=0, 1 을 넣음 · 한 번 쓴 값만 · 되돌아오는 값만 · p 도 넣음)를 끝까지 이어 간
 * 값이 서로 다르고 정답과 다르다(`audit`). 합성함수는 뒤 단원이라 쓰지 않는다.
 */
import { n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { gcd } from "../sets/core";
import { ratTex } from "../sets/fmt";
import { cycleT3, fT3, twinT3 } from "./closure-cycles-proof";

/** [p] — 정수 */
type A = [number];
type R = readonly [number, number];
const norm = ([a, b]: R): R => {
  if (b < 0) [a, b] = [-a, -b];
  const g = gcd(Math.abs(a), b) || 1;
  return [a / g, b / g];
};
const add = (x: R, y: R) => norm([x[0] * y[1] + y[0] * x[1], x[1] * y[1]]);
const tex = (x: R) => ratTex(x[0], x[1]);
export function valuesT4(p: number) {
  const c = cycleT3([p, 1]);
  const [p1, p2] = [c[1]!, c[2]!];
  const total = add(p1, p2);
  return {
    c,
    total,
    errors: {
      /** 규칙을 두 번 쓴 값의 부호를 틀림 */
      sign: add(p1, [-p2[0], p2[1]]),
      /** a=0, 1 도 원소가 셋이라 봄 */
      with01: add(total, [1, 1]),
      /** 한 번 쓴 값만 */
      once: p1,
      /** a 에 규칙을 쓴 값이 p 인 것만 */
      back: p2,
      /** p 도 a 의 값에 넣음 */
      withP: add(total, [p, 1]),
    },
  };
}

export const closureCyclesLetter = spec<A>({
  key: "closure-cycles-letter",
  format: "서술형",
  difficulty: "심화하",
  title: "규칙 1/(1−x) 로 닫힌 집합 — 문자 원소가 될 수 있는 값",
  ability: "reasoning",
  plan: "주어진 수의 순환을 구하고, 문자 원소가 0 또는 1 인 경우 · 순환 밖인 경우 · 순환 위인 경우로 나누어 원소가 세 개가 되는 값을 찾는다.",
  why: "주어진 수의 순환을 구하고, 원소가 세 개라는 조건을 읽어 문자 원소가 그 순환의 수여야 함을 판단한다(0, 1 과 순환 밖의 수를 나누어 보여도 된다).",
  concepts: [1, 3],
  pre: [],
  signed: true,
  prompt:
    "실수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$, $a\\in A$\n(나) $x\\in A$이면 $\\dfrac{1}{1-x}\\in A$이다. (단, $x\\ne 0$, $x\\ne 1$)\n\n원소가 가장 적은 집합 $A$의 원소가 세 개일 때, $@$가 아닌 실수 $a$의 값이 될 수 있는 모든 수의 합을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "p 는 2 ~ 7",
    when: "줄마다의 오류가 서로 다르고 정답과 다르다.",
    branch: "a 가 순환 위",
    load: "경우 셋 · 원소 셋",
    each: () => [[3], [4], [5], [6], [7], [2]],
    audit: (p) => {
      const { total, errors } = valuesT4(p);
      const vs = Object.values(errors).map((v) => `${v}`);
      return (
        (vs.includes(`${total}`) && "오류의 값이 정답과 같음") ||
        (new Set(vs).size !== vs.length && "오류의 값이 서로 같음")
      );
    },
    // 갈래가 하나라 쏠림 상한(count 의 절반)이 다섯이 되게 둔다 — 나오는 것은 다섯
    count: 10,
    // 1/x · 1−x 로 옮기면 순환이 순환으로 간다 — 순환이 같은 꼴이면 같은 문항
    twin: (p) => twinT3(p, 1, p, 1),
    same: (p) => [`cycles-letter:${twinT3(p, 1, p, 1)}`],
  },
  make(p) {
    const { c, total, errors: e } = valuesT4(p);
    const [p1, p2] = [c[1]!, c[2]!];
    const par = (v: R) => (v[0] < 0 ? `\\left(${tex(v)}\\right)` : tex(v));
    // 1/(1−x) 는 1−x 의 역수 — 겹친 분수 없이 한 번씩 적는다
    const walk = `규칙의 값은 $1-x$의 역수이므로 $${c.map((v) => `1-${par(v)}=${tex(norm([v[1] - v[0], v[1]]))}`).join("$, $")}$에서 $${[...c, c[0]!].map(tex).join("\\to ")}$이다.`;
    const letter = `문자 $x$에 규칙을 세 번 쓰면 $x$로 되돌아옴을 보여도 된다.`;
    return {
      branch: "a 가 순환 위",
      slots: [p, p],
      answer: `$${tex(total)}$`,
      steps: [
        walk,
        [
          `$${p}$는 세 번 만에 되돌아오므로 $${p}$의 순환의 세 수가 $A$에 들고 이 셋으로 닫힌다.`,
          `되돌아옴의 확인이 없다.`,
          letter,
          `둘째 값의 부호를 틀렸다(답 $${tex(e.sign)}$).`,
        ],
        [
          `$a=0$, $1$이면 규칙을 쓸 수 없어 원소가 넷이므로 $a\\ne 0$, $a\\ne 1$이다.`,
          `까닭 없이 $0$, $1$을 뺐다.`,
          `세 수 가운데 하나가 $a$임을 바로 보이면 이 기준과 다음 기준을 모두 준다.`,
          `$a=0$, $a=1$도 답에 넣었다(답 $${tex(e.with01)}$).`,
        ],
        [
          `$a$가 $${p}$의 순환 밖이면 $a$의 순환은 이와 겹치지 않아(겹치면 $a$도 든다) 원소가 여섯이다.`,
          `까닭 없이 원소가 많아진다고 했다.`,
          `$a$의 순환을 문자로 구해 견주어도 된다.`,
          `규칙을 한 번 쓴 값만 $a$로 보았다(답 $${tex(e.once)}$).`,
        ],
        [
          `$a$가 $${p}$의 순환의 다른 두 수이면 원소 셋인 $A$가 조건을 만족시키므로 둘 다 $a$의 값이다.`,
          `그때의 집합을 확인하지 않았다.`,
          `규칙을 써도 새 원소가 없음을 보여도 된다.`,
          `$a$에 규칙을 쓴 값이 $${p}$인 경우만 보았다(답 $${tex(e.back)}$).`,
        ],
        [
          `$a$의 값 두 개를 더하면 $${tex(p1)}+${tex(p2)}=${tex(total)}$이다.`,
          `합의 계산이 틀렸다.`,
          `통분하여 한 번에 더해도 된다.`,
          `$${p}$도 $a$의 값에 넣었다(답 $${tex(e.withP)}$).`,
        ],
      ],
    };
  },
  check(slots) {
    const p = Number(String(slots[0]).trim());
    need(Number.isInteger(p) && p === Number(String(slots[1]).trim()));
    need(p !== 0 && p !== 1, "처음 수에 규칙을 쓸 수 없다");
    // 규칙을 닫힐 때까지 쓴다
    const close = (xs: R[]) => {
      const set = [...xs];
      for (let grew = true; grew;) {
        grew = false;
        for (const v of [...set]) {
          if (v[0] === 0 || v[0] === v[1]) continue;
          const w = fT3(v);
          if (!set.some((y) => y[0] === w[0] && y[1] === w[1])) {
            set.push(w);
            grew = true;
          }
        }
      }
      return set;
    };
    const base = close([[p, 1]]);
    need(base.length === 3);
    // a 의 후보는 0, 1 과 순환의 수 — 0, 1 은 원소가 넷
    need(
      close([...base, [0, 1]]).length === 4 &&
        close([...base, [1, 1]]).length === 4,
    );
    const ok = base.slice(1);
    const total = add(ok[0]!, ok[1]!);
    const r = (v: R) => num(v[0], v[1]);
    return res(
      r(total),
      [r(base[0]!)],
      [0, 1],
      [r(base[0]!)],
      [r(base[0]!)],
      [r(total)],
    );
  },
});
