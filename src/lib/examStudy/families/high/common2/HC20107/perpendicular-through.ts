/**
 * 7-3 한 점을 지나고 주어진 직선에 수직인 직선의 절편 (기본 · 단답형 · 그림 없음). 설계 §2 #7-3.
 *
 * 묶음 A «기울기로 평행 · 수직인 직선». 판단: 수직인 두 직선의 기울기의 곱은 −1 → 한 점과 기울기로 직선.
 * 막을 오해: 역수만 하고 부호를 바꾸지 않음(그대로 풀면 절편이 정답과 다르다 — 모든 문항에서 거른다).
 * 갈래: 기울기 정수 · 분수 × 묻는 것 y절편 · x절편.
 * 같은 수: 7-2 와 열쇠를 함께 돌리지 않는다(기울기가 달라 같은 직선이 나오지 않는다).
 */
import { spec } from "../../spec";
import { fr, guard, pick, P } from "./kit";
import { checkOf, each, keyOf, make, partsOf, testOf, type ThroughArgs } from "./through-line";

const KEY = "perpendicular-through";
const ASK = ["y", "x"];

export const perpendicularThrough = spec<ThroughArgs>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "한 점을 지나고 주어진 직선에 수직인 직선의 절편",
  ability: "calculation",
  plan: "주어진 직선의 기울기를 읽고, 기울기의 곱이 −1 인 기울기로 주어진 점을 지나는 직선을 세워 절편을 구한다.",
  why: "수직인 두 직선의 기울기의 곱이 −1 이라는 조건 하나로 직선을 정한다.",
  concepts: [2],
  pre: ["HC20105"],
  bundle: "기울기로 평행 · 수직인 직선",
  signed: true,
  prompt: ASK.map(
    (v) =>
      `점 $${P("A")}(@, @)$를 지나고 직선 $@x+@y+@=0$에 수직인 직선의 $${v}$절편을 구하시오.`,
  ),
  args: [],
  idle: { slots: [4], why: "주어진 직선의 상수항은 기울기를 바꾸지 않으므로 수직인 직선의 식과 관계없다" },
  more: {
    domain: "점의 좌표는 0 이 아닌 -5 ~ 5 의 정수, 직선의 계수는 서로소인 정수(x의 계수 1 ~ 5)",
    when: "기울기가 ±1 이 아니다. 역수만 한 답 · 기울기를 그대로 쓴 답 · 부호만 바꾼 답이 정답과 다르다.",
    branch: "기울기 정수 · 분수 × y절편 · x절편",
    load: "답의 분모는 6 이하",
    each: () => pick(each(), KEY, 6000),
    test: (...x) => testOf("수직", ...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x).replace("th:", "tp:")],
    count: 10,
    // 묶음에 더하는 판단(기울기의 곱이 −1)을 빼면 주어진 직선의 기울기를 그대로 써서 평행한 직선의 절편이 된다
    drop: (...x) => {
      const w = partsOf("수직", ...x).wrongs[1]!;
      return `$${fr(w)}$`;
    },
    audit: (...x) => {
      const s = partsOf("수직", ...x);
      return s.wrongs.some((w) => w && w[0] === s.ans![0] && w[1] === s.ans![1]) ? "흔한 오류의 답이 정답과 같다" : false;
    },
  },
  make: (...x) => guard(make("수직", ...x)),
  check: (slots, form) => checkOf("수직", form, slots),
});
