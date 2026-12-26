/**
 * 심화중 · 서술형 — 평행사변형의 두 대각선과 네 변의 등식을 좌표로 보이고, 두 대각선과 둘레로 한 변 구하기(설계 9-7 · 묶음 R).
 * 결정적인 판단: 점 A 를 원점, 직선 AB 를 x축에 두고 점 D 는 문자 그대로(직사각형으로 잡지 않는다) 두어
 * AC² + BD² = 2(AB² + AD²) 를 보인다. 그 등식은 두 변의 제곱의 합만 주므로, 둘레(두 변의 합)와 함께 두 변을 두 근으로 하는
 * 이차방정식을 세워야 한다 — 넣어 끝나지 않는다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 둘레를 AB + AD 로 놓음 · 작은 근(AB)을 답함 · 계수 2 를 빠뜨림.
 * 같은 수 열쇠는 9-6(`pgDiagonal`)과 같은 꼴(AB, AD, 두 대각선의 제곱) — 두 유형이 같은 평행사변형을 쓰지 않는다.
 * 검산은 인쇄된 두 대각선과 둘레로 두 변을 근의 공식으로 구하고, 그 두 변과 두 대각선으로 평행사변형이 실제로 서는지
 * (끼인각의 코사인이 −1 과 1 사이) 본다.
 */
