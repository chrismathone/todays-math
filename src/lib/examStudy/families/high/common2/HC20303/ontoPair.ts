/**
 * 심화중 · 객관식 (통합 — HC20207 포함배제) — 치역과 공역이 같고 f(1)=f(2)(또는 f(1)≠f(2))인 함수의 개수.
 * 결정적인 판단(둘): ① 치역이 공역과 같으려면 Y 의 원소가 모두 함숫값으로 나와야 하므로, 값을 정하는 경우 전체에서
 *    빠진 원소가 있는 것을 포함배제로 뺀다. ② f(1)=f(2)이면 1 과 2 를 한 원소로 묶어 원소가 하나 적은 정의역으로 세고,
 *    f(1)≠f(2)이면 치역이 Y 인 함수 전체에서 f(1)=f(2)인 것을 뺀다(여사건).
 * 흔한 오해 «f(1)=f(2)를 보지 않음» · «포함배제의 마지막 항을 빠뜨림» · «치역 조건을 보지 않음» · «묶은 값을 따로 곱함» ·
 * «나머지는 남은 값만 쓴다고 봄» · «나머지 원소만으로 Y 를 채운다고 봄»은 모든 문항에서 다른 답을 낸다(audit 이 함수를
 * 모두 세어 확인). 보일 넷은 `o`(kit 의 `fours` 차례)로 고른다 — 정답 번호를 퍼뜨린다(HC20303 검토 뒤-6).
 * f(1)=f(2) 꼴은 묶은 뒤에도 원소가 공역보다 많아야 한다(HC20303 검토 뒤-4). 같으면 일대일대응의 수 m! 로 끝나 포함배제가
 * 필요 없다 — (4, 3) · (5, 4) 를 그 꼴에서 뺐다.
 */
import { eq, n as num, need, res } from "../../check";

/** m! */
const fact = (m: number): number => (m <= 1 ? 1 : m * fact(m - 1));
import { spec, type Wrong } from "../../spec";
import {
  countFunctions,
  ieCut,
  ieText,
  mathList,
  onto,
  pickFour,
  picksByMark,
  shownValue,
  upTo,
} from "./kit";

const HEAD =
  "$@$ 이하의 자연수 전체의 집합을 $X$, $@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, $X$에서 $Y$로의 함수 $f$ 가운데 치역과 공역이 같고";
const PROMPT = [
  `${HEAD} $f(1)=f(2)$인 것의 개수는?`,
  `${HEAD} $f(1)\\ne f(2)$인 것의 개수는?`,
];
/** X 의 원소 수 n, Y 의 원소 수 m, 꼴(0 같음 · 1 다름), 보기에 보일 오답 넷의 차례 o(kit 의 `fours`) */
type A = [n: number, m: number, form: number, o: number];

