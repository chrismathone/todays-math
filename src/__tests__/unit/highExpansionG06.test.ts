// @vitest-environment node
/** HC10206 이차방정식의 확장 판(`common1/equations/x06*.ts`) — 차시에서 따로 지킬 것(`highExpansionLesson.ts`). */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import {
  E,
  coef,
  degree,
  minus,
  q,
  val,
} from "@/lib/examStudy/families/high/check";
import { lessonChecks } from "./highExpansionLesson";

lessonChecks(
  "HC10206",
  {
    "기본 객관식": 20,
    "기본 단답형": 20,
    "기본 서술형": 20,
    "응용 객관식": 19,
    "응용 단답형": 26,
    "응용 서술형": 18,
    "심화하 객관식": 13,
    "심화하 단답형": 18,
    "심화하 서술형": 22,
    "심화중 객관식": 11,
    "심화중 단답형": 20,
    "심화중 서술형": 15,
    "심화상 객관식": 10,
    "심화상 단답형": 15,
    "심화상 서술형": 20,
  },
  {
    // «두 근의 차는 2k+1의 절댓값»처럼 중학교의 절댓값을 말로 쓰는 것은 둔다. 기호 |…|가 든 식을 막는다.
    name: "판별식 · 근과 계수의 관계 · 절댓값 기호가 든 방정식",
    pattern: /판별식|근과 계수|\$[^$]*\|[^$]*\$|\\left\||\\lvert/,
  },
  20,
);

/**
 * 발문의 «수 계수 x의 이차방정식»을 x를 옮기고(x+h) · 부호를 바꾸고(-x) · 양변에 같은 수를 곱해도 바뀌지 않는 값
 * (b²-4ac)/a²로 읽는다. 문자 계수가 든 식은 읽지 않는다.
 */
function shapes(content: string): string[] {
  const out: string[] = [];
  for (const [, tex] of content.matchAll(/\$([^$]*=[^$]*)\$/g)) {
    try {
      const [l, r] = tex.split("=");
      const f = minus(E(l), E(r));
      if (degree(f, "x") !== 2) continue;
      const [a, b, c] = [2, 1, 0].map((e) => val(coef(f, "x", e)));
      const d = b
        .mul(b)
        .sub(a.mul(c).mul(q(4)))
        .div(a.mul(a));
      out.push(`${d.n}/${d.d}`);
    } catch {
      /* 문자 계수 · 읽지 못하는 식 */
    }
  }
  return out.sort();
}

/**
 * 발문의 이차방정식을 옮기거나 상수배 해도 묻는 값의 판단이 같은 유형(HC10206 검토의 겹침 표). α±1/α를 묻는
 * reciprocal-sums나 둘째 방정식의 계수를 묻는 chosen-root처럼 x를 옮기면 묻는 값의 꼴이 달라지는 유형은 넣지 않는다.
 */
const SHIFT_SAME = new Set([
  "root-with-positive-imaginary-part",
  "equation-having-given-root",
  "solve-by-completing-square",
  "squares-of-two-imaginary-roots",
  "verify-root-and-find-other",
  "real-coefficients-from-complex-root",
  "substitute-linear-expression",
]);

describe("HC10206 확장 판 — 평행이동으로 같아지는 짝", () => {
  it("평행이동으로 판단이 같아지는 유형 안에서(공개한 문항 포함) 발문의 이차방정식이 평행이동 · 부호 · 상수배로 같아지는 늘린 문항이 없다", () => {
    type Fam = ReturnType<typeof highItemFamilies>[number];
    const size = (f: Fam) =>
      f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
    const rows = (fs: readonly Fam[], own: boolean) =>
      fs
        .filter((f) => f.high.lesson === "HC10206")
        .flatMap((f) =>
          Array.from({ length: size(f) }, (_, v) => {
            const d = f.generate(0, v);
            return {
              type: f.high.spec.key.replace(/~2$/, ""),
              own,
              id: `${f.id} #${v}`,
              sig: shapes(d.content).join("&"),
            };
          }),
        );
    const all = [
      ...rows(highItemFamilies(), false),
      ...rows(highExpansionFamilies(), true),
    ].filter((r) => r.sig && SHIFT_SAME.has(r.type));
    expect(new Set(all.map((r) => r.type)).size).toBeGreaterThanOrEqual(5);
    const clash: string[] = [];
    for (const [i, r] of all.entries())
      for (const s of all.slice(i + 1))
        if (r.type === s.type && r.sig === s.sig && (r.own || s.own))
          clash.push(`${r.id} = ${s.id} (${r.sig})`);
    expect(clash).toEqual([]);
  });
});