import { E, int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { gcd, isSquare, P, rootText, seg, steady } from "./kit";

/** AB = p < AD = q, 두 변의 내적 m(AC² = p² + q² + 2m, BD² = p² + q² − 2m) */
type A = [p: number, q: number, m: number];

/** «3» · «2\sqrt{5}» · «\sqrt{7}» 의 제곱 */
function squareOf(text: string): number {
  const v = text.replace(/\s+/g, "");
  const m = /^(\d*)\\sqrt\{(\d+)\}$/.exec(v);
  if (!m) return int(v) ** 2;
  const c = m[1] ? Number(m[1]) : 1;
  return c * c * Number(m[2]);
}

function parts(p: number, q: number, m: number) {
  const ac2 = p * p + q * q + 2 * m;
  const bd2 = p * p + q * q - 2 * m;
  const L = 2 * (p + q);
  const h = p + q;
  const K = p * p + q * q;
  const prod = p * q;
  return { ac2, bd2, L, h, K, prod };
}

/** 인쇄된 AC, BD, 둘레로 두 변을 구하고 평행사변형이 서는지 본다 — AD(큰 변) */
function solve(slots: readonly string[]) {
  const ac2 = squareOf(slots[0]!);
  const bd2 = squareOf(slots[1]!);
  const L = int(slots[2]!);
  const h = L / 2;
  const K = (ac2 + bd2) / 2;
  const prod = (h * h - K) / 2;
  const D = h * h - 4 * prod;
  need(D > 0, "두 변이 같거나 없습니다.");
  const [x, y] = [(h - Math.sqrt(D)) / 2, (h + Math.sqrt(D)) / 2];
  need(x > 0, "변이 양수가 아닙니다.");
  need(Math.abs(y - Math.round(y)) < 1e-9, "변이 자연수가 아닙니다.");
  // 끼인각: AC² = x² + y² + 2xy cos θ
  const cos = (ac2 - x * x - y * y) / (2 * x * y);
  need(Math.abs(cos) < 1 - 1e-9, "평행사변형이 서지 않습니다.");
  return { x, y, prod };
}

export const pgWritten = spec<A>({
  key: "parallelogram-identity-written",
  format: "서술형",
  difficulty: "심화중",
  title:
    "평행사변형의 대각선과 변의 등식을 보이고 두 대각선과 둘레로 한 변 구하기",
  ability: "reasoning",
  plan: "점 A 를 원점, 직선 AB 를 $x$축으로 잡고 점 D 는 문자로 두어 등식을 보인 뒤, 두 변의 제곱의 합과 합(둘레)으로 두 변을 두 근으로 하는 이차방정식을 세운다.",
  why: "등식은 두 변의 제곱의 합만 알려 준다 — 둘레에서 두 변의 합을 얻어 곱을 구하고 이차방정식을 풀어야 하며, 점 D 를 $y$축 위에 두면 직사각형만 보인 것이다.",
  concepts: [1, 2],
  pre: ["h2-01-01-c1"],
  bundle: "R",
  prompt: `평행사변형 $${P("ABCD")}$에 대하여 좌표평면을 이용하여 $${seg("AC")}^{2}+${seg("BD")}^{2}=2(${seg("AB")}^{2}+${seg("AD")}^{2})$임을 보이고, $${seg("AC")}=@$, $${seg("BD")}=@$, $${seg("AB")}<${seg("AD")}$이고 둘레의 길이가 $@$일 때 $${seg("AD")}$의 길이를 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "AB < AD 는 2 ~ 12 의 자연수, 두 변의 내적 m 은 0 이 아닌 정수(|m| < AB·AD) — 두 대각선의 제곱이 자연수, 직사각형이 아니다",
    when: "둘레를 AB+AD 로 놓은 값 · 작은 근이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "두 대각선이 자연수 / 근호가 남는 대각선이 있다",
    load: "대각선의 제곱 200 이하",
    each: () => {
      const out: A[] = [];
      for (let p = 2; p <= 12; p++)
        for (let q = p + 1; q <= 12; q++)
          for (let m = 1; m < p * q; m++) out.push([p, q, m]);
      return out;
    },
    test: (p, q, m) => {
      const t = parts(p, q, m);
      if (t.ac2 > 200 || t.bd2 <= 0) return "대각선이 큼";
      // 평행사변형이 선다: 끼인각의 코사인 m / (pq) 가 −1 과 1 사이
      if (!(m < p * q)) return "평행사변형이 아님";
      const slots = [rootText(t.ac2), rootText(t.bd2), `${t.L}`];
      if (echoes(`$${q}$`, slots.join(" "))) return "답이 발문에 보임";
      let r: ReturnType<typeof solve>;
      try {
        r = solve(slots);
      } catch {
        return "검산이 던짐";
      }
      if (Math.abs(r.y - q) > 1e-9) return "검산과 다름";
      if (steady(slots, (s) => solve(s).y.toFixed(6)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (p, q) => (p === q ? "작은 근이 정답과 같음" : false),
    twin: (...a) => a.join("|"),
    // 9-6 과 같은 꼴의 열쇠(AB, AD, 두 대각선의 제곱) · 등식은 두 대각선의 제곱의 합만 쓰므로 AB, AD 만으로도 같은 문항
    same: (p, q, m) => {
      const t = parts(p, q, m);
      const g = gcd(p, q);
      // 9-6 은 세 길이(두 변과 한 대각선)의 최대공약수로 닮음을 지운다 — 두 대각선의 제곱을 나누어떨어뜨리는 모든 배수로 열쇠를 낸다
      const pgd = [];
      for (let k = 1; k <= g; k++) {
        if (g % k || t.ac2 % (k * k) || t.bd2 % (k * k)) continue;
        const ds = [t.bd2, t.ac2]
          .map((v) => v / (k * k))
          .sort((x, y) => x - y)
          .join("|");
        // 두 변의 차례를 바꾼 이름(B ↔ D)도 같은 평행사변형
        pgd.push(
          `h2f9:pgd:${p / k}|${q / k}|${ds}`,
          `h2f9:pgd:${q / k}|${p / k}|${ds}`,
        );
      }
      return [...pgd, `h2f9:pgw:${p / g}|${q / g}`];
    },
    count: 6,
    // 묶음의 바탕(두 대각선과 네 변의 등식)을 빼면 두 대각선이 같다고 보아 변을 구하지 못한다 — 작은 근을 고른 값
    drop: (p) => `$${p}$`,
  },
  make(p, q, m) {
    const t = parts(p, q, m);
    const half = (t.ac2 + t.bd2) / 2;
    return {
      branch:
        isSquare(t.ac2) && isSquare(t.bd2)
          ? "두 대각선이 자연수"
          : "근호가 남는 대각선이 있다",
      slots: [rootText(t.ac2), rootText(t.bd2), t.L],
      answer: `$${q}$`,
      steps: [
        `점 $${P("A")}$를 원점, 직선 $\\overleftrightarrow{${P("AB")}}$를 $x$축으로 잡고 점 $${P("D")}$는 문자 그대로 두어 양변을 따로 계산한 뒤, 두 변의 제곱의 합과 둘레로 두 변을 구한다.`,
        [
          `$${P("B")}(a, 0)$, $${P("D")}(b, c)$ $(a\\neq0$, $c\\neq0)$로 놓으면 $${P("C")}(a+b, c)$이고 $${seg("AB")}^{2}=a^{2}$, $${seg("AD")}^{2}=b^{2}+c^{2}$이다.`,
          `좌표를 잡았으나 변의 길이를 넣은 한 평행사변형의 좌표로 등식을 맞춰 보았다 — 한 도형에서 맞는다고 모든 평행사변형에서 맞는 것이 아니므로 증명이 아니다. 또는 문자로 두었으나 직사각형만 나타내는 좌표를 잡았다.`,
          `두 대각선의 교점을 원점에 두고 $${P("A")}(-a, -b)$, $${P("B")}(c, d)$, $${P("C")}(a, b)$, $${P("D")}(-c, -d)$로 놓는 등 남은 꼭짓점을 문자로 둔 어떤 자리여도 된다.`,
          `점 $${P("D")}$를 $y$축 위에 잡아 $${P("D")}(0, c)$로 놓아 직사각형만 보였다.`,
          undefined,
          { evidence: "점 $\\mathrm{D}$를 문자로 둔 좌표" },
        ],
        [
          `$${seg("AC")}^{2}+${seg("BD")}^{2}=(a+b)^{2}+c^{2}+(b-a)^{2}+c^{2}=2a^{2}+2b^{2}+2c^{2}$이고, 이것은 $2(${seg("AB")}^{2}+${seg("AD")}^{2})$와 같다.`,
          "등식의 한쪽 식만 계산하고 다른 쪽과 같음을 밝히지 않았다. 수를 넣은 한 도형에서 두 값이 같음만 확인한 답안에는 점수를 주지 않는다.",
          "오른쪽을 먼저 계산해 왼쪽과 견주어도 된다.",
          `계수 $2$를 빠뜨려 $${seg("AC")}^{2}+${seg("BD")}^{2}=${seg("AB")}^{2}+${seg("AD")}^{2}$로 놓았다.`,
          undefined,
          { evidence: "양변을 계산한 식" },
        ],
        [
          `$${seg("AB")}=x$, $${seg("AD")}=y$로 놓으면 둘레에서 $x+y=${t.h}$이고, 등식에서 $2(x^{2}+y^{2})=${t.ac2}+${t.bd2}$이므로 $x^{2}+y^{2}=${half}$이다. 따라서 $2xy=(x+y)^{2}-(x^{2}+y^{2})=${t.h * t.h}-${half}$에서 $xy=${t.prod}$이다.`,
          "두 변의 합과 제곱의 합을 세웠으나 곱을 구하지 못했다.",
          `$y=${t.h}-x$를 $x^{2}+y^{2}=${half}$에 넣어 $x$의 이차방정식을 바로 세워도 된다.`,
          `둘레의 길이를 $x+y$로 놓아 $x+y=${t.L}$으로 세웠다.`,
          undefined,
          { evidence: "두 변의 곱 $xy$" },
        ],
        [
          `$x$, $y$는 $t^{2}-${t.h}t+${t.prod}=0$의 두 근이고 $(t-${p})(t-${q})=0$이므로 $t=${p}$ 또는 $t=${q}$이다. $x<y$이므로 $y=${q}$이다.`,
          `이차방정식을 세웠으나 두 근 가운데 어느 것이 $${seg("AD")}$인지 밝히지 않았다.`,
          "근의 공식으로 두 근을 구해도 된다.",
          `$${seg("AB")}<${seg("AD")}$를 보지 않고 작은 근을 답했다(답 $${p}$).`,
          undefined,
          {
            evidence:
              "두 근과 $\\overline{\\mathrm{AB}}<\\overline{\\mathrm{AD}}$",
          },
        ],
        `따라서 $${seg("AD")}=${q}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 두 대각선과 둘레로 두 변을 근의 공식으로 구하고, 평행사변형이 서는지 끼인각의 코사인으로 본다.
    const r = solve(slots.map(String));
    return res(
      `$${Math.round(r.y)}$`,
      [E("b^2+c^2")],
      [E("2a^2+2b^2+2c^2")],
      [n(Math.round(r.prod))],
      [n(Math.round(r.y))],
    );
  },
});
