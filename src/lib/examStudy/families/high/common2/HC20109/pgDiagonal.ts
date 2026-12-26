/**
 * 기본 · 단답형 — 평행사변형의 두 변과 한 대각선의 길이로 다른 대각선의 길이(설계 9-6 · 묶음 R).
 * 결정적인 판단: 좌표를 잡아 보인 등식 AC² + BD² = 2(AB² + AD²) 에 길이를 넣는다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 2 를 빠뜨려 AC² = AB² + AD² − BD² · 두 대각선의 길이가 같다고 봄(직사각형) ·
 * 대각선의 절반(두 대각선의 교점까지)을 답함.
 * 검산은 인쇄된 세 길이로 점 A 를 원점, 직선 AB 를 x축에 두어 점 D 를 실제로 세우고(두 거리의 식), C = B + D 까지 잰다.
 * HC20104 «두 변의 길이와 두 꼭짓점으로 무게중심까지의 거리»는 셋째 변이 무리수인 삼각형만 쓰고, 여기는 세 길이가 다 자연수라
 * 같은 삼각형이 나오지 않는다.
 */
import { int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { gcd, isSquare, P, rootText, seg, steady, triangle } from "./kit";

/** AB = p, AD = q, BD = d */
type A = [p: number, q: number, d: number];

const ac2Of = (p: number, q: number, d: number) =>
  2 * p * p + 2 * q * q - d * d;

/** 인쇄된 세 길이로 점을 세워 AC² 을 잰다(저작 식과 따로) */
function solve(slots: readonly string[]): number {
  const [p, q, d] = slots.map((s) => int(s));
  need(triangle(p!, q!, d!), "삼각형 ABD 가 되지 않습니다.");
  // A(0, 0), B(p, 0), D(x, y): x² + y² = q², (x − p)² + y² = d²
  const x = (p! * p! + q! * q! - d! * d!) / (2 * p!);
  const y2 = q! * q! - x * x;
  need(y2 > 0, "점 D 가 직선 AB 위에 있습니다.");
  const ac2 = (p! + x) ** 2 + y2;
  const r = Math.round(ac2);
  need(Math.abs(ac2 - r) < 1e-9, "AC² 이 정수가 아닙니다.");
  return r;
}

export const pgDiagonal = spec<A>({
  key: "parallelogram-other-diagonal",
  format: "단답형",
  difficulty: "기본",
  title: "평행사변형의 두 변과 한 대각선으로 다른 대각선의 길이",
  ability: "understanding",
  plan: "좌표를 잡아 보인 등식 $\\overline{\\mathrm{AC}}^{2}+\\overline{\\mathrm{BD}}^{2}=2(\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AD}}^{2})$ 에 세 길이를 넣어 남은 대각선의 길이를 구한다.",
  why: "두 대각선의 제곱의 합이 네 변의 제곱의 합과 같다는 것을 알아야 하고, 계수 2 와 대각선이 같지 않음을 놓치지 않아야 한다.",
  concepts: [2],
  pre: ["h2-01-01-c1"],
  bundle: "R",
  prompt: `평행사변형 $${P("ABCD")}$에서 $${seg("AB")}=@$, $${seg("AD")}=@$, $${seg("BD")}=@$일 때, 대각선 $${seg("AC")}$의 길이를 구하시오.`,
  args: [],
  more: {
    domain:
      "AB, AD 는 2 ~ 10 의 자연수(AB ≤ AD), BD 는 2 ~ 19 의 자연수 — 삼각형 ABD 가 되고 직사각형이 아니다",
    when: "흔한 오해 셋의 답이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "답이 자연수 / 근호가 남는다",
    load: "AC² 200 이하 · 근호 안 50 이하",
    each: () =>
      spread(
        grid(
          [2, 3, 4, 5, 6, 7, 8, 9, 10],
          [2, 3, 4, 5, 6, 7, 8, 9, 10],
          [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
        ).filter(([p, q]) => p <= q) as A[],
        "h2-0109-pg-diagonal",
      ),
    test: (p, q, d) => {
      if (!triangle(p, q, d)) return "삼각형이 아님";
      if (d * d === p * p + q * q) return "직사각형";
      const ac2 = ac2Of(p, q, d);
      if (ac2 > 200) return "답이 큼";
      const text = rootText(ac2);
      const inner = /sqrt\{(\d+)\}/.exec(text);
      if (inner && Number(inner[1]) > 50) return "근호 안이 큼";
      if (echoes(`$${text}$`, `${p} ${q} ${d}`)) return "답이 발문에 보임";
      const slots = [p, q, d].map(String);
      if (solve(slots) !== ac2) return "검산과 다름";
      if (steady(slots, (s) => String(solve(s))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // 닮음(배수) · AB ↔ AD · 묻는 대각선과 주어진 대각선의 맞바꿈을 지운다
    same: (p, q, d) => {
      const g = gcd(gcd(p, q), d);
      const ds = [d * d, ac2Of(p, q, d)]
        .map((v) => v / (g * g))
        .sort((x, y) => x - y);
      return [`h2f9:pgd:${p / g}|${q / g}|${ds.join("|")}`];
    },
    count: 10,
    // 묶음의 바탕(두 대각선과 네 변의 등식)을 빼면 두 대각선이 같다고 본다
    drop: (_p, _q, d) => `$${d}$`,
    audit: (p, q, d) => {
      const ac2 = ac2Of(p, q, d);
      const ans = rootText(ac2);
      const errs = [
        p * p + q * q - d * d > 0 ? rootText(p * p + q * q - d * d) : "없음",
        String(d),
      ];
      return errs.includes(ans) && "흔한 오해의 답이 정답과 같음";
    },
  },
  make(p, q, d) {
    const ac2 = ac2Of(p, q, d);
    const ans = rootText(ac2);
    return {
      branch: isSquare(ac2) ? "답이 자연수" : "근호가 남는다",
      slots: [p, q, d],
      answer: `$${ans}$`,
      steps: [
        `점 $${P("A")}$를 원점, 직선 $\\overleftrightarrow{${P("AB")}}$를 $x$축으로 잡아 $${P("B")}(a, 0)$, $${P("D")}(b, c)$라 하면 $${P("C")}(a+b, c)$이다.`,
        `$${seg("AC")}^{2}+${seg("BD")}^{2}=(a+b)^{2}+c^{2}+(b-a)^{2}+c^{2}=2(a^{2}+b^{2}+c^{2})=2(${seg("AB")}^{2}+${seg("AD")}^{2})$이다.`,
        `$${seg("AC")}^{2}+${d * d}=2(${p * p}+${q * q})$이므로 $${seg("AC")}^{2}=${ac2}$이다.`,
        `따라서 $${seg("AC")}=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 세 길이로 점 D 와 C 를 세워 AC 를 다시 잰다.
    const ac2 = solve(slots.map(String));
    return res(`$${rootText(ac2)}$`, [n(ac2)]);
  },
});
