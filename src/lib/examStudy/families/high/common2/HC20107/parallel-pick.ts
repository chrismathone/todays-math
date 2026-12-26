/**
 * 7-1 주어진 직선과 평행한 직선 고르기 (기본 · 객관식 · 그림 없음). 설계 §2 #7-1.
 *
 * 묶음 A «기울기로 평행 · 수직인 직선». 판단: 두 직선이 평행 ⇔ 기울기가 같고 y절편이 다르다.
 * 막을 오해: 주어진 직선과 일치하는 직선(식의 배수)을 평행으로 고름 — 그 직선을 늘 보기에 넣는다.
 * 보기 다섯(모두 일반형 · 정수 계수): 정답(기울기 같음 · y절편 다름) · 일치(식 전체의 배수) · 수직(기울기의 곱 −1) ·
 * 역수(기울기의 역수) · 부호(기울기의 부호만 바꿈). 기울기가 ±1 이면 역수 · 부호 · 수직이 겹쳐 쓰지 않는다.
 * 갈래(form): 0 주어진 직선이 y=mx+n 꼴 · 1 주어진 직선이 일반형 — 일반형이면 먼저 기울기를 구하는 판단이 하나 더 든다.
 * 같은 수: 기울기 p/q 의 |p|, |q|(머리 `pk:`). 부호 · 역수 · 맞바꿈 · 평행이동 · 주어진 직선의 꼴을 지운다(재검토
 * HC20107a-4 — 보기의 기울기 다섯이 같으면 같은 문항이다).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import {
  coincideOf,
  fr,
  gcd,
  guard,
  lineTex,
  parallelOf,
  r,
  readLine,
  yForm,
  type Line,
} from "./kit";

const KEY = "parallel-pick";
/** form · 기울기 p/q · 주어진 직선의 상수 c(px−qy+c=0) · 정답의 배수 t · 정답의 상수 c2 · 일치하는 보기의 배수 u */
type Args = [
  form: number,
  p: number,
  q: number,
  c: number,
  t: number,
  c2: number,
  u: number,
];
const FORMS = ["주어진 직선이 y=mx+n 꼴", "주어진 직선이 일반형"];

function partsOf(...x: Args) {
  const [form, p, q, c, t, c2, u] = x;
  const given: Line = [p, -q, c];
  const right: Line = [t * p, -t * q, c2];
  const same: Line = [u * p, -u * q, u * c];
  // 오답 셋의 상수: 정답의 상수 · 그 부호를 바꾼 것 · 주어진 직선의 상수
  const perp: Line = [q, p, c2];
  const recip: Line = [q, -p, -c2];
  const flip: Line = [p, q, c];
  const m = r(p, q);
  const n = r(c, q);
  return {
    form,
    p,
    q,
    c,
    t,
    c2,
    u,
    given,
    right,
    same,
    perp,
    recip,
    flip,
    m,
    n,
  };
}
/** 지면에 쓰는 꼴: x의 계수를 양수로(직선은 그대로) */
const show = (L: Line): Line => (L[0] < 0 ? [-L[0], -L[1], -L[2]] : L);
const tex = (L: Line) => lineTex(show(L));
/** y절편 −c/b */
const yCut = ([, b, c]: Line) => r(-c, b);
const slope = ([a, b]: Line) => r(-a, b);
const keyOf = (...x: Args) => {
  const [, p, q] = x;
  const [lo, hi] = [Math.abs(p), Math.abs(q)].sort((s, t) => s - t);
  return `pk:${lo}:${hi}`;
};
/** 재검토 HC20107a 까지의 열(앞 판의 고른 차례). 5 는 기울기 4 로, 10 은 기울기 −5/6 으로 바꾸었다(겹침). */
const PIN: readonly Args[] = [
  [0, 3, 4, 4, 3, -7, 2],
  [1, 5, 3, 2, 3, 4, 2],
  [0, -5, 2, 4, 2, -2, 3],
  [1, 1, 2, -5, 2, -5, 3],
  [0, 4, 1, 1, 1, -5, 2],
  [1, -4, 5, 3, 3, -7, 2],
  [0, -5, 1, 6, 3, -5, 2],
  [1, 3, 1, 4, 3, 3, 2],
  [0, -2, 3, 3, 2, -2, 4],
  [1, -5, 6, -1, 2, 2, 3],
];

