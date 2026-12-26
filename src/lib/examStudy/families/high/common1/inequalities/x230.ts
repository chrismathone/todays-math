/**
 * HC10230 연립이차부등식 — 늘린 판 x1 (2026-12-26, 총괄 msg_7fe050ace1b0).
 *
 * 공개한 서른 유형(`i30.ts`)은 고치지 않는다. 공개한 유형마다 공개한 다섯 조건의 수를 조금 옮긴 조건을 골라
 * `<키>~2` 로 늘린다(`../xwide.ts` — HC10228 확장 판과 같은 고르는 법). 늘릴 수와 까닭은 `COUNT` 에 적는다.
 */
import { remark } from "../../more";
import type { HighCase, HighExpansion } from "../../spec";
import { capped, cellCounts, retext, wideTable } from "../xwide";
import type { Rel } from "./kit";
import { inequalityLessons } from ".";

const LESSON = inequalityLessons.find((l) => l.lesson === "HC10230")!;

/**
 * 유형마다 고를 수 있는 수(`expansion-dump.ts HC10230 --probe`, 2026-12-26). 까닭은 모두 같다 — 공개한 다섯 조건을
 * ±1~5 옮긴 3,000개 가운데 검산(성립 조건 · 보기 · 열쇠)을 지나고 공개 문항 · 서로와 같은 판단이 아닌 것이 이만큼뿐이다.
 * 0 인 유형(절댓값 · 둔각삼각형 · 로켓 · 두 공 · 액자)은 조건이 거의 하나로 정해져 옮기면 성립하지 않거나 같은 문항이 된다.
 */
const CAP: Record<string, number> = {
  "chain-quadratic-integer-sum": 3,
  "absolute-quadratic-integer-count": 0,
  "product-and-squares-integer-count": 1,
  "obtuse-triangle-sides-reason": 0,
  "moving-interval-covers-system": 2,
  "rocket-height-band-time": 0,
  "wire-two-squares-reason": 4,
  "two-balls-above-and-higher": 0,
  "picture-frame-width-range": 0,
  // 운영 길(얼린 앞 차시의 열쇠 뒤)에서 다시 잰 것
  // 독립 검토(HC10230x · 2026-12-26)에서 남은 문항이 없는 유형 — 이차부등식까지 공개 문항과 같음 · 정답지 한 쪽을 넘음
  "price-revenue-sales-band": 0,
  "letter-lead-integer-count-reason": 0,
  // 독립 검토 뒤 못 박은 조건 수(x1FinalArgs.json)
  "meet-and-cover-coefficients": 2,
  "both-equations-real-roots-reason": 2,
  "wall-fence-reason": 1,
  "single-point-letter-reason": 1,
};

/** 칸마다 일곱(4 · 3)을 늘리되, 고를 수 있는 수에서 멈춘다. */
const COUNT: Record<string, number> = capped(cellCounts(LESSON, 4, 3), CAP);

/**
 * «두 이차방정식이 모두 실근»: 첫째 판별식의 범위 k ≤ 작은 근 또는 k ≥ 큰 근과 둘째의 닫힌 범위가 끝점에서만 닿으면 공통부분이
 * 한 점뿐이다 — «값의 범위를 구하시오»에 답이 한 값이 된다(표본 읽기에서 둘). 공개 판처럼 길이가 있는 범위가 남는 조건만 쓴다.
 */
type Qd = readonly [k: number, p: number, q: number, rel: Rel];

/** 채점 줄 `at` 의 «허용 다른 풀이» 뒤에 한 문장을 덧붙인다 */
function addAlternative(item: HighCase, at: number, text: string): HighCase {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  return remark(item, at, 2, `${line[2]} ${text}`);
}

