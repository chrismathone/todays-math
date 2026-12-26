/**
 * HC20203 T4 — A={x ∣ x²−2ax+a²−r² ≤ 0}, B={x ∣ x²+bx+c < 0}, C={x ∣ x²+dx+e ≤ 0} 일 때 C⊂A⊂B 인 정수 a 의 개수
 * (심화상 단답형 · 묶음 I). A 는 a 를 가운데로 하는 폭 2r 의 닫힌 구간이고, 안쪽 C⊂A 는 a 를 C 의 두 끝 쪽에서
 * 묶고 바깥쪽 A⊂B 는 B 의 두 끝 쪽에서 묶는다 — 양쪽 조건이 한 끝씩 범위를 정하고, 끝의 등호가 둘이 다르다.
 *
 * M4 와 가른다: M4 는 포함이 한쪽(A⊂B)뿐이다. 여기서는 안팎의 두 포함이 함께 a 를 묶어 어느 조건이 어느 끝을
 * 정하는지를 견주어야 한다.
 * 같은 문항: r · B · C 의 끝이 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { QUAD_INEQ } from "./pre";
import { signed, span } from "./sets";

/** [r, α, β, γ, δ] — B=(α, β), C=[γ, δ] */
type A = [number, number, number, number, number];
export function partsT4(r: number, al: number, be: number, ga: number, de: number) {
  // C⊂A: a−r ≤ γ, δ ≤ a+r → δ−r ≤ a ≤ γ+r / A⊂B: α < a−r, a+r < β → α+r < a < β−r
  const inner = span(-60, 60).filter((a) => a >= de - r && a <= ga + r);
  const outer = span(-60, 60).filter((a) => a > al + r && a < be - r);
  const ok = inner.filter((a) => outer.includes(a));
  return { inner, outer, ok };
}
/**
 * 겹침 열쇠 — 반지름 · C 의 폭 · 두 틈(γ−α, β−δ)을 크기 차례로. 평행이동과 좌우 뒤집기(x → c−x)로 같아지는 문항이
 * 하나가 된다. 틈이 커서 B 의 그 끝이 a 의 범위를 정하지 않으면(틈 + 폭 > 2r) 틈을 «넉넉함» 하나로 둔다 — B 의 끝만
 * 바꾼 문항도 하나가 된다.
 */
export function shapeT4(r: number, al: number, be: number, ga: number, de: number) {
  const w = de - ga;
  const gap = (g: number) => (g + w > 2 * r ? "넉넉" : `${g}`);
  return `${r}:${w}:${[gap(ga - al), gap(be - de)].sort().join(",")}`;
}
const quad =(p: number, q: number) => `x^2${p + q === 0 ? "" : `${signed(-(p + q)).replace(/^([+-])1$/, "$1")}x`}${signed(p * q)}`;

