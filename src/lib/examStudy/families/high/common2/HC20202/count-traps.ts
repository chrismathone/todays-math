/**
 * HC20202 B2 — <보기>의 원소의 개수 n( ) 세 문장 가운데 옳은 것을 모두 고른다(기본 객관식).
 * n(∅)=0 · n({∅})=1 · n({0})=1 · 집합을 원소로 갖는 집합 · ∅ 과 0 을 함께 가진 집합.
 *
 * 문장의 값은 바른 개수이거나, 저마다의 오해(∅ 을 원소 하나로 셈 · {∅} 을 원소가 없다고 봄 · 0 을 «없음»으로 봄 · 원소인
 * 집합의 원소를 셈 · {k} 와 k 를 같다고 봄)에서 나온 개수다. 오답은 그 오해로 판단을 뒤집은 문장을 모두 적는다(`audit`).
 * 검산은 보기의 집합을 실제 자료구조로 읽어 센다(문자열로 세지 않는다).
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { setOf, size, type El, type SetV } from "../sets/core";
import { chooseFour, joinReasons, L, PICKS, pickText, type Cand } from "./pick";

const EMPTY = "\\varnothing";
/** 문장의 꼴: 집합의 TeX · 바른 개수 · 잘못된 개수 · 해설 · 오해(«…보아»까지) */
type Kind = {
  tex: (k: number, m: number) => string;
  right: number;
  wrong: number;
  why: (k: number, m: number) => string;
  mis: (k: number, m: number) => string;
};
// 조사는 집합 · 기호 ∅ 뒤에 바로 붙이지 않는다(조사 맞춤이 «공집합»의 받침을 읽지 못한다) — «의» · «에» · 띄어쓰기로 잇는다.
const KINDS: readonly Kind[] = [
  {
    tex: () => EMPTY,
    right: 0,
    wrong: 1,
    why: () =>
      `공집합 $${EMPTY}$에는 원소가 하나도 없으므로 $n(${EMPTY})=0$이다.`,
    mis: () => `기호 $${EMPTY}$ 자체를 원소 하나로 세어`,
  },
  {
    tex: () => `\\{${EMPTY}\\}`,
    right: 1,
    wrong: 0,
    why: () =>
      `집합 $\\{${EMPTY}\\}$의 원소는 $${EMPTY}$ 하나이므로 $n(\\{${EMPTY}\\})=1$이다.`,
    mis: () => `$\\{${EMPTY}\\}$도 공집합 $${EMPTY}$처럼 원소가 없다고 보아`,
  },
  {
    tex: () => "\\{0\\}",
    right: 1,
    wrong: 0,
    why: () => "집합 $\\{0\\}$의 원소는 수 $0$ 하나이므로 $n(\\{0\\})=1$이다.",
    mis: () => "원소 $0$을 «아무것도 없음»으로 보아 세지 않아",
  },
  {
    tex: (k, m) => `\\{\\{${k}, ${m}\\}\\}`,
    right: 1,
    wrong: 2,
    why: (k, m) =>
      `집합 $\\{\\{${k}, ${m}\\}\\}$의 원소는 집합 $\\{${k}, ${m}\\}$ 하나이므로 $n(\\{\\{${k}, ${m}\\}\\})=1$이다.`,
    mis: (k, m) => `원소인 집합 $\\{${k}, ${m}\\}$ 대신 그 안의 두 수를 세어`,
  },
  {
    tex: (k) => `\\{${k}, \\{${k}\\}\\}`,
    right: 2,
    wrong: 1,
    why: (k) =>
      `집합 $\\{${k}, \\{${k}\\}\\}$의 원소는 수 $${k}$와 집합 $\\{${k}\\}$의 두 개이고 둘은 서로 다르므로 $n(\\{${k}, \\{${k}\\}\\})=2$이다.`,
    mis: (k) => `수 $${k}$와 집합 $\\{${k}\\}$의 구별 없이 같은 원소로 보아`,
  },
  {
    tex: (k, m) => `\\{${k}, ${m}, \\{${k}, ${m}\\}\\}`,
    right: 3,
    wrong: 4,
    why: (k, m) =>
      `집합 $\\{${k}, ${m}, \\{${k}, ${m}\\}\\}$의 원소는 수 $${k}$, $${m}$과 집합 $\\{${k}, ${m}\\}$의 세 개이므로 $n(\\{${k}, ${m}, \\{${k}, ${m}\\}\\})=3$이다.`,
    mis: (k, m) =>
      `원소인 집합 $\\{${k}, ${m}\\}$ 대신 그 안의 두 수를 따로 세어`,
  },
  {
    tex: () => `\\{${EMPTY}, \\{${EMPTY}\\}\\}`,
    right: 2,
    wrong: 1,
    why: () =>
      `집합 $\\{${EMPTY}, \\{${EMPTY}\\}\\}$의 원소는 $${EMPTY}$, $\\{${EMPTY}\\}$의 두 개이고 둘은 서로 다르므로 $n(\\{${EMPTY}, \\{${EMPTY}\\}\\})=2$이다.`,
    mis: () =>
      `두 원소 $${EMPTY}$, $\\{${EMPTY}\\}$의 구별 없이 같은 원소로 보아`,
  },
  {
    tex: () => `\\{0, ${EMPTY}\\}`,
    right: 2,
    wrong: 1,
    why: () =>
      `집합 $\\{0, ${EMPTY}\\}$의 원소는 수 $0$과 공집합 $${EMPTY}$의 두 개이므로 $n(\\{0, ${EMPTY}\\})=2$이다.`,
    mis: () => `수 $0$과 공집합 $${EMPTY}$의 구별 없이 같은 원소로 보아`,
  },
];

