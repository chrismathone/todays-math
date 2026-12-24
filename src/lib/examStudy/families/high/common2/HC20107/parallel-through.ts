/**
 * 7-2 한 점을 지나고 주어진 직선과 평행한 직선의 절편 (기본 · 단답형 · 그림 없음). 설계 §2 #7-2.
 *
 * 묶음 A «기울기로 평행 · 수직인 직선». 판단: 평행한 두 직선은 기울기가 같다 → 한 점과 기울기로 직선.
 * 막을 오해: 기울기 −a/b 를 a/b 로 읽음(그대로 풀면 절편이 정답과 다르다 — 모든 문항에서 거른다).
 * 갈래: 기울기 정수 · 분수 × 묻는 것 y절편 · x절편.
 */
import { spec } from "../../spec";
import { guard, pick, P } from "./kit";
import { checkOf, each, keyOf, make, partsOf, testOf, type ThroughArgs } from "./through-line";

const KEY = "parallel-through";
const ASK = ["y", "x"];

export const parallelThrough = spec<ThroughArgs>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "한 점을 지나고 주어진 직선과 평행한 직선의 절편",
  ability: "calculation",
  plan: "주어진 직선을 y=mx+n 꼴로 고쳐 기울기를 읽고, 같은 기울기로 주어진 점을 지나는 직선을 세워 절편을 구한다.",
  why: "평행한 두 직선은 기울기가 같다는 조건 하나로 직선을 정한다.",
  concepts: [1],
  pre: ["HC20105"],
  bundle: "기울기로 평행 · 수직인 직선",
  signed: true,
  prompt: ASK.map(
    (v) =>
      `점 $${P("A")}(@, @)$를 지나고 직선 $@x+@y+@=0$에 평행한 직선의 $${v}$절편을 구하시오.`,
  ),
  args: [],
  idle: { slots: [4], why: "주어진 직선의 상수항은 기울기를 바꾸지 않으므로 평행한 직선의 식과 관계없다" },
  more: {
    domain: "점의 좌표는 0 이 아닌 -5 ~ 5 의 정수, 직선의 계수는 서로소인 정수(x의 계수 1 ~ 5)",
    when: "기울기가 ±1 이 아니다. 점이 주어진 직선 위에 있지 않다. 기울기의 부호를 바꾼 답 · 수직인 기울기로 푼 답 · 주어진 직선의 절편이 정답과 다르다.",
    branch: "기울기 정수 · 분수 × y절편 · x절편",
    load: "답의 분모는 6 이하",
    each: () => pick(each(), KEY, 6000),
    test: (...x) => testOf("평행", ...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit: (...x) => {
      const s = partsOf("평행", ...x);
      return s.wrongs.some((w) => w && w[0] === s.ans![0] && w[1] === s.ans![1]) ? "흔한 오류의 답이 정답과 같다" : false;
    },
  },
  make: (...x) => guard(make("평행", ...x)),
  check: (slots, form) => checkOf("평행", form, slots),
});