function answerOf(n: number, m: number, form: number) {
  return form === 0 ? onto(n - 1, m) : onto(n, m) - onto(n - 1, m);
}
function wrongs(n: number, m: number, form: number): Wrong[] {
  const ans = answerOf(n, m, form);
  const out: Wrong[] = [];
  const add = (v: number, why: string) => {
    if (v > 0 && v !== ans && !out.some(([w]) => w === `$${v}$`))
      out.push([`$${v}$`, why]);
  };
  if (form === 0) {
    const k = n - 1;
    add(
      onto(n, m),
      `$f(1)=f(2)$를 보지 않고 치역과 공역이 같은 함수를 모두 세어 $${ieText(n, m, false)}=${onto(n, m)}$으로 센 값이다.`,
    );
    add(
      ieCut(k, m),
      `포함배제에서 마지막 항을 빠뜨려 $${ieText(k, m, false, true)}=${ieCut(k, m)}$로 센 값이다.`,
    );
    add(
      m ** k,
      `치역이 공역과 같아야 함을 보지 않고 묶은 원소를 포함한 $${k}$개의 값을 정하는 $${m}^{${k}}=${m ** k}$가지를 센 값이다.`,
    );
    add(
      m * onto(k, m),
      `묶은 $f(1)=f(2)$의 값을 $${m}$가지로 따로 정해 $${m}\\times ${onto(k, m)}=${m * onto(k, m)}$으로 곱한 값이다. 묶은 값은 이미 $${k}$개의 값 안에 들어 있다.`,
    );
    add(
      m * onto(n - 2, m - 1),
      `$f(1)=f(2)$의 값을 $${m}$가지로 정한 뒤 나머지 원소 $${n - 2}$개가 그 값을 쓰지 않고 남은 $${m - 1}$개를 모두 채운다고 보아 $${m}\\times ${onto(n - 2, m - 1)}=${m * onto(n - 2, m - 1)}$으로 센 값이다.`,
    );
    add(
      m * onto(n - 2, m),
      `$f(1)=f(2)$의 값을 $${m}$가지로 정한 뒤 그 값도 치역에 든다는 것을 보지 않고 나머지 원소 $${n - 2}$개만으로 $Y$의 원소 $${m}$개를 모두 채운다고 보아 $${m}\\times ${onto(n - 2, m)}=${m * onto(n - 2, m)}$으로 센 값이다.`,
    );
  } else {
    const all = onto(n, m);
    const same = onto(n - 1, m);
    add(
      all,
      `$f(1)\\ne f(2)$를 보지 않고 치역과 공역이 같은 함수를 모두 세어 $${ieText(n, m, false)}=${all}$로 센 값이다.`,
    );
    add(
      same,
      `$f(1)=f(2)$인 것의 개수 $${same}$을 답으로 낸 값이다. 이것은 전체에서 빼야 할 수이다.`,
    );
    add(
      ieCut(n, m) - ieCut(n - 1, m),
      `두 번의 포함배제에서 모두 마지막 항을 빠뜨려 $${ieCut(n, m)}-${ieCut(n - 1, m)}=${ieCut(n, m) - ieCut(n - 1, m)}$으로 센 값이다.`,
    );
    add(
      m * (m - 1) * m ** (n - 2),
      `치역이 공역과 같아야 함을 보지 않고 $f(1)$, $f(2)$를 서로 다르게 정한 뒤 나머지를 자유롭게 정해 $${m}\\times ${m - 1}\\times ${m}^{${n - 2}}=${m * (m - 1) * m ** (n - 2)}$로 센 값이다.`,
    );
    add(
      m * (m - 1) * onto(n - 2, m - 2),
      `$f(1)$, $f(2)$를 $${m}\\times ${m - 1}$가지로 정한 뒤 나머지 원소 $${n - 2}$개가 남은 $${m - 2}$개의 값만 써서 모두 채운다고 보아 $${m * (m - 1)}\\times ${onto(n - 2, m - 2)}=${m * (m - 1) * onto(n - 2, m - 2)}$로 센 값이다.`,
    );
    add(
      m * (m - 1) * onto(n - 2, m),
      `$f(1)$, $f(2)$를 $${m}\\times ${m - 1}$가지로 정한 뒤 그 두 값도 치역에 든다는 것을 보지 않고 나머지 원소 $${n - 2}$개만으로 $Y$의 원소 $${m}$개를 모두 채운다고 보아 $${m * (m - 1)}\\times ${onto(n - 2, m)}=${m * (m - 1) * onto(n - 2, m)}$로 센 값이다.`,
    );
  }
  return out;
}
const shown = pickFour<Wrong>;
/** f(1)=f(2) 꼴은 묶은 뒤의 원소 n−1 개가 공역보다 많아야 한다 */
const BASES: readonly (readonly [number, number])[] = [
  [4, 3],
  [5, 3],
  [6, 3],
  [5, 4],
  [6, 4],
];

