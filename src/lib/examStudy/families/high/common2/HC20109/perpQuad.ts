/**
 * 응용 · 객관식 — 두 대각선이 서로 수직인 사각형에서 두 변과 남은 두 변의 관계로 한 변(설계 9-10 · 묶음 S).
 * 결정적인 판단: 두 대각선을 두 좌표축에 두면 $AB^2+CD^2=AD^2+BC^2$ — 마주 보는 변끼리 짝짓는다. 넣어 끝나는 문항이 되지 않게
 * 두 변은 «BC=AD+d» 로만 주어 이차방정식을 풀게 한다(총괄: 공식에 넣기만 하는 문항은 두지 않는다).
 * 흔한 오해(오답마다 그 까닭대로 끝까지 셈한다): 이웃한 두 변끼리 짝지음 · 다른 변을 답함 · 완전제곱식을 x²+d² 로 전개 ·
 * 길이의 제곱을 답함 · 구한 AD 에서 d 를 빼어 BC 로 함.
 * 검산은 인쇄된 두 변과 d 로 근의 공식을 써서 묻는 변을 구한다(저작의 좌표를 쓰지 않는다).
 */
import { int, n, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { gcd, P, rootText, seg, steady } from "./kit";

/** 교점 O 에서 OA=p, OB=q, OC=r, OD=s · 묻는 변 0 = AD, 1 = BC */
type A = [p: number, q: number, r: number, s: number, ask: number];

const sq = (v: number) => Math.round(Math.sqrt(v)) ** 2 === v;
/** «3» · «2\sqrt{5}» · «\sqrt{7}» 의 제곱 */
function squareOf(text: string): number {
  const m = /^(\d*)\\sqrt\{(\d+)\}$/.exec(text.replace(/\s+/g, ""));
  if (!m) return int(text) ** 2;
  const c = m[1] ? Number(m[1]) : 1;
  return c * c * Number(m[2]);
}

/** 유리수 v 를 보기의 글로(정수 · 기약분수) — 아니면 undefined */
function ratText(v: number) {
  for (let d = 1; d <= 40; d++)
    if (Math.abs(v * d - Math.round(v * d)) < 1e-9) {
      const p = Math.round(v * d);
      const g = gcd(Math.abs(p), d) || 1;
      return d / g === 1 ? `${p / g}` : `\\dfrac{${p / g}}{${d / g}}`;
    }
  return undefined;
}

function parts(...a: readonly number[]) {
  const [p, q, r, s, ask] = a as A;
  const a2 = p * p + q * q;
  const c2 = r * r + s * s;
  const t = Math.sqrt(s * s + p * p);
  const u = Math.sqrt(q * q + r * r);
  const d = u - t;
  const S = a2 + c2;
  const value = ask === 0 ? t : u;
  // 이웃한 두 변끼리: AB²+BC²=CD²+DA² 또는 AB²+DA²=BC²+CD² — AD 로 푼 값 가운데 양수인 쪽
  const adjAD = [(c2 - a2 - d * d) / (2 * d), (a2 - c2 - d * d) / (2 * d)].find(
    (x) => x > 1e-9,
  );
  const adj = adjAD === undefined ? undefined : ask === 0 ? adjAD : adjAD + d;
  /** [보기의 글, 오답 설명] */
  const wrong: [string | undefined, string][] = [
    [
      adj === undefined ? undefined : ratText(adj),
      `이웃한 두 변끼리 짝지어 ${adjAD === (c2 - a2 - d * d) / (2 * d) ? `$${seg("AB")}^{2}+${seg("BC")}^{2}=${seg("CD")}^{2}+${seg("DA")}^{2}$` : `$${seg("AB")}^{2}+${seg("DA")}^{2}=${seg("BC")}^{2}+${seg("CD")}^{2}$`}으로 세웠다.`,
    ],
    [
      `${ask === 0 ? u : t}`,
      ask === 0
        ? `구한 $${seg("BC")}$의 길이를 답했다.`
        : `구한 $${seg("AD")}$의 길이를 답했다.`,
    ],
    [
      Number.isInteger((S - d * d) / 2) ? rootText((S - d * d) / 2) : undefined,
      ask === 0
        ? `$(x+${d})^{2}$을 $x^{2}+${d * d}$으로 전개했다.`
        : `$(y-${d})^{2}$을 $y^{2}+${d * d}$으로 전개했다.`,
    ],
    ...(ask === 0 && adjAD !== undefined && ratText(adjAD + d)
      ? ([
          [
            ratText(adjAD + d),
            `이웃한 두 변끼리 짝지어 구한 뒤 $${seg("BC")}$의 길이를 답했다.`,
          ],
        ] as [string, string][])
      : []),
    ...(ask === 1 && t - d > 0
      ? ([
          [
            `${t - d}`,
            `$${seg("AD")}$의 길이를 구한 뒤 $${d}$를 빼어 $${seg("BC")}$로 했다.`,
          ],
        ] as [string, string][])
      : []),
    [
      `${value * value}`,
      `$\\overline{${P(ask === 0 ? "AD" : "BC")}}^{2}$의 값을 길이로 답했다.`,
    ],
  ];
  return { p, q, r, s, ask, a2, c2, t, u, d, S, value, wrong };
}

/** 인쇄된 AB, CD, d 로 묻는 변을 근의 공식으로 */
function solve(slots: readonly string[], ask: number) {
  const a2 = squareOf(slots[0]!);
  const c2 = squareOf(slots[1]!);
  const d = int(slots[2]!);
  need(d > 0, "d");
  const D = 2 * (a2 + c2) - d * d;
  need(D > 0, "근이 없습니다.");
  const x = (-d + Math.sqrt(D)) / 2;
  need(x > 0, "AD 가 양수가 아닙니다.");
  need(Math.abs(x - Math.round(x)) < 1e-9, "AD 가 자연수가 아닙니다.");
  return ask === 0 ? x : x + d;
}

const PROMPT = (ask: number) =>
  `두 대각선 $${seg("AC")}$, $${seg("BD")}$가 서로 수직인 사각형 $${P("ABCD")}$에서 $${seg("AB")}=@$, $${seg("CD")}=@$이고 $${seg("BC")}=${seg("AD")}+@$일 때, $${seg(ask === 0 ? "AD" : "BC")}$의 길이는?`;

/** 빗변이 정수인 두 다리(15 이하) */
const LEGS: [number, number][] = [];
for (let i = 1; i <= 15; i++)
  for (let j = 1; j <= 15; j++) if (sq(i * i + j * j)) LEGS.push([i, j]);

export const perpQuad = spec<A>({
  key: "perpendicular-diagonals-quadrilateral-side",
  format: "객관식",
  difficulty: "응용",
  title: "두 대각선이 수직인 사각형의 변",
  ability: "reasoning",
  plan: "두 대각선을 두 좌표축에 두어 $\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{CD}}^{2}=\\overline{\\mathrm{AD}}^{2}+\\overline{\\mathrm{BC}}^{2}$을 얻고, 두 변의 관계를 넣어 이차방정식을 푼다.",
  why: "마주 보는 두 변끼리 짝지어야 한다 — 이웃한 변끼리 짝지으면 일차방정식이 되어 그럴듯한 다른 값이 나온다.",
  concepts: [1, 2],
  pre: [],
  bundle: "S",
  prompt: [PROMPT(0), PROMPT(1)],
  args: [],
  more: {
    domain:
      "교점에서 네 꼭짓점까지 p, q, r, s(15 이하의 자연수) — BC=√(q²+r²), AD=√(s²+p²) 가 자연수이고 BC>AD",
    when: "오답 넷이 그 까닭대로 끝까지 셈한 값이고 서로 · 정답과 다르며 양수다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "AD 를 물음 / BC 를 물음",
    load: "변의 제곱 400 이하",
    each: () => {
      const out: A[] = [];
      for (const [q, r] of LEGS)
        for (const [s, p] of LEGS)
          for (const ask of [0, 1]) out.push([p, q, r, s, ask]);
      return out;
    },
    test: (...a) => {
      const t = parts(...a);
      if (!(t.d >= 1)) return "BC 가 AD 보다 길지 않음";
      if (t.a2 > 400 || t.c2 > 400) return "변이 김";
      const ws = t.wrong.filter(([w]) => w !== undefined).slice(0, 4);
      if (ws.length < 4) return "오답이 넷이 아님";
      const all = [`${t.value}`, ...ws.map(([w]) => w!)];
      if (new Set(all).size !== 5) return "보기가 겹침";
      const vals = all.map((w) => {
        const m = /^\\dfrac\{(-?\d+)\}\{(\d+)\}$/.exec(w);
        return m
          ? Number(m[1]) / Number(m[2])
          : /sqrt/.test(w)
            ? NaN
            : Number(w);
      });
      const pairs = vals.filter((x) =>
        vals.some((y) => Math.abs(y - x - t.d) < 1e-9),
      ).length;
      if (pairs < 2) return "보기에 차가 d 인 짝이 하나뿐";
      const slots = [rootText(t.a2), rootText(t.c2), `${t.d}`];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      let v: number;
      try {
        v = solve(slots, t.ask);
      } catch {
        return "검산이 던짐";
      }
      if (Math.abs(v - t.value) > 1e-9) return "검산과 다름";
      if (steady(slots, (s) => solve(s, t.ask).toFixed(6)))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (...a) => {
      const t = parts(...a);
      return (
        t.wrong
          .filter(([w]) => w !== undefined)
          .slice(0, 4)
          .some(([w]) => w === `${t.value}`) && "오답이 정답과 같음"
      );
    },
    twin: (...a) => a.join("|"),
    // 이름을 바꾸어(A↔D, B↔C) AB 와 CD 가 맞바뀐 문항 · 닮음을 지운다
    same: (...a) => {
      const t = parts(...a);
      const g = gcd(t.t, t.d);
      return [
        `h2f9:pqeq:${t.S}|${t.d}`,
        `h2f9:pq:${t.ask}|${t.t / g}|${t.d / g}|${[t.a2, t.c2]
          .map((v) => v / (g * g))
          .sort((x, y) => x - y)
          .join(",")}`,
      ];
    },
    // 묶음의 바탕(축에 맞춘 좌표로 거리의 제곱을 셈)은 하고 마주 보는 변 대신 이웃한 변끼리 짝지은 값 · 없으면 다른 변
    drop: (...a) => {
      const w = parts(...a).wrong.find(([v]) => v !== undefined)!;
      return `$${w[0]}$`;
    },
    count: 8,
  },
  make(...a) {
    const t = parts(...a);
    const { d, S } = t;
    const x = t.ask === 0 ? "x" : "y";
    const quad =
      t.ask === 0
        ? `$${seg("AD")}=x$로 놓으면 $${seg("BC")}=x+${d}$이므로 $${S}=x^{2}+(x+${d})^{2}$, 곧 $2x^{2}+${2 * d}x-${S - d * d}=0$이다. $2(x-${t.t})(x+${t.u})=0$이고 $x>0$이므로 $x=${t.t}$이다.`
        : `$${seg("BC")}=y$로 놓으면 $${seg("AD")}=y-${d}$이므로 $${S}=(y-${d})^{2}+y^{2}$, 곧 $2y^{2}-${2 * d}y-${S - d * d}=0$이다. $2(y-${t.u})(y+${t.t})=0$이고 $y>0$이므로 $y=${t.u}$이다.`;
    return {
      branch: t.ask === 0 ? "AD 를 물음" : "BC 를 물음",
      form: t.ask,
      slots: [rootText(t.a2), rootText(t.c2), d],
      answer: `$${t.value}$`,
      steps: [
        `두 대각선의 교점을 원점, 직선 $\\overleftrightarrow{${P("AC")}}$를 $x$축, 직선 $\\overleftrightarrow{${P("BD")}}$를 $y$축으로 잡아 $${P("A")}(a, 0)$, $${P("B")}(0, b)$, $${P("C")}(c, 0)$, $${P("D")}(0, e)$로 놓는다.`,
        `$${seg("AB")}^{2}+${seg("CD")}^{2}=a^{2}+b^{2}+c^{2}+e^{2}=${seg("AD")}^{2}+${seg("BC")}^{2}$이므로 $${seg("AD")}^{2}+${seg("BC")}^{2}=${t.a2}+${t.c2}=${S}$이다.`,
        quad,
        `따라서 $${seg(t.ask === 0 ? "AD" : "BC")}$의 길이는 $${x === "x" ? t.t : t.u}$이다.`,
      ],
      wrong: t.wrong
        .filter(([w]) => w !== undefined)
        .slice(0, 4)
        .map(([w, why]) => [`$${w}$`, why] as const),
      roots: true,
    };
  },
  check(slots, form) {
    // 인쇄된 AB, CD, d 로 AD 의 이차방정식을 근의 공식으로 풀어 묻는 변을 구한다.
    const v = solve(slots.map(String), form);
    const S = squareOf(String(slots[0])) + squareOf(String(slots[1]));
    return res(`$${Math.round(v)}$`, [n(S)], [n(Math.round(v))]);
  },
});
