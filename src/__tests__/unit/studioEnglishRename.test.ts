/**
 * 오늘 영어 «문제 추출» ③ 문제 번호(이름) 고치기 — 수학 카드의 번호 고치기와 같은 꼴(2026-12-08 원장님 «수학의 기능 중에
 * 가져오지 않은 기능 … 전부 가져와서»). 손으로 그린 문항이 «번호 없음»으로 남는 것이 실사용 문제였다.
 *
 * 이름이 저장되는 곳:
 *  - 묶기가 만든 문항 — 그 문항 첫 영역의 `label`(영어 작업 `pages` · 작업 영속). 다시 묶으면 크롭 `english.label` 이 따라온다.
 *    고친 이름은 «고침»(`labelEdited`)을 달아 그 쪽을 다시 인식해도 지킨다(수학 «고친 크롭은 지킨다»).
 *  - 손으로 그린 문항 — 크롭 `english.label`(묶기에 들지 않는다).
 * 머리 범위([n~m])는 이름으로 배정되므로(`assembleEnglishExam`) 이름을 고치면 그 문항의 머리가 따라 바뀐다. 다른 문항의
 * 이름 · 머리가 바뀌는 고침은 받지 않는다 — 같은 번호(바로 앞 문항과 같으면 두 문항이 하나로 붙는다) · 서술형 칸이 갈리는 «1».
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import type {
  EnglishExtractPageRegions,
  EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";
import { studioPageKey } from "@/components/unified/studioPageOrder";
import type { StudioCrop } from "@/components/unified/studioHelpers";
import {
  STUDIO_ENGLISH_LABEL_FORMAT_REASON,
  STUDIO_ENGLISH_LABEL_SIDE_REASON,
  STUDIO_ENGLISH_LABEL_TAKEN_REASON,
} from "@/components/unified/studioButtonReasons";
import {
  studioEnglishCrops,
  studioEnglishExam,
  studioEnglishLabelInput,
  studioEnglishMergePage,
  studioEnglishQuestions,
  studioEnglishRegionAt,
  studioEnglishRenameReason,
  studioEnglishRenameWork,
  type StudioEnglishRegion,
  type StudioEnglishWork,
} from "@/components/unified/studioEnglishExtract";

const fixture = JSON.parse(
  readFileSync(
    path.resolve(
      __dirname,
      "../fixtures/english-extract/yeongjin-g1-regions.json",
    ),
    "utf8",
  ),
) as { pages: EnglishExtractPageRegions[] };
const live = fixture.pages.map((item) => ({
  sourceId: "yj",
  page: Number(item.pageKey.split(":")[1]),
}));
const source = () => ({
  name: "영진고.pdf",
  grade: "고1",
  level: "secondary" as const,
});
const withImages = (
  regions: readonly EnglishExtractRegion[],
  page: number,
): StudioEnglishRegion[] =>
  regions.map((region, index) => ({
    ...region,
    id: `r${page}-${index}`,
    image: `data:image/png;base64,${page}-${index}`,
  }));
/** 영진고 8쪽 — 1쪽의 2번 · 4번은 번호를 못 읽은 영역으로 둔다(«번호 없음») */
function work(): StudioEnglishWork {
  const pages: StudioEnglishWork["pages"] = Object.fromEntries(
    fixture.pages.map((item, index) => [
      studioPageKey(live[index]),
      withImages(item.regions, live[index].page),
    ]),
  );
  const first = studioPageKey(live[0]);
  pages[first] = pages[first].map((region) =>
    region.label === "2" || region.label === "4"
      ? { ...region, label: "" }
      : region,
  );
  return { pages, removed: [] };
}
function cropsOf(current: StudioEnglishWork, previous: StudioCrop[] = []) {
  return studioEnglishCrops(
    previous,
    studioEnglishQuestions(
      studioEnglishExam(live, current.pages),
      current.pages,
      current.removed,
    ),
    source,
  ).crops;
}
/** 1쪽의 n째 문항 영역(0: 머리 · 1: 1번 · 2: 2번 자리 · 3: 3번 · 4: 4번 자리) */
const firstPageKey = (index: number) => `${studioPageKey(live[0])}#r1-${index}`;
const cropAt = (crops: StudioCrop[], key: string) =>
  crops.find((crop) => crop.english?.key === key)!;