export const parallelPick = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "주어진 직선과 평행한 직선 고르기",
  ability: "understanding",
  plan: "주어진 직선과 보기의 직선을 y=mx+n 꼴로 바꾸어 기울기가 같고 y절편이 다른 것을 고른다.",
  why: "두 직선이 평행하려면 기울기가 같고 y절편이 달라야 한다. 기울기와 y절편이 모두 같으면 두 직선은 일치한다.",
  concepts: [1],
  pre: ["HC20105"],
  bundle: "기울기로 평행 · 수직인 직선",
  prompt: "직선 $@$에 평행한 직선은?",
  args: [],
  more: {
    domain:
      "기울기 p/q 의 p 는 0 이 아닌 -5 ~ 5, q 는 1 ~ 6 의 정수, 상수항은 -12 ~ 12 의 정수",
    when: "기울기가 ±1 이 아니다. 정답은 주어진 직선의 x, y 의 계수의 배수이고 상수항만 비례하지 않는다. 일치하는 직선이 보기에 늘 있다. 다섯 보기가 서로 다르다.",
    branch: FORMS.join(" / "),
    load: "보기의 계수의 절댓값은 18 이하",
    each: () => PIN,
    test: (...x) => {
      const s = partsOf(...x);
      const { form, p, q, c, t, c2, u } = s;
      if (p === 0 || gcd(p, q) !== 1) return "기울기가 기약분수가 아니다";
      if (Math.abs(p) === Math.abs(q))
        return "기울기가 ±1 이다(역수 · 부호 · 수직이 겹친다)";
      if (c === 0) return "주어진 직선이 원점을 지난다";
      if (form === 0 && c % q !== 0) return "y절편이 정수가 아니다";
      if (c2 === t * c) return "정답이 주어진 직선과 일치한다";
      if (u === t) return "일치하는 보기와 정답의 배수가 같다";
      const all = [s.right, s.same, s.perp, s.recip, s.flip];
      if (all.some((L) => L.some((v) => Math.abs(v) > 18)))
        return "계수가 크다";
      const texts = [...all, s.given].map(tex);
      if (new Set(texts).size !== 6) return "보기가 주어진 직선의 글과 같다";
      // 보기의 기울기가 정답 하나만 주어진 직선과 같아야 하고, 일치는 일치하는 보기 하나뿐이다
      if (all.filter((L) => parallelOf(L, s.given)).length !== 2)
        return "기울기가 같은 보기가 둘이 아니다";
      if (all.filter((L) => coincideOf(L, s.given)).length !== 1)
        return "일치하는 보기가 하나가 아니다";
      // 정답이 주어진 직선과 글자 그대로 같은 계수(배수 1)이면 상수항만 보고 고른다 — 일반형 갈래는 배수를 둔다
      if (form === 1 && t === 1)
        return "일반형인데 정답의 계수가 주어진 직선과 그대로 같다";
      return false;
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 묶음의 판단(기울기가 같아도 y절편을 견준다)을 빼면 일치하는 직선을 고를 수 있다
    drop: (...x) => `$${tex(partsOf(...x).same)}$`,
    audit: (...x) => {
      const s = partsOf(...x);
      // 다른 길: 기울기를 직접 견준다 — 정답만 기울기가 같고 y절편이 다르다
      const m = slope(s.given);
      const ok = [s.right, s.same, s.perp, s.recip, s.flip].filter((L) => {
        const k = slope(L);
        const b = yCut(L);
        return (
          k[0] === m[0] &&
          k[1] === m[1] &&
          !(b[0] === yCut(s.given)[0] && b[1] === yCut(s.given)[1])
        );
      });
      return ok.length === 1 && ok[0] === s.right
        ? false
        : "기울기로 본 평행한 직선이 정답 하나가 아니다";
    },
  },
  make(...x) {
    const s = partsOf(...x);
    const { form, m, n } = s;
    const givenText = form === 0 ? yForm(m, n) : tex(s.given);
    const lead =
      form === 0
        ? `직선 $${givenText}$의 기울기는 $${fr(m)}$, $y$절편은 $${fr(n)}$이다.`
        : `직선 $${givenText}$를 $y$에 대하여 풀면 $${yForm(m, n)}$이므로 기울기는 $${fr(m)}$, $y$절편은 $${fr(n)}$이다.`;
    const desc = (L: Line) => `$${tex(L)}$의 기울기는 $${fr(slope(L))}$`;
    const steps = [
      lead,
      "두 직선이 평행하려면 기울기가 같고 $y$절편이 달라야 한다. 기울기와 $y$절편이 모두 같으면 두 직선은 일치한다.",
      `보기의 직선을 $y$에 대하여 풀면 ${[s.right, s.same, s.perp, s.recip, s.flip].map(desc).join(", ")}이다.`,
      `기울기가 $${fr(m)}$인 것은 $${tex(s.right)}$와 $${tex(s.same)}$이고, $y$절편은 각각 $${fr(yCut(s.right))}$, $${fr(yCut(s.same))}$이다. $${tex(s.same)}$는 주어진 직선과 일치한다.`,
      `따라서 평행한 직선은 $${tex(s.right)}$이다.`,
    ];
    const wrong: [string, string][] = [
      [
        `$${tex(s.same)}$`,
        `양변을 $${s.u}$로 나누어 정리하면 주어진 직선의 식이 되어 두 직선이 일치하는데, 기울기가 같은 것만 보고 평행이라 했다.`,
      ],
      [
        `$${tex(s.perp)}$`,
        `기울기가 $${fr(slope(s.perp))}$로 주어진 직선의 기울기 $${fr(m)}$와의 곱이 $-1$인 수직인 직선을 골랐다.`,
      ],
      [
        `$${tex(s.recip)}$`,
        `기울기 $${fr(m)}$의 역수 $${fr(slope(s.recip))}$를 기울기로 갖는 직선을 골랐다.`,
      ],
      [
        `$${tex(s.flip)}$`,
        `기울기 $${fr(m)}$의 부호만 바꾼 $${fr(slope(s.flip))}$를 기울기로 갖는 직선을 골랐다.`,
      ],
    ];
    return guard({
      branch: FORMS[form]!,
      slots: [givenText],
      answer: `$${tex(s.right)}$`,
      steps,
      wrong,
    });
  },
  check([g], _form, choices) {
    const given = readLine(g!);
    need(Math.abs(given[1]) > 1e-9, "주어진 직선이 y축에 평행합니다.");
    // 인쇄된 보기마다 계수를 읽어, 기울기가 같고 일치하지 않는 것을 고른다
    const hits = choices.filter((c) => {
      const L = readLine(c);
      return parallelOf(L, given) && !coincideOf(L, given);
    });
    need(hits.length === 1, "평행한 보기가 하나가 아닙니다.");
    return res(hits[0]!);
  },
});
