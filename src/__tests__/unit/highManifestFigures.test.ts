/**
 * 명부의 «발문 중복» 검사는 그림도 본다. «그림과 같이»뿐이고 수가 그림에만 있는 문항은 글이 같아도 다른 문항이다
 * (공통수학2 의 벤 다이어그램 · 좌표평면 · 보기 그림 56문항). 공통수학1 의 두 판은 공개한 명부의 지문을 지키려고 그대로 둔다.
 */
import { describe, expect, it } from "vitest";
import {
  COURSE_EDITIONS,
  ITEMS_VERSION,
  manifestFaults,
  rowOf,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";

type Item = Parameters<typeof rowOf>[0];
const common2 = COURSE_EDITIONS.common2!;
const item = (externalId: string, extra: Partial<Item>) =>
  ({
    externalId,
    familyKey: "short:공통수학2:h2-short-0201-x",
    unit: { id: "u", grade: "공통수학2", chapter: "c", section: "s" },
    difficulty: "기본",
    content: "그림과 같이 두 집합을 벤 다이어그램으로 나타내었다.",
    figureSvg: null,
    metadata: { typeKey: "h2-short-0201-x" },
    ...extra,
  }) as unknown as Item;
const faults = (items: Item[]) =>
  manifestFaults({
    version: common2.version,
    course: common2.course,
    formatVersion: "f",
    batches: [
      {
        key: "HC20201-단답형",
        lesson: "HC20201",
        chapter: "c",
        section: "s",
        unitId: "u",
        format: "단답형",
        edition: "common2",
        familyIds: ["h2-short-0201-x"],
        recipes: [
          { seed: 0, digest: "d", externalIds: items.map((i) => i.externalId) },
        ],
        rows: items.map((i) => rowOf(i, common2.version)),
      },
    ],
  } as ItemManifest);

describe("명부의 발문 중복 검사", () => {
  it("글이 같아도 그림이 다르면 다른 문항이다", () => {
    expect(
      faults([
        item("a", { figureSvg: "<svg>1</svg>" }),
        item("b", { figureSvg: "<svg>2</svg>" }),
      ]),
    ).toEqual([]);
    expect(
      faults([
        item("a", { figureUrls: ["1", "2"] }),
        item("b", { figureUrls: ["2", "1"] }),
      ]),
    ).toEqual([]);
  });
  it("글과 그림이 모두 같거나 그림이 없으면 중복이다", () => {
    const same = { figureSvg: "<svg>1</svg>" };
    expect(faults([item("a", same), item("b", same)])).toEqual(["발문 중복"]);
    expect(faults([item("a", {}), item("b", {})])).toEqual(["발문 중복"]);
  });
  it("그림 지문은 공통수학2 부터만 적는다", () => {
    const x = item("a", { figureSvg: "<svg>1</svg>" });
    expect(rowOf(x, common2.version)).toHaveProperty("figureDigest");
    expect(rowOf(item("a", {}), common2.version)).not.toHaveProperty(
      "figureDigest",
    );
    expect(rowOf(x, ITEMS_VERSION)).not.toHaveProperty("figureDigest");
  });
});