/** [꼴 셋(서로 다름), 옳은 문장의 표(비트 i 가 서면 i 번째 문장이 옳다), k] — 둘째 수는 k+1 */
type A = [number, number, number, number, number];
const kindsOf = (a: number, b: number, c: number) =>
  [a, b, c].map((i) => KINDS[i]!);
const statement = (kd: Kind, k: number, truth: boolean) =>
  `n(${kd.tex(k, k + 1)})=${truth ? kd.right : kd.wrong}`;

function build(a: number, b: number, c: number, mask: number, k: number) {
  const ks = kindsOf(a, b, c);
  const truth = [0, 1, 2].map((i) => !!(mask & (1 << i)));
  const want = [0, 1, 2].filter((i) => truth[i]);
  const answer = pickText(want);
  const answerAt = PICKS.findIndex((p) => pickText(p) === answer);
  const cands: Cand[] = PICKS.map((p, at) => ({ p, at }))
    .filter(({ at }) => at !== answerAt)
    .map(({ p, at }) => {
      const bad = [0, 1, 2].filter((i) => p.includes(i) !== truth[i]);
      const text = joinReasons(
        bad.map((i) =>
          truth[i]
            ? `${ks[i]!.mis(k, k + 1)} 개수를 $${ks[i]!.wrong}$로 보고 ${L[i]}을 옳지 않다고 보았다`
            : `${ks[i]!.mis(k, k + 1)} ${L[i]}을 옳다고 보았다`,
        ),
      );
      return { at, bad: bad.length, text };
    });
  const target = (a + b + c + mask + k) % 5;
  const wrong = chooseFour(answerAt, cands, target).map((x): Wrong => [
    pickText(PICKS[x.at]!),
    x.text,
  ]);
  return { ks, truth, answer, wrong };
}

