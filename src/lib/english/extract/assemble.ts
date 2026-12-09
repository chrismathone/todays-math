/**
 * 오늘 영어 «문제 추출» — 쪽마다 찾은 영역을 시험지 전체에서 문항으로 묶는다(계약 `englishExtract.contract.ts`).
 *
 * 쪽을 차례대로, 쪽 안은 읽는 차례(왼쪽 단 위→아래, 오른쪽 단 위→아래)로 훑는다.
 *  - «이어지는» 영역(continues)은 바로 앞의 문항이나 머리에 조각으로 붙는다 — 단 · 쪽을 넘는 6번 · 공통 지문.
 *  - 머리([n~m] 발문 · 공통 지문 · ※ 안내)는 범위의 문항마다 붙는다. 범위가 안 인쇄된 머리(to = null)는
 *    뒤따르는 같은 칸(객관식 / 서술형)의 문항에 다음 머리 전까지 붙는다. 서술형은 번호가 다시 1부터라
 *    «서술형 n» 끼리만 맞춘다.
 * 화면이 부르는 순수 함수다(DB · 모델 · 그림 없음). 시험대 `assemble.mts`(2026-12-07)를 옮겼다.
 */
import type {
  EnglishExtractExam,
  EnglishExtractGroup,
  EnglishExtractPageRegions,
  EnglishExtractPart,
  EnglishExtractQuestion,
  EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";

/**
 * 단 — 상자 가운데가 쪽의 왼쪽 반이면 0. 쪽 폭의 60% 이상인 넓은 상자는 한 단 지면의 영역이라 늘 0 이다
 * (가운데만 보면 들여 쓴 넓은 영역이 오른쪽 단으로 읽혀 차례가 섞인다 — en-x-core 보고 2026-12-07).
 */
export const englishExtractColumn = (box: EnglishExtractRegion["box"]) =>
  box.width >= 600 || box.left + box.width / 2 < 500 ? 0 : 1;

/** "5" → 객관식 5 · "서술형 1" → 서술형 1. 번호가 아니면 null. */
export function parseEnglishExtractLabel(
  label: string | null | undefined,
): { section: "" | "서술형"; n: number } | null {
  const match = /^\s*(서술형)?\s*(\d+)\s*$/.exec(label ?? "");
  return match
    ? { section: match[1] ? "서술형" : "", n: Number(match[2]) }
    : null;
}

export function assembleEnglishExam(
  pages: readonly EnglishExtractPageRegions[],
): EnglishExtractExam {
  const groups: EnglishExtractGroup[] = [];
  const questions: EnglishExtractQuestion[] = [];
  /** 시험지 전체의 읽는 차례 — 범위 없는 머리가 «뒤따르는» 문항을 고를 때 쓴다 */
  const orderOf = new Map<object, number>();
  let last:
    | { kind: "group"; entity: EnglishExtractGroup }
    | { kind: "question"; entity: EnglishExtractQuestion }
    | null = null;
  let order = 0;
  // 서술형 칸은 쪽을 넘어 이어진다 — «서술형» 제목이 앞 쪽에만 있으면 모델은 다음 쪽 문항을 번호로만 부른다
  // (2026-12-07 실물: 영진고 8쪽의 «4» · «5»). 객관식 뒤에서 번호가 1 로 다시 시작해도 서술형 칸으로 본다.
  let descriptive = false;
  let lastObjective = 0;
  const sectionLabel = (raw: string | null): string | null => {
    const parsed = parseEnglishExtractLabel(raw);
    if (!parsed) return raw === null ? null : raw.trim();
    if (parsed.section === "서술형") descriptive = true;
    else if (!descriptive && parsed.n === 1 && lastObjective > 1)
      descriptive = true;
    if (descriptive) return `서술형 ${parsed.n}`;
    lastObjective = Math.max(lastObjective, parsed.n);
    return String(parsed.n);
  };

  for (const page of pages) {
    const items = page.regions
      .map((region, index) => ({ region, index }))
      .sort(
        (a, b) =>
          englishExtractColumn(a.region.box) -
            englishExtractColumn(b.region.box) ||
          a.region.box.top - b.region.box.top,
      );
    for (const { region, index } of items) {
      order += 1;
      const key = `${page.pageKey}#${index}`;
      if (region.continues && last) {
        last.entity.parts.push({
          pageKey: page.pageKey,
          box: region.box,
          role: last.kind === "group" ? "group" : "own",
        });
        continue;
      }
      if (region.kind === "group") {
        const group: EnglishExtractGroup = {
          key,
          from: sectionLabel(region.from),
          to: sectionLabel(region.to),
          parts: [part(page.pageKey, region, "group")],
        };
        orderOf.set(group, order);
        groups.push(group);
        last = { kind: "group", entity: group };
      } else {
        const label = sectionLabel(region.label) ?? "";
        // 바로 앞 문항과 같은 번호면 같은 문항의 조각이다 — 한 문항을 둘로 갈라 낸 응답(«6» 이 두 영역 · 서술형의 번호 발문과
        // 1) 2) 3) 답 줄을 따로 낸 응답). 시험지에 같은 번호가 잇달아 둘 인쇄되는 일은 없다. 번호를 모르는("") 영역은 잇지 않는다.
        if (label && last?.kind === "question" && last.entity.label === label) {
          last.entity.parts.push(part(page.pageKey, region, "own"));
          continue;
        }
        const question: EnglishExtractQuestion = {
          key,
          label,
          groupKeys: [],
          parts: [part(page.pageKey, region, "own")],
        };
        orderOf.set(question, order);
        questions.push(question);
        last = { kind: "question", entity: question };
      }
    }
  }

  groups.forEach((group, index) => {
    const from = parseEnglishExtractLabel(group.from);
    if (!from) return;
    const to = parseEnglishExtractLabel(group.to);
    const at = orderOf.get(group)!;
    const next = groups[index + 1];
    const nextGroup = next ? orderOf.get(next)! : Infinity;
    for (const question of questions) {
      const label = parseEnglishExtractLabel(question.label);
      if (!label || label.section !== from.section) continue;
      const covered = to
        ? to.section === from.section && label.n >= from.n && label.n <= to.n
        : orderOf.get(question)! > at &&
          orderOf.get(question)! < nextGroup &&
          label.n >= from.n;
      if (covered) question.groupKeys.push(group.key);
    }
  });

  return { groups, questions };
}

function part(
  pageKey: string,
  region: EnglishExtractRegion,
  role: EnglishExtractPart["role"],
): EnglishExtractPart {
  return { pageKey, box: region.box, role };
}
