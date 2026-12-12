import type { ReasoningFamily } from "./types";
import { airtimeFamily } from "./g6Medium/airtime";
import { invitationsFamily } from "./g6Medium/invitations";
import { discountsFamily } from "./g6Medium/discounts";
import { votesFamily } from "./g6Medium/votes";

export const g6MediumFamilies: readonly ReasoningFamily[] = [
  airtimeFamily,
  invitationsFamily,
  discountsFamily,
  votesFamily,
];

export const g6MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [airtimeFamily.id]: ["e6-2-4-5-c3", "e6-2-4-5-c1"],
  [invitationsFamily.id]: ["e6-2-4-5-c1", "e6-2-4-5-c3"],
  [discountsFamily.id]: ["e6-1-4-6-c1", "e6-1-4-6-c2"],
  [votesFamily.id]: ["e6-1-4-6-c2"],
};
