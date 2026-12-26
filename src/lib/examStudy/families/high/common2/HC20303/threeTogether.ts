/**
 * 심화상 · 객관식 (통합 — HC10303 조합 · HC10301 곱의 법칙) — 항등함수 f, 상수함수 g, 일대일대응 h 가 함께 조건을
 * 만족시키는 순서쌍 (g, h)의 개수.
 * (가) h(x)=f(x)인 x 가 m 개. (나) 꼴 0: h(x)=g(x)이면 h(x)=f(x). 꼴 1: h(x)=g(x)이면 h(x)≠f(x).
 * 결정적인 판단(셋, 잇닿음): ① h 는 일대일대응이므로 g 의 값 c 를 함숫값으로 가지는 x 가 꼭 하나 있다. ② (나)에서 그 x 가
 * h(x)=x 인 원소(꼴 0)이거나 아닌 원소(꼴 1)이므로, c 는 h(x)=x 인 m 개(꼴 0) 또는 나머지 n−m 개(꼴 1) 가운데 하나이다.
 * ③ (가)를 만족시키는 h 는 h(x)=x 인 m 개를 고르고 나머지가 모두 자기 자신이 아닌 함숫값을 가지는 수이다.
 * 오답은 꼴마다 실수를 끝까지 계산한 값이다. «c 를 고르는 수를 곱하지 않음»(m=1 · n−m=1) · «나머지를 (n−m)!−1 로 셈»
 * (n−m=2) · «(나)를 거꾸로 읽음»(n=2m)이 정답을 내는 조건은 고르지 않는다(audit 이 모두 세어 확인).
 * 보일 넷은 `o`(kit 의 `fours` 차례)로 고른다. 정답보다 작은 값이 나오는 실수(c 의 수를 곱하지 않음 · h(x)=x 인 원소를
 * 고르는 조합을 곱하지 않음 · 곱하지 않고 더함)와 큰 값이 나오는 실수를 함께 두어 정답 번호를 퍼뜨린다(HC20303 검토 뒤-6).
 */
import { eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  C,
  cEq,
  cT,
  fact,
  moved,
  P,
  perms,
  pickFour,
  picksByMark,
  shownValue,
} from "./kit";

const HEAD =
  "$@$ 이하의 자연수 전체의 집합을 $X$라 할 때, $X$에서 $X$로의 세 함수 $f$, $g$, $h$가 있다. $f$는 항등함수, $g$는 상수함수, $h$는 일대일대응이고 다음 조건을 만족시킬 때, 순서쌍 $(g, h)$의 개수는?\n\n(가) $h(x)=f(x)$를 만족시키는 $X$의 원소 $x$의 개수는 $@$이다.";
const PROMPT = [
  `${HEAD}\n(나) $X$의 원소 $x$에 대하여 $h(x)=g(x)$이면 $h(x)=f(x)$이다.`,
  `${HEAD}\n(나) $X$의 원소 $x$에 대하여 $h(x)=g(x)$이면 $h(x)\\ne f(x)$이다.`,
];
/** 꼴, X 의 원소 수 n, h(x)=x 인 원소의 수 m, 보기에 보일 오답 넷의 차례 o(kit 의 `fours`) */
type A = [form: number, n: number, m: number, o: number];

const mult = (form: number, n: number, m: number) => (form === 0 ? m : n - m);
const hCount = (n: number, m: number) => C(n, m) * moved(n - m);
const answerOf = (form: number, n: number, m: number) =>
  mult(form, n, m) * hCount(n, m);