describe("이름 칸 — 받는 꼴", () => {
  it("«3» · «03» · «서술형1» · «서술형 1» · 빈칸(번호 없음)만 받는다", () => {
    expect(studioEnglishLabelInput("3")).toBe("3");
    expect(studioEnglishLabelInput(" 03 ")).toBe("3");
    expect(studioEnglishLabelInput("서술형1")).toBe("서술형 1");
    expect(studioEnglishLabelInput("서술형 12")).toBe("서술형 12");
    expect(studioEnglishLabelInput("  ")).toBe("");
    for (const bad of ["0", "abc", "3번", "1-2", "서술형", "1000"])
      expect(studioEnglishLabelInput(bad), bad).toBeNull();
  });
});

describe("묶기가 만든 문항의 이름 — 영역에 적고 다시 묶는다", () => {
  it("«번호 없음» 문항을 4 로 고치면 그 문항만 이름 · 머리 [3~4] 를 받고, 다른 문항은 그대로다", () => {
    const before = work();
    const crops = cropsOf(before);
    const target = cropAt(crops, firstPageKey(4));
    expect(target.english!.label).toBe("");
    expect(target.english!.groupKeys).toEqual([]);
    expect(
      studioEnglishRenameReason(before, live, crops, target.id, "4"),
    ).toBeNull();

    const after = studioEnglishRenameWork(before, target.english!.key!, "4");
    // 이름은 그 문항 첫 영역에 — 작업(영속)에 남는다
    expect(
      studioEnglishRegionAt(after.pages, target.english!.key!),
    ).toMatchObject({ label: "4", labelEdited: true });
    const next = cropsOf(after, crops);
    const renamed = cropAt(next, target.english!.key!);
    expect(renamed.id).toBe(target.id);
    expect(renamed.english!.label).toBe("4");
    // 머리 [3~4] 가 이 문항에 붙는다 — 3번의 머리와 같은 열쇠(빼앗는 것이 아니라 같이 쓴다)
    const three = next.find((crop) => crop.english?.label === "3")!;
    expect(renamed.english!.groupKeys).toEqual(three.english!.groupKeys);
    expect(three.english!.groupKeys).toHaveLength(1);
    // 다른 문항의 이름 · 머리는 하나도 안 바뀐다
    for (const crop of crops.filter((item) => item.id !== target.id)) {
      const same = next.find((item) => item.id === crop.id)!;
      expect(same.english!.label).toBe(crop.english!.label);
      expect(same.english!.groupKeys).toEqual(crop.english!.groupKeys);
    }
    // 이름이 바뀌었으니 판이 오르고 검수가 풀린다(④ «반영 전» — 수학 번호 고치기와 같다)
    expect(renamed.revision).toBe((target.revision ?? 0) + 1);
    expect(renamed.reviewed).toBe(false);
  });

  it("같은 번호는 받지 않는다 — 바로 앞 문항과 같으면 두 문항이 하나로 붙는다", () => {
    const current = work();
    const crops = cropsOf(current);
    const second = cropAt(crops, firstPageKey(2));
    // 바로 앞이 1번 — «1» 로 고치면 붙는다
    expect(
      studioEnglishRenameReason(current, live, crops, second.id, "1"),
    ).toBe(STUDIO_ENGLISH_LABEL_TAKEN_REASON);
    // 떨어진 문항의 번호도 받지 않는다
    expect(
      studioEnglishRenameReason(current, live, crops, second.id, "13"),
    ).toBe(STUDIO_ENGLISH_LABEL_TAKEN_REASON);
    // 서술형 칸의 번호도
    expect(
      studioEnglishRenameReason(current, live, crops, second.id, "서술형 2"),
    ).toBe(STUDIO_ENGLISH_LABEL_TAKEN_REASON);
    // 꼴이 틀리면 꼴부터
    expect(
      studioEnglishRenameReason(current, live, crops, second.id, "둘째"),
    ).toBe(STUDIO_ENGLISH_LABEL_FORMAT_REASON);
    // 제 이름 그대로는 고칠 것이 없다
    const thirteen = crops.find((crop) => crop.english?.label === "13")!;
    expect(
      studioEnglishRenameReason(current, live, crops, thirteen.id, "13"),
    ).toBeNull();
  });

  it("다른 문항의 번호 · 머리가 갈리는 고침은 받지 않는다 — 서술형 칸이 «1» 로 갈리는 시험지", () => {
    // 서술형 제목이 앞 쪽에만 있어 다음 문항을 번호로만 부른 시험지: 1 · 2 · 3 뒤 1 · 2 → 서술형 1 · 2
    const page = (labels: string[], top = 0) =>
      labels.map((label, index): StudioEnglishRegion => ({
        kind: "question",
        label,
        from: null,
        to: null,
        continues: false,
        lines: null,
        attachedLines: 0,
        box: { left: 60, top: top + index * 150, width: 420, height: 120 },
        id: `q${label}-${top}-${index}`,
        image: "x",
      }));
    const pages = [{ sourceId: "s", page: 1 }];
    const current: StudioEnglishWork = {
      pages: {
        [studioPageKey(pages[0])]: [
          ...page(["1", "2", "3"]),
          ...page(["1", "2"], 500),
        ],
      },
      removed: [],
    };
    const crops = studioEnglishCrops(
      [],
      studioEnglishQuestions(
        studioEnglishExam(pages, current.pages),
        current.pages,
        [],
      ),
      source,
    ).crops;
    expect(crops.map((crop) => crop.english!.label)).toEqual([
      "1",
      "2",
      "3",
      "서술형 1",
      "서술형 2",
    ]);
    // 서술형 1 을 «4» 로 고치면 뒤의 서술형 2 가 객관식 2 가 된다 — 다른 문항이 바뀐다
    expect(
      studioEnglishRenameReason(current, pages, crops, crops[3].id, "4"),
    ).toBe(STUDIO_ENGLISH_LABEL_SIDE_REASON);
    // «서술형 1» 그대로 · «서술형 3»은 된다(뒤 문항은 그대로 서술형)
    expect(
      studioEnglishRenameReason(current, pages, crops, crops[4].id, "서술형 3"),
    ).toBeNull();
  });

  it("고친 이름은 그 쪽을 다시 인식해도 지킨다 — 같은 자리의 새 영역이 옛 이름을 잇는다", () => {
    const old: StudioEnglishRegion = {
      kind: "question",
      label: "7",
      from: null,
      to: null,
      continues: false,
      lines: null,
      attachedLines: 0,
      box: { left: 60, top: 100, width: 420, height: 200 },
      id: "k1",
      image: "old",
      labelEdited: true,
    };
    const fresh = {
      ...old,
      id: undefined,
      labelEdited: undefined,
      label: "",
      image: "new",
      box: { left: 62, top: 102, width: 418, height: 198 },
    };
    const merged = studioEnglishMergePage([old], [fresh], []);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      id: "k1",
      image: "new",
      label: "7",
      labelEdited: true,
    });
    // 안 고친 이름은 새 인식을 따른다
    const plain = studioEnglishMergePage(
      [{ ...old, labelEdited: undefined }],
      [fresh],
      [],
    );
    expect(plain[0].label).toBe("");
  });
});

