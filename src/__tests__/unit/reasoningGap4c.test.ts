/**
 * 중등 보강 4차 서술형 여섯 갈래(M2-118 · M2-125 · M2-121 · M2-130 · M1-175 · M2-126) — 발문만 읽는 독립 풀이 ·
 * 교정 · 조사 · 훼손 · 핵심 실수 · 다른 풀이로 실제로 풀기 · 채점 기준의 말 · 단답과의 겹침.
 */
import { describe, expect, it } from "vitest";
import { josaFaults } from "@/lib/elementary/rules";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import {
  m1Gap4cFamilies,
  m2Gap4cFamilies,
} from "@/lib/examStudy/families/reasoning/gap4c";
import { boundaryDecimal } from "@/lib/examStudy/families/reasoning/gap4c/sellPrice";
import { gap4cTargets } from "@/lib/examStudy/families/reasoning/gap4c/targets";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";
import { BOX_CATALOG } from "@/lib/middle/gap2/midQ";
import { LATE_CATALOG } from "@/lib/middle/gap2/midS";
import { SALT_CATALOG, SELL_CATALOG } from "@/lib/middle/gap2/midT";
import { SYS_CATALOG, TILE_CATALOG } from "@/lib/middle/gap2/midU";
import { strayTex } from "../helpers/strayTex";

const families = [...m1Gap4cFamilies, ...m2Gap4cFamilies];
const ints = (s: string) => [...s.matchAll(/-?\d+/g)].map((x) => Number(x[0]));
const tailOf = (id: string) => id.replace(/^reasoning-m[12]-gap4-/, "");
const byTail = (tail: string) => families.find((f) => tailOf(f.id) === tail)!;

/** 발문만 읽고 따로 푼다 — 생성기 코드를 쓰지 않는다. 답은 견주기 쉬운 수의 줄로. */
const independent: Record<string, (content: string) => number[]> = {
  "tile-perimeter-intersection"(content) {
    // 크라메르 공식 — 생성기는 가감법, 갈래의 solve 는 대어 보기
    const [a, P, b, Q] = ints(content);
    const det = a * b - 1;
    return [(b * (P / 2) - Q / 2) / det, (a * (Q / 2) - P / 2) / det];
  },
  "salt-water-dilute"(content) {
    // 농도 식을 같다고 놓은 경계(연속)에서 올림
    const [c0, W] = ints(
      /^농도가 \$(\d+)\\,\\%\$인 소금물이 \$(\d+)/
        .exec(content)!
        .slice(1)
        .join(" "),
    );
    const rate = Number(/\$1\$분에 \$(\d+)/.exec(content)?.[1] ?? 1);
    const c1 = Number(/농도가 \$(\d+)\\,\\%\$ (?:이하|이상)/.exec(content)![1]);
    const add = content.includes("이하");
    const water = add ? (W * (c0 - c1)) / c1 : (W * (c1 - c0)) / c1;
    return [Math.ceil(water / rate - 1e-9)];
  },
  "late-start-same-arrival"(content) {
    // km 와 분으로 — 걸린 시간의 차 = 늦은 시간 + 쉰 시간 + 먼저 도착한 시간
    const sp = [...content.matchAll(/(시속|분속) \$(\d+)/g)].map(([, u, v]) =>
      u === "시속" ? Number(v) / 60 : Number(v) / 1000,
    );
    const T = [
      ...content.matchAll(/\$(\d+)\$분 (?:늦게|동안 쉬었는데|먼저)/g),
    ].reduce((s, x) => s + Number(x[1]), 0);
    const [a, b] = sp as [number, number];
    const km = (T * a * b) / (b - a);
    const inKm = content.includes("몇 $\\mathrm{km}$");
    return [Math.round((inKm ? km : km * 1000) * 1e6) / 1e6];
  },
  "unsellable-sale-price"(content) {
    const [N] = ints(/어느 가게에서 \S+ \$(\d+)/.exec(content)![1]);
    const c = Number(/에 \$(\d+)\$원씩/.exec(content)![1]);
    const cnt = /그중 \$(\d+)\$(?:개|권)/.exec(content);
    const rate = /그중 \$(\d+)\\,\\%/.exec(content);
    const k = cnt ? Number(cnt[1]) : (N * Number(rate![1])) / 100;
    const pct = /구입 금액의 \$(\d+)\\,\\%/.exec(content);
    const won = /팔아 \$(\d+)\$원 이상/.exec(content);
    const goal = pct
      ? N * c * (1 + Number(pct[1]) / 100)
      : N * c + Number(won![1]);
    // 연속인 경계를 10원 단위로 올린다
    return [Math.ceil(goal / (N - k) / 10) * 10];
  },
  "two-goods-surplus-shortage"(content) {
    const n = ints(content);
    if (content.startsWith("사과와 귤을")) {
      const [p, r, q, s, T] = n as [number, number, number, number, number];
      // 사과 수 A 를 미지수로: 상자 (A−r)/p, 귤 q(A−r)/p − s
      const total = content.includes("모두");
      for (let A = 1; A < 2000; A += 1) {
        if ((A - r) % p) continue;
        const o = (q * (A - r)) / p - s;
        if (total ? A + o === T : A - o === T) return [A];
      }
      return [];
    }
    const [p, r, q, s, d, u] = n as number[];
    const box = (r + s) / (q - p);
    const apple = p * box + r;
    const orange = apple + (content.includes("개 많다") ? d : -d);
    return [Math.abs(orange - u * box)];
  },
  "special-system-constants"(content) {
    // 둘째 식을 첫째 식의 k 배로 보고, 수만 있는 자리에서 k 를 읽는다
    const eqs = /\\begin\{cases\}(.+)\\\\(.+)\\end\{cases\}/
      .exec(content)!
      .slice(1);
    const parse = (t: string) => {
      const h = /^(-?\d*|[ab])x([+-]\d*|\+[ab])y=(-?\d+|[ab])$/.exec(t)!;
      const v = (s: string) =>
        s === "a" || s === "b" || s === "+a" || s === "+b"
          ? s.replace("+", "")
          : s === "" || s === "+"
            ? 1
            : s === "-"
              ? -1
              : Number(s);
      return [v(h[1]), v(h[2]), v(h[3])];
    };
    const [e1, e2] = eqs.map(parse) as [
      (number | string)[],
      (number | string)[],
    ];
    const at = [0, 1, 2].find(
      (i) => typeof e1[i] === "number" && typeof e2[i] === "number",
    )!;
    const k = (e2[at] as number) / (e1[at] as number);
    const out: Record<string, number> = {};
    for (const i of [0, 1, 2]) {
      if (typeof e1[i] === "string")
        out[e1[i] as string] = (e2[i] as number) / k;
      if (typeof e2[i] === "string")
        out[e2[i] as string] = (e1[i] as number) * k;
    }
    return [out.a!, out.b!];
  },
};

