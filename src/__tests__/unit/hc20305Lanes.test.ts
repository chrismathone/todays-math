/**
 * HC20305 재검토(fix305a)의 쏠림 지키기 — 갈래 상한은 `count` 의 절반이라, 고른 문항이 `count` 보다 적으면 한 갈래가
 * 절반을 넘을 수 있다. 실제로 고른 문항으로 다시 센다.
 * - 합성의 치역(유형 20 · 21): 범위(치역)의 양 끝만 넣어 맞는 문항이 절반을 넘지 않는다. 유형 21 은 바깥 함수의
 *   꼭짓점의 값이 답인 문항이 넷 이상이다.
 * - 구간별 합성 방정식: 해가 둘인 문항이 절반이다(해가 하나뿐이면 한 갈래를 찾고 멈춰도 맞는다).
 * - f(f(x))=x: «f(x)=x 의 근만» 으로 맞는 문항 · 판별식을 보지 않아도 맞는 문항이 저마다 절반을 넘지 않는다.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { highLessonFamilies } from "@/lib/examStudy/families/high/course";

type Spec = {
  key: string;
  args: unknown[][];
  make: (...a: unknown[]) => { branch: string };
};
let built: Spec[] = [];
const specs = () => built;
const build = () =>
  highLessonFamilies("공통수학2", "HC20305").map(
    (f) => (f as unknown as { high: { spec: Spec } }).high.spec,
  );
const branches = (key: string) => {
  const s = specs().find((x) => x.key === key);
  if (!s) throw Error(`없는 유형 ${key}`);
  return s.args.map((a) => s.make(...a).branch);
};
const count = (list: string[], b: string) => list.filter((x) => x === b).length;

describe("HC20305 갈래 쏠림", () => {
  // 차시 하나를 다 만든다(유형 23) — 시험 하나의 시간 상한과 따로 둔다
  beforeAll(() => {
    built = build();
  }, 120_000);
  it("유형 20: 범위의 양 끝만 넣어 맞는 문항이 절반 이하", () => {
    const b = branches("inner-linear-compose-minmax");
    expect(count(b, "범위의 끝 값이 답") * 2).toBeLessThanOrEqual(b.length);
  });
  it("유형 21: 치역의 양 끝만 넣어 맞는 문항이 절반 이하 · 꼭짓점의 값이 답인 문항이 넷 이상", () => {
    const b = branches("inner-quadratic-compose-minmax");
    expect(count(b, "치역의 끝 값이 답") * 2).toBeLessThanOrEqual(b.length);
    expect(count(b, "g 의 꼭짓점의 값이 답")).toBeGreaterThanOrEqual(4);
  });
  it("구간별 합성 방정식: 해가 둘인 문항이 절반", () => {
    const b = branches("piecewise-compose-equation");
    expect(count(b, "해가 둘") * 2).toBeGreaterThanOrEqual(b.length - 1);
    expect(count(b, "해가 하나") * 2).toBeGreaterThanOrEqual(b.length - 1);
  });
  it("f(f(x))=x: 두 갈래가 저마다 절반 이하(여덟이 안 되면 고른 데까지 — 채우지 않는다)", () => {
    const b = branches("fof-equals-x-real-roots");
    expect(b.length).toBeGreaterThan(0);
    for (const x of new Set(b))
      expect(count(b, x) * 2).toBeLessThanOrEqual(b.length);
  });
});
