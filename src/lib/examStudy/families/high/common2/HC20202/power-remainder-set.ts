/**
 * HC20202 B10 — 자연수 k 에 대하여 a^k 을 m 으로 나눈 나머지 r_k 의 집합 {r_k ∣ k 는 자연수} 의 원소의 개수(응용 단답형 · 재검토 HC20202a: 판단이 «되풀이» 하나라 응용).
 * k 는 끝없이 많지만 나머지는 0 ~ m−1 뿐이라 유한집합이다. a^{k+1} = a·a^k 이므로 r_{k+1} 은 a·r_k 를 m 으로 나눈
 * 나머지이고, 한 번 같은 나머지가 나오면 그 뒤로 되풀이된다. 판단 둘: 나머지의 되풀이를 알아보는 것 · a 와 m 이 서로 나누어지는
 * 약수를 가지면 처음 몇 개가 되풀이 밖에 남거나 나머지 0 이 원소가 되는 것(되풀이의 시작을 처음 나머지로 보면 틀린다).
 */
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";

/** [a, m] */
type A = [number, number];
/** r_1, r_2, … 를 처음 되풀이가 생길 때까지 — [나머지들, 되풀이가 시작하는 차례(0 부터)] */
export function seqB10(a: number, m: number): [number[], number] {
  const out: number[] = [];
  let r = a % m;
  while (!out.includes(r)) {
    out.push(r);
    r = (r * a) % m;
  }
  return [out, out.indexOf(r)];
}

export const powerRemainderSet = spec<A>({
  key: "power-remainder-set",
  format: "단답형",
  difficulty: "응용",
  title: "거듭제곱을 나눈 나머지의 집합의 원소의 개수",
  ability: "reasoning",
  plan: "앞의 나머지에 a 를 곱해 m 으로 나눈 나머지로 다음 나머지를 구하고, 같은 나머지가 다시 나오면 그 뒤는 되풀이됨을 써서 원소를 모은다.",
  why: "k 가 끝없이 많아도 나머지가 되풀이되어 유한집합이 됨을 판단하고, 되풀이 밖에 남는 처음 나머지나 0 을 빠뜨리지 않아야 한다.",
  concepts: [1, 3],
  pre: [],
  prompt:
    "자연수 $k$에 대하여 $@^k$의 값을 $@$로 나눈 나머지를 $r_k$라 할 때, 집합 $A=\\{r_k\\mid k\\text{는 자연수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
  args: [],
  more: {
    domain: "m 은 6 ~ 24, a 는 2 ~ m − 1 · 원소는 셋 ~ 여섯",
    when: "a 를 m 으로 나눈 나머지가 1 이 아니고 원소가 셋 이상 여섯 이하.",
    branch: "되풀이가 처음부터 / 되풀이 밖에 남는 나머지가 있음",
    load: "나머지 여섯 개 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 6; m <= 24; m += 1)
        for (let a = 2; a < m; a += 1) out.push([a, m]);
      return out;
    },
    test: (a, m) => {
      const [xs] = seqB10(a, m);
      return (
        (xs.length < 3 && "원소가 적음") || (xs.length > 6 && "원소가 많음")
      );
    },
    count: 10,
    twin: (a, m) => `${a},${m}`,
    // 나머지의 집합이 같으면 같은 문항
    same: (a, m) => [
      `powrem:${m}:${[...seqB10(a, m)[0]].sort((u, v) => u - v).join(",")}`,
    ],
  },
  make(a, m) {
    const [xs, start] = seqB10(a, m);
    const next = (xs.at(-1)! * a) % m;
    const list = xs.map((r, i) => `$r_{${i + 1}}=${r}$`).join(", ");
    const tail =
      start === 0
        ? `$r_{${xs.length + 1}}=${next}=r_1$이므로 그 뒤로는 $${xs.join("$, $")}$이 되풀이된다.`
        : `$r_{${xs.length + 1}}=${next}=r_{${start + 1}}$이므로 $r_{${start + 1}}$부터 되풀이되고, ${xs
            .slice(0, start)
            .map((r) => `$${r}$`)
            .join(", ")}은 처음 한 번만 나오지만 원소이다.`;
    return {
      branch:
        start === 0 ? "되풀이가 처음부터" : "되풀이 밖에 남는 나머지가 있음",
      slots: [a, m],
      answer: `$${xs.length}$`,
      steps: [
        `$${a}^k$의 값을 $${m}$로 나눈 몫을 $q$라 하면 $${a}^k=${m}q+r_k$이고 $${a}^{k+1}=${m}\\times ${a}q+${a}r_k$이므로, $r_{k+1}$은 $${a}r_k$를 $${m}$로 나눈 나머지이다.`,
        `차례로 ${list}이고, ${tail}`,
        `따라서 $A=\\{${[...xs].sort((u, v) => u - v).join(", ")}\\}$이므로 $n(A)=${xs.length}$이다.`,
      ],
    };
  },
  check(slots) {
    const a = int(slots[0]!);
    const m = int(slots[1]!);
    need(a >= 2 && m >= 2);
    // 이 검사는 a^k 을 큰 수로 직접 구해 나눈 나머지를 모은다(앞의 나머지를 쓰지 않는다)
    const r = (k: number) => Number(BigInt(a) ** BigInt(k) % BigInt(m));
    const set = new Set<number>();
    for (let k = 1; k <= 40; k += 1) set.add(r(k));
    need(set.size >= 3);
    const xs = [...set].sort((u, v) => u - v);
    // 나머지의 집합이 같은 다른 밑(3^k 와 4^k 를 11 로 나눔 등)을 가르려고 r_1, r_2 를 이름째 박는다
    return res(set.size, ...xs, eq("r_{1}", r(1)), eq("r_{2}", r(2)));
  },
});