export const twoSidedInterval = spec<A>({
  key: "two-sided-interval",
  format: "단답형",
  difficulty: "심화상",
  title: "안팎 두 포함이 함께 정하는 a 의 범위",
  ability: "reasoning",
  plan: "세 부등식을 구간으로 바꾸고, C⊂A 와 A⊂B 에서 a 의 범위를 각각 구한 뒤, 끝의 등호를 가려 두 범위의 공통부분을 센다.",
  why: "A 가 a 를 가운데로 하는 구간이라는 해석, 안쪽 포함과 바깥쪽 포함이 서로 다른 끝을 정하는 판단, 등호가 둘이 다른 판단이 얽힌다.",
  concepts: [1, 5, 8],
  pre: [QUAD_INEQ],
  bundle: "I",
  signed: true,
  prompt:
    "세 집합 $A=\\{x\\mid x^2-2ax+a^2-@\\le 0\\}$, $B=\\{x\\mid x^2+@x+@<0\\}$, $C=\\{x\\mid x^2+@x+@\\le 0\\}$에 대하여 $C\\subset A\\subset B$가 되도록 하는 정수 $a$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "r 은 2 ~ 4, B 의 끝은 −6 ~ 9, C 의 끝은 B 안",
    when: "안쪽 포함과 바깥쪽 포함이 저마다 한 끝을 정한다. 한쪽 포함만 본 풀이 · 등호를 둘 다 같게 본 풀이가 다른 개수. 개수는 2 ~ 6.",
    branch: "아래 끝은 C, 위 끝은 B / 아래 끝은 B, 위 끝은 C",
    load: "정수 a 120 개를 넣어 봄",
    each: () => {
      const out: A[] = [];
      for (let r = 2; r <= 4; r += 1)
        for (let al = -6; al <= 9; al += 1)
          for (let be = al + 2 * r + 2; be <= 9; be += 1)
            for (let ga = al + 1; ga < be; ga += 1) for (let de = ga + 1; de < be && de - ga <= 2 * r; de += 1) out.push([r, al, be, ga, de]);
      return out;
    },
    test: (r, al, be, ga, de) => {
      if ([al * be, ga * de].includes(0) || al + be === 0 || ga + de === 0) return "계수가 0";
      const p = partsT4(r, al, be, ga, de);
      const n = p.ok.length;
      if (n < 2 || n > 6) return "개수";
      const lo = Math.min(...p.ok);
      const hi = Math.max(...p.ok);
      // 두 끝을 정하는 조건이 서로 달라야 한다
      const loC = lo === de - r && al + r < de - r;
      const hiC = hi === ga + r && be - r > ga + r;
      const loB = lo === al + r + 1 && al + r >= de - r;
      const hiB = hi === be - r - 1 && be - r <= ga + r;
      if (!((loC && hiB) || (loB && hiC))) return "한 포함이 두 끝을 다 정함";
      if (p.inner.length === n || p.outer.length === n) return "한쪽 포함만 보아도 같음";
      // 바깥쪽 포함에도 등호를 넣은 풀이
      const loose = p.inner.filter((a) => a >= al + r && a <= be - r).length;
      if (loose === n) return "등호를 넣어도 같음";
      return false;
    },
    count: 10,
    twin: (r, al, be, ga, de) => shapeT4(r, al, be, ga, de),
    same: (r, al, be, ga, de) => [`I:two-sided:${shapeT4(r, al, be, ga, de)}`],
    // 바탕 판단(A 의 끝이 B 에 든다)만 — 안쪽 포함 C⊂A 를 뺀 수
    drop: (r, al, be, ga, de) => partsT4(r, al, be, ga, de).outer.length,
  },
  make(r, al, be, ga, de) {
    const p = partsT4(r, al, be, ga, de);
    const lo = Math.min(...p.ok);
    const loC = lo === de - r && al + r < de - r;
    return {
      branch: loC ? "아래 끝은 C, 위 끝은 B" : "아래 끝은 B, 위 끝은 C",
      slots: [r * r, -(al + be), al * be, -(ga + de), ga * de],
      answer: `$${p.ok.length}$`,
      steps: [
        `$x^2-2ax+a^2-${r * r}\\le 0$에서 $(x-a)^2\\le ${r * r}$이므로 $A=\\{x\\mid a-${r}\\le x\\le a+${r}\\}$이다.`,
        `$${quad(al, be)}<0$에서 $B=\\{x\\mid ${al}<x<${be}\\}$이고, $${quad(ga, de)}\\le 0$에서 $C=\\{x\\mid ${ga}\\le x\\le ${de}\\}$이다.`,
        `$C\\subset A$이려면 $a-${r}\\le ${ga}$이고 $${de}\\le a+${r}$이므로 $${de - r}\\le a\\le ${ga + r}$이다. $A$의 끝은 $C$의 끝과 같아도 된다.`,
        `$A\\subset B$이려면 $A$의 끝은 $A$에 들고 $B$의 끝은 $B$에 들지 않으므로 $${al}<a-${r}$이고 $a+${r}<${be}$이어야 한다. 곧 $${al + r}<a<${be - r}$이다.`,
        `두 범위를 함께 만족시키는 정수 $a$는 $${p.ok.join(", ")}$의 $${p.ok.length}$개이다.`,
      ],
    };
  },
  check(slots) {
    const [rr, b, c, d, e] = slots.map(int);
    const r = Math.round(Math.sqrt(rr));
    need(r * r === rr && r > 0);
    // 두 이차식의 근을 정수로 구한다(아니면 버린다)
    const roots = (p: number, q: number) => {
      const disc = p * p - 4 * q;
      const s = Math.round(Math.sqrt(Math.max(disc, 0)));
      need(disc > 0 && s * s === disc);
      return [(-p - s) / 2, (-p + s) / 2];
    };
    const [al, be] = roots(b, c);
    const [ga, de] = roots(d, e);
    // 정수 a 마다 두 포함을 끝으로 직접 본다
    const ok = span(-80, 80).filter((a) => a - r <= ga && de <= a + r && al < a - r && a + r < be);
    return res(ok.length, [rr], [al, be, ga, de], [de - r, ga + r, al + r, be - r], [...ok, ok.length]);
  },
});
