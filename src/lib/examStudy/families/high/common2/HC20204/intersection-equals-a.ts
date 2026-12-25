/**
 * HC20204 A2 — A={q, a+p}, B={r, s, a²+t} 에서 A∩B=A 일 때 상수 a 의 값(응용 객관식 · 묶음 L⊂).
 *
 * 판단 둘: ① A∩B=A 는 A⊂B — A 의 두 원소가 모두 B 에 속한다. ② q 는 r, s 가 아니므로 q=a²+t 이고 a 의 후보는
 * 둘이다. 후보마다 a+p 도 B 에 속하는지 되넣어 하나를 버린다.
 * (B 의 원소의 합을 물으면 B={r, s, q} 라 어느 근을 골라도 같다 — 그래서 a 의 값을 묻는다.)
 *
 * 오답은 실제 잘못의 값만: 되넣지 않고 다른 근을 고름 · q∈B 를 보지 않고 a+p 를 B 의 다른 원소와 같게 봄 ·
 * 이항할 때 부호를 틀림 · a² 의 제곱을 빠뜨림. 이 유형이 묶음 L(문자 원소의 되넣기)에 더하는 판단은
 * «∩=A 를 ⊂ 로»이고, 그 판단 없이 «A 의 원소 하나가 B 에 든다»로 읽어 a+p 만 맞춘 답이 정답과 다르다(`drop`).
 *
 * 재검토 HC20204a(결정 8 · 붙임 1 의 16): 오답이 넷뿐이라 정답 자리가 «정답보다 작은 오답의 수»로 굳어 ① ~ ③ 에 몰렸다.
 * 실제로 나오는 잘못 하나(a²+t=q 를 a²=q+t 로 이항)를 더해, 그 값이 서는 문항은 다섯 가운데 넷을 골라 자리를 옮긴다.
 * 정답보다 작은 잘못이 셋 이상인 조건은 a²−4=5 뿐이라(답 3) 그 둘을 넣어 ④ 에 두고, 나머지는 하던 대로 둔다. ⑤ 에 설 조건은
 * 이 범위에 없다. 열 문항과 정답 자리(정답보다 작은 오답의 수 — 적지 않으면 조건의 해시)를 `each` 에 적는다.
 */
import { eq, int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type HighCase, type Wrong } from "../../spec";
import { loose, roster, signed, span, uniq, within } from "./sets";

const KEY = "intersection-equals-a";
/** [q, p, r, s, t] — A={q, a+p}, B={r, s, a²+t} */
type Args = [
  q: number,
  p: number,
  r: number,
  s: number,
  t: number,
  at?: number,
];
const A_ = (args: Args, a: number) => uniq([args[0], a + args[1]]);
const B_ = (args: Args, a: number) => uniq([args[2], args[3], a * a + args[4]]);
const WIDE = span(-12, 12);
const valid = (args: Args) =>
  WIDE.filter((a) => within(A_(args, a), B_(args, a)));
/** 흔한 잘못마다 [a 의 값, 까닭, 다시 센 값] */
function slips(args: Args) {
  const [q, p, r, s, t] = args;
  const a0 = valid(args)[0]!;
  const m = a0 + p; // a+p 가 같아지는 B 의 원소
  const n = m === r ? s : r; // 남은 B 의 원소
  return [
    {
      v: -a0,
      why: `$a^2${signed(t)}=${q}$의 두 근 가운데 $a=${-a0}$를 되넣지 않고 골랐다.`,
      again: WIDE.find((a) => a * a + t === q && a !== a0),
    },
    {
      v: n - p,
      why: `$${q}\\in B$를 보지 않고 $a${signed(p)}=${n}$으로만 $a$를 정했다.`,
      again: WIDE.find((a) => a + p === n),
    },
    {
      v: m + p,
      why: `$a${signed(p)}=${m}$에서 이항할 때 부호를 틀려 $a=${m}${signed(p)}$로 계산했다.`,
      again: m + p,
    },
    {
      v: q - t,
      why: `$a^2${signed(t)}=${q}$에서 제곱을 빠뜨리고 $a=${q}${signed(-t)}$로 계산했다.`,
      again: q - t,
    },
  ];
}
/** 더 고를 수 있는 잘못: a²+t=q 를 a²=q+t 로 옮겨 정답과 같은 부호의 근을 고름(근이 정수일 때만) */
function extra(args: Args) {
  const [q, , , , t] = args;
  const a0 = valid(args)[0]!;
  const k = Math.round(Math.sqrt(Math.max(0, q + t)));
  if (q + t <= 0 || k * k !== q + t || k > 15) return [];
  const v = Math.sign(a0) * k;
  return [
    {
      v,
      why: `$a^2${signed(t)}=${q}$에서 이항할 때 부호를 틀려 $a^2=${q + t}$로 놓고 $a=${v}$를 골랐다.`,
      again: Math.sign(a0) * Math.sqrt(q + t),
    },
  ];
}
const distinct = (args: Args) => {
  const seen = new Set([valid(args)[0]!]);
  return slips(args).filter((x) => !seen.has(x.v) && seen.add(x.v));
};

function check(slots: readonly string[]) {
  const [q, p, r, s, t] = slots.map(int) as [
    number,
    number,
    number,
    number,
    number,
  ];
  need(q !== r && q !== s && r !== s);
  // 다른 길: q∈B 이고 q 는 r, s 가 아니므로 q=a²+t. 두 근마다 a+p 가 r, s 가운데 하나인지 본다.
  const k = Math.round(Math.sqrt(Math.max(0, q - t)));
  need(q - t > 0 && k * k === q - t, "근이 정수가 아닙니다.");
  const ok = [-k, k].filter((a) => a + p === r || a + p === s);
  need(ok.length === 1, "되넣어 남는 a 가 하나가 아닙니다.");
  return res(ok[0]!, [eq("a", -k), eq("a", k), q - t]);
}

