/**
 * 4-18 두 변의 길이와 두 꼭짓점으로 무게중심까지의 거리 — 중선 정리 (심화하 · 단답형 · 그림 없음). 설계 §4(원 #22).
 *
 * 묶음 «중선의 2:1»: 두 가지를 읽어야 한다 — ① 두 꼭짓점 B, C 의 좌표로 변 BC 의 길이를 재고, 중선 정리
 * AB² + AC² = 2(AM² + BM²) 로 중선 AM 의 길이를 구한다 ② 무게중심은 중선을 2:1 로 내분하므로 AG = ⅔·AM 이다.
 * 꼭짓점 A 의 좌표는 몰라도 된다. `drop` 은 무게중심을 중선의 중점으로 본 값(AG = ½·AM)이다.
 * 갈래: 중선의 길이가 유리수 / 무리수.
 *
 * 흔한 오류(모두 정답과 다르게 거른다): AM 을 답함 · BM 대신 BC 를 넣음 · 중선 정리에서 2 를 빠뜨림 · AG 를 ⅓·AM 으로 봄.
 *
 * 같은 수: 세 변의 길이(합동인 삼각형).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, ft, isSquare, mix, rootText, seg, wr } from "./kit";

const KEY = "median-theorem";
/** B(bx, by), C(cx, cy), AB = c, AC = b */
type Args = [
  bx: number,
  by: number,
  cx: number,
  cy: number,
  c: number,
  b: number,
];

const parts = (...[bx, by, cx, cy, c, b]: Args) => {
  const bc2 = (cx - bx) ** 2 + (cy - by) ** 2;
  /** 4·AM² */
  const am4 = 2 * c * c + 2 * b * b - bc2;
  return { bc2, am4 };
};
/** 길이의 제곱 v 의 r 배(r = num/den)인 길이의 글 */
const len = (v: number, num = 1, den = 1) => rootText(v, num, den);
function answers(...x: Args) {
  const [, , , , c, b] = x;
  const { bc2, am4 } = parts(...x);
  // AM = √(am4)/2, AG = ⅔·AM = √(am4)/3
  return {
    ans: len(am4, 1, 3),
    slips: [
      len(am4, 1, 2), // AM 을 답함
      2 * c * c + 2 * b * b - 4 * bc2 > 0
        ? len(2 * c * c + 2 * b * b - 4 * bc2, 1, 3)
        : "없음", // BM 대신 BC
      4 * (c * c + b * b) - bc2 > 0
        ? len(4 * (c * c + b * b) - bc2, 1, 3)
        : "없음", // 2 를 빠뜨림: AM² = b² + c² − BM²
      len(am4, 1, 6), // ⅓·AM
      len(am4, 1, 4), // ½·AM (drop)
    ],
  };
}
function bad(...x: Args): string | false {
  const [bx, by, cx, cy, c, b] = x;
  const { bc2, am4 } = parts(...x);
  const bc = Math.sqrt(bc2);
  const { ans, slips } = answers(...x);
  return (
    ((bx === cx || by === cy) && "두 점 B, C 의 한 좌표가 같다") ||
    ([bx, by, cx, cy].some((v) => v === 0) && "좌표에 0 이 있다") ||
    (b === c && "두 변의 길이가 같다") ||
    (!(bc < b + c - 1e-9 && b < bc + c - 1e-9 && c < bc + b - 1e-9) &&
      "삼각형이 되지 않는다") ||
    (am4 <= 0 && "중선의 길이가 없다") ||
    (isSquare(bc2) && "변 BC 의 길이가 자연수다") ||
    (am4 > 400 && "값이 크다") ||
    (slips.includes(ans) && "흔한 오류가 정답과 같다") ||
    (new Set(slips).size < slips.length && "흔한 오류끼리 같다")
  );
}
const R6 = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const bx of R6)
    for (const by of R6)
      for (const dx of [1, 2, 3, 4, 5, 6])
        for (const dy of [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]) {
          const [cx, cy] = [bx + dx, by + dy];
          if (Math.abs(cx) > 7 || Math.abs(cy) > 7) continue;
          for (let c = 2; c <= 9; c++)
            for (let b = c + 1; b <= 9; b++) out.push([bx, by, cx, cy, c, b]);
        }
  return out;
}
const keyOf = (...x: Args) => {
  const { bc2 } = parts(...x);
  return `med:${bc2}:${x[4]},${x[5]}`;
};
const branchOf = (...x: Args) =>
  isSquare(parts(...x).am4) ? "중선의 길이가 유리수" : "중선의 길이가 무리수";

