/**
 * 5-15 계수의 부호로 정한 직선이 지나지 않는 사분면 (기본 · 단답형 · 그림 없음). 설계 §2.
 *
 * 판단 하나: ax+by+c=0(b ≠ 0)은 y=-(a/b)x-(c/b) 이다 — 기울기 -a/b 와 y절편 -c/b 의 부호로 지나는 사분면이 정해진다.
 * 막을 오해: 기울기를 a/b, y절편을 c/b 로 읽어 부호를 반대로 한다 — 어느 하나라도 거꾸로 읽으면 다른 사분면이 나온다.
 *
 * 설계에서 바꾼 것: 객관식(기객) → 단답형. 보기가 사분면 이름이면 정답의 자리가 유형 열쇠로 정해져
 * «제3사분면 · 제1사분면 · …» 처럼 차례가 흐트러진다(수가 아닌 보기). 계수가 0 인 갈래는 5-34 · 5-17 이 맡는다.
 *
 * 갈래(주어진 부호의 꼴): 세 계수의 부호 / ab · bc 의 부호 / ab · ac 의 부호(bc 의 부호를 a² > 0 으로 얻는다).
 * 같은 수: 꼴과 (기울기의 부호, y절편의 부호). 세 계수의 부호를 모두 바꾸면 같은 직선이라 하나로 센다.
 */
import { spec } from "../../spec";

const KEY = "sign-quadrant";
/** 꼴(0: a, b, c · 1: ab, bc · 2: ab, ac), 세 부호(꼴 0 은 a, b, c · 꼴 1 · 2 는 둘째까지, 셋째는 0) */
type Args = [form: number, s1: number, s2: number, s3: number];
const rel = (s: number) => (s > 0 ? ">" : "<");
/** 기울기 · y절편의 부호(꼴마다) */
function signs(...[form, s1, s2, s3]: Args) {
  if (form === 0) return { slope: -s1 * s2, cut: -s3 * s2 };
  if (form === 1) return { slope: -s1, cut: -s2 };
  return { slope: -s1, cut: -s1 * s2 };
}
/** 사분면의 이름(수는 수식 안에) */
const QUAD = [1, 2, 3, 4].map((q) => `제$${q}$사분면`);
/** 기울기 · y절편의 부호로 지나지 않는 사분면(1 ~ 4) */
const missed = (slope: number, cut: number) =>
  slope > 0 ? (cut > 0 ? 4 : 2) : cut > 0 ? 3 : 1;
const passed = (m: number) =>
  `제${[1, 2, 3, 4]
    .filter((q) => q !== m)
    .map((q) => `$${q}$`)
    .join(", ")}사분면`;
const keyOf = (...a: Args) => {
  const { slope, cut } = signs(...a);
  return `E:${a[0]}:${slope}:${cut}`;
};

