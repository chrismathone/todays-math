/**
 * 응용 · 단답형 — 구간별 일차함수(기울기가 a 의 일차식)가 실수 전체에서 실수 전체로의 일대일대응이 되도록 하는 정수 a 의
 * 값의 합.
 * 결정적인 판단: 일대일대응이려면 두 기울기의 부호가 같고(한쪽이 0 이면 상수인 부분이 생기고, 부호가 다르면 같은 값이
 * 두 번 나온다) 경계에서 두 식의 값이 같아야 한다(다르면 빈 값이나 겹치는 값이 생긴다).
 *  - 이음매가 늘 맞는 꼴(경계 0, 상수항이 같음): «모두 양수» · «모두 음수» 를 나누어 연립일차부등식을 풀면 한쪽만 해가 있다.
 *  - 이음매에서 a 가 걸러지는 꼴(한 식의 상수항에 a²): 이음매의 식이 a 의 이차방정식이고, 두 근 가운데 기울기의 부호가
 *    같은 것만 남는다(HC20302 재검토 5 — 절반 이상을 이 꼴로).
 * 흔한 오류: 기울기가 0 인 끝값을 넣는다 · 이음매를 보지 않는다 · 이음매의 두 근을 모두 더한다.
 */
import { E, eq, int, n, need, put, res } from "../../check";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { fracText, gcd, steady, sumText } from "./kit";

const FUNC = "h2-03-01-c1";
const SYSTEM = "h1-02-23-c4";

/**
 * kind 0: 경계 0, 두 식의 상수항 c 가 같다(옛 꼴 — r1 은 쓰지 않는다).
 * kind 1: 경계 k, 첫 식(x≥k)의 상수항이 a²+c1, 둘째 식의 상수항이 c. 이음매의 두 근 가운데 작은 근 r1.
 */
type A = [
  kind: number,
  k: number,
  m1: number,
  k1: number,
  m2: number,
  k2: number,
  r1: number,
  c: number,
];
/** a 의 일차식의 글: (2a-3), (5-a) */
function slopeText(m: number, k: number) {
  const ma = Math.abs(m) === 1 ? "a" : `${Math.abs(m)}a`;
  return m > 0 ? `(${ma}${k > 0 ? "+" : "-"}${Math.abs(k)})` : `(${k}-${ma})`;
}
const constText = (v: number) => (v ? (v > 0 ? `+${v}` : `${v}`) : "");
/** 이음매의 두 근과 첫 식의 상수 c1 */
function seam(
  k: number,
  m1: number,
  k1: number,
  m2: number,
  k2: number,
  r1: number,
  c: number,
) {
  // a² + (m1−m2)k·a + (k1−k2)k + c1 − c = 0, 두 근의 합 −(m1−m2)k
  const r2 = -(m1 - m2) * k - r1;
  const c1 = r1 * r2 - (k1 - k2) * k + c;
  return { r2, c1 };
}
function pieces(...[kind, k, m1, k1, m2, k2, r1, c]: A) {
  if (!kind)
    return [
      `${slopeText(m1, k1)}x${constText(c)}`,
      `${slopeText(m2, k2)}x${constText(c)}`,
    ] as const;
  const { c1 } = seam(k, m1, k1, m2, k2, r1, c);
  return [
    `${slopeText(m1, k1)}x+a^2${constText(c1)}`,
    `${slopeText(m2, k2)}x${constText(c)}`,
  ] as const;
}
const sameSign = (a: number, m1: number, k1: number, m2: number, k2: number) =>
  (m1 * a + k1) * (m2 * a + k2) > 0;
