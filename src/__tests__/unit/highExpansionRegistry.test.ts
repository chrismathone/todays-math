// @vitest-environment node
/**
 * 확장 판(x1)의 등록 전체가 제품의 등록 검사(`validateStudyFamilies`)를 지나고, 차시의 모든 문항을 채택 준비와 같은
 * 길(`generateExamStudy` — `draft-rows.ts`가 부르는 `replay`)로 한 번씩 만들 수 있는지 본다.
 *
 * 지금까지의 시험이 놓친 까닭: 확장 판의 시험은 유형마다 `generate(0, v)`를 문항 수만큼 직접 불러, 문항이 0 인
 * 새 구조(조건이 빈 등록 — HC10303 second-smallest-fixed · HC10304 every-group-mixed)는 한 번도 부르지 않았고,
 * 등록 검사는 공개한 판(`highItemFamilies`)에만 돌았다.
 */
import { expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import type { HighItemFamily } from "@/lib/examStudy/families/high/family";
import { validateStudyFamilies } from "@/lib/examStudy/registryCore";
import {
  replay,
  storedOf,
} from "../../../scripts/qa/high-items/adoption/manifest";

type Format = Parameters<typeof replay>[1];
const sizeOf = (f: HighItemFamily) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;

// 확장 판 전체를 고르는 데 몇 분이 걸린다(첫 시험이 그 값을 만들어 둔다).
it(
  "확장 판의 등록에 조건이 빈 유형이 없고, 공개한 판과 합쳐 등록 검사를 지난다",
  { timeout: 900_000 },
  () => {
    const wide = highExpansionFamilies();
    expect(wide.filter((f) => sizeOf(f) < 1).map((f) => f.id)).toEqual([]);
    expect(() =>
      validateStudyFamilies([...highItemFamilies(), ...wide]),
    ).not.toThrow();
  },
);

/**
 * 보고서(`high-common1-expand-l-20261224.md`)의 늘린 문항 수 — HC10303 은 둘째 묶음(§14) 120 과 셋째 묶음(§16) 50 을, HC10304 는
 * 채우기 묶음(§17) 6 을 더했다. HC10304 는 마지막 채우기(`high-common1-group-fill-20261225.md`) 24 를 더했다.
 */
const REPORTED = { HC10303: 348, HC10304: 156 } as const;

for (const [lesson, total] of Object.entries(REPORTED))
  it(
    `${lesson}의 늘린 판 ${total}문항을 채택 준비와 같은 길로 모두 만든다`,
    { timeout: 600_000 },
    async () => {
      const pool = highExpansionFamilies();
      const mine = pool.filter((f) => f.high.lesson === lesson);
      expect(mine.reduce((s, f) => s + sizeOf(f), 0)).toBe(total);
      const made = new Set<string>();
      // draft-rows.ts 의 main 과 같은 차례: 형식마다 유형을 모두 넣고 씨앗을 가장 큰 유형의 문항 수까지 돌린다.
      for (const [format, list] of Map.groupBy(mine, (f) => f.formats[0]!)) {
        const ids = list.map((f) => f.id);
        const most = Math.max(...list.map(sizeOf));
        for (let seed = 0; seed < most; seed++) {
          const { items } = await replay(ids, format as Format, seed, pool);
          for (const r of items.map(storedOf)) made.add(r.externalId);
        }
      }
      expect(made.size).toBe(total);
    },
  );
