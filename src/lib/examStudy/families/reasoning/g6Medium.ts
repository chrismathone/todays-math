import type { ReasoningFamily } from "./types";
import { airtimeFamily } from "./g6Medium/airtime";
import { invitationsFamily } from "./g6Medium/invitations";
import { discountsFamily } from "./g6Medium/discounts";
import { votesFamily } from "./g6Medium/votes";
import { stripFamily } from "./g6Medium/strip";
import { semicirclesFamily } from "./g6Medium/semicircles";
import { photosFamily } from "./g6Medium/photos";
import { bottlesFamily } from "./g6Medium/bottles";
import { prismNetFamily } from "./g6Medium/prismNet";
import { framesFamily } from "./g6Medium/frames";
import { trainFamily } from "./g6Medium/train";

export const g6MediumFamilies: readonly ReasoningFamily[] = [
  airtimeFamily,
  invitationsFamily,
  discountsFamily,
  votesFamily,
  stripFamily,
  semicirclesFamily,
  photosFamily,
  bottlesFamily,
  prismNetFamily,
  framesFamily,
  trainFamily,
];

export const g6MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [airtimeFamily.id]: ["e6-2-4-5-c3", "e6-2-4-5-c1"],
  [invitationsFamily.id]: ["e6-2-4-5-c1", "e6-2-4-5-c3"],
  [discountsFamily.id]: ["e6-1-4-6-c1", "e6-1-4-6-c2"],
  [votesFamily.id]: ["e6-1-4-6-c2"],
  [stripFamily.id]: ["e6-1-5-2-c2", "e6-1-5-2-c1"],
  [semicirclesFamily.id]: ["e6-1-5-4-c2", "e6-1-5-4-c1"],
  [photosFamily.id]: ["e6-2-2-5-c2", "e6-2-2-5-c3"],
  [bottlesFamily.id]: ["e6-2-2-5-c1", "e6-2-2-5-c2"],
  [prismNetFamily.id]: ["e6-1-2-3-c3", "e6-1-2-3-c2"],
  [framesFamily.id]: ["e6-1-2-2-c5", "e6-1-2-2-c1"],
  [trainFamily.id]: ["e6-1-4-4-c2", "e6-1-4-4-c1"],
};
