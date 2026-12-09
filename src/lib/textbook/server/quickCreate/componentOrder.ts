import "server-only";
import {
  normalizeComponentOrder,
  type QuickCreateComponentOrder,
} from "@/contracts/textbookQuickCreateLayout.contract";
import type { QuickCreateAssembly, SectionPlan } from "./context";

/**
 * 구성 확인 화면에서 정한 차례(원장님 확정 2026-12-08 E안)를 조립에 입힌다.
 *
 * 각 구성 모듈은 지금처럼 제 블록을 붙이고, 여기서 묶음 안의 차례만 다시 세운다. 차례를 보내지 않은
 * 요청은 아무것도 바꾸지 않는다 — 옛 요청 · 영수증 · 복원은 지금 조립 순서 그대로다.
 */
export function requestedComponentOrder(
  ctx: Pick<QuickCreateAssembly, "input">,
): QuickCreateComponentOrder | null {
  return ctx.input.componentOrder
    ? normalizeComponentOrder(ctx.input.componentOrder)
    : null;
}

/** The whole book's activity order, for the learning guide: front, unit head, lesson, unit end, back. */
export function bookActivityOrder(order: QuickCreateComponentOrder): string[] {
  return [
    ...order.front,
    "unitIntro",
    ...order.section,
    ...order.unitEnd,
    ...order.back,
  ];
}

/**
 * One lesson's blocks, stable-sorted by their activity's place in the order. A block of one
 * activity never separates from its run (a worked example's heading, example and confirmations
 * are one activity). The section's problems are renumbered in the order they are printed.
 */
export function orderLessonBlocks(
  ctx: QuickCreateAssembly,
  section: SectionPlan,
): void {
  const order = requestedComponentOrder(ctx);
  if (!order) return;
  const rank = new Map<string, number>(
    order.section.map((key, index) => [key, index]),
  );
  let previous = -1;
  const ranked = section.blocks.map((block, index) => {
    const own = rank.get(block.semantic?.activity ?? "");
    if (own !== undefined) previous = own;
    return { block, index, rank: own ?? previous };
  });
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  section.blocks.splice(
    0,
    section.blocks.length,
    ...ranked.map((r) => r.block),
  );
  const printed = section.blocks.flatMap((block) =>
    block.kind === "problem" ? [block.itemId] : [],
  );
  for (const item of ctx.items)
    if (item.sectionId === section.id)
      item.orderIndex = printed.indexOf(item.id);
}

/** The front-matter sections (learning guide, plan, question log) in the requested order. */
export function orderFrontMatter(ctx: QuickCreateAssembly): void {
  const order = requestedComponentOrder(ctx);
  if (!order) return;
  orderSectionsOf(ctx.sections, "front-matter", order.front);
}

/** Reorders the contiguous run of a unit's sections by the activity of each section's first block. */
export function orderSectionsOf(
  sections: SectionPlan[],
  unitKey: string,
  keys: readonly string[],
): void {
  const start = sections.findIndex((section) => section.unitKey === unitKey);
  if (start < 0) return;
  let end = start;
  while (sections[end]?.unitKey === unitKey) end++;
  const rank = (section: SectionPlan) => {
    const at = keys.indexOf(section.blocks[0]?.semantic?.activity ?? "");
    return at < 0 ? keys.length : at;
  };
  const run = sections
    .slice(start, end)
    .map((section, index) => ({ section, index }))
    .sort((a, b) => rank(a.section) - rank(b.section) || a.index - b.index)
    .map((entry) => entry.section);
  sections.splice(start, run.length, ...run);
}