/** given-solution-parameter 기준 2 의 다른 풀이 — 첫째 부등식의 해 가운데 주어진 해 밖의 쪽에서 (x-a) 의 부호 */
function givenAlt(
  Fq: Qd,
  r: number,
  rel2: Rel,
  side: "left" | "right",
): string {
  const [, p, q, relF] = Fq;
  const le = relF === "<" ? "<" : "\\le ";
  const xr = r === 0 ? "x" : `x${r > 0 ? "-" : "+"}${Math.abs(r)}`;
  const strict2 = rel2 === ">" || rel2 === "<";
  const left = side === "left";
  const part = left ? `${r}<x${le}${q}` : `${p}${le}x<${r}`;
  const need = left ? (strict2 ? "\\le " : "<") : strict2 ? "\\ge " : ">";
  return `$${part}$인 모든 $x$가 둘째 부등식을 만족시키지 않아야 하고 이때 $${xr}${left ? ">" : "<"}0$이므로, $x-a${need}0$이어야 함을 보여도 된다.`;
}

export function onlyPoints(
  r1: number,
  r2: number,
  _m: number,
  p: number,
  q: number,
): string | false {
  const [lo, hi] = [Math.min(r1, r2), Math.max(r1, r2)];
  const [a, b] = [Math.min(p, q), Math.max(p, q)];
  const left = a < Math.min(b, lo);
  const right = Math.max(a, hi) < b;
  return left || right ? false : "공통부분이 점뿐";
}

export const x230: HighExpansion = {
  lesson: "HC10230",
  same: {},
  extra: [],
  more: wideTable(LESSON, {
    salt: 2300,
    count: COUNT,
    test: { "both-equations-real-roots-reason": onlyPoints as never },
    // 독립 검토(HC10230x · 2026-12-26 «생성기의 글» 1~4). 늘린 판에서만 고친다 — 공개한 판의 글은 그대로.
    patch: {
      // 4. 7 ⑤: «양 끝의 정수를 한 번씩 더 세어»는 식(차 + 2)과 맞지 않는다.
      "two-quadratic-integer-count": ((item: HighCase) =>
        retext(item, (t) =>
          t.replace(
            "양 끝의 정수를 한 번씩 더 세어",
            "양 끝의 수의 차에 $1$이 아니라 $2$를 더해",
          ),
        )) as never,
      // 3. 76: «빠지는 정수가 $2$의 $1$개이려면» → «$2$ 하나뿐이려면»
      "removed-integers-letter-sum": ((item: HighCase) =>
        retext(item, (t) =>
          t.replace(
            /빠지는 정수가 (\$[^$]+\$)의 \$1\$개이려면/g,
            "빠지는 정수가 $1 하나뿐이려면",
          ),
        )) as never,
      // 2. 42~45 기준 2: 경우를 나누지 않는 바른 풀이 — 남는 쪽의 범위에서 (x-r) 의 부호가 정해지므로 (x-a) 의 부호만 본다.
      "given-solution-parameter-reason": ((
        item: HighCase,
        Fq: Qd,
        r: number,
        rel2: Rel,
        side: "left" | "right",
      ) => addAlternative(item, 2, givenAlt(Fq, r, rel2, side))) as never,
      // 1. 80~83 기준 3: 둘째 부등호가 ≤ 일 때만 — x=a 가 늘 둘째 부등식을 만족시키므로 a=0 을 함께 없앤다.
      "scaled-roots-no-solution-reason": ((
        item: HighCase,
        _Fq: Qd,
        _m: number,
        rel2: Rel,
      ) =>
        // 원래의 다른 풀이(«$a=0$을 넣으면 … 들어감을 보여도 된다»)는 만점 줄을 되풀이한 것이고, 덧붙이면 별책이 한 쪽을
        // 넘는다(228.2 → 233.3mm) — 그 자리를 검토의 풀이로 바꾸고 글을 줄였다.
        rel2 === "\\le"
          ? remark(
              item,
              3,
              2,
              "$x=a$는 늘 둘째 부등식을 만족시키므로 $a$가 첫째 부등식의 해에 들지 않아야 함을 보여 $a=0$까지 함께 없앤 풀이도 만점이다.",
            )
          : item) as never,
    },
  }),
};
