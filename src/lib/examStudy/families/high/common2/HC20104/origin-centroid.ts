/**
 * 4-3 무게중심이 원점일 때 두 문자 (기본 · 객관식 · 그림 없음 — 문자가 든 점은 그릴 수 없다). 설계 §4(원 #3).
 *
 * 판단: 무게중심이 원점이면 세 꼭짓점의 x좌표의 합과 y좌표의 합이 각각 0 이다. 두 문자는 서로 다른 꼭짓점의 서로 다른
 * 좌표에 있어 x좌표의 식이 a 를, y좌표의 식이 b 를 정한다.
 * 묻는 값은 a − b 이다 — a + b 는 «여섯 좌표의 합이 0» 하나로도 나와 두 식을 따로 세우는지 가리지 못한다(설계 §0 «식 하나로
 * 끝나지 않게»). ab 는 한 문자의 부호를 틀린 값이 정답과 부호만 달라 보기로 쓸 수 없다.
 * 갈래: 문자만 있는 좌표 / 문자에 수를 더한 좌표(옮길 수가 하나 더 있다).
 *
 * 보기: 오답은 a 또는 b 의 부호(옮길 때 바꾸지 않음 — 문항마다 한쪽만) · 한 꼭짓점의 좌표를 빠뜨림 · 음수인 좌표의 부호 ·
 * (갈래 2) 문자에 더한 수를 옮기지 않음. 정답과 부호만 다른 값(두 문자의 부호를 모두 틀림 · a 와 b 를 바꿈)은 쓰지 않는다.
 *
 * 같은 수: 여섯 좌표의 절댓값의 목록과 갈래(부호 · x↔y · 이름 바꿈을 지운다).
 */
