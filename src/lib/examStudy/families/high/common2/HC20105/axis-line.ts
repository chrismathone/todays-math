/**
 * 5-4 좌표축과 만나지 않는 직선 위의 두 점 — 문자 좌표 (기본 · 단답형 · 그림 없음: 문자 좌표). 설계 §2.
 *
 * 판단 하나: y축과 만나지 않는 직선은 x=c(c≠0) 꼴이라 그 위의 두 점은 x좌표가 같다 · x축과 만나지 않는 직선은 y=c(c≠0) 꼴이라
 * y좌표가 같다. 같은 좌표의 식에서 a 를 구하고, 그 직선 위의 변 AB 를 밑변으로 삼각형 OAB 의 넓이를 구한다(높이는 |c|).
 * 막을 오해: y축과 만나지 않는다를 «y좌표가 같다»로 거꾸로 읽는다 — 그 식에서 나온 a 로는 답이 다르다(`test` 가 거른다).
 *
 * 같은 수: 원점이 든 세 점 O, A, B 의 배치(대칭 여덟 · 배수 · A 와 B 의 맞바꿈). 평행이동은 원점이 움직여 지우지 않는다.
 * 같은 배치에 문자의 식만 바꾼 문항은 같은 문항이다.
 */
import { eq, n } from "../../check";
import { spec } from "../../spec";
import { P, close, ft, lin, linText, pick, planeKey, whole, wr } from "./kit";

const KEY = "axis-line";
/**
 * 갈래(0: x=c 꼴 · 1: y=c 꼴 · 2: x=c 꼴인데 A 의 y좌표에도 a), 두 점의 같은 좌표의 식 α a+β · ε a+ζ, 남은 좌표 s · w
 * (갈래 2 에서 s 는 A 의 y좌표의 상수항이고 계수는 1)
 */
type Args = [
  form: number,
  al: number,
  be: number,
  ep: number,
  ze: number,
  s: number,
  w: number,
];
const COEF = [-2, -1, 1, 2, 3];
const CONST = [-7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7];
const SIDE = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

const solved = (...[form, al, be, ep, ze, s, w]: Args) => {
  const a = (ze - be) / (al - ep);
  const c = al * a + be;
  // 갈래 2: A 의 y좌표는 a+s
  const sa = form === 2 ? a + s : s;
  return { a, c, sa, w, area: (Math.abs(c) * Math.abs(sa - w)) / 2 };
};
/** 세 점 O, A, B */
const pointsOf = (...args: Args) => {
  const { c, sa, w } = solved(...args);
  return args[0] === 1
    ? ([
        [0, 0],
        [sa, c],
        [w, c],
      ] as const)
    : ([
        [0, 0],
        [c, sa],
        [c, w],
      ] as const);
};
const keyOf = (...args: Args) =>
  `axis:${planeKey(pointsOf(...args), { scale: true, orders: [[0, 1, 2], [0, 2, 1]] })}`;
const slotsOf = (...[form, al, be, ep, ze, s, w]: Args) => {
  const e1 = linText(al, be);
  const e2 = linText(ep, ze);
  if (form === 0) return [e1, ft(s), e2, ft(w)];
  if (form === 1) return [ft(s), e1, ft(w), e2];
  return [e1, linText(1, s), e2, ft(w)];
};

