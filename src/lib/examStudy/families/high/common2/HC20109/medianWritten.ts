/**
 * 응용 · 서술형 — 중선의 등식을 좌표로 보이고 중선의 길이 구하기(설계 9-3 · 묶음 Q).
 * 결정적인 판단: 일반성을 잃지 않게 직선 BC 를 x축, 중점 M 을 원점에 두고 A 는 문자 그대로 — 양변을 따로 계산해 같음을 보이고,
 * 보인 등식에 길이를 넣는다. 한 삼각형의 수를 넣어 맞춰 본 것은 증명이 아니다(총괄 2026-12-25 ⑻).
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 계수 2 를 빠뜨림(AM² = AB² + AC² − BM²) · BM 대신 BC 를 넣음.
 * 같은 수 열쇠는 9-6(`pgDiagonal`)과 같은 꼴 — 세 변이 p, q, d 인 삼각형의 중선은 그 평행사변형의 대각선의 절반이라, 차시 전체의
 * 열쇠로 두 유형이 같은 삼각형을 쓰지 않는다(총괄 ⑴ «삼각형의 꼴로 가른다»).
 * 검산은 인쇄된 세 변으로 B 를 원점, C 를 x축 위에 두어 A 를 세우고(풀이와 다른 자리) AM 을 잰다.
 */