function wrongs(form: number, n: number, m: number): Wrong[] {
  const ans = answerOf(form, n, m);
  const k = mult(form, n, m);
  const F = hCount(n, m);
  const out: Wrong[] = [];
  const add = (v: number, why: string) => {
    if (v > 0 && v !== ans && !out.some(([w]) => w === `$${v}$`))
      out.push([`$${v}$`, why]);
  };
  const where = form === 0 ? "$h(x)=x$인" : "$h(x)\\ne x$인";
  const other = form === 0 ? "$h(x)\\ne x$인" : "$h(x)=x$인";
  add(
    F,
    `$g$의 값 $c$가 될 수 있는 ${where} 원소 $${k}$개를 곱하지 않고, (가)를 만족시키는 $h$의 개수 $${F}$만 센 값이다.`,
  );
  add(
    n * F,
    `(나)를 보지 않고 $g$의 값을 $${n}$가지로 보아 $${n}\\times ${F}=${n * F}$로 센 값이다.`,
  );
  add(
    k * C(n, m) * (fact(n - m) - 1),
    `나머지 $${n - m}$개의 원소가 모두 자기 자신이 아닌 함숫값을 가지는 경우를 일대일대응 $${n - m}!$가지에서 항등인 것 하나만 뺀 $${fact(n - m) - 1}$가지로 보아 $${k}\\times ${C(n, m)}\\times ${fact(n - m) - 1}=${k * C(n, m) * (fact(n - m) - 1)}$으로 센 값이다.`,
  );
  add(
    (n - k) * F,
    `(나)를 거꾸로 읽어 $g$의 값을 ${other} 원소 $${n - k}$개에서 골라 $${n - k}\\times ${F}=${(n - k) * F}$로 센 값이다.`,
  );
  add(
    k * C(n, m) * fact(n - m),
    `$h(x)=x$인 원소 $${m}$개를 고른 뒤 나머지 원소의 함숫값을 아무렇게나 정해 $${k}\\times ${C(n, m)}\\times ${n - m}!=${k * C(n, m) * fact(n - m)}$으로 센 값이다. 나머지에서도 $h(x)=x$인 원소가 생길 수 있다.`,
  );
  if (m >= 2)
    add(
      k * P(n, m) * moved(n - m),
      `$h(x)=x$인 원소 $${m}$개를 순서를 생각하여 $${P(n, m)}$가지로 골라 $${k}\\times ${P(n, m)}\\times ${moved(n - m)}=${k * P(n, m) * moved(n - m)}$로 센 값이다. 고른 원소의 순서는 $h$를 바꾸지 않는다.`,
    );
  add(
    k * moved(n - m),
    `$h(x)=x$인 원소 $${m}$개를 고르는 $${cT(n, m)}=${C(n, m)}$가지를 곱하지 않고 $${k}\\times ${moved(n - m)}=${k * moved(n - m)}$로 센 값이다.`,
  );
  add(
    k + F,
    `$h$의 개수 $${F}$와 $c$의 개수 $${k}$를 곱하지 않고 더해 $${F}+${k}=${F + k}$로 센 값이다.`,
  );
  return out;
}
const shown = pickFour<Wrong>;

/** 원소 v 개가 모두 자기 자신이 아닌 함숫값을 가지는 일대일대응의 수를 센 글 */
function movedText(v: number): string {
  if (v === 2)
    return "나머지 원소 $2$개는 서로의 함숫값이 되어야 하므로 $1$가지이다.";
  if (v === 3)
    return "나머지 원소 $3$개가 모두 자기 자신이 아닌 함숫값을 가지려면 세 원소가 차례로 돌아가며 서로의 함숫값이 되어야 하므로 $2$가지이다.";
  return "나머지 원소 $4$개 가운데 가장 작은 것을 $a$, $h(a)=b$라 하면 $b$는 $3$가지이다. $h(b)=a$이면 남은 두 원소는 서로의 함숫값이 되어 $1$가지이고, $h(b)\\ne a$이면 $h(b)$는 $a$, $b$가 아닌 두 값 가운데 하나이고 나머지는 하나로 정해져 $2$가지이다. 그러므로 $3\\times (1+2)=9$가지이다.";
}