/** 기울기가 0 이 되는 a(분수 n/d) */
const root = (m: number, k: number) => [-k, m] as const;
/** 답의 정수들: kind 0 은 두 기울기가 같은 부호인 정수, kind 1 은 이음매의 근 가운데 같은 부호인 것 */
function solutions(...args: A) {
  const [kind, k, m1, k1, m2, k2, r1, c] = args;
  if (kind) {
    const { r2 } = seam(k, m1, k1, m2, k2, r1, c);
    return [r1, r2]
      .filter((a) => sameSign(a, m1, k1, m2, k2))
      .sort((x, y) => x - y);
  }
  const out: number[] = [];
  for (let a = -40; a <= 40; a++) if (sameSign(a, m1, k1, m2, k2)) out.push(a);
  return out;
}
/** 두 기울기의 부호만 본 정수(이음매를 보지 않음) — 끝없이 많으면 null */
function slopeOnly(m1: number, k1: number, m2: number, k2: number) {
  const out: number[] = [];
  for (let a = -40; a <= 40; a++) if (sameSign(a, m1, k1, m2, k2)) out.push(a);
  return out.includes(-40) || out.includes(40) ? null : out;
}
/** 기울기가 0 인 끝값까지 넣은 정수(kind 0) */
function closedSolutions(m1: number, k1: number, m2: number, k2: number) {
  const out: number[] = [];
  for (let a = -40; a <= 40; a++)
    if ((m1 * a + k1) * (m2 * a + k2) >= 0) out.push(a);
  return out;
}
const total = (vs: readonly number[]) => vs.reduce((s, v) => s + v, 0);
/** 부등식 m a + k > 0 (또는 < 0) 의 해의 글 */
function solveText(m: number, k: number, positive: boolean) {
  const [nn, d] = root(m, k);
  const bound = fracText(nn, d);
  const greater = m > 0 === positive;
  return `a${greater ? ">" : "<"}${bound}`;
}
const domains = (k: number) => [`\\ge ${k}`, `<${k}`] as const;