describe("손으로 그린 문항의 이름 — 크롭에 둔다", () => {
  it("번호 없음 → 7 은 되고, 다른 문항(묶은 것 · 손으로 그린 것)과 같은 번호는 받지 않는다", () => {
    const current = work();
    const derived = cropsOf(current);
    const manual = (id: string, label: string): StudioCrop => ({
      ...derived[0],
      id,
      english: {
        label,
        groupKeys: [],
        parts: [
          {
            key: id,
            sourceId: "yj",
            page: 8,
            rect: { x: 0.1, y: 0.9, width: 0.3, height: 0.05 },
            role: "own",
          },
        ],
      },
    });
    const crops = [...derived, manual("m1", ""), manual("m2", "서술형 9")];
    expect(studioEnglishRenameReason(current, live, crops, "m1", "7")).toBe(
      STUDIO_ENGLISH_LABEL_TAKEN_REASON,
    );
    expect(
      studioEnglishRenameReason(current, live, crops, "m1", "서술형 9"),
    ).toBe(STUDIO_ENGLISH_LABEL_TAKEN_REASON);
    expect(
      studioEnglishRenameReason(current, live, crops, "m1", "30"),
    ).toBeNull();
    // 묶은 문항도 손으로 그린 문항의 번호를 받지 않는다
    const unnamed = cropAt(crops, firstPageKey(2));
    expect(
      studioEnglishRenameReason(current, live, crops, unnamed.id, "서술형 9"),
    ).toBe(STUDIO_ENGLISH_LABEL_TAKEN_REASON);
    // 작업에는 손대지 않는다 — 손으로 그린 문항은 묶기에 없다
    expect(studioEnglishRenameWork(current, "m1", "30")).toBe(current);
  });
});