export const threeTogether = spec<A>({
  key: "count-constant-and-bijection-pairs-with-identity",
  format: "객관식",
  difficulty: "심화상",
  title:
    "항등함수 · 상수함수 · 일대일대응이 함께 조건을 만족시키는 순서쌍의 개수",
  ability: "reasoning",
  plan: "h 가 일대일대응이라 상수 c 를 함숫값으로 가지는 원소가 하나뿐임을 쓰고, (나)로 c 의 자리를 정한 뒤 (가)를 만족시키는 h 의 수에 c 의 수를 곱한다.",
  why: "일대일대응은 공역의 원소마다 그것을 함숫값으로 가지는 원소가 꼭 하나 있으므로, (나)는 그 한 원소에 대한 조건이 되어 c 가 고를 수 있는 값을 정한다.",
  concepts: [2, 4, 5],
  pre: ["h1-03-03-c1", "h1-03-01-c2"],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "꼴 0 의 (n, m) 은 (5, 2) · (6, 2) · (7, 4), 꼴 1 은 (4, 1) · (5, 1) · (5, 2) · (7, 4)",
    when: "오답 넷 이상이 서로 다르고 정답과 다르다. c 의 수가 1 이 아니고(m≠1 · n−m≠1), 나머지가 셋 이상, n≠2m.",
    branch: "꼴 0 c 는 h(x)=x 인 원소 / 꼴 1 c 는 h(x)≠x 인 원소",
    load: "답 400 이하",
    each: function* () {
      const base = [
        [0, 5, 2],
        [1, 4, 1],
        [0, 6, 2],
        [1, 5, 2],
        [0, 7, 4],
        // 꼴 1 은 넷 가운데 셋을 고른다. 검토를 받은 (7, 4)를 (5, 1) 앞에 두어 고르는 조건이 그대로 남게 한다.
        [1, 7, 4],
        [1, 5, 1],
      ];
      // 보일 넷의 차례는 정답 번호마다 하나만 낸다(kit 의 `picksByMark`).
      for (const [form, n, m] of base) {
        const all = wrongs(form, n, m).map(([w]) => shownValue(w));
        for (const o of picksByMark(all, answerOf(form, n, m)))
          yield [form, n, m, o] as A;
      }
    },
    test: (form, n, m, o) => {
      const ans = answerOf(form, n, m);
      const all = wrongs(form, n, m);
      return (
        (mult(form, n, m) < 2 && "c 의 수가 하나") ||
        (n - m < 3 && "나머지가 셋 미만") ||
        (n === 2 * m && "(나)를 거꾸로 읽어도 같은 답") ||
        (ans > 400 && "답이 큼") ||
        (shown(all, o).length < 4 && "오답이 모자라거나 고를 차례가 없음")
      );
    },
    audit: (form, n, m) => {
      let want = 0;
      for (const h of perms(n)) {
        if (h.filter((v, i) => v === i + 1).length !== m) continue;
        for (let c = 1; c <= n; c++)
          if (
            h.every(
              (v, i) => v !== c || (form === 0 ? v === i + 1 : v !== i + 1),
            )
          )
            want++;
      }
      if (want !== answerOf(form, n, m))
        return `직접 센 값 ${want} ≠ ${answerOf(form, n, m)}`;
      if (wrongs(form, n, m).some(([w]) => w === `$${want}$`))
        return "오답이 정답과 같음";
      // «조합을 곱하지 않음»의 바탕: h(x)=x 인 원소가 정확히 1 … m 인 일대일대응의 수가 moved(n−m)이다.
      let fixedFirst = 0;
      for (const h of perms(n))
        if (h.every((v, i) => (v === i + 1) === i < m)) fixedFirst++;
      if (fixedFirst !== moved(n - m))
        return `h(x)=x 인 원소를 정한 h 의 수 ${fixedFirst} ≠ ${moved(n - m)}`;
      return false;
    },
    twin: (form, n, m) => `${form}|${n}|${m}`,
    same: (form, n, m) => [`h2f3:three-together:${form}|${n}|${m}`],
    // 꼴 0 의 조건이 셋뿐이라 갈래 균형(한 갈래 절반까지)에서 여섯이 끝이다.
    count: 6,
  },
  make(form, n, m, o) {
    const ans = answerOf(form, n, m);
    const k = mult(form, n, m);
    const F = hCount(n, m);
    const steps = [
      `$f$는 항등함수이므로 $f(x)=x$이고, $g$는 상수함수이므로 $g(x)=c$($c$는 $X$의 원소)로 놓는다. (가)에서 $h(x)=x$인 원소는 $${m}$개이다.`,
      form === 0
        ? `$h$는 일대일대응이므로 $h(x)=c$인 $x$가 꼭 하나 있다. (나)에서 이 $x$는 $h(x)=x$를 만족시키므로 $x=c$, 곧 $h(c)=c$이다. 거꾸로 $h(c)=c$이면 $h(x)=c$인 원소는 $c$뿐이므로 (나)가 성립한다. 따라서 $c$는 $h(x)=x$인 원소 $${m}$개 가운데 하나이다.`
        : `$h$는 일대일대응이므로 $h(x)=c$인 $x$가 꼭 하나 있다. (나)에서 이 $x$는 $h(x)\\ne x$를 만족시키므로 $x\\ne c$, 곧 $h(c)\\ne c$이다. 거꾸로 $h(c)\\ne c$이면 $h(x)=c$인 원소는 $c$가 아니므로 (나)가 성립한다. 따라서 $c$는 $h(x)\\ne x$인 원소 $${n - m}$개 가운데 하나이다.`,
      `(가)를 만족시키는 $h$는 $h(x)=x$인 원소 $${m}$개를 고르는 $${cEq(n, m)}$가지마다, 나머지 $${n - m}$개의 원소가 모두 자기 자신이 아닌 함숫값을 가지는 경우를 곱한 것이다. ${movedText(n - m)}`,
      `그러므로 $h$는 $${C(n, m)}\\times ${moved(n - m)}=${F}$가지이고, $h$마다 $c$는 $${k}$가지이다.`,
      `따라서 순서쌍 $(g, h)$의 개수는 $${F}\\times ${k}=${ans}$이다.`,
    ];
    return {
      branch:
        form === 0 ? "꼴 0 c 는 h(x)=x 인 원소" : "꼴 1 c 는 h(x)≠x 인 원소",
      form,
      slots: [String(n), String(m)],
      answer: `$${ans}$`,
      steps,
      wrong: shown(wrongs(form, n, m), o),
    };
  },
  check(slots, form) {
    // 인쇄된 n, m 으로 상수 c 와 일대일대응 h 를 모두 돌려 (가) · (나)를 만족하는 순서쌍을 센다.
    const [n, m] = slots.map(Number);
    need(n >= 2 && n <= 8 && m >= 0 && m <= n, "범위 밖");
    let count = 0;
    let hs = 0;
    for (const h of perms(n)) {
      if (h.filter((v, i) => v === i + 1).length !== m) continue;
      hs++;
      for (let c = 1; c <= n; c++)
        if (
          h.every((v, i) => v !== c || (form === 0 ? v === i + 1 : v !== i + 1))
        )
          count++;
    }
    need(count > 0, "순서쌍이 없다");
    return res(
      num(count),
      [eq(cT(n, m), num(C(n, m)))],
      [eq(`${C(n, m)}\\times ${moved(n - m)}`, num(hs))],
    );
  },
});