/** 꼴 셋 · 옳고 그름 · k 를 모두 돌린 목록(문항을 고른 원래 목록 — 시험이 전부 본다) */
export function countTrapsAll(): A[] {
  const out: A[] = [];
  for (let a = 0; a < 8; a += 1)
    for (let b = a + 1; b < 8; b += 1)
      for (let c = b + 1; c < 8; c += 1)
        for (let mask = 1; mask < 8; mask += 1)
          out.push([a, b, c, mask, 1 + ((a + b + c + mask) % 3)]);
  return out;
}
export const countTraps = spec<A>({
  key: "count-traps",
  format: "객관식",
  difficulty: "기본",
  title: "공집합과 집합을 원소로 갖는 집합의 원소의 개수",
  ability: "understanding",
  plan: "집합마다 중괄호 바로 안에 놓인 것이 원소임을 보고, 수 · 기호 · 집합을 저마다 원소 하나로 센다.",
  why: "세 문장마다 원소가 무엇인지 하나씩 판단한다. 공집합은 원소가 없는 집합이고, 공집합을 원소로 갖는 집합은 원소가 하나다.",
  idle: {
    slots: [0, 1, 2],
    why: "원소의 개수는 원소가 어떤 수인지와 관계없이 원소의 꼴(수 · 공집합 · 집합)로 정해진다. 이 점을 알아보는 것이 문항의 목표이다(옳고 그름은 문장에 적힌 개수가 가른다).",
  },
  concepts: [3, 2],
  pre: [],
  prompt: [
    "다음 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
  ],
  args: [],
  more: {
    domain: "문장의 꼴 여덟 가운데 셋 · 옳고 그름의 표 일곱 · 수 k 는 1 ~ 3",
    when: "세 문장의 꼴이 서로 다르다. 옳지 않은 문장의 값은 그 꼴의 오해에서 나온 개수다.",
    branch: "옳은 문장이 하나 / 둘 / 셋",
    load: "원소 넷 이하",
    // 재검토 HC20202a 를 반영하며 앞 유형의 문항이 바뀌어도(차시 전체의 정답 번호 고르기) 통과한 열 문항이 그대로
    // 나오게 그 열을 적어 둔다. 원래 목록(꼴 셋 · 옳고 그름 · k 를 모두 돌린 것)은 `countTrapsAll` — 시험이 전부 본다.
    each: (): A[] => [
      [1, 2, 4, 3, 2],
      [0, 1, 4, 7, 1],
      [0, 4, 6, 2, 1],
      [1, 2, 5, 3, 3],
      [1, 4, 5, 4, 3],
      [0, 1, 2, 7, 2],
      [0, 4, 5, 2, 3],
      [0, 6, 7, 3, 2],
      [0, 1, 3, 7, 3],
      [0, 2, 3, 1, 1],
    ],
    count: 10,
    // 수 k 와 문장의 차례는 판단을 바꾸지 않는다 — 꼴과 옳고 그름의 묶음이 열쇠
    twin: (a, b, c, mask) =>
      [a, b, c]
        .map((x, i) => `${x}${mask & (1 << i) ? "o" : "x"}`)
        .sort()
        .join(","),
    audit: (a, b, c, mask, k) => {
      const { ks, truth, wrong } = build(a, b, c, mask, k);
      if (wrong.length !== 4) return "오답이 넷이 아니다";
      if (ks.some((x) => x.right === x.wrong))
        return "바른 값과 잘못된 값이 같다";
      for (const [w, why] of wrong) {
        // 설명에 적힌 문장의 판단만 뒤집으면 그 보기가 된다
        const named = L.map((l) => new RegExp(`${l}을 옳`).test(String(why)));
        const got = pickText([0, 1, 2].filter((i) => truth[i] !== named[i]));
        if (got !== w) return `오답 ${w}의 설명대로 고치면 ${got}이다`;
      }
      return false;
    },
  },
  make(a, b, c, mask, k) {
    const { ks, truth, answer, wrong } = build(a, b, c, mask, k);
    const ok = truth.filter(Boolean).length;
    return {
      branch: ["옳은 문장이 하나", "옳은 문장이 둘", "옳은 문장이 셋"][ok - 1]!,
      slots: ks.map((x, i) => statement(x, k, truth[i]!)),
      answer,
      steps: [
        "중괄호 바로 안에 놓인 수 · 기호 · 집합이 저마다 원소 하나이다.",
        ...ks.map(
          (x, i) =>
            `${L[i]}. ${x.why(k, k + 1)} 따라서 ${L[i]}은 ${truth[i] ? "옳다" : "옳지 않다"}.`,
        ),
        `따라서 옳은 것은 ${answer}이다.`,
      ],
      wrong,
    };
  },
  check(slots) {
    need(slots.length === 3);
    // 보기의 집합을 읽어 자료구조로 만든다: \varnothing 은 원소가 없는 집합, \{ … \} 은 집합
    const read = (tex: string): SetV => {
      const t = tex.replace(/\s/g, "");
      let i = 0;
      const one = (): El => {
        if (t.startsWith("\\varnothing", i)) {
          i += "\\varnothing".length;
          return { set: [] };
        }
        if (t.startsWith("\\{", i)) {
          i += 2;
          const list: El[] = [];
          while (!t.startsWith("\\}", i)) {
            list.push(one());
            if (t[i] === ",") i += 1;
          }
          i += 2;
          return setOf(list);
        }
        const hit = /^-?\d+/.exec(t.slice(i));
        need(!!hit, "집합을 읽을 수 없습니다.");
        i += hit![0].length;
        return Number(hit![0]);
      };
      const e = one();
      need(i === t.length && typeof e === "object" && "set" in e);
      return e as SetV;
    };
    const sizes: number[] = [];
    const ok = slots.map((s, i) => {
      const hit = /^\$?n\((.*)\)=(\d+)\$?$/.exec(String(s).trim());
      need(!!hit, "문장을 읽을 수 없습니다.");
      sizes.push(size(read(hit![1]!)));
      return sizes[i] === Number(hit![2]);
    });
    const answer = pickText([0, 1, 2].filter((i) => ok[i]));
    need(answer.length > 0);
    return res(answer, ...sizes);
  },
});