/** 옛 꼴의 후보(차례를 그대로 둔다) */
const oldEach = () =>
  (
    spread(
      grid(
        [1, 2, 3, -1, -2, -3],
        [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
        [1, 2, 3, -1, -2, -3],
        [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
        [-4, -3, -2, -1, 1, 2, 3, 4],
      ).filter(([m1, , m2]) => m1 * m2 < 0),
      "h2-0302-piece-sign",
    ) as [number, number, number, number, number][]
  ).map(([m1, k1, m2, k2, c]) => [0, 0, m1, k1, m2, k2, 0, c] as A);
/** 이음매에서 a 가 걸러지는 꼴의 후보 — 두 기울기의 a 의 계수의 부호가 같으면 증가 · 감소가 모두 산다. */
const seamEach = () =>
  (
    spread(
      grid(
        [1, -1, 2, 0],
        [1, -1, 2, -2],
        [-4, -3, -2, 2, 3, 4],
        [1, -1, 2, -2],
        [-4, -3, -2, 2, 3, 4],
        [-4, -3, -2, -1, 1, 2, 3, 4],
        [-3, -2, 1, 2, 3],
      ),
      "h2-0302-piece-sign-seam",
    ) as [number, number, number, number, number, number, number][]
  ).map(([k, m1, k1, m2, k2, r1, c]) => [1, k, m1, k1, m2, k2, r1, c] as A);

export const pieceSign = spec<A>({
  key: "piecewise-linear-bijection-integer-sum",
  format: "단답형",
  difficulty: "응용",
  title: "이어진 구간별 일차함수가 일대일대응이 되는 정수의 합",
  ability: "reasoning",
  plan: "두 기울기의 부호가 같아야 함과 경계에서 두 식의 값이 같아야 함을 함께 세운다. 이음매가 늘 맞으면 «모두 양수» · «모두 음수» 의 연립부등식을, 이음매에서 a 가 정해지면 그 값마다 기울기의 부호를 본다.",
  why: "두 직선으로 된 그래프가 일대일대응이 되려면 두 기울기의 부호가 같고 경계에서 끊기지 않아야 한다. 그 조건은 a 에 대한 연립일차부등식과 이음매의 방정식이다.",
  concepts: [2, 5],
  pre: [FUNC, SYSTEM],
  bundle: "조각마다 단조 + 이음매",
  prompt:
    "함수 $f(x)=\\begin{cases} @ & (x@) \\\\ @ & (x@) \\end{cases}$가 실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응이 되도록 하는 정수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "기울기의 a 의 계수 ±1 · ±2 · ±3, 상수 −6 ~ 6, 경계 −1 ~ 2. 이음매가 늘 맞는 꼴은 경계 0 · 같은 상수항, a 가 걸러지는 꼴은 첫 식의 상수항에 a²",
    when: "이음매가 늘 맞는 꼴: 정수가 둘 ~ 다섯이고 기울기가 0 인 끝값까지 넣은 합이 정답과 다르다. a 가 걸러지는 꼴: 이음매의 두 근이 정수이고 하나만 남으며, 두 근의 합 · 기울기만 본 합이 정답과 다르다. 합이 0 이 아니고 답이 발문의 수와 같지 않으며, 발문의 수 하나를 바꾸면 답이 바뀐다.",
    branch: "이음매가 늘 맞음 / 이음매에서 a 가 걸러짐",
    load: "정수 다섯 이하 · 상수의 절댓값 12 이하",
    each: () => {
      // 두 꼴을 번갈아 낸다 — 옛 꼴은 예전 차례 그대로
      const [a, b] = [oldEach(), seamEach()];
      return Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
        [a[i], b[i]].filter((x): x is A => !!x),
      ).flat();
    },
    test: (...args) => {
      const [kind, k, m1, k1, m2, k2, r1, c] = args;
      const s = solutions(...args);
      const [p1, p2] = pieces(...args);
      const shown = [m1, k1, m2, k2, c, k].map(Math.abs);
      const common =
        (!total(s) && "합이 0") ||
        (gcd(Math.abs(m1), Math.abs(k1)) > 1 && "첫 기울기에 공약수") ||
        (gcd(Math.abs(m2), Math.abs(k2)) > 1 && "둘째 기울기에 공약수") ||
        (shown.includes(Math.abs(total(s))) && "답이 발문에 보임");
      if (!kind)
        return (
          ((s.length < 2 || s.length > 5) && "정수의 개수") ||
          common ||
          (total(closedSolutions(m1, k1, m2, k2)) === total(s) &&
            "끝값을 넣어도 같음") ||
          (steady(
            [p1, p2],
            (sl) => `${quickSum([sl[0]!, "\\ge 0", sl[1]!, "<0"])}`,
          ) &&
            "수 하나를 바꾸어도 답이 같음")
        );
      const { r2, c1 } = seam(k, m1, k1, m2, k2, r1, c);
      const only = slopeOnly(m1, k1, m2, k2);
      const [d1, d2] = domains(k);
      return (
        (!(r1 < r2) && "작은 근이 아님") ||
        (s.length !== 1 && "남는 근이 하나가 아님") ||
        ([r1, r2].some((a) => (m1 * a + k1) * (m2 * a + k2) === 0) &&
          "기울기가 0 인 근") ||
        ((!r1 || !r2) && "근이 0") ||
        (Math.abs(c1) > 12 && "상수가 큼") ||
        (!c1 && "상수항이 a² 뿐") ||
        common ||
        (r1 + r2 === total(s) && "두 근의 합이 같음") ||
        (only && total(only) === total(s) && "기울기만 본 합이 같음") ||
        (steady([p1, d1, p2, d2], (sl) => `${quickSum(sl)}`) &&
          "수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // 같은 문항: a 의 평행이동 · a → −a, x → −x(두 식의 자리와 기울기의 부호가 함께 바뀜) · 두 식의 자리 바꿈 · 위아래 뒤집기.
    // 두 기울기를 «a 의 계수 크기 : 기울기가 0 이 되는 a 의 분수 부분» 으로 적어, 뒤집은 판과 함께 가장 작은 글로 견준다.
    same: (...args) => {
      const [kind, k, m1, k1, m2, k2, r1, c] = args;
      const part = (m: number, kk: number, flip: boolean) => {
        const f = (((-kk % m) + Math.abs(m)) % Math.abs(m)) / Math.abs(m);
        return `${Math.abs(m)}:${flip ? (1 - f) % 1 : f}`;
      };
      const form = (flip: boolean) =>
        [part(m1, k1, flip), part(m2, k2, flip)].sort().join(",") +
        (m1 * m2 > 0 ? "+" : "-");
      const shape = [form(false), form(true)].sort()[0];
      if (!kind)
        return [`h2f2:piece-sign:${shape}|${solutions(...args).length}`];
      const { r2 } = seam(k, m1, k1, m2, k2, r1, c);
      const kept = solutions(...args)[0]!;
      // 두 근의 간격과, 남는 근이 기울기가 0 이 되는 두 값과 어떻게 놓이는가
      const zeros = [root(m1, k1), root(m2, k2)]
        .map(([x, y]) => x / y)
        .sort((x, y) => x - y);
      const place = (a: number) => zeros.filter((z) => z < a).length;
      const pattern = [place(r1), place(r2), kept === r1 ? 0 : 1];
      const mirrored = [2 - place(r2), 2 - place(r1), kept === r1 ? 1 : 0];
      return [
        `h2f2:piece-sign-seam:${shape}|${r2 - r1}|${[pattern, mirrored].map((p) => p.join("")).sort()[0]}`,
      ];
    },
    count: 10,
    audit: (...args) => {
      const [kind, k, m1, k1, m2, k2] = args;
      const s = solutions(...args);
      for (const a of s)
        if (!sameSign(a, m1, k1, m2, k2)) return "부호가 다른 a";
      const [p1, p2] = pieces(...args);
      const [d1, d2] = domains(k);
      if (readSum(p1, d1, p2, d2)[0] !== total(s)) return "다시 푼 합이 다름";
      if (!kind && !args[7]) return "공통 상수가 0";
      if (kind) {
        // 해설에 적는 a²−(r₁+r₂)a+r₁r₂=0 이 이음매의 식을 정리한 a²+(m₁−m₂)ka+(k₁−k₂)k+c₁−c=0 과 같은가(재검토 1)
        const [, , , , , , r1, c] = args;
        const { r2, c1 } = seam(k, m1, k1, m2, k2, r1, c);
        if (-(r1 + r2) !== (m1 - m2) * k || r1 * r2 !== (k1 - k2) * k + c1 - c)
          return "전개식과 인수분해가 다름";
      }
      return false;
    },
  },
  make(...args) {
    const [kind, k, m1, k1, m2, k2, r1, c] = args;
    const s = solutions(...args);
    const [p1, p2] = pieces(...args);
    const [d1, d2] = domains(k);
    const [s1, s2] = [slopeText(m1, k1), slopeText(m2, k2)];
    const head = `일대일대응이려면 두 직선의 기울기 $${s1}$, $${s2}$의 부호가 같아야 한다. 한쪽이 $0$이면 그 범위에서 함숫값이 하나뿐이고, 부호가 다르면 같은 함숫값이 두 번 나온다.`;
    if (!kind) {
      const up = m1 * s[0]! + k1 > 0;
      const [b1, b2] = [fracText(...root(m1, k1)), fracText(...root(m2, k2))];
      const sol = (positive: boolean) => [
        solveText(m1, k1, positive),
        solveText(m2, k2, positive),
      ];
      const [pp, nn] = [sol(true), sol(false)];
      const lo = Math.min(
        ...[root(m1, k1), root(m2, k2)].map(([x, y]) => x / y),
      );
      const [loT, hiT] =
        lo === root(m1, k1)[0] / root(m1, k1)[1] ? [b1, b2] : [b2, b1];
      const range = `${loT}<a<${hiT}`;
      return {
        branch: "이음매가 늘 맞음",
        slots: [p1, d1, p2, d2],
        answer: `$${total(s)}$`,
        steps: [
          `두 식에 $x=0$을 넣으면 모두 $${c}$이므로 $f(0)=${c}$이고, $y=f(x)$의 그래프는 $x=0$에서 이어진 두 직선으로 되어 있다.`,
          head,
          `두 기울기가 모두 양수이면 ${pp.map((t) => `$${t}$`).join(", ")}이므로 ${up ? `$${range}$이다` : "이를 함께 만족시키는 $a$는 없다"}.`,
          `두 기울기가 모두 음수이면 ${nn.map((t) => `$${t}$`).join(", ")}이므로 ${up ? "이를 함께 만족시키는 $a$는 없다" : `$${range}$이다`}.`,
          `$${range}$인 정수 $a$는 ${s.map((v) => `$${v}$`).join(", ")}이고, 그 합은 $${sumText(s)}$이다.`,
        ],
      };
    }
    const { r2, c1 } = seam(k, m1, k1, m2, k2, r1, c);
    const ans = s[0]!;
    const bad = ans === r1 ? r2 : r1;
    const kt = k < 0 ? `(${k})` : `${k}`;
    const left = `${slopeText(m1, k1)}\\times ${kt}+a^2${constText(c1)}`;
    const right = `${slopeText(m2, k2)}\\times ${kt}${constText(c)}`;
    // (a−r₁)(a−r₂)=a²−(r₁+r₂)a+r₁r₂ — 일차항은 두 근의 합의 부호를 바꾼 것(재검토 1: 부호가 뒤집혀 있었다)
    const lin = -(r1 + r2);
    const eqText = `a^2${lin ? `${lin > 0 ? "+" : "-"}${Math.abs(lin) === 1 ? "" : Math.abs(lin)}a` : ""}${constText(r1 * r2)}`;
    const factor = (r: number) => `(a${r > 0 ? "-" : "+"}${Math.abs(r)})`;
    const slopes = (a: number) => `$${m1 * a + k1}$, $${m2 * a + k2}$`;
    return {
      branch: "이음매에서 a 가 걸러짐",
      slots: [p1, d1, p2, d2],
      answer: `$${ans}$`,
      steps: [
        head,
        `또 $x=${k}$에서 두 식의 값이 다르면 그 사이의 값을 갖지 않거나 같은 값이 두 번 나오므로, 두 식의 $x=${k}$에서의 값이 같아야 한다.`,
        `$${left}=${right}$에서 $${eqText}=0$, $${factor(r1)}${factor(r2)}=0$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
        `$a=${bad}$이면 두 기울기가 ${slopes(bad)}로 부호가 다르므로 버린다. $a=${ans}$이면 두 기울기가 ${slopes(ans)}로 부호가 같다.`,
        `따라서 조건을 만족시키는 정수는 $a=${ans}$ 하나뿐이므로 구하는 합은 $${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    // 이음매가 늘 맞으면 f(0) 의 값을, a 가 걸러지면 남는 a 를 해설에서 찾는다.
    const [sum, fk, auto] = readSum(
      ...(slots.map(String) as [string, string, string, string]),
    );
    return res(n(sum), [auto ? eq("f(0)", fk) : eq("a", sum)]);
  },
});

/** 경계 슬롯 «\ge k» · «<k» 를 읽는다. */
function readDomains(d1: string, d2: string) {
  const [m1, m2] = [
    /^\\ge\s*(-?\d+)$/.exec(d1.trim()),
    /^<\s*(-?\d+)$/.exec(d2.trim()),
  ];
  need(!!m1 && !!m2 && m1[1] === m2[1], "두 범위의 경계가 맞지 않는다");
  return Number(m1![1]);
}
/**
 * 거름(test)이 쓰는 빠른 판 — «(…)x…» 의 괄호 안을 a 의 일차식으로, 나머지를 a² · a · 상수항으로 읽어 수로만 계산한다.
 * 후보 수만 개에 기호 계산을 돌리면 시험이 시간을 넘는다. 검산(check)은 따로 기호 계산으로 읽는다.
 */
function quickSum(slots: readonly string[]): number {
  const [p1, d1, p2, d2] = slots;
  const k = readDomains(d1!, d2!);
  const terms = (s: string) => {
    const list = [...s.matchAll(/([+-]?)(\d*)(a\^2|a)?/g)].filter(
      (t) => t[0] !== "",
    );
    need(list.map((t) => t[0]).join("") === s, "식을 읽지 못했다");
    const out = [0, 0, 0];
    for (const [, sg, d, a] of list) {
      need(!!d || !!a, "식을 읽지 못했다");
      const v = (sg === "-" ? -1 : 1) * (d ? Number(d) : 1);
      out[a === "a^2" ? 2 : a === "a" ? 1 : 0]! += v;
    }
    return out;
  };
  const read = (p: string) => {
    const m = /^\((.+)\)x(.*)$/.exec(p.trim());
    need(!!m, "식을 읽지 못했다");
    const [k0, ma, sq] = terms(m![1]!);
    need(!sq, "기울기에 a² 가 있다");
    const [c0, c1, c2] = m![2] ? terms(m![2]) : [0, 0, 0];
    return {
      slope: (a: number) => ma! * a + k0!,
      value: (a: number) => (ma! * a + k0!) * k + c2! * a * a + c1! * a + c0!,
    };
  };
  const [f1, f2] = [read(p1!), read(p2!)];
  const ok: number[] = [];
  for (let a = -40; a <= 40; a++)
    if (f1.value(a) === f2.value(a) && f1.slope(a) * f2.slope(a) > 0)
      ok.push(a);
  need(
    ok.length > 0 && !ok.includes(-40) && !ok.includes(40),
    "정수가 유한하지 않다",
  );
  return total(ok);
}
/** 인쇄된 두 식과 경계를 읽어 정수 a 를 −40 ~ 40 에서 하나씩 넣고, 경계에서 이어지는지와 두 기울기의 부호를 본다 — [합, f(k)] */
function readSum(
  p1: string,
  d1: string,
  p2: string,
  d2: string,
): [number, number, boolean] {
  const k = readDomains(d1, d2);
  const [f1, f2] = [E(p1), E(p2)];
  const at = (f: ReturnType<typeof E>, a: number, x: number) =>
    int(put(put(f, "a", a), "x", x));
  const ok: number[] = [];
  let auto = true;
  for (let a = -40; a <= 40; a++) {
    if (at(f1, a, k) !== at(f2, a, k)) {
      auto = false;
      continue;
    }
    const [u, v] = [
      at(f1, a, k + 1) - at(f1, a, k),
      at(f2, a, k) - at(f2, a, k - 1),
    ];
    if (u * v > 0) ok.push(a);
  }
  need(
    ok.length > 0 && !ok.includes(-40) && !ok.includes(40),
    "정수가 유한하지 않다",
  );
  return [total(ok), at(f1, ok[0]!, k), auto];
}