export const ontoPair = spec<A>({
  key: "count-onto-functions-with-pair-condition",
  format: "객관식",
  difficulty: "심화중",
  title: "치역과 공역이 같고 두 함숫값의 조건이 붙은 함수의 개수",
  ability: "reasoning",
  plan: "f(1)=f(2)이면 1, 2 를 한 원소로 묶어 치역이 Y 인 경우를 포함배제로 세고, f(1)≠f(2)이면 치역이 Y 인 함수 전체에서 f(1)=f(2)인 것을 뺀다.",
  why: "치역과 공역이 같으려면 Y 의 원소가 하나도 빠지지 않아야 하고, f(1)=f(2)는 두 원소가 같은 값을 가지는 것이므로 한 원소로 볼 수 있다.",
  concepts: [6],
  pre: ["h1-03-01-c1", "h1-03-01-c2"],
  bundle: "치역 위로",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "(n, m) 은 (4, 3) · (5, 3) · (6, 3) · (5, 4) · (6, 4), 꼴 둘 — f(1)=f(2) 꼴은 n−1>m 인 것만",
    when: "치역이 공역과 같은 함수가 있다. f(1)=f(2) 꼴은 묶은 뒤의 원소가 공역보다 많다. 여섯 오해의 답 가운데 서로 다르고 정답과 다른 것이 넷 이상이고, 보일 넷은 그 가운데에서 고른다.",
    branch: "f(1)=f(2) / f(1)≠f(2)",
    load: "답 400 이하",
    // 보일 넷의 차례는 정답 번호마다 하나만 낸다(kit 의 `picksByMark`).
    each: function* () {
      for (const [n, m] of BASES)
        for (const form of [0, 1]) {
          const ans = answerOf(n, m, form);
          if (ans <= 0) continue;
          const all = wrongs(n, m, form).map(([w]) => shownValue(w));
          for (const o of picksByMark(all, ans)) yield [n, m, form, o] as A;
        }
    },
    test: (n, m, form, o) => {
      const ans = answerOf(n, m, form);
      const all = wrongs(n, m, form);
      return (
        (ans <= 0 && "함수가 없음") ||
        (ans > 400 && "답이 큼") ||
        (form === 0 && n - 1 <= m && "묶은 뒤 원소가 공역보다 많지 않음") ||
        (shown(all, o).length < 4 && "오답이 모자라거나 고를 차례가 없음")
      );
    },
    audit: (n, m, form) => {
      // 함수를 모두 돌려 정답을 세고, 오답 설명의 값이 정답과 다른지 본다.
      const pair = (f: readonly number[]) =>
        form === 0 ? f[0] === f[1] : f[0] !== f[1];
      const want = countFunctions(
        upTo(n),
        upTo(m),
        (f) => new Set(f).size === m && pair(f),
      );
      if (want !== answerOf(n, m, form)) return `직접 센 값 ${want} ≠ 공식`;
      const all = wrongs(n, m, form);
      if (all.some(([w]) => w === `$${want}$`)) return "오답이 정답과 같음";
      // «나머지 원소만으로 Y 를 채움»은 f(1), f(2)를 뺀 원소의 함숫값만으로 치역이 Y 인 것을 센 값이다.
      const rest = countFunctions(
        upTo(n),
        upTo(m),
        (f) => new Set(f.slice(2)).size === m && pair(f),
      );
      const said =
        form === 0 ? m * onto(n - 2, m) : m * (m - 1) * onto(n - 2, m);
      if (rest !== said) return `나머지만으로 채운 값 ${rest} ≠ ${said}`;
      return false;
    },
    twin: (n, m, form) => `${n}|${m}|${form}`,
    same: (n, m, form) => [`h2f3:onto-pair:${n}|${m}|${form}`],
    count: 8,
    // 묶음 «치역 위로»에 더하는 판단: f(1)=f(2)를 묶거나(같음) 여사건으로 뺀다(다름). 빼면 치역이 Y 인 함수 전체를 낸다.
    drop: (n, m) => `$${onto(n, m)}$`,
  },
  make(n, m, form, o) {
    const ans = answerOf(n, m, form);
    const k = n - 1;
    /**
     * 원소 5개가 Y 의 원소 4개 위로 가는 셈은 포함배제 식을 설명 없이 쓰지 않고, 함숫값이 같은 두 원소를 골라 묶는 길로
     * 쓴다(재검토 HC20303b-5). 그 밖의 크기는 포함배제 그대로다.
     */
    const pairOnto = (d: number) =>
      `원소 $${d}$개의 함숫값에 $Y$의 원소 $${m}$개가 모두 나오려면 어느 두 원소만 함숫값이 같고 나머지는 서로 달라야 한다. 함숫값이 같은 두 원소를 고르는 방법은 ${"$"}{}_{${d}}\\mathrm{C}_{2}=${(d * (d - 1)) / 2}$가지이고, 이 둘을 하나로 보아 $${m}$개에 $Y$의 원소 $${m}$개를 하나씩 대응시키는 방법은 $${m}!=${fact(m)}$가지이다. 따라서 $${(d * (d - 1)) / 2}\\times ${fact(m)}=${onto(d, m)}$이다.`;
    const byPair = (d: number) => d === 5 && m === 4;
    const steps =
      form === 0
        ? [
            `$f(1)=f(2)$이므로 $1$, $2$를 한 원소로 묶으면, $f$를 정하는 것은 원소 $${k}$개(묶은 것과 ${mathList(upTo(n).slice(2))})의 함숫값을 $Y$에서 정하는 것과 같다.`,
            byPair(k)
              ? `치역과 공역이 같으려면 $Y$의 원소 $${m}$개가 모두 함숫값으로 나와야 한다. ${pairOnto(k)}`
              : `치역과 공역이 같으려면 $Y$의 원소 $${m}$개가 모두 함숫값으로 나와야 한다. 값을 정하는 $${m}^{${k}}$가지에서 $Y$의 원소 가운데 함숫값에 없는 것이 있는 경우를 포함배제로 빼면 $${ieText(k, m, false)}=${ans}$이다.`,
            `따라서 구하는 함수의 개수는 $${ans}$이다.`,
          ]
        : [
            byPair(n)
              ? `치역과 공역이 같은 함수의 개수를 먼저 센다. ${pairOnto(n)}`
              : `치역과 공역이 같은 함수는 $Y$의 원소 $${m}$개가 모두 함숫값으로 나오는 것이므로, $${m}^{${n}}$가지에서 함숫값에 없는 원소가 있는 경우를 포함배제로 빼면 $${ieText(n, m, false)}=${onto(n, m)}$개이다.`,
            `이 가운데 $f(1)=f(2)$인 것은 $1$, $2$를 한 원소로 묶어 원소 $${k}$개로 보면 $${ieText(k, m, false)}=${onto(k, m)}$개이다.`,
            `따라서 $f(1)\\ne f(2)$인 것의 개수는 $${onto(n, m)}-${onto(k, m)}=${ans}$이다.`,
          ];
    const all = wrongs(n, m, form);
    return {
      branch: form === 0 ? "f(1)=f(2)" : "f(1)≠f(2)",
      form,
      slots: [String(n), String(m)],
      answer: `$${ans}$`,
      steps,
      wrong: shown(all, o),
    };
  },
  check(slots, form) {
    // 인쇄된 n, m 으로 X 에서 Y 로의 함수를 모두 돌려 치역이 Y 이고 f(1), f(2)의 조건을 만족하는 것을 센다.
    const [n, m] = slots.map(Number);
    need(n >= 3 && n <= 7 && m >= 2 && m <= 5, "범위 밖");
    const count = countFunctions(
      upTo(n),
      upTo(m),
      (f) =>
        new Set(f).size === m && (form === 0 ? f[0] === f[1] : f[0] !== f[1]),
    );
    need(count > 0, "함수가 없다");
    // 원소 5개가 4개 위로 가는 셈은 «두 원소를 묶는 수 × 4!» 로 쓴다(만들기의 `pairOnto`). 묶는 수는 따로 센다.
    const pairs = (n * (n - 1)) / 2;
    const facts =
      form === 0
        ? []
        : n === 5 && m === 4
          ? [eq(`${pairs}\\times ${fact(m)}`, num(onto(n, m)))]
          : [eq(ieText(n, m, false), num(onto(n, m)))];
    return res(num(count), facts);
  },
});
