import { range, int, res } from "../../check";
import { spec } from "../../spec";

type Row = [u: number, v: number, w: number, k: number];
const rows: Row[] = [
  [7, 3, 5, 0],
  [4, 7, 3, 1],
  [9, 2, 4, 0],
  [6, 5, 4, 2],
];

export const contraConstant = spec<Row>({
  key: "contra-constant",
  title: "대우로 구하는 상수와 두 부등식의 경계",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-10-c1"],
  plan: "대우의 가정부터 세워 특정 수를 대입하거나 양쪽 상한을 함께 이루는 수를 찾는다.",
  why: "등식을 이루는 두 경우 또는 경계와 반례를 함께 확인해야 한다.",
  prompt: [
    "실수 $x$에 대한 다음 명제가 참이 되도록 하는 실수 $a$의 값을 모두 구하시오.\n“$|@x-a|\\ne @$이면 $x\\ne @$이다.”",
    "정수 $x$, $y$에 대한 다음 명제가 참이 되도록 하는 정수 $a$의 최솟값을 구하시오.\n“$@x+@y>a$이면 $x>@$ 또는 $y>@$이다.”",
    "정수 $x$, $y$에 대한 다음 명제가 참이 되도록 하는 정수 $a$의 최솟값을 구하시오.\n“$@x+@y\\ge a$이면 $x>@$ 또는 $y>@$이다.”",
  ],
  args: [],
  more: {
    domain: "일차식 계수 또는 정수 경계는 2 이상 9 이하",
    when: "한쪽 해만 쓰거나 등호를 누락하면 결과가 달라진다.",
    branch: "한 점의 등식 / 동시에 달성되는 경계",
    load: "두 일차방정식 또는 상한 계산",
    count: 4,
    each: () => rows,
    test(u, v, w, k) {
      if (!k) {
        const low = u * w - v,
          high = u * w + v;
        return 0 < low &&
          low < high &&
          ![u, v, w].includes(low) &&
          ![u, v, w].includes(high)
          ? false
          : "절댓값의 두 해";
      }
      const d = u / 2,
        cap = u * v + d * w,
        ans = cap + k - 1;
      return [
        u,
        d,
        v,
        w,
        u * v - w * d,
        cap + 2 - k,
        ...[u, d, u + d].flatMap((loss) => [cap - loss, cap - loss + 1]),
        Math.max(u * v, d * w),
        v + w,
      ].includes(ans)
        ? "한 갈래 또는 등호"
        : false;
    },
    twin: (u, v, w) => [u, v, w].join("/"),
    same: (u, v, w, k) => [
      k ? "edge:" + [u * v, w].join(":") : "point:" + [u * w, v].join(":"),
    ],
  },
  make(u, v, w, k) {
    const h = u * w,
      d = u / 2,
      cap = u * v + d * w,
      ans = cap + k - 1;
    return {
      branch: k ? "경계를 함께 달성" : "한 점의 대입",
      form: k,
      slots: k ? [u, d, v, w] : [u, v, w],
      answer: k ? `$${ans}$` : `$${h - v}, ${h + v}$`,
      steps: k
        ? [
            `대우는 ‘$x\\le ${v}$이고 $y\\le ${w}$이면 $${u}x+${d}y${k === 1 ? "\\le" : "<"} a$이다.’이다.`,
            `가정이 참이면 $${u}x+${d}y\\le ${u}\\times ${v}+${d}\\times ${w}=${cap}$이고 $x=${v}$, $y=${w}$일 때 이 값이 된다.`,
            `따라서 $${cap}${k === 1 ? "\\le" : "<"} a$일 때에만 대우와 원래 명제가 참이다. 정수 $a$의 최솟값은 $${k === 1 ? ans : cap + "+1=" + ans}$이다.`,
          ]
        : [
            `대우는 ‘$x=${w}$이면 $|${u}x-a|=${v}$이다.’이다.`,
            `대우와 원래 명제는 참과 거짓이 같으므로 $|${u}\\times ${w}-a|=${v}$, 즉 $|${h}-a|=${v}$이면 된다.`,
            `$${h}-a=${v}$ 또는 $${h}-a=-${v}$에서 $a=${h - v}$ 또는 $a=${h + v}$이다.`,
            `두 값 모두 $x=${w}$일 때 대우의 결론을 만족하므로 답은 $${h - v}$와 $${h + v}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [u, v, w, z] = slots.map(int);
    if (form) {
      let cap = -Infinity;
      for (const x of range(-2, w))
        for (const y of range(-2, z)) cap = Math.max(cap, u * x + v * y);
      return res(form === 1 ? cap : cap + 1);
    }
    const hits = range(-120, 120).filter((a) => {
      const x1 = (a + v) / u,
        x2 = (a - v) / u;
      return x1 === w || x2 === w;
    });
    return res(`$${hits.join(", ")}$`);
  },
});
