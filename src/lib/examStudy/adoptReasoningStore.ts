import "server-only";

import type { PreparedReasoningItem } from "./adoptReasoningCore";
import { storePendingAdoption } from "./storePendingAdoption";

export { PendingAdoptionConflict as ReasoningAdoptionConflict } from "./storePendingAdoption";

export async function storeReasoningAdoption(
  teacherId: string,
  selected: readonly PreparedReasoningItem[],
) {
  const { created, existing } = await storePendingAdoption(teacherId, selected);
  return { created, existing };
}
