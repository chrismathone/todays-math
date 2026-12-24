/**
 * 4-10 꼭짓점과 무게중심으로 중선의 길이 (응용 · 단답형 · 그림 없음). 설계 §4(원 #12).
 *
 * 묶음 «중선의 2:1»: 무게중심 G 는 중선 AM 을 2:1 로 내분하므로 AG : GM = 2 : 1, AM = 3/2·AG, GM = 1/2·AG 이다. 4-5 와
 * 묻는 것이 다르다(점이 아니라 길이 — HC20101 의 두 점 사이의 거리를 쓴다). `drop` 은 G 를 중선의 중점으로 본 풀이(1:1)의 답이다.
 * 갈래(묻는 선분): 중선 AM / 선분 GM.
 *
 * 흔한 오류(모두 정답과 다르게 거른다): AG : GM 을 1:2 로 봄 · G 를 중선의 중점으로 봄 · (갈래 1) GM 대신 AG.
 *
 * 같은 수: 갈래와 A, G 의 좌표의 차(평행이동 · 부호 · x↔y 를 지운다).
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { P, d2, ft, hashOf, mix, rootText, seg, wr, type Pt } from "./kit";

const KEY = "median-length";
type Args = [ax: number, ay: number, gx: number, gy: number, form: number];
/** 묻는 선분의 길이 = AG × (num/den) */
const RATE = [
  [3, 2],
  [1, 2],
] as const;
const ASKED = ["AM", "GM"] as const;

function bad(...[ax, ay, gx, gy, form]: Args): string | false {
  const [dx, dy] = [gx - ax, gy - ay];
  const len2 = dx * dx + dy * dy;
  const [p, q] = RATE[form];
  const ans = rootText(len2, p, q);
  const wrongs =
    form === 0
      ? [rootText(len2, 3), rootText(len2, 2)]
      : [rootText(len2, 2), rootText(len2)];
  return (
    ((dx === 0 || dy === 0) && "두 점의 한 좌표가 같다") ||
    (Math.abs(dx) === Math.abs(dy) && "두 좌표의 차가 같다") ||
    ([ax, ay, gx, gy].some((t) => t === 0) && "좌표에 0 이 있다") ||
    (len2 > 100 && "길이가 크다") ||
    (wrongs.includes(ans) && "흔한 오류가 정답과 같다")
  );
}
const R = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const ax of R)
    for (const ay of R)
      for (const gx of R)
        for (const gy of R)
          out.push([ax, ay, gx, gy, hashOf([ax, ay, gx, gy], 2)]);
  return out;
}
const keyOf = (...[ax, ay, gx, gy, form]: Args) =>
  `mlen:${form}:${[Math.abs(gx - ax), Math.abs(gy - ay)].sort((a, b) => a - b).join(",")}`;

