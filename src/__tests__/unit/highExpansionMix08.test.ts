// @vitest-environment node
/**
 * HC10208 통합 유형 시범(`common1/roots/x08mix.ts`) — 실린 문항마다 발문의 수를 읽어, 조건을 하나씩 빼거나 흔한
 * 오류대로 풀면 답이 달라지는지(또는 정해지지 않는지)를 정수를 하나씩 넣어 본다. 제품의 풀이 식을 쓰지 않는다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import { E, coef, int, put } from "@/lib/examStudy/families/high/check";

type Fam = ReturnType<typeof highExpansionFamilies>[number];
const WIDE = 120;
const ks = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** 조건을 만족하는 정수의 합. 창의 끝에 닿으면(끝없이 많으면) null, 하나도 없으면 undefined. */
const total = (ok: (k: number) => boolean) => {
  const got = ks(-WIDE, WIDE).filter(ok);
  if (got.includes(-WIDE) || got.includes(WIDE)) return null;
  return got.length ? got.reduce((a, v) => a + v, 0) : undefined;
};
const value = (g: ReturnType<typeof E>, k: number) => int(put(g, "k", k));
/** x에 대한 이차식(이차항 1)에 k를 넣은 판별식 */
const disc = (f: ReturnType<typeof E>, k: number) => {
  const g = put(f, "k", k);
  const [B, C] = [int(coef(g, "x", 1)), int(coef(g, "x", 0))];
  return B * B - 4 * C;
};
const answer = (f: Fam, v: number) =>
  Number(f.generate(0, v).answer.replace(/\$/g, ""));

/** 유형마다: 슬롯 → { 정답, 조건을 뺀 답들, 흔한 오류의 답들 } */
const CASES: Record<
  string,
  (slots: string[]) => {
    full: number | null | undefined;
    drops: Record<string, number | null | undefined>;
    errors: Record<string, number | null | undefined>;
  }
> = {
  "absolute-range-and-real-roots": ([A, B, rhs, cx, dt]) => {
    const [fa, fb] = [E(A), E(B)];
    const f = E(`x^2${cx}x+k${dt}`);
    const abs = (k: number) =>
      Math.abs(value(fa, k)) + Math.abs(value(fb, k)) === Number(rhs);
    const ends = (k: number) =>
      abs(k) && (value(fa, k) === 0 || value(fb, k) === 0);
    return {
      full: total((k) => abs(k) && disc(f, k) >= 0),
      drops: {
        절댓값의방정식: total((k) => disc(f, k) >= 0),
        실근: total(abs),
      },
      errors: {
        서로다른두실근으로읽음: total((k) => abs(k) && disc(f, k) > 0),
        해를두끝만으로읽음: total((k) => ends(k) && disc(f, k) >= 0),
      },
    };
  },
  "remainder-and-swapped-double-root": ([divisor, rt]) => {
    const p = -int(coef(E(divisor), "x", 0));
    const r = Number(rt);
    const b = (q: number, a: number) => r - q * q - a * q;
    return {
      full: total((a) => b(p, a) ** 2 === 4 * a),
      drops: {
        나머지: null, // a, b의 관계가 b²=4a 하나뿐이어서 a가 끝없이 많다
        중근: null, // a, b의 관계가 일차식 하나뿐이다
      },
      errors: {
        중근의조건을f에댐: total((a) => a * a === 4 * b(p, a)),
        나머지정리의부호: total((a) => b(-p, a) ** 2 === 4 * a),
      },
    };
  },
  "radical-sign-condition-and-imaginary-roots": ([A, B, , , cx, dt]) => {
    const [fa, fb] = [E(A), E(B)];
    const f = E(`x^2${cx}x+k${dt}`);
    const holds = (k: number) => {
      const [u, v] = [value(fa, k), value(fb, k)];
      return (u < 0 && v < 0) || u === 0 || v === 0;
    };
    return {
      full: total((k) => holds(k) && disc(f, k) < 0),
      drops: {
        영인경우: total(
          (k) => value(fa, k) < 0 && value(fb, k) < 0 && disc(f, k) < 0,
        ),
        허근: total(holds),
      },
      errors: {
        판별식이0이하로읽음: total((k) => holds(k) && disc(f, k) <= 0),
        두수가모두음수만: total(
          (k) => value(fa, k) <= 0 && value(fb, k) < 0 && disc(f, k) < 0,
        ),
      },
    };
  },
  "negative-real-square-with-one-real-x": ([constant, im]) => {
    const f = E(`x^2-2kx${constant}`);
    const c = -int(coef(E(im), "x", 0));
    const roots = (k: number) => {
      const g = put(f, "k", k);
      const [B, C] = [int(coef(g, "x", 1)), int(coef(g, "x", 0))];
      const D = B * B - 4 * C;
      if (D < 0) return [];
      const s = Math.sqrt(D);
      return [...new Set([(-B - s) / 2, (-B + s) / 2])];
    };
    const atC = (k: number) => roots(k).some((x) => Math.abs(x - c) < 1e-9);
    return {
      full: total(
        (k) => roots(k).filter((x) => Math.abs(x - c) > 1e-9).length === 1,
      ),
      drops: {
        허수부분이0이아님: total((k) => roots(k).length === 1),
        // z²이 실수이기만 하면: 실수부분이 0인 x와 x=c가 모두 된다.
        음의실수: total(
          (k) => new Set([...roots(k), c].map((x) => x.toFixed(6))).size === 1,
        ),
      },
      errors: {
        중근이c인경우를버리지않음: total((k) => roots(k).length === 1),
        // 서로 다른 두 실근 가운데 하나가 c인 k가 있을 때만 빠뜨릴 경우가 있다(중근이 c인 문항에는 없다).
        ...(ks(-WIDE, WIDE).some((k) => roots(k).length === 2 && atC(k)) && {
          한근이빠지는경우를빠뜨림: total(
            (k) => roots(k).length === 1 && !atC(k),
          ),
        }),
      },
    };
  },
};

describe("HC10208 통합 유형 — 조건과 흔한 오류", () => {
  const own = highExpansionFamilies().filter(
    (f) => f.high.lesson === "HC10208" && f.high.spec.key in CASES,
  );
  it("네 유형이 모두 실려 있다", () => {
    expect(new Set(own.map((f) => f.high.spec.key)).size).toBe(4);
  });
  it("정답은 발문에서 다시 센 값이고, 조건을 하나 빼거나 흔한 오류대로 풀면 답이 달라진다", () => {
    const bad: string[] = [];
    for (const f of own) {
      const params =
        f.paramDomain.kind === "finite" ? f.paramDomain.enumerate() : [];
      params.forEach((p, v) => {
        const slots = (p as { slots: string[] }).slots;
        const { full, drops, errors } = CASES[f.high.spec.key](slots);
        const tag = `${f.high.spec.key} ${JSON.stringify(slots)}`;
        if (full !== answer(f, v)) bad.push(`${tag} 정답 ${full}`);
        for (const [name, got] of Object.entries({ ...drops, ...errors }))
          if (got === full) bad.push(`${tag} ${name}=${got}`);
      });
    }
    expect(bad).toEqual([]);
  });
});