export const signQuadrant = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "계수의 부호로 정한 직선이 지나지 않는 사분면",
  ability: "reasoning",
  plan: "ax+by+c=0을 y=-(a/b)x-(c/b)로 고쳐 기울기 -a/b와 y절편 -c/b의 부호를 정하고, 그 부호로 지나는 사분면을 고른다.",
  why: "일차방정식을 기울기와 y절편의 꼴로 고치는 판단 하나로, 계수의 부호에서 두 값의 부호를 읽는다.",
  concepts: [4],
  pre: [],
  bundle: "계수의 부호와 사분면",
  prompt: [
    `세 상수 $a$, $b$, $c$에 대하여 $a@0$, $b@0$, $c@0$일 때, 직선 $ax+by+c=0$이 지나지 않는 사분면을 구하시오.`,
    `세 상수 $a$, $b$, $c$에 대하여 $ab@0$, $bc@0$일 때, 직선 $ax+by+c=0$이 지나지 않는 사분면을 구하시오.`,
    `세 상수 $a$, $b$, $c$에 대하여 $ab@0$, $ac@0$일 때, 직선 $ax+by+c=0$이 지나지 않는 사분면을 구하시오.`,
  ],
  args: [],
  more: {
    domain: "부호 셋(꼴 0) 또는 둘(꼴 1 · 2)이 저마다 양 · 음",
    when: "꼴 0 은 a 를 양수로 둔다(세 부호를 모두 바꾸면 같은 직선).",
    branch: "세 계수의 부호 / ab와 bc의 부호 / ab와 ac의 부호",
    load: "—",
    each: () =>
      [0, 1, 2].flatMap((form) =>
        [1, -1].flatMap((s1) =>
          [1, -1].flatMap((s2) =>
            (form === 0 ? [1, -1] : [0]).map((s3): Args => [form, s1, s2, s3]),
          ),
        ),
      ),
    test: (form, s1) => form === 0 && s1 < 0 && "세 부호를 모두 바꾼 것과 같다",
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
  },
  make(form, s1, s2, s3) {
    const { slope, cut } = signs(form, s1, s2, s3);
    const m = missed(slope, cut);
    const sl = slope > 0 ? "양수" : "음수";
    const ct = cut > 0 ? "양수" : "음수";
    const second =
      form === 0
        ? `$a${rel(s1)}0$, $b${rel(s2)}0$이므로 기울기 $-\\dfrac{a}{b}${rel(slope)}0$이고, $b${rel(s2)}0$, $c${rel(s3)}0$이므로 $y$절편 $-\\dfrac{c}{b}${rel(cut)}0$이다.`
        : form === 1
          ? `$\\dfrac{a}{b}=\\dfrac{ab}{b^2}$이고 $b^2>0$이므로 $\\dfrac{a}{b}$의 부호는 $ab$의 부호와 같다. 같은 방법으로 $\\dfrac{c}{b}$의 부호는 $bc$의 부호와 같다. 따라서 $ab${rel(s1)}0$에서 기울기 $-\\dfrac{a}{b}${rel(slope)}0$이고, $bc${rel(s2)}0$에서 $y$절편 $-\\dfrac{c}{b}${rel(cut)}0$이다.`
          : `$\\dfrac{a}{b}=\\dfrac{ab}{b^2}$이고 $b^2>0$이므로 $ab${rel(s1)}0$에서 기울기 $-\\dfrac{a}{b}${rel(slope)}0$이다. 또 $ab\\times ac=a^2bc$이고 $a^2>0$이므로 $bc$의 부호는 $ab\\times ac$의 부호와 같아 $bc${rel(s1 * s2)}0$이고, $y$절편 $-\\dfrac{c}{b}${rel(cut)}0$이다.`;
    return {
      branch:
        form === 0
          ? "세 계수의 부호"
          : form === 1
            ? "ab와 bc의 부호"
            : "ab와 ac의 부호",
      form,
      slots: form === 0 ? [rel(s1), rel(s2), rel(s3)] : [rel(s1), rel(s2)],
      answer: QUAD[m - 1]!,
      steps: [
        `$b\\neq 0$이므로 $ax+by+c=0$을 $y$에 대하여 풀면 $y=-\\dfrac{a}{b}x-\\dfrac{c}{b}$이다.`,
        second,
        `기울기가 ${sl}이고 $y$절편이 ${ct}인 직선은 ${passed(m)}을 지난다. 따라서 이 직선이 지나지 않는 사분면은 ${QUAD[m - 1]}이다.`,
      ],
    };
  },
  check(slots, form) {
    const s = slots.map((t) => (String(t).trim() === ">" ? 1 : -1));
    // 다른 길: 부호가 맞는 계수 하나를 골라 두 절편 −c/a · −c/b 의 부호로 정한다.
    const [a, b, c] =
      form === 0 ? s : form === 1 ? [s[0], 1, s[1]] : [1, s[0], s[1]];
    const X = -c / a;
    const Y = -c / b;
    // 두 절편이 모두 양수이면 원점 쪽 제3사분면을 지나지 않는다 …
    const m = X > 0 ? (Y > 0 ? 3 : 2) : Y > 0 ? 4 : 1;
    return { answer: QUAD[m - 1]!, facts: [] };
  },
});