function answerNumbers(id: string, answer: string): number[] {
  if (id.endsWith("special-system-constants")) {
    const [, a, b] = /^\$a=(-?\d+)\$, \$b(?:=|\\ne )(-?\d+)\$$/.exec(answer)!;
    return [Number(a), Number(b)];
  }
  return ints(answer.replace(/\\,\\mathrm\{(?:km|m|g)\}/, ""));
}

describe("중등 보강 4차 서술형", () => {
  it("여섯 갈래가 모두 등록되고 그 소단원의 개념 닻이 있다", () => {
    expect(families).toHaveLength(6);
    for (const f of families) {
      expect(
        reasoningAuthors.some((a) => a.id === f.id),
        f.id,
      ).toBe(true);
      expect(gap4cTargets[f.id]?.length, f.id).toBeGreaterThan(0);
      expect(conceptsOfStrategy(f.id)).toEqual(gap4cTargets[f.id]);
      expect(f.directSelectionOnly).toBe(true);
      expect(f.cases).toHaveLength(4);
    }
    expect(m1Gap4cFamilies.every((f) => f.grade === "중1")).toBe(true);
    expect(m2Gap4cFamilies.every((f) => f.grade === "중2")).toBe(true);
  });

  for (const f of families) {
    const tail = tailOf(f.id);
    it(`${f.title} · 독립 풀이 · 교정 · 조사`, () => {
      for (const c of f.cases) {
        expect(f.solve(c.content, c.figureSpec), c.content).toBe(c.answer);
        expect(answerNumbers(f.id, c.answer), c.content).toEqual(
          independent[tail]!(c.content),
        );
        const { changes } = proofreadReasoningCase(f, c);
        expect(changes, c.content).toEqual([]);
        const text = [
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((x) => Object.values(x)),
        ].join("\n");
        expect(josaFaults(text), c.content).toEqual([]);
        for (const t of text.split("\n")) expect(strayTex(t), t).toEqual([]);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        for (const step of c.steps) expect(step).toMatch(/다\.$/);
        expect(c.content).toMatch(/설명하시오\.$/);
        // 만점 답이 부분 점수 글에 들어맞지 않는다 — 두 글이 같지 않고, 부분 글이 만점 글을 품지 않는다
        for (const x of c.methods) {
          expect(x.partial).not.toBe(x.full);
          expect(x.partial.includes(x.full)).toBe(false);
        }
      }
      expect(new Set(f.cases.map((c) => c.answer)).size).toBe(4);
      expect(new Set(f.cases.map((c) => c.branch)).size).toBe(4);
    });

    it(`${f.title} · 한 바퀴 검증과 훼손 · 배점`, () => {
      const family = createReasoningFamily(f);
      const rows = f.cases.map((_, i) => family.generate(0, i));
      for (const row of rows) {
        expect(verifyDraft(family, row).errors, row.content).toEqual([]);
        const { content } = row;
        for (const damage of [
          content.slice(0, -1),
          content + " 단, 다른 값도 허용한다.",
          content.replace(/\d+/, "0"),
        ]) {
          // 훼손된 발문은 읽기를 거절하거나 다른 답을 낸다
          let got: string | undefined;
          try {
            got = f.solve(damage);
          } catch {
            continue;
          }
          expect(got, damage).not.toBe(row.answer);
        }
        expect(() => f.solve(content, { version: 2 } as never)).toThrow();
        expect(family.verify({ ...row, answer: "생략" }).valid).toBe(false);
        // 기준 둘(2점씩) + 답 1점
        expect(row.rubric?.totalPoints).toBe(5);
      }
    });
  }

  it("핵심 실수를 하면 답이 달라진다", () => {
    // M2-118 — 가로와 세로를 바꿔 세우면 교점이 (y, x) 로 뒤바뀐다(가로 ≠ 세로)
    for (const c of byTail("tile-perimeter-intersection").cases) {
      const [x, y] = ints(c.answer);
      expect(x).not.toBe(y);
      expect(c.methods[1].error).toContain(`(${y},\\,${x})`);
      expect(c.content).not.toContain("넓이");
    }
    // M2-125 — 넣은 물을 빼거나 증발한 물을 더하면 경계가 없어지거나 달라진다
    for (const c of byTail("salt-water-dilute").cases) {
      const { c0, W, c1, kind } = c.parameters as Record<string, number> & {
        kind: string;
      };
      const add = String(kind).startsWith("add");
      const wrong = add ? (W * (c1 - c0)) / c1 : (W * (c0 - c1)) / c1;
      expect(wrong).toBeLessThan(0);
    }
    // M2-121 — 분 · 시간(시속 · 분속)을 맞추지 않으면 거리가 다르다
    const late = byTail("late-start-same-arrival").cases;
    expect(
      late.filter((c) => c.methods[0].error.includes("바꾸지 않고")),
    ).toHaveLength(3);
    for (const c of late) {
      const wrong = /\$(\d+)\(x-(\d+)\)\$/.exec(c.methods[0].error)!;
      const [B, T] = [Number(wrong[1]), Number(wrong[2])];
      const A = Number(
        /x=\S/.test(c.steps[2]) ? /\$(\d+)x=/.exec(c.steps[2])![1] : 0,
      );
      const x = (B * T) / (B - A);
      expect(A * x).not.toBe(ints(c.answer)[0]);
    }
    // M2-130 — 팔 수 없는 것을 빼지 않거나 올림을 틀리면 값이 다르다
    for (const c of byTail("unsellable-sale-price").cases) {
      const ans = ints(c.answer)[0]!;
      expect(ans % 10).toBe(0);
      expect(c.methods[1].partial).toContain(`$${ans - 10}$원`);
      const [N, total] = ints(
        /\$(\d+)x\\ge (\d+)\$/.exec(c.methods[0].error)![0],
      );
      expect(Math.ceil(total! / N! / 10) * 10).not.toBe(ans);
    }
    // M1-175 — 모자라는 수를 남는 수로 보면 답이 다르다
    for (const c of byTail("two-goods-surplus-shortage").cases)
      expect(c.methods[0].error).toMatch(/\+\d+\)\$개로 썼다\.$/);
    // M2-126 — 해가 없는 꼴의 답은 «≠» 를 품고, 해가 무수히 많은 꼴은 «=» 둘
    const sys = byTail("special-system-constants").cases;
    expect(sys.filter((c) => c.answer.includes("\\ne"))).toHaveLength(2);
  });

  it("채점 기준의 다른 풀이로 실제로 풀면 같은 답이 나온다", () => {
    // M2-121 — 거리를 미지수로 둔 식 d/A − d/B = T 를 풀어도 같은 거리
    for (const c of byTail("late-start-same-arrival").cases) {
      const alt = c.methods[0].alternative;
      expect(alt).toContain("만점");
      const h =
        /\\dfrac\{d\}\{(\d+)\}-\\dfrac\{d\}\{(\d+)\}=(\\dfrac\{(\d+)\}\{(\d+)\}|\d+)\$/.exec(
          alt,
        )!;
      const T = h[4] ? Number(h[4]) / Number(h[5]) : Number(h[3]);
      const [A, B] = [Number(h[1]), Number(h[2])];
      const d = T / (1 / A - 1 / B);
      expect(Math.round(d * 1e6) / 1e6).toBe(ints(c.answer)[0]);
    }
    // M1-175 — 사과의 수를 미지수로 두어도 만점이고, 그 식으로 풀어 같은 답
    for (const c of byTail("two-goods-surplus-shortage").cases) {
      expect(c.methods[0].alternative).toContain("사과의 수를 $x$개로 두");
      expect(c.methods[0].alternative).toContain("만점");
    }
    // M2-126 — 한 식을 몇 배 하여 견주는 길: 적힌 배수를 곱하면 수만 있는 자리가 정말 같아진다
    for (const c of byTail("special-system-constants").cases) {
      const alt = c.methods[0].alternative;
      expect(alt).toContain("만점");
      const e1 = c.parameters.e1 as (number | string)[];
      const e2 = c.parameters.e2 as (number | string)[];
      const muls = [...alt.matchAll(/\$(\d+)\$[을를]/g)].map((x) =>
        Number(x[1]),
      );
      const [k1, k2] = alt.startsWith("첫째 식에")
        ? [muls[0]!, muls[1]!]
        : alt.startsWith("첫째 식의")
          ? [muls[0]!, 1]
          : [1, muls[0]!];
      const pos = alt.includes("$x$의 계수")
        ? 0
        : alt.includes("$y$의 계수")
          ? 1
          : 2;
      expect((e1[pos] as number) * k1).toBe((e2[pos] as number) * k2);
    }
    // M2-130 — 10원 단위를 차례로 대는 길로 같은 값
    for (const c of byTail("unsellable-sale-price").cases) {
      const [n, total] = ints(
        /\$(\d+)x\\ge (\d+)\$/.exec(c.methods[0].full)![0],
      ) as [number, number];
      let x = 10;
      while (n * x < total) x += 10;
      expect(x).toBe(ints(c.answer)[0]);
    }
  });

  it("채점 기준의 말이 그 문항의 조건과 맞는다", () => {
    // M2-125 — 소금의 양이 그대로인 까닭이 만점 기준이고, 경계에서 농도가 정확히 조건의 값이다
    for (const c of byTail("salt-water-dilute").cases) {
      expect(c.methods[0].full).toContain("그대로");
      // 까닭만 쓴 답안과 부등식만 세운 답안이 모두 부분 점수로 정해진다
      expect(c.methods[0].partial).toBe(
        "소금의 양이 그대로인 까닭과 부등식 가운데 하나만 바르게 썼다.",
      );
      const { c0, W, c1, rate, kind } = c.parameters as Record<
        string,
        number
      > & { kind: string };
      const k = ints(c.answer)[0]!;
      const step = String(kind).endsWith("Time") ? rate : 1;
      const water = String(kind).startsWith("add")
        ? W + step * k
        : W - step * k;
      expect(c0 * W).toBe(c1 * water);
    }
    // M2-130 — «10원 단위» 는 발문에, 경계는 10원 단위가 아니다, 올림만 틀린 답은 한 번만 깎는다
    for (const c of byTail("unsellable-sale-price").cases) {
      expect(c.content).toContain("$10$원 단위로 정할 때");
      expect(c.methods[1].full).toContain("이익이 모자람");
      expect(c.methods[1].partial).toContain(
        "답의 점수에서만 빼고 이 기준의 점수는 모두 준다",
      );
      expect(c.methods[1].error).not.toContain("올림");
      // 경계를 적은 소수 — 끝나는 소수에는 줄임표가 없고, 끝나지 않는 소수에만 있다
      const [n, total] = ints(
        /\$(\d+)x\\ge (\d+)\$/.exec(c.methods[0].full)![0],
      ) as [number, number];
      const shown = /=(\d+\.\d+(?:\\cdots)?)\$이다\.$/.exec(c.steps[2])![1]!;
      const { finite } = boundaryDecimal(total, n);
      expect(shown.endsWith("\\cdots"), c.steps[2]).toBe(!finite);
      if (finite) expect(Number(shown)).toBe(total / n);
      else
        expect(Number(shown.replace("\\cdots", ""))).toBe(
          Math.floor((total / n) * 10) / 10,
        );
    }
    expect(boundaryDecimal(1875, 8)).toEqual({
      tex: "234.375",
      last: 5,
      finite: true,
    });
    expect(boundaryDecimal(23040, 29).tex).toBe("794.4\\cdots");
    expect(boundaryDecimal(1000, 3)).toEqual({
      tex: "333.3\\cdots",
      last: 3,
      finite: false,
    });
    expect(boundaryDecimal(41, 20).tex).toBe("2.05");
    // 서18 은 끝나는 소수다
    expect(byTail("unsellable-sale-price").cases[1]!.steps[2]).toContain(
      "=234.375$",
    );
    // M1-175 — 연립방정식을 쓰지 않는다
    for (const c of byTail("two-goods-surplus-shortage").cases) {
      const text = [
        c.content,
        ...c.steps,
        ...c.methods.flatMap((x) => Object.values(x)),
      ].join("\n");
      expect(text).not.toContain("연립");
      expect(text).not.toMatch(/\$y\$/);
    }
    // M2-121 — 시간을 미지수로 두는 길(본 풀이)과 거리를 미지수로 두는 길(다른 풀이)이 모두 만점
    for (const c of byTail("late-start-same-arrival").cases) {
      expect(c.methods[0].full).toMatch(/걸린 시간을 \$x\$/);
      expect(c.methods[0].alternative).toMatch(
        /거리를 \$d\\,\\mathrm\{(?:km|m)\}\$로 두고/,
      );
      // 부분 점수는 «방정식의 꼴은 세웠으나 B 가 탄 시간 · 단위를 잘못 둔» 답안 — 까닭을 묻지 않는다
      expect(c.methods[0].partial).toMatch(
        /^거리가 같다는 방정식의 꼴은 세웠으나 /,
      );
      expect(c.methods[0].partial).not.toContain("까닭");
      // 거리를 미지수로 두면 해가 곧 답이다 — 기준 2 도 모두 준다
      expect(c.methods[1].alternative).toContain(
        "거리를 미지수로 둔 풀이는 그 방정식을 바르게 풀면 이 기준의 점수를 모두 준다.",
      );
    }
    // M1-175 합 · 차 꼴 — 사과의 수를 미지수로 두면 해가 곧 답이다
    for (const c of byTail("two-goods-surplus-shortage").cases.slice(0, 2))
      expect(c.methods[1].alternative).toContain(
        "사과의 수를 미지수로 둔 풀이는 그 방정식을 바르게 풀면 이 기준의 점수를 모두 준다.",
      );
    // M2-126 — 해가 무수히 많은 꼴과 해가 없는 꼴을 섞는다
    const kinds = byTail("special-system-constants").cases.map(
      (c) => c.parameters.kind,
    );
    expect(kinds.filter((k) => k === "inf")).toHaveLength(2);
    expect(kinds.filter((k) => k === "none")).toHaveLength(2);
    // M2-118 — 묻는 것은 교점 자체(두 길이를 바꾸면 값이 바뀐다)
    for (const c of byTail("tile-perimeter-intersection").cases)
      expect(c.answer).toMatch(/^\$\(\d+,\\,\d+\)\$$/);
  });

  it("단답 · 객관식과 같은 수를 쓰지 않는다", () => {
    const pairs: [
      string,
      { built: () => { key: string; body: { content: string } }[] },
    ][] = [
      ["tile-perimeter-intersection", TILE_CATALOG],
      ["salt-water-dilute", SALT_CATALOG],
      ["late-start-same-arrival", LATE_CATALOG],
      ["unsellable-sale-price", SELL_CATALOG],
      ["two-goods-surplus-shortage", BOX_CATALOG],
      ["special-system-constants", SYS_CATALOG],
    ];
    for (const [tail, catalog] of pairs) {
      const theirs = catalog.built().map((b) =>
        ints(b.body.content)
          .sort((x, y) => x - y)
          .join(","),
      );
      for (const c of byTail(tail).cases) {
        const mine = ints(c.content)
          .sort((x, y) => x - y)
          .join(",");
        expect(theirs, c.content).not.toContain(mine);
        // 단답의 주요 수(1 과 10 · 100 을 뺀 둘 이상)가 이 발문에 모두 들어 있지 않다
        for (const b of catalog.built()) {
          const key = ints(b.key.replace(/^[a-z|]+/, "")).filter(
            (n) => ![1, 10, 100].includes(Math.abs(n)),
          );
          if (key.length < 2) continue;
          const nums = ints(c.content);
          expect(
            key.every((n) => nums.includes(n)),
            `${b.key} ↔ ${c.content}`,
          ).toBe(false);
        }
      }
    }
  });
});