import { eq, int, n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { P, bent, ft, hashOf, mix, wr } from "./kit";

const KEY = "origin-centroid";
/** A(a+u, ay), B(bx, b+v), C(cx, cy) — 갈래 0 이면 u = v = 0 */
type Args = [
  ay: number,
  bx: number,
  cx: number,
  cy: number,
  u: number,
  v: number,
  form: number,
];

const solve = (...[ay, bx, cx, cy, u, v]: Args) => {
  const a = -(bx + cx) - u;
  const b = -(ay + cy) - v;
  return { a, b, ans: a - b };
};
/** «a+3» · «a-3» · «a» */
const withNum = (letter: string, c: number) =>
  c === 0 ? letter : `${letter}${c < 0 ? c : `+${c}`}`;

type Slip = { value: number; why: string; again: number };
function slips(...x: Args): Slip[] {
  const [ay, bx, cx, cy, u, v, form] = x;
  const { a, b } = solve(...x);
  const A = withNum("a", u);
  const B = withNum("b", v);
  const out: Slip[] = [];
  // 한 문자의 부호(옮길 때 바꾸지 않음) — 둘을 다 쓰면 둘이 서로 부호만 달라 하나만 쓴다.
  if (hashOf([x, "sign"], 2) === 0)
    out.push({
      value: -a - b,
      why: `$${A}+${wr(bx)}+${wr(cx)}=0$에서 $a$가 아닌 수의 합 $${bx + cx + u}$를 옮길 때 부호를 바꾸지 않아 $a=${bx + cx + u}$로 놓았다.`,
      again: bx + cx + u - b,
    });
  else
    out.push({
      value: a + b,
      why: `$${ft(ay)}+${B}+${wr(cy)}=0$에서 $b$가 아닌 수의 합 $${ay + cy + v}$를 옮길 때 부호를 바꾸지 않아 $b=${ay + cy + v}$로 놓았다.`,
      again: a - (ay + cy + v),
    });
  // 한 꼭짓점의 좌표를 빠뜨림(어느 점인지는 조건마다)
  const ox = hashOf([x, "ox"], 2);
  const [nx, vx] = ox === 0 ? ["B", bx] : ["C", cx];
  out.push({
    value: -(bx + cx - vx) - u - b,
    why: `$x$좌표의 합에서 점 $${P(nx)}$의 $x$좌표 $${vx}$를 빠뜨려 $a=${-(bx + cx - vx) - u}$로 놓았다.`,
    again: a + vx - b,
  });
  const oy = hashOf([x, "oy"], 2);
  const [ny, vy] = oy === 0 ? ["A", ay] : ["C", cy];
  out.push({
    value: a - (-(ay + cy - vy) - v),
    why: `$y$좌표의 합에서 점 $${P(ny)}$의 $y$좌표 $${vy}$를 빠뜨려 $b=${-(ay + cy - vy) - v}$로 놓았다.`,
    again: a - (b + vy),
  });
  // 음수인 좌표를 더할 때 부호를 바꿈
  const negX = [
    ["B", bx],
    ["C", cx],
  ].filter(([, t]) => (t as number) < 0) as [string, number][];
  if (negX.length) {
    const [nm, t] = negX[hashOf([x, "nx"], negX.length)];
    const a2 = -(bx + cx - 2 * t) - u;
    out.push({
      value: a2 - b,
      why: `$x$좌표의 합에서 점 $${P(nm)}$의 $x$좌표 $${t}$의 부호를 바꾸어 $${-t}$를 더해 $a=${a2}$로 놓았다.`,
      again: a + 2 * t - b,
    });
  }
  const negY = [
    ["A", ay],
    ["C", cy],
  ].filter(([, t]) => (t as number) < 0) as [string, number][];
  if (negY.length) {
    const [nm, t] = negY[hashOf([x, "ny"], negY.length)];
    const b2 = -(ay + cy - 2 * t) - v;
    out.push({
      value: a - b2,
      why: `$y$좌표의 합에서 점 $${P(nm)}$의 $y$좌표 $${t}$의 부호를 바꾸어 $${-t}$를 더해 $b=${b2}$로 놓았다.`,
      again: a - (b + 2 * t),
    });
  }
  // 갈래 2: 문자에 더한 수를 옮기지 않음
  if (form === 1) {
    out.push({
      value: a + u - b,
      why: `$${A}+${wr(bx)}+${wr(cx)}=0$에서 $${A}$를 $a$로 보아 $${ft(u)}$를 옮기지 않고 $a=${-(bx + cx)}$로 놓았다.`,
      again: -(bx + cx) - b,
    });
    out.push({
      value: a - (b + v),
      why: `$${ft(ay)}+${B}+${wr(cy)}=0$에서 $${B}$를 $b$로 보아 $${ft(v)}$를 옮기지 않고 $b=${-(ay + cy)}$로 놓았다.`,
      again: a + (ay + cy),
    });
  }
  return mix(out, JSON.stringify(x));
}
/** 보기에 드는 오답 넷(정답 · 정답과 부호만 다른 것 · 서로 같은 것을 빼고 앞에서부터) */
function chosen(...x: Args): Slip[] {
  const { ans } = solve(...x);
  const out: Slip[] = [];
  for (const s of slips(...x)) {
    if (out.length === 4) break;
    if (s.value === ans || s.value === -ans) continue;
    if (out.some((o) => o.value === s.value)) continue;
    out.push(s);
  }
  return out;
}
function bad(...x: Args): string | false {
  const [ay, bx, cx, cy] = x;
  const { a, b, ans } = solve(...x);
  return (
    ((a === 0 || b === 0) && "문자의 값이 0 이다") ||
    (Math.abs(a) === Math.abs(b) && "a 와 b 의 절댓값이 같다") ||
    (ans === 0 && "답이 0 이다") ||
    ([a, b].some((t) => Math.abs(t) > 12) && "문자의 값이 크다") ||
    (new Set([a, ay, bx, b, cx, cy].map(Math.abs)).size < 5 &&
      "같은 수가 여럿이다") ||
    (chosen(...x).length < 4 && "서로 다른 오답이 넷이 안 된다") ||
    // 재검토 HC20104a-1: 구한 값을 넣은 세 점이 한 직선 위에 있으면 삼각형이 없다(앞 판의 16)
    (!bent([a + x[4], ay], [bx, b + x[5]], [cx, cy]) &&
      "구한 세 점이 한 직선 위에 있다")
  );
}
const branchOf = (form: number) =>
  form === 0 ? "문자만 있는 좌표" : "문자에 수를 더한 좌표";
const keyOf = (...x: Args) => {
  const [ay, bx, cx, cy, u, v, form] = x;
  const { a, b } = solve(...x);
  return `org:${form}:${[a, ay, bx, b, cx, cy, u, v]
    .map(Math.abs)
    .sort((p, q) => p - q)
    .join(",")}`;
};

export const originCentroid = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "무게중심이 원점일 때 꼭짓점의 두 문자",
  ability: "calculation",
  plan: "무게중심이 원점이므로 세 꼭짓점의 x좌표의 합과 y좌표의 합을 각각 0 으로 놓고 a, b 를 따로 구한다.",
  why: "무게중심의 공식에서 좌표가 0 이면 그 좌표의 합이 0 이라는 것을 두 좌표에 한 번씩 쓴다.",
  concepts: [1],
  pre: ["h2-01-03-c2"],
  signed: true,
  prompt: [
    `세 점 $${P("A")}(a, @)$, $${P("B")}(@, b)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심이 원점일 때, $a-b$의 값은?`,
    `세 점 $${P("A")}(a+@, @)$, $${P("B")}(@, b+@)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심이 원점일 때, $a-b$의 값은?`,
  ],
  args: [],
  more: {
    domain:
      "주어진 좌표는 0 이 아닌 -8 ~ 8 의 정수, 문자에 더하는 수는 0 이 아닌 -5 ~ 5 의 정수",
    when: "a, b 가 0 이 아니고 절댓값이 다르며 12 이하이다. 답이 0 이 아니다. 여섯 좌표에 같은 절댓값이 둘 이하이다. 서로 다른 오답이 넷 이상이다.",
    branch: "문자만 있는 좌표 / 문자에 수를 더한 좌표",
    load: "a, b 의 절댓값 12 이하",
    // 재검토 HC20104a-1 · 7: 16 은 세 점이 한 직선 위에 있어 C 를 (-5, 6)으로, 19 는 16 · 18 과 합이 겹치지 않게 C 를 (-3, 5)로
    // 바꾸었다. 나머지 여덟은 앞 판(좌표 넷의 모든 조합을 섞어 고른 것) 그대로다.
    each: () => [
      [8, -5, -7, -4, 2, 3, 1],
      [-1, 3, 7, -7, 0, 0, 0],
      [-2, 3, 5, -4, 1, 2, 1],
      [2, -7, 2, 8, 0, 0, 0],
      [5, -4, -6, 4, -1, 1, 1],
      [3, 3, -5, 6, 0, 0, 0],
      [5, -2, 2, 6, -4, -3, 1],
      [-3, 7, 2, 4, 0, 0, 0],
      // 재검토 HC20104b-5: 옛 20 [-5, 1, 3, -4] 은 15 와 x · y 를 맞바꾸고 부호를 바꾸면 같아 뺐다. 아홉이면 갈래 둘
      // (문자만 넷 · 수를 더함 다섯)에서 한 갈래가 절반을 넘어 고르는 틀이 하나를 버리므로 마지막 «수를 더함»
      // [4, 6, -3, 5, -2, -1, 1] 도 뺐다.
    ],
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 8,
    audit(...x) {
      const [ay, bx, cx, cy, u, v] = x;
      const { a, b } = solve(...x);
      // 다른 길: 무게중심의 좌표를 그대로 0 과 같게 놓은 두 식이 성립하는가
      if ((a + u + bx + cx) / 3 !== 0 || (ay + b + v + cy) / 3 !== 0)
        return "구한 a, b 로 무게중심이 원점이 아니다";
      for (const s of slips(...x))
        if (s.value !== s.again)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...x) {
    const [ay, bx, cx, cy, u, v, form] = x;
    const { a, b, ans } = solve(...x);
    const A = withNum("a", u);
    const B = withNum("b", v);
    const wrong: Wrong[] = chosen(...x).map((s) => [`$${s.value}$`, s.why]);
    return {
      branch: branchOf(form),
      form,
      slots: form === 0 ? [ay, bx, cx, cy] : [u, ay, bx, v, cx, cy],
      answer: `$${ans}$`,
      steps: [
        `무게중심이 원점이므로 세 꼭짓점의 $x$좌표의 합과 $y$좌표의 합이 각각 $0$이다.`,
        `$x$좌표에서 $${A}+${wr(bx)}+${wr(cx)}=0$이므로 $a=${a}$이다.`,
        `$y$좌표에서 $${ft(ay)}+${B}+${wr(cy)}=0$이므로 $b=${b}$이다.`,
        `따라서 $a-b=${a}-${wr(b)}=${ans}$이다.`,
      ],
      wrong,
    };
  },
  check(slots, form) {
    const t = slots.map(int);
    const [u, ay, bx, v, cx, cy] =
      form === 0 ? [0, t[0], t[1], 0, t[2], t[3]] : t;
    // 다른 길: 무게중심의 x좌표 (a+u+bx+cx)/3 = 0, y좌표 (ay+b+v+cy)/3 = 0 을 각각 푼다.
    const a = -(u + bx + cx);
    const b = -(ay + v + cy);
    need(a !== 0 && b !== 0, "문자의 값이 0 입니다.");
    return res(`$${a - b}$`, [eq("a", n(a)), eq("b", n(b))]);
  },
});
