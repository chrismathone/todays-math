/**
 * 심화상 · 서술형 — 세 수선이 한 점에서 만남을 좌표로 보이고, 수선의 발까지의 길이로 그 점과 직선 BC 사이의 거리 구하기
 * (설계 9-15 · 묶음 U).
 * 결정적인 판단: 직선 BC 를 x축, 점 A 에서 내린 수선을 y축으로 잡아 A(0, a), B(b, 0), C(c, 0) — 점 A 에서 내린 수선은 x=0 으로
 * 기울기가 없다(총괄: 세로 수선을 따로 다룬다). 나머지 두 수선은 기울기 대신 «마주 보는 변의 방향에 수직»으로 cx − ay = bc,
 * bx − ay = bc 로 세우면 b 나 c 가 0 인 직각삼각형에서도 그대로 성립한다. 두 식에 x=0 을 넣으면 같은 점 (0, −bc/a).
 * 그 점과 직선 BC 사이의 거리는 |bc|/|a| = BH·CH/AH. 낱말 «수심»은 쓰지 않는다(총괄 ⑶).
 * 채점: 남은 꼭짓점을 문자로 둔 어떤 자리도 만점 · 수를 넣은 한 삼각형으로 맞춘 것은 부분 점수(총괄).
 * 검산은 인쇄된 세 길이로 B · C · A 를 실제로 세우고 9-14 와 같은 두 수선의 교점을 수로 구해 직선 BC 까지 잰다.
 */
import { E, int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spread } from "../../common1/grid";
import { spec } from "../../spec";
import { gcd, P, rootText, seg, steady } from "./kit";

/** BH = u, CH = v, AH = w · 꼴 0 = H 가 변 BC 위, 1 = H 가 변 BC 의 연장선 위(B 가 선분 HC 위) */
type A = [u: number, v: number, w: number, form: number];

/** 인쇄된 BH, CH, AH 로 꼭짓점을 세워 두 수선의 교점과 직선 BC(x축) 사이의 거리 */
function solve(slots: readonly string[], form: number) {
  const [u, v, w] = slots.map((s) => int(s));
  need(u! > 0 && v! > 0 && w! > 0, "길이");
  // 이번에는 점 B 를 원점에 둔다: B(0, 0), H(±u, 0), C, A(H, w)
  const hx = form === 0 ? u! : -u!;
  const cx = form === 0 ? u! + v! : v! - u!;
  need(form === 0 || v! > u!, "B 가 선분 HC 위에 있지 않습니다.");
  const [A0, B0, C0] = [
    [hx, w!],
    [0, 0],
    [cx, 0],
  ] as const;
  // 점 A 에서 BC(x축)에 내린 수선 x = hx, 점 B 에서 AC 에 내린 수선: (C − A)·(X − B) = 0
  const [dx, dy] = [C0[0] - A0[0], C0[1] - A0[1]];
  need(dy !== 0, "AC 가 x축과 평행합니다.");
  const y = -(dx * (hx - B0[0])) / dy + B0[1];
  // 셋째 수선(점 C 에서 AB 에): (B − A)·(X − C) = 0 이 성립하는지
  const [ex, ey] = [B0[0] - A0[0], B0[1] - A0[1]];
  need(
    Math.abs(ex * (hx - C0[0]) + ey * (y - C0[1])) < 1e-9,
    "세 수선이 한 점에서 만나지 않습니다.",
  );
  return Math.abs(y);
}

const PROMPTS = [0, 1].map(
  (form) =>
    `삼각형 $${P("ABC")}$의 세 꼭짓점에서 마주 보는 변 또는 그 연장선에 내린 세 수선이 한 점에서 만남을 좌표평면을 이용하여 보이고, 점 $${P("A")}$에서 직선 $\\overleftrightarrow{${P("BC")}}$에 내린 수선의 발 $${P("H")}$가 ${form === 0 ? `변 $${seg("BC")}$ 위에 있고` : `변 $${seg("BC")}$의 연장선 위에 있고`} $${seg("BH")}=@$, $${seg("CH")}=@$, $${seg("AH")}=@$일 때 세 수선이 만나는 점과 직선 $\\overleftrightarrow{${P("BC")}}$ 사이의 거리를 구하는 과정을 서술하시오.`,
);