export const axisLine = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "좌표축과 만나지 않는 직선 위의 두 점",
  ability: "reasoning",
  plan: "y축(x축)과 만나지 않는 직선은 x=c(y=c) 꼴이므로 두 점의 x좌표(y좌표)가 같다는 식으로 a를 구하고, 변 AB를 밑변으로 넓이를 구한다.",
  why: "좌표축과 만나지 않는 직선이 x=c 또는 y=c 꼴이라는 판단 하나로 같은 좌표의 일차방정식을 세운다. 넓이는 밑변과 높이의 곱이다.",
  concepts: [2],
  pre: [],
  // 결정적인 판단이 «좌표축과 만나지 않는 직선은 x=c · y=c 꼴»이라 두 점의 묶음(5-3)과 따로 센다. 5-34 가 이 묶음에 더한다.
  bundle: "좌표축에 나란한 직선",
  prompt: [
    `원점 $${P("O")}$와 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선이 $y$축과 만나지 않을 때, 삼각형 $${P("OAB")}$의 넓이를 구하시오. (단, $a$는 상수이다.)`,
    `원점 $${P("O")}$와 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선이 $x$축과 만나지 않을 때, 삼각형 $${P("OAB")}$의 넓이를 구하시오. (단, $a$는 상수이다.)`,
    `원점 $${P("O")}$와 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선이 $y$축과 만나지 않을 때, 삼각형 $${P("OAB")}$의 넓이를 구하시오. (단, $a$는 상수이다.)`,
  ],
  args: [],
  more: {
    domain: "같은 좌표의 식은 계수 -2 ~ 3 · 상수 절댓값 7 이하의 a 의 일차식, 남은 좌표는 절댓값 6 이하",
    when: "a 가 0 이 아닌 정수이고, 같아지는 좌표 c 가 0 이 아니다(직선이 좌표축이 아니다). 남은 두 좌표가 달라 A ≠ B 이다. |a| ≠ |c|(a 를 높이로 쓰면 틀린다). 좌표를 거꾸로 읽어 같게 놓으면 답이 다르다.",
    branch: "x=c 꼴 / y=c 꼴 / x=c 꼴인데 다른 좌표에도 a",
    load: "|c| ≤ 8, 넓이 ≤ 40",
    // 같은 좌표의 두 식을 먼저 걸러(a 가 0 이 아닌 정수 · c ≠ 0 · |c| ≤ 8 · |a| ≠ |c|) 후보 수를 줄인다.
    each: () => {
      const eqs = COEF.flatMap((al) =>
        CONST.flatMap((be) =>
          COEF.flatMap((ep) =>
            CONST.flatMap((ze) => {
              if (al <= ep || (ze - be) % (al - ep) !== 0) return [];
              const a = (ze - be) / (al - ep);
              const c = al * a + be;
              return a && c && Math.abs(c) <= 8 && Math.abs(a) !== Math.abs(c)
                ? [[al, be, ep, ze] as const]
                : [];
            }),
          ),
        ),
      );
      return pick(
        [0, 1, 2].flatMap((form) =>
          eqs.flatMap(([al, be, ep, ze]) =>
            SIDE.flatMap((s) =>
              SIDE.map((w): Args => [form, al, be, ep, ze, s, w]),
            ),
          ),
        ),
        KEY,
      );
    },
    test: (...args) => {
      const [form, al, be, ep, ze] = args;
      const { a, c, sa, w, area } = solved(...args);
      if (!whole(a) || close(a, 0)) return "a 가 0 이 아닌 정수가 아니다";
      if (close(c, 0)) return "직선이 좌표축이다";
      if (Math.abs(c) > 8) return "같은 좌표가 멀다";
      if (close(sa, w)) return "두 점이 같다";
      if (Math.abs(sa) > 9) return "좌표가 멀다";
      if (close(Math.abs(a), Math.abs(c))) return "a 를 높이로 써도 맞다";
      if (area > 40) return "넓이가 크다";
      // 막을 오해: 다른 좌표를 같게 놓은 값 — 갈래 2 만 그 식이 a 를 정한다(a+s = w). 그 a 로 다시 구한 넓이가 정답과 다르다.
      if (form === 2) {
        const b = w - args[5];
        const c2 = al * b + be;
        const d2 = ep * b + ze;
        if (close((Math.abs(c2 - d2) * Math.abs(w)) / 2, area))
          return "좌표를 거꾸로 읽어도 같은 넓이";
      }
      // 두 식의 계수가 같으면 a 가 없다(each 가 이미 뺐다)
      if (al === ep) return "식의 계수가 같다";
      if (be === ze) return "a=0";
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 10,
  },
  make(...args) {
    const [form, al, be, ep, ze] = args;
    const { a, c, sa, w, area } = solved(...args);
    const [e1, e2] = [linText(al, be), linText(ep, ze)];
    const xy = form === 1 ? "y" : "x";
    const other = form === 1 ? "x" : "y";
    const axis = form === 1 ? "x" : "y";
    const A = form === 1 ? `(${ft(sa)}, ${ft(c)})` : `(${ft(c)}, ${ft(sa)})`;
    const B = form === 1 ? `(${ft(w)}, ${ft(c)})` : `(${ft(c)}, ${ft(w)})`;
    return {
      branch:
        form === 0
          ? "x=c 꼴"
          : form === 1
            ? "y=c 꼴"
            : "x=c 꼴인데 다른 좌표에도 a",
      form,
      slots: slotsOf(...args),
      answer: `$${ft(area)}$`,
      steps: [
        `두 점 $${P("A")}$, $${P("B")}$를 지나는 직선이 $${axis}$축과 만나지 않으므로 이 직선은 $${xy}=c$ ($c\\neq 0$) 꼴이고, 두 점의 $${xy}$좌표가 같다.`,
        `${al - ep === 1 ? `$${e1}=${e2}$에서 $a=${ft(a)}$이다.` : `$${e1}=${e2}$에서 $${linText(al - ep, 0)}=${ft(ze - be)}$이므로 $a=${ft(a)}$이다.`} 이때 $${P("A")}${A}$, $${P("B")}${B}$이고 직선 $${P("AB")}$는 $${xy}=${ft(c)}$이다.`,
        `변 $${P("AB")}$를 밑변으로 하면 밑변의 길이는 두 점의 $${other}$좌표의 차 $|${ft(sa)}-${wr(w)}|=${ft(Math.abs(sa - w))}$이고, 높이는 직선 $${xy}=${ft(c)}$ 위의 점과 원점 $${P("O")}$의 $${xy}$좌표의 차 $|${ft(c)}|=${ft(Math.abs(c))}$이다.`,
        `따라서 삼각형 $${P("OAB")}$의 넓이는 $\\dfrac{1}{2}\\times ${ft(Math.abs(sa - w))}\\times ${ft(Math.abs(c))}=${ft(area)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 갈래 0 · 2: [A 의 x, A 의 y, B 의 x, B 의 y] 에서 x 의 식이 같다 · 갈래 1: y 의 식이 같다
    const [i, j] = form === 1 ? [1, 3] : [0, 2];
    const [p1, p0] = lin(slots[i]);
    const [q1, q0] = lin(slots[j]);
    if (close(p1, q1)) throw Error("a 를 정할 수 없습니다.");
    const a = (q0 - p0) / (p1 - q1);
    const c = p1 * a + p0;
    if (close(c, 0)) throw Error("직선이 좌표축입니다.");
    const [k, l] = form === 1 ? [0, 2] : [1, 3];
    const at = (t: string) => {
      const [u1, u0] = lin(t);
      return u1 * a + u0;
    };
    const [s, w] = [at(slots[k]), at(slots[l])];
    if (close(s, w)) throw Error("두 점이 같습니다.");
    // 다른 길: 세 꼭짓점 O, A, B 를 둘러싼 직사각형에서 세 직각삼각형을 뺀다 — 한 변이 축에 나란해 넓이가 같다.
    const v = (Math.abs(c) * Math.abs(s - w)) / 2;
    return { answer: `$${ft(v)}$`, facts: [[eq("a", n(a))]] };
  },
});
