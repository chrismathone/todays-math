/**
 * 1-12 이등변삼각형이 되도록 하는 x축 위의 꼭짓점 — 모든 값의 합 (응용 · 단답형 · 그림 없음). 설계 §1 #12.
 *
 * 묶음 «이등변의 세 경우». 판단: 길이가 같은 두 변을 CA=CB · AB=AC · BA=BC 의 세 경우로 나누고, 경우마다 거리의 제곱으로
 * 방정식을 세운다(앞의 것은 일차, 뒤의 둘은 (a−p)²=r 꼴). 근이 없는 경우, 세 점이 한 직선 위에 놓이는 값, 두 경우에서 겹친 값을
 * 가려 서로 다른 값만 더한다.
 * 갈래: 세 점이 한 직선 위에 놓이는 값을 버린다 / 실근이 없는 경우가 있다 / 두 경우의 값이 겹친다. 문항마다 그 갈래의 판단을
 * 빼면 합이 달라진다(`test`).
 *
 * 같은 수: 두 점 A, B 의 배치를 x축을 따라 옮기기 · 두 축에 대한 대칭 · 맞바꿈 · 배수로 맞춘 열쇠(1-5 와 같은 꼴, 머리가 다르다).
 */
import { int, need, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { axisKey } from "./axis-equidistant";
import { P, isSquare, pick, rt, wr } from "./kit";

const KEY = "isosceles-sum";
type Args = [p1: number, q1: number, p2: number, q2: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const close = (u: number, v: number) => Math.abs(u - v) < 1e-9;

/** 세 경우의 값과 버릴 것 */
function casesOf(p1: number, q1: number, p2: number, q2: number) {
  const ab = (p2 - p1) ** 2 + (q2 - q1) ** 2;
  const lin = (p2 * p2 + q2 * q2 - p1 * p1 - q1 * q1) / (2 * (p2 - p1));
  const r2 = ab - q1 * q1; // AB=AC: (a−p1)²=r2
  const r3 = ab - q2 * q2; // BA=BC: (a−p2)²=r3
  const roots = (p: number, r: number) =>
    r < 0 ? [] : r === 0 ? [p] : [p - Math.sqrt(r), p + Math.sqrt(r)];
  // 세 점이 한 직선 위: C 가 직선 AB 와 x축의 교점(q1 ≠ q2)
  const flat = q1 === q2 ? undefined : p1 - (q1 * (p2 - p1)) / (q2 - q1);
  const list = [[lin], roots(p1, r2), roots(p2, r3)];
  const all = list.flat();
  const kept: number[] = [];
  for (const v of all)
    if (!(flat !== undefined && close(v, flat)) && !kept.some((k) => close(k, v)))
      kept.push(v);
  const sum = kept.reduce((s, v) => s + v, 0);
  // 흔한 오류의 합
  const noFlat = all.filter((v, i) => !all.slice(0, i).some((k) => close(k, v))).reduce((s, v) => s + v, 0);
  const twice = all
    .filter((v) => !(flat !== undefined && close(v, flat)))
    .reduce((s, v) => s + v, 0);
  const imag = sum + (r2 < 0 ? 2 * p1 : 0) + (r3 < 0 ? 2 * p2 : 0);
  const drop = (k: number) => {
    const rest: number[] = [];
    for (const v of list.filter((_, i) => i !== k).flat())
      if (!(flat !== undefined && close(v, flat)) && !rest.some((t) => close(t, v))) rest.push(v);
    return rest.reduce((s, v) => s + v, 0);
  };
  const hasFlat = flat !== undefined && all.some((v) => close(v, flat));
  const hasDup = all.some((v, i) => all.slice(0, i).some((k) => close(k, v)) && !(flat !== undefined && close(v, flat)));
  const noRoot = r2 < 0 || r3 < 0;
  // 가릴 것을 하나도 가리지 않은 합(근이 없는 경우도 두 근의 합 2p 로 센다)
  const careless = all.reduce((s, v) => s + v, 0) + (r2 < 0 ? 2 * p1 : 0) + (r3 < 0 ? 2 * p2 : 0);
  // 버린 값이 나온 경우(0: CA=CB, 1: AB=AC, 2: BA=BC)
  const flatCase = hasFlat ? list.findIndex((l) => l.some((v) => close(v, flat!))) : -1;
  // 흔한 오류(검토 3): 음의 제곱근을 빠뜨림 — 두 근인 경우에 p+√r 만 얻고 나머지는 바르게 가린다
  const plusOnly = (() => {
    const vs = [lin, ...[[p1, r2] as const, [p2, r3] as const].flatMap(([p, r]) => (r < 0 ? [] : [p + Math.sqrt(r)]))];
    const rest: number[] = [];
    for (const v of vs)
      if (!(flat !== undefined && close(v, flat)) && !rest.some((t) => close(t, v))) rest.push(v);
    return rest.reduce((s, v) => s + v, 0);
  })();
  return { ab, lin, r2, r3, flat, list, kept, sum, noFlat, twice, imag, drop, hasFlat, hasDup, noRoot, careless, flatCase, plusOnly };
}
const BRANCH = [
  "세 점이 한 직선 위에 놓이는 값을 버린다",
  "실근이 없는 경우가 있다",
  "두 경우의 값이 겹친다",
];
const branchOf = (...a: Args) => {
  const c = casesOf(...a);
  return c.hasFlat ? 0 : c.hasDup ? 2 : 1;
};
/** (a−p)²=r 의 근의 글 */
function rootText(p: number, r: number) {
  if (r < 0) return `$(a${sgn(-p)})^2=${r}$이므로 실수 $a$는 없다.`;
  if (r === 0) return `$(a${sgn(-p)})^2=0$이므로 $a=${p}$이다.`;
  if (isSquare(r)) {
    const k = Math.sqrt(r);
    return `$(a${sgn(-p)})^2=${r}$이므로 $a=${p - k}$ 또는 $a=${p + k}$이다.`;
  }
  return `$(a${sgn(-p)})^2=${r}$이므로 $a=${p}-${rt(r)}$ 또는 $a=${p}+${rt(r)}$이다.`;
}

export const isoscelesSum = spec<Args>({
  key: KEY,
  format: "단답형",
  // 검토 10: 세 경우로 나누고 경우마다 실근 · 버릴 값까지 따진다 — 심화하
  difficulty: "심화하",
  title: "이등변삼각형이 되도록 하는 꼭짓점의 모든 값의 합",
  ability: "reasoning",
  plan: "길이가 같은 두 변을 세 경우로 나누어 거리의 제곱으로 방정식을 세우고, 실근이 없는 경우 · 세 점이 한 직선 위에 놓이는 값 · 겹친 값을 가려 서로 다른 값만 더한다.",
  why: "같은 두 변을 세 경우로 나누고, 경우마다 방정식을 풀어 삼각형이 되지 않는 값과 겹친 값을 가린다. 경우 나누기와 버리기가 함께 든다.",
  concepts: [4, 2],
  pre: ["HC10206"],
  bundle: "이등변의 세 경우",
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("C")}(a, 0)$에 대하여 삼각형 $${P("ABC")}$가 이등변삼각형이 되도록 하는 모든 실수 $a$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain: "두 점의 좌표는 0 이 아닌 -6 ~ 6 의 정수",
    when: "CA=CB 인 값이 정수이다. 갈래의 판단(버리기 · 근이 없음 · 겹침)을 빼고 더한 합이 정답과 다르고, 한 경우를 빠뜨린 합과 근이 없는 경우를 두 근의 합으로 센 합도 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "AB 의 제곱은 90 이하, 합은 정수",
    each: () =>
      pick(
        R.flatMap((p1) => R.flatMap((q1) => R.flatMap((p2) => R.map((q2): Args => [p1, q1, p2, q2])))),
        KEY,
      ),
    test: (...a) => {
      const [p1, q1, p2, q2] = a;
      if (p1 === p2) return "두 점의 x좌표가 같다";
      const c = casesOf(...a);
      // 실제로 값을 더하는 경우를 하나 빠뜨린 합(근이 없거나 겹친 값만 낸 경우를 빼는 것은 오류가 아니다)
      const own = [0, 1, 2].filter((k) =>
        c.list[k]!.some(
          (v) =>
            c.kept.some((t) => close(t, v)) &&
            !c.list.some((l, j) => j !== k && l.some((t) => close(t, v))),
        ),
      );
      const wrongs = own.map((k) => c.drop(k));
      return (
        (!Number.isInteger(c.lin) && "CA=CB 인 값이 정수가 아니다") ||
        (c.ab > 90 && "두 점이 멀다") ||
        (!close(c.sum, Math.round(c.sum)) && "합이 정수가 아니다") ||
        (!(c.hasFlat || c.hasDup || c.noRoot) && "가릴 것이 없다") ||
        (c.hasFlat && close(c.noFlat, c.sum) && "버리지 않아도 합이 같다") ||
        (c.hasDup && close(c.twice, c.sum) && "겹친 값을 두 번 더해도 합이 같다") ||
        (c.noRoot && close(c.imag, c.sum) && "근이 없는 경우를 더해도 합이 같다") ||
        (wrongs.some((w) => close(w, c.sum)) && "흔한 오류의 합이 정답과 같다") ||
        // 검토 3: 근이 있는 경우를 통째로 빠뜨려도(버릴 값만 나오는 경우 포함) · 음의 제곱근을 빠뜨려도 같은 합
        ([0, 1, 2].some((k) => c.list[k]!.length > 0 && close(c.drop(k), c.sum)) &&
          "근이 있는 경우를 빠뜨려도 합이 같다") ||
        (close(c.plusOnly, c.sum) && "음의 제곱근을 빠뜨려도 합이 같다") ||
        (close(c.careless, c.sum) && "하나도 가리지 않은 합이 정답과 같다") ||
        (c.kept.length < 2 && "값이 하나뿐이다(합을 묻지 않는다)") ||
        (Math.abs(q1) === Math.abs(q2) && q1 === q2 && "두 점이 x축에 나란하다")
      );
    },
    twin: (...a) => axisKey(...a, 0).replace("axis:", "iso:"),
    same: (...a) => [axisKey(...a, 0).replace("axis:", "iso:")],
    count: 10,
    // 묶음에 더하는 판단(세 점이 한 직선 위 · 근이 없음 · 겹침을 가리기)을 빼면 모든 근을 더한다.
    drop: (...a) => `$${Math.round(casesOf(...a).careless)}$`,
  },
  make(...a) {
    const [p1, q1, p2, q2] = a;
    const c = casesOf(...a);
    const sum = Math.round(c.sum);
    const N = p2 * p2 + q2 * q2 - p1 * p1 - q1 * q1;
    // 합의 식에서는 0 을 뺀다.
    const values = c.kept
      .map((v) => (Number.isInteger(v) && v !== 0 ? `${v}` : ""))
      .filter(Boolean);
    const irrational = [
      [p1, c.r2],
      [p2, c.r3],
    ].filter(([, r]) => r! > 0 && !isSquare(r!));
    const steps = [
      `$\\overline{${P("AB")}}^2=(${p2}-${wr(p1)})^2+(${q2}-${wr(q1)})^2=${c.ab}$이다. 길이가 같은 두 변에 따라 세 경우로 나눈다.`,
      `(i) $\\overline{${P("CA")}}=\\overline{${P("CB")}}$일 때 $(a${sgn(-p1)})^2+${wr(q1)}^2=(a${sgn(-p2)})^2+${wr(q2)}^2$에서 $${2 * (p2 - p1)}a=${N}$이므로 $a=${c.lin}$이다.`,
      `(ii) $\\overline{${P("AB")}}=\\overline{${P("AC")}}$일 때 $(a${sgn(-p1)})^2+${wr(q1)}^2=${c.ab}$에서 ${rootText(p1, c.r2)}`,
      `(iii) $\\overline{${P("BA")}}=\\overline{${P("BC")}}$일 때 $(a${sgn(-p2)})^2+${wr(q2)}^2=${c.ab}$에서 ${rootText(p2, c.r3)}`,
    ];
    if (c.hasFlat) {
      // 버린 값에서 세 변의 길이: 한 변이 나머지 두 변의 합과 같다(세 점이 한 직선 위).
      const f = c.flat!;
      const [ac, bc] = [(f - p1) ** 2 + q1 * q1, (f - p2) ** 2 + q2 * q2];
      const rel =
        c.flatCase === 0
          ? `$\\overline{${P("CA")}}=\\overline{${P("CB")}}=${rt(ac)}$, $\\overline{${P("AB")}}=${rt(c.ab)}$이므로 $\\overline{${P("CA")}}+\\overline{${P("CB")}}=\\overline{${P("AB")}}$`
          : c.flatCase === 1
            ? `$\\overline{${P("AB")}}=\\overline{${P("AC")}}=${rt(c.ab)}$, $\\overline{${P("BC")}}=${rt(bc)}$이므로 $\\overline{${P("AB")}}+\\overline{${P("AC")}}=\\overline{${P("BC")}}$`
            : `$\\overline{${P("BA")}}=\\overline{${P("BC")}}=${rt(c.ab)}$, $\\overline{${P("AC")}}=${rt(ac)}$이므로 $\\overline{${P("BA")}}+\\overline{${P("BC")}}=\\overline{${P("AC")}}$`;
      steps.push(
        `$a=${f}$이면 ${rel}이다. 세 점 $${P("A")}$, $${P("B")}$, $${P("C")}$가 한 직선 위에 있어 삼각형이 되지 않으므로 이 값은 버린다.`,
      );
    }
    if (c.hasDup) steps.push(`두 경우에서 겹친 값은 한 번만 센다.`);
    const parts = [
      ...values,
      ...irrational.map(([p, r]) => `(${p}-${rt(r!)})+(${p}+${rt(r!)})`),
    ];
    const joined = parts
      .map((t, i) => (i === 0 || t.startsWith("-") ? t : `+${t}`))
      .join("");
    steps.push(
      parts.length === 1
        ? `따라서 서로 다른 $a$의 값의 합은 $${sum}$이다.`
        : `따라서 서로 다른 $a$의 값의 합은 $${joined}=${sum}$이다.`,
    );
    return {
      branch: BRANCH[branchOf(...a)]!,
      slots: [p1, q1, p2, q2],
      answer: `$${sum}$`,
      steps,
    };
  },
  check(slots) {
    const [P1, Q1, P2, Q2] = slots.map(int);
    need(P1 !== P2, "두 점의 x좌표가 같습니다.");
    // 다른 길: 근을 구하지 않고 경우마다 근의 합(근과 계수의 관계)과 유리수인 근만 다룬다.
    const AB = (P2 - P1) ** 2 + (Q2 - Q1) ** 2;
    const rational: [number, number][] = []; // [분자, 분모]
    let pairSum = 0;
    rational.push([P2 * P2 + Q2 * Q2 - P1 * P1 - Q1 * Q1, 2 * (P2 - P1)]);
    for (const [p, q] of [
      [P1, Q1],
      [P2, Q2],
    ] as const) {
      const r = AB - q * q;
      if (r < 0) continue;
      const k = Math.round(Math.sqrt(r));
      if (k * k === r) {
        rational.push([p - k, 1], [p + k, 1]);
      } else pairSum += 2 * p;
    }
    // 세 점이 한 직선 위: (P2−P1)(0−Q1) = (Q2−Q1)(a−P1)
    const onLine = ([n, d]: [number, number]) =>
      (P2 - P1) * (0 - Q1) * d === (Q2 - Q1) * (n - P1 * d);
    const seen: [number, number][] = [];
    for (const v of rational)
      if (!onLine(v) && !seen.some(([n, d]) => n * v[1] === v[0] * d)) seen.push(v);
    const total = seen.reduce((s, [n, d]) => s + n / d, 0) + pairSum;
    need(Number.isInteger(Math.round(total * 1e6) / 1e6), "합이 정수가 아닙니다.");
    return res(Math.round(total), [AB]);
  },
});