export const intersectionEqualsA = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "교집합이 한 집합과 같을 조건으로 문자 구하기",
  ability: "reasoning",
  plan: "A∩B=A 를 A⊂B 로 바꾸고, q=a²+t 의 두 근을 되넣어 a+p 도 B 에 속하는 것만 남긴다.",
  why: "A∩B=A 를 A⊂B 로 바꾸어 읽고, q 가 B 에 속하는 조건으로 구한 a 의 두 후보를 되넣어 a+p 도 B 에 속하는지 확인해야 한다.",
  concepts: [4],
  pre: [],
  bundle: "L⊂",
  signed: true,
  prompt:
    "두 집합 $A=\\{@, a+@\\}$, $B=\\{@, @, a^2+@\\}$에 대하여 $A\\cap B=A$일 때, 상수 $a$의 값은?",
  args: [],
  more: {
    domain:
      "q, r, s 는 1 ~ 12(서로 다름 · r < s), p 는 −6 ~ 6(0 이 아님), t 는 −8 ~ 8(0 이 아님), a²=q−t 의 근은 정수",
    when: "q 는 r, s 가 아니어서 q=a²+t 이다. 두 근 가운데 a+p 가 r 또는 s 인 것이 꼭 하나이고, 답에서 같은 원소를 두 번 쓰지 않는다. 오답 넷이 서로 다르고 답과 다르다.",
    branch: "답이 양수 / 음수",
    load: "a 의 후보 둘, 서로 다른 오답 넷",
    each: (): Args[] => [
      [10, 6, 7, 8, 6],
      [5, 5, 2, 4, -4],
      [10, 4, 6, 9, 6],
      [8, 4, 1, 6, -1],
      [5, 5, 1, 8, -4, 3],
      [5, 6, 3, 4, 1],
      [7, 6, 2, 9, -2],
      [12, 5, 3, 6, 8],
      [5, -2, 1, 4, -4, 3],
      [10, 6, 4, 7, 6, 1],
    ],
    test: (...args) => {
      const [q, p, r, s, t] = args;
      if (q === r || q === s) return "q 가 r 또는 s";
      if (!(q - t > 0 && Number.isInteger(Math.sqrt(q - t))))
        return "근이 정수가 아니다";
      const right = valid(args);
      if (right.length !== 1) return "답이 되는 a 가 하나가 아니다";
      const a0 = right[0]!;
      if (a0 + p === q) return "같은 원소를 두 번 쓴다";
      if (a0 + p !== r && a0 + p !== s) return "a+p 가 r, s 가 아니다";
      if (distinct(args).length < 4) return "서로 다른 오답이 넷이 안 된다";
      if (slips(args).some((x) => Math.abs(x.v) > 15)) return "오답이 크다";
      return loose(build(...args), (sl) => check(sl));
    },
    count: 10,
    twin: (...args) => `${args.slice(0, 5).join(",")}`,
    same: (...args) => {
      const [q, p, r, s, t] = args;
      const a0 = valid(args)[0]!;
      return [
        `Lsub:${q - t}|${q},${r},${s}|${a0 + p === r ? "r" : "s"}|${Math.sign(a0)}`,
      ];
    },
    drop: (...args) => `$${slips(args)[1]!.v}$`,
    audit: (...args) => {
      // 다른 길: 두 근을 되넣는 검산의 값과 같다.
      try {
        if (check(args.map(String)).answer !== valid(args)[0])
          return "정답을 다른 길로 센 값과 다르다";
      } catch {
        return "다른 길로 셀 수 없다";
      }
      for (const x of [...slips(args), ...extra(args)])
        if (x.again !== x.v)
          return `오답 설명대로 다시 센 값이 보기와 다르다: ${x.why}`;
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

function build(...args: Args): HighCase {
  const [q, p, r, s, t] = args;
  const a0 = valid(args)[0]!;
  const k = Math.abs(a0);
  const seen = new Set([a0, ...distinct(args).map((x) => x.v)]);
  const wrong: Wrong[] = [
    ...distinct(args),
    ...extra(args).filter((x) => !seen.has(x.v)),
  ].map((x) => [x.v, x.why]);
  const say = (a: number) => {
    const A = A_(args, a);
    const B = B_(args, a);
    return `$a=${a}$이면 $A=${roster(A)}$, $B=${roster(B)}$이므로 ${
      within(A, B)
        ? "$A$의 원소가 모두 $B$에 속한다"
        : `$${a + p}$가 $B$에 속하지 않는다`
    }`;
  };
  return aim(
    {
      branch: a0 > 0 ? "답이 양수" : "답이 음수",
      slots: [q, p, r, s, t],
      answer: `$${a0}$`,
      steps: [
        `$A\\cap B=A$이면 $A$의 모든 원소가 $B$에 속하므로 $A\\subset B$이다.`,
        `$${q}\\in B$이고 $${q}$는 $${r}$도 $${s}$도 아니므로 $a^2${signed(t)}=${q}$, 곧 $a^2=${k * k}$이다. 따라서 $a=${-k}$ 또는 $a=${k}$이다.`,
        `두 값을 되넣어 $a${signed(p)}\\in B$인지 확인한다. ${[-k, k].map(say).join(". ")}.`,
        `따라서 $a=${a0}$이다.`,
      ],
      wrong,
    },
    args[5] ?? seat(args.slice(0, 5)),
  );
}
