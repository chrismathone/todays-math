// @vitest-environment node
/**
 * 듣기 유형 열둘(원장님 2026-12-22 · 은행 묶음은 19 ~ 20문항) — 재기 → 문항 표 → 찾기 → 화면 이름까지 하나도 빠지지 않는다.
 * 기출에 한 번도 없던 순서(sequence)가 은행으로 들어온다.
 */
import { expect, it } from "vitest";
import { englishItemQuerySchema } from "@/contracts/englishItem.contract";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";
import {
  listeningPracticeSetSchema,
  type ListeningPracticeItem,
} from "@/contracts/listeningPractice.contract";
import { TYPE_OPTIONS } from "@/components/english/listening/practice-teacher/itemsModel";
import { typeLabel } from "@/components/english/listening/practice-teacher/model";
import { practiceItemDrafts } from "@/lib/english/items/draft";
import { searchEnglishItems } from "@/lib/english/items/search";
import { syncEnglishItems } from "@/lib/english/items/store";
import {
  accessOf,
  BRANCH_A,
  englishItemPglite,
  practiceSet,
  TEACHER,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const TYPES = Object.keys(LISTENING_QUESTION_TYPE_LABELS).filter(
  (type) => type !== "unknown",
) as ListeningPracticeItem["type"][];

it("유형 열둘을 모두 재고 · 찾고 · 이름으로 보인다 — 19문항 묶음 · 순서 포함", async () => {
  expect(TYPES).toHaveLength(12);
  const base = practiceSet("mid", 500);
  const set = listeningPracticeSetSchema.parse({
    ...base,
    items: Array.from({ length: 19 }, (_, n) => ({
      ...structuredClone(base.items[0]!),
      itemId: uuid(501 + n),
      number: n + 1,
      type: TYPES[n % TYPES.length],
    })),
  });
  const fixture = await englishItemPglite();
  await fixture.putPracticeSet(set);
  await syncEnglishItems(
    fixture.db,
    practiceItemDrafts({
      set,
      version: 1,
      updatedAt: "2026-12-22T00:00:00.000Z",
    }),
    { write: true },
  );
  const find = (query: { types?: string[]; abilities?: string[] }) =>
    searchEnglishItems(
      fixture.db,
      accessOf({ id: TEACHER, branchId: BRANCH_A }),
      englishItemQuerySchema.parse({ skill: "listening", ...query }),
    );

  // 순서는 «세부 내용 파악» — 유형과 능력을 같이 걸어도 나온다
  const page = await find({ types: ["sequence"], abilities: ["detail"] });
  expect(page.items.map((x) => [x.type, x.setItemCount])).toEqual([
    ["sequence", 19],
  ]);
  expect(typeLabel(page.items[0]!.type)).toBe("순서");
  expect(new Map(TYPE_OPTIONS).get("sequence")).toBe("순서");

  // 나머지도 — 능력이 비거나 이름이 영문으로 남는 유형이 없다
  const all = (await find({})).items;
  expect(all).toHaveLength(19);
  expect(new Set(all.map((x) => x.type))).toEqual(new Set(TYPES));
  for (const row of all) expect(typeLabel(row.type)).not.toBe(row.type);
  const { rows } = await fixture.pg.query<{ type: string }>(
    `SELECT type FROM english_item WHERE ability IS NULL`,
  );
  expect(rows).toEqual([]);
});
