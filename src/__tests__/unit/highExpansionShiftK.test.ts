// @vitest-environment node
/**
 * HC10206 ~ HC10208 — 문자 k가 든 발문의 이차방정식이 x의 평행이동 · 부호(x→±x+c), k의 평행이동 · 부호
 * (k→±k+h), 양변의 상수배로 같아지는 짝(HC10206 재검토 — 검토 102와 공개-117: x→-x, k→k+4).
 *
 * x와 k 말고 다른 문자가 든 식(구할 상수 m, n 등)은 읽지 않는다 — 그런 유형은 유형의 `twin`이 지킨다.
 *
 * k가 «모든 값을 도는 문자»인 유형만 견준다. k가 주어진 근 · 중근의 조건으로 정해지는 상수인 유형(other-root-from-
 * one-root, constant-plus-double-root 등)은 k를 옮기면 식의 꼴만 남고 발문의 다른 수(주어진 근)나 답(k 자신)이 함께
 * 바뀌어 같은 문항이 아니다 — 처음에 차시 전체를 견주었더니 그런 유형에서만 17쌍이 걸렸다.
 */
const PARAM = new Set([
  "HC10206:always-imaginary-with-least-part",
  "HC10206:single-common-root",
  "HC10208:larger-of-two-double-roots",
  "HC10208:two-equations-double-roots-together",
]);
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
  plus,
  put,
  q,
  rat,
  times,
  val,
  type Sum,
} from "@/lib/examStudy/families/high/check";

const [X, K] = [E("x"), E("k")];
const text = (s: Sum) =>
  [0, 1, 2]
    .flatMap((e) =>
      [0, 1, 2, 3, 4].map((j) => {
        const v = val(coef(coef(s, "x", e), "k", j));
        return `${v.n}/${v.d}`;
      }),
    )
    .join(",");

/** 평행이동 · 부호 · 상수배를 걷어 낸 꼴. 걷어 낼 기준이 없는 식(근호 안의 식이 k에 관계없음)은 읽지 않는다. */
function canon(f: Sum): string | undefined {
  if (degree(f, "x") !== 2) return undefined;
  const A = coef(f, "x", 2);
  if (degree(A, "k") > 0) return undefined;
  const a = val(A);
  const g = times(f, rat(q(1).div(a)));
  const [B, C] = [coef(g, "x", 1), coef(g, "x", 0)];
  const D = minus(times(B, B), times(C, rat(q(4))));
  const d = degree(D, "k");
  if (d < 1) return undefined;
  const h = q(0).sub(
    val(coef(D, "k", d - 1)).div(val(coef(D, "k", d)).mul(q(d))),
  );
  const g1 = put(g, "k", plus(K, rat(h)));
  const b0 = val(coef(coef(g1, "x", 1), "k", 0));
  const g2 = put(g1, "x", plus(X, rat(q(0).sub(b0.div(q(2))))));
  const flip = (s: Sum, l: string) => put(s, l, times(E(l), rat(q(-1))));
  return [g2, flip(g2, "x"), flip(g2, "k"), flip(flip(g2, "x"), "k")]
    .map(text)
    .sort()[0];
}

function shapes(content: string): string[] {
  const out: string[] = [];
  for (const [, tex] of content.matchAll(/\$([^$]*=[^$]*)\$/g)) {
    const bare = tex.replace(/\\[a-zA-Z]+/g, "");
    if (!/k/.test(bare) || /[a-jl-wyzA-Z]/.test(bare)) continue;
    try {
      const [l, r] = tex.split("=");
      const c = canon(minus(E(l), E(r)));
      if (c) out.push(c);
    } catch {
      /* 읽지 못하는 식 */
    }
  }
  return out.sort();
}

describe("HC10206 ~ HC10208 확장 판 — k가 든 식의 평행이동 · 부호 짝", () => {
  it("같은 유형 안에서(공개한 문항 포함) 발문의 k가 든 이차방정식이 x · k의 평행이동 · 부호 · 상수배로 같아지는 늘린 문항이 없다", () => {
    type Fam = ReturnType<typeof highItemFamilies>[number];
    const lessons = new Set(["HC10206", "HC10207", "HC10208"]);
    const size = (f: Fam) =>
      f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
    const rows = (fs: readonly Fam[], own: boolean) =>
      fs
        .filter(
          (f) =>
            lessons.has(f.high.lesson) &&
            PARAM.has(`${f.high.lesson}:${f.high.spec.key.replace(/~2$/, "")}`),
        )
        .flatMap((f) =>
          Array.from({ length: size(f) }, (_, v) => {
            const d = f.generate(0, v);
            return {
              type: `${f.high.lesson}:${f.high.spec.key.replace(/~2$/, "")}`,
              own,
              id: `${f.id} #${v}`,
              sig: shapes(d.content).join("&"),
            };
          }),
        );
    const all = [
      ...rows(highItemFamilies(), false),
      ...rows(highExpansionFamilies(), true),
    ].filter((r) => r.sig && PARAM.has(r.type));
    // 읽는 식이 있는 유형이 적어도 셋(검사가 헛돌지 않는다).
    expect(new Set(all.map((r) => r.type)).size).toBeGreaterThanOrEqual(3);
    const clash: string[] = [];
    for (const [i, r] of all.entries())
      for (const s of all.slice(i + 1))
        if (r.type === s.type && r.sig === s.sig && (r.own || s.own))
          clash.push(`${r.id} = ${s.id}`);
    expect(clash).toEqual([]);
    // 이 파일만 돌리면 첫 시험이 문항 판 전체를 만든다(다른 차시 시험 파일은 앞 시험이 만들어 둔다).
  }, 1_200_000);
});