export const medianTheorem = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "두 변의 길이와 두 꼭짓점으로 무게중심까지의 거리",
  ability: "reasoning",
  plan: "두 꼭짓점 B, C 의 좌표로 변 BC 의 길이를 구하고, 중선 정리로 중선 AM 의 길이를 구한 뒤, 무게중심이 중선을 2:1 로 내분한다는 것으로 AG 를 구한다.",
  why: "꼭짓점 A 의 좌표 없이 중선의 길이를 구하려면 중선 정리를 써야 하고, 그 길이를 무게중심까지의 거리로 옮기려면 2:1 의 성질을 함께 읽어야 한다.",
  concepts: [2],
  pre: ["h2-01-01-c2"],
  bundle: "중선의 2:1",
  prompt: `두 점 $${P("B")}(@, @)$, $${P("C")}(@, @)$과 점 $${P("A")}$를 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $${seg("AB")}=@$, $${seg("AC")}=@$이다. 삼각형 $${P("ABC")}$의 무게중심을 $${P("G")}$라 할 때, 선분 $${seg("AG")}$의 길이를 구하시오.`,
  args: [],
  more: {
    domain:
      "B, C 의 좌표는 0 이 아닌 절댓값 7 이하의 정수(두 좌표가 모두 다르다), AB, AC 는 2 ~ 9 의 서로 다른 자연수",
    when: "세 변으로 삼각형이 되고 변 BC 의 길이가 무리수이다. 흔한 오류 넷과 중점으로 본 풀이가 정답과 다르고 서로 다르다.",
    branch: "중선의 길이가 유리수 / 무리수",
    load: "4·AM² 400 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 무게중심을 중선의 중점으로 보면 AG = ½·AM 이다.
    drop: (...x) => `$${answers(...x).slips[4]}$`,
    audit(...x) {
      // 다른 길: 꼭짓점 A 를 실제로 세워(두 원의 교점) 무게중심까지 잰다.
      const [bx, by, cx, cy, c, b] = x;
      const bc = Math.hypot(cx - bx, cy - by);
      // B 를 원점, C 를 x축 위로 놓은 좌표에서 A = (u, v)
      const u = (c * c - b * b + bc * bc) / (2 * bc);
      const v = Math.sqrt(c * c - u * u);
      const g = [(u + bc) / 3, v / 3];
      const ag2 = (u - g[0]) ** 2 + (v - g[1]) ** 2;
      if (Math.abs(ag2 - parts(...x).am4 / 9) > 1e-6)
        return "실제로 세운 꼭짓점과 다르다";
      return false;
    },
  },
  make(...x) {
    const [bx, by, cx, cy, c, b] = x;
    const { bc2, am4 } = parts(...x);
    const { ans } = answers(...x);
    const bc = rootText(bc2);
    const bm2 = bc2 / 4;
    const am2 = am4 / 4;
    const AM = rootText(am4, 1, 2);
    const half = ft;
    return {
      branch: branchOf(...x),
      slots: [bx, by, cx, cy, c, b],
      answer: `$${ans}$`,
      steps: [
        `$${seg("BC")}=\\sqrt{(${cx}-${wr(bx)})^2+(${cy}-${wr(by)})^2}=${bc}$이고, 변 $${seg("BC")}$의 중점을 $${P("M")}$이라 하면 $${seg("BM")}^2=\\left(\\dfrac{${bc}}{2}\\right)^2=${half(bm2)}$이다.`,
        `중선 정리 $${seg("AB")}^2+${seg("AC")}^2=2(${seg("AM")}^2+${seg("BM")}^2)$에서 $${c * c}+${b * b}=2(${seg("AM")}^2+${half(bm2)})$이므로 $${seg("AM")}^2=${half(am2)}$, $${seg("AM")}=${AM}$이다.`,
        `무게중심 $${P("G")}$는 중선 $${seg("AM")}$을 $2:1$로 내분하므로 $${seg("AG")}=\\dfrac{2}{3}${seg("AM")}=\\dfrac{2}{3}\\times ${AM}=${ans}$이다.`,
        `따라서 선분 $${seg("AG")}$의 길이는 $${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    const [bx, by, cx, cy, c, b] = slots.map(int);
    const bc2 = (cx - bx) ** 2 + (cy - by) ** 2;
    const bc = Math.sqrt(bc2);
    need(bc < b + c && b < bc + c && c < bc + b, "삼각형이 되지 않습니다.");
    // 다른 길: 스튜어트 — AG² = (2AB² + 2AC² − BC²)/9 를 9 배 한 값으로 잰다.
    const nine = 2 * c * c + 2 * b * b - bc2;
    return res(`$${rootText(nine, 1, 3)}$`, [n(bc2, 4)], [n(nine, 4)]);
  },
});
