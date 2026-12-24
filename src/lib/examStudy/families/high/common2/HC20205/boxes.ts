/**
 * HC20205 의 <보기> 객관식(ㄱ · ㄴ · ㄷ)의 보기와 오답 설명. `common1/kit` 의 `boxed` 와 같은 보기 일곱 가지를 쓰되
 * (fix205a 3 · 5) 두 가지가 다르다.
 * - 오답 설명에는 그 번호가 되는 데 필요한 잘못을 **모두** 적는다(처음 하나만이 아니라). `flips` 로 설명의 잘못을 정답에
 *   적용하면 그 보기가 되는지 만드는 곳에서 시험한다.
 * - 지름길(집합 하나를 전체집합이나 공집합으로 놓기)의 경우마다, 지면에 나가는 앞의 오답 넷 가운데 그 경우에도 지워지지
 *   않는 것이 하나 이상 남도록 오답의 차례를 고른다. 못 고르면 `covered` 가 거짓이다.
 * 아무것도 부르지 않는다.
 */
const L = ["ㄱ", "ㄴ", "ㄷ"];
const ALL = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];

export type Boxes = {
  answer: string;
  wrong: [string, string][];
  /** 오답마다 설명이 뒤집는 보기의 차례 */
  flips: number[][];
  /** 지름길의 경우마다 앞의 오답 넷 가운데 하나 이상이 남는가 */
  covered: boolean;
};

/**
 * @param ok 보기마다 항상 옳은가
 * @param why 보기마다 그것을 거꾸로 판단한 잘못의 글(한 문장)
 * @param cases 지름길의 경우마다 «그 경우에 보기가 참인가» — 거짓인 보기가 든 번호는 그 경우에 지워진다
 */
export function boxes(
  ok: readonly boolean[],
  why: readonly string[],
  cases: readonly (readonly boolean[])[] = [],
): Boxes {
  const answer = L.filter((_, i) => ok[i]).join(", ");
  if (!answer) throw Error("옳은 것이 없습니다.");
  const left = (s: readonly number[]) =>
    cases.filter((c) => s.every((i) => c[i])).length;
  const rows = ALL.filter((s) => s.map((i) => L[i]).join(", ") !== answer)
    .map((s, at) => ({
      s,
      at,
      flips: [0, 1, 2].filter((i) => s.includes(i) !== ok[i]),
    }))
    // 지름길로 지워지지 않는 오답을 앞에 — 같으면 본디 차례
    .sort((x, y) => left(y.s) - left(x.s) || x.at - y.at);
  const head = rows.slice(0, 4);
  const covered = cases.every((c) =>
    head.some(({ s }) => s.every((i) => c[i])),
  );
  return {
    answer,
    wrong: rows.map(({ s, flips }) => [
      s.map((i) => L[i]).join(", "),
      flips.map((i) => why[i]).join(" "),
    ]),
    flips: rows.map(({ flips }) => flips),
    covered,
  };
}

/** 설명의 잘못(flips)을 정답에 적용한 결과가 그 오답의 글과 같은가 */
export function flipsHold(ok: readonly boolean[], b: Boxes) {
  return b.wrong.every(([w], n) => {
    const got = L.filter((_, i) =>
      b.flips[n].includes(i) ? !ok[i] : ok[i],
    ).join(", ");
    return got === w;
  });
}