import { E, int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import {
  gcd,
  isSquare,
  P,
  right,
  rootText,
  seg,
  steady,
  triangle,
} from "./kit";

/** AB = p, AC = q, BC = d */
type A = [p: number, q: number, d: number];

/** 4AM² — 평행사변형의 다른 대각선의 제곱과 같다 */
const four = (p: number, q: number, d: number) => 2 * p * p + 2 * q * q - d * d;

/** 인쇄된 세 변으로 점 A 를 세워 AM² 을 잰다(저작 식과 따로 — B 를 원점에) */
function solve(slots: readonly string[]): number {
  const [p, q, d] = slots.map((s) => int(s));
  need(triangle(p!, q!, d!), "삼각형이 되지 않습니다.");
  // B(0, 0), C(d, 0), A(x, y): x² + y² = p², (x − d)² + y² = q²
  const x = (p! * p! - q! * q! + d! * d!) / (2 * d!);
  const y2 = p! * p! - x * x;
  need(y2 > 0, "점 A 가 직선 BC 위에 있습니다.");
  const am2 = (x - d! / 2) ** 2 + y2;
  const r = Math.round(am2);
  need(Math.abs(am2 - r) < 1e-9, "AM² 이 정수가 아닙니다.");
  return r;
}

export const medianWritten = spec<A>({
  key: "median-identity-written",
  format: "서술형",
  difficulty: "응용",
  title: "중선의 등식을 좌표로 보이고 중선의 길이 구하기",
  ability: "reasoning",
  plan: "직선 BC 를 $x$축, 변 BC 의 중점을 원점으로 잡고 점 A 는 문자로 두어 양변을 따로 계산해 등식을 보인 뒤, 세 변의 길이를 넣어 중선의 길이를 구한다.",
  why: "좌표를 특수하게 잡거나 한 삼각형의 수로 맞춰 보면 모든 삼각형에서 성립함을 보인 것이 아니다 — 남은 꼭짓점을 문자 그대로 두어야 한다.",
  concepts: [1, 2],
  pre: ["h2-01-01-c1"],
  bundle: "Q",
  prompt: `삼각형 $${P("ABC")}$에서 변 $${seg("BC")}$의 중점을 $${P("M")}$이라 할 때, 좌표평면을 이용하여 $${seg("AB")}^{2}+${seg("AC")}^{2}=2(${seg("AM")}^{2}+${seg("BM")}^{2})$임을 보이고, $${seg("AB")}=@$, $${seg("AC")}=@$, $${seg("BC")}=@$일 때 선분 $${seg("AM")}$의 길이를 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "AB, AC 는 2 ~ 10 의 자연수(AB ≤ AC, 두 변이 같지 않다), BC 는 2 ~ 19 의 자연수 — 삼각형이 되고 AM² 이 자연수",
    when: "계수 2 를 빠뜨린 값 · BM 대신 BC 를 넣은 값이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "답이 자연수 / 근호가 남는다",
    load: "AM² 50 이하",
    each: () =>
      spread(
        grid(
          [2, 3, 4, 5, 6, 7, 8, 9, 10],
          [2, 3, 4, 5, 6, 7, 8, 9, 10],
          [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
        ).filter(([p, q]) => p < q) as A[],
        "h2-0109-median-written",
      ),
    test: (p, q, d) => {
      if (!triangle(p, q, d)) return "삼각형이 아님";
      // 직각삼각형이면 중선이 빗변의 절반으로 바로 나온다(총괄 fix-109a ⑥)
      if (right(p, q, d)) return "직각삼각형";
      const f = four(p, q, d);
      if (f % 4 !== 0) return "AM² 이 자연수가 아님";
      const am2 = f / 4;
      if (am2 > 50) return "답이 큼";
      const ans = rootText(am2);
      if (echoes(`$${ans}$`, `${p} ${q} ${d}`)) return "답이 발문에 보임";
      // 흔한 오해: 2 를 빠뜨림 · BM 대신 BC
      const noTwo = p * p + q * q - (d * d) / 4;
      const bc = (p * p + q * q) / 2 - d * d;
      if (noTwo === am2 || bc === am2) return "오해의 답이 정답과 같음";
      const slots = [p, q, d].map(String);
      if (solve(slots) !== am2) return "검산과 다름";
      if (steady(slots, (s) => String(solve(s))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (p, q, d) => {
      const am2 = four(p, q, d) / 4;
      // 대안: B 를 원점에 둔 좌표로 계산해도 같은 값(검산이 그 길)
      if (solve([p, q, d].map(String)) !== am2)
        return "대안의 값이 정답과 다르다";
      const noTwo = p * p + q * q - (d * d) / 4;
      return noTwo === am2 && "흔한 오류의 답이 정답과 같음";
    },
    twin: (...a) => a.join("|"),
    // 9-6 과 같은 꼴의 열쇠(세 변 p, q, d · 대각선의 제곱 d², 4AM²) — 두 유형이 같은 삼각형을 쓰지 않는다
    same: (p, q, d) => {
      const g = gcd(gcd(p, q), d);
      const ds = [d * d, four(p, q, d)]
        .map((v) => v / (g * g))
        .sort((x, y) => x - y);
      // 두 변의 차례를 바꾼 이름(평행사변형의 B ↔ D)도 같은 도형
      return [
        `h2f9:pgd:${p / g}|${q / g}|${ds.join("|")}`,
        `h2f9:pgd:${q / g}|${p / g}|${ds.join("|")}`,
      ];
    },
    count: 6,
    // 묶음의 바탕(중선의 등식)에서 계수 2 를 빠뜨린 값
    drop: (p, q, d) => {
      const v = p * p + q * q - (d * d) / 4;
      return v > 0 && Number.isInteger(v) ? `$${rootText(v)}$` : "$0$";
    },
  },
  make(p, q, d) {
    const am2 = four(p, q, d) / 4;
    const ans = rootText(am2);
    const bm2 = (d * d) / 4;
    const noTwo = p * p + q * q - bm2;
    const half = d / 2;
    return {
      branch: isSquare(am2) ? "답이 자연수" : "근호가 남는다",
      slots: [p, q, d],
      answer: `$${ans}$`,
      steps: [
        `직선 $\\overleftrightarrow{${P("BC")}}$를 $x$축, 점 $${P("M")}$을 원점으로 잡고 남은 꼭짓점은 문자 그대로 두어 양변을 따로 계산한 뒤, 세 변의 길이를 넣는다.`,
        [
          `$${P("A")}(a, b)$, $${P("B")}(-c, 0)$, $${P("C")}(c, 0)$으로 놓으면 $${P("M")}(0, 0)$이고 $${seg("AM")}^{2}=a^{2}+b^{2}$, $${seg("BM")}^{2}=c^{2}$이다.`,
          `좌표를 잡았으나 변의 길이를 넣은 한 삼각형의 좌표로 등식을 맞춰 보았다 — 한 삼각형에서 맞는다고 모든 삼각형에서 맞는 것이 아니므로 증명이 아니다. 또는 문자로 두었으나 이등변삼각형만 나타내는 좌표를 잡았다.`,
          `점 $${P("B")}$를 원점, 직선 $\\overleftrightarrow{${P("BC")}}$를 $x$축으로 잡아 $${P("C")}(2c, 0)$, $${P("A")}(a, b)$로 놓는 등 남은 꼭짓점을 문자로 둔 어떤 자리여도 된다.`,
          `변 $${P("BC")}$의 중점을 원점에 두면서 점 $${P("A")}$도 $y$축 위에 잡아 $${seg("AB")}=${seg("AC")}$인 이등변삼각형만 보였다.`,
          undefined,
          { evidence: "점 $\\mathrm{A}$를 문자로 둔 좌표" },
        ],
        [
          `$${seg("AB")}^{2}+${seg("AC")}^{2}=(a+c)^{2}+b^{2}+(a-c)^{2}+b^{2}=2a^{2}+2b^{2}+2c^{2}$이고, 이것은 $2(${seg("AM")}^{2}+${seg("BM")}^{2})$와 같다.`,
          "등식의 한쪽 식만 계산하고 다른 쪽과 같음을 밝히지 않았다. 수를 넣은 한 도형에서 두 값이 같음만 확인한 답안에는 점수를 주지 않는다.",
          "오른쪽을 먼저 계산해 왼쪽과 견주어도 된다.",
          `계수 $2$를 빠뜨려 $${seg("AB")}^{2}+${seg("AC")}^{2}=${seg("AM")}^{2}+${seg("BM")}^{2}$로 놓았다.`,
          undefined,
          { evidence: "양변을 계산한 식" },
        ],
        [
          `$${seg("BM")}=${half}$이므로 $${p * p}+${q * q}=2(${seg("AM")}^{2}+${bm2})$에서 $${seg("AM")}^{2}=${am2}$이다.`,
          "등식에 길이를 넣었으나 계산을 끝내지 못했다.",
          "좌표로 점 $\\mathrm{A}$를 실제로 구해 거리를 재어도 된다.",
          Number.isInteger(noTwo) && noTwo > 0
            ? `계수 $2$를 빠뜨려 $${seg("AM")}^{2}=${noTwo}$, 곧 $${seg("AM")}=${rootText(noTwo)}$를 얻었다.`
            : `$${seg("BM")}$ 대신 $${seg("BC")}$를 넣어 계산했다.`,
          undefined,
          { evidence: "$\\overline{\\mathrm{AM}}^{2}$의 값" },
        ],
        `따라서 $${seg("AM")}=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 세 변으로 B 를 원점에 두어 점 A 를 세우고 AM² 을 잰다.
    const am2 = solve(slots.map(String));
    return res(
      `$${rootText(am2)}$`,
      [E("a^2+b^2")],
      [E("2a^2+2b^2+2c^2")],
      [n(am2)],
    );
  },
});