export const altitudeWritten = spec<A>({
  key: "three-altitudes-meet-written",
  format: "서술형",
  difficulty: "심화상",
  title: "세 수선이 한 점에서 만남을 좌표로 보이고 그 점까지의 거리 구하기",
  ability: "reasoning",
  plan: "직선 BC 를 $x$축, 점 A 에서 내린 수선을 $y$축으로 잡아 꼭짓점을 문자로 두고, 기울기가 없는 수선 $x=0$ 과 나머지 두 수선의 방정식을 세워 같은 점을 지남을 보인 뒤, 그 점의 $y$좌표로 거리를 구한다.",
  why: "점 A 에서 내린 수선은 기울기가 없어 «기울기의 곱이 $-1$»로 세울 수 없다 — 방향으로 식을 세우면 직각삼각형까지 한 번에 다룬다. 둔각삼각형은 수선의 발이 연장선 위에 온다.",
  concepts: [3, 4],
  pre: ["h2-01-07-c1"],
  bundle: "U",
  prompt: PROMPTS,
  args: [],
  more: {
    domain:
      "BH, CH, AH 는 1 ~ 12 의 자연수 — 꼴 0 은 H 가 변 BC 위(BH ≤ CH), 꼴 1 은 H 가 변 BC 의 연장선 위(BH < CH — B 가 선분 HC 위)",
    when: "답이 발문에 보이지 않는다(직각삼각형처럼 그 점이 A 이면 답이 AH 라 빠진다). 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "수선의 발이 변 위 / 연장선 위",
    load: "거리는 자연수",
    each: () => {
      const out: A[] = [];
      for (let u = 1; u <= 12; u++)
        for (let v = 1; v <= 12; v++)
          for (let w = 1; w <= 12; w++)
            for (const form of [0, 1])
              if (form === 0 ? u <= v : u < v) out.push([u, v, w, form]);
      return spread(out, "h2-0109-altitude-written");
    },
    test: (u, v, w, form) => {
      // 거리가 분수이면 풀이 · 채점 기준의 분수 줄이 늘어 별책 높이(228.6mm)를 넘는다 — 자연수만
      if ((u * v) % w !== 0) return "거리가 자연수가 아님";
      const g = gcd(u * v, w);
      const ans = rootText(1, u * v, w);
      if (w / g === 1 && u * v === w * w) return "그 점이 꼭짓점 A";
      if (form === 0 && u * v === w * w) return "직각삼각형";
      const slots = [u, v, w].map(String);
      if (echoes(`$${ans}$`, slots.join(" "))) return "답이 발문에 보임";
      let d: number;
      try {
        d = solve(slots, form);
      } catch {
        return "검산이 던짐";
      }
      if (Math.abs(d - (u * v) / w) > 1e-9) return "검산과 다름";
      if (steady(slots, (s) => solve(s, form).toFixed(6)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (u, v, w) =>
      Math.abs(w - (u * v) / w) < 1e-9 && "점 A 까지의 거리가 0",
    twin: (...a) => a.join("|"),
    // 닮음(세 길이를 함께 늘임)과 꼴 0 의 B · C 바꿈을 지운다
    same: (u, v, w, form) => {
      const g = gcd(gcd(u, v), w);
      const [x, y] = form === 0 ? [u, v].sort((p, q) => p - q) : [u, v];
      return [`h2f9:altw:${form}|${x! / g}|${y! / g}|${w / g}`];
    },
    count: 6,
    // 묶음의 바탕(수선의 방정식)에서 그 점이 아니라 점 A 까지의 거리를 잰 값
    drop: (u, v, w, form) => {
      const d = (u * v) / w;
      const fromA = form === 0 ? Math.abs(w - d) : w + d;
      return `$${rootText(1, Math.round(fromA * w), w)}$`;
    },
  },
  make(u, v, w, form) {
    const ans = rootText(1, u * v, w);
    // 꼴 0: b = −u, c = v · 꼴 1: b = u, c = v (B, C 가 H 의 같은 쪽)
    const b = form === 0 ? -u : u;
    const c = v;
    const bc = b * c;
    // 흔한 오류: 그 점이 아니라 점 A 까지의 거리(꼴 0 은 A 와 같은 쪽, 꼴 1 은 반대쪽)
    const fromA = rootText(
      1,
      form === 0 ? Math.abs(w * w - u * v) : w * w + u * v,
      w,
    );
    return {
      branch: form === 0 ? "수선의 발이 변 위" : "수선의 발이 연장선 위",
      form,
      slots: [u, v, w],
      answer: `$${ans}$`,
      steps: [
        `직선 $\\overleftrightarrow{${P("BC")}}$를 $x$축, 점 $${P("A")}$에서 내린 수선을 $y$축으로 잡는다.`,
        [
          `$${P("A")}(0, a)$, $${P("B")}(b, 0)$, $${P("C")}(c, 0)$ $(a\\neq0$, $b\\neq c)$으로 놓으면 점 $${P("A")}$에서 내린 수선은 $x=0$이다.`,
          "수를 넣은 한 삼각형으로만 맞춰 보았거나, 문자로 두었으나 이등변삼각형만 나타내는 좌표를 잡았다.",
          "꼭짓점을 문자로 둔 어떤 자리여도 된다.",
          `변 $${seg("BC")}$의 중점을 원점에 두면서 점 $${P("A")}$도 $y$축 위에 잡아 $${seg("AB")}=${seg("AC")}$인 이등변삼각형만 보였다.`,
          undefined,
          { evidence: "문자로 둔 꼭짓점과 수선 $x=0$" },
        ],
        [
          `점 $${P("B")}$에서 내린 수선은 직선 $\\overleftrightarrow{${P("AC")}}$에 수직이므로 $c\\neq0$이면 기울기가 $\\dfrac{c}{a}$, $c=0$(꼭짓점 $${P("C")}$가 직각인 직각삼각형)이면 $y=0$이어서 어느 때나 $cx-ay=bc$이다. 같은 까닭으로 점 $${P("C")}$에서 내린 수선은 $bx-ay=bc$이다. 두 식에 $x=0$을 넣으면 $-ay=bc$이므로 세 수선은 한 점 $\\left(0, -\\dfrac{bc}{a}\\right)$에서 만난다.`,
          `두 수선의 방정식을 구했으나 세 수선이 한 점을 지남을 밝히지 않았거나, 기울기로 풀면서 직선 $\\overleftrightarrow{${P("AC")}}$ 또는 $\\overleftrightarrow{${P("AB")}}$가 $y$축과 평행한 경우를 빠뜨렸다. 수를 넣은 한 삼각형의 세 수선만 다룬 답안에는 점수를 주지 않는다.`,
          `처음부터 $cx-ay=bc$ 꼴로 써도 된다. 직각삼각형은 따로 떼어 세 수선이 직각인 꼭짓점에서 만난다고 보여도 된다. 좌표를 다르게 잡았으면 그 좌표의 수선의 방정식으로 본다.`,
          "기울기의 부호를 틀렸다.",
          undefined,
          { evidence: "두 수선의 방정식과 만나는 점" },
        ],
        [
          `${form === 0 ? `점 $${P("H")}$가 변 $${seg("BC")}$ 위에 있으므로` : `점 $${P("H")}$가 연장선 위에 있고 $${seg("BH")}<${seg("CH")}$이므로`} $b=${b}$, $c=${c}$, $a=${w}$로 놓으면 세 수선이 만나는 점의 $y$좌표는 $-\\dfrac{${b < 0 ? `(${b})` : b}\\times${c}}{${w}}=${rootText(1, -bc, w)}$이다.`,
          `$b$, $c$, $a$의 값을 점 $${P("H")}$의 자리에 맞는 부호로 놓았으나 만나는 점의 $y$좌표를 구하지 못했다.`,
          `거리를 $${seg("BH")}\\times${seg("CH")}\\div${seg("AH")}$로 구해도 된다.`,
          `점 $${P("A")}$와 세 수선이 만나는 점 사이의 거리를 구했다(답 $${fromA}$).`,
          undefined,
          { evidence: "만나는 점의 $y$좌표" },
        ],
        `따라서 구하는 거리는 $${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 세 길이로 이번에는 점 B 를 원점에 두어 꼭짓점을 세우고, 두 수선의 교점이 셋째 수선 위에 있는지 수로 본다.
    const d = solve(slots.map(String), form);
    const [u, v, w] = slots.map((s) => int(String(s)));
    need(Math.abs(d - (u! * v!) / w!) < 1e-9, "문자로 보인 거리와 다릅니다.");
    const b = form === 0 ? -u! : u!;
    return res(
      `$${rootText(1, u! * v!, w!)}$`,
      // 점 A 에서 내린 수선 x = 0
      [{ name: "x", value: n(0) }],
      [E("bc"), E("-ay")],
      [n(-b * v!, w!)],
    );
  },
});