export const medianLength = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "꼭짓점과 무게중심으로 중선의 길이",
  ability: "reasoning",
  plan: "두 점 사이의 거리로 선분 AG 의 길이를 구하고, 무게중심이 중선 AM 을 2:1 로 내분한다는 것으로 묻는 선분의 길이를 구한다.",
  why: "무게중심이 중선 위에서 꼭짓점 쪽으로 2, 중점 쪽으로 1 의 비로 나눈다는 성질을 길이로 쓴다.",
  concepts: [2],
  pre: ["h2-01-01-c2"],
  bundle: "중선의 2:1",
  prompt: [
    `삼각형 $${P("ABC")}$의 꼭짓점 $${P("A")}$의 좌표가 $(@, @)$이고 무게중심 $${P("G")}$의 좌표가 $(@, @)$이다. 변 $${seg("BC")}$의 중점을 $${P("M")}$이라 할 때, 선분 $${seg("AM")}$의 길이를 구하시오.`,
    `삼각형 $${P("ABC")}$의 꼭짓점 $${P("A")}$의 좌표가 $(@, @)$이고 무게중심 $${P("G")}$의 좌표가 $(@, @)$이다. 변 $${seg("BC")}$의 중점을 $${P("M")}$이라 할 때, 선분 $${seg("GM")}$의 길이를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "두 점의 좌표는 0 이 아닌 -7 ~ 7 의 정수, 두 점의 x좌표 · y좌표가 다르고 두 좌표의 차가 같지 않다",
    when: "선분 AG 의 길이의 제곱이 100 이하이다. 1:2 로 본 풀이 · 중점으로 본 풀이 · (GM) AG 를 답한 풀이가 정답과 다르다.",
    branch: "중선 AM / 선분 GM",
    load: "선분 AG 의 길이의 제곱 100 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // G 를 중선의 중점으로 보면(1:1) AM = 2AG, GM = AG 이다.
    drop: (...[ax, ay, gx, gy, form]) => {
      const len2 = (gx - ax) ** 2 + (gy - ay) ** 2;
      return `$${form === 0 ? rootText(len2, 2) : rootText(len2)}$`;
    },
    audit(...[ax, ay, gx, gy, form]) {
      // 다른 길: M = (3G − A)/2 를 구해 거리를 잰다.
      const A: Pt = [ax, ay];
      const G: Pt = [gx, gy];
      const M: Pt = [(3 * gx - ax) / 2, (3 * gy - ay) / 2];
      const want = form === 0 ? d2(A, M) : d2(G, M);
      const [p, q] = RATE[form];
      if (Math.abs(want - (d2(A, G) * p * p) / (q * q)) > 1e-9)
        return "중점까지의 거리와 다르다";
      return false;
    },
  },
  make(...[ax, ay, gx, gy, form]) {
    const [dx, dy] = [gx - ax, gy - ay];
    const len2 = dx * dx + dy * dy;
    const AG = rootText(len2);
    const [p, q] = RATE[form];
    const ans = rootText(len2, p, q);
    const asked = ASKED[form];
    return {
      branch: form === 0 ? "중선 AM" : "선분 GM",
      form,
      slots: [ax, ay, gx, gy],
      answer: `$${ans}$`,
      steps: [
        `무게중심 $${P("G")}$는 중선 $${seg("AM")}$을 $2:1$로 내분하므로 $${seg("AG")}:${seg("GM")}=2:1$이다.`,
        `$${seg("AG")}=\\sqrt{(${ft(gx)}-${wr(ax)})^2+(${ft(gy)}-${wr(ay)})^2}=\\sqrt{${len2}}${AG === `\\sqrt{${len2}}` ? "" : `=${AG}`}$이다.`,
        form === 0
          ? `$${seg("AM")}=\\dfrac{3}{2}${seg("AG")}$이므로 $${seg(asked)}=\\dfrac{3}{2}\\times ${AG}=${ans}$이다.`
          : `$${seg("GM")}=\\dfrac{1}{2}${seg("AG")}$이므로 $${seg(asked)}=\\dfrac{1}{2}\\times ${AG}=${ans}$이다.`,
        `따라서 선분 $${seg(asked)}$의 길이는 $${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [ax, ay, gx, gy] = slots.map(int);
    need(ax !== gx && ay !== gy, "두 점의 좌표가 같습니다.");
    // 다른 길: M = (3G − A)/2 를 구해 두 점 사이의 거리를 잰다(4 배 한 제곱으로 정수를 유지).
    const [mx2, my2] = [3 * gx - ax, 3 * gy - ay];
    const four =
      form === 0
        ? (mx2 - 2 * ax) ** 2 + (my2 - 2 * ay) ** 2
        : (mx2 - 2 * gx) ** 2 + (my2 - 2 * gy) ** 2;
    const ans = rootText(four, 1, 2);
    return res(`$${ans}$`, [E(rootText((gx - ax) ** 2 + (gy - ay) ** 2))]);
  },
});
